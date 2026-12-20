import { Ionicons } from '@expo/vector-icons'
import { Pressable, StyleSheet, Text } from 'react-native'
import { useSparks } from '@/hooks/useSparks'
import { colors, fonts } from './theme'

export function LanguageSwitch() {
  const { settings, update, tick } = useSparks()
  const language = settings.language === 'en' ? 'sv' : 'en'
  const label = language === 'sv' ? 'Svenska' : 'English'
  return (
    <Pressable
      accessibilityRole='button'
      accessibilityLabel={label}
      onPress={() => {
        tick()
        update({ language })
      }}
      style={({ pressed }) => [styles.switch, pressed && { opacity: 0.7 }]}
    >
      <Ionicons name='globe-outline' color={colors.peach} size={19} />
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  )
}
const styles = StyleSheet.create({
  switch: {
    backgroundColor: colors.panel,
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    borderRadius: 24,
    paddingHorizontal: 12,
  },
  label: { color: colors.cream, fontFamily: fonts.bold, fontSize: 14 },
})
