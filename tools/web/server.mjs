#!/usr/bin/env node
// Trang web của Xưởng phim (chạy tại máy): điền form → duyệt kế hoạch → duyệt kịch bản/storyboard → dựng phim.
//   pnpm web            → http://localhost:4730
// Phần cần sáng tác (kế hoạch, kịch bản, sửa theo góp ý) giao cho Claude Code chạy ngầm (`claude -p`, skill series — "Chế độ form").
// Phần máy móc (voice → timing → trộn âm → render) chạy thẳng `tools/ep.mjs`, không cần Claude.
// Nghe ở 127.0.0.1; mọi lệnh ghi yêu cầu header x-xuong để trang web khác không gọi lén được. Bot Telegram: telegram.mjs.
import '../win-hide.mjs'; // Windows: tiến trình con mặc định ẩn cửa sổ (bẫy TW #44) — phải là import đầu tiên
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import { IS_WIN, isMain, spawnBin, ttsVi } from '../platform.mjs';
import * as dict from '../dictionary.mjs';
import * as updater from '../updater.mjs';
import { FORMATS, PRESETS, ROOT, markBrief, readJSON, renderDrift, writeJSON } from '../lib.mjs';
import { HAIRS, KINDS, MASCOTS, SETS, allHairs } from '../../shared/catalog.mjs';
import { WM_DEFAULT, cleanWatermark } from '../../shared/watermark.mjs';
import { MUSIC_EXT, MUSIC_MAX, musicDir, musicTracks } from '../music-source.mjs';
import { saveStream } from './upload.mjs';
import { suggest } from './suggest.mjs';
import * as ai from './ai.mjs';
import * as autostart from '../autostart.mjs';
import { VIENEU, castVoices } from '../voices.mjs';
import * as drive from './drive.mjs';
import { checks as doctorChecks } from '../doctor.mjs';
import * as output from '../output.mjs';
import * as mat from './materials.mjs';
import { createQueue } from './queue.mjs';
import * as tg from './telegram.mjs';
import * as posts from './post.mjs';
import * as social from './social.mjs';
import * as engines from '../engines.mjs';
import { lumAlive } from '../lumreels.mjs';
import { createTry } from './try.mjs';
import * as my from './my-styles.mjs';
import * as tq from '../tu-quay.mjs';
import { ensureLumreels } from '../lumreels-run.mjs';

const PORT = +(process.env.PORT ?? 4730);
// XUONG_SERIES_DIR: chỉ cho kiểm thử API (tools/test) — chạy thật luôn là series/ trong xưởng (lệnh dựng dùng đường dẫn series/<slug>)
const SERIES = process.env.XUONG_SERIES_DIR || path.join(ROOT, 'series');
const WEB = path.join(ROOT, 'web');
const SLUG = /^[a-z0-9][a-z0-9-]{0,58}$/;
const CLAUDE = ai.BIN.claude;

// ───────── tiện ích
const slugify = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'series';
const epId = (n) => `ep${String(n).padStart(2, '0')}`;
const send = (res, code, body, type = 'application/json; charset=utf-8') => {
  res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
};
const fail = (res, code, msg) => send(res, code, { error: msg });
const readBody = (req) => new Promise((ok, no) => {
  let s = '';
  req.on('data', (c) => { s += c; if (s.length > 2e6) { no(new Error('quá lớn')); req.destroy(); } });
  req.on('end', () => { try { ok(s ? JSON.parse(s) : {}); } catch { no(new Error('JSON không hợp lệ')); } });
});
const MIME = { '.webp': 'image/webp', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.srt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8', '.wav': 'audio/wav', '.woff2': 'font/woff2' };
const serveFile = (req, res, file) => {
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) return fail(res, 404, 'không có file');
  const st = fs.statSync(file);
  const type = MIME[path.extname(file).toLowerCase()] ?? 'application/octet-stream';
  const m = /bytes=(\d*)-(\d*)/.exec(req.headers.range ?? '');
  if (m) {
    const a = m[1] ? +m[1] : 0, b = m[2] ? Math.min(+m[2], st.size - 1) : st.size - 1;
    res.writeHead(206, { 'content-type': type, 'content-range': `bytes ${a}-${b}/${st.size}`, 'accept-ranges': 'bytes', 'content-length': b - a + 1 });
    return fs.createReadStream(file, { start: a, end: b }).pipe(res);
  }
  res.writeHead(200, { 'content-type': type, 'content-length': st.size, 'accept-ranges': 'bytes', 'cache-control': 'no-store' });
  fs.createReadStream(file).pipe(res);
};

// ───────── dữ liệu series
const seriesDir = (slug) => path.join(SERIES, slug);
const episodeState = (slug, e) => {
  const id = e.id ?? epId(e.number);
  const ed = path.join(seriesDir(slug), 'episodes', id);
  const has = (p) => fs.existsSync(path.join(ed, p));
  const ep = readJSON(path.join(ed, 'episode.json'), null);
  const scenes = ep?.scenes?.length ?? 0;
  const layout = readJSON(path.join(ed, 'storyboard/layout.json'), null);
  const issues = layout ? Object.entries(layout).flatMap(([k, v]) => (v ?? []).map((x) => `${k}: ${x}`)) : null;
  const board = has('storyboard') ? fs.readdirSync(path.join(ed, 'storyboard')).filter((f) => f.endsWith('.jpg')).sort() : [];
  const mp4 = has(`out/${id}.mp4`);
  const newer = (a, b) => has(a) && has(b) && fs.statSync(path.join(ed, a)).mtimeMs > fs.statSync(path.join(ed, b)).mtimeMs + 1000;
  const timed = readJSON(path.join(ed, 'build/timed.json'), null);
  // đề bài (watermark, nhân vật, màu) đổi sau lần dựng → phim cũ không còn khớp, cần dựng lại
  const drift = mp4 && ep ? renderDrift(ed, readJSON(path.join(seriesDir(slug), 'bible.json'), {}), markBrief(seriesDir(slug), ed, ep)) : [];
  return {
    number: e.number, id, batch: e.batch ?? null, title: ep?.title || e.title, logline: e.logline, hook: e.hook, beats: e.beats, visual: e.visual, cta: e.cta, duration: e.duration,
    approved: ['duyet', 'kich-ban', 'storyboard', 'voice', 'xong'].includes(e.status) || scenes > 0,
    scenes, board, issues, mp4, srt: has(`out/${id}.srt`), script: has('script.md'),
    scriptOk: scenes > 0 && !!e.scriptOk && fs.statSync(path.join(ed, 'episode.json')).mtimeMs <= e.scriptOk + 1000, // đã duyệt kịch bản (chưa sửa sau khi duyệt)
    seconds: timed ? +(timed.durationInFrames / timed.fps).toFixed(1) : null,
    stale: mp4 && (newer('episode.json', `out/${id}.mp4`) || drift.length > 0), // kịch bản / đề bài đã sửa sau lần dựng gần nhất
    staleScript: mp4 && newer('episode.json', `out/${id}.mp4`), drift,
    mtime: mp4 ? fs.statSync(path.join(ed, `out/${id}.mp4`)).mtimeMs : 0,
    drive: mp4 ? drive.episodeDrive(ed, id) : null,
    export: mp4 ? output.episodeExport(ed, id) : null,
    post: mp4 || scenes ? posts.read(seriesDir(slug), e.number) : null, // bài đăng mạng xã hội (post.mjs)
    social: mp4 ? social.listPosts({ slug, episode: e.number }) : [], // đã đăng / hẹn đăng lên kênh nào (social.mjs)
    lumMusic: readJSON(path.join(ed, 'nhac.json'), null)?.music ?? null, // nhạc nền đã đổi riêng cho tập (LumReels)
    ...(ep?.engine === 'edit' ? { clip: clipState(ed, ep) } : {}), // video tự quay: clip nguồn + kết quả LumReels Edit
  };
};
// video tự quay: thông tin người dùng đặt cho một clip (kiểu edit, nhạc, dặn thêm, chọn đoạn hay ~N giây, tên riêng)
const cleanClip = (b, old = {}) => {
  const style = b.style && engines.findStyle('edit', b.style) ? String(b.style) : old.style;
  const t = b.target === '' || b.target === null ? null : b.target != null ? Math.round(+b.target) : old.target ?? null;
  return {
    ...old, style, ratio: tq.RATIOS.includes(b.ratio) ? b.ratio : old.ratio ?? '9:16',
    music: tq.EDIT_MUSIC[b.music] ? b.music : old.music ?? 'theo-kieu',
    notes: b.notes != null ? String(b.notes).trim().slice(0, 1000) : old.notes ?? '',
    names: b.names != null ? String(b.names).trim().slice(0, 300) : old.names ?? '',
    target: t >= 15 && t <= 180 ? t : null,
  };
};
// video tự quay: thông tin clip nguồn + lần dựng/sửa gần nhất (build/tu-quay.json do tools/tu-quay.mjs ghi)
const clipState = (ed, ep) => {
  const e = ep.edit ?? {}, st = readJSON(path.join(ed, 'build', 'tu-quay.json'), {});
  const src = tq.sourceOf(ed, ep);
  return {
    has: !!src && fs.existsSync(src), name: e.sourceName ?? '', seconds: e.seconds ?? null, width: e.width ?? null, height: e.height ?? null,
    style: e.style, music: e.music ?? 'theo-kieu', notes: e.notes ?? '', target: e.target ?? null, names: e.names ?? '',
    fixes: (st.fixes ?? []).slice(0, 60), warnings: (st.warnings ?? []).slice(0, 20), revisions: (st.revisions ?? []).map((r) => ({ instruction: r.instruction, at: r.at })), done: st.done ?? null, lufs: st.checks?.lufs ?? null,
  };
};
const seriesInfo = (slug, full = false) => {
  const dir = seriesDir(slug);
  const bible = readJSON(path.join(dir, 'bible.json'), null);
  if (!bible) return null;
  const plan = readJSON(path.join(dir, 'plan.json'), { brief: {}, episodes: [] });
  const known = new Set(plan.episodes.map((e) => e.id ?? epId(e.number)));
  // tập có thư mục nhưng chưa nằm trong kế hoạch (làm tay) vẫn hiện
  const extra = fs.existsSync(path.join(dir, 'episodes')) ? fs.readdirSync(path.join(dir, 'episodes')).filter((d) => /^ep\d+$/.test(d) && !known.has(d)).map((d) => ({ number: +d.slice(2), id: d, title: readJSON(path.join(dir, 'episodes', d, 'episode.json'), {}).title ?? d })) : [];
  const episodes = [...plan.episodes, ...extra].sort((a, b) => a.number - b.number).map((e) => episodeState(slug, e));
  const engine = engines.engineOf(bible), styleId = engine === 'remotion' ? readJSON(path.join(dir, 'brief.json'), {}).style ?? 'tinh-huong' : engines.styleOf(bible);
  const base = { slug, name: bible.name, channel: bible.channel, total: bible.episodes, format: bible.format, theme: bible.theme?.preset ?? bible.theme, characters: (bible.characters ?? []).length,
    engine, styleId, styleName: engines.findStyle(engine, styleId)?.name ?? styleId, voiceText: engine !== 'remotion' && bible.voiceMode ? engines.voiceText(engines.seriesVoice(bible)) : null, planned: plan.episodes.length, done: episodes.filter((e) => e.mp4).length, episodes: episodes.length };
  if (!full) return base;
  const pic = path.join(dir, 'characters.png');
  const aDir = path.join(dir, 'assets');
  const assets = fs.existsSync(aDir) ? fs.readdirSync(aDir).filter((f) => ASSET_EXT.test(f)).sort() : [];
  const tracks = musicTracks(dir, bible.music).map((t) => ({ name: path.basename(t), uploaded: path.dirname(t) === musicDir(dir), size: fs.statSync(t).size }));
  const mPath = bible.music?.path ? String(bible.music.path) : '';
  return { ...base, bible, assets, music: { tracks, pathOk: !mPath || fs.existsSync(mPath.replace(/^~(?=\/|$)/, os.homedir())) }, brief: readJSON(path.join(dir, 'brief.json'), null), episodes, materials: mat.summary(dir), batches: (readJSON(path.join(dir, 'brief.json'), {}).batches ?? []).map((x) => ({ ...x, files: mat.summary(dir, x.id) })), outputDir: output.displayPath(output.seriesOutputDir(bible.name || slug)), charactersPng: fs.existsSync(pic) ? fs.statSync(pic).mtimeMs : 0, notes: fs.existsSync(path.join(dir, '.studio/ghi-chu.md')) ? fs.readFileSync(path.join(dir, '.studio/ghi-chu.md'), 'utf8') : '' };
};
const listSeries = () => (fs.existsSync(SERIES) ? fs.readdirSync(SERIES).filter((d) => SLUG.test(d)).map((d) => seriesInfo(d)).filter(Boolean) : []);

