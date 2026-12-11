; Bộ cài Windows của Xưởng phim v2 (Inno Setup 6). Không dịch tay: chạy `node tools/windows/build-installer.mjs`
; (chuẩn bị mã nguồn, thư viện, Node.js, Git, ffmpeg, uv, Python, VieNeu-TTS, model rồi gọi ISCC với các /D bên dưới).
; Theo khung bộ cài TW Film Agent (D:\MISA-project\phim-HDSD-tw\installer) — AppId riêng, không đụng bộ cài TW / Xưởng phim v1.
;
; Bộ cài:
;   1. Kiểm tra máy: Windows 10 1809+ 64-bit, RAM, số luồng CPU, dung lượng ổ trống ở thư mục chọn; chặn cài đè bản cũ lên bản mới.
;   2. Chép mọi thứ đã kèm (không cần winget, không cần quyền quản trị).
;   3. Chạy tools\windows\setup-installed.ps1 -FromInstaller (+ tuỳ chọn đã tick): sửa đường dẫn Python theo thư mục cài, cấu hình giọng,
;      thư mục phim, cài Claude Code bằng npm đi kèm (cần mạng), tải thư viện phong cách điện ảnh, phần sửa video tự quay nếu chọn
;      (chỉ máy có card NVIDIA), kiểm tra + đọc thử một câu.
; Các trang của bộ cài không nêu tên nguồn của phong cách (người dùng thấy đó là phong cách của Xưởng phim); ghi công + giấy phép
; nằm trong ứng dụng và thư mục cài (lumreels\LICENSE). lemo-opuscar có tài liệu CC BY-NC nên không đóng gói, chỉ tải lúc cài.
; File này lưu UTF-8 có BOM (Inno đọc đúng tiếng Việt).

#ifndef AppVersion
  #define AppVersion "2.1.0"
#endif
#ifndef Stage
  #define Stage "D:\xuong-phim-v2-build\stage"
#endif
#ifndef OutDir
  #define OutDir "D:\xuong-phim-v2-build"
#endif
#ifndef RemotionVer
  #define RemotionVer "?"
#endif
#ifndef NodeVer
  #define NodeVer "?"
#endif
#ifndef GitVer
  #define GitVer "?"
#endif
#ifndef FfmpegVer
  #define FfmpegVer "?"
#endif
#ifndef VieneuRef
  #define VieneuRef "?"
#endif
#ifndef StyleCount
  #define StyleCount "140+"
#endif

