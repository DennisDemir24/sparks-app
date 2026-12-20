import { Ionicons } from '@expo/vector-icons'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useRef, useState } from 'react'
import {
  View,
  Text,
  TextInput,
  ScrollView,
  StyleSheet,
  Pressable,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useSparks } from '@/hooks/useSparks'
import { categories, Category, Question } from '@/data/questions'
import { PaywallButton } from '@/components/Game/Paywall'
import { Message } from '@/components/UI/Message'
import { newDeck, authoredCardId } from '@/data/custom'
import { Button } from '@/components/UI/Controls'
import { Artwork } from '@/components/UI/Artwork'
import { Confirm } from '@/components/UI/Confirm'
import { DesignPicker } from '@/components/UI/DesignPicker'
import { colors, fonts, tints } from '@/components/UI/theme'

function Picker({
  cards,
  change,
  close,
}: {
  cards: Question[]
  change: (cards: Question[]) => void
  close: () => void
}) {
  const { i18n, cardText, settings, access } = useSparks()
  const [category, setCategory] = useState<Category>('icebreakers')
  return (
    <Modal visible animationType='slide' onRequestClose={close}>
      <SafeAreaView style={styles.page}>
        <View style={styles.wrap}>
          <View style={styles.header}>
            <Text style={styles.title}>{i18n.t('browse')}</Text>
            <Button primary icon='checkmark' label={i18n.t('donePicking')} onPress={close} />
          </View>
          <ScrollView contentContainerStyle={styles.body}>
            <View style={styles.options}>
              {categories
                .filter((id) => !settings.hideAdult || id !== 'erotic')
                .map((id) => (
                  <Pressable
                    key={id}
                    accessibilityRole='button'
                    accessibilityState={{ selected: id === category }}
                    onPress={() => setCategory(id)}
                    style={[styles.chip, category === id && { backgroundColor: tints[id][0] }]}
                  >
                    <Text style={[styles.label, category === id && { color: colors.ink }]}>
                      {i18n.t('categories.' + id + '.title')}
                      {id === 'erotic' ? ' 18+' : ''}
                    </Text>
                  </Pressable>
                ))}
            </View>
            {access.regular[category].map((q) => {
              const selected = cards.some((c) => c.id === q.id)
              return (
                <Pressable
                  key={q.id}
                  accessibilityRole='checkbox'
                  accessibilityState={{ checked: selected }}
                  style={styles.item}
                  onPress={() =>
                    change(selected ? cards.filter((c) => c.id !== q.id) : [...cards, q])
                  }
                >
                  <Text style={styles.prompt}>{cardText(q)}</Text>
                  <Ionicons
                    name={selected ? 'checkmark-circle' : 'add-circle-outline'}
                    size={26}
                    color={selected ? colors.peach : colors.muted}
                  />
                </Pressable>
              )
            })}
          </ScrollView>
        </View>
      </SafeAreaView>
    </Modal>
  )
}

