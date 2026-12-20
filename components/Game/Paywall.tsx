import { Ionicons } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import { useState } from 'react'
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native'
import { useReducedMotion } from 'react-native-reanimated'
import { SafeAreaView } from 'react-native-safe-area-context'
import type { Offer, StoreId } from '@/data/access'
import { visiblePremiumDecks } from '@/data/premium'
import { useSparks } from '@/hooks/useSparks'
import type { DismissMethod, OfferChoice, PaywallEntry, PaywallSession } from '@/services/paywall'
import { Artwork, Spark } from '../UI/Artwork'
import { Button } from '../UI/Controls'
import { colors, fonts, tints } from '../UI/theme'

// Display-only SEK examples. Store products will supply localized prices at checkout.
const deckPrices: Record<StoreId, number> = {
  icebreakers: 29,
  deep: 39,
  wouldyourather: 29,
  truthordare: 29,
  erotic: 39,
  'first-date': 29,
  couples: 39,
  'party-night': 29,
  'after-dark': 39,
}
const lifetimePrice = 149

export function PaywallButton({
  deck,
  entry,
}: {
  deck?: Offer
  entry: PaywallEntry
}) {
  const { i18n, tick, openPaywall } = useSparks()
  const afterPreview = entry.source === 'preview_completed'
  const [session, setSession] = useState(() => (afterPreview ? openPaywall(entry) : null))
  return (
    <>
      <Button
        icon='diamond-outline'
        label={i18n.t('paywall.options')}
        primary={afterPreview}
        onPress={() => {
          tick()
          setSession(
            openPaywall(
              entry.source === 'preview_completed'
                ? { source: 'preview_reopened', round: entry.round }
                : entry,
            ),
          )
        }}
      />
      {session && (
        <Paywall
          deck={deck}
          session={session}
          afterPreview={afterPreview}
          dismiss={() => setSession(null)}
        />
      )}
    </>
  )
}

function DeckFan({ deck }: { deck?: Offer }) {
  const { settings } = useSparks()
  const visible = visiblePremiumDecks(settings.hideAdult)
  const front = deck ?? visible[0]
  const others = visible.filter((other) => other.id !== front.id)
  return (
    <View style={styles.fan} aria-hidden>
      {[others[0], others[1], front].map((item, index) => (
        <LinearGradient
          key={item.id}
          colors={tints[item.category]}
          style={[styles.card, [styles.left, styles.right, styles.front][index]]}
        >
          <View style={styles.frame}>
            <Artwork id={item.id} size={85} />
          </View>
        </LinearGradient>
      ))}
      <View style={styles.sparkLeft}>
        <Spark size={22} />
      </View>
      <View style={styles.sparkRight}>
        <Spark size={14} />
      </View>
    </View>
  )
}

