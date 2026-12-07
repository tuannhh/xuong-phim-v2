# 06 — Giao diện & phần hình

## A. Trang web tại máy (`web/index.html`)

- Một file, JS thuần, định tuyến bằng hash: `#/` (danh sách + cảnh báo nếu máy chưa cài đủ), `#/new` (form), `#/s/<slug>` (series), `#/s/<slug>/edit` (sửa đề bài), `#/drive` (thiết lập/kết nối Google Drive). Tham số `?drive=ok|drive_err=` sau hash chỉ để hiện thông báo rồi bị xoá khỏi địa chỉ.
- Form có 6 mục: Ý tưởng · Quy mô · Phong cách · Nhân vật · Kết tập & ghi chú · Xuất phim lên Google Drive (trạng thái kết nối, tự đẩy, tên thư mục).
- Thẻ phim có dòng "Google Drive": chưa đẩy → "Đẩy lên Drive"; đã đẩy → "Mở trên Drive" + "Đẩy lại"; MP4 mới hơn → "Đẩy bản mới".
- Dựng DOM bằng hàm `h()`; mọi chữ đi qua `textContent` (không chèn HTML thô).
- Trang series: thanh 3 bước, thẻ từng tập theo trạng thái (`de-xuat` → duyệt; `duyet` → viết kịch bản; `kich-ban` → storyboard + duyệt dựng phim + góp ý; `phim` → video, tải MP4/SRT, dựng lại, góp ý), cột phải: tiến trình (log trực tiếp, nút Dừng), ghi chú Claude, bảng nhân vật, đề bài, câu lệnh thay thế.
- Hỏi trạng thái việc nền mỗi 1 giây khi đang chạy, 4 giây khi rảnh; góp ý đang gõ được giữ khi trang vẽ lại.
- **Từ 05/12/2026 (v2) theo MISA Design System 2.0 — chỉ giao diện máy tính** (người dùng không cần giao diện điện thoại; cổng P0 "mobile native" của MDS bỏ qua theo quyết định này). Xem mục "MDS" dưới.

## B. Phần hình Remotion

- `Episode.tsx` nhận `build/timed.json` làm props; `TransitionSeries` nối các cảnh; `scenes/index.ts` ánh xạ `type` → component.
- Template: `hook, title, bullets, stat, quote, compare, steps, icons, chart, kinetic, chat, phone, alert, figure, character, talk, story, outro, custom` (danh sách kiểm ở `tools/ep.mjs`).
- **Cảnh `story`** (`scenes/story.tsx` + `kit/Sets.tsx`): bối cảnh nhiều lớp (`van-phong` ngày/chiều/tối, `nha` đêm/ngày, `hang-o`, `quan-ca-phe` ngày/tối, `ngan-hang`, `phong-hop` ngày/tối, `ngoai-troi` ngày/chiều/tối, `cua-hang`, `cong-an`; danh mục ở `shared/catalog.mjs` SETS, ghế tựa theo `seatFor`, người phụ phía sau theo `hasExtras`), nhân vật ngồi sau bàn tiền cảnh, máy quay `toan|trung|can|man-hinh` + đẩy chậm, nhãn bật (`tag|chip|alert|big|note`), chèn màn hình điện thoại / bảng tổng kết, phụ đề trắng viền đậm trên mặt bàn + nhãn tên người nói (đỏ nếu `villain`).
- **Nhân vật** (`kit/Character.tsx`): minh hoạ phẳng ~6 đầu, vẽ hai lượt viền → tô; 19 tư thế, 14 biểu cảm, 6 trang phục; khuỷu tay gần thân, cử chỉ ở cẳng tay/bàn tay. Hướng cử chỉ tự xoay theo phía nhân vật quay tới (`orientPose`; cảnh truyền `face`/`aim`) — bẫy 17.
- **Logo** (`kit/MisaLogo.tsx`): sinh nguyên hình từ `assets/brand/misa-logo.svg`, luôn kèm khẩu hiệu.
- **LayoutProbe** (`kit/LayoutProbe.tsx`): khi chụp storyboard, đo chữ đè chữ / đè `[data-person]` / tràn khung → `storyboard/layout.json`.