const ASSET_EXT = /\.(png|webp|jpe?g|svg)$/i;
// nhạc nền: nguồn (tự tổng hợp theo mood / nhạc của tôi), âm lượng 0..0.3 (thanh 0–100% trên trang), đường dẫn trên máy
const cleanMusic = (f, old = {}) => {
  const vol = f.musicVolume != null && Number.isFinite(+f.musicVolume) ? Math.min(0.3, Math.max(0, +f.musicVolume)) : old.volume ?? 0.12;
  const out = { ...old, volume: +vol.toFixed(3), mood: String(f.music ?? old.mood ?? 'tension'), source: (f.musicSource ?? old.source) === 'file' ? 'file' : 'tao' };
  const mp = 'musicPath' in f ? String(f.musicPath ?? '').trim().slice(0, 500) : old.path ?? '';
  if (mp) out.path = mp; else delete out.path;
  return out;
};
// form → brief.json + bible.json (+ brief.md cho người đọc)
const cleanChar = (c, i) => {
  const out = { id: slugify(c.id || c.name || `nv${i + 1}`).replace(/-/g, '') || `nv${i + 1}`, name: String(c.name || `Nhân vật ${i + 1}`).slice(0, 40), gender: c.gender === 'nu' ? 'nu' : 'nam', kind: KINDS[c.kind] || c.kind === 'mascot' ? c.kind : 'misa', hair: allHairs()[c.hair] ? c.hair : c.gender === 'nu' ? 'dai' : 'ngan' };
  if (out.kind !== 'misa' && /^#[0-9a-fA-F]{6}$/.test(c.outfitColor ?? '')) out.outfitColor = c.outfitColor;
  if (c.bottom === 'vay' && out.gender === 'nu') out.bottom = 'vay';
  if (/^#[0-9a-fA-F]{6}$/.test(c.hairColor ?? '')) out.hairColor = c.hairColor;
  if (c.glasses) out.glasses = true;
  if (c.age === 'trung-nien') out.age = 'trung-nien';
  if (c.villain) out.villain = true;
  if (c.voice && VIENEU[c.voice] === out.gender) out.voice = c.voice;
  if (c.geminiVoice) out.geminiVoice = c.geminiVoice;
  if (c.role) out.role = String(c.role).slice(0, 120);
  for (const k of ['beard', 'logo']) if (typeof c[k] === 'boolean') out[k] = c[k];
  for (const k of ['skin', 'bottomColor']) if (/^#[0-9a-fA-F]{6}$/.test(c[k] ?? '')) out[k] = c[k];
  if (out.kind === 'mascot') {
    // mascot vẽ sẵn (MASCOTS) hoặc ảnh người dùng tải lên series/<slug>/assets/ (Remotion đọc ở series-assets/)
    const img = String(c.image ?? '').replace(/^series-assets\//, '');
    if (c.mascot === 'anh' && ASSET_EXT.test(img) && !img.includes('/')) Object.assign(out, { mascot: 'anh', image: `series-assets/${img}` });
    else out.mascot = MASCOTS[c.mascot] ? c.mascot : Object.keys(MASCOTS)[0] ?? 'anh';
    delete out.hair;
  }
  return out;
};
// số tập lớn nhất đang có (kế hoạch + thư mục tập làm tay)
const planMax = (dir, plan = readJSON(path.join(dir, 'plan.json'), { episodes: [] })) => {
  const nums = (plan.episodes ?? []).map((e) => +e.number || 0);
  const ed = path.join(dir, 'episodes');
  if (fs.existsSync(ed)) for (const d of fs.readdirSync(ed)) if (/^ep\d+$/.test(d) && fs.existsSync(path.join(ed, d, 'episode.json'))) nums.push(+d.slice(2));
  return Math.max(0, ...nums);
};
const STYLE_L = { 'tinh-huong': 'phim tình huống (cảnh story)', 'thong-tin': 'đồ hoạ thông tin', 'ket-hop': 'kết hợp tình huống + thông tin' };
const briefMd = (brief, characters) => `# Đề bài — ${brief.name}\n\n- Ý tưởng: ${brief.idea}\n- Số tập: ${brief.episodes}\n- Thời lượng mỗi tập: ${brief.duration} giây\n- Kiểu kể: ${STYLE_L[brief.style] ?? brief.style}\n- Bộ màu: ${brief.theme}\n- Khung hình: ${brief.format}\n- Bối cảnh ưu tiên: ${(brief.sets ?? []).join(', ') || 'tuỳ nội dung'}\n- Giọng điệu: ${brief.tone}\n- Nhân vật: ${brief.characterMode} — ${characters.map((c) => `${c.name} (${c.gender === 'nu' ? 'nữ' : 'nam'}, ${c.kind}${c.role ? `, ${c.role}` : ''})`).join('; ')}\n- Người dẫn chuyện: ${brief.narrator ?? '—'}\n- Khán giả: ${brief.audience}\n- Nền tảng: ${brief.platform}\n- Lời kêu gọi cuối tập: ${brief.cta}\n- Ghi chú: ${brief.notes}\n- Nguồn nội dung: ${mat.MODES[brief.sourceMode] ?? brief.sourceMode}${(brief.materials ?? []).length ? ` — ${brief.materials.map((m) => m.ref).join('; ')}` : ''}\n${(brief.batches ?? []).map((b) => `\n## Đợt thêm tập ${b.id}${b.numbers?.length ? ` (tập ${b.numbers.join(', ')})` : ''}\n- Số tập: ${b.count}\n- Nội dung: ${b.idea}\n- Nguồn nội dung: ${mat.MODES[b.sourceMode] ?? b.sourceMode}${b.materials?.length ? ` — ${b.materials.map((m) => m.ref).join('; ')}` : ''}\n`).join('')}\n_File này sinh từ trang web của xưởng; nguồn chính là brief.json._\n`;
// đợt thêm tập (brief.batches[]): số tập + nội dung + nguồn/tư liệu riêng; nhân vật và cấu hình dùng chung của series
const cleanBatch = (f, old = {}) => ({
  count: Math.max(1, Math.min(20, Math.floor(+f.count) || old.count || 1)),
  idea: String(f.idea ?? old.idea ?? '').trim().slice(0, 4000),
  sourceMode: mat.MODES[f.sourceMode] ? f.sourceMode : old.sourceMode ?? 'claude',
  materials: 'materials' in f ? mat.cleanMaterials(f.materials) : old.materials ?? [],
});
// phong cách series (v2): engine + look (mã phong cách); Xưởng phim: look = kiểu kể (tinh-huong / thong-tin / ket-hop).
// Khung hình phải nằm trong danh sách phong cách hỗ trợ (LumReels không có 1:1, 4:5). Thẻ MISA, nhạc LumReels, ghi chú hình chung.
const cleanLook = (f) => {
  const engine = engines.ENGINES.includes(f.engine) ? f.engine : 'remotion';
  let look = String(f.look ?? '').trim().slice(0, 80);
  if (engine === 'remotion') look = ['tinh-huong', 'thong-tin', 'ket-hop'].includes(look) ? look : ['tinh-huong', 'thong-tin', 'ket-hop'].includes(f.style) ? f.style : 'tinh-huong';
  const st = engines.findStyle(engine, look);
  return {
    engine, look, ...(engine === 'remotion' ? { style: look } : {}),
    ...(st && !st.aspects.includes(f.format) ? { format: st.aspects[0] } : {}),
    brandCard: ['outro', 'both', 'none'].includes(f.brandCard) ? f.brandCard : 'outro',
    // logo trên thẻ thương hiệu: 'misa' (mặc định) hoặc tên một logo đã tải lên series (assets/logo-*)
    brandLogo: /^logo-[^/\\]+$/.test(String(f.brandLogo ?? '')) && ASSET_EXT.test(f.brandLogo) ? String(f.brandLogo).slice(0, 120) : 'misa',
    lumMusic: engines.LUM_MUSIC[f.lumMusic] ? f.lumMusic : 'auto',
    visualNotes: String(f.visualNotes ?? '').trim().slice(0, 500),
    // video tự quay: nhạc mặc định cho mọi clip + tên riêng (AI sửa chữ máy nghe sai theo danh sách này)
    ...(engine === 'edit' ? { editMusic: tq.EDIT_MUSIC[f.editMusic] ? f.editMusic : 'theo-kieu', names: String(f.names ?? '').trim().slice(0, 300) } : {}),
  };
};
// Giọng theo phong cách (v2, chỉ phong cách LumReels / lemo): brief.voiceMode = "style" (mặc định — theo hồ sơ giọng của phong cách)
// | narrator (một người dẫn) | dialogue (hội thoại nhân vật) | none (không lời). Bible nhận chế độ đã chốt + giới tính / sắc thái / nhịp đọc.
const VOICE_CHOICES = ['style', 'narrator', 'dialogue', 'none'];
export const resolveVoice = (engine, look, choice, characters = []) => {
  const st = engine === 'remotion' ? null : engines.findStyle(engine, look);
  if (!st) return { voiceMode: undefined, voiceGender: undefined, voiceTone: undefined, voicePace: undefined };
  const sv = st.voice ?? { mode: 'narrator', gender: '', tone: '', pace: 'vua' };
  const mode = VOICE_CHOICES.includes(choice) && choice !== 'style' ? choice : sv.mode;
  const nar = mode === 'narrator' ? characters[0] : null;
  return { voiceMode: mode, voiceGender: nar?.gender ?? (mode === 'narrator' ? sv.gender || undefined : undefined), voiceTone: mode === sv.mode ? sv.tone || undefined : undefined, voicePace: mode === 'none' ? undefined : sv.pace };
};
const narratorChar = (gender) => cleanChar({ name: 'Người dẫn', role: 'người dẫn chuyện', gender: gender === 'nam' ? 'nam' : 'nu' });
const saveBrief = (slug, f, isNew) => {
  const dir = seriesDir(slug);
  fs.mkdirSync(path.join(dir, 'episodes'), { recursive: true });
  const oldBrief = readJSON(path.join(dir, 'brief.json'), {});
  const plan0 = readJSON(path.join(dir, 'plan.json'), { episodes: [] });
  // tập của đợt thêm tập luôn được tính vào tổng (sửa đề bài không làm mất tập đã thêm)
  const floor = Math.max(0, ...(plan0.episodes ?? []).filter((e) => e.batch).map((e) => +e.number || 0));
  const lk = cleanLook(f);
  const voiceChoice = lk.engine === 'remotion' ? undefined : VOICE_CHOICES.includes(f.voiceMode) ? f.voiceMode : 'style';
  const vm0 = resolveVoice(lk.engine, lk.look, voiceChoice).voiceMode;
  // không lời → không nhân vật; một người dẫn → đúng một giọng
  let mode = ['dong-nhat', 'moi-tap', 'khong'].includes(f.characterMode) ? f.characterMode : 'dong-nhat';
  if (vm0 === 'none') mode = 'khong';
  else if (vm0 === 'narrator') mode = 'dong-nhat';
  const seen = new Set();
  let characters = mode === 'khong' ? [] : (f.characters ?? []).slice(0, 8).map(cleanChar).map((c) => { let id = c.id; for (let k = 2; seen.has(id); k++) id = `${c.id}${k}`; seen.add(id); return { ...c, id }; });
  if (vm0 === 'narrator') characters = characters.length ? characters.slice(0, 1) : [narratorChar(engines.findStyle(lk.engine, lk.look)?.voice?.gender)];
  const voiceProfile = resolveVoice(lk.engine, lk.look, voiceChoice, characters);
  const narrator = characters.find((c) => c.id === f.narrator || c.name === f.narrator)?.id ?? characters.find((c) => !c.villain)?.id ?? null;
  const brief = {
    name: String(f.name).slice(0, 80), channel: String(f.channel ?? '').slice(0, 60), idea: String(f.idea ?? ''), audience: String(f.audience ?? ''), platform: String(f.platform ?? ''),
    episodes: Math.max(floor, Math.max(1, Math.min(30, +f.episodes || 5))), duration: Math.max(20, Math.min(300, +f.duration || 60)), format: FORMATS[f.format] ? f.format : '9:16',
    theme: PRESETS[f.theme] ? f.theme : 'misa-vang', style: ['tinh-huong', 'thong-tin', 'ket-hop'].includes(f.style) ? f.style : 'tinh-huong',
    sets: (f.sets ?? []).filter((s) => SETS[s]), tone: String(f.tone ?? ''), music: String(f.music ?? 'tension'),
    characterMode: mode, narrator, logo: f.logo === 'none' ? 'none' : 'misa', cta: String(f.cta ?? ''), notes: String(f.notes ?? ''),
    sourceMode: mat.MODES[f.sourceMode] ? f.sourceMode : 'claude', materials: mat.cleanMaterials(f.materials),
    ...lk, ...(voiceChoice ? { voiceMode: voiceChoice } : {}),
    driveAuto: !!f.driveAuto, driveFolder: String(f.driveFolder ?? '').replace(/[\\/]+/g, ' ').trim().slice(0, 80), updated: new Date().toISOString(),
    ...(oldBrief.batches?.length ? { batches: oldBrief.batches } : {}), ...(oldBrief.clonedFrom ? { clonedFrom: oldBrief.clonedFrom } : {}),
  };
  writeJSON(path.join(dir, 'brief.json'), brief);
  const old = readJSON(path.join(dir, 'bible.json'), {});
  writeJSON(path.join(dir, 'bible.json'), {
    ...old, name: brief.name, slug, channel: brief.channel, episodes: brief.episodes, format: brief.format, fps: old.fps ?? 30, engine: brief.engine, style: brief.engine === 'remotion' ? undefined : brief.look,
    brandCard: brief.brandCard, brandLogo: brief.brandLogo, lumMusic: brief.lumMusic, visualNotes: brief.visualNotes || undefined, ...voiceProfile,
    ...(brief.engine === 'edit' ? { editMusic: brief.editMusic, names: brief.names || undefined } : {}),
    theme: { ...(typeof old.theme === 'object' ? old.theme : {}), preset: brief.theme }, captions: old.captions ?? 'pill',
    // voice: giọng của người dẫn (đúng giới tính) — chỉ để hiển thị + dự phòng, lời đọc lấy giọng theo nhân vật
    voice: (narrator && castVoices(characters, old).voices[narrator]?.voice) || old.voice || 'Hải Đăng', narrator, characterMode: mode, characters,
    music: cleanMusic(f, old.music),
    watermark: 'watermark' in f ? cleanWatermark(f.watermark) : old.watermark ?? null, sfx: old.sfx ?? { auto: true, volume: 0.6 }, transition: old.transition ?? { type: 'slide', frames: 12 },
    chrome: old.chrome ?? { handle: false, progress: true, tag: true }, pronounce: old.pronounce ?? {},
  });
  if (isNew) writeJSON(path.join(dir, 'plan.json'), { brief: {}, episodes: [] });
  fs.writeFileSync(path.join(dir, 'brief.md'), briefMd(brief, characters));
  return brief;
};
// Nhân bản series: bản chép độc lập giữ nhân vật + mọi cấu hình (bible, phong cách, watermark, nhạc, mascot, cách đọc);
// đổi tên / chủ đề / số tập / thời lượng / khổ hình; KHÔNG chép kế hoạch, tập, phim, ghi chú. Tư liệu chỉ chép khi chọn.
const cloneSeries = (from, f) => {
  const sd = seriesDir(from);
  const bible = readJSON(path.join(sd, 'bible.json'), null), brief = readJSON(path.join(sd, 'brief.json'), {});
  if (!bible) throw Object.assign(new Error('không có series này'), { code: 404 });
  const name = String(f.name ?? '').trim().slice(0, 80), idea = String(f.idea ?? '').trim();
  if (!name || !idea) throw Object.assign(new Error('Cần tên series mới và chủ đề / ý tưởng.'), { code: 400 });
  let slug = slugify(name);
  for (let k = 2; fs.existsSync(seriesDir(slug)); k++) slug = `${slugify(name)}-${k}`;
  const dd = seriesDir(slug);
  const keepMat = !!f.copyMaterials;
  const format = FORMATS[f.format] ? f.format : brief.format ?? bible.format ?? '9:16';
  const nb = {
    ...brief, name, idea, audience: String(f.audience ?? brief.audience ?? ''), notes: String(f.notes ?? brief.notes ?? ''),
    episodes: Math.max(1, Math.min(30, +f.episodes || brief.episodes || 5)), duration: Math.max(20, Math.min(300, +f.duration || brief.duration || 60)), format,
    // không mang tư liệu → series mới tự tìm nội dung (chế độ "chỉ tư liệu" mà không có tư liệu thì không chạy được)
    sourceMode: keepMat ? brief.sourceMode ?? 'claude' : 'claude', materials: keepMat ? brief.materials ?? [] : [],
    driveAuto: false, driveFolder: '', clonedFrom: from, updated: new Date().toISOString(),
  };
  delete nb.batches;
  try {
    fs.mkdirSync(path.join(dd, 'episodes'), { recursive: true });
    for (const d of ['assets', 'nhac']) if (fs.existsSync(path.join(sd, d))) fs.cpSync(path.join(sd, d), path.join(dd, d), { recursive: true });
    for (const x of ['characters.png', 'characters-huong.png']) if (fs.existsSync(path.join(sd, x))) fs.copyFileSync(path.join(sd, x), path.join(dd, x));
    if (keepMat) mat.copyUploads(sd, dd);
    writeJSON(path.join(dd, 'brief.json'), nb);
    writeJSON(path.join(dd, 'bible.json'), { ...structuredClone(bible), name, slug, episodes: nb.episodes, format });
    writeJSON(path.join(dd, 'plan.json'), { brief: {}, episodes: [] });
    fs.writeFileSync(path.join(dd, 'brief.md'), briefMd(nb, bible.characters ?? []));
  } catch (e) { fs.rmSync(dd, { recursive: true, force: true }); throw e; }
  return slug;
};
// ───────── công việc chạy nền (mỗi lúc một việc)
let job = null;
let seq = 0;
const LABEL = { plan: 'Lập kế hoạch', 'plan-add': 'Lập kế hoạch tập thêm', script: 'Viết kịch bản + storyboard', fix: 'Sửa theo góp ý', render: 'Dựng phim', voicefix: 'Chỉ sửa giọng', music: 'Đổi nhạc nền', characters: 'Vẽ bảng nhân vật', upload: 'Đẩy lên Google Drive', storyboard: 'Vẽ lại storyboard', 'try-lemo': 'Xem thử phong cách lemo', 'my-style': 'Viết phong cách của tôi', revise: 'Sửa video bằng lời', update: 'Cập nhật Xưởng phim' };
const logLine = (j, s) => {
  for (const part of String(s).split(/\r?\n|\r/)) {
    const t = part.replace(/\s+$/, '');
    if (!t) continue;
    const prog = /^\s*(render|ảnh) \d/.test(t);
    if (prog && j.log.length && /^\s*(render|ảnh) \d/.test(j.log[j.log.length - 1])) j.log[j.log.length - 1] = t;
    else j.log.push(t);
  }
  if (j.log.length > 1500) j.log.splice(0, j.log.length - 1500);
};
const finish = (j, code) => {
  j.status = j.status === 'stopping' ? 'stopped' : code === 0 && !j.failed ? 'done' : 'error';
  j.ended = Date.now();
  logLine(j, j.status === 'done' ? '✓ Xong.' : j.status === 'stopped' ? '■ Đã dừng.' : `✗ Lỗi (mã ${code}).`);
  if (j.queued) queue.done({ slug: j.slug, episode: j.episode, action: j.action === 'script' ? 'script' : 'render' }, j.status);
  // bấm Dừng = dừng tập đang dựng và TẠM DỪNG hàng đợi (không tự nhảy sang tập sau); tập lỗi thì vẫn dựng tiếp tập sau
  if (j.status === 'stopped' && queue.size) queue.pause();
  // báo lên Telegram (nếu đã liên kết)
  const title = j.slug ? (j.episode ? queueTitle({ slug: j.slug, episode: j.episode }) : readJSON(path.join(seriesDir(j.slug), 'bible.json'), {}).name ?? j.slug) : '';
  try { tg.jobFinished({ job: jobView(j), title, queueLeft: queue.paused ? 0 : queue.size, queueEnded: !!j.queued && !queue.size, log: j.log }); } catch { /* không để lỗi gửi tin làm hỏng việc */ }
  if (j.status === 'done' && ['render', 'voicefix'].includes(j.action) && j.episode) autoPost(j.slug, j.episode, title);
  setImmediate(pump);
};
// việc AI (kế hoạch / kịch bản / sửa) của một series — dùng cho nút trên trang, bot Telegram (qua API) và hàng đợi (viết kịch bản lần lượt)
const httpErr = (code, message) => Object.assign(new Error(message), { code });
// phong cách hình của series → .studio/phong-cach.md cho giai đoạn kế hoạch / kịch bản đọc trước khi viết.
// LumReels: chép nguyên bản mô tả của mẫu (MIT) — mục 3 "Ô nội dung", mục 10 "dài hơn 8 giây" quyết định cách chia nhịp.
// lemo: chỉ trỏ tới STYLE.md trên máy (tài liệu CC BY-NC — không chép vào xưởng) + --add-dir thư viện.
function styleNote(slug) {
  const dir = seriesDir(slug), f = path.join(dir, '.studio', 'phong-cach.md');
  const bible = readJSON(path.join(dir, 'bible.json'), {});
  const engine = engines.engineOf(bible), id = engines.styleOf(bible), st = engine === 'remotion' ? null : engines.findStyle(engine, id);
  if (!st) { fs.rmSync(f, { force: true }); return { note: '', dirs: [] }; }
  fs.mkdirSync(path.dirname(f), { recursive: true });
  const sv = engines.seriesVoice(bible);
  const nar = (bible.characters ?? []).find((c) => c.id === bible.narrator) ?? bible.characters?.[0];
  const VOICE_RULE = {
    narrator: `**Một người dẫn**${nar ? ` — ${nar.name} (${nar.gender === 'nu' ? 'nữ' : 'nam'})` : ''}${sv.tone ? `, giọng ${sv.tone}` : ''}, ${engines.VOICE_PACE[sv.pace] ?? 'nhịp vừa'}. Mọi câu do người dẫn đọc: KHÔNG ghi \`speaker\`, không hội thoại, không thêm nhân vật nói. Viết lời đúng sắc thái đó (vd giọng cho trẻ em: câu ngắn, từ dễ, vui). Không áp luật "mỗi tập nam + nữ" của phim tình huống.`,
    dialogue: `**Hội thoại nhân vật** — các nhân vật trong \`bible.characters\` nói với nhau (\`speaker\` từng câu), giọng đúng giới tính.${sv.tone ? ` Sắc thái: ${sv.tone}.` : ''}`,
    none: '**Không lời** — đúng thiết kế của phong cách. KHÔNG viết `lines`; mỗi nhịp có `hold` (số giây, 2–6 s) + `props.visual` (hình) + `props.text` (chữ tiếng Việt hiện trên hình, ngắn, đọc kịp trong nhịp). Thông điệp phải hiểu được chỉ bằng hình + chữ. Không phụ đề, không giọng VieNeu.',
  };
  const head = `# Phong cách hình của series: ${st.name} (${engine} \`${st.id}\`)\n\n${st.blurb}\n\n${bible.visualNotes ? `Ghi chú hình chung của series: ${bible.visualNotes}\n\n` : ''}## Giọng của series (bắt buộc theo)\n\n${VOICE_RULE[sv.mode] ?? VOICE_RULE.dialogue}\n\nPhong cách thiết kế giọng: ${st.voiceText || '—'}${sv.mode !== st.voice?.mode ? ' — người dùng đã chọn cách khác, làm theo chế độ ở trên.' : ''}\n\n`;
  if (engine === 'lumreels') {
    fs.writeFileSync(f, `${head}Kịch bản phải hợp mẫu này: mỗi nhịp (\`props.visual\`) điền đúng các "Ô nội dung" (mục 3) và chia cảnh theo mục 10 bên dưới; nội dung thuộc "Không hợp" (mục 2) thì chọn cách kể khác hoặc báo trong ghi chú.\n\n---\n\n${engines.lumGuidance(st.id) || '(không đọc được bản mô tả của mẫu)'}\n`);
    return { note: ` Phong cách hình: đọc series/${slug}/.studio/phong-cach.md (bản mô tả mẫu LumReels ${st.id}) trước khi viết.`, dirs: [] };
  }
  const styleMd = path.join(engines.lemoStyleDir(st.id), 'STYLE.md');
  fs.writeFileSync(f, `${head}Bản mô tả đầy đủ (đọc trên máy, không chép): \`${styleMd}\`${st.basedOn ? ` — dựa trên \`${path.join(engines.LEMO_LIB, 'styles', st.basedOn, 'STYLE.md')}\`` : ''}.\n`);
  return { note: ` Phong cách hình: đọc series/${slug}/.studio/phong-cach.md và STYLE.md nó trỏ tới trước khi viết.`, dirs: [engines.LEMO_LIB, engines.MY_STYLES].filter((d) => fs.existsSync(d)) };
}
function startAiJob(slug, action, n, fb = '', { batchId = null, queued = false } = {}) {
  const dir = seriesDir(slug);
  const pk = ai.pick(action === 'plan-add' ? 'plan' : action);
  if (!pk.bin) throw httpErr(400, pk.engine === 'codex' ? 'Máy chưa có lệnh `codex` — cài Codex (npm i -g @openai/codex, rồi codex login) hoặc đổi sang Claude ở Thiết lập.' : 'Máy chưa có lệnh `claude` — dán câu lệnh thay thế vào Claude Code, hoặc đổi sang Codex ở Thiết lập.');
  if (action === 'fix' && !fb) throw httpErr(400, 'Cần ghi góp ý.');
  fs.mkdirSync(path.join(dir, '.studio'), { recursive: true });
  const fbFile = path.join(dir, '.studio/gop-y.md');
  if (fb) fs.writeFileSync(fbFile, `# Góp ý (${action}${n ? ` · tập ${n}` : ''}) — ${new Date().toLocaleString('vi-VN')}\n\n${fb}\n`); else fs.rmSync(fbFile, { force: true });
  const brief = readJSON(path.join(dir, 'brief.json'), {});
  const plan = readJSON(path.join(dir, 'plan.json'), { brief: {}, episodes: [] });
  // đợt thêm tập: plan-add lập kế hoạch các tập mới; script/fix một tập thuộc đợt → nguồn + tư liệu của đợt đó
  let batch = null, nums = null, extra = '';
  if (action === 'plan-add') {
    batch = (brief.batches ?? []).find((x) => x.id === batchId);
    if (!batch) throw httpErr(400, 'Không thấy đợt thêm tập.');
    const mine = plan.episodes.filter((e) => e.batch === batch.id);
    const locked = (e) => (e.status ?? 'de-xuat') !== 'de-xuat' || fs.existsSync(path.join(dir, 'episodes', e.id ?? epId(e.number), 'episode.json'));
    const redo = mine.filter((e) => !locked(e)).map((e) => +e.number).sort((x, y) => x - y);
    const need = batch.count - (mine.length - redo.length);
    if (need <= 0) throw httpErr(400, 'Các tập của đợt này đã duyệt hết — muốn thêm nữa hãy tạo đợt mới.');
    // lập lại đợt → dùng lại số của tập chưa duyệt trong đợt; thiếu thì nối tiếp sau tập cuối của series
    nums = redo.slice(0, need);
    for (let x = planMax(dir, { episodes: plan.episodes.filter((e) => !redo.includes(+e.number)) }) + 1; nums.length < need; x++) if (!nums.includes(x)) nums.push(x);
    if (Math.max(...nums) > 99) throw httpErr(400, 'Series tối đa 99 tập.');
    extra = ` Đợt: ${batch.id} — lập kế hoạch ${nums.length} tập thêm, số tập: ${nums.join(', ')}.`;
  } else if (n) {
    const pe = plan.episodes.find((e) => +e.number === n);
    batch = pe?.batch ? (brief.batches ?? []).find((x) => x.id === pe.batch) ?? null : null;
    if (batch) extra = ` Tập này thuộc đợt thêm tập "${batch.id}" (brief.json → batches): nội dung và nguồn theo đợt đó.`;
  }
  const look = styleNote(slug);
  if (look.note) extra += look.note;
  const src = batch ? { ...brief, sourceMode: batch.sourceMode, materials: batch.materials } : brief, sub = batch?.id ?? '';
  const snapshot = action === 'plan-add' ? structuredClone(plan) : null;
  // plan: máy chủ tự sinh plan.html (AI có thể bị chặn lệnh ghép "cd … && pnpm series plan")
  const seal = snapshot ? sealBatch(slug, batch.id, nums, snapshot)
    : action === 'plan' ? async (j) => {
      if (!fs.existsSync(path.join(dir, 'plan.json'))) return;
      try { await runChild(j, process.execPath, ['tools/series.mjs', 'plan', slug]); } catch (e) { logLine(j, `! Chưa sinh được plan.html: ${e.message}`); }
    } : null;
  // chế độ có tư liệu → gom + đọc tư liệu trước, rồi mới gọi AI
  const before = mat.needsMaterials(src) ? async (j) => { logLine(j, `— Chuẩn bị tư liệu${sub ? ' của đợt thêm tập' : ''} —`); return mat.prepare(dir, src, { log: (x) => logLine(j, x), run: (c, a) => runChild(j, c, a), signal: j.abort.signal }, sub); } : null;
  const who = `${pk.engine === 'codex' ? 'Codex' : 'Claude'}${pk.model ? ` ${pk.model}` : ''}${pk.effort ? ` · ${pk.effort}` : ''}`;
  const up = action === 'fix' ? autoUpload(slug, n) : null;
  let j;
  if (pk.engine === 'codex') {
    const hadMp4 = n ? fs.existsSync(path.join(dir, 'episodes', epId(n), 'out', `${epId(n)}.mp4`)) : false;
    const args = (prepared) => ai.codexArgs(promptFor(action, slug, n, !!fb, extra + mat.promptPart(slug, src, prepared, sub)) + ai.CODEX_NOTE, ROOT, { sourceMode: src.sourceMode, model: pk.model, effort: pk.effort });
    const follow = action === 'plan' || action === 'plan-add' ? seal : codexFollowUp(slug, n, action, pk, src.sourceMode, hadMp4);
    j = startJob({ action, slug, episode: n, queued }, pk.bin, args, { codex: true, who, before, after: follow || up ? async (jj) => { if (follow) await follow(jj); if (up && jj.status === 'running') await up(jj); } : null });
  } else {
    const args = (prepared) => claudeArgs(promptFor(action, slug, n, !!fb, extra + mat.promptPart(slug, src, prepared, sub)), { sourceMode: src.sourceMode, addDirs: [...(prepared?.localDirs ?? []), ...look.dirs], model: pk.model, effort: pk.effort });
    j = startJob({ action, slug, episode: n, queued }, pk.bin, args, { claude: true, who, before, after: seal ?? up });
  }

  return j;
}
// ───────── bài đăng mạng xã hội (post.mjs): dựng xong một tập → AI viết bài ngắn + dài (song song với việc kế, không chiếm hàng)
const writePost = (slug, n) => posts.generate(seriesDir(slug), n, ai.pick('post'), childEnv(true), (s) => console.log(s));
const autoPost = (slug, n, title) => {
  try { if (!posts.needs(seriesDir(slug), n)) return; } catch { return; }
  writePost(slug, n).then(
    (p) => { try { tg.postReady({ slug, episode: n, title, post: p }); } catch {} },
    (e) => { console.error(`bài đăng tập ${n}: ${e.message}`); try { tg.postFailed({ slug, episode: n, title, error: e.message }); } catch {} });
};

// ───────── hàng đợi dựng phim (tools/web/queue.mjs): bấm dựng khi máy đang bận → xếp hàng; xong việc này tự dựng tập kế
const queue = createQueue(path.join(output.CONF_DIR, 'queue.json'));
// Xem thử phong cách lemo: Claude dựng MỘT cảnh ~8 giây theo STYLE.md với câu nội dung của người dùng → thu-lemo/<id>/clip.mp4
const LEMO_TRY_DIR = path.join(ROOT, 'thu-lemo');
const tryRuns = createTry(output.CONF_DIR, { dir: LEMO_TRY_DIR, busy: (id) => !!job && job.tryId === id && ['running', 'stopping'].includes(job.status) });
function startLemoTry(b) {
  const st = engines.findStyle('lemo', String(b.style ?? ''));
  if (!st) throw httpErr(400, 'Không có phong cách lemo này.');
  if (st.needsImages) throw httpErr(400, 'Phong cách này cần AI tạo ảnh — xưởng không dùng.');
  const content = String(b.content ?? '').trim();
  if (content.length < 10) throw httpErr(400, 'Gõ một câu nội dung để thử (ít nhất 10 ký tự).');
  if (content.length > 600) throw httpErr(400, 'Nội dung thử tối đa 600 ký tự.');
  if (busyNow()) throw httpErr(409, `Đang chạy: ${job.label}. Chờ xong hoặc bấm Dừng.`);
  const pk = ai.pick('script', 'claude');
  if (!pk.bin) throw httpErr(400, 'Xem thử phong cách lemo cần Claude Code (lệnh `claude`).');
  const aspect = b.aspect === '16:9' ? '16:9' : '9:16', seconds = 8;
  const [W, H] = aspect === '16:9' ? [1920, 1080] : [1080, 1920];
  const id = `lemo-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const dir = path.join(LEMO_TRY_DIR, id);
  fs.mkdirSync(path.join(dir, 'film'), { recursive: true });
  const styleMd = path.join(engines.lemoStyleDir(st.id), 'STYLE.md');
  const based = st.basedOn ? path.join(engines.LEMO_LIB, 'styles', st.basedOn, 'STYLE.md') : null;
  const abs = (p) => p.split(path.sep).join('/');
  fs.writeFileSync(path.join(dir, 'BRIEF.md'), [
    '# Xem thử phong cách lemo — MỘT cảnh', '',
    `- Phong cách: ${st.name} (\`${st.id}\`) — đọc \`${abs(styleMd)}\`${based ? ` và phong cách gốc \`${abs(based)}\`` : ''}`,
    `- Nội dung (một câu của người dùng): ${content}`,
    `- Khung: ${W}×${H} (${aspect}), 30 fps, dài đúng ${seconds} giây`,
    `- Thư mục làm việc: \`${abs(path.join(dir, 'film'))}\` · xuất: \`${abs(path.join(dir, 'clip.mp4'))}\` (H.264, yuv420p)`, '',
    '## Làm gì',
    '1. Đây là bản XEM THỬ để người dùng quyết định có chọn phong cách này không: dựng MỘT cảnh duy nhất thể hiện đúng chất của STYLE.md (màu, chất liệu, chữ, chuyển động) với nội dung trên. Không làm cả phim, không viết TREATMENT dài.',
    '2. Chế độ không ai trả lời: bỏ mọi bước hỏi người dùng. Chữ trên hình tiếng Việt, ngắn. Không tạo ảnh bằng AI. Không giọng đọc, không phụ đề. Nhạc / tiếng động theo phong cách nếu công cụ có sẵn, không có thì để im lặng.',
    `3. Đọc \`${abs(path.join(engines.LEMO_LIB, 'AGENTS.md'))}\` (phần Style and story, Workflow), \`core/README.md\` và STYLE.md; dựng bằng công cụ \`core/\` (đường dẫn tuyệt đối).`,
    '4. Cố xong trong khoảng 5–10 phút: ưu tiên ra được clip đạt chất phong cách hơn là chi tiết.',
    `5. ${aspect === '9:16' ? 'Khung DỌC 9:16: nếu STYLE.md thiết kế cho khung ngang thì bố trí lại cho dọc. ' : ''}Viết 2–4 câu tiếng Việt vào \`${abs(path.join(dir, 'nhan-xet.md'))}\`: phong cách này lên khung ${aspect} có đẹp không (\`Hợp\` / \`Tạm được\` / \`Không hợp\` ở đầu dòng đầu), cần chú ý gì khi làm phim thật.`,
    '6. Tự kiểm: trích 2 khung xem đúng phong cách, chữ không tràn khung. Không sửa thư viện lemo-opuscar. Không để tiến trình nền chạy sau khi xong.', '',
  ].join('\n'));
  const args = claudeArgs(`Xem thử phong cách lemo (chế độ không ai trả lời — không hỏi lại, không Artifact/SendUserFile/commit). Đọc ${abs(path.relative(ROOT, path.join(dir, 'BRIEF.md')))} và làm đúng.`,
    { addDirs: [engines.LEMO_LIB, engines.MY_STYLES].filter((d) => fs.existsSync(d)), model: pk.model, effort: pk.effort, extraTools: engines.LEMO_TOOLS() });
  const run = { id: id.slice(5), at: Date.now(), content, aspect, seconds, jobs: [{ id, kind: 'lemo', style: st.id, status: 'rendering' }] };
  tryRuns.addLemo(run);
  const j = startJob({ action: 'try-lemo', slug: null, episode: null }, pk.bin, args, {
    claude: true, who: `Claude${pk.model ? ` ${pk.model}` : ''} · lemo-opuscar`,
    after: async (jj) => {
      const clip = path.join(dir, 'clip.mp4');
      if (!fs.existsSync(clip)) throw new Error('AI chưa xuất được clip.mp4.');
      jj.summary = `Đã dựng xong cảnh xem thử phong cách ${st.name}.`;
    },
  });
  j.tryId = id;
  return run;
}
// Phong cách của tôi (tools/web/my-styles.mjs): Claude viết STYLE.md + CHANGES.md + ảnh mẫu theo yêu cầu trong form, hoặc sửa theo góp ý
function startMyStyle(slug, note) {
  const nt = String(note ?? '').trim();
  if (nt.length > 2000) throw httpErr(400, 'Góp ý tối đa 2000 ký tự.');
  if (busyNow()) throw httpErr(409, `Đang chạy: ${job.label}. Chờ xong hoặc bấm Dừng.`);
  const pk = ai.pick('script', 'claude');
  if (!pk.bin) throw httpErr(400, 'Viết phong cách cần Claude Code (lệnh `claude`).');
  if (!fs.existsSync(engines.LEMO_LIB)) throw httpErr(400, `Chưa có thư viện lemo-opuscar ở ${engines.LEMO_LIB}.`);
  const b = my.brief(slug, nt);
  const name = my.info(slug).name || slug;
  const args = claudeArgs(`Phong cách của tôi (chế độ không ai trả lời — không hỏi lại, không Artifact/SendUserFile/commit). Đọc ${b.file.split(path.sep).join('/')} và làm đúng.`,
    { addDirs: [engines.LEMO_LIB, engines.MY_STYLES], model: pk.model, effort: pk.effort, extraTools: engines.LEMO_TOOLS() });
  const base = my.info(slug).request?.base;
  const j = startJob({ action: 'my-style', slug: null, episode: null }, pk.bin, args, {
    claude: true,
    // mã dựng gốc (styles/<gốc>/demo) không có sẵn trong bản clone rút gọn của lemo → lấy về trước để AI dựng ảnh mẫu bằng chính mã đó
    before: async (jj) => { if (base) { const r = await engines.ensureLemoDemo(base); logLine(jj, r.ok ? `— Mã dựng của phong cách gốc: ${r.msg}` : `! Không lấy được mã dựng của phong cách gốc (${r.msg}) — AI tự viết mã vẽ.`); } }, who: `Claude${pk.model ? ` ${pk.model}` : ''} · lemo-opuscar`,
    after: async (jj) => {
      const miss = my.checkResult(slug);
      if (miss.length) throw new Error(`AI chưa làm xong: thiếu ${miss.join(', ')}.`);
      jj.summary = b.finish ? `Đã dựng ảnh mẫu cho phong cách "${name}".` : b.fix ? `Đã sửa phong cách "${name}" theo góp ý.` : `Đã viết xong phong cách "${name}" — xem ảnh mẫu trong thư viện (Của tôi).`;
    },
  });
  j.myStyle = slug;
  return jobView(j);
}
const queueTitle = (i) => {
  const ep = readJSON(path.join(seriesDir(i.slug), 'episodes', epId(i.episode), 'episode.json'), null);
  const pe = ep ? null : readJSON(path.join(seriesDir(i.slug), 'plan.json'), { episodes: [] }).episodes?.find((e) => +e.number === i.episode);
  return `${i.action === 'script' ? 'Viết kịch bản · ' : ''}${readJSON(path.join(seriesDir(i.slug), 'bible.json'), {}).name ?? i.slug} · Tập ${i.episode}${(ep?.title || pe?.title) ? `: ${ep?.title || pe.title}` : ''}`;
};
// duyệt kịch bản: plan.json episodes[].scriptOk = mtime của episode.json lúc duyệt (kịch bản sửa sau đó → hết duyệt)
const approveScripts = (slug, nums, ok = true) => {
  const f = path.join(seriesDir(slug), 'plan.json'), plan = readJSON(f, { episodes: [] });
  let changed = false;
  for (const n of nums) {
    const pe = plan.episodes.find((e) => +e.number === n);
    const ej = path.join(seriesDir(slug), 'episodes', epId(n), 'episode.json');
    if (!pe || !fs.existsSync(ej)) continue; // tập làm tay ngoài kế hoạch: không lưu được duyệt
    if (ok) { pe.scriptOk = Math.round(fs.statSync(ej).mtimeMs); if ((pe.status ?? 'de-xuat') === 'de-xuat') pe.status = 'duyet'; } else delete pe.scriptOk;
    changed = true;
  }
  if (changed) writeJSON(f, plan);
};
const hasScript = (slug, n) => (readJSON(path.join(seriesDir(slug), 'episodes', epId(n), 'episode.json'), null)?.scenes?.length ?? 0) > 0;
const busyNow = () => job?.status === 'running' || job?.status === 'stopping';
// bản đang CHẠY (đọc lúc mở máy chủ) — package.json có thể đã bị thay khi đang cập nhật; /api/health phải báo bản đang chạy
const VERSION = updater.currentVersion();
// ───── cập nhật: một việc như các việc khác (hiện nhật ký trên trang); chỉ khi không có việc chạy và hàng đợi trống
const idleForUpdate = () => !busyNow() && queue.size === 0;
const startUpdate = () => {
  if (!idleForUpdate()) throw Object.assign(new Error('Đang có việc chạy hoặc còn tập trong hàng đợi — đợi xong rồi cập nhật.'), { code: 409 });
  return startTask({ action: 'update' }, async (j) => {
    const r = await updater.apply({ log: (t) => logLine(j, t), signal: j.abort.signal, idle: () => queue.size === 0 });
    j.summary = `Đang chuyển sang bản ${r.to} — Xưởng phim tự mở lại sau 10–30 giây, rồi tải lại trang.`;
  });
};
// tự kiểm tra 20 giây sau khi mở rồi 6 giờ một lần (nếu bật); có bản mới: báo Telegram một lần, hoặc tự cài khi xưởng rảnh 10 phút (nếu bật)
let updNotified = '', updAsked = 0;
const updateTick = async () => {
  const st = updater.settings();
  if (!st.auto || updater.mode() !== 'release') return;
  // hỏi GitHub 6 giờ một lần; giữa các lần chỉ xem lại kết quả cũ (để tự cài khi xưởng vừa rảnh)
  const ask = Date.now() - updAsked > 6 * 3600e3;
  if (ask) updAsked = Date.now();
  const s = ask ? await updater.check({ fresh: true }).catch(() => null) : updater.status();
  if (!s?.available) return;
  const quiet = idleForUpdate() && (!job?.ended || Date.now() - job.ended > 10 * 60e3);
  // bản này đã cài hỏng (tự trả lại bản cũ) → không tự cài lại vòng lặp; người dùng vẫn bấm tay được
  const failedBefore = s.last && !s.last.ok && s.last.to === s.latest;
  if (st.autoApply && s.canApply && quiet && !failedBefore) { try { startUpdate(); return; } catch { /* lần sau */ } }
  if (updNotified !== s.latest) { updNotified = s.latest; tg.send(`Xưởng phim có bản mới ${s.latest} (đang dùng ${s.current}).${s.canApply ? (st.autoApply ? ' Sẽ tự cài khi xưởng rảnh.' : ' Vào Thiết lập › Cập nhật để cài.') : ` ${s.reason ?? ''}`}`).catch(() => {}); }
};
// Nghe thử một câu (trang Từ điển): VieNeu đọc lời đã chuẩn hoá theo từ điển đang soạn → ~/.config/xuong-phim-v2/nghe-thu/<băm>/l.wav.
// Mỗi lúc một câu, không chạy khi đang có việc (VieNeu dùng chung CPU/GPU với lần dựng).
const LISTEN_DIR = path.join(output.CONF_DIR, 'nghe-thu');
let listening = false;
const listenLine = async ({ text, entries, voice }) => {
  const { say } = dict.preview(text, entries ?? dict.entries());
  if (!say) throw Object.assign(new Error('Nhập câu cần nghe thử.'), { code: 400 });
  const v = typeof voice === 'string' && VIENEU[voice] ? voice : undefined;
  const key = crypto.createHash('sha1').update(`${say}|${v ?? ''}`).digest('hex').slice(0, 16);
  const dir = path.join(LISTEN_DIR, key), wav = path.join(dir, 'l.wav');
  const out = { say, url: `/api/dictionary/audio/${key}.wav` };
  if (fs.existsSync(wav)) return out;
  if (busyNow()) throw Object.assign(new Error('Đang có việc chạy — nghe thử sau khi việc xong.'), { code: 409 });
  if (listening) throw Object.assign(new Error('Đang đọc câu trước, đợi vài giây.'), { code: 409 });
  const tts = ttsVi();
  if (!tts) throw Object.assign(new Error('Máy chưa có bộ đọc giọng VieNeu (tts-vi).'), { code: 503 });
  listening = true;
  try {
    // dọn bớt: giữ 40 câu gần nhất
    try { const old = fs.readdirSync(LISTEN_DIR).map((n) => ({ n, t: fs.statSync(path.join(LISTEN_DIR, n)).mtimeMs })).sort((a, b) => b.t - a.t).slice(40); for (const o of old) fs.rmSync(path.join(LISTEN_DIR, o.n), { recursive: true, force: true }); } catch {}
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'lines.json'), JSON.stringify([{ id: 'l', text: say, ...(v ? { voice: v } : {}), gemini_voice: 'Kore' }]));
    const code = await new Promise((ok) => {
      const ch = spawn(tts.cmd, [...tts.pre, '--lines', path.join(dir, 'lines.json'), '-d', dir], { stdio: 'ignore', windowsHide: true });
      const t = setTimeout(() => ch.kill(), 240000);
      ch.on('error', () => { clearTimeout(t); ok(-1); });
      ch.on('exit', (c) => { clearTimeout(t); ok(c); });
    });
    if (code !== 0 || !fs.existsSync(wav)) { fs.rmSync(dir, { recursive: true, force: true }); throw new Error('VieNeu không đọc được câu này (xem Thiết lập › Kiểm tra máy).'); }
    return out;
  } finally { listening = false; }
};
const renderDir = (slug, n) => path.join('series', slug, 'episodes', epId(n));
const engineOfEp = (slug, n) => engines.engineOf(readJSON(path.join(seriesDir(slug), 'bible.json'), {}), readJSON(path.join(ROOT, renderDir(slug, n), 'episode.json'), {}));
const startRender = (slug, n, queued = false) => {
  if (engineOfEp(slug, n) === 'lemo') return startLemoRender(slug, n, queued);
  return startJob({ action: 'render', slug, episode: n, queued }, process.execPath, ['tools/ep.mjs', renderDir(slug, n), 'all'], { after: autoUpload(slug, n) });
};
// lemo-opuscar: máy chủ chuẩn bị giọng + mốc (prep) → Claude đạo diễn hình theo STYLE.md (giai đoạn "lemo") → máy chủ ghép giọng + phụ đề (render)
// Codex không mở được Chrome trong hộp cát → phần hình lemo luôn do Claude Code làm.
function startLemoRender(slug, n, queued = false) {
  const pk = ai.pick('script', 'claude');
  if (!pk.bin) throw httpErr(400, 'Phong cách lemo-opuscar cần Claude Code (lệnh `claude`) để dựng hình.');
  const ed = renderDir(slug, n);
  const who = `Claude${pk.model ? ` ${pk.model}` : ''} · lemo-opuscar`;
  const prompt = promptFor(`lemo ${n}`, slug, n, false, ` Đọc ${ed.split(path.sep).join('/')}/build/lemo/BRIEF.md và làm đúng mục "Giai đoạn lemo" của skill.`);
  const args = claudeArgs(prompt, { addDirs: [engines.LEMO_LIB, engines.MY_STYLES].filter((d) => fs.existsSync(d)), model: pk.model, effort: pk.effort, extraTools: engines.LEMO_TOOLS() });
  return startJob({ action: 'render', slug, episode: n, queued }, pk.bin, args, {
    claude: true, who,
    before: async (j) => { logLine(j, '— Chuẩn bị: giọng VieNeu + mốc thời gian —'); await runChild(j, process.execPath, ['tools/ep.mjs', ed, 'prep']); return null; },
    after: async (j) => { logLine(j, '— Ghép hình lemo + giọng + phụ đề —'); await runChild(j, process.execPath, ['tools/ep.mjs', ed, 'render']); if (j.status === 'running') await autoUpload(slug, n)(j); },
  });
}
function pump() {
  if (busyNow()) return;
  for (let it = queue.take(); it; it = queue.take()) {
    if (!SLUG.test(it.slug) || !fs.existsSync(path.join(seriesDir(it.slug), 'bible.json'))) { queue.done(it, 'skipped'); continue; }
    if (it.action === 'script') {
      // viết kịch bản lần lượt: tập đã có kịch bản (viết tay / đã viết) thì bỏ qua
      if (hasScript(it.slug, it.episode)) { queue.done(it, 'skipped'); continue; }
      try { return void startAiJob(it.slug, 'script', it.episode, '', { queued: true }); }
      catch (e) { console.error(`hàng đợi: không viết được kịch bản tập ${it.episode}: ${e.message}`); queue.done(it, 'error'); continue; }
    }
    if (fs.existsSync(path.join(ROOT, renderDir(it.slug, it.episode), 'episode.json'))) return void startRender(it.slug, it.episode, true);
    queue.done(it, 'skipped'); // tập đã bị xoá / chưa có kịch bản
  }
}
const pipeLines = (stream, onLine) => {
  let buf = '';
  stream.setEncoding('utf8');
  stream.on('data', (c) => { buf += c; const parts = buf.split(/\r\n|\n|\r/); buf = parts.pop(); parts.forEach(onLine); });
  stream.on('end', () => buf && onLine(buf));
};
// Một "việc" = chuỗi bước chạy trong máy chủ; mỗi bước có thể mở tiến trình con (runChild). Mỗi lúc chỉ một việc.
const startTask = (meta, fn, intro) => {
  const j = (job = { id: ++seq, ...meta, label: LABEL[meta.action] ?? meta.action, status: 'running', log: [], started: Date.now(), ended: 0, child: null, abort: new AbortController(), summary: '', hint: '', failed: false });
  logLine(j, intro ?? `▶ ${j.label}${meta.episode ? ` · tập ${meta.episode}` : ''}…`);
  fn(j).then(() => finish(j, 0), (e) => {
    if (j.status !== 'stopping' && e.message) { logLine(j, `✗ ${e.message}`); if (e instanceof drive.DriveError) j.hint = e.message; }
    finish(j, e.exitCode ?? 1);
  });
  return j;
};
const childEnv = (claude) => {
  const env = { ...process.env, FORCE_COLOR: '0' };
  // trang được mở từ trong một phiên Claude (vd ứng dụng desktop) → bỏ biến của phiên đó để `claude -p` dùng đăng nhập riêng của máy
  if (claude && (env.CLAUDECODE || env.CLAUDE_CODE_ENTRYPOINT)) for (const k of Object.keys(env)) if ((/^CLAUDE/.test(k) && k !== 'CLAUDE_CONFIG_DIR' && k !== 'CLAUDE_CODE_OAUTH_TOKEN') || k === 'ANTHROPIC_BASE_URL') delete env[k];
  return env;
};
// chạy một tiến trình con trong việc j, đẩy log lên trang; xong mã 0 → resolve, còn lại → reject
const runChild = (j, cmd, args, { claude = false, codex = false } = {}) => new Promise((ok, no) => {
  if (j.status !== 'running') return no(new Error(''));
  const child = (j.child = spawnBin(cmd, args, { cwd: ROOT, env: childEnv(claude || codex), stdio: ['ignore', 'pipe', 'pipe'] }));
  if (codex)
    pipeLines(child.stdout, (line) => {
      let m;
      try { m = JSON.parse(line); } catch { return line.trim() && logLine(j, line); }
      const r = ai.codexLine(m, ROOT);
      if (!r) return;
      if (r.text) logLine(j, r.text);
      if (r.message) j.summary = r.message;
      if (r.failed) {
        j.failed = true;
        if (/auth|log ?in|401|unauthori/i.test(r.failed)) j.hint = 'Lệnh codex trên máy này chưa đăng nhập. Mở Terminal, chạy "codex login", đăng nhập rồi bấm lại nút — hoặc đổi sang Claude ở trang Thiết lập.';
        else if (/model/i.test(r.failed)) j.hint = 'Model Codex đang chọn không dùng được với tài khoản / phiên bản Codex này. Vào Thiết lập → AI, bấm "Cập nhật danh sách" rồi chọn model khác.';
      }
    });
  else if (claude)
    pipeLines(child.stdout, (line) => {
      let m;
      try { m = JSON.parse(line); } catch { return logLine(j, line); }
      if (m.type === 'assistant')
        for (const c of m.message?.content ?? []) {
          if (c.type === 'text' && c.text.trim()) logLine(j, c.text.trim());
          if (c.type === 'tool_use') {
            const i = c.input ?? {};
            const d = c.name === 'Bash' ? i.command : i.file_path ?? i.path ?? i.pattern ?? i.skill ?? i.query ?? i.url ?? '';
            logLine(j, `  ▸ ${c.name}${d ? `: ${String(d).replace(ROOT + '/', '').replace(ROOT + '\\', '').split('\n')[0].slice(0, 150)}` : ''}`);
          }
        }
      if (m.type === 'result') {
        if (!m.is_error) return void (j.summary = m.result ?? '');
        j.failed = true;
        logLine(j, `✗ ${m.result ?? 'Claude báo lỗi'}`);
        if (/authenticat|oauth|log ?in|api key|credit/i.test(m.result ?? '')) j.hint = 'Lệnh claude trên máy này chưa đăng nhập hoặc phiên đăng nhập đã hết hạn. Mở Terminal, chạy "claude", gõ /login và đăng nhập, rồi bấm lại nút. Trong lúc chờ, bạn có thể dùng mục "Làm trong Claude Code thay vì bấm nút" ở cột bên phải.';
      }
    });
  else pipeLines(child.stdout, (l) => logLine(j, l));
  pipeLines(child.stderr, (l) => !/HF_TOKEN|unauthenticated requests/.test(l) && logLine(j, l));
  child.on('error', (e) => { j.child = null; no(e); });
  child.on('close', (code) => {
    j.child = null;
    if (code === 0 && !j.failed) ok();
    else no(Object.assign(new Error(j.status === 'stopping' || j.failed ? '' : `${path.basename(cmd)} dừng với mã ${code}`), { exitCode: code || 1 }));
  });
});
// việc một tiến trình (dựng phim, vẽ nhân vật…) + bước nối tiếp tuỳ chọn (vd tự đẩy lên Drive sau khi dựng)
export const startJob = (meta, cmd, args, { claude = false, codex = false, after = null, before = null, who = '' } = {}) =>
  startTask(meta, async (j) => {
    const extra = before ? await before(j) : null;
    await runChild(j, cmd, typeof args === 'function' ? args(extra) : args, { claude, codex });
    if (after && j.status === 'running') await after(j);
  }, `▶ ${LABEL[meta.action] ?? meta.action}${meta.episode ? ` · tập ${meta.episode}` : ''}${claude || codex ? ` — ${who || (codex ? 'Codex' : 'Claude')} đang làm (thường mất vài phút)…` : '…'}`);
