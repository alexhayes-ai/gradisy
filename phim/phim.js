/* G-Film: video mẫu và form nhận yêu cầu.
   Thêm video: thêm một dòng vào QC (quảng cáo) hoặc PHIM (phim ngắn), và hai file video/<f>.mp4, <f>.jpg (ảnh bìa). PHIM cần thêm <f>-nen.jpg (nền mờ, khổ ngang).
   Kho mã này công khai: không ghi tên công cụ, tên model hay chi phí làm phim vào đây. Chỉ dùng hình được phép dùng cho thương mại.
   Form ghi vào bảng yeu_cau_phim trên Supabase (tạo bằng yeu-cau-phim.sql). */
{
const NHAN_FORM = false;       // true: hiện form. Chỉ bật khi đã chạy yeu-cau-phim.sql; đang tắt thì khách thấy nút nhắn tin.
const QC = [
  { f: "sua-xe", ten: "Như phim quay thật", ke: "Tiệm sửa xe. Hợp với dịch vụ cần khách tin tay nghề." },
  { f: "phin", ten: "Sản phẩm 3D", ke: "Quán cà phê. Hợp khi muốn món hàng trông thật đẹp." },
  { f: "ve-nha", ten: "Hoạt hình", ke: "Vé tàu Tết. Hợp với dịp lễ và chuyện có tình cảm." },
  { f: "lop-noi", ten: "Chữ động", ke: "Lớp tiếng Anh. Hợp khi cần nói nhanh một ý." }
];
const PHIM = [
  { f: "la-thu", ten: "Lá thư cuối cùng", mo: "Phim ngắn kiểu anime, 15 giây", ke: "Một cô gái mang lá thư đi trong đêm mưa, cho tới lúc trời hửng sáng." }
];
const $ = id => document.getElementById(id);
const tinh = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* cảnh đoàn tàu: 4 nét vẽ cùng nhịp, chỉ chạy khi đang thấy */
const nhip = () => performance.now() / 1000 % 12;
function chay(v, co) {
  if (tinh) return;
  if (!co) { v.pause(); delete v.dataset.dang; return; }
  if (v.dataset.dang) return;
  v.dataset.dang = 1;                                   // đang mở, đừng mở lần nữa
  if (!v.src) { v.preload = "auto"; v.src = `canh/${v.dataset.canh}.mp4`; }
  const d = () => { if (!v.dataset.dang) return; v.currentTime = nhip(); v.play().catch(() => {}); };
  v.readyState ? d() : v.addEventListener("loadedmetadata", d, { once: true });
}

/* video mở đầu: bản ngang cho máy tính, bản dọc cho điện thoại; chưa chạy được thì thấy ảnh tĩnh bên dưới */
const md = $("mo-dau");
if (!tinh) {
  md.src = `video/mo-dau${matchMedia("(max-width:860px)").matches ? "-doc" : ""}.mp4`;
  md.addEventListener("playing", () => md.classList.add("co"), { once: true });
  new IntersectionObserver(([e]) => e.isIntersecting ? md.play().catch(() => {}) : md.pause()).observe(md);
}

/* từ một câu thành phim: cuộn trang thì lớp sau quét qua lớp trước */
const hanh = document.querySelector(".hanh"), lop = [...document.querySelectorAll(".lop")], buoc = [...$("buoc").children], N = lop.length;
const tien = () => (scrollY - hanh.offsetTop) / (hanh.offsetHeight - innerHeight);
let cho = 0;
function ve() {
  cho = 0;
  document.querySelector(".top").classList.toggle("dac", scrollY > innerHeight * .8);
  const p = Math.min(.9999, Math.max(0, tien())) * N, thay = hanh.getBoundingClientRect().top < innerHeight && hanh.getBoundingClientRect().bottom > 0, i = Math.floor(p);
  lop.forEach((l, k) => {
    const q = k === 0 ? 1 : Math.min(1, Math.max(0, (p - k + .34) / .34));        // 0: chưa hiện, 1: phủ kín
    l.style.clipPath = tinh ? (q > .5 ? "" : "inset(0 0 0 100%)") : `inset(0 0 0 ${(1 - q) * 100}%)`;
    const kin = k < N - 1 && p - k - 1 >= 0;                                      // lớp sau đã phủ kín
    l.style.visibility = q > 0 && !kin ? "visible" : "hidden";
    l.querySelectorAll("video").forEach(v => chay(v, thay && q > 0 && !kin));
  });
  buoc.forEach((b, k) => { b.classList.toggle("nay", k === i); b.style.setProperty("--t", Math.min(1, Math.max(0, p - k))); b.firstElementChild.setAttribute("aria-current", k === i ? "step" : "false"); });
}
const goi = () => { cho = cho || requestAnimationFrame(ve); };
addEventListener("scroll", goi, { passive: true }); addEventListener("resize", goi); ve();
buoc.forEach((b, k) => b.firstElementChild.addEventListener("click", () => scrollTo({ top: hanh.offsetTop + (k + .4) / N * (hanh.offsetHeight - innerHeight) })));
$("keo").addEventListener("input", e => $("chia").style.setProperty("--x", e.target.value + "%"));

/* video mẫu */
$("ke-qc").innerHTML = QC.map((p, i) => `<button type="button" class="the" data-q="${i}" aria-label="Xem quảng cáo mẫu kiểu ${p.ten}, có tiếng"><video data-f="${p.f}" poster="video/${p.f}.jpg" muted loop playsinline preload="none"></video><b>${p.ten}</b><span>${p.ke}</span></button>`).join("");
$("ke").innerHTML = PHIM.map((p, i) => `<button type="button" class="phim" data-i="${i}" aria-label="Xem phim ${p.ten}, có tiếng"><span class="mo" style="background-image:url(video/${p.f}-nen.jpg)"></span><span class="chu"><span class="loai">${p.mo}</span><b>${p.ten}</b><span class="ke">${p.ke}</span><span class="nut">Xem có tiếng</span></span><video data-f="${p.f}" poster="video/${p.f}.jpg" muted loop playsinline preload="none"></video></button>`).join("");
if (!tinh) { const mat = new IntersectionObserver(x => x.forEach(({ target: v, isIntersecting: co }) => { if (co) { v.src = v.src || `video/${v.dataset.f}.mp4`; v.play().catch(() => {}); } else v.pause(); }), { threshold: .25 }); document.querySelectorAll(".phim video, .the video").forEach(v => mat.observe(v)); }
const rap = $("rap"), man = $("rap-phim");
const mo = (p, loai) => {
  $("rap-ten").textContent = p.ten; $("rap-dat").dataset.loai = loai; man.poster = `video/${p.f}.jpg`; man.src = `video/${p.f}.mp4`;
  rap.showModal(); man.play().catch(() => {});
};
$("ke").addEventListener("click", e => { const b = e.target.closest(".phim"); if (b) mo(PHIM[b.dataset.i], "ca_nhan"); });
$("ke-qc").addEventListener("click", e => { const b = e.target.closest(".the"); if (b) mo(QC[b.dataset.q], "quang_cao"); });
$("rap-dat").addEventListener("click", () => rap.close());
$("dong").addEventListener("click", () => rap.close());
rap.addEventListener("click", e => { if (e.target === rap) rap.close(); });
rap.addEventListener("close", () => man.pause());

/* nét vẽ khách đã chọn ở trang net-ve/ */
let net = "";
function docNet() {
  try { net = localStorage.getItem("gfilm-net-ve-chu") || ""; } catch (e) {}
  $("net-da-chon").hidden = !net; $("chua-net").hidden = !!net; $("net-chu").textContent = net;
}
docNet(); addEventListener("pageshow", docNet); addEventListener("focus", docNet);
$("nut-fb").addEventListener("click", () => { if (net) navigator.clipboard?.writeText(net).catch(() => {}); });

/* form */
if (NHAN_FORM) {
  $("nhan-tin").hidden = true; $("don").hidden = false;
  $("gui-dan").textContent = "Bốn ô đầu là đủ để bắt đầu. Studio sẽ liên hệ lại theo số hoặc email bạn để lại.";
}
const don = $("don"), cfg = window.APP_CONFIG || {};
const uuid = () => crypto.randomUUID ? crypto.randomUUID() : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));
let ma = uuid();               // giữ nguyên khi gửi lại, để không tạo hai yêu cầu
const homNay = new Date();
$("han_giao").min = [homNay.getFullYear(), homNay.getMonth() + 1, homNay.getDate()].map(n => String(n).padStart(2, "0")).join("-");

