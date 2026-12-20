import { Ionicons } from '@expo/vector-icons'
import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { roundOptions, quickSize } from '@/data/rounds'
import { offerFor } from '@/data/access'
import type { DeckId } from '@/data/progress'
import { Category } from '@/data/questions'
import type { PremiumDeck } from '@/data/premium'
import { useSparks } from '@/hooks/useSparks'
import type { PaywallSession } from '@/services/paywall'
import { Artwork, Cover } from '../UI/Artwork'
import { Button } from '../UI/Controls'
import { colors, fonts, tints } from '../UI/theme'
import { Paywall, PaywallButton } from './Paywall'

type Props = {
  id: DeckId
  title: string
  available: number
  hasAdultCards: boolean
  cover?: Cover
  color?: Category
  start: (count: number) => void
}

export function PreviewPicker({ deck, start }: { deck: PremiumDeck; start: () => void }) {
  const { i18n } = useSparks()
  const accent = tints[deck.category][0]
  return (
    <ScrollView contentContainerStyle={styles.center}>
      <View style={[styles.art, { backgroundColor: accent }]}>
        <Artwork id={deck.id} size={90} />
      </View>
      <Text accessibilityRole='header' style={styles.title}>
        {i18n.t(`categories.${deck.id}.title`)}
        {deck.category === 'erotic' ? ' · 18+' : ''}
      </Text>
      <Text style={styles.prompt}>{i18n.t(`categories.${deck.id}.subtitle`)}</Text>
      <View style={styles.info}>
        <Ionicons name='lock-closed' color={accent} size={18} />
        <Text style={[styles.note, { color: accent }]}>
          {i18n.t('premium.info', { total: deck.total, count: deck.preview.length })}
        </Text>
      </View>
      <View style={styles.action}>
        <Button
          primary
          icon='play'
          label={i18n.t('premium.start', { count: deck.preview.length })}
          onPress={start}
        />
        <PaywallButton deck={deck} entry={{ source: 'preview_picker', deck: deck.id }} />
      </View>
    </ScrollView>
  )
}

export function RoundPicker({ id, title, available, hasAdultCards, cover, color, start }: Props) {
  const { i18n, tick, access, openPaywall } = useSparks()
  const full = access.full(id)
  const offer = offerFor(id)
  const [session, setSession] = useState<PaywallSession | null>(null)
  const options = roundOptions(offer?.total ?? available)
  const [selected, setSelected] = useState(full ? (options[1] ?? options[0]) : options[0])
  const accent = color ? tints[color][0] : colors.peach

  return (
    <ScrollView contentContainerStyle={styles.center}>
      <View style={[styles.art, { backgroundColor: accent }]}>
        {cover ? (
          <Artwork id={cover} size={90} />
        ) : (
          <Ionicons name='heart' size={52} color={colors.ink} />
        )}
      </View>
      <Text accessibilityRole='header' style={styles.title}>
        {title}
      </Text>
      {offer && !full && (
        <Text style={[styles.note, { color: accent, marginTop: 8 }]}>
          {i18n.t('premium.sample', { count: available, total: offer.total })}
        </Text>
      )}
      <Text style={styles.prompt}>{i18n.t(options.length > 1 ? 'roundLength' : 'shortRound')}</Text>
      <View style={styles.options} accessibilityRole='radiogroup'>
        {options.map((option) => {
          const locked = !full && option.count > quickSize
          const checked = !locked && option.name === selected.name
          const label = i18n.t(`lengths.${option.name}`)
          const count = i18n.t(option.count === 1 ? 'oneCard' : 'cards', { count: option.count })
          return (
            <Pressable
              key={option.name}
              accessibilityRole={locked ? 'button' : 'radio'}
              aria-checked={locked ? undefined : checked}
              accessibilityLabel={
                locked ? `${label}, ${count}, ${i18n.t('plan.locked')}` : `${label}, ${count}`
              }
              onPress={() => {
                tick()
                if (!locked || option.name === 'quick') {
                  setSelected(option)
                  return
                }
                setSession(
                  openPaywall(
                    hasAdultCards
                      ? { source: 'private' }
                      : { source: 'locked_length', deck: id, length: option.name },
                  ),
                )
              }}
              style={({ pressed }) => [
                styles.option,
                checked && { borderColor: accent },
                pressed && { opacity: 0.75 },
              ]}
            >
              <Ionicons
                name={locked ? 'lock-closed' : checked ? 'radio-button-on' : 'radio-button-off'}
                size={23}
                color={checked ? accent : colors.muted}
              />
              <Text style={[styles.name, checked && { color: accent }]}>{label}</Text>
              <Text style={styles.count}>{count}</Text>
            </Pressable>
          )
        })}
      </View>
      <View style={styles.action}>
        <Button
          primary
          icon='play'
          label={i18n.t('startRound')}
          onPress={() => start(selected.count)}
        />
        {!full && offer && (
          <Button
            icon='diamond-outline'
            label={i18n.t('plan.unlock', { count: offer.total - available })}
            onPress={() => setSession(openPaywall({ source: 'unlock_deck', deck: id }))}
          />
        )}
      </View>
      {session && <Paywall deck={offer} session={session} dismiss={() => setSession(null)} />}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  info: { maxWidth: 350, alignItems: 'center', marginVertical: 28, gap: 8 },
  note: { textAlign: 'center', fontFamily: fonts.body, fontSize: 16 },
  center: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    paddingTop: 8,
  },
  art: { width: 96, height: 96, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  title: {
    fontFamily: fonts.title,
    fontSize: 36,
    color: colors.cream,
    textAlign: 'center',
    marginTop: 18,
  },
  prompt: {
    fontFamily: fonts.body,
    color: colors.muted,
    fontSize: 18,
    marginTop: 8,
    textAlign: 'center',
  },
  options: { width: '100%', maxWidth: 400, gap: 12, marginVertical: 26 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.panel,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: colors.panel,
    padding: 17,
    gap: 12,
  },
  name: { flex: 1, fontFamily: fonts.bold, fontSize: 19, color: colors.cream },
  count: { fontFamily: fonts.body, fontSize: 16, color: colors.muted, flexShrink: 1 },
  action: { width: '100%', maxWidth: 400, marginBottom: 24, gap: 12 },
})
