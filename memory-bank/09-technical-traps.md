# 09 — Bẫy kỹ thuật

## 1. `at` của nhãn bật vừa là thời điểm vừa là vị trí
**Triệu chứng:** `mix.py` lỗi `TypeError: unsupported operand type(s) for *: 'NoneType' and 'int'`; nhãn bật không chạy.
**Nguyên nhân:** pop có `at: [x, y]` (vị trí) bị `storyTimes` coi là thời điểm → NaN.
**Xử lý:** `shared/reveal.mjs` chỉ coi `at` là giây khi `typeof it.at === 'number'`.
**Bài học:** trường đa nghĩa phải kiểm kiểu ở mọi nơi đọc; hình và SFX dùng chung một hàm thời gian.

## 2. Thẻ trong màn hình điện thoại bị ép chồng nhau
**Nguyên nhân:** flex co phần tử con. **Xử lý:** bọc mỗi mục bằng div `flex: 'none'` (`renderItem` trong `story.tsx`).

## 3. Kiểm tra bố cục báo nhầm chữ bị cuộn dưới đầu điện thoại
**Xử lý:** `LayoutProbe` bỏ qua chữ nằm hoàn toàn ngoài vùng `overflow: hidden` của tổ tiên. **Bài học:** đo theo vùng nhìn thấy thật, không theo hộp phần tử.

## 4. Nhân vật dẫn chuyện nhép miệng khi đọc lời dẫn
**Xử lý:** dòng không có speaker được đánh dấu `narr`; miệng ép về 0.

## 5. Phim ngắn hơn mục tiêu
**Nguyên nhân:** voice VieNeu nhanh. **Xử lý:** `pad` từng cảnh trong `episode.json`, đặt `target` sát thực tế.

## 6. `claude -p` báo "OAuth session expired"
**Triệu chứng:** nút AI lỗi ngay trong vài trăm ms, `is_error: true` dù `subtype: success`.
**Nguyên nhân:** lệnh claude trên máy hết phiên đăng nhập (không do biến môi trường — đã thử môi trường sạch, vẫn lỗi).
**Xử lý:** `claude` → `/login`. Máy chủ coi `result.is_error` là lỗi (dù mã thoát có thể là 0) và hiện hướng dẫn.

## 7. Tư thế nhân vật trông kỳ (tay "like" giống ngón giữa, giơ hai tay)
**Bài học từ chủ dự án:** không giơ hai tay quá đầu, không gập khuỷu tay lộ liễu; tư thế `like` đã vẽ lại thành ngón cái dày trên nắm tay nghiêng nhưng vẫn chưa thật rõ — tránh dùng ở cận cảnh.

## 8. Nhãn trong `<label>` bấm vào làm bật nút đầu tiên
**Nguyên nhân:** `<label>` bọc nhóm nút → bấm chữ tiêu đề kích hoạt nút đầu. **Xử lý:** `lab()` trong `web/index.html` chỉ dùng `<label>` khi bọc input/select/textarea, còn lại dùng `<div>`.

## 9. Hai bản `tts_vi.py`
Máy gốc chạy bản `~/tools/tts-vi/`, repo có bản `tools/tts-vi/`. Sửa một bên phải đồng bộ bên kia (xem `07`).

## 10. `pnpm setup` không chạy script "setup" của repo
**Triệu chứng:** tài liệu cũ ghi `pnpm setup`, chạy xong không cài gì của xưởng.
**Nguyên nhân:** `setup` là lệnh có sẵn của pnpm (cấu hình PNPM_HOME), được ưu tiên hơn script cùng tên.
**Xử lý:** cài bằng `bash setup.sh` (hoặc `pnpm run setup`). **Bài học:** không đặt tên script trùng lệnh có sẵn của pnpm/npm (setup, install, add, update…), hoặc luôn gọi bằng `pnpm run`.

## 11. Khung trình duyệt của Claude Desktop đọc `launch.json` theo thư mục của phiên
Phiên mở ở `~` đọc `~/.claude/launch.json` (có cấu hình `xuong-series`); phiên mở ở thư mục xưởng đọc `.claude/launch.json` của repo (cấu hình `xuong-phim`). Thêm cấu hình tạm để thử phải thêm đúng file, xong thì gỡ.

## 12. Kiểm thử Drive bằng máy chủ giả lập không được ghi vào series thật
Thử Drive giả lập (`STUDIO_GOOGLE_BASE`) mà dùng series thật sẽ để lại `.studio/drive.json` và `out/drive.json` trỏ tới link giả → trang báo "đã đẩy" sai. Thử trên series tạm và xoá hai file đó sau khi thử.

## 13. Ảnh tư liệu bị cắt mất nội dung
Cảnh `photo` dùng `object-fit: cover`: ảnh ngang trong khung gần vuông (9:16) bị cắt hai bên. Luôn đặt `ratio` = cao/rộng (index.md có kích thước) để khung theo đúng tỉ lệ ảnh; ảnh có chữ/biểu đồ thì thêm `fit: "contain"`.

## 14. Tư liệu nằm ngoài thư mục gắn vào Docker (chỉ v1 — v2 đã bỏ Docker)
Trong Docker, đường dẫn trên máy chỉ đọc được nếu nằm trong `TU_LIEU_DIR` (gắn cùng đường dẫn, chỉ-đọc). Đường dẫn khác → bước chuẩn bị báo "Không thấy trên máy … (trong Docker chỉ thấy thư mục đã gắn qua TU_LIEU_DIR)". Cách khác: kéo thả file vào form.

## 15. Tên file tải lên thành file ẩn
Làm sạch tên phải bỏ dấu chấm đầu SAU khi thay ký tự cấm + gộp khoảng trắng; làm trước thì `../../x` thành `.. x` (file ẩn, không hiện trong danh sách).

## 16. `fs.cpSync` hỏng khi chạy trong Docker trên Mac (v2 không còn Docker; `copyDir` trong `tools/lib.mjs` vẫn giữ vì vô hại)
Bản native `fs.cpSync(..., {recursive:true})` của Node 24 trên thư mục gắn từ macOS (Docker Desktop) tạo file với quyền chỉ-ghi (`--w-------`) rồi báo `EACCES` → dựng phim trong container lỗi ở `preparePublic`. `copyFileSync` từng file thì chạy được. Luôn dùng `copyDir()` trong `tools/lib.mjs`, không dùng `fs.cpSync`.