function doiLoai() { $("o-sp").hidden = don.loai.value !== "quang_cao"; }
don.addEventListener("change", doiLoai); doiLoai();
document.querySelectorAll("[data-loai]").forEach(a => a.addEventListener("click", () => { $(a.dataset.loai === "quang_cao" ? "loai-qc" : "loai-cn").checked = true; doiLoai(); }));

function loi(id, chu) { $("l-" + id).textContent = chu; $(id).setAttribute("aria-invalid", !!chu); return !!chu; }
const laEmail = s => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);
const laSo = s => /^\+?[\d\s.()-]+$/.test(s) && /^\d{9,12}$/.test(s.replace(/\D/g, ""));
const KIEM = {
  y_tuong: v => v.length < 10 ? "Bạn viết giúp vài câu về ý tưởng nhé." : "",
  ho_ten: v => v ? "" : "Bạn cho studio biết tên để tiện xưng hô.",
  lien_he: v => laEmail(v) || laSo(v) ? "" : "Studio cần số điện thoại 9 đến 12 chữ số, hoặc email đúng dạng."
};
Object.keys(KIEM).forEach(id => $(id).addEventListener("input", () => { if ($("l-" + id).textContent) loi(id, KIEM[id]($(id).value.trim())); }));
$("dong_y_lien_he").addEventListener("change", e => { if (e.target.checked) loi("dong_y_lien_he", ""); });

