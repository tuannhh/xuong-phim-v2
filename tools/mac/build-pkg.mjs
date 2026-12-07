#!/usr/bin/env node
// Đóng gói bộ cài macOS (Apple Silicon, M1 trở lên): XuongPhimV2-<phiên bản>-mac-arm64.pkg — người dùng chỉ bấm đúp file này.
// Chạy TRÊN MÁY MAC arm64 (MacBook M1 Pro ở nhà, hoặc GitHub Actions macos-15: .github/workflows/mac-installer.yml):
//   node tools/mac/build-pkg.mjs          (thư mục build: biến XUONG_BUILD_DIR, mặc định ~/xuong-phim-v2-build)
// Cần trên máy build: Node ≥ 20, pnpm 9, uv, git, Xcode Command Line Tools (pkgbuild có sẵn trong macOS).
// Kèm sẵn giống bộ cài Windows (tools/windows/build-installer.mjs): mã nguồn + font + kho SFX, thư viện Node (pnpm hoisted) + trình
// duyệt render Remotion (mac-arm64), Node.js (tarball chính thức, kiểm SHA-256), pnpm, ffmpeg + ffprobe arm64 (bản tĩnh của
// ffmpeg.martin-riedl.de), uv, Python 3.12 riêng + .venv, VieNeu-TTS mang theo được + model. Không kèm git (macOS có sẵn khi cài
// Xcode CLT; xưởng chỉ cần git cho tuỳ chọn lemo), không kèm Claude Code (postinstall cài bằng npm đi kèm).
// Cài vào /Users/Shared/XuongPhimV2 (mọi người dùng ghi được; postinstall chuyển quyền sở hữu cho người đang đăng nhập) + ứng dụng mở
// nhanh "/Applications/Xưởng phim v2.app". Bộ cài KHÔNG ký số (chưa có Apple Developer ID): lần đầu bấm chuột phải → Mở.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { ROOT, relocateVenv } from '../platform.mjs';

if (process.platform !== 'darwin' || process.arch !== 'arm64') { console.error('Lỗi: chỉ đóng gói được trên Mac Apple Silicon (arm64).'); process.exit(1); }
const OUT = path.resolve(process.env.XUONG_BUILD_DIR || path.join(os.homedir(), 'xuong-phim-v2-build'));
const STAGE = path.join(OUT, 'stage');
const PAYLOAD = path.join(STAGE, 'payload'); // = /Users/Shared/XuongPhimV2 sau khi cài
const CACHE = path.join(OUT, 'cache');
const version = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;
const VIENEU_REPO = 'https://github.com/pnnbao97/VieNeu-TTS.git';
const VIENEU_REF = '6566468cf14974807050495036ab75cd041143f7';
const PNPM_VER = '9.15.9';
const UV_VER = process.env.UV_VER || '0.13.9';
const PY_VER = '3.12';
const log = (m) => console.log(m);
const die = (m) => { console.error(`Lỗi: ${m}`); process.exit(1); };

