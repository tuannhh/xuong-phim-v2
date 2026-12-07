// "Phong cách của tôi" ngay trên trang web (v2, đợt 4) — thay cho việc chép thư mục ~/lemo-my-styles bằng tay.
// Một phong cách = thư mục ~/lemo-my-styles/<slug>/ cùng dạng thư viện lemo-opuscar (MY-STYLES.md của lemo):
//   style.json · STYLE.md · CHANGES.md · styleframe.jpg (+ styleframe-vs-base.jpg) — AI (Claude) viết / dựng theo yêu cầu trong form
//   xuong-phim.json — nhãn của xưởng (tên tiếng Việt, mô tả, chất liệu, chủ đề, giọng) + yêu cầu gốc của người dùng + lịch sử sửa
//   tham-khao.<ext> — ảnh tham khảo người dùng tải lên (AI xem), .xp2/ — BRIEF.md + ket-qua.md của lượt AI gần nhất
// Xoá = chuyển vào ~/lemo-my-styles/_da-xoa/ (thư viện bỏ qua thư mục bắt đầu bằng "_") — lấy lại được.
// Không chép tài liệu *.md của lemo-opuscar (CC BY-NC) vào repo: STYLE.md mới nằm ở thư mục người dùng, ngoài repo.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import * as engines from '../engines.mjs';
import { saveStream } from './upload.mjs';

export const SLUG = /^[a-z0-9][a-z0-9-]{1,47}$/;
const IMG = /\.(jpe?g|png|webp)$/i;
const IMG_MAX = 15 * 1024 * 1024;
const err = (code, message) => Object.assign(new Error(message), { code });
export const slugify = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase()
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48);
const root = () => engines.MY_STYLES;
export const dirOf = (slug) => {
  if (!SLUG.test(String(slug))) throw err(400, 'Mã phong cách không hợp lệ.');
  return path.join(root(), slug);
};
const readJ = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
const writeJ = (f, v) => { const t = `${f}.tmp`; fs.writeFileSync(t, `${JSON.stringify(v, null, 2)}\n`); fs.renameSync(t, f); };
const str = (v, max) => String(v ?? '').trim().slice(0, max);
const exists = (slug) => fs.existsSync(path.join(root(), slug, 'style.json'));
const libStyle = (id) => { const s = engines.findStyle('lemo', id); return s && !String(s.id).startsWith('my/') ? s : null; };

