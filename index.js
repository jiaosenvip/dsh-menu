/**
 * Host half of the "菜单" (dsh-menu) bundle.
 *
 * Owns two independent capabilities:
 *  - restarting the Desktop app (and with it this Host), which needs a detached
 *    helper because nothing inside the Host can relaunch the shell it lives in;
 *  - user-defined menu actions, read from <DSH home>/menu.json on every request
 *    so editing the file shows up without a restart.
 */
import { spawn } from 'node:child_process'
import { appendFileSync, existsSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { resolveProfileDir, registryOf, updateAll } from './updater.mjs'
import { checkForUpdate, detectInstalledVersion, downloadInstaller, isDesktopApp, readUpdateState, startUpdateHelper } from './dsh-update.mjs'

export const inject = ['webServer']

const RESTART_PATH = '/dsh-menu/restart'
/** Start a bulk update; GET reads its progress. */
const UPDATE_PATH = '/dsh-menu/update-plugins'
/** The menu's rows: built-in items plus whatever the user configured. */
const ITEMS_PATH = '/dsh-menu/items'
/** Start one configured target: a URL, a path or a program name. */
const OPEN_PATH = '/dsh-menu/open'
/** Built-in Explorer / Task Manager actions. */
const ACTION_PATH = '/dsh-menu/action'
/** Open (and on first use create) the user's menu file. */
const CONFIG_PATH = '/dsh-menu/config'
/** The reloaded page reports that its UI is mounted and can replace the card. */
const UI_READY_PATH = '/dsh-menu/ui-ready'
/** Self-update of the Desktop app: GET reads the job, POST starts it. */
const DSH_UPDATE_PATH = '/dsh-menu/dsh-update'
/** Look for a newer release without downloading anything. */
const DSH_UPDATE_CHECK_PATH = '/dsh-menu/dsh-update/check'

const HELPER_PATH = fileURLToPath(new URL('./restart-helper.mjs', import.meta.url))

// 必须和 restart-helper.mjs 用同一个临时目录来源：它用的是 os.tmpdir()，
// 而 os.tmpdir() 在 Windows 上依次看 TEMP、TMP、系统默认目录。这里若只认 TEMP，
// 在 TEMP 未设置而 TMP 已设置的环境下两边会写到不同文件，Host 就永远读不到
// helper 写的 'starting'，重启卡片只能等到 25 秒兜底才消失。
const TEMP = tmpdir()
const STATE_PATH = join(TEMP, 'dsh-menu-state.txt')
const LOG_PATH = join(TEMP, 'dsh-menu.log')

/** DSH home: holds the user's menu file and the remembered sidebar pins. */
const DSH_HOME = process.env.DSH_HOME ?? join(homedir(), '.dsh')

/** The user's own menu file. */
const USER_MENU_PATH = join(DSH_HOME, 'menu.json')

/** Remembered unpinned sidebar panels: written before a restart, replayed on load. */
const PINS_PATH = '/dsh-menu/pins'
const PINS_FILE = join(DSH_HOME, 'menu-sidebar-pins.json')

/**
 * Append one timestamped line to the shared log.
 * @param message - what happened; never contains user data.
 */
function log(message) {
  try {
    rotateLog()
    appendFileSync(LOG_PATH, `${new Date().toISOString()} ${redact(message)}\n`, 'utf8')
  } catch {
    // Logging must never take the action down.
  }
}

// 日志会原样记下用户点开的目标，而带签名的分享链接、user:token@host 这类 URL
// 一旦落盘就是把凭据留在磁盘上。这里把 URL 的 userinfo 与查询串抹掉。
/** @param text - 原始日志文本。 @returns 脱敏后的文本。 */
function redact(text) {
  return String(text)
    // scheme://user:pass@host/... -> scheme://***@host/...
    .replace(/([a-z][a-z0-9+.-]*:\/\/)[^/\s@]+@/gi, '$1***@')
    // ?a=1&b=2 这类查询串（可能带 token/sig）整体折叠
    .replace(/([?&])([^\s?#]*)/g, (match, lead) => (lead === '?' ? '?…' : ''))
}

// 日志文件长期累加会无限增长；超过上限就整份换掉，只保留最近的一次运行。
const LOG_MAX_BYTES = 512 * 1024
function rotateLog() {
  try {
    if (!existsSync(LOG_PATH)) return
    if (statSync(LOG_PATH).size < LOG_MAX_BYTES) return
    rmSync(LOG_PATH, { force: true })
  } catch {
    // 轮转失败不影响写日志。
  }
}

/**
 * Describe the restart this Host would perform.
 * @returns the executable, its image name, the helper script and the log file.
 */
function describeRestart() {
  return {
    executable: process.execPath,
    image: basename(process.execPath),
    helper: HELPER_PATH,
    log: LOG_PATH,
    // Only the Desktop app runs the Host inside Electron; a `dsh web` Host is
    // plain Node, where stopping "the app" would mean stopping unrelated node
    // processes, so that case refuses instead.
    restartable: process.platform === 'win32' && process.versions.electron !== undefined && basename(process.execPath) !== 'node.exe',
  }
}

/** Start the detached relaunch helper. @param plan - values from describeRestart. */
function spawnHelper(plan) {
  const child = spawn(process.execPath, [plan.helper], {
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: '1',
      DSH_RESTART_LOG: plan.log,
      DSH_RESTART_IMAGE: plan.image,
      DSH_RESTART_EXE: plan.executable,
      DSH_RESTART_DRY: '0',
    },
    detached: true,
    stdio: 'ignore',
    windowsHide: true,
  })
  child.on('error', (error) => { log(`helper spawn error: ${error.message}`) })
  child.unref()
}

/** The restart phase the helper last wrote, if any. @returns the trimmed phase or the empty string. */
function restartPhase() {
  try {
    return readFileSync(STATE_PATH, 'utf8').trim()
  } catch {
    return ''
  }
}

/**
 * The page is mounted: hand a standing restart card back.
 *
 * Only the fresh page knows when its UI can actually replace the card. The
 * app's main window exists seconds before that (Electron creates the window
 * first), so the window handle handed the card back roughly 0.3s after launch
 * and the card was never seen.
 * @returns whether a card was waiting on this page.
 */
function markUiReady() {
  if (restartPhase() !== 'starting') return false
  try {
    writeFileSync(STATE_PATH, 'up', 'utf8')
  } catch {
    return false
  }
  log('ui ready: restart card handed back')
  return true
}

/** Expand a leading ~ so paths written like a shell would work. @param value - raw value. */
function expandHome(value) {
  if (value === '~') return homedir()
  if (value.startsWith('~/') || value.startsWith('~\\')) return join(homedir(), value.slice(2))
  return value
}

/**
 * Read the user's menu file.
 *
 * One item is one target: a URL, a local path or a program name. `path` is the
 * documented field; `target`, `url` and `command` stay accepted as aliases for
 * older files. Nothing distinguishes the kinds at run time — Start-Process
 * hands the string to the shell, which decides how to open it.
 * `label` is optional (the last path segment or the target itself is used).
 * @returns configured items, or an empty list plus a problem description.
 */
function readUserItems() {
  if (!existsSync(USER_MENU_PATH)) return { items: [], present: false }
  try {
    const parsed = JSON.parse(readFileSync(USER_MENU_PATH, 'utf8'))
    const raw = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.items) ? parsed.items : []
    const items = []
    for (const entry of raw) {
      if (entry === null || typeof entry !== 'object') continue
      const first = (value) => (typeof value === 'string' ? value.trim() : '')
      const target = first(entry.path) || first(entry.target) || first(entry.url) || first(entry.command)
      if (target === '') continue
      const label = first(entry.label) || (basename(target) || target)
      items.push({ label: label.slice(0, 60), target })
    }
    return { items, present: true }
  } catch (error) {
    return { items: [], present: true, problem: error instanceof Error ? error.message : String(error) }
  }
}

/**
 * Normalize one panel-id list: strings only, trimmed, unique and bounded.
 * @param value - candidate list from a request or the saved file.
 * @returns the acceptable ids, in first-seen order.
 */
function sanitizePanels(value) {
  if (!Array.isArray(value)) return []
  const seen = new Set()
  for (const entry of value) {
    if (typeof entry !== 'string') continue
    const id = entry.trim().slice(0, 120)
    if (id !== '' && !seen.has(id) && seen.size < 200) seen.add(id)
  }
  return [...seen]
}

/**
 * Read the remembered unpinned panel ids.
 * @returns the ids, or an empty list when the file is absent or unusable.
 */
function readPinnedPanels() {
  if (!existsSync(PINS_FILE)) return []
  try {
    const parsed = JSON.parse(readFileSync(PINS_FILE, 'utf8'))
    const raw = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.unpinned) ? parsed.unpinned : []
    return sanitizePanels(raw)
  } catch {
    return []
  }
}

/**
 * Remember the unpinned panel ids; the next page load replays them into the
 * sidebar, which keeps its own pin choices in memory only.
 * @param ids - panel ids currently folded into the More menu.
 */
function writePinnedPanels(ids) {
  const unpinned = sanitizePanels(ids)
  writeFileSync(PINS_FILE, JSON.stringify({ unpinned }, null, 2) + '\n', 'utf8')
  log(`remembered ${unpinned.length} hidden panel(s)`)
}

/** The template written when the user opens a menu file that does not exist yet. */
function userMenuTemplate() {
  const items = [
    { label: 'GitHub', path: 'https://github.com' },
    { label: '打开下载目录', path: '~/Downloads' },
  ]
  if (process.platform === 'win32') items.push({ label: '任务管理器', path: 'taskmgr.exe' })
  else if (process.platform === 'darwin') items.push({ label: '计算器', path: '/System/Applications/Calculator.app' })
  return JSON.stringify({ items }, null, 2) + '\n'
}

/** Quote one target for PowerShell's single-quoted literal form. @param value - raw text. */
function psQuote(value) {
  return `'${value.replace(/'/g, "''")}'`
}

/**
 * Run one hidden PowerShell script without waiting for it.
 *
 * Hidden and unreferenced so starting a target never blocks the Host or keeps
 * it alive; the target itself outlives the short-lived launcher.
 * @param script - PowerShell text; the caller is responsible for quoting.
 * @param what - short tag for the log.
 * @param detail - target to log when the script fails, if any.
 */
function runPowerShell(script, what, detail) {
  // The Host runs in Electron's Node mode, so this process carries
  // ELECTRON_RUN_AS_NODE=1. A launched GUI app inherits it and — if it is an
  // Electron app too — starts as plain Node, never shows a window and exits at
  // once. The launcher needs a normal environment: drop the switch.
  const env = { ...process.env }
  delete env.ELECTRON_RUN_AS_NODE
  const child = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-Command', script], {
    env,
    stdio: 'ignore',
    windowsHide: true,
  })
  child.on('error', (error) => { log(`${what} failed: ${error.message}`) })
  child.on('exit', (code) => {
    if (code !== 0) log(`${what} exit=${code}${detail ? ` target=${detail}` : ''}`)
  })
  child.unref()
}

