# "Restarting" card shown while DeepSeek Harness is down.
#
# Started by restart-helper.mjs / dsh-update-helper.mjs as an ordinary child:
# the helper outlives the app, so its children do too.
#
# A small, top-most, fully opaque card (square corners) that appears when the
# app is stopped and leaves once the reloaded page reports its UI as mounted.
# It shows the step sequence of the job, a visible 「后台运行」 button that hides
# the card while the job keeps going, and on failure the reason recorded in the
# update state file.
param(
  [Parameter(Mandatory = $true)][string]$StateFile,
  [string]$Title = '正在重启 DeepSeek Harness',
  # 'restart' keeps the restart wording; 'update' words the card for an install
  # that is about to replace the app.
  [string]$Mode = 'restart',
  # Written once the card is painted, so the helper kills the app only after the
  # card can replace the page's notice.
  [string]$ReadyFile = '',
  # Fallback hand-back: the app image whose main window ends the wait.
  [string]$ProcessName = 'DeepSeek Harness',
  # Versions shown under the heading during an update (optional).
  [string]$Current = '',
  [string]$Target = '',
  # The update helper's state record, read on failure to show the reason.
  [string]$StateJson = ''
)
Add-Type -AssemblyName PresentationFramework, PresentationCore, WindowsBase, System.Xaml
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
        WindowStyle="None" Background="#FFFFFF" Title="DeepSeek Harness"
        ShowInTaskbar="False" Topmost="True" WindowStartupLocation="Manual"
        SizeToContent="WidthAndHeight" UseLayoutRounding="True"
        SnapsToDevicePixels="True" ResizeMode="NoResize">
  <Window.Resources>
    <Style x:Key="GhostButton" TargetType="Button">
      <Setter Property="Background" Value="#FFFFFF"/>
      <Setter Property="Foreground" Value="#1F2329"/>
      <Setter Property="BorderBrush" Value="#D0D3D9"/>
      <Setter Property="BorderThickness" Value="1"/>
      <Setter Property="FontFamily" Value="Microsoft YaHei UI, Segoe UI"/>
      <Setter Property="FontSize" Value="12"/>
      <Setter Property="Cursor" Value="Hand"/>
      <Setter Property="Template">
        <Setter.Value>
          <ControlTemplate TargetType="Button">
            <Border x:Name="Bd" Background="{TemplateBinding Background}" BorderBrush="{TemplateBinding BorderBrush}" BorderThickness="{TemplateBinding BorderThickness}" Padding="{TemplateBinding Padding}">
              <ContentPresenter HorizontalAlignment="Center" VerticalAlignment="Center"/>
            </Border>
            <ControlTemplate.Triggers>
              <Trigger Property="IsMouseOver" Value="True"><Setter TargetName="Bd" Property="Background" Value="#F2F3F5"/></Trigger>
              <Trigger Property="IsPressed" Value="True"><Setter TargetName="Bd" Property="Background" Value="#E5E6EB"/></Trigger>
            </ControlTemplate.Triggers>
          </ControlTemplate>
        </Setter.Value>
      </Setter>
    </Style>
  </Window.Resources>
  <Border Width="420" Background="#FFFFFF" BorderBrush="#E5E6EB" BorderThickness="1" Padding="24,20,24,18">
    <StackPanel Width="372">
      <StackPanel Orientation="Horizontal">
        <Border Width="3" Height="17" Background="#1F2329" Margin="0,3,10,0" VerticalAlignment="Top"/>
        <StackPanel>
          <TextBlock x:Name="Heading" Text="正在重启 DeepSeek Harness"
                     FontFamily="Microsoft YaHei UI, Segoe UI" FontSize="15" FontWeight="SemiBold"
                     Foreground="#1F2329" TextOptions.TextFormattingMode="Display" TextWrapping="NoWrap"/>
          <TextBlock x:Name="Subheading" Text="" Margin="0,3,0,0"
                     FontFamily="Microsoft YaHei UI, Segoe UI" FontSize="12"
                     Foreground="#646A73" TextOptions.TextFormattingMode="Display" TextWrapping="NoWrap"/>
        </StackPanel>
      </StackPanel>
      <StackPanel x:Name="StepsPanel" Margin="0,16,0,0">
        <DockPanel x:Name="Step1" Margin="0,0,0,7">
          <Border x:Name="Dot1" Width="7" Height="7" Background="#D0D3D9" Margin="1,6,12,0" VerticalAlignment="Top" HorizontalAlignment="Left"/>
          <TextBlock x:Name="StepText1" Text="准备" FontFamily="Microsoft YaHei UI, Segoe UI" FontSize="12" Foreground="#8A919E" TextOptions.TextFormattingMode="Display"/>
        </DockPanel>
        <DockPanel x:Name="Step2" Margin="0,0,0,7">
          <Border x:Name="Dot2" Width="7" Height="7" Background="#D0D3D9" Margin="1,6,12,0" VerticalAlignment="Top" HorizontalAlignment="Left"/>
          <TextBlock x:Name="StepText2" Text="关闭当前应用" FontFamily="Microsoft YaHei UI, Segoe UI" FontSize="12" Foreground="#8A919E" TextOptions.TextFormattingMode="Display"/>
        </DockPanel>
        <DockPanel x:Name="Step3" Margin="0,0,0,7">
          <Border x:Name="Dot3" Width="7" Height="7" Background="#D0D3D9" Margin="1,6,12,0" VerticalAlignment="Top" HorizontalAlignment="Left"/>
          <TextBlock x:Name="StepText3" Text="启动应用" FontFamily="Microsoft YaHei UI, Segoe UI" FontSize="12" Foreground="#8A919E" TextOptions.TextFormattingMode="Display"/>
        </DockPanel>
        <DockPanel x:Name="Step4" Margin="0,0,0,0">
          <Border x:Name="Dot4" Width="7" Height="7" Background="#D0D3D9" Margin="1,6,12,0" VerticalAlignment="Top" HorizontalAlignment="Left"/>
          <TextBlock x:Name="StepText4" Text="" FontFamily="Microsoft YaHei UI, Segoe UI" FontSize="12" Foreground="#8A919E" TextOptions.TextFormattingMode="Display"/>
        </DockPanel>
      </StackPanel>
      <TextBlock x:Name="Detail" Text="正在准备…" Margin="0,12,0,0"
                 FontFamily="Microsoft YaHei UI, Segoe UI" FontSize="12"
                 Foreground="#646A73" TextWrapping="Wrap" LineHeight="19"
                 TextOptions.TextFormattingMode="Display"/>
      <Border x:Name="BusyTrack" Height="3" Background="#EEF0F2" Margin="0,14,0,0" ClipToBounds="True">
        <Border x:Name="BusyBar" Width="84" Height="3" Background="#1F2329" HorizontalAlignment="Left">
          <Border.RenderTransform><TranslateTransform x:Name="BusyShift"/></Border.RenderTransform>
        </Border>
      </Border>
      <Border Height="1" Background="#E5E6EB" Margin="0,14,0,12"/>
      <Grid>
        <Grid.ColumnDefinitions><ColumnDefinition Width="*"/><ColumnDefinition Width="Auto"/></Grid.ColumnDefinitions>
        <TextBlock x:Name="Hint" Text="卡住时可直接点「后台运行」，不会中断更新" VerticalAlignment="Center"
                   FontFamily="Microsoft YaHei UI, Segoe UI" FontSize="11" Foreground="#8A919E"
                   TextWrapping="Wrap" LineHeight="16" Margin="0,0,12,0" TextOptions.TextFormattingMode="Display"/>
        <Button x:Name="BackgroundButton" Grid.Column="1" Style="{StaticResource GhostButton}" Content="后台运行" Padding="14,7" VerticalAlignment="Center"/>
      </Grid>
    </StackPanel>
  </Border>
