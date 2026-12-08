#!/usr/bin/env node
// Bước cuối của bộ cài .exe (tools/windows/setup-installed.ps1 gọi bằng Node đi kèm), chạy lại bao nhiêu lần cũng được:
//   1. sửa .venv mang theo (xưởng + VieNeu) cho đúng thư mục cài (relocateVenv — bẫy TW #28);
//   2. tools/tts-vi/config.env trỏ VieNeu + model kèm bộ cài (giữ nguyên khoá Gemini nếu đã có);
//   3. thư mục phim thành phẩm (lần đầu: <thư mục cài>\Phim thành phẩm; đã chọn rồi thì giữ);
//   4. Claude Code: chưa có thì cài bằng npm đi kèm vào runtime\claude (cần mạng; mất mạng chỉ cảnh báo);
//   5. phong cách hình: kiểm phần kèm sẵn (lumreels), tải thư viện phong cách điện ảnh (lemo-opuscar); tuỳ chọn --tu-quay
//      (phần sửa video tự quay, ~6 GB, chỉ máy có card NVIDIA — đã bắt đầu cài một lần thì lần chạy lại tự làm tiếp);
//   6. --autostart: tự mở khi đăng nhập Windows; 7. kiểm tra (doctor) + đọc thử một câu.
// Mã thoát 1 nếu phần bắt buộc chưa xong.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { ROOT, RUNTIME, IS_WIN, which, spawnBin, relocateVenv, ttsVi, spawnBinSync } from '../platform.mjs';
import { setOutputDir, defaultOutputDir, lumreelsDir, lemoLibDir, CONF_DIR } from '../output.mjs';

// dùng chung cho bộ cài macOS (.pkg, tools/mac/postinstall gọi): khác nhau ở chỗ đặt python / npm / claude
const venvPy = (v) => path.join(v, IS_WIN ? 'Scripts/python.exe' : 'bin/python');
const NPM_CLI = path.join(RUNTIME, IS_WIN ? 'node/node_modules/npm/bin/npm-cli.js' : 'node/lib/node_modules/npm/bin/npm-cli.js');
const CLAUDE_BIN = path.join(RUNTIME, IS_WIN ? 'claude/claude.cmd' : 'claude/bin/claude');

const arg = (k) => process.argv.includes(`--${k}`);
const say = (m) => console.log(`\n== ${m}`);
const ok = (m) => console.log(`  OK  ${m}`);
const warn = (m) => console.log(`  !   ${m}`);
let failed = 0;
const fail = (m) => { console.log(`  X   ${m}`); failed++; };
const fwd = (p) => p.replace(/\\/g, '/');

function run(cmd, args, opts = {}) {
  return new Promise((res) => {
    const bin = which(cmd) ?? cmd;
    const p = spawnBin(bin, args, { cwd: ROOT, windowsHide: true, ...opts });
    const on = (d) => { for (const l of d.toString().split(/\r?\n/)) if (l.trim()) console.log(`    ${l}`); };
    p.stdout?.on('data', on);
    p.stderr?.on('data', on);
    p.on('error', (e) => { console.log(`    ${e.message}`); res(1); });
    p.on('close', (c) => res(c ?? 1));
  });
}

// 1. Python mang theo
say('Python kem bo cai');
const VN = path.join(ROOT, 'VieNeu-TTS');
relocateVenv(path.join(ROOT, '.venv'), path.join(RUNTIME, 'python'));
relocateVenv(path.join(VN, '.venv'), path.join(VN, '.python'));
for (const [name, py] of [['xưởng (âm thanh, tư liệu)', venvPy(path.join(ROOT, '.venv'))], ['VieNeu', venvPy(path.join(VN, '.venv'))]]) {
  const r = spawnBinSync(py, ['-c', 'print("ok")'], { encoding: 'utf8', windowsHide: true, timeout: 60000 });
  if (r.status === 0) ok(`Python ${name}`); else fail(`Python ${name} không chạy: ${(r.stderr || r.error?.message || '').slice(0, 200)}`);
}

