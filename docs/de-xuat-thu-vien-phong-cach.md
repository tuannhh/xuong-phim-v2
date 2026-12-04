# Đề xuất: chọn phong cách trước — một thư viện chung (Xưởng phim v2)

Ngày 2026-12-04. **Đã duyệt và làm** (4/12/2026, trừ mục sửa video tự quay — để sau). Nguồn: đọc mã và tài liệu trên máy của LumReels (`D:\MISA-project\lumreels`, bản mới nhất trên GitHub), lemo-opuscar (`~/lemo-opuscar`, chậm 5 commit so với GitHub — chỉ đổi giấy phép và README) và Xưởng phim.

## 1. Luồng mới

```
Thư viện phong cách ──► (Thử nhanh, tuỳ chọn) ──► Thông tin series ──► Kế hoạch (duyệt 1)
      ──► Kịch bản + xem trước hình (duyệt 2) ──► Dựng phim (duyệt 3) ──► Drive / Telegram / đăng
```

- "+ Series mới" mở thẳng **Thư viện phong cách** (cả trang), không còn là mục 4 của form.
- Chọn xong phong cách mới tới form series. Form **rút gọn theo phong cách**: phong cách Xưởng phim hiện nhân vật, bối cảnh, kiểu kể, bộ màu; phong cách LumReels / lemo chỉ hiện tên, ý tưởng, khán giả, số tập, thời lượng, khung hình, nguồn nội dung, giọng đọc.
- Các bước sau (kế hoạch, kịch bản, dựng, 3 điểm duyệt, Drive, Telegram, đăng mạng xã hội) giữ như Xưởng phim.
- Giọng đọc: vẫn VieNeu qua `tts-vi` của Xưởng phim (bộ chuẩn hoá lời đọc, nhiều giọng theo nhân vật, kiểm giới tính). Giọng của LumReels và lemo luôn tắt.
- Trang series có nhãn phong cách + nút "Đổi phong cách" (mở lại thư viện); một tập vẫn đổi riêng được.

## 2. Thư viện chung gồm những gì

| Nguồn | Số phong cách | Ghi chú |
|---|---|---|
| Xưởng phim | 4 | Phim tình huống MISA · Đồ hoạ thông tin · Kết hợp · Hướng dẫn phần mềm (quay màn hình) |
| Của tôi | 1 | `MISA Flat Cartoon` trong `~/lemo-my-styles` (đã có sẵn trên máy, bản v2 hiện chưa liệt kê) |
| LumReels | 143 | faceless 38 · quảng cáo 64 · đa phong cách 24 · Việt Nam 17 |
| lemo-opuscar | 99 (96 dùng được) | 15 nhóm theo chất liệu hình; 3 phong cách ✦ cần AI tạo ảnh → không dùng |

Tổng khoảng 245 thẻ, nên thư viện cần phân loại chung và gợi ý, không chỉ là danh sách dài.

### Phân loại chung (hai trục, người dùng không cần biết phong cách đến từ đâu)
- **Làm phim về gì**: giải thích kiến thức · tài chính, số liệu · kể chuyện · tin tức · tình huống công sở (MISA) · hướng dẫn sản phẩm · lịch sử, văn hoá · thiếu nhi · hài · quảng cáo, bán hàng.
- **Trông như thế nào**: nhân vật hoạt hình · 3D, mô hình · tranh vẽ · in ấn, áp phích · thủ công truyền thống / Việt Nam · pixel, game · màn hình, giao diện · dữ liệu, bản đồ · phim, băng cũ · ánh sáng, đường nét.
- LumReels ghi thể loại bằng chữ tự do (mỗi mẫu một kiểu), lemo có 15 nhóm + `uses`. Cần **gắn nhãn một lần** cho ~245 phong cách vào một file dữ liệu trong repo (`pnpm styles` sinh lại khi thư viện cập nhật). Tên và mô tả lemo đang là tiếng Anh/Trung → dịch sang tiếng Việt cùng lúc.

