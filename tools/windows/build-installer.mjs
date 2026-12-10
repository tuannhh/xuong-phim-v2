#!/usr/bin/env node
// Đóng gói bộ cài Windows một file: <thư mục build>\XuongPhimV2-Setup-<phiên bản>.exe — người dùng chỉ chạy file này.
//   node tools/windows/build-installer.mjs            (pnpm build:installer)
//   thư mục build: biến XUONG_BUILD_DIR, mặc định D:\xuong-phim-v2-build — NGOÀI D:\MISA-project (Google Drive đồng bộ:
//   Drive khoá file mới tạo làm Remotion treo khi giải nén trình duyệt, bẫy TW #1, và đẩy vài GB lên Drive).
// Cách làm theo bộ cài TW Film Agent (D:\MISA-project\phim-HDSD-tw, Inno Setup 6) và tránh các lỗi nó đã gặp (memory-bank/07 mục "Bộ cài").
// Kèm sẵn (máy cài không cần winget, không cần mạng trừ Claude Code):
//   - mã nguồn (file git theo dõi + file mới chưa bị .gitignore) + font, kho SFX đã sinh trên máy này;
//   - thư viện Node (pnpm, node-linker=hoisted: thư mục phẳng, không symlink — Inno không chép được symlink/junction của pnpm)
//     + trình duyệt render của Remotion;
//   - Node.js (zip chính thức, đúng bản đang chạy script này, kiểm SHA-256) → runtime\node; pnpm 9.15.9 → runtime\pnpm;
//   - MinGit (git-for-windows, kiểm SHA-256) → runtime\git; ffmpeg + ffprobe (gyan.dev bản full, kiểm SHA-256) + uv → bin;
//   - Python 3.12 riêng (uv) + .venv âm thanh/tư liệu → runtime\python, .venv;
//   - VieNeu-TTS (ghim VIENEU_REF) mang theo được: mã nguồn + Python riêng (.python) + thư viện → VieNeu-TTS;
//   - model giọng đọc (tải bằng chính VieNeu đó rồi đọc thử một câu qua tools/tts-vi) → hf-cache.
// KHÔNG kèm: series/phim của người dùng, cấu hình/khoá (config.env, ~/.config), Claude Code (phần mềm của Anthropic — setup cài bằng
// npm đi kèm vào runtime\claude lúc cài), thư viện lemo-opuscar (tài liệu CC BY-NC: không phân phối lại — setup tải từ nguồn gốc
// lúc cài), phần sửa video tự quay của LumReels (~6 GB, tuỳ chọn lúc cài, chỉ máy có card NVIDIA).
// Kèm thêm: phong cách hình dựng sẵn = LumReels (MIT, ghim LUM_REF) + thư viện + trình duyệt dựng hình riêng → lumreels.
// Phần tải về giữ ở <build>\cache, lần sau chỉ tải lại khi có bản mới. Cần trên máy build: Inno Setup 6, git, uv, pnpm.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { ROOT, which, spawnBin, TAR, relocateVenv } from '../platform.mjs';
import { lockHash } from '../updater.mjs';

const OUT = path.resolve(process.env.XUONG_BUILD_DIR || 'D:\\xuong-phim-v2-build');
const STAGE = path.join(OUT, 'stage');
const CACHE = path.join(OUT, 'cache');
const APP = path.join(STAGE, 'app');
const version = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;
const VIENEU_REPO = 'https://github.com/pnnbao97/VieNeu-TTS.git';
const VIENEU_REF = '6566468cf14974807050495036ab75cd041143f7'; // = 6566468 (VieNeu 3.8.5), như tools/tts-vi/install.*
const PNPM_VER = '9.15.9';
// phong cách hình dựng sẵn: LumReels (MIT) bản v0.3.0 — đúng bản đã chạy thử với xưởng trên máy gốc
const LUM_REPO = 'https://github.com/lumtekvn/lumreels.git';
const LUM_REF = 'da4c683292a8bc37acbee4e4faffe7ccd9099bb1';
const PY_VER = '3.12';
const log = (m) => console.log(m);
const die = (m) => { console.error(`Lỗi: ${m}`); process.exit(1); };
if (process.platform !== 'win32') die('Bộ cài .exe chỉ đóng gói được trên Windows. Bản macOS: .github/workflows/mac-installer.yml');
if (path.resolve(OUT).toLowerCase().startsWith('d:\\misa-project')) die(`Thư mục build ${OUT} nằm trong D:\\MISA-project (Google Drive đồng bộ) — đặt XUONG_BUILD_DIR ra ngoài.`);

