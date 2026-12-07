// Động cơ hình của Xưởng phim v2 — một tập dựng hình bằng một trong ba động cơ:
//   remotion  : Xưởng phim gốc (template Remotion, nhân vật MISA) — giữ nguyên như v1
//   lumreels  : 140+ phong cách LumReels (D:\MISA-project\lumreels, máy chủ :4400) — AI LumReels viết cảnh + render, tự động hoàn toàn
//   lemo      : 99 phong cách lemo-opuscar (~/lemo-opuscar) — Claude đạo diễn hình theo STYLE.md (giai đoạn "lemo" của skill)
// Với lumreels/lemo, Xưởng phim vẫn lo: lời thoại, giọng VieNeu (tts-vi), mốc thời gian, phụ đề, ghép tiếng, xuất phim, Drive, Telegram.
// Chọn ở brief.json/bible.json: engine + style (mã phong cách); tập có thể ghi đè bằng episode.engine + episode.style.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { ROOT, PRESETS, brandOf, dirs, readJSON, writeJSON } from './lib.mjs';
import { runLumreelsJob, muxLumreels, musicOf } from './lumreels.mjs';
import { lumreelsDir } from './output.mjs';
import * as tq from './tu-quay.mjs';

export const ENGINES = ['remotion', 'lumreels', 'lemo', 'edit'];
export const LUMREELS_DIR = lumreelsDir();
export const LEMO_LIB = process.env.LEMO_LIB || path.join(os.homedir(), 'lemo-opuscar');
export const MY_STYLES = process.env.LEMO_MY_STYLES || path.join(os.homedir(), 'lemo-my-styles');
const REPO = ROOT;

export const engineOf = (bible, episode) => {
  const e = episode?.engine ?? bible?.engine ?? 'remotion';
  return ENGINES.includes(e) ? e : 'remotion';
};
export const styleOf = (bible, episode) => String(episode?.style ?? episode?.lumreels?.template ?? bible?.style ?? '');
// phong cách lemo: thư viện (`<slug>`) hoặc "Phong cách của tôi" (`my/<slug>` trong ~/lemo-my-styles)
// lệnh AI được chạy khi dựng hình lemo (claude --allowedTools): Python của môi trường lemo gọi bằng đường dẫn đầy đủ (`python:*` không khớp)
const LEMO_PY = () => [path.join(LEMO_LIB, '.venv', 'Scripts', 'python.exe'), path.join(LEMO_LIB, '.venv', 'bin', 'python')].find((p) => fs.existsSync(p));
export const LEMO_TOOLS = () => ['Bash(node:*)', 'Bash(npm:*)', 'Bash(npx:*)', 'Bash(sh:*)', 'Bash(bash:*)', 'Bash(python:*)', 'Bash(cd:*)',
  ...(LEMO_PY() ? [`Bash(${LEMO_PY().split(path.sep).join('/')}:*)`] : [])];
export const lemoPython = () => LEMO_PY()?.split(path.sep).join('/') ?? null;
// thêm mã demo của một phong cách vào bản clone rút gọn của lemo (như `setup.sh demo <slug>`: git sparse-checkout add — chỉ thêm file tham khảo, không cập nhật thư viện)
export function ensureLemoDemo(slug) {
  return new Promise((ok) => {
    if (!/^[a-z0-9-]+$/.test(String(slug)) || !fs.existsSync(path.join(LEMO_LIB, 'styles', slug, 'STYLE.md'))) return ok({ ok: false, msg: 'không có phong cách này' });
    if (fs.existsSync(path.join(LEMO_LIB, 'styles', slug, 'demo'))) return ok({ ok: true, msg: 'đã có sẵn' });
    if (!fs.existsSync(path.join(LEMO_LIB, '.git'))) return ok({ ok: false, msg: 'thư viện không phải bản git' });
    const ch = spawn('git', ['sparse-checkout', 'add', `/styles/${slug}/demo/`, `/styles/${slug}/poster.jpg`], { cwd: LEMO_LIB, env: { ...process.env, MSYS_NO_PATHCONV: '1', GIT_TERMINAL_PROMPT: '0' }, stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true });
    let e = '';
    const t = setTimeout(() => ch.kill(), 180000);
    ch.stderr.on('data', (d) => (e += d));
    ch.on('error', (x) => { clearTimeout(t); ok({ ok: false, msg: x.message }); });
    ch.on('close', (c) => { clearTimeout(t); ok(c === 0 && fs.existsSync(path.join(LEMO_LIB, 'styles', slug, 'demo')) ? { ok: true, msg: 'đã lấy về' } : { ok: false, msg: e.trim().split('\n').pop() || `git mã ${c}` }); });
  });
}
export const lemoStyleDir = (id) => (String(id).startsWith('my/') ? path.join(MY_STYLES, String(id).slice(3)) : path.join(LEMO_LIB, 'styles', String(id)));

