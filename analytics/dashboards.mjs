// SQL runs inside PostHog. Only grouped counts and rates are displayed.
function tile(name, description, sql, display = 'ActionsTable', x, ...series) {
  const query = {
    kind: 'DataVisualizationNode',
    source: { kind: 'HogQLQuery', query: sql.trim() },
    display,
  }
  if (x) {
    query.chartSettings = {
      xAxis: { column: x },
      yAxis: series.map((column) => ({ column })),
      leftYAxisSettings: { startAtZero: true },
    }
  }
  return { name, description, query }
}

export function dashboards(environment) {
  if (!['development', 'production'].includes(environment)) throw new Error('Invalid environment')
  const scope = `properties.environment = '${environment}'
    AND coalesce(toString(properties.is_trial), 'false') NOT IN ('true', '1')
    AND timestamp <= now()`
  const recent = `${scope} AND timestamp >= subtractDays(today(), 29)`
  const activity = "event IN ('game_started', 'card_advanced', 'daily_spark_played')"
  const games = `SELECT distinct_id, properties.game_id AS game_key,
      properties.deck AS deck_name, properties.game_length AS cards_dealt,
      max(if(event = 'game_completed', 1, 0)) AS finished,
      max(if(event = 'game_replayed', 1, 0)) AS replayed,
      max(coalesce(toInt64OrNull(toString(properties.cards_played)), 0)) AS played
    FROM events
    WHERE ${recent}
      AND event IN ('game_started', 'game_replayed', 'card_advanced', 'game_completed')
      AND properties.game_id IS NOT NULL AND properties.game_id != ''
    GROUP BY distinct_id, game_key, deck_name, cards_dealt
    HAVING countIf(event = 'game_started') > 0`
  const gameStats = `count() AS starts, sum(finished) AS completions,
    round(100.0 * avg(finished), 1) AS completion_pct,
    round(avg(played), 1) AS avg_cards, sum(replayed) AS replay_starts`

  // Collapse repeated events to installation-days before finding the first play.
  // The first play is calculated over all available history, before filtering cohorts.
  const returns = `SELECT distinct_id, first_day,
      max(if(dateDiff('day', first_day, play_day) = 1, 1, 0)) AS d1,
      max(if(dateDiff('day', first_day, play_day) = 7, 1, 0)) AS d7,
      max(if(dateDiff('day', first_day, play_day) = 30, 1, 0)) AS d30
    FROM (
      SELECT distinct_id, play_day, min(play_day) OVER (PARTITION BY distinct_id) AS first_day
      FROM (
        SELECT distinct_id, toDate(timestamp) AS play_day
        FROM events WHERE ${scope} AND ${activity}
        GROUP BY distinct_id, play_day
      ) AS days_played
    ) AS player_days
    WHERE first_day >= subtractDays(today(), 55)
    GROUP BY distinct_id, first_day`
  const retention = [1, 7, 30].map((n) => {
    const eligible = `first_day < subtractDays(today(), ${n})`
    return `countIf(${eligible}) AS eligible_d${n},
    round(100.0 * countIf(${eligible} AND d${n} = 1) /
      nullIf(countIf(${eligible}), 0), 1) AS d${n}_pct`
  }).join(',\n    ')

  const openings = `SELECT distinct_id, properties.paywall_id AS view_key,
      properties.source AS entry_point,
      max(if(event = 'offer_selected', 1, 0)) AS chose,
      max(if(event = 'offer_selected' AND properties.offer = 'deck', 1, 0)) AS chose_deck,
      max(if(event = 'offer_selected' AND properties.offer = 'lifetime', 1, 0)) AS chose_lifetime,
      max(if(event = 'paywall_dismissed', 1, 0)) AS dismissed
    FROM events
    WHERE ${recent} AND event IN ('paywall_viewed', 'offer_selected', 'paywall_dismissed')
      AND properties.paywall_id IS NOT NULL AND properties.paywall_id != ''
    GROUP BY distinct_id, view_key, entry_point
    HAVING countIf(event = 'paywall_viewed') > 0`

  const previews = `SELECT distinct_id, properties.game_id AS game_key, properties.deck AS deck_name,
      max(if(event = 'preview_completed', 1, 0)) AS finished,
      max(if(event = 'paywall_viewed', 1, 0)) AS viewed,
      max(if(event = 'offer_selected', 1, 0)) AS selected
    FROM events
    WHERE ${recent} AND properties.game_id IS NOT NULL AND properties.game_id != ''
      AND (event IN ('preview_started', 'preview_completed') OR
        (event IN ('paywall_viewed', 'offer_selected')
          AND properties.source IN ('preview_completed', 'preview_reopened')))
    GROUP BY distinct_id, game_key, deck_name
    HAVING countIf(event = 'preview_started') > 0`

  return [
    {
      slug: 'engagement',
      name: 'Engagement and retention',
      description: 'Active installations start a game, advance a card or finish a Daily Spark. One installation can represent a group of players.',
      tiles: [
        tile('Active installations', 'Unique installations playing today, over 7 days and over 30 days, including today.',
          `SELECT count(DISTINCT if(toDate(timestamp) = today(), distinct_id, NULL)) AS dau,
            count(DISTINCT if(toDate(timestamp) >= subtractDays(today(), 6), distinct_id, NULL)) AS wau,
            count(DISTINCT distinct_id) AS mau
          FROM events WHERE ${recent} AND ${activity}`),
        tile('Daily active installations', 'Distinct installations with play activity. Days without events are omitted.',
          `SELECT toDate(timestamp) AS play_date, count(DISTINCT distinct_id) AS active
          FROM events WHERE ${recent} AND ${activity}
          GROUP BY play_date ORDER BY play_date`, 'ActionsLineGraph', 'play_date', 'active'),
        tile('Return to play by first week', 'Exact-day retention for the last 56 first-play dates. Only completed follow-up days count. Blank percentages have no eligible installations.',
          `SELECT toMonday(first_day) AS cohort_week, count() AS new_installations,
            ${retention}
          FROM (${returns}) AS cohorts
          GROUP BY cohort_week ORDER BY cohort_week DESC`),
        tile('Feature adoption', 'Distinct installations using each feature and total actions. Favorites count additions only.',
          `SELECT event AS feature, count(DISTINCT distinct_id) AS installations, count() AS actions
          FROM events WHERE ${recent}
            AND event IN ('daily_spark_played', 'card_favorited', 'custom_deck_created', 'game_replayed')
          GROUP BY feature ORDER BY installations DESC`),
      ],
    },
    {
      slug: 'decks',
      name: 'Deck performance',
      description: 'Games started in the last 30 calendar days, including previews and replays. In-progress games count as unfinished. Each game ID counts once.',
      tiles: [
        tile('Most played decks', 'Starts by deck. Personal decks share one label.',
          `SELECT deck_name, count() AS games_started FROM (${games}) AS rounds
          GROUP BY deck_name ORDER BY games_started DESC`, 'ActionsBar', 'deck_name', 'games_started'),
        tile('Deck completion and replay', 'Average cards includes abandoned games. Replay starts are a subset of starts.',
          `SELECT deck_name, ${gameStats} FROM (${games}) AS rounds
          GROUP BY deck_name ORDER BY starts DESC`),
        tile('Game length and completion', 'Actual cards dealt. Short favorites and preview games appear at their actual length.',
          `SELECT cards_dealt, ${gameStats} FROM (${games}) AS rounds
          GROUP BY cards_dealt ORDER BY cards_dealt`),
        tile('Games by app language', 'Counts new games at the language in use when play began.',
          `SELECT properties.language AS app_language, count(DISTINCT properties.game_id) AS games_started
          FROM events WHERE ${recent} AND event = 'game_started' AND properties.game_id != ''
          GROUP BY app_language ORDER BY games_started DESC`, 'ActionsBar', 'app_language', 'games_started'),
      ],
    },
    {
      slug: 'offers',
      name: 'Previews and upgrade interest',
      description: 'Free premium previews, paywall openings and explicit offer choices over 30 days. Checkout is disabled. Offer selections measure interest only.',
      tiles: [
        tile('Preview funnel by deck', 'Each sample game counts once, including when its paywall reopens. Interest is the percentage of starts reaching all stages.',
          `SELECT deck_name, count() AS started, sum(finished) AS completed,
            round(100.0 * avg(finished), 1) AS completion_pct,
            sum(finished * viewed) AS saw_paywall, sum(finished * viewed * selected) AS chose_offer,
            round(100.0 * avg(finished * viewed * selected), 1) AS interest_pct
          FROM (${previews}) AS samples GROUP BY deck_name ORDER BY started DESC`),
        tile('Paywall response by entry point', 'Each opening counts once. Someone can select an offer and then dismiss the same paywall.',
          `SELECT entry_point, count() AS openings, sum(chose) AS chose_offer,
            round(100.0 * avg(chose), 1) AS selection_pct, sum(dismissed) AS dismissals,
            round(100.0 * avg(dismissed), 1) AS dismissal_pct
          FROM (${openings}) AS views_by_id GROUP BY entry_point ORDER BY openings DESC`),
        tile('Explicit offer choices', 'Openings with a deliberate tap. An opening can count toward both offers. The default highlight is excluded.',
          `SELECT entry_point, sum(chose_deck) AS single_deck, sum(chose_lifetime) AS lifetime
          FROM (${openings}) AS views_by_id GROUP BY entry_point ORDER BY entry_point`,
          'ActionsBar', 'entry_point', 'single_deck', 'lifetime'),
        tile('Demand for locked features', 'Unique locked actions by feature, including taps before the paywall finishes opening.',
          `SELECT properties.feature AS restriction, count(DISTINCT properties.paywall_id) AS taps
          FROM events WHERE ${recent} AND event = 'locked_feature_tapped' AND properties.paywall_id != ''
          GROUP BY restriction ORDER BY taps DESC`, 'ActionsBar', 'restriction', 'taps'),
      ],
    },
  ].map((board) => ({
    ...board,
    name: `Sparks · ${board.name} · ${environment}`,
    tag: `sparks-${environment}-${board.slug}`,
    description: `${board.description} Only ${environment} events are included. Trial activity excluded. Rolling 30 days unless stated.`,
  }))
}
