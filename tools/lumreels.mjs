// Động cơ hình LumReels cho Xưởng phim v2.
// Tập có `engine: "lumreels"` (hoặc bible.engine = "lumreels"): Xưởng phim vẫn lo lời thoại, giọng VieNeu (tts-vi), mốc thời gian, phụ đề;
// LumReels (máy chủ http://127.0.0.1:4400, D:\MISA-project\lumreels) vẽ toàn bộ hình theo một trong 140+ phong cách, kèm nhạc + SFX khớp chuyển động.
// Cuối cùng ghép: hình LumReels + giọng Xưởng phim (nhạc LumReels tự hạ khi có lời) + phụ đề → out/<id>.mp4, -14 LUFS.
//
// episode.json (phần riêng):
//   "engine": "lumreels",
//   "lumreels": { "template": "009", "notes": "chỉ đạo hình (tuỳ chọn)", "music": "auto|none|<style>", "captions": true, "model": "auto" }
//   scenes[] vẫn như cũ (id, lines) — type "beat" (một nhịp hình), props.visual = mô tả hình cho nhịp đó.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { ensureLumreels } from './lumreels-run.mjs';
import { lumreelsDir } from './output.mjs';
import { readJSON, writeJSON, dirs } from './lib.mjs';

export const LUM_URL = (process.env.LUMREELS_URL || 'http://127.0.0.1:4400').replace(/\/$/, '');
const FORMAT_TO_ASPECT = { '9:16': '9:16', '16:9': '16:9', '1:1': '1:1', '4:5': '4:5' };
const DONE = new Set(['done', 'error']);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export const isLumreels = (bible, episode) => (episode?.engine ?? bible?.engine) === 'lumreels';
// nhạc nền LumReels của một tập: nút "Đổi nhạc nền" (epDir/nhac.json — tách khỏi episode.json để không mất duyệt kịch bản) → kịch bản → series
export const MUSIC_STYLES = ['auto', 'none', 'chill', 'upbeat', 'tense', 'playful', 'epic', 'retro-8bit', 'piano', 'news'];
export const musicOf = (epDir, bible, episode) => {
  const m = readJSON(path.join(epDir, 'nhac.json'), {})?.music ?? episode?.lumreels?.music ?? bible?.lumMusic ?? 'auto';
  return MUSIC_STYLES.includes(m) ? m : 'auto';
};

async function api(method, p, body, timeout = 60000) {
  let r;
  try {
    r = await fetch(`${LUM_URL}${p}`, { method, headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(timeout) });
  } catch (e) {
    throw new Error(`Không gọi được LumReels ở ${LUM_URL} (${e.cause?.code ?? e.message}). Mở LumReels (thư mục ${lumreelsDir()}) rồi thử lại.`);
  }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`LumReels: ${j.error || `lỗi ${r.status}`}`);
  return j;
}

export const lumAlive = () => fetch(`${LUM_URL}/api/version`, { signal: AbortSignal.timeout(3000) }).then((r) => r.ok).catch(() => false);

let tplCache = null;
export async function listTemplates() {
  if (!tplCache) tplCache = (await api('GET', '/api/templates')).map((t) => ({ id: t.id, name: t.name, category: t.category, genre: t.genre, blurb: t.blurb, narration: t.narration, thumb: t.thumb ? `${LUM_URL}${t.thumb}` : null, video: t.video ? `${LUM_URL}${t.video}` : null, technique: t.technique }));
  return tplCache;
}

// ───────── kiểm episode (gọi từ ep.mjs check)
export async function checkLumreels(episode) {
  const errs = [], warns = [];
  const lr = episode.lumreels ?? {};
  if (!lr.template) errs.push('thiếu lumreels.template (mã phong cách, vd "009" — xem docs/lumreels-styles.md)');
  else if (await lumAlive()) {
    const t = (await listTemplates()).find((x) => x.id === String(lr.template));
    if (!t) errs.push(`phong cách LumReels "${lr.template}" không có`);
  } else warns.push('LumReels chưa chạy — chưa kiểm được mã phong cách');
  for (const s of episode.scenes ?? []) if (s.type && !['beat', 'lumreels'].includes(s.type)) errs.push(`${s.id}: tập LumReels chỉ dùng cảnh "beat" (hình do LumReels vẽ) — đang là "${s.type}"`);
  if (lr.notes && String(lr.notes).length > 800) warns.push('lumreels.notes dài quá 800 ký tự — sẽ bị cắt');
  return { errs, warns };
}