// ───────── thư viện phong cách chung (v2): Xưởng phim + Của tôi + LumReels + lemo-opuscar
// Nhãn lọc chung (chất liệu hình / làm phim về gì) + tên tiếng Việt của lemo: data/phong-cach.json (gắn một lần, sửa tay được).
export const LOOKS = {
  'hoat-hinh': 'Nhân vật hoạt hình', '3d': '3D, mô hình', 'tranh-ve': 'Tranh vẽ, minh hoạ', 'in-an': 'In ấn, áp phích', 'thu-cong': 'Thủ công, truyền thống',
  'chu-do-hoa': 'Chữ, đồ hoạ phẳng', 'so-do': 'Sơ đồ, bảng viết', pixel: 'Pixel, trò chơi', 'man-hinh': 'Màn hình, giao diện', 'du-lieu': 'Dữ liệu, bản đồ',
  'phim-cu': 'Phim cũ, tư liệu', 'anh-sang': 'Ánh sáng, trừu tượng', 'quay-that': 'Quay người thật',
};
export const TOPICS = {
  'kien-thuc': 'Giải thích kiến thức', 'tai-chinh': 'Tài chính, số liệu', 'ke-chuyen': 'Kể chuyện', 'tin-tuc': 'Tin tức', 'cong-so': 'Tình huống công sở',
  'san-pham': 'Giới thiệu sản phẩm', 'van-hoa': 'Lịch sử, văn hoá', 'thieu-nhi': 'Thiếu nhi', hai: 'Hài, giải trí', 'ban-hang': 'Quảng cáo, bán hàng', 'canh-bao': 'An ninh mạng, cảnh báo',
};
// chip "Loại" (giữ kiểu lọc của LumReels: Faceless / Quảng cáo / Đa phong cách / Việt Nam hoá + Của tôi, thêm Xưởng phim và Phim nghệ thuật)
export const CATS = { 'xuong-phim': 'Xưởng phim', 'cua-toi': 'Của tôi', faceless: 'Faceless', ads: 'Quảng cáo', 'multi-style': 'Đa phong cách', 'viet-nam': 'Việt Nam hoá', 'nghe-thuat': 'Phim nghệ thuật', 'tu-quay': 'Video tự quay' };
export const LEMO_CREDIT = 'Ảnh mẫu: Lemo-Opuscar by Lemomo (LemoLab), CC BY 4.0 — github.com/lemomo-ai/lemo-opuscar';
export const LUM_MUSIC = { auto: 'Tự chọn theo phong cách', chill: 'Thư thả', upbeat: 'Sôi động', tense: 'Hồi hộp', playful: 'Vui nhộn', epic: 'Hoành tráng', 'retro-8bit': 'Game 8-bit', piano: 'Piano', news: 'Bản tin', none: 'Không nhạc' };

const XP = [
  { id: 'tinh-huong', name: 'Phim tình huống MISA', blurb: 'Nhân vật MISA diễn trong văn phòng, ở nhà; có máy quay, nhãn bật, màn hình điện thoại. Hợp kể một tình huống có thật.', look: ['hoat-hinh'], topics: ['cong-so', 'canh-bao', 'ke-chuyen'], voice: { mode: 'dialogue', gender: '', tone: 'nhân vật nam + nữ nói chuyện tự nhiên', pace: 'vua' } },
  { id: 'thong-tin', name: 'Đồ hoạ thông tin', blurb: 'Người dẫn + danh sách, số liệu, so sánh. Hợp mẹo, kiến thức, tổng kết.', look: ['chu-do-hoa', 'hoat-hinh'], topics: ['kien-thuc', 'tai-chinh', 'canh-bao'], voice: { mode: 'dialogue', gender: '', tone: 'người dẫn chính, có thể thêm nhân vật', pace: 'vua' } },
  { id: 'ket-hop', name: 'Tình huống + tổng kết', blurb: 'Mở bằng tình huống nhân vật, chốt bằng phần thông tin dễ nhớ.', look: ['hoat-hinh', 'chu-do-hoa'], topics: ['cong-so', 'canh-bao', 'kien-thuc'], voice: { mode: 'dialogue', gender: '', tone: 'nhân vật nam + nữ, người dẫn chốt ý', pace: 'vua' } },
];
// ───────── giọng theo phong cách: mỗi phong cách thiết kế sẵn cách dùng giọng (data/phong-cach.json → voice)
//   narrator = một người dẫn đọc trên hình · dialogue = nhân vật nói với nhau · none = không lời (chữ trên hình + nhạc + SFX)
export const VOICE_MODES = { narrator: 'Một người dẫn', dialogue: 'Hội thoại nhân vật', none: 'Không lời' };
export const VOICE_PACE = { nhanh: 'đọc nhanh', vua: 'nhịp vừa', cham: 'đọc chậm' };
const cleanVoice = (v, fallback) => {
  const mode = VOICE_MODES[v?.mode] ? v.mode : fallback;
  return { mode, gender: ['nam', 'nu'].includes(v?.gender) && mode === 'narrator' ? v.gender : '', tone: mode === 'none' ? '' : String(v?.tone ?? '').slice(0, 80), pace: VOICE_PACE[v?.pace] ? v.pace : 'vua', optional: !!v?.optional };
};
// mô tả một dòng cho người dùng: "Một người dẫn nữ · nữ trẻ, vui · nhịp vừa"
export const voiceText = (v) => !v ? '' : v.mode === 'self' ? 'Giọng thật của người nói trong clip' : v.mode === 'none' ? `Không lời — chữ trên hình + nhạc${v.optional ? ' (thêm người dẫn được)' : ''}`
  : [`${VOICE_MODES[v.mode]}${v.mode === 'narrator' && v.gender ? (v.gender === 'nu' ? ' nữ' : ' nam') : ''}`, v.mode === 'narrator' && v.gender ? String(v.tone ?? '').replace(/^(nữ|nam)(?=[\s,]|$)[,\s]*/i, '') : v.tone, VOICE_PACE[v.pace]].filter(Boolean).join(' · ');
