import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, realpathSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = realpathSync(fileURLToPath(new URL('..', import.meta.url)))
const project = `balcao-${createHash('sha256').update(root).digest('hex').slice(0, 16)}`
const uploads = join(root, '.balcao', 'uploads')

function run(command, args, capture = false) {
  const result = spawnSync(command, args, {
    cwd: root,
    encoding: 'utf8',
    stdio: capture ? ['ignore', 'pipe', 'inherit'] : 'inherit',
  })
  if (result.error) throw result.error
  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(' ')} falhou (${result.status ?? result.signal})`)
  }
  return result.stdout?.trim()
}

function compose(args, capture = false) {
  return run('docker', ['compose', '-p', project, '-f', join(root, 'docker-compose.yml'), ...args], capture)
}

try {
  switch (process.argv[2]) {
    case 'up':
      mkdirSync(uploads, { recursive: true })
      // Keep the image ID and published ports stable when the build inputs match.
      compose(['build', '--provenance=false', 'api', 'web'])
      compose(['up', '--wait', '--wait-timeout', '120'])
      run('git', ['config', '--local', 'core.hooksPath', '.githooks'])
      console.log(`API       http://${compose(['port', 'api', '4000'], true)}`)
      console.log(`Front     http://${compose(['port', 'web', '5173'], true)}`)
      console.log(`Banco     balcao (PostgreSQL do projeto ${project}, volume ${project}_pgdata)`)
      console.log(`Anexos    ${uploads}`)
      break
    case 'down':
      compose(['down'])
      break
    default:
      throw new Error('Uso: node scripts/env.mjs up|down')
  }
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
