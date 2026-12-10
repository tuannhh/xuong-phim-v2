// Tiện ích chạy đa nền tảng (macOS · Linux · Windows) dùng chung cho tools/.
//  - isMain(import.meta.url): thay cho `import.meta.url === file://${process.argv[1]}` (sai trên Windows: file:///C:/…)
//  - which(bin): tìm lệnh trong PATH (Windows: .exe/.cmd, tự lần theo shim npm/pnpm tới .exe hoặc .js thật)
//  - spawnBin / spawnBinSync: chạy lệnh đã `which` (script .js → chạy bằng node, .cmd → cmd.exe) mà không cần shell
//  - ttsVi(): lệnh tts-vi (Windows: gọi thẳng python của VieNeu theo tools/tts-vi/config.env, không cần file thực thi)
// Import file này sớm: nó đặt PYTHONUTF8=1 để các script Python in được tiếng Việt khi chạy qua ống (Windows mặc định cp1252).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const IS_WIN = process.platform === 'win32';
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

process.env.PYTHONUTF8 ??= '1';
process.env.PYTHONIOENCODING ??= 'utf-8';

const real = (p) => { try { return fs.realpathSync.native(p); } catch { return path.resolve(p); } };
const norm = (p) => (IS_WIN ? p.toLowerCase() : p);

/** true khi file này là script đang được chạy trực tiếp (node file.mjs), không phải được import. */
export const isMain = (metaUrl) => !!process.argv[1] && norm(real(fileURLToPath(metaUrl))) === norm(real(process.argv[1]));

const isFile = (p) => { try { return fs.statSync(p).isFile(); } catch { return false; } };
const SCRIPT = /\.(c|m)?js$/i;
const SHELL = /\.(cmd|bat)$/i;

// shim .cmd của npm/pnpm: dòng cuối có "%dp0%\đường\dẫn\tới\claude.exe | cli.js" → trả về file thật
function resolveShim(p) {
  if (!SHELL.test(p)) return p;
  let txt = '';
  try { txt = fs.readFileSync(p, 'utf8'); } catch { return p; }
  const hits = [...txt.matchAll(/"%~?dp0%?\\([^"]+?\.(?:exe|c?js|mjs))"/gi)];
  if (!hits.length) return p;
  const target = path.join(path.dirname(p), hits[hits.length - 1][1]);
  return isFile(target) ? target : p;
}

/** Đường dẫn đầy đủ của lệnh `bin` (hoặc null). Trên Windows có thể trả về .exe, .js (chạy bằng node) hoặc .cmd. */
export function which(bin) {
  if (!bin) return null;
  if (path.isAbsolute(bin)) return isFile(bin) ? resolveShim(bin) : null;
  const dirs = (process.env.PATH ?? process.env.Path ?? '').split(path.delimiter).filter(Boolean);
  const exts = IS_WIN ? ['.exe', '.cmd', '.bat', '.com'] : [''];
  for (const d of dirs)
    for (const e of exts) {
      const p = path.join(d, bin + e);
      if (isFile(p)) return IS_WIN ? resolveShim(p) : p;
    }
  return null;
}

// [lệnh, đối số] thực sự cần gọi cho `bin` (script .js → node; .cmd/.bat → cmd.exe)
export function cmdOf(bin, args = []) {
  if (SCRIPT.test(bin)) return [process.execPath, [bin, ...args]];
  if (IS_WIN && SHELL.test(bin)) return [process.env.ComSpec || 'cmd.exe', ['/d', '/s', '/c', bin, ...args]];
  return [bin, args];
}
export const spawnBin = (bin, args = [], opts = {}) => { const [c, a] = cmdOf(bin, args); return spawn(c, a, opts); };
export const spawnBinSync = (bin, args = [], opts = {}) => { const [c, a] = cmdOf(bin, args); return spawnSync(c, a, opts); };

