/**
 * Detached relaunch helper.
 *
 * The Host cannot relaunch the Desktop shell it lives under, so this helper
 * runs as plain Node through the same executable, survives the shutdown it
 * causes, and owns the whole sequence: it shows a small "restarting" window
 * (splash.ps1, a child of this process and therefore outliving the app), stops
 * every instance of the app except itself, starts the executable again, and
 * waits for the new page to report its UI as mounted (the reloaded client tells
 * the fresh Host, which writes the phase "up"; a 25s backstop covers failure).
 *
 * Two traps this file exists to avoid:
 * - Windows PowerShell cannot run as a detached, console-less child (it exits 0
 *   without executing), so the detached process must be Node; its own children
 *   (the splash) outlive the app because this helper does.
 * - The Host runs with ELECTRON_RUN_AS_NODE=1; passing that through would start
 *   the "new app" as a bare Node process that exits immediately, which is why
 *   an earlier version appeared to launch and vanish.
 */
import { spawn, spawnSync } from 'node:child_process'
import { appendFileSync, existsSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'

const LOG = process.env.DSH_RESTART_LOG ?? ''
const IMAGE = process.env.DSH_RESTART_IMAGE ?? 'DeepSeek Harness.exe'
const EXE = process.env.DSH_RESTART_EXE ?? ''
const DRY = process.env.DSH_RESTART_DRY === '1'
const SPLASH = fileURLToPath(new URL('./splash.ps1', import.meta.url))
const STATE = join(tmpdir(), 'dsh-menu-state.txt')
const READY = join(tmpdir(), 'dsh-menu-splash.ready')
/** The window process, kept so this helper can tell when it closed itself. */
let splashChild = null

/** One line per step; the file outlives the app being restarted. */
function log(message) {
  if (LOG === '') return
  try {
    appendFileSync(LOG, `${new Date().toISOString()} helper ${message}\n`, 'utf8')
  } catch {
    // Logging must never take the restart down.
  }
}

/** @param phase - what the splash window should say. */
function setPhase(phase) {
  try {
    writeFileSync(STATE, phase, 'utf8')
  } catch {
    // A missing state file only costs the window its wording.
  }
}

/** @param ms - milliseconds. */
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * List the running processes of the app image.
 *
 * 之前不看 tasklist 的退出码：一旦它因为权限或策略失败，stdout 是空的，这里会
 * 返回一个空数组，调用方就会同时错两处 —— 停进程那步误判「已经全关了」（于是
 * 旧实例还活着又起一个新的，变成双开），启动那步误判「起不来」（卡片提示启动
 * 失败，其实应用已经在了）。所以这里把「查不到」和「查了但确实没有」分开。
 * @returns { ok: true, pids: number[] } 或 { ok: false, reason: string }。
 */
function appPids() {
  const result = spawnSync('tasklist', ['/FI', `IMAGENAME eq ${IMAGE}`, '/FO', 'CSV', '/NH'], { encoding: 'utf8', windowsHide: true })
  if (result.error !== undefined && result.error !== null) {
    return { ok: false, reason: result.error.message }
  }
  // tasklist 在「没有匹配进程」时也返回 0，失败（筛选语法错、权限不足）才非 0。
  if (result.status !== 0) {
    const detail = String(result.stderr ?? '').trim().split(/\r?\n/)[0] || `exit=${result.status}`
    return { ok: false, reason: detail }
  }
  const pids = []
  for (const line of String(result.stdout ?? '').split(/\r?\n/)) {
    const match = /^"([^"]+)","(\d+)"/.exec(line.trim())
    if (match !== null && match[1].toLowerCase() === IMAGE.toLowerCase()) pids.push(Number(match[2]))
  }
  return { ok: true, pids }
}

/**
 * 除本进程外的应用进程 id；查不到时返回 null。
 * 调用方必须区分 null（不知道）与 []（确实没有），否则会误判。
 * @param selfPid - 本 helper 的进程 id。
 */