/** chạy lệnh, in từng dòng, lỗi thì ném */
function mustRun(cmd, args, { cwd = ROOT, env = process.env, quiet = false } = {}) {
  return new Promise((ok, no) => {
    const bin = which(cmd) ?? cmd;
    const p = spawnBin(bin, args, { cwd, env, windowsHide: true });
    let tail = '';
    const on = (d) => { const s = d.toString(); tail = (tail + s).slice(-3000); if (!quiet) for (const l of s.split(/\r?\n/)) if (l.trim()) log(`  ${l}`); };
    p.stdout.on('data', on);
    p.stderr.on('data', on);
    p.on('error', no);
    p.on('close', (c) => (c === 0 ? ok() : no(new Error(`${path.basename(cmd)} ${args.slice(0, 3).join(' ')} … lỗi (mã ${c})${quiet ? `\n${tail}` : ''}`))));
  });
}
function findIscc() {
  return [
    which('ISCC'),
    path.join(process.env.LOCALAPPDATA ?? path.join(os.homedir(), 'AppData/Local'), 'Programs/Inno Setup 6/ISCC.exe'),
    path.join(process.env['ProgramFiles(x86)'] ?? 'C:/Program Files (x86)', 'Inno Setup 6/ISCC.exe'),
    path.join(process.env.ProgramFiles ?? 'C:/Program Files', 'Inno Setup 6/ISCC.exe'),
  ].filter(Boolean).find((p) => fs.existsSync(p)) ?? null;
}
async function download(url, file) {
  const r = await fetch(url, { redirect: 'follow' });
  if (!r.ok) throw new Error(`Tải ${url} lỗi HTTP ${r.status}`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  await pipeline(Readable.fromWeb(r.body), fs.createWriteStream(`${file}.part`));
  fs.renameSync(`${file}.part`, file);
  return r.url;
}
const sha256 = (file) => new Promise((ok, no) => { const h = crypto.createHash('sha256'); fs.createReadStream(file).on('data', (d) => h.update(d)).on('end', () => ok(h.digest('hex'))).on('error', no); });
function unpack(archive, x, probe) {
  fs.rmSync(x, { recursive: true, force: true });
  fs.mkdirSync(x, { recursive: true });
  if (spawnSync(TAR, ['-xf', archive, '-C', x], { stdio: 'inherit', windowsHide: true }).status !== 0) throw new Error(`Giải nén ${path.basename(archive)} lỗi`);
  if (fs.existsSync(path.join(x, probe))) return x;
  const top = fs.readdirSync(x).map((d) => path.join(x, d)).find((d) => fs.existsSync(path.join(d, probe)));
  if (!top) throw new Error(`Không thấy ${probe} trong ${path.basename(archive)}`);
  return top;
}
const sizeMB = (p) => {
  let n = 0;
  (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) walk(f); else if (e.isFile()) n += fs.statSync(f).size; } })(p);
  return Math.round(n / 2 ** 20);
};

/** Node.js mang theo được: đúng bản đang chạy script (bản đã thử với xưởng), kiểm SHA-256 → cache/node-<bản> */
async function nodeRuntime() {
  const ver = process.version, dir = path.join(CACHE, `node-${ver}`);
  if (fs.existsSync(path.join(dir, 'node.exe')) && fs.existsSync(path.join(dir, 'npm.cmd'))) { log(`Node.js ${ver}: đã có trong cache`); return { dir, ver }; }
  const name = `node-${ver}-win-x64.zip`, base = `https://nodejs.org/dist/${ver}`, tmp = path.join(CACHE, `node-${ver}-tai`);
  fs.rmSync(tmp, { recursive: true, force: true });
  log(`Tải Node.js ${ver}…`);
  await download(`${base}/${name}`, path.join(tmp, name));
  const want = ((await (await fetch(`${base}/SHASUMS256.txt`)).text()).split('\n').find((l) => l.trim().endsWith(`  ${name}`)) ?? '').split(/\s+/)[0].toLowerCase();
  const got = await sha256(path.join(tmp, name));
  if (!/^[0-9a-f]{64}$/.test(want) || got !== want) throw new Error(`SHA-256 của Node.js không khớp (cần ${want || '?'}, được ${got})`);
  const top = unpack(path.join(tmp, name), path.join(tmp, 'x'), 'node.exe');
  fs.rmSync(dir, { recursive: true, force: true });
  fs.cpSync(top, dir, { recursive: true });
  fs.rmSync(tmp, { recursive: true, force: true });
  return { dir, ver };
}

/** pnpm (gói npm thuần JS) cài bằng npm của Node đi kèm → cache/pnpm-<bản> (có pnpm.cmd) */
async function pnpmRuntime(nodeDir) {
  const dir = path.join(CACHE, `pnpm-${PNPM_VER}`);
  if (fs.existsSync(path.join(dir, 'pnpm.cmd'))) { log(`pnpm ${PNPM_VER}: đã có trong cache`); return dir; }
  log(`pnpm ${PNPM_VER}…`);
  await mustRun(path.join(nodeDir, 'node.exe'), [path.join(nodeDir, 'node_modules/npm/bin/npm-cli.js'), 'install', '-g', '--prefix', dir, '--no-fund', '--no-audit', `pnpm@${PNPM_VER}`]);
  if (!fs.existsSync(path.join(dir, 'pnpm.cmd'))) throw new Error('Cài pnpm xong nhưng không thấy pnpm.cmd');
  return dir;
}

