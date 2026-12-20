import { Pressable, StyleSheet, View } from 'react-native'
import { categories, Category } from '@/data/questions'
import { useSparks } from '@/hooks/useSparks'
import { Artwork } from './Artwork'
import { colors, tints } from './theme'
import { Ionicons } from '@expo/vector-icons'

export function DesignPicker({
  value,
  choose,
  art = false,
}: {
  value: Category
  choose: (id: Category) => void
  art?: boolean
}) {
  const { i18n } = useSparks()
  return (
    <View style={styles.row}>
      {categories.map((id, i) => (
        <Pressable
          key={id}
          accessibilityRole='button'
          accessibilityLabel={i18n.t((art ? 'avatars.' : 'swatches.') + i)}
          accessibilityState={{ selected: id === value }}
          onPress={() => choose(id)}
          style={[styles.option, id === value && { borderColor: colors.cream }]}
        >
          <View style={[styles.dot, { backgroundColor: art ? colors.panel : tints[id][1] }]}>
            {art ? (
              <Artwork id={id} size={39} />
            ) : (
              id === value && <Ionicons name='checkmark' size={22} color={colors.ink} />
            )}
          </View>
        </Pressable>
      ))}
    </View>
  )
}
const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 6, flexWrap: 'wrap', justifyContent: 'center' },
  option: { padding: 2, borderWidth: 2, borderColor: 'transparent', borderRadius: 26 },
  dot: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
})