// ───────── nội dung gửi LumReels: lời đọc có mốc thời gian + chỉ đạo hình theo nhịp
export function buildContent(bible, episode, timed) {
  const fps = timed.fps;
  const sec = (f) => (f / fps).toFixed(1);
  const lr = episode.lumreels ?? {};
  // phim không lời (series chọn "Không lời", thường theo phong cách thiết kế không giọng): chữ trên hình + nhạc + SFX mang thông điệp
  if ((episode.voiceMode ?? bible.voiceMode) === 'none') {
    const body = timed.scenes.map((s) => {
      const src = episode.scenes.find((x) => x.id === s.id) ?? {};
      return [`## Nhịp ${s.id} (${sec(s.from)}s–${sec(s.from + s.duration)}s)`, src.props?.visual ? `Hình: ${String(src.props.visual).slice(0, 260)}` : '', src.props?.text ? `Chữ trên hình: ${String(src.props.text).slice(0, 200)}` : ''].filter(Boolean).join('\n');
    });
    const tail = [
      ...(bible.visualNotes ? ['', `Ghi chú hình chung của cả series (giữ giống nhau mọi tập): ${String(bible.visualNotes).slice(0, 500)}`] : []),
      ...(lr.notes ? ['', `Chỉ đạo hình ảnh: ${String(lr.notes).slice(0, 800)}`] : []),
      '', 'Không vẽ logo MISA hay logo thương hiệu nào (thẻ logo do hệ thống ghép riêng).',
    ];
    const head = [`${episode.title}${episode.logline ? ` — ${episode.logline}` : ''}`, '',
      `Video ${(timed.durationInFrames / fps).toFixed(1)} giây, KHÔNG CÓ LỜI ĐỌC (đúng thiết kế của mẫu). Thông điệp nằm ở chữ trên hình + nhạc + SFX:`,
      '- KHÔNG viết voice trong audio.json. Nhạc + SFX là tiếng chính của phim.',
      '- Mỗi nhịp đổi hình đúng mốc dưới đây; "Chữ trên hình" hiện đúng nguyên văn tiếng Việt, đủ to và đủ lâu để đọc kịp.',
      '- Giữ đúng số liệu, tên riêng như trong chữ; không thêm số liệu khác.', ''];
    return [...head, ...body, ...tail].join('\n').slice(0, 3950);
  }
  const head = [
    `${episode.title}${episode.logline ? ` — ${episode.logline}` : ''}`,
    '',
    `Video ${(timed.durationInFrames / fps).toFixed(1)} giây. Dưới đây là LỜI ĐỌC CÓ MỐC THỜI GIAN của phim. Giọng đọc và phụ đề do hệ thống ghép sau khi render:`,
    '- KHÔNG viết voice trong audio.json, KHÔNG vẽ phụ đề lời đọc.',
    '- Vùng đáy dành cho phụ đề phải TRỐNG: không đặt dải chữ chạy, ticker, nút, chú thích hay số liệu ở đó (chỉ nền/hoạ tiết mờ).',
    `- Chừa trống ${lr.captions === false ? '0' : '22'}% chiều cao phía dưới khung (vùng phụ đề), không đặt chữ quan trọng ở đó.`,
    '- Hình phải minh hoạ đúng câu đang được đọc tại mốc đó (đổi khối hình/ý theo từng nhịp), chữ trên màn hình ngắn hơn lời đọc (từ khoá, con số).',
    '- Giữ đúng số liệu, tên riêng như trong lời; không thêm số liệu khác.',
    '',
  ];
  const body = [];
  for (const s of timed.scenes) {
    const src = episode.scenes.find((x) => x.id === s.id) ?? {};
    const vis = src.props?.visual ? ` [Hình: ${String(src.props.visual).slice(0, 200)}]` : '';
    body.push(`## Nhịp ${s.id} (${sec(s.from)}s–${sec(s.from + s.duration)}s)${vis}`);
    for (const l of s.lines ?? []) body.push(`[${sec(s.from + l.from)}s–${sec(s.from + l.to)}s] ${l.text}`);
  }
  const tail = [
    ...(bible.visualNotes ? ['', `Ghi chú hình chung của cả series (giữ giống nhau mọi tập): ${String(bible.visualNotes).slice(0, 500)}`] : []),
    ...(lr.notes ? ['', `Chỉ đạo hình ảnh: ${String(lr.notes).slice(0, 800)}`] : []),
    '', 'Không vẽ logo MISA hay logo thương hiệu nào (thẻ logo do hệ thống ghép riêng).',
  ];
  let content = [...head, ...body, ...tail].join('\n');
  if (content.length > 3950) {
    // quá giới hạn 4000 ký tự của LumReels: bỏ mô tả hình theo nhịp, giữ lời + mốc
    content = [...head, ...body.map((b) => b.replace(/ \[Hình: [^\]]*\]$/, '')), ...tail].join('\n').slice(0, 3950);
  }
  return content;
}

