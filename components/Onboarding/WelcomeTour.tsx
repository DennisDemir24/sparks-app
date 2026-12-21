import { Ionicons } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import { useRouter } from 'expo-router'
import { useState } from 'react'
import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import Animated, { FadeInUp, useReducedMotion } from 'react-native-reanimated'
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { casual } from '@/data/discover'
import { useSparks } from '@/hooks/useSparks'
import { Artwork, Spark } from '../UI/Artwork'
import { LanguageSwitch } from '../UI/LanguageSwitch'
import { colors, fonts, tints } from '../UI/theme'
import { CardFan } from './CardFan'
import { PracticeCard } from './PracticeCard'

const pages = ['welcome', 'practice', 'choose'] as const
const entrance = FadeInUp.duration(240)
type Starter = (typeof casual)[number]

function StarterDecks({ selected, choose }: { selected: Starter; choose: (deck: Starter) => void }) {
  const { i18n } = useSparks()
  return (
    <View accessibilityRole='radiogroup' accessibilityLabel={i18n.t('home')} style={styles.options}>
      {casual.map((id) => {
        const checked = id === selected
        const title = i18n.t(`categories.${id}.title`)
        const subtitle = i18n.t(`categories.${id}.subtitle`)
        return (
          <Pressable
            key={id}
            accessibilityRole='radio'
            accessibilityLabel={`${title}, ${subtitle}`}
            accessibilityState={{ checked }}
            aria-checked={checked}
            onPress={() => choose(id)}
            style={({ pressed }) => [
              styles.deck,
              checked && { borderColor: tints[id][1], backgroundColor: '#443034' },
              pressed && styles.pressed,
            ]}
          >
            <View style={[styles.cover, { backgroundColor: tints[id][0] }]}>
              <Artwork id={id} size={52} />
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={styles.deckTitle}>{title}</Text>
              <Text style={styles.deckBody}>{subtitle}</Text>
            </View>
            <Ionicons
              name={checked ? 'checkmark-circle' : 'ellipse-outline'}
              color={checked ? tints[id][0] : '#AD9595'}
              size={24}
            />
          </Pressable>
        )
      })}
    </View>
  )
}

