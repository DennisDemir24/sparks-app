import { Ionicons } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { GestureDetector } from 'react-native-gesture-handler'
import Animated, { FadeInUp } from 'react-native-reanimated'
import { freeDecks } from '@/data/access'
import { useCardSwipe } from '@/hooks/useCardSwipe'
import { useSparks } from '@/hooks/useSparks'
import { Artwork } from '../UI/Artwork'
import { colors, fonts, tints } from '../UI/theme'

const samples = [freeDecks.icebreakers[3], freeDecks.deep[0], freeDecks.wouldyourather[0]]
const entrance = FadeInUp.duration(185)

type Props = { width: number; reduced: boolean }

export function PracticeCard({ width, reduced }: Props) {
  const { tick } = useSparks()
  const [index, setIndex] = useState(0)
  return (
    <View style={{ width, paddingBottom: 10 }}>
      <View style={styles.layer} />
      <Sample
        key={index}
        width={width}
        reduced={reduced}
        index={index}
        move={(direction) => {
          tick()
          setIndex((index + direction + samples.length) % samples.length)
        }}
      />
    </View>
  )
}

function Sample({
  width, reduced, index, move,
}: Props & { index: number; move: (direction: number) => void }) {
  const { i18n, cardText } = useSparks()
  const { pan, drag, advance } = useCardSwipe(index, width, reduced, move)
  const question = samples[index]
  const last = index === samples.length - 1
  return (
    <Animated.View entering={reduced ? undefined : entrance}>
      <GestureDetector gesture={pan} touchAction='pan-y'>
        <Animated.View style={drag}>
          <LinearGradient colors={tints[question.category]} style={styles.face}>
            <Artwork id={question.category} size={width * 0.24} />
            <Text
              accessibilityLiveRegion='polite'
              style={[styles.prompt, { fontSize: Math.min(width * 0.079, 28) }]}
            >
              {cardText(question)}
            </Text>
            <View style={styles.row}>
              <Pressable
                accessibilityLabel={i18n.t('previous')}
                accessibilityRole='button'
                disabled={!index}
                onPress={() => advance(-1)}
                style={[styles.arrow, !index && { opacity: 0.35 }]}
              >
                <Ionicons name='arrow-back' size={21} color={colors.ink} />
              </Pressable>
              <Text style={styles.count}>{index + 1} / {samples.length}</Text>
              <Pressable
                accessibilityLabel={i18n.t(last ? 'tour.again' : 'next')}
                accessibilityRole='button'
                onPress={() => advance(1)}
                style={styles.arrow}
              >
                <Ionicons name={last ? 'refresh' : 'arrow-forward'} size={21} color={colors.ink} />
              </Pressable>
            </View>
          </LinearGradient>
        </Animated.View>
      </GestureDetector>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  layer: {
    position: 'absolute', top: 24, bottom: 0, left: 10, right: 10,
    backgroundColor: '#966358', borderRadius: 28, borderCurve: 'continuous',
  },
  face: {
    padding: 16, gap: 12, alignItems: 'center', justifyContent: 'center',
    borderRadius: 28, borderCurve: 'continuous',
  },
  prompt: { fontFamily: fonts.title, textAlign: 'center', color: colors.ink, paddingHorizontal: 4 },
  row: { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  count: { fontFamily: fonts.bold, color: colors.ink, fontSize: 15 },
  arrow: {
    width: 44, height: 44, borderRadius: 22, alignItems: 'center',
    justifyContent: 'center', backgroundColor: '#FFF5E77D',
  },
})
