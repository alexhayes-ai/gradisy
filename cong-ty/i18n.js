/* Đa ngôn ngữ cho trang công ty Gradisy (cách A: một trang, đổi chữ lúc tải).
   - Chữ gốc là tiếng Việt, viết thẳng trong trang. Bộ dịch nằm ở i18n/en.js, ko.js, zh.js (sinh từ i18n/nguon.txt bằng i18n/build.py).
   - Nạp ở <head>: tiếng Việt thì không tải thêm gì. Ngôn ngữ khác: tải đúng 1 file từ điển, rồi thay chữ khớp từng đoạn,
     và tự thay cả chữ do mã tạo ra sau đó (trợ lý tư vấn, sơ đồ bấm +) bằng MutationObserver.
   - Chọn ngôn ngữ: ?lang=en|ko|zh|vi trên địa chỉ, hoặc ô chọn ở thanh trên. Lưu vào localStorage khóa gr_lang.
   - Chữ Việt mà không có trong từ điển thì giữ nguyên tiếng Việt (không hỏng trang). Muốn kiểm: mở trang với ?lang=en rồi gõ I18N.thieu() trong Console. */
(function () {
  var NHAN = { vi: "Tiếng Việt", en: "English", ko: "한국어", zh: "中文" };
  var HTML_LANG = { vi: "vi", en: "en", ko: "ko", zh: "zh-Hans" };
  var lang = "vi", q = /[?&]lang=(vi|en|ko|zh)\b/.exec(location.search);
  try {
    if (q) { lang = q[1]; localStorage.setItem("gr_lang", lang); }
    else { var s = localStorage.getItem("gr_lang"); if (NHAN[s]) lang = s; }
  } catch (e) { if (q) lang = q[1]; }
  var ngoai = lang !== "vi";
  var root = document.documentElement;
  root.lang = HTML_LANG[lang];

  /* giao diện chung: ô chọn ngôn ngữ + chỉnh phông, giãn chữ cho tiếng Hàn / Trung */
  var css = ".ngonngu{margin-left:12px;background:#121212;color:#fff;border:1px solid #333;border-radius:8px;font:500 13px/1 var(--font,system-ui);padding:8px 6px;max-width:104px;cursor:pointer}" +
    ".ngonngu:hover{border-color:#f07a3c}" +
    ".go+.ngonngu{margin-left:10px}" +
    "@media (max-width:520px){.ngonngu{margin-left:2px!important;max-width:54px;padding:8px 2px;font-size:12px}.top .row{gap:6px!important}.top .go{padding:8px 9px!important;font-size:13px!important}}" +
    "html.i18n-wait body{opacity:0}" +
    "html:lang(ko){--font:'Be Vietnam Pro','Noto Sans KR','Malgun Gothic',system-ui,sans-serif}" +
    "html:lang(zh){--font:'Be Vietnam Pro','Noto Sans SC','Microsoft YaHei','PingFang SC',system-ui,sans-serif}" +
    "html:lang(ko) body{word-break:keep-all;line-height:1.75}html:lang(zh) body{line-break:strict;line-height:1.8}" +
    "html:lang(ko) h1,html:lang(ko) h2,html:lang(ko) h3,html:lang(ko) .vision,html:lang(ko) .xlist a,html:lang(ko) .rules dt," +
    "html:lang(zh) h1,html:lang(zh) h2,html:lang(zh) h3,html:lang(zh) .vision,html:lang(zh) .xlist a,html:lang(zh) .rules dt{letter-spacing:0}" +
    "html:lang(ko) h1,html:lang(zh) h1{font-size:clamp(32px,5.2vw,68px);line-height:1.2}" +
    "html:lang(ko) h2,html:lang(zh) h2{font-size:clamp(30px,4.6vw,56px);line-height:1.25}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  if (!ngoai) { window.I18N = { lang: lang, ngoai: false, nhan: NHAN, thieu: function () { return []; } }; return init(); }

  root.classList.add("i18n-wait");
  setTimeout(function () { root.classList.remove("i18n-wait"); }, 2500);   // phòng khi tải từ điển lỗi: vẫn hiện trang
  if (lang !== "en") {
    var f = document.createElement("link"); f.rel = "stylesheet";
    f.href = "https://fonts.googleapis.com/css2?family=" + (lang === "ko" ? "Noto+Sans+KR" : "Noto+Sans+SC") + ":wght@400;500;700&display=swap";
    document.head.appendChild(f);
  }
  document.write('<script src="i18n/' + lang + '.js"><\/script>');
  init();

  function init() {
    function norm(s) { return s.replace(/\s+/g, " ").trim(); }
    function dict() { return (window.I18N_D && window.I18N_D[lang]) || {}; }
    function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
    function tra(vi) { var d = dict(); return Object.prototype.hasOwnProperty.call(d, vi) ? d[vi] : null; }

    /* câu ghép từ nhiều mảnh (mã tạo ra): có khuôn riêng cho từng ngôn ngữ */
    var KHUON = [
      [/^Sơ đồ (.+), đang có (\d+) bước: [\s\S]+\.$/, function (m) { var t = tra(m[1]) || m[1];
        return { en: "Diagram of " + t + ", " + m[2] + " steps", ko: t + " 다이어그램, " + m[2] + "단계", zh: t + "流程图，共 " + m[2] + " 步" }[lang]; }],
      [/^Ảnh (.+)$/, function (m) { var t = tra(m[1]) || m[1];
        return { en: "Photo of " + t, ko: t + " 사진", zh: t + " 的照片" }[lang]; }],
      [/^Câu (\d)\/5 ·$/, function (m) {
        return { en: "Question " + m[1] + "/5 ·", ko: "질문 " + m[1] + "/5 ·", zh: "第 " + m[1] + "/5 题 ·" }[lang]; }],
      [/^Gợi ý: (.+)$/, function (m) { var t = tra(m[1]); if (!t) return null;
        return { en: "Suggestion: ", ko: "제안: ", zh: "建议：" }[lang] + t; }],
      [/^Việc này đang lấy của bạn (.+) mỗi tuần\.$/, function (m) { var x = tra(cap(m[1])); if (!x) return null;
        return { en: "This task currently takes " + x.toLowerCase() + " of your time each week.",
                 ko: "이 업무가 매주 " + x + "의 시간을 차지하고 있습니다.",
                 zh: "这项工作目前每周占用你" + x + "。" }[lang]; }]
    ];
    function dich(vi) {
      var t = tra(vi); if (t != null) return t;
      for (var i = 0; i < KHUON.length; i++) { var m = KHUON[i][0].exec(vi); if (m) { var r = KHUON[i][1](m); if (r) return r; } }
      return null;
    }

    var BO_QUA = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1 };
    var THUOC_TINH = ["aria-label", "alt", "title", "placeholder"];
    var obs = null, thieu = {};
    var CO_VIET = /[ăâđêôơưàáạảãằắặẳẵầấậẩẫèéẹẻẽềếệểễìíịỉĩòóọỏõồốộổỗờớợởỡùúụủũừứựửữỳýỵỷỹ]/i;

    function chuText(n) {
      if (!n.nodeValue || !/\S/.test(n.nodeValue)) return;
      var v = n.nodeValue, k = norm(v), t = dich(k);
      if (t == null) { if (CO_VIET.test(k)) thieu[k] = 1; return; }
      var dau = /^\s*/.exec(v)[0], cuoi = /\s*$/.exec(v)[0];
      n.nodeValue = dau + t + cuoi;
    }
    function chuAttr(e) {
      for (var i = 0; i < THUOC_TINH.length; i++) {
        var a = THUOC_TINH[i], v = e.getAttribute && e.getAttribute(a);
        if (!v) continue;
        var k = norm(v), t = dich(k);
        if (t != null) e.setAttribute(a, t); else if (CO_VIET.test(k)) thieu[a + ": " + k] = 1;
      }
    }
    function duyet(n) {
      if (n.nodeType === 3) { chuText(n); return; }
      if (n.nodeType !== 1 || BO_QUA[n.tagName]) return;
      chuAttr(n);
      for (var c = n.firstChild; c; c = c.nextSibling) duyet(c);
    }
    function lamTatCa() {
      if (obs) obs.disconnect();
      duyet(document.body);
      var tt = tra(norm(document.title)); if (tt) document.title = tt;
      var md = document.querySelector('meta[name="description"]');
      if (md) { var d2 = tra(norm(md.content)); if (d2) md.content = d2; }
      if (obs) batObs();
    }
    function batObs() {
      obs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: THUOC_TINH });
    }

    /* ô chọn ngôn ngữ trên thanh trên cùng */
    function oChon() {
      var go = document.querySelector(".top .row .go"); if (!go) return;
      var sel = document.createElement("select"); sel.className = "ngonngu"; sel.setAttribute("aria-label", "Language / Ngôn ngữ / 언어 / 语言");
      ["vi", "en", "ko", "zh"].forEach(function (k) { var o = document.createElement("option"); o.value = k; o.textContent = NHAN[k]; if (k === lang) o.selected = true; sel.appendChild(o); });
      sel.addEventListener("change", function () {
        try { localStorage.setItem("gr_lang", sel.value); } catch (e) {}
        var u = new URL(location.href); u.searchParams.delete("lang");   // bỏ ?lang cũ để lựa chọn mới (đã lưu) có hiệu lực
        if (u.href === location.href) location.reload(); else location.href = u.href;
      });
      go.parentNode.appendChild(sel);
    }

    function chay() {
      oChon();
      if (!ngoai) return;
      obs = new MutationObserver(function (ds) {
        obs.disconnect();
        ds.forEach(function (d) {
          if (d.type === "childList") d.addedNodes.forEach(duyet);
          else if (d.type === "characterData") chuText(d.target);
          else if (d.type === "attributes") chuAttr(d.target);
        });
        batObs();
      });
      lamTatCa();
      root.classList.remove("i18n-wait");
      if (location.hash.length > 1) { var neo = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (neo) neo.scrollIntoView(); }   // chữ đổi làm trang dài ngắn khác: kéo lại đúng chỗ
    }
    window.I18N = { lang: lang, ngoai: ngoai, nhan: NHAN, thieu: function () { return Object.keys(thieu); } };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", chay); else chay();
  }
})();
