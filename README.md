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

For the three reporting dashboards, see [Phase 4 setup and metric definitions](analytics/README.md). Run `npm run analytics:preview` for an offline example using synthetic data.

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

Sparks uses the [PostHog Capture API](https://posthog.com/docs/api/capture) directly. **Phase 3 requires a fresh opt-in** because earlier versions did not cover interactions with upgrade offers. Events include a random installation ID, platform and build environment. Person processing, GeoIP enrichment, automatic interaction capture and screen recordings are disabled. The network connection still exposes the connection IP to PostHog. Failed requests are dropped.

| Event | When it fires |
|---|---|
| `app_opened` | Once per app launch or page load after restoring consent or first opting in |
| `game_started` | A new round is dealt, including restarts and replays. Resuming a game skips this event. |
| `game_replayed` | A new round actually starts through the end screen's replay action. This is a subset of starts. |
| `card_advanced` | A player advances past a distinct card for the first time in that round |
| `game_completed` | A player advances past the final card |
| `daily_spark_played` | The player marks the Daily Spark complete, once per local day |
| `card_favorited` | A player adds a favorite. Removals and 18+ cards are excluded. |
| `custom_deck_created` | A new custom deck or a copy is saved. Edits are excluded. |

Gameplay events include `language` and `is_trial`. Filter out `is_trial=true` to exclude temporary plan tests. Round events include `deck`, `game_length` (actual cards dealt), `access_type` (free, single_deck or plus) and `is_preview`. Card and completion events also include the cumulative `cards_played` for that round. A random local seed groups events by `game_id` across resumes, including app reloads. Rounds started before opt-in may have no game ID. Use starts grouped by deck for popularity and match starts to completions by game ID for completion rates.

The app excludes 18+ decks and rounds containing built-in 18+ cards. Custom decks and favorites use generic labels. No names, question text, answers, card IDs, custom deck IDs or card order are sent. Opting out or resetting Sparks cancels pending requests and removes the installation ID. Opting back in changes the installation ID and the game IDs sent for resumed games. Events already received by PostHog remain subject to the project's retention settings. Clearing game history leaves the preference unchanged.

To check a Quick game in Activity, play all 10 Icebreakers cards. Expect one start, 10 advances and one completion with the same game ID. Going back and advancing again should leave the count unchanged. Choose replay and start another game to see a new game ID with both a start and a replay.

### Preview and paywall analytics

| Event | When it fires |
|---|---|
| `preview_started` | A player starts or replays a free premium sample |
| `preview_completed` | A player advances past the final preview card |
| `locked_feature_tapped` | A player taps a locked length, full deck unlock, or creation or duplication at the custom deck limit |
| `paywall_viewed` | The upgrade screen appears, once per opening |
| `offer_selected` | A player taps an offer explicitly. Consecutive taps on the same option count once. |
| `paywall_dismissed` | A player uses the close icon, the later button or system back |

Preview starts and completions also count as game starts and completions. Match them by `game_id` and avoid summing the two event types. After a preview, the automatic paywall has `source=preview_completed`. Reopening it has `source=preview_reopened` with the same game ID and a fresh `paywall_id`. Other sources include `preview_picker`, `game_completed`, `profile`, `locked_length`, `unlock_deck`, `custom_create`, `custom_duplicate` and `custom_editor`. The `feature` field identifies the restriction when one triggered the paywall.

Use distinct `paywall_id` values to count openings and the proportion with a selection. The `offer` field is `deck` or `lifetime`. The default Lifetime highlight alone produces no selection. Dismissals include `method` (close, later or system) and `last_offer` (none if untouched). Development test unlocks produce no dismissal or purchase event. Use `environment=production` for release metrics. Checkout remains disabled.

To verify, finish a Couples preview, tap the single-deck offer, close the paywall, then reopen it. Expect one preview completion, two views, one selection and one dismissal before closing the second view. Paywall events follow the same 18+ exclusions as gameplay.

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