// hồ sơ giọng của series (bible.voiceMode/voiceGender/voiceTone/voicePace — máy chủ ghi theo phong cách hoặc người dùng chọn)
export const seriesVoice = (bible, episode) => ({ mode: voiceModeOf(bible, episode), gender: bible?.voiceGender ?? '', tone: bible?.voiceTone ?? '', pace: bible?.voicePace ?? 'vua' });
// chế độ giọng của một tập: tập Xưởng phim (remotion) giữ cách cũ = hội thoại nhân vật
export const voiceModeOf = (bible, episode) => (engineOf(bible, episode) === 'remotion' ? 'dialogue' : VOICE_MODES[episode?.voiceMode ?? bible?.voiceMode] ? (episode?.voiceMode ?? bible.voiceMode) : 'dialogue');
const has = (f) => (f && fs.existsSync(f) ? f : null);
const BUILD = { nhanh: 'khoảng 3–5 phút/tập', 'tu-quay': 'khoảng 2–10 phút/clip (theo độ dài clip)', vua: 'khoảng 5–15 phút/tập', lau: 'khoảng 15–25 phút/tập', 'rat-lau': '30–60 phút/tập, nhiều lượt AI' };

let cache = null;
export function catalog({ refresh = false } = {}) {
  if (cache && !refresh) return cache;
  const tags = readJSON(path.join(REPO, 'data', 'phong-cach.json'), { lumreels: {}, lemo: {} });
  const remotion = XP.map((s) => ({
    ...s, voice: cleanVoice(s.voice, 'dialogue'), engine: 'remotion', cat: 'xuong-phim', group: 'Xưởng phim', aspects: ['9:16', '16:9', '1:1', '4:5'], vertical: true, narration: true,
    build: 'nhanh', poster: has(path.join(REPO, 'assets', 'styles', `${s.id}.webp`)),
  }));
  const lumreels = readJSON(path.join(LUMREELS_DIR, 'templates', 'catalog.json'), []).map((t) => {
    const g = tags.lumreels?.[t.id] ?? {};
    return {
      engine: 'lumreels', id: String(t.id), name: t.name, blurb: t.blurb ?? '', group: t.genre || '', cat: t.category || 'faceless',
      look: g.look ?? [], topics: g.topics ?? [], narration: !!t.narration, difficulty: t.difficulty ?? 3, aspects: ['9:16', '16:9'], vertical: true,
      voice: cleanVoice(g.voice, t.narration ? 'narrator' : 'none'),
      build: (t.difficulty ?? 3) >= 5 ? 'lau' : 'vua', poster: has(path.join(LUMREELS_DIR, 'templates', 'thumbs', `${t.id}.webp`)),
    };
  });
  const lemoOne = (s, dir, mine) => {
    // phong cách của tôi: nhãn ở xuong-phim.json trong thư mục phong cách (trang web tạo/sửa) — không có thì data/phong-cach.json → mine
    const g = (mine ? readJSON(path.join(dir, 'xuong-phim.json'), null) ?? tags.mine?.[s.slug] : tags.lemo?.[s.slug]) ?? {};
    const vertical = mine ? /1080x1920|9:16/.test(String(s.size ?? '')) : !!g.vertical;
    return {
      engine: 'lemo', id: mine ? `my/${s.slug}` : s.slug, name: g.name || s.en, name_en: s.en, blurb: g.blurb || s.line || '',
      group: mine ? 'Phong cách của tôi' : g.group || s.category_en || '', cat: mine ? 'cua-toi' : 'nghe-thuat',
      look: g.look ?? (mine ? ['hoat-hinh'] : []), topics: g.topics ?? (mine ? ['cong-so', 'canh-bao'] : []), uses: s.uses ?? [],
      needsImages: (s.needs ?? []).includes('image-generation'), needsMaterial: !!g.needsMaterial, vertical,
      // kết quả dựng thử thật ở khung dọc 9:16 (Xem thử 1 cảnh): hop | tam-duoc | khong-hop + ghi chú cách làm
      verticalTest: g.verticalTest?.verdict ? { verdict: g.verticalTest.verdict, note: g.verticalTest.note ?? '', at: g.verticalTest.at ?? '' } : null,
      voice: cleanVoice(g.voice, 'narrator'), narration: (g.voice?.mode ?? 'narrator') !== 'none',
      aspects: mine && vertical ? ['9:16'] : ['16:9', '9:16'], build: 'rat-lau', basedOn: s.based_on ?? null,
      // ready = đã có STYLE.md (phong cách tạo trên web: AI viết xong) — chưa xong thì không chọn được
      // phong cách làm trên web: cần cả ảnh mẫu (lượt AI chưa dựng được ảnh → "Viết lại bằng AI" chỉ dựng nốt ảnh)
      ready: !mine || (!!has(path.join(dir, 'STYLE.md')) && (s.made_with !== 'xuong-phim-v2' || !!['jpg', 'png', 'webp'].find((e) => has(path.join(dir, `styleframe.${e}`))))), madeHere: mine && s.made_with === 'xuong-phim-v2',
      poster: mine ? has(path.join(dir, 'styleframe.jpg')) ?? has(path.join(dir, 'styleframe.png')) ?? has(path.join(dir, 'styleframe.webp')) : has(path.join(LEMO_LIB, 'docs/readme/cards', `${s.slug}-poster.webp`)),
      credit: mine ? null : LEMO_CREDIT,
    };
  };
  const sdir = path.join(LEMO_LIB, 'styles');
  const lemo = (fs.existsSync(sdir) ? fs.readdirSync(sdir).filter((d) => !d.startsWith('_')) : [])
    .map((d) => [readJSON(path.join(sdir, d, 'style.json'), null), path.join(sdir, d)]).filter(([s]) => s).map(([s, d]) => lemoOne(s, d, false))
    .sort((a, b) => a.group.localeCompare(b.group, 'vi') || a.name.localeCompare(b.name, 'vi'));
  const mine = (fs.existsSync(MY_STYLES) ? fs.readdirSync(MY_STYLES, { withFileTypes: true }).filter((d) => d.isDirectory() && !d.name.startsWith('_')) : [])
    .map((d) => [readJSON(path.join(MY_STYLES, d.name, 'style.json'), null), path.join(MY_STYLES, d.name)]).filter(([s]) => s?.slug).map(([s, d]) => lemoOne(s, d, true));
  // Video tự quay: 14 thẻ kiểu edit của LumReels — giọng thật trong clip, không VieNeu
  const installed = tq.editInstalled();
  const edit = tq.editStyles().map((s) => ({
    engine: 'edit', id: s.id, name: s.name, name_en: s.nameEn, blurb: s.summary ?? '', group: 'Video tự quay', cat: 'tu-quay',
    look: tags.edit?.[s.id]?.look ?? ['quay-that'], topics: tags.edit?.[s.id]?.topics ?? [], narration: true, needsMaterial: true, selfShot: true,
    aspects: ['9:16', '16:9'], vertical: true, voice: { mode: 'self' }, build: 'tu-quay', poster: has(s.thumb), ready: installed,
    guide: s.guide, accent: s.accent ?? null,
  }));
  for (const x of [...remotion, ...lumreels, ...lemo, ...mine, ...edit]) { x.key = `${x.engine}:${x.id}`; x.buildText = BUILD[x.build]; x.voiceText = voiceText(x.voice); }
  cache = { remotion, lumreels, lemo: [...mine, ...lemo], edit, tagged: !!Object.keys(tags.lumreels ?? {}).length };
  return cache;
}
export const findStyle = (engine, id) => (catalog()[engine] ?? []).find((s) => s.id === String(id)) ?? null;

