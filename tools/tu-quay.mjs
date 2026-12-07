// Video tự quay (động cơ "edit"): người dùng đưa clip nói trước máy → LumReels Edit (D:\MISA-project\lumreels\edit) cắt chỗ
// ngập ngừng / nói lại, phụ đề tiếng Việt theo từng chữ, zoom, reframe theo mặt, nhạc tự hạ khi nói, −14 LUFS.
// Giọng là giọng thật trong clip (không VieNeu). Xưởng phim chỉ: lưu clip vào tập, gọi REST của LumReels, chép bản ra,
// ghép thẻ thương hiệu MISA, xuất ra thư mục phim chung. Sửa bằng lời → LumReels "revise" (không phân tích lại).
//   chạy qua: node tools/ep.mjs <thư-mục-tập> all | revise --revise-file <file>
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { readJSON, writeJSON } from './lib.mjs';
import { lumreelsDir } from './output.mjs';
import { ensureLumreels } from './lumreels-run.mjs';

export const LUMREELS_DIR = lumreelsDir();
export const LUM_URL = (process.env.LUMREELS_URL || 'http://127.0.0.1:4400').replace(/\/$/, '');
export const VIDEO_EXT = /\.(mp4|mov|m4v|mkv|webm|avi|mts)$/i;
export const MAX_VIDEO = 2 * 1024 ** 3; // LumReels nhận tối đa 2 GB, 30 phút
export const RATIOS = ['9:16', '16:9', '4:3', '3:4'];
// nhạc tổng hợp của LumReels (engine/audio/music.mjs) — "theo-kieu" = để thẻ kiểu tự quyết (đa số không nhạc)
export const EDIT_MUSIC = { 'theo-kieu': 'Theo kiểu edit', none: 'Không nhạc', chill: 'Thư thả', upbeat: 'Sôi động', tense: 'Hồi hộp', playful: 'Vui nhộn', epic: 'Hoành tráng', piano: 'Piano', news: 'Bản tin', 'retro-8bit': 'Game 8-bit' };

// ───────── thư viện: 14 thẻ kiểu edit của LumReels (edit-styles/<id>.md, khối ---json đầu file)
export function editStyles() {
  const dir = path.join(LUMREELS_DIR, 'edit-styles');
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.md'))) {
    const md = fs.readFileSync(path.join(dir, f), 'utf8');
    const m = /^---json\s*\n([\s\S]*?)\n---/.exec(md);
    if (!m) continue;
    let j; try { j = JSON.parse(m[1]); } catch { continue; }
    if (!j.id) continue;
    out.push({ ...j, guide: md.slice(m[0].length).trim(), thumb: path.join(dir, 'thumbs', `${j.id}.webp`) });
  }
  return out.sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
}
// đã cài phần Edit chưa (đồng bộ, không gọi mạng): setup ghi dấu này sau khi import thử đủ gói + có model
export const editInstalled = () => fs.existsSync(path.join(LUMREELS_DIR, 'edit', '.venv', '.lumedit-ready.json'));

async function lum(p, init = {}) {
  let r;
  try { r = await fetch(LUM_URL + p, { ...init, headers: { 'content-type': 'application/json', ...(init.headers ?? {}) }, signal: AbortSignal.timeout(init.timeout ?? 30000) }); }
  catch { throw new Error(`Không gọi được LumReels ở ${LUM_URL} — mở LumReels (thư mục ${LUMREELS_DIR}) rồi thử lại.`); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`LumReels báo lỗi ${r.status}: ${j.error ?? r.statusText}`);
  return j;
}
export async function editStatus() {
  try { const o = await lum('/api/edit-options', { timeout: 5000 }); return { up: true, ready: !!o.ready, note: o.note ?? '', missing: o.missing ?? [] }; }
  catch (e) { return { up: false, ready: false, note: e.message, missing: [] }; }
}

// ───────── tập
export const sourceOf = (epDir, episode) => {
  const s = episode?.edit?.source;
  return s && !s.includes('..') ? path.join(epDir, s) : null;
};
const sha = (f) => { const h = crypto.createHash('sha256'); const fd = fs.openSync(f, 'r'); const buf = Buffer.alloc(1 << 20); let n; while ((n = fs.readSync(fd, buf, 0, buf.length, null)) > 0) h.update(buf.subarray(0, n)); fs.closeSync(fd); return h.digest('hex'); };
// chữ ký phần ảnh hưởng tới bản dựng lần đầu (đổi clip / kiểu / nhạc / tên riêng / dặn → dựng lại từ đầu; còn lại dùng lại editId)
const sigOf = (src, e, bible) => crypto.createHash('sha1').update(JSON.stringify([sha(src), e.style, ratioOf(bible), e.music, namesOf(bible, e), bible.visualNotes ?? '', e.notes ?? '', e.target ?? null])).digest('hex').slice(0, 16);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitEdit(id, { what }) {
  let last = '', logN = 0;
  for (;;) {
    const v = await lum(`/api/edits/${id}`);
    const line = `${v.step ?? v.status} ${v.pct ?? 0}%`;
    if (line !== last) { console.log(`  [${what}] ${v.step ?? v.status} · ${v.pct ?? 0}%`); last = line; }
    const log = v.log ?? [];
    if (log.length < logN) logN = 0;
    for (const l of log.slice(logN)) if (/lỗi|cảnh báo|xong|warn|error/i.test(l)) console.log(`    ${l}`);
    logN = log.length;
    if (v.status === 'error') throw new Error(`LumReels dựng lỗi: ${v.error ?? 'không rõ'}`);
    if (v.status === 'done') return v;
    await sleep(3000);
  }
}

