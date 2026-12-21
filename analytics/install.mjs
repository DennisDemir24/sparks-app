import { createInterface } from 'node:readline/promises'
import { Writable } from 'node:stream'
import { dashboards } from './dashboards.mjs'
import { projectApi, provision } from './posthog.mjs'

async function readKey() {
  if (process.env.POSTHOG_PERSONAL_API_KEY) return process.env.POSTHOG_PERSONAL_API_KEY.trim()
  if (!process.stdin.isTTY) throw new Error('Use an interactive terminal or set POSTHOG_PERSONAL_API_KEY.')
  // Discard the readline echo. Keep the key out of Expo files and shell history.
  const muted = new Writable({ write(_chunk, _encoding, done) { done() } })
  const prompt = createInterface({ input: process.stdin, output: muted, terminal: true })
  process.stderr.write('Paste the PostHog personal API key (hidden) and press Return: ')
  try {
    return (await prompt.question('')).trim()
  } finally {
    prompt.close()
    process.stderr.write('\n')
  }
}

const [environment, project] = process.argv.slice(2)
try {
  if (project === '--plan') {
    console.log(JSON.stringify(dashboards(environment), null, 2))
  } else {
    if (!['development', 'production'].includes(environment) || !/^[1-9][0-9]*$/.test(project)) {
      throw new Error('Usage: npm run analytics:deploy -- <development|production> <numeric EU project ID|--plan>')
    }
    console.log(`Sparks · ${environment} · PostHog EU project ${project}`)
    await provision(projectApi(project, await readKey()), project, environment)
  }
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
