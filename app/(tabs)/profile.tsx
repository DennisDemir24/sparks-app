import { Reminder } from '@/components/Reminder'
import { Progress } from '@/components/Progress'
import { Preferences } from '@/components/Preferences'
import { Ionicons } from '@expo/vector-icons'
import { useState } from 'react'
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Artwork, Spark } from '@/components/UI/Artwork'
import { Confirm } from '@/components/UI/Confirm'
import { colors, fonts, tints } from '@/components/UI/theme'
import { categories } from '@/data/questions'
import { useSparks } from '@/hooks/useSparks'
import { Button } from '@/components/UI/Controls'
import { PaywallButton } from '@/components/Game/Paywall'
import { WelcomeTour } from '@/components/Onboarding/WelcomeTour'

const switches = [
  ['haptics', 'haptics', 'phone-portrait-outline'],
  ['reduced', 'motion', 'leaf-outline'],
  ['hideAdult', 'hideAdult', 'eye-off-outline'],
] as const

export default function Profile() {
  const { i18n, settings, update, forget, reset, access, tryPlan, analytics } = useSparks()
  const [dialog, setDialog] = useState<'clear' | 'deleteAll' | null>(null)
  const [tour, setTour] = useState(false)
  return (
    <SafeAreaView edges={['top']} style={styles.page}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps='handled'
        automaticallyAdjustKeyboardInsets
      >
        <View style={styles.row}>
          <Spark size={32} />
          <Text accessibilityRole='header' style={styles.title}>
            {i18n.t('profile')}
          </Text>
        </View>
        <View style={styles.box}>
          <View style={styles.row}>
            <View style={[styles.avatar, { backgroundColor: tints[settings.avatar][0] }]}>
              <Artwork id={settings.avatar} size={68} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.caption}>{i18n.t('name')}</Text>
              <TextInput
                value={settings.name}
                placeholder='Sparks'
                placeholderTextColor={colors.muted}
                maxLength={30}
                accessibilityLabel={i18n.t('name')}
                style={styles.input}
                autoCapitalize='words'
                returnKeyType='done'
                onChangeText={(name) => update({ name })}
              />
            </View>
          </View>
          <Text style={styles.caption}>{i18n.t('avatar')}</Text>
          <View style={styles.avatars}>
            {categories.map((avatar, index) => (
              <Pressable
                key={avatar}
                accessibilityRole='button'
                accessibilityLabel={i18n.t('avatars.' + index)}
                accessibilityState={{ selected: avatar === settings.avatar }}
                style={[styles.option, settings.avatar === avatar && { borderColor: colors.peach }]}
                onPress={() => update({ avatar })}
              >
                <View style={[styles.circle, { backgroundColor: tints[avatar][0] }]}>
                  <Artwork id={avatar} size={40} />
                </View>
              </Pressable>
            ))}
          </View>
        </View>
        <View style={styles.box}>
          <Text style={styles.label}>
            {access.plan === 'plus' ? 'Sparks+' : i18n.t('plan.free')}
          </Text>
          {access.plan !== 'free' && access.plan !== 'plus' && (
            <Text style={styles.caption}>
              {i18n.t('plan.testing', { title: i18n.t(`categories.${access.plan}.title`) })}
            </Text>
          )}
          {access.plan !== 'plus' && <PaywallButton entry={{ source: 'profile' }} />}
          {__DEV__ && access.plan !== 'free' && (
            <>
              <Text style={styles.caption}>{i18n.t('plan.temporary')}</Text>
              <Button icon='close' label={i18n.t('plan.end')} onPress={() => tryPlan('free')} />
            </>
          )}
        </View>
        <Button
          icon='help-circle-outline'
          label={i18n.t('tour.replay')}
          onPress={() => setTour(true)}
        />
        <Progress />
        <Text style={styles.heading}>{i18n.t('preferences')}</Text>
        <View style={styles.box}>
          <Text style={styles.label}>{i18n.t('language')}</Text>
          <View style={styles.row}>
            {(['en', 'sv'] as const).map((language) => (
              <Pressable
                key={language}
                accessibilityRole='radio'
                accessibilityState={{ checked: language === settings.language }}
                style={[
                  styles.language,
                  language === settings.language && { backgroundColor: colors.peach },
                ]}
                onPress={() => update({ language })}
              >
                <Text
                  style={[
                    styles.label,
                    { textAlign: 'center' },
                    language === settings.language && { color: colors.ink },
                  ]}
                >
                  {language === 'en' ? 'English' : 'Svenska'}
                </Text>
              </Pressable>
            ))}
          </View>
          <Text style={styles.caption}>{i18n.t('langInfo')}</Text>
          {access.plan === 'free' && <Reminder />}
          {switches.map(([key, label, icon]) => (
            <View key={key} style={[styles.row, styles.setting]}>
              <Ionicons name={icon} size={22} color={colors.peach} />
              <Text style={[styles.label, { flex: 1 }]}>{i18n.t(label)}</Text>
              <Switch
                accessibilityLabel={i18n.t(label)}
                value={settings[key]}
                trackColor={{ false: '#665559', true: colors.peach }}
                thumbColor={colors.cream}
                {...(Platform.OS === 'web' ? { activeThumbColor: colors.cream } : {})}
                onValueChange={(value) => update({ [key]: value })}
              />
            </View>
          ))}
        </View>
        <Text style={styles.heading}>{i18n.t('personalize')}</Text>
        <Preferences />
        <Text style={styles.heading}>{i18n.t('device')}</Text>
        <View style={styles.box}>
          <Text style={styles.caption}>{i18n.t('localInfo')}</Text>
          {(__DEV__ || analytics.configured) && (
            <View style={styles.privacy}>
              <View style={[styles.row, styles.setting]}>
                <Ionicons name='stats-chart-outline' size={22} color={colors.peach} />
                <Text style={[styles.label, { flex: 1 }]}>{i18n.t('analyticsTitle')}</Text>
                <Switch
                  accessibilityLabel={i18n.t('analyticsTitle')}
                  accessibilityHint={i18n.t('analyticsInfo')}
                  value={analytics.enabled}
                  disabled={analytics.busy}
                  trackColor={{ false: '#665559', true: colors.peach }}
                  thumbColor={colors.cream}
                  {...(Platform.OS === 'web' ? { activeThumbColor: colors.cream } : {})}
                  onValueChange={analytics.update}
                />
              </View>
              <Text style={styles.caption}>{i18n.t('analyticsInfo')}</Text>
              {__DEV__ && !analytics.configured && (
                <Text style={styles.caption}>{i18n.t('analyticsPreview')}</Text>
              )}
              {analytics.error && (
                <>
                  <Text accessibilityRole='alert' style={styles.warning}>
                    {i18n.t('analyticsError')}
                  </Text>
                  <Button
                    icon='refresh'
                    label={i18n.t('analyticsDisable')}
                    onPress={() => analytics.update(false)}
                  />
                </>
              )}
            </View>
          )}
          {(['clear', 'deleteAll'] as const).map((action) => (
            <Pressable
              key={action}
              accessibilityRole='button'
              style={[styles.row, styles.setting]}
              onPress={() => setDialog(action)}
            >
              <Ionicons
                name={action === 'clear' ? 'time-outline' : 'trash-outline'}
                size={22}
                color={colors.peach}
              />
              <Text style={[styles.label, { color: colors.peach, flex: 1 }]}>{i18n.t(action)}</Text>
              <Ionicons name='chevron-forward' color={colors.muted} size={18} />
            </Pressable>
          ))}
        </View>
        {dialog && (
          <Confirm
            label={i18n.t(dialog)}
            body={i18n.t(dialog === 'clear' ? 'clearInfo' : 'deleteInfo')}
            cancel={() => setDialog(null)}
            confirm={() => {
              setDialog(null)
              if (dialog === 'clear') forget()
              else reset()
            }}
          />
        )}
      </ScrollView>
      {tour && <WelcomeTour onClose={() => setTour(false)} />}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1, width: '100%', maxWidth: 720, alignSelf: 'center' },
  content: { padding: 20, gap: 16, paddingBottom: 36 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { fontFamily: fonts.title, fontSize: 36, color: colors.cream, flexShrink: 1 },
  box: { padding: 18, gap: 12, backgroundColor: colors.panel, borderRadius: 24 },
  caption: { fontFamily: fonts.body, fontSize: 15, color: colors.muted },
  privacy: { gap: 8 },
  warning: { fontFamily: fonts.body, fontSize: 15, color: colors.peach },
  input: {
    fontFamily: fonts.title,
    fontSize: 23,
    color: colors.cream,
    minHeight: 45,
    borderBottomWidth: 1,
    borderColor: '#70555C',
  },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatars: { flexDirection: 'row', gap: 5, flexWrap: 'wrap' },
  option: { padding: 2, borderWidth: 2, borderRadius: 28, borderColor: 'transparent' },
  circle: {
    width: 43,
    height: 43,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heading: { fontFamily: fonts.title, fontSize: 24, color: colors.cream, marginTop: 6 },
  label: { fontFamily: fonts.bold, fontSize: 16, color: colors.cream },
  language: {
    flex: 1,
    minHeight: 46,
    justifyContent: 'center',
    backgroundColor: colors.bg,
    borderRadius: 24,
    padding: 8,
  },
  setting: { borderTopWidth: 1, borderColor: '#584247', minHeight: 50, paddingTop: 12 },
})
