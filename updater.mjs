/**
 * Bulk updates for this DSH profile's plugin dependencies.
 *
 * Only dependencies whose source can be compared are touched:
 *  - npm exact versions: ask the registry for \`latest\` and compare;
 *  - GitHub specs (github:owner/repo#sha or codeload tarballs): ask the
 *    remote HEAD and move the pin when it moved;
 *  - file: directories have no remote counterpart and are reported as skipped.
 *
 * The write is one pass: back the manifests up, write the new versions, append
 * the versions to pnpm's release-age allowlist, and run a single pnpm install.
 * A failed install keeps the new manifests and reports the backup directory.
 */
import { spawn } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

const DEFAULT_REGISTRY = 'https://registry.npmmirror.com/'
const EXACT_VERSION = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/
const COMMIT = /^[0-9a-f]{40}$/
const INSTALL_TIMEOUT_MS = 20 * 60 * 1000

/** The DSH home directory. @returns the absolute directory. */
export function dshHome() {
  return process.env.DSH_HOME ?? join(homedir(), '.dsh')
}

/**
 * Locate the profile whose package.json owns these plugins.
 * The launcher exports DSH_PROFILE_DIR for profile-backed Hosts; the other
 * fallbacks cover a Host started without it (desktop profile).
 * @returns the absolute profile directory, or null when none exists.
 */
export function resolveProfileDir() {
  const fromEnv = process.env.DSH_PROFILE_DIR
  if (fromEnv && existsSync(join(fromEnv, 'package.json'))) return fromEnv
  const profile = process.env.DSH_PROFILE
  if (profile) {
    const candidate = join(dshHome(), 'profiles', profile)
    if (existsSync(join(candidate, 'package.json'))) return candidate
  }
  const desktop = join(dshHome(), 'profiles', 'desktop')
  return existsSync(join(desktop, 'package.json')) ? desktop : null
}

/** The registry the install will ask. @returns a registry URL ending in /. */
export function registryOf() {
  const raw = process.env.npm_config_registry || process.env.NPM_CONFIG_REGISTRY || DEFAULT_REGISTRY
  return raw.replace(/\/+$/, '') + '/'
}

/** Read one JSON file. @param file - absolute path. @returns the parsed value. */
function readJson(file) {
  return JSON.parse(readFileSync(file, 'utf8'))
}

/**
 * Split a version into its numeric core and prerelease identifiers.
 * @param value - version text.
 * @returns the parts, or null when the text is not a version.
 */
function parseVersion(value) {
  const match = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+.*)?$/.exec(String(value).trim())
  if (match === null) return null
  return { core: [Number(match[1]), Number(match[2]), Number(match[3])], pre: match[4] ? match[4].split('.') : [] }
}

/**
 * Compare two prerelease identifier lists, in semver order.
 * @param a - left list.
 * @param b - right list.
 * @returns negative, zero or positive.
 */
function comparePrerelease(a, b) {
  if (a.length === 0 && b.length === 0) return 0
  if (a.length === 0) return 1
  if (b.length === 0) return -1
  const length = Math.max(a.length, b.length)
  for (let index = 0; index < length; index += 1) {
    const left = a[index]
    const right = b[index]
    if (left === undefined) return -1
    if (right === undefined) return 1
    const leftNumber = /^\d+$/.test(left)
    const rightNumber = /^\d+$/.test(right)
    if (leftNumber && rightNumber) {
      const difference = Number(left) - Number(right)
      if (difference !== 0) return difference
      continue
    }
    if (leftNumber) return -1
    if (rightNumber) return 1
    if (left !== right) return left < right ? -1 : 1
  }
  return 0
}

/**
 * Compare two semantic versions, including prereleases.
 * @param a - left version.
 * @param b - right version.
 * @returns negative when a < b, zero when equal, positive when a > b.
 */
export function compareVersions(a, b) {
  const left = parseVersion(a)
  const right = parseVersion(b)
  if (left === null || right === null) return 0
  for (let index = 0; index < 3; index += 1) {
    const difference = left.core[index] - right.core[index]
    if (difference !== 0) return difference
  }
  return comparePrerelease(left.pre, right.pre)
}

/**
 * The registry URL for one package's latest document.
 * @param registry - registry base ending in /.
 * @param name - package name, scoped or not.
 * @returns the absolute URL.
 */
function latestUrl(registry, name) {
  return registry + name.replace('/', '%2F') + '/latest'
}

/**
 * Ask the registry for a package's latest version.
 * @param registry - registry base ending in /.
 * @param name - package name.
 * @returns the version string.
 */
