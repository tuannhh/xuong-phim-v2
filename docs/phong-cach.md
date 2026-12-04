# Thư viện phong cách — Xưởng phim v2

Sinh tự động bởi `pnpm styles` — đừng sửa tay (nhãn và tên tiếng Việt sửa ở `data/phong-cach.json`). LumReels: `D:\MISA-project\lumreels` · lemo-opuscar: `~\lemo-opuscar` · phong cách của tôi: `~\lemo-my-styles`.
Người dùng chọn ở trang web: "+ Series mới" mở thư viện (lọc theo Loại / Chất liệu / Làm phim về) → chọn → điền đề bài. Lưu ở `brief.engine` + `brief.look` → `bible.engine` + `bible.style` (Xưởng phim: `brief.style`).

Loại: Xưởng phim · Của tôi · Faceless · Quảng cáo · Đa phong cách · Việt Nam hoá · Phim nghệ thuật. Chất liệu: Nhân vật hoạt hình · 3D, mô hình · Tranh vẽ, minh hoạ · In ấn, áp phích · Thủ công, truyền thống · Chữ, đồ hoạ phẳng · Sơ đồ, bảng viết · Pixel, trò chơi · Màn hình, giao diện · Dữ liệu, bản đồ · Phim cũ, tư liệu · Ánh sáng, trừu tượng. Làm phim về: Giải thích kiến thức · Tài chính, số liệu · Kể chuyện · Tin tức · Tình huống công sở · Giới thiệu sản phẩm · Lịch sử, văn hoá · Thiếu nhi · Hài, giải trí · Quảng cáo, bán hàng · An ninh mạng, cảnh báo.

## Xưởng phim (`engine: "remotion"`) — 3

| Mã | Phong cách | Mô tả |
|---|---|---|
| `tinh-huong` | Phim tình huống MISA | Nhân vật MISA diễn trong văn phòng, ở nhà; có máy quay, nhãn bật, màn hình điện thoại. Hợp kể một tình huống có thật. |
| `thong-tin` | Đồ hoạ thông tin | Người dẫn + danh sách, số liệu, so sánh. Hợp mẹo, kiến thức, tổng kết. |
| `ket-hop` | Tình huống + tổng kết | Mở bằng tình huống nhân vật, chốt bằng phần thông tin dễ nhớ. |

## Của tôi (`engine: "lemo"`, mã `my/<slug>`) — 1

| Mã | Phong cách | Dựa trên |
|---|---|---|
| `my/misa-flat-cartoon` | Hoạt hình phẳng MISA | `midcentury-toon` |

## LumReels (`engine: "lumreels"`) — 143

AI của LumReels viết cảnh HTML/SVG/WebGL theo bản mô tả mẫu, tự kiểm khung xem thử rồi render; nhạc + SFX khớp chuyển động. "Giọng" = cách dùng giọng mặc định của phong cách (một người dẫn / không lời — chữ trên hình + nhạc); người dùng đổi được ở form, giọng luôn là VieNeu. Độ khó 2–5.

