import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'expo-router'
import { AppState } from 'react-native'
import type { Settings } from '@/data/progress'
import { languages } from '@/locales/i18n'
import { listenForReminder, syncReminder } from '@/utils/reminders'

export function useReminders(settings: Settings | undefined, disable: () => void) {
  const [error, setError] = useState('')
  const [refresh, setRefresh] = useState(0)
  const queue = useRef(Promise.resolve())
  const router = useRouter()
  const language = settings?.language
  const hour = settings?.reminder
  useEffect(() => {
    if (!language) return
    return listenForReminder(() => router.dismissTo('/'))
  }, [router, language])
  useEffect(() => {
    if (hour === undefined) return
    const active = AppState.addEventListener('change', (state) => {
      if (state === 'active') setRefresh((n) => n + 1)
    })
    return () => active.remove()
  }, [hour])
  useEffect(() => {
    if (!language) return
    let active = true
    // Serialize scheduling with cancellation when the time or language changes rapidly.
    queue.current = queue.current.then(async () => {
      if (!active) return
      if (hour !== undefined) setError('')
      try {
        const ok = await syncReminder(hour, languages[language].t('reminderText'))
        if (!ok && active) {
          setError('reminderBlocked')
          disable()
        }
      } catch {
        if (!active) return
        setError('reminderFailed')
        if (hour !== undefined) disable()
      }
    })
    return () => {
      active = false
    }
  }, [hour, language, refresh, disable])
  return error
}