// dựng (hoặc sửa bằng lời) → trả đường dẫn MP4 bản ra của LumReels + thông tin
export async function runEdit(epDir, { bible, episode, instruction = '' }) {
  await ensureLumreels({ log: console.log });
  const e = episode.edit ?? {};
  const src = sourceOf(epDir, episode);
  if (!src || !fs.existsSync(src)) throw new Error('Tập này chưa có clip tự quay — tải clip lên ở trang series.');
  const st = await editStatus();
  if (!st.up) throw new Error(st.note);
  if (!st.ready) throw new Error(`Máy chưa cài đủ phần sửa video của LumReels: ${st.note}`);
  const stateF = path.join(epDir, 'build', 'tu-quay.json');
  const state = readJSON(stateF, {});
  const sig = sigOf(src, e, bible);
  let id = state.editId && state.sig === sig ? state.editId : null;
  if (id) { try { await lum(`/api/edits/${id}`); } catch { id = null; } } // bản dựng bên LumReels đã bị xoá → dựng lại
  let v, revised = false;
  if (instruction && id) {
    revised = true;
    console.log(`sửa bằng lời (LumReels ${id}): ${instruction}`);
    const before = (await lum(`/api/edits/${id}`)).revisions?.length ?? 0;
    await lum(`/api/edits/${id}/revise`, { method: 'POST', body: JSON.stringify({ instruction }) });
    v = await waitEdit(id, { what: 'sửa' });
    if (v.reviseError) throw new Error(`Sửa chưa được: ${v.reviseError} (bản cũ vẫn giữ)`);
    if ((v.revisions?.length ?? 0) <= before) console.log('  ! LumReels không ghi thêm bản sửa — kiểm tra lại lời sửa');
  } else if (id && !instruction && (v = await lum(`/api/edits/${id}`)).status === 'done' && v.files?.out && fs.existsSync(v.files.out)) {
    // clip + tuỳ chọn không đổi: dùng lại bản LumReels đã dựng (chỉ ghép lại thẻ thương hiệu — vd đổi logo / tên series)
    console.log(`clip và tuỳ chọn không đổi — dùng lại bản đã dựng (LumReels ${id})`);
  } else {
    if (instruction) console.log('! chưa có bản dựng nào để sửa — dựng lại từ đầu, lời sửa ghép vào phần dặn thêm');
    const body = {
      path: src, style: e.style, ratio: ratioOf(bible),
      ...(e.music && !['theo-kieu', 'none'].includes(e.music) ? { music: e.music } : {}),
      content: [bible.visualNotes, e.notes, instruction].filter(Boolean).join('\n') || undefined,
      names: namesOf(bible, e) || undefined,
      ...(Number(e.target) >= 15 && Number(e.target) <= 180 ? { target: Number(e.target) } : {}),
    };
    console.log(`gửi clip sang LumReels: kiểu ${e.style}, khung ${body.ratio}${body.music ? `, nhạc ${body.music}` : ''}${body.target ? `, chọn đoạn hay ~${body.target}s` : ''}`);
    const j = await lum('/api/edits', { method: 'POST', body: JSON.stringify(body) });
    id = j.id;
    writeJSON(stateF, { ...state, editId: id, sig, at: new Date().toISOString(), revisions: [] });
    v = await waitEdit(id, { what: 'dựng' });
    // "Không nhạc": REST JSON của LumReels chưa nhận cờ bỏ nhạc mặc định của kiểu → tắt nhạc bằng chỉnh tay (chỉ trộn lại tiếng, vài giây)
    if (e.music === 'none' && editStyles().find((s) => s.id === e.style)?.music?.default) {
      console.log('tắt nhạc nền mặc định của kiểu edit…');
      await lum(`/api/edits/${id}/manual`, { method: 'POST', body: JSON.stringify({ music: { source: 'none' } }) });
      v = await waitEdit(id, { what: 'tắt nhạc' });
      if (v.reviseError) console.log(`  ! chưa tắt được nhạc: ${v.reviseError}`);
    }
  }
  const out = v.files?.out;
  if (!out || !fs.existsSync(out)) throw new Error('LumReels báo xong nhưng không thấy file video ra.');
  const cur = readJSON(stateF, {});
  writeJSON(stateF, {
    ...cur, editId: id, sig, done: new Date().toISOString(), lumOut: path.basename(out), transcript: transcriptOf(v.files?.edl),
    fixes: v.fixes ?? [], warnings: v.warnings ?? [], checks: v.checks ? { lufs: v.checks.lufs, duration: v.checks.duration, whisperDevice: v.checks.whisperDevice } : null,
    revisions: revised ? [...(cur.revisions ?? []), { instruction, at: new Date().toISOString(), out: path.basename(out) }] : cur.revisions ?? [],
  });
  return { mp4: out, view: v };
}
const ratioOf = (bible) => (RATIOS.includes(bible.format) ? bible.format : '9:16');
const namesOf = (bible, e) => [...new Set([bible.names, e.names].flatMap((s) => String(s ?? '').split(/[,;\n]/)).map((s) => s.trim()).filter(Boolean))].join(', ');
// lời đã giữ lại trong bản dựng (chữ phụ đề của EDL) — bài đăng mạng xã hội dựa vào đây
function transcriptOf(edlFile) {
  const edl = edlFile ? readJSON(edlFile, null) : null;
  const words = edl?.captions?.words ?? [];
  return words.map((w) => (typeof w === 'string' ? w : w.text ?? w.word ?? w.w ?? '')).filter(Boolean).join(' ').replace(/\s+([,.!?…])/g, '$1').slice(0, 8000);
}