| Mã | Phong cách | Loại | Nhãn | Giọng | Khó |
|---|---|---|---|---|---|
| `001` | Hố đen giả định | Faceless | Ánh sáng, trừu tượng, Giải thích kiến thức | Một người dẫn nam · trẻ, chậm, hơi bí ẩn · đọc chậm | 4 |
| `002` | Tia nắng dưới đại dương | Faceless | Ánh sáng, trừu tượng, Giải thích kiến thức, Kể chuyện | Một người dẫn · trầm, nhẹ như kể chuyện phim tài liệu · đọc chậm | 3 |
| `003` | Hoạt hình phẳng viền đậm, giờ trôi | Faceless | Nhân vật hoạt hình, Hài, giải trí, Tình huống công sở | Không lời — chữ trên hình + nhạc | 4 |
| `004` | Hồ sơ bí ẩn đêm bão | Faceless | Phim cũ, tư liệu, In ấn, áp phích, Kể chuyện | Một người dẫn nam · trầm, thì thầm kiểu tài liệu bí ẩn · nhịp vừa | 3 |
| `005` | Zoom thang đo vũ trụ | Faceless | Ánh sáng, trừu tượng, Giải thích kiến thức | Một người dẫn · trẻ, ấm, hơi tinh nghịch · nhịp vừa | 3 |
| `006` | Bản đồ giấy da, chibi đối đầu | Faceless | Dữ liệu, bản đồ, Nhân vật hoạt hình, Lịch sử, văn hoá, Giải thích kiến thức | Một người dẫn nam · kể chuyện, hơi hài hước · đọc nhanh | 4 |
| `007` | Truyện tin nhắn | Faceless | Màn hình, giao diện, Kể chuyện | Không lời — chữ trên hình + nhạc | 2 |
| `008` | Kawaii pastel soi kính lúp | Faceless | Nhân vật hoạt hình, Tranh vẽ, minh hoạ, Thiếu nhi, Giải thích kiến thức | Một người dẫn nữ · trẻ, vui, rõ chữ cho trẻ em · nhịp vừa | 3 |
| `009` | Bảng terminal xanh lãi kép | Faceless | Dữ liệu, bản đồ, Màn hình, giao diện, Tài chính, số liệu | Không lời — chữ trên hình + nhạc (thêm người dẫn được) | 2 |
| `010` | Platformer pixel 8-bit CRT | Faceless | Pixel, trò chơi, Hài, giải trí | Một người dẫn nam · hào hứng kiểu YouTuber game · nhịp vừa | 3 |
| `011` | Giấy cắt dán giải thích | Faceless | In ấn, áp phích, Nhân vật hoạt hình, Giải thích kiến thức, Kể chuyện | Một người dẫn nữ · trẻ, thân thiện · nhịp vừa | 3 |
| `012` | Thuỷ mặc trích dẫn | Faceless | Tranh vẽ, minh hoạ, Kể chuyện, Lịch sử, văn hoá | Một người dẫn nam · trầm, ngắt nghỉ dài khi đọc trích dẫn · đọc chậm | 3 |
| `014` | Drone 3D phố đêm low-poly | Quảng cáo | 3D, mô hình, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc | 4 |
| `015` | Diorama 3D tua nhanh công trình | Quảng cáo | 3D, mô hình, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc | 4 |
| `016` | Đồ chơi 3D bóng đổi màu | Quảng cáo | 3D, mô hình, Quảng cáo, bán hàng, Giới thiệu sản phẩm | Không lời — chữ trên hình + nhạc (thêm người dẫn được) | 3 |
| `017` | Siêu anh hùng truyện tranh | Quảng cáo | Nhân vật hoạt hình, In ấn, áp phích, Quảng cáo, bán hàng, Hài, giải trí | Không lời — chữ trên hình + nhạc (thêm người dẫn được) | 3 |
| `018` | Cẩm thạch lỏng hồng gân vàng | Quảng cáo | Ánh sáng, trừu tượng, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc (thêm người dẫn được) | 4 |
| `019` | Neon phòng tập tường gạch | Quảng cáo | Ánh sáng, trừu tượng, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc (thêm người dẫn được) | 3 |
| `020` | Bàn gỗ nhìn từ trên, vẽ bọt sữa | Quảng cáo | Tranh vẽ, minh hoạ, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc (thêm người dẫn được) | 3 |
| `021` | Gieo hạt thành nhà | Quảng cáo | Tranh vẽ, minh hoạ, Tài chính, số liệu, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc (thêm người dẫn được) | 3 |
| `022` | Băng VHS nửa đêm | Faceless | Phim cũ, tư liệu, Kể chuyện | Không lời — chữ trên hình + nhạc (thêm người dẫn được) | 4 |
| `023` | Bình gốm kể chuyện | Faceless | 3D, mô hình, Thủ công, truyền thống, Lịch sử, văn hoá, Kể chuyện | Một người dẫn nam · trầm, kể khớp từng chữ trên màn hình · đọc chậm | 4 |
| `024` | Vách hang dưới ánh đuốc | Faceless | Tranh vẽ, minh hoạ, Lịch sử, văn hoá | Một người dẫn nam · trầm ấm, đọc từng cụm chữ trên màn hình · đọc chậm | 4 |
| `025` | Tranh khắc gỗ dân gian | Faceless | In ấn, áp phích, Lịch sử, văn hoá, Kể chuyện | Một người dẫn · giọng kể trầm, ngắt nhịp ở dấu ba chấm · đọc chậm | 4 |
| `026` | Truyện vải nỉ trước giờ ngủ | Faceless | Thủ công, truyền thống, Thiếu nhi, Kể chuyện | Một người dẫn nữ · ấm, thì thầm như kể chuyện ru ngủ · đọc chậm | 3 |
| `027` | Bóc tách cơ khí 3D | Faceless | 3D, mô hình, Giải thích kiến thức, Giới thiệu sản phẩm | Một người dẫn nam · rõ chữ, điềm tĩnh · nhịp vừa | 5 |
| `028` | Bản thảo trung cổ | Faceless | Tranh vẽ, minh hoạ, Lịch sử, văn hoá | Một người dẫn · giọng kể hài hước · nhịp vừa | 3 |
| `029` | Phim câm kinh dị | Faceless | Phim cũ, tư liệu, Kể chuyện | Không lời — chữ trên hình + nhạc | 3 |
| `030` | Cắt cát động 3D | Faceless | 3D, mô hình, Hài, giải trí | Không lời — chữ trên hình + nhạc | 4 |
| `031` | Tranh gạch men lật | Faceless | Thủ công, truyền thống, 3D, mô hình, Lịch sử, văn hoá | Không lời — chữ trên hình + nhạc (thêm người dẫn được) | 4 |
| `032` | Rối bóng giấy đục lỗ | Faceless | Thủ công, truyền thống, Thiếu nhi, Kể chuyện | Không lời — chữ trên hình + nhạc (thêm người dẫn được) | 3 |
| `033` | Áp phích du lịch cổ điển | Faceless | In ấn, áp phích, Lịch sử, văn hoá | Không lời — chữ trên hình + nhạc (thêm người dẫn được) | 3 |
| `034` | Đất sét meme 3D | Faceless | 3D, mô hình, Nhân vật hoạt hình, Hài, giải trí | Không lời — chữ trên hình + nhạc | 5 |
| `035` | Quán nhỏ đêm mưa 3D | Faceless | 3D, mô hình, Kể chuyện | Không lời — chữ trên hình + nhạc | 5 |
| `036` | Phố đêm đông khách 3D | Faceless | 3D, mô hình, Kể chuyện | Không lời — chữ trên hình + nhạc | 5 |
| `037` | Mười chất liệu một bố cục | Đa phong cách | Tranh vẽ, minh hoạ, Ánh sáng, trừu tượng, Quảng cáo, bán hàng, Giới thiệu sản phẩm | Không lời — chữ trên hình + nhạc | 5 |
| `038` | Tám chất liệu một cú nhảy | Đa phong cách | Ánh sáng, trừu tượng, Tranh vẽ, minh hoạ, Quảng cáo, bán hàng, Hài, giải trí | Không lời — chữ trên hình + nhạc | 5 |
| `039` | Trailer hành động nhại | Quảng cáo | Chữ, đồ hoạ phẳng, 3D, mô hình, Quảng cáo, bán hàng, Hài, giải trí | Một người dẫn nam · trầm khàn kiểu trailer phim · đọc chậm | 5 |
| `040` | Tranh khắc lino ba màu | Quảng cáo | In ấn, áp phích, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc (thêm người dẫn được) | 3 |
| `041` | Mô hình tí hon tilt-shift | Quảng cáo | 3D, mô hình, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc | 5 |
| `042` | Áp phích Bauhaus phá ngộ nhận | Quảng cáo | Chữ, đồ hoạ phẳng, In ấn, áp phích, Tài chính, số liệu, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc | 2 |
| `043` | HUD camera nhiệt ironbow | Quảng cáo | Dữ liệu, bản đồ, Màn hình, giao diện, Quảng cáo, bán hàng | Một người dẫn nữ · ấm, nhẹ nhàng, chỉ đọc một câu trấn an · nhịp vừa | 3 |
| `044` | Sách pop-up giấy cắt 3D | Quảng cáo | 3D, mô hình, Thủ công, truyền thống, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc | 4 |
| `045` | Trang manga tram chấm đen trắng | Quảng cáo | Nhân vật hoạt hình, In ấn, áp phích, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc | 4 |
| `046` | Màu nước phác hoạ | Quảng cáo | Tranh vẽ, minh hoạ, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc (thêm người dẫn được) | 4 |
| `047` | Origami tự gấp dưới đèn bàn | Quảng cáo | Thủ công, truyền thống, 3D, mô hình, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc (thêm người dẫn được) | 4 |
| `048` | Zine photocopy cắt dán | Quảng cáo | In ấn, áp phích, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc | 3 |
| `049` | Đảo voxel isometric lơ lửng | Quảng cáo | 3D, mô hình, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc | 4 |
| `050` | Bóng bay xoắn 3D | Quảng cáo | 3D, mô hình, Nhân vật hoạt hình, Quảng cáo, bán hàng, Hài, giải trí | Không lời — chữ trên hình + nhạc (thêm người dẫn được) | 5 |
| `051` | Áp phích Art Deco vàng kim | Quảng cáo | In ấn, áp phích, Chữ, đồ hoạ phẳng, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc (thêm người dẫn được) | 3 |
| `052` | Hoạt hình rubber-hose phim cũ | Quảng cáo | Nhân vật hoạt hình, Phim cũ, tư liệu, Quảng cáo, bán hàng, Hài, giải trí | Không lời — chữ trên hình + nhạc (thêm người dẫn được) | 4 |
| `053` | Món ăn anime lấp lánh | Quảng cáo | Tranh vẽ, minh hoạ, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc (thêm người dẫn được) | 4 |
| `054` | Tranh khắc thực vật cổ | Quảng cáo | Tranh vẽ, minh hoạ, In ấn, áp phích, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc (thêm người dẫn được) | 3 |
| `055` | Thế giới kẹo 3D lông xù | Quảng cáo | 3D, mô hình, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc | 5 |
| `056` | Màn hình máy tính 90s pixel | Quảng cáo | Màn hình, giao diện, Pixel, trò chơi, Quảng cáo, bán hàng, Giới thiệu sản phẩm | Không lời — chữ trên hình + nhạc | 3 |
| `057` | Tranh bút sáp thiếu nhi | Quảng cáo | Tranh vẽ, minh hoạ, Quảng cáo, bán hàng, Thiếu nhi | Không lời — chữ trên hình + nhạc | 3 |
| `058` | Cắt vật thể thủy tinh 3D | Faceless | 3D, mô hình, Hài, giải trí | Không lời — chữ trên hình + nhạc | 5 |
| `059` | Phông nền anime gió lộng | Faceless | Tranh vẽ, minh hoạ, Kể chuyện | Một người dẫn nữ · trầm ấm, đọc câu mở và câu kết · đọc chậm | 4 |
| `060` | Phòng ngủ 3D đổi ánh sáng | Faceless | 3D, mô hình, Thiếu nhi, Kể chuyện | Một người dẫn · ấm, thì thầm vừa phải như kể chuyện · đọc chậm | 5 |
| `061` | Kính bóng trời xanh Y2K | Quảng cáo | Ánh sáng, trừu tượng, 3D, mô hình, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc (thêm người dẫn được) | 3 |
| `062` | Poster in risograph 3 màu | Quảng cáo | In ấn, áp phích, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc | 3 |
| `063` | Poster phim kinh dị màu 60s | Faceless | Tranh vẽ, minh hoạ, Phim cũ, tư liệu, Hài, giải trí, Kể chuyện | Không lời — chữ trên hình + nhạc (thêm người dẫn được) | 3 |
| `064` | Poster xiếc phẳng sọc toả tia | Quảng cáo | In ấn, áp phích, Nhân vật hoạt hình, Quảng cáo, bán hàng, Thiếu nhi | Không lời — chữ trên hình + nhạc (thêm người dẫn được) | 2 |
| `065` | Tấm đan len stop-motion | Quảng cáo | Thủ công, truyền thống, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc | 4 |
| `066` | Kính đóng băng tan lộ ánh ấm | Quảng cáo | Ánh sáng, trừu tượng, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc | 4 |
| `067` | Thạch 3D trong suốt nảy rung | Quảng cáo | 3D, mô hình, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc | 4 |
| `068` | Linh vật đồ chơi nhựa 3D lắp món | Quảng cáo | 3D, mô hình, Nhân vật hoạt hình, Quảng cáo, bán hàng, Hài, giải trí | Một người dẫn nam · trầm, giả giọng Ý cường điệu, vui · nhịp vừa | 4 |
| `069` | Sa mạc xà cừ phụ đề serif | Faceless | 3D, mô hình, Ánh sáng, trừu tượng, Kể chuyện | Một người dẫn · trầm ấm, như kể chuyện trước giờ ngủ · đọc chậm | 4 |
| `070` | Mô hình phố tilt-shift low-poly | Quảng cáo | 3D, mô hình, Quảng cáo, bán hàng, Lịch sử, văn hoá | Không lời — chữ trên hình + nhạc | 4 |
| `071` | Sân khấu opera rèm nhung vàng | Quảng cáo | Tranh vẽ, minh hoạ, Ánh sáng, trừu tượng, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc (thêm người dẫn được) | 3 |
| `072` | Đất sét 3D macro mờ tiền cảnh | Quảng cáo | 3D, mô hình, Quảng cáo, bán hàng | Một người dẫn · ấm, như đang mỉm cười · đọc chậm | 5 |
| `073` | Macro vảy hạt cườm lấy nét | Faceless | Ánh sáng, trừu tượng, Giải thích kiến thức | Một người dẫn · thì thầm, tò mò kiểu phim tài liệu · nhịp vừa | 4 |
| `074` | Hành lang Art Deco đồng đỏ | Quảng cáo | 3D, mô hình, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc | 4 |
| `075` | Quảng cáo TV 70s thước vẽ hoa | Quảng cáo | Phim cũ, tư liệu, Chữ, đồ hoạ phẳng, Quảng cáo, bán hàng | Một người dẫn · người dẫn quảng cáo kiểu cũ, hào hứng · nhịp vừa | 3 |
| `076` | Phác chì trượt lộ món thật | Quảng cáo | Tranh vẽ, minh hoạ, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc | 3 |
| `077` | Nét bút bi sôi nguệch ngoạc | Faceless | Nhân vật hoạt hình, Hài, giải trí, Tình huống công sở | Không lời — chữ trên hình + nhạc | 2 |
| `078` | Vải nhuộm chàm đổi màu loang | Quảng cáo | Thủ công, truyền thống, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc | 4 |
| `079` | Sân khấu rối 3D sơn mài mặt gương | Quảng cáo | 3D, mô hình, Thủ công, truyền thống, Lịch sử, văn hoá, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc (thêm người dẫn được) | 5 |
| `080` | Tranh cuộn dân gian minhwa cử động | Quảng cáo | Tranh vẽ, minh hoạ, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc | 3 |
| `081` | Gốm vỡ tự ghép vàng kintsugi 3D | Quảng cáo | 3D, mô hình, Thủ công, truyền thống, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc (thêm người dẫn được) | 4 |
| `082` | Tranh dân gian Madhubani tự vẽ | Quảng cáo | Tranh vẽ, minh hoạ, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc | 3 |
| `083` | Vẽ màu trên nước ebru kéo kim | Quảng cáo | Thủ công, truyền thống, Tranh vẽ, minh hoạ, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc (thêm người dẫn được) | 4 |
| `084` | Bích hoạ Ai Cập dưới ánh đuốc | Quảng cáo | Tranh vẽ, minh hoạ, Quảng cáo, bán hàng, Lịch sử, văn hoá | Không lời — chữ trên hình + nhạc | 3 |
| `085` | Khung cửi dệt từng mũi vải | Quảng cáo | Thủ công, truyền thống, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc | 3 |
| `086` | Tranh vector viền đậm dưới trăng | Faceless | Nhân vật hoạt hình, Thiếu nhi, Kể chuyện | Một người dẫn nữ · ấm, thì thầm như hát ru · đọc chậm | 3 |
| `087` | Biển sơn tay fileteado | Quảng cáo | Thủ công, truyền thống, Chữ, đồ hoạ phẳng, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc | 3 |
| `088` | Poster Vị lai sáp màu chéo | Quảng cáo | In ấn, áp phích, Chữ, đồ hoạ phẳng, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc | 3 |
| `089` | Tranh ấn tượng nét cọ sống | Quảng cáo | Tranh vẽ, minh hoạ, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc | 4 |
| `090` | Poster chicha neon cầu vồng | Quảng cáo | Chữ, đồ hoạ phẳng, In ấn, áp phích, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc (thêm người dẫn được) | 3 |
| `091` | Tờ flash xăm bật sticker | Quảng cáo | Tranh vẽ, minh hoạ, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc | 3 |
| `092` | Ảnh in cyanotype mép cọ | Faceless | In ấn, áp phích, Giải thích kiến thức | Một người dẫn · trầm ấm, kiểu phim tài liệu · đọc chậm | 4 |
| `093` | Gạch nhựa 3D stop-motion | Quảng cáo | 3D, mô hình, Quảng cáo, bán hàng, Thiếu nhi | Không lời — chữ trên hình + nhạc (thêm người dẫn được) | 4 |
| `094` | Gameplay 3D low-poly PS1 | Quảng cáo | Pixel, trò chơi, 3D, mô hình, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc | 4 |
| `095` | Bìa tạp chí pulp halftone | Quảng cáo | In ấn, áp phích, Quảng cáo, bán hàng, Hài, giải trí | Không lời — chữ trên hình + nhạc (thêm người dẫn được) | 3 |
| `096` | Kim loại nóng chảy macro 3D | Quảng cáo | 3D, mô hình, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc (thêm người dẫn được) | 5 |
| `097` | Anime cel đối kháng hoàng hôn | Quảng cáo | Nhân vật hoạt hình, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc (thêm người dẫn được) | 4 |
| `098` | Bàn bài nhung đỏ in cổ | Faceless | In ấn, áp phích, Hài, giải trí | Không lời — chữ trên hình + nhạc (thêm người dẫn được) | 3 |
| `099` | Bo mạch macro 3D phát sáng | Quảng cáo | 3D, mô hình, Quảng cáo, bán hàng, Giới thiệu sản phẩm | Không lời — chữ trên hình + nhạc | 4 |
| `100` | Đám mây điểm quét LiDAR | Faceless | Dữ liệu, bản đồ, 3D, mô hình, Giải thích kiến thức, Lịch sử, văn hoá | Một người dẫn nam · trầm kiểu phim tài liệu · nhịp vừa | 4 |
| `101` | Áp phích Art Nouveau in đá | Quảng cáo | In ấn, áp phích, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc | 3 |
| `102` | Áp phích psychedelic tan chảy | Quảng cáo | In ấn, áp phích, Ánh sáng, trừu tượng, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc | 4 |
| `103` | Vệt sáng phơi sáng dài | Quảng cáo | Ánh sáng, trừu tượng, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc | 3 |
| `104` | Sơ đồ tuyến tàu vẽ ký tự | Quảng cáo | Dữ liệu, bản đồ, Chữ, đồ hoạ phẳng, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc (thêm người dẫn được) | 3 |
| `105` | Biển LED 3D ảo giác góc phố | Quảng cáo | 3D, mô hình, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc | 5 |
| `106` | Dây cước trường véc-tơ | Đa phong cách | Ánh sáng, trừu tượng, Giải thích kiến thức, Tài chính, số liệu | Không lời — chữ trên hình + nhạc | 5 |
| `107` | Hàng Trống khí tượng | Việt Nam hoá | Thủ công, truyền thống, Dữ liệu, bản đồ, Tin tức, Lịch sử, văn hoá, Tài chính, số liệu | Không lời — chữ trên hình + nhạc | 3 |
| `108` | Tem thư khui hộp | Đa phong cách | In ấn, áp phích, Quảng cáo, bán hàng, Tài chính, số liệu | Không lời — chữ trên hình + nhạc | 2 |
| `109` | Biểu đồ manga | Đa phong cách | Dữ liệu, bản đồ, In ấn, áp phích, Tài chính, số liệu, Tin tức, Hài, giải trí | Không lời — chữ trên hình + nhạc | 3 |
| `110` | Rối nước đất sét | Việt Nam hoá | 3D, mô hình, Thủ công, truyền thống, Lịch sử, văn hoá, Giải thích kiến thức | Không lời — chữ trên hình + nhạc | 4 |
| `111` | Kính vạn hoa like | Đa phong cách | Ánh sáng, trừu tượng, Quảng cáo, bán hàng, Hài, giải trí | Không lời — chữ trên hình + nhạc | 3 |
| `112` | Sơn mài glitch | Việt Nam hoá | Thủ công, truyền thống, Ánh sáng, trừu tượng, Lịch sử, văn hoá, Tài chính, số liệu | Không lời — chữ trên hình + nhạc | 4 |
| `113` | Con dấu tiếp vận | Đa phong cách | In ấn, áp phích, Chữ, đồ hoạ phẳng, Tình huống công sở, Giải thích kiến thức | Không lời — chữ trên hình + nhạc | 3 |
| `114` | Tre zoetrope quét mã | Việt Nam hoá | Thủ công, truyền thống, Giải thích kiến thức, Thiếu nhi | Không lời — chữ trên hình + nhạc | 4 |
| `115` | Màn kim sonar | Đa phong cách | 3D, mô hình, Dữ liệu, bản đồ, Giải thích kiến thức, Hài, giải trí | Không lời — chữ trên hình + nhạc | 4 |
| `116` | Giấy dó điện tim | Việt Nam hoá | Dữ liệu, bản đồ, Thủ công, truyền thống, Giải thích kiến thức, Tài chính, số liệu | Không lời — chữ trên hình + nhạc | 3 |
| `117` | Diều tre khí động truyện dọc | Việt Nam hoá | Tranh vẽ, minh hoạ, Sơ đồ, bảng viết, Thiếu nhi, Giải thích kiến thức | Không lời — chữ trên hình + nhạc | 4 |
| `118` | Bể cá bảng tính | Đa phong cách | Màn hình, giao diện, Dữ liệu, bản đồ, Tài chính, số liệu | Không lời — chữ trên hình + nhạc | 3 |
| `119` | Tin nhắn bảng đất sét | Đa phong cách | Màn hình, giao diện, 3D, mô hình, Tình huống công sở, Tài chính, số liệu | Không lời — chữ trên hình + nhạc | 4 |
| `120` | Vở ô li sống dậy | Việt Nam hoá | Sơ đồ, bảng viết, Tranh vẽ, minh hoạ, Giải thích kiến thức, Thiếu nhi, Tài chính, số liệu | Không lời — chữ trên hình + nhạc | 2 |
| `121` | Pháp lam dự báo | Việt Nam hoá | Thủ công, truyền thống, Tin tức, Lịch sử, văn hoá | Không lời — chữ trên hình + nhạc | 4 |
| `122` | Vá áo jean | Đa phong cách | Thủ công, truyền thống, Tài chính, số liệu, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc | 3 |
| `123` | Khuôn bánh in chữ | Việt Nam hoá | 3D, mô hình, Thủ công, truyền thống, Lịch sử, văn hoá, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc | 4 |
| `124` | Mực tàu tỉ số | Đa phong cách | Tranh vẽ, minh hoạ, Chữ, đồ hoạ phẳng, Tài chính, số liệu, Tin tức | Không lời — chữ trên hình + nhạc | 3 |
| `125` | Gốm lam Bát Tràng lỏng | Việt Nam hoá | Thủ công, truyền thống, Lịch sử, văn hoá, Kể chuyện | Không lời — chữ trên hình + nhạc | 4 |
| `126` | Trống đồng mưa đạn | Việt Nam hoá | Pixel, trò chơi, Thủ công, truyền thống, An ninh mạng, cảnh báo, Hài, giải trí | Không lời — chữ trên hình + nhạc | 4 |
| `127` | Đông Hồ có thanh máu | Việt Nam hoá | Thủ công, truyền thống, Pixel, trò chơi, Tài chính, số liệu, Lịch sử, văn hoá | Không lời — chữ trên hình + nhạc | 3 |
| `128` | Bảng điện chứng khoán thơ | Việt Nam hoá | Dữ liệu, bản đồ, Chữ, đồ hoạ phẳng, Tài chính, số liệu, Lịch sử, văn hoá | Không lời — chữ trên hình + nhạc | 2 |
| `129` | Đèn kéo quân | Việt Nam hoá | Thủ công, truyền thống, Kể chuyện, Lịch sử, văn hoá, Tài chính, số liệu | Không lời — chữ trên hình + nhạc | 3 |
| `130` | Phông chiếu sau truy đuổi | Đa phong cách | In ấn, áp phích, Màn hình, giao diện, Giới thiệu sản phẩm, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc | 4 |
| `131` | Khảm vàng emoji | Đa phong cách | Thủ công, truyền thống, Giải thích kiến thức | Không lời — chữ trên hình + nhạc | 3 |
| `132` | Phấn vỉa hè 3D | Đa phong cách | Tranh vẽ, minh hoạ, Dữ liệu, bản đồ, Tài chính, số liệu, Giải thích kiến thức | Không lời — chữ trên hình + nhạc | 4 |
| `133` | Nét nhòe dây chuyền | Đa phong cách | Nhân vật hoạt hình, Dữ liệu, bản đồ, Giới thiệu sản phẩm, Tình huống công sở | Không lời — chữ trên hình + nhạc | 3 |
| `134` | Tò he 3D | Việt Nam hoá | 3D, mô hình, Thủ công, truyền thống, Thiếu nhi, Lịch sử, văn hoá | Không lời — chữ trên hình + nhạc | 4 |
| `135` | Mực từ mê cung | Đa phong cách | Ánh sáng, trừu tượng, An ninh mạng, cảnh báo, Giải thích kiến thức | Không lời — chữ trên hình + nhạc | 5 |
| `136` | Sticker bom tin nóng | Đa phong cách | In ấn, áp phích, Chữ, đồ hoạ phẳng, Tin tức, Tài chính, số liệu | Không lời — chữ trên hình + nhạc | 2 |
| `137` | Búp bê giấy thay đồ | Đa phong cách | In ấn, áp phích, Nhân vật hoạt hình, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc | 2 |
| `138` | Khung thoại phổ âm | Đa phong cách | Chữ, đồ hoạ phẳng, Ánh sáng, trừu tượng, Giải thích kiến thức, Hài, giải trí | Không lời — chữ trên hình + nhạc (thêm người dẫn được) | 3 |
| `139` | Bọc khí phân tử | Đa phong cách | 3D, mô hình, Giải thích kiến thức, Hài, giải trí | Không lời — chữ trên hình + nhạc | 4 |
| `140` | Kẻ biển Sài Gòn | Việt Nam hoá | Thủ công, truyền thống, Chữ, đồ hoạ phẳng, Quảng cáo, bán hàng, Lịch sử, văn hoá | Không lời — chữ trên hình + nhạc | 3 |
| `141` | Tranh kính cắt lớp | Đa phong cách | Thủ công, truyền thống, Giải thích kiến thức, Tài chính, số liệu, Giới thiệu sản phẩm | Không lời — chữ trên hình + nhạc | 4 |
| `142` | Thêu chữ thập pixel | Đa phong cách | Pixel, trò chơi, Thủ công, truyền thống, Tài chính, số liệu | Không lời — chữ trên hình + nhạc | 3 |
| `143` | Bốn khung địa chấn | Đa phong cách | Nhân vật hoạt hình, Dữ liệu, bản đồ, Hài, giải trí, An ninh mạng, cảnh báo, Tài chính, số liệu | Không lời — chữ trên hình + nhạc | 3 |
| `144` | Lồng đèn số liệu | Việt Nam hoá | Dữ liệu, bản đồ, 3D, mô hình, Tài chính, số liệu, Lịch sử, văn hoá | Không lời — chữ trên hình + nhạc | 3 |

