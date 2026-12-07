// Kiểm thử "Phong cách của tôi" (tools/web/my-styles.mjs) trên thư mục tạm — không đụng ~/lemo-my-styles thật.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'xp2-my-'));
process.env.LEMO_MY_STYLES = path.join(TMP, 'my');
const engines = await import('../engines.mjs');
const my = await import('../web/my-styles.mjs');
const LIB_OK = fs.existsSync(path.join(engines.LEMO_LIB, 'styles'));
const libBase = LIB_OK ? engines.catalog({ refresh: true }).lemo.find((x) => !x.id.startsWith('my/') && !x.needsImages) : null;
const imgBase = LIB_OK ? engines.catalog().lemo.find((x) => !x.id.startsWith('my/') && x.needsImages) : null;
const fakeReq = (buf) => Object.assign(Readable.from([buf]), { headers: { 'content-length': String(buf.length) } });
const D = (slug, ...f) => path.join(process.env.LEMO_MY_STYLES, slug, ...f);
const code = async (fn, c) => { try { await fn(); } catch (e) { assert.equal(e.code, c, e.message); return e; } assert.fail(`phải báo lỗi ${c}`); };

before(() => fs.mkdirSync(process.env.LEMO_MY_STYLES, { recursive: true }));
after(() => fs.rmSync(TMP, { recursive: true, force: true }));

test('tạo từ trang trắng: ghi style.json + xuong-phim.json + dòng README, chưa sẵn sàng', () => {
  const r = my.create({ name: 'Bảng trắng MISA', want: 'Bút dạ vẽ tay trên bảng trắng, chữ vàng navy', aspect: '9:16', look: ['so-do', 'khong-co'], topics: ['canh-bao'], voice: { mode: 'narrator', gender: 'nu', tone: 'nữ trẻ' } });
  assert.deepEqual(r, { slug: 'bang-trang-misa', id: 'my/bang-trang-misa' });
  const sj = JSON.parse(fs.readFileSync(D(r.slug, 'style.json'), 'utf8'));
  assert.equal(sj.size, '1080x1920');
  assert.equal(sj.based_on, null);
  assert.equal(sj.made_with, 'xuong-phim-v2');
  const x = JSON.parse(fs.readFileSync(D(r.slug, 'xuong-phim.json'), 'utf8'));
  assert.deepEqual(x.look, ['so-do']); // nhãn lạ bị bỏ
  assert.equal(x.request.from, 'blank');
  assert.match(fs.readFileSync(D('README.md'), 'utf8'), /\| `bang-trang-misa` \|/);
  const st = engines.findStyle('lemo', 'my/bang-trang-misa');
  assert.ok(st, 'thư viện thấy phong cách mới');
  assert.equal(st.cat, 'cua-toi');
  assert.equal(st.ready, false);
  assert.equal(st.name, 'Bảng trắng MISA');
  assert.deepEqual(st.aspects, ['9:16']);
  assert.match(engines.checkSync({ engine: 'lemo', style: 'my/bang-trang-misa', voiceMode: 'narrator' }, {}).errs.join(' '), /chưa viết xong/);
});

test('tạo: chặn tên ngắn, mô tả hình ngắn, trùng mã, phong cách gốc không có', async () => {
  await code(() => my.create({ name: 'A', want: 'đủ dài để qua kiểm tra' }), 400);
  await code(() => my.create({ name: 'Tên ổn', want: 'ngắn' }), 400);
  await code(() => my.create({ name: 'Bảng trắng MISA', want: 'đủ dài để qua kiểm tra' }), 409);
  await code(() => my.create({ name: 'Tên ổn', slug: 'Có Dấu', want: 'đủ dài để qua kiểm tra' }), 400);
  await code(() => my.create({ name: 'Tên ổn', base: 'khong-co-phong-cach-nay', want: 'đủ dài để qua kiểm tra' }), 400);
});

test('tạo từ phong cách gốc (thư viện lemo trên máy)', { skip: !libBase && 'máy chưa có lemo-opuscar' }, async () => {
  const r = my.create({ name: 'Bản của tôi', base: libBase.id, want: 'giữ chất gốc, đổi sang màu MISA', aspect: '16:9' });
  const sj = JSON.parse(fs.readFileSync(D(r.slug, 'style.json'), 'utf8'));
  assert.equal(sj.based_on, libBase.id);
  assert.equal(sj.size, undefined);
  const b = my.brief(r.slug);
  const t = fs.readFileSync(b.file, 'utf8');
  assert.ok(t.includes(`styles/${libBase.id}/STYLE.md`), 'BRIEF trỏ tới STYLE.md gốc');
  assert.ok(t.includes('styleframe-vs-base.jpg'));
  assert.ok(t.includes('1920×1080'));
  assert.ok(!t.includes('null'));
  if (imgBase) await code(() => my.create({ name: 'Cần ảnh AI', base: imgBase.id, want: 'đủ dài để qua kiểm tra' }), 400);
});

