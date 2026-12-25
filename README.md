# dsh-menu

DSH 侧边栏底部的「菜单」行（设置那一行上方）：一键重启 DSH、更新 DSH 桌面应用、批量更新插件、打开主题设置面板，外加一个可编辑的自定义菜单（网址、程序、目录）；自定义菜单与命令支持 Windows / macOS / Linux（Windows 专属系统动作在其它平台自动隐藏）。

零构建产物、零运行时依赖，只用 Node 内置模块和系统自带工具（Windows PowerShell / macOS open 与 zsh / Linux xdg-open 与 shell）。

## 功能

| 菜单项 | 作用 |
|---|---|
| 重启 DSH | 重启桌面端（应用与 Host）。点击后先出现「正在重启 DeepSeek Harness」卡片，新页面挂载并回报就绪后才淡出 |
| 更新 DSH | 检查并安装新版桌面应用本体：下载官方安装包、校验 SHA256、静默安装并自动重启 |
| 更新 DSH插件 | 检查并批量更新所有可自动更新的插件（npm 版本与 GitHub 提交），完成后提示重启生效 |
| 重启 / 打开资源管理器、打开任务管理器 | 系统动作，直接调 Windows |
| 自定义项 | 来自 `~/.dsh/menu.json`，每次打开菜单重新读取，改完不用重启 |
| 主题设置 | 打开主题设置面板：软件AI标志、自定义图标/文字、模型列表配置、首页壁纸、首页宣传语 |
| 编辑自定义菜单… | 没有 menu.json 时自动创建模板并打开 |

菜单分三区：DSH 本体、系统动作、你自己的项。每行左侧是跟随主题的 16px 线条图标。

侧栏的「固定 / 取消固定」原本只存在页面内存里，刷新就丢失；插件会把它记到 `~/.dsh/menu-sidebar-pins.json`，重启后原样恢复。

## 适配版本

- 当前验证环境：DSH `0.4.0-alpha.1`。

## 安装

```powershell
dsh plugin --profile desktop add "github:jiaosenvip/dsh-menu"
```

装完重启一次 DSH（或热重载插件），侧栏底部就会出现「菜单」行。

## 主题设置

侧栏菜单的「主题设置」打开主题面板（样式与菜单一致，点击遮罩或「关闭」退出）：

- 软件AI标志：DeepSeek、WorkBuddy、Gemini、ChatGPT、Claude Code、抖音 6 项，切换时同时改侧栏品牌标记/名称、首页品牌标与模型列表识别；
- 软件AI标志自定义：图片上传（≤10 MB，解码校验后自动压到 256px 内，小 SVG 保留矢量）、文字输入框（自定义品牌名称）、恢复默认（还原当前 AI 的默认图标与名称）；
- 模型列表配置：显示 AI 品牌图标、增加厂商分组浏览两个开关；
- 首页壁纸：上传壁纸（≤10 MB，解码校验后压缩，最长边 ≤1920px、尽量压到 1 MB 内）、清空壁纸；壁纸只在首页背景以 0% 遮罩铺满，首页文字按壁纸亮度自动切换黑白高对比，输入框与顶部控件保持原主题色；
- 首页宣传语：输入框默认显示「探索未至之境」；「恢复默认」回到 DSH 默认标题并回填默认句；「清空」彻底清空标题区（文字、海豚图标都隐藏）；「每日诗词」开启每日诗词模式——立即填入今天的诗句，之后每天自动换成新的（按本地日期轮换内置经典诗句库，应用保持打开跨过零点或下次启动时自动更新）；手动编辑文字、恢复默认或清空会退出每日诗词模式；有壁纸时宣传语（含图标）整行套一层半透明磨砂白底、深色文字；首页宣传语右上角的「预览版」角标已隐藏；
- 首页控件：默认工作区与模式（Agent 预设）行自动收进输入框左下角，避开权限管理等已有控件，不遮挡；
- 主题设置保存在 localStorage 的 `dsh-menu:theme:v1`，默认配色保持 DSH 原生，不提供配色/配置导入导出/首页动效/首页文字独立设置等功能。

## 自定义菜单

菜单内容来自 `~/.dsh/menu.json`。每一项就是一个目标，和你在 Win+R 里敲的是同一个东西，类型交给系统分辨：

```json
{
  "items": [
    { "label": "GitHub", "path": "https://github.com" },
    { "label": "下载目录", "path": "~/Downloads" },
    { "label": "任务管理器", "path": "taskmgr.exe" },
    { "label": "计算器", "path": "calc.exe" }
  ]
}
```

- 字段统一写 `path`；旧文件里的 `target` / `url` / `command` 仍然认；
- `label` 可省略，默认取目标最后一段；
- `~` 开头的路径展开成用户目录；
- 空项或写坏的条目会被跳过，文件整体解析失败不影响「重启 DSH」。

