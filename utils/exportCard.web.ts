import type { View } from 'react-native'
import { toBlob } from 'html-to-image'

export const canShare =
  typeof navigator !== 'undefined' &&
  typeof navigator.share === 'function' &&
  typeof navigator.canShare === 'function'
export async function exportCard(view: View, story: boolean, share: boolean) {
  const blob = await toBlob(view as unknown as HTMLElement, {
    canvasWidth: 1080,
    canvasHeight: story ? 1920 : 1080,
    pixelRatio: 1,
  })
  if (!blob) return 'shareError'
  const file = new File([blob], story ? 'sparks-story.png' : 'sparks.png', { type: 'image/png' })
  if (share && canShare && navigator.canShare({ files: [file] })) {
    await navigator.share({ files: [file] })
    return ''
  }
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = file.name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
  return 'imageReady'
}
