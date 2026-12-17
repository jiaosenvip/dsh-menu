/**
 * Detached installer helper for the Desktop app's self-update.
 *
 * Started by dsh-update.mjs through the app's own executable with
 * ELECTRON_RUN_AS_NODE=1, so it survives the shutdown it causes. It owns the
 * whole sequence: show the updating card (splash.ps1 -Mode update), verify the
 * downloaded installer, stop every app process except itself, run the NSIS
 * installer silently, wait until the executable reports the target version,
 * start the new app, and let the card leave once the fresh page reports its UI
 * as mounted (the same ui-ready hand-back a restart uses).
 *
 * Two traps carried over from restart-helper.mjs:
 * - Windows PowerShell cannot run as a detached, console-less child (it exits 0
 *   without executing), so the detached process must be Node; its own children
 *   (the card, the installer) outlive the app because this helper does.
 * - The app must be started with ELECTRON_RUN_AS_NODE removed, or the new
 *   executable runs as bare Node and never shows a window.
 */
import { spawn, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { appendFileSync, existsSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const INSTALLER = process.env.DSH_UPDATE_INSTALLER ?? ''
const EXPECTED_SHA = String(process.env.DSH_UPDATE_SHA256 ?? '').toLowerCase()
const TARGET = process.env.DSH_UPDATE_TARGET ?? ''
const CURRENT = process.env.DSH_UPDATE_CURRENT ?? ''
const EXE = process.env.DSH_UPDATE_EXE ?? ''
const STATE = process.env.DSH_UPDATE_STATE ?? join(tmpdir(), 'dsh-menu-update-state.json')
const LOG = process.env.DSH_UPDATE_LOG ?? ''
const IMAGE = EXE === '' ? 'DeepSeek Harness.exe' : (EXE.split(/[\\/]/).pop() ?? 'DeepSeek Harness.exe')
/**
 * Native processes the app starts from its install directory.
 * They hold files inside that directory, so the installer cannot rename it
 * while they are alive; tasklist matches them by image name as well.
 */
const COMPANION_IMAGES = ['dsh-cua-windows.exe', 'dsh-cua.exe']
const CARD = join(tmpdir(), 'dsh-menu-state.txt')
const READY = join(tmpdir(), 'dsh-menu-update.ready')
const SPLASH = fileURLToPath(new URL('./splash.ps1', import.meta.url))
const INSTALL_TIMEOUT_MS = 25 * 60 * 1000

/** One line per step; the file outlives the app being replaced. */
function log(message) {
  if (LOG === '') return
  try {
    appendFileSync(LOG, new Date().toISOString() + ' update-helper ' + message + '\n', 'utf8')
  } catch {
    // Logging must never take the update down.
  }
}

/** @param phase - what the card should say. */
function setCard(phase) {
  try {
    writeFileSync(CARD, phase, 'utf8')
  } catch {
    // A missing state file only costs the card its wording.
  }
}

/**
 * Merge one patch into the cross-restart update record.
 * @param patch - fields to set.
 */
function record(patch) {
  let previous = {}
  try {
    previous = JSON.parse(readFileSync(STATE, 'utf8'))
  } catch {
    previous = {}
  }
  const next = { ...previous, ...patch, updatedAt: new Date().toISOString() }
  try {
    writeFileSync(STATE, JSON.stringify(next, null, 2), 'utf8')
  } catch {
    // The record is informational; the install itself does not depend on it.
  }
}

/** @param ms - milliseconds. */
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * List the running processes of the app image.
 * The exit code is checked: a failed tasklist must not read as "no processes",
 * which would both skip stops and fake a successful start.
 * @returns { ok: true, pids: number[] } or { ok: false, reason: string }.
 */
function appPids() {
  const pids = []
  for (const image of [IMAGE, ...COMPANION_IMAGES]) {
    const result = spawnSync('tasklist', ['/FI', 'IMAGENAME eq ' + image, '/FO', 'CSV', '/NH'], { encoding: 'utf8', windowsHide: true })
    if (result.error !== undefined && result.error !== null) return { ok: false, reason: result.error.message }
    if (result.status !== 0) {
      const detail = String(result.stderr ?? '').trim().split(/\r?\n/)[0] || 'exit=' + result.status
      return { ok: false, reason: detail }
    }
    for (const line of String(result.stdout ?? '').split(/\r?\n/)) {
      const match = /^"([^"]+)","(\d+)"/.exec(line.trim())
      if (match !== null && match[1].toLowerCase() === image.toLowerCase()) pids.push(Number(match[2]))
    }
  }
  return { ok: true, pids }
}

/**
 * App process ids except this one; null when the list cannot be read.
 * @param selfPid - this helper's pid.
 */
function otherAppPids(selfPid) {
  const result = appPids()
  if (!result.ok) {
    log('tasklist failed: ' + result.reason)
    return null
  }
  return result.pids.filter((pid) => pid !== selfPid)
}