## lemo-opuscar (`engine: "lemo"`) — 99

Claude đạo diễn theo `STYLE.md` của phong cách (đọc trên máy, không chép vào repo), dựng bằng công cụ `core/` của thư viện — 30–60 phút/tập. ✦ = cần AI tạo ảnh → xưởng không dùng. 📁 = cần tư liệu thật. ↕ = STYLE.md có bố cục dọc 9:16.
Ảnh mẫu: Lemo-Opuscar by Lemomo (LemoLab), CC BY 4.0 — github.com/lemomo-ai/lemo-opuscar.


### 3D, mô hình thu nhỏ

| Mã | Phong cách | Nhãn | Giọng | Mô tả |
|---|---|---|---|---|
| `lowpoly-island` | Đảo khối đa giác | 3D, mô hình, Kể chuyện, Hài, giải trí | Một người dẫn · rõ, nhẹ nhàng, ít câu ngắn · nhịp vừa | Thế giới tí hon khối đa giác, mỗi thứ nảy ra kèm một nốt nhạc; hợp trailer game, thư giãn. |
| `brick-toy` | Gạch đồ chơi lắp ghép | 3D, mô hình, Thiếu nhi, Giới thiệu sản phẩm, Kể chuyện | Một người dẫn · người kể ấm áp, câu ngắn, có khoảng thở · đọc chậm | Thế giới gạch nhựa lắp ghép cử động từng khung; hợp thiếu nhi, giới thiệu sản phẩm. |
| `memphis-diorama` | Mô hình phong cách Memphis | 3D, mô hình, Chữ, đồ hoạ phẳng, Quảng cáo, bán hàng, Kể chuyện | Không lời — chữ trên hình + nhạc (thêm người dẫn được) | Thế giới nhỏ trên bàn giấy, màu phẳng tươi, viền mực, bóng tím; hợp vòng lặp bốn mùa. |
| `isometric-picture-book` | Người tí hon góc nghiêng (thử dọc: tạm được) | Nhân vật hoạt hình, 3D, mô hình, Giải thích kiến thức, Tình huống công sở | Một người dẫn · bình tĩnh, đọc gọn, mỗi câu một hành động · đọc nhanh | Địa điểm màu phẳng góc nghiêng, người nhỏ làm theo thứ tự; hợp quy tắc đời thường. |
| `tilt-shift` | Phố như mô hình | 3D, mô hình, Lịch sử, văn hoá, Quảng cáo, bán hàng | Một người dẫn · thư thái, ít câu ngắn · nhịp vừa | Nơi chốn nhìn từ cao, nhoè trên dưới như mô hình đồ chơi; hợp quảng bá thành phố. |
| `paper-popup` | Sách giấy bật hình | Thủ công, truyền thống, 3D, mô hình, Thiếu nhi, Kể chuyện | Một người dẫn · người kể ấm, câu kiểu sách tranh · nhịp vừa | Sách bật hình trên bàn thật, nhân vật giấy diễn trước cảnh dựng lên; hợp sách thiếu nhi. |
| `glass-product` | Sản phẩm thuỷ tinh 3D | 3D, mô hình, Ánh sáng, trừu tượng, Giới thiệu sản phẩm, Quảng cáo, bán hàng | Một người dẫn · trầm, tiết chế kiểu ra mắt sản phẩm, rất ít câu · nhịp vừa | Sản phẩm thuỷ tinh trong suốt dưới dải đèn studio; hợp ra mắt đồ công nghệ, mỹ phẩm. |
| `crayon-world` | Thế giới bút sáp 3D | 3D, mô hình, Tranh vẽ, minh hoạ, Kể chuyện, Thiếu nhi | Không lời — chữ trên hình + nhạc (thêm người dẫn được) | Thế giới 3D vẽ lại bằng bút sáp trẻ con, máy quay bay xuyên qua; hợp truyện ngắn. |