export default function DeckEditor() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { i18n, cardText, custom, putDeck, tick, canCreateDeck } = useSparks()
  const router = useRouter()
  const existing = custom.find((d) => d.id === id)
  const [deck, setDeck] = useState(() => existing ?? newDeck())
  const input = useRef<TextInput>(null)
  const [draft, setDraft] = useState('')
  const [editing, setEditing] = useState<number | null>(null)
  const [picking, setPicking] = useState(false)
  const [discard, setDiscard] = useState(false)
  const { name, cards, cover, color } = deck
  const valid = !!name.trim() && cards.length > 0
  const dirty = !!draft.trim() || (existing ? deck !== existing : !!name || cards.length > 0)
  function close() {
    if (router.canGoBack()) router.back()
    else router.replace('/library')
  }
  function save() {
    if (!putDeck({ ...deck, name: name.trim() })) return
    tick(true)
    close()
  }
  function add() {
    const text = draft.trim()
    if (!text) return
    const updated: Question[] =
      editing === null
        ? [...cards, { id: authoredCardId(), text, category: 'icebreakers' }]
        : cards.map((q) => (q.id === editing ? { ...q, text } : q))
    setDeck({ ...deck, cards: updated })
    setEditing(null)
    setDraft('')
    tick()
  }
  if (!existing && !canCreateDeck) {
    return (
      <Message title={i18n.t('plan.moreDecks')} body={i18n.t('plan.customLimit')}>
        <PaywallButton entry={{ source: 'custom_editor' }} />
        <Button icon='arrow-back' label={i18n.t('back')} onPress={close} />
      </Message>
    )
  }
  return (
    <SafeAreaView style={styles.page}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.wrap}
      >
        <View style={styles.header}>
          <Button
            iconOnly
            icon='close'
            label={i18n.t('close')}
            onPress={() => (dirty ? setDiscard(true) : close())}
          />
          <Text style={styles.title}>{i18n.t(existing ? 'editDeck' : 'newDeck')}</Text>
          <Button
            primary
            iconOnly
            icon='checkmark'
            label={i18n.t(existing ? 'saveDeck' : 'createDeck')}
            disabled={!valid || !!draft.trim() || editing !== null}
            onPress={save}
          />
        </View>
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps='handled'>
          <View style={[styles.cover, { backgroundColor: tints[color][0] }]}>
            <View style={{ width: 72 }}>
              <Artwork id={cover} size={72} />
            </View>
            <TextInput
              value={name}
              onChangeText={(name) => setDeck({ ...deck, name })}
              placeholder={i18n.t('deckName')}
              accessibilityLabel={i18n.t('deckName')}
              maxLength={40}
              style={styles.name}
              placeholderTextColor='#70524C'
            />
          </View>
          <View style={styles.options}>
            <View style={styles.group}>
              <Text style={styles.caption}>{i18n.t('cover')}</Text>
              <DesignPicker art value={cover} choose={(cover) => setDeck({ ...deck, cover })} />
            </View>
            <View style={styles.group}>
              <Text style={styles.caption}>{i18n.t('palette')}</Text>
              <DesignPicker value={color} choose={(color) => setDeck({ ...deck, color })} />
            </View>
          </View>
          <Button icon='albums-outline' label={i18n.t('browse')} onPress={() => setPicking(true)} />
          <View style={styles.item}>
            <TextInput
              ref={input}
              style={styles.prompt}
              placeholder={i18n.t('yourQuestion')}
              accessibilityLabel={i18n.t('yourQuestion')}
              placeholderTextColor={colors.muted}
              maxLength={160}
              value={draft}
              onChangeText={setDraft}
              multiline
            />
            <Button
              primary
              iconOnly
              icon={editing === null ? 'add' : 'checkmark'}
              disabled={!draft.trim()}
              label={i18n.t(editing === null ? 'add' : 'updateCard')}
              onPress={add}
            />
          </View>
          {editing !== null && (
            <Button
              icon='close'
              label={i18n.t('cancel')}
              onPress={() => {
                setEditing(null)
                setDraft('')
              }}
            />
          )}
          <Text style={styles.label}>
            {i18n.t(cards.length === 1 ? 'oneCard' : 'cards', { count: cards.length })}
          </Text>
          {!valid && <Text style={styles.caption}>{i18n.t('deckHelp')}</Text>}
          {cards.some((c) => c.category === 'erotic') && (
            <Text style={styles.caption}>{i18n.t('adultNote')}</Text>
          )}
          {cards.map((q) => (
            <View key={q.id} style={styles.item}>
              <Text style={styles.prompt}>{cardText(q)}</Text>
              {q.id < 0 && (
                <Button
                  iconOnly
                  icon='pencil'
                  disabled={!!draft || editing !== null}
                  label={i18n.t('editCard')}
                  onPress={() => {
                    setEditing(q.id)
                    setDraft(q.text)
                    input.current?.focus()
                  }}
                />
              )}
              <Button
                iconOnly
                icon='remove-circle-outline'
                label={i18n.t('removeCard')}
                onPress={() => {
                  if (editing === q.id) {
                    setEditing(null)
                    setDraft('')
                  }
                  setDeck({ ...deck, cards: cards.filter((c) => c.id !== q.id) })
                }}
              />
            </View>
          ))}
          <Button
            primary
            icon='checkmark'
            label={i18n.t(existing ? 'saveDeck' : 'createDeck')}
            disabled={!valid || !!draft.trim() || editing !== null}
            onPress={save}
          />
        </ScrollView>
        {picking && (
          <Picker
            cards={cards}
            change={(cards) => setDeck({ ...deck, cards })}
            close={() => setPicking(false)}
          />
        )}
        {discard && (
          <Confirm
            label={i18n.t('discard')}
            body={i18n.t('discardInfo')}
            cancel={() => setDiscard(false)}
            confirm={close}
          />
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  wrap: { flex: 1, width: '100%', maxWidth: 720, alignSelf: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    padding: 16,
  },
  title: { fontFamily: fonts.title, fontSize: 24, color: colors.cream, flexShrink: 1 },
  body: { padding: 18, paddingTop: 0, gap: 14, paddingBottom: 44 },
  cover: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 24, gap: 10 },
  name: {
    fontFamily: fonts.title,
    fontSize: 23,
    flex: 1,
    minHeight: 50,
    color: colors.ink,
    borderBottomWidth: 1,
    borderColor: '#301B2255',
  },
  group: { alignItems: 'center', gap: 6, maxWidth: '100%' },
  options: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12 },
  chip: {
    borderRadius: 24,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: colors.panel,
  },
  caption: { color: colors.muted, fontFamily: fonts.body, fontSize: 15 },
  item: {
    backgroundColor: colors.panel,
    padding: 12,
    borderRadius: 21,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 66,
  },
  prompt: { color: colors.cream, fontFamily: fonts.body, fontSize: 17, flex: 1, padding: 4 },
  label: { color: colors.cream, fontFamily: fonts.bold, fontSize: 16 },
})
