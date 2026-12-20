import { localDay, streakToday } from '@/data/activity'
import { Ionicons } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import { useState } from 'react'
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { daily, recommend } from '@/data/discover'
import { Category } from '@/data/questions'
import { useSparks } from '@/hooks/useSparks'
import { Preferences } from '../Preferences'
import { Artwork } from '../UI/Artwork'
import { Button } from '../UI/Controls'
import { ShareCard } from '../UI/ShareCard'
import { colors, fonts, tints } from '../UI/theme'

export function Highlights({ wide, open }: { wide: boolean; open: (id: Category) => void }) {
  const {
    i18n,
    cardText,
    ids,
    date,
    activity,
    completeDaily,
    settings,
    rounds,
    tick,
    toggle,
    access,
  } = useSparks()
  const [show, setShow] = useState(false)
  const question = daily(date, access.regular)
  const day = localDay(date)
  const done = activity.dailyDay === day
  const streak = streakToday(activity, day)
  const saved = ids.includes(question.id)
  const { id, reason } = recommend(settings, ids, rounds)
  const title = i18n.t('categories.' + id + '.title')
  return (
    <View style={[styles.wrap, wide && { flexDirection: 'row', gap: 20 }]}>
      <LinearGradient
        colors={['#56302E', '#392328']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.panel, wide && { flex: 1.55 }]}
      >
        <View style={styles.row}>
          <Ionicons name='sparkles' size={18} color='#FFCC82' />
          <Text style={[styles.kicker, { flex: 1, color: '#FFCC82' }]}>{i18n.t('daily')}</Text>
          <Button
            iconOnly
            icon={saved ? 'heart' : 'heart-outline'}
            selected={saved}
            label={i18n.t(saved ? 'remove' : 'save')}
            onPress={() => {
              tick()
              toggle(question.id)
            }}
          />
          <ShareCard key={question.id} question={question} />
        </View>
        <Text style={[styles.question, wide && { fontSize: 28 }]}>{cardText(question)}</Text>
        <View style={[styles.row, { flexWrap: 'wrap' }]}>
          <Pressable
            accessibilityRole='button'
            accessibilityLabel={i18n.t(done ? 'dailyDone' : 'dailyCheck')}
            disabled={done}
            accessibilityState={{ disabled: done }}
            onPress={() => {
              tick(true)
              completeDaily(question.category)
            }}
            style={styles.dailyButton}
          >
            <Ionicons
              name={done ? 'checkmark-circle' : 'checkmark-circle-outline'}
              size={21}
              color={colors.peach}
            />
            <Text style={styles.action}>{i18n.t(done ? 'dailyDone' : 'dailyCheck')}</Text>
          </Pressable>
          {streak > 0 && (
            <View style={styles.row}>
              <Ionicons name='flame' size={18} color='#FFCC82' />
              <Text style={styles.reason}>
                {i18n.t(streak === 1 ? 'oneDay' : 'days', { count: streak })}
              </Text>
            </View>
          )}
        </View>
      </LinearGradient>
      <View style={[styles.panel, wide && { flex: 1 }]}>
        <View style={styles.row}>
          <Text style={[styles.kicker, { flex: 1 }]}>{i18n.t('picked')}</Text>
          <Pressable
            accessibilityRole='button'
            accessibilityLabel={i18n.t('personalize')}
            onPress={() => setShow(true)}
            style={styles.customize}
          >
            <Ionicons name='options-outline' size={18} color={colors.muted} />
            <Text style={styles.reason}>{i18n.t('personalize')}</Text>
          </Pressable>
        </View>
        <Pressable
          accessibilityRole='button'
          accessibilityLabel={i18n.t('play') + ' ' + title}
          onPress={() => open(id)}
          style={styles.row}
        >
          <View style={[styles.art, { backgroundColor: tints[id][0] }]}>
            <Artwork id={id} size={56} />
          </View>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.reason}>{i18n.t(reason)}</Text>
          </View>
          <Ionicons name='arrow-forward' size={23} color={colors.cream} />
        </Pressable>
      </View>
      {show && (
        <Modal visible transparent animationType='fade' onRequestClose={() => setShow(false)}>
          <ScrollView
            style={{ backgroundColor: '#100A0CDD' }}
            contentContainerStyle={styles.center}
          >
            <View style={styles.sheet}>
              <Text style={styles.title}>{i18n.t('personalize')}</Text>
              <Preferences />
              <Button
                primary
                icon='checkmark'
                label={i18n.t('donePicking')}
                onPress={() => setShow(false)}
              />
            </View>
          </ScrollView>
        </Modal>
      )}
    </View>
  )
}
const styles = StyleSheet.create({
  dailyButton: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingRight: 6,
  },
  action: { fontFamily: fonts.bold, color: colors.cream, fontSize: 15 },
  wrap: { marginTop: 20, gap: 12 },
  panel: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 20,
    borderRadius: 24,
    backgroundColor: colors.panel,
    justifyContent: 'space-between',
    gap: 10,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  kicker: {
    fontFamily: fonts.bold,
    textTransform: 'uppercase',
    letterSpacing: 1.3,
    fontSize: 13,
    color: colors.peach,
  },
  question: { fontFamily: fonts.title, fontSize: 22, color: colors.cream, letterSpacing: -0.45 },
  title: { fontFamily: fonts.title, fontSize: 22, color: colors.cream },
  reason: { fontFamily: fonts.body, fontSize: 14, color: colors.muted },
  art: { height: 60, width: 60, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  customize: { flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 44 },
  center: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
  sheet: {
    backgroundColor: colors.bg,
    borderRadius: 28,
    padding: 18,
    width: '100%',
    maxWidth: 500,
    gap: 16,
  },
})