// nhãn của xưởng: chỉ nhận giá trị có trong danh mục
function tags(b, old = {}) {
  const pickIn = (arr, dict, max) => [...new Set((Array.isArray(arr) ? arr : []).map(String).filter((k) => dict[k]))].slice(0, max);
  const v = b.voice ?? old.voice ?? {};
  const mode = engines.VOICE_MODES[v.mode] ? v.mode : 'narrator';
  return {
    name: b.name !== undefined ? str(b.name, 60) : old.name,
    blurb: b.blurb !== undefined ? str(b.blurb, 200) : old.blurb ?? '',
    look: b.look !== undefined ? pickIn(b.look, engines.LOOKS, 4) : old.look ?? [],
    topics: b.topics !== undefined ? pickIn(b.topics, engines.TOPICS, 5) : old.topics ?? [],
    voice: { mode, gender: mode === 'narrator' && ['nam', 'nu'].includes(v.gender) ? v.gender : '', tone: mode === 'none' ? '' : str(v.tone, 80), pace: engines.VOICE_PACE[v.pace] ? v.pace : 'vua', optional: false },
  };
}
const libVersion = () => {
  const r = spawnSync('git', ['-C', engines.LEMO_LIB, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' });
  return r.status === 0 ? r.stdout.trim() : 'unknown';
};

// README.md của ~/lemo-my-styles: một dòng mỗi phong cách (lemo tìm phong cách theo tên ở đây)
const README_HEAD = '# My Lemo-Opuscar Styles\n\n| English Name | Chinese Name | Slug | Base | Summary | Folder |\n|---|---|---|---|---|---|\n';
const cell = (s) => String(s ?? '').replace(/\|/g, '/').replace(/\s+/g, ' ').trim();
function readmeRow(slug, row) {
  const f = path.join(root(), 'README.md');
  let s = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : README_HEAD;
  const lines = s.split('\n').filter((l) => !l.includes(`| \`${slug}\` |`));
  s = lines.join('\n');
  if (row) s = `${s.replace(/\n*$/, '\n')}${row}\n`;
  fs.writeFileSync(f, s);
}

// ───────── tạo: ghi style.json + xuong-phim.json ngay (thẻ hiện "Chưa xong"); STYLE.md + ảnh mẫu do lượt AI viết sau (write())
export function create(b) {
  const name = str(b.name, 60);
  if (name.length < 2) throw err(400, 'Đặt tên phong cách (ít nhất 2 ký tự).');
  const slug = b.slug ? str(b.slug, 48) : slugify(name);
  if (!SLUG.test(slug)) throw err(400, 'Mã phong cách chỉ gồm chữ thường không dấu, số và gạch nối (2–48 ký tự).');
  if (exists(slug) || fs.existsSync(path.join(engines.LEMO_LIB, 'styles', slug))) throw err(409, `Đã có phong cách mã "${slug}" — đặt tên hoặc mã khác.`);
  const base = str(b.base, 80);
  const bs = base ? libStyle(base) : null;
  if (base && !bs) throw err(400, `Không có phong cách gốc "${base}" trong thư viện lemo.`);
  if (bs?.needsImages) throw err(400, 'Phong cách gốc này cần AI tạo ảnh — xưởng không dùng, chọn phong cách gốc khác.');
  const want = str(b.want, 3000);
  if (want.length < 10) throw err(400, 'Tả hình bạn muốn (ít nhất 10 ký tự) để AI viết phong cách.');
  const aspect = b.aspect === '16:9' ? '16:9' : '9:16';
  const t = tags(b);
  if (!t.blurb) t.blurb = want.slice(0, 140);
  const dir = path.join(root(), slug);
  fs.mkdirSync(path.join(dir, '.xp2'), { recursive: true });
  const today = new Date().toISOString().slice(0, 10);
  writeJ(path.join(dir, 'style.json'), {
    slug, en: name, cn: '', based_on: bs?.id ?? null, borrows: [], ...(aspect === '9:16' ? { size: '1080x1920' } : {}),
    library_version: libVersion(), created: today, line: t.blurb, line_cn: '', made_with: 'xuong-phim-v2',
  });
  writeJ(path.join(dir, 'xuong-phim.json'), { ...t, request: { from: bs ? 'base' : 'blank', base: bs?.id ?? '', aspect, use: str(b.use, 600), want, at: new Date().toISOString() }, history: [] });
  readmeRow(slug, `| ${cell(name)} | | \`${slug}\` | ${bs ? `\`${bs.id}\`` : '—'} | ${cell(t.blurb)} | \`~/lemo-my-styles/${slug}\` |`);
  engines.catalog({ refresh: true });
  return { slug, id: `my/${slug}` };
}

// sửa nhãn của xưởng (tên, mô tả, chất liệu, chủ đề, giọng) — không đụng STYLE.md (sửa hình thì dùng write() với góp ý)
export function update(slug, b) {
  const dir = dirOf(slug);
  if (!exists(slug)) throw err(404, 'Không có phong cách này.');
  const f = path.join(dir, 'xuong-phim.json'), old = readJ(f, {});
  const t = tags(b, old);
  if (!t.name || t.name.length < 2) throw err(400, 'Đặt tên phong cách (ít nhất 2 ký tự).');
  writeJ(f, { ...old, ...t });
  const sj = path.join(dir, 'style.json'), s = readJ(sj, {});
  writeJ(sj, { ...s, en: s.made_with === 'xuong-phim-v2' ? t.name : s.en, line: s.made_with === 'xuong-phim-v2' ? t.blurb : s.line });
  engines.catalog({ refresh: true });
  return info(slug);
}

// ảnh: poster = ảnh mẫu tự chọn (thay styleframe), ref = ảnh tham khảo cho AI
export async function saveImage(slug, kind, name, req) {
  const dir = dirOf(slug);
  if (!exists(slug)) throw err(404, 'Không có phong cách này.');
  const ext = (IMG.exec(String(name ?? '')) ?? [])[0]?.toLowerCase().replace('jpeg', 'jpg');
  if (!ext) throw err(400, 'Chỉ nhận ảnh JPG, PNG, WEBP.');
  const stem = kind === 'poster' ? 'styleframe' : 'tham-khao';
  for (const e of ['.jpg', '.png', '.webp']) fs.rmSync(path.join(dir, `${stem}${e}`), { force: true });
  const r = await saveStream(dir, `${stem}${ext}`, req, IMG_MAX, 'Ảnh quá 15 MB.');
  engines.catalog({ refresh: true });
  return r;
}
const firstImg = (dir, stem) => ['.jpg', '.png', '.webp'].map((e) => path.join(dir, `${stem}${e}`)).find((f) => fs.existsSync(f)) ?? null;
export const imagePath = (slug, kind) => firstImg(dirOf(slug), { poster: 'styleframe', ref: 'tham-khao', 'vs-base': 'styleframe-vs-base' }[kind] ?? '_');

// series đang dùng phong cách này (chặn xoá)
export function usedBy(slug, seriesRoot) {
  const id = `my/${slug}`;
  return (fs.existsSync(seriesRoot) ? fs.readdirSync(seriesRoot) : []).map((s) => [s, readJ(path.join(seriesRoot, s, 'bible.json'), null)])
    .filter(([, b]) => b && b.engine === 'lemo' && b.style === id).map(([s, b]) => ({ slug: s, name: b.name || s }));
}
export function remove(slug, seriesRoot) {
  const dir = dirOf(slug);
  if (!exists(slug)) throw err(404, 'Không có phong cách này.');
  const used = usedBy(slug, seriesRoot);
  if (used.length) throw err(409, `Series đang dùng phong cách này: ${used.map((u) => u.name).join(', ')} — đổi phong cách các series đó trước.`);
  const bin = path.join(root(), '_da-xoa');
  fs.mkdirSync(bin, { recursive: true });
  const to = path.join(bin, `${slug}-${new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14)}`);
  fs.renameSync(dir, to);
  readmeRow(slug, null);
  engines.catalog({ refresh: true });
  return { ok: true, movedTo: to };
}

// thông tin cho hộp chi tiết: yêu cầu gốc, kết quả AI, trạng thái file
export function info(slug) {
  const dir = dirOf(slug);
  if (!exists(slug)) throw err(404, 'Không có phong cách này.');
  const x = readJ(path.join(dir, 'xuong-phim.json'), {});
  const rd = (f) => { try { return fs.readFileSync(path.join(dir, f), 'utf8').trim(); } catch { return ''; } };
  return {
    slug, id: `my/${slug}`, ...tags({}, x), request: x.request ?? null, history: x.history ?? [],
    ready: fs.existsSync(path.join(dir, 'STYLE.md')) && (readJ(path.join(dir, 'style.json'), {}).made_with !== 'xuong-phim-v2' || !!firstImg(dir, 'styleframe')), madeHere: readJ(path.join(dir, 'style.json'), {}).made_with === 'xuong-phim-v2',
    poster: !!firstImg(dir, 'styleframe'), vsBase: !!firstImg(dir, 'styleframe-vs-base'), ref: !!firstImg(dir, 'tham-khao'),
    result: rd('.xp2/ket-qua.md').slice(0, 1500),
  };
}

// ───────── BRIEF cho lượt AI: viết mới (chưa có STYLE.md) hoặc sửa theo góp ý (note)
export function brief(slug, note = '') {
  const dir = dirOf(slug);
  if (!exists(slug)) throw err(404, 'Không có phong cách này.');
  const s = readJ(path.join(dir, 'style.json'), {}), x = readJ(path.join(dir, 'xuong-phim.json'), {});
  const hasStyle = fs.existsSync(path.join(dir, 'STYLE.md'));
  const rq = x.request ?? {}, fix = !!str(note, 2000) && hasStyle;
  const finish = !fix && hasStyle && !firstImg(dir, 'styleframe'); // lượt trước viết xong tài liệu nhưng chưa dựng được ảnh mẫu
  const abs = (p) => p.split(path.sep).join('/');
  const LIB = abs(engines.LEMO_LIB), D = abs(dir);
  const [W, H] = rq.aspect === '16:9' || (!rq.aspect && !/1920$/.test(s.size ?? '')) ? [1920, 1080] : [1080, 1920];
  const ref = firstImg(dir, 'tham-khao'), poster = firstImg(dir, 'styleframe');
  const base = s.based_on || rq.base || '';
  if (fix) {
    x.history = [...(x.history ?? []), { at: new Date().toISOString(), note: str(note, 2000) }].slice(-20);
    writeJ(path.join(dir, 'xuong-phim.json'), x);
  }
  const lines = [
    `# Phong cách của tôi — ${fix ? 'SỬA theo góp ý' : finish ? 'HOÀN THIỆN ảnh mẫu' : 'VIẾT MỚI'}: ${x.name || s.en} (\`${s.slug}\`)`, '',
    `- Thư mục phong cách (ghi thẳng vào đây): \`${D}\``,
    `- Thư viện lemo-opuscar (CHỈ ĐỌC, không sửa): \`${LIB}\` — hướng dẫn tạo phong cách riêng: \`${LIB}/MY-STYLES.md\` (mục "Where it lives", 3 "Write it down", 4 "Prove the look")`,
    base ? `- Cách bắt đầu: SỬA một phong cách thư viện — gốc \`${base}\`: đọc trọn \`${LIB}/styles/${base}/STYLE.md\`` : '- Cách bắt đầu: TỪ TRANG TRẮNG — tự chọn MỘT phong cách thư viện gần nhất làm "technique base" (chất liệu + engine gần nhất, KHÔNG chọn phong cách có `needs: image-generation`), tối đa 2 phong cách để mượn nước đi; ghi vào style.json `based_on` / `borrows`',
    `- Khung mặc định: ${W}×${H}${W < H ? ' (dọc 9:16 — phim mạng xã hội)' : ''}`,
    `- Dùng để làm phim: ${rq.use || '(người dùng không ghi)'}`,
    `- Người dùng muốn (yêu cầu gốc): ${rq.want || '(không có)'}`,
    `- Tên hiển thị tiếng Việt: ${x.name || s.en} · mô tả ngắn: ${x.blurb || ''}`,
    ref ? `- Ảnh tham khảo của người dùng: \`${abs(ref)}\` — xem ảnh, gọi tên 2–3 điều làm nó đẹp và đưa vào đúng mục của STYLE.md` : null,
    fix ? `\n## Góp ý lần này (làm đúng góp ý, giữ phần còn lại)\n\n${str(note, 2000)}\n` : null, '',
    '## Làm gì (chế độ không ai trả lời)',
    `1. Không hỏi lại: mọi quyết định lấy từ yêu cầu ở trên (người dùng đã duyệt qua form). Bỏ phần phỏng vấn (MY-STYLES §2), bỏ phim demo (§5) và bước xác nhận (§6) — phong cách ghi THẲNG vào \`${D}\`, không làm thư mục films/ hay bản nháp ở chỗ khác.`,
    finish ? '2. `STYLE.md`, `CHANGES.md`, `style.json` ĐÃ VIẾT XONG ở lượt trước — GIỮ NGUYÊN (đọc kỹ để dựng ảnh đúng), chỉ chỉnh STYLE.md nếu ảnh dựng ra cho thấy mô tả sai. Việc lượt này là bước 5.'
      : fix ? '2. Sửa `STYLE.md` theo góp ý (vẫn đủ các mục như thư viện), thêm dòng vào `CHANGES.md` (section · trước · giờ · vì sao), giữ `slug`.'
      : `2. Viết \`STYLE.md\` (tiếng Anh như thư viện, đủ các mục của STYLE.md gốc; dòng dưới tiêu đề ghi gốc như MY-STYLES §3${W < H ? ' + "Default size: 1080×1920."' : ''}), \`CHANGES.md\`, và bổ sung \`style.json\` (giữ nguyên \`slug\`, \`en\`, \`made_with\`; điền \`cn\`, \`line\` tiếng Anh một câu, \`line_cn\`, \`based_on\`, \`borrows\`, \`needs\` nếu gốc có).`,
    '3. Phim của xưởng: lời đọc + phụ đề tiếng Việt do xưởng ghép (giọng VieNeu, chừa ~22% chiều cao dưới cho phụ đề). Chữ trên hình tiếng Việt: font phải đủ dấu chồng (ắ, ể, ỗ…) — vd Be Vietnam Pro, Noto Serif, Times New Roman; KHÔNG dùng Georgia. Ghi các bẫy này vào mục Pitfalls.',
    `   Lệnh được phép: node / npx / sh / bash${engines.lemoPython() ? `, Python của lemo gọi bằng ĐƯỜNG DẪN ĐẦY ĐỦ \`${engines.lemoPython()} <script.py>\` (không gán biến kiểu P=…, không \`uv run\`)` : ''}; không git. Mã dựng của phong cách gốc (nếu có) ở \`${LIB}/styles/<gốc>/demo/\` — máy chủ đã lấy về trước; chỉ đọc + chép sang thư mục nháp.`,
    '4. Không tạo ảnh/video bằng AI: mọi thứ vẽ bằng code (như thư viện). Ảnh người dùng đưa (ảnh tham khảo) chỉ để tham khảo, không đưa vào phong cách trừ khi họ nói rõ.',
    poster && !fix ? '5. Người dùng đã có ảnh mẫu riêng (`styleframe.*`) — GIỮ NGUYÊN, không dựng ảnh mẫu mới.'
      : `5. Dựng ảnh mẫu (MY-STYLES §4 "Prove the look") bằng code vẽ thật, trong thư mục nháp \`${D}/.xp2/frame/\` (chép code từ thư viện sang đó, không sửa thư viện). Lưu \`${D}/styleframe.jpg\` (${W}×${H}).${rq.from === 'base' ? ' Thêm `styleframe-vs-base.jpg`: cùng khung đó dựng bằng phong cách gốc bên trái, bản mới bên phải (`core/render/sheet.py`).' : ''} Tự xem ảnh, sửa một lần nếu lệch STYLE.md.`,
    `6. Viết 3–5 câu tiếng Việt vào \`${D}/.xp2/ket-qua.md\` cho người dùng: phong cách này là gì, đã ${fix ? 'sửa gì theo góp ý' : 'chọn gốc nào và đổi những gì'}${finish ? ' (viết lại file này cho đúng — ảnh mẫu đã có)' : ''}, hợp làm phim gì, lưu ý khi dùng.`,
    '7. Cố xong trong 10–15 phút. Không để tiến trình nền chạy sau khi xong. Không commit, không Artifact/SendUserFile.', '',
  ];
  const f = path.join(dir, '.xp2', 'BRIEF.md');
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.rmSync(path.join(dir, '.xp2', 'ket-qua.md'), { force: true });
  fs.writeFileSync(f, `${lines.filter((l) => l != null).join('\n')}\n`);
  return { file: f, fix, finish };
}
// kiểm kết quả sau lượt AI
export function checkResult(slug) {
  const dir = dirOf(slug);
  const miss = [['STYLE.md', fs.existsSync(path.join(dir, 'STYLE.md'))], ['ảnh mẫu styleframe', !!firstImg(dir, 'styleframe')]].filter(([, ok]) => !ok).map(([n]) => n);
  const sj = readJ(path.join(dir, 'style.json'), null);
  if (!sj || sj.slug !== slug) miss.push('style.json (slug phải giữ nguyên)');
  engines.catalog({ refresh: true });
  return miss;
}
