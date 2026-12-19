/**
 * Client half of the "菜单" (dsh-menu) bundle.
 *
 * One row in the sidebar foot, styled like the host's own footer rows, that
 * opens a small menu: restarting the Desktop app, a bulk plugin update, and the
 * user's own items from <DSH home>/menu.json.
 */
window.__ModuleLoader__.load({
  id: 'dsh-menu',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    let ReactDOM = null
    try {
      ReactDOM = require('react-dom')
    } catch {
      ReactDOM = null
    }
    const NS = 'dshMenu'
    const FOOT_SLOT = 'sidebar.footer.action'
    const ITEMS_PATH = '/dsh-menu/items'
    const OPEN_PATH = '/dsh-menu/open'
    const CONFIG_PATH = '/dsh-menu/config'
    const RESTART_PATH = '/dsh-menu/restart'
    const UPDATE_PATH = '/dsh-menu/update-plugins'
    const ACTION_PATH = '/dsh-menu/action'
    const PINS_PATH = '/dsh-menu/pins'
    const UI_READY_PATH = '/dsh-menu/ui-ready'
    const DSH_UPDATE_PATH = '/dsh-menu/dsh-update'
    const DSH_UPDATE_CHECK_PATH = '/dsh-menu/dsh-update/check'
    /** The sidebar pin bridge of this page; null until apply(). */
    let pinBridge = null
    const DICTS = {
      zh: {
        label: '菜单',
        hint: '菜单：重启 DSH、资源管理器、任务管理器、自定义项',
        restart: '重启 DSH',
        restarting: '正在重启…',
        restartExplorer: '重启资源管理器',
        openExplorer: '打开资源管理器',
        openTaskmgr: '打开任务管理器',
        edit: '编辑自定义菜单…',
        empty: '还没有自定义项，点上面那行添加',
        openFailed: '打开失败：{message}',
        configFailed: '无法打开菜单文件：{message}',
        itemsFailed: '读取自定义菜单失败：{message}',
        update: '更新 DSH插件',
        updateHint: '更新 DSH插件：检查并批量更新全部可更新的插件',
        updating: '正在更新…',
        updateConfirm: '将检查并批量更新所有可自动更新的插件（npm 版本与 GitHub 提交）。安装可能需要几分钟，完成后需要重启 DSH 才能生效。继续吗？',
        updateTitle: '更新 DSH插件',
        updateChecking: '正在检查可用更新…',
        updateApplying: '正在写入新版本…',
        updateInstalling: '正在安装依赖，可能需要几分钟…',
        updateDone: '更新完成',
        updateFailed: '更新失败',
        updateNone: '所有插件都是最新版本',
        updateUpdated: '已更新 {count} 个插件',
        updateSkipped: '已跳过 {count} 个本地或无法比对的插件',
        updateFailedCount: '{count} 个插件检查失败',
        updateBackup: '备份在 {path}',
        updateRestart: '重启 DSH',
        updateClose: '关闭',
        updateAlready: '已经有一个更新在运行，可在进度窗口里查看。',
        dshUpdate: '更新 DSH',
        dshUpdating: '正在更新 DSH…',
        dshUpdateTitle: '更新 DSH',
        dshUpdateChecking: '正在检查新版本…',
        dshUpdateAvailable: '发现新版本 v{latest}',
        dshUpdateNone: '已是最新版本 v{current}',
        dshUpdateFromTo: 'v{current} → v{latest}',
        dshUpdateUnverified: '未取得官方校验值，安装包无法与官方比对，仅校验文件完整性。',
        dshUpdateInstall: '下载并安装',
        dshUpdateConfirm: '将下载并安装 DSH v{latest}（约 300MB）。安装期间应用会关闭，完成后自动重新打开。继续吗？',
        dshUpdateDownloading: '正在下载安装包…',
        dshUpdateDownloadProgress: '{done} / {total}',
        dshUpdateInstalling: '正在准备安装…',
        dshUpdateStarting: '更新完成，正在启动新版本…',
        dshUpdateFailed: '更新失败',
        dshUpdateRetry: '重试',
        dshUpdateCancel: '取消',
        dshUpdateClose: '关闭',
        dshUpdateNotDesktop: '当前不是桌面版，无法自动安装桌面版更新。',
        dshUpdateLastFailed: '上次更新没有完成。',
        dshUpdateLastLocked: '上次更新没有完成：安装目录被其他程序占用（例如 IDE 的文件监视或杀毒软件）。请关闭这类程序后重试。',
        dshUpdateLastNotApplied: '上次更新没有完成：安装器没有替换成新版本（{detail}）。详情见 %TEMP% 下的 dsh-menu.log。',
        dshUpdateLastAppRunning: '上次更新没有完成：旧的应用进程没有完全退出，更新没有开始。请稍后重试。',
        dshUpdateLastChecksum: '上次更新没有完成：安装包校验失败，请重试。',
        dshUpdateLastInstallerMissing: '上次更新没有完成：安装包文件缺失，请重试。',
        dshUpdateLastFailedWith: '上次更新没有完成：{detail}',
        dshUpdateDownloadHint: '下载在后台进行，关闭本窗口后可继续做其他事。',
        dshUpdateStepPrepare: '准备更新',
        dshUpdateStepDownload: '下载安装包',
        dshUpdateStepInstall: '安装新版本',
        dshUpdateStepStart: '启动新版本',
        dshUpdateLastDone: '已更新到 v{target}',
        dshUpdateAlready: '已经有一个更新在运行，正在显示进度。',
      },
      en: {
        label: 'Menu',
        hint: 'Menu: restart DSH, Explorer, Task Manager, your own items',
        restart: 'Restart DSH',
        restarting: 'Restarting…',
        restartExplorer: 'Restart Explorer',
        openExplorer: 'Open File Explorer',
        openTaskmgr: 'Open Task Manager',
        edit: 'Edit custom menu…',
        empty: 'No custom items yet — use the row above to add some',
        openFailed: 'Could not open: {message}',
        configFailed: 'Could not open the menu file: {message}',
        itemsFailed: 'Could not read the custom menu: {message}',
        update: 'Update DSH plugins',
        updateHint: 'Update DSH plugins: check and update every plugin with a remote source',
        updating: 'Updating…',
        updateConfirm: 'This checks every plugin with a comparable source (npm versions and GitHub commits) and installs the new versions in one pass. It can take a few minutes, and DSH must restart before they take effect. Continue?',
        updateTitle: 'Update DSH plugins',
        updateChecking: 'Checking for updates…',
        updateApplying: 'Writing the new versions…',
        updateInstalling: 'Installing dependencies; this can take a few minutes…',
        updateDone: 'Update complete',
        updateFailed: 'Update failed',
        updateNone: 'Every plugin is already up to date',
        updateUpdated: 'Updated {count} plugin(s)',
        updateSkipped: 'Skipped {count} local or incomparable plugin(s)',
        updateFailedCount: '{count} plugin(s) could not be checked',
        updateBackup: 'Backup: {path}',
        updateRestart: 'Restart DSH',
        updateClose: 'Close',
        updateAlready: 'An update is already running; watch it in the progress window.',
        dshUpdate: 'Update DSH',
        dshUpdating: 'Updating DSH…',
        dshUpdateTitle: 'Update DSH',
        dshUpdateChecking: 'Checking for a newer version…',
        dshUpdateAvailable: 'Version v{latest} is available',
        dshUpdateNone: 'Already up to date (v{current})',
        dshUpdateFromTo: 'v{current} → v{latest}',
        dshUpdateUnverified: 'No official checksum was available; the file is verified only for integrity.',
        dshUpdateInstall: 'Download and install',
        dshUpdateConfirm: 'This downloads and installs DSH v{latest} (about 300MB). The app closes while it installs and reopens when done. Continue?',
        dshUpdateDownloading: 'Downloading the installer…',
        dshUpdateDownloadProgress: '{done} / {total}',
        dshUpdateInstalling: 'Preparing the install…',
        dshUpdateStarting: 'Update finished; starting the new version…',
        dshUpdateFailed: 'Update failed',
        dshUpdateRetry: 'Retry',
        dshUpdateCancel: 'Cancel',
        dshUpdateClose: 'Close',
        dshUpdateNotDesktop: 'This is not the desktop app, so the desktop update cannot be installed from here.',
        dshUpdateLastFailed: 'The last update did not finish.',
        dshUpdateLastLocked: 'The last update did not finish: another program is holding the install folder (an IDE file watcher or antivirus, for example). Close it and try again.',
        dshUpdateLastNotApplied: 'The last update did not finish: the installer did not replace the version ({detail}). See dsh-menu.log in %TEMP%.',
        dshUpdateLastAppRunning: 'The last update did not finish: the old app processes did not exit, so the update never started. Try again later.',
        dshUpdateLastChecksum: 'The last update did not finish: the installer checksum check failed. Please try again.',
        dshUpdateLastInstallerMissing: 'The last update did not finish: the downloaded installer is missing. Please try again.',
        dshUpdateLastFailedWith: 'The last update did not finish: {detail}',
        dshUpdateDownloadHint: 'The download runs in the background; you can close this window and keep working.',
        dshUpdateStepPrepare: 'Prepare update',
        dshUpdateStepDownload: 'Download installer',
        dshUpdateStepInstall: 'Install new version',
        dshUpdateStepStart: 'Start new version',
        dshUpdateLastDone: 'Updated to v{target}',
        dshUpdateAlready: 'An update is already running; showing its progress.',
      },
    }
    // One full-width row in the host's footer geometry (32px, 14px, weight 400,
    // primary ink, 3px paint inset), plus the separators that set the block apart.
    const CSS = [
      '.dsh-menu-block{display:flex;flex-direction:column;flex:1 1 auto;min-width:0;box-sizing:border-box;margin:2px 0;padding:2px 0;border-top:1px solid var(--dsw-alias-border-l2,#0f111514);border-bottom:1px solid var(--dsw-alias-border-l2,#0f111514)}',
      '.dsh-menu-trigger{box-sizing:border-box;display:flex;align-items:center;gap:8px;width:auto;align-self:stretch;min-width:0;height:32px;padding:6px calc(var(--dsh-sidebar-row-padding,12px) - var(--dsh-sidebar-paint-inset,3px));margin:0 calc(var(--dsh-sidebar-paint-inset,3px) + 1px);border:0;border-inline:var(--dsh-sidebar-paint-inset,3px) solid transparent;border-radius:var(--dsw-radius-md,12px);background:padding-box;background:transparent;color:var(--dsw-alias-label-primary,#0f1115);font-size:14px;font-weight:400;font-family:inherit;line-height:22px;text-align:left;cursor:pointer;transition:background-color .12s ease;padding-left:3px}',
      '.dsh-menu-trigger:hover{background:var(--dsw-alias-interactive-bg-hover)}',
      '.dsh-menu-trigger:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-2px}',
      '.dsh-menu-trigger-icon{flex:none;display:inline-flex;align-items:center;justify-content:center;width:14px;height:14px;color:var(--dsw-alias-label-secondary,#646a73)} .dsh-menu-trigger-icon svg{display:block;margin:auto}',
      '.dsh-menu-trigger-label{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.dsh-menu-popup{position:fixed;z-index:2147482000;box-sizing:border-box;min-width:212px;max-width:320px;padding:4px;border:1px solid var(--dsw-alias-border-l1,#e5e6eb);border-radius:8px;background:var(--dsw-specific-menu,rgba(255,255,255,.98));backdrop-filter:var(--dsw-menu-backdrop-filter,saturate(140%) blur(18px));-webkit-backdrop-filter:var(--dsw-menu-backdrop-filter,saturate(140%) blur(18px));box-shadow:var(--dsw-elevation-prominent,0 8px 24px rgba(15,17,21,.18))}',
      '.dsh-menu-row{box-sizing:border-box;display:flex;align-items:center;gap:8px;width:100%;min-height:32px;padding:0 8px;border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-primary,#0f1115);font-size:13px;font-weight:400;font-family:inherit;line-height:20px;text-align:left;cursor:pointer}',
      '.dsh-menu-row:hover{background:var(--dsw-alias-interactive-bg-hover)}',
      '.dsh-menu-row:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-2px}',
      '.dsh-menu-row:disabled{opacity:.55;cursor:default}',
      '.dsh-menu-row-icon{flex:none;display:inline-flex;align-items:center;justify-content:center;width:14px;height:14px;color:var(--dsw-alias-label-secondary,#646a73)} .dsh-menu-row-icon svg{display:block;margin:auto}',
      '.dsh-menu-row:disabled .dsh-menu-row-icon{opacity:.7}',
      '.dsh-menu-row-label{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.dsh-menu-sep{height:1px;margin:4px 2px;background:var(--dsw-alias-border-l2,#e5e6eb)}',
      '.dsh-menu-note{margin:0;padding:6px 8px;color:var(--dsw-alias-label-tertiary,#8a919e);font-size:12px;line-height:18px}',
      '.dsh-menu-modal-overlay{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(15,17,21,.32)}',
      '.dsh-menu-modal{box-sizing:border-box;display:flex;flex-direction:column;gap:12px;width:460px;max-width:100%;max-height:86vh;overflow:auto;padding:24px 24px 20px;border:1px solid var(--dsw-alias-border-l1,#e5e6eb);border-radius:0;background:var(--dsw-alias-bg-layer-2,#ffffff);box-shadow:0 12px 32px rgba(15,17,21,.22);color:var(--dsw-alias-label-primary,#1f2329)}',
      '.dsh-menu-modal-head{display:flex;align-items:flex-start;gap:10px}',
      '.dsh-menu-modal-bar{width:3px;height:17px;flex:none;margin-top:3px;background:var(--dsw-alias-label-primary,#1f2329)}',
      '.dsh-menu-modal h2{margin:0;font-size:15px;font-weight:600;line-height:22px}',
      '.dsh-menu-modal p{margin:0;font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary,#646a73)}',
      '.dsh-menu-modal-sub{margin:3px 0 0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary,#646a73)}',
      '.dsh-menu-steps{display:flex;flex-direction:column;gap:7px}',
      '.dsh-menu-step{display:flex;align-items:center;gap:12px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary,#8a919e)}',
      '.dsh-menu-step-dot{width:7px;height:7px;flex:none;background:var(--dsw-alias-border-l2,#d0d3d9)}',
      '.dsh-menu-step.done{color:var(--dsw-alias-label-secondary,#646a73)}',
      '.dsh-menu-step.done .dsh-menu-step-dot{background:var(--dsw-alias-label-primary,#1f2329)}',
      '.dsh-menu-step.now{color:var(--dsw-alias-label-primary,#1f2329);font-weight:600}',
      '.dsh-menu-step.now .dsh-menu-step-dot{background:#2f6bff}',
      '.dsh-menu-modal-list{max-height:180px;overflow:auto;margin:0;padding:0;list-style:none;border:1px solid var(--dsw-alias-border-l2,#e5e6eb);border-radius:0}',
      '.dsh-menu-modal-list li{display:flex;justify-content:space-between;gap:8px;padding:6px 8px;font-size:12px;line-height:18px;border-bottom:1px solid var(--dsw-alias-border-l2,#e5e6eb)}',
      '.dsh-menu-modal-list li:last-child{border-bottom:0}',
      '.dsh-menu-modal code{flex:none;font-family:inherit;font-size:12px;color:var(--dsw-alias-label-tertiary,#8a919e)}',
      '.dsh-menu-modal-log{max-height:140px;overflow:auto;margin:0;padding:8px;border-radius:0;background:var(--dsw-alias-bg-l2,#f5f6f7);font-family:ui-monospace,Consolas,monospace;font-size:11px;line-height:16px;white-space:pre-wrap;word-break:break-all;color:var(--dsw-alias-label-secondary,#646a73)}',
      '.dsh-menu-modal-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:4px}',
      '.dsh-menu-modal-btn{box-sizing:border-box;height:32px;padding:0 14px;border:1px solid var(--dsw-alias-border-l1,#d5d7dc);border-radius:0;background:transparent;color:var(--dsw-alias-label-primary,#1f2329);font-size:13px;font-family:inherit;cursor:pointer}',
      '.dsh-menu-modal-btn:hover{background:var(--dsw-alias-interactive-bg-hover)}',
      '.dsh-menu-modal-btn.primary{border-color:transparent;background:var(--dsw-alias-label-primary,#1f2329);color:var(--dsw-alias-bg-layer-1,#fff)}',
      '.dsh-menu-modal-btn:disabled{opacity:.55;cursor:default}',
      '.dsh-menu-progress{height:3px;border-radius:0;background:var(--dsw-alias-border-l2,#eef0f2);overflow:hidden}',
      '.dsh-menu-progress span{display:block;height:100%;background:var(--dsw-alias-label-primary,#1f2329);transition:width .2s ease}',
    ].join('')

    /** Fallback strings when the Client locale service is unavailable. */
    function fallbackTranslate() {
      const lang = String(document.documentElement.lang || 'en').toLowerCase()
      const dict = lang.startsWith('zh') ? DICTS.zh : DICTS.en
      return (key, params) => {
        const raw = dict[key] === undefined ? key : dict[key]
        if (params === undefined) return raw
        return raw.replace(/\{(\w+)\}/g, (match, name) => (params[name] === undefined ? match : String(params[name])))
      }
    }

    /**
     * 触发行的 ☰ 图标。盒子与画布都按 14×14 定（用户指定的尺寸，
     * 与宿主底部行图标一致）；改这个数字前先确认，它是有意设定的。
     * @param props - 可选尺寸。
     */
    function Glyph({ size = 14 }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 16 16', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round',
        'aria-hidden': true, focusable: false,
      },
      h('path', { d: 'M3 4.5h10' }),
      h('path', { d: 'M3 8h10' }),
      h('path', { d: 'M3 11.5h10' }),
      )
    }

    /**
     * 子菜单每一行的图标，画在 14×14 的盒子里（与触发行同尺寸）。
     *
     * 都用单线描边（1.5px、圆头），与宿主底部图标同粗细；颜色走
     * `currentColor`，深浅主题都能自适应。
     * @param props - 图标名与可选尺寸。
     */
    function RowIcon({ name, size = 14 }) {
      const stroke = {
        width: size, height: size, viewBox: '0 0 16 16', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round',
        strokeLinejoin: 'round', 'aria-hidden': true, focusable: false,
      }
      if (name === 'restart') {
        // A circular arrow: "start the app over".
        return h('svg', stroke,
          h('path', { d: 'M13 8a5 5 0 1 1-1.6-3.7' }),
          h('path', { d: 'M13 2.6v3.2h-3.2' }),
        )
      }
      if (name === 'restart-explorer') {
        // A folder with a refresh arrow beside it.
        return h('svg', stroke,
          h('path', { d: 'M2.2 12.6V4.4h4l1.4 1.8h6.2v6.4z' }),
          h('path', { d: 'M9.6 8.6a2.2 2.2 0 1 0 .7 1.6' }),
          h('path', { d: 'M10.5 7.4v2.1H8.4' }),
        )
      }
      if (name === 'open-explorer') {
        // A plain folder: "open the file browser".
        return h('svg', stroke,
          h('path', { d: 'M2.2 12.6V4.4h4l1.4 1.8h6.2v6.4z' }),
        )
      }
      if (name === 'open-taskmgr') {
        // Three level bars behind a window frame: a process list.
        return h('svg', stroke,
          h('rect', { x: 2.2, y: 3.2, width: 11.6, height: 9.6, rx: 1.6 }),
          h('path', { d: 'M5.2 10.2V7.4' }),
          h('path', { d: 'M8 10.2V5.4' }),
          h('path', { d: 'M10.8 10.2V8.4' }),
        )
      }
      if (name === 'link') {
        // A globe: one of the user's own web links.
        return h('svg', stroke,
          h('circle', { cx: 8, cy: 8, r: 5.4 }),
          h('path', { d: 'M2.6 8h10.8' }),
          h('path', { d: 'M8 2.6c1.5 1.5 2.2 3.3 2.2 5.4S9.5 11.9 8 13.4C6.5 11.9 5.8 10.1 5.8 8S6.5 4.1 8 2.6z' }),
        )
      }
      if (name === 'file') {
        // A document: a local path or program.
        return h('svg', stroke,
          h('path', { d: 'M9.2 2.2H4.4v11.6h7.2V4.6z' }),
          h('path', { d: 'M9.2 2.2v2.4h2.4' }),
        )
      }
      if (name === 'update') {
        // A downward arrow above a tray: "install a newer version".
        return h('svg', stroke,
          h('path', { d: 'M8 2.2v7.4' }),
          h('path', { d: 'M5.1 6.8 8 9.7l2.9-2.9' }),
          h('path', { d: 'M2.6 11.4v2h10.8v-2' }),
        )
      }
      if (name === 'edit') {
        // A pencil: edit the menu file.
        return h('svg', stroke,
          h('path', { d: 'M11.2 2.8 13.2 4.8 5.6 12.4 2.8 12.4 2.8 9.6z' }),
          h('path', { d: 'M9.6 4.4 11.6 6.4' }),
        )
      }
      if (name === 'app-update') {
        // A window with a download arrow: a newer build of the app itself.
        return h('svg', stroke,
          h('rect', { x: 2.4, y: 2.8, width: 11.2, height: 9.6, rx: 1.4 }),
          h('path', { d: 'M8 5.6v4' }),
          h('path', { d: 'M6.2 8.2 8 10l1.8-1.8' }),
        )
      }
      // Fallback: a neutral dot, never an empty gap.
      return h('svg', stroke, h('circle', { cx: 8, cy: 8, r: 2.2 }))
    }

    /**
     * Pick the glyph for one row from its target.
     * @param target - the row's raw target, when it has one.
     * @returns a glyph id understood by RowIcon.
     */
    function glyphForTarget(target) {
      const text = typeof target === 'string' ? target.trim() : ''
      if (text === '') return 'file'
      if (/^[a-z][a-z0-9+.-]*:\/\//i.test(text) || /^(www\.|mailto:)/i.test(text)) return 'link'
      if (/^[a-z][a-z0-9+.-]*:/i.test(text) && !/^[a-z]:[\\/]/i.test(text)) return 'link'
      return 'file'
    }

    /**
     * One row of the popup.
     * @param props - label, optional glyph, optional note, click handler and disabled flag.
     */
    function Row({ label, icon, disabled, onClick }) {
      return h('button', {
        type: 'button', role: 'menuitem', className: 'dsh-menu-row',
        disabled: disabled === true, onClick,
      },
      h('span', { className: 'dsh-menu-row-icon' }, h(RowIcon, { name: icon ?? 'file' })),
      h('span', { className: 'dsh-menu-row-label' }, label))
    }

    /**
     * Mirror the sidebar's pin choices (which panel launchers are folded into
     * the More menu) into the Host, and replay them on the next load.
     *
     * The sidebar keeps that list in memory only, so a restart would otherwise
     * bring every hidden panel back. Its seat registration carries the injected
     * face that owns the list — the same face the sidebar hands its own More
     * menu — so this is the supported capability, not a private back door.
     * @param ctx - Client context; `ctx.slots` is required.
     * @param path - Host route that stores the list.
     */
    function createPinBridge(ctx, path) {
      const state = { entry: null, pins: null, latest: [], ready: false }
      let unsubscribeSeat = null
      let unsubscribePins = null
      let saveTimer = null
      let saveRetryTimer = null
      let lastSaved = '[]'
      let generation = 0
      let disposed = false

      /** Read the currently unpinned ids into state. @returns the ids. */
      const read = () => {
        try {
          state.latest = Array.from(state.pins.getSnapshot())
        } catch {
          state.latest = []
        }
        return state.latest
      }

      /** Send the current list when it differs from the last one sent. */
      const save = () => {
        if (disposed) return
        const body = JSON.stringify({ unpinned: state.latest })
        if (body === lastSaved) return
        // lastSaved 只在真正写成功后才更新：之前是发送前就记下，一次网络失败
        // 会让这份列表再也不会被重试，表现为「偶尔重启后隐藏项丢了」。
        void fetch(path, {
          method: 'POST', credentials: 'same-origin', cache: 'no-store',
          headers: { 'content-type': 'application/json' }, body,
        }).then((response) => {
          if (response.ok) lastSaved = body
          else scheduleRetry()
        }).catch(() => {
          scheduleRetry()
        })
      }

      /** 失败后隔一会儿再试一次；连续失败也不会堆积定时器。 */
      const scheduleRetry = () => {
        if (disposed || saveRetryTimer !== null) return
        saveRetryTimer = window.setTimeout(() => {
          saveRetryTimer = null
          save()
        }, 2000)
      }

      /** Follow one live pin source: restore first, then persist every change. */
      const watch = (face) => {
        const mine = ++generation
        const pins = face.hooks.entryPins
        state.pins = pins
        read()
        void (async () => {
          try {
            const response = await fetch(path, { credentials: 'same-origin', cache: 'no-store' })
            if (response.ok) {
              const body = await response.json()
              if (Array.isArray(body.unpinned)) {
                for (const id of body.unpinned) {
                  if (typeof id === 'string' && id !== '') face.setPinned(id, false)
                }
              }
            }
          } catch {
            // Restoring is best effort; the sidebar still renders with defaults.
          }
          if (disposed || mine !== generation) return
          read()
          state.ready = true
          lastSaved = JSON.stringify({ unpinned: state.latest })
          unsubscribePins = pins.subscribe(() => {
            read()
            if (saveTimer !== null) window.clearTimeout(saveTimer)
            saveTimer = window.setTimeout(() => {
              saveTimer = null
              save()
            }, 200)
          })
        })()
      }

      /** Attach to the sidebar seat once it is registered. */
      const attach = () => {
        let entry = null
        try {
          entry = ctx.slots.entriesOfSlot('sidebar')[0]
        } catch {
          return
        }
        if (entry === undefined || entry === null || state.entry === entry) return
        let face = null
        try {
          const inject = entry.inject
          const value = typeof inject === 'function' ? inject() : inject
          if (value !== null && typeof value === 'object'
            && typeof value.setPinned === 'function'
            && value.hooks !== undefined && value.hooks.entryPins !== undefined) face = value
        } catch (error) {
          console.warn('dsh-menu: sidebar pin face unavailable', error)
        }
        if (face === null) return
        if (unsubscribePins !== null) {
          unsubscribePins()
          unsubscribePins = null
        }
        state.entry = entry
        state.ready = false
        watch(face)
      }

      try {
        unsubscribeSeat = ctx.slots.subscribe('sidebar', attach)
        attach()
      } catch (error) {
        console.warn('dsh-menu: sidebar pin bridge unavailable', error)
      }

      return {
        /** The list last read from the sidebar; what a restart should preserve. */
        snapshot: () => state.latest,
        /** Whether a restore already settled; before that the Host keeps its own copy. */
        ready: () => state.ready,
        dispose: () => {
          disposed = true
          if (saveTimer !== null) window.clearTimeout(saveTimer)
          saveTimer = null
          if (saveRetryTimer !== null) window.clearTimeout(saveRetryTimer)
          saveRetryTimer = null
          if (unsubscribePins !== null) unsubscribePins()
          if (unsubscribeSeat !== null) unsubscribeSeat()
          unsubscribePins = null
          unsubscribeSeat = null
        },
      }
    }

    /**
     * Tell the Host this page is mounted, so a standing restart card can leave.
     *
     * The Host used to watch the app's main window, but Electron creates that
     * window seconds before the page paints, so the card vanished unread. Two
     * frames put this signal after the first paint; the short delay absorbs
     * the sidebar's own first render.
     */
    function signalUiReady() {
      const post = () => {
        void fetch(UI_READY_PATH, { method: 'POST', credentials: 'same-origin', cache: 'no-store' }).catch(() => {
          // Without the signal the card leaves on its own backstop.
        })
      }
      const later = () => window.setTimeout(post, 400)
      if (typeof window.requestAnimationFrame === 'function') {
        window.requestAnimationFrame(() => { window.requestAnimationFrame(later) })
      } else {
        later()
      }
    }

    /**
     * One modal for the bulk update: phase, the packages found, the install
     * tail, and — once finished — the restart entry.
     * @param props - progress document, translate, close and restart callbacks.
     */
    function UpdateDialog({ doc, t, onClose, onRestart }) {
      const job = doc.job ?? null
      const running = doc.running === true || (job !== null && job.running === true)
      const phase = job?.phase ?? ''
      const updated = Array.isArray(job?.updated) ? job.updated : []
      const skipped = Array.isArray(job?.skipped) ? job.skipped : []
      const failed = Array.isArray(job?.failed) ? job.failed : []
      const done = !running
      const error = typeof doc.error === 'string' ? doc.error : ''
      const didFail = phase === 'failed' || (!running && job === null && error !== '')
      const phaseText = running
        ? (phase === 'installing' ? t('updateInstalling') : phase === 'applying' ? t('updateApplying') : t('updateChecking'))
        : (didFail ? (job?.error || error || t('updateFailed')) : (updated.length === 0 ? t('updateNone') : t('updateUpdated', { count: updated.length })))
      const title = running ? t('updateTitle') : didFail ? t('updateFailed') : t('updateDone')
      const rows = updated.map((entry) => h('li', { key: entry.name },
        h('span', null, entry.name),
        h('code', null, (entry.current ?? '') + ' → ' + (entry.latest ?? ''))))
      return h('div', {
        className: 'dsh-menu-modal-overlay',
        onClick: (event) => { if (event.target === event.currentTarget && !running) onClose() },
      },
      h('div', { className: 'dsh-menu-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('updateTitle') },
        h('h2', null, title),
        h('p', null, phaseText),
        rows.length > 0 ? h('ul', { className: 'dsh-menu-modal-list' }, rows) : null,
        running && job?.outputTail ? h('pre', { className: 'dsh-menu-modal-log' }, job.outputTail) : null,
        !running && phase === 'failed' && job?.install?.tail ? h('pre', { className: 'dsh-menu-modal-log' }, job.install.tail) : null,
        done && skipped.length > 0 ? h('p', null, t('updateSkipped', { count: skipped.length })) : null,
        done && failed.length > 0 ? h('p', null, t('updateFailedCount', { count: failed.length })) : null,
        done && job?.backupDir ? h('p', null, t('updateBackup', { path: job.backupDir })) : null,
        h('div', { className: 'dsh-menu-modal-actions' },
          h('button', { type: 'button', className: 'dsh-menu-modal-btn', onClick: onClose }, t('updateClose')),
          done && phase === 'done' && job?.restartRequired === true
            ? h('button', { type: 'button', className: 'dsh-menu-modal-btn primary', onClick: onRestart }, t('updateRestart'))
            : null),
      ))
    }

    /**
     * Turn the helper's last failure record into a readable sentence.
     * @param last - record from %TEMP%/dsh-menu-update-state.json.
     * @param t - translate function.
     * @returns the message to show.
     */
    function describeLastFailure(last, t) {
      const code = typeof last?.error === 'string' ? last.error : ''
      const detail = typeof last?.errorDetail === 'string' ? last.errorDetail : ''
      if (code === 'install-dir-in-use') return t('dshUpdateLastLocked')
      if (code === 'installer-did-not-apply') return t('dshUpdateLastNotApplied', { detail: detail === '' ? '-' : detail })
      if (code === 'app-still-running') return t('dshUpdateLastAppRunning')
      if (code === 'sha256-mismatch' || code === 'hash-failed') return t('dshUpdateLastChecksum')
      if (code === 'installer-missing') return t('dshUpdateLastInstallerMissing')
      if (detail !== '') return t('dshUpdateLastFailedWith', { detail })
      return t('dshUpdateLastFailed')
    }

    /**
     * One modal for the app self-update: the check result, the download
     * progress, and the hand-off to the installer.
     * @param props - update document, translate, close, install and retry callbacks.
     */
    function DshUpdateDialog({ doc, t, onClose, onInstall, onRetry }) {
      const job = doc?.job ?? null
      const check = job?.check ?? doc?.check ?? null
      const phase = job?.phase ?? ''
      const running = job?.running === true
      const error = typeof doc?.error === 'string' ? doc.error : ''
      const jobError = typeof job?.error === 'string' ? job.error : ''
      const failed = (!running && error !== '') || phase === 'failed' || (!running && jobError !== '')
      const progress = job?.progress ?? null
      const percent = progress !== null && typeof progress.bytes === 'number'
        ? Math.round(Math.max(0, Math.min(1, progress.bytes)) * 100)
        : 0
      const total = progress !== null && typeof progress.total === 'number' ? progress.total : 0
      const received = progress !== null && typeof progress.received === 'number' ? progress.received : 0
      /** @param bytes - byte count. @returns a short human size. */
      const size = (bytes) => bytes >= 1024 * 1024
        ? Math.round(bytes / (1024 * 1024)) + ' MB'
        : Math.max(1, Math.round(bytes / 1024)) + ' KB'
      const last = doc?.last ?? null
      const lastFailed = last !== null && last !== undefined && last.phase === 'failed' ? last : null
      const onlyFailure = lastFailed !== null && check === null && !running && doc?.checking !== true && phase === '' && error === '' && jobError === ''
      const title = failed || onlyFailure ? t('dshUpdateFailed') : t('dshUpdateTitle')

      // Same step list as splash.ps1, so the dialog that started the update and
      // the card that takes over when the app closes read as one flow.
      const stepLabels = [t('dshUpdateStepPrepare'), t('dshUpdateStepDownload'), t('dshUpdateStepInstall'), t('dshUpdateStepStart')]
      let activeStep = -1
      if (phase === 'downloading') activeStep = 1
      else if (phase === 'installing') activeStep = 2
      else if (phase === 'starting') activeStep = 3
      else if (doc?.checking === true || running) activeStep = 0
      else if (check !== null && check !== undefined && check.newer === true && !failed && !onlyFailure) activeStep = 1
      const showSteps = !failed && !onlyFailure
        && (doc?.checking === true || running || (check !== null && check !== undefined && check.newer === true))

      let body = null
      if (doc?.checking === true) {
        body = h('p', null, t('dshUpdateChecking'))
      } else if (failed) {
        body = h('p', null, error || jobError || t('dshUpdateFailed'))
      } else if (onlyFailure) {
        body = h('p', null, describeLastFailure(lastFailed, t))
      } else if (phase === 'downloading') {
        body = h(React.Fragment, null,
          h('p', null, t('dshUpdateDownloading')),
          h('div', { className: 'dsh-menu-progress' }, h('span', { style: { width: percent + '%' } })),
          h('p', null, percent + '%' + (total > 0 ? ' · ' + t('dshUpdateDownloadProgress', { done: size(received), total: size(total) }) : '')),
          h('p', { className: 'dsh-menu-modal-sub' }, t('dshUpdateDownloadHint')),
        )
      } else if (phase === 'installing' || phase === 'starting') {
        body = h('p', null, phase === 'starting' ? t('dshUpdateStarting') : t('dshUpdateInstalling'))
      } else if (check !== null && check !== undefined) {
        body = h(React.Fragment, null,
          h('p', null, check.newer === true
            ? t('dshUpdateAvailable', { latest: check.latest })
            : t('dshUpdateNone', { current: check.current })),
          check.newer === true && check?.installer?.sha256 === '' && (check?.installer?.sha512 === '' || check?.installer?.sha512 === undefined)
            ? h('p', { className: 'dsh-menu-modal-sub' }, t('dshUpdateUnverified'))
            : null,
        )
      } else {
        body = h('p', null, t('dshUpdateChecking'))
      }
      const actions = []
      if (failed || onlyFailure) {
        actions.push(h('button', { key: 'retry', type: 'button', className: 'dsh-menu-modal-btn primary', onClick: onRetry }, t('dshUpdateRetry')))
        actions.push(h('button', { key: 'close', type: 'button', className: 'dsh-menu-modal-btn', onClick: onClose }, t('dshUpdateClose')))
      } else if (check !== null && check !== undefined && check.newer === true && !running && phase === '') {
        actions.push(h('button', { key: 'cancel', type: 'button', className: 'dsh-menu-modal-btn', onClick: onClose }, t('dshUpdateCancel')))
        actions.push(h('button', { key: 'install', type: 'button', className: 'dsh-menu-modal-btn primary', onClick: onInstall }, t('dshUpdateInstall')))
      } else {
        actions.push(h('button', { key: 'close', type: 'button', className: 'dsh-menu-modal-btn', onClick: onClose }, t('dshUpdateClose')))
      }
      const subheading = check !== null && check !== undefined && !failed && !onlyFailure
        && typeof check.current === 'string' && typeof check.latest === 'string' && check.current !== check.latest
        ? t('dshUpdateFromTo', { current: check.current, latest: check.latest })
        : ''
      return h('div', {
        className: 'dsh-menu-modal-overlay',
        onClick: (event) => { if (event.target === event.currentTarget && !running && doc?.checking !== true) onClose() },
      },
      h('div', { className: 'dsh-menu-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('dshUpdateTitle') },
        h('div', { className: 'dsh-menu-modal-head' },
          h('div', { className: 'dsh-menu-modal-bar' }),
          h('div', { style: { minWidth: 0 } },
            h('h2', null, title),
            subheading !== '' ? h('p', { className: 'dsh-menu-modal-sub' }, subheading) : null,
          ),
        ),
        showSteps ? h('div', { className: 'dsh-menu-steps' },
          ...stepLabels.map((label, index) => h('div', {
            key: 'step-' + index,
            className: 'dsh-menu-step' + (index < activeStep ? ' done' : index === activeStep ? ' now' : ''),
          },
            h('span', { className: 'dsh-menu-step-dot' }),
            h('span', null, label),
          )),
        ) : null,
        body,
        !onlyFailure && lastFailed !== null
          ? h('p', null, describeLastFailure(lastFailed, t))
          : null,
        last !== null && last !== undefined && last.phase === 'starting' && check === null
          ? h('p', null, t('dshUpdateLastDone', { target: last.target ?? '' }))
          : null,
        h('div', { className: 'dsh-menu-modal-actions' }, actions),
      ))
    }

    /** The sidebar foot trigger plus its popup menu. */
    function MenuBar(props) {
      const fallback = React.useMemo(fallbackTranslate, [])
      const t = typeof props.t === 'function' ? props.t : fallback
      const triggerRef = React.useRef(null)
      const popupRef = React.useRef(null)
      const [open, setOpen] = React.useState(false)
      const [anchor, setAnchor] = React.useState(null)
      const [items, setItems] = React.useState({ items: [], present: false })
      const [note, setNote] = React.useState('')
      const [restarting, setRestarting] = React.useState(false)
      const [updateOpen, setUpdateOpen] = React.useState(false)
      const [updateDoc, setUpdateDoc] = React.useState(null)
      const [dshUpdateOpen, setDshUpdateOpen] = React.useState(false)
      const [dshUpdateDoc, setDshUpdateDoc] = React.useState(null)

      // After an update fails the helper has already restarted the app. Tell the
      // user why on the reloaded page instead of waiting for them to open the
      // menu: show the failure once per record (the helper's updatedAt is the key).
      React.useEffect(() => {
        let stopped = false
        const checkLastFailure = async () => {
          try {
            const response = await fetch(DSH_UPDATE_PATH, { credentials: 'same-origin', cache: 'no-store' })
            if (!response.ok) return
            const body = await response.json()
            const last = body?.last
            if (stopped || last === null || last === undefined || last.phase !== 'failed') return
            const marker = String(last.updatedAt ?? '')
            const key = 'dsh-menu:last-update-failure'
            let seen = ''
            try { seen = window.localStorage.getItem(key) ?? '' } catch { seen = '' }
            if (marker !== '' && seen === marker) return
            try { window.localStorage.setItem(key, marker) } catch { /* shown again next load */ }
            setDshUpdateDoc({ checking: false, check: null, job: null, last, error: '' })
            setDshUpdateOpen(true)
          } catch {
            // A missed notice only costs the automatic dialog.
          }
        }
        void checkLastFailure()
        return () => { stopped = true }
      }, [])

      const refresh = React.useCallback(async () => {
        try {
          const response = await fetch(ITEMS_PATH, { credentials: 'same-origin', cache: 'no-store' })
          if (!response.ok) throw new Error('HTTP ' + response.status)
          const body = await response.json()
          setItems({ items: Array.isArray(body.items) ? body.items : [], present: body.present === true })
          setNote(body.problem ? t('itemsFailed', { message: String(body.problem) }) : '')
        } catch (error) {
          setNote(t('itemsFailed', { message: error instanceof Error ? error.message : String(error) }))
        }
      }, [t])

      /** Read the current update job, if the Host has one. */
      const refreshUpdate = React.useCallback(async () => {
        try {
          const response = await fetch(UPDATE_PATH, { credentials: 'same-origin', cache: 'no-store' })
          if (!response.ok) return
          const body = await response.json()
          setUpdateDoc({ ok: true, running: body.running === true, job: body.job ?? null })
        } catch {
          // The menu still works without the update status.
        }
      }, [])

      /** 按触发按钮当前位置重算弹窗锚点；拿不到元素就保持原样。 */
      const measure = React.useCallback(() => {
        const rect = triggerRef.current?.getBoundingClientRect()
        if (rect) setAnchor({ left: Math.round(rect.left), bottom: Math.round(window.innerHeight - rect.top + 6) })
      }, [])

      const toggle = React.useCallback(() => {
        if (open) {
          setOpen(false)
          return
        }
        measure()
        setOpen(true)
        void refresh()
        void refreshUpdate()
      }, [open, refresh, refreshUpdate, measure])

      // 进度窗口打开时轮询；任务结束后只再查一次就停，避免常驻定时器。
      React.useEffect(() => {
        if (!updateOpen) return undefined
        let timer = null
        let stopped = false
        const tick = async () => {
          try {
            const response = await fetch(UPDATE_PATH, { credentials: 'same-origin', cache: 'no-store' })
            if (!response.ok) throw new Error('HTTP ' + response.status)
            const body = await response.json()
            if (stopped) return
            setUpdateDoc({ ok: true, running: body.running === true, job: body.job ?? null })
            if (body.running === true) timer = window.setTimeout(tick, 1200)
          } catch {
            if (!stopped) timer = window.setTimeout(tick, 2000)
          }
        }
        void tick()
        return () => {
          stopped = true
          if (timer !== null) window.clearTimeout(timer)
        }
      }, [updateOpen])

      // 弹窗是 position:fixed，锚点在打开那一刻算一次；侧栏滚动或窗口缩放后
      // 触发按钮会移位，菜单却留在原地悬空。打开期间跟着重算。
      React.useEffect(() => {
        if (!open) return undefined
        const onReflow = () => { measure() }
        window.addEventListener('resize', onReflow)
        // capture 才能收到侧栏内部容器的滚动（scroll 不冒泡）。
        window.addEventListener('scroll', onReflow, true)
        return () => {
          window.removeEventListener('resize', onReflow)
          window.removeEventListener('scroll', onReflow, true)
        }
      }, [open, measure])

      React.useEffect(() => {
        if (!open) return undefined
        const onPointerDown = (event) => {
          const target = event.target
          if (prepopupContains(target) || triggerContains(target)) return
          setOpen(false)
        }
        const onKeyDown = (event) => {
          if (event.key === 'Escape') setOpen(false)
        }
        function prepopupContains(target) { return popupRef.current !== null && popupRef.current.contains(target) }
        function triggerContains(target) { return triggerRef.current !== null && triggerRef.current.contains(target) }
        document.addEventListener('pointerdown', onPointerDown, true)
        document.addEventListener('keydown', onKeyDown)
        return () => {
          document.removeEventListener('pointerdown', onPointerDown, true)
          document.removeEventListener('keydown', onKeyDown)
        }
      }, [open])

      const restart = React.useCallback(async () => {
        if (restarting) return
        setRestarting(true)
        setOpen(false)
        try {
          // Hand the Host this page's hidden-panel list: the window is about to
          // close, and the sidebar's own state does not survive it.
          const response = await fetch(RESTART_PATH, {
            method: 'POST', credentials: 'same-origin', cache: 'no-store',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(pinBridge !== null && pinBridge.ready() ? { unpinned: pinBridge.snapshot() } : {}),
          })
          if (!response.ok) throw new Error('HTTP ' + response.status)
          // 202 只代表 helper 已经拉起来了，不代表应用真的会重启（helper 可能
          // 因为双开保护或 tasklist 不可用而主动放弃）。页面若一直活着，说明这次
          // 重启没成：给一个兜底，把行恢复到可点，否则菜单会永远停在「正在重启…」
          // 且再也点不动，用户只能刷新页面。
          window.setTimeout(() => {
            setRestarting(false)
          }, 60000)
        } catch (error) {
          setRestarting(false)
          if (typeof window.alert === 'function') {
            window.alert(t('openFailed', { message: error instanceof Error ? error.message : String(error) }))
          }
        }
      }, [restarting, t])

      // One built-in Windows action (Explorer / Task Manager).
      const runAction = React.useCallback(async (action) => {
        setOpen(false)
        try {
          const response = await fetch(ACTION_PATH, {
            method: 'POST', credentials: 'same-origin', cache: 'no-store',
            headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action }),
          })
          if (!response.ok) throw new Error('HTTP ' + response.status)
        } catch (error) {
          if (typeof window.alert === 'function') {
            window.alert(t('openFailed', { message: error instanceof Error ? error.message : String(error) }))
          }
        }
      }, [t])

      // One custom item: a URL, a path or a program name, all started the same way.
      const openTarget = React.useCallback(async (target) => {
        setOpen(false)
        try {
          const response = await fetch(OPEN_PATH, {
            method: 'POST', credentials: 'same-origin', cache: 'no-store',
            headers: { 'content-type': 'application/json' }, body: JSON.stringify({ target }),
          })
          if (!response.ok) throw new Error('HTTP ' + response.status)
        } catch (error) {
          if (typeof window.alert === 'function') {
            window.alert(t('openFailed', { message: error instanceof Error ? error.message : String(error) }))
          }
        }
      }, [t])

      const openConfig = React.useCallback(async () => {
        setOpen(false)
        try {
          const response = await fetch(CONFIG_PATH, { method: 'POST', credentials: 'same-origin', cache: 'no-store' })
          if (!response.ok) throw new Error('HTTP ' + response.status)
        } catch (error) {
          if (typeof window.alert === 'function') {
            window.alert(t('configFailed', { message: error instanceof Error ? error.message : String(error) }))
          }
        }
      }, [t])

      /** Check for updates and start the batch; the modal follows the job. */
      const startUpdate = React.useCallback(async () => {
        setOpen(false)
        if (updateDoc?.running === true) {
          setUpdateOpen(true)
          return
        }
        if (typeof window.confirm === 'function' && !window.confirm(t('updateConfirm'))) return
        setUpdateOpen(true)
        setUpdateDoc({ ok: true, running: true, job: { phase: 'scanning', updated: [], skipped: [], failed: [] } })
        try {
          const response = await fetch(UPDATE_PATH, { method: 'POST', credentials: 'same-origin', cache: 'no-store' })
          const body = await response.json().catch(() => ({}))
          if (body?.job) setUpdateDoc({ ok: true, running: body.job.running === true, job: body.job })
          else if (!response.ok) throw new Error(body?.error === 'already-running' ? t('updateAlready') : 'HTTP ' + response.status)
        } catch (error) {
          setUpdateDoc({ ok: false, running: false, job: null, error: error instanceof Error ? error.message : String(error) })
        }
      }, [t, updateDoc])

      /** Open the app self-update dialog: resume a running job, else check now. */
      const openDshUpdate = React.useCallback(async () => {
        setOpen(false)
        setDshUpdateOpen(true)
        setDshUpdateDoc({ checking: true, check: null, job: null, last: null, error: '' })
        try {
          const statusResponse = await fetch(DSH_UPDATE_PATH, { credentials: 'same-origin', cache: 'no-store' })
          const status = await statusResponse.json().catch(() => ({}))
          if (status?.job?.running === true) {
            setDshUpdateDoc({ checking: false, check: status.job.check ?? null, job: status.job, last: status.last ?? null, error: '' })
            return
          }
          if (status?.desktop === false) {
            setDshUpdateDoc({ checking: false, check: null, job: null, last: status.last ?? null, error: t('dshUpdateNotDesktop') })
            return
          }
          const response = await fetch(DSH_UPDATE_CHECK_PATH, { method: 'POST', credentials: 'same-origin', cache: 'no-store' })
          const body = await response.json().catch(() => ({}))
          if (!response.ok || body.ok !== true) throw new Error(body?.error ?? ('HTTP ' + response.status))
          setDshUpdateDoc({ checking: false, check: body.check, job: null, last: status?.last ?? null, error: '' })
        } catch (error) {
          setDshUpdateDoc({ checking: false, check: null, job: null, last: null, error: error instanceof Error ? error.message : String(error) })
        }
      }, [t])

      /** Confirm, then start the download-and-install job on the Host. */
      const installDshUpdate = React.useCallback(async () => {
        const check = dshUpdateDoc?.check ?? dshUpdateDoc?.job?.check ?? null
        if (typeof window.confirm === 'function' && !window.confirm(t('dshUpdateConfirm', { latest: check?.latest ?? '' }))) return
        setDshUpdateDoc((previous) => (previous === null ? previous : { ...previous, error: '' }))
        try {
          const response = await fetch(DSH_UPDATE_PATH, { method: 'POST', credentials: 'same-origin', cache: 'no-store' })
          const body = await response.json().catch(() => ({}))
          if (!response.ok && body?.error !== 'already-running') throw new Error(body?.error ?? ('HTTP ' + response.status))
          setDshUpdateDoc((previous) => ({
            ...(previous ?? { checking: false, check: null, last: null }),
            checking: false,
            job: body?.job ?? previous?.job ?? null,
            error: '',
          }))
        } catch (error) {
          setDshUpdateDoc((previous) => ({
            ...(previous ?? { checking: false, check: null, job: null, last: null }),
            error: error instanceof Error ? error.message : String(error),
          }))
        }
      }, [t, dshUpdateDoc])

      // Poll the self-update job while its dialog is open; the install closes
      // the window, so a stopped poll is expected rather than an error.
      React.useEffect(() => {
        if (!dshUpdateOpen) return undefined
        let timer = null
        let stopped = false
        const tick = async () => {
          try {
            const response = await fetch(DSH_UPDATE_PATH, { credentials: 'same-origin', cache: 'no-store' })
            if (!response.ok) throw new Error('HTTP ' + response.status)
            const body = await response.json()
            if (stopped) return
            setDshUpdateDoc((previous) => {
              if (previous === null) return previous
              return {
                ...previous,
                current: body.current ?? previous.current,
                job: body.job ?? previous.job,
                last: body.last ?? previous.last,
              }
            })
            if (body.job?.running === true) timer = window.setTimeout(tick, 1200)
          } catch {
            if (!stopped) timer = window.setTimeout(tick, 2000)
          }
        }
        void tick()
        return () => {
          stopped = true
          if (timer !== null) window.clearTimeout(timer)
        }
      }, [dshUpdateOpen])

      const trigger = h('button', {
        ref: triggerRef,
        type: 'button',
        className: 'dsh-menu-trigger',
        'aria-haspopup': 'menu',
        'aria-expanded': open ? 'true' : 'false',
        'aria-label': t('hint'),
        title: t('hint'),
        onClick: toggle,
      },
      h('span', { className: 'dsh-menu-trigger-icon' }, h(Glyph)),
      h('span', { className: 'dsh-menu-trigger-label' }, t('label')),
      )

      const rows = [
        h(Row, { key: 'restart', icon: 'restart', label: restarting ? t('restarting') : t('restart'), disabled: restarting, onClick: restart }),
        h(Row, { key: 'dsh-update', icon: 'app-update', label: dshUpdateDoc?.job?.running === true ? t('dshUpdating') : t('dshUpdate'), onClick: () => { void openDshUpdate() } }),
        h(Row, { key: 'update', icon: 'update', label: updateDoc?.running === true ? t('updating') : t('update'), onClick: startUpdate }),
        // 一区到这里结束：DSH 本体（重启、更新本体、更新 DSH插件）。
        // 二区是 Windows 自带的系统动作；三区（自定义项）在下面用 sep-custom 隔开。
        h('div', { key: 'sep-system', className: 'dsh-menu-sep', role: 'separator' }),
        h(Row, { key: 'restart-explorer', icon: 'restart-explorer', label: t('restartExplorer'), onClick: () => { void runAction('restart-explorer') } }),
        h(Row, { key: 'open-explorer', icon: 'open-explorer', label: t('openExplorer'), onClick: () => { void runAction('open-explorer') } }),
        h(Row, { key: 'open-taskmgr', icon: 'open-taskmgr', label: t('openTaskmgr'), onClick: () => { void runAction('open-taskmgr') } }),
      ]
      if (items.items.length > 0) {
        rows.push(h('div', { key: 'sep-custom', className: 'dsh-menu-sep', role: 'separator' }))
        // 用下标而不是 label 做 key：menu.json 里两项同名很常见（比如两个都叫
        // 「GitHub」），重复 key 会让 React 复用同一行的 DOM 与闭包，点第二个
        // 可能打开第一个的地址。
        items.items.forEach((item, index) => {
          const target = item.target ?? item.command
          rows.push(h(Row, { key: 'item:' + index, icon: glyphForTarget(target), label: item.label, onClick: () => { void openTarget(target) } }))
        })
      } else {
        rows.push(h('p', { key: 'empty', className: 'dsh-menu-note' }, t('empty')))
      }
      if (note !== '') rows.push(h('p', { key: 'note', className: 'dsh-menu-note' }, note))
      rows.push(h('div', { key: 'sep-config', className: 'dsh-menu-sep', role: 'separator' }))
      rows.push(h(Row, { key: 'edit', icon: 'edit', label: t('edit'), onClick: openConfig }))

      const popup = open && anchor !== null
        ? h('div', {
          ref: popupRef,
          className: 'dsh-menu-popup',
          role: 'menu',
          'aria-label': t('label'),
          style: { left: anchor.left + 'px', bottom: anchor.bottom + 'px' },
        }, rows)
        : null

      return h(React.Fragment, null,
        h('style', { dangerouslySetInnerHTML: { __html: CSS } }),
        h('div', { className: 'dsh-menu-block' }, trigger),
        popup !== null && ReactDOM !== null
          ? ReactDOM.createPortal(popup, document.body)
          : popup,
        updateOpen && updateDoc !== null && ReactDOM !== null
          ? ReactDOM.createPortal(h(UpdateDialog, {
            doc: updateDoc,
            t,
            onClose: () => { setUpdateOpen(false) },
            onRestart: () => { setUpdateOpen(false); void restart() },
          }), document.body)
          : null,
        dshUpdateOpen && dshUpdateDoc !== null && ReactDOM !== null
          ? ReactDOM.createPortal(h(DshUpdateDialog, {
            doc: dshUpdateDoc,
            t,
            onClose: () => { setDshUpdateOpen(false) },
            onInstall: () => { void installDshUpdate() },
            onRetry: () => { void openDshUpdate() },
          }), document.body)
          : null,
      )
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        let localeRegistered = false
        if (ctx.locale && typeof ctx.locale.register === 'function') {
          try {
            ctx.effect(() => ctx.locale.register(NS, DICTS), 'dsh-menu: strings')
            localeRegistered = true
          } catch (error) {
            console.warn('dsh-menu: locale unavailable', error)
          }
        }
        const options = { name: FOOT_SLOT, id: 'dsh-menu', order: 10 }
        if (localeRegistered) options.locale = NS
        ctx.slots.inject(FOOT_SLOT, () => ctx.slots.register(options, MenuBar))
        try {
          signalUiReady()
        } catch (error) {
          console.warn('dsh-menu: ui-ready signal unavailable', error)
        }
        ctx.effect(() => {
          pinBridge = createPinBridge(ctx, PINS_PATH)
          return () => {
            if (pinBridge !== null) pinBridge.dispose()
            pinBridge = null
          }
        }, 'dsh-menu: sidebar pins')
      },
    }
  },
})
