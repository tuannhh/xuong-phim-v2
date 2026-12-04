// Thử nhanh (v2): một câu nội dung × tối đa 4 phong cách LumReels → mỗi phong cách một clip ngắn (8–15 giây) để so trước khi chọn.
// Gửi một lô qua POST /api/jobs/batch của LumReels (mỗi mẫu một job, chạy lần lượt trong hàng đợi của LumReels).
// Lưu danh sách lượt thử ở <CONF_DIR>/thu-nhanh.json (20 lượt gần nhất). Video phát qua máy chủ xưởng (proxy, giữ Range để tua được).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { Readable } from 'node:stream';
import { readJSON, writeJSON } from '../lib.mjs';
import { LUM_URL, lumAlive } from '../lumreels.mjs';
import { findStyle } from '../engines.mjs';

const MAX = 4, KEEP = 20;
const err = (code, message) => Object.assign(new Error(message), { code });

// lemo: { dir, busy(id) } — dir = thư mục các lượt xem thử lemo (thu-lemo/<id>/clip.mp4), busy = việc của máy chủ còn đang dựng lượt đó
export function createTry(confDir, lemo = null) {
  const file = path.join(confDir, 'thu-nhanh.json');
  const load = () => readJSON(file, { runs: [] }).runs ?? [];
  const save = (runs) => { fs.mkdirSync(confDir, { recursive: true }); writeJSON(file, { runs: runs.slice(0, KEEP) }); };
  const lum = async (method, p, body) => {
    const r = await fetch(`${LUM_URL}${p}`, { method, headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(30000) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw err(r.status >= 500 ? 502 : 400, `LumReels: ${j.error || `lỗi ${r.status}`}`);
    return j;
  };

  async function start(b) {
    const content = String(b.content ?? '').trim();
    if (content.length < 10) throw err(400, 'Gõ một câu nội dung để thử (ít nhất 10 ký tự).');
    if (content.length > 600) throw err(400, 'Nội dung thử tối đa 600 ký tự.');
    const ids = [...new Set((Array.isArray(b.ids) ? b.ids : []).map(String))];
    if (!ids.length) throw err(400, 'Chọn ít nhất một phong cách LumReels để thử.');
    if (ids.length > MAX) throw err(400, `Thử tối đa ${MAX} phong cách một lần.`);
    const bad = ids.filter((id) => !findStyle('lumreels', id));
    if (bad.length) throw err(400, `Thử nhanh chỉ có cho phong cách LumReels (không có: ${bad.join(', ')}).`);
    if (!(await lumAlive())) throw err(503, `LumReels chưa chạy ở ${LUM_URL} — mở LumReels rồi thử lại.`);
    const aspect = b.aspect === '16:9' ? '16:9' : '9:16';
    const seconds = Math.max(8, Math.min(15, Math.round(+b.seconds || 10)));
    const r = await lum('POST', '/api/jobs/batch', {
      templateIds: ids, durationS: seconds, aspect, mode: 'auto', source: 'xuong-phim-v2-thu', guidanceLang: 'vi',
      content: `${content}\n\n(Clip thử phong cách ${seconds} giây cho một series video ngắn. Chữ trên màn hình tiếng Việt, ngắn. Không vẽ logo thương hiệu.)`,
      audio: { music: 'auto', voice: 'none', sfx: true },
    });
    const run = { id: crypto.randomBytes(5).toString('hex'), at: Date.now(), content, aspect, seconds, jobs: (r.jobs ?? []).map((j) => ({ id: j.id, style: String(j.templateId ?? '') })) };
    save([run, ...load()]);
    return run;
  }

  // trạng thái từng clip (hỏi LumReels; LumReels tắt thì giữ trạng thái cũ, báo "không liên lạc được")
  async function list() {
    const runs = load();
    const alive = await lumAlive();
    const DONE = new Set(['done', 'error']);
    let dirty = false;
    for (const run of runs.slice(0, 6)) for (const j of run.jobs) {
      if (j.status && DONE.has(j.status)) continue;
      if (j.kind === 'lemo') {
        const clip = lemo && path.join(lemo.dir, j.id, 'clip.mp4');
        const st = clip && fs.existsSync(clip) && !lemo.busy(j.id) ? 'done' : lemo?.busy(j.id) ? 'rendering' : 'error';
        if (st !== j.status) { j.status = st; dirty = true; }
        if (st === 'error') j.error = 'Chưa dựng xong (việc bị dừng hoặc lỗi) — xem nhật ký việc gần nhất.';
        const nx = lemo && path.join(lemo.dir, j.id, 'nhan-xet.md');
        if (st === 'done' && nx && fs.existsSync(nx)) j.note = fs.readFileSync(nx, 'utf8').trim().slice(0, 600);
        continue;
      }
      if (!alive) { j.note = 'LumReels chưa chạy'; continue; }
      const v = await lum('GET', `/api/jobs/${j.id}`).catch(() => null);
      if (!v) { j.status = 'error'; j.error = 'LumReels không còn job này'; dirty = true; continue; }
      j.status = v.status; j.error = v.error ?? undefined; j.note = (v.log ?? []).slice(-1)[0]?.slice(0, 140); j.mp4 = !!v.links?.mp4;
      dirty = true;
    }
    if (dirty) save(runs);
    return runs.map((r) => ({ ...r, jobs: r.jobs.map((j) => ({ ...j, engine: j.kind === 'lemo' ? 'lemo' : 'lumreels', name: findStyle(j.kind === 'lemo' ? 'lemo' : 'lumreels', j.style)?.name ?? j.style, video: j.status === 'done' ? `/api/try/video/${j.id}` : null })) }));
  }

  // phát video: chỉ job thuộc một lượt thử đã lưu (không mở proxy tới mọi đường dẫn của LumReels)
  async function video(req, res, id) {
    const job = load().flatMap((r) => r.jobs).find((j) => j.id === id);
    if (!job) { res.writeHead(404); return res.end(); }
    if (job.kind === 'lemo') return localVideo(req, res, path.join(lemo.dir, id, 'clip.mp4'));
    const headers = req.headers.range ? { range: req.headers.range } : {};
    let r;
    try { r = await fetch(`${LUM_URL}/jobs/${id}/out.mp4`, { headers, signal: AbortSignal.timeout(120000) }); } catch { res.writeHead(502); return res.end(); }
    const out = { 'content-type': 'video/mp4', 'cache-control': 'no-store' };
    for (const k of ['content-length', 'content-range', 'accept-ranges']) if (r.headers.get(k)) out[k] = r.headers.get(k);
    res.writeHead(r.status, out);
    if (!r.body || req.method === 'HEAD') return res.end();
    Readable.fromWeb(r.body).on('error', () => res.destroy()).pipe(res);
  }

  // lượt xem thử lemo: máy chủ tạo việc (Claude dựng một cảnh) rồi ghi lượt vào danh sách
  const addLemo = (run) => save([run, ...load()]);
  return { start, list, video, addLemo };
}

// phát file MP4 trên máy (có Range để tua) — đường dẫn do máy chủ tự ghép từ mã lượt thử
function localVideo(req, res, file) {
  if (!fs.existsSync(file)) { res.writeHead(404); return res.end(); }
  const size = fs.statSync(file).size;
  const m = /bytes=(\d*)-(\d*)/.exec(req.headers.range ?? '');
  const head = { 'content-type': 'video/mp4', 'accept-ranges': 'bytes', 'cache-control': 'no-store' };
  if (!m) { res.writeHead(200, { ...head, 'content-length': size }); return req.method === 'HEAD' ? res.end() : fs.createReadStream(file).pipe(res); }
  const a = m[1] ? +m[1] : 0, b = m[2] ? Math.min(+m[2], size - 1) : size - 1;
  if (a > b || a >= size) { res.writeHead(416, { 'content-range': `bytes */${size}` }); return res.end(); }
  res.writeHead(206, { ...head, 'content-length': b - a + 1, 'content-range': `bytes ${a}-${b}/${size}` });
  return req.method === 'HEAD' ? res.end() : fs.createReadStream(file, { start: a, end: b }).pipe(res);
}