// đọc tools/tts-vi/config.env (KEY=VALUE, # là chú thích)
function ttsConfig() {
  const cfg = {};
  try {
    for (const line of fs.readFileSync(path.join(ROOT, 'tools/tts-vi/config.env'), 'utf8').split(/\r?\n/))
      if (line.trim() && !line.trimStart().startsWith('#') && line.includes('=')) { const i = line.indexOf('='); cfg[line.slice(0, i).trim()] = line.slice(i + 1); }
  } catch {}
  return cfg;
}

/** Lệnh sinh giọng: { cmd, pre } — chạy `cmd ...pre ...đốiSố`. null nếu chưa cài tts-vi. */
export function ttsVi() {
  const direct = () => { const p = which('tts-vi'); return p && !SHELL.test(p) && !/\.ps1$/i.test(p) ? { cmd: p, pre: [] } : null; };
  const viaConfig = () => {
    let dir = ttsConfig().VIENEU_DIR?.trim();
    if (!dir) return null;
    if (dir === '~' || dir.startsWith('~/')) dir = path.join(os.homedir(), dir.slice(1));
    const py = [path.join(dir, '.venv/Scripts/python.exe'), path.join(dir, '.venv/bin/python')].find(isFile);
    return py ? { cmd: py, pre: ['-X', 'utf8', '-I', path.join(ROOT, 'tools/tts-vi/tts_vi.py')] } : null;
  };
  return (IS_WIN ? viaConfig() ?? direct() : direct() ?? viaConfig());
}

/** Chạy lệnh trong thư mục rồi trả stdout dòng đầu, hoặc null nếu lỗi/không có. */
export function probe(name, args = []) {
  const bin = which(name);
  if (!bin) return null;
  const r = spawnBinSync(bin, args, { encoding: 'utf8', timeout: 15000 });
  return r.status === 0 ? (r.stdout || r.stderr || '').trim().split('\n')[0] : null;
}

// ───────── Windows: tiến trình mở từ biểu tượng / tác vụ cũ mang PATH cũ → phần mềm vừa cài (winget ffmpeg, Node, Claude Code
// bằng npm -g) chưa thấy tới khi khởi động lại máy (bẫy TW #26, #39). Bổ sung PATH đang lưu trong registry (máy + người dùng),
// thư mục Links/Packages của winget, nơi npm -g và bộ cài riêng của Anthropic đặt claude. Chỉ THÊM vào cuối, không bỏ gì.
// Khoá registry viết bằng String.raw (chuỗi thường làm mất dấu \ → đọc sai khoá: lỗi thật của TW 1.0.1). Tắt: XUONG_NO_PATH_FIX=1.
function regPath(key) {
  const reg = path.join(process.env.SystemRoot ?? 'C:/Windows', 'System32', 'reg.exe');
  const r = spawnSync(reg, ['query', key, '/v', 'Path'], { encoding: 'utf8', windowsHide: true, timeout: 5000 });
  const m = /^\s*Path\s+REG_(?:EXPAND_)?SZ\s+(.*)$/im.exec(r.stdout || '');
  return m ? m[1].trim().replace(/%([^%]+)%/g, (all, v) => process.env[v] ?? all) : '';
}
function wingetBins() {
  const pk = path.join(process.env.LOCALAPPDATA ?? path.join(os.homedir(), 'AppData/Local'), 'Microsoft/WinGet/Packages');
  const out = [];
  let dirs = [];
  try { dirs = fs.readdirSync(pk).filter((d) => /^Gyan\.FFmpeg/i.test(d)); } catch { return out; }
  for (const d of dirs) {
    let subs = [];
    try { subs = fs.readdirSync(path.join(pk, d)); } catch { continue; }
    for (const s of subs) { const b = path.join(pk, d, s, 'bin'); if (isFile(path.join(b, 'ffmpeg.exe'))) out.push(b); }
  }
  return out;
}
export function fixWinPath() {
  if (!IS_WIN) return [];
  const cur = (process.env.PATH ?? process.env.Path ?? '').split(';').filter(Boolean);
  const key = (p) => p.toLowerCase().replace(/[\\/]+$/, '');
  const seen = new Set(cur.map(key));
  const local = process.env.LOCALAPPDATA ?? path.join(os.homedir(), 'AppData/Local');
  const extra = [
    ...regPath(String.raw`HKLM\SYSTEM\CurrentControlSet\Control\Session Manager\Environment`).split(';'),
    ...regPath(String.raw`HKCU\Environment`).split(';'),
    path.join(local, 'Microsoft/WinGet/Links'), path.join(process.env.ProgramFiles ?? 'C:/Program Files', 'nodejs'), ...wingetBins(),
    path.join(process.env.APPDATA ?? path.join(os.homedir(), 'AppData/Roaming'), 'npm'), path.join(os.homedir(), '.local', 'bin'),
    // thư mục hệ thống: nhiều chỗ gọi thẳng powershell.exe, reg.exe, schtasks.exe
    path.join(process.env.SystemRoot ?? 'C:/Windows', 'System32'), path.join(process.env.SystemRoot ?? 'C:/Windows', 'System32', 'WindowsPowerShell', 'v1.0'),
  ].map((p) => p.trim()).filter((p) => p && !p.includes('%') && !seen.has(key(p)) && fs.existsSync(p));
  const add = [...new Set(extra)];
  if (add.length) process.env.PATH = [...cur, ...add].join(';');
  return add;
}
if (IS_WIN && process.env.XUONG_NO_PATH_FIX !== '1') fixWinPath();

