# "Restarting" card shown while DeepSeek Harness is down.
#
# Started by restart-helper.mjs as an ordinary child (not detached): the helper
# outlives the app, so its children do too.
#
# Deliberately a small, top-most card and NOT a full-screen layer: the page shows
# its own notice first, and after the app goes away the desktop must stay visible
# and usable. The card only appears at the moment the app is stopped, so the two
# notices never stand on screen together, and it leaves once the reloaded page
# reports its UI as mounted (a visible main window is only a late fallback).
param(
  [Parameter(Mandatory = $true)][string]$StateFile,
  [string]$Title = '正在重启 DeepSeek Harness',
  # 'restart' keeps the restart wording; 'update' words the same card for an
  # install that is about to replace the app.
  [string]$Mode = 'restart',
  # Written once the card is painted, so the helper kills the app only after the
  # card can replace the page's notice.
  [string]$ReadyFile = '',
  # Fallback hand-back: the app image whose main window ends the wait.
  [string]$ProcessName = 'DeepSeek Harness'
)
Add-Type -AssemblyName PresentationFramework, PresentationCore, WindowsBase
Add-Type -TypeDefinition @'
using System.Runtime.InteropServices;
public static class DshDpi {
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
}
'@
[void][DshDpi]::SetProcessDPIAware()

$xaml = @'
<Window xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        WindowStyle="None" AllowsTransparency="True" Background="Transparent"
        ShowInTaskbar="False" Topmost="True" WindowStartupLocation="Manual"
        SizeToContent="WidthAndHeight" Opacity="0" UseLayoutRounding="True"
        SnapsToDevicePixels="True" ResizeMode="NoResize">
  <Grid Margin="26">
    <Border Width="360" CornerRadius="0" Background="#FFFFFF" BorderBrush="#E5E6EB" BorderThickness="1"
            Padding="26,22,26,22">
      <Border.Effect>
        <DropShadowEffect BlurRadius="32" ShadowDepth="12" Direction="270" Opacity="0.24" Color="#0F1115"/>
      </Border.Effect>
      <StackPanel Orientation="Horizontal">
        <Grid Width="24" Height="24" VerticalAlignment="Top" Margin="0,1,12,0">
          <Ellipse Stroke="#E5E6EB" StrokeThickness="2"/>
          <Path x:Name="Arc" Stroke="#1F2329" StrokeThickness="2" StrokeStartLineCap="Round" StrokeEndLineCap="Round"
                Data="M 12,2 A 10,10 0 0 1 22,12">
            <Path.RenderTransform>
              <RotateTransform x:Name="ArcSpin" CenterX="12" CenterY="12"/>
            </Path.RenderTransform>
          </Path>
        </Grid>
        <StackPanel Width="258" VerticalAlignment="Top">
          <TextBlock x:Name="Heading" Text="正在重启 DeepSeek Harness"
                     FontFamily="Microsoft YaHei UI, Segoe UI" FontSize="14" FontWeight="Medium"
                     Foreground="#1F2329" TextOptions.TextFormattingMode="Display" TextWrapping="NoWrap"/>
          <TextBlock x:Name="Detail" Text="正在关闭当前窗口…" Margin="0,8,0,0"
                     FontFamily="Microsoft YaHei UI, Segoe UI" FontSize="12"
                     Foreground="#646A73" TextWrapping="Wrap" LineHeight="18"
                     TextOptions.TextFormattingMode="Display"/>
        </StackPanel>
      </StackPanel>
    </Border>
  </Grid>
</Window>
'@

$reader = New-Object System.Xml.XmlNodeReader ([xml]$xaml)
$window = [Windows.Markup.XamlReader]::Load($reader)
$heading = $window.FindName('Heading')
$detail = $window.FindName('Detail')
$spin = $window.FindName('ArcSpin')
$heading.Text = $Title

# Park the card off-screen until the app is actually going away: a transparent
# window still takes clicks, and the desktop must stay usable while the page's
# own notice is up.
$window.Left = -20000
$window.Top = 0

$rotate = New-Object System.Windows.Media.Animation.DoubleAnimation(0, 360, [System.Windows.Duration]([TimeSpan]::FromSeconds(1)))
$rotate.RepeatBehavior = [System.Windows.Media.Animation.RepeatBehavior]::Forever
$spin.BeginAnimation([System.Windows.Media.RotateTransform]::AngleProperty, $rotate)