function mustRun(cmd, args, { cwd = ROOT, env = process.env, quiet = false } = {}) {
  return new Promise((ok, no) => {
    const p = spawn(cmd, args, { cwd, env });
    let tail = '';
    const on = (d) => { const s = d.toString(); tail = (tail + s).slice(-3000); if (!quiet) for (const l of s.split(/\r?\n/)) if (l.trim()) log(`  ${l}`); };
    p.stdout.on('data', on);
    p.stderr.on('data', on);
    p.on('error', no);
    p.on('close', (c) => (c === 0 ? ok() : no(new Error(`${path.basename(cmd)} ${args.slice(0, 3).join(' ')} … lỗi (mã ${c})${quiet ? `\n${tail}` : ''}`))));
  });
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
const untar = (archive, dir) => { fs.mkdirSync(dir, { recursive: true }); if (spawnSync('tar', ['-xf', archive, '-C', dir], { stdio: 'inherit' }).status !== 0) throw new Error(`Giải nén ${path.basename(archive)} lỗi`); };
const cp = (src, dst) => { fs.mkdirSync(path.dirname(dst), { recursive: true }); if (spawnSync('cp', ['-R', src, dst], { stdio: 'inherit' }).status !== 0) throw new Error(`Chép ${src} lỗi`); };
const uvEnv = (pyDir) => ({ ...process.env, UV_PYTHON_INSTALL_DIR: pyDir, UV_PYTHON_PREFERENCE: 'only-managed', UV_LINK_MODE: 'copy', UV_PYTHON_DOWNLOADS: 'automatic', VIRTUAL_ENV: '' });

async function nodeRuntime() {
  const ver = process.version, name = `node-${ver}-darwin-arm64.tar.gz`, dir = path.join(CACHE, `node-${ver}`);
  if (fs.existsSync(path.join(dir, 'bin/node'))) { log(`Node.js ${ver}: đã có trong cache`); return { dir, ver }; }
  const base = `https://nodejs.org/dist/${ver}`, tmp = path.join(CACHE, 'node-tai');
  fs.rmSync(tmp, { recursive: true, force: true });
  log(`Tải Node.js ${ver}…`);
  await download(`${base}/${name}`, path.join(tmp, name));
  const want = ((await (await fetch(`${base}/SHASUMS256.txt`)).text()).split('\n').find((l) => l.trim().endsWith(`  ${name}`)) ?? '').split(/\s+/)[0];
  const got = await sha256(path.join(tmp, name));
  if (!/^[0-9a-f]{64}$/.test(want) || got !== want) throw new Error(`SHA-256 của Node.js không khớp (cần ${want || '?'}, được ${got})`);
  untar(path.join(tmp, name), path.join(tmp, 'x'));
  fs.renameSync(path.join(tmp, 'x', name.replace('.tar.gz', '')), dir);
  fs.rmSync(tmp, { recursive: true, force: true });
  return { dir, ver };
}
async function pnpmRuntime(nodeDir) {
  const dir = path.join(CACHE, `pnpm-${PNPM_VER}`);
  if (fs.existsSync(path.join(dir, 'bin/pnpm'))) return dir;
  log(`pnpm ${PNPM_VER}…`);
  await mustRun(path.join(nodeDir, 'bin/node'), [path.join(nodeDir, 'lib/node_modules/npm/bin/npm-cli.js'), 'install', '-g', '--prefix', dir, '--no-fund', '--no-audit', `pnpm@${PNPM_VER}`]);
  return dir;
}
/** ffmpeg + ffprobe tĩnh arm64 (ffmpeg.martin-riedl.de, bản release, có libass cho phụ đề): kiểm SHA-256 nếu trang có, chạy thử */
async function ffmpeg() {
  const dir = path.join(CACHE, 'ffmpeg');
  const works = () => ['ffmpeg', 'ffprobe'].every((b) => spawnSync(path.join(dir, b), ['-version']).status === 0);
  if (fs.existsSync(dir) && works()) { log('ffmpeg: đã có trong cache'); return dir; }
  fs.rmSync(dir, { recursive: true, force: true });
  for (const b of ['ffmpeg', 'ffprobe']) {
    const url = `https://ffmpeg.martin-riedl.de/redirect/latest/macos/arm64/release/${b}.zip`;
    const zip = path.join(CACHE, 'ffmpeg-tai', `${b}.zip`);
    log(`Tải ${b} (arm64)…`);
    const final = await download(url, zip);
    const sum = await fetch(`${final}.sha256`).then((r) => (r.ok ? r.text() : '')).catch(() => '');
    const want = (sum.match(/[0-9a-f]{64}/) ?? [])[0];
    const got = await sha256(zip);
    if (want && want !== got) throw new Error(`SHA-256 của ${b} không khớp (cần ${want}, được ${got})`);
    log(`  ${want ? 'SHA-256 khớp' : `SHA-256 ${got} (trang không có tệp .sha256 để đối chiếu)`} — ${final}`);
    if (spawnSync('unzip', ['-o', '-q', zip, '-d', dir], { stdio: 'inherit' }).status !== 0) throw new Error(`Giải nén ${b} lỗi`);
    fs.chmodSync(path.join(dir, b), 0o755);
  }
  fs.rmSync(path.join(CACHE, 'ffmpeg-tai'), { recursive: true, force: true });
  if (!works()) throw new Error('ffmpeg/ffprobe tải về không chạy được');
  const conf = spawnSync(path.join(dir, 'ffmpeg'), ['-hide_banner', '-buildconf'], { encoding: 'utf8' }).stdout;
  if (!/libass/.test(conf)) throw new Error('ffmpeg tải về thiếu libass (phụ đề ASS của LumReels / video tự quay cần)');
  fs.writeFileSync(path.join(dir, 'FFMPEG-README.txt'), 'ffmpeg/ffprobe bản tĩnh macOS arm64 của https://ffmpeg.martin-riedl.de, giấy phép GPL. Mã nguồn: https://ffmpeg.org\n');
  return dir;
}
async function uvRuntime() {
  const dir = path.join(CACHE, `uv-${UV_VER}`);
  if (fs.existsSync(path.join(dir, 'uv'))) return dir;
  const name = 'uv-aarch64-apple-darwin.tar.gz', base = `https://github.com/astral-sh/uv/releases/download/${UV_VER}`, tmp = path.join(CACHE, 'uv-tai');
  log(`Tải uv ${UV_VER}…`);
  await download(`${base}/${name}`, path.join(tmp, name));
  const want = ((await (await fetch(`${base}/${name}.sha256`)).text()).match(/[0-9a-f]{64}/) ?? [])[0];
  if (!want || want !== (await sha256(path.join(tmp, name)))) throw new Error('SHA-256 của uv không khớp');
  untar(path.join(tmp, name), path.join(tmp, 'x'));
  fs.mkdirSync(dir, { recursive: true });
  for (const b of ['uv', 'uvx']) fs.copyFileSync(path.join(tmp, 'x', 'uv-aarch64-apple-darwin', b), path.join(dir, b)), fs.chmodSync(path.join(dir, b), 0o755);
  fs.rmSync(tmp, { recursive: true, force: true });
  return dir;
}

// ───────── chạy
for (const t of ['git', 'pnpm', 'pkgbuild']) if (spawnSync('which', [t]).status !== 0) die(`Máy build thiếu ${t}.`);
fs.mkdirSync(CACHE, { recursive: true });
fs.rmSync(STAGE, { recursive: true, force: true });
const t0 = Date.now();
try {
  // 1. mã nguồn
  const ls = spawnSync('git', ['ls-files', '-z', '-co', '--exclude-standard'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 2 ** 20 });
  if (ls.status !== 0) throw new Error(`git ls-files lỗi: ${ls.stderr}`);
  let n = 0;
  for (const f of ls.stdout.split('\0').filter(Boolean)) {
    if (/^series\/(?!huong-dan-xuong-phim\/)/.test(f) || /^thu-lemo\//.test(f)) continue;
    const src = path.join(ROOT, f);
    if (!fs.existsSync(src) || !fs.lstatSync(src).isFile()) continue;
    fs.mkdirSync(path.dirname(path.join(PAYLOAD, f)), { recursive: true });
    fs.copyFileSync(src, path.join(PAYLOAD, f));
    n++;
  }
  log(`Mã nguồn: ${n} file`);
  if (fs.existsSync(path.join(PAYLOAD, 'tools/tts-vi/config.env'))) throw new Error('config.env lọt vào gói');

  // 2. phần mềm đi kèm
  const nd = await nodeRuntime();
  cp(nd.dir, path.join(PAYLOAD, 'runtime/node'));
  cp(await pnpmRuntime(nd.dir), path.join(PAYLOAD, 'runtime/pnpm'));
  const ffDir = await ffmpeg(), uvDir = await uvRuntime();
  for (const [d, bs] of [[ffDir, ['ffmpeg', 'ffprobe', 'FFMPEG-README.txt']], [uvDir, ['uv', 'uvx']]]) for (const b of bs) cp(path.join(d, b), path.join(PAYLOAD, 'bin', b));

  // 3. thư viện Node (hoisted, như bản Windows) + trình duyệt render Remotion
  log('Thư viện Node (pnpm install --frozen-lockfile, node-linker=hoisted)…');
  await mustRun('pnpm', ['install', '--frozen-lockfile', '--config.node-linker=hoisted', '--config.package-import-method=copy', '--reporter=append-only'], { cwd: PAYLOAD, quiet: true });
  log('Trình duyệt render Remotion (mac-arm64)…');
  await mustRun(process.execPath, ['-e', "import('@remotion/renderer').then((r) => r.ensureBrowser()).then(() => console.log('browser OK'))"], { cwd: PAYLOAD });
  fs.writeFileSync(path.join(PAYLOAD, 'node_modules', '.xuong-bundled'), `${version}\n`);

  // 4. Python riêng + .venv âm thanh/tư liệu → runtime/python + .venv; sinh font + kho SFX bằng chính các thứ vừa cài
  const env = uvEnv(path.join(PAYLOAD, 'runtime/python'));
  log(`Python ${PY_VER} + thư viện âm thanh/tư liệu (uv sync)…`);
  await mustRun(path.join(uvDir, 'uv'), ['sync', '--frozen', '--no-editable', '--python', PY_VER], { cwd: PAYLOAD, env, quiet: true });
  await mustRun(process.execPath, ['tools/sync-fonts.mjs'], { cwd: PAYLOAD });
  await mustRun(path.join(PAYLOAD, '.venv/bin/python'), ['tools/audio/sfx_bank.py'], { cwd: PAYLOAD, quiet: true });
  log(`Font + kho SFX: ${fs.readdirSync(path.join(PAYLOAD, 'assets/sfx')).length} âm thanh`);

  // 5. VieNeu-TTS mang theo được + model → VieNeu-TTS, hf-cache
  const VN = path.join(PAYLOAD, 'VieNeu-TTS');
  log(`VieNeu-TTS ${VIENEU_REF.slice(0, 7)} (git + uv sync, vài phút)…`);
  await mustRun('git', ['clone', '--filter=blob:none', '--no-checkout', VIENEU_REPO, VN], { quiet: true });
  await mustRun('git', ['-C', VN, 'checkout', '--quiet', VIENEU_REF]);
  fs.rmSync(path.join(VN, '.git'), { recursive: true, force: true });
  await mustRun(path.join(uvDir, 'uv'), ['sync', '--frozen', '--no-editable', '--python', PY_VER], { cwd: VN, env: uvEnv(path.join(VN, '.python')), quiet: true });
  const hf = path.join(PAYLOAD, 'hf-cache');
  log('Model giọng đọc (khoảng 1 GB)…');
  await mustRun(path.join(VN, '.venv/bin/python'), ['-X', 'utf8', '-c', 'from vieneu import Vieneu; Vieneu(); print("model OK")'], { cwd: VN, env: { ...process.env, HF_HOME: hf } });
  // đọc thử một câu qua đúng đường đi của xưởng (config.env tạm, xoá ngay)
  const cfg = path.join(PAYLOAD, 'tools/tts-vi/config.env'), wav = path.join(STAGE, 'thu.wav');
  const ex = fs.readFileSync(path.join(PAYLOAD, 'tools/tts-vi/config.example.env'), 'utf8');
  fs.writeFileSync(cfg, ex.replace(/^VIENEU_DIR=.*$/m, `VIENEU_DIR=${VN}`).replace(/^HF_HOME=.*$/m, `HF_HOME=${hf}`));
  try {
    await mustRun(path.join(VN, '.venv/bin/python'), ['-X', 'utf8', '-I', path.join(PAYLOAD, 'tools/tts-vi/tts_vi.py'), 'Xin chào, đây là câu đọc thử của Xưởng phim.', '-o', wav, '--engine', 'vieneu'], { cwd: VN, env: { ...process.env, HF_HOME: hf, HF_HUB_OFFLINE: '1' }, quiet: true });
    if (!fs.existsSync(wav) || fs.statSync(wav).size < 20000) throw new Error('Đọc thử không ra tiếng');
    log('Đọc thử giọng: VieNeu chạy được.');
  } finally { fs.rmSync(cfg, { force: true }); fs.rmSync(wav, { force: true }); }

  // 6. thử lại như sau khi cài: dời payload sang chỗ khác → relocateVenv → python chạy (bắt lỗi symlink tuyệt đối, bẫy TW #28)
  const moved = path.join(STAGE, 'thu-doi-cho');
  fs.renameSync(PAYLOAD, moved);
  try {
    relocateVenv(path.join(moved, '.venv'), path.join(moved, 'runtime/python'));
    relocateVenv(path.join(moved, 'VieNeu-TTS/.venv'), path.join(moved, 'VieNeu-TTS/.python'));
    for (const py of [path.join(moved, '.venv/bin/python'), path.join(moved, 'VieNeu-TTS/.venv/bin/python')]) {
      const r = spawnSync(py, ['-c', 'import sys; print(sys.prefix)'], { encoding: 'utf8' });
      if (r.status !== 0) throw new Error(`Python không chạy sau khi dời chỗ: ${py}\n${r.stderr}`);
    }
    log('Thử dời chỗ cài: Python vẫn chạy.');
  } finally { fs.renameSync(moved, PAYLOAD); }
  relocateVenv(path.join(PAYLOAD, '.venv'), path.join(PAYLOAD, 'runtime/python'));
  relocateVenv(path.join(VN, '.venv'), path.join(VN, '.python'));

  // 7. ứng dụng mở nhanh "Xưởng phim v2.app" (postinstall chép vào /Applications): script launcher + biểu tượng .icns
  const appB = path.join(PAYLOAD, 'Xưởng phim v2.app', 'Contents');
  fs.mkdirSync(path.join(appB, 'MacOS'), { recursive: true });
  fs.mkdirSync(path.join(appB, 'Resources'), { recursive: true });
  fs.copyFileSync(path.join(ROOT, 'tools/mac/launcher.sh'), path.join(appB, 'MacOS', 'launcher'));
  fs.chmodSync(path.join(appB, 'MacOS', 'launcher'), 0o755);
  fs.writeFileSync(path.join(appB, 'Info.plist'), `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleName</key><string>Xưởng phim v2</string>
<key>CFBundleDisplayName</key><string>Xưởng phim v2</string>
<key>CFBundleIdentifier</key><string>vn.misa.xuong-phim-v2.launcher</string>
<key>CFBundleVersion</key><string>${version}</string>
<key>CFBundleShortVersionString</key><string>${version}</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleExecutable</key><string>launcher</string>
<key>CFBundleIconFile</key><string>app</string>
<key>LSMinimumSystemVersion</key><string>12.0</string>
<key>LSUIElement</key><true/>
</dict></plist>
`);
  const iconset = path.join(STAGE, 'app.iconset');
  fs.mkdirSync(iconset, { recursive: true });
  for (const s of [16, 32, 64, 128, 256]) {
    spawnSync('sips', ['-z', String(s), String(s), path.join(ROOT, 'assets/app-256.png'), '--out', path.join(iconset, `icon_${s}x${s}.png`)]);
    if (s <= 128) spawnSync('sips', ['-z', String(s * 2), String(s * 2), path.join(ROOT, 'assets/app-256.png'), '--out', path.join(iconset, `icon_${s}x${s}@2x.png`)]);
  }
  if (spawnSync('iconutil', ['-c', 'icns', iconset, '-o', path.join(appB, 'Resources', 'app.icns')]).status !== 0) log('  (không tạo được biểu tượng .icns — ứng dụng dùng biểu tượng mặc định)');
  fs.copyFileSync(path.join(ROOT, 'tools/mac/claude-login.command'), path.join(PAYLOAD, 'tools/mac/claude-login.command'));
  fs.chmodSync(path.join(PAYLOAD, 'tools/mac/claude-login.command'), 0o755);

  // 8. .pkg — không cho Installer "dời" bundle sang chỗ khác (mặc định pkgbuild cho dời nếu thấy bản cũ ở nơi khác)
  const comp = path.join(STAGE, 'component.plist');
  await mustRun('pkgbuild', ['--analyze', '--root', PAYLOAD, comp]);
  spawnSync('plutil', ['-convert', 'json', comp, '-o', `${comp}.json`]);
  const bundles = JSON.parse(fs.readFileSync(`${comp}.json`, 'utf8')).map((b) => ({ ...b, BundleIsRelocatable: false }));
  fs.writeFileSync(`${comp}.json`, JSON.stringify(bundles));
  spawnSync('plutil', ['-convert', 'xml1', `${comp}.json`, '-o', comp]);
  log(`  ${bundles.length} bundle: không cho dời chỗ`);
  const scripts = path.join(STAGE, 'scripts');
  fs.mkdirSync(scripts, { recursive: true });
  fs.copyFileSync(path.join(ROOT, 'tools/mac/postinstall'), path.join(scripts, 'postinstall'));
  fs.chmodSync(path.join(scripts, 'postinstall'), 0o755);
  const pkg = path.join(OUT, `XuongPhimV2-${version}-mac-arm64.pkg`);
  fs.rmSync(pkg, { force: true });
  log('Đóng gói .pkg (pkgbuild, vài phút)…');
  await mustRun('pkgbuild', ['--root', PAYLOAD, '--install-location', '/Users/Shared/XuongPhimV2', '--scripts', scripts, '--component-plist', comp, '--identifier', 'vn.misa.xuong-phim-v2', '--version', version, '--ownership', 'recommended', pkg]);
  fs.rmSync(STAGE, { recursive: true, force: true });
  log(`Xong sau ${Math.round((Date.now() - t0) / 60000)} phút: ${pkg} (${Math.round(fs.statSync(pkg).size / 2 ** 20)} MB)`);
} catch (e) { die(e.message); }
