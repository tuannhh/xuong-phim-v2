// Tự cập nhật Xưởng phim v2 từ GitHub Release (theo TW Film Agent — tools/updater.mjs + tools/apply-update.mjs).
// Chỉ bản cài bằng bộ cài trên Windows; máy có .git (máy phát triển) cập nhật bằng git pull.
// Mỗi bản phát hành (tools/windows/build-installer.mjs dựng; người dùng tự bấm phát hành trên GitHub) có thêm:
//   update.json                          { format, version, lockHash, build:{ node, vieneu, lumreels }, minFrom, app:{name,size,sha256}, modules:{…} }
//   XuongPhimV2-app-<bản>.tar.gz           mã nguồn + .app-files.txt (vài MB)
//   XuongPhimV2-modules-<lock>.tar.gz      node_modules (chỉ tải khi pnpm-lock.yaml đổi)
// check(): đọc bản mới nhất (20 giây sau khi mở + 6 giờ một lần nếu bật "tự kiểm tra", hoặc khi bấm "Kiểm tra").
// apply(): tải gói, kiểm SHA-256, giải nén vào <ứng dụng>/.cap-nhat/<bản>/, ghi plan.json, mở tools/apply-update.mjs NGOÀI cây
//   tiến trình của máy chủ (WMI) rồi tắt máy chủ; script đó thay file, mở lại, không lên thì trả bản cũ (bẫy TW #32–34).
// Bản mới đổi Node / VieNeu / bộ phong cách dựng sẵn → cần bộ cài đầy đủ (không tự cập nhật).
// Repo riêng tư: cần GitHub token (chỉ quyền đọc Contents của repo) — lưu ở ~/.config/xuong-phim-v2/cap-nhat-cai-dat.json (quyền 600),
//   không bao giờ trả về trình duyệt. Thử không cần GitHub: XUONG_UPDATE_FEED=<thư mục có update.json + các gói + notes.md>.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { Readable } from 'node:stream';
import { pipeline as pipe } from 'node:stream/promises';
import { ROOT, IS_WIN } from './platform.mjs';
import { CONF_DIR } from './output.mjs';

export const DEFAULT_REPO = 'tuannhh/xuong-phim-v2';
const FEED = () => process.env.XUONG_UPDATE_FEED || '';
export const WORK = path.join(ROOT, '.cap-nhat');
const SETTINGS = () => path.join(process.env.XUONG_CONFIG_DIR || CONF_DIR, 'cap-nhat-cai-dat.json');
const RESULT = () => path.join(process.env.XUONG_CONFIG_DIR || CONF_DIR, 'cap-nhat.json');
const TASK = 'Xuong phim v2'; // tools/autostart.mjs
const REG_KEY = String.raw`Software\Microsoft\Windows\CurrentVersion\Uninstall\{2B737928-9424-47AE-BFA9-774D6E5B386D}_is1`;
const STARTUP_VBS = IS_WIN ? path.join(process.env.APPDATA ?? '', 'Microsoft/Windows/Start Menu/Programs/Startup/xuong-phim-v2.vbs') : '';
const UA = 'xuong-phim-v2-updater';
const TAR = IS_WIN ? path.join(process.env.SystemRoot ?? 'C:/Windows', 'System32', 'tar.exe') : 'tar'; // tar của Git hiểu "D:" là máy ở xa (bẫy TW #23)
export const PKG_PREFIX = 'XuongPhimV2';

const readJ = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
export const currentVersion = () => readJ(path.join(ROOT, 'package.json'), {}).version ?? '0.0.0';
/** thông tin bản dựng (build-installer ghi .xuong-build.json): Node, VieNeu, LumReels đi kèm */
export const buildInfo = () => readJ(path.join(ROOT, '.xuong-build.json'), null);

