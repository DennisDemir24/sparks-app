import { PixelRatio, Platform, View } from 'react-native'
import { captureRef, releaseCapture } from 'react-native-view-shot'
import * as MediaLibrary from 'expo-media-library'
import * as Sharing from 'expo-sharing'

export const canShare = true
export async function exportCard(view: View, story: boolean, share: boolean) {
  const scale = Platform.OS === 'ios' ? PixelRatio.get() : 1
  const uri = await captureRef(view, {
    format: 'png',
    width: 1080 / scale,
    height: (story ? 1920 : 1080) / scale,
  })
  try {
    if (share) {
      if (!(await Sharing.isAvailableAsync())) return 'shareError'
      await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png' })
      return ''
    }
    if (Platform.OS === 'ios' || (Platform.OS === 'android' && Platform.Version < 30)) {
      const permission = await MediaLibrary.requestPermissionsAsync(true)
      if (!permission.granted) return 'photoPermission'
    }
    await MediaLibrary.saveToLibraryAsync(uri)
    return 'imageReady'
  } finally {
    releaseCapture(uri)
  }
}