// ───────── chạy job LumReels (dùng lại job cũ nếu nội dung + phong cách không đổi và đã xong)
// đổi nhạc của job đã xong (LumReels trộn lại tiếng trên out.silent.mp4, không vẽ lại hình) rồi tải bản mới về
async function swapMusic(dir, rec, music, log) {
  log(`lumreels: đổi nhạc nền → ${music} (không vẽ lại hình)`);
  await api('POST', `/api/jobs/${rec.id}/audio`, { music, voice: 'none', sfx: rec.sfx !== false });
  const t0 = Date.now();
  let job;
  do {
    await sleep(3000);
    job = await api('GET', `/api/jobs/${rec.id}`);
    if (Date.now() - t0 > 10 * 60000) throw new Error(`LumReels trộn nhạc quá 10 phút (job ${rec.id})`);
  } while (job.audioBusy);
  if (job.status !== 'done' || !job.links?.mp4) throw new Error(`LumReels đổi nhạc lỗi: ${job.error ?? job.status}`);
  const r = await fetch(`${LUM_URL}${job.links.mp4}`, { signal: AbortSignal.timeout(10 * 60000) });
  if (!r.ok) throw new Error(`Tải MP4 từ LumReels lỗi ${r.status}`);
  const mp4 = path.join(dir, 'hinh.mp4');
  fs.writeFileSync(`${mp4}.part`, Buffer.from(await r.arrayBuffer()));
  fs.renameSync(`${mp4}.part`, mp4);
  writeJSON(path.join(dir, 'job.json'), { ...readJSON(path.join(dir, 'job.json'), {}), music, musicAt: new Date().toISOString() });
  log(`lumreels: xong nhạc mới sau ${Math.round((Date.now() - t0) / 1000)}s`);
}