## 17. Tay cử chỉ "bị ngược" (mở ra sau lưng)
Tư thế trong `POSES` viết một chiều (tay chính là `R` = bên phải khung vẽ). Trước đây vẽ nguyên như vậy bất kể nhân vật đang quay về đâu: người ngồi bên trái nói với người bên phải dùng `giai-thich` thì tay trái mở ngang sang trái — mặt quay phải, tay vung ra sau lưng; người đứng bên phải dùng `chi` thì chỉ ra ngoài khung hình. Nay `orientPose(pose, dir, fold)` trong `remotion/kit/Character.tsx` tự xoay: một tay mở nằm phía xa → lật trái–phải cả tư thế; hai tay mở + đang nói với bạn diễn → tay phía xa gập trước bụng (`FAR_FOLD`). `dir` do cảnh truyền qua `face` (bạn diễn gần nhất, CỐ ĐỊNH cả cảnh — đừng lấy theo người đang nói kẻo tay giật khi đổi người nói) hoặc `aim` (một mình, lệch bên → quay vào giữa, không gập).
- Chỉ lật cử chỉ đưa tay NGANG (`armOpen`: cổ tay ra ngoài ≥ 0.25 và ngang ngực–bụng). Tay giơ thẳng cạnh vai (`chao`, `vui`, `like`) không lật: lật sang phía bạn diễn làm hai bàn tay chạm nhau ở cảnh cận (đã thử, hỏng).
- Lắc tay khi nói và vẫy tay đi theo tay chính sau khi lật (`mir`, `gL`/`gR`) — thêm tư thế có cử chỉ thì giữ cặp này.
- `flip` lật cả khung vẽ nên `look`/`turn`/`face`/`aim` (tính theo màn hình) phải nhân `sx` trong `Person`; quên là nhân vật lật nhìn và đưa tay ngược phía.
- Bảng soát: `pnpm series characters <slug> --huong` → `characters-huong.png` (không commit).

## 18. Ba lỗi vẽ làm cánh tay trông "ngược" (chủ dự án báo hai lần, 22/11/2026)
Sửa hướng cử chỉ (bẫy 17) chưa đủ — cùng lỗi "tay ngược" còn do chính cách vẽ cánh tay trong `Arm` (`remotion/kit/Character.tsx`):
1. **Thứ tự lớp**: trước đây vẽ cẳng tay rồi mới vẽ bắp tay + tay áo đè lên → tay giơ lên (ôm đầu, nghĩ, nghe máy, vẫy) trông như luồn ra SAU vai/tay áo. Nay bắp tay + tay áo vẽ trước (`upper`), cẳng tay + bàn tay vẽ sau (`fore`), mỗi nhóm một lượt viền–tô riêng; đoạn cuối bắp tay được tô đè lại (`kJ`) để không lộ nét viền đầu tròn cẳng tay ở khuỷu. Đừng gộp lại một `Two`.
2. **Phía ngón cái**: trước đây đoán theo góc cẳng tay ("vào trong / lên trên") → bàn tay xoè có lúc ra hình bàn tay bên kia, và có thể nhảy phía khi tay lắc. Nay bàn tay xoè (`open`, `palm`) luôn vẽ nhìn từ mu bàn tay, ngón cái cố định theo TAY (`tx = side`). Không vẽ nếp lòng bàn tay nữa.
3. **Dáng chữ L sát sườn**: ghim khuỷu sát sườn (`LOW`) rồi bẻ cẳng tay ngang ra ngoài trông như gãy khuỷu. Tay MỞ RA phía ngoài dùng khuỷu `OUT` (bắp tay nghiêng ~20°), cổ tay ra xa hơn, góc khuỷu rộng; `LOW` chỉ dùng cho tay gập vào trong / tay nghỉ. `om-dau`: khuỷu đưa ngang ra, bàn tay lên đầu.
Chủ dự án đã xem 3 phương án A/B/C trên cùng một cảnh và yêu cầu áp cả ba. Soát bằng `pnpm series characters <slug>` (nhìn thẳng) và `--huong` (quay phải/trái).

## 19. Khởi động lại (trước đây: dựng lại Docker) cắt ngang việc người dùng đang chạy
22/11/2026: lệnh kiểm tra `/api/job` in ra `running` nhưng chuỗi lệnh vẫn chạy tiếp `docker compose up -d` → việc "Dựng phim" tập 1 người dùng vừa bấm bị giết ở bước voice (5/29 câu). Phải bấm dựng lại. Luật 19 trong `11-coding-rules.md`.

## 20. Tiến độ dựng phim đứng yên trên trang (phim vẫn dựng bình thường)
22/11/2026 tập 1 đứng "render 35%" nhiều phút trong khi khung hình vẫn ra đều. Hai lỗi chồng nhau trong `tools/render.mjs`:
1. Chỉ in khi `p % 5 === 0` — `onProgress` của Remotion nhảy cóc (36 → 38 → 41…), lỡ mốc là không in nữa. Nay in khi qua mốc (`b > last`, với `b = p - p % 5`), kèm `khung x/y` để thấy máy còn chạy.
2. In bằng `\r`: máy chủ web (`pipeLines`) cắt theo dòng nên phần sau `\r` cuối cùng nằm chờ trong bộ đệm tới lần in sau → trang luôn chậm một nhịp, và mốc cuối không bao giờ hiện. Nay `progressLine()`: `\r` khi stdout là terminal, `\n` khi là pipe. Dòng tiến độ mới vẫn phải bắt đầu bằng `render <số>` / `ảnh <số>` để `logLine` ghi đè dòng cũ thay vì thêm dòng.

## 21. Đọc sai tên miền và viết tắt tiếng Anh
22/11/2026: "misa.vn" đọc sai, "MISA JSC", "APK" đọc lệch. Nguyên nhân: luật url cũ đánh vần cả cụm theo chữ cái tiếng Việt, và lexicon chạy SAU luật url nên tên thương hiệu trong link không được thay; series tự phiên âm kiểu "jây", "ây pi kê". Nay lexicon tính trước luật url, tên miền đọc theo bảng `TLD`, viết tắt theo `EN_LETTER`. Đừng thêm phiên âm vào `bible.pronounce` cho từ chung — thêm vào `tools/tts/lexicon.json` + ca trong `tools/tts/test.mjs`. Luật VOICE_OFF_TTS_RULES v5 đã duyệt (MISA JSC → "Công ty Cổ phần mi xa") thắng — chạy `node tools/tts/test.mjs` sau mỗi lần sửa.