### Thẻ phong cách
Ảnh mẫu, tên tiếng Việt, 2–3 nhãn, và các huy hiệu thực dụng:
- **Thời gian dựng một tập**: Xưởng phim vài phút · LumReels khoảng 5–20 phút · lemo 30–60 phút và tốn nhiều lượt AI.
- **Khung hình**: LumReels 9:16, 16:9, 4:3, 3:4 (không có 1:1, 4:5); lemo gốc là 16:9, dọc phải yêu cầu riêng; Xưởng phim 9:16, 16:9, 1:1, 4:5.
- **Hợp có lời đọc**: 26 mẫu LumReels vốn thiết kế có lời đọc; 117 mẫu còn lại (nhất là 64 mẫu quảng cáo) là clip 8 giây không lời — kéo dài thành tập 60 giây có lời vẫn làm được nhưng kém tự nhiên hơn.
- **Độ khó** của LumReels (2–5): mẫu độ 5 (3D + shader + nhân vật) dựng lâu và dễ lỗi hơn.
- **Cần tư liệu thật**: khoảng 22 phong cách lemo (nhóm Dựng phim tài liệu, Bằng chứng – dụng cụ, Dữ liệu – bản đồ) dựng từ phim lưu trữ, ảnh vệ tinh, dữ liệu thật.

Bấm thẻ mở trang chi tiết: ảnh lớn, mô tả, "hợp / không hợp với nội dung nào" (lấy từ mục 2 trong bản mô tả của LumReels, `uses` của lemo), khung hình, thời gian dựng, liên kết xem phim mẫu (lemo có phim mẫu trên trang thư viện của họ; LumReels trên máy chỉ có ảnh, video mẫu ở reels.lumtek.net). Hai nút: **Thử nhanh** và **Dùng phong cách này**.

### Ô "Bạn định làm phim về gì?"
Đầu thư viện có một ô nhập tuỳ chọn. Gõ ý tưởng → AI xếp 5–8 phong cách hợp nhất lên đầu kèm lý do một dòng. Không gõ gì vẫn duyệt và lọc bình thường.

## 3. Những thứ hay của LumReels nên đưa vào

| Tính năng LumReels | Dùng trong Xưởng phim v2 | Mức ưu tiên |
|---|---|---|
| **Nhiều mẫu một lần** (`POST /api/jobs/batch`, tối đa 12) | **Thử nhanh**: gõ một câu nội dung, chọn tối đa 4 phong cách → 4 clip 8–10 giây đặt cạnh nhau để so, rồi chọn | Cao — đúng tinh thần "chọn phong cách trước" |
| **Viết lại kịch bản** theo ô nội dung của mẫu (mục 3, mục 10 của bản mô tả) | Bước viết kịch bản đọc thẳng bản mô tả của mẫu (`templates/guidance/<id>.md`) để mỗi nhịp khớp ô nội dung và cách chia cảnh của mẫu. Hiện v2 chỉ đọc một câu tóm tắt | Cao — quyết định chất lượng hình |
| **Đổi nhạc không dựng lại hình** (`POST /api/jobs/:id/audio`; 8 kiểu: chill, upbeat, tense, playful, epic, retro-8bit, piano, news) | Nút "Đổi nhạc nền" ở trang tập: đổi nhạc rồi ghép lại giọng VieNeu, mất vài chục giây | Cao — rẻ, hữu ích |
| **Lưới 16 khung xem thử** (`preview.jpg`) | Làm storyboard bằng **khung hình thật** ở điểm duyệt 2, thay cho bảng nhịp chữ hiện tại. Thứ tự: duyệt lời → đọc giọng (miễn phí, trên máy) → LumReels vẽ cảnh → duyệt lưới khung → render + ghép | Trung bình — cần kiểm xem dừng được trước bước render không |
| **Video 3 giây → 10 phút**, tự chia cảnh | Tập dài hơn 60 giây dùng được; thời gian render tăng theo (1:30 mất khoảng 4–11 phút render) | Có sẵn |
| **Chọn model theo mẫu** (3D/shader dùng model mạnh, 2D dùng model rẻ hơn) | Giữ mặc định "tự chọn"; hiện chi phí/thời gian ước tính trên thẻ | Thấp |
| **Gói mẫu `.lumpack`** + quy trình thêm mẫu từ video tham chiếu | Nhóm "Của tôi": tự thêm mẫu mang nhận diện MISA | Sau |
| **Edit video tự quay** — 14 kiểu (sạch gọn, phụ đề nảy màu, đồ hoạ thông tin, podcast trích đoạn, kể chuyện, top N, review sản phẩm, hướng dẫn từng bước, bản tin nhanh, quan điểm gắt, chốt đơn livestream, vlog nhẹ, mẹo 15 giây, câu nói hay) + Studio chỉnh tay | Một **loại series khác**: mỗi tập là một clip người dùng tự quay, không dùng VieNeu (giọng người thật). Máy này **chưa cài** (`node edit/setup.mjs`, khoảng 6 GB, Python 3.10–3.12) | Giai đoạn 2, cần quyết định |
| Hẹn giờ, xuất Drive, MCP | Xưởng phim đã có phần tương đương, không dùng của LumReels | Bỏ qua |