/** Environment for the new app: identical, minus the flags that make it Node. */
function appEnvironment() {
  const env = { ...process.env }
  delete env.ELECTRON_RUN_AS_NODE
  delete env.ELECTRON_NO_ATTACH_CONSOLE
  delete env.ELECTRON_ENABLE_LOGGING
  delete env.ELECTRON_ENABLE_STACK_DUMPING
  delete env.NODE_OPTIONS
  return env
}

/**
 * The installed executable's file version, read through Windows itself.
 * The version resource is what the installer writes, so it changes as soon as
 * the new build lands - before the new app is started.
 * @param exe - executable path.
 * @returns the version text, or the empty string when unreadable.
 */
function readExeVersion(exe) {
  const quoted = "'" + exe.replace(/'/g, "''") + "'"
  const result = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', '(Get-Item -LiteralPath ' + quoted + ').VersionInfo.FileVersion'], { encoding: 'utf8', windowsHide: true, timeout: 20000 })
  if (result.status !== 0) return ''
  return String(result.stdout ?? '').trim()
}

/** The SHA256 of one file. @param file - absolute path. @returns the hex digest. */
function sha256Of(file) {
  const hash = createHash('sha256')
  const data = readFileSync(file)
  hash.update(data)
  return hash.digest('hex')
}

/**
 * Prove the installer will be able to replace the install folder.
 *
 * The NSIS installer moves the whole folder aside before unpacking the new
 * build. A handle held by any other program (an IDE's file watcher, an
 * antivirus scan, a terminal inside the folder) makes that MoveFileExW fail
 * with access denied; the installer then retries for about a minute and exits
 * with code 2 without installing anything. Renaming the folder aside and
 * straight back is the same operation the installer starts with, so it is the
 * most faithful check available before running it.
 * @returns ok, or the failure reason.
 */
async function probeInstallDir() {
  if (EXE === '') return { ok: false, reason: 'executable-missing' }
  const dir = dirname(EXE)
  const aside = dir + '.dsh-update-probe-' + process.pid
  try {
    renameSync(dir, aside)
  } catch (error) {
    return { ok: false, reason: error instanceof Error ? (error.code ?? error.message) : String(error) }
  }
  for (let attempt = 0; attempt < 50; attempt += 1) {
    try {
      renameSync(aside, dir)
      return { ok: true, reason: '' }
    } catch (error) {
      if (attempt === 49) {
        log('FATAL: could not rename ' + aside + ' back to ' + dir + ': ' + (error instanceof Error ? error.message : String(error)))
        return { ok: false, reason: 'rename-back-failed' }
      }
      await sleep(200)
    }
  }
  return { ok: false, reason: 'rename-back-failed' }
}

/** Show the updating card; it tracks the shared card state and closes itself on "up". */
function startSplash() {
  try {
    try {
      rmSync(READY, { force: true })
    } catch {
      // A leftover marker only costs one extra readiness check.
    }
    const child = spawn('powershell.exe', [
      '-STA', '-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden',
      '-File', SPLASH, '-StateFile', CARD, '-ReadyFile', READY,
      '-ProcessName', IMAGE.replace(/\.exe$/i, ''), '-Mode', 'update',
      '-Title', '正在更新 DeepSeek Harness',
      '-Current', CURRENT, '-Target', TARGET, '-StateJson', STATE,
    ], { stdio: 'ignore', windowsHide: true })
    child.on('error', (error) => { log('splash spawn error: ' + error.message) })
    child.unref()
  } catch (error) {
    log('splash failed: ' + (error instanceof Error ? error.message : String(error)))
  }
}

const self = process.pid
log('start target=' + TARGET + ' current=' + CURRENT + ' self=' + self)

if (INSTALLER === '' || !existsSync(INSTALLER)) {
  log('installer missing: ' + INSTALLER)
  record({ phase: 'failed', error: 'installer-missing', finishedAt: new Date().toISOString() })
  setCard('failed')
  process.exit(0)
}
if (TARGET === '') {
  log('target version missing')
  record({ phase: 'failed', error: 'target-missing', finishedAt: new Date().toISOString() })
  setCard('failed')
  process.exit(0)
}

if (EXPECTED_SHA !== '') {
  try {
    const digest = sha256Of(INSTALLER)
    if (digest !== EXPECTED_SHA) {
      log('installer sha256 mismatch: ' + digest)
      record({ phase: 'failed', error: 'sha256-mismatch', finishedAt: new Date().toISOString() })
      setCard('failed')
      process.exit(0)
    }
    log('installer sha256 verified')
  } catch (error) {
    log('installer hash failed: ' + (error instanceof Error ? error.message : String(error)))
    record({ phase: 'failed', error: 'hash-failed', finishedAt: new Date().toISOString() })
    setCard('failed')
    process.exit(0)
  }
}

setCard('waiting')
record({ phase: 'preparing' })
let splashReady = false
startSplash()
const readyDeadline = Date.now() + 8000
while (Date.now() < readyDeadline) {
  if (existsSync(READY)) {
    splashReady = true
    break
  }
  await sleep(60)
}
log('splash ready=' + splashReady)
// Let the card's fade finish before the window under it disappears.
await sleep(220)

setCard('stopping')
record({ phase: 'stopping' })
const targets = otherAppPids(self)
if (targets === null) {
  log('cannot enumerate app processes: aborting update')
  record({ phase: 'failed', error: 'tasklist-unavailable', finishedAt: new Date().toISOString() })
  setCard('failed')
  process.exit(0)
}
log('targets=' + (targets.join(',') || '(none)'))
for (const pid of targets) {
  const result = spawnSync('taskkill', ['/F', '/PID', String(pid)], { encoding: 'utf8', windowsHide: true })
  log('taskkill ' + pid + ' => ' + (result.status === null ? 'no-status' : String(result.status)))
}

const gone = Date.now() + 20000
let remaining = []
while (Date.now() < gone) {
  const live = otherAppPids(self)
  if (live === null) { await sleep(200); continue }
  remaining = live
  if (remaining.length === 0) break
  await sleep(200)
}
log('remaining=' + (remaining.join(',') || '(none)'))
if (remaining.length > 0) {
  // Starting an installer over a live app replaces files the app still holds;
  // better to report than to leave a half-replaced install behind.
  log('still running after 20s: not starting the installer')
  record({ phase: 'failed', error: 'app-still-running', finishedAt: new Date().toISOString() })
  setCard('failed')
  process.exit(0)
}

setCard('stopped')
let installed = false
let lastVersion = CURRENT
const probe = await probeInstallDir()
log('install-dir-rename probe ok=' + probe.ok + (probe.ok ? '' : ' reason=' + probe.reason))
if (!probe.ok) {
  // The installer would only spend a minute retrying the same rename and
  // quit with code 2; report which kind of blocker it is instead.
  log('install dir is locked by another program: ' + dirname(EXE))
  record({
    phase: 'failed',
    error: 'install-dir-in-use',
    errorDetail: dirname(EXE),
    finishedAt: new Date().toISOString(),
  })
  setCard('failed')
} else {
  record({ phase: 'installing' })
  setCard('installing')
  log('running installer: ' + INSTALLER)
  let installerChild = null
  try {
    installerChild = spawn(INSTALLER, ['/S'], { stdio: 'ignore', windowsHide: true })
    installerChild.on('error', (error) => { log('installer spawn error: ' + error.message) })
  } catch (error) {
    log('installer spawn failed: ' + (error instanceof Error ? error.message : String(error)))
  }
  log('installer pid=' + (installerChild === null ? '(none)' : String(installerChild.pid)))

  const deadline = Date.now() + INSTALL_TIMEOUT_MS
  while (Date.now() < deadline) {
    await sleep(3000)
    const version = readExeVersion(EXE)
    if (version !== '') lastVersion = version
    if (version === TARGET) {
      installed = true
      break
    }
    const exited = installerChild !== null && installerChild.exitCode !== null
    if (exited) {
      // The NSIS installer may hand off to a child process and exit first; give
      // the files a moment before calling it a failure.
      log('installer exited code=' + String(installerChild.exitCode) + '; rechecking version in 15s')
      await sleep(15000)
      const recheck = readExeVersion(EXE)
      if (recheck === TARGET) installed = true
      break
    }
  }
  log('installed=' + installed + ' version=' + lastVersion)
}

let cardFailed = !probe.ok
if (probe.ok && !installed) {
  // Record the failure before the card shows it: splash.ps1 reads this record
  // for the reason, and the old version still has to come back afterwards.
  record({ phase: 'failed', error: 'installer-did-not-apply', errorDetail: 'version stayed ' + lastVersion, finishedAt: new Date().toISOString() })
  cardFailed = true
}

// Always bring the app back: on failure the old executable is still installed,
// so a failed update must not leave the user without a window.
setCard(cardFailed ? 'failed' : 'starting')
try {
  const child = spawn(EXE, [], { env: appEnvironment(), detached: true, stdio: 'ignore', windowsHide: false })
  child.unref()
  log('spawned app: ' + EXE)
} catch (error) {
  log('app start failed: ' + (error instanceof Error ? error.message : String(error)))
}
let running = []
const up = Date.now() + 45000
while (Date.now() < up) {
  const live = otherAppPids(self)
  if (live !== null) {
    running = live
    if (running.length > 0) break
  }
  await sleep(250)
}
log('app running=' + (running.join(',') || '(none)'))

if (installed) {
  try {
    rmSync(INSTALLER, { force: true })
    log('installer removed')
  } catch {
    // A leftover 328 MB file only costs disk space.
  }
  record({ phase: 'starting', target: TARGET, current: TARGET, error: '', finishedAt: new Date().toISOString() })
}

// The reloaded page decides the hand-back: its client tells the fresh Host the
// UI is mounted, and the Host writes "up" for the card to fade out. This is a
// backstop for a page that never reports in.
const backstop = Date.now() + 25000
while (Date.now() < backstop) {
  await sleep(250)
  try {
    if (readFileSync(CARD, 'utf8').trim() === 'up') break
  } catch {
    break
  }
}
setCard('up')
log('done installed=' + installed)
process.exit(0)
