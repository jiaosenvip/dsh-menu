# 菜单

侧边栏底部的 **菜单** 行（设置那一行上方，上下各有一条分隔线），点开是一个小菜单。

## 默认就有

- **重启 DSH**：重启桌面端（应用与 Host）。点击后先出现「正在重启 DeepSeek Harness」卡片，应用关闭期间它一直在；新页面把 UI 挂载好之后，由客户端通知宿主「已就绪」，卡片才淡出（以页面就绪为准；窗口句柄只在卡片显示满 4 秒后作兜底，避免卡片一闪而过）；
- **更新 DSH**：检查并安装新版桌面应用本体（下载官方安装包、校验 SHA256、静默安装并自动重启），详见下文；
- **更新 DSH插件**：检查并批量更新所有可自动更新的插件（npm 版本与 GitHub 提交），完成后提示重启 DSH 生效；
- **重启资源管理器**：结束 `explorer.exe` 并让它重新启动（任务栏/桌面图标会闪一下）。Explorer 一般会自己回来，脚本只在它没回来时补一次启动，避免多开一个窗口；
- **打开资源管理器**：打开一个文件资源管理器窗口；
- **打开任务管理器**：打开任务管理器。

菜单分三区，用细分隔线隔开：一区是 DSH 本体（重启 DSH、更新 DSH、更新 DSH插件）；二区是系统动作（重启/打开资源管理器、打开任务管理器）；三区是你自己的项（来自 `menu.json`）与「编辑自定义菜单…」。

菜单里的每一行左边都有一个 16px 的线条图标，和侧栏其他行的图标同粗（1.5px 描边、圆头），颜色跟随主题：重启是环形箭头，重启资源管理器是带刷新箭头的文件夹，打开资源管理器是文件夹，打开任务管理器是窗口里的三条刻度；自定义项按目标自动选图标——网址类用地球仪，本地路径或程序用文档；最后一行的「编辑自定义菜单…」是铅笔。图标只用 `currentColor`，浅色/深色主题下自动适配。

## 重启卡片什么时候收

- 卡片由 `restart-helper.mjs` 在点击重启后现起（约 1.5 秒就绪），helper 等卡片画好再停应用；卡片在应用真正关闭的那一刻移到屏幕正中并淡入；
- **不在宿主里预热卡片**：预热卡是宿主进程的子进程，宿主被结束时它跟着结束，根本等不到重启——之前「点了重启没有卡片」就是这个原因；
- 新页面加载后，`client.js` 在首帧之后 `POST /dsh-menu/ui-ready`；宿主只有在重启阶段（`starting`）才把共享状态写成 `up`，卡片看到 `up` 才淡出；
- 至少可见 0.9 秒，避免「重启很快」时只闪一下；
- 兜底一：卡片显示满 4 秒后，如果新应用已经有可见主窗口，也会收卡（覆盖还没有就绪信号的过渡版本，或客户端加载失败的情况）；
- 兜底二：如果新页面始终没起来（插件报错、启动失败），helper 的 25 秒兜底会收卡；
- 代价：点重启后约 1.5 秒卡片才出现，这期间旧窗口还在（菜单行显示「正在重启…」）；换来的是卡片一定能活到应用关闭之后。

## 侧栏隐藏的面板会记住

DSH 左侧栏的「固定 / 取消固定」只存在页面的内存里，重启（甚至刷新）就回到默认：所有面板都固定显示。菜单插件顺手把它记住：

- 你在侧栏把某些面板收进「更多」（点行右侧的图钉取消固定）后，插件约 0.2 秒后把这份列表写进 `~/.dsh/menu-sidebar-pins.json`；
- 下次页面加载 / 重启后，插件把列表重放回侧栏，隐藏的面板仍然隐藏；
- 「重启 DSH」还会在关闭前把当前列表再交给 Host 落一次盘（`POST /dsh-menu/restart` 的请求体），防止最后一刻的改动漏掉；
- 实现上不碰 DSH 核心代码：插件的客户端读 `sidebar` 座位注册里自带的注入面（`setPinned` 与 `entryPins`），和宿主自己渲染「更多」菜单用的是同一份能力；
- 限制：插件升级/首次启用后，需要先隐藏一次面板才会开始记录；DSH 升级若改动 sidebar 座位的注入面，这个功能会静默失效（控制台只有一条 `dsh-menu: sidebar pin bridge unavailable`）；固定项（「插件」面板）不参与。

## 更新 DSH插件

菜单里的「更新 DSH插件」一次更新 profile 中所有可自动更新的插件，不必在插件市场里逐个点：