/** Start a detached helper process without keeping the Host alive. */
function runDetached(command, args, what, detail) {
  const env = { ...process.env }
  delete env.ELECTRON_RUN_AS_NODE
  const child = spawn(command, args, { env, stdio: 'ignore', detached: true, windowsHide: true })
  child.on('error', (error) => { log(`${what} failed: ${error.message}`) })
  child.on('exit', (code) => { if (code !== 0) log(`${what} exit=${code}${detail ? ` target=${detail}` : ''}`) })
  child.unref()
}

/**
 * Start whatever one target points at.
 *
 * Windows uses PowerShell Start-Process so URLs, folders, files and PATH names
 * behave like Win+R. macOS/Linux open URLs and existing paths through open /
 * xdg-open, run executable files directly, and send bare commands (with their
 * arguments) through the user's shell. `~` is expanded here.
 * @param target - URL, path or program name.
 * @param what - short tag for the log.
 */
function startLine(target, what) {
  const expanded = expandHome(target.trim())
  if (process.platform === 'win32') {
    runPowerShell(`Start-Process ${psQuote(expanded)}`, what, target.slice(0, 120))
    return
  }
  const detail = target.slice(0, 120)
  const opener = process.platform === 'darwin' ? 'open' : 'xdg-open'
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(expanded)) {
    runDetached(opener, [expanded], what, detail)
    return
  }
  if (existsSync(expanded)) {
    let executable = false
    try { const stat = statSync(expanded); executable = stat.isFile() && (stat.mode & 0o111) !== 0 } catch { executable = false }
    if (executable) runDetached(expanded, [], what, detail)
    else runDetached(opener, [expanded], what, detail)
    return
  }
  const shell = process.env.SHELL || (process.platform === 'darwin' ? '/bin/zsh' : '/bin/sh')
  runDetached(shell, ['-lc', expanded], what, detail)
}

