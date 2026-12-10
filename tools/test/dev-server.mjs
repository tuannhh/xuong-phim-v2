// Máy chủ thử cho trình duyệt (preview "xuong-phim-thu" trong .claude/launch.json): cổng 4739, cấu hình ở thư mục tạm
// (không bot Telegram, không đụng ~/.config/xuong-phim-v2 của bản đang chạy). Series vẫn là series/ thật (chỉ đọc khi xem).
import os from 'node:os';
import path from 'node:path';
process.env.PORT ??= '4739';
process.env.XUONG_CONFIG_DIR ??= path.join(os.tmpdir(), 'xuong-phim-v2-thu');
const { main } = await import('../web/server.mjs');
main();