- 检查范围：npm 上发布了精确版本的依赖（查 \`latest\` 并比较版本号）、GitHub 依赖（\`git ls-remote\` 查 HEAD，与锁文件里的提交比较）；\`file:\` 本地插件没有可比对的远端，跳过并标为「跳过」；
- 只写一次：把新版本写进 \`package.json\`，把新版本补进 \`pnpm-workspace.yaml\` 的 \`minimumReleaseAgeExclude\`，然后只运行一次 \`pnpm install --no-frozen-lockfile\`；更新前把这两个文件备份到 \`<profile>/.plugin-manager/update-backup-<时间>/\`；
- 安装完成后重新读取 \`node_modules\` 校验 npm 包版本，并检查锁文件里的 GitHub 提交是否等于新提交；
- 完成窗口列出更新了哪些插件、跳过了哪些、哪些检查失败；有更新时会给出「重启 DSH」按钮。新版本只有在重启后才加载；
- 进度窗口的「关闭」只是收起窗口，Host 后台任务会继续；再次点「更新 DSH插件」会回到进度窗口；
- 已知限制：GitHub 检查依赖 \`git\` 命令与网络，超时会被标成「检查失败」，不会改动版本；官方内置插件随 DSH 应用版本发布，不在更新范围内；\`file:\` 本地插件需要自行更新源目录。

## 更新 DSH

菜单里的「更新 DSH」检查并安装新版桌面应用本体（插件更新不会更新应用本身；应用只能由安装器替换）：

- 检查：GitHub releases 取最新的 `dsh-v*` 版本，先向官方更新频道（develop / stable / nightly）的 feed 取该版本的安装包地址与 SHA512（预发布版在 develop 频道）；feed 未收录该版本时回退到 `microsoft/winget-pkgs` 清单（SHA256），再回退本机 winget，最后回退官方下载地址模式（此时没有官方校验值，对话框会明确提示）；
- 下载：流式下载到 `%TEMP%\dsh-menu-update\`，边下边算 SHA256，与官方值不一致就删除并报错；已下载且校验通过的文件直接复用；
- 安装：下载完成后交给脱离 Host 的 `dsh-update-helper.mjs`：先显示「正在更新 DeepSeek Harness」卡片，停掉所有应用进程，用 `/S` 静默运行 NSIS 安装器，轮询 `DeepSeek Harness.exe` 的 FileVersion 直到变成目标版本，然后启动新版本；新页面挂载后卡片才收起（与重启共用 ui-ready 协议）；
- 过渡卡片（`splash.ps1`）：纯白不透明、直角，显示步骤（准备更新 / 关闭当前应用 / 安装新版本 / 启动新版本）与进度条；右下角有「后台运行」按钮，点它把卡片收起、安装继续在后台跑，装好后自动启动新版本；标题栏可拖动。
- 应用内「更新 DSH」对话框与它同一套外观：不透明直角卡片、深色竖条标题、步骤列表（准备更新 / 下载安装包 / 安装新版本 / 启动新版本）与进度条、直角按钮；从点击到安装完成视觉统一。
- 失败时会重新启动应用（旧版本仍在磁盘上）；卡片显示失败原因（读 `%TEMP%\dsh-menu-update-state.json` 的 error/errorDetail）并提供「关闭」按钮；重启后页面会自动弹出一次失败原因（同一条记录只弹一次），以后打开更新对话框也能看到上次失败的原因（按 error 映射为可读说明）；
- 下载期间不关闭应用，只有真正安装时才关闭窗口；安装包约 300MB；
- 只支持桌面版：`dsh web`（纯 Node Host）会拒绝自动安装；
- **已知陷阱（2026-12-13 定位并修复）**：NSIS 安装器在静默模式下如果发现任何名为 `DeepSeek Harness.exe` 的进程在运行，会直接退出（退出码 2），不做任何安装。助手最早是用应用自身（`ELECTRON_RUN_AS_NODE=1`）启动的，它恰好就是这个进程名——停应用时又特意排除了自己，于是安装永远被挡在门外，日志表现为「installer exited code=2 / version stayed xxx」。现在助手改由系统 Node（PATH 里的 `node.exe`）启动，并且在停应用时把 `dsh-cua-windows.exe` 这类从安装目录启动的伴生进程一起结束，避免目录替换被文件锁挡住。
- **已知陷阱（2026-12-17 定位并修复）**：即使应用进程已全部结束，外部程序（例如 Trae CN 的 fileWatcher 子进程）也可能持有安装目录内某个子目录（如 `resources\runtime\cli\bin`，来自 PATH 里的 dsh CLI 条目）的句柄，NSIS 把安装目录重命名为 `.old-{GUID}` 时 `MoveFileExW` 被拒绝访问（错误 5），重试约 60 秒后安装器以退出码 2 退出。现在助手在停完应用后先做一次「把安装目录改名再改回」的探测；失败就立即记 `error=install-dir-in-use` 并跳过安装器，对话框会提示「安装目录被其他程序占用，请关闭这类程序后重试」。
## 自定义菜单项

菜单内容来自 `~/.dsh/menu.json`（每次打开菜单都会重新读取，改完不用重启）。没有这个文件时，菜单最后一行「编辑自定义菜单…」会自动创建模板并打开它。

每一项就是一个目标，和你在 Win+R 里敲的是同一个东西——是什么类型不用你写，交给系统分辨：

```json
{
  "items": [
    { "label": "GitHub", "path": "https://github.com" },
    { "label": "打开下载目录", "path": "~/Downloads" },
    { "label": "任务管理器", "path": "taskmgr.exe" },
    { "label": "计算器", "path": "calc.exe" }
  ]
}
```

- 字段统一写 `path`；旧文件里的 `target` / `url` / `command` 仍然认，效果一样；
- `label` 可省略，默认取目标的最后一段（比如 `~/Downloads` → `Downloads`）；
- `~` 开头的路径会展开成用户目录；
- 空项、写坏的条目会被跳过，其余照常显示；文件整体解析失败不影响「重启 DSH」，菜单里会显示一行提示。

## 怎么启动的

只用一条 PowerShell：

```powershell
Start-Process '<目标>'
```

- `Start-Process` 的第一个位置参数就是 `-FilePath`，所以不用写参数名；目标原样交给 Windows shell（ShellExecuteEx），由它分辨：
  - `https://…`、`mailto:`、`ms-settings:` 这类协议 → 注册的默认处理器（浏览器、邮件、设置页）；
  - 目录 → 文件资源管理器，文件 → 该类型的关联程序；
  - 程序名（`taskmgr.exe`、`calc.exe`）→ 按 PATH / App Paths 找到可执行文件；