## macOS / Linux 支持

- 自定义菜单项（网址、文件/目录路径、程序或带参数的命令）已做跨平台启动：Windows 走 PowerShell `Start-Process`；macOS 用 `open`（网址/路径）或用户 shell（裸命令/带参数命令）；Linux 用 `xdg-open` / shell；`~` 会展开。`编辑自定义菜单…` 同样使用系统默认方式打开菜单文件。
- macOS 下首次生成的菜单模板不会再放 Windows 专属的 `taskmgr.exe`。
- 「重启 DSH」「更新 DSH」「重启/打开资源管理器、打开任务管理器」是 Windows 专用：非 Windows 自动从菜单中隐藏；macOS 暂不支持一键重启，需手动退出重开。其余功能（主题设置、侧边栏固定、更新 DSH插件、自定义菜单）在 macOS 上可用（批量更新插件依赖 git/pnpm 在 PATH 中）。
- macOS 适配未在实机 macOS 上验证（开发环境为 Windows），如遇路径或命令启动差异请反馈。

## 更新插件

「更新 DSH插件」一次更新 profile 中所有可自动更新的插件：

- npm 精确版本依赖比较 `latest`，GitHub 依赖用 `git ls-remote` 比对锁文件里的提交；`file:` 本地插件没有远端，跳过并标「跳过」；
- 只写一次：新版本写进 `package.json`、补进 `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude`，然后跑一次 `pnpm install --no-frozen-lockfile`；更新前备份到 `<profile>/.plugin-manager/update-backup-<时间>/`；
- 安装后重新读 `node_modules` 校验版本与 GitHub 提交；有更新时给出「重启 DSH」按钮。

## 更新 DSH 桌面应用

GitHub releases 取最新的 `dsh-v*` 版本，再从 `microsoft/winget-pkgs` 清单取官方安装包地址与 SHA256；清单不可达时回退到本机 winget，最后回退到官方下载地址（此时无校验值，对话框会明确提示）。

下载到 `%TEMP%\dsh-menu-update\`，边下边算 SHA256；安装交给脱离 Host 的 `dsh-update-helper.mjs`：停掉应用、`/S` 静默运行 NSIS 安装器、轮询 `DeepSeek Harness.exe` 版本号直到变成目标版本，然后启动新版。失败会重新启动旧版本，并说明原因。

安装期间的过渡卡片是不透明的直角白卡，带步骤进度条和「后台运行」按钮（点击后收起卡片、安装继续，装好自动打开新版）；应用内的更新对话框也用同一套卡片样式与步骤；失败时卡片与重启后的页面都会给出失败原因。

助手由**系统 Node**（PATH 里的 `node.exe`）启动，不用应用自身镜像：NSIS 安装器一旦发现名为 `DeepSeek Harness.exe` 的进程在运行就会静默退出（退出码 2），而用应用镜像跑助手恰好会踩这个坑。

外部占用陷阱：应用退出后，其他程序（如 IDE 的 fileWatcher 监视 PATH 里的命令目录）仍可能持有安装目录内子目录的句柄，使安装器的目录重命名失败（错误 5，重试约一分钟后再以退出码 2 退出）。助手停完应用后会先探测安装目录能否改名，被占用就立即记录 `error=install-dir-in-use` 并提示用户关闭占用程序，不再空等安装器重试。

只支持桌面版：`dsh web` 会拒绝自动安装。

## 代码结构

```
index.js                 宿主侧：路由、menu.json 读取、系统动作、重启与就绪协议
client.js                浏览器侧：侧栏「菜单」行、菜单渲染、重启卡片、pins 桥接、主题设置面板与主题功能（品牌图标/模型列表/首页壁纸/宣传语/首页控件收纳）
updater.mjs              批量更新插件（扫描、写 package.json、pnpm 安装、校验）
dsh-update.mjs           更新桌面应用（releases、winget 清单、下载与校验）
dsh-update-helper.mjs    脱离 Host 的安装助手（静默安装 + 重启）
restart-helper.mjs       重启卡片进程
splash.ps1               WPF 卡片窗口
cordis.patch.yml         插件装载补丁
locale/*.json            界面文案
docs/DETAIL.md           实现细节、协议与已知限制
```

## 接口

全部路由都需要登录态（`auth: 'required'`），只在本机回环可达：

- `POST /dsh-menu/restart`、`GET|POST /dsh-menu/pins`、`POST /dsh-menu/ui-ready`
- `GET /dsh-menu/items`、`POST /dsh-menu/open`、`POST /dsh-menu/action`、`POST /dsh-menu/config`
- `POST|GET /dsh-menu/update-plugins`
- `POST /dsh-menu/dsh-update/check`、`POST|GET /dsh-menu/dsh-update`

细节见 [docs/DETAIL.md](docs/DETAIL.md)。

## 许可

MIT