// kích thước / fps / độ dài của một video (ghép thẻ MISA cần cùng khung)
export function probe(f) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,r_frame_rate:format=duration', '-of', 'json', f], { encoding: 'utf8' });
  const j = JSON.parse(r.stdout || '{}'), s = j.streams?.[0] ?? {};
  const [a, b] = String(s.r_frame_rate ?? '30/1').split('/').map(Number);
  return { width: s.width, height: s.height, fps: Math.round(a / (b || 1)) || 30, seconds: +(+j.format?.duration || 0).toFixed(2) };
}

// lưu clip người dùng tải lên vào tập (ghi thẳng ra đĩa, không giữ trong RAM)
export async function saveClip(epDir, name, req) {
  const ext = path.extname(String(name ?? '')).toLowerCase();
  if (!VIDEO_EXT.test(ext)) throw Object.assign(new Error('Chỉ nhận video MP4, MOV, M4V, MKV, WEBM, AVI, MTS.'), { code: 400 });
  const len = +req.headers['content-length'];
  if (!(len > 0)) throw Object.assign(new Error('Thiếu Content-Length.'), { code: 411 });
  if (len > MAX_VIDEO) throw Object.assign(new Error('Clip quá 2 GB.'), { code: 413 });
  const dir = path.join(epDir, 'nguon');
  fs.mkdirSync(dir, { recursive: true });
  const tmp = path.join(dir, `.tai-len${ext}`), dst = path.join(dir, `clip${ext}`);
  await new Promise((ok, no) => {
    let n = 0;
    const w = fs.createWriteStream(tmp);
    req.on('data', (c) => { n += c.length; if (n > MAX_VIDEO) { req.destroy(); w.destroy(); no(Object.assign(new Error('Clip quá 2 GB.'), { code: 413 })); } });
    req.on('error', no); w.on('error', no);
    w.on('finish', () => (n === len ? ok() : no(Object.assign(new Error('Tải lên bị ngắt giữa chừng.'), { code: 400 }))));
    req.pipe(w);
  }).catch((e) => { fs.rmSync(tmp, { force: true }); throw e; });
  const p = probe(tmp);
  if (!p.width || !(p.seconds >= 1)) { fs.rmSync(tmp, { force: true }); throw Object.assign(new Error('File không đọc được hình (hỏng hoặc không phải video).'), { code: 422 }); }
  if (p.seconds > 30 * 60) { fs.rmSync(tmp, { force: true }); throw Object.assign(new Error('Clip dài quá 30 phút.'), { code: 422 }); }
  for (const f of fs.readdirSync(dir)) if (/^clip\./.test(f)) fs.rmSync(path.join(dir, f), { force: true });
  fs.renameSync(tmp, dst);
  return { source: `nguon/clip${ext}`, name: String(name).slice(0, 120), ...p };
}

// ───────── CLI (máy chủ gọi qua tools/ep.mjs <tập> all | revise)
export async function cli(epDir, { bible, episode }, args) {
  const i = args.indexOf('--revise'), fi = args.indexOf('--revise-file');
  const instruction = (fi >= 0 ? fs.readFileSync(args[fi + 1], 'utf8') : i >= 0 ? args[i + 1] ?? '' : '').trim().slice(0, 2000);
  return runEdit(epDir, { bible, episode, instruction });
}
