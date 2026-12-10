// Từ điển cách đọc dùng chung cho mọi series (trang "Từ điển" #/tu-dien) — theo TW Film Agent.
// File: ~/.config/xuong-phim-v2/tu-dien.json = { entries: [{ src, say }], updatedAt } (ngoài thư mục ứng dụng: bản cập nhật không ghi đè).
// Thứ tự ưu tiên khi đọc lời (tools/lib.mjs episodeLines): cách đọc riêng của tập (episode.pronounce) › của series (bible.pronounce)
//   › từ điển chung (file này) › từ điển có sẵn của ứng dụng (tools/tts/lexicon.json). Phân biệt hoa/thường như bible.pronounce.
// Đổi từ điển → câu có từ đó đổi lời đọc → `ep voice` tự đọc lại đúng những câu đó (voiceSig băm theo lời đọc).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CONF_DIR } from './output.mjs';
import { normalize, seriesLexicon } from './tts/normalize.mjs';

export const MAX_ENTRIES = 2000;
const HERE = path.dirname(fileURLToPath(import.meta.url));
export const FILE = () => path.join(process.env.XUONG_CONFIG_DIR || CONF_DIR, 'tu-dien.json');
const bad = (msg) => Object.assign(new Error(msg), { code: 400 });
const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const readJSON = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };

// ghi nguyên tử: .tmp rồi đổi tên (thử lại khi Drive/diệt virus giữ file — bẫy TW #13)
function writeAtomic(f, v) {
  fs.mkdirSync(path.dirname(f), { recursive: true });
  const tmp = `${f}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(v, null, 1));
  for (let i = 0; ; i++) {
    try { fs.renameSync(tmp, f); return; } catch (e) {
      if (i >= 12 || !['EPERM', 'EBUSY', 'EACCES'].includes(e.code)) { fs.writeFileSync(f, fs.readFileSync(tmp)); fs.rmSync(tmp, { force: true }); return; }
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50 * (i + 1));
    }
  }
}

let cache = null; // { mtime, entries } — episodeLines gọi nhiều lần trong một lần dựng
export function entries() {
  const f = FILE();
  let mtime = 0;
  try { mtime = fs.statSync(f).mtimeMs; } catch { return []; }
  if (cache?.f === f && cache.mtime === mtime) return cache.entries;
  const d = readJSON(f, { entries: [] });
  const list = Array.isArray(d.entries) ? d.entries.filter((e) => e && typeof e.src === 'string' && typeof e.say === 'string' && e.src && e.say) : [];
  cache = { f, mtime, entries: list };
  return list;
}
export const info = () => ({ entries: entries(), updatedAt: readJSON(FILE(), {}).updatedAt ?? null, max: MAX_ENTRIES });

/** từ điển có sẵn của ứng dụng (chỉ xem; muốn đọc khác thì thêm đúng từ đó vào từ điển chung để ghi đè) — bản cho VieNeu */
export function builtin() {
  const seen = new Set();
  return readJSON(path.join(HERE, 'tts', 'lexicon.json'), [])
    .filter((e) => e?.src && e.say && (!e.engines || e.engines.includes('vieneu')) && !seen.has(e.src) && seen.add(e.src))
    .map((e) => ({ src: e.src, say: e.say }));
}

/** chuẩn hoá + kiểm tra danh sách [{src, say}]; dòng trống bỏ qua; trùng từ (đúng hoa thường) báo lỗi */
export function check(list) {
  if (!Array.isArray(list)) throw bad('Từ điển phải là danh sách "từ → cách đọc".');
  const out = [];
  const seen = new Map();
  list.forEach((e, i) => {
    const src = clean(e?.src, 60), say = clean(e?.say, 120);
    if (!src && !say) return;
    if (!src) throw bad(`Dòng ${i + 1}: nhập từ cần đọc.`);
    if (!say) throw bad(`Dòng ${i + 1}: nhập cách đọc cho "${src}".`);
    if (seen.has(src)) throw bad(`"${src}" bị nhập hai lần (dòng ${seen.get(src)} và ${i + 1}).`);
    seen.set(src, i + 1);
    out.push({ src, say });
  });
  if (out.length > MAX_ENTRIES) throw bad(`Từ điển tối đa ${MAX_ENTRIES} từ.`);
  return out;
}

export function save(list) {
  writeAtomic(FILE(), { entries: check(list), updatedAt: new Date().toISOString() });
  return info();
}

/** thêm/ghi đè một số từ (nút "Đưa vào từ điển chung") */
export function merge(list) {
  const add = check(list);
  const keep = entries().filter((e) => !add.some((a) => a.src === e.src));
  return save([...add, ...keep]);
}

/** câu thử → lời máy sẽ đọc (VieNeu), áp từ điển chung đang soạn (chưa lưu) trước từ điển có sẵn */
export function preview(text, list = entries()) {
  const r = normalize(clean(text, 500), { engine: 'vieneu', lexicon: check(list) });
  return { say: r.say, warnings: r.warnings };
}

/** cách đọc riêng đang ghi trong các series (bible.pronounce + episode.pronounce) mà từ điển chung chưa có */
export function fromSeries(seriesDir) {
  const have = new Set(entries().map((e) => e.src));
  const by = new Map();
  let dirs = [];
  try { dirs = fs.readdirSync(seriesDir, { withFileTypes: true }).filter((d) => d.isDirectory() && !d.name.startsWith('.')).map((d) => d.name); } catch { return []; }
  for (const slug of dirs) {
    const bible = readJSON(path.join(seriesDir, slug, 'bible.json'), null);
    if (!bible) continue;
    const name = bible.title || slug;
    const eps = (() => { try { return fs.readdirSync(path.join(seriesDir, slug, 'episodes')); } catch { return []; } })();
    const lists = [seriesLexicon(bible), ...eps.map((e) => seriesLexicon(readJSON(path.join(seriesDir, slug, 'episodes', e, 'episode.json'), {})))];
    for (const e of lists.flat()) {
      if (!e?.src || typeof e.say !== 'string' || (e.engines && !e.engines.includes('vieneu')) || have.has(e.src)) continue;
      const cur = by.get(e.src) ?? { src: e.src, say: e.say, series: [] };
      if (!cur.series.includes(name)) cur.series.push(name);
      by.set(e.src, cur);
    }
  }
  return [...by.values()].sort((a, b) => a.src.localeCompare(b.src, 'vi'));
}
