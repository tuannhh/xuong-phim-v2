// Kiểm thử API máy chủ thật trên cổng riêng + thư mục tạm (series, cấu hình, phong cách của tôi) — không đụng dữ liệu thật.
// Phủ: chặn lệnh ghi lạ, tạo series theo phong cách (Xưởng phim / LumReels / lemo), đổi phong cách, đổi nhạc (kiểm điều kiện), phong cách của tôi.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'xp2-api-'));
const SERIES = path.join(TMP, 'series'), MY = path.join(TMP, 'my');
const PORT = 47300 + Math.floor(Math.random() * 600);
const BASE = `http://127.0.0.1:${PORT}`;
let srv, ITEMS = [];

const call = async (method, p, body, headers = { 'x-xuong': '1' }) => {
  const r = await fetch(BASE + p, { method, headers: { ...headers, ...(body !== undefined && !Buffer.isBuffer(body) ? { 'content-type': 'application/json' } : {}) }, body: body === undefined ? undefined : Buffer.isBuffer(body) ? body : JSON.stringify(body) });
  return { status: r.status, body: await r.json().catch(() => null) };
};
const bible = (slug) => JSON.parse(fs.readFileSync(path.join(SERIES, slug, 'bible.json'), 'utf8'));
const newSeries = (st, extra = {}) => call('POST', '/api/series', { name: `Thử ${st.name}`, idea: 'Ý tưởng kiểm thử', episodes: 2, seconds: 60, format: '9:16', engine: st.engine, look: st.id, ...extra });

before(async () => {
  fs.mkdirSync(SERIES, { recursive: true });
  fs.mkdirSync(MY, { recursive: true });
  srv = spawn(process.execPath, ['tools/web/server.mjs'], {
    cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, PORT: String(PORT), XUONG_SERIES_DIR: SERIES, XUONG_CONFIG_DIR: path.join(TMP, 'conf'), XUONG_OUTPUT_DIR: path.join(TMP, 'out'), LEMO_MY_STYLES: MY, XUONG_AUTOSTART: '', XUONG_BOOT: '' },
  });
  let log = '';
  srv.stdout.on('data', (d) => (log += d));
  srv.stderr.on('data', (d) => (log += d));
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch(`${BASE}/api/meta`)).ok) break; } catch {}
    if (i === 99) throw new Error(`máy chủ không lên: ${log}`);
    await new Promise((r) => setTimeout(r, 150));
  }
  ITEMS = (await call('GET', '/api/styles')).body.items;
});
after(() => { srv?.kill(); fs.rmSync(TMP, { recursive: true, force: true }); });

test('thư viện: có phong cách Xưởng phim, mỗi mục một khoá, đủ danh mục lọc', async () => {
  const r = await call('GET', '/api/styles');
  assert.equal(r.status, 200);
  assert.ok(r.body.items.filter((x) => x.engine === 'remotion').length === 3);
  assert.equal(new Set(r.body.items.map((x) => x.key)).size, r.body.items.length);
  assert.ok(r.body.cats['cua-toi'] && r.body.looks && r.body.topics && r.body.voiceModes);
});

test('chặn lệnh ghi thiếu header x-xuong hoặc khác nguồn', async () => {
  assert.equal((await call('POST', '/api/series', { name: 'x', idea: 'y' }, {})).status, 403);
  assert.equal((await call('POST', '/api/series', { name: 'x', idea: 'y' }, { 'x-xuong': '1', origin: 'http://evil.example' })).status, 403);
  assert.equal(fs.readdirSync(SERIES).length, 0);
});

test('tạo series theo phong cách Xưởng phim', async () => {
  const st = ITEMS.find((x) => x.id === 'thong-tin');
  const r = await newSeries(st);
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const b = bible(r.body.slug);
  assert.equal(b.engine, 'remotion');
  assert.equal((await call('GET', `/api/series/${r.body.slug}`)).body.styleName, 'Đồ hoạ thông tin');
  assert.equal((await call('POST', '/api/series', { name: '', idea: '' })).status, 400);
});