// đẩy một tập lên Drive (dùng cho nút "Đẩy lên Drive" và cho việc tự đẩy sau khi dựng)
const uploadStep = (slug, n) => async (j) => {
  const dir = seriesDir(slug), id = epId(n), ed = path.join(dir, 'episodes', id);
  const brief = readJSON(path.join(dir, 'brief.json'), {}), bible = readJSON(path.join(dir, 'bible.json'), {});
  const ep = readJSON(path.join(ed, 'episode.json'), {});
  logLine(j, '— Đẩy phim lên Google Drive —');
  await drive.uploadEpisode({ seriesDir: dir, epDir: ed, id, title: ep.title, folderName: brief.driveFolder || bible.name || slug, signal: j.abort.signal, log: (s) => logLine(j, s) });
  j.summary = 'Đã đẩy phim lên Google Drive.';
};
// tự đẩy khi series bật "tự đẩy" và đã kết nối, và MP4 vừa đổi (chỉ khi có MP4 mới)
const autoUpload = (slug, n) => {
  const dir = seriesDir(slug), id = epId(n), mp4 = path.join(dir, 'episodes', id, 'out', `${id}.mp4`);
  const before = fs.existsSync(mp4) ? fs.statSync(mp4).mtimeMs : 0;
  return async (j) => {
    if (!readJSON(path.join(dir, 'brief.json'), {}).driveAuto) return;
    if (!fs.existsSync(mp4) || fs.statSync(mp4).mtimeMs === before) return;
    if (!drive.status().connected) return void logLine(j, '! Series bật tự đẩy lên Google Drive nhưng máy chưa kết nối Drive — bỏ qua.');
    await uploadStep(slug, n)(j);
  };
};
export const jobView = (j, from = 0) => j && { id: j.id, action: j.action, label: j.label, slug: j.slug, episode: j.episode ?? null, status: j.status, started: j.started, ended: j.ended, summary: j.summary, hint: j.hint, total: j.log.length, log: j.log.slice(from) };
// sourceMode "tu-lieu" (chỉ tư liệu người dùng) → không cho tìm trên mạng; addDirs = thư mục tư liệu trên máy để Claude xem file gốc
const claudeArgs = ai.claudeArgs;
// Codex không mở được Chrome trong hộp cát → sau khi Codex viết/sửa xong, máy chủ chạy check → script → storyboard;
// storyboard còn chồng lấn (hoặc check lỗi) thì gọi Codex sửa tiếp, tối đa 2 lần. fix + tập đã có MP4 → dựng lại.
const tail = (j, from) => j.log.slice(from).map((l) => l.t ?? l).filter((x) => typeof x === 'string').slice(-25).join('\n');
const codexFollowUp = (slug, n, action, pk, sourceMode, hadMp4) => async (j) => {
  const ed = path.join('series', slug, 'episodes', epId(n));
  if (!fs.existsSync(path.join(ROOT, ed, 'episode.json'))) throw new Error('Codex chưa viết episode.json cho tập này.');
  logLine(j, '— Máy chủ kiểm tra kịch bản + vẽ storyboard —');
  for (let round = 0; ; round++) {
    let problem = '';
    const from = j.log.length;
    try {
      await runChild(j, process.execPath, ['tools/ep.mjs', ed, 'check']);
      await runChild(j, process.execPath, ['tools/ep.mjs', ed, 'script']);
      await runChild(j, process.execPath, ['tools/ep.mjs', ed, 'storyboard']);
      const lay = readJSON(path.join(ROOT, ed, 'storyboard', 'layout.json'), {});
      const bad = Object.entries(lay).filter(([, v]) => v?.length);
      if (bad.length) problem = `Storyboard báo bố cục chưa đạt (chữ đè chữ / đè nhân vật / tràn khung):\n${bad.flatMap(([k, v]) => v.map((x) => `- cảnh ${k}: ${x}`)).join('\n')}`;
    } catch (e) {
      if (j.status !== 'running') throw e;
      j.failed = false;
      problem = `Lệnh kiểm tra báo lỗi:\n${tail(j, from)}`;
    }
    if (!problem) break;
    if (round >= 2) { logLine(j, '! Đã nhờ Codex sửa 2 lần mà storyboard vẫn chưa sạch — xem ảnh storyboard và góp ý để sửa tiếp.'); if (/Lệnh kiểm tra báo lỗi/.test(problem)) throw new Error('Kịch bản vẫn chưa qua bước kiểm tra.'); break; }
    logLine(j, `— Gọi Codex sửa (lần ${round + 1}) —`);
    const prompt = `Làm theo skill/SKILL.md trong thư mục này (Xưởng phim v2 — KHÔNG dùng skill "series" cài sẵn), mục "Chế độ form". Series: ${slug}. Tập: ${n}. ${problem}\nSửa series/${slug}/episodes/${epId(n)}/episode.json cho hết lỗi trên (giữ nội dung, chỉ chỉnh chữ/bố cục/nhân vật cần thiết), chạy lại \`node tools/ep.mjs ${ed} check\` và \`script\` cho sạch rồi dừng.${ai.CODEX_NOTE}`;
    await runChild(j, pk.bin, ai.codexArgs(prompt, ROOT, { sourceMode, model: pk.model, effort: pk.effort }), { codex: true });
  }
  if (action === 'fix' && hadMp4) { logLine(j, '— Dựng lại phim (giọng chỉ đọc lại câu đã đổi) —'); await runChild(j, process.execPath, ['tools/ep.mjs', ed, 'all']); }
  j.summary ||= 'Codex đã viết xong; storyboard đã vẽ.';
};
// Chốt sau giai đoạn plan-add: tập cũ giữ NGUYÊN (lấy lại từ bản chụp trước khi AI chạy, dù AI có lỡ sửa/xoá),
// chỉ nhận tập mới đúng các số được giao, gắn batch + status de-xuat; cập nhật tổng số tập + plan.html.
const sealBatch = (slug, batchId, nums, snapshot) => async (j) => {
  const dir = seriesDir(slug), pf = path.join(dir, 'plan.json');
  const now = readJSON(pf, null);
  if (!Array.isArray(now?.episodes)) throw new Error('AI chưa ghi được plan.json.');
  const want = new Set(nums);
  const old = snapshot.episodes.filter((e) => !want.has(+e.number));
  const oldBy = new Map(old.map((e) => [+e.number, JSON.stringify(e)]));
  const seen = new Set();
  const add = now.episodes.filter((e) => want.has(+e.number) && !seen.has(+e.number) && seen.add(+e.number))
    .map((e) => ({ ...e, number: +e.number, id: epId(+e.number), batch: batchId, status: 'de-xuat' }));
  const nowNums = new Set(now.episodes.map((e) => +e.number));
  const touched = now.episodes.filter((e) => oldBy.has(+e.number) && JSON.stringify(e) !== oldBy.get(+e.number)).length
    + old.filter((e) => !nowNums.has(+e.number)).length + now.episodes.filter((e) => !want.has(+e.number) && !oldBy.has(+e.number)).length;
  if (touched) logLine(j, `! AI đã đụng tới ${touched} tập ngoài đợt này — máy chủ trả lại nguyên trạng các tập cũ.`);
  if (!add.length) throw new Error('AI chưa thêm được tập nào cho đợt này.');
  writeJSON(pf, { ...snapshot, episodes: [...old, ...add].sort((a, b) => a.number - b.number) });
  const brief = readJSON(path.join(dir, 'brief.json'), {}), bible = readJSON(path.join(dir, 'bible.json'), {});
  const bt = (brief.batches ?? []).find((x) => x.id === batchId);
  if (bt) Object.assign(bt, { planned: true, numbers: [...new Set([...(bt.numbers ?? []).filter((x) => !want.has(x)), ...add.map((e) => e.number)])].sort((a, b) => a - b) });
  const total = Math.max(+brief.episodes || 0, planMax(dir));
  writeJSON(path.join(dir, 'brief.json'), { ...brief, episodes: total });
  writeJSON(path.join(dir, 'bible.json'), { ...bible, episodes: total });
  fs.writeFileSync(path.join(dir, 'brief.md'), briefMd({ ...brief, episodes: total }, bible.characters ?? []));
  await runChild(j, process.execPath, ['tools/series.mjs', 'plan', slug]);
  logLine(j, `Đã thêm ${add.length} tập (tập ${add.map((e) => e.number).join(', ')}) — tập cũ giữ nguyên.`);
  if (add.length < nums.length) logLine(j, `! Đợt này cần ${nums.length} tập nhưng AI mới lập ${add.length} — xem ghi chú của AI.`);
};
export const promptFor = (action, slug, episode, hasFeedback, extra = '') =>
  `Làm theo skill/SKILL.md trong thư mục này (Xưởng phim v2 — KHÔNG dùng skill "series" cài sẵn, đó là bản v1), mục "Chế độ form". Giai đoạn: ${action}. Series: ${slug}.${episode ? ` Tập: ${episode}.` : ''}${hasFeedback ? ` Có góp ý của người dùng ở series/${slug}/.studio/gop-y.md — đọc và làm theo.` : ''}${extra} Không có ai trả lời câu hỏi trong lúc chạy: tự quyết theo mặc định của skill, làm xong đúng giai đoạn này thì dừng.`;

