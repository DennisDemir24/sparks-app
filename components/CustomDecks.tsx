import { Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import { useState } from 'react'
import { FlatList, View, Text, Pressable, StyleSheet } from 'react-native'
import { copyDeck, CustomDeck } from '@/data/custom'
import { useSparks } from '@/hooks/useSparks'
import { Artwork } from './UI/Artwork'
import { Button } from './UI/Controls'
import { Confirm } from './UI/Confirm'
import { colors, fonts, tints } from './UI/theme'
import { Paywall } from './Game/Paywall'
import type { PaywallSession } from '@/services/paywall'

export function CustomDecks() {
  const { i18n, custom, putDeck, deleteDeck, tick, rounds, canCreateDeck, openPaywall } = useSparks()
  const [session, setSession] = useState<PaywallSession | null>(null)
  const [removing, setRemoving] = useState<CustomDeck | null>(null)
  const router = useRouter()
  return (
    <>
      <FlatList
        contentContainerStyle={styles.list}
        data={custom}
        keyExtractor={(d) => d.id}
        ListHeaderComponent={
          <Button
            primary
            icon={canCreateDeck ? 'add' : 'lock-closed'}
            label={i18n.t(canCreateDeck ? 'newDeck' : 'plan.moreDecks')}
            onPress={() => {
              if (canCreateDeck) router.push('/deck')
              else setSession(openPaywall({ source: 'custom_create' }))
            }}
          />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Artwork id='wouldyourather' size={150} />
            <Text style={styles.heading}>{i18n.t('deckEmpty')}</Text>
            <Text style={styles.help}>{i18n.t('deckIntro')}</Text>
          </View>
        }
        renderItem={({ item: d }) => {
          const active = rounds.find((r) => r.id === d.id && r.index < r.order.length)
          const count = d.cards.length
          return (
            <View style={styles.box}>
              <Pressable
                accessibilityRole='button'
                accessibilityLabel={i18n.t(active ? 'resume' : 'play') + ' ' + d.name}
                style={[styles.row, { backgroundColor: tints[d.color][0] }]}
                onPress={() => {
                  tick()
                  router.push({ pathname: '/game/[id]', params: { id: 'custom', deck: d.id } })
                }}
              >
                <Artwork id={d.cover} size={66} />
                <View style={{ flex: 1, gap: 5 }}>
                  <Text style={styles.title}>{d.name}</Text>
                  <Text style={styles.count}>
                    {active
                      ? i18n.t('cardAt', { current: active.index + 1, total: active.order.length })
                      : i18n.t(count === 1 ? 'oneCard' : 'cards', { count })}
                    {d.cards.some((q) => q.category === 'erotic') ? ' · 18+' : ''}
                  </Text>
                </View>
                <Ionicons name='play-circle' size={42} color={colors.ink} />
              </Pressable>
              <View style={styles.actions}>
                <Button
                  icon='pencil-outline'
                  iconOnly
                  label={i18n.t('editDeck') + ' ' + d.name}
                  onPress={() => router.push({ pathname: '/deck', params: { id: d.id } })}
                />
                <Button
                  icon='copy-outline'
                  iconOnly
                  label={i18n.t('duplicate') + ' ' + d.name}
                  onPress={() => {
                    tick()
                    if (!canCreateDeck || !putDeck(copyDeck(d, i18n.t('copy') + ' ' + d.name))) {
                      const adult = d.cards.some((q) => q.category === 'erotic')
                      setSession(openPaywall({ source: adult ? 'private' : 'custom_duplicate' }))
                    }
                  }}
                />
                <Button
                  icon='trash-outline'
                  iconOnly
                  label={i18n.t('removeDeck') + ' ' + d.name}
                  onPress={() => setRemoving(d)}
                />
              </View>
            </View>
          )
        }}
      />
      {session && <Paywall session={session} dismiss={() => setSession(null)} />}
      {removing && (
        <Confirm
          label={i18n.t('removeDeck')}
          body={i18n.t('removeInfo')}
          cancel={() => setRemoving(null)}
          confirm={() => {
            deleteDeck(removing.id)
            setRemoving(null)
          }}
        />
      )}
    </>
  )
}
const styles = StyleSheet.create({
  list: { padding: 20, gap: 16, flexGrow: 1 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingBottom: 36 },
  heading: { fontFamily: fonts.title, fontSize: 28, color: colors.cream },
  help: {
    fontFamily: fonts.body,
    fontSize: 17,
    color: colors.muted,
    textAlign: 'center',
    maxWidth: 340,
  },
  box: { borderRadius: 24, backgroundColor: colors.panel, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 24 },
  title: { fontFamily: fonts.title, color: colors.ink, fontSize: 23 },
  count: { fontFamily: fonts.bold, color: colors.ink, fontSize: 15 },
  actions: { flexDirection: 'row', justifyContent: 'space-evenly', paddingVertical: 3 },
})