/** MinGit 64-bit bản mới nhất của git-for-windows, kiểm digest SHA-256 của GitHub → cache/mingit-<bản> */
async function minGit() {
  const rel = await (await fetch('https://api.github.com/repos/git-for-windows/git/releases/latest', { headers: { accept: 'application/vnd.github+json' } })).json();
  const a = (rel.assets ?? []).find((x) => /^MinGit-[\d.]+-64-bit\.zip$/.test(x.name));
  if (!a) throw new Error('Không thấy gói MinGit 64-bit trong bản phát hành mới nhất của git-for-windows');
  const ver = a.name.replace(/^MinGit-|-64-bit\.zip$/g, ''), dir = path.join(CACHE, `mingit-${ver}`);
  if (fs.existsSync(path.join(dir, 'cmd', 'git.exe'))) { log(`MinGit ${ver}: đã có trong cache`); return { dir, ver }; }
  const want = String(a.digest ?? '').replace(/^sha256:/, '').toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(want)) throw new Error('GitHub không trả SHA-256 của gói MinGit — không dùng gói chưa kiểm được');
  const tmp = path.join(CACHE, `mingit-${ver}-tai`);
  fs.rmSync(tmp, { recursive: true, force: true });
  log(`Tải MinGit ${ver}…`);
  await download(a.browser_download_url, path.join(tmp, a.name));
  const got = await sha256(path.join(tmp, a.name));
  if (got !== want) throw new Error(`SHA-256 của MinGit không khớp (cần ${want}, được ${got})`);
  const top = unpack(path.join(tmp, a.name), path.join(tmp, 'x'), path.join('cmd', 'git.exe'));
  fs.rmSync(dir, { recursive: true, force: true });
  fs.cpSync(top, dir, { recursive: true });
  fs.rmSync(tmp, { recursive: true, force: true });
  return { dir, ver };
}

/** ffmpeg.exe + ffprobe.exe bản release mới nhất (gyan.dev, full build), kiểm SHA-256 → cache/ffmpeg-<bản> */
async function ffmpeg() {
  const ver = (await (await fetch('https://www.gyan.dev/ffmpeg/builds/release-version')).text()).trim();
  if (!/^\d+(\.\d+)*$/.test(ver)) throw new Error(`Không đọc được bản ffmpeg mới nhất ("${ver.slice(0, 40)}")`);
  const dir = path.join(CACHE, `ffmpeg-${ver}`);
  if (['ffmpeg.exe', 'ffprobe.exe'].every((f) => fs.existsSync(path.join(dir, f)))) { log(`ffmpeg ${ver}: đã có trong cache`); return { dir, ver }; }
  const tmp = path.join(CACHE, `ffmpeg-${ver}-tai`), archive = path.join(tmp, 'ffmpeg-release-full.7z');
  fs.rmSync(tmp, { recursive: true, force: true });
  log(`Tải ffmpeg ${ver} (bản full) từ gyan.dev…`);
  const finalUrl = await download('https://www.gyan.dev/ffmpeg/builds/ffmpeg-release-full.7z', archive);
  if (!finalUrl.includes(ver)) throw new Error(`File tải về (${finalUrl}) không khớp bản ${ver}`);
  const want = (await (await fetch('https://www.gyan.dev/ffmpeg/builds/ffmpeg-release-full.7z.sha256')).text()).trim().split(/\s+/)[0].toLowerCase();
  const got = await sha256(archive);
  if (!/^[0-9a-f]{64}$/.test(want) || got !== want) throw new Error(`SHA-256 của ffmpeg không khớp (cần ${want}, được ${got})`);
  const top = unpack(archive, path.join(tmp, 'x'), path.join('bin', 'ffmpeg.exe'));
  fs.mkdirSync(dir, { recursive: true });
  for (const f of ['ffmpeg.exe', 'ffprobe.exe']) fs.copyFileSync(path.join(top, 'bin', f), path.join(dir, f));
  if (fs.existsSync(path.join(top, 'LICENSE'))) fs.copyFileSync(path.join(top, 'LICENSE'), path.join(dir, 'FFMPEG-LICENSE.txt'));
  fs.writeFileSync(path.join(dir, 'FFMPEG-README.txt'), `ffmpeg ${ver} full build của gyan.dev (https://www.gyan.dev/ffmpeg/builds/), giấy phép GPL v3 (FFMPEG-LICENSE.txt). Mã nguồn: https://ffmpeg.org\r\n`);
  fs.rmSync(tmp, { recursive: true, force: true });
  return { dir, ver };
}