/**
 * End Explorer and let Windows bring it back.
 *
 * Explorer usually restarts itself after being ended; the guarded Start-Process
 * covers the case where it does not, without opening a second window when it
 * already did.
 */
function restartExplorer() {
  runPowerShell([
    'Stop-Process -Name explorer -Force -ErrorAction SilentlyContinue',
    'Start-Sleep -Milliseconds 600',
    'if (-not (Get-Process -Name explorer -ErrorAction SilentlyContinue)) { Start-Process explorer.exe }',
  ].join('; '), 'restart explorer')
}

/**
 * Answer one request with a small JSON document.
 * @param res - the response this route owns.
 * @param status - HTTP status code.
 * @param body - JSON-safe payload.
 */
function sendJson(res, status, body) {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  })
  res.end(JSON.stringify(body))
}

/**
 * Run one of the built-in Windows shell actions.
 *
 * Explorer and Task Manager are plain targets, started exactly like a custom
 * item; only the restart needs its own script.
 * @param action - action name from the menu.
 * @returns true when the action is known and was started.
 */
function runSystemAction(action) {
  if (action === 'restart-explorer') {
    restartExplorer()
    return true
  }
  if (action === 'open-explorer') {
    startLine('explorer.exe', 'open explorer')
    return true
  }
  if (action === 'open-taskmgr') {
    startLine('taskmgr.exe', 'open taskmgr')
    return true
  }
  return false
}

