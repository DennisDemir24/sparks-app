import { useLocalSearchParams, useRouter } from 'expo-router'
import { DeckId, Round } from '@/data/progress'
import { useRef, useState } from 'react'
import type { RoundAction } from '@/services/gameplay'
import { AccessibilityInfo, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { offerFor, startRound } from '@/data/access'
import { PreviewPicker, RoundPicker } from '@/components/Game/RoundPicker'
import { PaywallButton } from '@/components/Game/Paywall'
import { LanguageSwitch } from '@/components/UI/LanguageSwitch'
import { QuestionCard } from '@/components/Game/QuestionCard'
import { Button } from '@/components/UI/Controls'
import { Message } from '@/components/UI/Message'
import { colors, fonts } from '@/components/UI/theme'
import { categories, isCategory, Question, reshuffleRemaining } from '@/data/questions'
import { useSparks } from '@/hooks/useSparks'
import { premiumDeck, premiumDecks, previewById, visiblePremiumDecks } from '@/data/premium'

export function generateStaticParams() {
  return [...categories, ...premiumDecks.map((deck) => deck.id), 'favorites', 'custom'].map(
    (id) => ({ id }),
  )
}

function HomeButton() {
  const { i18n } = useSparks()
  const router = useRouter()
  return (
    <Button icon='albums-outline' label={i18n.t('home')} onPress={() => router.dismissTo('/')} />
  )
}

export default function GameScreen() {
  const { id, deck } = useLocalSearchParams<{ id: string; deck?: string }>()
  const { i18n, ids, settings, custom, questionsById, access } = useSparks()
  const personal = id === 'custom' ? custom.find((d) => d.id === deck) : undefined
  if (personal)
    return <Session key={personal.id + access.plan} id={personal.id} source={personal.cards} />
  const premium = visiblePremiumDecks(settings.hideAdult).find((deck) => deck.id === id)
  if (premium) {
    return (
      <Session
        key={premium.id + access.plan}
        id={premium.id}
        source={access.premium.get(premium.id)!}
      />
    )
  }
  if ((id !== 'favorites' && !isCategory(id)) || (id === 'erotic' && settings.hideAdult)) {
    return (
      <Message title={i18n.t('unavailable')} body={i18n.t('unavailableBody')}>
        <HomeButton />
      </Message>
    )
  }
  const source =
    id === 'favorites'
      ? ids.map((key) => questionsById.get(key)).filter((q): q is Question => !!q)
      : access.regular[id]
  return <Session key={id + access.plan} id={id} source={source} />
}

function Session({ id, source }: { id: DeckId; source: Question[] }) {
  const router = useRouter()
  const { i18n, rounds, save, tick, questionsById: catalog, custom, access, activity } = useSparks()
  // Keep the active round readable even if a legacy favorite is removed during play.
  const [questionsById] = useState(catalog)
  const personal = custom.find((d) => d.id === id)
  const favorites = id === 'favorites'
  const { restart } = useLocalSearchParams<{ restart?: string }>()
  const previous = rounds.find((r) => r.id === id)
  const premium = premiumDeck(id)
  const preview = premium && !access.full(id)
  const [round, setRound] = useState<Round | undefined>(() =>
    !restart && previous && previous.index < previous.order.length ? previous : undefined,
  )
  const title = personal?.name ?? i18n.t(favorites ? 'favorites' : `categories.${id}.title`) ?? ''
  const cover = personal?.cover ?? (isCategory(id) ? id : undefined)
  const back = (
    <Button
      iconOnly
      icon='arrow-back'
      label={i18n.t('back')}
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
    />
  )

  const replay = useRef(false)
  function apply(next: Round, action: RoundAction = 'move') {
    setRound(next)
    save(next, action)
  }

  function start(count: number) {
    tick()
    apply(startRound(access, id, source, count, previous), replay.current ? 'replay' : 'start')
    replay.current = false
    if (restart) router.setParams({ restart: undefined })
  }

  if (!round && !source.length) {
    return (
      <Message
        title={i18n.t(favorites ? 'empty' : 'unavailable')}
        body={i18n.t(favorites ? 'emptyBody' : 'unavailableBody')}
      >
        <HomeButton />
      </Message>
    )
  }
  if (!round) {
    return (
      <SafeAreaView style={styles.page}>
        <View style={styles.header}>
          {back}
          <LanguageSwitch />
        </View>
        {preview ? (
          <PreviewPicker deck={premium} start={() => start(source.length)} />
        ) : (
          <RoundPicker
            id={id}
            title={title}
            available={source.length}
            hasAdultCards={source.some((card) => card.category === 'erotic')}
            cover={premium?.id ?? cover}
            color={personal?.color ?? premium?.category ?? cover}
            start={start}
          />
        )}
      </SafeAreaView>
    )
  }

  const { order, index } = round
  const question = questionsById.get(order[index])
  const appearance =
    personal ??
    (question && question.id < 0
      ? custom.find((d) => d.cards.some((q) => q.id === question.id))
      : undefined)
  const last = index === order.length - 1
  if (!question) {
    if (preview) {
      return (
        <Message
          title={i18n.t('premium.done')}
          body={i18n.t('premium.more', { title, count: premium.total - source.length })}
        >
          <PaywallButton
            deck={premium}
            entry={{ source: 'preview_completed', round: previous ?? round }}
          />
          <Button
            icon='refresh'
            label={i18n.t('premium.replay')}
            onPress={() => {
              replay.current = true
              start(source.length)
            }}
          />
          <HomeButton />
        </Message>
      )
    }
    return (
      <Message
        title={i18n.t('done')}
        body={i18n.t(order.length === 1 ? 'completeOne' : 'complete', { count: order.length })}
      >
        {source.length > 0 && (
          <Button
            primary
            icon='refresh'
            label={i18n.t('replay')}
            onPress={() => {
              tick()
              replay.current = true
              setRound(undefined)
            }}
          />
        )}
        {!access.full(id) && activity.games % 3 === 0 && (
          <PaywallButton
            deck={offerFor(id)}
            entry={{ source: 'game_completed', round: previous ?? round }}
          />
        )}
        <HomeButton />
      </Message>
    )
  }

  return (
    <SafeAreaView style={styles.page}>
      <View style={styles.header}>
        {back}
        <View style={styles.heading}>
          <Text accessibilityRole='header' style={styles.title}>
            {title}
          </Text>
          {preview && <Text style={styles.preview}>{i18n.t('premium.preview')}</Text>}
        </View>
        <Button
          iconOnly
          icon='shuffle'
          disabled={last}
          label={i18n.t('shuffle')}
          onPress={() => {
            tick()
            const cards = order.map((key) => questionsById.get(key)!)
            apply({ ...round, order: reshuffleRemaining(cards, index).map((q) => q.id) })
            AccessibilityInfo.announceForAccessibility(i18n.t('shuffled'))
          }}
        />
      </View>
      <View
        style={styles.track}
        accessibilityRole='progressbar'
        accessibilityValue={{ min: 0, max: order.length, now: index + 1 }}
      >
        <View style={[styles.progress, { width: `${(100 * (index + 1)) / order.length}%` }]} />
      </View>
      <QuestionCard
        key={question.id}
        question={question}
        cover={
          appearance?.cover ??
          (previewById.get(question.id) ?? access.extras.get(question.id))?.premiumId
        }
        color={appearance?.color}
        index={index}
        total={order.length}
        move={(direction) => {
          tick(last && direction === 1)
          apply({ ...round, index: index + direction })
        }}
      />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1, width: '100%', alignSelf: 'center', maxWidth: 540 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 18,
    gap: 8,
  },
  heading: { flex: 1, alignItems: 'center', gap: 2 },
  preview: { fontFamily: fonts.bold, fontSize: 14, color: colors.peach },
  title: {
    color: colors.cream,
    fontSize: 24,
    flexShrink: 1,
    fontFamily: fonts.title,
    textAlign: 'center',
  },
  track: { marginHorizontal: 24, backgroundColor: colors.panel, borderRadius: 5, height: 5 },
  progress: { backgroundColor: colors.peach, height: 5, borderRadius: 5 },
})