/** uv.exe + uvx.exe của máy build (cùng bản đã dựng các .venv) → cache/uv-<bản> */
function uvRuntime() {
  const uv = which('uv');
  if (!uv || !/\.exe$/i.test(uv)) throw new Error('Chưa có uv.exe trên máy build (winget install astral-sh.uv)');
  const ver = spawnSync(uv, ['--version'], { encoding: 'utf8' }).stdout.trim().split(/\s+/)[1];
  const dir = path.join(CACHE, `uv-${ver}`);
  fs.mkdirSync(dir, { recursive: true });
  for (const f of ['uv.exe', 'uvx.exe']) if (fs.existsSync(path.join(path.dirname(uv), f))) fs.copyFileSync(path.join(path.dirname(uv), f), path.join(dir, f));
  fs.writeFileSync(path.join(dir, 'UV-README.txt'), `uv ${ver} của Astral (https://github.com/astral-sh/uv), giấy phép MIT hoặc Apache-2.0.\r\n`);
  return { dir, ver, uv };
}
const uvEnv = (pyDir) => ({ ...process.env, UV_PYTHON_INSTALL_DIR: pyDir, UV_PYTHON_PREFERENCE: 'only-managed', UV_LINK_MODE: 'copy', UV_PYTHON_DOWNLOADS: 'automatic', VIRTUAL_ENV: '' });

/** .venv âm thanh/tư liệu của xưởng (pyproject.toml + uv.lock) + Python riêng → cache/appvenv-<băm uv.lock>/{.venv,.python} */
async function appVenv(uv) {
  const lock = crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, 'uv.lock'))).update(fs.readFileSync(path.join(ROOT, 'pyproject.toml'))).digest('hex').slice(0, 12);
  const dir = path.join(CACHE, `appvenv-${lock}`);
  const py = path.join(dir, '.venv', 'Scripts', 'python.exe');
  const ok = () => fs.existsSync(py) && spawnSync(py, ['-c', 'import numpy, scipy, soundfile, docx, pptx, openpyxl, pypdf, PIL'], { windowsHide: true }).status === 0;
  if (fs.existsSync(dir)) relocateVenv(path.join(dir, '.venv'), path.join(dir, '.python'));
  if (ok()) { log(`Python âm thanh/tư liệu (${lock}): đã có trong cache`); return dir; }
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  for (const f of ['pyproject.toml', 'uv.lock']) fs.copyFileSync(path.join(ROOT, f), path.join(dir, f));
  log(`Python ${PY_VER} riêng + thư viện âm thanh/tư liệu (uv sync)…`);
  await mustRun(uv, ['sync', '--frozen', '--no-editable', '--python', PY_VER], { cwd: dir, env: uvEnv(path.join(dir, '.python')) });
  relocateVenv(path.join(dir, '.venv'), path.join(dir, '.python'));
  if (!ok()) throw new Error('.venv âm thanh vừa dựng chưa import được thư viện');
  return dir;
}

/** VieNeu-TTS đúng VIENEU_REF, mang theo được (.python + .venv không editable) → cache/vieneu-<ref> */
async function vieneu(uv) {
  const dir = path.join(CACHE, `vieneu-${VIENEU_REF.slice(0, 7)}`);
  const py = path.join(dir, '.venv', 'Scripts', 'python.exe');
  const works = () => fs.existsSync(py) && spawnSync(py, ['-X', 'utf8', '-c', 'import vieneu'], { cwd: dir, windowsHide: true, timeout: 180000 }).status === 0;
  if (fs.existsSync(dir)) relocateVenv(path.join(dir, '.venv'), path.join(dir, '.python'));
  if (works()) { log(`VieNeu ${VIENEU_REF.slice(0, 7)}: đã có trong cache`); return dir; }
  fs.rmSync(dir, { recursive: true, force: true });
  log(`Tải VieNeu-TTS ${VIENEU_REF.slice(0, 7)}…`);
  await mustRun('git', ['clone', '--filter=blob:none', '--no-checkout', VIENEU_REPO, dir]);
  await mustRun('git', ['-C', dir, 'checkout', '--quiet', VIENEU_REF]);
  log(`Dựng Python ${PY_VER} riêng + thư viện VieNeu (uv sync --no-editable, vài phút)…`);
  await mustRun(uv, ['sync', '--frozen', '--no-editable', '--python', PY_VER], { cwd: dir, env: uvEnv(path.join(dir, '.python')), quiet: true });
  relocateVenv(path.join(dir, '.venv'), path.join(dir, '.python'));
  if (!works()) throw new Error('VieNeu vừa dựng chưa import được');
  return dir;
}