test('tạo series LumReels: lưu đúng phong cách + giọng theo phong cách; đổi sang lemo', async (t) => {
  const lum = ITEMS.find((x) => x.engine === 'lumreels'), lemo = ITEMS.find((x) => x.engine === 'lemo' && x.cat !== 'cua-toi' && !x.needsImages);
  if (!lum) return t.skip('máy chưa có LumReels');
  const r = await newSeries(lum);
  assert.equal(r.status, 200, JSON.stringify(r.body));
  let b = bible(r.body.slug);
  assert.equal(b.engine, 'lumreels');
  assert.equal(b.style, lum.id);
  assert.equal(b.voiceMode, lum.voice.mode);
  // đổi nhạc: chỉ cho tập LumReels đã dựng, kiểu nhạc phải có
  assert.equal((await call('POST', `/api/series/${r.body.slug}/jobs`, { action: 'music', episode: 1, music: 'khong-co' })).status, 400);
  const m = await call('POST', `/api/series/${r.body.slug}/jobs`, { action: 'music', episode: 1, music: 'chill' });
  assert.equal(m.status, 400);
  assert.match(m.body.error, /chưa dựng/);
  if (!lemo) return;
  const l = await call('PUT', `/api/series/${r.body.slug}/look`, { engine: 'lemo', look: lemo.id });
  assert.equal(l.status, 200, JSON.stringify(l.body));
  b = bible(r.body.slug);
  assert.equal(b.engine, 'lemo');
  assert.equal(b.style, lemo.id);
  assert.equal((await call('PUT', `/api/series/${r.body.slug}/look`, { engine: 'lemo', look: 'khong-co' })).status, 400);
  // tập lemo không đổi nhạc riêng được
  assert.match((await call('POST', `/api/series/${r.body.slug}/jobs`, { action: 'music', episode: 1, music: 'chill' })).body.error, /LumReels/);
});

test('phong cách của tôi qua API: tạo (chưa gọi AI) → chưa chọn được → sửa → ảnh → xoá', async () => {
  const c = await call('POST', '/api/my-styles', { name: 'Kiểm thử API', want: 'chữ to, màu vàng navy, nét vẽ tay', aspect: '9:16', write: false });
  assert.equal(c.status, 200, JSON.stringify(c.body));
  assert.equal(c.body.id, 'my/kiem-thu-api');
  assert.equal(c.body.job, null);
  const it = (await call('GET', '/api/styles')).body.items.find((x) => x.id === 'my/kiem-thu-api');
  assert.equal(it.cat, 'cua-toi');
  assert.equal(it.ready, false);
  // chưa viết xong → không tạo series / đổi sang được
  assert.equal((await newSeries(it)).status, 400);
  assert.equal((await call('PUT', '/api/my-styles/kiem-thu-api', { name: 'Đã đổi tên', look: ['tranh-ve'] })).body.name, 'Đã đổi tên');
  const up = await fetch(`${BASE}/api/my-styles/kiem-thu-api/poster?name=a.png`, { method: 'POST', headers: { 'x-xuong': '1' }, body: Buffer.from('png') });
  assert.equal(up.status, 200);
  assert.equal((await fetch(`${BASE}/api/my-styles/kiem-thu-api/image/poster`)).status, 200);
  assert.equal((await call('GET', '/api/my-styles/kiem-thu-api')).body.poster, true);
  assert.equal((await call('POST', '/api/my-styles', { name: 'Kiểm thử API', want: 'trùng tên nên trùng mã' })).status, 409);
  assert.equal((await call('DELETE', '/api/my-styles/kiem-thu-api', undefined, {})).status, 403);
  assert.equal((await call('DELETE', '/api/my-styles/kiem-thu-api')).status, 200);
  assert.ok(fs.readdirSync(path.join(MY, '_da-xoa')).some((d) => d.startsWith('kiem-thu-api-')));
  assert.equal((await call('GET', '/api/my-styles/kiem-thu-api')).status, 404);
});