[Setup]
AppId={{2B737928-9424-47AE-BFA9-774D6E5B386D}
AppName=Xưởng phim v2
AppVersion={#AppVersion}
AppVerName=Xưởng phim v2 {#AppVersion}
AppPublisher=MISA
DefaultDirName={code:DefaultDir}
DefaultGroupName=Xưởng phim v2
DisableProgramGroupPage=yes
; cài theo người dùng, không hỏi quyền quản trị: mọi phần mềm đi kèm nằm trong thư mục ứng dụng
PrivilegesRequired=lowest
MinVersion=10.0.17763
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
; chỗ cho Claude Code cài sau khi chép file + chỗ dựng phim
ExtraDiskSpaceRequired=1073741824
OutputDir={#OutDir}
OutputBaseFilename=XuongPhimV2-Setup-{#AppVersion}
SetupIconFile={#Stage}\app\assets\app.ico
UninstallDisplayIcon={app}\assets\app.ico
UninstallDisplayName=Xưởng phim v2
Compression=lzma2/max
SolidCompression=yes
LZMAUseSeparateProcess=yes
LZMANumBlockThreads=4
WizardStyle=modern
DirExistsWarning=no
UsePreviousAppDir=yes
CloseApplications=no

[Languages]
Name: "vi"; MessagesFile: "compiler:Default.isl"

[Messages]
ButtonBack=< &Quay lại
ButtonNext=&Tiếp >
ButtonInstall=&Cài đặt
ButtonCancel=Huỷ
ButtonFinish=&Hoàn tất
ButtonBrowse=&Chọn…
ButtonWizardBrowse=&Chọn…
ButtonYes=&Có
ButtonNo=&Không
ButtonOK=OK
ExitSetupTitle=Thoát cài đặt
ExitSetupMessage=Chưa cài xong. Thoát bây giờ thì Xưởng phim chưa dùng được.%n%nVẫn thoát?
WinVersionTooLowError=Xưởng phim v2 cần %1 bản %2 trở lên. Không cài được trên máy này.
OnlyOnTheseArchitectures=Xưởng phim v2 chỉ cài được trên Windows 64-bit. Không cài được trên máy này.
DiskSpaceWarningTitle=Không đủ dung lượng
DiskSpaceWarning=Cần ít nhất %1 KB trống để cài, ổ đã chọn chỉ còn %2 KB.%n%nVẫn tiếp tục?
SetupWindowTitle=Cài đặt %1
WelcomeLabel1=Cài đặt [name]
WelcomeLabel2=Bộ cài sẽ cài [name/ver] — xưởng làm series phim ngắn cho mạng xã hội — kèm sẵn {#StyleCount} phong cách hình dựng sẵn, Remotion {#RemotionVer} và trình duyệt render, ffmpeg {#FfmpegVer}, giọng đọc VieNeu-TTS ({#VieneuRef}) và model, Node.js {#NodeVer}, Git {#GitVer}, Python. Tải thêm khi cài (cần mạng): Claude Code cho các nút AI (~200 MB) và thư viện 99 phong cách điện ảnh.%n%nLần đầu mất khoảng 10–15 phút.
SelectDirLabel3=Ứng dụng, các series, phim thành phẩm và model giọng đọc nằm trong thư mục này. Cần tối thiểu 15 GB trống, nên có 30 GB.
SelectDirBrowseLabel=Bấm Tiếp để dùng thư mục này, hoặc bấm Chọn… để chọn thư mục khác.
SelectDirDesc=Chọn nơi cài Xưởng phim v2
SelectDirLabel1=Cài [name] vào thư mục:
SelectTasksDesc=Tuỳ chọn thêm
SelectTasksLabel2=Chọn những việc bộ cài làm thêm, rồi bấm Tiếp.
ReadyLabel1=Sẵn sàng cài [name].
ReadyLabel2a=Bấm Cài đặt. Sau khi chép file, một cửa sổ lệnh sẽ mở để làm nốt (cài Claude Code, tải thư viện phong cách, kiểm tra, đọc thử giọng); đừng đóng cửa sổ đó.
InstallingLabel=Đang cài [name]…
FinishedHeadingLabel=Đã cài xong [name]
FinishedLabel=Đã cài [name]. Mở bằng biểu tượng "Xưởng phim v2" (trang web http://localhost:4730).%n%nLần đầu: mở "Claude Code - đăng nhập" trong menu Start để đăng nhập một lần (cho các nút AI).%n%nCửa sổ cài báo còn mục chưa xong: chạy "Xưởng phim v2 - cài lại thành phần" trong menu Start.
ClickFinish=Bấm Hoàn tất để đóng.

[Tasks]
Name: "desktopicon"; Description: "Tạo biểu tượng trên màn hình nền"
Name: "autostart"; Description: "Tự mở Xưởng phim khi đăng nhập Windows"; Flags: unchecked
Name: "tuquay"; Description: "Cài thêm phần sửa video tự quay (tải thêm ~6 GB khi cài, 10–30 phút) — BẮT BUỘC máy có card đồ hoạ NVIDIA"; Flags: unchecked

[InstallDelete]
; phần mềm kèm bộ cài thay hẳn bản cũ khi cài đè (giữ series, phim, model, Claude Code đã cài)
Type: filesandordirs; Name: "{app}\node_modules"
Type: filesandordirs; Name: "{app}\VieNeu-TTS"
Type: filesandordirs; Name: "{app}\.cap-nhat"
Type: filesandordirs; Name: "{app}\.venv"
Type: filesandordirs; Name: "{app}\bin"
Type: filesandordirs; Name: "{app}\runtime\node"
Type: filesandordirs; Name: "{app}\runtime\git"
Type: filesandordirs; Name: "{app}\runtime\pnpm"
Type: filesandordirs; Name: "{app}\runtime\python"
Type: filesandordirs; Name: "{app}\lumreels\node_modules"
Type: filesandordirs; Name: "{app}\lumreels\.browser"

[Files]
Source: "{#Stage}\app\*"; DestDir: "{app}"; Flags: recursesubdirs createallsubdirs ignoreversion
#ifdef NodeSrc
Source: "{#NodeSrc}\*"; DestDir: "{app}\runtime\node"; Flags: recursesubdirs createallsubdirs ignoreversion
#endif
#ifdef PnpmSrc
Source: "{#PnpmSrc}\*"; DestDir: "{app}\runtime\pnpm"; Flags: recursesubdirs createallsubdirs ignoreversion
#endif
#ifdef GitSrc
Source: "{#GitSrc}\*"; DestDir: "{app}\runtime\git"; Flags: recursesubdirs createallsubdirs ignoreversion
#endif
#ifdef FfmpegSrc
Source: "{#FfmpegSrc}\*"; DestDir: "{app}\bin"; Flags: ignoreversion
#endif
#ifdef UvSrc
Source: "{#UvSrc}\*"; DestDir: "{app}\bin"; Flags: ignoreversion
#endif
#ifdef AppPySrc
Source: "{#AppPySrc}\*"; DestDir: "{app}\runtime\python"; Flags: recursesubdirs createallsubdirs ignoreversion
#endif
#ifdef AppVenvSrc
Source: "{#AppVenvSrc}\*"; DestDir: "{app}\.venv"; Flags: recursesubdirs createallsubdirs ignoreversion
#endif
#ifdef VieneuSrc
Source: "{#VieneuSrc}\*"; DestDir: "{app}\VieNeu-TTS"; Excludes: "\.git\*"; Flags: recursesubdirs createallsubdirs ignoreversion
#endif
#ifdef LumSrc
; phong cách hình dựng sẵn (LumReels, MIT — LICENSE trong thư mục) + trình duyệt dựng hình riêng (.browser)
Source: "{#LumSrc}\*"; DestDir: "{app}\lumreels"; Excludes: "\.git\*"; Flags: recursesubdirs createallsubdirs ignoreversion
#endif
#ifdef HfSrc
; model: giữ khi gỡ (đỡ chép lại ~1 GB), không ghi đè nếu đã có
Source: "{#HfSrc}\*"; DestDir: "{app}\hf-cache\hub"; Excludes: "\.locks\*"; Flags: recursesubdirs createallsubdirs onlyifdoesntexist uninsneveruninstall
#endif

[Icons]
Name: "{autoprograms}\Xưởng phim v2"; Filename: "{app}\start.cmd"; WorkingDir: "{app}"; IconFilename: "{app}\assets\app.ico"; Flags: runminimized
Name: "{autoprograms}\Xưởng phim v2 - cài lại thành phần"; Filename: "{app}\tools\windows\setup-installed.cmd"; WorkingDir: "{app}"; IconFilename: "{app}\assets\app.ico"
Name: "{autoprograms}\Claude Code - đăng nhập"; Filename: "{app}\tools\windows\claude-login.cmd"; WorkingDir: "{app}"
Name: "{autodesktop}\Xưởng phim v2"; Filename: "{app}\start.cmd"; WorkingDir: "{app}"; IconFilename: "{app}\assets\app.ico"; Flags: runminimized; Tasks: desktopicon

[Run]
Filename: "powershell.exe"; Parameters: "-NoProfile -ExecutionPolicy Bypass -File ""{app}\tools\windows\setup-installed.ps1"" -FromInstaller {code:SetupArgs}"; WorkingDir: "{app}"; StatusMsg: "Đang làm nốt: Claude Code, kiểm tra, đọc thử giọng (xem cửa sổ lệnh)…"; Flags: waituntilterminated
Filename: "{app}\start.cmd"; WorkingDir: "{app}"; Description: "Mở Xưởng phim v2"; Flags: postinstall nowait skipifsilent runminimized

[UninstallRun]
; tắt tự mở khi đăng nhập. Chế độ "chạy khi bật máy" (cần quyền quản trị) thì tắt ở trang Thiết lập trước khi gỡ.
Filename: "{app}\runtime\node\node.exe"; Parameters: "tools\autostart.mjs off"; WorkingDir: "{app}"; Flags: runhidden skipifdoesntexist; RunOnceId: "autostart-off"

[UninstallDelete]
; phần sinh lại được; GIỮ series\, Phim thành phẩm\, hf-cache\ (phim và model của người dùng)
Type: filesandordirs; Name: "{app}\node_modules"
Type: filesandordirs; Name: "{app}\VieNeu-TTS"
Type: filesandordirs; Name: "{app}\.venv"
Type: filesandordirs; Name: "{app}\bin"
Type: filesandordirs; Name: "{app}\runtime"
Type: filesandordirs; Name: "{app}\.build"
Type: filesandordirs; Name: "{app}\lumreels"
Type: filesandordirs; Name: "{app}\.cap-nhat"
Type: filesandordirs; Name: "{app}\lemo-opuscar"
Type: files; Name: "{app}\tools\tts-vi\config.env"

[Code]
const
  GB = 1073741824;
  MIN_RAM_GB = 8;
  MIN_CPU = 4;
  REC_CPU = 8;
  MIN_DISK_GB = 15;
  REC_DISK_GB = 30;
  NL = #13#10;

type
  TMemoryStatusEx = record
    dwLength: Cardinal;
    dwMemoryLoad: Cardinal;
    ullTotalPhys: Int64;
    ullAvailPhys: Int64;
    ullTotalPageFile: Int64;
    ullAvailPageFile: Int64;
    ullTotalVirtual: Int64;
    ullAvailVirtual: Int64;
    ullAvailExtendedVirtual: Int64;
  end;

function GlobalMemoryStatusEx(var lpBuffer: TMemoryStatusEx): BOOL;
  external 'GlobalMemoryStatusEx@kernel32.dll stdcall';
function GetPhysicallyInstalledSystemMemory(var TotalKB: Int64): BOOL;
  external 'GetPhysicallyInstalledSystemMemory@kernel32.dll stdcall';
function GetDriveType(lpRootPathName: String): UINT;
  external 'GetDriveTypeW@kernel32.dll stdcall';

// chỉ ổ cứng gắn trong máy (DRIVE_FIXED = 3): thẻ nhớ / USB (2), ổ mạng (4), CD (5) rút ra hoặc đổi là xưởng mất (bẫy 46)
function IsFixedDrive(Dir: String): Boolean;
begin
  Result := GetDriveType(AddBackslash(ExtractFileDrive(Dir))) = 3;
end;

// RAM lắp trên máy (GB): đọc dung lượng thanh RAM — RAM "dùng được" ít hơn nên máy 16 GB bị báo nhầm thiếu (bẫy TW #38).
// Không viết "BOOL and (KB > 0)": Inno báo Type mismatch — tách hai if lồng nhau.
function RamGB(): Integer;
var
  M: TMemoryStatusEx;
  KB: Int64;
begin
  Result := 0;
  KB := 0;
  if GetPhysicallyInstalledSystemMemory(KB) then
    if KB > 0 then
    begin
      Result := Round(KB / 1048576);
      Exit;
    end;
  M.dwLength := 64;
  if GlobalMemoryStatusEx(M) then Result := Trunc(M.ullTotalPhys / GB + 0.9);
end;

function CpuThreads(): Integer;
begin
  Result := StrToIntDef(GetEnv('NUMBER_OF_PROCESSORS'), 0);
end;

function FreeGB(Dir: String): Integer;
var
  Free, Total: Int64;
  Drive: String;
begin
  Result := -1;
  Drive := ExtractFileDrive(Dir);
  if Drive = '' then Exit;
  if GetSpaceOnDisk64(AddBackslash(Drive), Free, Total) then Result := Free div GB;
end;

function NeedGB(Dir: String): Integer;
begin
  Result := MIN_DISK_GB;
  if DirExists(AddBackslash(Dir) + 'VieNeu-TTS') then Result := MIN_DISK_GB - 5;
end;

function DiskError(Dir: String): String;
var
  F: Integer;
begin
  Result := '';
  F := FreeGB(Dir);
  if (F >= 0) and (F < NeedGB(Dir)) then
    Result := 'Ổ ' + ExtractFileDrive(Dir) + ' chỉ còn ' + IntToStr(F) + ' GB trống. Xưởng phim v2 cần tối thiểu ' + IntToStr(NeedGB(Dir)) +
      ' GB (ứng dụng, giọng đọc, model, thư viện và chỗ để dựng phim), nên có ' + IntToStr(REC_DISK_GB) + ' GB.' + NL + NL +
      'Chọn thư mục ở ổ khác, hoặc dọn bớt ổ này rồi chạy lại bộ cài.';
end;

// Tham số cho setup-installed.ps1 theo các mục đã tick
function SetupArgs(Param: String): String;
begin
  Result := '';
  if WizardIsTaskSelected('autostart') then Result := Result + ' -Autostart';
  if WizardIsTaskSelected('tuquay') then Result := Result + ' -TuQuay';
end;

// Card đồ hoạ NVIDIA: nvidia-smi.exe của driver (System32) hoặc tên card trong WMI (Win32_VideoController).
// XUONG_TEST_NO_NVIDIA=1: giả máy không có card (kiểm thử nhánh từ chối trên máy có card).
function HasNvidiaGpu(): Boolean;
var
  Locator, Service, Items, Item: Variant;
  I: Integer;
  S: String;
begin
  Result := False;
  if GetEnv('XUONG_TEST_NO_NVIDIA') = '1' then Exit;
  if FileExists(ExpandConstant('{sys}\nvidia-smi.exe')) then
  begin
    Result := True;
    Exit;
  end;
  try
    Locator := CreateOleObject('WbemScripting.SWbemLocator');
    Service := Locator.ConnectServer('.', 'root\CIMV2');
    Items := Service.ExecQuery('SELECT Name, AdapterCompatibility FROM Win32_VideoController');
    for I := 0 to Items.Count - 1 do
    begin
      Item := Items.ItemIndex(I);
      S := '';
      if not VarIsNull(Item.Name) then S := Item.Name;
      if not VarIsNull(Item.AdapterCompatibility) then S := S + ' ' + Item.AdapterCompatibility;
      if Pos('NVIDIA', Uppercase(S)) > 0 then
      begin
        Result := True;
        Exit;
      end;
    end;
  except
    Log('Không đọc được danh sách card đồ hoạ: ' + GetExceptionMessage);
  end;
end;

function NoNvidiaMsg(): String;
begin
  Result := 'Máy này không có card đồ hoạ NVIDIA. Phần sửa video tự quay cần card NVIDIA nên không cài được trên máy này.';
end;

// Chặn cài đè bản cũ lên bản mới (bẫy TW #41)
#include "chan-cai-de.isi"

function InitializeSetup(): Boolean;
var
  Ram, Cpu: Integer;
begin
  Result := True;
  if BlockedByNewerVersion('{#AppVersion}') then
  begin
    Result := False;
    Exit;
  end;
  Ram := RamGB();
  Cpu := CpuThreads();
  if (Ram > 0) and (Ram < MIN_RAM_GB) then
  begin
    SuppressibleMsgBox('Máy có ' + IntToStr(Ram) + ' GB RAM. Xưởng phim v2 cần tối thiểu ' + IntToStr(MIN_RAM_GB) +
      ' GB để đọc giọng và dựng phim.' + NL + NL + 'Không cài được trên máy này.', mbCriticalError, MB_OK, IDOK);
    Result := False;
    Exit;
  end;
  if (Cpu > 0) and (Cpu < MIN_CPU) then
  begin
    SuppressibleMsgBox('CPU của máy có ' + IntToStr(Cpu) + ' luồng. Xưởng phim v2 cần tối thiểu ' + IntToStr(MIN_CPU) + ' luồng (nên có ' + IntToStr(REC_CPU) +
      ').' + NL + NL + 'Không cài được trên máy này.', mbCriticalError, MB_OK, IDOK);
    Result := False;
    Exit;
  end;
  if (Cpu > 0) and (Cpu < REC_CPU) then
    if SuppressibleMsgBox('Máy đủ để cài nhưng CPU chỉ có ' + IntToStr(Cpu) + ' luồng (nên có ' + IntToStr(REC_CPU) + '): đọc giọng và dựng phim sẽ chậm hơn.' + NL + NL +
      'Vẫn cài?', mbConfirmation, MB_YESNO, IDYES) = IDNO then Result := False;
end;

function NextButtonClick(CurPageID: Integer): Boolean;
var
  Err: String;
  F: Integer;
begin
  Result := True;
  // cài im lặng: không mở hộp (MsgBox không bị /SUPPRESSMSGBOXES tắt → treo) — PrepareToInstall dừng cài + ghi lỗi
  if (CurPageID = wpSelectTasks) and not WizardSilent and WizardIsTaskSelected('tuquay') then
    if not HasNvidiaGpu() then
    begin
      MsgBox(NoNvidiaMsg() + NL + NL + 'Bỏ chọn mục "Cài thêm phần sửa video tự quay" để tiếp tục.', mbCriticalError, MB_OK);
      Result := False;
      Exit;
    end;
  if CurPageID = wpSelectDir then
  begin
    Err := DiskError(WizardDirValue);
    if Err <> '' then
    begin
      MsgBox(Err, mbCriticalError, MB_OK);
      Result := False;
      Exit;
    end;
    F := FreeGB(WizardDirValue);
    if (F >= 0) and (F < REC_DISK_GB) then
      Result := MsgBox('Ổ ' + ExtractFileDrive(WizardDirValue) + ' còn ' + IntToStr(F) + ' GB trống: cài được, nhưng mỗi phim cần thêm vài GB khi dựng (nên có ' +
        IntToStr(REC_DISK_GB) + ' GB).' + NL + NL + 'Vẫn cài vào đây?', mbConfirmation, MB_YESNO) = IDYES;
  end;
end;

// Chạy cả khi cài im lặng (/VERYSILENT): thiếu chỗ thì dừng trước khi chép file
function PrepareToInstall(var NeedsRestart: Boolean): String;
begin
  Result := DiskError(ExpandConstant('{app}'));
  if (Result = '') and not IsFixedDrive(ExpandConstant('{app}')) then
    Result := 'Ổ ' + ExtractFileDrive(ExpandConstant('{app}')) + ' là thẻ nhớ, USB hoặc ổ mạng — rút ra hay đổi thẻ là Xưởng phim không mở được. Quay lại và chọn thư mục trên ổ cứng của máy (ví dụ C:\XuongPhimV2 hoặc D:\XuongPhimV2).';
  if Result = '' then
    if WizardIsTaskSelected('tuquay') then
      if not HasNvidiaGpu() then Result := NoNvidiaMsg();
end;

// Thư mục mặc định: ổ cứng gắn trong (không phải ổ hệ thống, không phải thẻ nhớ / USB / ổ mạng) còn nhiều chỗ trống nhất, tối thiểu MIN_DISK_GB; không có thì ổ hệ thống.
function DefaultDir(Param: String): String;
var
  I: Integer;
  Drive, Sys: String;
  Free, Total, Best: Int64;
begin
  Sys := Uppercase(Copy(ExpandConstant('{sd}'), 1, 1));
  Result := ExpandConstant('{sd}') + '\XuongPhimV2';
  Best := MIN_DISK_GB * Int64(GB);
  for I := Ord('C') to Ord('Z') do
  begin
    Drive := Chr(I);
    if (Drive <> Sys) and DirExists(Drive + ':\') and IsFixedDrive(Drive + ':\') then
      if GetSpaceOnDisk64(Drive + ':\', Free, Total) and (Free > Best) then
      begin
        Best := Free;
        Result := Drive + ':\XuongPhimV2';
      end;
  end;
end;