// 2. config.env của tts-vi
say('Giong doc VieNeu');
{
  const cfg = path.join(ROOT, 'tools/tts-vi/config.env');
  const hf = path.join(ROOT, 'hf-cache');
  let text = fs.existsSync(cfg) ? fs.readFileSync(cfg, 'utf8') : fs.readFileSync(path.join(ROOT, 'tools/tts-vi/config.example.env'), 'utf8');
  const set = (k, v) => { text = new RegExp(`^${k}=`, 'm').test(text) ? text.replace(new RegExp(`^${k}=.*$`, 'm'), `${k}=${v}`) : `${k}=${v}\n${text}`; };
  set('VIENEU_DIR', fwd(VN));
  set('HF_HOME', fwd(hf));
  fs.writeFileSync(cfg, text);
  ok(`config.env: VieNeu ${VN}, model ${hf}`);
}

// 3. thư mục phim
say('Thu muc phim thanh pham');
try {
  const cur = JSON.parse(fs.readFileSync(path.join(CONF_DIR, 'settings.json'), 'utf8')).outputDir;
  if (cur) ok(`giữ thư mục đã chọn: ${cur}`);
  else throw 0;
} catch { ok(setOutputDir(IS_WIN ? path.join(ROOT, 'Phim thành phẩm') : defaultOutputDir())); }

// 4. Claude Code
say('Claude Code (nut AI tren trang)');
if (which('claude')) ok(`đã có: ${which('claude')}`);
else {
  console.log('  Tai Claude Code (khoang 200 MB)...');
  const code = await run(process.execPath, [NPM_CLI, 'install', '-g', '--prefix', path.join(RUNTIME, 'claude'), '--no-fund', '--no-audit', '--allow-scripts=@anthropic-ai/claude-code', '@anthropic-ai/claude-code']);
  if (code === 0 && fs.existsSync(CLAUDE_BIN)) {
    process.env.PATH = `${path.dirname(CLAUDE_BIN)}${path.delimiter}${process.env.PATH}`; // bước kiểm tra bên dưới thấy ngay
    ok('đã cài vào runtime/claude');
  }
  else warn('chưa cài được Claude Code (kiểm tra mạng rồi chạy lại "Xưởng phim v2 - cài lại thành phần"). Phần dựng phim vẫn dùng được.');
}
console.log(IS_WIN ? '  Lan dau: mo "Claude Code - dang nhap" trong menu Start (hoac go: claude roi /login).' : '  Lan dau: mo Terminal, chay /Users/Shared/XuongPhimV2/tools/mac/claude-login.command (go /login).');

