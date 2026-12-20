import { Ionicons } from '@expo/vector-icons'
import { View, Text, StyleSheet } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { Milestone } from '@/data/activity'
import { languages } from '@/locales/i18n'
import { colors, fonts } from './UI/theme'

export function AwardNotice({ badge, language }: { badge: Milestone; language: 'en' | 'sv' }) {
  const { top } = useSafeAreaInsets()
  const i18n = languages[language]
  return (
    <View
      style={[styles.note, { top: top + 12, backgroundColor: badge.color }]}
      pointerEvents='none'
      accessibilityRole='alert'
      accessibilityLiveRegion='polite'
    >
      <Ionicons name={badge.icon} size={29} color={colors.ink} />
      <View style={{ flexShrink: 1 }}>
        <Text style={styles.label}>{i18n.t('unlocked')}</Text>
        <Text style={styles.title}>{i18n.t('badges.' + badge.id + '.name')}</Text>
      </View>
    </View>
  )
}
const styles = StyleSheet.create({
  note: {
    position: 'absolute',
    zIndex: 12,
    elevation: 10,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 24,
    flexDirection: 'row',
    gap: 14,
    alignItems: 'center',
    alignSelf: 'center',
    maxWidth: '94%',
  },
  label: { fontFamily: fonts.bold, color: colors.ink, fontSize: 13 },
  title: { fontFamily: fonts.title, color: colors.ink, fontSize: 20 },
})
