import { LanguageSwitch } from '../UI/LanguageSwitch'
import { ShareCard } from '../UI/ShareCard'
import { Ionicons } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { GestureDetector } from 'react-native-gesture-handler'
import Animated, { FadeInUp, useReducedMotion } from 'react-native-reanimated'
import { useCardSwipe } from '@/hooks/useCardSwipe'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Category, Question } from '@/data/questions'
import { useSparks } from '@/hooks/useSparks'

import { Artwork, Cover } from '../UI/Artwork'
import { Button } from '../UI/Controls'
import { colors, fonts, tints } from '../UI/theme'

const cardEntrance = FadeInUp.duration(190)

type Props = {
  cover?: Cover
  color?: Category
  question: Question
  index: number
  total: number
  move: (direction: number) => void
}

export function QuestionCard({
  question,
  cover = question.category,
  color = question.category,
  index,
  total,
  move,
}: Props) {
  const { i18n, cardText, ids, tick, toggle, settings } = useSparks()
  const saved = ids.includes(question.id)
  const { width, height } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const cardHeight = Math.max(300, Math.min(524, height - insets.top - insets.bottom - 287))
  const last = index + 1 === total
  const reduced = useReducedMotion() || settings.reduced
  const { pan, drag, advance } = useCardSwipe(index, width, reduced, move)

  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.stack}>
        {index + 2 < total && <View style={[styles.layer, styles.bottom]} />}
        {!last && <View style={styles.layer} />}
        <Animated.View entering={reduced ? undefined : cardEntrance}>
          <GestureDetector gesture={pan} touchAction='pan-y'>
            <Animated.View style={drag}>
              <LinearGradient colors={tints[color]} style={[styles.card, { minHeight: cardHeight }]}>
                <View style={styles.top}>
                  <Text style={styles.count}>
                    {index + 1} / {total}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <ShareCard light question={question} cover={cover} color={color} />
                    <Pressable
                      accessibilityRole='button'
                      accessibilityState={{ selected: saved }}
                      accessibilityLabel={i18n.t(saved ? 'remove' : 'save')}
                      onPress={() => {
                        tick()
                        toggle(question.id)
                      }}
                      style={({ pressed }) => [styles.heart, pressed && { opacity: 0.6 }]}
                    >
                      <Ionicons
                        name={saved ? 'heart' : 'heart-outline'}
                        color={saved ? '#AF153F' : colors.ink}
                        size={26}
                      />
                    </Pressable>
                  </View>
                </View>
                <View style={styles.inner}>
                  <Artwork id={cover} size={cardHeight * 0.245} />
                  <Text
                    accessibilityLiveRegion='polite'
                    style={[styles.text, { fontSize: width < 380 ? 24 : width < 470 ? 28 : 33 }]}
                  >
                    {cardText(question)}
                  </Text>
                </View>
              </LinearGradient>
            </Animated.View>
          </GestureDetector>
        </Animated.View>
      </View>
      <View style={styles.controls}>
        <Button
          iconOnly
          icon='arrow-back'
          disabled={!index}
          label={i18n.t('previous')}
          onPress={() => advance(-1)}
        />
        <Button
          primary
          icon={last ? 'checkmark' : 'arrow-forward'}
          label={i18n.t(last ? 'finish' : 'next')}
          onPress={() => advance(1)}
        />
      </View>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'center',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 10,
          marginTop: 8,
        }}
      >
        <Text style={styles.hint}>{i18n.t('hint')}</Text>
        <LanguageSwitch />
      </View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 22 },
  stack: { marginBottom: 38 },
  layer: {
    position: 'absolute',
    top: 24,
    left: 12,
    right: 12,
    bottom: -9,
    backgroundColor: '#B47B70',
    borderRadius: 30,
  },
  bottom: { left: 24, right: 24, bottom: -18, backgroundColor: '#694745' },
  card: { padding: 18, borderRadius: 31 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heart: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  count: { color: colors.ink, fontFamily: fonts.bold, fontSize: 17, marginLeft: 8 },
  inner: {
    flexGrow: 1,
    gap: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingBottom: 30,
  },
  text: { fontFamily: fonts.title, color: colors.ink, textAlign: 'center', letterSpacing: -0.6 },
  controls: {
    flexDirection: 'row',
    gap: 18,
    justifyContent: 'center',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  hint: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 14,
    textAlign: 'center',
  },
})