/** Model giọng đọc vào cache/hf (HF_HOME riêng), rồi đọc thử một câu bằng đúng đường đi của xưởng (tools/tts-vi/tts_vi.py) */
async function model(vdir) {
  const home = path.join(CACHE, 'hf');
  const py = path.join(vdir, '.venv', 'Scripts', 'python.exe');
  const env = { ...process.env, HF_HOME: home, PYTHONIOENCODING: 'utf-8', PYTHONUTF8: '1' };
  const ready = () => fs.existsSync(path.join(home, 'hub')) && fs.readdirSync(path.join(home, 'hub')).some((d) => /VieNeu-TTS/i.test(d));
  if (!ready()) {
    log('Tải model giọng đọc (khoảng 1 GB)…');
    await mustRun(py, ['-X', 'utf8', '-c', 'from vieneu import Vieneu; Vieneu(); print("model OK")'], { cwd: vdir, env });
    if (!ready()) throw new Error('Chưa tải được model VieNeu');
  } else log('Model giọng đọc: đã có trong cache');
  // đọc thử: config.env tạm trong stage (xoá trước khi đóng gói — config.env không bao giờ vào bộ cài)
  const cfg = path.join(APP, 'tools/tts-vi/config.env');
  const fwd = (p) => p.replace(/\\/g, '/');
  const ex = fs.readFileSync(path.join(APP, 'tools/tts-vi/config.example.env'), 'utf8');
  fs.writeFileSync(cfg, ex.replace(/^VIENEU_DIR=.*$/m, `VIENEU_DIR=${fwd(vdir)}`).replace(/^HF_HOME=.*$/m, `HF_HOME=${fwd(home)}`) + (/^HF_HOME=/m.test(ex) ? '' : `\nHF_HOME=${fwd(home)}\n`));
  const wav = path.join(STAGE, 'thu-giong.wav');
  try {
    await mustRun(py, ['-X', 'utf8', '-I', path.join(APP, 'tools/tts-vi/tts_vi.py'), 'Xin chào, đây là câu đọc thử của Xưởng phim.', '-o', wav, '--engine', 'vieneu'], { cwd: vdir, env: { ...env, HF_HUB_OFFLINE: '1' }, quiet: true });
    if (!fs.existsSync(wav) || fs.statSync(wav).size < 20000) throw new Error('Đọc thử không ra tiếng');
    log(`Đọc thử giọng: ${Math.round(fs.statSync(wav).size / 1024)} KB WAV — VieNeu chạy được.`);
  } finally { fs.rmSync(cfg, { force: true }); fs.rmSync(wav, { force: true }); }
  return home;
}

/** chép thư mục, bỏ nhật ký Chrome ghi trong lúc chạy */
const copyDir = (a, b) => fs.cpSync(a, b, { recursive: true, filter: (s) => !/debug\.log$/i.test(s) });
/** tìm file theo tên trong cây thư mục */
function findFile(root, name) {
  if (!fs.existsSync(root)) return null;
  for (const e of fs.readdirSync(root, { withFileTypes: true })) {
    const p = path.join(root, e.name);
    if (e.isFile() && e.name.toLowerCase() === name) return p;
    if (e.isDirectory()) { const r = findFile(p, name); if (r) return r; }
  }
  return null;
}

/** Phong cách hình dựng sẵn = LumReels (MIT) đúng LUM_REF, dựng sẵn để chạy ngay ở <thư mục cài>\lumreels → cache/lumreels-<ref>:
 *  mã nguồn (bỏ .git: bản kèm không tự cập nhật), thư viện (npm ci bằng Node đi kèm, postinstall chép font/vendor),
 *  trình duyệt dựng hình của HyperFrames (.browser, trỏ bằng .xuong-browser.json — máy cài không cần Google Chrome, tools/lumreels-run.mjs),
 *  rồi bật thử máy chủ LumReels một lần. Phần sửa video tự quay (edit/.venv, ~6 GB) KHÔNG kèm: tuỳ chọn lúc cài. */
async function lumreels(nodeDir) {
  const dir = path.join(CACHE, `lumreels-${LUM_REF.slice(0, 7)}`);
  const exeOf = () => { try { return path.join(dir, JSON.parse(fs.readFileSync(path.join(dir, '.xuong-browser.json'), 'utf8')).exe); } catch { return null; } };
  const ready = () => ['server/server.mjs', 'node_modules/hyperframes/package.json', 'engine/vendor/gsap.min.js', 'LICENSE'].every((f) => fs.existsSync(path.join(dir, f))) && fs.existsSync(exeOf() ?? '');
  const npm = path.join(nodeDir, 'node_modules/npm/bin/npm-cli.js');
  const env = { ...process.env, PATH: `${nodeDir}${path.delimiter}${process.env.PATH}`, LUMREELS_SKIP_UPDATE: '1' };
  if (ready()) log(`Phong cách dựng sẵn (LumReels ${LUM_REF.slice(0, 7)}): đã có trong cache`);
  else {
    fs.rmSync(dir, { recursive: true, force: true });
    log(`Tải LumReels ${LUM_REF.slice(0, 7)} (MIT)…`);
    await mustRun('git', ['clone', '--quiet', '--filter=blob:none', '--no-checkout', LUM_REPO, dir]);
    await mustRun('git', ['-C', dir, 'checkout', '--quiet', LUM_REF]);
    fs.rmSync(path.join(dir, '.git'), { recursive: true, force: true });
    log('Thư viện LumReels (npm ci, 2–5 phút)…');
    await mustRun(path.join(nodeDir, 'node.exe'), [npm, 'ci', '--no-fund', '--no-audit'], { cwd: dir, env, quiet: true });
    // trình duyệt HyperFrames tải vào một "thư mục nhà" tạm (HyperFrames đặt ở ~/.cache/hyperframes) rồi chép vào .browser
    const home = path.join(CACHE, `lumreels-home-${LUM_REF.slice(0, 7)}`);
    fs.mkdirSync(home, { recursive: true });
    log('Trình duyệt dựng hình của HyperFrames…');
    await mustRun(path.join(nodeDir, 'node.exe'), ['node_modules/hyperframes/bin/hyperframes.mjs', 'browser', 'ensure'], { cwd: dir, env: { ...env, USERPROFILE: home, HOME: home }, quiet: true });
    const exe = findFile(path.join(home, '.cache'), 'chrome-headless-shell.exe');
    if (!exe) throw new Error('HyperFrames chưa tải được trình duyệt dựng hình');
    copyDir(path.dirname(exe), path.join(dir, '.browser', path.basename(path.dirname(exe))));
    fs.writeFileSync(path.join(dir, '.xuong-browser.json'), JSON.stringify({ exe: path.relative(dir, path.join(dir, '.browser', path.basename(path.dirname(exe)), 'chrome-headless-shell.exe')).split(path.sep).join('/'), from: path.relative(home, exe).split(path.sep).join('/') }, null, 1));
    fs.rmSync(home, { recursive: true, force: true });
    if (!ready()) throw new Error('LumReels dựng xong nhưng thiếu file');
  }
  // bật thử máy chủ LumReels (cổng riêng) bằng Node đi kèm + trình duyệt kèm theo
  const port = 4498;
  const p = spawn(path.join(nodeDir, 'node.exe'), ['server/server.mjs'], { cwd: dir, windowsHide: true, stdio: 'ignore', env: { ...env, PORT: String(port), HYPERFRAMES_BROWSER_PATH: exeOf(), CHROME_PATH: exeOf() } });
  let up = false;
  for (let i = 0; i < 60 && !up; i++) {
    await new Promise((r) => setTimeout(r, 1000));
    try { up = (await fetch(`http://127.0.0.1:${port}/api/version`, { signal: AbortSignal.timeout(2000) })).ok; } catch {}
  }
  p.kill();
  if (!up) throw new Error('Máy chủ LumReels kèm theo không bật được');
  log(`Phong cách dựng sẵn: LumReels ${LUM_REF.slice(0, 7)} chạy được (${sizeMB(dir)} MB, trình duyệt ${path.basename(path.dirname(exeOf()))})`);
  return dir;
}

