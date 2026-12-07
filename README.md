# Xưởng phim v2 — series phim ngắn cho mạng xã hội

Sản xuất series phim ngắn (TikTok/Reels/Shorts) bằng Claude Code: ý tưởng → kế hoạch từng tập → kịch bản → storyboard → lời đọc tiếng Việt → chuyển động Remotion → SFX + nhạc → MP4. Hình bằng code/vector, cộng ảnh thật trong tư liệu người dùng đưa vào (không ảnh AI).

## Cài trên máy mới

### Cách dễ nhất: bộ cài một file

| Máy | Bộ cài | Ghi chú |
|---|---|---|
| Windows 10 (1809+) / 11, 64-bit | `XuongPhimV2-Setup-<bản>.exe` | Bấm đúp, Tiếp → Cài đặt. Không cần quyền quản trị, không cần winget. |
| Mac Apple Silicon (M1 trở lên) | `XuongPhimV2-<bản>-mac-arm64.pkg` | Chưa ký số: lần đầu **bấm chuột phải → Mở**. Cài vào `/Users/Shared/XuongPhimV2`, mở bằng ứng dụng "Xưởng phim v2". |

Bộ cài đã kèm sẵn mọi thứ để dựng phim: Node.js, pnpm, thư viện Remotion + trình duyệt render, ffmpeg, Python + uv, giọng đọc VieNeu-TTS và model (Windows kèm cả Git). Chỉ **Claude Code** (cho các nút AI) được tải lúc cài, khoảng 200 MB. Cài xong, đăng nhập Claude một lần: menu Start → "Claude Code - đăng nhập" (Mac: `/Users/Shared/XuongPhimV2/tools/mac/claude-login.command`), gõ `/login`.

Tuỳ chọn trong bộ cài Windows (tải thêm khi cài): **LumReels** (140+ phong cách hình, qua bộ cài chính thức của LumReels), phần **sửa video tự quay** của LumReels (~6 GB), thư viện phong cách **lemo-opuscar** (~2 GB). Máy cần tối thiểu 8 GB RAM, 4 luồng CPU, 15 GB trống (nên 30 GB).

Dựng bộ cài (người phát triển):

- Windows: `pnpm build:installer` (cần Inno Setup 6: `winget install JRSoftware.InnoSetup`) → `D:\xuong-phim-v2-build\XuongPhimV2-Setup-<bản>.exe`. Thư mục build để ngoài thư mục Google Drive đồng bộ.
- Mac: trên MacBook Apple Silicon chạy `node tools/mac/build-pkg.mjs`, hoặc GitHub → Actions → "Bộ cài macOS" → Run workflow (ra bản nháp trong Releases).

### Cài từ mã nguồn (người phát triển)

Windows 10/11 (chạy thẳng, không WSL):

```powershell
git clone https://github.com/tuannhh/xuong-phim-v2.git
cd xuong-phim-v2
.\setup.cmd      # cài mọi thứ còn thiếu bằng winget (Git, Node ≥ 20, uv, ffmpeg) + pnpm, thư viện, Chrome headless, giọng VieNeu, Claude CLI; cuối cùng dựng thử tập mẫu
.\start.cmd      # mở trang http://localhost:4730
```

macOS / Linux:

```bash
git clone https://github.com/tuannhh/xuong-phim-v2.git ~/xuong-phim-v2
cd ~/xuong-phim-v2 && bash start.sh     # lần đầu tự chạy setup.sh (Homebrew, Node, pnpm, uv, ffmpeg, VieNeu…)
```

`setup.*` hỏi thư mục lưu phim, thư mục cài VieNeu (~6 GB) và có tự mở khi đăng nhập không; chạy lại bao nhiêu lần cũng được. Cuối cùng **dựng thử một tập mẫu ~9 giây** (`pnpm thu-may`) để chắc cả dây chuyền chạy được. Mọi thư viện ghim phiên bản (`pnpm-lock.yaml`, `uv.lock`, VieNeu 3.8.5, Remotion 4.0.290).

Nếu Chrome headless báo thiếu `chrome-headless-shell.exe`: phần mềm diệt virus đã xoá nó — thêm `node_modules\.remotion` vào danh sách loại trừ rồi chạy lại `setup.cmd`.

Bản v2 không còn chạy bằng Docker (bỏ từ 07/12/2026: chậm vì chạy trong máy ảo, không dùng được GPU).

## Dùng