/**
 * Read a JSON request body.
 * @param req - incoming request.
 * @param limit - maximum accepted bytes.
 * @returns parsed value, or undefined when the body is unusable.
 */
function readJson(req, limit = 64 * 1024) {
  return new Promise((resolve) => {
    const chunks = []
    let size = 0
    req.on('data', (chunk) => {
      size += chunk.length
      if (size <= limit) chunks.push(chunk)
    })
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'))
      } catch {
        resolve(undefined)
      }
    })
    req.on('error', () => { resolve(undefined) })
  })
}

/**
 * Run the restart the menu row performs: start the detached helper that owns
 * the whole sequence. Shared by the HTTP route (the sidebar button) and the
 * `dshMenu` Host service (other plugins, e.g. im-lite's /restart).
 * @returns a JSON-safe result for the caller.
 */
function performRestart() {
  const plan = describeRestart()
  log(`restart requested image="${plan.image}"`)
  if (!plan.restartable) {
    return process.platform === 'win32'
      ? { ok: false, error: 'not-desktop-app', message: '当前 Host 不是桌面应用，不能重启。' }
      : { ok: false, error: 'unsupported-platform', message: '当前系统暂不支持一键重启 DSH，请手动退出并重新打开。' }
  }
  try {
    spawnHelper(plan)
    log('helper spawned')
    return { ok: true, action: 'restarting', log: LOG_PATH, message: '正在重启 DSH…' }
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    log(`helper spawn failed: ${detail}`)
    return { ok: false, error: detail, message: `重启失败：${detail}` }
  }
}

