import { Category } from '@/data/questions'
import * as Haptics from 'expo-haptics'
import { Platform } from 'react-native'

export const colors = {
  bg: '#20181B',
  panel: '#35292C',
  ink: '#301B22',
  cream: '#FFF5E7',
  peach: '#FF997C',
  muted: '#CFBDB6',
}
export const fonts = {
  body: 'DMSans_500Medium',
  bold: 'DMSans_700Bold',
  title: 'Fraunces_700Bold',
  italic: 'Fraunces_700Bold_Italic',
}
export const tints: Record<Category, readonly [string, string]> = {
  icebreakers: ['#FFE39D', '#FFCA75'],
  deep: ['#DFCCFF', '#C2A3F0'],
  wouldyourather: ['#FFD3B4', '#FFA486'],
  truthordare: ['#FFA191', '#FF7766'],
  erotic: ['#FFBCD0', '#F292AE'],
}

export function tick(success = false) {
  if (Platform.OS === 'web') return
  const feedback = success
    ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    : Haptics.selectionAsync()
  feedback.catch(() => {}) // Some devices do not support haptics.
}
