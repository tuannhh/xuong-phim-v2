// Lọc + phân trang thư viện phong cách — dùng chung cho trang web (window.XPG) và kiểm thử (tools/test/gallery.test.mjs nạp file này).
// Chỉ hàm thuần: không đụng DOM, không gọi máy chủ. F = trạng thái lọc { cat, look, topic, q, fmt, vmode, noMat }, S = { looks, topics }.
(function (g) {
  'use strict';
  // hợp khung dọc 9:16: phong cách thiết kế dọc, hoặc đã dựng thử dọc và chấm "Hợp"
  const vOk = (x) => (x.aspects ?? []).includes('9:16') && (!!x.vertical || x.verticalTest?.verdict === 'hop');
  // thuộc một giá trị của menu lọc
  const memb = {
    cat: (x, v) => x.cat === v,
    look: (x, v) => (x.look ?? []).includes(v),
    topic: (x, v) => (x.topics ?? []).includes(v),
    fmt: (x, v) => (v === '9:16' ? vOk(x) : (x.aspects ?? []).includes(v)),
    vmode: (x, v) => x.voice?.mode === v,
  };
  const text = (x, S) => `${x.id} ${x.name} ${x.name_en ?? ''} ${x.blurb ?? ''} ${x.group ?? ''} ${(x.look ?? []).map((k) => S?.looks?.[k] ?? '').join(' ')} ${(x.topics ?? []).map((k) => S?.topics?.[k] ?? '').join(' ')} ${(x.uses ?? []).join(' ')}`.toLowerCase();
  // skip = bỏ qua một bộ lọc (để đếm số mục của từng lựa chọn trong menu đó)
  const match = (x, F, S, skip) => ['cat', 'look', 'topic', 'fmt', 'vmode'].every((k) => skip === k || !F[k] || memb[k](x, F[k]))
    && (!F.noMat || !x.needsMaterial)
    && (!F.q || text(x, S).includes(String(F.q).toLowerCase().trim()));
  // chữ ký bộ lọc: đổi → về trang 1
  const sig = (F) => JSON.stringify([F.cat, F.look, F.topic, String(F.q ?? '').trim(), F.fmt, F.vmode, !!F.noMat]);
  const SIZES = [20, 50, 100];
  // một trang: page bị kẹp vào [1, pages]; from/to đếm từ 1 (0 khi rỗng)
  const page = (list, pg, size) => {
    const n = SIZES.includes(+size) ? +size : SIZES[0];
    const pages = Math.max(1, Math.ceil(list.length / n));
    const p = Math.min(Math.max(1, Math.floor(+pg) || 1), pages);
    const shown = list.slice((p - 1) * n, p * n);
    return { page: p, pages, size: n, shown, from: shown.length ? (p - 1) * n + 1 : 0, to: (p - 1) * n + shown.length };
  };
  g.XPG = { vOk, memb, match, sig, page, SIZES };
})(typeof window !== 'undefined' ? window : globalThis);
