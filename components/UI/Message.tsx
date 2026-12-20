import { PropsWithChildren } from 'react'
import { ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Spark } from './Artwork'
import { colors, fonts } from './theme'

export function Message({
  title,
  body,
  children,
}: PropsWithChildren<{ title: string; body: string }>) {
  return (
    <SafeAreaView style={styles.page}>
      <ScrollView contentContainerStyle={styles.center}>
        <Spark size={76} />
        <Text accessibilityRole='header' style={styles.title}>
          {title}
        </Text>
        <Text style={styles.body}>{body}</Text>
        <View style={styles.actions}>{children}</View>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  center: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 28 },
  title: {
    fontFamily: fonts.title,
    color: colors.cream,
    fontSize: 41,
    textAlign: 'center',
    marginTop: 24,
  },
  body: {
    fontFamily: fonts.body,
    color: colors.muted,
    fontSize: 18,
    textAlign: 'center',
    marginTop: 12,
    maxWidth: 420,
  },
  actions: { gap: 12, marginTop: 36, alignItems: 'center' },
})
