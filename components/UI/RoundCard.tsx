import { isCategory } from '@/data/questions'
import { premiumDeck } from '@/data/premium'
import { Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import { useState } from 'react'
import { View, Text, Pressable, StyleSheet } from 'react-native'
import { Round } from '@/data/progress'
import { useSparks } from '@/hooks/useSparks'

import { Artwork } from './Artwork'
import { Confirm } from './Confirm'
import { colors, fonts, tints } from './theme'

export function RoundCard({ round, compact = false }: { round: Round; compact?: boolean }) {
  const { i18n, tick, custom } = useSparks()
  const router = useRouter()
  const [confirming, setConfirming] = useState(false)
  const { id, index, order } = round
  const finished = index >= order.length
  const deck = custom.find((d) => d.id === id)
  const premium = premiumDeck(id)
  const cover = deck?.cover ?? premium?.category ?? (isCategory(id) ? id : 'icebreakers')
  const title = deck?.name ?? i18n.t(id === 'favorites' ? 'favorites' : `categories.${id}.title`)
  const progress = finished
    ? i18n.t('finished')
    : i18n.t('cardAt', { current: index + 1, total: order.length })
  const status =
    premium && order.length === premium.preview.length
      ? `${i18n.t('premium.preview')} · ${progress}`
      : progress
  const accent = id === 'favorites' ? colors.peach : tints[deck?.color ?? cover][0]
  function play(restart = false) {
    tick()
    const params = deck ? { id: 'custom', deck: id } : { id }
    router.push({ pathname: '/game/[id]', params: restart ? { ...params, restart: '1' } : params })
  }
  return (
    <View style={styles.container}>
      <Pressable
        onPress={() => play()}
        accessibilityRole='button'
        accessibilityLabel={`${i18n.t(finished ? 'replay' : 'resume')} ${title}, ${status}`}
        style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}
      >
        <View style={[styles.art, { backgroundColor: accent }]}>
          {id === 'favorites' ? (
            <Ionicons name='heart' size={29} color={colors.ink} />
          ) : (
            <Artwork id={premium?.id ?? cover} size={53} />
          )}
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          {compact && <Text style={[styles.eyebrow, { color: accent }]}>{i18n.t('continue')}</Text>}
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.meta}>{status}</Text>
          {!finished && (
            <View style={styles.track}>
              <View
                style={{
                  height: 4,
                  backgroundColor: accent,
                  width: `${((index + 1) * 100) / order.length}%`,
                }}
              />
            </View>
          )}
        </View>
        <View style={[styles.play, { backgroundColor: accent }]}>
          <Ionicons name={finished ? 'refresh' : 'play'} size={19} color={colors.ink} />
        </View>
      </Pressable>
      {!finished && !compact && (
        <Pressable
          accessibilityRole='button'
          accessibilityLabel={i18n.t('restart') + ' ' + title}
          onPress={() => setConfirming(true)}
          style={styles.reset}
        >
          <Ionicons name='refresh' size={20} color={colors.muted} />
          <Text style={styles.meta}>{i18n.t('restart')}</Text>
        </Pressable>
      )}
      {confirming && (
        <Confirm
          label={i18n.t('restart')}
          body={i18n.t('startOver')}
          cancel={() => setConfirming(false)}
          confirm={() => {
            setConfirming(false)
            play(true)
          }}
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { backgroundColor: colors.panel, borderRadius: 24 },
  row: { flexDirection: 'row', alignItems: 'center', padding: 15, gap: 13 },
  art: { height: 58, width: 58, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  title: { fontFamily: fonts.title, fontSize: 21, color: colors.cream },
  eyebrow: { fontFamily: fonts.bold, textTransform: 'uppercase', letterSpacing: 1, fontSize: 12 },
  meta: { fontFamily: fonts.body, fontSize: 15, color: colors.muted },
  play: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  track: {
    height: 4,
    borderRadius: 3,
    overflow: 'hidden',
    backgroundColor: '#594649',
    maxWidth: 320,
    marginTop: 4,
  },
  reset: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 45,
    borderTopWidth: 1,
    borderColor: '#49383B',
  },
})
