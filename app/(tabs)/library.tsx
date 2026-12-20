import { ShareCard } from '@/components/UI/ShareCard'
import { useRouter } from 'expo-router'
import { useState } from 'react'
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Button } from '@/components/UI/Controls'
import { RoundCard } from '@/components/UI/RoundCard'
import { Artwork, Spark } from '@/components/UI/Artwork'
import { colors, fonts, tints } from '@/components/UI/theme'
import { CustomDecks } from '@/components/CustomDecks'
import { useSparks } from '@/hooks/useSparks'
import { previewById } from '@/data/premium'

export default function Library() {
  const { i18n, cardText, questionsById, custom, ids, rounds, tick, toggle, access } = useSparks()
  const [section, setSection] = useState<'favorites' | 'recent' | 'custom'>('favorites')
  const router = useRouter()
  const saved = section === 'favorites'
  const inProgress = rounds.some((r) => r.id === 'favorites' && r.index < r.order.length)
  return (
    <SafeAreaView edges={['top']} style={styles.page}>
      <View style={styles.header}>
        <View style={styles.row}>
          <Spark size={32} />
          <Text accessibilityRole='header' style={styles.title}>
            {i18n.t('library')}
          </Text>
        </View>
        {__DEV__ && access.plan !== 'free' && (
          <Text style={styles.deck}>{i18n.t('plan.temporary')}</Text>
        )}
        <View style={styles.tabs}>
          {(['favorites', 'custom', 'recent'] as const).map((key) => (
            <Pressable
              key={key}
              accessibilityRole='tab'
              accessibilityState={{ selected: section === key }}
              onPress={() => setSection(key)}
              style={[styles.tab, section === key && styles.active]}
            >
              <Text style={[styles.label, section === key && { color: colors.ink }]}>
                {i18n.t(key)}
                {key === 'favorites' && ids.length > 0 ? ' · ' + ids.length : ''}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
      {section === 'custom' ? (
        <CustomDecks />
      ) : (
        <FlatList
          key={section}
          contentContainerStyle={styles.list}
          data={saved ? ids : rounds.map((r) => r.id)}
          keyExtractor={String}
          ListHeaderComponent={
            saved && ids.length > 0 ? (
              <Button
                icon='play'
                primary
                label={i18n.t(inProgress ? 'continue' : 'playSaved')}
                onPress={() => router.push('/game/favorites')}
              />
            ) : null
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Artwork id={saved ? 'deep' : 'icebreakers'} size={140} />
              <Text style={styles.headline}>{i18n.t(saved ? 'empty' : 'noGames')}</Text>
              <Text style={styles.help}>{i18n.t(saved ? 'emptyBody' : 'recentHelp')}</Text>
              <Button
                icon='compass-outline'
                label={i18n.t('home')}
                primary
                onPress={() => router.navigate('/')}
              />
            </View>
          }
          renderItem={({ item, index }) => {
            if (typeof item !== 'number') return <RoundCard round={rounds[index]} />
            const question = questionsById.get(item)
            if (!question) return null
            const premiumId = (previewById.get(item) ?? access.extras.get(item))?.premiumId
            const owner =
              item < 0 ? custom.find((d) => d.cards.some((q) => q.id === item)) : undefined
            return (
              <View style={[styles.row, styles.card]}>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[styles.deck, { color: tints[owner?.color ?? question.category][1] }]}
                  >
                    {owner?.name ??
                      (item < 0
                        ? i18n.t('custom')
                        : i18n.t(`categories.${premiumId ?? question.category}.title`))}
                  </Text>
                  <Text style={styles.question}>{cardText(question)}</Text>
                </View>
                <View>
                  <ShareCard
                    question={question}
                    cover={owner?.cover ?? premiumId}
                    color={owner?.color}
                  />
                  <Button
                    iconOnly
                    icon='heart'
                    selected
                    label={i18n.t('remove')}
                    onPress={() => {
                      tick()
                      toggle(item)
                    }}
                  />
                </View>
              </View>
            )
          }}
        />
      )}
    </SafeAreaView>
  )
}
const styles = StyleSheet.create({
  page: { flex: 1, width: '100%', maxWidth: 720, alignSelf: 'center' },
  header: { padding: 20, paddingBottom: 0, gap: 20 },
  row: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  title: { color: colors.cream, fontFamily: fonts.title, fontSize: 36, flexShrink: 1 },
  tabs: { backgroundColor: colors.panel, borderRadius: 26, padding: 4, flexDirection: 'row' },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 46,
    padding: 5,
    borderRadius: 23,
  },
  active: { backgroundColor: colors.peach },
  label: { color: colors.muted, textAlign: 'center', fontFamily: fonts.bold, fontSize: 14 },
  list: { padding: 20, gap: 14, flexGrow: 1 },
  empty: { alignItems: 'center', justifyContent: 'center', flex: 1, gap: 12, paddingBottom: 38 },
  headline: { fontFamily: fonts.title, color: colors.cream, textAlign: 'center', fontSize: 28 },
  help: {
    fontFamily: fonts.body,
    color: colors.muted,
    fontSize: 17,
    textAlign: 'center',
    maxWidth: 330,
    marginBottom: 14,
  },
  card: { padding: 18, paddingRight: 10, borderRadius: 24, backgroundColor: colors.panel },
  deck: { fontFamily: fonts.bold, fontSize: 15 },
  question: { color: colors.cream, fontFamily: fonts.body, fontSize: 19, marginTop: 6 },
})
