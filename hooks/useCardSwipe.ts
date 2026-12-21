import { Gesture } from 'react-native-gesture-handler'
import { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'

// Key the caller by card ID so each new card starts with a fresh offset.
export function useCardSwipe(
  index: number,
  width: number,
  reduced: boolean,
  move: (direction: number) => void,
) {
  const offset = useSharedValue(0)
  const leaving = useSharedValue(false)
  const threshold = Math.min(width * 0.21, 100)

  function advance(direction: number) {
    'worklet'
    if (leaving.get() || (direction < 0 && !index)) return
    leaving.set(true)
    offset.set(
      withTiming(-direction * Math.min(width, 550), { duration: reduced ? 0 : 185 }, (finished) => {
        if (finished) scheduleOnRN(move, direction)
      }),
    )
  }

  const pan = Gesture.Pan()
    .activeOffsetX([-12, 12])
    .failOffsetY([-14, 14])
    .onUpdate((event) => {
      if (!leaving.get()) {
        const x = event.translationX
        offset.set(!index && x > 0 ? x * 0.13 : x)
      }
    })
    .onEnd((event) => {
      if (Math.abs(event.translationX) >= threshold || Math.abs(event.velocityX) > 750) {
        advance(event.translationX < 0 ? 1 : -1)
      }
    })
    .onFinalize(() => {
      if (!leaving.get()) offset.set(withTiming(0, { duration: 130 }))
    })

  const drag = useAnimatedStyle(() => ({
    transform: [
      { translateX: offset.get() },
      { rotate: `${reduced ? 0 : offset.get() * 0.035}deg` },
    ],
    opacity: 1 - Math.min(1, Math.abs(offset.get()) / Math.min(width, 500)),
  }))

  return { pan, drag, advance }
}
