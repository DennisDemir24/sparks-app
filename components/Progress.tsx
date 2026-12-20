import { Ionicons } from '@expo/vector-icons'
import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { categories } from '@/data/questions'
import { localDay, milestones, streakToday } from '@/data/activity'
import { useSparks } from '@/hooks/useSparks'
import { colors, fonts } from './UI/theme'

export function Progress() {
  const { i18n, activity, settings, date } = useSparks()
  const [open, setOpen] = useState(false)
  const badges = milestones(activity)
  const earned = badges.filter((b) => b.value >= b.goal).length
  const streak = streakToday(activity, localDay(date))
  const favorite = categories
    .filter((id) => activity.byCategory[id] && (!settings.hideAdult || id !== 'erotic'))
    .sort((a, b) => (activity.byCategory[b] ?? 0) - (activity.byCategory[a] ?? 0))[0]
  const data = [
    ['streakStat', streak, 'flame', '#FFAA79'],
    ['gamesStat', activity.games, 'flag', '#D8BCFF'],
    ['cardsStat', activity.cards, 'albums', '#FFDA89'],
  ] as const
  return (
    <>
      <Text style={styles.heading}>{i18n.t('progress')}</Text>
      <LinearGradient
        colors={['#4B302F', colors.panel]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.panel}
      >
        <View style={styles.stats}>
          {data.map(([label, value, icon, color]) => (
            <View key={label} style={styles.metric}>
              <Ionicons name={icon} color={color} size={22} />
              <Text style={styles.number}>{value}</Text>
              <Text style={styles.statLabel}>{i18n.t(label)}</Text>
            </View>
          ))}
        </View>
        <View style={styles.line}>
          <Text style={styles.help}>{i18n.t('bestStat')}</Text>
          <Text style={styles.value}>
            {i18n.t(activity.best === 1 ? 'oneDay' : 'days', { count: activity.best })}
          </Text>
        </View>
        <View style={styles.line}>
          <Text style={styles.help}>{i18n.t('topCategory')}</Text>
          <Text style={styles.value}>
            {favorite ? i18n.t('categories.' + favorite + '.title') : '—'}
          </Text>
        </View>
        <View style={styles.line}>
          <Text style={styles.help}>{i18n.t('createdStat')}</Text>
          <Text style={styles.value}>{activity.created}</Text>
        </View>
        <Text style={[styles.help, { marginVertical: 6 }]}>{i18n.t('streakTip')}</Text>
        <Pressable
          accessibilityRole='button'
          accessibilityState={{ expanded: open }}
          accessibilityLabel={i18n.t('achievements')}
          style={styles.open}
          onPress={() => setOpen(!open)}
        >
          <Ionicons name='trophy' size={22} color='#FFDA89' />
          <Text style={styles.button}>{i18n.t('achievements')}</Text>
          <Text style={styles.count}>
            {earned} / {badges.length}
          </Text>
          <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={colors.muted} />
        </Pressable>
        {open && (
          <>
            {badges.map((b) => {
              const done = b.value >= b.goal
              return (
                <View key={b.id} style={styles.badge}>
                  <View style={[styles.medal, { backgroundColor: done ? b.color : '#46363C' }]}>
                    <Ionicons name={b.icon} size={27} color={done ? colors.ink : colors.muted} />
                    <View style={styles.dot}>
                      <Ionicons
                        name={done ? 'checkmark' : 'lock-closed'}
                        color={done ? b.color : colors.muted}
                        size={13}
                      />
                    </View>
                  </View>
                  <View style={{ flex: 1, gap: 5 }}>
                    <Text style={[styles.title, done && { color: b.color }]}>
                      {i18n.t('badges.' + b.id + '.name')}
                    </Text>
                    <Text style={styles.help}>{i18n.t('badges.' + b.id + '.description')}</Text>
                    {done ? (
                      <Text style={[styles.count, { color: b.color }]}>{i18n.t('earned')}</Text>
                    ) : (
                      <View style={styles.line}>
                        <View style={styles.track}>
                          <View
                            style={{
                              width: `${(b.value * 100) / b.goal}%`,
                              height: 5,
                              backgroundColor: b.color,
                            }}
                          />
                        </View>
                        <Text style={styles.count}>
                          {b.value} / {b.goal}
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
              )
            })}
            <Text style={styles.help}>{i18n.t('badgeTip')}</Text>
          </>
        )}
      </LinearGradient>
    </>
  )
}
const styles = StyleSheet.create({
  heading: { fontFamily: fonts.title, fontSize: 24, color: colors.cream, marginTop: 6 },
  panel: { padding: 17, borderRadius: 24, gap: 10 },
  stats: {
    flexDirection: 'row',
    gap: 6,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderColor: '#614543',
  },
  metric: { flex: 1, alignItems: 'center', gap: 4 },
  number: { fontFamily: fonts.title, fontSize: 30, color: colors.cream },
  statLabel: { fontFamily: fonts.bold, fontSize: 14, color: colors.muted, textAlign: 'center' },
  line: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  help: { fontFamily: fonts.body, fontSize: 15, color: colors.muted, flexShrink: 1 },
  value: {
    fontFamily: fonts.bold,
    color: colors.cream,
    fontSize: 15,
    flexShrink: 1,
    textAlign: 'right',
  },
  open: {
    backgroundColor: colors.bg,
    minHeight: 52,
    borderRadius: 18,
    flexDirection: 'row',
    gap: 9,
    padding: 12,
    alignItems: 'center',
  },
  button: { flex: 1, fontSize: 16, fontFamily: fonts.bold, color: colors.cream },
  count: { fontSize: 14, fontFamily: fonts.bold, color: colors.cream },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10 },
  medal: {
    width: 54,
    height: 54,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-7deg' }],
  },
  dot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.bg,
    position: 'absolute',
    right: -4,
    bottom: -3,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: { fontFamily: fonts.title, fontSize: 18, color: colors.cream },
  track: { height: 5, flex: 1, borderRadius: 4, overflow: 'hidden', backgroundColor: '#644F54' },
})