## 22. Outro "Tập sau: Tập sau: …"
Outro cũ tự ghi tiền tố "Tập sau:" trong khi Claude cũng viết "Tập sau: …" vào `next` → lặp chữ. Hơn nữa người dùng chỉ duyệt một số tập và đăng không theo thứ tự nên "tập sau" thường sai. Đã bỏ hẳn `next` khỏi outro; `check` báo lỗi nếu còn `props.next`, cảnh báo câu có "tập sau/tập tới/tập tiếp theo". (Nhãn "TẬP n/N" ở đầu phim vẫn theo số tập của kế hoạch.)

## 23. Hàng đợi và khởi động lại / nút Dừng
Hàng đợi nằm trong máy chủ + `queue.json`. Khởi động lại khi đang dựng → tập dở quay lại đầu hàng và hàng TẠM DỪNG (cố ý). Nút Dừng cũng tạm dừng cả hàng — nếu không, dừng một tập lại tự nhảy sang tập kế, người dùng tưởng nút hỏng. `replaceChildren` với phần tử `null` in ra chữ "null" → luôn `.filter(Boolean)`.

## 24. Codex không vẽ được storyboard
`codex exec` chạy trong hộp cát macOS (seatbelt): Chrome headless chết ngay (`bootstrap_check_in … Permission denied`), Remotion bundler không mở được cổng (`listen EPERM`). Đừng chuyển Codex sang `danger-full-access` để chữa — máy chủ tự vẽ storyboard sau khi Codex xong (`codexFollowUp`) và đưa lỗi bố cục lại cho Codex.

## 25. "9:16" bị đọc thành "chín giờ mười sáu phút"
Luật giờ trong `normalize.mjs` bắt cả tỉ lệ khung hình. Luật `ratio` (đứng trước luật giờ) đọc "khung / tỉ lệ / định dạng / khổ 9:16 hoặc 16:9" → "chín trên mười sáu…"; giờ thật ("lúc 9:16") vẫn đọc là giờ.

## 26. Chụp màn hình bị lệch vùng zoom
Trang có `scroll-behavior: smooth` → đo vị trí ngay sau `scrollTo` là đo giữa lúc đang cuộn. `tools/huong-dan/chup.mjs` ép cuộn tức thì (`behavior: 'instant'`) và ẩn `#jobpill`; email (tài khoản Drive) bị thay bằng `tai-khoan@…` trước khi chụp.

## 27. Chạy trên Windows (không WSL)
Bốn bẫy đã gặp khi đưa xưởng chạy thẳng trên Windows: (1) so sánh `import.meta.url` với chuỗi `file://` + `process.argv[1]` luôn sai (URL là `file:///C:/…`) → script chạy rồi thoát im lặng, không báo lỗi — dùng `isMain()` trong `tools/platform.mjs`. (2) `spawn('claude'|'pnpm'|'npx'|'tts-vi')` không tìm được shim `.cmd`/`.ps1` của npm (CreateProcess chỉ tìm `.exe`) và `which` không có → dùng `which()`/`spawnBin()`: lần theo shim tới `.exe` hoặc `.js` thật rồi chạy bằng node, không qua shell (đối số có xuống dòng/ngoặc kép của `claude -p` sẽ hỏng nếu qua `cmd /c`). (3) Python in tiếng Việt qua ống bị lỗi `cp1252` → đặt `PYTHONUTF8=1` (platform.mjs làm sẵn) và `python -X utf8 -I` cho tts-vi (`-I` bỏ qua biến môi trường). (4) Remotion giải nén Chrome headless dở dang (chỉ còn `ABOUT`, `LICENSE`, thiếu `.exe`, hoặc antivirus xoá) → `setup.ps1` giải nén lại từ zip, nếu vẫn thiếu thì báo thêm `node_modules\.remotion` vào danh sách loại trừ. Thêm: PowerShell 5.1 đọc file UTF-8 không BOM thành sai dấu (`.ps1` phải có BOM), `Remove-Item` lỗi trên junction (dùng `cmd /c rmdir`), `node -p 'a.split(".")'` bị PowerShell nuốt dấu nháy (tránh truyền JS có nháy qua `-p`).

## 28. Phiên âm sai chính tả → VieNeu đánh vần lệch
Bảng `EN_LETTER` ghi K = "kây" (2026-11-22) để tránh "kê". Nhưng "kây" sai chính tả tiếng Việt (k chỉ đứng trước i/e/ê/y), bộ chuyển âm `sea_g2p` của VieNeu không coi là âm tiết tiếng Việt nên đọc thành "ka-â-xơ-cơm-phlếch-xi" (phiên âm `kˈaːˌeɪsˈɜːkəmflˌɛksˈi`) → APK, eKYC nghe lạ. Sửa: K = "cây" (`kˈəɪ`). `tools/tts/test.mjs` giờ quét mọi lời đọc trong `EN_LETTER` + `lexicon.json` và báo lỗi khi gặp k+a/ă/â/o/ô/ơ/u/ư, c+i/e/ê/y, g+e/ê, ng+i/e/ê. Soát một từ mới bằng bộ chuyển âm của VieNeu: `phonemize_text("…")` trong `vieneu_utils.phonemize_text` — ra chuỗi dài có `ˌ` là bị đọc kiểu tiếng Anh.

