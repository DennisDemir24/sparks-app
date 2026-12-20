import { Ionicons } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { PremiumId, visiblePremiumDecks } from '@/data/premium'
import { useSparks } from '@/hooks/useSparks'
import { Artwork } from '../UI/Artwork'
import { colors, fonts, tints } from '../UI/theme'

export function PremiumShelf({ wide, open }: { wide: boolean; open: (id: PremiumId) => void }) {
  const { i18n, settings, access } = useSparks()
  return (
    <View style={styles.section}>
      <View style={styles.heading}>
        <Ionicons name='diamond' size={23} color='#FFCF81' />
        <Text accessibilityRole='header' style={styles.title}>
          {i18n.t('premium.title')}
        </Text>
      </View>
      <View style={styles.grid}>
        {visiblePremiumDecks(settings.hideAdult).map(({ id, category, preview, total }) => {
          const accent = tints[category][0]
          const title = i18n.t(`categories.${id}.title`)
          const subtitle = i18n.t(`categories.${id}.subtitle`)
          const count = access.full(id)
            ? i18n.t('cards', { count: total })
            : i18n.t('premium.sample', { count: preview.length, total })
          const adult = category === 'erotic'
          return (
            <Pressable
              key={id}
              accessibilityRole='button'
              accessibilityLabel={[title, adult && '18+', subtitle, count]
                .filter(Boolean)
                .join(', ')}
              onPress={() => open(id)}
              style={({ pressed }) => [
                styles.tile,
                wide && styles.wide,
                pressed && { opacity: 0.75 },
              ]}
            >
              <LinearGradient
                colors={[accent + '30', colors.panel]}
                start={{ x: 0, y: 0 }}
                end={{ x: 0.9, y: 1 }}
                style={[styles.card, { borderColor: accent + '45' }]}
              >
                <View style={[styles.art, { backgroundColor: accent }]}>
                  <Artwork id={id} size={72} />
                </View>
                <View style={styles.copy}>
                  <Text style={styles.name}>
                    {title}
                    {adult ? ' · 18+' : ''}
                  </Text>
                  <Text style={styles.subtitle}>{subtitle}</Text>
                  <View style={styles.meta}>
                    <Ionicons
                      name={access.full(id) ? 'checkmark-circle' : 'lock-closed'}
                      size={14}
                      color={accent}
                    />
                    <Text style={[styles.count, { color: accent }]}>{count}</Text>
                  </View>
                </View>
                <Ionicons name='chevron-forward' size={20} color={accent} />
              </LinearGradient>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  section: { marginTop: 32, gap: 18 },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { fontFamily: fonts.title, fontSize: 28, color: colors.cream, flexShrink: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 14 },
  tile: { width: '100%' },
  wide: { width: '49%' },
  card: {
    flexDirection: 'row',
    flex: 1,
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 24,
    padding: 16,
    gap: 12,
  },
  art: { width: 72, height: 78, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  copy: { flex: 1, gap: 4 },
  name: { fontFamily: fonts.title, color: colors.cream, fontSize: 22 },
  subtitle: { fontFamily: fonts.body, color: colors.muted, fontSize: 15 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 6 },
  count: { fontFamily: fonts.bold, fontSize: 14, flexShrink: 1 },
})