const lumStyles = (dir) => { try { return JSON.parse(fs.readFileSync(path.join(dir, 'templates', 'catalog.json'), 'utf8')).length; } catch { return 140; } };

/** Thư viện Node trong stage: pnpm hoisted (phẳng, không symlink) + trình duyệt render Remotion. Trả bản Remotion. */
async function nodeModules() {
  log('Thư viện Node (pnpm install --frozen-lockfile, node-linker=hoisted)…');
  await mustRun('pnpm', ['install', '--frozen-lockfile', '--config.node-linker=hoisted', '--config.package-import-method=copy', '--reporter=append-only'], { cwd: APP, quiet: true });
  const rv = JSON.parse(fs.readFileSync(path.join(APP, 'node_modules/remotion/package.json'), 'utf8')).version;
  const exeIn = (d) => path.join(d, 'win64', 'chrome-headless-shell-win64', 'chrome-headless-shell.exe');
  const cached = path.join(CACHE, `remotion-browser-${rv}`);
  const dst = path.join(APP, 'node_modules', '.remotion', 'chrome-headless-shell');
  if (!fs.existsSync(exeIn(cached))) {
    const mine = path.join(ROOT, 'node_modules', '.remotion', 'chrome-headless-shell');
    const myRv = (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'node_modules/remotion/package.json'), 'utf8')).version; } catch { return null; } })();
    if (myRv === rv && fs.existsSync(exeIn(mine))) {
      log(`Trình duyệt render Remotion ${rv}: lấy từ thư mục xưởng`);
      fs.cpSync(path.join(mine, 'win64'), path.join(cached, 'win64'), { recursive: true, filter: (s) => !/debug\.log$/i.test(s) });
    } else {
      log(`Tải trình duyệt render cho Remotion ${rv}…`);
      await mustRun(process.execPath, ['-e', "import('@remotion/renderer').then((r) => r.ensureBrowser()).then(() => console.log('browser OK'))"], { cwd: APP });
      const zip = path.join(dst, 'chrome-headless-shell-win64.zip');
      if (!fs.existsSync(exeIn(dst)) && fs.existsSync(zip)) unpack(zip, path.join(dst, 'win64'), 'chrome-headless-shell-win64');
      if (!fs.existsSync(exeIn(dst))) throw new Error('Chưa tải được trình duyệt render');
      fs.cpSync(path.join(dst, 'win64'), path.join(cached, 'win64'), { recursive: true, filter: (s) => !/debug\.log$/i.test(s) });
    }
  } else log(`Trình duyệt render Remotion ${rv}: đã có trong cache`);
  fs.rmSync(dst, { recursive: true, force: true });
  fs.cpSync(cached, dst, { recursive: true });
  // setup thấy dấu này thì không pnpm install lại (bản kèm là hoisted — pnpm install thường sẽ dựng lại kiểu symlink)
  fs.writeFileSync(path.join(APP, 'node_modules', '.xuong-bundled'), `${version}\n`);
  return rv;
}

