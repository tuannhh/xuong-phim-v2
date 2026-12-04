// Sinh docs/phong-cach.md: danh mục thư viện phong cách chung của Xưởng phim v2 (Xưởng phim + Của tôi + LumReels + lemo-opuscar).
// Đọc thẳng từ thư viện trên máy + nhãn ở data/phong-cach.json. Chạy lại khi thư viện cập nhật: pnpm styles
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ROOT } from './lib.mjs';
import { isMain } from './platform.mjs';
import { catalog, CATS, LOOKS, TOPICS, LUMREELS_DIR, LEMO_LIB, MY_STYLES, LEMO_CREDIT } from './engines.mjs';

export function buildStylesDoc() {
  const c = catalog({ refresh: true });
  const cell = (s) => String(s ?? '').replace(/\|/g, '/').replace(/\s+/g, ' ').trim();
  const tags = (s) => [...(s.look ?? []).map((k) => LOOKS[k]), ...(s.topics ?? []).map((k) => TOPICS[k])].filter(Boolean).join(', ');
  const home = (p) => String(p).replace(os.homedir(), '~'); // không ghi tên tài khoản máy vào tài liệu trong repo
  const mine = c.lemo.filter((s) => s.cat === 'cua-toi'), lemo = c.lemo.filter((s) => s.cat !== 'cua-toi');
  const out = ['# Thư viện phong cách — Xưởng phim v2', '',
    `Sinh tự động bởi \`pnpm styles\` — đừng sửa tay (nhãn và tên tiếng Việt sửa ở \`data/phong-cach.json\`). LumReels: \`${home(LUMREELS_DIR)}\` · lemo-opuscar: \`${home(LEMO_LIB)}\` · phong cách của tôi: \`${home(MY_STYLES)}\`.`,
    'Người dùng chọn ở trang web: "+ Series mới" mở thư viện (lọc theo Loại / Chất liệu / Làm phim về) → chọn → điền đề bài. Lưu ở `brief.engine` + `brief.look` → `bible.engine` + `bible.style` (Xưởng phim: `brief.style`).', '',
    `Loại: ${Object.values(CATS).join(' · ')}. Chất liệu: ${Object.values(LOOKS).join(' · ')}. Làm phim về: ${Object.values(TOPICS).join(' · ')}.`, '',
    `## Xưởng phim (\`engine: "remotion"\`) — ${c.remotion.length}`, '', '| Mã | Phong cách | Mô tả |', '|---|---|---|',
    ...c.remotion.map((s) => `| \`${s.id}\` | ${cell(s.name)} | ${cell(s.blurb)} |`),
    '', `## Của tôi (\`engine: "lemo"\`, mã \`my/<slug>\`) — ${mine.length}`, '', '| Mã | Phong cách | Dựa trên |', '|---|---|---|',
    ...mine.map((s) => `| \`${s.id}\` | ${cell(s.name)} | ${s.basedOn ? `\`${s.basedOn}\`` : ''} |`),
    '', `## LumReels (\`engine: "lumreels"\`) — ${c.lumreels.length}`, '', 'AI của LumReels viết cảnh HTML/SVG/WebGL theo bản mô tả mẫu, tự kiểm khung xem thử rồi render; nhạc + SFX khớp chuyển động. "Giọng" = cách dùng giọng mặc định của phong cách (một người dẫn / không lời — chữ trên hình + nhạc); người dùng đổi được ở form, giọng luôn là VieNeu. Độ khó 2–5.', '',
    '| Mã | Phong cách | Loại | Nhãn | Giọng | Khó |', '|---|---|---|---|---|---|'];
  for (const s of c.lumreels) out.push(`| \`${s.id}\` | ${cell(s.name)} | ${CATS[s.cat] ?? s.cat} | ${cell(tags(s))} | ${cell(s.voiceText)} | ${s.difficulty} |`);
  out.push('', `## lemo-opuscar (\`engine: "lemo"\`) — ${lemo.length}`, '', 'Claude đạo diễn theo `STYLE.md` của phong cách (đọc trên máy, không chép vào repo), dựng bằng công cụ `core/` của thư viện — 30–60 phút/tập. ✦ = cần AI tạo ảnh → xưởng không dùng. 📁 = cần tư liệu thật. ↕ = STYLE.md có bố cục dọc 9:16.', `${LEMO_CREDIT}.`, '');
  let g = '';
  for (const s of lemo) {
    if (s.group !== g) { g = s.group; out.push('', `### ${g}`, '', '| Mã | Phong cách | Nhãn | Giọng | Mô tả |', '|---|---|---|---|---|'); }
    out.push(`| \`${s.id}\` | ${cell(s.name)}${s.needsImages ? ' ✦' : ''}${s.needsMaterial ? ' 📁' : ''}${s.vertical ? ' ↕' : ''}${s.verticalTest ? ` (thử dọc: ${{ hop: 'hợp', 'tam-duoc': 'tạm được', 'khong-hop': 'không hợp' }[s.verticalTest.verdict] ?? s.verticalTest.verdict})` : ''} | ${cell(tags(s))} | ${cell(s.voiceText)} | ${cell(s.blurb)} |`);
  }
  fs.writeFileSync(path.join(ROOT, 'docs/phong-cach.md'), out.join('\n') + '\n');
  return { remotion: c.remotion.length, mine: mine.length, lumreels: c.lumreels.length, lemo: lemo.length };
}
if (isMain(import.meta.url)) { const r = buildStylesDoc(); console.log(`phong cách: Xưởng phim ${r.remotion} · của tôi ${r.mine} · LumReels ${r.lumreels} · lemo-opuscar ${r.lemo} → docs/phong-cach.md`); }
