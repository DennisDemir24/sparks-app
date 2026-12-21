// Exercise the report SQL with local synthetic events. This adapter is never used by the installer.
import { DatabaseSync } from 'node:sqlite'

const day = 86400000
const date = (ms) => new Date(ms).toISOString().slice(0, 10)
const shift = (value, n) => date(Date.parse(value) + n * day)
export function fixture(today = '2026-12-21') {
  const db = new DatabaseSync(':memory:')
  db.function('today', () => today)
  db.function('now', () => today + 'T23:59:59Z')
  db.function('toDate', (s) => s.slice(0, 10))
  db.function('toString', (v) => v == null ? null : String(v))
  db.function('toInt64OrNull', (s) => s == null ? null : Number(s))
  db.function('subtractDays', (s, n) => shift(s, -n))
  db.function('toMonday', (s) => shift(s, -((new Date(s).getUTCDay() + 6) % 7)))
  db.function('dateDiff', (_unit, start, end) => (Date.parse(end) - Date.parse(start)) / day)
  db.aggregate('countIf', { start: 0, step: (count, flag) => count + (flag ? 1 : 0) })
  db.exec('CREATE TABLE events (distinct_id TEXT, timestamp TEXT, event TEXT, properties TEXT)')
  const insert = db.prepare('INSERT INTO events VALUES (?,?,?,?)')
  function add(id, daysAgo, event, props = {}) {
    insert.run(id, shift(today, -daysAgo) + 'T12:00:00Z', event,
      JSON.stringify({ environment: 'development', language: 'en', is_trial: false, ...props }))
  }
  function run(tile) {
    const sql = tile.query.source.query.replace(/properties\.([a-z_]+)/g, "json_extract(properties, '$.$1')")
    return db.prepare(sql).all().map(row => ({ ...row }))
  }
  return { add, run, close: () => db.close() }
}
