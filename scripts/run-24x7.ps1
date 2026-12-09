<#
  Ackermann Studio — 24/7 Notebook Server Watchdog (scripts/run-24x7.ps1)
  Keeps Office Dashboard (48300), LINE Bot Server (48310), and ngrok HTTPS Tunnel alive 24/7.
  Auto-restarts any process if it crashes. Portable across any drive/folder on your Notebook.
#>

$ErrorActionPreference = 'Continue'
$RootDir = Split-Path -Parent $PSScriptRoot
Set-Location $RootDir

function Read-DotEnv($path) {
  $map = @{}
  if (Test-Path $path) {
    foreach ($line in Get-Content $path) {
      $t = $line.Trim()
      if (-not $t -or $t.StartsWith('#')) { continue }
      $idx = $t.IndexOf('=')
      if ($idx -lt 1) { continue }
      $k = $t.Substring(0, $idx).Trim()
      $v = $t.Substring($idx + 1).Trim().Trim('"').Trim("'")
      $map[$k] = $v
    }
  }
  return $map
}

$envMap = Read-DotEnv (Join-Path $RootDir 'line-bot\.env')
$linePort = if ($envMap['LINE_BOT_PORT']) { $envMap['LINE_BOT_PORT'] } else { '48310' }
$staticDomain = $envMap['NGROK_STATIC_DOMAIN']

$ngrokArgs = if ($staticDomain) {
  "http --url=$staticDomain $linePort"
} else {
  "http $linePort"
}

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host " Ackermann Studio — 24/7 Server Watchdog" -ForegroundColor Cyan
Write-Host " Workspace : $RootDir" -ForegroundColor Gray
Write-Host " Dashboard : http://127.0.0.1:48300" -ForegroundColor Green
Write-Host " LINE Bot  : http://127.0.0.1:$linePort" -ForegroundColor Green
if ($staticDomain) {
  Write-Host " Webhook   : https://$staticDomain/webhook (PERMANENT)" -ForegroundColor Yellow
} else {
  Write-Host " Webhook   : Dynamic ngrok (set NGROK_STATIC_DOMAIN in line-bot\.env for permanent URL)" -ForegroundColor Yellow
}
Write-Host "==========================================================" -ForegroundColor Cyan

$jobs = @(
  @{ Name = 'OfficeDashboard'; File = 'node'; Args = "`"$RootDir\office-dashboard\server.mjs`""; Proc = $null },
  @{ Name = 'LineBotServer';   File = 'node'; Args = "`"$RootDir\line-bot\server.mjs`"";         Proc = $null },
  @{ Name = 'NgrokTunnel';     File = 'ngrok'; Args = $ngrokArgs;                                Proc = $null }
)

while ($true) {
  foreach ($j in $jobs) {
    if ($null -eq $j.Proc -or $j.Proc.HasExited) {
      $ts = Get-Date -Format 'yyyy-MM-dd HH:mm:ss'
      Write-Host "[$ts] Starting $($j.Name)..." -ForegroundColor Green
      try {
        $j.Proc = Start-Process -FilePath $j.File -ArgumentList $j.Args -WorkingDirectory $RootDir -PassThru -WindowStyle Minimized
      } catch {
        Write-Host "[$ts] Failed to start $($j.Name): $($_.Exception.Message)" -ForegroundColor Red
      }
    }
  }
  Start-Sleep -Seconds 5
}