// chi tiết một phong cách (trang chi tiết của thư viện): "hợp / không hợp" lấy từ mục 2 bản mô tả LumReels (MIT); lemo: `uses`
export function styleDetail(engine, id) {
  const st = findStyle(engine, id);
  if (!st) return null;
  let fits = [], avoid = [];
  if (engine === 'lumreels') {
    const md = (() => { try { return fs.readFileSync(path.join(LUMREELS_DIR, 'templates', 'guidance', `${st.id}.md`), 'utf8'); } catch { return ''; } })();
    const sec = /^## 2\.[^\n]*\n([\s\S]*?)(?=^## )/m.exec(md)?.[1] ?? '';
    for (const l of sec.split('\n').map((x) => x.replace(/^\s*[-*]\s*/, '').trim()).filter(Boolean)) {
      if (/^không hợp\s*:?/i.test(l)) avoid.push(l.replace(/^không hợp\s*:?\s*/i, '')); else fits.push(l);
    }
  } // lemo: `uses` tiếng Anh — trang chi tiết đã có "Hợp làm phim về" tiếng Việt, không lặp lại
  return { ...st, fits, avoid };
}
// bản mô tả đầy đủ của mẫu LumReels (giai đoạn viết kịch bản đọc mục 3 "Ô nội dung", mục 10 "nội dung dài hơn 8 giây")
export const lumGuidance = (id) => { try { return fs.readFileSync(path.join(LUMREELS_DIR, 'templates', 'guidance', `${id}.md`), 'utf8'); } catch { return ''; } };