## 29. Chỉ sửa giọng (voice-fix) và tăng tốc dựng
Sửa một chữ trong lời đọc (vd. APK) trước đây phải dựng lại cả phim (~5 phút). `pnpm ep <dir> voice-fix` (nút "Chỉ sửa giọng"): đọc lại các câu đã đổi (voice có cache theo lời đọc), trộn lại tiếng, rồi ghép tiếng mới vào MP4 cũ bằng ffmpeg `-c:v copy` (~20 giây). Điều kiện để giữ hình: `build/rendered.json` (bản timed.json của lần dựng gần nhất, ghi sau mỗi lần dựng đầy đủ) phải trùng khớp với timing mô phỏng khi giữ nguyên độ dài khe của từng câu (`buildTiming(…, { durOverride, write: false })`) — tức hình, chữ trên màn hình, phụ đề hiển thị và số câu không đổi. Câu mới dài hơn khe ≤ 12% → `atempo` nói nhanh cho vừa (`build/voice-fit/`); ngắn hơn ≥ 70% khe → để lặng phần thừa; ngoài khoảng đó, hoặc chưa có MP4 / `rendered.json` (tập dựng trước khi có lệnh này: dùng `timed.json` nếu cũ hơn MP4) → tự dựng lại đầy đủ và in lý do. Hệ quả: miệng nhân vật vẫn mấp máy theo độ dài câu cũ (lệch nhẹ, chấp nhận được); phụ đề `.srt` giữ mốc thời gian cũ.
Tăng tốc dựng (`tools/render.mjs`): trên Windows mặc định `chromiumOptions.gl = 'angle'` (GPU qua Direct3D) — đo trên máy Windows có GPU: 600 khung 31,9 s (CPU, 4 luồng) → 18,7 s (ANGLE, 8 luồng), cả tập 11 298 s → 116 s, SSIM so với bản CPU 0,995 (không thấy khác). Trên Mac ANGLE lại chậm hơn (mục GPU ở 07) nên chỉ bật cho win32. Số luồng mặc định = nửa số nhân, kẹp 2–8 (trên 8 không nhanh hơn). Nếu vẽ bằng GPU lỗi (đã gặp một lần "Target closed") → tự vẽ lại bằng CPU. Ghi đè: `XUONG_GL=angle|swangle|default`, `XUONG_CONCURRENCY=6` hoặc `50%`. Đã thử `x264Preset: veryfast`: nhanh thêm ~10% nhưng file lớn và kém nét hơn → không dùng.

## 30. Chạy khi bật máy (Task Scheduler, chưa đăng nhập)
Tác vụ "Xuong phim" kiểu S4U (tài khoản của người dùng, không lưu mật khẩu, chạy ở session 0). Ba bẫy đã gặp khi thử thật (2026-11-25): (1) Ban đầu tác vụ chạy `cmd /c chay-nen.cmd … >> xuong-phim.log` → `cmd` thoát ngay mã 1, không có dòng nhật ký nào: tệp nhật ký đang bị `cmd.exe` của bản "tự mở khi đăng nhập" (.vbs) giữ. Bản bật máy ghi tệp riêng `xuong-phim-nen.log`. (2) `schtasks /end` chỉ giết `cmd.exe`, `node` con chạy tiếp (mồ côi, vẫn giữ cổng). (3) Tài khoản thường **không** tắt được tiến trình S4U của chính mình (`Stop-Process` → Access denied) → `killServer()` vô dụng với bản nền. Sửa: hành động của tác vụ là thẳng `node.exe tools\boot.mjs <thư mục cấu hình>` (không qua cmd); `boot.mjs` đọc `chay-nen.json` (PATH, PORT, nhật ký), tự ghi nhật ký rồi gọi `server.main()`. Khởi động lại = `schtasks /end` + `/run` (tài khoản thường làm được với tác vụ của mình); tạo/gỡ tác vụ (`quan-tri.ps1`, có UAC) còn dọn node session 0 sót lại. Đã thử trong session 0: thấy đủ công cụ (doctor), VieNeu đọc được, vẽ tập mẫu 253 khung 9 s — bằng khi đăng nhập (card đồ hoạ vẫn dùng được; tập dài chưa đo). Máy tham gia domain: S4U chạy được với tài khoản domain (`MISA_DEVELOP\…`).

## 32. Dựng lại theo đề bài mới · bản mới đè bản cũ
Trước đây watermark đọc lại từ bible lúc timing, nhưng nhân vật lấy từ `episode.characters` (AI chép từ bible lúc viết) → sửa tạo hình trong đề bài rồi dựng lại vẫn ra nhân vật cũ. `castOf(bible, episode)` (lib.mjs) ghép theo `id`, ghi đè các trường tạo hình/giọng (`LOOK`) từ bible; trường AI thêm riêng (vd `age`) chỉ bị bỏ khi bible lưu SAU episode.json (`markBrief` gắn `_briefNewer` không liệt kê được, để không ghi vào file). Mọi chỗ cần nhân vật (check, voice, timing, episodeLines) phải qua `castOf`. Đề bài "Không gắn thương hiệu" (`brief.logo = none`) cũng phải thắng kịch bản: AI từng vẫn ghi `outro.logo: "misa"` → phim có logo MISA ở cảnh kết; nay timing bỏ logo (`unbrandProps`, `castFor` đặt `logo: false`) và ghi `timed.brand` để `renderDrift` báo "thương hiệu". Phát hiện "cần dựng lại": so `build/rendered.json` (dự phòng `timed.json` nếu không mới hơn MP4) với đề bài hiện tại bằng `canon` (JSON khoá sắp xếp). Dựng: Remotion ghi thẳng `out/epNN.mp4` thì bấm dừng giữa chừng sẽ mất phim cũ → vẽ ra `.dang-dung.mp4` rồi `renameSync` (Windows: trình xem phim đang mở file → EBUSY/EPERM, thử lại 10 lần × 1,5 s rồi báo, bản mới để nguyên ở `.dang-dung.mp4`). Timing cũng từng ghi thẳng `out/epNN.srt` → dừng giữa chừng thì phụ đề mới đi với phim cũ; nay ghi `build/` và `syncSrt` sau khi dựng xong.

