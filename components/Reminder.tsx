import { Ionicons } from '@expo/vector-icons'
import { useState } from 'react'
import { Platform, Pressable, StyleSheet, Switch, Text, View } from 'react-native'
import { useSparks } from '@/hooks/useSparks'
import { allowReminders, supported } from '@/utils/reminders'
import { colors, fonts } from './UI/theme'

export function Reminder() {
  const { settings, update, i18n, reminderError } = useSparks()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const enabled = settings.reminder !== undefined
  async function toggle(on: boolean) {
    setError('')
    if (!on) {
      update({ reminder: undefined })
      return
    }
    setBusy(true)
    try {
      if (await allowReminders()) update({ reminder: 19 })
      else setError('reminderBlocked')
    } catch {
      setError('reminderFailed')
    } finally {
      setBusy(false)
    }
  }
  return (
    <View style={styles.box}>
      <View style={styles.row}>
        <Ionicons name='notifications-outline' color={colors.peach} size={22} />
        <Text style={styles.label}>{i18n.t('reminder')}</Text>
        <Switch
          disabled={!supported || busy}
          value={enabled}
          onValueChange={toggle}
          accessibilityLabel={i18n.t('reminder')}
          trackColor={{ false: '#665559', true: colors.peach }}
          thumbColor={colors.cream}
          {...(Platform.OS === 'web' ? { activeThumbColor: colors.cream } : {})}
        />
      </View>
      <Text style={styles.help}>
        {i18n.t(
          !supported ? 'notSupported' : Platform.OS === 'web' ? 'webReminder' : 'reminderInfo',
        )}
      </Text>
      {enabled && (
        <>
          <Text style={styles.help}>{i18n.t('reminderTime')}</Text>
          <View style={styles.times}>
            {[9, 14, 19, 21].map((hour) => {
              const selected = settings.reminder === hour
              return (
                <Pressable
                  key={hour}
                  accessibilityRole='radio'
                  accessibilityState={{ checked: selected }}
                  style={[styles.time, selected && { backgroundColor: colors.peach }]}
                  onPress={() => update({ reminder: hour })}
                >
                  <Text style={[styles.hour, selected && { color: colors.ink }]}>
                    {String(hour).padStart(2, '0')}:00
                  </Text>
                </Pressable>
              )
            })}
          </View>
        </>
      )}
      {!!(error || reminderError) && (
        <Text accessibilityRole='alert' style={[styles.help, { color: colors.peach }]}>
          {i18n.t(error || reminderError)}
        </Text>
      )}
    </View>
  )
}
const styles = StyleSheet.create({
  box: { gap: 10, borderTopWidth: 1, borderColor: '#584247', paddingTop: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  label: { fontFamily: fonts.bold, color: colors.cream, fontSize: 16, flex: 1 },
  help: { fontFamily: fonts.body, fontSize: 15, color: colors.muted },
  times: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  time: {
    backgroundColor: colors.bg,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    flexGrow: 1,
    borderRadius: 24,
    paddingHorizontal: 9,
  },
  hour: { fontFamily: fonts.bold, color: colors.cream, fontSize: 15 },
})