async function latestVersion(registry, name) {
  const response = await fetch(latestUrl(registry, name), {
    signal: AbortSignal.timeout(15000),
    headers: { accept: 'application/json' },
  })
  if (!response.ok) throw new Error('HTTP ' + response.status)
  const body = await response.json()
  const version = typeof body?.version === 'string' ? body.version : ''
  if (version === '') throw new Error('response has no version')
  return version
}

/**
 * Parse a plugin specifier that points at GitHub.
 * @param spec - dependency specifier.
 * @returns owner, repo, ref (empty for HEAD) and the spec kind, or null.
 */
function parseGitSpec(spec) {
  const github = /^github:([^/#]+)\/([^#]+)(?:#(.+))?$/.exec(spec)
  if (github !== null) return { kind: 'github', owner: github[1], repo: github[2], ref: github[3] ?? '' }
  const codeload = /^https:\/\/codeload\.github\.com\/([^/]+)\/([^/]+)\/tar\.gz\/([0-9a-f]{40})$/.exec(spec)
  if (codeload !== null) return { kind: 'codeload', owner: codeload[1], repo: codeload[2], ref: codeload[3] }
  return null
}

/**
 * Read every locked GitHub commit out of a pnpm lockfile.
 * @param text - pnpm-lock.yaml contents.
 * @returns owner/repo (lowercase) to commit.
 */
export function readLockCommits(text) {
  const commits = {}
  const pattern = /resolution: \{commit: ([0-9a-f]{40}), repo: (https:\/\/github\.com\/[^,}]+), type: git\}/g
  let match = pattern.exec(text)
  while (match !== null) {
    const repo = match[2].replace(/^https:\/\/github\.com\//, '').replace(/\.git$/, '').toLowerCase()
    commits[repo] = match[1]
    match = pattern.exec(text)
  }
  return commits
}

/**
 * Read the HEAD commit of a GitHub repository.
 * @param repository - https URL of the repository.
 * @param ref - ref to ask for; HEAD by default.
 * @returns the commit sha.
 */
function gitHead(repository, ref = 'HEAD') {
  return new Promise((resolve, reject) => {
    // 国内网络下 GitHub 的 HTTPS 可能长时间只挂着不报错；让 git 自己在
    // 连续 10 秒低于 1KB/s 时断开，再用 12 秒的进程上限兜底。
    const env = {
      ...process.env,
      GIT_TERMINAL_PROMPT: '0',
      GIT_HTTP_LOW_SPEED_LIMIT: '1000',
      GIT_HTTP_LOW_SPEED_TIME: '10',
    }
    const child = spawn('git', ['ls-remote', repository, ref], { env, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] })
    let stdout = ''
    let stderr = ''
    const timer = setTimeout(() => {
      try { child.kill() } catch { /* already gone */ }
      reject(new Error('git ls-remote timed out'))
    }, 12000)
    child.stdout.on('data', (chunk) => { stdout += chunk.toString() })
    child.stderr.on('data', (chunk) => { stderr += chunk.toString() })
    child.on('error', (error) => { clearTimeout(timer); reject(error) })
    child.on('exit', (code) => {
      clearTimeout(timer)
      if (code !== 0) { reject(new Error(stderr.trim().split(/\r?\n/)[0] || ('git exit ' + code))); return }
      const first = stdout.split(/\r?\n/).find((line) => line.trim() !== '') ?? ''
      const sha = first.split(/\s+/)[0] ?? ''
      if (!COMMIT.test(sha)) { reject(new Error('git returned no commit')); return }
      resolve(sha)
    })
  })
}

/**
 * Run tasks with a small concurrency limit.
 * @param items - input items.
 * @param limit - maximum in flight.
 * @param task - async worker.
 * @returns results in input order.
 */
async function mapLimit(items, limit, task) {
  const results = new Array(items.length)
  let next = 0
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const index = next
      next += 1
      results[index] = await task(items[index], index)
    }
  })
  await Promise.all(workers)
  return results
}

/**
 * Compare every dependency of this profile with its remote source.
 * Reads only; nothing is written.
 * @param options - profile directory, registry and lockfile path.
 * @returns one entry per dependency plus the updatable subset.
 */