/** The one update job; the Host keeps it in memory until the next restart. */
let updateJob = null
let updateJobId = 0

/**
 * The progress document the menu polls.
 * @returns running flag plus the job, if one was started.
 */
function viewUpdateJob() {
  if (updateJob === null) return { ok: true, running: false, job: null }
  return {
    ok: true,
    running: updateJob.running,
    job: {
      id: updateJob.id,
      running: updateJob.running,
      phase: updateJob.phase,
      startedAt: updateJob.startedAt,
      finishedAt: updateJob.finishedAt,
      scan: updateJob.scan,
      updated: updateJob.updated,
      skipped: updateJob.skipped,
      failed: updateJob.failed,
      install: updateJob.install,
      verify: updateJob.verify,
      backupDir: updateJob.backupDir,
      restartRequired: updateJob.restartRequired === true,
      error: updateJob.error ?? '',
      logTail: updateJob.log.slice(-25).join('\n'),
      outputTail: String(updateJob.output ?? '').slice(-3000),
    },
  }
}

/**
 * Start one bulk update in the background; the HTTP request returns at once.
 * @returns the job when started, an error when one is already running.
 */
function startUpdate() {
  if (updateJob !== null && updateJob.running) {
    return { ok: false, error: 'already-running', job: viewUpdateJob().job }
  }
  const profileDir = resolveProfileDir()
  if (profileDir === null) {
    return { ok: false, error: 'profile-not-found', message: '找不到 profile 目录，更新无法进行。' }
  }
  const job = {
    id: ++updateJobId,
    running: true,
    phase: 'scanning',
    startedAt: new Date().toISOString(),
    finishedAt: null,
    scan: null,
    updated: [],
    skipped: [],
    failed: [],
    install: null,
    verify: [],
    backupDir: null,
    restartRequired: false,
    log: [],
    output: '',
  }
  updateJob = job
  const record = (text) => {
    job.log.push(text)
    if (job.log.length > 200) job.log.splice(0, job.log.length - 200)
  }
  record('update started: profile=' + profileDir)
  log('update started: profile=' + profileDir)
  const onPhase = (event) => {
    if (event.phase === 'installing-output') {
      job.output = (job.output + String(event.chunk ?? '')).slice(-8000)
      return
    }
    job.phase = event.phase
    if (event.scan !== undefined) job.scan = event.scan
    if (event.updated !== undefined) job.updated = event.updated
    if (event.install !== undefined) {
      job.install = {
        ok: event.install.ok === true,
        code: event.install.code ?? null,
        timedOut: event.install.timedOut === true,
        tail: String(event.install.tail ?? '').slice(-4000),
      }
    }
    if (event.result !== undefined) {
      const result = event.result
      job.updated = result.updated ?? job.updated
      job.skipped = result.skipped ?? job.skipped
      job.failed = result.failed ?? job.failed
      job.verify = result.verify ?? job.verify
      job.backupDir = result.backupDir ?? job.backupDir
      job.restartRequired = result.restartRequired === true
    }
    record('phase=' + event.phase)
  }
  void updateAll({ profileDir, registry: registryOf(), onPhase })
    .then((result) => {
      job.updated = result.updated
      job.skipped = result.skipped
      job.failed = result.failed
      job.verify = result.verify ?? []
      job.backupDir = result.backupDir ?? null
      job.restartRequired = result.restartRequired === true
      job.install = result.install === null ? null : {
        ok: result.install.ok === true,
        code: result.install.code ?? null,
        timedOut: result.install.timedOut === true,
        tail: String(result.install.tail ?? '').slice(-4000),
      }
      job.phase = result.ok ? 'done' : 'failed'
      job.running = false
      job.finishedAt = new Date().toISOString()
      record('finished: updated=' + result.updated.length + ' ok=' + result.ok)
      log('update finished: updated=' + result.updated.length + ' ok=' + result.ok)
    })
    .catch((error) => {
      const detail = error instanceof Error ? error.message : String(error)
      job.phase = 'failed'
      job.running = false
      job.finishedAt = new Date().toISOString()
      job.error = detail
      record('failed: ' + detail)
      log('update crashed: ' + detail)
    })
  return { ok: true, job: viewUpdateJob().job }
}