Điểm cần lưu ý với series:
- LumReels viết một cảnh mới cho mỗi tập. Phong cách giữ được nhờ bản mô tả, nhưng phần lặp lại giữa các tập (tên kênh, màu nhấn, mở đầu, kết) không tự đảm bảo. Đề xuất: lưu "ghi chú hình của series" gửi kèm mọi tập, và **thẻ mở đầu / kết MISA** do Xưởng phim dựng (logo MISA bản đầy đủ có khẩu hiệu, đúng quy tắc thương hiệu) ghép vào đầu và cuối — AI của LumReels không vẽ logo MISA.
- LumReels trên máy đang dựng cảnh bằng Claude Code đã đăng nhập (không có khoá API).

## 4. lemo-opuscar — kết quả nghiên cứu

- **Cách làm việc**: mỗi phim do Claude tự đạo diễn và viết code từ đầu theo `STYLE.md` (phần bất biến của phong cách) + `DIRECTOR.md` + `TECHNIQUE.md`: viết treatment, dựng trang `render(t)`, chụp từng khung bằng Chrome, tự viết nhạc từ thư viện mẫu nhạc cụ, tiếng động, trộn −14 LUFS. Một phim mất **30–60 phút** và nhiều lượt AI; dài quá 2–3 phút thì chi phí tăng mạnh.
- **15 nhóm**: Dựng phim tài liệu (8) · Hội hoạ, minh hoạ (5) · Phác thảo, bảng viết (7) · Thủ công truyền thống (7) · In ấn, tranh khắc (8) · Đồ hoạ, chữ (8) · Sơ đồ nét (8) · Hoạt hình (6) · Trò chơi (4) · Phim, băng cũ (5) · Màn hình, giao diện (6) · Ánh sáng, đường nét (5) · 3D, mô hình thu nhỏ (8) · Bằng chứng, dụng cụ đo (8) · Dữ liệu, bản đồ (6).
- **Hợp với Xưởng phim**: Giải thích trên bảng trắng / bảng đen / người que / sketchnote, Kể chuyện bằng dữ liệu, Phim bảng tính, Keynote công nghệ tối, Sơ đồ đẳng cự, Hoạt hình giữa thế kỷ (nền của `MISA Flat Cartoon`), Tin tức có phụ đề, Thuỷ mặc, Cắt giấy đỏ, Khắc gỗ.
- **Khung hình**: mặc định 1920×1080, 24 fps (33 phong cách đặt tốc độ khung riêng). Dọc 1080×1920 làm được bằng `--size`, khoảng một nửa số `STYLE.md` có nhắc tới bản dọc; số còn lại thiết kế cho khung ngang nên bản dọc có rủi ro bố cục.
- **Giọng**: mặc định Kokoro (Anh) / edge-tts (Trung); chấp nhận "bản thu giọng của người dùng" và căn mốc theo bản thu → khớp với cách v2 đưa giọng VieNeu + mốc thời gian vào.
- **Storyboard**: có sẵn công cụ dựng tờ 6–9 cảnh chính bằng code thật (`core/render/sheet.py`) → dùng làm điểm duyệt 2 cho tập lemo.
- **Phong cách của tôi** (`MY-STYLES.md`): đổi một phong cách thư viện thành bản riêng (màu, logo, nhân vật, khung dọc) và lưu ở `~/lemo-my-styles`. Máy đã có một bản: `MISA Flat Cartoon` (9:16, nhân vật áo polo vàng MISA, thẻ giao diện lừa đảo, VieNeu nhiều giọng).
- **Tư liệu thật**: nhóm tài liệu / bằng chứng / bản đồ cần phim lưu trữ, ảnh vệ tinh, dữ liệu; 2 phong cách cần cài gói riêng (LiDAR, vệ tinh). Chạy tự động từ form thì các phong cách này cần tư liệu người dùng đưa vào (mục Tư liệu của Xưởng phim).
- **Bản đồ**: `DIRECTOR.md` mục 13 có luật vẽ bản đồ theo chuẩn bản đồ Trung Quốc. Phim cho khán giả Việt Nam có bản đồ phải ghi đè luật này trong lời dặn (Hoàng Sa, Trường Sa của Việt Nam; không vẽ đường đứt đoạn). Cần đưa vào đề bài gửi lemo.
- **Tính nhất quán trong series**: mỗi phim dựng lại từ đầu. Đề xuất: tập 1 tạo "bộ đồ nghề của series" (mã vẽ nhân vật, bảng màu, phụ đề) lưu trong thư mục series; các tập sau dùng lại → rẻ hơn và đồng nhất.
- **Giấy phép**: phim làm ra là của mình, kể cả thương mại, không cần ghi công. Tài liệu (`STYLE.md`…) theo CC BY-NC kèm quyền dùng để làm phim; **đưa tài liệu đó vào một sản phẩm/dịch vụ thì cần giấy phép thương mại**. Vì vậy v2 chỉ đọc thư viện cài trên máy, không chép `STYLE.md` vào repo. Ảnh mẫu của lemo theo CC BY 4.0 → thư viện phải có dòng ghi công "Lemo-Opuscar by Lemomo (LemoLab)". LumReels theo MIT.
- **Chưa kiểm chứng**: chưa dựng trọn tập lemo nào trong v2. Công cụ lemo chạy bằng `sh` (Git Bash trên Windows). Phải chạy thử một tập trước khi coi nhóm này là dùng được.