function otherAppPids(selfPid) {
  const result = appPids()
  if (!result.ok) {
    log(`tasklist failed: ${result.reason}`)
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

/** Show the borderless restart window; it tracks STATE and closes itself on "up". */
function startSplash() {
  try {
    try {
      rmSync(READY, { force: true })
    } catch {
      // A leftover marker only costs one extra readiness check.
    }
    const child = spawn('powershell.exe', [
      '-STA', '-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden',
      '-File', SPLASH, '-StateFile', STATE, '-ReadyFile', READY,
      '-ProcessName', IMAGE.replace(/\.exe$/i, ''),
    ], { stdio: 'ignore', windowsHide: true })
    child.on('error', (error) => { log(`splash spawn error: ${error.message}`) })
    splashChild = child
    child.unref()
  } catch (error) {
    log(`splash failed: ${error instanceof Error ? error.message : String(error)}`)
  }
}

const self = process.pid
log(`start image="${IMAGE}" exe="${EXE}" dry=${DRY} self=${self} runAsNode=${process.env.ELECTRON_RUN_AS_NODE ?? '(unset)'}`)
setPhase('waiting')
// Hand-off first, shutdown second: the app is stopped only once a card can
// stand in for the page it takes away.
//
// The card is always started here rather than pre-warmed inside the running
// app: a card spawned by that app is a child of it and dies with it at
// shutdown, so a pre-warmed card could never cover the very restart it was
// warmed for (it vanished with the app and the restart showed no card).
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
log(`splash ready=${splashReady}`)
// Let the card's fade finish before the window under it disappears.
await sleep(220)

const targets = otherAppPids(self)
if (targets === null) {
  // 连「现在有哪些实例」都查不到时不能继续：既无法确认已经关干净，
  // 也无法确认新实例有没有起来，盲着走下去最容易变成双开。
  log('cannot enumerate app processes: aborting restart')
  setPhase('failed')
  process.exit(0)
}
log(`targets=${targets.join(',') || '(none)'}`)

if (DRY) {
  log('dry run: nothing stopped')
  setPhase('up')
  process.exit(0)
}

setPhase('stopping')
for (const pid of targets) {
  const result = spawnSync('taskkill', ['/F', '/PID', String(pid)], { encoding: 'utf8', windowsHide: true })
  log(`taskkill ${pid} => ${result.status === null ? 'no-status' : String(result.status)}`)
}

const gone = Date.now() + 20000
let remaining = []
while (Date.now() < gone) {
  const live = otherAppPids(self)
  // 查询本身失败时不要当成「已经关完」：那正是双开的入口。
  if (live === null) { await sleep(200); continue }
  remaining = live
  if (remaining.length === 0) break
  await sleep(200)
}
log(`remaining=${remaining.join(',') || '(none)'}`)
if (remaining.length > 0) {
  // 旧实例还在，就绝不能再起一个：两个 Electron 会抢同一份状态与配置。
  log(`still running after 20s (${remaining.join(',')}): not starting a second instance`)
  setPhase('failed')
  process.exit(0)
}
setPhase('stopped')
await sleep(500)

if (EXE === '') {
  log('no executable recorded: not starting anything')
  setPhase('failed')
  process.exit(0)
}

setPhase('starting')
try {
  const child = spawn(EXE, [], { env: appEnvironment(), detached: true, stdio: 'ignore', windowsHide: false })
  child.unref()
  log(`spawned "${EXE}"`)
} catch (error) {
  log(`start failed: ${error instanceof Error ? error.message : String(error)}`)
  setPhase('failed')
  process.exit(1)
}

const up = Date.now() + 45000
let running = []
let enumerateFailed = false
while (Date.now() < up) {
  const live = otherAppPids(self)
  if (live === null) {
    // 查不到不等于没起来；继续等，超过总时限再按「未知」处理。
    enumerateFailed = true
  } else {
    running = live
    if (running.length > 0) break
  }
  await sleep(250)
}
if (running.length === 0) {
  if (enumerateFailed) {
    // 应用很可能已经起来，只是 tasklist 用不了；不能报「启动失败」误导用户。
    log('could not verify the app started (tasklist unavailable); leaving the card to its own timeout')
    setPhase('up')
    process.exit(0)
  }
  log('app did not come up within 45s')
  setPhase('failed')
  process.exit(1)
}
log(`app process up: ${running.join(',')}`)

// The reloaded page decides the hand-back: its client module tells the fresh
// Host the UI is mounted, and the Host writes "up" for the card to fade out.
// Wait for the card (a child of this helper) to leave by itself.
const backstop = Date.now() + 25000
while (Date.now() < backstop) {
  const alive = splashChild !== null && splashChild.exitCode === null
  if (!alive) {
    log('splash closed itself')
    break
  }
  await sleep(250)
}
// Backstop for a page that never reports in.
setPhase('up')
log('done')