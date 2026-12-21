# Sparks dashboards in PostHog EU

These reports use the existing Sparks events. They add no collection, app permissions, SDKs or customer-facing screens. The installer runs on your computer. The saved queries run inside your PostHog project.

## Preview

Use Node 24, as in this workspace. From the project root, run `npm run analytics:preview` and open the printed HTML path. The preview runs the reporting SQL against synthetic events using a local SQLite adapter. It makes no requests. PostHog renders its own charts.

To inspect the exact PostHog queries without connecting, run `npm run --silent analytics:deploy -- development --plan`. Run `npm run analytics:test` to check the metrics and installer with fixtures.

## Connect once per project

1. Open [PostHog EU](https://eu.posthog.com/) and select the Sparks project with the events you want to analyze. Find the numeric project ID in the URL after `/project/`. Check a recent event's `environment` property in Activity. Expo development builds send `development` and release builds send `production`.
2. From account settings create a [personal API key](https://posthog.com/docs/api/personal-api-keys) restricted to this project. Grant [dashboard read and write](https://posthog.com/docs/api/dashboards), [insight read and write](https://posthog.com/docs/api/insights), and [query read](https://posthog.com/docs/api/query). The scope names are `dashboard:read`, `dashboard:write`, `insight:read`, `insight:write` and `query:read`.
3. Run the command below, replacing 12345 with that project ID. Use `production` instead of `development` for a release project.

   ```sh
   npm run analytics:deploy -- development 12345
   ```

4. Paste the personal key into the hidden terminal prompt and press Return. Keep it out of chat, the repository, Expo configuration and command arguments. The script also accepts a secret injected via `POSTHOG_PERSONAL_API_KEY` in the shell. Public `phc_` capture tokens cannot create reports.
5. The installer validates missing queries before writing and prints a link to each dashboard after checking its tiles. Check them in PostHog and revoke the temporary personal key. This has no effect on event delivery.

The installer identifies dashboards by their `sparks-<environment>-<slug>` tag and checks insight names on each board. A rerun adds missing tiles, preserves existing ones and never deletes anything. A manually renamed tile looks missing. Keep the tags intact. If a query fails validation, inspect the reported insight and its SQL in the offline plan. After an interrupted installation, rerun the same command. No public sharing link is created.

## Reading the reports

All counts cover opted-in installations. One installation can represent multiple people playing together. Resetting consent generates a new identity. No activity from the other build environment or temporary plan trials is included. Reports use calendar days in PostHog, including today. The rolling windows are embedded in the SQL.

| Dashboard | How to interpret it |
| --- | --- |
| Engagement and retention | Daily, weekly and monthly active installations have played in the last 1, 7 or 30 days. Starting a game, advancing a card or completing a Daily Spark counts. An app open alone does not. Feature adoption separates total actions from distinct installations. |
| Deck performance | The denominator is distinct games started in the past 30 days with a game ID. Includes previews and replays. A resumed game is counted once. Average cards uses the highest recorded progress for each game, including zero and partial games. The language chart uses the language at start. |
| Previews and upgrade interest | The funnel groups sample games by game ID. Reopening an offer cannot increase the number of completed previews. Each separate paywall presentation does count toward the response table. The choice chart counts an opening at most once per offer and can credit both choices. Dismissal and selection can overlap. Checkout is disabled and none of these numbers represent sales. |

Retention uses each installation's first observed play across available history. Weekly cohorts include first plays in the last 56 days. Day 1, 7 and 30 rates count activity on that exact calendar day. An installation only enters the denominator once its entire return day has elapsed. Blank rates indicate that nobody qualified yet. Early cohorts can be partial. A first observed play may differ from the actual installation date.

Reports are limited by the events received. A missed start, a game resumed from before opt-in or a changed installation ID can prevent matching. Opening trends omit dates with no activity. Built-in 18+ gameplay is excluded during capture, and custom deck names and card text are never requested.