test('sửa nhãn + ảnh mẫu tải lên → có ảnh trên thẻ', async () => {
  const i = my.update('bang-trang-misa', { name: 'Bảng trắng vàng', blurb: 'Mô tả mới', look: ['tranh-ve'], voice: { mode: 'none' } });
  assert.equal(i.name, 'Bảng trắng vàng');
  assert.equal(i.voice.mode, 'none');
  assert.equal(i.voice.tone, '');
  await code(() => my.update('bang-trang-misa', { name: ' ' }), 400);
  await code(() => my.saveImage('bang-trang-misa', 'poster', 'anh.gif', fakeReq(Buffer.from('x'))), 400);
  await my.saveImage('bang-trang-misa', 'poster', 'anh.PNG', fakeReq(Buffer.from('png')));
  assert.ok(fs.existsSync(D('bang-trang-misa', 'styleframe.png')));
  await my.saveImage('bang-trang-misa', 'poster', 'anh.jpeg', fakeReq(Buffer.from('jpg')));
  assert.ok(!fs.existsSync(D('bang-trang-misa', 'styleframe.png')), 'ảnh mẫu cũ bị thay');
  assert.ok(engines.findStyle('lemo', 'my/bang-trang-misa').poster.endsWith('styleframe.jpg'));
  assert.equal(my.info('bang-trang-misa').poster, true);
});

test('BRIEF: viết mới rồi sửa theo góp ý (ghi lịch sử), kiểm kết quả', () => {
  let t = fs.readFileSync(my.brief('bang-trang-misa').file, 'utf8');
  assert.match(t, /VIẾT MỚI/);
  assert.match(t, /GIỮ NGUYÊN/); // đã có ảnh mẫu riêng → AI không dựng ảnh mới
  assert.deepEqual(my.checkResult('bang-trang-misa'), ['STYLE.md']);
  fs.writeFileSync(D('bang-trang-misa', 'STYLE.md'), '# test\n');
  // có STYLE.md mà thiếu ảnh mẫu → chưa sẵn sàng; lượt AI không góp ý = chỉ dựng ảnh
  fs.renameSync(D('bang-trang-misa', 'styleframe.jpg'), D('bang-trang-misa', 'sf.bak'));
  engines.catalog({ refresh: true });
  assert.equal(engines.findStyle('lemo', 'my/bang-trang-misa').ready, false);
  assert.equal(my.info('bang-trang-misa').ready, false);
  const fb = my.brief('bang-trang-misa');
  assert.equal(fb.finish, true);
  assert.match(fs.readFileSync(fb.file, 'utf8'), /HOÀN THIỆN ảnh mẫu[\s\S]*GIỮ NGUYÊN/);
  fs.renameSync(D('bang-trang-misa', 'sf.bak'), D('bang-trang-misa', 'styleframe.jpg'));
  assert.deepEqual(my.checkResult('bang-trang-misa'), []);
  assert.equal(engines.findStyle('lemo', 'my/bang-trang-misa').ready, true);
  const b = my.brief('bang-trang-misa', 'chữ to hơn');
  t = fs.readFileSync(b.file, 'utf8');
  assert.equal(b.fix, true);
  assert.match(t, /SỬA theo góp ý/);
  assert.match(t, /chữ to hơn/);
  assert.equal(my.info('bang-trang-misa').history.length, 1);
});

test('xoá: chặn khi series đang dùng; xoá = chuyển vào _da-xoa + bỏ dòng README', async () => {
  const series = path.join(TMP, 'series');
  fs.mkdirSync(path.join(series, 's1'), { recursive: true });
  fs.writeFileSync(path.join(series, 's1', 'bible.json'), JSON.stringify({ name: 'Series dùng', engine: 'lemo', style: 'my/bang-trang-misa' }));
  const e = await code(() => my.remove('bang-trang-misa', series), 409);
  assert.match(e.message, /Series dùng/);
  fs.rmSync(path.join(series, 's1'), { recursive: true });
  const r = my.remove('bang-trang-misa', series);
  assert.ok(r.movedTo.includes('_da-xoa'));
  assert.ok(fs.existsSync(path.join(r.movedTo, 'STYLE.md')));
  assert.ok(!fs.existsSync(D('bang-trang-misa')));
  assert.doesNotMatch(fs.readFileSync(D('README.md'), 'utf8'), /bang-trang-misa/);
  assert.equal(engines.findStyle('lemo', 'my/bang-trang-misa'), null);
  await code(() => my.remove('bang-trang-misa', series), 404);
  await code(() => my.info('../ngoai'), 400); // không cho đi ra ngoài thư mục
});