export async function runLumreelsJob(epDir, { bible, episode, timed, log = console.log, force = false, reuseOnly = false }) {
  if (!reuseOnly) await ensureLumreels({ log });
  const D = dirs();
  const lr = episode.lumreels ?? {};
  const fps = timed.fps;
  const durationS = Math.min(600, Math.max(3, Math.ceil(timed.durationInFrames / fps)));
  const content = buildContent(bible, episode, timed);
  const req = {
    templateId: String(lr.template), content, durationS,
    aspect: FORMAT_TO_ASPECT[episode.format ?? bible.format ?? '9:16'] ?? '9:16',
    mode: 'auto', source: 'xuong-phim-v2', guidanceLang: 'vi',
    audio: { music: lr.music ?? 'auto', voice: 'none', sfx: lr.sfx !== false },
    ...(lr.model ? { model: lr.model } : {}),
  };
  // chữ ký nội dung KHÔNG tính nhạc: đổi nhạc chỉ trộn lại tiếng, không bắt AI vẽ lại hình (sigOld: job tạo trước khi có tính năng này)
  const hash = (o) => crypto.createHash('sha1').update(JSON.stringify(o)).digest('hex').slice(0, 12);
  const sig = hash({ ...req, audio: { ...req.audio, music: undefined } }), sigOld = hash(req);
  const music = req.audio.music;
  const dir = path.join(epDir, D.build, 'lumreels');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'content.md'), content);
  const recPath = path.join(dir, 'job.json');
  const rec = readJSON(recPath, {});
  const mp4 = path.join(dir, 'hinh.mp4');
  const same = rec.sig === sig || rec.sig === sigOld || (reuseOnly && rec.id);
  if (!force && same && rec.status === 'done' && fs.existsSync(mp4)) {
    if ((rec.music ?? 'auto') !== music) { if (!(await lumAlive())) await api('GET', '/api/version'); await swapMusic(dir, rec, music, log); }
    else log(`lumreels: dùng lại hình đã dựng (job ${rec.id}${reuseOnly ? '' : ', nội dung không đổi'})`);
    return { mp4, job: readJSON(recPath, rec) };
  }
  if (reuseOnly && fs.existsSync(mp4)) { log('lumreels: chỉ đổi giọng → dùng lại hình đã dựng'); return { mp4, job: rec }; }
  if (!(await lumAlive())) await api('GET', '/api/version'); // ném lỗi có hướng dẫn mở LumReels
  // job cũ cùng nội dung: đã xong → chỉ tải về; lỗi lúc xem thử/render (cảnh AI đã viết) → render lại, không bắt AI viết lại
  let job = !force && rec.sig === sig && rec.id ? await api('GET', `/api/jobs/${rec.id}`).catch(() => null) : null;
  if (job?.status === 'error' && job.paths && fs.existsSync(job.paths.scene ?? '')) {
    log(`lumreels: job ${job.id} lỗi lần trước (${job.error}) — render lại cảnh đã viết`);
    job = await api('POST', `/api/jobs/${job.id}/render`);
  } else if (job && job.status !== 'done' && !DONE.has(job.status)) {
    log(`lumreels: chờ job ${job.id} đang chạy`);
  } else if (job?.status !== 'done') {
    log(`lumreels: tạo job phong cách ${req.templateId} · ${durationS}s · ${req.aspect}…`);
    job = await api('POST', '/api/jobs', req);
    writeJSON(recPath, { id: job.id, sig, music, sfx: req.audio.sfx, status: job.status, template: req.templateId, createdAt: new Date().toISOString() });
    log(`lumreels: job ${job.id} — AI viết cảnh rồi render (thường 3–15 phút)`);
  }
  const t0 = Date.now();
  // Windows: thư mục đồng bộ Google Drive / trình quét virus đôi khi khoá file cảnh vừa chép (EBUSY) → render lại tối đa 2 lần
  const RETRYABLE = /EBUSY|EPERM|locked|snapshot chỉ ra|resource busy/i;
  for (let retry = 0; ; retry++) {
    let last = '', lastLog = 0;
    while (!DONE.has(job.status)) {
      if (Date.now() - t0 > 90 * 60000) throw new Error(`LumReels quá 90 phút chưa xong (job ${job.id}) — xem ${LUM_URL}`);
      await sleep(5000);
      job = await api('GET', `/api/jobs/${job.id}`).catch(() => job);
      if (job.status !== last || Date.now() - lastLog > 60000) {
        last = job.status; lastLog = Date.now();
        log(`  ${Math.round((Date.now() - t0) / 1000)}s · ${job.status}${job.log?.length ? ` · ${String(job.log[job.log.length - 1]).slice(0, 120)}` : ''}`);
      }
    }
    const why = `${job.error ?? ''}\n${(job.log ?? []).slice(-6).join('\n')}`;
    if (job.status !== 'error' || retry >= 2 || !RETRYABLE.test(why)) break;
    log(`lumreels: lỗi tạm (khoá file) — render lại lần ${retry + 1}`);
    await sleep(3000);
    job = await api('POST', `/api/jobs/${job.id}/render`);
  }
  writeJSON(recPath, { ...readJSON(recPath, {}), status: job.status, error: job.error ?? undefined, finishedAt: new Date().toISOString() });
  if (job.status === 'error') throw new Error(`LumReels báo lỗi: ${job.error ?? 'không rõ'} (job ${job.id})`);
  if (!job.links?.mp4) throw new Error(`LumReels xong nhưng không có MP4 (job ${job.id})`);
  const r = await fetch(`${LUM_URL}${job.links.mp4}`, { signal: AbortSignal.timeout(10 * 60000) });
  if (!r.ok) throw new Error(`Tải MP4 từ LumReels lỗi ${r.status}`);
  const tmp = `${mp4}.part`;
  fs.writeFileSync(tmp, Buffer.from(await r.arrayBuffer()));
  fs.renameSync(tmp, mp4);
  if (job.links.preview) {
    const p = await fetch(`${LUM_URL}${job.links.preview}`).catch(() => null);
    if (p?.ok) fs.writeFileSync(path.join(dir, 'preview.jpg'), Buffer.from(await p.arrayBuffer()));
  }
  log(`lumreels: xong hình sau ${Math.round((Date.now() - t0) / 1000)}s`);
  return { mp4, job };
}

