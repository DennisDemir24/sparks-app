import { useReminders } from './useReminders'
import { useAnalytics } from './useAnalytics'
import { eligibleDeck, isAdultCard, type GameplayAction, type RoundAction } from '@/services/gameplay'
import type { PaywallEntry, PaywallSession } from '@/services/paywall'
import { cardText } from '@/locales/cardText'
import { Question } from '@/data/questions'
import { Activity, finishDaily, localDay, saveRound, milestones, Milestone } from '@/data/activity'
import { useLocalDate } from './useLocalDate'
import { AwardNotice } from '@/components/AwardNotice'
import { catalog, CustomDeck } from '@/data/custom'
import { Access, canCreate, canSaveDeck, freeAccess, Plan } from '@/data/access'
import {
  initialPlayer,
  Player,
  restorePlayer,
  Round,
  Settings,
  visibleLibrary,
} from '@/data/progress'
import { Button } from '@/components/UI/Controls'
import { Message } from '@/components/UI/Message'
import { colors, tick as vibrate } from '@/components/UI/theme'
import i18n, { languages } from '@/locales/i18n'
import AsyncStorage from '@react-native-async-storage/async-storage'
import {
  createContext,
  PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react'
import { Text } from 'react-native'

const key = 'sparks.player.v1'
const legacy = 'sparks.favorites.v1'
const defaults = initialPlayer(i18n.locale === 'en' ? 'en' : 'sv')
const Sparks = createContext<{
  i18n: typeof i18n
  access: Access
  tryPlan: (plan: Plan) => void
  canCreateDeck: boolean
  settings: Settings
  analytics: ReturnType<typeof useAnalytics>
  openPaywall: (entry: PaywallEntry) => PaywallSession
  reminderError: string
  activity: Activity
  date: Date
  completeDaily: (category: Question['category']) => void
  cardText: (card: Question) => string
  custom: CustomDeck[]
  questionsById: ReturnType<typeof catalog>
  ids: number[]
  rounds: Round[]
  putDeck: (deck: CustomDeck) => boolean
  deleteDeck: (id: CustomDeck['id']) => void
  update: (patch: Partial<Settings>) => void
  toggle: (id: number) => void
  save: (round: Round, action?: RoundAction) => void
  forget: () => void
  reset: () => void
  tick: (success?: boolean) => void
} | null>(null)

export function SparksProvider({ children }: PropsWithChildren) {
  const date = useLocalDate()
  const analytics = useAnalytics()
  const [award, setAward] = useState<Milestone | null>(null)
  useEffect(() => {
    if (!award) return
    const timer = setTimeout(() => setAward(null), 2400)
    return () => clearTimeout(timer)
  }, [award])
  const [player, setPlayer] = useState<Player | null>(null)
  const [readError, setReadError] = useState(false)
  const [writeError, setWriteError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const current = useRef(defaults)
  const [access, setAccess] = useState(freeAccess)
  const beforeTrial = useRef<Player | null>(null)
  const queue = useRef(Promise.resolve())

  function tryPlan(plan: Plan) {
    // Trial games, favorites and custom decks never overwrite the real local save.
    if (plan === 'free') {
      if (beforeTrial.current) {
        current.current = beforeTrial.current
        setPlayer(current.current)
        beforeTrial.current = null
      }
      setAccess(freeAccess)
    } else if (__DEV__) {
      const { trialAccess } = require('../data/trial') as typeof import('../data/trial')
      beforeTrial.current ??= current.current
      if (access.plan !== 'free' && plan !== 'plus') {
        // A different single-deck test starts with the original library.
        current.current = beforeTrial.current
        setPlayer(current.current)
      }
      setAccess(trialAccess(plan))
    }
    setAward(null)
  }

  useEffect(() => {
    let active = true
    async function read() {
      const value = await AsyncStorage.getItem(key)
      const old = value === null ? await AsyncStorage.getItem(legacy) : null
      const restored = restorePlayer(
        value
          ? JSON.parse(value)
          : old
            ? { settings: { ...defaults.settings, tourComplete: true }, favorites: JSON.parse(old) }
            : defaults,
        defaults,
      )
      if (!active) return
      if (old) {
        await AsyncStorage.setItem(key, JSON.stringify(restored))
        await AsyncStorage.removeItem(legacy)
      }
      if (!active) return
      current.current = restored

      setPlayer(restored)
    }
    read().catch(() => {
      if (active) setReadError(true)
    })
    return () => {
      active = false
    }
  }, [attempt])

  // Serialize writes so advancing quickly can't overwrite the newest card with an older one.
  const commit = useCallback((next: Player) => {
    const before = milestones(current.current.activity)
    const unlocked = milestones(next.activity).find(
      (badge, i) => badge.value >= badge.goal && before[i].value < badge.goal,
    )
    if (unlocked) setAward(unlocked)
    if (next === defaults) setAward(null)
    current.current = next

    setPlayer(next)
    if (beforeTrial.current) return
    queue.current = queue.current
      .then(() => AsyncStorage.setItem(key, JSON.stringify(next)))
      .then(() => setWriteError(false))
      .catch(() => setWriteError(true))
  }, [])
  const disableReminder = useCallback(() => {
    const state = current.current
    if (state.settings.reminder !== undefined)
      commit({ ...state, settings: { ...state.settings, reminder: undefined } })
  }, [commit])
  const reminderError = useReminders(
    access.plan === 'free' ? player?.settings : undefined,
    disableReminder,
  )
  function track(input: GameplayAction) {
    analytics.gameplay(input, {
      access,
      language: current.current.settings.language,
      trial: !!beforeTrial.current,
    })
  }
  function save(round: Round, action: RoundAction = 'move') {
    const state = current.current
    const starting = action !== 'move'
    const saved = starting && eligibleDeck(round, access)
      ? { ...round, gameKey: analytics.newGameKey() }
      : round
    const next = saveRound(state, saved, localDay(), starting)
    commit(next)
    track({
      type: 'round',
      action,
      round: next.history[0],
      before: state.activity,
      after: next.activity,
    })
  }
  function changeDeck(id: CustomDeck['id'], next?: CustomDeck) {
    const state = current.current
    if (next && !canSaveDeck(access, state.custom, next)) return false
    const others = state.custom.filter((d) => d.id !== id)
    const custom = next ? [next, ...others] : others
    // Reconcile progress and favorites if cards were removed or the deck was deleted.
    const creating = !!next && others.length === state.custom.length
    const activity = creating
      ? { ...state.activity, created: state.activity.created + 1 }
      : state.activity
    const restored = restorePlayer({ ...state, custom, activity }, defaults, access)
    commit(restored)
    if (creating && restored.custom.some((d) => d.id === id)) {
      track({ type: 'create' })
    }
    return true
  }
  function toggle(id: number) {
    const state = current.current
    const saved = state.favorites
    const removing = saved.includes(id)
    if (
      id > 0 &&
      !removing &&
      !access.allowed.has(id) &&
      !state.custom.some((deck) => deck.cards.some((q) => q.id === id))
    )
      return
    const favorites = removing ? saved.filter((k) => k !== id) : [id, ...saved]
    commit({
      ...state,
      favorites,
      activity: {
        ...state.activity,
        peakFavorites: Math.max(state.activity.peakFavorites, favorites.length),
      },
    })
    if (!removing && !isAdultCard(id, access)) track({ type: 'favorite' })
  }
  function update(patch: Partial<Settings>) {
    const state = current.current
    commit({ ...state, settings: { ...state.settings, ...patch } })
  }
  function forget() {
    const state = current.current
    commit({ ...state, history: [] })
  }

  if (readError)
    return (
      <Message title={i18n.t('readError')} body=''>
        <Button
          primary
          icon='refresh'
          label={i18n.t('retry')}
          onPress={() => {
            setReadError(false)
            setAttempt((n) => n + 1)
          }}
        />
      </Message>
    )
  if (!player) return null
  const { settings } = player
  function tick(success = false) {
    if (settings.haptics) vibrate(success)
  }
  return (
    <Sparks.Provider
      value={{
        i18n: languages[settings.language],
        access,
        tryPlan,
        canCreateDeck: canCreate(access, player.custom),
        settings,
        analytics,
        openPaywall: (entry) => analytics.paywall(entry, {
          access,
          language: settings.language,
          trial: __DEV__ && access.plan !== 'free',
        }),
        reminderError,
        date,
        activity: player.activity,
        cardText: (q) =>
          settings.language === 'sv' && access.extras.has(q.id)
            ? access.extras.get(q.id)!.sv
            : cardText(q, settings.language),
        completeDaily: (category) => {
          const state = current.current
          const activity = finishDaily(state.activity, localDay(date), category)
          if (activity === state.activity) return
          commit({ ...state, activity })
          track({ type: 'daily' })
        },
        ...visibleLibrary(player, access),
        update,
        toggle,
        putDeck: (d) => changeDeck(d.id, d),
        deleteDeck: (id) => changeDeck(id),
        save,
        forget,
        reset: () => {
          void analytics.update(false)
          commit(defaults)
        },
        tick,
      }}
    >
      {writeError && (
        <Text accessibilityRole='alert' style={{ color: colors.peach, padding: 12 }}>
          {languages[settings.language].t('storageError')}
        </Text>
      )}
      {children}
      {award && <AwardNotice badge={award} language={settings.language} />}
    </Sparks.Provider>
  )
}
export function useSparks() {
  const state = useContext(Sparks)
  if (!state) throw new Error('Missing SparksProvider')
  return state
}