</Window>
'@

$reader = New-Object System.Xml.XmlNodeReader ([xml]$xaml)
$window = [Windows.Markup.XamlReader]::Load($reader)
$heading = $window.FindName('Heading')
$subheading = $window.FindName('Subheading')
$detail = $window.FindName('Detail')
$hint = $window.FindName('Hint')
$button = $window.FindName('BackgroundButton')
$busyTrack = $window.FindName('BusyTrack')
$busyShift = $window.FindName('BusyShift')
$heading.Text = $Title

if ($Current -ne '' -and $Target -ne '') { $subheading.Text = 'v' + $Current + '  →  v' + $Target }
elseif ($Target -ne '') { $subheading.Text = '目标版本 v' + $Target }
if ($subheading.Text -eq '') { $subheading.Visibility = 'Collapsed' }

# Step labels and the state each step is waiting for.
if ($Mode -eq 'update') { $stepLabels = @('准备更新', '关闭当前应用', '安装新版本', '启动新版本') }
else { $stepLabels = @('准备重启', '关闭当前应用', '启动应用', '') }
$stepDots = New-Object System.Collections.ArrayList
$stepTexts = New-Object System.Collections.ArrayList
for ($i = 1; $i -le 4; $i++) {
  if ([string]::IsNullOrEmpty($stepLabels[$i - 1])) { $window.FindName(('Step' + $i)).Visibility = 'Collapsed'; continue }
  $txt = $window.FindName(('StepText' + $i))
  $txt.Text = $stepLabels[$i - 1]
  [void]$stepDots.Add($window.FindName(('Dot' + $i)))
  [void]$stepTexts.Add($txt)
}
$stepCount = $stepDots.Count
$brushDone = New-Object System.Windows.Media.SolidColorBrush ([System.Windows.Media.Color]::FromRgb(0x1F, 0x23, 0x29))
$brushActive = New-Object System.Windows.Media.SolidColorBrush ([System.Windows.Media.Color]::FromRgb(0x2F, 0x6B, 0xFF))
$brushPending = New-Object System.Windows.Media.SolidColorBrush ([System.Windows.Media.Color]::FromRgb(0xD0, 0xD3, 0xD9))
$brushTextActive = New-Object System.Windows.Media.SolidColorBrush ([System.Windows.Media.Color]::FromRgb(0x1F, 0x23, 0x29))
$brushTextDone = New-Object System.Windows.Media.SolidColorBrush ([System.Windows.Media.Color]::FromRgb(0x64, 0x6A, 0x73))
$brushTextPending = New-Object System.Windows.Media.SolidColorBrush ([System.Windows.Media.Color]::FromRgb(0x8A, 0x91, 0x9E))
function Set-Steps([int]$active) {
  for ($j = 0; $j -lt $stepCount; $j++) {
    if ($j -lt $active) {
      $stepDots[$j].Background = $brushDone; $stepTexts[$j].Foreground = $brushTextDone; $stepTexts[$j].FontWeight = [System.Windows.FontWeights]::Normal
    } elseif ($j -eq $active) {
      $stepDots[$j].Background = $brushActive; $stepTexts[$j].Foreground = $brushTextActive; $stepTexts[$j].FontWeight = [System.Windows.FontWeights]::SemiBold
    } else {
      $stepDots[$j].Background = $brushPending; $stepTexts[$j].Foreground = $brushTextPending; $stepTexts[$j].FontWeight = [System.Windows.FontWeights]::Normal
    }
  }
}

