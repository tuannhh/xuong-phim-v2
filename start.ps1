# Mở Xưởng phim trên Windows (chạy thẳng trên máy — bản v2 không còn chạy bằng Docker):
#   start.cmd                 lần đầu tự cài phần mềm còn thiếu (setup.cmd), rồi mở trang web
$ErrorActionPreference = 'Stop'
$ROOT = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $ROOT
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$port = if ($env:PORT) { $env:PORT } else { '4730' }
$url = "http://localhost:$port"
# hỏi thử máy chủ bằng 127.0.0.1, KHÔNG bằng localhost: máy chủ chỉ nghe IPv4, còn PowerShell 5.1 thử ::1 trước và hết giờ
# (2 giây) → tưởng chưa mở, bật thêm bản thứ hai rồi treo (bẫy 42). Trình duyệt thì tự lùi về IPv4 nên mở $url vẫn được.
$api = "http://127.0.0.1:$port"
function Say($m) { Write-Host ""; Write-Host "> $m" -ForegroundColor Yellow }
function Job-Status {
  try { (Invoke-RestMethod "$api/api/job" -TimeoutSec 3).job.status } catch { $null }
}
function Server-Up { try { $null = Invoke-RestMethod "$api/api/job" -TimeoutSec 3; $true } catch { $false } }
# lối tắt chạy cửa sổ thu nhỏ: báo lỗi bằng hộp thoại (chờ Enter trong cửa sổ thu nhỏ = người dùng không thấy gì)
function Show-Error($m) {
  try { Add-Type -AssemblyName System.Windows.Forms; [void][System.Windows.Forms.MessageBox]::Show($m, 'Xưởng phim v2', 'OK', 'Error') }
  catch { Write-Host $m; Read-Host 'Enter để đóng' | Out-Null }
}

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
  if (Server-Up) { Start-Process $url } else {
    $why = (@(Get-Content (Join-Path $logDir 'xuong-phim-v2.err.log') -Tail 5 -Encoding UTF8 -ErrorAction SilentlyContinue) + @(Get-Content (Join-Path $logDir 'xuong-phim-v2.log') -Tail 3 -Encoding UTF8 -ErrorAction SilentlyContinue)) -join "`n"
    Show-Error "Xưởng phim chưa mở được.`n`n$why`n`nNhật ký: $logDir"
    exit 1
  }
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