### Ánh sáng, đường nét

| Mã | Phong cách | Nhãn | Giọng | Mô tả |
|---|---|---|---|---|
| `circuit-board` | Bảng mạch điện tử | Sơ đồ, bảng viết, Ánh sáng, trừu tượng, Giải thích kiến thức, Giới thiệu sản phẩm | Một người dẫn · rõ ràng, mỗi câu đi kèm một chuyển động trên mạch · nhịp vừa | Chủ đề vẽ thành bảng mạch, dòng chảy là đường đồng sáng lên; hợp năng lượng, cung ứng. |
| `neon-tubes` | Biển đèn neon | Ánh sáng, trừu tượng, Quảng cáo, bán hàng, Kể chuyện | Không lời — chữ trên hình + nhạc | Biển neon thật trên phố mưa đêm, nhân vật trên biển sống dậy; hợp khai trương, linh vật, video nhạc. |
| `firefly-pointillism` | Chấm sáng đom đóm | Ánh sáng, trừu tượng, Kể chuyện, Thiếu nhi | Không lời — chữ trên hình + nhạc (thêm người dẫn được) | Nghìn chấm sáng trên nền đen tụ thành người, vật, chữ; hợp truyện thơ mộng về đêm. |
| `flow-field` | Đường gió bằng mực 📁 | Dữ liệu, bản đồ, Sơ đồ, bảng viết, Giải thích kiến thức, Tin tức | Một người dẫn · bình tĩnh, khách quan, dạy cách đọc hình · nhịp vừa | Nghìn đường mực mảnh tính từ số liệu vẽ ra gió, dòng chảy; hợp bão lũ, thời tiết. |
| `oscilloscope-math` | Toán trên máy hiện sóng | Ánh sáng, trừu tượng, Dữ liệu, bản đồ, Giải thích kiến thức | Một người dẫn · rõ ràng, điềm tĩnh, như người giảng · nhịp vừa | Đường sáng xanh mảnh trên máy hiện sóng, kèm công thức; hợp toán, vật lý, điện tử. |