export function WelcomeTour({ onClose }: { onClose: () => void }) {
  const { i18n, settings, tick } = useSparks()
  const router = useRouter()
  const [step, setStep] = useState(0)
  const [deck, setDeck] = useState<Starter>('icebreakers')
  const { width, height, fontScale } = useWindowDimensions()
  const { top, bottom } = useSafeAreaInsets()
  const availableHeight = height - top - bottom
  const wide = width >= 900 && fontScale <= 1.3
  const compact = !wide && availableHeight < 800
  const reduced = useReducedMotion() || settings.reduced
  const page = pages[step]
  const last = page === 'choose'
  const titleSize = wide ? 60 : Math.min(width * 0.125, compact ? 40 : 52)
  const fanSize = wide
    ? Math.min(490, width * 0.46)
    : Math.min(width - 22, Math.max(230, (availableHeight - 445) * 1.08), 425)
  const advanceLabel = i18n.t(`tour.${page}.action`)

  function back() {
    tick()
    if (step === 0) onClose()
    else setStep(step - 1)
  }

  function advance() {
    tick(last)
    if (!last) {
      setStep(step + 1)
      return
    }
    onClose()
    router.push({ pathname: '/game/[id]', params: { id: deck } })
  }

  const illustration = (
    <View style={[styles.figure, wide && styles.column]}>
      {page === 'welcome' ? (
        <CardFan size={fanSize} reduced={reduced} />
      ) : page === 'practice' ? (
        <PracticeCard width={wide ? 365 : Math.min(width - 50, 365)} reduced={reduced} />
      ) : (
        <StarterDecks selected={deck} choose={(id) => { tick(); setDeck(id) }} />
      )}
    </View>
  )

  const heading = (
    <View style={[styles.copy, wide && styles.left]}>
      <Text
        accessibilityRole='header'
        accessibilityLiveRegion='polite'
        style={[styles.title, { fontSize: titleSize }, wide && styles.leftText]}
      >
        {i18n.t(`tour.${page}.title`)}
        {page === 'welcome' ? '\n' : ' '}
        <Text style={styles.accent}>{i18n.t(`tour.${page}.accent`)}</Text>
      </Text>
      <Text style={[styles.body, compact && styles.smallBody, wide && styles.leftText]}>
        {i18n.t(`tour.${page}.body`)}
      </Text>
    </View>
  )

  const controls = (
    <View style={styles.controls}>
      <View
        accessible
        accessibilityRole='progressbar'
        accessibilityLabel={i18n.t('tour.replay')}
        accessibilityValue={{ min: 1, max: pages.length, now: step + 1 }}
        style={[styles.progress, wide && styles.progressLeft]}
      >
        {pages.map((item) => <View key={item} style={[styles.dot, page === item && styles.active]} />)}
      </View>
      <View style={styles.actions}>
        {step > 0 && (
          <Pressable
            accessibilityRole='button'
            accessibilityLabel={i18n.t('back')}
            onPress={back}
            style={({ pressed }) => [styles.back, pressed && styles.pressed]}
          >
            <Ionicons name='arrow-back' size={23} color={colors.cream} />
          </Pressable>
        )}
        <Pressable
          accessibilityRole='button'
          accessibilityLabel={advanceLabel}
          onPress={advance}
          style={({ pressed }) => [styles.primary, pressed && styles.pressed]}
        >
          <Text style={styles.actionText}>{advanceLabel}</Text>
          <Ionicons name='arrow-forward' size={22} color={colors.ink} />
        </Pressable>
      </View>
      <Pressable
        accessibilityRole='button'
        onPress={() => {
          tick()
          onClose()
          if (last) router.navigate('/')
        }}
        style={({ pressed }) => [styles.skip, pressed && styles.pressed]}
      >
        <Text style={styles.skipText}>{i18n.t(last ? 'tour.browse' : 'tour.skip')}</Text>
      </Pressable>
    </View>
  )

  return (
    <Modal visible animationType='none' presentationStyle='fullScreen' onRequestClose={back}>
      <GestureHandlerRootView style={styles.screen}>
        <SafeAreaProvider>
          <LinearGradient
            colors={['#452B2B', colors.bg, colors.bg]}
            start={{ x: wide ? 0 : 0.5, y: 0 }}
            end={{ x: wide ? 0.8 : 0.5, y: 1 }}
            style={styles.screen}
          >
            <SafeAreaView style={styles.screenContent}>
              <View style={styles.header}>
                <View style={styles.brand}>
                  <Spark size={30} />
                  <Text style={styles.logo}>Sparks</Text>
                </View>
                <LanguageSwitch />
              </View>
              <ScrollView
                key={page}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scroll}
              >
                <Animated.View
                  entering={reduced ? undefined : entrance}
                  style={[styles.main, compact && styles.tight, wide && styles.wide]}
                >
                  {wide ? (
                    <>
                      {illustration}
                      <View style={[styles.column, styles.details]}>{heading}{controls}</View>
                    </>
                  ) : (
                    <>
                      {last ? heading : illustration}
                      {last ? illustration : heading}
                      {controls}
                    </>
                  )}
                </Animated.View>
              </ScrollView>
            </SafeAreaView>
          </LinearGradient>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </Modal>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  screenContent: { flex: 1, width: '100%', maxWidth: 1120, alignSelf: 'center' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 22, paddingVertical: 10,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logo: { fontFamily: fonts.title, fontSize: 28, letterSpacing: -1, color: colors.cream },
  scroll: { flexGrow: 1, justifyContent: 'center', alignItems: 'center' },
  main: {
    width: '100%', flexGrow: 1, maxWidth: 490, padding: 22,
    alignItems: 'center', justifyContent: 'space-evenly', gap: 24,
  },
  tight: { paddingVertical: 8, gap: 14 },
  wide: {
    maxWidth: 1120, flexDirection: 'row', justifyContent: 'center',
    gap: 44, paddingBottom: 72,
  },
  column: { flex: 1 },
  details: { gap: 34, maxWidth: 440 },
  figure: { width: '100%', alignItems: 'center', justifyContent: 'center' },
  copy: { gap: 14, alignItems: 'center' },
  left: { alignItems: 'flex-start' },
  leftText: { textAlign: 'left' },
  title: {
    color: colors.cream, fontFamily: fonts.title, textAlign: 'center', letterSpacing: -1.5,
  },
  accent: { color: colors.peach, fontFamily: fonts.italic },
  body: {
    maxWidth: 410, fontFamily: fonts.body, fontSize: 18, lineHeight: 26,
    color: colors.muted, textAlign: 'center',
  },
  smallBody: { fontSize: 16, lineHeight: 23 },
  progress: { flexDirection: 'row', gap: 7, justifyContent: 'center', paddingVertical: 8 },
  progressLeft: { justifyContent: 'flex-start' },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#6E575A' },
  active: { backgroundColor: colors.peach, width: 26 },
  controls: { gap: 8, width: '100%', maxWidth: 398 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 6 },
  primary: {
    flex: 1, minHeight: 58, flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 12,
    alignItems: 'center', justifyContent: 'center', gap: 10, borderRadius: 32, backgroundColor: colors.peach,
  },
  back: {
    alignItems: 'center', justifyContent: 'center', height: 56, width: 56, borderRadius: 28,
    backgroundColor: colors.panel, borderWidth: 1, borderColor: '#644D4F',
  },
  actionText: { color: colors.ink, fontFamily: fonts.bold, fontSize: 18, textAlign: 'center', flexShrink: 1 },
  skip: { minHeight: 44, justifyContent: 'center', alignItems: 'center', alignSelf: 'center', paddingHorizontal: 20 },
  skipText: { fontFamily: fonts.bold, fontSize: 15, color: colors.muted },
  pressed: { opacity: 0.74 },
  options: { width: '100%', gap: 12, maxWidth: 420 },
  deck: {
    flexDirection: 'row', gap: 14, padding: 12, alignItems: 'center', borderRadius: 23,
    borderCurve: 'continuous', borderWidth: 2, borderColor: '#533E42', backgroundColor: colors.panel,
  },
  cover: { height: 58, width: 54, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  deckTitle: { fontFamily: fonts.title, fontSize: 21, color: colors.cream },
  deckBody: { fontFamily: fonts.body, fontSize: 14, color: colors.muted },
})
