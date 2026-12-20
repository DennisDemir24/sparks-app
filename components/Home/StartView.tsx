import { LanguageSwitch } from '../UI/LanguageSwitch'
import { Highlights } from './Highlights'
import { useSparks } from '@/hooks/useSparks'
import { RoundCard } from '../UI/RoundCard'
import { useRouter } from 'expo-router'
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { categories, Category, decks } from '@/data/questions'

import { Artwork, Spark } from '../UI/Artwork'
import { Button } from '../UI/Controls'
import { colors, fonts, tints } from '../UI/theme'
import { CategoryCard } from './CategoryCard'
import { PremiumShelf } from './PremiumShelf'
import type { PremiumId } from '@/data/premium'

export function StartView() {
  const router = useRouter()
  const { i18n, settings, rounds, tick, access, tryPlan } = useSparks()
  const active = rounds.find((r) => r.index < r.order.length)
  const visible = categories.filter((id) => !settings.hideAdult || id !== 'erotic')
  const { width, fontScale } = useWindowDimensions()
  const large = width >= 960 && fontScale <= 1.25
  const mobile = width < 720
  const padding = mobile ? 18 : 40
  const gap = large ? 20 : 14
  const available = Math.max(0, Math.min(width - padding * 2, large ? 1120 : 640))

  function open(id: Category | PremiumId) {
    tick()
    router.push({ pathname: '/game/[id]', params: { id } })
  }

  function surprise() {
    // Keep adult and spicy decks opt-in.
    const options = categories.filter(
      (id) => id !== 'erotic' && id !== 'truthordare' && decks[id].length,
    )
    if (options.length) open(options[Math.floor(Math.random() * options.length)])
  }

  return (
    <SafeAreaView style={styles.page} edges={['top']}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: mobile ? 18 : 35 }]}>
        <View style={{ width: available }}>
          <View style={styles.line}>
            <View style={styles.brand}>
              <Spark size={mobile ? 32 : 40} />
              <Text style={[styles.logo, mobile && { fontSize: width < 360 ? 23 : 30 }]}>
                Sparks
              </Text>
            </View>
            <View style={styles.line}>
              <LanguageSwitch />
              <Pressable
                accessibilityRole='button'
                accessibilityLabel={i18n.t('profile')}
                onPress={() => router.navigate('/profile')}
                style={styles.account}
              >
                {settings.name.trim().length > 0 && width >= 540 && (
                  <Text numberOfLines={1} style={styles.name}>
                    {settings.name.trim()}
                  </Text>
                )}
                <View style={[styles.avatar, { backgroundColor: tints[settings.avatar][0] }]}>
                  <Artwork id={settings.avatar} size={44} />
                </View>
              </Pressable>
            </View>
          </View>
          {__DEV__ && access.plan !== 'free' && (
            <View style={{ marginTop: 16 }}>
              <Button
                icon='flask-outline'
                label={i18n.t('plan.end')}
                onPress={() => tryPlan('free')}
              />
            </View>
          )}
          <Highlights wide={large} open={open} />
          {active && (
            <View style={{ marginTop: 20 }}>
              <RoundCard round={active} compact />
            </View>
          )}
          <View
            style={[styles.line, { marginTop: mobile ? 20 : 26, marginBottom: mobile ? 18 : 30 }]}
          >
            <Text
              accessibilityRole='header'
              style={[
                styles.title,
                { fontSize: mobile ? (settings.language === 'sv' ? 30 : 34) : large ? 48 : 40 },
              ]}
            >
              {i18n.t('mood')}
              <Text style={styles.emphasis}>{i18n.t('emphasis')}</Text>
            </Text>
            <Button
              primary
              icon='dice-outline'
              label={i18n.t('surprise')}
              iconOnly={mobile}
              onPress={surprise}
            />
          </View>
          <View style={[styles.grid, { gap }]}>
            {visible.map((id, i) => {
              const columns = !large ? 1 : i < 2 || visible.length === 4 ? 2 : 3
              return (
                <CategoryCard
                  key={id}
                  id={id}
                  open={open}
                  layout={!large ? 'row' : columns === 2 ? 'wide' : 'small'}
                  width={Math.floor((available - gap * (columns - 1)) / columns)}
                />
              )
            })}
          </View>
          <PremiumShelf open={open} wide={large} />
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  account: { flexDirection: 'row', alignItems: 'center', gap: 10, maxWidth: 158 },
  name: { fontFamily: fonts.bold, color: colors.cream, fontSize: 17, flexShrink: 1 },
  avatar: {
    height: 48,
    width: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  page: { flex: 1, backgroundColor: colors.bg },
  content: { alignItems: 'center', paddingBottom: 38 },
  line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 9, flexShrink: 1 },
  logo: {
    color: colors.cream,
    fontFamily: fonts.title,
    fontSize: 38,
    letterSpacing: -1.5,
    flexShrink: 1,
  },
  title: { color: colors.cream, fontFamily: fonts.title, letterSpacing: -1.5, flexShrink: 1 },
  emphasis: { color: colors.peach, fontFamily: fonts.italic },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
})