### Bằng chứng, dụng cụ đo

| Mã | Phong cách | Nhãn | Giọng | Mô tả |
|---|---|---|---|---|
| `archive-lighttable` | Bàn soi tư liệu cũ 📁 | Phim cũ, tư liệu, Lịch sử, văn hoá, Kể chuyện | Một người dẫn · bình tĩnh, câu ngắn, nói điều hiện vật cho thấy · nhịp vừa | Ảnh cũ, phim kính, thư từ thật trên bàn đèn, kính lúp soi chi tiết; hợp lịch sử, bảo tàng. |
| `briefing-board` | Bảng trắng họp kỹ thuật 📁 | Sơ đồ, bảng viết, Phim cũ, tư liệu, Giải thích kiến thức, Tình huống công sở | Một người dẫn · bình tĩnh, tự tin như phòng họp giao ban · nhịp vừa | Ảnh thật cắt rời, nam châm, nét bút dạ trên bảng trắng; hợp so sánh phương án, báo cáo. |
| `satellite-briefing` | Báo cáo ảnh vệ tinh 📁 | Dữ liệu, bản đồ, Tin tức, Giải thích kiến thức | Một người dẫn · nhà phân tích bình tĩnh, câu khẳng định ngắn · nhịp vừa | Ảnh vệ tinh thật chỉnh xám, nét đo trắng khoanh vùng; hợp khí hậu, thời sự, địa lý. |
| `thermal-camera` | Camera đo nhiệt | Dữ liệu, bản đồ, Màn hình, giao diện, Giải thích kiến thức, An ninh mạng, cảnh báo | Không lời — chữ trên hình + nhạc | Nhìn qua camera nhiệt, sáng là nóng, có thang màu, điểm đo; hợp kiểm tra nhà cửa, điện. |
| `microscope` | Dưới kính hiển vi 📁 | Dữ liệu, bản đồ, Giải thích kiến thức | Một người dẫn · bình tĩnh, chính xác · nhịp vừa | Ảnh hiển vi thật, phóng liền mạch từ tấm kính tới một tế bào; hợp y sinh, vật liệu. |
| `security-xray` | Máy soi an ninh | Màn hình, giao diện, Dữ liệu, bản đồ, An ninh mạng, cảnh báo, Giải thích kiến thức, Giới thiệu sản phẩm | Một người dẫn · người vận hành ngôi thứ nhất: gần, khô, ít lời · nhịp vừa | Mọi vật chỉ hiện qua ảnh X-quang màu trên màn soi hành lý; hợp an ninh, bên trong sản phẩm. |
| `lidar-survey` | Quét laser địa hình 📁 | Dữ liệu, bản đồ, Ánh sáng, trừu tượng, Giải thích kiến thức, Lịch sử, văn hoá | Một người dẫn · bình tĩnh, mộc, câu khẳng định ngắn · nhịp vừa | Đám mây điểm laser thật, lát cắt quét qua lộ bề mặt; hợp di sản, môi trường, khảo sát. |
| `dark-documentary` | Tài liệu quét radar | Ánh sáng, trừu tượng, Sơ đồ, bảng viết, Giải thích kiến thức, Lịch sử, văn hoá | Một người dẫn · trầm, kiểu phim tài liệu · nhịp vừa | Màn tối, dải sáng quét qua địa hình, máy móc để lộ đường nét; hợp lịch sử khoa học. |

### Dữ liệu, bản đồ

| Mã | Phong cách | Nhãn | Giọng | Mô tả |
|---|---|---|---|---|
| `map-explainer` | Bản đồ 3D giải thích 📁 | Dữ liệu, bản đồ, Tin tức, Giải thích kiến thức | Một người dẫn · rõ ràng, khách quan, nói rõ nguồn số liệu · nhịp vừa | Địa hình và ảnh vệ tinh thật dựng nổi 3D, phủ số liệu phát sáng; hợp thời sự, vận tải. |
| `dataviz` | Kể chuyện bằng biểu đồ 📁 | Dữ liệu, bản đồ, Giải thích kiến thức, Tin tức, Tài chính, số liệu | Một người dẫn · bình tĩnh, trung tính · nhịp vừa | Biểu đồ dữ liệu thật vẽ bút chì đỏ xanh, kèm ghi chú tay; hợp báo chí dữ liệu. |
| `white-model` | Mô hình trắng chiếu sáng 📁 | 3D, mô hình, Dữ liệu, bản đồ, Giải thích kiến thức, Lịch sử, văn hoá | Một người dẫn · bình tĩnh, câu khẳng định ngắn, đọc số rõ ràng · nhịp vừa | Mô hình trắng của nơi có thật, máy chiếu phủ số liệu từng lớp; hợp quy hoạch, đô thị. |
| `pip-simulation` | Mô phỏng bầy nhân vật | Dữ liệu, bản đồ, Nhân vật hoạt hình, Giải thích kiến thức, Tài chính, số liệu | Một người dẫn · bình tĩnh, giải thích điều mô phỏng cho thấy · nhịp vừa | Đàn nhân vật nhỏ chạy mô phỏng thật trên bảng giấy; hợp tiến hoá, dịch bệnh, thị trường. |
| `data-physical` | Số liệu thành khối thật 📁 | Dữ liệu, bản đồ, 3D, mô hình, Tài chính, số liệu, Giải thích kiến thức | Một người dẫn · bình tĩnh, chính xác, câu ngắn · nhịp vừa | Mỗi đơn vị số liệu là một khối thật xếp đúng tỉ lệ; hợp báo cáo năm, đầu tư. |
| `transit-map` | Sơ đồ tàu điện 📁 | Dữ liệu, bản đồ, Chữ, đồ hoạ phẳng, Tin tức, Giải thích kiến thức | Không lời — chữ trên hình + nhạc | Sơ đồ tuyến tàu in trên giấy, các tuyến tự vẽ bằng ngòi bút sáng; hợp giao thông. |

### Dựng phim tài liệu

| Mã | Phong cách | Nhãn | Giọng | Mô tả |
|---|---|---|---|---|
| `city-symphony` | Bản giao hưởng thành phố 📁 | Phim cũ, tư liệu, Ánh sáng, trừu tượng, Lịch sử, văn hoá, Kể chuyện | Không lời — chữ trên hình + nhạc (thêm người dẫn được) | Thành phố tua nhanh cắt theo nhịp nhạc, dòng xe hoá dòng sáng; hợp phim mở đầu, du lịch. |
| `caption-news` | Bản tin chữ to 📁 ↕ | Phim cũ, tư liệu, Chữ, đồ hoạ phẳng, Tin tức, Giải thích kiến thức | Một người dẫn · một người dẫn, nhanh gọn kiểu tin mạng xã hội · đọc nhanh | Cảnh quay thật làm nền, phụ đề cực lớn đập từng cụm; hợp tin nhanh xem không cần tiếng. |
| `news-package` | Bản tin truyền hình (thử dọc: hợp) | Chữ, đồ hoạ phẳng, Màn hình, giao diện, Tin tức, Tài chính, số liệu | Một người dẫn · người dẫn bản tin, mỗi đồ hoạ một câu · nhịp vừa | Trọn gói bản tin: logo kênh, mục lục, dải chữ chân hình, bảng giá; hợp điểm tin. |
| `kino-montage` | Dựng phim cổ động 📁 | Phim cũ, tư liệu, In ấn, áp phích, Lịch sử, văn hoá, Kể chuyện | Một người dẫn · câu khẳng định ngắn, nhịp phim thời sự cũ · nhịp vừa | Tư liệu, ảnh cũ in như áp phích đen đỏ, cắt theo nhịp máy; hợp lịch sử ngành. |
| `countdown` | Đếm ngược chia màn hình 📁 | Phim cũ, tư liệu, Tin tức | Một người dẫn · rõ, gần, chỉ chen vào khoảng lặng của âm thanh gốc · nhịp vừa | Cảnh quay thật chạy đúng thời gian thực, màn hình chia nhiều ô; hợp phút quyết định. |
| `visual-investigation` | Điều tra bằng hình ảnh 📁 | Phim cũ, tư liệu, Dữ liệu, bản đồ, Tin tức, Giải thích kiến thức | Một người dẫn nam · bình tĩnh, đều giọng, khách quan · nhịp vừa | Cảnh quay, ảnh, tài liệu một vụ việc thật đặt chung đồng hồ để đối chiếu; hợp kiểm chứng. |
| `telestrator` | Phân tích trận bóng 📁 | Phim cũ, tư liệu, Sơ đồ, bảng viết, Tin tức, Giải thích kiến thức | Một người dẫn · bình luận phân tích, mỗi lần dừng hình một câu · nhịp vừa | Cảnh trận đấu thật dừng, tua, vẽ vòng và mũi tên lên hình; hợp bình luận thể thao. |
| `newsreel` | Thời sự thập niên 1920 📁 | Phim cũ, tư liệu, Lịch sử, văn hoá, Tin tức | Một người dẫn nam · sáng, hào hứng, hơi đùa kiểu phát thanh cũ · đọc nhanh | Thời sự cũ dựng từ tư liệu thật, tờ báo xoay vào ống kính; hợp chuyện lịch sử. |