function docDon() {
  const o = id => $(id).value.trim() || null;
  const q = new URLSearchParams(location.search);
  const nguon = ["utm_source", "utm_medium", "utm_campaign", "utm_content"].map(k => q.get(k)).filter(Boolean).join(" / ").slice(0, 200);
  return {
    ma_yeu_cau: ma, loai: don.loai.value, y_tuong: (o("y_tuong") + (net ? "\n\n" + net : "")).slice(0, 4000), ho_ten: o("ho_ten"), lien_he: o("lien_he"), dong_y_lien_he: true,
    san_pham: don.loai.value === "quang_cao" ? o("san_pham") : null, nguoi_xem: o("nguoi_xem"),
    thoi_luong_giay: Number($("thoi_luong_giay").value) || null, ty_le: o("ty_le"), han_giao: o("han_giao"),
    ngan_sach: o("ngan_sach"), link_tham_khao: o("link_tham_khao"), nguon: nguon || null
  };
}
async function gui(d) {
  const r = await fetch(cfg.SUPABASE_URL + "/rest/v1/yeu_cau_phim", {
    method: "POST",
    headers: { apikey: cfg.SUPABASE_ANON_KEY, Authorization: "Bearer " + cfg.SUPABASE_ANON_KEY, "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify(d)
  });
  if (r.ok) return;
  const b = await r.json().catch(() => ({}));
  if (b.code === "23505") return;                       // đã nhận từ lần gửi trước
  throw new Error(b.message === "qua_nhieu" ? "qua_nhieu" : "HTTP " + r.status);
}
function xong(tieu, chu) {
  $("xong-tieu").textContent = tieu; $("xong-loi").textContent = chu;
  don.hidden = true; $("xong").hidden = false; $("xong").focus({ preventScroll: true });
  $("gui").scrollIntoView();
  don.reset(); doiLoai(); ma = uuid();
}
don.addEventListener("submit", async e => {
  e.preventDefault(); $("tin").textContent = "";
  const sai = Object.keys(KIEM).filter(id => loi(id, KIEM[id]($(id).value.trim())));
  if (loi("dong_y_lien_he", $("dong_y_lien_he").checked ? "" : "Studio cần bạn đồng ý mới được liên hệ lại.")) sai.push("dong_y_lien_he");
  if (sai.length) { $(sai[0]).focus(); return; }
  const d = docDon(), tenKhach = d.ho_ten;
  if (laSo(d.lien_he)) d.lien_he = d.lien_he.replace(/[^\d+]/g, "");
  if ($("bay").value) return xong("Đã nhận yêu cầu", "");   // máy tự điền ô bẫy
  if (!cfg.SUPABASE_URL) return xong("Đây là bản xem thử", "Form chạy đúng, nhưng yêu cầu chưa được gửi đi đâu vì trang chưa mở cho khách.");
  const nut = $("nut-gui"); nut.disabled = true; nut.textContent = "Đang gửi…";
  try {
    await gui(d);
    xong(`Đã nhận ý tưởng của ${tenKhach}`, `Studio sẽ đọc và liên hệ lại qua ${d.lien_he}.`);
  } catch (err) {
    $("tin").textContent = err.message === "qua_nhieu"
      ? "Số hoặc email này đã gửi nhiều yêu cầu trong hôm nay. Bạn nhắn Zalo 0995 556 855 giúp studio nhé."
      : "Chưa gửi được, nội dung của bạn vẫn còn ở đây. Bạn bấm gửi lại, hoặc nhắn Zalo 0995 556 855.";
  }
  nut.disabled = false; nut.textContent = "Gửi yêu cầu";
});
$("gui-nua").addEventListener("click", () => { $("xong").hidden = true; don.hidden = false; $("y_tuong").focus(); });
}