// 5. phong cách hình. Bộ cài không nêu tên nguồn (người dùng thấy đây là phong cách của Xưởng phim); ghi công nằm trong ứng dụng.
//   - 140+ phong cách dựng sẵn (LumReels, MIT) kèm luôn trong bộ cài: <thư mục cài>\lumreels, có trình duyệt dựng hình riêng;
//   - thư viện phong cách điện ảnh (lemo-opuscar): tài liệu CC BY-NC → KHÔNG đóng gói, luôn tải từ nguồn gốc lúc cài
//     vào <thư mục cài>\lemo-opuscar (sparse như máy gốc: bỏ phim mẫu, trang tự lấy khi xem);
//   - --tu-quay: phần sửa video tự quay (~6 GB) — chỉ khi máy có card NVIDIA (bộ cài đã chặn, ở đây kiểm lại).
const lumOk = () => fs.existsSync(path.join(lumreelsDir(), 'server', 'server.mjs'));
say('Phong cach hinh dung san');
if (lumOk()) ok(`có sẵn: ${lumreelsDir()}`);
else if (IS_WIN) fail(`thiếu ${path.join(ROOT, 'lumreels')} — chạy lại bộ cài`);
else warn('bản macOS chưa kèm nhóm phong cách này');
{
  say('Thu vien phong cach dien anh (99 phong cach, tai khi cai)');
  const cur = lemoLibDir(), lib = path.join(ROOT, 'lemo-opuscar');
  const git = (a) => run('git', a, { env: { ...process.env, MSYS_NO_PATHCONV: '1', GIT_TERMINAL_PROMPT: '0' } });
  if (fs.existsSync(path.join(cur, 'styles'))) ok(`có sẵn: ${cur}`);
  // macOS: /usr/bin/git chỉ là lối vào Xcode CLT — chưa cài CLT thì gọi git sẽ bật hộp thoại, không chạy
  else if (!which('git') || (process.platform === 'darwin' && spawnBinSync('xcode-select', ['-p'], { windowsHide: true }).status !== 0)) warn('máy chưa có git (macOS: xcode-select --install) — chạy lại "cài lại thành phần" sau.');
  else {
    fs.rmSync(lib, { recursive: true, force: true }); // lần trước tải dở
    let code = await git(['clone', '--quiet', '--filter=blob:none', '--no-checkout', 'https://github.com/lemomo-ai/lemo-opuscar.git', lib]);
    if (code === 0) code = await git(['-C', lib, 'sparse-checkout', 'set', '--no-cone', '/*', '!/styles/*/demo/', '!/styleboard/', '!/docs/frames/', '!/docs/cover.jpg']);
    if (code === 0) code = await git(['-C', lib, 'checkout', '--quiet']);
    if (code === 0 && fs.existsSync(path.join(lib, 'styles'))) ok(`đã tải: ${lib}`);
    else { fs.rmSync(lib, { recursive: true, force: true }); warn('chưa tải được (kiểm tra mạng rồi chạy lại "Xưởng phim v2 - cài lại thành phần").'); }
  }
}
const hasNvidia = () => {
  if (process.env.XUONG_TEST_NO_NVIDIA === '1') return false; // kiểm thử nhánh từ chối trên máy có card
  if (spawnBinSync('nvidia-smi', ['-L'], { windowsHide: true, timeout: 20000 }).status === 0) return true;
  const r = spawnBinSync('powershell.exe', ['-NoProfile', '-Command', '(Get-CimInstance Win32_VideoController).Name -join "|"'], { encoding: 'utf8', windowsHide: true, timeout: 30000 });
  return /nvidia/i.test(r.stdout ?? '');
};
if (arg('tu-quay') || (IS_WIN && fs.existsSync(path.join(lumreelsDir(), 'edit', '.venv')))) {
  say('Sua video tu quay (tai ~6 GB, 10-30 phut)');
  const dir = lumreelsDir();
  if (!IS_WIN || !hasNvidia()) fail('máy không có card đồ hoạ NVIDIA — phần sửa video tự quay cần card NVIDIA, không cài trên máy này.');
  else if (!lumOk()) fail('thiếu phần phong cách dựng sẵn — chạy lại bộ cài.');
  else if (fs.existsSync(path.join(dir, 'edit', '.venv', '.lumedit-ready.json'))) ok('đã có');
  else {
    // Python 3.12 kèm bộ cài (gốc của .venv xưởng) — edit/setup.mjs tạo venv riêng từ nó, không đụng Python của máy
    const home = (fs.readFileSync(path.join(ROOT, '.venv', 'pyvenv.cfg'), 'utf8').match(/^home\s*=\s*(.+)$/m) ?? [])[1]?.trim();
    const py = home && path.join(home, 'python.exe');
    const code = await run(process.execPath, ['edit/setup.mjs'], { cwd: dir, env: { ...process.env, ...(py && fs.existsSync(py) ? { LUMEDIT_PYTHON: py } : {}) } });
    if (code === 0) ok('đã cài'); else fail(`cài chưa xong (mã ${code}) — kiểm tra mạng rồi chạy lại "Xưởng phim v2 - cài lại thành phần".`);
  }
}

// 6. tự mở khi đăng nhập
if (arg('autostart')) {
  say('Tu mo khi dang nhap Windows');
  const code = await run(process.execPath, ['tools/autostart.mjs', 'on']);
  if (code === 0) ok('đã bật'); else warn('chưa bật được — bật lại ở trang Thiết lập.');
}

// 7. kiểm tra
say('Kiem tra');
const { checks } = await import('../doctor.mjs');
for (const c of checks().list.filter((x) => x.id !== 'skill')) {
  if (c.ok) ok(c.label); else if (c.need) fail(c.label); else warn(`${c.label} (chưa có)`);
}
if (!failed) {
  const t = ttsVi();
  const wav = path.join(os.tmpdir(), `xuong-thu-${Date.now()}.wav`);
  const code = t ? await run(t.cmd, [...t.pre, 'Xin chào, Xưởng phim đã cài xong.', '-o', wav, '--engine', 'vieneu'], { env: { ...process.env, HF_HUB_OFFLINE: '1' } }) : 1;
  if (code === 0 && fs.existsSync(wav)) ok('đọc thử một câu bằng VieNeu'); else fail('đọc thử bằng VieNeu lỗi');
  fs.rmSync(wav, { force: true });
}
console.log(failed ? `\nCon ${failed} muc chua xong (dong X o tren).` : `\nXong. Mo Xuong phim v2: bieu tuong tren man hinh / menu Start, hoac http://localhost:4730`);
process.exitCode = failed ? 1 : 0;