export async function scanUpdates({ profileDir, registry = registryOf(), lockFile = undefined } = {}) {
  const manifest = join(profileDir, 'package.json')
  const pkg = readJson(manifest)
  const dependencies = pkg.dependencies ?? {}
  const lockPath = lockFile ?? join(profileDir, 'pnpm-lock.yaml')
  const lockText = existsSync(lockPath) ? readFileSync(lockPath, 'utf8') : ''
  const lockedCommits = readLockCommits(lockText)
  const entries = []
  const npmTasks = []
  const gitTasks = []
  for (const [name, spec] of Object.entries(dependencies)) {
    const text = String(spec)
    if (text.startsWith('file:')) {
      entries.push({ name, spec: text, kind: 'file', action: 'skip', reason: 'local-file' })
      continue
    }
    const git = parseGitSpec(text)
    if (git !== null) {
      gitTasks.push({ name, spec: text, ...git })
      continue
    }
    if (EXACT_VERSION.test(text)) {
      npmTasks.push({ name, spec: text })
      continue
    }
    entries.push({ name, spec: text, kind: 'unknown', action: 'skip', reason: 'unsupported-spec' })
  }

  const npmEntries = await mapLimit(npmTasks, 6, async (task) => {
    try {
      const latest = await latestVersion(registry, task.name)
      const action = compareVersions(latest, task.spec) > 0 ? 'update' : 'current'
      return { name: task.name, spec: task.spec, kind: 'npm', current: task.spec, latest, newSpec: latest, action }
    } catch (error) {
      return { name: task.name, spec: task.spec, kind: 'npm', current: task.spec, action: 'error', reason: error instanceof Error ? error.message : String(error) }
    }
  })

  const gitEntries = await mapLimit(gitTasks, 2, async (task) => {
    const repository = 'https://github.com/' + task.owner + '/' + task.repo + '.git'
    try {
      if (task.ref !== '' && !COMMIT.test(task.ref)) {
        return { name: task.name, spec: task.spec, kind: task.kind, current: task.ref, action: 'skip', reason: 'unpinned-ref' }
      }
      const head = await gitHead(repository)
      const key = (task.owner + '/' + task.repo).toLowerCase()
      const current = COMMIT.test(task.ref) ? task.ref : lockedCommits[key] ?? ''
      if (current === head) {
        return { name: task.name, spec: task.spec, kind: task.kind, current: head, latest: head, action: 'current' }
      }
      const newSpec = task.kind === 'codeload'
        ? 'https://codeload.github.com/' + task.owner + '/' + task.repo + '/tar.gz/' + head
        : 'github:' + task.owner + '/' + task.repo + '#' + head
      return { name: task.name, spec: task.spec, kind: task.kind, current, latest: head, newSpec, action: 'update' }
    } catch (error) {
      return { name: task.name, spec: task.spec, kind: task.kind, current: task.ref, action: 'error', reason: error instanceof Error ? error.message : String(error) }
    }
  })

  entries.push(...npmEntries, ...gitEntries)
  entries.sort((a, b) => a.name.localeCompare(b.name))
  return {
    scannedAt: new Date().toISOString(),
    profileDir,
    registry,
    total: entries.length,
    entries,
    updatable: entries.filter((entry) => entry.action === 'update'),
  }
}

/**
 * Append one version to pnpm's minimum-release-age allowlist, keeping the
 * file's existing quoting. A missing section is left alone (the policy is off).
 * @param text - pnpm-workspace.yaml contents.
 * @param pkgName - package name.
 * @param version - version to allow.
 * @returns the updated text.
 */