// ───────── chạy
const iscc = findIscc();
if (!iscc) die('Chưa có Inno Setup 6. Cài: winget install JRSoftware.InnoSetup rồi chạy lại.');
for (const t of ['git', 'pnpm', 'uv']) if (!which(t)) die(`Máy build thiếu ${t}.`);
fs.mkdirSync(CACHE, { recursive: true });
const t0 = Date.now();

// 1. mã nguồn (stage xoá làm lại mỗi lần)
fs.rmSync(STAGE, { recursive: true, force: true });
const ls = spawnSync('git', ['ls-files', '-z', '-co', '--exclude-standard'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 2 ** 20 });
if (ls.status !== 0) die(`git ls-files lỗi: ${ls.stderr}`);
let n = 0;
for (const f of ls.stdout.split('\0').filter(Boolean)) {
  if (/^series\/(?!huong-dan-xuong-phim\/)/.test(f) || /^thu-lemo\//.test(f)) continue; // series của người dùng: không bao giờ vào bộ cài
  const src = path.join(ROOT, f);
  if (!fs.existsSync(src) || !fs.statSync(src).isFile()) continue; // đã xoá nhưng chưa commit
  const dst = path.join(APP, f);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(src, dst);
  n++;
}
// tài sản sinh ra trên máy (đã .gitignore): font, kho SFX — giống hệt nhau mọi máy, kèm luôn cho khỏi sinh lại lúc cài
for (const [d, re] of [['assets/fonts', /\.woff2$|^fonts-inline\.json$/], ['assets/sfx', /\.wav$/]]) {
  const src = path.join(ROOT, d);
  if (!fs.existsSync(src)) die(`Thiếu ${d} — chạy setup trên máy build trước.`);
  for (const f of fs.readdirSync(src).filter((x) => re.test(x))) { fs.mkdirSync(path.join(APP, d), { recursive: true }); fs.copyFileSync(path.join(src, f), path.join(APP, d, f)); n++; }
}
if (fs.existsSync(path.join(APP, 'tools/tts-vi/config.env'))) die('config.env lọt vào stage — kiểm tra .gitignore');
// thư viện C++ mới của Microsoft cho VieNeu/onnxruntime (bẫy TW #58): bản được phép phân phối kèm ứng dụng trong Redist của
// Visual Studio Build Tools → tools/py/vcrt (tts_vi.py nạp trước numpy/onnxruntime). Không có thì dừng: máy có VC++ cũ sẽ lỗi DLL.
{
  const pf86 = process.env['ProgramFiles(x86)'] ?? 'C:/Program Files (x86)';
  const roots = [path.join(pf86, 'Microsoft Visual Studio'), path.join(process.env.ProgramFiles ?? 'C:/Program Files', 'Microsoft Visual Studio')];
  const found = [];
  for (const r of roots) for (const ver of (fs.existsSync(r) ? fs.readdirSync(r) : [])) for (const ed of (fs.existsSync(path.join(r, ver)) ? fs.readdirSync(path.join(r, ver)) : [])) {
    const msvc = path.join(r, ver, ed, 'VC', 'Redist', 'MSVC');
    for (const v of (fs.existsSync(msvc) ? fs.readdirSync(msvc) : [])) {
      const crt = path.join(msvc, v, 'x64', 'Microsoft.VC143.CRT');
      if (fs.existsSync(path.join(crt, 'msvcp140.dll'))) found.push({ v, crt });
    }
  }
  const best = found.sort((a, b) => b.v.localeCompare(a.v, 'en', { numeric: true }))[0];
  if (!best) die('Không thấy bộ DLL Visual C++ (VC\\Redist\\MSVC\\<bản>\\x64\\Microsoft.VC143.CRT) — cài Visual Studio Build Tools 2022 trên máy build.');
  const dst = path.join(APP, 'tools', 'py', 'vcrt');
  fs.mkdirSync(dst, { recursive: true });
  for (const f of ['vcruntime140.dll', 'vcruntime140_1.dll', 'msvcp140.dll', 'msvcp140_1.dll', 'msvcp140_2.dll']) fs.copyFileSync(path.join(best.crt, f), path.join(dst, f));
  log(`Thư viện Visual C++ ${best.v}: 5 DLL → tools/py/vcrt`);
}
log(`Mã nguồn + font + SFX: ${n} file`);

let rv, nd, pn, mg, ff, uvr, av, vdir, hf, lum;
try {
  rv = await nodeModules();
  nd = await nodeRuntime();
  lum = await lumreels(nd.dir);
  pn = await pnpmRuntime(nd.dir);
  mg = await minGit();
  ff = await ffmpeg();
  uvr = uvRuntime();
  av = await appVenv(uvr.uv);
  vdir = await vieneu(uvr.uv);
  hf = await model(vdir);
} catch (e) { die(e.message); }

// 1b. gói tự cập nhật (tools/updater.mjs): mã nguồn + danh sách file; node_modules riêng (chỉ tải khi pnpm-lock đổi); update.json.
// .xuong-build.json: bản Node / VieNeu / LumReels đi kèm — bản mới đổi những thứ này thì máy phải dùng bộ cài đầy đủ.
const lock = lockHash(path.join(APP, 'pnpm-lock.yaml'));
fs.writeFileSync(path.join(APP, '.xuong-build.json'), `${JSON.stringify({ version, node: nd.ver, vieneu: VIENEU_REF.slice(0, 7), lumreels: LUM_REF.slice(0, 7), lockHash: lock, builtAt: new Date().toISOString() }, null, 1)}\n`);
const appFiles = [];
(function walk(d, rel = '') {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const r2 = rel ? `${rel}/${e.name}` : e.name;
    if (!rel && ['node_modules', 'series'].includes(e.name)) continue; // series mẫu chỉ đi theo bộ cài (máy có thể đã sửa)
    if (e.isDirectory()) walk(path.join(d, e.name), r2);
    else if (e.isFile()) appFiles.push(r2);
  }
})(APP);
appFiles.push('.app-files.txt');
fs.writeFileSync(path.join(APP, '.app-files.txt'), `${appFiles.sort().join('\n')}\n`);
const appTar = path.join(OUT, `XuongPhimV2-app-${version}.tar.gz`);
const modTar = path.join(OUT, `XuongPhimV2-modules-${lock.slice(0, 12)}.tar.gz`);
const tarRun = (args, what) => { const x = spawnSync(TAR, args, { stdio: 'inherit', windowsHide: true }); if (x.status !== 0) die(`Nén ${what} lỗi.`); };
log('Gói cập nhật: mã nguồn…');
fs.rmSync(appTar, { force: true });
// nén cả thư mục (truyền danh sách file thì tar.exe của Windows hỏng tên tiếng Việt — bẫy TW #34)
tarRun(['-czf', appTar, '-C', APP, '--exclude', './node_modules', '--exclude', './series', '.'], 'gói mã nguồn');
if (!fs.existsSync(modTar)) {
  log('Gói cập nhật: thư viện (vài phút)…');
  tarRun(['-czf', `${modTar}.part`, '-C', APP, 'node_modules'], 'gói thư viện');
  fs.renameSync(`${modTar}.part`, modTar);
} else log(`Gói thư viện ${path.basename(modTar)}: đã có (pnpm-lock không đổi)`);
const asset = async (f) => ({ name: path.basename(f), size: fs.statSync(f).size, sha256: await sha256(f) });
const manifest = { format: 1, version, lockHash: lock, build: { node: nd.ver, vieneu: VIENEU_REF.slice(0, 7), lumreels: LUM_REF.slice(0, 7) }, remotion: rv, minFrom: '2.1.0',
  app: await asset(appTar), modules: { ...(await asset(modTar)), lockHash: lock } };
