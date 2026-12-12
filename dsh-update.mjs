/**
 * Self-update for the Desktop app itself (a DSH release, not a plugin).
 *
 * The plugin manager can update plugins, but the app this Host lives in can
 * only be replaced from outside: the installer stops every process of the app,
 * this Host included. So the work is split in two:
 *  - this module: find the newest release, fetch its installer and start a
 *    detached helper; nothing is stopped while the download runs;
 *  - dsh-update-helper.mjs: owns the sequence that outlives the Host - show the
 *    card, stop the app, run the NSIS installer silently, verify the new
 *    executable's version and start it again.
 *
 * Version discovery has three independent sources because each fails
 * differently: the GitHub releases API names the newest tag (its assets are
 * empty, the installer is not a release asset); the official update-channel
 * feeds (develop / stable / nightly) for that tag carry the download URL and
 * SHA512, and list a prerelease before winget does; the winget-pkgs manifest
 * carries the URL and SHA256. When all of them are unreachable the download
 * URL follows the published pattern and no hash is available, which the UI
 * states explicitly.
 */
import { spawn, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { createWriteStream, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { Readable, Transform } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { fileURLToPath } from 'node:url'
import { compareVersions } from './updater.mjs'

/** The winget package id of the Desktop app. */
export const PACKAGE_ID = 'DeepSeek.DeepSeekHarnessDesktop'
const RELEASES_URL = 'https://api.github.com/repos/deepseek-ai/deepseek-harness/releases?per_page=30'
const MANIFEST_BASE = 'https://raw.githubusercontent.com/microsoft/winget-pkgs/master/manifests/d/DeepSeek/DeepSeekHarnessDesktop/'
const INSTALLER_URL = (version) => 'https://download.deepseek.com/dsh-desk/bin/win-x64/deepseek-harness-' + version + '-win-x64.exe'
/**
 * The official update channels, the likeliest one first. A release published
 * to a channel is listed there before winget picks it up, and the feed carries
 * the full download path (the plain bin/win-x64/ one only exists for stable).
 */
const FEED_CHANNELS = ['develop', 'stable', 'nightly'].map((channel) => ({
  channel,
  url: 'https://download.deepseek.com/dsh-desk/feeds/win-x64/' + channel + '.yml',
}))
const HELPER_PATH = fileURLToPath(new URL('./dsh-update-helper.mjs', import.meta.url))

/**
 * A Node runtime whose process image is not the app's own.
 *
 * The NSIS installer refuses to run silently while any process named like
 * the app executable exists (it exits with code 2 and installs nothing). The
 * helper therefore must not be started through the app image itself: that
 * process is exactly the one still alive after every other app process is
 * stopped, so the installer would read "app still running" and quit.
 * @returns the node executable to run the helper, or the empty string.
 */
function detachedNodeRuntime() {
  if (process.platform !== 'win32') return ''
  const seen = new Set()
  for (const dir of (process.env.PATH ?? '').split(';')) {
    const trimmed = dir.trim()
    const key = trimmed.toLowerCase()
    if (trimmed === '' || seen.has(key)) continue
    seen.add(key)
    const candidate = join(trimmed, 'node.exe')
    try {
      if (existsSync(candidate)) return candidate
    } catch {
      // Unreadable PATH entry: try the next one.
    }
  }
  return ''
}

/** Where downloaded installers are kept. */
export const UPDATE_DIR = join(tmpdir(), 'dsh-menu-update')
/** The cross-restart record of the last update; the helper owns it while downloading/installing. */
export const STATE_PATH = join(tmpdir(), 'dsh-menu-update-state.json')

/**
 * The version of the running app, from the desktop runtime manifest.
 * The executable is the Electron shell; its resources hold the dsh runtime
 * package, whose version is the release version shown in About.
 * @param executable - the app executable.
 * @returns the version text, or the empty string when it cannot be read.
 */
export function readInstalledVersion(executable = process.execPath) {
  const root = dirname(executable)
  const candidates = [
    join(root, 'resources', 'app.asar', 'dsh', 'package.json'),
    join(root, 'resources', 'app', 'dsh', 'package.json'),
    join(root, 'resources', 'app.asar', 'package.json'),
  ]
  for (const file of candidates) {
    try {
      const parsed = JSON.parse(readFileSync(file, 'utf8'))
      if (typeof parsed.version === 'string' && parsed.version !== '') return parsed.version
    } catch {
      // Try the next layout.
    }
  }
  return ''
}

/**
 * Whether this Host runs inside the Desktop app (the only shape that can be
 * replaced by the desktop installer).
 * @param executable - the app executable.
 * @returns true for the Electron shell, false for a plain node.exe Host.
 */
export function isDesktopApp(executable = process.execPath) {
  const name = (String(executable).split(/[\\/]/).pop() ?? '').toLowerCase()
  return process.platform === 'win32' && name !== 'node.exe' && name !== 'node'
}

/**
 * The executable's version resource, read through Windows itself.
 * @param executable - the app executable.
 * @returns the version text, or the empty string when unreadable.
 */
function readExeVersion(executable) {
  const quoted = "'" + String(executable).replace(/'/g, "''") + "'"
  const result = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', '(Get-Item -LiteralPath ' + quoted + ').VersionInfo.FileVersion'], { encoding: 'utf8', windowsHide: true, timeout: 20000 })
  if (result.status !== 0) return ''
  return String(result.stdout ?? '').trim()
}

/**
 * The running app's version: the runtime manifest first, the executable's
 * version resource second. A Host outside Electron cannot read inside app.asar.
 * @param executable - the app executable.
 * @returns the version text, or the empty string.
 */
export async function detectInstalledVersion(executable = process.execPath) {
  const fromAsar = readInstalledVersion(executable)
  if (fromAsar !== '') return fromAsar
  return readExeVersion(executable)
}

/** @returns the last update state, or null when none exists. */
export function readUpdateState() {
  try {
    const parsed = JSON.parse(readFileSync(STATE_PATH, 'utf8'))
    return parsed !== null && typeof parsed === 'object' ? parsed : null
  } catch {
    return null
  }
}

/**
 * Merge one patch into the state file.
 * @param patch - fields to set.
 * @returns the merged state.
 */
export function writeUpdateState(patch) {
  const previous = readUpdateState() ?? {}
  const next = { ...previous, ...patch, updatedAt: new Date().toISOString() }
  try {
    writeFileSync(STATE_PATH, JSON.stringify(next, null, 2), 'utf8')
  } catch {
    // A missing record only costs the next page its "last update" line.
  }
  return next
}

/**
 * Ask the GitHub releases API for the newest dsh release tag.
 * @param fetchImpl - fetch implementation.
 * @returns tag version, release page, publish time and prerelease flag.
 */
async function latestRelease(fetchImpl) {
  const response = await fetchImpl(RELEASES_URL, {
    headers: { accept: 'application/vnd.github+json', 'user-agent': 'dsh-menu' },
    signal: AbortSignal.timeout(20000),
  })
  if (!response.ok) throw new Error('GitHub HTTP ' + response.status)
  const list = await response.json()
  if (!Array.isArray(list)) throw new Error('GitHub returned no release list')
  let best = null
  for (const release of list) {
    if (release === null || typeof release !== 'object' || release.draft === true) continue
    const match = /^dsh-v(.+)$/.exec(String(release.tag_name ?? ''))
    if (match === null) continue
    const version = match[1].trim()
    if (version === '') continue
    if (best === null || compareVersions(version, best.version) > 0) {
      best = {
        version,
        url: typeof release.html_url === 'string' ? release.html_url : '',
        publishedAt: typeof release.published_at === 'string' ? release.published_at : '',
        prerelease: release.prerelease === true,
      }
    }
  }
  if (best === null) throw new Error('no dsh release found')
  return best
}

/**
 * Read the installer URL and SHA256 out of a winget installer manifest.
 * @param text - the yaml document.
 * @returns the x64 (or first) installer entry, or empty strings.
 */
export function parseInstallerYaml(text) {
  const lines = String(text).split(/\r?\n/)
  let inList = false
  let current = null
  const found = []
  for (const line of lines) {
    if (/^Installers:\s*$/.test(line)) {
      inList = true
      continue
    }
    if (!inList) continue
    const arch = /^\s*-\s*Architecture:\s*(\S+)/.exec(line)
    if (arch !== null) {
      current = { arch: arch[1].toLowerCase(), url: '', sha: '' }
      found.push(current)
      continue
    }
    // A non-indented line ends the list (installation metadata follows it).
    if (/^\S/.test(line)) {
      inList = false
      continue
    }
    if (current === null) continue
    const url = /^\s*InstallerUrl:\s*(\S+)/.exec(line)
    if (url !== null) current.url = url[1]
    const sha = /^\s*InstallerSha256:\s*(\S+)/.exec(line)
    if (sha !== null) current.sha = sha[1]
  }
  const pick = found.find((item) => item.arch === 'x64') ?? found[0]
  return pick === undefined ? { url: '', sha256: '' } : { url: pick.url, sha256: pick.sha }
}

/**
 * Read one update-channel feed (electron-updater yaml) for its version, the
 * x64 installer URL and the published sha512. Values are commonly folded onto
 * the next line with ">-", so both inline and folded scalars are accepted.
 * @param text - the yaml document.
 * @returns version, installer url and sha512 (base64, may be empty).
 */
export function parseFeedYaml(text) {
  const lines = String(text).split(/\r?\n/)
  /** @param start - index of the "url:"/"sha512:" line. @returns the scalar value. */
  const valueAfter = (start) => {
    const inline = /^\s*[\w-]+:\s*(.*)$/.exec(lines[start] ?? '')
    const raw = inline === null ? '' : inline[1].trim()
    if (raw !== '>-' && raw !== '>' && raw !== '|' && raw !== '|-' && raw !== '') {
      return raw.replace(/^['"]|['"]$/g, '')
    }
    const parts = []
    for (let index = start + 1; index < lines.length; index += 1) {
      const next = lines[index]
      if (next.trim() === '') continue
      if (!/^\s+/.test(next)) break
      // A sibling list item or another key ends the folded scalar.
      if (/^\s*-\s/.test(next)) break
      if (/^\s*[\w-]+:\s/.test(next)) break
      parts.push(next.trim())
    }
    return parts.join('')
  }
  let version = ''
  let url = ''
  let sha512 = ''
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]
    if (version === '' && /^version:\s*\S/.test(line)) {
      version = valueAfter(index)
      continue
    }
    if (url === '' && /^\s{2,}-?\s*url:/.test(line)) {
      url = valueAfter(index)
      continue
    }
    if (sha512 === '' && /^\s{2,}-?\s*sha512:/.test(line)) {
      sha512 = valueAfter(index)
    }
  }
  return { version, url, sha512 }
}

/**
 * Ask the official update channels for one version's installer.
 * A prerelease lives on the develop channel while stable/nightly only carry
 * releases, so a missing channel is skipped rather than treated as fatal.
 * @param version - release version.
 * @param fetchImpl - fetch implementation.
 * @returns installer url and sha512, or null when no channel names the version.
 */
async function feedInstaller(version, fetchImpl) {
  for (const feed of FEED_CHANNELS) {
    try {
      const response = await fetchImpl(feed.url, {
        headers: { accept: 'text/yaml, text/plain' },
        signal: AbortSignal.timeout(15000),
      })
      if (!response.ok) continue
      const parsed = parseFeedYaml(await response.text())
      if (parsed.version !== version || parsed.url === '') continue
      return { url: parsed.url, sha256: '', sha512: parsed.sha512, source: 'feed-' + feed.channel }
    } catch {
      // The next channel may still answer.
    }
  }
  return null
}

/**
 * Fetch the winget-pkgs manifest for one version.
 * @param version - release version.
 * @param fetchImpl - fetch implementation.
 * @returns installer URL and lowercase SHA256.
 */
async function manifestInstaller(version, fetchImpl) {
  const response = await fetchImpl(MANIFEST_BASE + version + '/DeepSeek.DeepSeekHarnessDesktop.installer.yaml', {
    headers: { accept: 'text/plain', 'user-agent': 'dsh-menu' },
    signal: AbortSignal.timeout(20000),
  })
  if (!response.ok) throw new Error('manifest HTTP ' + response.status)
  const parsed = parseInstallerYaml(await response.text())
  if (parsed.url === '') throw new Error('manifest has no installer url')
  return { url: parsed.url, sha256: parsed.sha256.toLowerCase(), source: 'winget-manifest' }
}

/**
 * Ask the local winget CLI for the same installer data.
 * The CLI output is localized; both Chinese and English labels are accepted.
 * @param version - release version.
 * @returns installer URL and lowercase SHA256.
 */
function wingetInstaller(version) {
  return new Promise((resolve, reject) => {
    const child = spawn('winget.exe', [
      'show',
      '--id', PACKAGE_ID,
      '-e',
      '--version', version,
      '--source', 'winget',
      '--disable-interactivity',
      '--accept-source-agreements',
    ], { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] })
    let output = ''
    const timer = setTimeout(() => {
      try { child.kill() } catch { /* already gone */ }
      reject(new Error('winget timed out'))
    }, 45000)
    child.stdout.on('data', (chunk) => { output += chunk.toString('utf8') })
    child.stderr.on('data', (chunk) => { output += chunk.toString('utf8') })
    child.on('error', (error) => { clearTimeout(timer); reject(error) })
    child.on('exit', () => {
      clearTimeout(timer)
      const url = /(?:安装程序 URL|Installer Url|InstallerUrl)\s*[:：]\s*(\S+)/i.exec(output)
      const sha = /(?:安装程序 SHA256|Installer SHA256|InstallerSha256)\s*[:：]\s*([0-9a-f]{64})/i.exec(output)
      if (url === null) {
        reject(new Error('winget output has no installer url'))
        return
      }
      resolve({ url: url[1], sha256: sha === null ? '' : sha[1].toLowerCase(), source: 'winget-cli' })
    })
  })
}

/**
 * The installer for one version: manifest first, CLI second, published pattern last.
 * @param version - release version.
 * @param fetchImpl - fetch implementation.
 * @returns installer URL, SHA256 (may be empty) and which source supplied it.
 */
async function installerFor(version, fetchImpl) {
  const feed = await feedInstaller(version, fetchImpl)
  if (feed !== null) return feed
  try {
    return await manifestInstaller(version, fetchImpl)
  } catch {
    // Fall through: the raw host may be filtered on this network.
  }
  try {
    return await wingetInstaller(version)
  } catch {
    // Fall through: winget may be unavailable or its store source may time out.
  }
  return { url: INSTALLER_URL(version), sha256: '', sha512: '', source: 'pattern' }
}

/**
 * Compare the running app with the newest release.
 * @param options - installed version and fetch implementation.
 * @returns the release, the installer and whether it is newer.
 */
export async function checkForUpdate({ installedVersion = undefined, fetchImpl = fetch } = {}) {
  const release = await latestRelease(fetchImpl)
  const installer = await installerFor(release.version, fetchImpl)
  const current = installedVersion === undefined ? await detectInstalledVersion() : installedVersion
  return {
    checkedAt: new Date().toISOString(),
    current,
    latest: release.version,
    newer: current === '' ? true : compareVersions(release.version, current) > 0,
    releaseUrl: release.url,
    publishedAt: release.publishedAt,
    prerelease: release.prerelease,
    installer,
  }
}

/**
 * The SHA256 (hex) and SHA512 (base64) of one file, streamed so a 328 MB
 * installer costs no memory. Both are kept because the update feeds publish
 * sha512 while winget manifests publish sha256.
 * @param file - absolute path.
 * @returns both digests.
 */
function digestsOf(file) {
  return new Promise((resolve, reject) => {
    const sha256 = createHash('sha256')
    const sha512 = createHash('sha512')
    const stream = createReadStream(file)
    stream.on('error', reject)
    stream.on('data', (chunk) => { sha256.update(chunk); sha512.update(chunk) })
    stream.on('end', () => { resolve({ sha256: sha256.digest('hex'), sha512: sha512.digest('base64') }) })
  })
}

/**
 * Download one installer, reporting progress and verifying the official hash.
 * A previously downloaded file is reused when it still matches the hash.
 * @param options - url, sha256 (hex), sha512 (base64), version, onProgress, dir.
 * @returns local file path, byte count, both digests and whether it was reused.
 */
export async function downloadInstaller({ url, sha256 = '', sha512 = '', version = 'latest', onProgress = () => {}, dir = UPDATE_DIR } = {}) {
  if (typeof url !== 'string' || url === '') throw new Error('installer url missing')
  mkdirSync(dir, { recursive: true })
  const name = 'deepseek-harness-' + version + '-win-x64.exe'
  const file = join(dir, name)
  const expected = String(sha256).toLowerCase()
  const expected512 = String(sha512).trim()
  /** @param digests - the two computed digests. @returns whether every published digest matches. */
  const matches = (digests) => (expected === '' || digests.sha256 === expected)
    && (expected512 === '' || digests.sha512 === expected512)
  try {
    for (const entry of readdirSync(dir)) {
      if (entry.endsWith('.exe') && entry !== name) rmSync(join(dir, entry), { force: true })
    }
  } catch {
    // A stale sibling only costs disk space; the download can proceed.
  }
  if (existsSync(file) && (expected !== '' || expected512 !== '')) {
    try {
      const digests = await digestsOf(file)
      if (matches(digests)) return { file, bytes: statSync(file).size, sha256: digests.sha256, sha512: digests.sha512, cached: true }
    } catch {
      // Fall through to a fresh download.
    }
  }
  const response = await fetch(url)
  if (!response.ok) throw new Error('download HTTP ' + response.status)
  const total = Number(response.headers.get('content-length') ?? 0)
  const hash256 = createHash('sha256')
  const hash512 = createHash('sha512')
  let received = 0
  let lastReport = 0
  const meter = new Transform({
    transform(chunk, _encoding, callback) {
      received += chunk.length
      hash256.update(chunk)
      hash512.update(chunk)
      const now = Date.now()
      if (now - lastReport > 200) {
        lastReport = now
        onProgress({ received, total, bytes: total > 0 ? Math.min(1, received / total) : 0 })
      }
      callback(null, chunk)
    },
  })
  try {
    await pipeline(Readable.fromWeb(response.body), meter, createWriteStream(file))
  } catch (error) {
    rmSync(file, { force: true })
    throw error
  }
  const digests = { sha256: hash256.digest('hex'), sha512: hash512.digest('base64') }
  if (!matches(digests)) {
    rmSync(file, { force: true })
    const detail = expected512 !== ''
      ? 'sha512 mismatch: expected ' + expected512 + ', got ' + digests.sha512
      : 'sha256 mismatch: expected ' + expected + ', got ' + digests.sha256
    throw new Error(detail)
  }
  onProgress({ received, total, bytes: total > 0 ? 1 : 0 })
  return { file, bytes: received, sha256: digests.sha256, sha512: digests.sha512, cached: false }
}

/**
 * Run one update: start the detached helper that owns the install sequence.
 * @param options - installer path and sha256, target and current version, log.
 * @returns the started helper's pid.
 */
export function startUpdateHelper({ installerPath, installerSha256 = '', target, current, executable = process.execPath, log = () => {}, logPath = '' } = {}) {
  if (typeof installerPath !== 'string' || installerPath === '') throw new Error('installer path missing')
  writeUpdateState({
    phase: 'preparing',
    current,
    target,
    installerPath,
    installerSha256,
    error: '',
    startedAt: new Date().toISOString(),
    finishedAt: null,
  })
  const runtime = detachedNodeRuntime()
  const env = {
    ...process.env,
    DSH_UPDATE_INSTALLER: installerPath,
    DSH_UPDATE_SHA256: installerSha256,
    DSH_UPDATE_TARGET: target,
    DSH_UPDATE_CURRENT: current,
    DSH_UPDATE_EXE: executable,
    DSH_UPDATE_STATE: STATE_PATH,
    DSH_UPDATE_DIR: UPDATE_DIR,
    DSH_UPDATE_LOG: logPath,
  }
  if (runtime === '') {
    // No separate Node: fall back to the app image. The installer will very
    // likely refuse (code 2) because that process is named like the app.
    env.ELECTRON_RUN_AS_NODE = '1'
  } else {
    delete env.ELECTRON_RUN_AS_NODE
  }
  const command = runtime === '' ? process.execPath : runtime
  const child = spawn(command, [HELPER_PATH], { env, detached: true, stdio: 'ignore', windowsHide: true })
  child.on('error', (error) => { log('update helper spawn error: ' + error.message) })
  child.unref()
  log('update helper runner=' + (runtime === '' ? 'app-image' : runtime))
  return { pid: child.pid ?? null }
}