- **Trang web:** `pnpm web` → http://localhost:4730 — điền đề bài, chọn nguồn nội dung (AI tự tìm / kết hợp / chỉ tư liệu của bạn: kéo thả Word, PDF, PowerPoint, Excel, ảnh; dán link Google Drive; đường dẫn trên máy), duyệt kế hoạch → kịch bản + storyboard (sửa lời thoại ngay trên trang) → phim.
- **Thêm tập giữa chừng:** trang series → "+ Thêm tập cho series": số tập, nội dung mới, nguồn + tư liệu riêng cho đợt đó. Giữ nguyên nhân vật và cấu hình; AI chỉ lập kế hoạch tập mới (đánh số nối tiếp), tập cũ không bị đụng tới.
- **Nhân bản series:** nút "Nhân bản" → series mới độc lập, giữ nhân vật + phong cách + watermark + nhạc, đổi chủ đề, số tập, thời lượng, khổ hình.
- **Phim thành phẩm** được gom về một chỗ: `~/Movies/Xưởng phim/<tên series>/EP01 - <tiêu đề>.mp4` (đổi ở trang "Thiết lập"). Trang Thiết lập cũng là nơi kết nối Google Drive (đẩy phim lên, lấy tư liệu về).
- **AI viết kịch bản:** trang Thiết lập → chọn **Claude Code** hoặc **Codex**, model + mức suy nghĩ (effort) cho từng việc (lập kế hoạch, viết tập, sửa tập, gợi ý). Mặc định Claude: Opus medium cho kế hoạch, Sonnet medium cho viết/sửa, Haiku cho gợi ý. Danh sách model Codex lấy thẳng từ Codex trên máy (có model mới thì bấm "Cập nhật danh sách"). Codex cần `npm i -g @openai/codex` + `codex login`.
- **Tự mở khi bật máy:** trang Thiết lập → bật "Tự mở khi đăng nhập máy" (macOS LaunchAgent / Linux systemd) — hoặc `node tools/autostart.mjs on|off|status`. Sau khi cập nhật mã: `node tools/autostart.mjs restart` (khi không có việc đang chạy).
- **Chạy ngay khi bật máy (Windows, chưa cần đăng nhập):** trang Thiết lập → "Chạy ngay khi bật máy" (Windows hỏi quyền quản trị một lần). Xưởng chạy nền bằng tài khoản của bạn, không lưu mật khẩu; điều khiển từ điện thoại bằng hai mục dưới.
- **Telegram:** tạo bot với @BotFather, dán mã vào trang Thiết lập, mở bot và gửi mã liên kết. Dựng xong / lỗi là bot nhắn kèm nút bước tiếp theo. Làm trọn quy trình trên điện thoại: `/seriesmoi` (tạo series mới hoàn toàn — chọn dàn nhân vật nhân viên MISA áo polo vàng / văn phòng / không nhân vật — hoặc nhân bản series có sẵn), `/kehoach` (duyệt tập, góp ý kế hoạch), `/tap 11` (xem storyboard, duyệt dựng phim, góp ý sửa, đọc kịch bản), `/xem 11` (gửi phim về điện thoại), `/baidang 11` (bài đăng mạng xã hội), `/duyetkb` (duyệt kịch bản toàn bộ rồi sản xuất toàn bộ), `/dang 11` + `/lichdang` (đăng / hẹn đăng lên mạng xã hội), `/nhanvat`, `/suagiong 11`, `/trangthai`, `/huy`… (gõ `/giup`).
- **Sản xuất toàn bộ:** trên trang series, thẻ "Sản xuất toàn bộ" cho AI viết kịch bản lần lượt mọi tập đã duyệt kế hoạch, rồi "Duyệt kịch bản toàn bộ" (storyboard + lời thoại mọi tập trên một trang). Duyệt hết, xưởng hỏi có sản xuất toàn bộ không — bấm là dựng lần lượt từng tập. Sửa đề bài (watermark, nhân vật, màu) thì tập đã dựng hiện "cần dựng lại" kèm lý do; bản dựng mới luôn đè bản cũ (cả trong thư mục phim chung).
- **Đăng lên mạng xã hội:** Thiết lập → Mạng xã hội: tạo ứng dụng Meta (Facebook Reels + Instagram), bật YouTube Data API cho OAuth client Google (dùng chung với Drive), tạo ứng dụng TikTok — trang có hướng dẫn từng bước. Ở mỗi tập đã có phim: chọn một hoặc nhiều kênh, duyệt / sửa nội dung (điền sẵn bài đăng AI), đăng ngay hoặc hẹn giờ; trang series có "Hẹn đăng nhiều tập"; trang Lịch đăng để sửa / huỷ. Hẹn giờ cần máy đang bật. Giới hạn của nền tảng: Facebook Reels tối đa 90 giây; ứng dụng TikTok chưa được TikTok duyệt chỉ đăng thẳng được ở chế độ "Chỉ mình tôi"; cách mặc định là **"Nhắc qua Telegram"**: đến giờ hẹn, bot gửi video (quá 50 MB thì tự nén) + nội dung đăng về điện thoại để bạn tự đăng trên ứng dụng TikTok (hộp thư TikTok của ứng dụng Sandbox không hiện với tài khoản công khai). Xưởng không tự đăng khi bạn chưa bấm / đặt lịch.
- **Bài đăng mạng xã hội:** dựng xong một tập, AI viết sẵn hai bản bài đăng bám kịch bản và thông điệp series — bản ngắn (dưới 100 từ) và bản dài (dưới 300 từ). Trên trang có nút Chép; file `… - Bài đăng.txt` nằm cạnh MP4 trong thư mục phim; bot Telegram tự gửi (hoặc `/baidang 11`). Model viết bài đổi ở Thiết lập AI (vai trò "Viết bài đăng mạng xã hội").
- **Series của bạn không lên GitHub:** `series/` chỉ giữ video hướng dẫn; series bạn tạo nằm trên máy (sao lưu bằng Google Drive / thư mục phim chung).
- **Video hướng dẫn:** `series/huong-dan-xuong-phim` (16:9, ảnh chụp thật của trang). Giao diện đổi → `node tools/huong-dan/chup.mjs` rồi `pnpm ep series/huong-dan-xuong-phim/episodes/ep01 all`.
- **Chat:** mở Claude Code trong thư mục này, gõ `/series` + ý tưởng.

## Tài liệu

`memory-bank/` (tri thức dự án, đọc trước khi sửa) · `CLAUDE.md` · `skill/SKILL.md` · `docs/reference.md`.