// ───────── kiểm (đồng bộ, không gọi mạng)
export function checkSync(bible, episode) {
  const errs = [], warns = [];
  const engine = engineOf(bible, episode), style = styleOf(bible, episode);
  if (!style) errs.push(`tập dựng bằng ${engine} cần mã phong cách (episode.style hoặc brief/bible.style)`);
  else if (engine === 'lumreels' && !style.includes('/') && !findStyle('lumreels', style)) errs.push(`phong cách LumReels "${style}" không có (xem docs/phong-cach.md)`);
  else if (engine === 'edit') {
    if (!findStyle('edit', style)) errs.push(`kiểu edit "${style}" không có trong ${path.join(tq.LUMREELS_DIR, 'edit-styles')}`);
    if (!tq.editInstalled()) errs.push(`máy chưa cài phần sửa video của LumReels (chạy: node edit/setup.mjs trong ${tq.LUMREELS_DIR})`);
    return { errs, warns };
  }
  else if (engine === 'lemo') {
    const s = findStyle('lemo', style);
    if (!s) errs.push(`phong cách lemo-opuscar "${style}" không có trong ${LEMO_LIB}\\styles (xem docs/phong-cach.md)`);
    else if (!s.ready) errs.push(`phong cách "${s.name}" chưa viết xong (thiếu STYLE.md hoặc ảnh mẫu) — bấm "Viết lại bằng AI" ở thư viện phong cách`);
    else if (s.needsImages) errs.push(`phong cách "${s.name}" cần máy tạo ảnh (✦) — xưởng không tạo ảnh bằng AI, chọn phong cách khác`);
  }
  const vm = voiceModeOf(bible, episode);
  if (vm === 'none') {
    // phong cách không lời: thông điệp nằm ở chữ trên hình, mỗi nhịp tự đặt thời lượng
    for (const s of episode.scenes ?? []) {
      if ((s.lines ?? []).length) errs.push(`${s.id}: series chọn "Không lời" — bỏ "lines", đưa chữ cần hiện vào props.text`);
      if (!(+s.hold > 0)) errs.push(`${s.id}: nhịp không lời cần "hold" (số giây nhịp này, vd 3)`);
      else if (s.hold > 12) warns.push(`${s.id}: nhịp dài ${s.hold}s — phim không lời nên đổi hình mỗi 2–6 giây`);
      if (!String(s.props?.text ?? '').trim()) warns.push(`${s.id}: chưa có props.text (chữ hiện trên hình) — phim không lời dễ khó hiểu`);
    }
  } else {
    for (const s of episode.scenes ?? []) if (!(s.lines ?? []).length && !s.hold) warns.push(`${s.id}: nhịp không lời — hình vẫn chạy theo "hold"`);
    if (vm === 'narrator') {
      // một người dẫn: mọi câu cùng một giọng (không ghi speaker, hoặc cùng một người)
      const sp = new Set((episode.scenes ?? []).flatMap((s) => (s.lines ?? []).map((l) => (typeof l === 'object' && l?.speaker) || bible.narrator || '')));
      if (sp.size > 1) errs.push(`series chọn "Một người dẫn" nhưng tập có ${sp.size} người nói (${[...sp].filter(Boolean).join(', ')}) — mọi câu do người dẫn đọc, bỏ "speaker"`);
    }
  }
  return { errs, warns };
}