## 33. Đăng mạng xã hội (tra tài liệu 27/11/2026)
- **Meta**: Graph `v27.0`. Redirect `http://localhost` chỉ được khi ứng dụng ở Development mode (Strict Mode khớp chính xác) → hướng dẫn giữ Development + người dùng là quản trị ứng dụng (không cần App Review). Ứng dụng kiểu Business dùng `config_id` (Facebook Login for Business) thay `scope`. Không có refresh token: token người dùng dài hạn ~60 ngày, token Trang không hết hạn (lỗi 190 → đánh dấu `broken`, nhắc kết nối lại). Reels Facebook: `/{page}/video_reels` start → POST nhị phân lên `rupload.facebook.com` (header `Authorization: OAuth <token Trang>`, `offset: 0`, `file_size`) → finish `video_state=PUBLISHED` → hỏi `status`; **3–90 giây**, 30 Reels/Trang/ngày. Instagram: container `media_type=REELS&upload_type=resumable` → rupload `ig-api-upload` → chờ `status_code=FINISHED` → `media_publish`; caption ≤ 2200, 100 bài/ngày.
- **YouTube**: OAuth client Desktop của Drive (loopback 127.0.0.1 + PKCE base64url), scope `youtube.upload` + `youtube.readonly`; consent screen External để "Testing" thì refresh token hết hạn sau 7 ngày → hướng dẫn Publish app. `videos.insert` resumable; từ 02/11/2026 dự án chưa xác minh KHÔNG còn bị ép Riêng tư (vẫn có thể Riêng tư theo thiết lập kênh → báo `note`). 100 lượt tải/ngày/dự án. Không có cờ Shorts: dọc + ≤ 3 phút là Shorts. Khai báo `paidProductPlacementDetails.hasPaidProductPlacement=false` (từ 16/11/2026 không còn mặc định).
- **TikTok**: Login Kit **Desktop** (Web bắt buộc https) cho phép `http://localhost:<cổng>`; PKCE bắt buộc và `code_challenge` là **SHA256 dạng hex** (không phải base64url). Access token ~2 giờ; mỗi lần làm mới trả refresh token MỚI (cũ hết dùng) → lưu lại mỗi lần. Đăng thẳng: `creator_info` (phải hiện tên người đăng, chọn ai xem không mặc định, bình luận/Duet/Stitch mặc định tắt, câu "Music Usage Confirmation") → `video/init` FILE_UPLOAD (≤ 64 MB một khúc; lớn hơn khúc 32 MB, khúc cuối gánh dư) → PUT `Content-Range` → `status/fetch`. Ứng dụng chưa audit: chỉ `SELF_ONLY` + tài khoản riêng tư (`unaudited_client_can_only_post_to_private_accounts`) → có lựa chọn "Gửi vào hộp thư" (`inbox/video/init`, scope `video.upload`, ≤ 5 video chờ/ngày). Nối lần đầu (thực tế 27/11/2026), TikTok báo lỗi theo từng bước: `client_key` = ứng dụng chưa duyệt → dùng Client key/secret của **Sandbox**; `non_sandbox_target` = tài khoản chưa có trong Sandbox settings → Target users; `redirect_uri` = chưa khai `http://localhost:4710/api/social/callback/tiktok` ở Login Kit **Desktop trong Sandbox** (khớp từng ký tự); `scope` = Content Posting API chưa bật Direct Post (thiếu `video.publish`). Mỗi lần sửa phải bấm **Apply changes**. `username` của /user/info cần `user.info.profile` → không hỏi, lấy tên từ `creator_info`. **Hộp thư (inbox) với Sandbox**: `status/fetch` trả `SEND_TO_USER_INBOX` nhưng tài khoản công khai không nhận thông báo / bản nháp nào (có báo cáo tương tự từ nhà phát triển khác; tài khoản riêng tư thì nhận) → mặc định TikTok là "Nhắc qua Telegram". Bot Telegram chỉ gửi file ≤ 50 MB (phim 2 phút thường ~52 MB) → nén `phoneFile` (~20 giây/2 phút phim).
- Kiểm thử: `XUONG_SOCIAL_BASE=http://127.0.0.1:<cổng>` trỏ mọi nền tảng về máy giả (OAuth, Graph, rupload, YouTube, TikTok); lịch kiểm mỗi 1 giây khi giả lập. Chưa đăng thật lên nền tảng nào (cần ứng dụng của người dùng).

## 31. Bot Telegram
Telegram: bot hỏi tin bằng long polling (`getUpdates`, không cần mở cổng); liên kết bằng mã 6 số (`/start <mã>`, link `t.me/<bot>?start=<mã>` tự gửi), chat khác bị bỏ qua; lệnh gọi lại chính API của máy chủ (127.0.0.1 + `x-xuong`) nên dùng chung kiểm tra/hàng đợi với trang. Không có lệnh `/dung` (dễ đọc nhầm "dựng"/"dừng") — dùng `/dungphim` và `/huy`. Một bot chỉ một máy (máy thứ hai hỏi tin → Telegram trả 409). Gửi video giới hạn 50 MB (quá thì gửi link Drive nếu có). `/seriesmoi`: tạo mới hoàn toàn gọi `POST /api/series` với dàn nhân vật dựng sẵn (`CASTS` trong telegram.mjs: nhân viên MISA polo vàng / văn phòng / không nhân vật — 2 người có nam có nữ như form trang web), nhân bản gọi `/clone`; cả hai xong thì tự chạy việc `plan`. Nút `nok` chỉ nhận khi đã tới bước xác nhận. Nút bấm: `callback_data` tối đa 64 byte → mang mã ngắn của series (`sk` = 8 ký tự base64url của sha1(slug)), tra lại bằng `/api/series`; nút của series đã xoá báo "Không còn series này". Góp ý / lưu ý / các bước tạo series chờ tin nhắn chữ kế tiếp (lưu trong bộ nhớ theo chat, hết hạn 30 phút, `/huybo` để thôi) → máy chủ khởi động lại thì phải bấm lại. Góp ý đi qua `feedback` của `/jobs` nên AI đọc từ `.studio/gop-y.md`, không nằm trên dòng lệnh. Ảnh storyboard gửi album `sendMediaGroup` (tối đa 10 ảnh/album; 1 ảnh lẻ thì `sendPhoto`); trường `reply_markup` trong multipart là chuỗi JSON. Kiểm thử với Telegram giả: `XUONG_TELEGRAM_BASE=http://127.0.0.1:<cổng>`; việc AI thử bằng claude giả `STUDIO_CLAUDE_BIN=<file .mjs>` rồi `/api/job/stop`.

