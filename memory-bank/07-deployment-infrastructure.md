# 07 — Cài đặt, cấu hình, triển khai

## Môi trường

| Môi trường | Trạng thái | Ghi chú |
|---|---|---|
| Máy cá nhân macOS Apple Silicon | Đang dùng | Node 24, pnpm 9, uv, ffmpeg 7, Claude Code CLI |
| Bộ cài một file | Windows `.exe` (Inno Setup) · macOS `.pkg` (Apple Silicon) | Mục "Bộ cài" bên dưới |
| Docker | **Đã bỏ ở v2 (2026-12-07)** | Chạy thẳng trên máy; lý do ở mục "Docker — đã bỏ" |
| Cloud Run | Chưa làm | **Không tự triển khai** — chỉ khi chủ dự án yêu cầu |

## Bộ cài một file (v2, 2026-12-07)

Người dùng chỉ chạy một file. Khung theo bộ cài TW Film Agent (`D:\MISA-project\phim-HDSD-tw\installer`) và tránh các lỗi nó đã gặp (bẫy TW #1, #23, #25–#28, #38, #41).

**Windows — `XuongPhimV2-Setup-<bản>.exe`** (`pnpm build:installer` = `tools/windows/build-installer.mjs` → `installer/xuong-phim-v2.iss`):
- Máy build cần Inno Setup 6 (`winget install JRSoftware.InnoSetup`, ISCC ở `%LOCALAPPDATA%\Programs\Inno Setup 6`), git, pnpm, uv. Thư mục build `XUONG_BUILD_DIR`, mặc định `D:\xuong-phim-v2-build` — script từ chối nếu nằm trong `D:\MISA-project` (Drive đồng bộ). `cache\` giữ bản tải về; `stage\` xoá sau mỗi lần.
- Kèm: mã nguồn (`git ls-files -co --exclude-standard`, bỏ `series/*` trừ video hướng dẫn) + font + kho SFX; node_modules pnpm **hoisted** + trình duyệt Remotion (bẫy 37); Node.js đúng bản máy build (zip chính thức, SHA-256) → `runtime\node`; pnpm 9.15.9 → `runtime\pnpm`; MinGit (SHA-256 GitHub) → `runtime\git`; ffmpeg full gyan.dev (SHA-256) + uv → `bin`; Python 3.12 riêng + .venv âm thanh → `runtime\python`, `.venv`; VieNeu 6566468 mang theo được → `VieNeu-TTS`; model → `hf-cache` (giữ khi gỡ). Build đọc thử một câu qua `tools/tts-vi/tts_vi.py` (config.env tạm, xoá trước khi đóng gói — config.env không bao giờ vào bộ cài).
- Không kèm: series/phim, cấu hình, khoá; Claude Code (cài lúc cài bằng npm đi kèm vào `runtime\claude`, `--allow-scripts`); thư viện lemo-opuscar (tài liệu CC BY-NC — không phân phối lại, luôn tải từ nguồn gốc lúc cài); phần sửa video tự quay (~6 GB, tuỳ chọn).
- Kèm sẵn (từ 08/12/2026): phong cách dựng sẵn = LumReels (MIT) ghim `LUM_REF` (v0.3.0) — `git clone` sạch từ GitHub, bỏ `.git` (bản kèm không tự cập nhật), `npm ci` bằng Node đi kèm, trình duyệt dựng hình HyperFrames (`hyperframes browser ensure` với `USERPROFILE` tạm) chép vào `lumreels\.browser` + `.xuong-browser.json`; `tools/lumreels-run.mjs` đặt `HYPERFRAMES_BROWSER_PATH` + `CHROME_PATH` từ đó → máy cài không cần Google Chrome. Bật thử máy chủ LumReels (cổng 4498) lúc dựng bộ cài. Cache `<build>\cache\lumreels-<ref>`.
- Bộ cài: AppId `{2B737928-9424-47AE-BFA9-774D6E5B386D}` (khác TW/v1), cài theo người dùng (không UAC), thư mục mặc định `<ổ không phải ổ hệ thống trống nhất>:\XuongPhimV2`; kiểm RAM ≥ 8 GB (`GetPhysicallyInstalledSystemMemory`), CPU ≥ 4 luồng, ổ ≥ 15 GB; chặn cài đè bản cũ (`installer/chan-cai-de.isi`, `/ALLOWDOWNGRADE=1`). Các trang bộ cài KHÔNG nêu tên LumReels / lemo (người dùng thấy là phong cách của Xưởng phim; ghi công trong ứng dụng + `lumreels\LICENSE`). Tuỳ chọn: biểu tượng, tự mở khi đăng nhập, "phần sửa video tự quay" (task `tuquay` → `-TuQuay` → `--tu-quay`) — BẮT BUỘC card NVIDIA: `HasNvidiaGpu()` (nvidia-smi.exe trong System32 hoặc WMI `Win32_VideoController`) chặn ở trang tuỳ chọn (hộp lỗi) và ở `PrepareToInstall` (cài im lặng), after-install kiểm lại; `XUONG_TEST_NO_NVIDIA=1` giả máy không card để kiểm thử. Thư viện lemo luôn tải (không có ô chọn) vào `<cài>\lemo-opuscar`, sparse như máy gốc (bỏ phim mẫu); `lemoLibDir()` (tools/output.mjs) = `LEMO_LIB` › `<xưởng>\lemo-opuscar` › `~/lemo-opuscar`. Sau khi chép: `tools/windows/setup-installed.ps1` (ASCII) → `tools/windows/after-install.mjs` (Node đi kèm, `XUONG_ASCII=1` in không dấu — bẫy TW #25): relocateVenv (bẫy 38), `config.env` trỏ VieNeu + `hf-cache`, thư mục phim `<cài>\Phim thành phẩm` (nếu chưa chọn), Claude Code, tuỳ chọn, doctor + đọc thử. Lối tắt: "Xưởng phim v2" (start.cmd: Node đi kèm, máy chủ chạy ẩn, log `%LOCALAPPDATA%\xuong-phim\xuong-phim-v2.log`), "… - cài lại thành phần", "Claude Code - đăng nhập". Gỡ: xoá phần sinh lại được (kể cả `lumreels\`, `lemo-opuscar\`), giữ `series\`, `Phim thành phẩm\`, `hf-cache\`.
- `tools/platform.mjs`: có `runtime\node\node.exe` = bản cài → đưa `bin`, `runtime\node`, `runtime\git\cmd`, `runtime\pnpm`, `runtime\claude` lên đầu PATH; có `runtime\python` → biến uv (bẫy 38).
- LumReels: `lumreelsDir()` (tools/output.mjs) = `LUMREELS_DIR` › `settings.json lumreelsDir` › `<xưởng>\lumreels` (kèm bộ cài) › `D:\MISA-project\lumreels` › `%LOCALAPPDATA%\LumReels\app`. `ensureLumreels()` (tools/lumreels-run.mjs) tự bật `server/server.mjs` của LumReels khi cần mà cổng 4400 chưa trả lời (khi máy chủ xưởng khởi động, trước job LumReels / video tự quay).
- Cài thử trên máy phát triển: đặt `XUONG_CONFIG_DIR` sang thư mục tạm (bẫy TW #40) và chọn thư mục cài ngoài Drive.

**macOS — `XuongPhimV2-<bản>-mac-arm64.pkg`** (Apple Silicon): `tools/mac/build-pkg.mjs` chạy trên Mac arm64 — MacBook M1 Pro ở nhà, hoặc GitHub Actions `.github/workflows/mac-installer.yml` (macos-15 — macos-14 GitHub đã bỏ, chạy tay hoặc khi đẩy tag `v*`; ra **bản nháp** trong Releases vì artifact của gói miễn phí giới hạn dung lượng; phút macOS tính gấp 10). Kèm như bản Windows trừ git; ffmpeg/ffprobe tĩnh arm64 của ffmpeg.martin-riedl.de (kiểm SHA-256 nếu trang có, bắt buộc có libass); uv tải từ GitHub (SHA-256); font + SFX sinh ngay khi build. Cài vào `/Users/Shared/XuongPhimV2`; `tools/mac/postinstall` (root) chuyển quyền cho người đang đăng nhập, chép "Xưởng phim v2.app" (launcher bật máy chủ nền + mở trang) vào /Applications, rồi chạy `after-install.mjs` bằng tài khoản người dùng (nhật ký `~/Library/Logs/xuong-phim-v2-cai-dat.log`); thư mục phim mặc định `~/Movies/Xưởng phim v2`. Chưa ký số / notarize (cần Apple Developer ID): lần đầu chuột phải → Mở.

## Cài trên máy mới (từ mã nguồn)

Lệnh cài một dòng (2026-12-01):

- Windows: `powershell -ExecutionPolicy Bypass -c "irm https://raw.githubusercontent.com/tuannhh/xuong-phim/main/install.ps1 | iex"`
- mac/Linux: `curl -fsSL https://raw.githubusercontent.com/tuannhh/xuong-phim/main/install.sh | bash`

Lệnh này làm lần lượt:

1. Hỏi thư mục đặt xưởng: biến `XUONG_DIR`, mặc định `~/Xuong-phim`.
2. Cài git nếu thiếu: Windows dùng winget; mac chạy `xcode-select --install` rồi bảo người dùng chạy lại; Linux dùng apt.
3. Tải mã nguồn bằng `git clone` (biến `XUONG_REPO`). Thư mục đã là repo thì `git pull --ff-only`. Thư mục đã có file lạ thì dừng.
4. Ghi `.xuong-mode=thang`.
5. Chạy `setup.ps1` / `setup.sh`.
6. Windows: tạo lối tắt "Xưởng phim.lnk" trên màn hình, trỏ tới `start.cmd`. Biến `XUONG_SHORTCUT=0` để bỏ bước này.

Hai ràng buộc khi sửa hai file bootstrap:

- `install.ps1` gói trong `& { }`, báo lỗi bằng `throw` và không dùng `exit`, để không đóng cửa sổ PowerShell.
- `install.ps1` **không được có BOM**: `irm` giữ BOM và `iex` báo lỗi cú pháp ở dòng đầu. Vì vậy file này chỉ dùng qua `irm | iex`; khi đã clone thì chạy `setup.cmd`.
- `install.sh` đặt toàn bộ code trong `main()` gọi ở dòng cuối. Câu hỏi đọc từ `/dev/tty`, vì stdin là nội dung script.

Bước đầu của `setup.ps1` / `setup.sh` là **chọn thư mục**. Người dùng tự đặt, không cố định ổ nào; Enter giữ mặc định. Hỏi ba điều:

- **Thư mục phim:** `XUONG_PHIM_DIR`, nếu không có thì `outputDir` trong settings.json, nếu không có thì `<cạnh thư mục xưởng>/Xưởng phim - Thành phẩm`. Giá trị được ghi bằng `setOutputDir` của `tools/output.mjs` ngay sau khi có Node.
- **Thư mục VieNeu:** `VIENEU_DIR`, nếu không có thì `VIENEU_DIR` trong config.env, nếu không có thì `<cạnh xưởng>/VieNeu-TTS`. Giá trị được truyền cho `tools/tts-vi/install.*` qua biến `VIENEU_DIR`.
- **Tự mở khi đăng nhập:** `XUONG_AUTOSTART=1|0`. Chọn có thì cuối bộ cài chạy `node tools/autostart.mjs on`.

Bộ cài không hỏi khi `XUONG_YES=1` hoặc khi không có bàn phím. Ổ nào còn dưới 10 GB trống thì cảnh báo.

Cách `tools/tts-vi/install.*` xử lý `config.env`:

- Khi tạo mới, ghi thêm `HF_HOME=<VIENEU_DIR>/hf-cache`, để model Hugging Face nằm cùng chỗ người dùng chọn thay vì `~/.cache` trên ổ hệ thống. `tts_vi.py load_config` đặt `os.environ["HF_HOME"]` trước khi nạp vieneu.
- Khi `config.env` đã có mà người dùng chọn thư mục khác, chỉ sửa dòng `VIENEU_DIR` và giữ nguyên khoá Gemini. Các máy cài trước đó không có `HF_HOME`, nên vẫn dùng `~/.cache/huggingface` như cũ.

Cài thủ công:

```bash
git clone https://github.com/tuannhh/xuong-phim.git ~/Xuong-phim
cd ~/Xuong-phim && bash setup.sh
```

`setup.sh` chạy lại bao nhiêu lần cũng được (bước nào có rồi thì bỏ qua):
1. macOS: Homebrew (thiếu thì chạy bộ cài chính thức — **hỏi mật khẩu máy**, nên người dùng phải tự chạy trong Terminal nếu Claude không chạy được) → `brew install` git, node, pnpm, uv, ffmpeg còn thiếu (Node < 20 cũng cài lại). Linux: apt cho git/ffmpeg/curl, uv qua script chính thức, Node phải có sẵn.
2. `pnpm install --frozen-lockfile` → `node tools/sync-fonts.mjs` → `uv sync` → kho SFX (nếu chưa có) → `pnpm exec remotion browser ensure` (Chrome headless ~85 MB).
3. `bash tools/tts-vi/install.sh`: clone VieNeu-TTS về thư mục đã chọn (mặc định `<cạnh xưởng>/VieNeu-TTS`; ghim 6566468 = 3.8.5), `uv sync`, tạo `tools/tts-vi/config.env` từ mẫu, tạo lệnh `~/.local/bin/tts-vi`, chạy thử (lần đầu tải model Hugging Face). Biến: `VIENEU_DIR`, `VIENEU_REF`, `TTS_BIN_DIR`.
4. Gắn skill: `~/.claude/skills/series` → `<repo>/skill` (không ghi đè nếu đó là thư mục thật).
5. Claude Code CLI: có rồi thì bỏ qua, chưa có thì `npm install -g @anthropic-ai/claude-code`. Đăng nhập (`claude` → `/login`) người dùng tự làm.
6. `node tools/doctor.mjs` in bảng kiểm tra.

Biến bỏ bước: `XUONG_SKIP_TTS=1`, `XUONG_SKIP_SKILL=1`, `XUONG_SKIP_CLAUDE=1`.

**Mở bằng Claude Desktop:** `.claude/settings.json` có hook `SessionStart` chạy `node tools/doctor.mjs --hook`: đủ thì im lặng, thiếu thì báo Claude chạy `bash setup.sh`. `.claude/launch.json` có cấu hình `xuong-phim` để Claude mở trang web trong khung trình duyệt (khi phiên mở đúng thư mục xưởng).

- Lần đầu render, Remotion dùng Chrome đã tải ở bước 2; `build/`, `out/` không commit → máy mới phải dựng lại MP4 (voice đã commit nên không đọc lại).
- Engine phụ tuỳ chọn: plugin lemo-opuscar (`claude plugin marketplace update lemolab && claude plugin update lemo-opuscar@lemolab`, thư viện ở `~/lemo-opuscar`).

## Cấu hình

**Commit được:** `bible.json`/`brief.json` từng series; `tools/tts-vi/config.example.env`.

**Không commit (đã gitignore):**

| Mục | Ý nghĩa | Bắt buộc? |
|---|---|---|
| `tools/tts-vi/config.env` | Giọng mặc định, thứ tự engine, đường dẫn file khoá Gemini | Có (install.sh tạo từ mẫu) |
| File khoá Gemini API / service account | Dự phòng giọng đọc | Không — chỉ cần nếu muốn Gemini |
| `series/*/.studio/gop-y.md` | Góp ý tạm từ trang web | — |
| `~/.config/xuong-phim/google.json` | OAuth client + token Google Drive (quyền 600) | Không — chỉ khi dùng Drive |
| `~/.config/xuong-phim/settings.json` | Thư mục phim chung (trang Thiết lập) | Không — mặc định `~/Movies/Xưởng phim` |
| `series/*/tu-lieu/`, `series/*/.studio/tu-lieu/` | Tư liệu người dùng + bản đọc | — |
| `series/*/episodes/*/out/export.json` | Đường dẫn bản chép trong thư mục phim của máy này | — |
| `series/*/.studio/drive.json`, `out/drive.json` | id thư mục/file Drive gắn với tài khoản trên máy này | — |

**Biến môi trường:** `PORT` (trang web, mặc định 4730 ở v2), `STUDIO_CLAUDE_BIN` (đường dẫn lệnh claude), `STUDIO_CLAUDE_MODEL` (model cho bước sáng tác), `GEMINI_API_KEY` (ghi đè file khoá), `LEMO_LIB` (thư viện lemo-opuscar), `LEMO_MY_STYLES` (thư mục phong cách của tôi, mặc định `~/lemo-my-styles`), `XUONG_SERIES_DIR` (chỉ cho kiểm thử API), `XUONG_CONFIG_DIR` (thư mục cấu hình), `XUONG_OUTPUT_DIR` (thư mục phim, ghi đè trang Thiết lập), `XUONG_OUTPUT_HOST_PATH` (đường dẫn hiển thị khác đường dẫn ghi — giữ cho tương thích), `STUDIO_GOOGLE_BASE` (chỉ để kiểm thử với máy chủ Google giả lập), `XUONG_GL` (`angle`/`swangle`/`default` — cách Chrome vẽ khung; mặc định `angle` trên Windows), `XUONG_CONCURRENCY` (số luồng vẽ, số hoặc `50%`; mặc định nửa số nhân, 2–8).

## Docker — đã bỏ ở v2 (2026-12-07)

Chủ dự án quyết định bỏ hẳn cách chạy bằng Docker ở v2: đã xoá `Dockerfile`, `docker-compose.yml`, `docker/`, `.env.example`, `.dockerignore`, lệnh `Mo Xuong phim (Docker - Windows).cmd`; `start.sh` / `start.ps1` chỉ còn chạy thẳng (không hỏi, không còn `.xuong-mode`/`--chon`); máy chủ luôn nghe `127.0.0.1`; bỏ biến `XUONG_DOCKER` và mọi nhánh mã theo nó (nút "Mở thư mục", khoá thư mục phim, gợi ý `.env`).

Lý do (đo 2026-11-22, Mac Apple Silicon): Docker trên Mac/Windows chạy trong máy ảo, không GPU — giọng VieNeu chậm ~8×, vẽ khung ~1,8×; v2 lại cần LumReels (GPU) và lemo/Claude chạy thẳng trên máy. Cách cài cho người dùng thay bằng bộ cài một file (mục "Bộ cài").

`v1` (`D:\MISA-project\xuong-phim`) vẫn giữ Docker — không sửa v1.

## Cloud Run (đánh giá 2026-11-22, chưa làm — không tự triển khai)

**Cloud Run — làm được nhưng không hợp với thiết kế hiện tại; cần sửa trước:**
1. Không có đăng nhập: trang web giả định chỉ chủ máy truy cập. Lên mạng phải có xác thực (IAP / Google login nội bộ) — bắt buộc.
2. Ổ đĩa tạm: Cloud Run xoá file khi instance tắt, nhiều instance không chung file → cần Cloud Storage (gắn FUSE) hoặc lưu kết quả lên bucket.
3. Việc nền dài (render 1–2 phút, Claude viết kịch bản vài phút, đọc voice) chạy sau khi trả lời request → phải bật CPU luôn cấp phát, `max-instances=1` (trạng thái việc giữ trong bộ nhớ), hoặc tách render thành Cloud Run Jobs.
4. Tài nguyên: VieNeu + Chrome cần khoảng 4 vCPU / 8–16 GB RAM; image vài GB; nạp model ~10 giây mỗi lần gọi.
5. Claude chạy ngầm trên cloud cần khoá API riêng và vẫn chạy được lệnh shell trong container (quyền `acceptEdits` + danh sách lệnh) — chấp nhận được trong container cô lập, nhưng phải có hạn mức chi phí.
6. Gemini dự phòng lại dễ hơn trên Cloud Run (dùng service account của dịch vụ, không cần file khoá).

**Khuyến nghị:** cài thẳng trên máy cá nhân/máy nội bộ (bộ cài hoặc `setup.cmd` / `setup.sh`). Chỉ lên Cloud Run khi có nhiều người cùng dùng, và làm đủ 1–3 trước.

## Việc còn treo

- Máy hiện tại: lệnh `tts-vi` vẫn trỏ tới bản cũ `~/tools/tts-vi/` (cùng nội dung với `tools/tts-vi/tts_vi.py` lúc chép 2026-11-22). Sửa một bên phải chép sang bên kia, hoặc chạy `install.sh` để trỏ về repo.
- Google Drive mới kiểm thử với máy chủ Google giả lập (OAuth + PKCE, tải lên theo khúc, ghi đè, tạo lại thư mục, làm mới/thu hồi token). Chưa chạy với Google thật vì cần người dùng tạo OAuth client trong Google Cloud.
- `setup.sh` mới chạy thử trên máy đã có Homebrew/Node/uv/ffmpeg (bước cài các phần mềm đó chưa chạy thật trên máy trắng).
- **GPU:** trên Mac Remotion `chromiumOptions.gl='angle'` chậm hơn với SVG/CSS của xưởng (trên Windows thì ngược lại: ANGLE qua Direct3D nhanh ~1,7× → bật mặc định cho win32, xem bẫy 29; ghi đè `XUONG_GL`, số luồng `XUONG_CONCURRENCY`), `swangle` chậm hơn nhiều; mã hoá phần cứng (VideoToolbox) không đổi gì vì nút thắt là vẽ khung. VieNeu mặc định ONNX Runtime CPU; nhánh GPU cần PyTorch CUDA (card NVIDIA, Windows/Linux, `vieneu[gpu]`) — chưa thử.

## Cài thẳng trên máy khác (2026-11-22)

- `setup.sh` hỗ trợ macOS (Homebrew), Linux apt (Ubuntu/Debian) và Windows qua WSL2 Ubuntu. Nhánh Linux cài bộ gói hệ thống (ffmpeg, thư viện Chrome headless, font emoji; `libasound2t64` trên Ubuntu 24.04), Node 24 bản chính thức vào `~/.local` nếu máy chưa có Node ≥ 20, pnpm 9.15.9, uv. WSL: cảnh báo khi repo nằm ở `/mnt/…` (ổ Windows, rất chậm).
- Ghim phiên bản: `pnpm-lock.yaml` (`--frozen-lockfile`), `uv.lock`, VieNeu `VIENEU_REF=6566468` (3.8.5), Remotion 4.0.290 tự tải Chrome headless đúng bản.
- Cuối `setup.sh` chạy `node tools/doctor.mjs --thu` (= `pnpm thu-may`): chép tập mẫu `tools/selftest/thu-may` (3 cảnh, 4 câu, nam + nữ, có link misa.vn) vào thư mục tạm, dựng `all` bản đầy đủ 1080×1920 với `XUONG_OUTPUT_DIR` trỏ vào thư mục tạm (không lọt vào thư mục phim thật), báo thời gian giọng / vẽ / tổng so với máy gốc (MacBook Pro M1 Pro: 12 + 12 → 28 giây), rồi xoá thư mục tạm. Giọng không chạy bằng VieNeu → cảnh báo. Bỏ qua bằng `XUONG_SKIP_THU=1`.

## Mở xưởng

- `bash start.sh` / `start.cmd` (→ `start.ps1`): cổng đang có xưởng thì chỉ mở trình duyệt (không đụng việc đang `running`/`stopping`); máy thiếu gì (`doctor`) thì chạy `setup.sh` / `setup.ps1`; rồi chạy `node tools/web/server.mjs`.
- Windows chạy thẳng không cần WSL (2026-11-25): `setup.cmd` → `setup.ps1` (winget: Git, Node ≥ 20, uv, ffmpeg; pnpm 9.15.9 bằng npm; pnpm install, font, uv sync, SFX, Chrome headless — tự giải nén lại từ zip nếu thiếu `chrome-headless-shell.exe`; `tools/tts-vi/install.ps1` cài VieNeu ghim 6566468 và tạo `config.env`; Claude CLI; `doctor` + `--thu`). `.gitattributes`: `.cmd` và `.ps1` CRLF (`.ps1` có BOM UTF-8 để PowerShell 5.1 đọc đúng tiếng Việt). Tự mở khi đăng nhập: `.vbs` trong thư mục Startup. Chi tiết bẫy: `09-technical-traps.md` mục 27.

**Tự mở khi bật máy (2026-11-23):** `tools/autostart.mjs` — macOS LaunchAgent `~/Library/LaunchAgents/vn.xuong-phim.web.plist` (RunAtLoad, KeepAlive khi thoát lỗi, PATH gom node/claude/codex/uv/ffmpeg/tts-vi/pnpm vì launchd không đọc .zshrc, log `~/Library/Logs/xuong-phim.log`); Linux systemd user `~/.config/systemd/user/xuong-phim.service`. Cổng đã bận (EADDRINUSE): bản chạy tay thoát mã 0; bản tự mở (`XUONG_AUTOSTART=1`) đứng chờ, thử lại mỗi 10 giây, bản kia tắt là tự nhận cổng (KeepAlive luôn bật). Sửa mã máy chủ xong: chặn `/api/job` rồi `node tools/autostart.mjs restart` (launchctl kickstart -k).

**Chạy khi bật máy, chưa cần đăng nhập (Windows, 2026-11-25):** trang Thiết lập → "Chạy ngay khi bật máy" hoặc `node tools/autostart.mjs boot-on|boot-off` (Windows hỏi UAC). Tác vụ Task Scheduler `Xuong phim` (v2: `Xuong phim v2`, cấu hình `~/.config/xuong-phim-v2`, log `xuong-phim-v2-nen.log`): kích hoạt lúc khởi động (+20 s), S4U (tài khoản người dùng, không lưu mật khẩu, chỉ dùng tài nguyên trên máy), không giới hạn thời gian, tự chạy lại 5 lần mỗi phút nếu chết; hành động `node.exe tools\boot.mjs <~/.config/xuong-phim>`; cấu hình `~/.config/xuong-phim/chay-nen.json` (root, PATH, PORT, nhật ký `%LOCALAPPDATA%\xuong-phim\xuong-phim-nen.log`). Bản "khi đăng nhập" (.vbs) vẫn giữ làm dự phòng: lên sau thì đứng chờ cổng. `node tools/autostart.mjs restart` khi có tác vụ = `schtasks /end` + `/run`. Nên để máy không ngủ.
**Điều khiển từ xa:** bot Telegram (cấu hình `~/.config/xuong-phim/telegram.json`, chứa mã bot — ngoài repo) cần Internet ra `api.telegram.org`, không cần mở cổng. Biến kiểm thử: `XUONG_TELEGRAM_BASE`.

## Tự cập nhật từ GitHub (v2, 2026-12-10)

Theo TW Film Agent (`tools/updater.mjs` + `tools/apply-update.mjs`), chỉ cho bản cài Windows (máy có `.git` → "cập nhật bằng git pull").
- **Phát hành**: `pnpm build:installer` ngoài bộ cài còn ra `XuongPhimV2-app-<bản>.tar.gz` (mã nguồn + `.app-files.txt` + `.xuong-build.json`; không có node_modules, series), `XuongPhimV2-modules-<lock12>.tar.gz` (node_modules — dựng lại chỉ khi pnpm-lock đổi) và `update.json` (format 1, version, lockHash, build{node,vieneu,lumreels}, minFrom 2.1.0, app/modules {name,size,sha256}). Tạo bản nháp: `gh release create v<bản> --draft --title … --notes … <exe> <app.tar.gz> <modules.tar.gz> update.json`. **Chủ dự án tự bấm Publish** (`/releases/latest` không thấy bản nháp). Tăng `version` trong package.json trước mỗi lần dựng.
- **Repo riêng tư** (`tuannhh/xuong-phim-v2`): mỗi máy cần GitHub token fine-grained chỉ quyền Contents: Read-only của repo này, dán ở Thiết lập › Cập nhật › Nguồn cập nhật. Lưu `~/.config/xuong-phim-v2/cap-nhat-cai-dat.json` (600). Tải asset qua API (`Accept: application/octet-stream`).
- **Máy chủ**: kiểm 20 s sau khi mở rồi 6 giờ một lần (tắt được); có bản mới → báo Telegram một lần; bật "tự cài khi rảnh" → cài khi không có việc, hàng đợi trống, 10 phút không dựng; bản đã cài hỏng một lần thì không tự cài lại.
- **Cần bộ cài đầy đủ** khi bản mới đổi Node / VieNeu / LumReels đi kèm (so `.xuong-build.json` của máy với `update.json`), khi bản đang cài < minFrom, hoặc bản cài cũ chưa có `.xuong-build.json` (2.0.x).
- **Thay file** (`apply-update.mjs` của BẢN MỚI, chép ra `.cap-nhat/apply.mjs`, mở qua WMI để không chết theo tác vụ): chờ máy chủ cũ nhả cổng → cất file theo `.app-files.txt` cũ+mới vào `.cap-nhat/backup-<bản cũ>` → đặt file mới (node_modules chỉ khi có gói thư viện) → mở lại đúng cách cũ (tác vụ bật máy `schtasks /run`, `.vbs` khi đăng nhập, hoặc Start-Process ẩn như start.ps1) → chờ `/api/health` báo bản mới (2 phút, máy chủ thoát sớm thì thôi chờ) → không lên thì tắt, trả file cũ, mở lại bản cũ. Thành công: ghi DisplayVersion vào khoá gỡ cài đặt (chỉ khi InstallLocation trùng thư mục), dọn backup. Kết quả: `~/.config/xuong-phim-v2/cap-nhat.json`, nhật ký `<cài>\.cap-nhat\apply.log`.
- **Không bao giờ đụng**: series/, thu-lemo/, hf-cache/, VieNeu-TTS/, runtime/, bin/, .venv/, lumreels/, lemo-opuscar/, node_modules (trừ gói thư viện), `tools/tts-vi/config.env`, `remotion/custom/index.ts` đã có (bảng đăng ký cảnh riêng AI viết trên máy).
- **Kiểm chứng 10/12/2026**: bản cài giả (`D:\xuong-phim-v2-build\thu-cap-nhat`, cổng 4738, `XUONG_UPDATE_FEED`): 2.1.0 → 2.1.1 lên sau ~4 s (giữ config.env, cảnh riêng, thư viện); 2.1.2 có máy chủ hỏng → tự trả lại 2.1.1 sau ~7 s. Kiểm thử tự động `tools/test/cap-nhat.test.mjs`.
- Bộ cài: `[InstallDelete]` + `[UninstallDelete]` xoá `.cap-nhat`.

## Sửa lỗi mang từ TW Film Agent (v2, 2026-12-10)
- Thiếu thư viện Visual C++ (máy sạch, VieNeu báo "DLL load failed"): bộ cài kèm 5 DLL VC143 ở `tools/py/vcrt` (build-installer chép từ Visual Studio Build Tools; không có thì dừng); `tts_vi.py` nạp trước numpy.
- PATH thiếu (máy chủ chạy từ Task Scheduler / Explorer): `fixWinPath()` trong `tools/platform.mjs` ghép PATH registry + WinGet + nodejs + npm + ~/.local/bin + System32.
- Cửa sổ đen nháy lên khi máy chủ chạy lệnh con: `tools/win-hide.mjs` (import đầu tiên ở boot/server/ep) chèn `windowsHide: true`.
- Claude Code trên Windows dùng PowerShell: `ai.mjs withPowerShell()` thêm luật `PowerShell(...)` song song mỗi luật `Bash(...)`.
- Link Google Drive: nhận link không có https://, /u/1/, drive.usercontent; báo lỗi dễ hiểu (`drive.linkProblem`).
- `autostart restart` chờ cổng nhả (≤ 15 s) trước khi mở lại; `writeJSON` ghi nguyên tử + thử lại khi EPERM/EBUSY (phần mềm diệt virus giữ file).