fs.writeFileSync(path.join(OUT, 'update.json'), `${JSON.stringify(manifest, null, 1)}\n`);
log(`Gói cập nhật: ${manifest.app.name} (${(manifest.app.size / 2 ** 20).toFixed(1)} MB), ${manifest.modules.name} (${Math.round(manifest.modules.size / 2 ** 20)} MB), update.json`);

// 2. Inno Setup
const defs = {
  AppVersion: version, Stage: STAGE, OutDir: OUT, RemotionVer: rv,
  NodeSrc: nd.dir, NodeVer: nd.ver, PnpmSrc: pn, PnpmVer: PNPM_VER, GitSrc: mg.dir, GitVer: mg.ver,
  FfmpegSrc: ff.dir, FfmpegVer: ff.ver, UvSrc: uvr.dir, UvVer: uvr.ver,
  AppVenvSrc: path.join(av, '.venv'), AppPySrc: path.join(av, '.python'),
  VieneuSrc: vdir, VieneuRef: VIENEU_REF.slice(0, 7), HfSrc: path.join(hf, 'hub'),
  LumSrc: lum, StyleCount: `${Math.floor(lumStyles(lum) / 10) * 10}+`,
};
log(`Đóng gói bằng Inno Setup (nén lzma2, 10–25 phút)… stage ${sizeMB(APP)} MB + VieNeu ${sizeMB(vdir)} MB + model ${sizeMB(hf)} MB + phong cách ${sizeMB(lum)} MB`);
const r = spawnSync(iscc, ['/Qp', ...Object.entries(defs).map(([k, v]) => `/D${k}=${v}`), path.join(ROOT, 'installer', 'xuong-phim-v2.iss')], { stdio: 'inherit' });
if (r.status !== 0) die('ISCC lỗi.');
fs.rmSync(STAGE, { recursive: true, force: true });
const exe = path.join(OUT, `XuongPhimV2-Setup-${version}.exe`);
log(`Xong sau ${Math.round((Date.now() - t0) / 60000)} phút: ${exe} (${Math.round(fs.statSync(exe).size / 2 ** 20)} MB)`);
log(`  Remotion ${rv} · Node.js ${nd.ver} · pnpm ${PNPM_VER} · MinGit ${mg.ver} · ffmpeg ${ff.ver} · uv ${uvr.ver} · Python ${PY_VER} · VieNeu ${VIENEU_REF.slice(0, 7)}`);