## 34. (v2) Động cơ LumReels / lemo
- LumReels nằm trong `D:\MISA-project` (Google Drive đồng bộ) → lúc render có thể gặp `EBUSY` khoá file `scene/lib/runtime/scene.js` ("snapshot chỉ ra 0/16 khung"). `runLumreelsJob` tự POST `/render` lại (≤ 2 lần) và dùng lại job lỗi đã có cảnh — không bắt AI viết lại cảnh.
- Chữ ký `sha1` của nội dung gửi LumReels lưu ở `build/lumreels/job.json`: cùng nội dung + phong cách → dùng lại `hinh.mp4`; `voice-fix` luôn dùng lại; `--force-hinh` để vẽ lại.
- Mẫu LumReels hay có dải chữ chạy (ticker) ở đáy → đè phụ đề. Lời nhắn gửi LumReels dặn chừa 22% đáy + không ticker; phụ đề dùng ASS `BorderStyle 3` (hộp tối) để vẫn đọc được nếu AI lỡ vẽ.
- Phong cách lemo có ✦ cần AI tạo ảnh → `checkSync` chặn, form làm mờ.
- Cổng 4720 đã có tool khác (node session 0) → v2 dùng 4730.
- Đổi nhạc nền: chữ ký nội dung LumReels **không tính nhạc** (`sig` bỏ `audio.music`; `sigOld` giữ để nhận job cũ) → đổi nhạc gọi `POST /api/jobs/:id/audio` (bất đồng bộ — chờ `audioBusy` về false) rồi tải lại `out.mp4`, không vẽ lại hình. Nhạc chọn riêng từng tập ghi ở `episodes/epNN/nhac.json`, KHÔNG ghi vào `episode.json` (đổi mtime → mất duyệt kịch bản).
- Thẻ MISA (`BrandCard`) bundle Remotion → cần `assets/fonts/fonts-inline.json` (gitignore, sinh bởi `tools/sync-fonts.mjs` lúc setup). Máy chưa chạy setup thì bundle báo "Can't resolve fonts-inline.json" → `ensureFonts()` trong `render.mjs` tự sinh trước mỗi lần bundle.
- Remotion tự tải Chrome headless lần đầu (~100 MB) rồi giải nén bằng thư viện zip của Node — trên Node 26 / Windows bước giải nén có thể treo (chỉ ra 2 tệp `ABOUT`, `LICENSE`). Cách gỡ: dừng tiến trình, giải nén tay `C:\Windows\System32\tar.exe -xf node_modules\.remotion\chrome-headless-shell\chrome-headless-shell-win64.zip -C …\win64` (tar của Git Bash không đọc được zip). Setup chuẩn chạy `pnpm exec remotion browser ensure` nên máy cài bằng setup ít gặp.
- Trang web: `h()` bỏ con `null`, nhưng `el.replaceChildren(a, null)` in chữ "null" → luôn `...[…].filter(Boolean)`.
- Thử nhanh (`tools/web/try.mjs`): LumReels không có API huỷ job → bấm Thử là chạy tới cùng (≤ 4 phong cách, 8–15 s). Video chỉ phát qua `/api/try/video/:id` với id nằm trong lượt thử đã lưu (máy chủ chuyển tiếp `Range`).
- Giai đoạn `lemo` chạy `claude -p` với danh sách lệnh được phép hẹp: lệnh ghép `cd … && …`, `python`, tải font, `bash mux.sh` bị chặn → AI tự làm thay bằng Node + ffmpeg + font Barlow có sẵn (tập thử 4/12 vẫn ra phim đạt). lemo-opuscar trên máy chưa cài trình duyệt headless riêng → AI dùng Chrome có sẵn. Không mở rộng quyền chạy `python` tuỳ ý cho AI chỉ để tiện.
- Giai đoạn `plan`: AI có thể không chạy được `pnpm series plan` (lệnh ghép bị chặn) → máy chủ tự sinh `plan.html` sau giai đoạn (`seal` trong `startAiJob`).
- Thẻ MISA ghép bằng ffmpeg concat filter: mỗi phần phải chuẩn hoá cùng kích thước/fps/SAR/định dạng điểm ảnh và có tiếng (thẻ dùng `anullsrc`), nếu không concat lỗi. Phụ đề `.srt` dời theo độ dài thẻ đầu (`shiftSrt`).
- **Giọng theo phong cách** (`bible.voiceMode`): phong cách LumReels/lemo có hồ sơ giọng `voice` trong `data/phong-cach.json` (143 LumReels: 27 một người dẫn, 116 không lời — 34 trong đó `optional` thêm người dẫn được; lemo phần lớn một người dẫn). Luật nam + nữ chỉ áp cho phong cách Xưởng phim (remotion). `narrator`: đúng 1 nhân vật, `checkSync` báo lỗi nếu lời có hơn 1 người nói. `none`: cảnh không có `lines`, mỗi cảnh có `hold` (giây) + `props.text` (chữ trên hình); `render` bỏ VieNeu, bỏ phụ đề và `.srt`, giữ nhạc + SFX của hình và chuẩn hoá −14 LUFS (`muxLumreels(…, silent)`).
- Regex JS `\b` không coi chữ có dấu tiếng Việt là ký tự chữ (`/^nữ\b/` không khớp "nữ trẻ") → dùng lookahead `(?=[\s,]|$)`.
- Xem thử lemo (`/api/try/lemo`): lượt thử lưu chung `thu-nhanh.json` với LumReels, job `kind: 'lemo'` — trạng thái suy từ file `thu-lemo/<id>/clip.mp4` + việc máy chủ còn chạy (`busy(id)`); dừng giữa chừng → "error". `thu-lemo/` đã gitignore.
- Dựng thử dọc 9:16 (05/12/2026, câu "3 dấu hiệu tin nhắn giả ngân hàng"): whiteboard / watercolor / papercut-red / news-package **Hợp**, isometric-picture-book **Tạm được** (AI tự chấm "Hợp" nhưng xem khung hình thấy chữ chéo nhỏ, nhiều khoảng trống — luôn tự xem khung, đừng tin nhận xét AI). Ghi ở `data/phong-cach.json` → `lemo.<id>.verticalTest {verdict: hop|tam-duoc|khong-hop, note, at}`; thư viện hiện nhãn "Thử dọc: …", bộ lọc Dọc 9:16 tính cả phong cách thử "Hợp", BRIEF dựng tập dọc chèn ghi chú.
- Font **Georgia lỗi dấu chồng tiếng Việt** (ắ, ể…) — 2/5 lần dựng thử lemo gặp → BRIEF dựng hình lemo dặn dùng Times New Roman / Cambria / Noto Serif / Be Vietnam Pro.
- MDS trên trang web: Bash heredoc làm mất `\\` trong regex (route `/mds/` hỏng cú pháp) → sửa bằng Edit. Màn hình xem trước bị co: toạ độ ảnh chụp khác toạ độ trang (khung 800×667 ↔ trang 1249 cao) — tính lại trước khi rê/bấm.
- **Phong cách của tôi tạo trên web** (`tools/web/my-styles.mjs`): thư mục `~/lemo-my-styles/<slug>/` cùng dạng thư viện lemo (MY-STYLES.md của lemo), thêm `xuong-phim.json` (nhãn xưởng — catalog đọc file này trước `data/phong-cach.json → mine`) và `.xp2/` (BRIEF + ket-qua). Chưa có STYLE.md = `ready:false` → chặn tạo series / đổi phong cách / `check`. Lượt AI bỏ phỏng vấn + phim demo của MY-STYLES (§2, §5, §6), ghi thẳng vào thư mục phong cách. Xoá = đổi tên vào `_da-xoa/` (catalog bỏ thư mục "_"), không xoá hẳn. README của `~/lemo-my-styles` được thêm/bỏ dòng theo (lemo tìm phong cách theo tên ở đó).
- Kiểm thử API (`tools/test/api.test.mjs`) chạy máy chủ thật trên cổng ngẫu nhiên 47300–47899 với `XUONG_SERIES_DIR` / `XUONG_CONFIG_DIR` / `XUONG_OUTPUT_DIR` / `LEMO_MY_STYLES` trỏ vào thư mục tạm — không đụng series, cấu hình, phong cách thật. `XUONG_SERIES_DIR` chỉ dành cho kiểm thử: lệnh dựng (tools/ep.mjs) vẫn dùng `series/<slug>` tương đối, nên đừng dựng phim khi dùng biến này. Đổi nhạc chỉ kiểm điều kiện chặn (cần MP4 thật mới chạy được).
- **Lượt AI dựng hình lemo bị chặn Python** (07/12/2026, lần chạy thật đầu của "phong cách của tôi"): AI gọi `C:/Users/…/lemo-opuscar/.venv/Scripts/python.exe frame.py` (có khi qua biến `P=…; $P`) — không khớp quyền `Bash(python:*)` → không dựng được ảnh mẫu. Sửa: `engines.LEMO_TOOLS()` (dùng chung cho xem thử lemo, dựng tập lemo, phong cách của tôi) thêm đúng đường dẫn Python của môi trường lemo; BRIEF dặn gọi bằng đường dẫn đầy đủ, không gán biến, không `uv run`, không git.
- **Bản clone lemo rút gọn không có mã demo** (`styles/<slug>/demo/`), git bị chặn với AI → AI phải tự viết mã vẽ. Máy chủ tự lấy trước khi gọi AI: `engines.ensureLemoDemo(slug)` = `git sparse-checkout add /styles/<slug>/demo/ /styles/<slug>/poster.jpg` trong thư mục lemo (`MSYS_NO_PATHCONV=1`) — đúng phần `setup.sh demo` của lemo, KHÔNG chạy cả setup.sh (nó fetch + reset --hard cập nhật thư viện).
- Phong cách làm trên web chỉ "sẵn sàng" khi có CẢ STYLE.md và ảnh mẫu. Lượt AI viết xong tài liệu mà thiếu ảnh → "Viết lại bằng AI" (không góp ý) chạy chế độ HOÀN THIỆN: giữ STYLE.md/CHANGES.md, chỉ dựng ảnh. Có góp ý → chế độ SỬA (ghi `history`). Kiểm chứng thật: Bảng trắng MISA (gốc whiteboard) — viết tài liệu ~2 phút, hoàn thiện ảnh ~1 phút, sửa theo góp ý ~1 phút; ảnh đủ dấu tiếng Việt (AI tự đổi font Segoe Print → SVN-Comic Sans vì thiếu glyph).

