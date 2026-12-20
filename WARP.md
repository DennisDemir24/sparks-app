# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Project Overview
This is a React Native application built with Expo SDK 54 and Expo Router for file-based navigation. The app uses React 19.1.0 and React Native 0.81.5, with the new architecture enabled (`newArchEnabled: true`). The project includes experimental features: typed routes and React Compiler.

## Development Commands

### Running the App
- `npm start` - Start Expo development server
- `npm run ios` - Start on iOS simulator
- `npm run android` - Start on Android emulator
- `npm run web` - Start web version

### Code Quality
- `npm run lint` - Run ESLint (uses `eslint-config-expo`)

### Project Utilities
- `npm run reset-project` - Move starter code to `app-example/` and create blank `app/` directory

## Architecture

### File-Based Routing (Expo Router)
The app uses Expo Router v6 with file-based routing. Routes are defined in the `app/` directory:
- `app/_layout.tsx` - Root layout with Stack navigator and theme provider
- `app/(tabs)/_layout.tsx` - Tab navigation layout
- `app/(tabs)/index.tsx` - Home screen (first tab)
- `app/(tabs)/explore.tsx` - Explore screen (second tab)
- `app/modal.tsx` - Modal screen
- The `unstable_settings.anchor` in root layout points to `(tabs)` as the anchor route

### Path Aliases
TypeScript is configured with `@/*` alias mapping to project root. Use it to import from any directory:
```typescript
import { ThemedText } from '@/components/themed-text';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Colors } from '@/constants/theme';
```

### Theming System
The app implements a custom theming system with automatic dark mode support:
- `constants/theme.ts` - Defines `Colors` (light/dark) and `Fonts` (platform-specific)
- `hooks/use-color-scheme.ts` - Re-exports React Native's `useColorScheme`
- `hooks/use-color-scheme.web.ts` - Web-specific implementation
- `hooks/use-theme-color.ts` - Hook for accessing theme colors
- Components use `@react-navigation/native`'s `ThemeProvider` at root level

### Component Patterns
All custom UI components follow themed component pattern:
- `ThemedView` and `ThemedText` accept `lightColor`/`darkColor` props
- `ThemedText` supports type variants: `default`, `title`, `defaultSemiBold`, `subtitle`, `link`
- Platform-specific components use `.ios.tsx` and `.tsx` extensions (e.g., `icon-symbol.ios.tsx` and `icon-symbol.tsx`)
- Custom tab button component `HapticTab` provides haptic feedback on tab press

### Directory Structure
- `app/` - File-based routes (Expo Router)
- `components/` - Reusable UI components
  - `components/ui/` - UI primitives (icons, collapsible, etc.)
- `hooks/` - Custom React hooks
- `constants/` - Theme definitions and constants
- `assets/` - Images, fonts, and static assets
- `scripts/` - Build and utility scripts

## Platform Considerations

### iOS
- Supports tablets (`supportsTablet: true`)
- Uses SF Symbols for icons via `IconSymbol` component (iOS-specific implementation)

### Android
- Edge-to-edge enabled
- Predictive back gesture disabled
- Adaptive icon configured with foreground, background, and monochrome images

### Web
- Static output mode
- Web-specific hook implementations (`.web.ts` extensions)

## Dependencies

### Key Libraries
- **expo-router** - File-based navigation
- **react-native-reanimated** - Animations (requires worklets)
- **react-native-gesture-handler** - Gesture support
- **expo-haptics** - Haptic feedback
- **expo-symbols** - SF Symbols support (iOS)
- **@react-navigation/native** - Navigation theming

### TypeScript
- Strict mode enabled
- Extends `expo/tsconfig.base`
- Includes Expo auto-generated types in `.expo/types/`