// Sửa lời thoại ngay trên trang (bước duyệt kịch bản/storyboard): chỉ đổi chữ của câu, giữ mọi thứ khác.
// Câu đổi chữ thì bỏ "say" cũ (cách đọc của câu cũ). Voice tự đọc lại đúng câu đổi khi dựng.
const saveLines = (slug, n, edits) => {
  const f = path.join(seriesDir(slug), 'episodes', epId(n), 'episode.json');
  const ep = readJSON(f, null);
  if (!ep) throw Object.assign(new Error('Tập này chưa có kịch bản.'), { code: 400 });
  let changed = 0;
  for (const e of Array.isArray(edits) ? edits.slice(0, 500) : []) {
    const sc = ep.scenes.find((x) => x.id === e.scene), i = Math.floor(+e.line);
    const text = String(e.text ?? '').replace(/\r/g, '').trim();
    if (!sc || !(i >= 0 && i < (sc.lines ?? []).length)) continue;
    if (!text) throw Object.assign(new Error(`Cảnh ${e.scene}: câu ${i + 1} đang để trống.`), { code: 400 });
    if (text.length > 400) throw Object.assign(new Error(`Cảnh ${e.scene}: câu ${i + 1} quá dài.`), { code: 400 });
    const cur = sc.lines[i];
    const old = typeof cur === 'string' ? cur : cur.text;
    if (old === text) continue;
    if (typeof cur === 'string') sc.lines[i] = text;
    else { const { say, ...rest } = cur; sc.lines[i] = { ...rest, text }; }
    changed++;
  }
  if (changed) writeJSON(f, ep);
  return changed;
};
const sceneLines = (slug, n) => {
  const ep = readJSON(path.join(seriesDir(slug), 'episodes', epId(n), 'episode.json'), null);
  if (!ep) return null;
  const bible = readJSON(path.join(seriesDir(slug), 'bible.json'), {});
  const names = Object.fromEntries([...(bible.characters ?? []), ...(ep.characters ?? [])].map((c) => [c.id, c.name]));
  return ep.scenes.map((sc) => ({ id: sc.id, type: sc.type, lines: (sc.lines ?? []).map((l) => (typeof l === 'string' ? { text: l } : { text: l.text, speaker: l.speaker ? names[l.speaker] ?? l.speaker : null })) }));
};