// ───────── phụ đề ASS (khung = kích thước phim, chữ Segoe UI có dấu tiếng Việt, nền hộp tối mờ — đọc được trên mọi phong cách, từ nhấn màu vàng)
function buildAss(timed, file) {
  const { width: W, height: H, fps } = timed;
  const fs_ = Math.round(Math.min(W, H) * 0.058);
  const t = (f) => {
    const cs = Math.round((f / fps) * 100);
    return `${Math.floor(cs / 360000)}:${String(Math.floor(cs / 6000) % 60).padStart(2, '0')}:${String(Math.floor(cs / 100) % 60).padStart(2, '0')}.${String(cs % 100).padStart(2, '0')}`;
  };
  const esc = (s) => String(s).replace(/[{}]/g, '').replace(/\\/g, '');
  const lines = timed.captions.map((c) => {
    const words = c.words.map((w) => (w.em ? `{\\c&H00D7FF&}${esc(w.w)}{\\c&HFFFFFF&}` : esc(w.w))).join(' ');
    return `Dialogue: 0,${t(c.from)},${t(c.to)},Cap,,0,0,0,,${words}`;
  });
  fs.writeFileSync(file, `\ufeff[Script Info]\nScriptType: v4.00+\nPlayResX: ${W}\nPlayResY: ${H}\nWrapStyle: 0\nScaledBorderAndShadow: yes\n\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\nStyle: Cap,Segoe UI,${fs_},&H00FFFFFF,&H00FFFFFF,&H38101418,&H00000000,-1,0,0,0,100,100,0,0,3,${Math.round(fs_ * 0.28)},0,2,${Math.round(W * 0.08)},${Math.round(W * 0.08)},${Math.round(H * 0.07)},163\n\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n${lines.join('\n')}\n`);
}

const hasAudio = (f) => {
  const r = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=index', '-of', 'csv=p=0', f], { encoding: 'utf8' });
  return r.status === 0 && r.stdout.trim().length > 0;
};

