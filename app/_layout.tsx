import { DMSans_500Medium } from '@expo-google-fonts/dm-sans/500Medium'
import { DMSans_700Bold } from '@expo-google-fonts/dm-sans/700Bold'
import { Fraunces_700Bold } from '@expo-google-fonts/fraunces/700Bold'
import { Fraunces_700Bold_Italic } from '@expo-google-fonts/fraunces/700Bold_Italic'
import { useFonts } from 'expo-font'
import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SparksProvider, useSparks } from '@/hooks/useSparks'
import { WelcomeTour } from '@/components/Onboarding/WelcomeTour'
import { colors } from '@/components/UI/theme'

function FirstLaunch() {
  const { settings, update } = useSparks()
  if (settings.tourComplete) return null
  return <WelcomeTour onClose={() => update({ tourComplete: true })} />
}

export default function RootLayout() {
  const [loaded, error] = useFonts({
    DMSans_500Medium,
    DMSans_700Bold,
    Fraunces_700Bold,
    Fraunces_700Bold_Italic,
  })
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.bg }}>
      <StatusBar style='light' />
      {(loaded || error) && (
        <SparksProvider>
          <Stack
            screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}
          />
          <FirstLaunch />
        </SparksProvider>
      )}
    </GestureHandlerRootView>
  )
}
