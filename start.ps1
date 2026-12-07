# Mở Xưởng phim trên Windows (chạy thẳng trên máy — bản v2 không còn chạy bằng Docker):
#   start.cmd                 lần đầu tự cài phần mềm còn thiếu (setup.cmd), rồi mở trang web
$ErrorActionPreference = 'Stop'
$ROOT = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $ROOT
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$port = if ($env:PORT) { $env:PORT } else { '4730' }
$url = "http://localhost:$port"
function Say($m) { Write-Host ""; Write-Host "> $m" -ForegroundColor Yellow }
function Job-Status {
  try { (Invoke-RestMethod "$url/api/job" -TimeoutSec 2).job.status } catch { $null }
}
function Server-Up { try { $null = Invoke-RestMethod "$url/api/job" -TimeoutSec 2; $true } catch { $false } }

# Cổng đang bận: Xưởng phim đã mở sẵn (có thể đang dựng dở — không dừng nó)
if (Server-Up) {
  $st = Job-Status
  if ($st -eq 'running' -or $st -eq 'stopping') { Write-Host "Xưởng phim đang chạy một việc (dựng phim / viết kịch bản) ở $url." }
  else { Write-Host "Xưởng phim đang mở sẵn ở $url." }
  Start-Process $url
  exit 0
}
# Bản cài bằng bộ cài .exe (XuongPhimV2-Setup.exe): chạy bằng Node đi kèm, máy chủ chạy ẩn (không giữ cửa sổ lệnh), rồi mở trình duyệt
$bundledNode = Join-Path $ROOT 'runtime\node\node.exe'
if (Test-Path $bundledNode) {
  & $bundledNode tools/doctor.mjs | Out-Null
  if ($LASTEXITCODE -ne 0) { & (Join-Path $ROOT 'tools\windows\setup-installed.ps1') }
  $logDir = Join-Path $env:LOCALAPPDATA 'xuong-phim'
  New-Item -ItemType Directory -Force $logDir | Out-Null
  Start-Process -FilePath $bundledNode -ArgumentList 'tools/web/server.mjs' -WorkingDirectory $ROOT -WindowStyle Hidden `
    -RedirectStandardOutput (Join-Path $logDir 'xuong-phim-v2.log') -RedirectStandardError (Join-Path $logDir 'xuong-phim-v2.err.log')
  for ($i = 0; $i -lt 60 -and -not (Server-Up); $i++) { Start-Sleep -Milliseconds 500 }
  if (Server-Up) { Start-Process $url } else { Write-Host "Xưởng phim chưa mở được — xem $logDir\xuong-phim-v2.err.log"; Read-Host 'Enter để đóng' | Out-Null; exit 1 }
  exit 0
}
& node tools/doctor.mjs | Out-Null
if ($LASTEXITCODE -ne 0) {
  Say 'Máy chưa cài đủ — chạy setup (lần đầu 10–20 phút)'
  & (Join-Path $ROOT 'setup.ps1')
}
Say "Mở Xưởng phim: $url  (dừng: Ctrl+C)"
Start-Job { Start-Sleep 3; Start-Process $using:url } | Out-Null
& node tools/web/server.mjs