## Bổ sung 2026-11-22 (đổi tên "Xưởng phim")

- Header: logo MISA bản đầy đủ có khẩu hiệu (`/api/brand/misa-logo.svg`, nguyên hình, đặt trên tấm nền trắng vát góc) + chữ "Xưởng phim". Menu: Series của tôi · + Series mới · Thiết lập (`#/settings`; `#/drive` cũ chuyển về đây).
- Form: mục 2 "Nguồn nội dung" — 3 lựa chọn `sourceMode`; khác `claude` thì hiện ô kéo thả file (series mới: giữ trong trình duyệt, tạo series xong mới tải lên), danh sách link Drive / đường dẫn trên máy (kèm ghi chú lấy phần nào), gợi ý quyền đọc Drive.
- Trang series: nút "Mở thư mục phim"; thẻ "Nguồn nội dung" ở cột phải (số file/link, lần đọc gần nhất, file không đọc được); mỗi phim có dòng "Trên máy: <đường dẫn>"; mục "Sửa lời thoại" (tải lười khi mở; chữ đang sửa giữ trong `DRAFT` qua các lần vẽ lại).
- Trang Thiết lập: thư mục phim (Lưu / Mở thư mục; đặt bằng biến môi trường thì khoá) + Google Drive (thêm nút "Cho phép đọc tư liệu trên Drive").
- Cảnh Remotion mới `photo` (`remotion/scenes/special.tsx`): ảnh tư liệu trong khung bo góc theo `ratio`, trôi chậm Ken Burns, nhiều ảnh thì chuyển theo câu thoại (dùng `revealFrames`), chú thích + nguồn; SFX `camera` khi vào cảnh, `whoosh-soft` khi đổi ảnh.

## Hàng đợi dựng (2026-11-22)

- Thanh "Hàng đợi" (`#queuebox`, hàm `queuePanel()`): các tập chờ (nút bỏ từng tập), lịch sử gần đây, nút Tạm dừng / Chạy tiếp / Xoá hàng đợi. Trạng thái lấy từ `GET /api/job` (`QUEUE`).
- Nút dựng của từng tập (`renderBtn`) đổi thành nhãn "đang dựng" / "trong hàng đợi · thứ N" khi tập đó đang chạy / đang chờ.
- Thẻ "Dựng lần lượt các tập đã duyệt kịch bản" (`batchCard`) hiện khi ≥ 2 tập có kịch bản: tập chưa có MP4 chọn sẵn, tập "kịch bản đã sửa" để trống.
- `poll` vẽ lại trang series khi hàng đợi đổi / việc nền đổi để nhãn luôn đúng.
- Outro (`scenes/basic.tsx`) không còn dòng "Tập sau" — chỉ CTA, handle, logo.

## Bổ sung 2026-11-23

