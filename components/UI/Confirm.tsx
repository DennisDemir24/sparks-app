import { Modal, StyleSheet, Text, View, ScrollView } from 'react-native'
import { Button } from './Controls'
import { colors, fonts } from './theme'
import { useSparks } from '@/hooks/useSparks'

type Props = { label: string; body: string; confirm: () => void; cancel: () => void }

export function Confirm({ label, body, confirm, cancel }: Props) {
  const { i18n } = useSparks()
  return (
    <Modal visible transparent animationType='fade' onRequestClose={cancel}>
      <ScrollView style={{ backgroundColor: '#100A0CCD' }} contentContainerStyle={styles.center}>
        <View accessibilityViewIsModal style={styles.box}>
          <Text accessibilityRole='header' style={styles.title}>
            {label}
          </Text>
          <Text style={styles.body}>{body}</Text>
          <Button primary icon='checkmark' label={label} onPress={confirm} />
          <Button icon='close' label={i18n.t('cancel')} onPress={cancel} />
        </View>
      </ScrollView>
    </Modal>
  )
}
const styles = StyleSheet.create({
  center: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 22 },
  box: {
    width: '100%',
    maxWidth: 420,
    padding: 24,
    gap: 12,
    borderRadius: 28,
    backgroundColor: colors.panel,
  },
  title: { fontFamily: fonts.title, fontSize: 26, color: colors.cream },
  body: { fontFamily: fonts.body, fontSize: 17, color: colors.muted, marginBottom: 12 },
})
