import { Ionicons } from '@expo/vector-icons'
import { useRef, useState } from 'react'
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Category, Question } from '@/data/questions'
import { useSparks } from '@/hooks/useSparks'
import { canShare, exportCard } from '@/utils/exportCard'
import { Artwork, Cover } from './Artwork'
import { Button } from './Controls'
import { DesignPicker } from './DesignPicker'
import { colors, fonts, tints } from './theme'

type Props = { question: Question; cover?: Cover; color?: Category; light?: boolean }
export function ShareCard({
  question,
  cover = question.category,
  color = question.category,
  light = false,
}: Props) {
  const { i18n, cardText } = useSparks()
  const [show, setShow] = useState(false)
  return (
    <>
      <Pressable
        accessibilityRole='button'
        accessibilityLabel={i18n.t('share')}
        style={({ pressed }) => [
          styles.trigger,
          light && styles.light,
          pressed && { opacity: 0.6 },
        ]}
        onPress={() => setShow(true)}
      >
        <Ionicons name='share-outline' size={23} color={light ? colors.ink : colors.cream} />
      </Pressable>
      {show && (
        <Preview
          text={cardText(question)}
          cover={cover}
          initial={color}
          close={() => setShow(false)}
        />
      )}
    </>
  )
}

function Preview({
  text,
  cover,
  initial,
  close,
}: {
  text: string
  cover: Cover
  initial: Category
  close: () => void
}) {
  const { i18n } = useSparks()
  const [story, setStory] = useState(false)
  const [theme, setTheme] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const shot = useRef<View>(null)
  const { width, height } = useWindowDimensions()
  const w = Math.min(
    width - 44,
    story ? Math.min(320, Math.max(216, ((height - 340) * 9) / 16)) : 360,
  )
  const h = story ? (w * 16) / 9 : w
  const [fit, setFit] = useState(1)
  const size =
    text.length > 120 ? 0.051 : text.length > 85 ? 0.059 : text.length > 55 ? 0.067 : 0.079
  async function output(share: boolean) {
    if (!shot.current || busy) return
    setBusy(true)
    setMessage('')
    try {
      setMessage(await exportCard(shot.current, story, share))
    } catch (error) {
      if ((error as Error).name !== 'AbortError') setMessage('shareError')
    } finally {
      setBusy(false)
    }
  }
  return (
    <Modal visible animationType='fade' onRequestClose={close}>
      <SafeAreaView style={styles.page}>
        <ScrollView contentContainerStyle={styles.center}>
          <View style={styles.header}>
            <Text style={styles.title}>{i18n.t('share')}</Text>
            <Button iconOnly icon='close' label={i18n.t('close')} onPress={close} />
          </View>
          <View style={styles.formats}>
            {(['square', 'story'] as const).map((format) => (
              <Button
                key={format}
                icon={format === 'story' ? 'phone-portrait-outline' : 'square-outline'}
                label={i18n.t(format)}
                primary={story === (format === 'story')}
                onPress={() => {
                  setMessage('')
                  setFit(1)
                  setStory(format === 'story')
                }}
              />
            ))}
          </View>
          <View
            ref={shot}
            collapsable={false}
            style={[
              styles.canvas,
              { width: w, height: h, backgroundColor: tints[theme][0], padding: w * 0.068 },
            ]}
          >
            <View
              style={[
                styles.circle,
                {
                  width: w * 1.35,
                  height: w * 1.35,
                  borderRadius: w,
                  bottom: -w * 0.88,
                  backgroundColor: tints[theme][1],
                },
              ]}
            />
            <View
              style={[
                styles.circle,
                {
                  width: w * 1.6,
                  height: w * 1.6,
                  borderRadius: w,
                  top: -w * 1.27,
                  backgroundColor: tints[theme][1],
                },
              ]}
            />
            <View
              style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: w * 0.04 }}
            >
              <Artwork id={cover} size={w * (story ? 0.56 : 0.35)} />
              <Text
                allowFontScaling={false}
                onLayout={(event) => {
                  const available = w * (story ? 1.0 : 0.43)
                  if (event.nativeEvent.layout.height > available && fit > 0.65) setFit(fit * 0.91)
                }}
                style={[
                  styles.prompt,
                  { maxWidth: '100%', fontSize: w * size * fit * (story ? 1.18 : 1) },
                ]}
              >
                {text.replace(/\s+/g, ' ')}
              </Text>
            </View>
            <Text allowFontScaling={false} style={[styles.brand, { fontSize: w * 0.058 }]}>
              ✳ Sparks
            </Text>
          </View>
          <DesignPicker
            value={theme}
            choose={(id) => {
              setMessage('')
              setTheme(id)
            }}
          />
          <View style={styles.formats}>
            {canShare && (
              <Button
                disabled={busy}
                primary
                icon='share-outline'
                label={i18n.t('share')}
                onPress={() => output(true)}
              />
            )}
            <Button
              disabled={busy}
              primary={!canShare}
              icon='download-outline'
              label={i18n.t(Platform.OS === 'web' ? 'download' : 'savePhoto')}
              onPress={() => output(false)}
            />
          </View>
          {!!message && (
            <Text accessibilityLiveRegion='polite' style={styles.message}>
              {i18n.t(message)}
            </Text>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  )
}
const styles = StyleSheet.create({
  trigger: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
    backgroundColor: colors.panel,
  },
  light: { backgroundColor: '#FFFFFF75' },
  page: { flex: 1, backgroundColor: colors.bg },
  center: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', gap: 18, padding: 18 },
  header: {
    width: '100%',
    maxWidth: 420,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: { fontFamily: fonts.title, fontSize: 28, color: colors.cream, flexShrink: 1 },
  formats: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', justifyContent: 'center' },
  canvas: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  circle: { position: 'absolute' },
  prompt: { fontFamily: fonts.title, color: colors.ink, textAlign: 'center' },
  brand: { fontFamily: fonts.title, color: colors.ink },
  message: { color: colors.cream, textAlign: 'center', fontFamily: fonts.body, fontSize: 16 },
})