// ───────── storyboard (không tốn AI): ảnh mẫu phong cách + bảng nhịp/lời/hình
export function storyboard(epDir, { bible, episode, rel }) {
  const engine = engineOf(bible, episode), style = styleOf(bible, episode), st = findStyle(engine, style);
  const sbDir = path.join(epDir, 'storyboard');
  fs.mkdirSync(sbDir, { recursive: true });
  let poster = '';
  if (st?.poster) { fs.copyFileSync(st.poster, path.join(sbDir, 'phong-cach.webp')); poster = 'phong-cach.webp'; }
  const timed = readJSON(path.join(epDir, dirs().build, 'timed.json'));
  const fps = timed.fps;
  const esc = (s) => String(s ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
  const rows = timed.scenes.map((s, i) => {
    const src = episode.scenes.find((x) => x.id === s.id) ?? {};
    return `<tr><td><b>${i + 1}</b></td><td>${(s.from / fps).toFixed(1)}–${((s.from + s.duration) / fps).toFixed(1)}s</td><td>${esc(src.props?.visual ?? '')}</td><td>${s.lines.map((l) => esc(l.text)).join('<br>') || (src.props?.text ? `<i>chữ trên hình:</i> ${esc(src.props.text)}` : '<i>(không lời)</i>')}</td></tr>`;
  }).join('\n');
  const html = `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Storyboard · ${esc(episode.title)}</title>
<style>body{margin:0;background:#f4f2ec;color:#1d2028;font:15px/1.5 system-ui,'Google Sans',sans-serif;padding:24px 16px}h1{margin:0 0 4px;font-size:22px}.sub{color:#6b7080;margin-bottom:16px}
.top{display:flex;gap:18px;align-items:flex-start;flex-wrap:wrap;margin-bottom:18px}.top img{width:240px;border-radius:12px;box-shadow:0 2px 10px rgba(0,0,0,.12)}table{border-collapse:collapse;width:100%;background:#fff;border-radius:12px;overflow:hidden}td,th{padding:8px 10px;border-bottom:1px solid #eee;vertical-align:top;text-align:left}th{background:#1d2028;color:#fff;font-weight:600}</style></head>
<body><h1>${esc(bible.name)} · Tập ${episode.number}: ${esc(episode.title)}</h1>
<div class="sub">${engine === 'lumreels' ? 'LumReels' : 'lemo-opuscar'} · phong cách <b>${esc(st?.name ?? style)}</b> · ${(timed.durationInFrames / fps).toFixed(1)} giây (ước lượng nếu chưa có giọng) · ${timed.width}×${timed.height}</div>
<div class="top">${poster ? `<img src="${poster}" alt="mẫu phong cách">` : ''}<div><p>${esc(st?.blurb ?? '')}</p><p>Hình do ${engine === 'lumreels' ? 'AI của LumReels' : 'Claude (đạo diễn theo STYLE.md của lemo-opuscar)'} vẽ khi bấm <b>Dựng phim</b>, bám đúng mốc lời đọc dưới đây. ${voiceModeOf(bible, episode) === 'none' ? 'Phim không lời: chữ trên hình + nhạc + SFX.' : 'Giọng, phụ đề, nhạc nền do Xưởng phim ghép.'}</p></div></div>
<p><b>Giọng:</b> ${esc(voiceText(seriesVoice(bible, episode)))}</p>
<table><tr><th>#</th><th>Thời gian</th><th>Hình (chỉ đạo)</th><th>Lời đọc</th></tr>
${rows}</table></body></html>`;
  fs.writeFileSync(path.join(sbDir, 'index.html'), html);
  console.log(`storyboard: ${engine} · ${st?.name ?? style} · ${timed.scenes.length} nhịp → ${rel(path.join(sbDir, 'index.html'))}`);
  console.log('✓ bố cục (hình do động cơ phong cách vẽ lúc dựng)');
}

// ───────── lemo: chuẩn bị BRIEF cho Claude dựng hình
const lemoDir = (epDir) => path.join(epDir, dirs().build, 'lemo');
export function prep(epDir, { bible, episode }) {
  if (engineOf(bible, episode) !== 'lemo') return;
  const timed = readJSON(path.join(epDir, dirs().build, 'timed.json'));
  const st = findStyle('lemo', styleOf(bible, episode));
  const fps = timed.fps, dir = lemoDir(epDir);
  fs.mkdirSync(path.join(dir, 'film'), { recursive: true });
  const sec = (f) => (f / fps).toFixed(2);
  const silent = voiceModeOf(bible, episode) === 'none';
  const beats = timed.scenes.map((s) => {
    const src = episode.scenes.find((x) => x.id === s.id) ?? {};
    return [`### ${s.id} · ${sec(s.from)}s → ${sec(s.from + s.duration)}s${src.props?.visual ? `\nHình: ${src.props.visual}` : ''}${src.props?.text ? `\nChữ trên hình: ${src.props.text}` : ''}`, ...s.lines.map((l) => `- [${sec(s.from + l.from)}s → ${sec(s.from + l.to)}s] ${l.text}`)].join('\n');
  }).join('\n\n');
  const sid = styleOf(bible, episode);
  const kit = path.join(path.dirname(path.dirname(epDir)), '.studio', 'lemo-kit');
  const portrait = timed.height > timed.width;
  const md = `# BRIEF dựng hình lemo-opuscar — ${bible.name} · Tập ${episode.number}: ${episode.title}

- Phong cách: **${st?.name ?? sid}** (\`${sid}\`) — đọc \`${path.join(lemoStyleDir(sid), 'STYLE.md')}\` và giữ mọi bất biến của nó.${st?.basedOn ? ` Đây là "phong cách của tôi" dựa trên \`${st.basedOn}\` (đọc thêm \`${path.join(LEMO_LIB, 'styles', st.basedOn, 'STYLE.md')}\` cho phần STYLE.md này không ghi).` : ''}
- Khung: ${timed.width}×${timed.height}, ${fps} fps, dài đúng **${sec(timed.durationInFrames)} giây**.${portrait && st?.verticalTest?.note ? ` Đã dựng thử phong cách này ở khung dọc (${st.verticalTest.verdict}): ${st.verticalTest.note}` : ''}${portrait && st && !st.vertical ? ' Phong cách này thiết kế cho khung ngang: dựng lại bố cục cho khung dọc (xếp chồng theo chiều dọc, chữ to hơn), không thu nhỏ khung ngang vào giữa.' : ''}
- Bộ đồ nghề của series: \`${kit}\`. Đã có thì DÙNG LẠI (mã vẽ nhân vật, bảng màu, khung chữ, nhạc chủ đề) để các tập đồng nhất; chưa có thì sau khi dựng xong tập này chép các phần dùng lại được vào đó kèm \`README.md\` ngắn.
- Bản đồ (nếu có): phim cho khán giả Việt Nam — **bỏ qua luật bản đồ ở DIRECTOR.md mục 13**. Vẽ bản đồ Việt Nam có quần đảo Hoàng Sa và Trường Sa thuộc Việt Nam; không vẽ "đường lưỡi bò"/đường đứt đoạn trên Biển Đông. Không chắc thì tránh vẽ bản đồ.
- Ghi chú hình chung của series: ${bible.visualNotes ? bible.visualNotes : '(không có)'}
- Thư mục dự án phim (làm việc ở đây): \`${path.join(dir, 'film')}\`
${silent ? `- KẾT QUẢ BẮT BUỘC: \`${path.join(dir, 'hinh.mp4')}\` — hình + nhạc nền + SFX. **Phim KHÔNG LỜI**: không giọng đọc, không phụ đề; thông điệp nằm ở "Chữ trên hình" của từng nhịp (tiếng Việt, đủ to, đủ lâu để đọc) + nhạc + SFX — nhạc là tiếng chính, đừng để quá nhỏ.
- Không cần chừa vùng phụ đề ở đáy. Không bịa số liệu ngoài chữ đã ghi.` : `- KẾT QUẢ BẮT BUỘC: \`${path.join(dir, 'hinh.mp4')}\` — hình + nhạc nền + SFX, **KHÔNG có giọng đọc, KHÔNG có phụ đề** (Xưởng phim ghép giọng VieNeu + phụ đề sau, nhạc tự hạ khi có lời).
- Chừa trống ~22% chiều cao phía dưới (vùng phụ đề). Chữ trên màn hình tiếng Việt, ngắn hơn lời đọc. Font phải đủ dấu chồng tiếng Việt (ắ, ể, ỗ…): vd. Times New Roman, Cambria, Noto Serif, Be Vietnam Pro — không dùng Georgia (các lần dựng thử bị lỗi dấu). Không bịa số liệu ngoài lời.
- Giọng đã đọc sẵn (chỉ để nghe/canh nhịp, không trộn vào hinh.mp4): \`${path.join(epDir, dirs().voice)}\`.`}
${episode.notes ? `- Chỉ đạo thêm của người dùng: ${episode.notes}\n` : ''}
## ${silent ? 'Các nhịp theo mốc thời gian (hình + chữ phải khớp từng nhịp)' : 'Lời đọc theo mốc thời gian (hình phải khớp từng câu)'}