export function Paywall({
  deck,
  session,
  afterPreview = false,
  dismiss,
}: {
  deck?: Offer
  session: PaywallSession
  afterPreview?: boolean
  dismiss: () => void
}) {
  const { i18n, settings, tick, tryPlan } = useSparks()
  const [selected, setSelected] = useState<OfferChoice>('lifetime')
  function close(method: DismissMethod | 'test') {
    session.close(method)
    dismiss()
  }
  const reduced = useReducedMotion()
  const { width, height, fontScale } = useWindowDimensions()
  const compact = width < 360 || fontScale > 1.2
  const framed = width >= 560 && height >= 740
  const title = deck ? i18n.t(`categories.${deck.id}.title`) : undefined
  const options = [
    {
      id: 'lifetime',
      name: i18n.t('paywall.lifetime'),
      description: i18n.t('paywall.all'),
      price: lifetimePrice,
    },
    ...(deck
      ? [
          {
            id: 'deck' as const,
            name: deck.category === 'erotic' ? `${title} · 18+` : title,
            description: i18n.t('paywall.single', { total: deck.total, free: deck.preview.length }),
            price: deckPrices[deck.id],
          },
        ]
      : []),
  ] as const
  const price = selected === 'deck' && deck ? deckPrices[deck.id] : lifetimePrice
  const cta = i18n.t(selected === 'deck' ? 'paywall.unlockDeck' : 'paywall.unlockAll', { price })

  return (
    <Modal
      visible
      transparent
      animationType={reduced || settings.reduced ? 'none' : 'fade'}
      onShow={session.show}
      onRequestClose={() => close('system')}
    >
      <SafeAreaView style={styles.backdrop}>
        <LinearGradient
          colors={['#45282F', colors.bg, colors.bg]}
          locations={[0, 0.47, 1]}
          style={[styles.panel, framed && styles.framed]}
        >
          <View style={styles.header}>
            <View style={styles.brand}>
              <Spark size={25} />
              <Text style={styles.logo}>
                Sparks<Text style={styles.plus}>+</Text>
              </Text>
            </View>
            <Button icon='close' iconOnly label={i18n.t('close')} onPress={() => close('close')} />
          </View>
          <ScrollView contentContainerStyle={[styles.content, compact && styles.compact]}>
            <DeckFan deck={deck} />
            <Text accessibilityRole='header' style={[styles.title, compact && styles.smallTitle]}>
              {i18n.t(afterPreview ? 'paywall.title' : 'paywall.before')}{' '}
              <Text style={styles.emphasis}>
                {i18n.t(afterPreview ? 'paywall.emphasis' : 'paywall.explore')}
              </Text>
            </Text>
            <Text style={styles.subtitle}>
              {deck
                ? i18n.t('paywall.more', { title, count: deck.total - deck.preview.length })
                : i18n.t('plan.perks')}
            </Text>
            <View
              style={styles.plans}
              accessibilityRole='radiogroup'
              accessibilityLabel={i18n.t('paywall.options')}
            >
              {options.map((plan) => {
                const active = selected === plan.id
                const amount = i18n.t('paywall.price', { price: plan.price })
                return (
                  <Pressable
                    key={plan.id}
                    accessibilityRole='radio'
                    aria-checked={active}
                    accessibilityLabel={[plan.name, plan.description, amount].join(', ')}
                    onPress={() => {
                      tick()
                      session.select(plan.id)
                      setSelected(plan.id)
                    }}
                    style={({ pressed }) => [
                      styles.plan,
                      active && styles.active,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Ionicons
                      name={active ? 'checkmark-circle' : 'ellipse-outline'}
                      size={24}
                      color={active ? colors.peach : colors.muted}
                    />
                    <View style={styles.planCopy}>
                      <View style={[styles.planHeader, compact && styles.stacked]}>
                        <Text style={styles.name}>{plan.name}</Text>
                        <Text style={[styles.price, active && styles.plus]}>{amount}</Text>
                      </View>
                      <Text style={styles.description}>{plan.description}</Text>
                    </View>
                  </Pressable>
                )
              })}
            </View>
            <Text style={styles.terms}>{i18n.t('paywall.once')}</Text>
            <Pressable
              disabled
              accessibilityRole='button'
              accessibilityLabel={cta}
              aria-disabled
              style={styles.checkout}
            >
              <Ionicons name='lock-closed' size={18} color={colors.ink} />
              <Text style={styles.cta} accessibilityLiveRegion='polite'>
                {cta}
              </Text>
            </Pressable>
            <Text style={styles.notice}>{i18n.t('paywall.unavailable')}</Text>
            {__DEV__ && (
              <View style={{ marginTop: 16, gap: 6 }}>
                <Button
                  icon='flask-outline'
                  label={i18n.t('plan.try')}
                  onPress={() => {
                    close('test')
                    tryPlan(selected === 'deck' && deck ? deck.id : 'plus')
                  }}
                />
                <Text style={styles.notice}>{i18n.t('plan.temporary')}</Text>
              </View>
            )}
            <Pressable accessibilityRole='button' onPress={() => close('later')} style={styles.later}>
              <Text style={styles.laterText}>{i18n.t('paywall.later')}</Text>
            </Pressable>
          </ScrollView>
        </LinearGradient>
      </SafeAreaView>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: '#10090CDF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  panel: { flex: 1, width: '100%', overflow: 'hidden' },
  framed: {
    maxWidth: 492,
    maxHeight: 780,
    marginVertical: 22,
    borderRadius: 34,
    borderWidth: 1,
    borderColor: '#644248',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    paddingLeft: 22,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  logo: { fontFamily: fonts.title, color: colors.cream, fontSize: 25, letterSpacing: -1 },
  plus: { color: colors.peach },
  content: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingBottom: 14,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
  },
  compact: { paddingHorizontal: 16 },
  fan: { width: 252, height: 154, marginBottom: 12, pointerEvents: 'none' },
  card: {
    width: 98,
    height: 124,
    position: 'absolute',
    borderRadius: 18,
    padding: 5,
    borderColor: colors.ink,
    borderWidth: 2,
  },
  frame: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#301B2238',
    alignItems: 'center',
    justifyContent: 'center',
  },
  left: { top: 17, left: 25, transform: [{ rotate: '-21deg' }] },
  right: { top: 17, right: 25, transform: [{ rotate: '21deg' }] },
  front: { top: 3, left: 77 },
  sparkLeft: { position: 'absolute', left: 0, top: 4, transform: [{ rotate: '20deg' }] },
  sparkRight: { position: 'absolute', right: 4, top: 15 },
  title: {
    fontFamily: fonts.title,
    color: colors.cream,
    fontSize: 36,
    textAlign: 'center',
    letterSpacing: -1.1,
  },
  smallTitle: { fontSize: 30 },
  emphasis: { fontFamily: fonts.italic, color: colors.peach },
  subtitle: {
    fontFamily: fonts.body,
    color: colors.muted,
    fontSize: 17,
    textAlign: 'center',
    marginTop: 7,
  },
  plans: { width: '100%', gap: 10, marginTop: 22 },
  plan: {
    flexDirection: 'row',
    gap: 12,
    padding: 15,
    backgroundColor: colors.panel,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#503E43',
  },
  active: { backgroundColor: '#41282A', borderColor: colors.peach },
  pressed: { opacity: 0.76 },
  planCopy: { flex: 1, gap: 4 },
  planHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 8,
  },
  stacked: { flexDirection: 'column', gap: 2 },
  name: { flexShrink: 1, color: colors.cream, fontFamily: fonts.bold, fontSize: 18 },
  price: { color: colors.cream, fontFamily: fonts.bold, fontSize: 18 },
  description: { color: colors.muted, fontFamily: fonts.body, fontSize: 15 },
  terms: {
    color: colors.cream,
    fontFamily: fonts.body,
    fontSize: 14,
    textAlign: 'center',
    marginVertical: 16,
  },
  checkout: {
    width: '100%',
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 14,
    borderRadius: 30,
    backgroundColor: '#E8A18D',
  },
  cta: {
    color: colors.ink,
    fontFamily: fonts.bold,
    fontSize: 17,
    textAlign: 'center',
    flexShrink: 1,
  },
  notice: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 14,
    textAlign: 'center',
    marginTop: 12,
  },
  later: { minHeight: 48, paddingHorizontal: 20, justifyContent: 'center', marginTop: 2 },
  laterText: { color: colors.cream, fontFamily: fonts.bold, fontSize: 16 },
})