// ───────── Bản cài bằng bộ cài .exe (tools/windows/build-installer.mjs): phần mềm đi kèm nằm trong thư mục ứng dụng.
// Đứng ĐẦU PATH, thắng bản cài ngoài (kể cả link winget hỏng — bẫy TW #27): bin (ffmpeg, ffprobe, uv), runtime\node (Node + npm),
// runtime\git\cmd (MinGit), runtime\pnpm, runtime\claude (Claude Code cài lúc cài đặt bằng npm đi kèm).
export const RUNTIME = path.join(ROOT, 'runtime');
// (macOS — bộ cài .pkg, tools/mac/build-pkg.mjs: runtime/node/bin, runtime/pnpm/bin, runtime/claude/bin; không kèm git)
const bundledDirs = (IS_WIN ? [
  [path.join(ROOT, 'bin'), 'ffmpeg.exe'],
  [path.join(RUNTIME, 'node'), 'node.exe'],
  [path.join(RUNTIME, 'git', 'cmd'), 'git.exe'],
  [path.join(RUNTIME, 'pnpm'), 'pnpm.cmd'],
  [path.join(RUNTIME, 'claude'), 'claude.cmd'],
] : [
  [path.join(ROOT, 'bin'), 'ffmpeg'],
  [path.join(RUNTIME, 'node', 'bin'), 'node'],
  [path.join(RUNTIME, 'pnpm', 'bin'), 'pnpm'],
  [path.join(RUNTIME, 'claude', 'bin'), 'claude'],
]).filter(([d, f]) => isFile(path.join(d, f))).map(([d]) => d);
export const BUNDLED = isFile(path.join(RUNTIME, 'node', IS_WIN ? 'node.exe' : path.join('bin', 'node')));
if (bundledDirs.length) {
  const low = new Set(bundledDirs.map((d) => d.toLowerCase()));
  const cur = (process.env.PATH ?? process.env.Path ?? '').split(path.delimiter).filter((p) => p && !low.has(p.toLowerCase()));
  process.env.PATH = [...bundledDirs, ...cur].join(path.delimiter);
}
// Python đi kèm (runtime\python, do uv quản lý) cho .venv âm thanh/tư liệu: `uv run --project` dùng đúng nó, không tự tải Python
// hay khoá lại thư viện (máy cài không cần mạng cho phần này).
if (fs.existsSync(path.join(RUNTIME, 'python'))) {
  process.env.UV_PYTHON_INSTALL_DIR ??= path.join(RUNTIME, 'python');
  process.env.UV_PYTHON_PREFERENCE ??= 'only-managed';
  process.env.UV_PYTHON_DOWNLOADS ??= 'never';
  process.env.UV_FROZEN ??= '1';
}