- 目标作为单引号字面量拼进 `-Command`，不经过 cmd 或 PowerShell 重新解析，路径里的 `%`、`&`、`|`、`^`、空格、单引号都不会被吃掉；
- 不带 `-ArgumentList`：一个目标本身已经够用；要带参数（比如 `mspaint D:/a.png`）目前不支持——`Start-Process` 会把整串当成一个文件名去找。真要带参数，加一个可选的 `args` 字段就行；
- PowerShell 窗口隐藏、子进程脱离：关掉 DSH 不会杀掉已打开的程序；
- 没有用 `cmd /c start`：cmd 会重新解析 `&`、`|`、`^`，网址里一个 `&` 就可能变成第二条命令。

## 接口（Host 侧）

- `POST /dsh-menu/restart`：重启应用；请求体带 `{ unpinned: [...] }` 时先记住侧栏隐藏项再重启；
- `GET /dsh-menu/pins`：返回 `{ unpinned: [...] }`，侧栏被取消固定的面板 id；
- `POST /dsh-menu/pins`：`{ unpinned: [...] }`，覆盖保存这份列表；
- `POST /dsh-menu/ui-ready`：新页面挂载完成后调用；仅当处于重启阶段时把卡片状态推进到 `up`（返回 `handedBack`）；
- `GET /dsh-menu/items`：返回 `{ file, present, problem, items }`，每项是 `{ label, target }`；
- `POST /dsh-menu/open`：`{ target }`，启动任意目标；
- `POST /dsh-menu/action`：`{ action }`，取 `restart-explorer` / `open-explorer` / `open-taskmgr`；
- `POST /dsh-menu/config`：创建（若不存在）并打开 `menu.json`；
- `POST /dsh-menu/update-plugins`：启动一次批量更新（后台执行），立即返回 `202`；已有任务在运行时返回 `409`；
- `GET /dsh-menu/update-plugins`：返回 `{ running, job }`，`job` 包含阶段、扫描结果、更新列表、安装输出尾部与备份目录。
- `POST /dsh-menu/dsh-update/check`：检查新版本（不下载），返回 `{ ok, check }`，其中含 `current / latest / newer / installer{ url, sha256, sha512, source }`；
- `POST /dsh-menu/dsh-update`：开始下载并安装，立即返回 `202`；已有任务在跑返回 `409`；
- `GET /dsh-menu/dsh-update`：返回 `{ current, desktop, running, job, last }`，`job` 含阶段与下载进度，`last` 是上次安装的跨重启记录。

全部路由都需要登录态（`auth: 'required'`），只在本机回环可达。
