// Chép bộ MISA Design System (MDS 2.0) vào web/mds/ cho trang web Xưởng phim (vanilla JS, không bundler):
//   tokens.css (nguyên văn) · fonts Inter Variable (nguyên văn) · icons.js (registry icon Tabler stroke 1.5 → window.MDS_ICONS)
// Nguồn: skill misa-design-system (mặc định ~/.claude/skills/misa-design-system, đổi bằng MDS_DIR).
// Chạy: node tools/mds-sync.mjs   — chạy lại khi skill MDS cập nhật. KHÔNG sửa tay các file trong web/mds/.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const SRC = process.env.MDS_DIR || path.join(os.homedir(), '.claude', 'skills', 'misa-design-system');
const OUT = path.join(ROOT, 'web', 'mds');
if (!fs.existsSync(path.join(SRC, 'assets', 'tokens.css'))) { console.error(`Không thấy bộ MDS ở ${SRC} (đặt MDS_DIR).`); process.exit(1); }
fs.mkdirSync(path.join(OUT, 'fonts'), { recursive: true });
for (const f of ['tokens.css']) fs.copyFileSync(path.join(SRC, 'assets', f), path.join(OUT, f));
for (const f of ['inter.css', 'InterVariable.woff2', 'InterVariable-Italic.woff2']) fs.copyFileSync(path.join(SRC, 'assets', 'fonts', f), path.join(OUT, 'fonts', f));
const { ICON_REGISTRY } = await import(pathToFileURL(path.join(SRC, 'ui', 'components', 'iconRegistry.generated.js')).href);
fs.writeFileSync(path.join(OUT, 'icons.js'), `// Sinh bởi tools/mds-sync.mjs từ iconRegistry.generated.js của MDS — không sửa tay.\nwindow.MDS_ICONS = ${JSON.stringify(ICON_REGISTRY)};\n`);
console.log(`MDS → ${path.relative(ROOT, OUT)}: tokens.css, fonts/, icons.js (${Object.keys(ICON_REGISTRY).length} icon)`);
