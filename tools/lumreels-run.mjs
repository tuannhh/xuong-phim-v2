// Bật máy chủ LumReels (http://127.0.0.1:4400) khi cần mà chưa chạy — để người dùng không phải tự mở LumReels trước.
// Chỉ bật khi: có thư mục LumReels (lumreelsDir) chứa server/server.mjs, cổng 4400 chưa có LumReels trả lời.
// Chạy tách khỏi xưởng (detached, ẩn cửa sổ), nhật ký <LumReels>/lumreels-server.log; xưởng tắt thì LumReels vẫn chạy.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { lumreelsDir } from './output.mjs';

export const LUM_URL = (process.env.LUMREELS_URL || 'http://127.0.0.1:4400').replace(/\/$/, '');
const up = async () => {
  try { const r = await fetch(`${LUM_URL}/api/version`, { signal: AbortSignal.timeout(2000) }); return r.ok; } catch { return false; }
};
let starting = null;

// LumReels kèm bộ cài (tools/windows/build-installer.mjs) mang theo trình duyệt dựng hình ở <LumReels>/.browser, ghi trong
// .xuong-browser.json — trỏ HyperFrames (dựng khung hình) + kiểm font (CHROME_PATH) vào đó: máy không cần Google Chrome,
// không tải trình duyệt lúc dựng lần đầu. Biến đã đặt sẵn thì giữ.
export function bundledBrowserEnv(dir) {
  try {
    const exe = path.join(dir, JSON.parse(fs.readFileSync(path.join(dir, '.xuong-browser.json'), 'utf8')).exe);
    if (!fs.existsSync(exe)) return {};
    return { HYPERFRAMES_BROWSER_PATH: process.env.HYPERFRAMES_BROWSER_PATH || exe, CHROME_PATH: process.env.CHROME_PATH || exe };
  } catch { return {}; }
}

/** true nếu LumReels đang/đã chạy; false nếu máy không có LumReels hoặc bật không lên trong `waitS` giây */
export async function ensureLumreels({ log = () => {}, waitS = 90 } = {}) {
  if (await up()) return true;
  const dir = lumreelsDir();
  if (!fs.existsSync(path.join(dir, 'server', 'server.mjs'))) return false;
  if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(LUM_URL)) return false; // LumReels ở máy khác: không tự bật
  starting ??= (async () => {
    log(`bật LumReels (${dir})…`);
    const out = fs.openSync(path.join(dir, 'lumreels-server.log'), 'a');
    const p = spawn(process.execPath, ['server/server.mjs'], {
      cwd: dir, detached: true, windowsHide: true, stdio: ['ignore', out, out],
      env: { ...process.env, ...bundledBrowserEnv(dir), PORT: new URL(LUM_URL).port || '4400' },
    });
    p.on('error', () => {});
    p.unref();
    fs.closeSync(out);
    for (let i = 0; i < waitS * 2; i++) {
      if (await up()) { log('LumReels đã chạy.'); return true; }
      await new Promise((r) => setTimeout(r, 500));
    }
    log(`LumReels chưa lên sau ${waitS} giây — xem ${path.join(dir, 'lumreels-server.log')}`);
    return false;
  })().finally(() => { starting = null; });
  return starting;
}