/** The one self-update job; restarting the app loses it by design. */
let dshUpdateJob = null
let dshUpdateJobId = 0

/**
 * The progress document the update dialog polls.
 * @returns running flag and the job, if one was started.
 */
function viewDshUpdateJob() {
  if (dshUpdateJob === null) return { running: false, job: null }
  const job = dshUpdateJob
  return {
    running: job.running,
    job: {
      id: job.id,
      running: job.running,
      phase: job.phase,
      startedAt: job.startedAt,
      finishedAt: job.finishedAt,
      check: job.check,
      progress: job.progress,
      error: job.error ?? '',
    },
  }
}

/**
 * The page's first look: running version, the live job and the record the
 * helper left behind (the record is what survives the app restart).
 * @returns a JSON-safe status document.
 */
async function dshUpdateStatus() {
  const desktop = isDesktopApp()
  return {
    ok: true,
    current: desktop ? await detectInstalledVersion() : '',
    desktop,
    ...viewDshUpdateJob(),
    last: readUpdateState(),
  }
}

/**
 * Ask the newest release and its installer; nothing is written.
 * @returns the check result, or a readable error.
 */
async function checkDshUpdate() {
  if (!isDesktopApp()) return { ok: false, error: 'not-desktop-app' }
  try {
    const result = await checkForUpdate()
    log('dsh update check: current=' + result.current + ' latest=' + result.latest + ' newer=' + result.newer + ' source=' + result.installer.source)
    return { ok: true, check: result }
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    log('dsh update check failed: ' + detail)
    return { ok: false, error: detail }
  }
}

/**
 * Start one self-update in the background: check, download, verify, hand the
 * install sequence to the detached helper. The HTTP request returns at once.
 * @returns the job when started, an error when one is already running.
 */
function startDshUpdate() {
  if (dshUpdateJob !== null && dshUpdateJob.running) {
    return { ok: false, error: 'already-running', job: viewDshUpdateJob().job }
  }
  if (!isDesktopApp()) {
    return { ok: false, error: 'not-desktop-app', message: '当前 Host 不是桌面应用，无法自动安装桌面版更新。' }
  }
  const job = {
    id: ++dshUpdateJobId,
    running: true,
    phase: 'checking',
    startedAt: new Date().toISOString(),
    finishedAt: null,
    check: null,
    progress: null,
    error: '',
  }
  dshUpdateJob = job
  log('dsh update started')
  void runDshUpdate(job).catch((error) => {
    const detail = error instanceof Error ? error.message : String(error)
    job.phase = 'failed'
    job.error = detail
    job.running = false
    job.finishedAt = new Date().toISOString()
    log('dsh update failed: ' + detail)
  })
  return { ok: true, job: viewDshUpdateJob().job }
}

/**
 * The body of one self-update job. The check is repeated here rather than
 * trusted from the page, so the download URL always belongs to a real release.
 * @param job - the job to advance.
 */