## 5. Thứ tự làm đề xuất

1. **Thư viện chung + luồng mới**: trang thư viện (lọc, tìm, thẻ, trang chi tiết), form rút gọn theo phong cách, thêm 4 phong cách Xưởng phim + "Của tôi", gắn nhãn và dịch tên ~245 phong cách, dòng ghi công.
2. **Chất lượng LumReels**: kịch bản đọc bản mô tả của mẫu; Thử nhanh nhiều phong cách; Đổi nhạc nền; thẻ mở đầu / kết MISA.
3. **lemo**: chạy thử trọn một tập (bảng trắng hoặc `MISA Flat Cartoon`), sửa đề bài (giọng VieNeu, khung dọc, luật bản đồ), storyboard bằng tờ cảnh chính, bộ đồ nghề series.
4. **Tuỳ chọn**: Edit video tự quay (14 kiểu) như một loại series riêng; gợi ý phong cách bằng AI; storyboard LumReels bằng lưới khung thật.

## 6. Cần chủ dự án quyết định

1. Có đưa **Edit video tự quay** vào v2 không (cài thêm khoảng 6 GB)? Đề xuất: để giai đoạn sau.
2. Có làm **Thử nhanh** nhiều phong cách ngay trong đợt đầu không? Đề xuất: có, tối đa 4 phong cách, clip 8–10 giây.
3. Có ghép **thẻ mở đầu / kết MISA** vào phim LumReels / lemo không? Đề xuất: có, bật tắt theo series.
4. Cho phép chạy thử một tập lemo (30–60 phút, tốn nhiều lượt AI)?