$window.Show()
# One paint pass, then this card is ready to stand in for the page's notice.
$window.Dispatcher.Invoke([System.Windows.Threading.DispatcherPriority]::Render, [Action]{})
if ($ReadyFile -ne '') {
  try { Set-Content -LiteralPath $ReadyFile -Value 'ready' -Encoding ASCII } catch { }
}
$centered = $false
$centeredAt = $null
$started = Get-Date
$last = ''
$done = $false
$tick = 0
$failedAt = $null
while (-not $done) {
  $window.Dispatcher.Invoke([System.Windows.Threading.DispatcherPriority]::Background, [Action]{})
  Start-Sleep -Milliseconds 60
  # 写入方用 writeFileSync（先截断再写），轮询有机会读到 0 字节文件；
  # 而 Get-Content -Raw 对空文件返回 $null，$null.Trim() 是终止性错误，
  # 会把整个卡片脚本直接结束掉 —— 正是这套设计最想避免的「卡片没了」。
  $raw = if (Test-Path -LiteralPath $StateFile) { Get-Content -LiteralPath $StateFile -Raw -ErrorAction SilentlyContinue } else { $null }
  $state = if ([string]::IsNullOrWhiteSpace($raw)) { $last } else { $raw.Trim() }
  if ([string]::IsNullOrWhiteSpace($state)) { $state = 'waiting' }
  # One wording set for both jobs: a restart and an in-place update show the
  # same card, but '正在安装新版本' would be a lie during a plain restart.
  $texts = @{
    waiting    = '正在准备重启…'
    stopping   = '正在关闭当前窗口…'
    stopped    = '正在重新启动应用…'
    installing = '正在安装新版本…'
    starting   = '正在启动应用，请稍候…'
    up         = '窗口正在恢复…'
    failed     = '启动没有完成，请手动打开 DeepSeek Harness。'
    fallback   = '正在重启…'
    slow       = '启动时间较长。若窗口没有出现，请手动打开 DeepSeek Harness。'
  }
  if ($Mode -eq 'update') {
    $texts = @{
      waiting    = '正在准备更新…'
      stopping   = '正在关闭当前窗口…'
      stopped    = '正在安装新版本…'
      installing = '正在安装新版本…'
      starting   = '正在启动新版本…'
      up         = '新版本已就绪…'
      failed     = '更新没有完成，请手动打开 DeepSeek Harness 重试。'
      fallback   = '正在更新…'
      slow       = '安装时间较长。若窗口没有出现，请手动打开 DeepSeek Harness。'
    }
  }

  if ($state -ne $last) {
    $last = $state
    switch ($state) {
      'waiting'    { $detail.Text = $texts['waiting'] }
      'stopping'   { $detail.Text = $texts['stopping'] }
      'stopped'    { $detail.Text = $texts['stopped'] }
      'installing' { $detail.Text = $texts['installing'] }
      'starting'   { $detail.Text = $texts['starting'] }
      'up'         { $detail.Text = $texts['up'] }
      'failed'     { $detail.Text = $texts['failed']; $failedAt = Get-Date }
      default      { $detail.Text = $texts['fallback'] }
    }
    if ($state -eq 'failed') { $spin.BeginAnimation([System.Windows.Media.RotateTransform]::AngleProperty, $null) }
  }

  # Take over exactly when the page's notice is about to vanish with its window.
  if (-not $centered -and ($state -eq 'stopping' -or $state -eq 'stopped')) {
    $window.Left = [Math]::Round(([System.Windows.SystemParameters]::PrimaryScreenWidth - $window.ActualWidth) / 2)
    $window.Top = [Math]::Round(([System.Windows.SystemParameters]::PrimaryScreenHeight - $window.ActualHeight) / 2)
    $fadeIn = New-Object System.Windows.Media.Animation.DoubleAnimation(0, 1, [System.Windows.Duration]([TimeSpan]::FromMilliseconds(140)))
    $window.BeginAnimation([System.Windows.Window]::OpacityProperty, $fadeIn)
    $centered = $true
    $centeredAt = Get-Date
  }

  # Hand back only on the state the new page itself earns: its client module
  # tells the fresh Host the UI is mounted, and the Host writes "up". Watching
  # the app process's MainWindowHandle was fooled by Electron creating its
  # window long before the page could paint, which hid the card after ~0.3s.
  $closeNow = $state -eq 'up'
  # A page that comes back instantly still owes the user a visible card.
  if ($closeNow -and $centered -and $null -ne $centeredAt -and
      ((Get-Date) - $centeredAt).TotalMilliseconds -lt 900) {
    $closeNow = $false
  }
  # Fallback for a page that never reports in (the signal predates this build
  # only during the first restart, or the client failed to load): trust the app
  # window, but only after the card has stood long enough that the window is
  # the real one - Electron creates it seconds before the page paints.
  if (-not $closeNow -and $centered -and $state -ne 'failed' -and $null -ne $centeredAt -and
      ((Get-Date) - $centeredAt).TotalSeconds -ge 4) {
    $tick++
    if ($tick % 6 -eq 0) {
      $visible = Get-Process -Name $ProcessName -ErrorAction SilentlyContinue |
        Where-Object { $_.MainWindowHandle -ne 0 } | Select-Object -First 1
      if ($null -ne $visible) {
        $detail.Text = $texts['up']
        $closeNow = $true
      }
    }
  }
  if ($closeNow -and $state -ne 'failed') {
    Start-Sleep -Milliseconds 350
    $fadeOut = New-Object System.Windows.Media.Animation.DoubleAnimation(1, 0, [System.Windows.Duration]([TimeSpan]::FromMilliseconds(260)))
    $window.BeginAnimation([System.Windows.Window]::OpacityProperty, $fadeOut)
    Start-Sleep -Milliseconds 320
    $done = $true
  }

  if (((Get-Date) - $started).TotalSeconds -gt 90) {
    $detail.Text = $texts['slow']
    $spin.BeginAnimation([System.Windows.Media.RotateTransform]::AngleProperty, $null)
  }
  if ($null -ne $failedAt -and ((Get-Date) - $failedAt).TotalSeconds -gt 25) { $done = $true }
  # A card orphaned before the restart began must not linger forever.
  if ($state -eq 'waiting' -and ((Get-Date) - $started).TotalSeconds -gt 1800) { $done = $true }
  # 置顶卡片一旦居中就盖住了整个桌面，而且无边框、无关闭按钮、ShowInTaskbar=False。
  # 只有 'up'/'failed' 会正常收卡；若 restart-helper 在 stopping/stopped/starting
  # 任一阶段被杀（任务管理器、杀软、spawnSync 卡死），状态文件会永远停在那里，
  # 上面两个分支都不成立，卡片就永久滞留，用户只能手动结束 powershell.exe。
  # 因此居中后再给一个总上限：到点就自己收卡，宁愿少显示也不要挡住桌面。
  if ($centered -and $null -ne $centeredAt -and
      ((Get-Date) - $centeredAt).TotalSeconds -gt 120) {
    $done = $true
  }
}
$window.Close()