// ───────── HTTP
const handler = async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);
    const p = decodeURIComponent(url.pathname);
    const host = String(req.headers.host ?? '').split(':')[0];
    const sameOrigin = () => { const origin = req.headers.origin; return req.headers['x-xuong'] === '1' && (!origin || new URL(origin).host === req.headers.host); };
    if (!['localhost', '127.0.0.1'].includes(host)) return fail(res, 403, 'chỉ dùng tại máy');
    if (req.method !== 'GET' && !sameOrigin()) return fail(res, 403, 'yêu cầu không hợp lệ');
    if (req.method === 'GET' && (p === '/' || p === '/index.html')) return serveFile(req, res, path.join(WEB, 'index.html'));
    // bộ MISA Design System (token, font Inter, icon) — chép bằng tools/mds-sync.mjs; chỉ file trong web/mds/
    if (req.method === 'GET' && /^\/mds\/(fonts\/)?[\w-]+\.(css|js|woff2)$/.test(p)) return serveFile(req, res, path.join(WEB, p.slice(1)));
    if (req.method === 'GET' && /^\/js\/[\w-]+\.js$/.test(p)) return serveFile(req, res, path.join(WEB, p.slice(1))); // mã dùng chung trang web + kiểm thử (web/js/)
    if (req.method === 'GET' && p.startsWith('/files/')) {
      const [slug, ...rest] = p.slice(7).split('/');
      if (!SLUG.test(slug)) return fail(res, 400, 'slug sai');
      const file = path.resolve(seriesDir(slug), rest.join('/'));
      if (!file.startsWith(seriesDir(slug) + path.sep)) return fail(res, 403, 'ngoài thư mục series');
      return serveFile(req, res, file);
    }
    if (req.method === 'GET' && p === '/api/health') return send(res, 200, { ok: true, version: VERSION, pid: process.pid });
    // ───── Tự cập nhật từ GitHub Release (tools/updater.mjs) — token không bao giờ trả về trang
    if (p === '/api/update' && req.method === 'GET') return send(res, 200, await updater.check({ fresh: url.searchParams.get('fresh') === '1' }));
    if (p === '/api/update/settings' && req.method === 'PUT') { try { const st = updater.saveSettings(await readBody(req)); return send(res, 200, { settings: st, ...(await updater.check({ fresh: true })) }); } catch (e) { return fail(res, typeof e.code === 'number' ? e.code : 500, e.message); } }
    if (p === '/api/update/apply' && req.method === 'POST') { try { return send(res, 200, { job: jobView(startUpdate()) }); } catch (e) { return fail(res, e.code ?? 409, e.message); } }
    if (req.method === 'GET' && p === '/api/meta')
      return send(res, 200, {
        themes: Object.entries(PRESETS).map(([id, t]) => ({ id, bg: t.bg, fg: t.fg, accent: t.accent, accent2: t.accent2, card: t.card })),
        voices: VIENEU, formats: Object.keys(FORMATS), claude: !!CLAUDE, root: ROOT, sourceModes: mat.MODES,
        hairs: HAIRS, kinds: KINDS, sets: Object.fromEntries(Object.entries(SETS).map(([k, v]) => [k, v.label])), mascots: MASCOTS, wmDefault: WM_DEFAULT,
        moods: ['tension', 'lofi', 'upbeat', 'inspire', 'playful', 'calm'],
        engines: engines.ENGINES,
      });
    // thư viện phong cách chung (v2): Xưởng phim + Của tôi + LumReels + lemo — một danh sách, lọc theo loại / chất liệu / chủ đề
    if (req.method === 'GET' && p === '/api/styles') {
      const c = engines.catalog({ refresh: url.searchParams.has('refresh') });
      const writing = busyNow() && job?.myStyle ? `my/${job.myStyle}` : '';
      const strip = (x) => ({ ...x, poster: x.poster ? `/api/styles/poster/${x.engine}/${encodeURIComponent(x.id)}` : null, ...(x.id === writing && x.engine === 'lemo' ? { writing: true } : {}) });
      return send(res, 200, {
        items: [...c.remotion, ...c.lemo.filter((x) => x.cat === 'cua-toi'), ...c.edit.map(({ guide, ...x }) => x), ...c.lumreels, ...c.lemo.filter((x) => x.cat !== 'cua-toi')].map(strip),
        editMusic: tq.EDIT_MUSIC, edit: await tq.editStatus(),
        cats: engines.CATS, looks: engines.LOOKS, topics: engines.TOPICS, music: engines.LUM_MUSIC, voiceModes: engines.VOICE_MODES, credit: engines.LEMO_CREDIT, tagged: c.tagged,
        lumAlive: await lumAlive(), lemoLib: fs.existsSync(engines.LEMO_LIB),
      });
    }
    { const m = /^\/api\/styles\/(poster|detail)\/(remotion|lumreels|lemo|edit)\/(.+)$/.exec(p);
      if (req.method === 'GET' && m) {
        const id = decodeURIComponent(m[3]);
        if (m[1] === 'detail') { const d = engines.styleDetail(m[2], id); return d ? send(res, 200, { ...d, poster: d.poster ? `/api/styles/poster/${d.engine}/${encodeURIComponent(d.id)}` : null }) : fail(res, 404, 'không có phong cách này'); }
        const st = engines.findStyle(m[2], id); return st?.poster ? serveFile(req, res, st.poster) : fail(res, 404, 'không có ảnh');
      } }
    // Phong cách của tôi: tạo / sửa nhãn / ảnh / AI viết / xoá (chuyển vào _da-xoa)
    if (p === '/api/my-styles' && req.method === 'POST') {
      try {
        const b = await readBody(req), r = my.create(b);
        return send(res, 200, { ...r, job: b.write === false ? null : startMyStyle(r.slug, '') });
      } catch (e) { return fail(res, typeof e.code === 'number' ? e.code : 500, e.message); }
    }
    { const m = /^\/api\/my-styles\/([a-z0-9][a-z0-9-]{1,47})(\/(write|poster|ref|image\/(poster|ref|vs-base)))?$/.exec(p);
      if (m) {
        const slug = m[1];
        try {
          if (!m[2] && req.method === 'GET') return send(res, 200, my.info(slug));
          if (!m[2] && req.method === 'PUT') return send(res, 200, my.update(slug, await readBody(req)));
          if (!m[2] && req.method === 'DELETE') {
            if (busyNow() && job?.myStyle === slug) return fail(res, 409, 'AI đang viết phong cách này — bấm Dừng trước.');
            return send(res, 200, my.remove(slug, SERIES));
          }
          if (m[3] === 'write' && req.method === 'POST') return send(res, 200, { job: startMyStyle(slug, (await readBody(req)).note) });
          if ((m[3] === 'poster' || m[3] === 'ref') && req.method === 'POST') return send(res, 200, await my.saveImage(slug, m[3], url.searchParams.get('name'), req));
          if (m[4] && req.method === 'GET') { const fp = my.imagePath(slug, m[4]); return fp ? serveFile(req, res, fp) : fail(res, 404, 'không có ảnh'); }
        } catch (e) { return fail(res, typeof e.code === 'number' ? e.code : 500, e.message); }
      } }
    // Thử nhanh: một câu nội dung × tối đa 4 phong cách LumReels → clip ngắn để so (tools/web/try.mjs)
    if (p === '/api/try' && req.method === 'GET') return send(res, 200, { runs: await tryRuns.list() });
    if (p === '/api/try/lemo' && req.method === 'POST') { try { return send(res, 200, { run: startLemoTry(await readBody(req)) }); } catch (e) { return fail(res, typeof e.code === 'number' ? e.code : 500, e.message); } }
    if (p === '/api/try' && req.method === 'POST') { try { return send(res, 200, { run: await tryRuns.start(await readBody(req)) }); } catch (e) { return fail(res, e.code ?? 500, e.message); } }
    { const m = /^\/api\/try\/video\/([\w-]{4,64})$/.exec(p);
      if (req.method === 'GET' && m) return tryRuns.video(req, res, m[1]); }
    if (req.method === 'GET' && p === '/api/series') return send(res, 200, listSeries());
    if (req.method === 'POST' && p === '/api/suggest') {
      const b = await readBody(req);
      try { return send(res, 200, { items: await suggest(ai.pick('suggest'), childEnv(true), String(b.field ?? ''), b.context ?? {}) }); }
      catch (e) { return fail(res, e.code ?? 500, e.message); }
    }
    if (req.method === 'GET' && p === '/api/job') return send(res, 200, { job: jobView(job, +(url.searchParams.get('from') ?? 0)), queue: queue.view(queueTitle) });
    if (p === '/api/queue' && req.method === 'DELETE') {
      const slug = url.searchParams.get('slug'), n = +url.searchParams.get('episode');
      if (slug) queue.remove(slug, n); else queue.clear();
      return send(res, 200, { queue: queue.view(queueTitle) });
    }
    if (p === '/api/queue/pause' && req.method === 'POST') { queue.pause(); return send(res, 200, { queue: queue.view(queueTitle) }); }
    if (p === '/api/queue/resume' && req.method === 'POST') { queue.resume(); pump(); return send(res, 200, { job: jobView(job), queue: queue.view(queueTitle) }); }

    if (req.method === 'POST' && p === '/api/series') {
      const f = await readBody(req);
      if (!String(f.name ?? '').trim() || !String(f.idea ?? '').trim()) return fail(res, 400, 'Cần tên series và ý tưởng.');
      if (engines.findStyle(f.engine, String(f.look ?? ''))?.ready === false) return fail(res, 400, 'Phong cách này chưa viết xong — chờ AI viết xong hoặc chọn phong cách khác.');
      let slug = slugify(f.name);
      for (let k = 2; fs.existsSync(seriesDir(slug)); k++) slug = `${slugify(f.name)}-${k}`;
      saveBrief(slug, f, true);
      return send(res, 200, { slug });
    }
    if (req.method === 'POST' && p === '/api/job/stop') {
      if (job?.status === 'running') { job.status = 'stopping'; job.child?.kill('SIGTERM'); job.abort?.abort(); }
      return send(res, 200, { ok: true });
    }
    // ───── Từ điển cách đọc dùng chung (tools/dictionary.mjs, trang #/tu-dien)
    if (p.startsWith('/api/dictionary')) {
      try {
        if (p === '/api/dictionary' && req.method === 'GET') return send(res, 200, { ...dict.info(), builtin: dict.builtin() });
        if (p === '/api/dictionary' && req.method === 'PUT') return send(res, 200, dict.save((await readBody(req)).entries));
        if (p === '/api/dictionary/merge' && req.method === 'POST') return send(res, 200, dict.merge((await readBody(req)).entries));
        if (p === '/api/dictionary/from-series' && req.method === 'GET') return send(res, 200, { entries: dict.fromSeries(SERIES) });
        if (p === '/api/dictionary/preview' && req.method === 'POST') { const b = await readBody(req); return send(res, 200, dict.preview(b.text, b.entries ?? dict.entries())); }
        if (p === '/api/dictionary/listen' && req.method === 'POST') { const b = await readBody(req); return send(res, 200, await listenLine(b)); }
        const m = /^\/api\/dictionary\/audio\/([0-9a-f]{16})\.wav$/.exec(p);
        if (m && req.method === 'GET') return serveFile(req, res, path.join(LISTEN_DIR, m[1], 'l.wav'));
      } catch (e) { return fail(res, typeof e.code === 'number' ? e.code : 500, e.message); }
      return fail(res, 404, 'không có');
    }
    if (p === '/api/doctor' && req.method === 'GET') return send(res, 200, doctorChecks());
    if (p === '/api/brand/misa-logo.svg' && req.method === 'GET') return serveFile(req, res, path.join(ROOT, 'assets/brand/misa-logo.svg'));
    // Thiết lập AI: công cụ + model/effort từng vai trò (lưu theo máy, ngoài repo)
    if (p === '/api/ai') {
      if (req.method === 'PUT') return send(res, 200, { config: ai.save(await readBody(req)) });
      return send(res, 200, { config: ai.load(), defaults: ai.DEFAULTS, roles: ai.ROLES, status: ai.status(), claude: { models: ai.CLAUDE_MODELS, efforts: ai.CLAUDE_EFFORTS } });
    }
    if (req.method === 'GET' && p === '/api/ai/codex-models') return send(res, 200, await ai.codexModels({ refresh: url.searchParams.get('refresh') === '1' }));
    // tự mở xưởng khi đăng nhập máy
    if (p === '/api/autostart') {
      if (req.method === 'PUT') { const b = await readBody(req); return send(res, 200, b.on ? autostart.enable() : autostart.disable()); }
      return send(res, 200, { ...autostart.status(), boot: autostart.bootStatus() });
    }
    // chạy ngay khi bật máy, chưa cần đăng nhập Windows (Task Scheduler — cần quyền quản trị, Windows hỏi UAC)
    if (p === '/api/autostart/boot' && req.method === 'PUT') {
      try { const b = await readBody(req); return send(res, 200, b.on ? await autostart.bootEnable() : await autostart.bootDisable()); }
      catch (e) { return fail(res, 400, e.message); }
    }
    // bot Telegram: báo khi xong / lỗi + nhận lệnh từ điện thoại
    if (p === '/api/telegram') {
      try {
        if (req.method === 'GET') return send(res, 200, tg.status());
        if (req.method === 'DELETE') return send(res, 200, tg.forget());
        if (req.method === 'PUT') {
          const b = await readBody(req);
          return send(res, 200, b.token !== undefined ? await tg.setToken(b.token) : tg.setNotify(b.notify));
        }
      } catch (e) { return fail(res, e.code === 400 ? 400 : 502, e.message); }
    }
    if (p === '/api/telegram/test' && req.method === 'POST') { try { return send(res, 200, await tg.sendTest()); } catch (e) { return fail(res, 400, e.message); } }
    if (p === '/api/telegram/unlink' && req.method === 'POST') return send(res, 200, tg.unlink());
    if (p === '/api/settings') {
      const view = () => ({ outputDir: output.displayPath(output.outputDir()), defaultOutputDir: output.defaultOutputDir(), locked: output.outputLocked(), canOpen: ['darwin', 'linux', 'win32'].includes(process.platform) });
      if (req.method === 'GET') return send(res, 200, view());
      if (req.method === 'PUT') {
        try { output.setOutputDir((await readBody(req)).outputDir); } catch (e) { return fail(res, 400, e.message); }
        return send(res, 200, view());
      }
    }
    if (p === '/api/open-output' && req.method === 'POST') {
      const b = await readBody(req);
      let dir = output.outputDir();
      if (b.slug && SLUG.test(b.slug)) { const bible = readJSON(path.join(seriesDir(b.slug), 'bible.json'), null); if (bible) dir = output.seriesOutputDir(bible.name || b.slug); }
      fs.mkdirSync(dir, { recursive: true });
      spawn(IS_WIN ? 'explorer.exe' : process.platform === 'darwin' ? 'open' : 'xdg-open', [dir], { detached: true, stdio: 'ignore', windowsHide: false }).on('error', () => {}).unref();
      return send(res, 200, { ok: true, dir: output.displayPath(dir) });
    }
    // đăng phim lên mạng xã hội (social.mjs) — chỉ khi người dùng bấm Đăng / tự đặt lịch
    if (p.startsWith('/api/social')) {
      try {
        if (req.method === 'GET' && p === '/api/social') return send(res, 200, social.status(PORT));
        const cb = /^\/api\/social\/callback\/(meta|youtube|tiktok)$/.exec(p);
        if (req.method === 'GET' && cb) {
          let to;
          try { to = await social.handleCallback(cb[1], url.searchParams); to += `${to.includes('?') ? '&' : '?'}social=ok`; }
          catch (e) { to = `${e.back ?? '#/settings'}${(e.back ?? '').includes('?') ? '&' : '?'}social_err=${encodeURIComponent(e.message)}`; }
          res.writeHead(302, { location: `http://localhost:${PORT}/${to}`, 'cache-control': 'no-store' });
          return res.end();
        }
        if (p === '/api/social/app' && req.method === 'PUT') { const b = await readBody(req); social.saveApp(b.platform, b); return send(res, 200, social.status(PORT)); }
        if (p === '/api/social/app' && req.method === 'DELETE') { social.forgetApp(url.searchParams.get('platform')); return send(res, 200, social.status(PORT)); }
        if (p === '/api/social/connect' && req.method === 'POST') { const b = await readBody(req); return send(res, 200, { url: social.authUrl(b.platform, PORT, b.back) }); }
        if (p === '/api/social/account' && req.method === 'DELETE') { social.removeAccount(url.searchParams.get('key')); return send(res, 200, social.status(PORT)); }
        if (p === '/api/social/account/refresh' && req.method === 'POST') { await social.refreshAccount((await readBody(req)).key); return send(res, 200, social.status(PORT)); }
        if (p === '/api/social/tiktok' && req.method === 'GET') return send(res, 200, await social.tiktokCreator(url.searchParams.get('dest')));
        if (p === '/api/social/posts' && req.method === 'GET') {
          const slug = url.searchParams.get('slug'), n = +(url.searchParams.get('episode') ?? 0);
          return send(res, 200, { posts: social.listPosts({ slug: slug || null, episode: n || null }) });
        }
        if (p === '/api/social/posts' && req.method === 'POST') {
          const b = await readBody(req), n = Math.floor(+b.episode);
          if (!SLUG.test(b.slug ?? '') || !fs.existsSync(path.join(seriesDir(b.slug), 'bible.json')) || !(n > 0 && n < 100)) return fail(res, 400, 'Thiếu series / số tập.');
          const ep = readJSON(path.join(seriesDir(b.slug), 'episodes', epId(n), 'episode.json'), {});
          const tm = readJSON(path.join(seriesDir(b.slug), 'episodes', epId(n), 'build', 'timed.json'), null);
          return send(res, 200, { posts: social.createPosts({ slug: b.slug, episode: n, items: b.items, at: b.at, epTitle: ep.title, seconds: tm ? tm.durationInFrames / tm.fps : null }) });
        }
        const pm = /^\/api\/social\/posts\/([\w-]{6,40})$/.exec(p);
        if (pm && req.method === 'PUT') return send(res, 200, { post: social.updatePost(pm[1], await readBody(req)) });
        if (pm && req.method === 'DELETE') return send(res, 200, social.cancelPost(pm[1]));
      } catch (e) { if (e instanceof social.SocialError) return fail(res, e.status === 404 ? 404 : 400, e.message); throw e; }
      return fail(res, 404, 'không có');
    }
    if (p.startsWith('/api/drive')) {
      const back = (b) => `http://localhost:${PORT}/${b}`;
      if (req.method === 'GET' && p === '/api/drive') return send(res, 200, drive.status());
      if (req.method === 'GET' && p === '/api/drive/callback') {
        let to;
        try { to = await drive.handleCallback(url.searchParams); to += `${to.includes('?') ? '&' : '?'}drive=ok`; }
        catch (e) { to = `${e.back ?? '#/drive'}${(e.back ?? '').includes('?') ? '&' : '?'}drive_err=${encodeURIComponent(e.message)}`; }
        res.writeHead(302, { location: back(to), 'cache-control': 'no-store' });
        return res.end();
      }
      try {
        if (req.method === 'PUT' && p === '/api/drive/client') { drive.saveClient(await readBody(req)); return send(res, 200, drive.status()); }
        if (req.method === 'DELETE' && p === '/api/drive/client') { await drive.disconnect(); drive.forgetClient(); return send(res, 200, drive.status()); }
        if (req.method === 'POST' && p === '/api/drive/connect') { const b = await readBody(req); return send(res, 200, { url: drive.authUrl(PORT, b.back, { read: !!b.read || drive.status().canRead }) }); }
        if (req.method === 'POST' && p === '/api/drive/disconnect') { await drive.disconnect(); return send(res, 200, drive.status()); }
      } catch (e) { if (e instanceof drive.DriveError) return fail(res, 400, e.message); throw e; }
      return fail(res, 404, 'không có');
    }
    const m = /^\/api\/series\/([^/]+)(\/[a-z-]+)?$/.exec(p);
    if (m) {
      const slug = m[1];
      if (!SLUG.test(slug) || !fs.existsSync(path.join(seriesDir(slug), 'bible.json'))) return fail(res, 404, 'không có series này');
      const dir = seriesDir(slug);
      if (req.method === 'GET' && !m[2]) return send(res, 200, seriesInfo(slug, true));
      if (req.method === 'PUT' && m[2] === '/brief') { saveBrief(slug, await readBody(req), false); return send(res, 200, { ok: true }); }
      // đổi động cơ + phong cách hình của series (Telegram /phongcach) — chỉ vá 2 trường, không đụng phần đề bài khác
      if (req.method === 'PUT' && m[2] === '/look') {
        const b = await readBody(req), engine = String(b.engine ?? '');
        let look = String(b.look ?? '').trim();
        if (!engines.ENGINES.includes(engine)) return fail(res, 400, `động cơ phải là ${engines.ENGINES.join(' | ')}`);
        if (engine === 'remotion' && !look) look = readJSON(path.join(seriesDir(slug), 'brief.json'), {}).style ?? 'tinh-huong'; // Telegram cũ: chỉ đổi động cơ
        const st = engines.findStyle(engine, look);
        if (!st) return fail(res, 400, `không có phong cách "${look}" của ${engine}`);
        if (st.needsImages) return fail(res, 400, 'phong cách này cần AI tạo ảnh — xưởng không dùng');
        if ((engine === 'edit') !== (readJSON(path.join(seriesDir(slug), 'bible.json'), {}).engine === 'edit')) return fail(res, 400, 'Video tự quay và phim dựng từ kịch bản là hai loại series khác nhau — không đổi qua lại được. Tạo series mới.');
        if (st.ready === false) return fail(res, 400, engine === 'edit' ? 'máy chưa cài phần sửa video tự quay' : 'phong cách này chưa viết xong');
        const dir = seriesDir(slug), br = readJSON(path.join(dir, 'brief.json'), {}), bi = readJSON(path.join(dir, 'bible.json'), {});
        const fmt = st.aspects.includes(br.format) ? br.format : st.aspects[0];
        // giọng: series để "theo phong cách" thì đổi phong cách là đổi luôn cách dùng giọng; người dùng đã chọn riêng thì giữ
        const choice = engine === 'remotion' ? undefined : br.voiceMode ?? 'style';
        let chars = bi.characters ?? [];
        const vp = resolveVoice(engine, look, choice, chars);
        if (vp.voiceMode === 'narrator' && !chars.length) chars = [narratorChar(st.voice?.gender)];
        const vp2 = resolveVoice(engine, look, choice, chars);
        writeJSON(path.join(dir, 'brief.json'), { ...br, engine, look, ...(engine === 'remotion' ? { style: look } : {}), ...(choice ? { voiceMode: choice } : {}), format: fmt, updated: new Date().toISOString() });
        const nar = chars.some((c) => c.id === bi.narrator) ? bi.narrator : chars[0]?.id ?? null;
        writeJSON(path.join(dir, 'bible.json'), { ...bi, engine, style: engine === 'remotion' ? undefined : look, format: fmt, ...vp2, characters: chars,
          narrator: nar, voice: (nar && castVoices(chars, bi).voices[nar]?.voice) || bi.voice, characterMode: vp2.voiceMode === 'none' ? 'khong' : bi.characterMode === 'khong' ? 'dong-nhat' : bi.characterMode });
        return send(res, 200, { engine, look, name: st.name, format: fmt, voice: vp2.voiceMode ? engines.voiceText({ mode: vp2.voiceMode, gender: vp2.voiceGender, tone: vp2.voiceTone, pace: vp2.voicePace }) : null });
      }
      // video tự quay: mỗi clip = một tập. POST /clips {title, notes, target, music} tạo tập; /clip?n= : POST (thân = file video, ?name=), PUT sửa thông tin, DELETE xoá tập
      if (m[2] === '/clips' && req.method === 'POST') {
        const bi = readJSON(path.join(dir, 'bible.json'), {});
        if (bi.engine !== 'edit') return fail(res, 400, 'Series này không phải video tự quay.');
        const b = await readBody(req);
        const n = planMax(dir) + 1;
        if (n > 99) return fail(res, 400, 'Series tối đa 99 tập.');
        const title = String(b.title ?? '').trim().slice(0, 120) || `Clip ${n}`;
        const ed = path.join(dir, 'episodes', epId(n));
        fs.mkdirSync(ed, { recursive: true });
        writeJSON(path.join(ed, 'episode.json'), { id: epId(n), number: n, title, engine: 'edit', style: bi.style, edit: cleanClip(b, { style: bi.style, ratio: bi.format, music: bi.editMusic ?? 'theo-kieu' }), scenes: [] });
        const plan = readJSON(path.join(dir, 'plan.json'), { episodes: [] });
        plan.episodes = [...(plan.episodes ?? []).filter((e) => +e.number !== n), { number: n, id: epId(n), title, status: 'duyet' }];
        writeJSON(path.join(dir, 'plan.json'), plan);
        return send(res, 200, { number: n });
      }
      if (m[2] === '/clip') {
        const n = +url.searchParams.get('n');
        const ed = path.join(dir, 'episodes', epId(n)), ef = path.join(ed, 'episode.json');
        const ep = n > 0 && n < 100 ? readJSON(ef, null) : null;
        if (ep?.engine !== 'edit') return fail(res, 404, 'Không thấy clip này.');
        if (busyNow() && job.slug === slug && job.episode === n) return fail(res, 409, `Đang chạy "${job.label}" cho clip này — chờ xong.`);
        try {
          if (req.method === 'POST') {
            const info = await tq.saveClip(ed, url.searchParams.get('name'), req);
            ep.edit = { ...ep.edit, source: info.source, sourceName: info.name, seconds: info.seconds, width: info.width, height: info.height };
            writeJSON(ef, ep);
            return send(res, 200, { clip: clipState(ed, ep) });
          }
          if (req.method === 'PUT') {
            const b = await readBody(req);
            if (b.title != null) ep.title = String(b.title).trim().slice(0, 120) || ep.title;
            ep.edit = cleanClip(b, ep.edit);
            writeJSON(ef, ep);
            const plan = readJSON(path.join(dir, 'plan.json'), { episodes: [] });
            for (const e of plan.episodes ?? []) if (+e.number === n) e.title = ep.title;
            writeJSON(path.join(dir, 'plan.json'), plan);
            return send(res, 200, { clip: clipState(ed, ep) });
          }
          if (req.method === 'DELETE') {
            // không xoá hẳn: chuyển vào series/<slug>/.da-xoa/ (thư mục phim thành phẩm đã xuất giữ nguyên)
            const bin = path.join(dir, '.da-xoa');
            fs.mkdirSync(bin, { recursive: true });
            fs.renameSync(ed, path.join(bin, `${epId(n)}-${Date.now()}`));
            const plan = readJSON(path.join(dir, 'plan.json'), { episodes: [] });
            plan.episodes = (plan.episodes ?? []).filter((e) => +e.number !== n);
            writeJSON(path.join(dir, 'plan.json'), plan);
            queue.remove(slug, n);
            return send(res, 200, { ok: true });
          }
        } catch (e) { return fail(res, typeof e.code === 'number' ? e.code : 500, e.message); }
        return fail(res, 405, 'không hỗ trợ');
      }
      if (req.method === 'POST' && m[2] === '/clone') {
        try { return send(res, 200, { slug: cloneSeries(slug, await readBody(req)) }); } catch (e) { return fail(res, e.code ?? 500, e.message); }
      }
      // đợt thêm tập: tạo / sửa (PUT { id?, count, idea, sourceMode, materials }) · huỷ đợt chưa có tập (DELETE ?id=)
      if (m[2] === '/batch') {
        const bf = path.join(dir, 'brief.json'), brief = readJSON(bf, null);
        if (!brief) return fail(res, 400, 'Series chưa có đề bài.');
        brief.batches ??= [];
        if (busyNow() && job.slug === slug && job.action === 'plan-add') return fail(res, 409, 'Đang lập kế hoạch tập thêm — chờ xong.');
        try {
          if (req.method === 'PUT') {
            const f = await readBody(req);
            let bt = f.id ? brief.batches.find((x) => x.id === f.id) : null;
            if (f.id && !bt) return fail(res, 404, 'Không thấy đợt thêm tập này.');
            const nb = cleanBatch(f, bt ?? {});
            if (!nb.idea) return fail(res, 400, 'Hãy ghi nội dung cần thêm.');
            if (!bt && planMax(dir) + nb.count > 99) return fail(res, 400, 'Series tối đa 99 tập.');
            if (!bt) { let k = 2; while (brief.batches.some((x) => x.id === `dot-${k}`)) k++; bt = { id: `dot-${k}`, created: new Date().toISOString(), planned: false }; brief.batches.push(bt); }
            Object.assign(bt, nb);
            writeJSON(bf, brief);
            return send(res, 200, { batch: { ...bt, files: mat.summary(dir, bt.id) } });
          }
          if (req.method === 'DELETE') {
            const id = url.searchParams.get('id') ?? '';
            const plan = readJSON(path.join(dir, 'plan.json'), { episodes: [] });
            if (plan.episodes.some((e) => e.batch === id)) return fail(res, 400, 'Đợt này đã có tập trong kế hoạch — không huỷ được.');
            brief.batches = brief.batches.filter((x) => x.id !== id);
            if (!brief.batches.length) delete brief.batches;
            writeJSON(bf, brief);
            mat.removeBatch(dir, id);
            return send(res, 200, { ok: true });
          }
        } catch (e) { return fail(res, e.code ?? 400, e.message); }
      }
      if (m[2] === '/upload') {
        const name = url.searchParams.get('name') ?? '';
        const sub = url.searchParams.get('batch') ?? '';
        try {
          if (sub && !(readJSON(path.join(dir, 'brief.json'), {}).batches ?? []).some((x) => x.id === sub)) throw new Error('Không thấy đợt thêm tập này.');
          if (req.method === 'POST') return send(res, 200, await mat.saveUpload(dir, name, req, sub));
          if (req.method === 'DELETE') { mat.removeUpload(dir, name, sub); return send(res, 200, mat.summary(dir, sub)); }
        } catch (e) { return fail(res, 400, e.message); }
      }
      if (m[2] === '/asset' || m[2] === '/music') {
        // ảnh dùng chung của series (logo watermark, ảnh mascot) → assets/; nhạc nền → nhac/  (cả hai ngoài git)
        const isMusic = m[2] === '/music';
        const base = isMusic ? musicDir(dir) : path.join(dir, 'assets');
        const raw = mat.safeName(url.searchParams.get('name') ?? '');
        const kind = ['logo', 'mascot'].includes(url.searchParams.get('kind')) ? url.searchParams.get('kind') : 'anh';
        const name = isMusic || req.method === 'DELETE' ? raw : `${kind}-${raw}`.replace(/\s+/g, '-');
        try {
          if (!name || !(isMusic ? MUSIC_EXT : ASSET_EXT).test(name)) throw new Error(isMusic ? 'Chỉ nhận nhạc MP3, WAV, M4A, AAC, OGG, FLAC.' : 'Chỉ nhận ảnh PNG (nên nền trong suốt), WEBP, JPG, SVG.');
          if (req.method === 'POST') return send(res, 200, await saveStream(base, name, req, isMusic ? MUSIC_MAX : 15 * 1024 * 1024, isMusic ? 'File nhạc quá 80 MB.' : 'Ảnh quá 15 MB.'));
          if (req.method === 'DELETE') { fs.rmSync(path.join(base, name), { force: true }); return send(res, 200, { ok: true }); }
        } catch (e) { return fail(res, 400, e.message); }
      }
      if (m[2] === '/lines') {
        const n = Math.floor(+(url.searchParams.get('episode') ?? 0));
        if (!(n > 0 && n < 100)) return fail(res, 400, 'thiếu số tập');
        if (req.method === 'GET') { const sc = sceneLines(slug, n); return sc ? send(res, 200, { scenes: sc }) : fail(res, 404, 'Tập này chưa có kịch bản.'); }
        if (req.method === 'PUT') {
          if (job?.status === 'running' && job.slug === slug && job.episode === n) return fail(res, 409, `Đang chạy "${job.label}" cho tập này — chờ xong rồi sửa.`);
          return send(res, 200, { changed: saveLines(slug, n, (await readBody(req)).edits) });
        }
      }
      if (req.method === 'POST' && m[2] === '/approve') {
        const b = await readBody(req);
        const plan = readJSON(path.join(dir, 'plan.json'), { episodes: [] });
        const pick = new Set((b.episodes ?? []).map(Number));
        for (const e of plan.episodes) if (pick.has(e.number) && (e.status ?? 'de-xuat') === 'de-xuat') e.status = 'duyet';
        writeJSON(path.join(dir, 'plan.json'), plan);
        return send(res, 200, { ok: true });
      }
      // chép (đè) MP4 + SRT + bài đăng của một tập ra thư mục phim chung: { episode }
      if (req.method === 'POST' && m[2] === '/export') {
        const n = Math.floor(+(await readBody(req)).episode);
        try { const d = output.exportEpisode(dir, epId(n)); return d ? send(res, 200, { path: output.displayPath(d) }) : fail(res, 400, 'Tập này chưa có MP4.'); }
        catch (e) { return fail(res, e.code === 'LOCKED' ? 409 : 500, e.message); }
      }
      // duyệt kịch bản (chế độ duyệt toàn bộ): { episodes: [n…], ok: true|false } — sửa kịch bản sau khi duyệt thì mất duyệt
      if (req.method === 'POST' && m[2] === '/script-approve') {
        const b = await readBody(req);
        const nums = (Array.isArray(b.episodes) ? b.episodes : []).map(Number).filter((n) => Number.isInteger(n) && n > 0 && n < 100 && hasScript(slug, n));
        if (!nums.length) return fail(res, 400, 'Chưa chọn tập nào có kịch bản.');
        approveScripts(slug, nums, b.ok !== false);
        return send(res, 200, { ok: true, episodes: nums });
      }
      // xếp hàng nhiều tập: { episodes: [n…], action: 'render' (mặc định — tập đã có kịch bản) | 'script' (AI viết kịch bản — tập đã duyệt kế hoạch, chưa có kịch bản) }
      if (req.method === 'POST' && m[2] === '/queue') {
        const b = await readBody(req);
        const action = b.action === 'script' ? 'script' : 'render';
        const plan = readJSON(path.join(dir, 'plan.json'), { episodes: [] });
        const okPlan = (n) => { const pe = plan.episodes.find((e) => +e.number === n); return !!pe && (pe.status ?? 'de-xuat') !== 'de-xuat'; };
        const eps = [...new Set((Array.isArray(b.episodes) ? b.episodes : []).map(Number))].filter((n) => Number.isInteger(n) && n > 0 && n < 100
          && (action === 'script' ? okPlan(n) && !hasScript(slug, n) : fs.existsSync(path.join(ROOT, renderDir(slug, n), 'episode.json'))));
        if (!eps.length) return fail(res, 400, action === 'script' ? 'Không còn tập nào đã duyệt kế hoạch mà chưa có kịch bản.' : 'Chưa chọn tập nào có kịch bản.');
        if (action === 'script' && !ai.pick('script').bin) return fail(res, 400, 'Máy chưa có công cụ AI để viết kịch bản — xem Thiết lập AI.');
        if (action === 'render') approveScripts(slug, eps, true); // bấm sản xuất = đã duyệt kịch bản
        const running = busyNow() && job.action === action && job.slug === slug ? job.episode : null;
        const added = queue.add(slug, eps.filter((n) => n !== running), action);
        if (!busyNow()) { queue.resume(); pump(); }
        return send(res, 200, { added, job: jobView(job), queue: queue.view(queueTitle) });
      }
      // bài đăng mạng xã hội của một tập: GET ?episode=n → bài đã viết · POST { episode } → AI viết (lại), chờ xong rồi trả bài
      if (m[2] === '/post') {
        const n = +(req.method === 'GET' ? url.searchParams.get('episode') : (await readBody(req)).episode);
        if (!Number.isInteger(n) || n < 1) return fail(res, 400, 'số tập sai');
        if (req.method === 'GET') return send(res, 200, { post: posts.read(dir, n) });
        if (req.method !== 'POST') return fail(res, 405, 'không hỗ trợ');
        try { return send(res, 200, { post: await writePost(slug, n) }); } catch (e) { return fail(res, typeof e.code === 'number' ? e.code : 500, e.message); }
      }
      if (req.method === 'POST' && m[2] === '/jobs') {
        const b = await readBody(req);
        // dựng phim khi máy đang bận → xếp hàng thay vì báo lỗi
        if (b.action === 'render' && busyNow()) {
          const n = Math.floor(+b.episode);
          if (!(n > 0 && n < 100) || !fs.existsSync(path.join(ROOT, renderDir(slug, n), 'episode.json'))) return fail(res, 400, 'Tập này chưa có kịch bản.');
          if (job.action === 'render' && job.slug === slug && job.episode === n) return fail(res, 409, 'Tập này đang được dựng.');
          approveScripts(slug, [n], true);
          queue.add(slug, [n]);
          const v = queue.view(queueTitle);
          return send(res, 200, { queued: v.items.findIndex((i) => i.slug === slug && i.episode === n) + 1, queue: v });
        }
        if (busyNow()) return fail(res, 409, `Đang chạy: ${job.label}. Chờ xong hoặc bấm Dừng.`);
        const n = b.episode ? Math.floor(+b.episode) : null;
        const fb = String(b.feedback ?? '').trim();
        if (['script', 'fix', 'render', 'voicefix', 'music', 'upload', 'storyboard', 'revise'].includes(b.action) && !(n > 0 && n < 100)) return fail(res, 400, 'thiếu số tập');
        // video tự quay: sửa bằng lời ("bỏ 3 giây đầu", "zoom ít lại") → LumReels revise, không phân tích lại
        if (b.action === 'revise') {
          if (engineOfEp(slug, n) !== 'edit') return fail(res, 400, 'Sửa bằng lời chỉ có cho video tự quay.');
          const text = String(b.text ?? '').trim().slice(0, 2000);
          if (text.length < 3) return fail(res, 400, 'Hãy ghi cần sửa gì.');
          if (!fs.existsSync(path.join(dir, 'episodes', epId(n), 'out', `${epId(n)}.mp4`))) return fail(res, 400, 'Clip này chưa dựng lần nào — bấm Dựng trước.');
          const tf = path.join(dir, 'episodes', epId(n), 'build', `sua-${Date.now()}.txt`);
          fs.mkdirSync(path.dirname(tf), { recursive: true });
          fs.writeFileSync(tf, text);
          queue.remove(slug, n);
          return send(res, 200, { job: jobView(startJob({ action: 'revise', slug, episode: n }, process.execPath, ['tools/ep.mjs', renderDir(slug, n), 'revise', '--revise-file', tf], { after: autoUpload(slug, n) })) });
        }
        if (['plan', 'plan-add', 'script', 'fix'].includes(b.action)) {
          try { return send(res, 200, { job: jobView(startAiJob(slug, b.action, n, fb, { batchId: b.batch })) }); }
          catch (e) { if (typeof e.code === 'number') return fail(res, e.code, e.message); throw e; }
        }
        if (b.action === 'render') {
          if (!fs.existsSync(path.join(ROOT, renderDir(slug, n), 'episode.json'))) return fail(res, 400, 'Tập này chưa có kịch bản.');
          approveScripts(slug, [n], true);
          queue.remove(slug, n); // bấm dựng ngay thì bỏ khỏi hàng đợi (nếu có)
          return send(res, 200, { job: jobView(startRender(slug, n)) });
        }
        // chỉ sửa giọng: đọc lại câu đã đổi lời, thay tiếng vào MP4 cũ (không vẽ lại hình); không ghép được thì ep.mjs tự dựng đầy đủ
        if (b.action === 'voicefix') {
          if (!fs.existsSync(path.join(ROOT, renderDir(slug, n), 'episode.json'))) return fail(res, 400, 'Tập này chưa có kịch bản.');
          queue.remove(slug, n);
          return send(res, 200, { job: jobView(startJob({ action: 'voicefix', slug, episode: n }, process.execPath, ['tools/ep.mjs', renderDir(slug, n), 'voice-fix'], { after: autoUpload(slug, n) })) });
        }
        // đổi nhạc nền một tập LumReels: ghi nhac.json → LumReels trộn lại tiếng trên hình cũ → ghép lại giọng + phụ đề (không vẽ lại hình)
        if (b.action === 'music') {
          if (engineOfEp(slug, n) !== 'lumreels') return fail(res, 400, 'Đổi nhạc riêng chỉ có cho tập dựng bằng phong cách LumReels.');
          const music = String(b.music ?? '');
          if (!engines.LUM_MUSIC[music]) return fail(res, 400, 'kiểu nhạc không có');
          if (!fs.existsSync(path.join(dir, 'episodes', epId(n), 'out', `${epId(n)}.mp4`))) return fail(res, 400, 'Tập này chưa dựng phim.');
          writeJSON(path.join(dir, 'episodes', epId(n), 'nhac.json'), { music, at: new Date().toISOString() });
          queue.remove(slug, n);
          return send(res, 200, { job: jobView(startJob({ action: 'music', slug, episode: n }, process.execPath, ['tools/ep.mjs', renderDir(slug, n), 'music'], { after: autoUpload(slug, n) })) });
        }
        if (b.action === 'storyboard') {
          const ed = path.join('series', slug, 'episodes', epId(n));
          if (!fs.existsSync(path.join(ROOT, ed, 'episode.json'))) return fail(res, 400, 'Tập này chưa có kịch bản.');
          return send(res, 200, { job: jobView(startTask({ action: 'storyboard', slug, episode: n }, async (j) => {
            await runChild(j, process.execPath, ['tools/ep.mjs', ed, 'check']);
            await runChild(j, process.execPath, ['tools/ep.mjs', ed, 'script']);
            await runChild(j, process.execPath, ['tools/ep.mjs', ed, 'storyboard']);
            j.summary = 'Đã cập nhật kịch bản và vẽ lại storyboard theo lời thoại mới. Duyệt xong bấm "Duyệt và dựng phim" (hoặc "Dựng lại") — giọng chỉ đọc lại những câu đã đổi.';
          })) });
        }
        if (b.action === 'upload') {
          if (!drive.status().connected) return fail(res, 400, 'Chưa kết nối Google Drive — vào trang Google Drive để kết nối.');
          if (!fs.existsSync(path.join(dir, 'episodes', epId(n), 'out', `${epId(n)}.mp4`))) return fail(res, 400, 'Tập này chưa có MP4.');
          return send(res, 200, { job: jobView(startTask({ action: 'upload', slug, episode: n }, uploadStep(slug, n))) });
        }
        if (b.action === 'characters') {
          if (!(readJSON(path.join(dir, 'bible.json')).characters ?? []).length) return fail(res, 400, 'Series chưa có nhân vật.');
          return send(res, 200, { job: jobView(startJob({ action: 'characters', slug }, process.execPath, ['tools/series.mjs', 'characters', slug])) });
        }
        return fail(res, 400, 'không có việc này');
      }
    }
    fail(res, 404, 'không có');
  } catch (e) {
    fail(res, e.code === 400 ? 400 : 500, e.message);
  }
};
const server = http.createServer(handler);
// mở máy chủ: chạy thẳng `node tools/web/server.mjs`, hoặc tools/boot.mjs gọi (chạy nền khi bật máy)
export function main() {
  // cổng đã có Xưởng phim khác chạy (vd bản tự mở khi bật máy) → thoát êm, mã 0 (launchd/systemd không chạy lại vòng lặp)
  // chỉ nghe 127.0.0.1 (không mở ra mạng ngoài; điều khiển từ xa qua Telegram)
  const listen = () => server.listen(PORT, '127.0.0.1', () => {
    console.log(`Xưởng phim: http://localhost:${PORT}${CLAUDE ? '' : '  (chưa thấy lệnh claude — các bước sáng tác phải dán lệnh vào Claude Code)'}`);
    tg.init({ port: PORT, root: ROOT });
    social.init({ seriesDir, notify: (ev) => { try { tg.socialEvent(ev, queueTitle({ slug: ev.post.slug, episode: ev.post.episode })); } catch {} },
      remind: (p, file, log) => tg.remindPost(p, file, queueTitle({ slug: p.slug, episode: p.episode }), log) });
    if (process.env.XUONG_BOOT) tg.bootNotice();
    // máy có LumReels mà chưa mở: bật sẵn để thư viện phong cách + dựng LumReels / video tự quay dùng được ngay
    if (!process.env.XUONG_SERIES_DIR) ensureLumreels().catch(() => {});
    if (!process.env.XUONG_SERIES_DIR) { setTimeout(() => updateTick().catch(() => {}), 20000); setInterval(() => updateTick().catch(() => {}), 30 * 60e3).unref(); }
  });
  let waiting = false;
  server.on('error', (e) => {
    if (e.code !== 'EADDRINUSE') throw e;
    // bản tự mở khi bật máy: đứng chờ, bản kia tắt thì tự nhận cổng (không để trang chết khi bản chạy tay đóng lại)
    if (process.env.XUONG_AUTOSTART) {
      if (!waiting) console.log(`Cổng ${PORT} đang có Xưởng phim khác — chờ cổng trống để tự nhận…`);
      waiting = true;
      return void setTimeout(listen, 10000);
    }
    console.log(`Cổng ${PORT} đã có Xưởng phim đang chạy — mở http://localhost:${PORT}. (Muốn chạy bản này: tắt bản kia trước.)`);
    process.exit(0);
  });
  listen();
}
if (isMain(import.meta.url)) main();
