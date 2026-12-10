// Kiểm thử từ điển cách đọc chung (tools/dictionary.mjs), áp vào lời đọc của tập (episodeLines), link Google Drive,
// luật quyền PowerShell cho Claude Code và bọc ẩn cửa sổ (win-hide) — không đụng dữ liệu thật (thư mục cấu hình tạm).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'xp2-dict-'));
process.env.XUONG_CONFIG_DIR = path.join(TMP, 'conf');
const dict = await import('../dictionary.mjs');
const { episodeLines } = await import('../lib.mjs');
const { parseLink, linkProblem } = await import('../web/drive.mjs');
const { withPowerShell, CLAUDE_TOOLS } = await import('../web/ai.mjs');
const { hideArgs } = await import('../win-hide.mjs');

const ep = (text, extra = {}) => ({ scenes: [{ id: 's1', type: 'beat', lines: [{ text }] }], ...extra });

test('từ điển chung: lưu, kiểm trùng, gộp, thứ tự ưu tiên', () => {
  assert.equal(dict.entries().length, 0);
  assert.throws(() => dict.save([{ src: 'CSKH', say: 'a' }, { src: 'CSKH', say: 'b' }]), /hai lần/);
  assert.throws(() => dict.save([{ src: 'CSKH', say: '' }]), /cách đọc/);
  dict.save([{ src: 'CSKH', say: 'chăm sóc khách hàng' }, { src: '', say: '' }]);
  assert.deepEqual(dict.entries(), [{ src: 'CSKH', say: 'chăm sóc khách hàng' }]);
  dict.merge([{ src: 'website', say: 'quép sài' }]);
  assert.equal(dict.entries().length, 2);
  // từ điển chung áp vào lời đọc của tập
  const [l] = episodeLines({ characters: [] }, ep('Gọi CSKH qua website.'));
  assert.equal(l.say, 'Gọi chăm sóc khách hàng qua quép sài.');
  // series (bible.pronounce) thắng từ điển chung; tập thắng series
  const [l2] = episodeLines({ characters: [], pronounce: { CSKH: 'cờ sờ' } }, ep('Gọi CSKH.'));
  assert.equal(l2.say, 'Gọi cờ sờ.');
  const [l3] = episodeLines({ characters: [], pronounce: { CSKH: 'cờ sờ' } }, ep('Gọi CSKH.', { pronounce: { CSKH: 'ca ca' } }));
  assert.equal(l3.say, 'Gọi ca ca.');
  // thử đọc dùng danh sách đang soạn (chưa lưu)
  assert.equal(dict.preview('Gọi CSKH', [{ src: 'CSKH', say: 'xê ét ca hát' }]).say, 'Gọi xê ét ca hát');
  assert.ok(dict.builtin().some((e) => e.src === 'website' && e.say === 'quép sai'));
});

test('từ điển: lấy cách đọc riêng từ các series', () => {
  const S = path.join(TMP, 'series');
  fs.mkdirSync(path.join(S, 'a', 'episodes', 'ep01'), { recursive: true });
  fs.writeFileSync(path.join(S, 'a', 'bible.json'), JSON.stringify({ title: 'Series A', pronounce: { AVA: 'a va', CSKH: 'khác' } }));
  fs.writeFileSync(path.join(S, 'a', 'episodes', 'ep01', 'episode.json'), JSON.stringify({ pronounce: { HKD: 'hộ kinh doanh' } }));
  const got = dict.fromSeries(S);
  assert.deepEqual(got.map((e) => e.src), ['AVA', 'HKD']); // CSKH đã có trong từ điển chung → bỏ
  assert.deepEqual(got[0].series, ['Series A']);
});

test('link Google Drive: nhận mọi dạng link hợp lệ, từ chối link lạ (bẫy TW #57)', () => {
  const ok = ['https://drive.google.com/file/d/1AbCdEfGhIjKlMnOp/view?usp=sharing', 'https://drive.google.com/drive/u/0/folders/1AbCdEfGhIjKlMnOpQ',
    'https://drive.google.com/open?id=1AbCdEfGhIjKlMnOp', 'drive.google.com/file/d/1AbCdEfGhIjKlMnOp/view', 'https://docs.google.com/document/u/1/d/1AbCdEfGhIjKlMnOp/edit',
    'https://docs.google.com/spreadsheets/d/1AbCdEfGhIjKlMnOp/edit#gid=0', 'https://drive.usercontent.google.com/download?id=1AbCdEfGhIjKlMnOp'];
  for (const x of ok) assert.ok(parseLink(x), x);
  for (const x of ['https://evil.com/drive.google.com/file/d/1AbCdEfGhIjKlMnOp', 'https://drive.google.com.evil.com/file/d/1AbCdEfGhIjKlMnOp', 'https://drive.google.com/drive/my-drive']) assert.equal(parseLink(x), null, x);
  assert.match(linkProblem('https://drive.google.com/drive/my-drive'), /Sao chép đường liên kết/);
  assert.equal(linkProblem(ok[0]), '');
});

test('Claude Code: mỗi luật Bash có luật PowerShell tương ứng (bẫy TW #43)', () => {
  const all = withPowerShell(CLAUDE_TOOLS);
  for (const r of CLAUDE_TOOLS.filter((x) => x.startsWith('Bash('))) {
    const cmd = /^Bash\((.+?)(:\*)?\)$/.exec(r)[1];
    assert.ok(all.some((x) => x.startsWith(`PowerShell(${cmd}`)), r);
  }
  assert.ok(all.includes('PowerShell(node tools/*)') && all.includes('PowerShell(node tools\\*)'));
});

test('win-hide: chèn windowsHide đúng chỗ, giữ windowsHide:false đặt rõ', () => {
  assert.deepEqual(hideArgs(['a', ['x']]), ['a', ['x'], { windowsHide: true }]);
  assert.deepEqual(hideArgs(['a', ['x'], { cwd: 'c' }]), ['a', ['x'], { windowsHide: true, cwd: 'c' }]);
  assert.deepEqual(hideArgs(['a', { windowsHide: false }]), ['a', { windowsHide: false }]);
  const cb = () => {};
  assert.deepEqual(hideArgs(['cmd', cb]), ['cmd', { windowsHide: true }, cb]);
});