// ───── cài đặt (trang Thiết lập): tự kiểm tra, tự cài khi rảnh, repo, token
export function settings() {
  const s = readJ(SETTINGS(), {});
  return { auto: s.auto !== false, autoApply: s.autoApply === true, repo: process.env.XUONG_UPDATE_REPO || s.repo || DEFAULT_REPO, token: typeof s.token === 'string' ? s.token : '' };
}
export const publicSettings = () => { const { token, ...s } = settings(); return { ...s, hasToken: !!token }; };
export function saveSettings(b = {}) {
  const cur = readJ(SETTINGS(), {});
  const next = { ...cur };
  if ('auto' in b) next.auto = !!b.auto;
  if ('autoApply' in b) next.autoApply = !!b.autoApply;
  if ('repo' in b) {
    const r = String(b.repo ?? '').trim();
    if (r && !/^[\w.-]+\/[\w.-]+$/.test(r)) throw Object.assign(new Error('Repo GitHub dạng chủ/tên, ví dụ tuannhh/xuong-phim-v2.'), { code: 400 });
    next.repo = r || undefined;
  }
  if ('token' in b) {
    const t = String(b.token ?? '').trim();
    if (t && !/^(gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{40,})$/.test(t)) throw Object.assign(new Error('Token GitHub không đúng dạng (ghp_… hoặc github_pat_…).'), { code: 400 });
    next.token = t || undefined;
  }
  fs.mkdirSync(path.dirname(SETTINGS()), { recursive: true, mode: 0o700 });
  const tmp = `${SETTINGS()}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(next, null, 1), { mode: 0o600 });
  fs.renameSync(tmp, SETTINGS());
  state = null; // đổi repo/token → hỏi lại
  return publicSettings();
}

/** so phiên bản a.b.c: >0 nếu a mới hơn b */
export function cmp(a, b) {
  const p = (v) => String(v ?? '').replace(/^v/i, '').split(/[.-]/).slice(0, 3).map((x) => parseInt(x, 10) || 0);
  const [x, y] = [p(a), p(b)];
  for (let i = 0; i < 3; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) - (y[i] ?? 0);
  return 0;
}
/** dấu của pnpm-lock.yaml (bỏ khác biệt CRLF/LF) — đổi thì phải thay node_modules */
export function lockHash(file = path.join(ROOT, 'pnpm-lock.yaml')) {
  try { return crypto.createHash('sha256').update(fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n')).digest('hex'); } catch { return ''; }
}
export const sha256 = (file) => new Promise((ok, no) => {
  const h = crypto.createHash('sha256');
  fs.createReadStream(file).on('data', (d) => h.update(d)).on('end', () => ok(h.digest('hex'))).on('error', no);
});

/** cách chạy bản này: git (máy phát triển) | release (bản cài) | unsupported */
export function mode() {
  if (fs.existsSync(path.join(ROOT, '.git'))) return 'git';
  if (!IS_WIN && !FEED()) return 'unsupported';
  return 'release';
}

const SAFE_NAME = /^[\w.-]{1,120}$/;
function checkManifest(u) {
  if (!u || u.format !== 1 || !u.version || !u.app?.name || !SAFE_NAME.test(u.app.name) || !/^[0-9a-f]{64}$/.test(u.app.sha256 ?? '') || !(u.app.size > 0)) throw new Error('update.json của bản mới không hợp lệ.');
  if (u.modules && (!SAFE_NAME.test(u.modules.name ?? '') || !/^[0-9a-f]{64}$/.test(u.modules.sha256 ?? '') || !(u.modules.size > 0))) throw new Error('update.json: mục modules không hợp lệ.');
  return u;
}
const ghHeaders = (accept = 'application/vnd.github+json') => { const t = settings().token; return { 'user-agent': UA, accept, 'x-github-api-version': '2022-11-28', ...(t ? { authorization: `Bearer ${t}` } : {}) }; };

/** bản mới nhất: { version, notes, publishedAt, url, manifest, assets:{name→{url,size}}, installer } */
async function latest() {
  const feed = FEED();
  if (feed) {
    const u = checkManifest(JSON.parse(fs.readFileSync(path.join(feed, 'update.json'), 'utf8')));
    let notes = '';
    try { notes = fs.readFileSync(path.join(feed, 'notes.md'), 'utf8'); } catch { /* không có ghi chú */ }
    const assets = Object.fromEntries(fs.readdirSync(feed).map((n) => [n, { url: path.join(feed, n), size: fs.statSync(path.join(feed, n)).size }]));
    return { version: u.version, notes, publishedAt: fs.statSync(path.join(feed, 'update.json')).mtime.toISOString(), url: feed, manifest: u, assets, installer: null };
  }
  const { repo, token } = settings();
  const r = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, { headers: ghHeaders(), signal: AbortSignal.timeout(15000) });
  if (r.status === 404) throw new Error(token ? `Chưa có bản phát hành nào trên GitHub (${repo}), hoặc token không có quyền đọc repo này.` : `Chưa thấy bản phát hành (${repo}). Repo riêng tư cần GitHub token ở mục này.`);
  if (r.status === 401) throw new Error('GitHub từ chối token (sai hoặc đã hết hạn) — dán token mới.');
  if (r.status === 403 || r.status === 429) throw new Error('GitHub tạm chặn vì hỏi quá nhiều lần — thử lại sau ít phút.');
  if (!r.ok) throw new Error(`GitHub trả lỗi HTTP ${r.status}.`);
  const rel = await r.json();
  // repo riêng tư: tải qua API (url của asset + Accept octet-stream); repo công khai: browser_download_url
  const assets = Object.fromEntries((rel.assets ?? []).map((a) => [a.name, { url: token ? a.url : a.browser_download_url, size: a.size, api: !!token }]));
  const inst = (rel.assets ?? []).find((a) => /^XuongPhimV2-Setup-.*\.exe$/i.test(a.name));
  const base = { version: String(rel.tag_name ?? '').replace(/^v/i, ''), notes: String(rel.body ?? '').slice(0, 8000), publishedAt: rel.published_at, url: rel.html_url, assets, installer: inst ? { name: inst.name, size: inst.size, url: rel.html_url } : null };
  if (!assets['update.json']) return { ...base, manifest: null };
  const m = await fetch(assets['update.json'].url, { headers: assets['update.json'].api ? ghHeaders('application/octet-stream') : { 'user-agent': UA }, redirect: 'follow', signal: AbortSignal.timeout(15000) });
  if (!m.ok) throw new Error(`Không tải được update.json (HTTP ${m.status}).`);
  return { ...base, manifest: checkManifest(await m.json()) };
}

let state = null;  // kết quả lần hỏi gần nhất
let inflight = null;

/** hỏi bản mới nhất. Lỗi mạng không ném ra: trả { error }. fresh=false dùng kết quả trong 10 phút gần nhất. */
export async function check({ fresh = false } = {}) {
  if (!fresh && state && Date.now() - Date.parse(state.checkedAt) < 10 * 60e3) return status();
  if (inflight) return inflight;
  inflight = (async () => {
    const current = currentVersion();
    const s = { current, mode: mode(), checkedAt: new Date().toISOString(), error: '' };
    try {
      const l = await latest();
      Object.assign(s, { latest: l.version, notes: l.notes, publishedAt: l.publishedAt, url: l.url, installer: l.installer, available: cmp(l.version, current) > 0 });
      const u = l.manifest;
      if (!u) {
        s.canApply = false;
        s.reason = 'Bản phát hành này chưa có gói cập nhật — tải bộ cài để cài đè.';
      } else {
        const b = buildInfo() ?? {};
        const needModules = !!u.modules && u.lockHash !== lockHash();
        const changed = ['node', 'vieneu', 'lumreels'].filter((k) => u.build?.[k] && b[k] && u.build[k] !== b[k]);
        const tooOld = u.minFrom && cmp(current, u.minFrom) < 0;
        Object.assign(s, { needModules, needInstaller: !!(changed.length || tooOld || !b.node), size: u.app.size + (needModules ? u.modules.size : 0) });
        for (const a of [u.app, needModules && u.modules].filter(Boolean)) if (!l.assets[a.name]) { s.needInstaller = true; s.reason = `Bản phát hành thiếu gói ${a.name}.`; }
        if (changed.length) s.reason = `Bản ${u.version} đổi ${changed.map((k) => ({ node: 'Node.js', vieneu: 'bộ đọc giọng', lumreels: 'bộ phong cách dựng sẵn' })[k]).join(', ')} — cần cài bằng bộ cài đầy đủ.`;
        else if (tooOld) s.reason = `Từ bản ${current} cần cài bằng bộ cài đầy đủ (bản ${u.minFrom} trở lên mới tự cập nhật được).`;
        else if (!b.node && s.mode === 'release') s.reason = 'Bản đang cài chưa hỗ trợ tự cập nhật — cài một lần bằng bộ cài mới.';
        s.canApply = s.mode === 'release' && !s.needInstaller;
        s._manifest = u; s._assets = l.assets;
      }
      if (s.mode === 'git') { s.canApply = false; s.reason = 'Xưởng đang chạy từ mã nguồn (git) — cập nhật bằng git pull.'; }
      if (s.mode === 'unsupported') { s.canApply = false; s.reason = 'Tự cập nhật chỉ dùng cho bản cài trên Windows.'; }
    } catch (e) {
      s.error = String(e.message ?? e);
      if (state?.latest) Object.assign(s, { latest: state.latest, notes: state.notes, publishedAt: state.publishedAt, url: state.url, installer: state.installer, available: cmp(state.latest, current) > 0, canApply: false });
    }
    state = s;
    return status();
  })().finally(() => { inflight = null; });
  return inflight;
}

/** trạng thái cho trang web (không có dữ liệu nội bộ, không token) */
export function status() {
  const { _manifest, _assets, ...s } = state ?? { current: currentVersion(), mode: mode() };
  return { ...s, settings: publicSettings(), last: readJ(RESULT(), null), build: buildInfo() };
}

async function download(src, file, { size, sha, log, signal, label }) {
  if (fs.existsSync(file) && fs.statSync(file).size === size && (await sha256(file)) === sha) { log(`  ${label}: đã tải ở lần trước, dùng lại`); return; }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const part = `${file}.part`;
  if (FEED()) fs.copyFileSync(src.url, part);
  else {
    // repo riêng tư: API trả 302 sang máy chứa file — fetch bỏ header authorization khi chuyển sang máy khác (đúng chuẩn)
    const r = await fetch(src.url, { headers: src.api ? ghHeaders('application/octet-stream') : { 'user-agent': UA }, redirect: 'follow', signal });
    if (!r.ok) throw new Error(`Tải ${label} lỗi HTTP ${r.status}.`);
    let got = 0, mark = 0;
    const body = Readable.fromWeb(r.body);
    body.on('data', (d) => {
      got += d.length;
      const pct = Math.floor((got / size) * 100);
      if (pct >= mark + 10) { mark = pct - (pct % 10); log(`  ${label}: ${mark}% (${(got / 2 ** 20).toFixed(1)}/${(size / 2 ** 20).toFixed(1)} MB)`); }
    });
    await pipe(body, fs.createWriteStream(part), { signal });
  }
  const real = fs.statSync(part).size;
  if (real !== size) throw new Error(`${label} tải về thiếu (${real}/${size} byte) — thử lại.`);
  if ((await sha256(part)) !== sha) throw new Error(`${label} tải về không khớp mã kiểm tra SHA-256 — thử lại.`);
  fs.renameSync(part, file);
}

function extract(archive, dir) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const r = spawnSync(TAR, ['-xzf', archive, '-C', dir], { encoding: 'utf8', windowsHide: true });
  if (r.status !== 0) throw new Error(`Giải nén ${path.basename(archive)} lỗi: ${(r.stderr || r.error?.message || '').slice(0, 300)}`);
}

const ENV_KEYS = ['PORT', 'XUONG_CONFIG_DIR', 'XUONG_OUTPUT_DIR', 'XUONG_GL', 'XUONG_CONCURRENCY', 'LUMREELS_DIR', 'LEMO_LIB', 'LEMO_MY_STYLES', 'STUDIO_CLAUDE_BIN', 'STUDIO_CLAUDE_MODEL',
  'PATH', 'Path', 'XUONG_SERIES_DIR', 'XUONG_UPDATE_FEED', 'XUONG_UPDATE_REPO', 'XUONG_AUTOSTART', 'XUONG_BOOT'];

/** cách mở lại máy chủ sau khi thay file — giống cách nó đang chạy */
export function restartPlan(env = process.env) {
  if (env.XUONG_BOOT === '1') return { mode: 'task', task: TASK };
  if (env.XUONG_AUTOSTART === '1' && STARTUP_VBS && fs.existsSync(STARTUP_VBS)) return { mode: 'vbs', vbs: STARTUP_VBS };
  // như start.ps1; bản chạy thử (XUONG_CONFIG_DIR riêng) ghi nhật ký trong .cap-nhat để không lẫn nhật ký của bản thật
  return { mode: 'hidden', log: env.XUONG_CONFIG_DIR || !env.LOCALAPPDATA ? path.join(WORK, 'server.log') : path.join(env.LOCALAPPDATA, 'xuong-phim', 'xuong-phim-v2.log') };
}

/** mở script thay file NGOÀI cây tiến trình của máy chủ (Task Scheduler tắt cả cây khi tác vụ dừng — bẫy TW #32) */
function launch(node, script, plan, cwd) {
  if (IS_WIN) {
    const cmd = `"${node}" "${script}" "${plan}"`;
    const ps = "$si = New-CimInstance -ClassName Win32_ProcessStartup -ClientOnly -Property @{ShowWindow=[uint16]0}; $r = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{CommandLine=$env:XUONG_UPD_CMD; CurrentDirectory=$env:XUONG_UPD_CWD; ProcessStartupInformation=$si}; [string]$r.ReturnValue + '|' + [string]$r.ProcessId";
    const r = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ps], { encoding: 'utf8', windowsHide: true, env: { ...process.env, XUONG_UPD_CMD: cmd, XUONG_UPD_CWD: cwd }, timeout: 30000 });
    const [code, pid] = String(r.stdout ?? '').trim().split('|');
    if (code === '0' && +pid > 0) return `WMI pid ${pid}`;
  }
  const ch = spawn(node, [script, plan], { cwd, detached: true, stdio: 'ignore', windowsHide: true });
  ch.unref();
  return `pid ${ch.pid}`;
}

/** tải + chuẩn bị bản mới rồi tắt máy chủ để script ngoài thay file. Chạy như một việc của máy chủ (action 'update').
 *  idle(): true khi không còn việc chờ trong hàng (máy chủ truyền vào). */
export async function apply({ log = console.log, signal, idle = () => true, exit = (c) => process.exit(c) } = {}) {
  log('Kiểm tra bản mới…');
  const s = await check({ fresh: true });
  if (s.error) throw new Error(`Không kiểm tra được bản mới: ${s.error}`);
  if (!s.available) throw new Error(`Đang dùng bản mới nhất (${s.current}).`);
  if (!s.canApply) throw new Error(s.reason || 'Bản này không cập nhật tự động được — tải bộ cài để cài đè.');
  const u = state._manifest, assets = state._assets;
  const need = u.app.size * 5 + (s.needModules ? u.modules.size * 4 : 0);
  try {
    const st = fs.statfsSync(ROOT);
    if (st.bavail * st.bsize < need + 200 * 2 ** 20) throw new Error(`Ổ đĩa chứa ứng dụng không đủ chỗ: cần khoảng ${Math.ceil(need / 2 ** 20) + 200} MB trống.`);
  } catch (e) { if (!e.code) throw e; }
  fs.mkdirSync(WORK, { recursive: true });
  // dọn lần cập nhật dở trước (giữ gói đã tải đúng để dùng lại); server.log/apply.log có thể đang mở — Windows không cho xoá (bẫy TW #33)
  for (const n of fs.readdirSync(WORK)) if (!['tai', 'apply.log', 'server.log'].includes(n)) { try { fs.rmSync(path.join(WORK, n), { recursive: true, force: true }); } catch (e) { log(`  chưa dọn được ${n}: ${e.code ?? e.message}`); } }
  const dl = path.join(WORK, 'tai');
  log(`Bản ${s.current} → ${u.version}: tải ${(s.size / 2 ** 20).toFixed(1)} MB${s.needModules ? ' (gồm thư viện vì bản mới đổi thư viện)' : ''}`);
  const appZip = path.join(dl, u.app.name);
  await download(assets[u.app.name], appZip, { size: u.app.size, sha: u.app.sha256, log, signal, label: 'Gói ứng dụng' });
  let modZip = null;
  if (s.needModules) {
    modZip = path.join(dl, u.modules.name);
    await download(assets[u.modules.name], modZip, { size: u.modules.size, sha: u.modules.sha256, log, signal, label: 'Gói thư viện' });
  }
  if (signal?.aborted) throw new Error('Đã dừng.');
  log('Giải nén và kiểm tra…');
  const stage = path.join(WORK, u.version);
  extract(appZip, stage);
  const pkg = readJ(path.join(stage, 'package.json'), {});
  if (pkg.version !== u.version) throw new Error(`Gói ứng dụng là bản ${pkg.version}, không phải ${u.version}.`);
  if (!['.app-files.txt', 'tools/web/server.mjs', 'web/index.html', 'tools/apply-update.mjs'].every((f) => fs.existsSync(path.join(stage, f)))) throw new Error('Gói ứng dụng thiếu file chính.');
  let modules = null;
  if (modZip) {
    modules = path.join(WORK, `modules-${u.version}`);
    extract(modZip, modules);
    if (!fs.existsSync(path.join(modules, 'node_modules', 'remotion', 'package.json'))) throw new Error('Gói thư viện thiếu Remotion.');
  }
  log(`  gói hợp lệ: ${fs.readFileSync(path.join(stage, '.app-files.txt'), 'utf8').split(/\r?\n/).filter(Boolean).length} file`);
  if (!idle()) throw new Error('Có việc đang chờ trong hàng — đợi chạy xong rồi cập nhật.');
  const env = Object.fromEntries(ENV_KEYS.filter((k) => process.env[k] != null).map((k) => [k, process.env[k]]));
  const plan = {
    root: ROOT, from: s.current, to: u.version, stage, modules, port: +(process.env.PORT || 4730), pid: process.pid,
    restart: restartPlan(), node: process.execPath, env, resultFile: RESULT(), regKey: REG_KEY,
    serverLog: path.join(WORK, 'server.log'), cleanup: [dl],
  };
  const planFile = path.join(WORK, 'plan.json');
  fs.writeFileSync(planFile, JSON.stringify(plan, null, 1));
  // chạy bản trình thay file của BẢN MỚI (sửa lỗi của trình thay file có hiệu lực ngay lần cập nhật này)
  const script = path.join(WORK, 'apply.mjs');
  fs.copyFileSync(path.join(stage, 'tools', 'apply-update.mjs'), script);
  fs.rmSync(RESULT(), { force: true });
  log(`Mở trình thay file (${launch(process.execPath, script, planFile, WORK)}), cách mở lại: ${plan.restart.mode}`);
  log('Xưởng phim tắt trong giây lát rồi tự mở lại bản mới (khoảng 10–30 giây) — tải lại trang sau đó.');
  setTimeout(() => exit(0), 1500); // sau khi việc ghi "xong" vào nhật ký
  return { restarting: true, from: s.current, to: u.version };
}