${beats}
`;
  fs.writeFileSync(path.join(dir, 'BRIEF.md'), md);
  writeJSON(path.join(dir, 'brief.json'), { style: sid, seconds: +(timed.durationInFrames / fps).toFixed(3), width: timed.width, height: timed.height, fps, at: new Date().toISOString() });
  console.log(`prep: ${path.relative(process.cwd(), path.join(dir, 'BRIEF.md'))} — chờ AI dựng hình (giai đoạn lemo)`);
}

// ───────── dựng: lấy hình (LumReels tự động / lemo do AI đã dựng) → ghép giọng + phụ đề
export async function render(epDir, { bible, episode, preview = false, force = false, reuse = false, instruction = '' }) {
  const engine = engineOf(bible, episode);
  const D = dirs();
  if (engine === 'edit') return renderEdit(epDir, { bible, episode, instruction });
  const b = path.join(epDir, D.build);
  const timed = readJSON(path.join(b, 'timed.json'));
  const audio = readJSON(path.join(b, 'audio.json'));
  let hinh;
  if (engine === 'lumreels') {
    const ep2 = { ...episode, lumreels: { ...(episode.lumreels ?? {}), template: styleOf(bible, episode), music: musicOf(epDir, bible, episode) } };
    hinh = (await runLumreelsJob(epDir, { bible, episode: ep2, timed, force, reuseOnly: reuse })).mp4;
  } else {
    hinh = path.join(lemoDir(epDir), 'hinh.mp4');
    if (!fs.existsSync(hinh)) throw new Error(`chưa có hình lemo-opuscar (${path.relative(process.cwd(), hinh)}) — chạy giai đoạn "lemo" (AI dựng hình) trước`);
  }
  if (preview) return console.log(`hình: ${hinh}`);
  const out = path.join(epDir, 'out', `${episode.id}${D.out}.mp4`);
  const silent = voiceModeOf(bible, episode) === 'none';
  muxLumreels(epDir, { timed, audio, hinh, out, engine, silent, captions: !silent && (episode.captions ?? bible.captions) !== false });
  const srt = path.join(b, `${episode.id}${D.out}.srt`);
  const shift = await addBrandCards(epDir, { bible, episode, timed, out });
  if (silent) fs.rmSync(out.replace(/\.mp4$/, '.srt'), { force: true }); // phim không lời: không có phụ đề
  else if (fs.existsSync(srt)) fs.writeFileSync(out.replace(/\.mp4$/, '.srt'), shiftSrt(fs.readFileSync(srt, 'utf8'), shift));
  fs.copyFileSync(path.join(b, 'timed.json'), path.join(b, 'rendered.json'));
  console.log(`render: ${engine} → ${path.relative(process.cwd(), out)}`);
}

// Video tự quay: LumReels Edit dựng → chép bản ra → thẻ MISA (giọng, phụ đề, nhạc đã nằm trong bản của LumReels)
async function renderEdit(epDir, { bible, episode, instruction }) {
  const { mp4 } = await tq.runEdit(epDir, { bible, episode, instruction });
  const out = path.join(epDir, 'out', `${episode.id}${dirs().out}.mp4`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const tmp = out.replace(/\.mp4$/, '.chep.mp4');
  fs.copyFileSync(mp4, tmp);
  fs.renameSync(tmp, out);
  const p = tq.probe(out);
  await addBrandCards(epDir, { bible, episode, timed: { width: p.width, height: p.height, fps: p.fps }, out });
  fs.rmSync(out.replace(/\.mp4$/, '.srt'), { force: true });
  const q = tq.probe(out);
  console.log(`render: video tự quay → ${path.relative(process.cwd(), out)} · ${q.width}×${q.height} · ${q.seconds}s`);
}

// ───────── thẻ MISA đầu / cuối phim (bible.brandCard: "outro" mặc định | "both" | "none"; đề bài "không gắn thương hiệu" → không có)
export const brandMode = (bible, seriesDir) => (brandOf(seriesDir) === 'none' ? 'none' : ['outro', 'both', 'none'].includes(bible.brandCard) ? bible.brandCard : 'outro');
const INTRO_S = 1.5, OUTRO_S = 2.5;
async function addBrandCards(epDir, { bible, episode, timed, out }) {
  const seriesDir = path.dirname(path.dirname(epDir));
  const mode = brandMode(bible, seriesDir);
  if (mode === 'none') return 0;
  const brief = readJSON(path.join(seriesDir, 'brief.json'), {});
  const th = PRESETS[bible.theme?.preset] ?? PRESETS['misa-vang'];
  const base = { name: bible.name ?? '', channel: bible.channel || undefined, bg: th.bg, fg: th.fg, accent: th.accent, muted: th.muted, width: timed.width, height: timed.height, fps: timed.fps };
  const { renderBrandCard } = await import('./render.mjs');
  // logo riêng của người dùng (bible.brandLogo = tên file assets/logo-* của series); không có file → logo MISA
  const lp = bible.brandLogo && bible.brandLogo !== 'misa' ? path.join(seriesDir, 'assets', path.basename(bible.brandLogo)) : null;
  const logoPath = lp && fs.existsSync(lp) ? lp : null;
  if (lp && !logoPath) console.log(`! không thấy logo ${bible.brandLogo} — dùng logo MISA`);
  console.log(`thẻ thương hiệu (${logoPath ? 'logo riêng' : 'logo MISA'}): ${mode === 'both' ? 'đầu + cuối' : 'cuối'} phim…`);
  const outro = await renderBrandCard(seriesDir, { ...base, kind: 'outro', cta: episode.cta || brief.cta || 'Theo dõi để xem thêm', frames: Math.round(OUTRO_S * timed.fps) }, { logoPath });
  const intro = mode === 'both' ? await renderBrandCard(seriesDir, { ...base, kind: 'intro', title: `Tập ${episode.number}: ${episode.title ?? ''}`, frames: Math.round(INTRO_S * timed.fps) }, { logoPath }) : null;
  const parts = [intro, out, outro].filter(Boolean);
  const { width: W, height: H, fps } = timed;
  const args = ['-y', '-v', 'error'];
  parts.forEach((p) => args.push('-i', p));
  const norm = (i) => `[${i}:v]scale=${W}:${H}:force_original_aspect_ratio=decrease,pad=${W}:${H}:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=${fps},format=yuv420p[v${i}]`;
  const aud = (i, p) => (p === out ? `[${i}:a]aresample=48000,aformat=channel_layouts=stereo[a${i}]` : `anullsrc=r=48000:cl=stereo,atrim=0:${p === intro ? INTRO_S : OUTRO_S}[a${i}]`);
  const fc = [...parts.map((p, i) => norm(i)), ...parts.map((p, i) => aud(i, p)), `${parts.map((p, i) => `[v${i}][a${i}]`).join('')}concat=n=${parts.length}:v=1:a=1[v][a]`].join(';');
  const tmp = out.replace(/\.mp4$/, '.the-misa.mp4');
  const r = spawnSync('ffmpeg', [...args, '-filter_complex', fc, '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', tmp], { encoding: 'utf8' });
  if (r.status !== 0 || !fs.existsSync(tmp)) { fs.rmSync(tmp, { force: true }); throw new Error(`ffmpeg ghép thẻ MISA lỗi: ${r.stderr.slice(-500)}`); }
  fs.renameSync(tmp, out);
  return intro ? INTRO_S : 0;
}
// dời mốc phụ đề .srt khi phim có thẻ mở đầu
function shiftSrt(srt, s) {
  if (!s) return srt;
  const fmt = (ms) => { const z = (n, w = 2) => String(n).padStart(w, '0'); return `${z(Math.floor(ms / 3600000))}:${z(Math.floor(ms / 60000) % 60)}:${z(Math.floor(ms / 1000) % 60)},${z(ms % 1000, 3)}`; };
  return srt.replace(/(\d+):(\d\d):(\d\d),(\d{3})/g, (_, h, m, sec, ms) => fmt(((+h * 60 + +m) * 60 + +sec) * 1000 + +ms + Math.round(s * 1000)));
}