// ───────── ghép: hình LumReels + giọng Xưởng phim + phụ đề → out/<id>.mp4
export function muxLumreels(epDir, { timed, audio, hinh, out, captions = true, silent = false, engine = 'lumreels', log = console.log }) {
  const D = dirs();
  const b = path.join(epDir, D.build);
  const dur = (timed.durationInFrames / timed.fps).toFixed(3);
  if (silent) {
    // phim không lời: giữ nguyên nhạc + SFX của hình, chỉ chuẩn hoá -14 LUFS (không giọng, không phụ đề)
    const bg = hasAudio(hinh);
    const args = ['-y', '-v', 'error', '-i', hinh];
    if (!bg) args.push('-f', 'lavfi', '-t', dur, '-i', 'anullsrc=r=48000:cl=stereo');
    const fc = `[${bg ? '0:a' : '1:a'}]aresample=48000,aformat=channel_layouts=stereo,apad,atrim=0:${dur}${bg ? ',loudnorm=I=-14:TP=-1.5:LRA=11' : ''}[a];[0:v]tpad=stop_mode=clone:stop_duration=5,trim=0:${dur}[v]`;
    const tmp = path.join(b, 'lr-final.mp4');
    args.push('-filter_complex', fc, '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-t', dur, '-movflags', '+faststart', tmp);
    log(`${engine}: phim không lời — giữ nhạc + SFX của hình…`);
    const r = spawnSync('ffmpeg', args, { encoding: 'utf8', cwd: b });
    if (r.status !== 0 || !fs.existsSync(tmp)) throw new Error(`ffmpeg ghép phim lỗi: ${r.stderr.slice(-600)}`);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.copyFileSync(tmp, out);
    fs.rmSync(tmp, { force: true });
    return out;
  }
  // 1) giọng: mọi câu đặt đúng mốc → một track
  const voices = audio.voiceLines.filter((v) => fs.existsSync(path.join(epDir, v.file)));
  if (!voices.length) throw new Error('chưa có file giọng (chạy bước voice trước)');
  const vArgs = ['-y', '-v', 'error'];
  voices.forEach((v) => vArgs.push('-i', path.join(epDir, v.file)));
  const delays = voices.map((v, i) => `[${i}:a]aresample=48000,aformat=channel_layouts=mono,adelay=${Math.round(v.start * 1000)}:all=1[v${i}]`).join(';');
  vArgs.push('-filter_complex', `${delays};${voices.map((_, i) => `[v${i}]`).join('')}amix=inputs=${voices.length}:normalize=0:dropout_transition=0,apad,atrim=0:${dur}[vo]`, '-map', '[vo]', '-ar', '48000', '-ac', '1', path.join(b, 'lr-voice.wav'));
  let r = spawnSync('ffmpeg', vArgs, { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`ffmpeg ghép giọng lỗi: ${r.stderr.slice(-400)}`);
  // 2) phụ đề
  if (captions) buildAss(timed, path.join(b, 'lr-sub.ass'));
  // 3) trộn: nhạc/SFX của LumReels tự hạ khi có giọng (sidechain), chuẩn hoá -14 LUFS
  const bg = hasAudio(hinh);
  const args = ['-y', '-v', 'error', '-i', hinh, '-i', 'lr-voice.wav'];
  if (!bg) args.push('-f', 'lavfi', '-t', dur, '-i', 'anullsrc=r=48000:cl=stereo');
  const bgIn = bg ? '0:a' : '2:a';
  const fc = [
    `[1:a]aformat=channel_layouts=stereo,asplit=2[vk][vm]`,
    `[${bgIn}]aresample=48000,aformat=channel_layouts=stereo,volume=0.8[bg]`,
    `[bg][vk]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=350[duck]`,
    `[duck][vm]amix=inputs=2:normalize=0:duration=longest,atrim=0:${dur},loudnorm=I=-14:TP=-1.5:LRA=11[a]`,
    captions ? `[0:v]tpad=stop_mode=clone:stop_duration=5,trim=0:${dur},ass=lr-sub.ass[v]` : `[0:v]tpad=stop_mode=clone:stop_duration=5,trim=0:${dur}[v]`,
  ].join(';');
  const tmp = path.join(b, 'lr-final.mp4');
  args.push('-filter_complex', fc, '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-t', dur, '-movflags', '+faststart', tmp);
  log(`${engine}: ghép hình + giọng + phụ đề…`);
  r = spawnSync('ffmpeg', args, { encoding: 'utf8', cwd: b }); // cwd = build → đường dẫn phụ đề tương đối (tránh lỗi thoát ký tự ổ đĩa của bộ lọc ass)
  if (r.status !== 0 || !fs.existsSync(tmp)) throw new Error(`ffmpeg ghép phim lỗi: ${r.stderr.slice(-600)}`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.copyFileSync(tmp, out);
  fs.rmSync(tmp, { force: true });
  return out;
}