## 35. (v2) Sửa file có dấu \ bằng heredoc Bash
Heredoc không đóng nháy (`<<EOF`) và chuỗi lồng trong `node -e "…"` làm mất / nhân đôi dấu `\` (regex `/\.mp4$/` thành `/.mp4$/`, đường dẫn `D:\…` thành `D:…`, `\x` báo lỗi escape). 07/12/2026 làm hỏng index.html, ep.mjs, README. Cách làm: sửa bằng công cụ Edit/Write; script vá viết ra file bằng Write rồi chạy; heredoc chỉ dùng `<<'EOF'` (có nháy). Tệp memory-bank lưu CRLF: đọc → đổi `\r\n` thành `\n` → sửa → ghi lại đúng kiểu xuống dòng.

## 36. (v2) curl từ Git Bash làm hỏng tiếng Việt trong tham số
`curl -d '{"name":"Thử…"}'` trong Git Bash gửi sai mã hoá → tên series thành "th-video-t-quay". Gọi API có tiếng Việt bằng script Node (`fetch`), không bằng curl.

## 37. (v2) Bộ cài: thư viện pnpm không chép được bằng Inno Setup
pnpm mặc định dựng node_modules bằng symlink/junction vào `.pnpm`; Inno chép theo đích của link thành bản sao → gói transitive không tìm được nhau (Node phân giải theo đường dẫn thật). Bộ cài dựng bằng `pnpm install --frozen-lockfile --config.node-linker=hoisted --config.package-import-method=copy` (thư mục phẳng như npm) và ghi dấu `node_modules/.xuong-bundled` — setup thấy dấu này thì KHÔNG `pnpm install` lại (sẽ dựng lại kiểu symlink).

## 38. (v2) .venv của uv mang sang máy khác
Windows: `.venv\Scripts\python.exe` là "trampoline" ghi cứng đường dẫn Python lúc build (bẫy TW #28) → `relocateVenv` (tools/platform.mjs) sửa `home` trong pyvenv.cfg + chép python.exe/pythonw.exe/DLL thật đè lên. macOS: `.venv/bin/python*` là symlink TUYỆT ĐỐI → `relocateVenv` trỏ lại. Python phải là bản uv riêng trong thư mục ứng dụng (`UV_PYTHON_INSTALL_DIR`, `only-managed`), cài `--no-editable`, `UV_LINK_MODE=copy`. Bản cài chạy `uv run` với `UV_PYTHON_DOWNLOADS=never` + `UV_FROZEN=1` (platform.mjs đặt khi có `runtime/python`) để không tự tải Python / khoá lại thư viện. build-pkg (Mac) thử dời cả gói sang chỗ khác rồi chạy python để bắt lỗi trước khi đóng gói.

## 39. (v2) Gọi biến trước khi khai báo trong một nhánh route
`PUT /look` dùng `dir` (khai báo bằng `const` vài dòng dưới) trong điều kiện chặn đổi loại series → mọi lần đổi phong cách lỗi 500 "Cannot access 'dir' before initialization". `pnpm test` (api.test.mjs) bắt được ngay. Thêm route / điều kiện mới thì chạy `pnpm test` trước khi báo xong.

## 40. (v2) Tự mở / tắt máy chủ đụng nhầm v1 và tool khác
v2 tách từ v1 nhưng còn giữ tên tệp Startup `xuong-phim.vbs` (trùng v1 → `autostart on/off` của v2 ghi đè / xoá tự mở của v1) và `killServer()` tắt MỌI node chạy `tools/web/server.mjs` (v1, xuong-slide… cùng tên tệp). Phát hiện 08/12/2026 khi chuẩn bị gỡ bản cài thử. Sửa: tệp riêng `xuong-phim-v2.vbs`; `killServer` chỉ tắt node đang nghe cổng của bản này (`PORT`, mặc định 4730) hoặc có đường dẫn `<ROOT>/tools/web/server.mjs`; `quan-tri.ps1 boot-off` nhận `-Root` và chỉ tắt tiến trình session 0 của đúng thư mục đó. Mọi định danh của một tool (cổng, tên tác vụ, tệp Startup, nhật ký, thư mục cấu hình) phải khác bản gốc khi tách nhánh.

## 41. (v2) Đóng gói thư viện phong cách của bên thứ ba: xem giấy phép trước
Người dùng muốn "đóng gói luôn" LumReels + lemo vào bộ cài và không nhắc tên. LumReels: MIT → đóng gói được, chỉ cần giữ `LICENSE` trong thư mục cài. lemo-opuscar: tài liệu (mọi *.md, STYLE.md, prompt) là CC BY-NC 4.0, giấy phép ghi rõ đưa vào "sản phẩm hoặc dịch vụ phục vụ lợi thế thương mại, có trả phí hay không" phải xin giấy phép thương mại (lemomo.studio@gmail.com) → KHÔNG đóng gói; bộ cài tải từ GitHub gốc lúc cài (người dùng nhận trực tiếp từ nguồn). Người dùng chọn cách này 08/12/2026. Ẩn tên trên bộ cài được, nhưng ghi công trong ứng dụng (`LEMO_CREDIT`) phải giữ.

## 42. (v2) Bấm biểu tượng bản cài không thấy gì: start.ps1 hỏi máy chủ bằng "localhost"
Máy chủ chỉ nghe 127.0.0.1 (IPv4). PowerShell 5.1 `Invoke-RestMethod http://localhost:4730` thử ::1 trước và hết giờ (2 s) → `start.ps1` tưởng chưa có máy chủ, bật thêm một bản (bản này thấy cổng bận thì tự thoát), chờ 30 s rồi dừng ở "Enter để đóng" trong cửa sổ THU NHỎ (lối tắt runminimized) — người dùng thấy "không động tĩnh gì", mỗi lần bấm thêm một cửa sổ treo. Gặp 09/12/2026 trên máy gốc (bản dev chạy từ lúc bật máy đã giữ cổng 4730). Kiểm thử bộ cài trước đó không lộ vì dùng cổng 4739 và tự hỏi bằng 127.0.0.1. Sửa: `start.ps1` hỏi bằng `http://127.0.0.1:<cổng>` (vẫn mở trình duyệt ở localhost — trình duyệt tự lùi về IPv4); lỗi thì hiện hộp thoại (`Show-Error`) kèm vài dòng nhật ký, không chờ Enter trong cửa sổ thu nhỏ. Quy tắc: mọi phép hỏi máy chủ nội bộ từ script dùng 127.0.0.1; lối tắt chạy thu nhỏ thì không bao giờ `Read-Host`.

