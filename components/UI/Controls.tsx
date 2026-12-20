import { Ionicons } from '@expo/vector-icons'
import { ComponentProps } from 'react'
import { Pressable, StyleSheet, Text } from 'react-native'
import { colors, fonts } from './theme'

type ButtonProps = {
  icon: ComponentProps<typeof Ionicons>['name']
  label: string
  onPress: () => void
  primary?: boolean
  disabled?: boolean
  iconOnly?: boolean
  selected?: boolean
}

export function Button({
  icon,
  label,
  onPress,
  primary,
  disabled,
  iconOnly,
  selected,
}: ButtonProps) {
  const color = primary ? colors.ink : selected ? colors.peach : colors.cream
  return (
    <Pressable
      accessibilityRole='button'
      accessibilityLabel={label}
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        primary && styles.primary,
        iconOnly && styles.round,
        { opacity: disabled ? 0.4 : pressed ? 0.72 : 1 },
      ]}
    >
      <Ionicons name={icon} color={color} size={iconOnly ? 23 : 20} />
      {!iconOnly && <Text style={[styles.label, { color }]}>{label}</Text>}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    borderRadius: 28,
    paddingHorizontal: 19,
    paddingVertical: 11,
    backgroundColor: colors.panel,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    maxWidth: '100%',
  },
  label: { fontFamily: fonts.bold, fontSize: 16, flexShrink: 1 },
  primary: { backgroundColor: colors.peach },
  round: { width: 48, paddingHorizontal: 0 },
})