- Header + các điểm nhấn tối (nút tối, số mục, toast) chuyển sang xanh navy (`--navy:#103A7A`, header gradient #0E3370→#15468F) — chủ dự án chê nền đen chữ trắng "trông như màu tang".
- `sugFor(field, el, set, ctx)`: bọc một ô nhập kèm nút "✦ Gợi ý" + 3 phương án bấm để điền (ẩn khi máy không có `claude`). Ô nhập gốc vẫn là phần tử cũ (code khác đọc `.value` không đổi).
- Form mục 4 "Nhạc nền": chọn nguồn, kéo thả file nhạc / đường dẫn, thanh âm lượng (`rangeRow`). Mục 7 "Watermark": khung xem trước theo khung hình (nền = ảnh storyboard đầu tiên của series nếu có), kéo thả chữ/logo bằng pointer events, thanh cỡ/độ mờ; mục Drive thành mục 8.
- Danh mục trang phục/tóc/bối cảnh/mascot lấy từ `META` (máy chủ đọc `shared/catalog.mjs`), không còn hằng số cứng trong trang.
- Mascot: nút "+ Mascot" ở mục nhân vật → thẻ riêng `mascotCard` (`kind: 'mascot'`): chọn mascot vẽ sẵn (`META.mascots`) hoặc "Ảnh mascot của tôi" (tải PNG qua `/asset?kind=mascot` → `series/<slug>/assets/mascot-*`, nhân vật lưu `image: 'series-assets/<file>'`); chọn giọng nam/nữ; không có tóc/trang phục. Series chưa tạo thì chưa tải ảnh được.
- Trang Thiết lập (2026-11-23): thẻ "AI viết kịch bản" (`aiCard`: chọn Claude Code / Codex kèm trạng thái cài/đăng nhập, bảng Việc–Model–Effort, model Claude = tên tắt + bản cố định + "Nhập tên model khác…", model Codex hỏi `/api/ai/codex-models` khi chọn Codex, effort theo model; Lưu / Về mặc định / Cập nhật danh sách model) và thẻ "Tự mở Xưởng phim khi bật máy" (`autoCard`). Nhãn giao diện nói "AI" thay vì "Claude" ở các chỗ dùng chung cho cả hai công cụ.

## Thêm tập + Nhân bản (2026-11-24)
- Trang series: thẻ "+ Thêm tập cho series" (`addCard`) dưới danh sách tập — số tập, nội dung (Gợi ý `batchIdea`), nguồn (`segPick`), tư liệu (`matWidget`: file chọn trước được giữ rồi tải lên khi bấm, link Drive/đường dẫn). Bấm "Lập kế hoạch tập thêm" = PUT batch → tải file `?batch=` → `runJob(…'plan-add', …, { batch })`. Đợt nháp (chưa lập) tự mở lại; danh sách "Các đợt đã thêm" có "Lập lại đợt này" theo góp ý. Thẻ tập thêm ghi "tập thêm · đợt N".
- Nút "Nhân bản" ở đầu trang series → `#/s/<slug>/clone` (`cloneView`): tên, ý tưởng, khán giả, số tập, thời lượng, khung hình, ghi chú, (ô mang tư liệu nếu series có); liệt kê những gì giữ nguyên / không mang sang.

## MDS 2.0 — giao diện máy tính (2026-12-05, v2)
- Bộ MDS chép vào `web/mds/` bằng `node tools/mds-sync.mjs` (`pnpm mds`) từ skill `misa-design-system`: `tokens.css` NGUYÊN VĂN, font Inter Variable, `icons.js` (registry icon Tabler stroke 1.5 → `window.MDS_ICONS`). Máy chủ phục vụ `GET /mds/(fonts/)?<tên>.(css|js|woff2)`. Không sửa tay `web/mds/`; CSS trang chỉ dùng `var(--mds-*)`, KHÔNG khai báo lại biến `--mds-*` hay bộ biến song song (đã bỏ `--navy/--y/--mut…` và chế độ tối).
- Khung app: `html,body{height:100%;overflow:hidden}` → `.shell` = header `.hb` 48px nền brand (nút 9 chấm "Chuyển ứng dụng" mở danh sách ứng dụng trên máy: v2 / LumReels 4400 / v1 4710 · logo MISA đầy đủ trên tấm trắng + "Xưởng phim" 20px · nhãn việc đang chạy · Thiết lập cuối cụm) + sidebar trắng `.sb` 200/64px (Series của tôi · Series mới · Thử nhanh · Lịch đăng · Thiết lập; nút Thu gọn nhớ ở `localStorage xp2-sb`; thu gọn thì rê chuột hiện tên mục nổi đè) + vùng nội dung cuộn `main#scroller` (chứa `#app`). Body KHÔNG cuộn: code cuộn dùng `SCR.scrollTo/scrollTop`, không `window.scrollTo`.
- Icon: hàm `icon(name, size)` dựng SVG từ `MDS_ICONS` (không chèn HTML); phần tử tĩnh dùng `data-ic="tên"`.
- Nút `.btn` = MButton neutral (cao tối thiểu 32, rộng tối thiểu 80, bo 8, chữ 13 medium) · `.btn.pri` = Primary brand-600/700/800 · `.btn.dark` = nút bật/tắt đang bật (nền brand-50). **Primary luôn ngoài cùng bên phải**: `priRight()` (MutationObserver trên `#app`) tự dời `.btn.pri` ra sau nút cuối cùng cùng hàng — viết mã mới vẫn nên đặt Primary cuối.
- Ô nhập 36px bo 8, viền `--mds-border`, focus viền brand; thẻ `.card` trắng bo 8 + `--mds-shadow-card` (không viền); nhãn `.pill`/`.bdg` kiểu MTag soft; toast góc trên phải nền trắng có icon; hộp chi tiết phong cách kiểu MDialog; thanh Lưu/Huỷ `.sticky` ghim đáy vùng cuộn.
- **Parity một phần** (báo người dùng): `<select>`, checkbox, radio vẫn là phần tử gốc của trình duyệt, chỉ ép CSS cho giống MSelect/MCheckbox (chevron, 16px bo 4, tô brand) — bảng xổ của `<select>` vẫn là của trình duyệt. Menu lọc thư viện (`.dd`) là bảng xổ tự dựng theo MSelect.
- **Phân trang thư viện phong cách** (05/12/2026): thanh `.pg` dưới lưới theo MDS TablePaging — trái "Tổng số: N", phải "Số phong cách/trang" 20/50/100 (nhớ ở `localStorage xp2-pg`) + khoảng `1 - 20` + 4 nút icon (đầu/trước/sau/cuối; registry MDS không có `chevron-*-pipe` nên dùng `chevrons-left/right`). Không dùng dãy số trang (quy chuẩn MDS). Đổi bộ lọc/từ khoá → về trang 1 (so chữ ký bộ lọc `GAL.sig` trong `draw()`); chuyển trang cuộn `SCR` về đầu. Ô đếm trên thanh lọc ghi `1–20 / 243 phong cách`.
- Ảnh mẫu lemo ngang 16:9 trong thẻ dọc 3:4: `.thw` = ảnh nguyên khung ở giữa + nền là chính ảnh phóng to làm mờ (biến `--bgimg`), không cắt hình, không viền đen.

## Phong cách của tôi + kiểm thử (2026-12-07, v2 đợt 4)
- Lọc + phân trang thư viện là hàm thuần ở `web/js/gallery.js` (`window.XPG`: `match`, `vOk`, `memb`, `sig`, `page`, `SIZES`), nạp bằng `<script src="/js/gallery.js">`. Sửa luật lọc ở ĐÂY (không viết lại trong index.html) — `tools/test/gallery.test.mjs` nạp đúng file này.
- Nút "Tạo phong cách của tôi" ở đầu thư viện → `#/cua-toi` (form: Bắt đầu từ [Sửa từ phong cách có sẵn + chọn gốc có ảnh xem trước | Từ trang trắng] · khung 9:16/16:9 · tên, mô tả, dùng để làm gì, "Bạn muốn hình thế nào" · ảnh tham khảo / ảnh mẫu riêng · chất liệu ≤ 4, chủ đề ≤ 5, giọng). Hộp chi tiết phong cách lemo thư viện có nút "Làm bản của tôi" → `#/cua-toi?base=<mã>`. `#/cua-toi/<slug>` = sửa nhãn.
- Lưu: tạo (`write:false`) → tải ảnh → gọi `/write` (ảnh có trước khi AI chạy) → về thư viện lọc sẵn "Của tôi". Thẻ hiện "AI đang viết" (`writing` từ /api/styles) / "Chưa xong" (`ready:false`); chưa xong thì nút Dùng / Xem thử tắt. Hộp chi tiết phong cách của tôi: bắt đầu từ gì, yêu cầu gốc, "AI đã làm", ảnh so với gốc, ô góp ý + "Sửa bằng AI" / "Viết lại bằng AI", Sửa thông tin, Xoá (trái). Việc xong → `poll()` nạp lại thư viện. Nhãn việc trên đầu trang của việc không thuộc series trỏ về thư viện / Thử nhanh (trước là `#/s/null`).