## 43. (v2) "website" đọc thành "oép sai" — VieNeu nghe như "OFSI"
Kiểm bằng VieNeu + Whisper (faster-whisper medium, CPU): "oép sai" → "OFSI"; "quép sai" → "website". Cũng vậy: web → "quép", YouTube → "Diu túp", ".gov" → "gâu", email "a còng". "đáp bờ liu" cho www bị méo → giữ "vê kép". Tên miền tiếng Việt không dấu (dichvucong, khonggianmang…) tách âm tiết bằng `VI_WORDS` + quy hoạch động `viSplit` trong `tools/tts/normalize.mjs` (chỉ tách khi ≥ 8 ký tự và ≥ 3 âm tiết). Tập đã lồng tiếng với cách đọc cũ: bấm "Chỉ sửa giọng" để đọc lại câu đổi.

## 44. (v2) Tự cập nhật: /api/health đọc package.json mỗi lần → máy chủ CŨ báo đã là bản mới
Bộ thay file đặt package.json mới trong khi máy chủ cũ chưa tắt hẳn / máy chủ mới chưa lên → hỏi health tưởng thành công. Số bản phải đọc MỘT LẦN lúc mở máy chủ (`VERSION` trong server.mjs).

## 45. (v2) PowerShell Start-Process -PassThru đọc qua ống dẫn treo tới khi hết giờ
`spawnSync('powershell', …Start-Process … -RedirectStandardOutput …)` rồi đọc stdout lấy số tiến trình: tiến trình con thừa hưởng handle ống dẫn của PowerShell nên spawnSync chờ đủ timeout (30 s). Ghi số tiến trình ra file, `stdio: 'ignore'`.

## 46. (v2) Bộ cài chọn thẻ nhớ làm thư mục cài → mỗi lần đăng nhập hiện lỗi Windows Script Host
`DefaultDir` chọn ổ trống nhiều nhất nên máy có thẻ nhớ máy ảnh ở E: được cài vào `E:\XuongPhimV2`; đổi/rút thẻ là mất xưởng, file `Startup\xuong-phim-v2.vbs` báo "The system cannot find the file specified" (dòng `sh.CurrentDirectory`). Sửa: chỉ chọn ổ `GetDriveType = 3` (ổ cứng gắn trong), chặn cài vào thẻ nhớ / USB / ổ mạng ở `PrepareToInstall`; file .vbs kiểm `server.mjs` còn không rồi mới chạy (thiếu thì thoát êm).