# Failure reason recorded by the update helper (dsh-menu-update-state.json).
function Get-FailureText {
  if ($Mode -ne 'update') { return '启动没有完成，请手动打开 DeepSeek Harness。' }
  $stateJson = if ($StateJson -ne '') { $StateJson } else { Join-Path $env:TEMP 'dsh-menu-update-state.json' }
  $record = $null
  try { $record = Get-Content -LiteralPath $stateJson -Raw -Encoding UTF8 -ErrorAction Stop | ConvertFrom-Json } catch { $record = $null }
  if ($null -eq $record) { return '更新没有完成，请重试；详情见 %TEMP% 下的 dsh-menu.log。' }
  $code = [string]$record.error
  $extra = [string]$record.errorDetail
  switch ($code) {
    'install-dir-in-use' { return '安装目录被其他程序占用，更新没有开始。请关闭可能监视或占用该目录的程序（例如 IDE 的文件监视、杀毒软件），然后重新尝试更新。' }
    'installer-did-not-apply' { return '安装器没能替换成新版本（' + $extra + '）。详情见 %TEMP% 下的 dsh-menu.log。' }
    'app-still-running' { return '旧的应用进程没有完全退出，更新没有开始。请稍后重试。' }
    'sha256-mismatch' { return '安装包校验失败，已删除，请重试。' }
    'hash-failed' { return '安装包校验失败，请重试。' }
    'installer-missing' { return '安装包文件不存在，请重试下载。' }
    'target-missing' { return '缺少目标版本信息，请重试。' }
    default { if ($extra -ne '') { return '更新没有完成：' + $extra + '。详情见 %TEMP% 下的 dsh-menu.log。' }; return '更新没有完成，请重试；详情见 %TEMP% 下的 dsh-menu.log。' }
  }
}

# Park the card off-screen until the app is actually going away.
$window.Left = -20000
$window.Top = 0

$busyMove = New-Object System.Windows.Media.Animation.DoubleAnimation(-84, 372, [System.Windows.Duration]([TimeSpan]::FromSeconds(1.25)))
$busyMove.RepeatBehavior = [System.Windows.Media.Animation.RepeatBehavior]::Forever
$busyShift.BeginAnimation([System.Windows.Media.TranslateTransform]::XProperty, $busyMove)

