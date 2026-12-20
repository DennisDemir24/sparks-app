import { Ionicons } from '@expo/vector-icons'
import { Tabs } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { colors, fonts } from '@/components/UI/theme'
import { useSparks } from '@/hooks/useSparks'

const tabs = [
  ['index', 'discover', 'compass', 'compass-outline'],
  ['library', 'library', 'albums', 'albums-outline'],
  ['profile', 'profile', 'person-circle', 'person-circle-outline'],
] as const

export default function TabsLayout() {
  const { i18n, tick } = useSparks()
  const { bottom } = useSafeAreaInsets()
  return (
    <Tabs
      screenListeners={{ tabPress: () => tick() }}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.bg },
        tabBarActiveTintColor: colors.peach,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelPosition: 'below-icon',
        tabBarLabelStyle: { fontFamily: fonts.bold, fontSize: 13 },
        tabBarStyle: {
          height: 70 + bottom,
          paddingTop: 7,
          paddingBottom: bottom + 8,
          backgroundColor: '#2C2125',
          borderTopColor: '#473539',
          paddingHorizontal: '6%',
        },
      }}
    >
      {tabs.map(([name, label, active, inactive]) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title: i18n.t(label),
            tabBarIcon: ({ focused, color }) => (
              <Ionicons name={focused ? active : inactive} color={color} size={26} />
            ),
          }}
        />
      ))}
    </Tabs>
  )
}