export function upsertReleaseExclude(text, pkgName, version) {
  const lines = text.split(/\r?\n/)
  const start = lines.findIndex((line) => line.trim() === 'minimumReleaseAgeExclude:')
  if (start === -1) return text
  let end = lines.length
  for (let index = start + 1; index < lines.length; index += 1) {
    const line = lines[index]
    if (line.trim() === '') continue
    if (!/^\s+-\s+/.test(line)) { end = index; break }
  }
  for (let index = start + 1; index < end; index += 1) {
    const match = /^(\s+-\s+)(.*)$/.exec(lines[index])
    if (match === null) continue
    const raw = match[2].trim()
    const bare = raw.replace(/^['"]|['"]$/g, '')
    const at = bare.lastIndexOf('@')
    const name = at > 0 ? bare.slice(0, at) : bare
    if (name !== pkgName) continue
    const versions = at > 0 ? bare.slice(at + 1).split('||').map((part) => part.trim()) : []
    if (versions.includes(version)) return text
    const quote = raw.startsWith("'") ? "'" : raw.startsWith('"') ? '"' : ''
    lines[index] = match[1] + quote + bare + ' || ' + version + quote
    return lines.join('\n')
  }
  let insertAt = end
  while (insertAt > start + 1 && lines[insertAt - 1].trim() === '') insertAt -= 1
  const entry = "  - '" + pkgName + '@' + version + "'"
  lines.splice(insertAt, 0, entry)
  return lines.join('\n')
}

/**
 * Run one pnpm install in the profile directory.
 * @param profileDir - profile directory.
 * @param onOutput - receives output chunks.
 * @returns the exit status and captured output.
 */
export function runPnpmInstall(profileDir, onOutput = () => {}) {
  return new Promise((resolve) => {
    const env = { ...process.env }
    // The Host runs under Electron's Node switch; pnpm must start as a normal
    // process or it inherits the switch and misbehaves.
    delete env.ELECTRON_RUN_AS_NODE
    const child = spawn('pnpm', ['install', '--no-frozen-lockfile'], {
      cwd: profileDir,
      env,
      shell: process.platform === 'win32',
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    let output = ''
    const collect = (chunk) => {
      const text = chunk.toString()
      output += text
      if (output.length > 400000) output = output.slice(-400000)
      onOutput(text)
    }
    child.stdout.on('data', collect)
    child.stderr.on('data', collect)
    const timer = setTimeout(() => {
      try { child.kill() } catch { /* already gone */ }
      resolve({ ok: false, code: null, timedOut: true, output, tail: output.slice(-4000) })
    }, INSTALL_TIMEOUT_MS)
    child.on('error', (error) => {
      clearTimeout(timer)
      resolve({ ok: false, code: null, error: error.message, output, tail: output.slice(-4000) })
    })
    child.on('exit', (code) => {
      clearTimeout(timer)
      resolve({ ok: code === 0, code, output, tail: output.slice(-4000) })
    })
  })
}

/**
 * Check that each updated package actually landed on disk.
 * @param profileDir - profile directory.
 * @param updated - entries that were written.
 * @returns one issue per package that did not verify.
 */
function verifyInstalled(profileDir, updated) {
  const issues = []
  const lockPath = join(profileDir, 'pnpm-lock.yaml')
  const lockText = existsSync(lockPath) ? readFileSync(lockPath, 'utf8') : ''
  const locked = readLockCommits(lockText)
  for (const entry of updated) {
    if (entry.kind === 'npm') {
      try {
        const installed = readJson(join(profileDir, 'node_modules', entry.name, 'package.json'))
        if (installed.version !== entry.latest) issues.push({ name: entry.name, expected: entry.latest, actual: installed.version })
      } catch (error) {
        issues.push({ name: entry.name, error: error instanceof Error ? error.message : String(error) })
      }
      continue
    }
    const git = parseGitSpec(entry.newSpec)
    if (git !== null) {
      const key = (git.owner + '/' + git.repo).toLowerCase()
      if (locked[key] !== git.ref) issues.push({ name: entry.name, expected: git.ref, actual: locked[key] ?? null })
    }
  }
  return issues
}

/** One readable timestamp for the backup directory. @returns YYYYMMDD-HHmmss. */
function stamp() {
  return new Date().toISOString().replace(/[-:T]/g, '').slice(0, 15)
}

/**
 * Scan, write, install and verify in one pass.
 * @param options - profile directory, registry and a phase callback.
 * @returns the scan, what was updated, failures and the backup directory.
 */
export async function updateAll({ profileDir, registry = registryOf(), onPhase = () => {} } = {}) {
  onPhase({ phase: 'scanning' })
  const scan = await scanUpdates({ profileDir, registry })
  const updated = scan.updatable
  const skipped = scan.entries.filter((entry) => entry.action === 'skip')
  const failed = scan.entries.filter((entry) => entry.action === 'error')
  if (updated.length === 0) {
    const result = { ok: true, scan, updated: [], skipped, failed, install: null, backupDir: null, restartRequired: false }
    onPhase({ phase: 'done', scan, result })
    return result
  }

  const manifest = join(profileDir, 'package.json')
  const workspace = join(profileDir, 'pnpm-workspace.yaml')
  const backupDir = join(profileDir, '.plugin-manager', 'update-backup-' + stamp())
  mkdirSync(backupDir, { recursive: true })
  copyFileSync(manifest, join(backupDir, 'package.json'))
  if (existsSync(workspace)) copyFileSync(workspace, join(backupDir, 'pnpm-workspace.yaml'))

  const pkg = readJson(manifest)
  for (const entry of updated) pkg.dependencies[entry.name] = entry.newSpec
  writeFileSync(manifest, JSON.stringify(pkg, null, 2) + '\n', 'utf8')

  if (existsSync(workspace)) {
    const original = readFileSync(workspace, 'utf8')
    let text = original
    for (const entry of updated) {
      if (entry.kind === 'npm') text = upsertReleaseExclude(text, entry.name, entry.latest)
    }
    if (text !== original) writeFileSync(workspace, text, 'utf8')
  }

  onPhase({ phase: 'installing', scan, updated })
  const install = await runPnpmInstall(profileDir, (chunk) => onPhase({ phase: 'installing-output', chunk }))
  const verify = install.ok ? verifyInstalled(profileDir, updated) : []
  const result = {
    ok: install.ok,
    scan,
    updated,
    skipped,
    failed,
    install,
    verify,
    backupDir,
    restartRequired: true,
  }
  onPhase({ phase: install.ok ? 'done' : 'failed', scan, updated, install, result })
  return result
}