### Đồ hoạ, chữ

| Mã | Phong cách | Nhãn | Giọng | Mô tả |
|---|---|---|---|---|
| `art-deco` | Áp phích Art Deco | In ấn, áp phích, Chữ, đồ hoạ phẳng, Quảng cáo, bán hàng, Lịch sử, văn hoá | Một người dẫn · phát thanh viên thời 1920–30, qua loa/radio · nhịp vừa | Nền đen, nét vàng khắc, hình học đối xứng kiểu thập niên 1930; hợp sự kiện sang trọng. |
| `pictogram-motion` | Biểu tượng chạy theo nhịp | Chữ, đồ hoạ phẳng, Quảng cáo, bán hàng, Giải thích kiến thức | Một người dẫn · bình tĩnh, một hai câu mỗi chương · nhịp vừa | Lưới hình tròn và biểu tượng đồ vật, xe cộ, thời tiết chạy theo nhịp; hợp dịch vụ công. |
| `silhouette-rhythm` | Bóng đen theo nhịp | Chữ, đồ hoạ phẳng, Ánh sáng, trừu tượng, Kể chuyện, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc (thêm người dẫn được) | Bóng đen trên nền hoàng hôn rực đổi dáng mỗi nhịp, nước phản chiếu; hợp video nhạc. |
| `text-flash-cuts` | Chữ loé cắt nhanh ✦ | Chữ, đồ hoạ phẳng, Nhân vật hoạt hình, Kể chuyện, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc | Thẻ chữ đen đỏ trắng chớp vài khung hình xen cảnh hình học; hợp trailer hồi hộp, mở đầu phim. |
| `swiss-motion` | Đồ hoạ kiểu Thuỵ Sĩ | Chữ, đồ hoạ phẳng, Quảng cáo, bán hàng, Giới thiệu sản phẩm | Một người dẫn · lạnh, sắc, câu như quy tắc · nhịp vừa | Lưới ô chặt, một kiểu chữ, một màu tín hiệu, chuyển động chính xác; hợp nhận diện thương hiệu. |
| `bauhaus-shapes` | Hình khối Bauhaus | Chữ, đồ hoạ phẳng, Tài chính, số liệu, Giải thích kiến thức | Một người dẫn · rõ ràng, gọn, hình vẫn đọc được khi không lời · nhịp vừa | Tròn, vuông, tam giác màu phẳng, diện tích đúng tỉ lệ con số; hợp giải thích tài chính. |
| `spy-titles` | Mở đầu phim điệp viên | Chữ, đồ hoạ phẳng, In ấn, áp phích, Quảng cáo, bán hàng, Kể chuyện | Một người dẫn · lời chỉ thị qua băng từ, rất ít câu ngắn · nhịp vừa | Giấy cắt bốn màu, bóng người chạy qua phông dựng từ chữ; hợp mở đầu sự kiện, trailer. |
| `flat-space-explainer` | Phóng to vũ trụ | Chữ, đồ hoạ phẳng, Nhân vật hoạt hình, Giải thích kiến thức, Thiếu nhi | Một người dẫn · thầy cô ấm áp, thong thả · đọc chậm | Hình phẳng trên nền xanh đêm, máy dò nhỏ dẫn từ thiên hà xuống virus; hợp lớp học. |

### Hoạt hình

| Mã | Phong cách | Nhãn | Giọng | Mô tả |
|---|---|---|---|---|
| `scifi-toon` | Hoạt hình hài viễn tưởng | Nhân vật hoạt hình, Hài, giải trí, Kể chuyện | Hội thoại nhân vật · hai nhân vật tương phản: một trầm chậm, một cao nhanh · nhịp vừa | Viền dày rung, màu phẳng, cặp nhân vật lệch pha qua cổng không gian; hợp hài, công nghệ. |
| `cel-anime-80s` | Hoạt hình Nhật xưa | Nhân vật hoạt hình, Phim cũ, tư liệu, Kể chuyện, Quảng cáo, bán hàng | Hội thoại nhân vật · kiểu lồng tiếng anime, câu ngắn; giọng phụ qua điện thoại · nhịp vừa | Hoạt hình vẽ tay màu phẳng, đèn neon, phát như băng video trên tivi cũ; hợp video nhạc, hoài niệm. |
| `rubber-hose` | Hoạt hình tay ống cổ | Nhân vật hoạt hình, Phim cũ, tư liệu, Hài, giải trí, Quảng cáo, bán hàng, Thiếu nhi | Một người dẫn · nhân vật thời 1930: phát thanh viên, MC, qua lọc radio · nhịp vừa | Hoạt hình đen trắng, đồ vật nào cũng sống và nhún nhảy theo nhạc jazz; hợp quảng cáo cổ điển. |
| `midcentury-toon` | Hoạt hình thập niên 50 | Nhân vật hoạt hình, Giới thiệu sản phẩm, Giải thích kiến thức, Hài, giải trí | Một người dẫn · giọng lớp học bình tĩnh, mỗi câu một mệnh đề · nhịp vừa | Màu phẳng lệch nét, người hình học, lời dẫn điềm tĩnh kiểu phim lớp học; hợp hướng dẫn. |
| `manga-panels` | Trang truyện manga ✦ | Nhân vật hoạt hình, In ấn, áp phích, Kể chuyện, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc (thêm người dẫn được) | Trang manga đen trắng tram chấm, một màu nhấn, khung mở theo nhịp; hợp video nhạc. |
| `comic-history` | Truyện tranh lịch sử ✦ | Nhân vật hoạt hình, Dữ liệu, bản đồ, Lịch sử, văn hoá, Giải thích kiến thức, Hài, giải trí | Một người dẫn · khô, hơi hóm hỉnh · nhịp vừa | Các nước là rối giấy trên bản đồ, chiếm đất thì dán giấy đè; hợp lịch sử, địa chính trị. |

### Hội hoạ, minh hoạ

| Mã | Phong cách | Nhãn | Giọng | Mô tả |
|---|---|---|---|---|
| `urban-sketch` | Ký hoạ đường phố | Tranh vẽ, minh hoạ, Lịch sử, văn hoá, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc (thêm người dẫn được) | Ký hoạ bút nâu tại chỗ, màu nước loang lệch khỏi nét; hợp du lịch, kiến trúc. |
| `watercolor` | Màu nước cọ lông (thử dọc: hợp) | Tranh vẽ, minh hoạ, Lịch sử, văn hoá, Giải thích kiến thức | Một người dẫn · ấm, thong thả kiểu đọc phim tài liệu, mỗi câu một ý · đọc chậm | Trang nhật ký tự vẽ bằng cọ màu nước, chữ viết tay; hợp phim thiên nhiên, du lịch. |
| `crayon-book` | Sách tranh bút sáp | Tranh vẽ, minh hoạ, Thiếu nhi, Kể chuyện | Một người dẫn · người kể mềm, ấm, câu ngắn có hơi thở · đọc chậm | Trang sách tranh bút sáp, màu nước loang lộ chi tiết ẩn; hợp truyện thiếu nhi, ru ngủ. |
| `impasto` | Sơn dầu dao bay | Tranh vẽ, minh hoạ, Kể chuyện, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc (thêm người dẫn được) | Mảng sơn dầu dày quét bằng dao, gờ sơn bắt sáng; hợp video nhạc, quảng cáo cảm xúc. |
| `colored-pencil` | Tranh chì màu khoa học | Tranh vẽ, minh hoạ, Giải thích kiến thức, Thiếu nhi | Một người dẫn · ấm, gần gũi, nhẹ nhàng · nhịp vừa | Thế giới cắt lớp vẽ bằng bút chì màu trên giấy nhám; hợp giải thích tự nhiên. |

