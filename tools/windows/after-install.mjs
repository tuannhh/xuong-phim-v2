#!/usr/bin/env node
// Bước cuối của bộ cài .exe (tools/windows/setup-installed.ps1 gọi bằng Node đi kèm), chạy lại bao nhiêu lần cũng được:
//   1. sửa .venv mang theo (xưởng + VieNeu) cho đúng thư mục cài (relocateVenv — bẫy TW #28);
//   2. tools/tts-vi/config.env trỏ VieNeu + model kèm bộ cài (giữ nguyên khoá Gemini nếu đã có);
//   3. thư mục phim thành phẩm (lần đầu: <thư mục cài>\Phim thành phẩm; đã chọn rồi thì giữ);
//   4. Claude Code: chưa có thì cài bằng npm đi kèm vào runtime\claude (cần mạng; mất mạng chỉ cảnh báo);
//   5. tuỳ chọn: --lumreels (bộ cài chính thức của LumReels), --lumedit (phần sửa video tự quay của LumReels, ~6 GB),
//      --lemo (thư viện phong cách lemo-opuscar vào ~/lemo-opuscar);
//   6. --autostart: tự mở khi đăng nhập Windows; 7. kiểm tra (doctor) + đọc thử một câu.
// Mã thoát 1 nếu phần bắt buộc chưa xong.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { ROOT, RUNTIME, IS_WIN, which, spawnBin, relocateVenv, ttsVi, spawnBinSync } from '../platform.mjs';
import { setOutputDir, defaultOutputDir, lumreelsDir, CONF_DIR } from '../output.mjs';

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
  if (code === 0 && fs.existsSync(CLAUDE_BIN)) ok('đã cài vào runtime/claude');
  else warn('chưa cài được Claude Code (kiểm tra mạng rồi chạy lại "Xưởng phim v2 - cài lại thành phần"). Phần dựng phim vẫn dùng được.');
}
console.log(IS_WIN ? '  Lan dau: mo "Claude Code - dang nhap" trong menu Start (hoac go: claude roi /login).' : '  Lan dau: mo Terminal, chay /Users/Shared/XuongPhimV2/tools/mac/claude-login.command (go /login).');

// 5. tuỳ chọn
const lumOk = () => fs.existsSync(path.join(lumreelsDir(), 'server', 'server.mjs'));
if ((arg('lumreels') || arg('lumedit')) && !IS_WIN) warn('LumReels: bộ cài tự động chỉ có cho Windows — trên Mac cài theo README của LumReels (github.com/lumtekvn/lumreels).');
if ((arg('lumreels') || arg('lumedit')) && IS_WIN) {
  say('LumReels (140+ phong cach LumReels)');
  if (lumOk()) ok(`đã có: ${lumreelsDir()}`);
  else {
    // bộ cài chính thức của LumReels (MIT, github.com/lumtekvn/lumreels): tải đúng file từ nhánh main rồi chạy, không mở app
    const tmp = path.join(os.tmpdir(), `lumreels-install-${Date.now()}.ps1`);
    try {
      const r = await fetch('https://raw.githubusercontent.com/lumtekvn/lumreels/main/install/windows/install.ps1');
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      fs.writeFileSync(tmp, Buffer.from(await r.arrayBuffer()));
      const code = await run('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', tmp, '-NoLaunch']);
      if (code === 0 && lumOk()) ok(`đã cài: ${lumreelsDir()}`); else warn(`bộ cài LumReels báo mã ${code} — xem %LOCALAPPDATA%\\LumReels\\install.log`);
    } catch (e) { warn(`không tải được bộ cài LumReels (${e.message}) — cài sau: https://github.com/lumtekvn/lumreels`); }
    finally { fs.rmSync(tmp, { force: true }); }
  }
  if (arg('lumedit') && lumOk()) {
    say('Sua video tu quay (LumReels Edit, tai ~6 GB, 10-30 phut)');
    if (fs.existsSync(path.join(lumreelsDir(), 'edit', '.venv', '.lumedit-ready.json'))) ok('đã có');
    else {
      const code = await run(process.execPath, ['edit/setup.mjs'], { cwd: lumreelsDir() });
      if (code === 0) ok('đã cài'); else warn(`cài chưa xong (mã ${code}) — chạy lại: node edit/setup.mjs trong ${lumreelsDir()}`);
    }
  }
}
if (arg('lemo')) {
  say('Thu vien phong cach lemo-opuscar');
  const lib = process.env.LEMO_LIB || path.join(os.homedir(), 'lemo-opuscar');
  if (fs.existsSync(path.join(lib, 'README.md'))) ok(`đã có: ${lib}`);
  else if (!which('git')) warn('máy chưa có git (macOS: xcode-select --install) — tải thư viện lemo sau.');
  else {
    const code = await run('git', ['clone', '--filter=blob:none', 'https://github.com/lemomo-ai/lemo-opuscar.git', lib]);
    if (code === 0) ok(`đã tải: ${lib} (Lemo-Opuscar by Lemomo, LemoLab)`); else warn('chưa tải được thư viện lemo (kiểm tra mạng rồi chạy lại).');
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