test('video tự quay: tạo series → thêm clip → tải clip (chặn file hỏng) → chặn đổi sang loại khác, chặn sửa bằng lời khi chưa dựng', async (t) => {
  const st = ITEMS.find((x) => x.engine === 'edit');
  if (!st) return t.skip('máy chưa có LumReels (phần sửa video)');
  assert.equal(st.selfShot, true);
  const r = await call('POST', '/api/series', { name: 'Thử tự quay', idea: 'Mỗi clip một mẹo', engine: 'edit', look: st.id, format: '9:16', editMusic: 'theo-kieu', names: 'MISA' });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const slug = r.body.slug, b = bible(slug);
  assert.equal(b.engine, 'edit');
  assert.equal(b.style, st.id);
  const c = await call('POST', `/api/series/${slug}/clips`, { title: 'Clip một' });
  assert.equal(c.status, 200, JSON.stringify(c.body));
  assert.equal(c.body.number, 1);
  // không phải video → 400, không để lại file tạm
  const bad = await call('POST', `/api/series/${slug}/clip?n=1&name=a.mp4`, Buffer.from('khong phai video'));
  assert.equal(bad.status, 422, JSON.stringify(bad.body));
  const nguon = path.join(SERIES, slug, 'episodes', 'ep01', 'nguon');
  assert.deepEqual(fs.existsSync(nguon) ? fs.readdirSync(nguon) : [], []);
  assert.equal((await call('POST', `/api/series/${slug}/clip?n=9&name=a.mp4`, Buffer.from('x'))).status, 404);
  // clip thật 2 giây (ffmpeg có sẵn trên máy dựng)
  const mp4 = path.join(TMP, 'clip.mp4');
  const ff = spawn('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'testsrc=size=360x640:rate=25', '-f', 'lavfi', '-i', 'sine=frequency=440', '-t', '2', '-pix_fmt', 'yuv420p', '-y', mp4]);
  const ok = await new Promise((res) => { ff.on('close', (code) => res(code === 0)); ff.on('error', () => res(false)); });
  if (ok) {
    const up = await call('POST', `/api/series/${slug}/clip?n=1&name=${encodeURIComponent('clip thử.mp4')}`, fs.readFileSync(mp4));
    assert.equal(up.status, 200, JSON.stringify(up.body));
    assert.equal(up.body.clip.has, true);
    assert.equal(up.body.clip.width, 360);
    assert.equal(up.body.clip.height, 640);
    assert.ok(Math.abs(up.body.clip.seconds - 2) < 0.2);
  }
  const e = await call('PUT', `/api/series/${slug}/clip?n=1`, { title: 'Đã đổi tên', notes: 'bỏ đoạn nói vấp', music: 'none' });
  assert.equal(e.status, 200);
  assert.equal(e.body.clip.music, 'none');
  assert.equal((await call('GET', `/api/series/${slug}`)).status, 200);
  const lum = ITEMS.find((x) => x.engine === 'lumreels');
  if (lum) assert.equal((await call('PUT', `/api/series/${slug}/look`, { engine: 'lumreels', look: lum.id })).status, 400);
  const st2 = ITEMS.find((x) => x.engine === 'edit' && x.id !== st.id);
  const sw = await call('PUT', `/api/series/${slug}/look`, { engine: 'edit', look: st2.id });
  assert.equal(sw.status, 200, JSON.stringify(sw.body));
  assert.equal(bible(slug).style, st2.id);
  assert.equal(bible(slug).engine, 'edit');
  const rv = await call('POST', `/api/series/${slug}/jobs`, { action: 'revise', episode: 1, text: 'bỏ 3 giây đầu' });
  assert.equal(rv.status, 400);
  assert.match(rv.body.error, /chưa dựng/);
  assert.equal((await call('POST', `/api/series/${slug}/clips`, { title: 'x' }, {})).status, 403);
  assert.equal((await call('DELETE', `/api/series/${slug}/clip?n=1`)).status, 200);
  assert.ok(fs.readdirSync(path.join(SERIES, slug, '.da-xoa')).some((d) => d.startsWith('ep01-')));
});
