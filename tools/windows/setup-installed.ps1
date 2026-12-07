# Buoc cuoi cua bo cai XuongPhimV2-Setup.exe (va loi tat "Xuong phim v2 - cai lai thanh phan"). Chay lai bao nhieu lan cung duoc.
# Moi viec nam o tools/windows/after-install.mjs (chay bang Node di kem). File nay chi ASCII: PowerShell 5.1 doc file khong BOM theo ANSI.
#   -FromInstaller  bo cai goi: xong thi tu dong sau 10 giay, loi thi cho bam Enter
#   -Autostart -LumReels -LumEdit -Lemo   tuy chon da tick trong bo cai
param([switch]$FromInstaller, [switch]$Autostart, [switch]$LumReels, [switch]$LumEdit, [switch]$Lemo)
$ErrorActionPreference = 'Continue'
$Root = Resolve-Path (Join-Path $PSScriptRoot '..\..')
Set-Location $Root
$Host.UI.RawUI.WindowTitle = 'Cai dat Xuong phim v2'
# font mac dinh cua cua so lenh thieu chu co dau: Node in chu khong dau (tools/platform.mjs, XUONG_ASCII)
$env:XUONG_ASCII = '1'
$node = Join-Path $Root 'runtime\node\node.exe'
if (-not (Test-Path $node)) { $node = 'node' }
$a = @('tools\windows\after-install.mjs')
if ($Autostart) { $a += '--autostart' }
if ($LumReels) { $a += '--lumreels' }
if ($LumEdit) { $a += '--lumedit' }
if ($Lemo) { $a += '--lemo' }
& $node @a
$ok = $LASTEXITCODE -eq 0
if (-not $ok) { Write-Host "`nCon muc chua xong. Sua theo dong X o tren roi chay lai: menu Start > Xuong phim v2 - cai lai thanh phan" -ForegroundColor Yellow }
if ($FromInstaller) {
  if ($ok) { Write-Host 'Cua so tu dong sau 10 giay...'; Start-Sleep -Seconds 10 } else { Read-Host 'Nhan Enter de dong' | Out-Null }
}
if (-not $ok) { exit 1 }
