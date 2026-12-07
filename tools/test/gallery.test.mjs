// Kiểm thử lọc + phân trang thư viện phong cách — nạp đúng file trang web dùng (web/js/gallery.js).
// Chạy: pnpm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const ctx = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(ROOT, 'web', 'js', 'gallery.js'), 'utf8'), ctx);
const { match, page, sig, vOk } = ctx.XPG;
const S = { looks: { 'tranh-ve': 'Tranh vẽ, minh hoạ', '3d': '3D, mô hình' }, topics: { 'canh-bao': 'An ninh mạng, cảnh báo', 'tai-chinh': 'Tài chính, số liệu' } };
const F0 = { cat: '', look: '', topic: '', q: '', fmt: '', vmode: '', noMat: false };
const ITEMS = [
  { id: 'a', name: 'Màu nước', cat: 'nghe-thuat', look: ['tranh-ve'], topics: ['canh-bao'], aspects: ['16:9', '9:16'], vertical: false, verticalTest: { verdict: 'hop' }, voice: { mode: 'narrator' } },
  { id: 'b', name: 'Khối 3D', cat: 'faceless', look: ['3d'], topics: ['tai-chinh'], aspects: ['9:16', '16:9'], vertical: true, voice: { mode: 'none' }, needsMaterial: true },
  { id: 'c', name: 'Người tí hon', cat: 'nghe-thuat', look: ['3d'], topics: ['canh-bao'], aspects: ['16:9', '9:16'], vertical: false, verticalTest: { verdict: 'tam-duoc' }, voice: { mode: 'dialogue' } },
  { id: 'd', name: 'Phim tình huống MISA', cat: 'xuong-phim', look: [], topics: [], aspects: ['9:16', '16:9', '1:1'], vertical: true, voice: { mode: 'dialogue' }, uses: ['office drama'] },
];
const ids = (F, skip) => ITEMS.filter((x) => match(x, { ...F0, ...F }, S, skip)).map((x) => x.id).join('');

test('không lọc: hiện tất cả', () => assert.equal(ids({}), 'abcd'));
test('lọc theo thể loại / chất liệu / chủ đề', () => {
  assert.equal(ids({ cat: 'nghe-thuat' }), 'ac');
  assert.equal(ids({ look: '3d' }), 'bc');
  assert.equal(ids({ topic: 'canh-bao' }), 'ac');
  assert.equal(ids({ cat: 'nghe-thuat', look: '3d' }), 'c'); // nhiều bộ lọc = giao nhau
});
test('khung dọc 9:16: thiết kế dọc hoặc đã dựng thử dọc "Hợp" — "Tạm được" không tính', () => {
  assert.equal(ids({ fmt: '9:16' }), 'abd');
  assert.equal(vOk(ITEMS[2]), false);
  assert.equal(ids({ fmt: '1:1' }), 'd');
});
test('giọng, cần tư liệu thật', () => {
  assert.equal(ids({ vmode: 'none' }), 'b');
  assert.equal(ids({ noMat: true }), 'acd');
});
test('tìm kiếm: không phân biệt hoa thường, tìm cả tên nhãn tiếng Việt và mã', () => {
  assert.equal(ids({ q: 'MÀU NƯỚC' }), 'a');
  assert.equal(ids({ q: 'tài chính' }), 'b'); // tên chủ đề
  assert.equal(ids({ q: 'office' }), 'd'); // uses tiếng Anh
  assert.equal(ids({ q: 'zzz' }), '');
});
test('skip: đếm số mục của menu bỏ qua chính bộ lọc đó', () => assert.equal(ids({ cat: 'faceless' }, 'cat'), 'abcd'));
test('chữ ký bộ lọc đổi khi đổi lọc / từ khoá, không đổi khi chỉ khác khoảng trắng', () => {
  assert.notEqual(sig({ ...F0, cat: 'x' }), sig(F0));
  assert.equal(sig({ ...F0, q: ' giấy ' }), sig({ ...F0, q: 'giấy' }));
});
test('phân trang 20/50/100', () => {
  const list = Array.from({ length: 243 }, (_, i) => i + 1);
  let p = page(list, 1, 20);
  assert.deepEqual([p.page, p.pages, p.from, p.to, p.shown.length], [1, 13, 1, 20, 20]);
  p = page(list, 13, 20);
  assert.deepEqual([p.from, p.to, p.shown.length], [241, 243, 3]);
  p = page(list, 99, 50); // trang quá cuối → kẹp về trang cuối
  assert.deepEqual([p.page, p.pages, p.from, p.to], [5, 5, 201, 243]);
  p = page(list, 0, 100);
  assert.deepEqual([p.page, p.to], [1, 100]);
  assert.equal(page(list, 1, 37).size, 20); // số mục/trang lạ → 20
  p = page([], 3, 20);
  assert.deepEqual([p.page, p.pages, p.from, p.to], [1, 1, 0, 0]);
});