### In ấn, tranh khắc

| Mã | Phong cách | Nhãn | Giọng | Mô tả |
|---|---|---|---|---|
| `silkscreen-poster` | Áp phích in lụa | In ấn, áp phích, Lịch sử, văn hoá, Quảng cáo, bán hàng | Không lời — chữ trên hình + nhạc (thêm người dẫn được) | Mảng màu đặc in lụa từng lớp, dải màu bậc; hợp cẩm nang du lịch, áp phích sự kiện. |
| `risograph` | Bản in Risograph | In ấn, áp phích, Quảng cáo, bán hàng, Kể chuyện | Một người dẫn · thoải mái như trò chuyện, câu ngắn · nhịp vừa | Hai ba màu mực in chồng lệch khuôn trên giấy ấm, chấm tram; hợp thương hiệu nhỏ, đời sống. |
| `vintage-collage` | Cắt dán tranh khắc cổ 📁 | In ấn, áp phích, Phim cũ, tư liệu, Lịch sử, văn hoá, Giải thích kiến thức | Một người dẫn · rõ ràng, nằm trên nền nhạc · nhịp vừa | Tranh khắc, tem, ảnh cũ cắt viền trắng dán lên giấy màu; hợp lịch sử đồ vật. |
| `halftone-dossier` | Hồ sơ in chấm | In ấn, áp phích, Nhân vật hoạt hình, Hài, giải trí, Kể chuyện | Không lời — chữ trên hình + nhạc (thêm người dẫn được) | Hồ sơ vụ án giấy kem in chấm lệch màu, dấu cao su đóng mạnh; hợp chuyện hài, thú cưng. |
| `printed-long-take` | Tranh cào một cú máy | In ấn, áp phích, 3D, mô hình, Kể chuyện, Lịch sử, văn hoá, Giải thích kiến thức | Một người dẫn · kể chuyện đi cùng hình, để trống đoạn lặng · nhịp vừa | Thế giới 3D như tranh cào đen một màu đỏ, máy quay đi một mạch; hợp hành trình, hoang dã. |
| `engraving` | Tranh khắc đồng | In ấn, áp phích, Lịch sử, văn hoá, Giải thích kiến thức | Một người dẫn · nhỏ nhẹ như người phụ trách bảo tàng · nhịp vừa | Mũi dao khắc tấm đồng, hình hiện dần qua lớp gạch chéo; hợp bảo tàng, khoa học. |
| `woodcut` | Tranh khắc gỗ | In ấn, áp phích, Lịch sử, văn hoá, Kể chuyện | Một người dẫn · trầm, mộc, ít câu như lời chú thích tranh · nhịp vừa | Khối gỗ đen tự khắc, sáng chỉ nơi dao cắt, tối đa một màu; hợp truyện dân gian. |
| `pop-art` | Tranh Pop Art | In ấn, áp phích, Quảng cáo, bán hàng, Giải thích kiến thức | Một người dẫn · ấm, hơi giống phát thanh viên · nhịp vừa | Áp phích in lụa chấm tròn, viền đen đậm, đỏ vàng lam lệch khuôn; hợp áp phích sản phẩm. |

### Màn hình, giao diện

| Mã | Phong cách | Nhãn | Giọng | Mô tả |
|---|---|---|---|---|
| `hologram-hud` | Ảnh ba chiều viễn tưởng | Màn hình, giao diện, Ánh sáng, trừu tượng, Giới thiệu sản phẩm, Quảng cáo, bán hàng | Một người dẫn · bình tĩnh, tự tin · nhịp vừa | Vật thể quét thành lưới phát sáng, khung ngắm khoá từng bộ phận; hợp ra mắt sản phẩm. |
| `desktop-flythrough` | Bàn làm việc ứng dụng | Màn hình, giao diện, 3D, mô hình, Giới thiệu sản phẩm, Tình huống công sở | Một người dẫn · rõ ràng, câu ngắn, mỗi câu một ý · nhịp vừa | Màn hình ứng dụng như thẻ giấy trên bàn, người tí hon chuyền việc; hợp giới thiệu phần mềm. |
| `one-bit-dither` | Hai màu mực chấm | Pixel, trò chơi, In ấn, áp phích, Giải thích kiến thức, Lịch sử, văn hoá | Không lời — chữ trên hình + nhạc | Thế giới 3D chỉ in hai màu mực, sắc xám hoá mẫu chấm; hợp lịch sử in ấn, vũ trụ. |
| `living-screencast` | Linh vật quay màn hình | Màn hình, giao diện, Nhân vật hoạt hình, Giới thiệu sản phẩm, Tình huống công sở | Một người dẫn · bình tĩnh, mỗi câu một tính năng · nhịp vừa | Như quay màn hình thật, linh vật nhỏ trong giao diện diễn thao tác; hợp hướng dẫn phần mềm. |
| `spreadsheet` | Phim trong bảng tính | Màn hình, giao diện, Dữ liệu, bản đồ, Tài chính, số liệu, Giải thích kiến thức, Tình huống công sở | Một người dẫn · người giảng giải bình tĩnh · nhịp vừa | Cả phim trong một bảng tính, ô là điểm ảnh, công thức kể chuyện; hợp số liệu, chi phí. |
| `dark-keynote` | Ra mắt phần mềm | Màn hình, giao diện, Giới thiệu sản phẩm, Quảng cáo, bán hàng | Một người dẫn · tự tin, tiết chế, câu khẳng định ngắn · nhịp vừa | Giao diện phần mềm làm nhân vật chính trên nền đen, chuyển động gọn; hợp ra mắt ứng dụng. |

### Phác thảo, bảng viết

| Mã | Phong cách | Nhãn | Giọng | Mô tả |
|---|---|---|---|---|
| `chalkboard` | Bảng đen phấn trắng | Sơ đồ, bảng viết, Giải thích kiến thức, Lịch sử, văn hoá | Một người dẫn · một giọng thầy cô bình tĩnh, câu ngắn · nhịp vừa | Phấn tự viết lên bảng đen từng nét như thầy giảng; hợp bài học, phá ngộ nhận. |
| `marker-paper` | Bút dạ trên giấy | Sơ đồ, bảng viết, Giải thích kiến thức | Một người dẫn · bình tĩnh, thong thả · đọc chậm | Bút dạ đen giải bài toán từng tờ, xanh là đã biết, đỏ là cần tìm; hợp bài giải. |
| `sketchnote` | Ghi chép bằng hình | Sơ đồ, bảng viết, Giải thích kiến thức | Một người dẫn nữ · ấm, rõ, như cô giáo giảng, ngắt hơi ở dấu phẩy · đọc chậm | Trang ghi chép vẽ tay trên giấy chấm, một màu vàng nhấn; hợp tóm tắt bài giảng. |
| `whiteboard` | Giải thích trên bảng trắng (thử dọc: hợp) | Sơ đồ, bảng viết, Giải thích kiến thức, Tình huống công sở | Một người dẫn · người giảng rõ ràng, chữ hiện đúng lúc nói · nhịp vừa | Chữ và hình tự viết từng nét trên bảng trắng, nam châm di chuyển; hợp giải thích, khoá học. |
| `stick-explainer` | Người que giải thích | Sơ đồ, bảng viết, Nhân vật hoạt hình, Giải thích kiến thức, Hài, giải trí | Một người dẫn · ấm, tò mò, chậm rãi · đọc chậm | Người que trên giấy ấm, một màu nhấn, lập luận hiện ra trước mắt; hợp khoa học, xã hội. |
| `ipad-sketch` | Phác hoạ máy tính bảng | Tranh vẽ, minh hoạ, Sơ đồ, bảng viết, Giải thích kiến thức | Một người dẫn · ấm, thong thả, như người vẽ vừa vẽ vừa nói · đọc chậm | Nét chì trước, mảng màu phẳng tô sau trên nền kem; hợp giải thích mẹo đời sống. |
| `one-line` | Tranh một nét liền | Tranh vẽ, minh hoạ, Sơ đồ, bảng viết, Kể chuyện, Quảng cáo, bán hàng | Một người dẫn · ấm, ít câu ngắn, chừa chỗ cho nét vẽ · nhịp vừa | Một đường mực không nhấc bút vẽ nên mọi thứ, cảnh biến hình; hợp chuyện thương hiệu. |

### Phim, băng cũ

