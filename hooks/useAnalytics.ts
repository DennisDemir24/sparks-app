import AsyncStorage from '@react-native-async-storage/async-storage'
import { uuid } from 'expo-modules-core'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Platform } from 'react-native'
import { createAnalytics } from '@/services/analytics'

export function useAnalytics() {
  const [analytics] = useState(() =>
    createAnalytics({
      storage: AsyncStorage,
      newId: uuid.v4,
      gameId: uuid.v5,
      platform: Platform.OS,
      development: __DEV__,
      token: __DEV__
        ? process.env.EXPO_PUBLIC_POSTHOG_DEV_TOKEN
        : process.env.EXPO_PUBLIC_POSTHOG_TOKEN,
      request: fetch,
    }),
  )
  const [enabled, setEnabled] = useState(false)
  const [error, setError] = useState(false)
  const [busy, setBusy] = useState(true)
  const latest = useRef(0)

  const sync = useCallback(async (action: 'restore' | 'enable' | 'disable') => {
    const version = ++latest.current
    setBusy(true)
    if (action === 'disable') setEnabled(false)
    try {
      const next = await analytics.sync(action)
      if (version === latest.current) {
        setEnabled(next)
        setError(false)
      }
    } catch {
      if (version === latest.current) setError(true)
    } finally {
      if (version === latest.current) setBusy(false)
    }
  }, [analytics])

  useEffect(() => {
    void sync('restore')
    return () => {
      latest.current++
      analytics.stop()
    }
  }, [analytics, sync])

  return {
    enabled,
    busy,
    error,
    configured: analytics.configured,
    gameplay: analytics.gameplay,
    paywall: analytics.paywall,
    newGameKey: analytics.newGameKey,
    update: (value: boolean) => sync(value ? 'enable' : 'disable'),
  }
}
