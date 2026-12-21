import { LinearGradient } from 'expo-linear-gradient'
import { useEffect } from 'react'
import Animated, { type SharedValue, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'
import { StyleSheet, Text, View } from 'react-native'
import Svg, { Circle, Defs, Ellipse, Path, RadialGradient, Stop } from 'react-native-svg'
import { Artwork } from '../UI/Artwork'
import { colors, fonts, tints } from '../UI/theme'

const covers = [
  { id: 'deep', x: -0.212, tilt: -26 },
  { id: 'wouldyourather', x: 0.212, tilt: 26 },
  { id: 'icebreakers', x: 0, tilt: -5 },
] as const

function FanCard({
  cover, size, spread,
}: {
  cover: (typeof covers)[number]
  size: number
  spread: SharedValue<number>
}) {
  const { id, x, tilt } = cover
  const front = x === 0
  const width = size * (front ? 0.45 : 0.38)
  const position = useAnimatedStyle(() => ({
    transform: [
      { translateX: x * size * spread.get() },
      { translateY: (front ? -0.035 : 0.038) * size * spread.get() },
      { rotate: String(tilt * spread.get()) + 'deg' },
    ],
  }))
  return (
    <Animated.View
      style={[styles.card, { width, height: width * 1.34, borderRadius: width * 0.14 }, position]}
    >
      <LinearGradient colors={tints[id]} style={[styles.face, { borderRadius: width * 0.13 }]}>
        <View style={[styles.rim, { borderRadius: width * 0.11 }]}>
          <Artwork id={id} size={width * 0.84} />
          {front && (
            <Text allowFontScaling={false} style={[styles.logo, { fontSize: width * 0.16 }]}>
              Sparks
            </Text>
          )}
        </View>
      </LinearGradient>
    </Animated.View>
  )
}

export function CardFan({ size, reduced }: { size: number; reduced: boolean }) {
  const spread = useSharedValue(reduced ? 1 : 0)
  useEffect(() => {
    spread.set(reduced ? 1 : withTiming(1, { duration: 540 }))
  }, [reduced, spread])

  return (
    <View
      aria-hidden
      style={{ width: size, height: size * 0.83, alignItems: 'center', justifyContent: 'center' }}
    >
      <Svg width={size} height={size * 0.83} viewBox='0 0 400 332' style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id='glow' cx='50%' cy='50%' rx='50%' ry='50%'>
            <Stop offset='0' stopColor='#FF946A' stopOpacity={0.38} />
            <Stop offset='1' stopColor='#FF946A' stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={200} cy={166} rx={200} ry={166} fill='url(#glow)' />
        <Ellipse cx={200} cy={172} rx={192} ry={107} rotation={-16} origin='200,172'
          stroke='#FFBB9A' strokeOpacity={0.27} strokeDasharray='3 6' fill='none' />
        <Path d='M64 74 Q57 66 44 65 M74 62 L67 44 M86 58 L91 47 M330 254 L345 268 M341 244 L360 247'
          fill='none' stroke='#FFAC87' strokeWidth={4} strokeLinecap='round' />
        <Path d='M315 16 Q317 43 338 44 Q317 46 315 72 Q313 46 292 44 Q313 43 315 16Z' fill='#FFE09D' />
        <Path d='M65 252 Q67 270 82 272 Q67 274 65 293 Q63 274 48 272 Q63 270 65 252Z' fill='#CEACFF' />
        <Circle cx={109} cy={301} r={4} fill={colors.peach} />
        <Circle cx={354} cy={75} r={4} fill='#EBD4FF' />
        <Circle cx={129} cy={23} r={3} fill='#FFE0AD' />
      </Svg>
      {covers.map((cover) => (
        <FanCard key={cover.id} cover={cover} size={size} spread={spread} />
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
    backgroundColor: colors.ink,
    padding: 2,
    borderCurve: 'continuous',
    boxShadow: '0px 12px 20px rgba(20, 7, 9, 0.34)',
  },
  face: { flex: 1, borderCurve: 'continuous', padding: '4%' },
  rim: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#47232447',
  },
  logo: { fontFamily: fonts.title, color: colors.ink, letterSpacing: -1 },
})
