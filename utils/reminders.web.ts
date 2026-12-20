export const supported =
  typeof window !== 'undefined' &&
  typeof window.Notification === 'function' &&
  typeof window.Notification.requestPermission === 'function'
let timer: ReturnType<typeof setTimeout> | undefined
let onOpen: (() => void) | undefined

export function listenForReminder(open: () => void) {
  onOpen = open
  return () => {
    onOpen = undefined
    clearTimeout(timer)
  }
}
export async function allowReminders() {
  return supported && (await Notification.requestPermission()) === 'granted'
}
export async function syncReminder(hour: number | undefined, body: string) {
  clearTimeout(timer)
  if (hour === undefined) return true
  if (!supported || Notification.permission !== 'granted') return false
  function schedule(at: number) {
    const now = new Date()
    const next = new Date(now.getFullYear(), now.getMonth(), now.getDate(), at)
    if (next <= now) next.setDate(next.getDate() + 1)
    timer = setTimeout(() => {
      if (Notification.permission !== 'granted') return
      if (new Date().toDateString() === next.toDateString()) {
        const notice = new Notification('Sparks', { body, tag: 'sparks-daily', silent: true })
        notice.onclick = () => {
          window.focus()
          onOpen?.()
          notice.close()
        }
      }
      schedule(at)
    }, next.getTime() - now.getTime())
  }
  schedule(hour)
  return true
}
