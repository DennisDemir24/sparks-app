import { Pressable, StyleSheet, Text, View } from 'react-native'
import { company, moods } from '@/data/discover'
import { useSparks } from '@/hooks/useSparks'
import { colors, fonts } from './UI/theme'

const groups = [
  ['withWhom', 'withWhom', company],
  ['mood', 'vibe', moods],
] as const
export function Preferences() {
  const { i18n, settings, update } = useSparks()
  return (
    <View style={styles.box}>
      {groups.map(([key, label, options]) => (
        <View key={key} style={{ gap: 10 }}>
          <Text style={styles.label}>{i18n.t(label)}</Text>
          <View style={styles.row}>
            {options.map((option) => {
              const checked = settings[key] === option
              return (
                <Pressable
                  key={option}
                  accessibilityRole='button'
                  accessibilityState={{ selected: checked }}
                  style={[styles.chip, checked && styles.selected]}
                  onPress={() => update({ [key]: checked ? undefined : option })}
                >
                  <Text style={[styles.text, checked && { color: colors.ink }]}>
                    {i18n.t(option)}
                  </Text>
                </Pressable>
              )
            })}
          </View>
        </View>
      ))}
      <Text style={styles.hint}>{i18n.t('choiceHint')}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  box: { backgroundColor: colors.panel, padding: 18, gap: 20, borderRadius: 24 },
  label: { fontFamily: fonts.bold, fontSize: 17, color: colors.cream },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  chip: {
    justifyContent: 'center',
    paddingHorizontal: 14,
    minHeight: 44,
    borderRadius: 24,
    backgroundColor: colors.bg,
  },
  selected: { backgroundColor: colors.peach },
  text: { fontFamily: fonts.bold, fontSize: 15, color: colors.cream },
  hint: { fontFamily: fonts.body, fontSize: 15, color: colors.muted },
})
