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
        themeSettings: '主题设置',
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
        themeSettings: 'Theme settings',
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

    // ===== Theme features merged into dsh-menu =====
    const themeFeature = (() => {
      const STORAGE_KEY = 'dsh-menu:theme:v1'
      const DEFAULT_STATE = { brandIcon: 'deepseek', brandName: 'DeepSeek Harness', iconOverrides: {}, iconNames: {}, modelIcons: true, vendorGroup: false, wallpaper: '', wallpaperName: '', wallpaperTone: null, homeText: null, dailyPoem: false, notice: '' }
      const POEM_LINES = [
        '海内存知己，天涯若比邻',
        '会当凌绝顶，一览众山小',
        '长风破浪会有时，直挂云帆济沧海',
        '天生我材必有用，千金散尽还复来',
        '山重水复疑无路，柳暗花明又一村',
        '沉舟侧畔千帆过，病树前头万木春',
        '欲穷千里目，更上一层楼',
        '不畏浮云遮望眼，自缘身在最高层',
        '千磨万击还坚劲，任尔东西南北风',
        '不要人夸好颜色，只留清气满乾坤',
        '删繁就简三秋树，领异标新二月花',
        '问渠那得清如许，为有源头活水来',
        '纸上得来终觉浅，绝知此事要躬行',
        '读书破万卷，下笔如有神',
        '黑发不知勤学早，白首方悔读书迟',
        '少年易老学难成，一寸光阴不可轻',
        '路漫漫其修远兮，吾将上下而求索',
        '莫愁前路无知己，天下谁人不识君',
        '海上生明月，天涯共此时',
        '但愿人长久，千里共婵娟',
        '落霞与孤鹜齐飞，秋水共长天一色',
        '大漠孤烟直，长河落日圆',
        '行到水穷处，坐看云起时',
        '明月松间照，清泉石上流',
        '空山新雨后，天气晚来秋',
        '采菊东篱下，悠然见南山',
        '山气日夕佳，飞鸟相与还',
        '独在异乡为异客，每逢佳节倍思亲',
        '桃花潭水深千尺，不及汪伦送我情',
        '春眠不觉晓，处处闻啼鸟',
        '野火烧不尽，春风吹又生',
        '离离原上草，一岁一枯荣',
        '谁言寸草心，报得三春晖',
        '好雨知时节，当春乃发生',
        '随风潜入夜，润物细无声',
        '两个黄鹂鸣翠柳，一行白鹭上青天',
        '窗含西岭千秋雪，门泊东吴万里船',
        '迟日江山丽，春风花草香',
        '等闲识得东风面，万紫千红总是春',
        '春色满园关不住，一枝红杏出墙来',
        '接天莲叶无穷碧，映日荷花别样红',
        '小荷才露尖尖角，早有蜻蜓立上头',
        '停车坐爱枫林晚，霜叶红于二月花',
        '空山不见人，但闻人语响',
        '大漠沙如雪，燕山月似钩',
        '千山鸟飞绝，万径人踪灭',
        '孤舟蓑笠翁，独钓寒江雪',
        '白日依山尽，黄河入海流',
        '星垂平野阔，月涌大江流',
        '飘飘何所似，天地一沙鸥',
        '山高月小，水落石出',
        '清风徐来，水波不兴',
        '白露横江，水光接天',
        '人生代代无穷已，江月年年望相似',
        '江畔何人初见月，江月何年初照人',
        '春江潮水连海平，海上明月共潮生',
        '潮平两岸阔，风正一帆悬',
        '海日生残夜，江春入旧年',
        '绿树村边合，青山郭外斜',
        '开轩面场圃，把酒话桑麻',
        '一蓑烟雨任平生，也无风雨也无晴',
        '竹杖芒鞋轻胜马，谁怕？一蓑烟雨任平生',
        '但愿苍生俱饱暖，不辞辛苦出山林',
        '落红不是无情物，化作春泥更护花',
        '江山代有才人出，各领风骚数百年',
        '我劝天公重抖擞，不拘一格降人才',
      ]
      function dayKey(date) {
        const d = date || new Date()
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
      }
      function poemForDate(date) {
        const d = date || new Date()
        const ordinal = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000)
        const index = ((ordinal % POEM_LINES.length) + POEM_LINES.length) % POEM_LINES.length
        return POEM_LINES[index]
      }
      const BRAND_NAMES = { deepseek: 'DeepSeek Harness', kimi: 'Kimi', glm: '智谱清言', qwen: '千问', minimax: 'MiniMax', openai: 'ChatGPT', claude: 'Claude Code', gemini: 'Gemini', grok: 'Grok', doubao: '豆包', hunyuan: '腾讯元宝', ernie: '文小言', llama: 'Meta Llama', mistral: 'Mistral AI', workbuddy: 'WorkBuddy', douyin: '抖音', taobao: '淘宝', pinduoduo: '拼多多', xiaohongshu: '小红书', meituan: '美团', weibo: '微博', xiaoai: '小爱同学', generic: '通用 AI' }
    function cssUrl(value) {
      const raw = String(value || '').trim()
      if (!raw) return ''
      if (/^data:image\//i.test(raw) || /^https?:\/\//i.test(raw)) return 'url("' + raw.replace(/"/g, '%22') + '")'
      return ''
    }

    const ICON_META = {
      deepseek: { color: "#4D6BFE", mode: 'img', svg: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\"><path d=\"M23.748 4.482c-.254-.124-.364.113-.512.234-.051.039-.094.09-.137.136-.372.397-.806.657-1.373.626-.829-.046-1.537.214-2.163.848-.133-.782-.575-1.248-1.247-1.548-.352-.156-.708-.311-.955-.65-.172-.241-.219-.51-.305-.774-.055-.16-.11-.323-.293-.35-.2-.031-.278.136-.356.276-.313.572-.434 1.202-.422 1.84.027 1.436.633 2.58 1.838 3.393.137.093.172.187.129.323-.082.28-.18.552-.266.833-.055.179-.137.217-.329.14a5.526 5.526 0 01-1.736-1.18c-.857-.828-1.631-1.742-2.597-2.458a11.365 11.365 0 00-.689-.471c-.985-.957.13-1.743.388-1.836.27-.098.093-.432-.779-.428-.872.004-1.67.295-2.687.684a3.055 3.055 0 01-.465.137 9.597 9.597 0 00-2.883-.102c-1.885.21-3.39 1.102-4.497 2.623C.082 8.606-.231 10.684.152 12.85c.403 2.284 1.569 4.175 3.36 5.653 1.858 1.533 3.997 2.284 6.438 2.14 1.482-.085 3.133-.284 4.994-1.86.47.234.962.327 1.78.397.63.059 1.236-.03 1.705-.128.735-.156.684-.837.419-.961-2.155-1.004-1.682-.595-2.113-.926 1.096-1.296 2.746-2.642 3.392-7.003.05-.347.007-.565 0-.845-.004-.17.035-.237.23-.256a4.173 4.173 0 001.545-.475c1.396-.763 1.96-2.015 2.093-3.517.02-.23-.004-.467-.247-.588zM11.581 18c-2.089-1.642-3.102-2.183-3.52-2.16-.392.024-.321.471-.235.763.09.288.207.486.371.739.114.167.192.416-.113.603-.673.416-1.842-.14-1.897-.167-1.361-.802-2.5-1.86-3.301-3.307-.774-1.393-1.224-2.887-1.298-4.482-.02-.386.093-.522.477-.592a4.696 4.696 0 011.529-.039c2.132.312 3.946 1.265 5.468 2.774.868.86 1.525 1.887 2.202 2.891.72 1.066 1.494 2.082 2.48 2.914.348.292.625.514.891.677-.802.09-2.14.11-3.054-.614zm1-6.44a.306.306 0 01.415-.287.302.302 0 01.2.288.306.306 0 01-.31.307.303.303 0 01-.304-.308zm3.11 1.596c-.2.081-.399.151-.59.16a1.245 1.245 0 01-.798-.254c-.274-.23-.47-.358-.552-.758a1.73 1.73 0 01.016-.588c.07-.327-.008-.537-.239-.727-.187-.156-.426-.199-.688-.199a.559.559 0 01-.254-.078c-.11-.054-.2-.19-.114-.358.028-.054.16-.186.192-.21.356-.202.767-.136 1.146.016.352.144.618.408 1.001.782.391.451.462.576.685.914.176.265.336.537.445.848.067.195-.019.354-.25.452z\" fill=\"#4D6BFE\"></path></svg>" },
      kimi: { color: "#1783FF", mode: 'inline', viewBox: "0 0 24 24", inner: "<path d=\"M21.846 0a1.923 1.923 0 110 3.846H20.15a.226.226 0 01-.227-.226V1.923C19.923.861 20.784 0 21.846 0z\" fill=\"#1783FF\"></path><path d=\"M11.065 11.199l7.257-7.2c.137-.136.06-.41-.116-.41H14.3a.164.164 0 00-.117.051l-7.82 7.756c-.122.12-.302.013-.302-.179V3.82c0-.127-.083-.23-.185-.23H3.186c-.103 0-.186.103-.186.23V19.77c0 .128.083.23.186.23h2.69c.103 0 .186-.102.186-.23v-3.25c0-.069.025-.135.069-.178l2.424-2.406a.158.158 0 01.205-.023l6.484 4.772a7.677 7.677 0 003.453 1.283c.108.012.2-.095.2-.23v-3.06c0-.117-.07-.212-.164-.227a5.028 5.028 0 01-2.027-.807l-5.613-4.064c-.117-.078-.132-.279-.028-.381z\" fill=\"currentColor\"></path>" },
      glm: { color: "#3859FF", mode: 'img', svg: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\"><path d=\"M11.991 23.503a.24.24 0 00-.244.248.24.24 0 00.244.249.24.24 0 00.245-.249.24.24 0 00-.22-.247l-.025-.001zM9.671 5.365a1.697 1.697 0 011.099 2.132l-.071.172-.016.04-.018.054c-.07.16-.104.32-.104.498-.035.71.47 1.279 1.186 1.314h.366c1.309.053 2.338 1.173 2.286 2.523-.052 1.332-1.152 2.38-2.478 2.327h-.174c-.715.018-1.274.64-1.239 1.368 0 .124.018.23.053.337.209.373.54.658.96.8.75.23 1.517-.125 1.9-.782l.018-.035c.402-.64 1.17-.96 1.92-.711.854.284 1.378 1.226 1.099 2.167a1.661 1.661 0 01-2.077 1.102 1.711 1.711 0 01-.907-.711l-.017-.035c-.2-.323-.463-.58-.851-.711l-.056-.018a1.646 1.646 0 00-1.954.746 1.66 1.66 0 01-1.065.764 1.677 1.677 0 01-1.989-1.279c-.209-.906.332-1.83 1.257-2.043a1.51 1.51 0 01.296-.035h.018c.68-.071 1.151-.622 1.116-1.333a1.307 1.307 0 00-.227-.693 2.515 2.515 0 01-.366-1.403 2.39 2.39 0 01.366-1.208c.14-.195.21-.444.227-.693.018-.71-.506-1.261-1.186-1.332l-.07-.018a1.43 1.43 0 01-.299-.07l-.05-.019a1.7 1.7 0 01-1.047-2.114 1.68 1.68 0 012.094-1.101zm-5.575 10.11c.26-.264.639-.367.994-.27.355.096.633.379.728.74.095.362-.007.748-.267 1.013-.402.41-1.053.41-1.455 0a1.062 1.062 0 010-1.482zm14.845-.294c.359-.09.738.024.992.297.254.274.344.665.237 1.025-.107.36-.396.634-.756.718-.551.128-1.1-.22-1.23-.781a1.05 1.05 0 01.757-1.26zm-.064-4.39c.314.32.49.753.49 1.206 0 .452-.176.886-.49 1.206-.315.32-.74.5-1.185.5-.444 0-.87-.18-1.184-.5a1.727 1.727 0 010-2.412 1.654 1.654 0 012.369 0zm-11.243.163c.364.484.447 1.128.218 1.691a1.665 1.665 0 01-2.188.923c-.855-.36-1.26-1.358-.907-2.228a1.68 1.68 0 011.33-1.038c.593-.08 1.183.169 1.547.652zm11.545-4.221c.368 0 .708.2.892.524.184.324.184.724 0 1.048a1.026 1.026 0 01-.892.524c-.568 0-1.03-.47-1.03-1.048 0-.579.462-1.048 1.03-1.048zm-14.358 0c.368 0 .707.2.891.524.184.324.184.724 0 1.048a1.026 1.026 0 01-.891.524c-.569 0-1.03-.47-1.03-1.048 0-.579.461-1.048 1.03-1.048zm10.031-1.475c.925 0 1.675.764 1.675 1.706s-.75 1.705-1.675 1.705-1.674-.763-1.674-1.705c0-.942.75-1.706 1.674-1.706zm-2.626-.684c.362-.082.653-.356.761-.718a1.062 1.062 0 00-.238-1.028 1.017 1.017 0 00-.996-.294c-.547.14-.881.7-.752 1.257.13.558.675.907 1.225.783zm0 16.876c.359-.087.644-.36.75-.72a1.062 1.062 0 00-.237-1.019 1.018 1.018 0 00-.985-.301 1.037 1.037 0 00-.762.717c-.108.361-.017.754.239 1.028.245.263.606.377.953.305l.043-.01zM17.19 3.5a.631.631 0 00.628-.64c0-.355-.279-.64-.628-.64a.631.631 0 00-.628.64c0 .355.28.64.628.64zm-10.38 0a.631.631 0 00.628-.64c0-.355-.28-.64-.628-.64a.631.631 0 00-.628.64c0 .355.279.64.628.64zm-5.182 7.852a.631.631 0 00-.628.64c0 .354.28.639.628.639a.63.63 0 00.627-.606l.001-.034a.62.62 0 00-.628-.64zm5.182 9.13a.631.631 0 00-.628.64c0 .355.279.64.628.64a.631.631 0 00.628-.64c0-.355-.28-.64-.628-.64zm10.38.018a.631.631 0 00-.628.64c0 .355.28.64.628.64a.631.631 0 00.628-.64c0-.355-.279-.64-.628-.64zm5.182-9.148a.631.631 0 00-.628.64c0 .354.279.639.628.639a.631.631 0 00.628-.64c0-.355-.28-.64-.628-.64zm-.384-4.992a.24.24 0 00.244-.249.24.24 0 00-.244-.249.24.24 0 00-.244.249c0 .142.122.249.244.249zM11.991.497a.24.24 0 00.245-.248A.24.24 0 0011.99 0a.24.24 0 00-.244.249c0 .133.108.236.223.247l.021.001zM2.011 6.36a.24.24 0 00.245-.249.24.24 0 00-.244-.249.24.24 0 00-.244.249.24.24 0 00.244.249zm0 11.263a.24.24 0 00-.243.248.24.24 0 00.244.249.24.24 0 00.244-.249.252.252 0 00-.244-.248zm19.995-.018a.24.24 0 00-.245.248.24.24 0 00.245.25.24.24 0 00.244-.25.252.252 0 00-.244-.248z\" fill=\"#3859FF\" fill-rule=\"nonzero\"></path></svg>" },
      qwen: { color: "#082DFF", mode: 'img', svg: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\"><path d=\"M19.713 2.825h-5.907c0-.251-.066-.503-.196-.728L12.819.728A1.46 1.46 0 0 0 11.559 0h-1.58c-.52 0-1 .275-1.26.728l-2.42 4.19a1.45 1.45 0 0 0 0 1.453l.791 1.37c.26.448.74.727 1.26.727h11.36c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451l-.79-1.37a1.46 1.46 0 0 0-1.26-.728zM.195 9.905l2.951 5.115a1.46 1.46 0 0 0-.531.531l-.791 1.37a1.45 1.45 0 0 0 0 1.452l.79 1.37c.26.448.74.727 1.26.727h4.84c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451L5.086 7.083a1.46 1.46 0 0 0-1.26-.728h-1.58c-.52 0-1 .276-1.26.728l-.79 1.37a1.45 1.45 0 0 0 0 1.452m15.888 13.367 2.951-5.115c.217.125.469.196.728.196h1.582c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451l-2.42-4.191a1.46 1.46 0 0 0-1.259-.728h-1.582c-.52 0-1 .276-1.259.728l-5.678 9.838a1.45 1.45 0 0 0 0 1.452l.79 1.37c.26.448.74.727 1.26.727h1.582c.52 0 1-.275 1.26-.728z\" fill=\"#082dff\"></path></svg>" },
      minimax: { color: "#E2167E", mode: 'img', svg: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\"><defs><linearGradient id=\"lobe-icons-minimax-_R_0_\" x1=\"0%\" x2=\"100.182%\" y1=\"50.057%\" y2=\"50.057%\"><stop offset=\"0%\" stop-color=\"#E2167E\"></stop><stop offset=\"100%\" stop-color=\"#FE603C\"></stop></linearGradient></defs><path d=\"M16.278 2c1.156 0 2.093.927 2.093 2.07v12.501a.74.74 0 00.744.709.74.74 0 00.743-.709V9.099a2.06 2.06 0 012.071-2.049A2.06 2.06 0 0124 9.1v6.561a.649.649 0 01-.652.645.649.649 0 01-.653-.645V9.1a.762.762 0 00-.766-.758.762.762 0 00-.766.758v7.472a2.037 2.037 0 01-2.048 2.026 2.037 2.037 0 01-2.048-2.026v-12.5a.785.785 0 00-.788-.753.785.785 0 00-.789.752l-.001 15.904A2.037 2.037 0 0113.441 22a2.037 2.037 0 01-2.048-2.026V18.04c0-.356.292-.645.652-.645.36 0 .652.289.652.645v1.934c0 .263.142.506.372.638.23.131.514.131.744 0a.734.734 0 00.372-.638V4.07c0-1.143.937-2.07 2.093-2.07zm-5.674 0c1.156 0 2.093.927 2.093 2.07v11.523a.648.648 0 01-.652.645.648.648 0 01-.652-.645V4.07a.785.785 0 00-.789-.78.785.785 0 00-.789.78v14.013a2.06 2.06 0 01-2.07 2.048 2.06 2.06 0 01-2.071-2.048V9.1a.762.762 0 00-.766-.758.762.762 0 00-.766.758v3.8a2.06 2.06 0 01-2.071 2.049A2.06 2.06 0 010 12.9v-1.378c0-.357.292-.646.652-.646.36 0 .653.29.653.646V12.9c0 .418.343.757.766.757s.766-.339.766-.757V9.099a2.06 2.06 0 012.07-2.048 2.06 2.06 0 012.071 2.048v8.984c0 .419.343.758.767.758.423 0 .766-.339.766-.758V4.07c0-1.143.937-2.07 2.093-2.07z\" fill=\"url(#lobe-icons-minimax-_R_0_)\" fill-rule=\"nonzero\"></path></svg>" },
      doubao: { color: "#1E37FC", mode: 'img', svg: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\"><path d=\"M5.31 15.756c.172-3.75 1.883-5.999 2.549-6.739-3.26 2.058-5.425 5.658-6.358 8.308v1.12C1.501 21.513 4.226 24 7.59 24a6.59 6.59 0 002.2-.375c.353-.12.7-.248 1.039-.378.913-.899 1.65-1.91 2.243-2.992-4.877 2.431-7.974.072-7.763-4.5l.002.001z\" fill=\"#1E37FC\"></path><path d=\"M22.57 10.283c-1.212-.901-4.109-2.404-7.397-2.8.295 3.792.093 8.766-2.1 12.773a12.782 12.782 0 01-2.244 2.992c3.764-1.448 6.746-3.457 8.596-5.219 2.82-2.683 3.353-5.178 3.361-6.66a2.737 2.737 0 00-.216-1.084v-.002z\" fill=\"#37E1BE\"></path><path d=\"M14.303 1.867C12.955.7 11.248 0 9.39 0 7.532 0 5.883.677 4.545 1.807 2.791 3.29 1.627 5.557 1.5 8.125v9.201c.932-2.65 3.097-6.25 6.357-8.307.5-.318 1.025-.595 1.569-.829 1.883-.801 3.878-.932 5.746-.706-.222-2.83-.718-5.002-.87-5.617h.001z\" fill=\"#A569FF\"></path><path d=\"M17.305 4.961a199.47 199.47 0 01-1.08-1.094c-.202-.213-.398-.419-.586-.622l-1.333-1.378c.151.615.648 2.786.869 5.617 3.288.395 6.185 1.898 7.396 2.8-1.306-1.275-3.475-3.487-5.266-5.323z\" fill=\"#1E37FC\"></path></svg>" },
      hunyuan: { color: "#0055E9", mode: 'img', svg: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\"><circle cx=\"12\" cy=\"12\" fill=\"#0055E9\" r=\"12\"></circle><path d=\"M12 0c.518 0 1.028.033 1.528.096A6.188 6.188 0 0112.12 12.28l-.12.001c-2.99 0-5.242 2.179-5.554 5.11-.223 2.086.353 4.412 2.242 6.146C3.672 22.1 0 17.479 0 12 0 5.373 5.373 0 12 0z\" fill=\"#A8DFF5\"></path><path d=\"M5.286 5a2.438 2.438 0 01.682 3.38c-3.962 5.966-3.215 10.743 2.648 15.136C3.636 22.056 0 17.452 0 12c0-1.787.39-3.482 1.09-5.006.253-.435.525-.872.817-1.311A2.438 2.438 0 015.286 5z\" fill=\"#0055E9\"></path><path d=\"M12.98.04c.272.021.543.053.81.093.583.106 1.117.254 1.538.44 6.638 2.927 8.07 10.052 1.748 15.642a4.125 4.125 0 01-5.822-.358c-1.51-1.706-1.3-4.184.357-5.822.858-.848 3.108-1.223 4.045-2.441 1.257-1.634 2.122-6.009-2.523-7.506L12.98.039z\" fill=\"#00BCFF\"></path><path d=\"M13.528.096A6.187 6.187 0 0112 12.281a5.75 5.75 0 00-1.71.255c.147-.905.595-1.784 1.321-2.501.858-.848 3.108-1.223 4.045-2.441 1.27-1.651 2.14-6.104-2.676-7.554.184.014.367.033.548.056z\" fill=\"#ECECEE\"></path></svg>" },
      ernie: { color: "#2932E1", mode: 'img', svg: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\"><path d=\"M11.32 1.176a1.4 1.4 0 011.36 0l8.64 4.843c.421.234.68.67.68 1.141v9.68c0 .472-.259.908-.68 1.143l-8.64 4.84a1.4 1.4 0 01-1.36 0l-8.64-4.84A1.31 1.31 0 012 16.84V7.159c0-.471.259-.907.68-1.142l8.64-4.84zm7.42 13.839V8.227L12.002 12 12 19.551l6.059-3.394a1.31 1.31 0 00.68-1.142zM12.68 4.833a1.393 1.393 0 00-1.36 0L5.944 7.846c-.421.235-.68.67-.68 1.142v6.027c0 .47.259.905.68 1.142l2.795 1.566V11.09a1.546 1.546 0 00.221.79 1.527 1.527 0 01-.216-.834l.004-.094.02-.15.018-.084.017-.062.039-.117.062-.142.035-.065.081-.13.094-.122.084-.091.08-.075.125-.1.071-.048.134-.076 5.87-3.29-2.796-1.566z\" fill=\"url(#lobe-icons-wenxin-_R_0_)\"></path><path d=\"M12 11.088c0-.875-.73-1.584-1.631-1.584a1.66 1.66 0 00-.855.237c-.027.016-.055.033-.08.05a2.361 2.361 0 00-.123.093c-.022.02-.045.038-.066.059l-.048.045-.063.067c-.014.016-.028.031-.04.048a2.303 2.303 0 00-.094.125l-.042.069a1.7 1.7 0 00-.07.13l-.036.081a.764.764 0 00-.022.06c-.01.03-.02.058-.028.087l-.017.062a.883.883 0 00-.03.16c-.002.025-.007.05-.008.074a1.527 1.527 0 00.213.929c.302.508.85.792 1.414.792.277 0 .558-.068.814-.212l.815-.457v-.914L12 11.088z\" fill=\"#012F8D\"></path><defs><linearGradient id=\"lobe-icons-wenxin-_R_0_\" x1=\"9.155%\" x2=\"90.531%\" y1=\"75.177%\" y2=\"25.028%\"><stop offset=\"0%\" stop-color=\"#0A51C3\"></stop><stop offset=\"100%\" stop-color=\"#23A4FB\"></stop></linearGradient></defs></svg>" },
      openai: { color: "#10A37F", mode: 'inline', viewBox: "0 0 24 24", inner: "<path fill=\"currentColor\" fill-rule=\"evenodd\" d=\"M9.205 8.658v-2.26c0-.19.072-.333.238-.428l4.543-2.616c.619-.357 1.356-.523 2.117-.523 2.854 0 4.662 2.212 4.662 4.566 0 .167 0 .357-.024.547l-4.71-2.759a.797.797 0 00-.856 0l-5.97 3.473zm10.609 8.8V12.06c0-.333-.143-.57-.429-.737l-5.97-3.473 1.95-1.118a.433.433 0 01.476 0l4.543 2.617c1.309.76 2.189 2.378 2.189 3.948 0 1.808-1.07 3.473-2.76 4.163zM7.802 12.703l-1.95-1.142c-.167-.095-.239-.238-.239-.428V5.899c0-2.545 1.95-4.472 4.591-4.472 1 0 1.927.333 2.712.928L8.23 5.067c-.285.166-.428.404-.428.737v6.898zM12 15.128l-2.795-1.57v-3.33L12 8.658l2.795 1.57v3.33L12 15.128zm1.796 7.23c-1 0-1.927-.332-2.712-.927l4.686-2.712c.285-.166.428-.404.428-.737v-6.898l1.974 1.142c.167.095.238.238.238.428v5.233c0 2.545-1.974 4.472-4.614 4.472zm-5.637-5.303l-4.544-2.617c-1.308-.761-2.188-2.378-2.188-3.948A4.482 4.482 0 014.21 6.327v5.423c0 .333.143.571.428.738l5.947 3.449-1.95 1.118a.432.432 0 01-.476 0zm-.262 3.9c-2.688 0-4.662-2.021-4.662-4.519 0-.19.024-.38.047-.57l4.686 2.71c.286.167.571.167.856 0l5.97-3.448v2.26c0 .19-.07.333-.237.428l-4.543 2.616c-.619.357-1.356.523-2.117.523zm5.899 2.83a5.947 5.947 0 005.827-4.756C22.287 18.339 24 15.84 24 13.296c0-1.665-.713-3.282-1.998-4.448.119-.5.19-.999.19-1.498 0-3.401-2.759-5.947-5.946-5.947-.642 0-1.26.095-1.88.31A5.962 5.962 0 0010.205 0a5.947 5.947 0 00-5.827 4.757C1.713 5.447 0 7.945 0 10.49c0 1.666.713 3.283 1.998 4.448-.119.5-.19 1-.19 1.499 0 3.401 2.759 5.946 5.946 5.946.642 0 1.26-.095 1.88-.309a5.96 5.96 0 004.162 1.713z\"/>" },
      claude: { color: "#D97757", mode: 'img', svg: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\"><path d=\"M4.709 15.955l4.72-2.647.08-.23-.08-.128H9.2l-.79-.048-2.698-.073-2.339-.097-2.266-.122-.571-.121L0 11.784l.055-.352.48-.321.686.06 1.52.103 2.278.158 1.652.097 2.449.255h.389l.055-.157-.134-.098-.103-.097-2.358-1.596-2.552-1.688-1.336-.972-.724-.491-.364-.462-.158-1.008.656-.722.881.06.225.061.893.686 1.908 1.476 2.491 1.833.365.304.145-.103.019-.073-.164-.274-1.355-2.446-1.446-2.49-.644-1.032-.17-.619a2.97 2.97 0 01-.104-.729L6.283.134 6.696 0l.996.134.42.364.62 1.414 1.002 2.229 1.555 3.03.456.898.243.832.091.255h.158V9.01l.128-1.706.237-2.095.23-2.695.08-.76.376-.91.747-.492.584.28.48.685-.067.444-.286 1.851-.559 2.903-.364 1.942h.212l.243-.242.985-1.306 1.652-2.064.73-.82.85-.904.547-.431h1.033l.76 1.129-.34 1.166-1.064 1.347-.881 1.142-1.264 1.7-.79 1.36.073.11.188-.02 2.856-.606 1.543-.28 1.841-.315.833.388.091.395-.328.807-1.969.486-2.309.462-3.439.813-.042.03.049.061 1.549.146.662.036h1.622l3.02.225.79.522.474.638-.079.485-1.215.62-1.64-.389-3.829-.91-1.312-.329h-.182v.11l1.093 1.068 2.006 1.81 2.509 2.33.127.578-.322.455-.34-.049-2.205-1.657-.851-.747-1.926-1.62h-.128v.17l.444.649 2.345 3.521.122 1.08-.17.353-.608.213-.668-.122-1.374-1.925-1.415-2.167-1.143-1.943-.14.08-.674 7.254-.316.37-.729.28-.607-.461-.322-.747.322-1.476.389-1.924.315-1.53.286-1.9.17-.632-.012-.042-.14.018-1.434 1.967-2.18 2.945-1.726 1.845-.414.164-.717-.37.067-.662.401-.589 2.388-3.036 1.44-1.882.93-1.086-.006-.158h-.055L4.132 18.56l-1.13.146-.487-.456.061-.746.231-.243 1.908-1.312-.006.006z\" fill=\"#D97757\" fill-rule=\"nonzero\"></path></svg>" },
      gemini: { color: "#3186FF", mode: 'img', svg: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\"><path d=\"M20.616 10.835a14.147 14.147 0 01-4.45-3.001 14.111 14.111 0 01-3.678-6.452.503.503 0 00-.975 0 14.134 14.134 0 01-3.679 6.452 14.155 14.155 0 01-4.45 3.001c-.65.28-1.318.505-2.002.678a.502.502 0 000 .975c.684.172 1.35.397 2.002.677a14.147 14.147 0 014.45 3.001 14.112 14.112 0 013.679 6.453.502.502 0 00.975 0c.172-.685.397-1.351.677-2.003a14.145 14.145 0 013.001-4.45 14.113 14.113 0 016.453-3.678.503.503 0 000-.975 13.245 13.245 0 01-2.003-.678z\" fill=\"#3186FF\"></path><path d=\"M20.616 10.835a14.147 14.147 0 01-4.45-3.001 14.111 14.111 0 01-3.678-6.452.503.503 0 00-.975 0 14.134 14.134 0 01-3.679 6.452 14.155 14.155 0 01-4.45 3.001c-.65.28-1.318.505-2.002.678a.502.502 0 000 .975c.684.172 1.35.397 2.002.677a14.147 14.147 0 014.45 3.001 14.112 14.112 0 013.679 6.453.502.502 0 00.975 0c.172-.685.397-1.351.677-2.003a14.145 14.145 0 013.001-4.45 14.113 14.113 0 016.453-3.678.503.503 0 000-.975 13.245 13.245 0 01-2.003-.678z\" fill=\"url(#lobe-icons-gemini-0-_R_0_)\"></path><path d=\"M20.616 10.835a14.147 14.147 0 01-4.45-3.001 14.111 14.111 0 01-3.678-6.452.503.503 0 00-.975 0 14.134 14.134 0 01-3.679 6.452 14.155 14.155 0 01-4.45 3.001c-.65.28-1.318.505-2.002.678a.502.502 0 000 .975c.684.172 1.35.397 2.002.677a14.147 14.147 0 014.45 3.001 14.112 14.112 0 013.679 6.453.502.502 0 00.975 0c.172-.685.397-1.351.677-2.003a14.145 14.145 0 013.001-4.45 14.113 14.113 0 016.453-3.678.503.503 0 000-.975 13.245 13.245 0 01-2.003-.678z\" fill=\"url(#lobe-icons-gemini-1-_R_0_)\"></path><path d=\"M20.616 10.835a14.147 14.147 0 01-4.45-3.001 14.111 14.111 0 01-3.678-6.452.503.503 0 00-.975 0 14.134 14.134 0 01-3.679 6.452 14.155 14.155 0 01-4.45 3.001c-.65.28-1.318.505-2.002.678a.502.502 0 000 .975c.684.172 1.35.397 2.002.677a14.147 14.147 0 014.45 3.001 14.112 14.112 0 013.679 6.453.502.502 0 00.975 0c.172-.685.397-1.351.677-2.003a14.145 14.145 0 013.001-4.45 14.113 14.113 0 016.453-3.678.503.503 0 000-.975 13.245 13.245 0 01-2.003-.678z\" fill=\"url(#lobe-icons-gemini-2-_R_0_)\"></path><defs><linearGradient gradientUnits=\"userSpaceOnUse\" id=\"lobe-icons-gemini-0-_R_0_\" x1=\"7\" x2=\"11\" y1=\"15.5\" y2=\"12\"><stop stop-color=\"#08B962\"></stop><stop offset=\"1\" stop-color=\"#08B962\" stop-opacity=\"0\"></stop></linearGradient><linearGradient gradientUnits=\"userSpaceOnUse\" id=\"lobe-icons-gemini-1-_R_0_\" x1=\"8\" x2=\"11.5\" y1=\"5.5\" y2=\"11\"><stop stop-color=\"#F94543\"></stop><stop offset=\"1\" stop-color=\"#F94543\" stop-opacity=\"0\"></stop></linearGradient><linearGradient gradientUnits=\"userSpaceOnUse\" id=\"lobe-icons-gemini-2-_R_0_\" x1=\"3.5\" x2=\"17.5\" y1=\"13.5\" y2=\"12\"><stop stop-color=\"#FABC12\"></stop><stop offset=\".46\" stop-color=\"#FABC12\" stop-opacity=\"0\"></stop></linearGradient></defs></svg>" },
      grok: { color: "#6B7280", mode: 'inline', viewBox: "0 0 24 24", inner: "<path fill-rule=\"evenodd\" d=\"M9.27 15.29l7.978-5.897c.391-.29.95-.177 1.137.272.98 2.369.542 5.215-1.41 7.169-1.951 1.954-4.667 2.382-7.149 1.406l-2.711 1.257c3.889 2.661 8.611 2.003 11.562-.953 2.341-2.344 3.066-5.539 2.388-8.42l.006.007c-.983-4.232.242-5.924 2.75-9.383.06-.082.12-.164.179-.248l-3.301 3.305v-.01L9.267 15.292M7.623 16.723c-2.792-2.67-2.31-6.801.071-9.184 1.761-1.763 4.647-2.483 7.166-1.425l2.705-1.25a7.808 7.808 0 00-1.829-1A8.975 8.975 0 005.984 5.83c-2.533 2.536-3.33 6.436-1.962 9.764 1.022 2.487-.653 4.246-2.34 6.022-.599.63-1.199 1.259-1.682 1.925l7.62-6.815\"></path>" },
      llama: { color: "#0082FB", mode: 'img', svg: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\"><path d=\"M6.897 4h-.024l-.031 2.615h.022c1.715 0 3.046 1.357 5.94 6.246l.175.297.012.02 1.62-2.438-.012-.019a48.763 48.763 0 00-1.098-1.716 28.01 28.01 0 00-1.175-1.629C10.413 4.932 8.812 4 6.896 4z\" fill=\"url(#lobe-icons-meta-0-_R_0_)\"></path><path d=\"M6.873 4C4.95 4.01 3.247 5.258 2.02 7.17a4.352 4.352 0 00-.01.017l2.254 1.231.011-.017c.718-1.083 1.61-1.774 2.568-1.785h.021L6.896 4h-.023z\" fill=\"url(#lobe-icons-meta-1-_R_0_)\"></path><path d=\"M2.019 7.17l-.011.017C1.2 8.447.598 9.995.274 11.664l-.005.022 2.534.6.004-.022c.27-1.467.786-2.828 1.456-3.845l.011-.017L2.02 7.17z\" fill=\"url(#lobe-icons-meta-2-_R_0_)\"></path><path d=\"M2.807 12.264l-2.533-.6-.005.022c-.177.918-.267 1.851-.269 2.786v.023l2.598.233v-.023a12.591 12.591 0 01.21-2.44z\" fill=\"url(#lobe-icons-meta-3-_R_0_)\"></path><path d=\"M2.677 15.537a5.462 5.462 0 01-.079-.813v-.022L0 14.468v.024a8.89 8.89 0 00.146 1.652l2.535-.585a4.106 4.106 0 01-.004-.022z\" fill=\"url(#lobe-icons-meta-4-_R_0_)\"></path><path d=\"M3.27 16.89c-.284-.31-.484-.756-.589-1.328l-.004-.021-2.535.585.004.021c.192 1.01.568 1.85 1.106 2.487l.014.017 2.018-1.745a2.106 2.106 0 01-.015-.016z\" fill=\"url(#lobe-icons-meta-5-_R_0_)\"></path><path d=\"M10.78 9.654c-1.528 2.35-2.454 3.825-2.454 3.825-2.035 3.2-2.739 3.917-3.871 3.917a1.545 1.545 0 01-1.186-.508l-2.017 1.744.014.017C2.01 19.518 3.058 20 4.356 20c1.963 0 3.374-.928 5.884-5.33l1.766-3.13a41.283 41.283 0 00-1.227-1.886z\" fill=\"#0082FB\"></path><path d=\"M13.502 5.946l-.016.016c-.4.43-.786.908-1.16 1.416.378.483.768 1.024 1.175 1.63.48-.743.928-1.345 1.367-1.807l.016-.016-1.382-1.24z\" fill=\"url(#lobe-icons-meta-6-_R_0_)\"></path><path d=\"M20.918 5.713C19.853 4.633 18.583 4 17.225 4c-1.432 0-2.637.787-3.723 1.944l-.016.016 1.382 1.24.016-.017c.715-.747 1.408-1.12 2.176-1.12.826 0 1.6.39 2.27 1.075l.015.016 1.589-1.425-.016-.016z\" fill=\"#0082FB\"></path><path d=\"M23.998 14.125c-.06-3.467-1.27-6.566-3.064-8.396l-.016-.016-1.588 1.424.015.016c1.35 1.392 2.277 3.98 2.361 6.971v.023h2.292v-.022z\" fill=\"url(#lobe-icons-meta-7-_R_0_)\"></path><path d=\"M23.998 14.15v-.023h-2.292v.022c.004.14.006.282.006.424 0 .815-.121 1.474-.368 1.95l-.011.022 1.708 1.782.013-.02c.62-.96.946-2.293.946-3.91 0-.083 0-.165-.002-.247z\" fill=\"url(#lobe-icons-meta-8-_R_0_)\"></path><path d=\"M21.344 16.52l-.011.02c-.214.402-.519.67-.917.787l.778 2.462a3.493 3.493 0 00.438-.182 3.558 3.558 0 001.366-1.218l.044-.065.012-.02-1.71-1.784z\" fill=\"url(#lobe-icons-meta-9-_R_0_)\"></path><path d=\"M19.92 17.393c-.262 0-.492-.039-.718-.14l-.798 2.522c.449.153.927.222 1.46.222.492 0 .943-.073 1.352-.215l-.78-2.462c-.167.05-.341.075-.517.073z\" fill=\"url(#lobe-icons-meta-10-_R_0_)\"></path><path d=\"M18.323 16.534l-.014-.017-1.836 1.914.016.017c.637.682 1.246 1.105 1.937 1.337l.797-2.52c-.291-.125-.573-.353-.9-.731z\" fill=\"url(#lobe-icons-meta-11-_R_0_)\"></path><path d=\"M18.309 16.515c-.55-.642-1.232-1.712-2.303-3.44l-1.396-2.336-.011-.02-1.62 2.438.012.02.989 1.668c.959 1.61 1.74 2.774 2.493 3.585l.016.016 1.834-1.914a2.353 2.353 0 01-.014-.017z\" fill=\"url(#lobe-icons-meta-12-_R_0_)\"></path><defs><linearGradient id=\"lobe-icons-meta-0-_R_0_\" x1=\"75.897%\" x2=\"26.312%\" y1=\"89.199%\" y2=\"12.194%\"><stop offset=\".06%\" stop-color=\"#0867DF\"></stop><stop offset=\"45.39%\" stop-color=\"#0668E1\"></stop><stop offset=\"85.91%\" stop-color=\"#0064E0\"></stop></linearGradient><linearGradient id=\"lobe-icons-meta-1-_R_0_\" x1=\"21.67%\" x2=\"97.068%\" y1=\"75.874%\" y2=\"23.985%\"><stop offset=\"13.23%\" stop-color=\"#0064DF\"></stop><stop offset=\"99.88%\" stop-color=\"#0064E0\"></stop></linearGradient><linearGradient id=\"lobe-icons-meta-2-_R_0_\" x1=\"38.263%\" x2=\"60.895%\" y1=\"89.127%\" y2=\"16.131%\"><stop offset=\"1.47%\" stop-color=\"#0072EC\"></stop><stop offset=\"68.81%\" stop-color=\"#0064DF\"></stop></linearGradient><linearGradient id=\"lobe-icons-meta-3-_R_0_\" x1=\"47.032%\" x2=\"52.15%\" y1=\"90.19%\" y2=\"15.745%\"><stop offset=\"7.31%\" stop-color=\"#007CF6\"></stop><stop offset=\"99.43%\" stop-color=\"#0072EC\"></stop></linearGradient><linearGradient id=\"lobe-icons-meta-4-_R_0_\" x1=\"52.155%\" x2=\"47.591%\" y1=\"58.301%\" y2=\"37.004%\"><stop offset=\"7.31%\" stop-color=\"#007FF9\"></stop><stop offset=\"100%\" stop-color=\"#007CF6\"></stop></linearGradient><linearGradient id=\"lobe-icons-meta-5-_R_0_\" x1=\"37.689%\" x2=\"61.961%\" y1=\"12.502%\" y2=\"63.624%\"><stop offset=\"7.31%\" stop-color=\"#007FF9\"></stop><stop offset=\"100%\" stop-color=\"#0082FB\"></stop></linearGradient><linearGradient id=\"lobe-icons-meta-6-_R_0_\" x1=\"34.808%\" x2=\"62.313%\" y1=\"68.859%\" y2=\"23.174%\"><stop offset=\"27.99%\" stop-color=\"#007FF8\"></stop><stop offset=\"91.41%\" stop-color=\"#0082FB\"></stop></linearGradient><linearGradient id=\"lobe-icons-meta-7-_R_0_\" x1=\"43.762%\" x2=\"57.602%\" y1=\"6.235%\" y2=\"98.514%\"><stop offset=\"0%\" stop-color=\"#0082FB\"></stop><stop offset=\"99.95%\" stop-color=\"#0081FA\"></stop></linearGradient><linearGradient id=\"lobe-icons-meta-8-_R_0_\" x1=\"60.055%\" x2=\"39.88%\" y1=\"4.661%\" y2=\"69.077%\"><stop offset=\"6.19%\" stop-color=\"#0081FA\"></stop><stop offset=\"100%\" stop-color=\"#0080F9\"></stop></linearGradient><linearGradient id=\"lobe-icons-meta-9-_R_0_\" x1=\"30.282%\" x2=\"61.081%\" y1=\"59.32%\" y2=\"33.244%\"><stop offset=\"0%\" stop-color=\"#027AF3\"></stop><stop offset=\"100%\" stop-color=\"#0080F9\"></stop></linearGradient><linearGradient id=\"lobe-icons-meta-10-_R_0_\" x1=\"20.433%\" x2=\"82.112%\" y1=\"50.001%\" y2=\"50.001%\"><stop offset=\"0%\" stop-color=\"#0377EF\"></stop><stop offset=\"99.94%\" stop-color=\"#0279F1\"></stop></linearGradient><linearGradient id=\"lobe-icons-meta-11-_R_0_\" x1=\"40.303%\" x2=\"72.394%\" y1=\"35.298%\" y2=\"57.811%\"><stop offset=\".19%\" stop-color=\"#0471E9\"></stop><stop offset=\"100%\" stop-color=\"#0377EF\"></stop></linearGradient><linearGradient id=\"lobe-icons-meta-12-_R_0_\" x1=\"32.254%\" x2=\"68.003%\" y1=\"19.719%\" y2=\"84.908%\"><stop offset=\"27.65%\" stop-color=\"#0867DF\"></stop><stop offset=\"100%\" stop-color=\"#0471E9\"></stop></linearGradient></defs></svg>" },
      mistral: { color: "#FA500F", mode: 'img', svg: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\"><path d=\"M3.428 3.4h3.429v3.428H3.428V3.4zm13.714 0h3.43v3.428h-3.43V3.4z\" fill=\"gold\"></path><path d=\"M3.428 6.828h6.857v3.429H3.429V6.828zm10.286 0h6.857v3.429h-6.857V6.828z\" fill=\"#FFAF00\"></path><path d=\"M3.428 10.258h17.144v3.428H3.428v-3.428z\" fill=\"#FF8205\"></path><path d=\"M3.428 13.686h3.429v3.428H3.428v-3.428zm6.858 0h3.429v3.428h-3.429v-3.428zm6.856 0h3.43v3.428h-3.43v-3.428z\" fill=\"#FA500F\"></path><path d=\"M0 17.114h10.286v3.429H0v-3.429zm13.714 0H24v3.429H13.714v-3.429z\" fill=\"#E10500\"></path></svg>" },
      workbuddy: { color: "#01C886", mode: 'img', svg: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\"><g clip-path=\"url(#lobe-icons-work-buddy-0-_R_0_)\"><mask height=\"24\" id=\"lobe-icons-work-buddy-1-_R_0_\" maskUnits=\"userSpaceOnUse\" style=\"mask-type:luminance\" width=\"24\" x=\"0\" y=\"0\"><path d=\"M18.821 0H5.179A5.18 5.18 0 0 0 0 5.179v13.642A5.18 5.18 0 0 0 5.179 24h13.642A5.18 5.18 0 0 0 24 18.821V5.179A5.18 5.18 0 0 0 18.821 0\" fill=\"#fff\"></path></mask><g mask=\"url(#lobe-icons-work-buddy-1-_R_0_)\"><path d=\"M18.821 0H5.179A5.18 5.18 0 0 0 0 5.179v13.642A5.18 5.18 0 0 0 5.179 24h13.642A5.18 5.18 0 0 0 24 18.821V5.179A5.18 5.18 0 0 0 18.821 0\" fill=\"url(#lobe-icons-work-buddy-2-_R_0_)\"></path><g filter=\"url(#lobe-icons-work-buddy-3-_R_0_)\"><path d=\"M18.804 33.894a7.722 7.722 0 1 0 0-15.445 7.722 7.722 0 0 0 0 15.445\" fill=\"#ffe355\" fill-opacity=\".49\"></path></g><path d=\"M18.456 2.031c.235-.21.25-.219.422-.23.28-.02.535.115.971.512 1.019.925 2.437 2.827 3.318 4.452l.34.63.482.24c.464.235 1.226.715 1.544.973.144.12.165.122.315.064.675-.263 1.642.086 2.495.904.768.736 1.504 1.994 1.786 3.044.041.17.096.533.116.803.064.95-.24 1.708-.827 2.052-.12.069-.128.088-.125.386.027 1.423-.356 2.842-1.126 4.227-.87 1.555-2.418 3.163-4.513 4.679-1.126.819-3.788 2.37-4.991 2.915-2.884 1.298-5.196 1.795-7.204 1.55-1.197-.146-2.553-.613-3.355-1.156-.211-.146-.245-.155-.406-.109-.859.247-1.983-.26-2.938-1.32-.381-.424-.996-1.465-1.196-2.022-.461-1.303-.37-2.48.245-3.182.159-.181.164-.189.129-.493a12 12 0 0 1-.057-1.71l.02-.445-.666-1.18c-1.033-1.838-1.69-3.381-1.943-4.56-.133-.647-.125-.934.039-1.146.1-.128.428-.261.823-.335.994-.174 3.162-.016 5.575.41l.25.044.551-.488c.914-.81 1.522-1.263 2.642-1.962 1.166-.73 2.483-1.33 3.967-1.806l.475-.152.262-.687c.937-2.473 1.896-4.295 2.58-4.902m-7.845 12.67c-1.059.61-1.588.916-1.977 1.259a5.21 5.21 0 0 0-1.494 5.57c.165.491.47 1.02 1.082 2.08.61 1.058.917 1.587 1.26 1.976a5.21 5.21 0 0 0 5.571 1.493c.491-.165 1.02-.471 2.079-1.082l6.09-3.516c1.058-.611 1.587-.916 1.976-1.259a5.21 5.21 0 0 0 1.492-5.572c-.165-.491-.47-1.02-1.082-2.079-.611-1.058-.916-1.588-1.259-1.976a5.21 5.21 0 0 0-5.571-1.493c-.491.165-1.02.47-2.08 1.082z\" fill=\"url(#lobe-icons-work-buddy-4-_R_0_)\"></path><path d=\"M13.882 18.795a1.203 1.203 0 0 0-2.083 1.203l1.295 2.243a1.203 1.203 0 1 0 2.083-1.203zm6.49-3.747a1.203 1.203 0 1 0-2.083 1.203l1.295 2.243a1.203 1.203 0 0 0 2.083-1.203z\" fill=\"#fff\"></path></g></g><defs><linearGradient gradientUnits=\"userSpaceOnUse\" id=\"lobe-icons-work-buddy-2-_R_0_\" x1=\"12\" x2=\"12\" y1=\"0\" y2=\"24\"><stop stop-color=\"#0ec8a9\"></stop><stop offset=\"1\" stop-color=\"#01c886\"></stop></linearGradient><linearGradient gradientUnits=\"userSpaceOnUse\" id=\"lobe-icons-work-buddy-4-_R_0_\" x1=\"10.098\" x2=\"21.325\" y1=\"6.802\" y2=\"26.248\"><stop stop-color=\"#fff\" stop-opacity=\".8\"></stop><stop offset=\".438\" stop-color=\"#fff\"></stop></linearGradient><clipPath id=\"lobe-icons-work-buddy-0-_R_0_\"><path d=\"M0 0h24v24H0z\" fill=\"#fff\"></path></clipPath><filter color-interpolation-filters=\"sRGB\" filterUnits=\"userSpaceOnUse\" height=\"37.445\" id=\"lobe-icons-work-buddy-3-_R_0_\" width=\"37.446\" x=\".082\" y=\"7.449\"><feFlood flood-opacity=\"0\" result=\"BackgroundImageFix\"></feFlood><feBlend in=\"SourceGraphic\" in2=\"BackgroundImageFix\" result=\"shape\"></feBlend><feGaussianBlur result=\"effect1_foregroundBlur_726_24\" stdDeviation=\"5.5\"></feGaussianBlur></filter></defs></svg>" },
      douyin: { color: "#FE2C55", mode: 'img', svg: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 256 290\"><path fill=\"#ff004f\" d=\"M189.72 104.421c18.678 13.345 41.56 21.197 66.273 21.197v-47.53a67 67 0 0 1-13.918-1.456v37.413c-24.711 0-47.59-7.851-66.272-21.195v96.996c0 48.523-39.356 87.855-87.9 87.855c-18.113 0-34.949-5.473-48.934-14.86c15.962 16.313 38.222 26.432 62.848 26.432c48.548 0 87.905-39.332 87.905-87.857v-96.995zm17.17-47.952c-9.546-10.423-15.814-23.893-17.17-38.785v-6.113h-13.189c3.32 18.927 14.644 35.097 30.358 44.898M69.673 225.607a40 40 0 0 1-8.203-24.33c0-22.192 18.001-40.186 40.21-40.186a40.3 40.3 0 0 1 12.197 1.883v-48.593c-4.61-.631-9.262-.9-13.912-.801v37.822a40.3 40.3 0 0 0-12.203-1.882c-22.208 0-40.208 17.992-40.208 40.187c0 15.694 8.997 29.281 22.119 35.9\"/><path d=\"M175.803 92.849c18.683 13.344 41.56 21.195 66.272 21.195V76.631c-13.794-2.937-26.005-10.141-35.186-20.162c-15.715-9.802-27.038-25.972-30.358-44.898h-34.643v189.843c-.079 22.132-18.049 40.052-40.21 40.052c-13.058 0-24.66-6.221-32.007-15.86c-13.12-6.618-22.118-20.206-22.118-35.898c0-22.193 18-40.187 40.208-40.187c4.255 0 8.356.662 12.203 1.882v-37.822c-47.692.985-86.047 39.933-86.047 87.834c0 23.912 9.551 45.589 25.053 61.428c13.985 9.385 30.82 14.86 48.934 14.86c48.545 0 87.9-39.335 87.9-87.857z\"/><path fill=\"#00f2ea\" d=\"M242.075 76.63V66.516a66.3 66.3 0 0 1-35.186-10.047a66.47 66.47 0 0 0 35.186 20.163M176.53 11.57a68 68 0 0 1-.728-5.457V0h-47.834v189.845c-.076 22.13-18.046 40.05-40.208 40.05a40.06 40.06 0 0 1-18.09-4.287c7.347 9.637 18.949 15.857 32.007 15.857c22.16 0 40.132-17.918 40.21-40.05V11.571zM99.966 113.58v-10.769a89 89 0 0 0-12.061-.818C39.355 101.993 0 141.327 0 189.845c0 30.419 15.467 57.227 38.971 72.996c-15.502-15.838-25.053-37.516-25.053-61.427c0-47.9 38.354-86.848 86.048-87.833\"/></svg>" },
      taobao: { color: "#E94F20", mode: 'img', svg: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\"><path fill=\"#e94f20\" d=\"M21.31 9.9a.959.959 0 1 1 0 1.918a.959.959 0 0 1 0-1.917m2.39 3.047H13.292v-.96h4.15V9.76h-2.887v-.768h2.887v-.923h-2.508v.203h-1.642V5.373h1.642v.35c.494-.06 1.463-.181 2.517-.296v-.825h1.852v.64c.925-.08 1.753-.13 2.211-.11c1.49.07 2.445.28 2.485 1.272c.036.99-1.424 1.905-1.424 1.905l-.45-.434v.193h-2.813v.923h3.23v.768h-3.23v2.228H23.7zM21.526 7.3l-.012-.011s1.373-.76.343-1.272c-.863-.43-5.534.305-6.923.625V7.3zM1.882 6.417a1 1 0 0 0 0-2a1 1 0 0 0-1 1a1 1 0 0 0 1 1m3.41-.86a7 7 0 0 0 .371-.72l-1.466-.412s-.59 1.93-1.644 2.828c0 0 1.02.59 1.01.573a10 10 0 0 0 .781-.88c.235-.1.459-.197.68-.287c-.272.487-.71 1.22-1.148 1.681l.618.539s.42-.404.879-.891h.524v.9H3.856v.72h2.041v1.723l-.078-.002c-.224-.01-.575-.047-.712-.265c-.168-.263-.044-.75-.035-1.046H3.661l-.05.026s-.517 2.315 1.49 2.263c1.879.052 2.954-.523 3.472-.918l.206.764l1.158-.482l-.785-1.919l-.94.292l.176.658c-.242.18-.518.316-.819.413V9.608h1.995v-.72H7.57v-.9h2.003v-.72H6.015c.257-.311.459-.598.51-.78l-.62-.168c2.661-.952 4.142-.789 4.129.773v4.113s.156 1.412-1.461 1.31l-.876-.187l-.207.83s3.782 1.081 4.091-1.824s-.077-4.758-.077-4.758s-.345-2.682-6.213-1.02zM.058 12.153l1.587.99c1.097-2.38 1.026-2.065 1.302-2.92c.283-.873.345-1.54-.136-2.022c-.617-.62-.685-.677-1.602-1.358l-.66 1.013l1.216.758s.814.415.428 1.19c-.362.738-2.135 2.35-2.135 2.35m19.94 6.849s-.018.523-.67.523c-.59 0-.636-.411-.636-.411c-.249.3-.621.454-1.07.454c-.76 0-1.296-.513-1.296-1.29c0-.785.557-1.28 1.398-1.28c.383 0 .725.147.926.404q.012-.105.014-.196c0-.563-.31-.813-1.01-.813c-.339 0-.666.049-1.014.14c.11-.218.192-.379.297-.457c.12-.097.43-.14.942-.14c1.269 0 1.742.425 1.742 1.427v1.203c0 .316.033.436.377.436m-1.327-.745c0-.482-.255-.747-.638-.747c-.404 0-.667.282-.667.76c0 .466.278.76.654.76c.388 0 .651-.274.651-.773m5.27-.501c0 1.153-.692 1.827-1.778 1.827c-1.096 0-1.777-.674-1.777-1.827c0-1.159.681-1.825 1.777-1.825c1.086 0 1.779.671 1.779 1.825m-1.086 0c0-.87-.237-1.3-.692-1.3c-.473 0-.694.43-.694 1.3c0 .866.22 1.299.694 1.299c.467 0 .692-.433.692-1.3m-7.131-.044c0 1.17-.654 1.856-1.577 1.856c-.423 0-.806-.163-1.047-.47c0 0-.108.427-.661.427c-.689 0-.665-.523-.665-.523c.387.016.376-.215.376-.436V15.68c0-.356-.074-.48-.427-.487c.014-.107.078-.538.679-.538c.816 0 .761.915.761.915v.786c.23-.268.552-.394.99-.394c.963 0 1.57.645 1.57 1.75m-1.094.08c0-.898-.272-1.355-.762-1.355c-.439 0-.74.396-.74 1.104v.36c0 .721.316 1.117.763 1.117c.477 0 .739-.413.739-1.226m-3.243-.036c0 1.153-.688 1.827-1.78 1.827c-1.094 0-1.773-.674-1.773-1.827c0-1.159.68-1.825 1.773-1.825s1.78.671 1.78 1.825m-1.083 0c0-.87-.236-1.3-.697-1.3c-.467 0-.688.43-.688 1.3c0 .866.22 1.299.688 1.299c.469 0 .697-.433.697-1.3m-5.99-2.716c-.267.078-.79.097-1.55.097c-.926 0-1.54-.039-1.855-.039c-.52 0-.726.134-.909.66c.3-.103.673-.11 1.135-.11c.352 0 .411.044.411.295v2.903c0 .282.118.679.726.679c.71 0 .834-.526.834-.526c-.355-.007-.425-.131-.425-.487v-2.56c0-.267.102-.28.471-.28c.126 0 .21.007.26.007c.546 0 .69-.104.903-.64M7.446 19s-.018.523-.666.523c-.556 0-.64-.412-.64-.412c-.249.3-.621.455-1.066.455c-.766 0-1.3-.513-1.3-1.29c0-.785.557-1.28 1.4-1.28c.384 0 .727.147.925.404c.004-.07.01-.136.01-.196c0-.563-.304-.813-1.006-.813c-.338 0-.667.049-1.015.14c.113-.218.192-.379.294-.457c.13-.097.433-.14.947-.14c1.265 0 1.746.425 1.746 1.427v1.203c0 .316.028.436.371.436m-1.326-.745c0-.482-.256-.747-.638-.747c-.401 0-.667.282-.667.76c0 .466.28.76.652.76c.389 0 .653-.274.653-.773\"/></svg>" },
      pinduoduo: { color: "#E02E24", mode: 'inline', viewBox: "0 0 48 48", inner: "<path stroke-width=\"3\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" d=\"m24.025 13.624l9.725 6.934l-9.725 6.934l-9.775-6.934zM43.5 27.38V13.724l-9.725-6.889L24 13.724l-9.775-6.889L4.5 13.724V27.38L24 41.165zm-16.78-8.333l-.168 5.143m-2.134-4.886c.032 1.593-.016 3.226-.552 4.777m3.258-6.785l-.822 1.004m-2.174-1.116l.494 1.077m-1.274 3.29h4.61m-4.61-2.409h4.266m-5.913-2.237v7.26l-.669-.206m-.428-2.58l2.243-.373m-2.243-2.283l2.243-.07\"/>" },
      xiaohongshu: { color: "#FF2442", mode: 'img', svg: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\"><path fill=\"#ff2442\" d=\"M22.405 9.879c.002.016.01.02.07.019h.725a.797.797 0 0 0 .78-.972a.794.794 0 0 0-.884-.618a.795.795 0 0 0-.692.794c0 .101-.002.666.001.777m-11.509 4.808c-.203.001-1.353.004-1.685.003a2.5 2.5 0 0 1-.766-.126a.025.025 0 0 0-.03.014L7.7 16.127a.025.025 0 0 0 .01.032c.111.06.336.124.495.124c.66.01 1.32.002 1.981 0q.017 0 .023-.015l.712-1.545a.025.025 0 0 0-.024-.036zM.477 9.91c-.071 0-.076.002-.076.01l-.01.08c-.027.397-.038.495-.234 3.06c-.012.24-.034.389-.135.607c-.026.057-.033.042.003.112c.046.092.681 1.523.787 1.74c.008.015.011.02.017.02c.008 0 .033-.026.047-.044q.219-.282.371-.606c.306-.635.44-1.325.486-1.706c.014-.11.021-.22.03-.33l.204-2.616l.022-.293c.003-.029 0-.033-.03-.034zm7.203 3.757a1.4 1.4 0 0 1-.135-.607c-.004-.084-.031-.39-.235-3.06a.4.4 0 0 0-.01-.082c-.004-.011-.052-.008-.076-.008h-1.48c-.03.001-.034.005-.03.034l.021.293q.114 1.473.233 2.946c.05.4.186 1.085.487 1.706c.103.215.223.419.37.606c.015.018.037.051.048.049c.02-.003.742-1.642.804-1.765c.036-.07.03-.055.003-.112m3.861-.913h-.872a.126.126 0 0 1-.116-.178l1.178-2.625a.025.025 0 0 0-.023-.035l-1.318-.003a.148.148 0 0 1-.135-.21l.876-1.954a.025.025 0 0 0-.023-.035h-1.56q-.017 0-.024.015l-.926 2.068c-.085.169-.314.634-.399.938a.5.5 0 0 0-.02.191a.46.46 0 0 0 .23.378a1 1 0 0 0 .46.119h.59c.041 0-.688 1.482-.834 1.972a.5.5 0 0 0-.023.172a.47.47 0 0 0 .23.398c.15.092.342.12.475.12l1.66-.001q.017 0 .023-.015l.575-1.28a.025.025 0 0 0-.024-.035m-6.93-4.937H3.1a.032.032 0 0 0-.034.033c0 1.048-.01 2.795-.01 6.829c0 .288-.269.262-.28.262h-.74c-.04.001-.044.004-.04.047c.001.037.465 1.064.555 1.263c.01.02.03.033.051.033c.157.003.767.009.938-.014c.153-.02.3-.06.438-.132c.3-.156.49-.419.595-.765c.052-.172.075-.353.075-.533q.003-3.495-.007-6.991a.03.03 0 0 0-.032-.032zm11.784 6.896q-.002-.02-.024-.022h-1.465c-.048-.001-.049-.002-.05-.049v-4.66c0-.072-.005-.07.07-.07h.863c.08 0 .075.004.075-.074V8.393c0-.082.006-.076-.08-.076h-3.5c-.064 0-.075-.006-.075.073v1.445c0 .083-.006.077.08.077h.854c.075 0 .07-.004.07.07v4.624c0 .095.008.084-.085.084c-.37 0-1.11-.002-1.304 0c-.048.001-.06.03-.06.03l-.697 1.519s-.014.025-.008.036s.013.008.058.008q2.622.003 5.243.002c.03-.001.034-.006.035-.033zm4.177-3.43q0 .021-.02.024c-.346.006-.692.004-1.037.004q-.021-.003-.022-.024q-.006-.651-.01-1.303c0-.072-.006-.071.07-.07l.733-.003c.041 0 .081.002.12.015c.093.025.16.107.165.204c.006.431.002 1.153.001 1.153m2.67.244a1.95 1.95 0 0 0-.883-.222h-.18c-.04-.001-.04-.003-.042-.04V10.21q.001-.198-.025-.394a1.8 1.8 0 0 0-.153-.53a1.53 1.53 0 0 0-.677-.71a2.2 2.2 0 0 0-1-.258c-.153-.003-.567 0-.72 0c-.07 0-.068.004-.068-.065V7.76c0-.031-.01-.041-.046-.039H17.93s-.016 0-.023.007q-.008.008-.008.023v.546c-.008.036-.057.015-.082.022h-.95c-.022.002-.028.008-.03.032v1.481c0 .09-.004.082.082.082h.913c.082 0 .072.128.072.128v1.148s.003.117-.06.117h-1.482c-.068 0-.06.082-.06.082v1.445s-.01.068.064.068h1.457c.082 0 .076-.006.076.079v3.225c0 .088-.007.081.082.081h1.43c.09 0 .082.007.082-.08v-3.27c0-.029.006-.035.033-.035l2.323-.003a.7.7 0 0 1 .28.061a.46.46 0 0 1 .274.407c.008.395.003.79.003 1.185c0 .259-.107.367-.33.367h-1.218c-.023.002-.029.008-.028.033q.276.655.57 1.303a.05.05 0 0 0 .04.026c.17.005.34.002.51.003c.15-.002.517.004.666-.01a2 2 0 0 0 .408-.075c.59-.18.975-.698.976-1.313v-1.981q.001-.191-.034-.38c0 .078-.029-.641-.724-.998\"/></svg>" },
      meituan: { color: "#FFD100", mode: 'img', svg: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\"><path fill=\"#ffd100\" d=\"M6.923 0c-2.408 0-3.28.25-4.16.721A4.906 4.907 0 0 0 .722 2.763C.25 3.643 0 4.516 0 6.923v10.154c0 2.407.25 3.28.72 4.16a4.9 4.9 0 0 0 2.042 2.042c.88.47 1.752.721 4.16.721h10.156c2.407 0 3.28-.25 4.16-.721a4.906 4.907 0 0 0 2.04-2.042c.471-.88.722-1.753.722-4.16V6.923c0-2.407-.25-3.28-.722-4.16A4.906 4.907 0 0 0 21.238.72C20.357.251 19.484 0 17.077 0ZM4.17 7.51h1.084c.04.24.07.488.11.737h3.47c.05-.25.08-.497.1-.736h1.105a10 10 0 0 1-.09.736h1.562v.866H7.62v.696h3.642v.855h-3.64v.667h3.64v.854h-3.64v.816h3.89v.865H7.88c.775.935 2.218 1.532 3.78 1.651l-.538.936c-1.442-.17-3.103-.846-4.028-2.04c-.856 1.194-2.487 1.92-4.525 2.07l.318-1.005c1.382-.02 2.814-.736 3.431-1.612h-3.62v-.865h3.86v-.816h-3.64v-.854h3.64v-.667h-3.64v-.855h3.64v-.697H2.7v-.866h1.56zm8.603.182h7.976c.358 0 .567.198.567.547v8.146H13.33c-.358 0-.557-.199-.557-.547zm1.044.885V15.5h6.455V8.577Zm3.999.476h1.024v.756h.975v.835h-.975V13c0 .806-.1 1.402-.318 2.02h-1.113c.338-.717.408-1.224.408-1.99v-2.387h-.935c-.14 1.541-.736 3.451-1.363 4.376h-1.134c.607-.855 1.303-2.526 1.472-4.376h-1.512v-.835h3.472z\"/></svg>" },
      weibo: { color: "#E6162D", mode: 'img', svg: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\"><path fill=\"#e6162d\" d=\"M10.098 20.323c-3.977.391-7.414-1.406-7.672-4.02c-.259-2.609 2.759-5.047 6.74-5.441c3.979-.394 7.413 1.404 7.671 4.018c.259 2.6-2.759 5.049-6.737 5.439zM9.05 17.219c-.384.616-1.208.884-1.829.602c-.612-.279-.793-.991-.406-1.593c.379-.595 1.176-.861 1.793-.601c.622.263.82.972.442 1.592m1.27-1.627c-.141.237-.449.353-.689.253c-.236-.09-.313-.361-.177-.586c.138-.227.436-.346.672-.24c.239.09.315.36.18.601zm.176-2.719c-1.893-.493-4.033.45-4.857 2.118c-.836 1.704-.026 3.591 1.886 4.21c1.983.64 4.318-.341 5.132-2.179c.8-1.793-.201-3.642-2.161-4.149m7.563-1.224c-.346-.105-.57-.18-.405-.615c.375-.977.42-1.804 0-2.404c-.781-1.112-2.915-1.053-5.364-.03c0 0-.766.331-.571-.271c.376-1.217.315-2.224-.27-2.809c-1.338-1.337-4.869.045-7.888 3.08C1.309 10.87 0 13.273 0 15.348c0 3.981 5.099 6.395 10.086 6.395c6.536 0 10.888-3.801 10.888-6.82c0-1.822-1.547-2.854-2.915-3.284zm1.908-5.092a3.1 3.1 0 0 0-2.96-.962a.786.786 0 0 0-.616.932a.79.79 0 0 0 .932.602a1.51 1.51 0 0 1 1.442.465c.376.421.466.977.316 1.473a.786.786 0 0 0 .51.992a.813.813 0 0 0 .992-.512a3.11 3.11 0 0 0-.646-3.035zm2.418-2.195c-1.576-1.757-3.905-2.419-6.054-1.968a.91.91 0 0 0-.706 1.081a.91.91 0 0 0 1.082.707a4.5 4.5 0 0 1 4.296 1.383a4.53 4.53 0 0 1 .947 4.416a.91.91 0 0 0 .586 1.157c.479.165.991-.104 1.157-.586a6.39 6.39 0 0 0-1.338-6.235z\"/></svg>" },
      xiaoai: { color: "#FF6900", mode: 'img', svg: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\"><path fill=\"#ff6900\" d=\"M12 0C8.016 0 4.756.255 2.493 2.516C.23 4.776 0 8.033 0 12.012s.23 7.235 2.494 9.497C4.757 23.77 8.017 24 12 24s7.243-.23 9.506-2.491S24 15.99 24 12.012c0-3.984-.233-7.243-2.502-9.504C19.234.252 15.978 0 12 0M4.906 7.405h5.624c1.47 0 3.007.068 3.764.827c.746.746.827 2.233.83 3.676v4.54a.15.15 0 0 1-.152.147h-1.947a.15.15 0 0 1-.152-.148V11.83c-.002-.806-.048-1.634-.464-2.051c-.358-.36-1.026-.441-1.72-.458H7.158a.15.15 0 0 0-.151.147v6.98a.15.15 0 0 1-.152.148H4.906a.15.15 0 0 1-.15-.148V7.554a.15.15 0 0 1 .15-.149m12.131 0h1.949a.15.15 0 0 1 .15.15v8.892a.15.15 0 0 1-.15.148h-1.949a.15.15 0 0 1-.151-.148V7.554a.15.15 0 0 1 .151-.149M8.92 10.948h2.046c.083 0 .15.066.15.147v5.352a.15.15 0 0 1-.15.148H8.92a.15.15 0 0 1-.152-.148v-5.352a.15.15 0 0 1 .152-.147\"/></svg>" },
      generic: { color: '#6B7280', mode: 'inline', viewBox: '0 0 24 24', inner: '<path d="M12 3.2l2.2 6.6 6.6 2.2-6.6 2.2L12 20.8l-2.2-6.6L3.2 12l6.6-2.2L12 3.2Z" fill="#6B7280"/>' }
    }
    ICON_META.official = ICON_META.deepseek
    const GENERIC_IMG = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 3.2l2.2 6.6 6.6 2.2-6.6 2.2L12 20.8l-2.2-6.6L3.2 12l6.6-2.2L12 3.2Z" fill="#6B7280"/></svg>')

    const ICON_RULES = [
      ['deepseek', /deepseek|deep-seek|deepseek[-_ ]?v[234]/i],
      ['kimi', /kimi(?:[-_ ]?k[12])?|moonshot|月之暗面/i],
      ['glm', /glm(?:[-_ ]?[45])?|zhipu|chatglm|智谱|清言/i],
      ['qwen', /qwen(?:[-_ ]?[234])?|tongyi|qwq|千问|通义/i],
      ['minimax', /minimax(?:[-_ ]?m[123])?|abab/i],
      ['claude', /claude|anthropic/i],
      ['openai', /openai|chatgpt|gpt[-_\s]?\d|(?:^|[/\s_-])o[134](?:[\s._-]|$)/i],
      ['gemini', /gemini|gemma/i],
      ['grok', /grok|xai/i],
      ['doubao', /doubao|seed[-_ ]?(?:1.5|2|3)|bytedance|豆包/i],
      ['hunyuan', /hunyuan|混元/i],
      ['ernie', /ernie|wenxin|文心|一言/i],
      ['llama', /llama|meta[-_ ]?llama/i],
      ['mistral', /mistral|mixtral|codestral|ministral/i],
      ['workbuddy', /workbuddy|work\s*buddy/i],
      ['douyin', /douyin|tiktok|抖音/i],
      ['taobao', /taobao|tmall|淘宝|天猫/i],
      ['pinduoduo', /pinduoduo|拼多多/i],
      ['xiaohongshu', /xiaohongshu|rednote|小红书/i],
      ['meituan', /meituan|美团/i],
      ['weibo', /weibo|微博/i],
      ['xiaoai', /xiaoai|xiao\s*ai|超级小爱|小爱同学/i],
    ]

    function resolveModelIcon(provider, model) {
      const hay = String((model && model.id) || '') + ' ' + String((model && model.name) || '')
      for (const [key, re] of ICON_RULES) if (re.test(hay)) return key
      const pid = String((provider && provider.id) || '').toLowerCase()
      for (const [key, re] of ICON_RULES) if (re.test(pid)) return key
      return 'generic'
    }

    function pickBadgeText(text) {
      if (typeof text === 'string') return text
      if (text && typeof text === 'object') {
        const docLang = (typeof document !== 'undefined' && document.documentElement && document.documentElement.lang) ? document.documentElement.lang : ''
        const navLang = (typeof navigator !== 'undefined' && navigator.language) ? navigator.language : 'en'
        const lang = String(docLang || navLang).toLowerCase()
        const base = lang.split('-')[0]
        if (typeof text[lang] === 'string') return text[lang]
        if (typeof text[base] === 'string') return text[base]
        if (typeof text.zh === 'string') return text.zh
        if (typeof text.en === 'string') return text.en
        const first = Object.values(text).find((v) => typeof v === 'string')
        if (first) return first
      }
      return ''
    }

    function toImageSrc(value) {
      const raw = String(value || '').trim()
      if (!raw) return ''
      if (raw.startsWith('<')) {
        if (typeof DOMParser !== 'undefined') {
          try {
            const doc = new DOMParser().parseFromString(raw, 'image/svg+xml')
            const root = doc && doc.documentElement
            if (!root || root.localName !== 'svg' || root.namespaceURI !== 'http://www.w3.org/2000/svg' || !root.getAttribute('viewBox') || (root.querySelector && root.querySelector('parsererror'))) return ''
          } catch (e) { return '' }
        } else if (!/^<svg[\s>]/i.test(raw) || !/<\/svg>\s*$/i.test(raw)) {
          return ''
        }
        return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(raw)
      }
      const scheme = (raw.match(/^([a-z][a-z0-9+.-]*):/i) || [])[1]
      if (scheme && !['http', 'https', 'data', 'blob'].includes(scheme.toLowerCase())) return ''
      return raw
    }


    const CSS = [
      '.dnt-btn { display: inline-flex; align-items: center; height: 30px; padding: 0 12px; border-radius: var(--dsw-radius-sm); border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-button-elevated-fill); color: var(--dsw-alias-label-primary); font-size: 12px; cursor: pointer; }',
      '.dnt-btn:hover { background: var(--dsw-alias-interactive-bg-hover); }',
      '.dnt-file { display: none; }',
      '.dnt-icon { display: inline-flex; align-items: center; justify-content: center; flex: none; color: var(--dnt-brand-color, currentColor); }',
      '.dnt-icon-plate { border-radius: 5px; background: color-mix(in srgb, var(--dnt-brand-color, currentColor) 13%, transparent); }',
      '.dnt-icon img { display: block; object-fit: contain; }',
      '.dnt-icon-img { padding: 2px; box-sizing: border-box; border-radius: 6px; }',
      '.dnt-icon-img img { width: 100%; height: 100%; }',
      'body[data-ds-dark-theme] .dnt-icon-img { background: rgba(245, 247, 250, 0.92); }',
      'body[data-ds-dark-theme] .dnt-icon { color: color-mix(in srgb, var(--dnt-brand-color, currentColor) 72%, white); }',
      '.dnt-model-label { display: inline-flex; align-items: center; gap: 6px; min-width: 0; vertical-align: middle; }',
      '.dnt-model-name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
      '.dnt-tag { flex: none; display: inline-flex; align-items: center; height: 17px; padding: 0 6px; border-radius: 999px; font-size: 11px; line-height: 17px; }',
      '.dnt-tag-neutral { background: var(--dsw-alias-markdown-tag); color: var(--dsw-alias-label-secondary); }',
      '.dnt-tag-info { background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 12%, transparent); color: var(--dsw-alias-state-business-primary); }',
      '.dnt-tag-success { background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 12%, transparent); color: var(--dsw-alias-state-success-primary); }',
      '.dnt-tag-warning { background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 12%, transparent); color: var(--dsw-alias-state-warn-label); }',
      '.dnt-brand-name { font-weight: 600; letter-spacing: 0.01em; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
      '.dnt-hero-mark { display: inline-flex; }',
      '.dnt-settings { display: flex; flex-direction: column; gap: 10px; width: min(100%, 760px); max-width: 760px; padding: 2px 0 18px; color: var(--dsw-alias-label-primary); }',
      '.dnt-head { display: flex; flex-direction: column; gap: 4px; padding: 10px 12px; border: 1px solid var(--dsw-alias-border-l1); border-radius: var(--dsw-radius-lg); background: var(--dsw-alias-bg-layer-1); }',
      '.dnt-head-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; }',
      '.dnt-title { margin: 0; font-size: 16px; line-height: 24px; font-weight: 500; color: var(--dsw-alias-label-primary); }',
      '.dnt-link { border: 0; background: transparent; color: var(--dsw-alias-link); font: inherit; font-size: 12px; cursor: pointer; padding: 0; }',
      '.dnt-link:hover { text-decoration: underline; }',
      '.dnt-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }',
      '.dnt-label { min-width: 72px; font-size: 12px; color: var(--dsw-alias-label-tertiary); }',
      '.dnt-chips { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }',
      '.dnt-chip { display: inline-flex; align-items: center; gap: 6px; height: 28px; padding: 0 10px; border-radius: 999px; border: 1px solid var(--dsw-alias-border-l2); background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; cursor: pointer; }',
      '.dnt-chip:hover { background: var(--dsw-alias-interactive-bg-hover); }',
      '.dnt-chip[aria-pressed="true"] { background: var(--dsw-alias-button-ghost-active-fill); color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-border-selected); }',
      '.dnt-input { height: 30px; padding: 0 10px; border-radius: var(--dsw-radius-sm); border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-specific-input-major); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; }',
      '.dnt-input:focus-visible { outline: 2px solid var(--dsw-alias-border-selected); outline-offset: 1px; }',
      '.dnt-range { width: 180px; max-width: 100%; accent-color: var(--dsw-alias-brand-primary); cursor: pointer; }',
      '.dnt-range:disabled { opacity: 0.4; cursor: default; }',
      '.dnt-value { min-width: 40px; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; }',
      '.dnt-input.dnt-grow { flex: 1 1 200px; min-width: 160px; max-width: 420px; }',
      '.dnt-switch { display: inline-flex; align-items: center; gap: 8px; border: 0; background: transparent; padding: 0; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; cursor: pointer; }',
      '.dnt-switch-track { position: relative; width: 36px; height: 20px; border-radius: 999px; background: var(--dsw-alias-state-idle-primary); }',
      '.dnt-switch-track::after { content: ""; position: absolute; top: 2px; left: 2px; width: 16px; height: 16px; border-radius: 50%; background: var(--dsw-alias-switch-thumb); }',
      '.dnt-switch[aria-checked="true"] .dnt-switch-track { background: var(--dsw-alias-brand-primary); }',
      '.dnt-switch[aria-checked="true"] .dnt-switch-track::after { transform: translateX(16px); }',
      '.dnt-hint { font-size: 11px; line-height: 1.5; color: var(--dsw-alias-label-secondary); }',
      '.dnt-wallpaper-name { max-width: 100%; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
      '.dnt-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 6px 8px; border: 1px solid var(--dsw-alias-border-l1); border-radius: var(--dsw-radius-md); background: var(--dsw-alias-bg-layer-2); }',
      '.dnt-settings > .dnt-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 0; border: 0; border-radius: 0; background: transparent; box-shadow: none; }',
      '.dnt-settings > .dnt-row[hidden] { display: none; }',
      '.dnt-settings > .dnt-hint { margin: -4px 0 0 80px; }',
      '.dnt-settings > .dnt-row + .dnt-hint { margin-bottom: 0; }',
      '.dnt-settings > .dnt-row .dnt-label { padding-top: 0; }',
      '@media (max-width: 640px) { .dnt-settings { width: 100%; } .dnt-settings > .dnt-hint { margin-left: 0; } }',
      '.dnt-chip, .dnt-switch, .dnt-link, .dnt-input, .dnt-switch-track, .dnt-switch-track::after { transition: background-color 120ms ease, border-color 120ms ease, color 120ms ease, transform 120ms ease; }',
      'body[data-dnt-motion="off"] { transition: none; }',
      'body[data-dnt-motion="off"] .dnt-chip, body[data-dnt-motion="off"] .dnt-switch, body[data-dnt-motion="off"] .dnt-link, body[data-dnt-motion="off"] .dnt-input, body[data-dnt-motion="off"] .dnt-switch-track, body[data-dnt-motion="off"] .dnt-switch-track::after { transition: none; }',
      '@media (prefers-reduced-motion: reduce) { body, .dnt-chip, .dnt-switch, .dnt-link, .dnt-input, .dnt-switch-track, .dnt-switch-track::after { transition: none !important; } }',
      '.dnt-home-bg { position: absolute; inset: 0; z-index: -1; pointer-events: none; overflow: hidden; background-position: center; background-size: cover; background-repeat: no-repeat; background-image: linear-gradient(var(--dnt-home-tint-light, transparent), var(--dnt-home-tint-light, transparent)), var(--dnt-home-wallpaper, none); }',
      'body[data-ds-dark-theme] .dnt-home-bg { background-image: linear-gradient(var(--dnt-home-tint-dark, transparent), var(--dnt-home-tint-dark, transparent)), var(--dnt-home-wallpaper, none); }',
      '.dnt-home-bg canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; pointer-events: none; }',
      '[data-phase="hero"][data-dnt-hero-ink] [data-composer-card] { --dsw-alias-label-primary: var(--dnt-orig-dsw-alias-label-primary); --dsw-alias-label-primary-dimmed: var(--dnt-orig-dsw-alias-label-primary-dimmed); --dsw-alias-label-primary-bluish: var(--dnt-orig-dsw-alias-label-primary-bluish); --dsw-alias-label-secondary: var(--dnt-orig-dsw-alias-label-secondary); --dsw-alias-label-tertiary: var(--dnt-orig-dsw-alias-label-tertiary); --dsw-alias-label-caption: var(--dnt-orig-dsw-alias-label-caption); --dsw-alias-label-dimmed: var(--dnt-orig-dsw-alias-label-dimmed); --dsw-alias-link: var(--dnt-orig-dsw-alias-link); }',
      '[data-phase="hero"][data-dnt-hero-ink="light"] { text-shadow: 0 0 1px rgba(0, 0, 0, 0.98), 0 1px 3px rgba(0, 0, 0, 0.9), 0 0 10px rgba(0, 0, 0, 0.75); }',
      '[data-phase="hero"][data-dnt-hero-ink="dark"] { text-shadow: 0 0 1px rgba(255, 255, 255, 0.98), 0 1px 3px rgba(255, 255, 255, 0.9), 0 0 10px rgba(255, 255, 255, 0.75); }',
      '[data-phase="hero"][data-dnt-hero-ink] [data-composer-card], [data-phase="hero"][data-dnt-hero-ink] [data-composer-card] * { text-shadow: none; }',
      '[data-phase="hero"][data-dnt-hero-ink] [data-dnt-home-row], [data-phase="hero"][data-dnt-hero-ink] [data-dnt-home-row] * { --dsw-alias-label-primary: var(--dnt-orig-dsw-alias-label-primary); --dsw-alias-label-primary-dimmed: var(--dnt-orig-dsw-alias-label-primary-dimmed); --dsw-alias-label-primary-bluish: var(--dnt-orig-dsw-alias-label-primary-bluish); --dsw-alias-label-secondary: var(--dnt-orig-dsw-alias-label-secondary); --dsw-alias-label-tertiary: var(--dnt-orig-dsw-alias-label-tertiary); --dsw-alias-label-caption: var(--dnt-orig-dsw-alias-label-caption); --dsw-alias-label-dimmed: var(--dnt-orig-dsw-alias-label-dimmed); --dsw-alias-link: var(--dnt-orig-dsw-alias-link); text-shadow: none !important; }',
      '[data-dnt-home-row="1"] { position: absolute !important; left: 0 !important; top: 0 !important; margin: 0 !important; padding: 0 !important; z-index: 3; max-width: 100%; white-space: nowrap; overflow: hidden; flex-wrap: nowrap; }',
      '[data-dnt-home-row="pending"] { visibility: hidden; }',
      '[data-phase="hero"][data-dnt-home-cleared="1"] [class*="_headline"], [data-phase="hero"][data-dnt-home-cleared="1"] [class*="_fishHitbox"], [data-phase="hero"][data-dnt-home-cleared="1"] [class*="_titleGroup"], [data-phase="hero"][data-dnt-home-cleared="1"] [class*="_previewBadge"] { display: none !important; }',
      '[data-phase="hero"][data-dnt-hero-ink="light"] .dnt-hero-mark { filter: drop-shadow(0 0 1px rgba(0, 0, 0, 0.95)) drop-shadow(0 0 4px rgba(0, 0, 0, 0.6)); }',
      '[data-phase="hero"][data-dnt-hero-ink="dark"] .dnt-hero-mark { filter: drop-shadow(0 0 1px rgba(255, 255, 255, 0.95)) drop-shadow(0 0 4px rgba(255, 255, 255, 0.6)); }',
      '.dnt-vendor-pane { display: flex; flex-direction: column; gap: 8px; min-width: 0; min-height: 0; width: 100%; padding: 2px 0 6px; overflow-y: auto; }',
      '[data-model-menu] .dnt-vendor-pane { min-width: 0; max-width: none; }',
      '[data-model-menu]:has(.dnt-vendor-pane) { width: min(420px, calc(100vw - 24px)); min-width: min(240px, calc(100vw - 24px)); max-width: calc(100vw - 24px); position-area: none; inset: auto auto anchor(top) anchor(left); margin: 0 0 8px 0; }',
      '.dnt-vendor { display: flex; flex-direction: column; gap: 2px; }',
      '.dnt-vendor-provider { display: flex; flex-direction: column; gap: 2px; }',
      '.dnt-vendor-provider-head { padding: 4px 7px 2px; color: var(--dsw-alias-label-tertiary); font-size: 11px; line-height: 16px; font-weight: 500; }',
      '.dnt-vendor-head { display: flex; align-items: center; gap: 6px; width: 100%; min-height: 28px; padding: 3px 7px 3px 16px; border: 0; border-radius: var(--dsw-radius-md); background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; line-height: 18px; font-weight: 500; text-align: left; cursor: pointer; }',
      '.dnt-vendor-head:hover, .dnt-vendor-head:focus-visible { background: var(--dsw-alias-interactive-bg-hover); outline: none; }',
      '.dnt-vendor-chevron { flex: none; display: inline-flex; align-items: center; justify-content: center; width: 12px; height: 12px; color: var(--dsw-alias-label-tertiary); transition: transform 140ms ease, color 120ms ease; }',
      '.dnt-vendor-head:hover .dnt-vendor-chevron, .dnt-vendor-head:focus-visible .dnt-vendor-chevron { color: var(--dsw-alias-label-secondary); }',
      '.dnt-vendor-head[aria-expanded="true"] .dnt-vendor-chevron { transform: rotate(90deg); }',
      '.dnt-vendor-title { flex: 0 1 auto; min-width: 0; white-space: normal; word-break: break-word; }',
      '.dnt-vendor-body { display: flex; flex-direction: column; gap: 2px; padding-left: 16px; max-height: 0; overflow: hidden; transition: max-height 180ms ease; }',
      '.dnt-vendor-body[data-open="true"] { max-height: 1200px; }',
      'body[data-dnt-motion="off"] .dnt-vendor-body { transition: none; }',
      '.dnt-vendor-count { flex: none; color: var(--dsw-alias-label-caption); font-weight: 400; }',
      '.dnt-vendor-current { flex: none; }',
      '.dnt-vendor-row { display: flex; align-items: center; gap: 6px; width: 100%; min-height: 34px; padding: 5px 7px; border: 0; border-radius: var(--dsw-radius-md); background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer; }',
      '.dnt-vendor-row:hover:not(:disabled), .dnt-vendor-row:focus-visible { background: var(--dsw-alias-interactive-bg-hover); outline: none; }',
      '.dnt-vendor-row[aria-checked="true"] { color: var(--dsw-alias-label-primary); }',
      '.dnt-vendor-row:disabled { color: var(--dsw-alias-label-dimmed); cursor: default; }',
      '.dnt-vendor-model { flex: 0 1 auto; min-width: 0; white-space: normal; word-break: break-word; font-size: 13px; line-height: 18px; }',
      '.dnt-vendor-check { flex: none; width: 16px; text-align: center; color: var(--dsw-alias-label-secondary); }',
      '.dnt-vendor-status { padding: 8px 7px; color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 18px; }',
      '.dnt-menu-cell { display: flex; align-items: center; gap: 6px; width: 100%; min-height: 34px; padding: 5px 7px; border: 0; border-radius: var(--dsw-radius-md); background: transparent; color: inherit; font: inherit; font-size: 13px; text-align: left; cursor: pointer; }',
      '.dnt-menu-cell:hover:not(:disabled), .dnt-menu-cell:focus-visible { background: var(--dsw-alias-interactive-bg-hover); outline: none; }',
      '.dnt-menu-cell:disabled { color: var(--dsw-alias-label-dimmed); cursor: default; }',
      '.dnt-menu-cell-label { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
      '.dnt-menu-cell-chevron { flex: none; color: var(--dsw-alias-label-tertiary); }',
      'body[data-dnt-headings="off"] [data-model-menu] [data-menu-group-heading] { display: none; }',
      '[data-phase="hero"] [class*="_previewBadge"] { display: none !important; }',
      '[data-phase="hero"][data-dnt-home-wall="1"] [class*="_headline"] { --dsw-alias-label-primary: #111827; --dsw-alias-label-primary-dimmed: #111827; --dsw-alias-label-primary-bluish: #374151; --dsw-alias-label-secondary: #374151; --dsw-alias-label-tertiary: #4b5563; --dsw-alias-label-caption: #6b7280; --dsw-alias-label-dimmed: rgba(0, 0, 0, 0.42); --dsw-alias-link: #1d4ed8; color: #111827; text-shadow: none !important; width: fit-content; max-width: 100%; align-self: center; box-sizing: border-box; background: rgba(255, 255, 255, 0.64); -webkit-backdrop-filter: blur(16px) saturate(1.35); backdrop-filter: blur(16px) saturate(1.35); border: 1px solid rgba(255, 255, 255, 0.55); border-radius: 16px; padding: 6px 18px; box-shadow: 0 2px 16px rgba(0, 0, 0, 0.12); }',
      '.dnt-panel-overlay { position: fixed; inset: 0; z-index: 2147483200; display: flex; align-items: center; justify-content: center; padding: 24px; background: rgba(0, 0, 0, 0.35); }',
      '.dnt-panel { box-sizing: border-box; display: flex; flex-direction: column; gap: 14px; width: min(520px, 100%); max-height: calc(100vh - 48px); overflow-y: auto; padding: 16px 18px; border: 1px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-panel); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); box-shadow: 0 16px 48px rgba(0, 0, 0, 0.28); }',
      '.dnt-panel-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; }',
      '.dnt-panel-title { font-size: 15px; font-weight: 600; }',
      '.dnt-panel-section { display: flex; flex-direction: column; gap: 8px; }',
      '.dnt-panel-label { font-size: 12px; color: var(--dsw-alias-label-secondary); }',
      '.dnt-panel-controls { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }',
      '.dnt-panel-source { font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }',
      '.dnt-panel-notice { font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); }',
    ].join('\n')

    const ZH = {
      'title': '主题',
      'brand.label': 'AI名称',
      'brand.nameLabel': '品牌名称',
      'brand.namePlaceholder': 'DeepSeek Harness',
      'brand.custom': '自定义图标',
      'model.label': '模型列表',
      'model.toggle': '显示 AI 品牌图标',
      'motion.toggle': '轻微过渡',
      'reset': '恢复默认',
      'brand.upload': '上传图片', 'brand.clear': '清除',
      'brand.uploadType': '只支持图片文件。',
      'brand.uploadSize': '图片超过 10 MB，请换一张更小的图。',
      'brand.uploadFail': '读取图片失败，请重试。',
      'brand.openFailed': '图片无法打开，请换一张支持格式的图片。',
      'brand.localName': '本地图片',
      'brand.set': '已设置图标',
      'names.deepseek': 'DeepSeek', 'names.kimi': 'Kimi', 'names.glm': '智谱清言', 'names.qwen': '千问', 'names.minimax': 'MiniMax', 'names.openai': 'ChatGPT', 'names.claude': 'Claude Code', 'names.gemini': 'Gemini', 'names.grok': 'Grok', 'names.generic': '通用 AI',
      'names.doubao': '豆包', 'names.hunyuan': '腾讯元宝', 'names.ernie': '文小言', 'names.llama': 'Meta Llama', 'names.mistral': 'Mistral AI', 'names.workbuddy': 'WorkBuddy', 'names.douyin': '抖音', 'names.taobao': '淘宝', 'names.pinduoduo': '拼多多', 'names.xiaohongshu': '小红书', 'names.meituan': '美团', 'names.weibo': '微博', 'names.xiaoai': '小爱同学',
      'vendor.toggle': '按厂商分组浏览',
      'headings.toggle': '显示供应商分组标题',
      'vendor.current': '当前',
      'vendor.entry': '按厂商浏览',
      'vendor.paneTitle': '按厂商浏览模型',
      'vendor.other': '其他',
      'vendor.loading': '正在加载模型目录…',
      'vendor.empty': '当前会话没有可选模型。',
      'vendor.failed': '切换模型失败',
      'search.placeholder': '搜索设置…', 'search.clear': '清除搜索',
      'section.reset': '恢复默认',
      'wallpaper.label': '首页壁纸',
      'wallpaper.upload': '上传壁纸',
      'wallpaper.uploadTooLarge': '壁纸超过 10 MB，请换一张更小的图。',
      'wallpaper.openFailed': '图片无法打开，请换一张支持格式的图片。',
      'wallpaper.set': '已设置壁纸',
      'wallpaper.localName': '本地图片',
      'wallpaper.clear': '清空',
      'homeEffect.label': '首页动效',
      'homeEffect.default': '默认',
      'homeEffect.rain': '代码雨',
      'homeText.label': '首页文字',
      'homeText.defaultText': '探索未至之境',
      'homeText.clear': '清空',
      'panel.title': '主题设置',
      'panel.close': '关闭',
      'panel.aiMark': '软件AI标志',
      'panel.aiCustom': '软件AI标志自定义',
      'panel.modelConfig': '模型列表配置',
      'panel.vendorGroup': '增加厂商分组浏览',
      'panel.wallpaper': '首页壁纸',
      'panel.slogan': '首页宣传语',
      'panel.dailyPoem': '每日诗词',
    }
    const EN = {
      'title': 'Theme',
      'brand.label': 'AI name',
      'brand.nameLabel': 'Brand name',
      'brand.namePlaceholder': 'DeepSeek Harness',
      'brand.custom': 'Custom icon',
      'model.label': 'Model list',
      'model.toggle': 'Show AI brand icons',
      'motion.toggle': 'Subtle transitions',
      'reset': 'Reset',
      'brand.upload': 'Upload image', 'brand.clear': 'Clear',
      'brand.uploadType': 'Only image files are supported.',
      'brand.uploadSize': 'The image is larger than 10 MB; pick a smaller one.',
      'brand.uploadFail': 'Failed to read the image; please retry.',
      'brand.openFailed': 'Could not open that image; try another format.',
      'brand.localName': 'Local image',
      'brand.set': 'Icon set',
      'names.deepseek': 'DeepSeek', 'names.kimi': 'Kimi', 'names.glm': 'GLM', 'names.qwen': 'Qwen', 'names.minimax': 'MiniMax', 'names.openai': 'ChatGPT', 'names.claude': 'Claude Code', 'names.gemini': 'Gemini', 'names.grok': 'Grok', 'names.generic': 'Generic AI',
      'names.doubao': 'Doubao', 'names.hunyuan': 'Tencent Yuanbao', 'names.ernie': 'Wenxiaoyan', 'names.llama': 'Meta Llama', 'names.mistral': 'Mistral AI', 'names.workbuddy': 'WorkBuddy', 'names.douyin': 'Douyin', 'names.taobao': 'Taobao', 'names.pinduoduo': 'Pinduoduo', 'names.xiaohongshu': 'Xiaohongshu', 'names.meituan': 'Meituan', 'names.weibo': 'Weibo', 'names.xiaoai': 'XiaoAi',
      'vendor.toggle': 'Browse by vendor',
      'headings.toggle': 'Show provider headings',
      'vendor.current': 'Current',
      'vendor.entry': 'Browse by vendor',
      'vendor.paneTitle': 'Browse models by vendor',
      'vendor.other': 'Other',
      'vendor.loading': 'Loading the model catalog…',
      'vendor.empty': 'No selectable models for this session.',
      'vendor.failed': 'Failed to switch the model',
      'search.placeholder': 'Search settings…', 'search.clear': 'Clear search',
      'section.reset': 'Restore defaults',
      'wallpaper.label': 'Home wallpaper',
      'wallpaper.upload': 'Upload wallpaper',
      'wallpaper.uploadTooLarge': 'Wallpaper is larger than 10 MB; pick a smaller image.',
      'wallpaper.openFailed': 'Could not open that image; try another format.',
      'wallpaper.set': 'Wallpaper set',
      'wallpaper.localName': 'Local image',
      'wallpaper.clear': 'Clear',
      'homeEffect.label': 'Home effect',
      'homeEffect.default': 'Default',
      'homeEffect.rain': 'Code rain',
      'homeText.label': 'Home text',
      'homeText.defaultText': 'Into the Unknown',
      'homeText.clear': 'Clear',
      'panel.title': 'Theme settings',
      'panel.close': 'Close',
      'panel.aiMark': 'AI logo',
      'panel.aiCustom': 'Customize AI logo',
      'panel.modelConfig': 'Model list',
      'panel.vendorGroup': 'Add vendor grouping',
      'panel.wallpaper': 'Home wallpaper',
      'panel.slogan': 'Home slogan',
      'panel.dailyPoem': 'Daily poem',
    }

    function makeTranslator(t) {
      return function tr(key) {
        if (typeof t === 'function') {
          try { const v = t(key); if (typeof v === 'string' && v && v !== key) return v } catch (e) { /* use fallback */ }
        }
        const zh = typeof navigator !== 'undefined' && String(navigator.language || '').toLowerCase().startsWith('zh')
        return (zh ? ZH : EN)[key] || ZH[key] || key
      }
    }


      let state = Object.assign({}, DEFAULT_STATE, { iconOverrides: {}, iconNames: {} })
      const listeners = new Set()
      function loadState() {
        try {
          const raw = localStorage.getItem(STORAGE_KEY)
          if (!raw) return
          const saved = JSON.parse(raw)
          if (!saved || typeof saved !== 'object') return
          state = Object.assign({}, DEFAULT_STATE, {
            brandIcon: ICON_META[saved.brandIcon] ? saved.brandIcon : DEFAULT_STATE.brandIcon,
            brandName: typeof saved.brandName === 'string' ? saved.brandName.slice(0, 32) : DEFAULT_STATE.brandName,
            iconOverrides: (saved.iconOverrides && typeof saved.iconOverrides === 'object') ? saved.iconOverrides : {},
            iconNames: (saved.iconNames && typeof saved.iconNames === 'object') ? saved.iconNames : {},
            modelIcons: saved.modelIcons !== false,
            vendorGroup: saved.vendorGroup === true,
            homeText: typeof saved.homeText === 'string' ? saved.homeText.slice(0, 120) : null,
            dailyPoem: saved.dailyPoem === true,
            wallpaper: /^(data:image\/|https?:\/\/)/i.test(String(saved.wallpaper || '')) ? saved.wallpaper : '',
            wallpaperName: typeof saved.wallpaperName === 'string' ? saved.wallpaperName.slice(0, 200) : '',
            wallpaperTone: typeof saved.wallpaperTone === 'number' && saved.wallpaperTone >= 0 && saved.wallpaperTone <= 1 ? saved.wallpaperTone : null,
            notice: '',
          })
          if (!state.wallpaper) { state.wallpaperName = ''; state.wallpaperTone = null }
          if (state.dailyPoem && state.homeText !== poemForDate(new Date())) state.homeText = poemForDate(new Date())
        } catch (e) { /* ignore corrupt storage */ }
      }
      function saveState() {
        try {
          const rest = Object.assign({}, state)
          delete rest.notice
          localStorage.setItem(STORAGE_KEY, JSON.stringify(rest))
        } catch (e) { /* ignore */ }
      }
      const store = {
        getSnapshot: () => state,
        subscribe: (fn) => { listeners.add(fn); return () => { listeners.delete(fn) } },
        setState: (patch) => {
          state = Object.assign({}, state, patch)
          saveState()
          for (const fn of [...listeners]) { try { fn() } catch (e) { /* ignore */ } }
        },
        reload: () => {
          loadState()
          for (const fn of [...listeners]) { try { fn() } catch (e) { /* ignore */ } }
        },
      }
      function useDntStore() {
        if (typeof React.useSyncExternalStore === 'function') return React.useSyncExternalStore(store.subscribe, store.getSnapshot)
        const [snap, setSnap] = React.useState(store.getSnapshot)
        React.useEffect(() => store.subscribe(() => setSnap(store.getSnapshot())), [])
        return snap
      }
    const IMAGE_MAX_BYTES = 10 * 1024 * 1024
    const IMAGE_EXT_RE = /\.(png|jpe?g|webp|gif|bmp|avif|svg)$/i
    function readFileAsDataUrl(file) {
      return new Promise((resolve) => {
        try {
          if (typeof FileReader === 'undefined') { resolve(''); return }
          const reader = new FileReader()
          reader.onload = () => resolve(String(reader.result || ''))
          reader.onerror = () => resolve('')
          reader.readAsDataURL(file)
        } catch (e) { resolve('') }
      })
    }
    function loadImageElement(src) {
      return new Promise((resolve) => {
        try {
          if (typeof Image === 'undefined') { resolve(null); return }
          const img = new Image()
          let settled = false
          const finish = (value) => { if (settled) return; settled = true; resolve(value) }
          img.onload = () => finish(img)
          img.onerror = () => finish(null)
          img.src = src
        } catch (e) { resolve(null) }
      })
    }
    function computeImageTone(img) {
      try {
        if (!img || typeof document === 'undefined' || typeof document.createElement !== 'function') return null
        const canvas = document.createElement('canvas')
        if (!canvas || typeof canvas.getContext !== 'function') return null
        canvas.width = 32
        canvas.height = 32
        const ctx = canvas.getContext('2d')
        if (!ctx || typeof ctx.drawImage !== 'function' || typeof ctx.getImageData !== 'function') return null
        ctx.drawImage(img, 0, 0, 32, 32)
        const data = ctx.getImageData(0, 0, 32, 32).data
        const lin = (v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4) }
        let total = 0
        let weightSum = 0
        const width = 32
        for (let i = 0; i < data.length; i += 4) {
          if (data[i + 3] < 128) continue
          const px = (i / 4) % width
          const py = Math.floor(i / 4 / width)
          const dx = (px - 15.5) / 16
          const dy = (py - 15.5) / 16
          const weight = 0.35 + 0.65 * Math.max(0, 1 - (dx * dx + dy * dy))
          total += (0.2126 * lin(data[i]) + 0.7152 * lin(data[i + 1]) + 0.0722 * lin(data[i + 2])) * weight
          weightSum += weight
        }
        return weightSum ? total / weightSum : null
      } catch (e) { return null }
    }
    function prepareImageDataUrl(dataUrl, options) {
      const opts = options || {}
      const attempts = Array.isArray(opts.attempts) && opts.attempts.length ? opts.attempts : [[1920, 0.86], [1600, 0.8], [1280, 0.74], [1024, 0.68]]
      const maxChars = Number(opts.maxChars) || 1000000
      return new Promise((resolve) => {
        try {
          if (!dataUrl) { resolve({ dataUrl: '', tone: null }); return }
          if (typeof Image === 'undefined' || typeof document === 'undefined' || typeof document.createElement !== 'function') { resolve({ dataUrl, tone: null }); return }
          loadImageElement(dataUrl).then((img) => {
            if (!img) { resolve({ dataUrl: '', tone: null }); return }
            const tone = computeImageTone(img)
            try {
              if (typeof opts.keep === 'function' && opts.keep(dataUrl, img)) { resolve({ dataUrl, tone }); return }
              const w0 = Number(img.naturalWidth || img.width) || 0
              const h0 = Number(img.naturalHeight || img.height) || 0
              if (!w0 || !h0) { resolve({ dataUrl, tone }); return }
              const canvas = document.createElement('canvas')
              if (!canvas || typeof canvas.getContext !== 'function') { resolve({ dataUrl, tone }); return }
              const ctx = canvas.getContext('2d')
              if (!ctx) { resolve({ dataUrl, tone }); return }
              let best = dataUrl
              for (const [maxDim, quality] of attempts) {
                const scale = Math.min(1, maxDim / Math.max(w0, h0))
                const w = Math.max(1, Math.round(w0 * scale))
                const h = Math.max(1, Math.round(h0 * scale))
                canvas.width = w
                canvas.height = h
                if (typeof ctx.clearRect === 'function') ctx.clearRect(0, 0, w, h)
                ctx.drawImage(img, 0, 0, w, h)
                let out = ''
                try { if (typeof canvas.toDataURL === 'function') out = canvas.toDataURL('image/webp', quality) } catch (e) { out = '' }
                if (!out || !/^data:image\//i.test(out)) {
                  try { if (typeof canvas.toDataURL === 'function') out = canvas.toDataURL('image/jpeg', quality) } catch (e) { out = '' }
                }
                if (out) {
                  if (out.length < best.length) best = out
                  if (best.length <= maxChars) break
                }
              }
              resolve({ dataUrl: best || dataUrl, tone })
            } catch (e) { resolve({ dataUrl, tone }) }
          })
        } catch (e) { resolve({ dataUrl, tone: null }) }
      })
    }
    function prepareWallpaperDataUrl(dataUrl) { return prepareImageDataUrl(dataUrl) }
    function prepareIconDataUrl(dataUrl) {
      return prepareImageDataUrl(dataUrl, {
        attempts: [[256, 0.92], [192, 0.86], [128, 0.8], [96, 0.72]],
        maxChars: 400000,
        keep: (src) => /^data:image\/svg\+xml/i.test(src) && src.length <= 400000,
      })
    }

    function renderGlyph(options) {
      const name = options.name
      const size = options.size || 18
      const plate = Boolean(options.plate)
      const key = ICON_META[name] ? name : 'generic'
      const meta = ICON_META[key]
      const snap = store.getSnapshot()
      const rawCustom = options.custom !== undefined ? options.custom : (snap.iconOverrides && snap.iconOverrides[key]) || ''
      const customSrc = toImageSrc(rawCustom)
      const baseCls = 'dnt-icon' + (plate ? ' dnt-icon-plate' : '')
      const boxStyle = { width: size + 'px', height: size + 'px', '--dnt-brand-color': meta.color || 'currentColor' }
      const innerSize = plate ? Math.max(10, size - 4) : size
      const onImgError = (e) => { const img = e && e.currentTarget; if (img && img.src !== GENERIC_IMG) img.src = GENERIC_IMG }
      if (customSrc) {
        return h('span', { className: baseCls + ' dnt-icon-img', style: boxStyle, 'aria-hidden': 'true', 'data-dnt-icon': key },
          h('img', { src: customSrc, width: innerSize, height: innerSize, alt: '', draggable: false, onError: onImgError }))
      }
      if (meta.mode === 'img') {
        if (!meta._src) meta._src = meta.src || ('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(meta.svg))
        return h('span', { className: baseCls + ' dnt-icon-img', style: boxStyle, 'aria-hidden': 'true', 'data-dnt-icon': key },
          h('img', { src: meta._src, width: innerSize, height: innerSize, alt: '', draggable: false, onError: onImgError }))
      }
      return h('span', { className: baseCls, style: boxStyle, 'aria-hidden': 'true', 'data-dnt-icon': key },
        h('svg', { width: innerSize, height: innerSize, viewBox: meta.viewBox || '0 0 24 24', fill: 'currentColor', dangerouslySetInnerHTML: { __html: meta.inner } }))
    }

    function BrandMark(props) {
      const snap = useDntStore()
      const size = (props && props.size) || 24
      return h('span', { className: 'dnt-brand-mark' }, renderGlyph({ name: snap.brandIcon, size }))
    }
    function BrandName() {
      const snap = useDntStore()
      return h('span', { className: 'dnt-brand-name' }, snap.brandName || 'DeepSeek Harness')
    }

      function isHomeTextCleared(snap) {
        return Boolean(snap) && typeof snap.homeText === 'string' && snap.homeText.trim() === ''
      }
      function HeroMark(props) {
        const snap = useDntStore()
        if (isHomeTextCleared(snap)) return null
        const size = (props && props.size) || 34
        return h('span', { className: 'dnt-hero-mark' }, renderGlyph({ name: snap.brandIcon, size }))
      }
      function HomeHeadline(props) {
        const snap = useDntStore()
        if (snap.homeText === null || snap.homeText === undefined) return props && props.children !== undefined ? props.children : null
        const text = String(snap.homeText).trim()
        if (!text) return null
        return h('span', { 'data-dnt-home-text': '1' }, text)
      }
    function ModelLabel(props) {
      const snap = useDntStore()
      const provider = (props && props.provider) || {}
      const model = (props && props.model) || {}
      const placement = (props && props.placement) || 'option'
      const iconKey = resolveModelIcon(provider, model)
      const badge = model.badge
      const badgeText = badge ? pickBadgeText(badge.text) : ''
      const icon = snap.modelIcons ? renderGlyph({ name: iconKey, size: 16, plate: true }) : null
      const nameEl = h('span', { className: 'dnt-model-name' }, model.name || model.id || '')
      const badgeEl = badgeText ? h('span', { className: 'dnt-tag dnt-tag-' + (badge.tone || 'neutral') }, badgeText) : null
      return h('span', { className: 'dnt-model-label' }, icon, placement === 'trigger' ? badgeEl : null, nameEl, placement === 'trigger' ? null : badgeEl)
    }


    const VENDOR_PANE_KEY = 'dsh-menu-theme-vendor'
    const EMPTY_DIRECTORY = { current: null, groups: [], failures: [], status: 'idle', pending: null, error: null }
    const NOOP_DIRECTORY = { subscribe: () => () => {}, getSnapshot: () => EMPTY_DIRECTORY }

    function useDirectory(directory) {
      const dir = directory && typeof directory.subscribe === 'function' && typeof directory.getSnapshot === 'function' ? directory : NOOP_DIRECTORY
      if (typeof React.useSyncExternalStore === 'function') return React.useSyncExternalStore((fn) => dir.subscribe(fn), () => dir.getSnapshot())
      const [snap, setSnap] = React.useState(dir.getSnapshot())
      React.useEffect(() => dir.subscribe(() => setSnap(dir.getSnapshot())), [dir])
      return snap
    }

    function vendorTree(groups) {
      const out = []
      for (const group of Array.isArray(groups) ? groups : []) {
        const models = Array.isArray(group && group.models) ? group.models : []
        if (models.length === 0) continue
        const order = []
        const map = new Map()
        for (const model of models) {
          const key = resolveModelIcon(group, model)
          let bucket = map.get(key)
          if (!bucket) { bucket = { key, models: [] }; map.set(key, bucket); order.push(bucket) }
          bucket.models.push(model)
        }
        order.sort((a, b) => (a.key === 'generic' ? 1 : 0) - (b.key === 'generic' ? 1 : 0))
        out.push({ provider: group, vendors: order })
      }
      return out
    }

    function VendorEntry(props) {
      const snap = useDntStore()
      const t = makeTranslator(props && props.t)
      const openPane = props && props.openPane
      if (!snap.vendorGroup || typeof openPane !== 'function') return null
      return h('button', {
        type: 'button', role: 'menuitem', className: 'dnt-menu-cell', 'data-model-menu-pane': VENDOR_PANE_KEY,
        disabled: Boolean(props.locked),
        onClick: () => openPane({ key: VENDOR_PANE_KEY, title: t('vendor.paneTitle') }),
      },
        h('span', { className: 'dnt-menu-cell-label' }, t('vendor.entry')),
        h('span', { className: 'dnt-menu-cell-chevron', 'aria-hidden': 'true' }, '›'))
    }

    function VendorPane(props) {
      const snap = useDntStore()
      const t = makeTranslator(props && props.t)
      const directory = props && props.directory
      const state = useDirectory(directory) || EMPTY_DIRECTORY
      React.useEffect(() => {
        if (!props || typeof props.load !== 'function') return
        if (!state.groups || state.groups.length === 0) props.load()
      }, [])
      let groups = state.groups
      if (props && typeof props.pickerGroups === 'function') {
        try { groups = props.pickerGroups(state.groups) } catch (e) { groups = state.groups }
      }
      const tree = vendorTree(groups)
      const [opened, setOpened] = React.useState([])
      const isOpen = (key) => opened.indexOf(key) >= 0
      const toggle = (key) => {
        setOpened((list) => (list.indexOf(key) < 0 ? list.concat([key]) : list.filter((k) => k !== key)))
      }
      const report = (message) => { if (props && typeof props.reportFailure === 'function') props.reportFailure(message) }
      const choose = (providerId, model) => {
        const current = state.current
        const same = Boolean(current && current.provider === providerId && current.model === model.id)
        if (same) { if (props && typeof props.dismiss === 'function') props.dismiss(); return }
        if (!props || typeof props.select !== 'function') return
        const effort = model.reasoning && model.reasoning.defaultEffort
        const selection = Object.assign({ provider: providerId, model: model.id }, effort === undefined ? {} : { reasoningEffort: effort })
        let pending
        try { pending = props.select(selection) } catch (e) { report(String((e && e.message) || e)); return }
        Promise.resolve(pending).then((result) => {
          if (result && result.ok === false) {
            const err = result.error || {}
            report((err.code ? err.code + ': ' : '') + (err.message || t('vendor.failed')))
            return
          }
          if (props && typeof props.dismiss === 'function') props.dismiss()
        }, (e) => { report(String((e && e.message) || e)) })
      }
      if (tree.length === 0) {
        const text = state.status === 'loading' ? t('vendor.loading') : (state.error || t('vendor.empty'))
        return h('div', { className: 'dnt-vendor-status' }, text)
      }
      const current = state.current
      let focusKey = null
      let firstOpenKey = null
      for (const node of tree) {
        for (const vendor of node.vendors) {
          const key = node.provider.id + '/' + vendor.key
          if (!isOpen(key)) continue
          if (firstOpenKey === null) firstOpenKey = key
          if (current && vendor.models.some((model) => current.provider === node.provider.id && current.model === model.id)) { focusKey = key; break }
        }
        if (focusKey !== null) break
      }
      const focusVendorKey = focusKey !== null ? focusKey : firstOpenKey
      let focused = false
      return h('div', { className: 'dnt-vendor-pane' },
        tree.map((node) => {
          const providerName = node.provider.name || node.provider.id
          return h('section', { key: node.provider.id, className: 'dnt-vendor-provider', role: 'group', 'aria-label': providerName },
            h('div', { className: 'dnt-vendor-provider-head' }, providerName),
            node.vendors.map((vendor) => {
              const key = node.provider.id + '/' + vendor.key
              const open = isOpen(key)
              const name = vendor.key === 'generic' ? t('vendor.other') : t('names.' + vendor.key)
              const autoHead = !focused && focusVendorKey === null
              if (autoHead) focused = true
              const focusVendor = focusVendorKey === key && focusKey === null
              const hasCurrent = Boolean(current && vendor.models.some((model) => current.provider === node.provider.id && current.model === model.id))
              return h('section', { key, className: 'dnt-vendor', role: 'group', 'aria-label': name },
                h('button', { type: 'button', role: 'menuitem', className: 'dnt-vendor-head', 'aria-expanded': open, 'aria-controls': 'dnt-vendor-body-' + key.replace(/[^a-z0-9_-]/gi, '-'), 'data-vendor': vendor.key, 'data-vendor-key': key, 'data-current': hasCurrent, autoFocus: autoHead, onClick: () => toggle(key) },
                  h('span', { className: 'dnt-vendor-chevron', 'aria-hidden': 'true' },
                    h('svg', { width: 12, height: 12, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round', focusable: 'false' },
                      h('path', { d: 'M6.2 3.6 10.6 8 6.2 12.4' }))),
                  renderGlyph({ name: vendor.key, size: 14 }),
                  h('span', { className: 'dnt-vendor-title' }, name),
                  hasCurrent ? h('span', { className: 'dnt-tag dnt-tag-info dnt-vendor-current' }, t('vendor.current')) : null,                  h('span', { className: 'dnt-vendor-count' }, String(vendor.models.length))),
                h('div', { id: 'dnt-vendor-body-' + key.replace(/[^a-z0-9_-]/gi, '-'), className: 'dnt-vendor-body', 'data-open': open ? 'true' : 'false', 'aria-hidden': open ? 'false' : 'true' }, vendor.models.map((model) => {
                  const selected = Boolean(current && current.provider === node.provider.id && current.model === model.id)
                  const auto = open && !focused && (selected || focusVendor)
                  if (auto) focused = true
                  const badge = model.badge
                  const badgeText = badge ? pickBadgeText(badge.text) : ''
                  return h('button', {
                    key: model.id, type: 'button', role: 'menuitemradio', 'aria-checked': selected,
                    className: 'dnt-vendor-row', disabled: Boolean(props && props.locked), autoFocus: auto, title: model.name || model.id,
                    'data-provider-id': node.provider.id, 'data-model-id': model.id, 'data-visible': open ? 'true' : 'false',
                    onClick: () => choose(node.provider.id, model),
                  },
                    h('span', { className: 'dnt-vendor-model' }, model.name || model.id),
                    badgeText ? h('span', { className: 'dnt-tag dnt-tag-' + (badge.tone || 'neutral') }, badgeText) : null,
                    h('span', { className: 'dnt-vendor-check', 'aria-hidden': 'true' }, selected ? '✓' : ''))
                }))
              )
            })
          )
        })
      )
    }


    function ThemePanel(props) {
      const snap = useDntStore()
      const t = makeTranslator(props && props.t)
      const panelBrands = ['deepseek', 'workbuddy', 'gemini', 'openai', 'claude', 'douyin']
      const close = () => { if (props && typeof props.onClose === 'function') props.onClose() }
      const pickDailyPoem = () => {
        store.setState({ homeText: poemForDate(new Date()), dailyPoem: true, notice: '' })
      }
      React.useEffect(() => {
        if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') return undefined
        const onKey = (e) => { if (e && e.key === 'Escape') close() }
        document.addEventListener('keydown', onKey)
        return () => { try { document.removeEventListener('keydown', onKey) } catch (e) { /* ignore */ } }
      }, [])
      const override = (snap.iconOverrides && snap.iconOverrides[snap.brandIcon]) || ''
      const overrideName = (snap.iconNames && snap.iconNames[snap.brandIcon]) || ''
      const setOverride = (value, name) => {
        const latest = store.getSnapshot()
        const next = Object.assign({}, latest.iconOverrides || {})
        const names = Object.assign({}, latest.iconNames || {})
        if (value) {
          next[latest.brandIcon] = value
          if (name) names[latest.brandIcon] = String(name).slice(0, 200)
        } else {
          delete next[latest.brandIcon]
          delete names[latest.brandIcon]
        }
        store.setState({ iconOverrides: next, iconNames: names })
      }
      const applyIconFile = (file) => {
        if (!file) return
        const typeOk = /^image\//i.test(String(file.type || '')) || IMAGE_EXT_RE.test(String(file.name || ''))
        if (!typeOk) { store.setState({ notice: t('brand.uploadType') }); return }
        if (Number(file.size) > IMAGE_MAX_BYTES) { store.setState({ notice: t('brand.uploadSize') }); return }
        readFileAsDataUrl(file).then((dataUrl) => {
          if (!dataUrl) { store.setState({ notice: t('brand.uploadFail') }); return }
          prepareIconDataUrl(dataUrl).then((prepared) => {
            if (!prepared || !prepared.dataUrl) { store.setState({ notice: t('brand.openFailed') }); return }
            const sourcePath = (typeof file.path === 'string' && file.path) ? file.path : (file.name || t('brand.localName'))
            setOverride(prepared.dataUrl, sourcePath)
            store.setState({ notice: '' })
          })
        })
      }
      const applyWallpaperFile = (file) => {
        if (!file) return
        const typeOk = /^image\//i.test(String(file.type || '')) || IMAGE_EXT_RE.test(String(file.name || ''))
        if (!typeOk) { store.setState({ notice: t('brand.uploadType') }); return }
        if (Number(file.size) > IMAGE_MAX_BYTES) { store.setState({ notice: t('wallpaper.uploadTooLarge') }); return }
        readFileAsDataUrl(file).then((dataUrl) => {
          if (!dataUrl) { store.setState({ notice: t('brand.uploadFail') }); return }
          prepareWallpaperDataUrl(dataUrl).then((prepared) => {
            if (!prepared || !prepared.dataUrl) { store.setState({ notice: t('wallpaper.openFailed') }); return }
            const sourcePath = (typeof file.path === 'string' && file.path) ? file.path : (file.name || t('wallpaper.localName'))
            store.setState({ wallpaper: prepared.dataUrl, wallpaperName: String(sourcePath).slice(0, 200), wallpaperTone: typeof prepared.tone === 'number' ? prepared.tone : null, notice: '' })
          })
        })
      }
      const resetBrand = () => {
        const latest = store.getSnapshot()
        const next = Object.assign({}, latest.iconOverrides || {})
        const names = Object.assign({}, latest.iconNames || {})
        delete next[latest.brandIcon]
        delete names[latest.brandIcon]
        store.setState({ iconOverrides: next, iconNames: names, brandName: BRAND_NAMES[latest.brandIcon] || DEFAULT_STATE.brandName, notice: '' })
      }
      return h('div', { className: 'dnt-panel-overlay', 'data-theme-panel': '1', onClick: (e) => { if (e && e.target === e.currentTarget) close() } },
        h('div', { className: 'dnt-panel', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('panel.title') },
          h('div', { className: 'dnt-panel-head' },
            h('div', { className: 'dnt-panel-title' }, t('panel.title')),
            h('button', { type: 'button', className: 'dnt-link', 'data-panel-close': '1', onClick: close }, t('panel.close'))),
          h('div', { className: 'dnt-panel-section', 'data-panel-section': 'ai-mark' },
            h('div', { className: 'dnt-panel-label' }, t('panel.aiMark')),
            h('div', { className: 'dnt-chips' }, panelBrands.map((id) => h('button', {
              key: 'panel-brand-' + id, type: 'button', className: 'dnt-chip', 'aria-pressed': snap.brandIcon === id, 'data-panel-brand': id,
              onClick: () => store.setState({ brandIcon: id, brandName: BRAND_NAMES[id] || id }),
            }, renderGlyph({ name: id, size: 14 }), h('span', null, t('names.' + id)))))),
          h('div', { className: 'dnt-panel-section', 'data-panel-section': 'ai-custom' },
            h('div', { className: 'dnt-panel-label' }, t('panel.aiCustom')),
            h('div', { className: 'dnt-panel-controls' },
              h('label', { className: 'dnt-btn' }, t('brand.upload'), h('input', { className: 'dnt-file', type: 'file', accept: 'image/*', 'aria-label': t('brand.upload'), 'data-panel-brand-upload': '1', onChange: (e) => { const file = e && e.target && e.target.files && e.target.files[0]; if (e && e.target) { try { e.target.value = '' } catch (err) { /* ignore */ } } if (file) applyIconFile(file) } })),
              h('input', { className: 'dnt-input dnt-grow', type: 'text', value: snap.brandName, placeholder: BRAND_NAMES[snap.brandIcon] || DEFAULT_STATE.brandName, 'aria-label': t('brand.nameLabel'), maxLength: 32, spellCheck: false, 'data-panel-brand-name': '1', onChange: (e) => store.setState({ brandName: e.target.value }) }),
              h('button', { type: 'button', className: 'dnt-link', 'data-panel-brand-reset': '1', onClick: resetBrand }, t('section.reset'))),
            override ? h('div', { className: 'dnt-panel-source', 'data-panel-brand-source': '1' }, overrideName || t('brand.set')) : null),
          h('div', { className: 'dnt-panel-section', 'data-panel-section': 'model' },
            h('div', { className: 'dnt-panel-label' }, t('panel.modelConfig')),
            h('div', { className: 'dnt-chips' },
              h('button', { type: 'button', className: 'dnt-switch', role: 'switch', 'aria-checked': snap.modelIcons, 'data-panel-switch': 'modelIcons', onClick: () => store.setState({ modelIcons: !snap.modelIcons }) }, h('span', { className: 'dnt-switch-track' }), h('span', null, t('model.toggle'))),
              h('button', { type: 'button', className: 'dnt-switch', role: 'switch', 'aria-checked': snap.vendorGroup, 'data-panel-switch': 'vendorGroup', onClick: () => store.setState({ vendorGroup: !snap.vendorGroup }) }, h('span', { className: 'dnt-switch-track' }), h('span', null, t('panel.vendorGroup'))))),
          h('div', { className: 'dnt-panel-section', 'data-panel-section': 'wallpaper' },
            h('div', { className: 'dnt-panel-label' }, t('panel.wallpaper')),
            h('div', { className: 'dnt-panel-controls' },
              h('label', { className: 'dnt-btn' }, t('wallpaper.upload'), h('input', { className: 'dnt-file', type: 'file', accept: 'image/*', 'aria-label': t('wallpaper.upload'), 'data-panel-wallpaper-upload': '1', onChange: (e) => { const file = e && e.target && e.target.files && e.target.files[0]; if (e && e.target) { try { e.target.value = '' } catch (err) { /* ignore */ } } if (file) applyWallpaperFile(file) } })),
              h('button', { type: 'button', className: 'dnt-btn', 'data-panel-wallpaper-clear': '1', onClick: () => store.setState({ wallpaper: '', wallpaperName: '', wallpaperTone: null, notice: '' }) }, t('wallpaper.clear'))),
            snap.wallpaper ? h('div', { className: 'dnt-panel-source', 'data-panel-wallpaper-name': '1' }, snap.wallpaperName || t('wallpaper.set')) : null),
          h('div', { className: 'dnt-panel-section', 'data-panel-section': 'slogan' },
            h('div', { className: 'dnt-panel-label' }, t('panel.slogan')),
            h('div', { className: 'dnt-panel-controls' },
              h('input', { className: 'dnt-input dnt-grow', type: 'text', value: snap.homeText === null || snap.homeText === undefined ? t('homeText.defaultText') : snap.homeText, placeholder: t('homeText.defaultText'), 'aria-label': t('panel.slogan'), maxLength: 120, spellCheck: false, 'data-panel-slogan': '1', onChange: (e) => store.setState({ homeText: e.target.value, dailyPoem: false }) }),
              h('button', { type: 'button', className: 'dnt-link', 'data-panel-slogan-reset': '1', onClick: () => store.setState({ homeText: null, dailyPoem: false, notice: '' }) }, t('section.reset')),
              h('button', { type: 'button', className: 'dnt-link', 'data-panel-slogan-clear': '1', onClick: () => store.setState({ homeText: '', dailyPoem: false, notice: '' }) }, t('homeText.clear')),
              h('button', { type: 'button', className: 'dnt-link', 'data-panel-slogan-daily-poem': '1', onClick: pickDailyPoem }, t('panel.dailyPoem')))),
          snap.notice ? h('div', { className: 'dnt-panel-notice', 'data-panel-notice': '1' }, snap.notice) : null))
    }


      function apply(ctx) {
        loadState()
        const HERO_TEXT_LIGHT = {
          '--dsw-alias-label-primary': '#ffffff',
          '--dsw-alias-label-primary-dimmed': '#ffffff',
          '--dsw-alias-label-primary-bluish': '#ffffff',
          '--dsw-alias-label-secondary': 'rgba(255, 255, 255, 0.96)',
          '--dsw-alias-label-tertiary': 'rgba(255, 255, 255, 0.9)',
          '--dsw-alias-label-caption': 'rgba(255, 255, 255, 0.82)',
          '--dsw-alias-label-dimmed': 'rgba(255, 255, 255, 0.48)',
          '--dsw-alias-link': '#a5d8ff',
        }
        const HERO_TEXT_DARK = {
          '--dsw-alias-label-primary': '#000000',
          '--dsw-alias-label-primary-dimmed': '#000000',
          '--dsw-alias-label-primary-bluish': '#000000',
          '--dsw-alias-label-secondary': 'rgba(0, 0, 0, 0.95)',
          '--dsw-alias-label-tertiary': 'rgba(0, 0, 0, 0.88)',
          '--dsw-alias-label-caption': 'rgba(0, 0, 0, 0.8)',
          '--dsw-alias-label-dimmed': 'rgba(0, 0, 0, 0.46)',
          '--dsw-alias-link': '#1d4ed8',
        }
        const HERO_TEXT_TOKENS = Object.keys(HERO_TEXT_LIGHT)
        let heroTextHost = null
        let tonePending = ''
        let homeHost = null
        let homeBg = null
        const findHero = () => {
          try { return (typeof document !== 'undefined' && typeof document.querySelector === 'function') ? document.querySelector('[data-phase="hero"]') : null } catch (e) { return null }
        }
        const clearHeroText = (host) => {
          const target = host || heroTextHost
          if (target && target.style && typeof target.style.removeProperty === 'function') {
            for (const tok of HERO_TEXT_TOKENS) { try { target.style.removeProperty(tok) } catch (e) { /* ignore */ } }
            try { if (typeof target.removeAttribute === 'function') target.removeAttribute('data-dnt-hero-ink') } catch (e) { /* ignore */ }
          }
          if (typeof document !== 'undefined' && document.body && document.body.style && typeof document.body.style.removeProperty === 'function') {
            for (const tok of HERO_TEXT_TOKENS) { try { document.body.style.removeProperty('--dnt-orig-' + tok.slice(2)) } catch (e) { /* ignore */ } }
          }
          heroTextHost = null
        }
        const applyHeroText = (hero, tone) => {
          if (!hero || !hero.style || typeof hero.style.setProperty !== 'function') return
          if (heroTextHost && heroTextHost !== hero) clearHeroText(heroTextHost)
          const lightText = typeof tone === 'number' && tone < 0.179
          const map = lightText ? HERO_TEXT_LIGHT : HERO_TEXT_DARK
          let cs = null
          try { cs = typeof getComputedStyle === 'function' ? getComputedStyle(document.body) : null } catch (e) { cs = null }
          for (const tok of HERO_TEXT_TOKENS) {
            try { hero.style.setProperty(tok, map[tok]) } catch (e) { /* ignore */ }
            if (cs && document.body && document.body.style && typeof document.body.style.setProperty === 'function') {
              let orig = ''
              try { orig = String(cs.getPropertyValue(tok) || '').trim() } catch (e) { orig = '' }
              try { document.body.style.setProperty('--dnt-orig-' + tok.slice(2), orig || 'inherit') } catch (e) { /* ignore */ }
            }
          }
          try { if (typeof hero.setAttribute === 'function') hero.setAttribute('data-dnt-hero-ink', lightText ? 'light' : 'dark') } catch (e) { /* ignore */ }
          heroTextHost = hero
        }
        const ensureWallpaperTone = (snap) => {
          if (typeof Image === 'undefined') return
          if (!snap.wallpaper || typeof snap.wallpaperTone === 'number') return
          const url = String(snap.wallpaper)
          if (tonePending === url) return
          tonePending = url
          loadImageElement(url).then((img) => {
            if (tonePending !== url) return
            const tone = img ? computeImageTone(img) : null
            tonePending = ''
            store.setState({ wallpaperTone: typeof tone === 'number' ? tone : 0.5 })
          })
        }
        let homeRowEl = null
        let homeRowStack = null
        let homeRowStackPositioned = false
        let homeRowFrame = 0
        let rowResizeObserver = null
        const homeRowTargets = new Set()
        const observeHomeRowTargets = (row, stack, card) => {
          if (!rowResizeObserver) return
          for (const el of [row, stack, card]) {
            if (!el || homeRowTargets.has(el)) continue
            try { rowResizeObserver.observe(el); homeRowTargets.add(el) } catch (e) { /* ignore */ }
          }
        }
        const restoreHomeRow = () => {
          if (homeRowEl) {
            try { homeRowEl.removeAttribute('data-dnt-home-row') } catch (e) { /* ignore */ }
            try { if (homeRowEl.style) { homeRowEl.style.transform = ''; homeRowEl.style.maxWidth = '' } } catch (e) { /* ignore */ }
          }
          if (homeRowStack && homeRowStackPositioned && homeRowStack.style) {
            try { homeRowStack.style.position = '' } catch (e) { /* ignore */ }
          }
          if (rowResizeObserver) {
            for (const el of homeRowTargets) { try { rowResizeObserver.unobserve(el) } catch (e) { /* ignore */ } }
          }
          homeRowTargets.clear()
          homeRowEl = null
          homeRowStack = null
          homeRowStackPositioned = false
        }
        const findHomeRow = (hero) => {
          try {
            if (!hero || typeof hero.querySelector !== 'function') return null
            const card = hero.querySelector('[data-composer-card]')
            if (!card) return null
            let stack = card.parentElement
            let trigger = null
            while (stack && stack !== hero) {
              if (typeof stack.querySelectorAll === 'function') {
                const list = stack.querySelectorAll('button[aria-haspopup="menu"], button[aria-haspopup="listbox"]')
                for (let i = 0; i < list.length; i++) {
                  const b = list[i]
                  if (!card.contains || !card.contains(b)) { trigger = b; break }
                }
              }
              if (trigger) break
              stack = stack.parentElement
            }
            if (!stack || !trigger) return null
            let row = trigger
            while (row.parentElement && row.parentElement !== stack) row = row.parentElement
            if (!row.parentElement) return null
            return { row, stack, card }
          } catch (e) { return null }
        }
        const layoutHomeRow = () => {
          try {
            const hero = findHero()
            if (!hero) { restoreHomeRow(); return }
            const found = findHomeRow(hero)
            if (!found) { restoreHomeRow(); return }
            const { row, stack, card } = found
            if (homeRowEl && homeRowEl !== row) restoreHomeRow()
            if (homeRowStack && homeRowStack !== stack) restoreHomeRow()
            if (!homeRowStack) homeRowStack = stack
            try {
              if (!homeRowStackPositioned && typeof getComputedStyle === 'function' && getComputedStyle(stack).position === 'static') {
                stack.style.position = 'relative'
                homeRowStackPositioned = true
              }
            } catch (e) { /* ignore */ }
            if (typeof row.getBoundingClientRect !== 'function' || typeof card.getBoundingClientRect !== 'function' || typeof stack.getBoundingClientRect !== 'function') return
            if (row.getAttribute('data-dnt-home-row') !== '1' && row.getAttribute('data-dnt-home-row') !== 'pending') row.setAttribute('data-dnt-home-row', 'pending')
            const stackRect = stack.getBoundingClientRect()
            const cardRect = card.getBoundingClientRect()
            const bar = card.lastElementChild
            let addBtn = null
            if (bar && typeof bar.querySelector === 'function') addBtn = bar.querySelector('button')
            if (!addBtn && typeof card.querySelector === 'function') addBtn = card.querySelector('button')
            let leftRect = addBtn && typeof addBtn.getBoundingClientRect === 'function' ? addBtn.getBoundingClientRect() : cardRect
            let trailingRect = null
            if (addBtn && bar && typeof bar.contains === 'function' && bar.contains(addBtn)) {
              let leftGroup = addBtn
              while (leftGroup && leftGroup.parentElement && leftGroup.parentElement !== bar) leftGroup = leftGroup.parentElement
              if (leftGroup && leftGroup.parentElement === bar) {
                if (typeof leftGroup.getBoundingClientRect === 'function') {
                  const lr = leftGroup.getBoundingClientRect()
                  if (lr && lr.width) leftRect = lr
                }
                const kids = bar.children
                if (kids && kids.length > 1) {
                  const trailing = kids[kids.length - 1] !== leftGroup ? kids[kids.length - 1] : null
                  if (trailing && typeof trailing.getBoundingClientRect === 'function') trailingRect = trailing.getBoundingClientRect()
                }
              }
            }
            const rowRect = row.getBoundingClientRect()
            if (!stackRect || !cardRect || !rowRect) return
            const x = Math.max(0, Math.round(leftRect.right - stackRect.left + 10))
            const y = Math.round(leftRect.top - stackRect.top + (leftRect.height - rowRect.height) / 2)
            const sameLineWithTrailing = trailingRect && trailingRect.width > 0 && trailingRect.top < leftRect.bottom
            const available = sameLineWithTrailing ? trailingRect.left - leftRect.right - 20 : cardRect.right - leftRect.right - 18
            const maxWidth = Math.max(80, Math.round(available))
            row.style.maxWidth = maxWidth + 'px'
            row.style.transform = 'translate(' + x + 'px, ' + y + 'px)'
            row.setAttribute('data-dnt-home-row', '1')
            homeRowEl = row
            observeHomeRowTargets(row, stack, card)
          } catch (e) { /* ignore */ }
        }
        const scheduleHomeRowLayout = () => {
          if (homeRowFrame) return
          const run = () => { homeRowFrame = 0; try { layoutHomeRow() } catch (e) { /* ignore */ } }
          if (typeof requestAnimationFrame === 'function') homeRowFrame = requestAnimationFrame(run)
          else { homeRowFrame = 1; Promise.resolve().then(run) }
        }
        const detachHomeBg = () => {
          if (heroTextHost) clearHeroText(heroTextHost)
          if (homeBg && homeBg.parentNode && typeof homeBg.parentNode.removeChild === 'function') { try { homeBg.parentNode.removeChild(homeBg) } catch (e) { /* ignore */ } }
          homeBg = null
          homeHost = null
        }
        const syncHomeBg = (snap) => {
          const hero = findHero()
          const hasWall = Boolean(cssUrl(snap.wallpaper))
          if (hero) {
            try {
              if (hasWall) { if (typeof hero.setAttribute === 'function') hero.setAttribute('data-dnt-home-wall', '1') }
              else if (typeof hero.removeAttribute === 'function') hero.removeAttribute('data-dnt-home-wall')
              if (isHomeTextCleared(snap)) { if (typeof hero.setAttribute === 'function') hero.setAttribute('data-dnt-home-cleared', '1') }
              else if (typeof hero.removeAttribute === 'function') hero.removeAttribute('data-dnt-home-cleared')
            } catch (e) { /* ignore */ }
          }
          if (!hero || !hasWall) { detachHomeBg(); return }
          if (hero !== homeHost) { detachHomeBg(); homeHost = hero }
          if (!homeBg) {
            if (typeof document.createElement !== 'function') return
            homeBg = document.createElement('div')
            homeBg.id = 'dsh-menu-home-bg'
            homeBg.className = 'dnt-home-bg'
            if (typeof homeBg.setAttribute === 'function') homeBg.setAttribute('aria-hidden', 'true')
          }
          if (homeBg.parentNode !== hero) {
            try {
              if (typeof hero.insertBefore === 'function') hero.insertBefore(homeBg, hero.firstChild || null)
              else if (typeof hero.appendChild === 'function') hero.appendChild(homeBg)
              else return
            } catch (e) { return }
          }
          if (homeBg.style && typeof homeBg.style.setProperty === 'function') {
            homeBg.style.setProperty('--dnt-home-wallpaper', cssUrl(snap.wallpaper))
            homeBg.style.setProperty('--dnt-home-tint-light', 'transparent')
            homeBg.style.setProperty('--dnt-home-tint-dark', 'transparent')
          }
          ensureWallpaperTone(snap)
          applyHeroText(hero, typeof snap.wallpaperTone === 'number' ? snap.wallpaperTone : 0.5)
        }
        const syncDom = () => {
          try {
            if (typeof document !== 'undefined' && document.body) {
              syncHomeBg(store.getSnapshot())
              scheduleHomeRowLayout()
            }
          } catch (e) { /* ignore */ }
        }
        const unsubscribe = store.subscribe(syncDom)
        ctx.effect(() => () => { unsubscribe(); restoreHomeRow(); detachHomeBg() }, 'dsh-menu: theme cleanup')
        ctx.effect(() => {
          if (typeof document === 'undefined') return () => {}
          const el = document.createElement('style')
          el.id = 'dsh-menu-theme-style'
          el.textContent = CSS
          document.head.appendChild(el)
          return () => { try { el.remove() } catch (e) { /* ignore */ } }
        }, 'dsh-menu: theme styles')
        ctx.effect(() => {
          if (typeof MutationObserver !== 'function' || typeof document === 'undefined' || !document.body) return () => {}
          let queued = false
          const observer = new MutationObserver((mutations) => {
            if (queued) return
            queued = true
            const themeChanged = Array.isArray(mutations) && mutations.some((m) => m && m.type === 'attributes' && m.attributeName === 'data-ds-dark-theme')
            const run = () => {
              queued = false
              try {
                const hero = findHero()
                const snap = store.getSnapshot()
                const needBg = Boolean(cssUrl(snap.wallpaper))
                if (themeChanged || hero !== homeHost || (needBg && (!homeBg || homeBg.parentNode !== hero))) syncDom()
                scheduleHomeRowLayout()
              } catch (e) { /* ignore */ }
            }
            if (typeof queueMicrotask === 'function') queueMicrotask(run)
            else Promise.resolve().then(run)
          })
          try { observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-phase', 'data-ds-dark-theme'] }) } catch (e) { return () => {} }
          return () => { try { observer.disconnect() } catch (e) { /* ignore */ } }
        }, 'dsh-menu: theme home detection')
        ctx.effect(() => {
          if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return () => {}
          const onStorage = (event) => {
            if (!event || event.key === null || event.key === STORAGE_KEY) store.reload()
          }
          window.addEventListener('storage', onStorage)
          return () => window.removeEventListener('storage', onStorage)
        }, 'dsh-menu: theme storage sync')
        ctx.effect(() => {
          if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return () => {}
          const onResize = () => { scheduleHomeRowLayout() }
          window.addEventListener('resize', onResize)
          return () => window.removeEventListener('resize', onResize)
        }, 'dsh-menu: theme home resize')
        try { syncDom() } catch (e) { /* ignore */ }
        ctx.effect(() => {
          let lastKey = dayKey(new Date())
          const timer = setInterval(() => {
            const now = new Date()
            const key = dayKey(now)
            if (key === lastKey) return
            lastKey = key
            const snap = store.getSnapshot()
            if (!snap.dailyPoem) return
            const poem = poemForDate(now)
            if (snap.homeText !== poem) store.setState({ homeText: poem, notice: '' })
          }, 60000)
          return () => clearInterval(timer)
        }, 'dsh-menu: theme daily poem timer')
        ctx.effect(() => {
          if (typeof ResizeObserver !== 'function') return () => {}
          try { rowResizeObserver = new ResizeObserver(() => { scheduleHomeRowLayout() }) } catch (e) { return () => {} }
          for (const el of homeRowTargets) { try { rowResizeObserver.observe(el) } catch (e) { /* ignore */ } }
          return () => { try { rowResizeObserver.disconnect() } catch (e) { /* ignore */ } ; rowResizeObserver = null; homeRowTargets.clear() }
        }, 'dsh-menu: theme home row layout')
        ctx.slots.inject('sidebar.brand.mark', () => ctx.slots.register({ name: 'sidebar.brand.mark', priority: -1 }, BrandMark))
        ctx.slots.inject('sidebar.brand.name', () => ctx.slots.register({ name: 'sidebar.brand.name', priority: -1 }, BrandName))
        ctx.slots.inject('conversation.hero.brand.mark', () => ctx.slots.register({ name: 'conversation.hero.brand.mark' }, HeroMark))
        ctx.slots.inject('conversation.hero.headline', () => ctx.slots.register({ name: 'conversation.hero.headline', id: 'dsh-menu-theme-headline', order: 10 }, HomeHeadline))
        ctx.slots.inject('conversation.input.model.label', () => ctx.slots.register({ name: 'conversation.input.model.label' }, ModelLabel))
        const registerVendorSlots = (scope) => {
          const dirs = scope && scope.modelDirectories
          if (!dirs || typeof dirs.directoryFor !== 'function' || !scope.slots) return
          const injectFor = (sessionId) => {
            try {
              const directory = dirs.directoryFor(sessionId)
              return {
                directory: directory.store,
                load: () => { try { const p = directory.load(); if (p && typeof p.catch === 'function') p.catch(() => {}) } catch (e) { /* surfaced on the store */ } },
                select: (selection) => directory.select(selection),
                pickerGroups: (groups) => (typeof dirs.pickerGroups === 'function' ? dirs.pickerGroups(groups) : groups),
              }
            } catch (e) { return { directory: null, load: () => {}, select: null } }
          }
          scope.slots.inject('conversation.input.model.options', () => scope.slots.register({ name: 'conversation.input.model.options', id: VENDOR_PANE_KEY, order: 50, locale: NS }, VendorEntry))
          scope.slots.inject('conversation.input.model.pane', () => scope.slots.register({ name: 'conversation.input.model.pane', key: VENDOR_PANE_KEY, locale: NS, inject: injectFor }, VendorPane))
        }
        try {
          if (typeof ctx.inject === 'function') ctx.inject(['modelDirectories'], (scope) => { registerVendorSlots(scope) })
          else if (ctx.modelDirectories) registerVendorSlots(ctx)
        } catch (e) { /* vendor grouping is optional */ }
      }
      return { apply, Panel: ThemePanel }
    })()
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
      const [items, setItems] = React.useState({ items: [], present: false, platform: '' })
      const [note, setNote] = React.useState('')
      const [restarting, setRestarting] = React.useState(false)
      const [updateOpen, setUpdateOpen] = React.useState(false)
      const [updateDoc, setUpdateDoc] = React.useState(null)
      const [dshUpdateOpen, setDshUpdateOpen] = React.useState(false)
      const [dshUpdateDoc, setDshUpdateDoc] = React.useState(null)
      const [themeOpen, setThemeOpen] = React.useState(false)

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
          setItems({ items: Array.isArray(body.items) ? body.items : [], present: body.present === true, platform: typeof body.platform === 'string' ? body.platform : '' })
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

      const openThemeSettings = () => {
        setOpen(false)
        setThemeOpen(true)
      }

      const windowsOnly = items.platform === '' || items.platform === 'win32'
      const rows = []
      if (windowsOnly) {
        rows.push(h(Row, { key: 'restart', icon: 'restart', label: restarting ? t('restarting') : t('restart'), disabled: restarting, onClick: restart }))
        rows.push(h(Row, { key: 'dsh-update', icon: 'app-update', label: dshUpdateDoc?.job?.running === true ? t('dshUpdating') : t('dshUpdate'), onClick: () => { void openDshUpdate() } }))
      }
      rows.push(h(Row, { key: 'update', icon: 'update', label: updateDoc?.running === true ? t('updating') : t('update'), onClick: startUpdate }))
      rows.push(h(Row, { key: 'theme-settings', icon: 'edit', label: t('themeSettings'), onClick: openThemeSettings }))
      if (windowsOnly) {
        rows.push(h('div', { key: 'sep-system', className: 'dsh-menu-sep', role: 'separator' }))
        rows.push(h(Row, { key: 'restart-explorer', icon: 'restart-explorer', label: t('restartExplorer'), onClick: () => { void runAction('restart-explorer') } }))
        rows.push(h(Row, { key: 'open-explorer', icon: 'open-explorer', label: t('openExplorer'), onClick: () => { void runAction('open-explorer') } }))
        rows.push(h(Row, { key: 'open-taskmgr', icon: 'open-taskmgr', label: t('openTaskmgr'), onClick: () => { void runAction('open-taskmgr') } }))
      }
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
        themeOpen
          ? (ReactDOM !== null
            ? ReactDOM.createPortal(h(themeFeature.Panel, { t, onClose: () => { setThemeOpen(false) } }), document.body)
            : h(themeFeature.Panel, { t, onClose: () => { setThemeOpen(false) } }))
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
        themeFeature.apply(ctx)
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