| Mã | Phong cách | Nhãn | Giọng | Mô tả |
|---|---|---|---|---|
| `double-exposure` | Ảnh chồng hai lớp 📁 | Phim cũ, tư liệu, Lịch sử, văn hoá, Kể chuyện | Một người dẫn · trầm lắng, như người kể chuyện, nhiều khoảng lặng · nhịp vừa | Bóng con vật chứa một tấm ảnh phong cảnh đen trắng; hợp phim thành phố, mở đầu phim. |
| `backrooms` | Băng quay phòng vô tận | Phim cũ, tư liệu, Kể chuyện | Một người dẫn · loa thông báo công ty: bình tĩnh, lạnh, có tiếng vọng · nhịp vừa | Băng máy quay cầm tay giữa dãy phòng vàng trống trải không lối ra; hợp truyện rùng rợn, bí ẩn. |
| `ascii-crt` | Màn hình chữ ASCII | Màn hình, giao diện, Phim cũ, tư liệu, Giới thiệu sản phẩm, Kể chuyện | Một người dẫn · giọng máy đã qua bộ lọc, ít câu ngắn · nhịp vừa | Mọi hình ghép từ ký tự trên màn hình cũ phát sáng; hợp công nghệ, lập trình, viễn tưởng. |
| `scratch-film` | Phim cào xước | Phim cũ, tư liệu, Tranh vẽ, minh hoạ, Kể chuyện, Giải thích kiến thức | Một người dẫn · nhẹ, chậm, kể chuyện thiên nhiên · đọc chậm | Hình cào trên phim đen rồi tô màu trong suốt, vẽ lại từng khung; hợp chuyện trong bóng tối. |
| `silent-film` | Phim câm thập niên 1920 | Phim cũ, tư liệu, Hài, giải trí, Kể chuyện | Không lời — chữ trên hình + nhạc | Phim câm nét khắc chiếu giữa rèm nhung, khung chữ thay lời; hợp hài, thương hiệu cổ điển. |

### Sơ đồ nét

| Mã | Phong cách | Nhãn | Giọng | Mô tả |
|---|---|---|---|---|
| `blueprint` | Bản vẽ kỹ thuật xanh | Sơ đồ, bảng viết, Giải thích kiến thức, Giới thiệu sản phẩm | Một người dẫn · khô, tiết chế, như đọc ghi chú thiết kế · nhịp vừa | Nét trắng tự vẽ trên giấy xanh lam, máy tách rời rồi lắp lại; hợp kỹ thuật, thiết bị. |
| `hardcore-info` | Bản vẽ nét bổ đôi | Sơ đồ, bảng viết, Giải thích kiến thức, Giới thiệu sản phẩm | Một người dẫn · trầm, bình tĩnh kiểu phim tài liệu · nhịp vừa | Vật thật dựng 3D vẽ thành nét đen, tách ra, cắt mở; hợp giải thích phần cứng. |
| `teardown` | Bóc tách sản phẩm 📁 | 3D, mô hình, Sơ đồ, bảng viết, Giới thiệu sản phẩm, Giải thích kiến thức | Một người dẫn · bình tĩnh, gần, thong thả, câu ngắn · đọc chậm | Sản phẩm thật dựng từ bản vẽ kỹ thuật, tách từng lớp dưới đèn studio; hợp ra mắt phần cứng. |
| `precise-mechanism` | Cơ cấu máy tô màu | Sơ đồ, bảng viết, 3D, mô hình, Giải thích kiến thức, Giới thiệu sản phẩm | Một người dẫn · đều, chừng mực · nhịp vừa | Cỗ máy 3D chạy đúng tỉ số, mỗi hệ một màu như tranh giải phẫu; hợp giải thích máy móc. |
| `pen-plotter` | Máy vẽ bút mực | Sơ đồ, bảng viết, Dữ liệu, bản đồ, Giải thích kiến thức | Không lời — chữ trên hình + nhạc | Máy vẽ kéo bút mực thật từng nét ra bản đồ, biểu đồ, chữ; hợp địa hình, đo đạc. |
| `assembly-line-diagram` | Nhà máy cắt lớp | Sơ đồ, bảng viết, Giải thích kiến thức, Giới thiệu sản phẩm | Một người dẫn · bình tĩnh, mỗi câu một ý, như người giảng giải · nhịp vừa | Cỗ máy hay cơ thể bổ đôi thành các tầng xưởng, mỗi phòng một công đoạn; hợp quy trình. |
| `instruction-manual` | Sách hướng dẫn lắp ráp | Sơ đồ, bảng viết, Giới thiệu sản phẩm, Giải thích kiến thức | Một người dẫn · bình tĩnh, khô, như chính cuốn hướng dẫn đang nói · nhịp vừa | Trang hướng dẫn nét đen góc nghiêng, người không mặt làm từng bước; hợp hướng dẫn lắp đặt. |
| `iso-infographic` | Sơ đồ khối góc nghiêng | Sơ đồ, bảng viết, Dữ liệu, bản đồ, Giải thích kiến thức, Tài chính, số liệu, Giới thiệu sản phẩm | Một người dẫn · rõ ràng, thân thiện, câu ngắn · nhịp vừa | Mô hình khối nhìn nghiêng mở ra bên trong, con số vẽ bằng biểu tượng; hợp quy trình. |

### Thủ công truyền thống

| Mã | Phong cách | Nhãn | Giọng | Mô tả |
|---|---|---|---|---|
| `papercut-red` | Cắt giấy đỏ (thử dọc: hợp) | Thủ công, truyền thống, Lịch sử, văn hoá, Kể chuyện | Một người dẫn · người kể ấm, ít câu · nhịp vừa | Hình cắt giấy đỏ có khớp cử động trên nền giấy; hợp Tết, lời chúc, truyện dân gian. |
| `paper-lantern` | Đèn giấy khắc lớp | Thủ công, truyền thống, Kể chuyện, Lịch sử, văn hoá | Một người dẫn · ấm, như người kể chuyện bên bàn · nhịp vừa | Hộp đèn nhiều lớp giấy cắt, ánh ấm xuyên qua ô cửa; hợp hành trình, chia tay, kỷ niệm. |
| `stained-glass` | Kính màu nhà thờ | Thủ công, truyền thống, Ánh sáng, trừu tượng, Lịch sử, văn hoá, Kể chuyện | Một người dẫn · người kể nhẹ nhàng, đều giọng, ít câu · nhịp vừa | Ô kính màu trong sảnh đá tối, sống dậy nơi nắng chạm; hợp truyền thuyết, di sản, dịp lễ. |
| `shadow-puppet` | Múa rối bóng | Thủ công, truyền thống, Lịch sử, văn hoá, Kể chuyện, Thiếu nhi | Một người dẫn · người kể chuyện, ít câu ngắn, vang nhẹ như sân khấu · nhịp vừa | Rối da nhuộm chạm trổ áp lên màn vải, đèn dầu rọi sau; hợp thần thoại, di sản, lễ hội. |
| `ukiyoe` | Tranh khắc gỗ Nhật | In ấn, áp phích, Thủ công, truyền thống, Lịch sử, văn hoá, Kể chuyện | Một người dẫn · bình tĩnh, ít câu, như bài thơ đề cạnh tranh · nhịp vừa | Tranh khắc gỗ Nhật thời Edo sống dậy, lướt như mở cuộn tranh; hợp du lịch, văn hoá. |
| `ink-wash` | Tranh thuỷ mặc | Tranh vẽ, minh hoạ, Thủ công, truyền thống, Lịch sử, văn hoá, Kể chuyện | Một người dẫn · bình tĩnh, ít câu, như lời đề trên tranh · nhịp vừa | Tranh mực tàu chuyển động, mỗi nét cọ là núi, sóng, đường kiếm; hợp thơ, văn hoá Á Đông. |
| `gilded-illumination` | Tranh tiểu hoạ dát vàng | Thủ công, truyền thống, Tranh vẽ, minh hoạ, Kể chuyện, Lịch sử, văn hoá | Một người dẫn · người kể chuyện, nhẹ nhàng, trang trọng · nhịp vừa | Cả khung là bức tiểu hoạ màu khoáng, lá vàng lấp lánh; hợp ngụ ngôn, phim lễ hội. |

### Trò chơi

| Mã | Phong cách | Nhãn | Giọng | Mô tả |
|---|---|---|---|---|
| `game-show` | Gameshow nhịp điệu | Nhân vật hoạt hình, Pixel, trò chơi, Hài, giải trí, Giải thích kiến thức | Một người dẫn · tiếng hô ngắn một đến ba chữ, đúng nhịp · đọc nhanh | Linh vật viền đậm trên nền sọc kẹo, mỗi tiết mục đúng nhịp; hợp tổng kết năm. |
| `hd-2d` | Pixel trong mô hình 3D | Pixel, trò chơi, 3D, mô hình, Kể chuyện, Hài, giải trí | Một người dẫn · người kể như sách truyện, chậm; nhân vật nói trong hộp thoại · đọc chậm | Nhân vật pixel như bìa cắt trong thế giới 3D có đèn, sương; hợp trailer game, kỳ ảo. |
| `pixel-rpg` | Trò chơi nhập vai 16-bit | Pixel, trò chơi, Hài, giải trí, Kể chuyện | Một người dẫn · ngôi thứ nhất, ít câu ngắn · nhịp vừa | Như trò chơi nhập vai thập niên 90: điểm ảnh, hộp thoại, nhạc chip; hợp tổng kết, hoài niệm. |
| `microgame` | Trò chơi siêu tốc | Pixel, trò chơi, Nhân vật hoạt hình, Hài, giải trí, Giới thiệu sản phẩm | Hội thoại nhân vật · người dẫn hô lệnh dứt khoát, nhân vật chính chỉ phản ứng · đọc nhanh | Mỗi màn chơi vài giây, mỗi màn một kiểu vẽ, nhanh dần; hợp trailer game, video vui. |