async function runDshUpdate(job) {
  const check = await checkForUpdate()
  job.check = check
  if (check.newer !== true) {
    job.phase = 'done'
    job.running = false
    job.finishedAt = new Date().toISOString()
    log('dsh update: already current')
    return
  }
  job.phase = 'downloading'
  job.progress = { received: 0, total: 0, bytes: 0 }
  const installer = await downloadInstaller({
    url: check.installer.url,
    sha256: check.installer.sha256,
    sha512: check.installer.sha512 ?? '',
    version: check.latest,
    onProgress: (progress) => { job.progress = progress },
  })
  job.progress = { received: installer.bytes, total: installer.bytes, bytes: 1 }
  job.phase = 'installing'
  startUpdateHelper({
    installerPath: installer.file,
    installerSha256: installer.sha256,
    target: check.latest,
    current: check.current,
    executable: process.execPath,
    log,
    logPath: LOG_PATH,
  })
  job.phase = 'starting'
  job.running = false
  job.finishedAt = new Date().toISOString()
  log('dsh update handed to helper: ' + check.latest)
}

/** Register every route of this bundle. @param ctx - Host plugin context. */
export function apply(ctx) {
  // The restart is published as a Host service so another plugin can run the
  // very same sequence the menu row runs, instead of re-implementing it.
  ctx.provide?.('dshMenu', {
    restart: () => performRestart(),
    describe: () => describeRestart(),
    update: () => startUpdate(),
    updateStatus: () => viewUpdateJob(),
    dshUpdate: () => startDshUpdate(),
    dshUpdateCheck: () => checkDshUpdate(),
    dshUpdateStatus: () => dshUpdateStatus(),
  })
  ctx.effect(() => {
    const disposeItems = ctx.webServer.register({
      kind: 'exact',
      path: ITEMS_PATH,
      auth: 'required',
      handler: (req, res) => {
        if (req.method !== 'GET') {
          sendJson(res, 405, { ok: false, error: 'method-not-allowed' })
          return
        }
        const user = readUserItems()
        sendJson(res, 200, {
          ok: true,
          file: USER_MENU_PATH,
          present: user.present,
          problem: user.problem,
          items: user.items,
          platform: process.platform,
        })
      },
    })

    const disposeOpen = ctx.webServer.register({
      kind: 'exact',
      path: OPEN_PATH,
      auth: 'required',
      handler: async (req, res) => {
        if (req.method !== 'POST') {
          sendJson(res, 405, { ok: false, error: 'method-not-allowed' })
          return
        }
        const body = await readJson(req)
        const target = typeof body?.target === 'string' ? body.target.trim() : ''
        if (target === '') {
          sendJson(res, 400, { ok: false, error: 'missing-target' })
          return
        }
        log(`open requested ${target.slice(0, 200)}`)
        startLine(target, 'open')
        sendJson(res, 200, { ok: true })
      },
    })
    const disposeAction = ctx.webServer.register({
      kind: 'exact',
      path: ACTION_PATH,
      auth: 'required',
      handler: async (req, res) => {
        if (req.method !== 'POST') {
          sendJson(res, 405, { ok: false, error: 'method-not-allowed' })
          return
        }
        if (process.platform !== 'win32') {
          sendJson(res, 400, { ok: false, error: 'unsupported-platform' })
          return
        }
        const body = await readJson(req)
        const action = typeof body?.action === 'string' ? body.action : ''
        if (!runSystemAction(action)) {
          sendJson(res, 400, { ok: false, error: 'unknown-action' })
          return
        }
        sendJson(res, 200, { ok: true })
      },
    })

    const disposeConfig = ctx.webServer.register({
      kind: 'exact',
      path: CONFIG_PATH,
      auth: 'required',
      handler: (req, res) => {
        if (req.method !== 'POST') {
          sendJson(res, 405, { ok: false, error: 'method-not-allowed' })
          return
        }
        try {
          if (!existsSync(USER_MENU_PATH)) writeFileSync(USER_MENU_PATH, userMenuTemplate(), 'utf8')
          startLine(USER_MENU_PATH, 'open config')
        } catch (error) {
          sendJson(res, 500, { ok: false, error: error instanceof Error ? error.message : String(error) })
          return
        }
        sendJson(res, 200, { ok: true, file: USER_MENU_PATH })
      },
    })

    const disposePins = ctx.webServer.register({
      kind: 'exact',
      path: PINS_PATH,
      auth: 'required',
      handler: async (req, res) => {
        if (req.method === 'GET') {
          const unpinned = readPinnedPanels()
          log(`pins read: ${unpinned.length}`)
          sendJson(res, 200, { ok: true, unpinned })
          return
        }
        if (req.method !== 'POST') {
          sendJson(res, 405, { ok: false, error: 'method-not-allowed' })
          return
        }
        const body = await readJson(req)
        if (body === undefined || !Array.isArray(body.unpinned)) {
          sendJson(res, 400, { ok: false, error: 'missing-unpinned' })
          return
        }
        try {
          writePinnedPanels(body.unpinned)
        } catch (error) {
          sendJson(res, 500, { ok: false, error: error instanceof Error ? error.message : String(error) })
          return
        }
        sendJson(res, 200, { ok: true })
      },
    })

    const disposeUiReady = ctx.webServer.register({
      kind: 'exact',
      path: UI_READY_PATH,
      auth: 'required',
      handler: (req, res) => {
        if (req.method !== 'POST') {
          sendJson(res, 405, { ok: false, error: 'method-not-allowed' })
          return
        }
        sendJson(res, 200, { ok: true, handedBack: markUiReady() })
      },
    })

    const disposeRestart = ctx.webServer.register({
      kind: 'exact',
      path: RESTART_PATH,
      auth: 'required',
      handler: async (req, res) => {
        if (req.method !== 'POST') {
          sendJson(res, 405, { ok: false, error: 'method-not-allowed' })
          return
        }
        // The page belongs to the window that is about to die: take its last
        // known pin choices before anything stops, so the next load restores them.
        const body = await readJson(req)
        if (body !== undefined && Array.isArray(body.unpinned)) {
          try {
            writePinnedPanels(body.unpinned)
          } catch (error) {
            log(`remember pins failed: ${error instanceof Error ? error.message : String(error)}`)
          }
        }
        const result = performRestart()
        if (!result.ok) {
          sendJson(res, result.error === 'not-desktop-app' ? 409 : 500, { ok: false, error: result.error })
          return
        }
        sendJson(res, 202, { ok: true, action: 'restarting', log: LOG_PATH })
      },
    })

    const disposeUpdate = ctx.webServer.register({
      kind: 'exact',
      path: UPDATE_PATH,
      auth: 'required',
      handler: async (req, res) => {
        if (req.method === 'GET') {
          sendJson(res, 200, viewUpdateJob())
          return
        }
        if (req.method !== 'POST') {
          sendJson(res, 405, { ok: false, error: 'method-not-allowed' })
          return
        }
        const result = startUpdate()
        sendJson(res, result.ok ? 202 : 409, result)
      },
    })

    const disposeDshUpdate = ctx.webServer.register({
      kind: 'exact',
      path: DSH_UPDATE_PATH,
      auth: 'required',
      handler: async (req, res) => {
        if (req.method === 'GET') {
          sendJson(res, 200, await dshUpdateStatus())
          return
        }
        if (req.method !== 'POST') {
          sendJson(res, 405, { ok: false, error: 'method-not-allowed' })
          return
        }
        const result = startDshUpdate()
        sendJson(res, result.ok ? 202 : 409, result)
      },
    })

    const disposeDshUpdateCheck = ctx.webServer.register({
      kind: 'exact',
      path: DSH_UPDATE_CHECK_PATH,
      auth: 'required',
      handler: async (req, res) => {
        if (req.method !== 'POST') {
          sendJson(res, 405, { ok: false, error: 'method-not-allowed' })
          return
        }
        const result = await checkDshUpdate()
        sendJson(res, result.ok ? 200 : 502, result)
      },
    })

    return () => {
      disposeItems()
      disposeAction()
      disposeOpen()
      disposeConfig()
      disposePins()
      disposeUiReady()
      disposeRestart()
      disposeUpdate()
      disposeDshUpdate()
      disposeDshUpdateCheck()
    }
  }, 'dsh-menu: routes')
}
