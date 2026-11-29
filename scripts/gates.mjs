import { execFile, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, isAbsolute, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const checks = []
const violations = []
const workspaces = ['api', 'web']
const localPath = (file) => isAbsolute(file) ? relative(root, file) : file
const report = (rule, file, detail) => violations.push({ rule, file: localPath(file), detail })

function installCommand(directory, command, args) {
  const result = spawnSync(command, args, { cwd: join(root, directory), stdio: 'inherit' })
  if (result.error) throw result.error
  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(' ')} falhou (${result.status ?? result.signal})`)
  }
}

function capture(directory, command, args) {
  return new Promise((resolve, reject) => {
    execFile(command, args, {
      cwd: join(root, directory),
      maxBuffer: 16 * 1024 * 1024,
    }, (error, stdout, stderr) => {
      if (error && typeof error.code !== 'number') {
        reject(error)
        return
      }
      resolve({ status: error?.code ?? 0, stdout, stderr })
    })
  })
}

function binary(directory, name) {
  return join(root, directory, 'node_modules', '.bin', name)
}

function install(directory) {
  const lock = join(root, directory, 'package-lock.json')
  const marker = join(root, directory, 'node_modules', '.balcao-lock')
  const expected = createHash('sha256').update(readFileSync(lock)).digest('hex')
  if (existsSync(marker) && readFileSync(marker, 'utf8') === expected) return

  installCommand(directory, 'npm', ['ci', '--no-audit', '--no-fund'])
  if (directory === 'api') {
    installCommand(directory, binary(directory, 'prisma'), ['generate'])
  }
  writeFileSync(marker, expected)
}

async function check(rule, file, action) {
  try {
    await action()
  } catch (error) {
    report(rule, file, error.message.replace(/\s*\n\s*/g, ' '))
  }
}

function config(ts, workspace) {
  const path = join(root, workspace, 'tsconfig.json')
  const parsed = ts.readConfigFile(path, ts.sys.readFile)
  if (parsed.error) return { options: {}, errors: [parsed.error], fileNames: [] }
  return ts.parseJsonConfigFileContent(parsed.config, ts.sys, dirname(path))
}

async function typecheck(workspace) {
  const result = await capture(workspace, binary(workspace, 'tsc'), ['--noEmit', '--pretty', 'false', '-p', 'tsconfig.json'])
  const diagnostics = result.stdout.split('\n').flatMap((line) => {
    const located = line.match(/^(.*)\((\d+),(\d+)\): error (TS\d+: .*)$/)
    if (located) return [[resolve(root, workspace, located[1]), `linha ${located[2]}:${located[3]}: ${located[4]}`]]
    const global = line.match(/^error (TS\d+: .*)$/)
    if (global) return [[`${workspace}/tsconfig.json`, global[1]]]
    return []
  })
  for (const [file, message] of diagnostics) report('G1', file, message)
  if (result.status && !diagnostics.length) throw new Error(result.stderr || result.stdout || 'TypeScript falhou')
}

async function lint() {
  const { ESLint } = await import('eslint')
  const engine = new ESLint({ cwd: root })
  const files = ['api', 'web'].map((workspace) => `${workspace}/**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}`)
  for (const result of await engine.lintFiles(files)) {
    for (const message of result.messages) {
      const rule = message.ruleId === 'balcao/suppressions' ? 'G11' : 'G2'
      report(rule, result.filePath, `linha ${message.line ?? 1}: ${message.message}`)
    }
  }
}

async function test() {
  const directory = mkdtempSync(join(tmpdir(), 'balcao-vitest-'))
  const output = join(directory, 'results.json')
  try {
    const result = await capture('api', binary('api', 'vitest'), ['run', '--reporter=json', `--outputFile=${output}`])
    if (!existsSync(output)) throw new Error(result.stderr || result.stdout || 'Vitest não produziu relatório')
    const results = JSON.parse(readFileSync(output, 'utf8'))
    let failures = 0
    for (const file of results.testResults.filter((item) => item.status === 'failed')) {
      const failedTests = file.assertionResults.filter((item) => item.status === 'failed')
      if (!failedTests.length) {
        report('G3', file.name, (file.message || 'Falha ao carregar a suíte').split('\n')[0])
        failures++
      }
      for (const assertion of failedTests) {
        report('G3', file.name, assertion.fullName)
        failures++
      }
    }
    if (!failures && (result.status !== 0 || !results.success || !results.numTotalTests)) {
      throw new Error(result.stderr || 'Vitest falhou ou não executou nenhum teste unitário')
    }
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
}

async function deadCode(workspace) {
  const result = await capture(workspace, binary('', 'knip'), [
    '--reporter', 'json',
    '--include', 'files,dependencies,devDependencies,optionalPeerDependencies,exports,nsExports,types,nsTypes,enumMembers,duplicates',
    '--no-config-hints',
  ])
  if (result.status > 1 || !result.stdout) throw new Error(result.stderr || 'Knip não produziu relatório')
  const { files, issues } = JSON.parse(result.stdout)
  for (const file of files) report('G10', join(root, workspace, file), 'arquivo sem uso')
  for (const { file, ...groups } of issues) {
    for (const [kind, entries] of Object.entries(groups)) {
      const findings = (Array.isArray(entries) ? entries : Object.values(entries)).flat()
      for (const { name } of findings) report('G10', resolve(root, workspace, file), `${kind}: ${name}`)
    }
  }
  if (result.status && !files.length && !issues.length) throw new Error(result.stderr || 'Knip falhou')
}

for (const directory of ['', ...workspaces]) {
  await check('SETUP', join(directory, 'package-lock.json'), () => install(directory))
}
for (const workspace of workspaces) {
  const configFile = `${workspace}/tsconfig.json`
  checks.push(check('G1', configFile, () => typecheck(workspace)))
  checks.push(check('G4–G9/G12', configFile, async () => {
    const ts = (await import('typescript')).default
    const { checkArchitecture } = await import('./gate-architecture.mjs')
    checkArchitecture(workspace, root, config(ts, workspace).options, report)
  }))
  checks.push(check('G10', `${workspace}/knip.json`, () => deadCode(workspace)))
}
checks.push(check('G2', 'eslint.config.mjs', lint))
checks.push(check('G3', 'api/vitest.config.mts', test))
await Promise.all(checks)

if (violations.length) {
  console.error('Violações encontradas:')
  for (const { rule, file, detail } of violations.sort(
    (a, b) => a.rule.localeCompare(b.rule, 'en', { numeric: true }) || a.file.localeCompare(b.file) || a.detail.localeCompare(b.detail),
  )) console.error(`${rule} ${file} ${detail}`)
  process.exitCode = 1
} else {
  console.log('G1–G12 passaram.')
}