$script:minimized = $false
$script:failedState = $false
$script:closeRequested = $false
$button.Add_Click({
  if ($script:failedState) { $script:closeRequested = $true; return }
  $script:minimized = $true
  $window.Hide()
})
$heading.Add_MouseLeftButtonDown({ try { $window.DragMove() } catch { } })
$subheading.Add_MouseLeftButtonDown({ try { $window.DragMove() } catch { } })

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
$activeStep = 0
while (-not $done) {
  $window.Dispatcher.Invoke([System.Windows.Threading.DispatcherPriority]::Background, [Action]{})
  Start-Sleep -Milliseconds 60
  $raw = if (Test-Path -LiteralPath $StateFile) { Get-Content -LiteralPath $StateFile -Raw -ErrorAction SilentlyContinue } else { $null }
  $state = if ([string]::IsNullOrWhiteSpace($raw)) { $last } else { $raw.Trim() }
  if ([string]::IsNullOrWhiteSpace($state)) { $state = 'waiting' }

  if ($state -ne $last) {
    $last = $state
    $detail.Text = ''
    if ($Mode -eq 'update') {
      switch ($state) {
        'waiting'    { $detail.Text = '正在准备更新…'; $activeStep = 0 }
        'stopping'   { $detail.Text = '正在关闭当前窗口…'; $activeStep = 1 }
        'stopped'    { $detail.Text = '正在安装新版本，请稍候…'; $activeStep = 2 }
        'installing' { $detail.Text = '正在安装新版本，请稍候…'; $activeStep = 2 }
        'starting'   { $detail.Text = '正在启动新版本…'; $activeStep = 3 }
        'up'         { if (-not $script:failedState) { $detail.Text = '新版本已就绪…'; $activeStep = $stepCount } }
        'failed'     { $detail.Text = (Get-FailureText); $failedAt = Get-Date; $script:failedState = $true }
        default      { $detail.Text = '正在更新…' }
      }
    } else {
      switch ($state) {
        'waiting'  { $detail.Text = '正在准备重启…'; $activeStep = 0 }
        'stopping' { $detail.Text = '正在关闭当前窗口…'; $activeStep = 1 }
        'stopped'  { $detail.Text = '正在重新启动应用…'; $activeStep = 2 }
        'starting' { $detail.Text = '正在启动应用，请稍候…'; $activeStep = 2 }
        'up'       { if (-not $script:failedState) { $detail.Text = '窗口正在恢复…'; $activeStep = $stepCount } }
        'failed'   { $detail.Text = (Get-FailureText); $failedAt = Get-Date; $script:failedState = $true }
        default    { $detail.Text = '正在重启…' }
      }
    }
    Set-Steps $activeStep
    if ($state -eq 'failed') {
      $busyShift.BeginAnimation([System.Windows.Media.TranslateTransform]::XProperty, $null)
      $busyTrack.Visibility = 'Collapsed'
      $hint.Text = '应用会以当前版本重新打开；可点右侧按钮关闭本窗口'
      $button.Content = '关闭'
    }
  }

  # Take over exactly when the page's notice is about to vanish with its window.
  if (-not $centered -and ($state -eq 'stopping' -or $state -eq 'stopped')) {
    $window.Left = [Math]::Round(([System.Windows.SystemParameters]::PrimaryScreenWidth - $window.ActualWidth) / 2)
    $window.Top = [Math]::Round(([System.Windows.SystemParameters]::PrimaryScreenHeight - $window.ActualHeight) / 2)
    $centered = $true
    $centeredAt = Get-Date
  }

  $closeNow = $state -eq 'up'
  if ($closeNow -and $centered -and $null -ne $centeredAt -and
      ((Get-Date) - $centeredAt).TotalMilliseconds -lt 900) {
    $closeNow = $false
  }
  if (-not $closeNow -and $centered -and $state -ne 'failed' -and $null -ne $centeredAt -and
      ((Get-Date) - $centeredAt).TotalSeconds -ge 4) {
    $tick++
    if ($tick % 6 -eq 0) {
      $visible = Get-Process -Name $ProcessName -ErrorAction SilentlyContinue |
        Where-Object { $_.MainWindowHandle -ne 0 } | Select-Object -First 1
      if ($null -ne $visible) {
        $detail.Text = '窗口正在恢复…'
        $closeNow = $true
      }
    }
  }
  if ($closeNow -and $state -ne 'failed') {
    $done = $true
  }
  if ($script:closeRequested) { $done = $true }

  if (((Get-Date) - $started).TotalSeconds -gt 90 -and $state -ne 'failed') {
    $detail.Text = '时间较长，请稍候；若长时间没有进展，可查看 %TEMP% 下的 dsh-menu.log。'
  }
  if ($null -ne $failedAt -and ((Get-Date) - $failedAt).TotalSeconds -gt 60) { $done = $true }
  # A card orphaned before the job began must not linger forever.
  if ($state -eq 'waiting' -and ((Get-Date) - $started).TotalSeconds -gt 1800) { $done = $true }
  # Overall cap once centered: a helper that was killed mid-way cannot close the card.
  if ($centered -and $null -ne $centeredAt -and
      ((Get-Date) - $centeredAt).TotalSeconds -gt 300) {
    $done = $true
  }
}
$window.Close()