/** Chữ không dấu: cửa sổ lệnh của bộ cài dùng font thiếu ư, ệ, ✓… (bẫy TW #25) */
export const ascii = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
  .replace(/[✓✔]/g, 'OK').replace(/[✗✘]/g, 'X').replace(/⚠/g, '!').replace(/→/g, '->').replace(/…/g, '...')
  .replace(/[—–]/g, '-').replace(/[·•]/g, '-').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[^\x00-\x7f]/g, '?');
// tools/windows/setup-installed.ps1 đặt XUONG_ASCII=1: mọi dòng in ra (cả tiến trình con qua console.log) thành không dấu
if (process.env.XUONG_ASCII === '1') {
  for (const st of [process.stdout, process.stderr]) {
    const write = st.write.bind(st);
    st.write = (chunk, ...rest) => write(typeof chunk === 'string' ? ascii(chunk) : chunk, ...rest);
  }
}

/** venv mang theo được (bộ cài): sửa dòng `home` của pyvenv.cfg theo nơi cài, và (Windows) thay python.exe "trampoline" của uv
 *  — ghi cứng đường dẫn Python lúc đóng gói, sửa pyvenv.cfg không ăn thua (bẫy TW #28) — bằng python.exe/pythonw.exe + DLL thật.
 *  `venv` = thư mục .venv, `pyRoot` = thư mục chứa các cpython-* do uv tải. Trả true nếu đã sửa. */
export function relocateVenv(venv, pyRoot) {
  const cfg = path.join(venv, 'pyvenv.cfg');
  if (!fs.existsSync(pyRoot) || !fs.existsSync(cfg)) return false;
  const exe = IS_WIN ? 'python.exe' : path.join('bin', 'python3');
  const full = (d) => (/^cpython-\d+\.\d+\.\d+/.test(d) ? 1 : 0); // ưu tiên thư mục có số bản đầy đủ hơn junction cpython-3.12-…
  const base = fs.readdirSync(pyRoot).filter((d) => /^cpython-/i.test(d)).sort((x, y) => full(y) - full(x))
    .map((d) => path.join(pyRoot, d)).find((d) => isFile(path.join(d, exe)));
  if (!base) return false;
  let changed = false;
  const txt = fs.readFileSync(cfg, 'utf8');
  const next = txt.replace(/^home\s*=.*$/m, () => `home = ${IS_WIN ? base : path.join(base, 'bin')}`);
  if (next !== txt) { fs.writeFileSync(cfg, next); changed = true; }
  if (IS_WIN) {
    const scripts = path.join(venv, 'Scripts');
    for (const f of fs.readdirSync(base).filter((x) => /^pythonw?\.exe$/i.test(x) || /\.dll$/i.test(x))) {
      const src = path.join(base, f), dst = path.join(scripts, f);
      if (!(isFile(dst) && fs.statSync(dst).size === fs.statSync(src).size)) { fs.copyFileSync(src, dst); changed = true; }
    }
  } else {
    // macOS/Linux: .venv/bin/python* là symlink TUYỆT ĐỐI tới Python lúc đóng gói → trỏ lại Python ở nơi cài
    const bin = path.join(venv, 'bin');
    const target = ['python3.12', 'python3.13', 'python3.11', 'python3'].map((f) => path.join(base, 'bin', f)).find(isFile);
    for (const f of fs.readdirSync(bin).filter((x) => /^python(3(\.\d+)?)?$/.test(x))) {
      const p = path.join(bin, f);
      let cur = null;
      try { cur = fs.readlinkSync(p); } catch { continue; } // không phải symlink: để nguyên
      if (target && cur !== target) { fs.rmSync(p, { force: true }); fs.symlinkSync(target, p); changed = true; }
    }
  }
  return changed;
}

/** tar giải nén được zip/7z: Windows dùng đúng tar.exe (bsdtar) của hệ thống — tar của Git (GNU) hiểu "D:\..." là máy ở xa (bẫy TW #23) */
const SYS_TAR = path.join(process.env.SystemRoot ?? 'C:/Windows', 'System32', 'tar.exe');
export const TAR = IS_WIN && isFile(SYS_TAR) ? SYS_TAR : 'tar';
