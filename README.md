# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Optional PostHog analytics

Sparks runs without a PostHog account. In development, open **Profile → On this device → Help improve Sparks**. With no development token, turning this on prints a local preview in the console. No request or installation ID is created. Connecting a project requires a fresh opt-in. Release builds hide the switch without a validly formatted production token.

### Connect a test project

1. Sign in to [PostHog EU](https://eu.posthog.com/) and create a project named **Sparks Dev**. The app sends events only to EU Cloud.
2. Open **Settings → Project → General**. Confirm that [IP data capture](https://posthog.com/docs/privacy/data-collection) is set to discard IP data. Copy the public project token starting with `phc_`.
3. Open `.env.local` in the project root. If it is missing, copy `.env.example` to `.env.local`. Paste the token after `EXPO_PUBLIC_POSTHOG_DEV_TOKEN=` and save. Leave `EXPO_PUBLIC_POSTHOG_TOKEN` blank for now. [Expo embeds public values in the app](https://docs.expo.dev/guides/environment-variables/). Keep personal and secret API keys out of both variables.
4. Fully reload the development app. On web, use localhost or HTTPS for random UUID generation. The local preview note should disappear. Turn on **Help improve Sparks** and look for `app_opened` in [PostHog Activity](https://posthog.com/docs/activity). A development console message shows the HTTP response status. If the event is missing, check the project region, token and network connectivity.
5. Reload once to verify a second event with the same installation ID. Switch sharing off and reload again. There should be no further events. Opting back in generates a fresh ID.

### Before release

Use a separate EU production project and repeat the IP check. Set `EXPO_PUBLIC_POSTHOG_TOKEN` in the release build environment and rebuild. Development builds only use the development token. Review privacy notices and store disclosures before publishing.

### What gets sent

Phase 1 uses the [PostHog Capture API](https://posthog.com/docs/api/capture) directly. Sparks sends at most one `app_opened` per app launch or page load, on restoring consent or first opting in. Returning from the background does not count as another launch. Events contain a random installation ID, platform and build environment, with person processing and GeoIP enrichment disabled. Network requests still expose the connection IP to PostHog. There is no screen recording, automatic interaction tracking or gameplay data. Failed requests are dropped.

Opting out or resetting Sparks cancels any pending request and clears the local analytics ID. Events already received by PostHog remain subject to the project's retention settings. Clearing game history leaves the preference unchanged.

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **app-example** directory and create a blank **app** directory where you can start developing.

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.
