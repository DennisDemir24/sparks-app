import { Ionicons } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Category, decks } from '@/data/questions'
import { useSparks } from '@/hooks/useSparks'
import { Artwork } from '../UI/Artwork'
import { colors, fonts, tints } from '../UI/theme'

type Props = {
  id: Category
  width: number
  layout: 'wide' | 'small' | 'row'
  open: (id: Category) => void
}

export function CategoryCard({ id, width, layout, open }: Props) {
  const { i18n, access } = useSparks()
  const small = layout === 'small'
  const row = layout === 'row'
  const badge = id === 'erotic' ? '18+' : id === 'truthordare' ? i18n.t('spicy') : null
  const size = small ? Math.min(width * 0.43, 152) : Math.min(width * 0.4, row ? 158 : 233)
  const title = i18n.t(`categories.${id}.title`)
  const subtitle = i18n.t(`categories.${id}.subtitle`)
  const count = access.full(id)
    ? i18n.t('cards', { count: decks[id].length })
    : i18n.t('plan.count', { count: access.regular[id].length, total: decks[id].length })

  return (
    <Pressable
      accessibilityRole='button'
      accessibilityLabel={[title, subtitle, count, badge].filter(Boolean).join(', ')}
      onPress={() => open(id)}
      style={({ pressed, hovered }) => ({
        width,
        transform: [{ scale: pressed ? 0.98 : hovered ? 1.012 : 1 }],
      })}
    >
      <LinearGradient
        colors={tints[id]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.card, row && styles.row, small && styles.small]}
      >
        <View style={small ? styles.smallArt : styles.art} pointerEvents='none'>
          <Artwork id={id} size={size} />
        </View>
        <View style={[styles.copy, !small && { marginRight: size * 0.82 }]}>
          <View style={[styles.tags, small && { marginRight: size * 0.75 }]}>
            <View style={styles.tag}>
              <Ionicons name='albums-outline' size={15} color={colors.ink} />
              <Text style={styles.caption}>{count}</Text>
            </View>
            {badge && (
              <View style={styles.tag}>
                <Text style={styles.caption}>{badge}</Text>
              </View>
            )}
          </View>
          <View style={small && { marginTop: size * 0.56 }}>
            <Text
              style={[
                styles.title,
                { fontSize: row ? 25 : small ? 30 : Math.min(width * 0.073, 39) },
              ]}
            >
              {title}
            </Text>
            <Text style={styles.sub}>{subtitle}</Text>
          </View>
        </View>
      </LinearGradient>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  card: { borderRadius: 30, padding: 28, minHeight: 238, overflow: 'hidden' },
  small: { padding: 23, minHeight: 236 },
  row: { padding: 18, borderRadius: 24, minHeight: 146 },
  art: { position: 'absolute', right: '2%', top: 0, bottom: 0, justifyContent: 'center' },
  smallArt: { position: 'absolute', top: 9, right: 9 },
  copy: { flexGrow: 1, justifyContent: 'space-between', gap: 13 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  tag: {
    flexDirection: 'row',
    gap: 5,
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,.39)',
  },
  caption: { color: colors.ink, fontFamily: fonts.bold, fontSize: 13 },
  title: { color: colors.ink, fontFamily: fonts.title, letterSpacing: -1 },
  sub: { color: colors.ink, fontFamily: fonts.body, fontSize: 16, marginTop: 4 },
})
