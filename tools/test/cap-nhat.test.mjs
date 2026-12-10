// Kiểm thử tự cập nhật (tools/updater.mjs + tools/apply-update.mjs): so bản, danh sách file, thay file + trả lại, giữ dữ liệu người dùng.
// Đầu-cuối (máy chủ thật tắt → thay file → mở lại → bản hỏng thì trả lại) đã chạy tay trên bản cài giả — xem memory-bank 07 mục "Tự cập nhật".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { cmp, restartPlan } from '../updater.mjs';
import { readList, swap } from '../apply-update.mjs';

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'xp-capnhat-'));
const put = (root, rel, txt) => { fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true }); fs.writeFileSync(path.join(root, rel), txt); };
const read = (root, rel) => fs.readFileSync(path.join(root, rel), 'utf8');

test('so phiên bản', () => {
  assert.ok(cmp('2.1.0', '2.0.9') > 0);
  assert.ok(cmp('v2.10.0', '2.9.9') > 0);
  assert.equal(cmp('2.1', '2.1.0'), 0);
  assert.ok(cmp('2.0.0', '2.1.0') < 0);
});

test('danh sách file loại dòng nguy hiểm và thư mục được bảo vệ', () => {
  const d = tmp();
  put(d, 'l.txt', ['package.json', 'tools/a.mjs', '../ngoai.txt', '/tuyet-doi', 'C:/Windows/x', 'series/phim/episode.json', 'hf-cache/x', 'tools/tts-vi/config.env', 'node_modules/x', 'tools\\b.mjs', 'tools/a.mjs'].join('\r\n'));
  assert.deepEqual(readList(path.join(d, 'l.txt')), ['package.json', 'tools/a.mjs', 'tools/b.mjs']);
});

test('thay file: cất bản cũ, xoá file bỏ đi, giữ dữ liệu người dùng; trả lại được', () => {
  const root = tmp(), stage = tmp();
  put(root, '.app-files.txt', 'package.json\ntools/cu.mjs\ntools/bo-di.mjs\nremotion/custom/index.ts\n');
  put(root, 'package.json', '{"version":"1"}'); put(root, 'tools/cu.mjs', 'cũ'); put(root, 'tools/bo-di.mjs', 'x');
  put(root, 'remotion/custom/index.ts', 'đăng ký của máy này'); put(root, 'series/a/episode.json', 'phim');
  put(root, 'tools/tts-vi/config.env', 'KHOA=1');
  put(stage, '.app-files.txt', 'package.json\ntools/cu.mjs\ntools/moi.mjs\nremotion/custom/index.ts\n.app-files.txt\n');
  put(stage, 'package.json', '{"version":"2"}'); put(stage, 'tools/cu.mjs', 'mới'); put(stage, 'tools/moi.mjs', 'm');
  put(stage, 'remotion/custom/index.ts', 'đăng ký gốc');
  const backup = path.join(root, '.cap-nhat', 'backup');
  const r = swap({ root, stage, backup });
  assert.equal(read(root, 'package.json'), '{"version":"2"}');
  assert.equal(read(root, 'tools/cu.mjs'), 'mới');
  assert.ok(fs.existsSync(path.join(root, 'tools/moi.mjs')));
  assert.ok(!fs.existsSync(path.join(root, 'tools/bo-di.mjs')), 'file bản mới bỏ đi phải được dọn');
  assert.equal(read(root, 'remotion/custom/index.ts'), 'đăng ký của máy này');
  assert.equal(read(root, 'series/a/episode.json'), 'phim');
  assert.equal(read(root, 'tools/tts-vi/config.env'), 'KHOA=1');
  assert.equal(r.kept, 1);
  r.rollback();
  assert.equal(read(root, 'package.json'), '{"version":"1"}');
  assert.equal(read(root, 'tools/cu.mjs'), 'cũ');
  assert.equal(read(root, 'tools/bo-di.mjs'), 'x');
  assert.ok(!fs.existsSync(path.join(root, 'tools/moi.mjs')));
  assert.equal(read(root, 'series/a/episode.json'), 'phim');
});

test('gói thiếu file thì không đụng gì', () => {
  const root = tmp(), stage = tmp();
  put(root, '.app-files.txt', 'package.json\n'); put(root, 'package.json', 'cũ');
  put(stage, '.app-files.txt', 'package.json\ntools/thieu.mjs\n'); put(stage, 'package.json', 'mới');
  assert.throws(() => swap({ root, stage, backup: path.join(root, 'bk') }), /thiếu file tools\/thieu\.mjs/);
  assert.equal(read(root, 'package.json'), 'cũ');
});

test('mở lại đúng cách đang chạy', () => {
  assert.equal(restartPlan({ XUONG_BOOT: '1' }).mode, 'task');
  assert.equal(restartPlan({}).mode, 'hidden');
  assert.match(restartPlan({ XUONG_CONFIG_DIR: 'x', LOCALAPPDATA: 'y' }).log, /\.cap-nhat/);
});
