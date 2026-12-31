(function () {
  "use strict";

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var pad2 = function (n) { return (n < 10 ? "0" : "") + n; };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var P = PROFILE_DATA, PROJECTS = PROJECTS_DATA, CATS = CATEGORIES;
  var catLabel = function (id) { for (var i = 0; i < CATS.length; i++) if (CATS[i].id === id) return CATS[i].label; return id; };

  /* ============ Trang chính ============ */
  var grid = $("#projects-grid"), tabs = $("#filter-tabs"), toastEl = $("#toast"), toastTimer;
  var activeFilter = "all", lastFocus = null;

  function toast(msg) {
    toastEl.textContent = msg; toastEl.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { toastEl.hidden = true; }, 1800);
  }

  function renderTabs() {
    var list = [{ id: "all", label: "Tất cả" }].concat(CATS);
    tabs.innerHTML = list.map(function (c, i) {
      var n = c.id === "all" ? PROJECTS.length : PROJECTS.filter(function (p) { return p.category === c.id; }).length;
      return '<button type="button" class="filter-tab' + (i === 0 ? " is-active" : "") + '" role="tab" aria-selected="' + (i === 0) + '" data-filter="' + c.id + '">' + esc(c.label) + '<span class="tab-count mono">' + n + "</span></button>";
    }).join("");
    tabs.addEventListener("click", function (e) {
      var b = e.target.closest(".filter-tab"); if (!b) return;
      activeFilter = b.dataset.filter;
      [].forEach.call(tabs.children, function (t) { var on = t === b; t.classList.toggle("is-active", on); t.setAttribute("aria-selected", on); });
      renderGrid();
    });
  }

  /* Lưới so le: mỗi ảnh giữ tỉ lệ thật, xếp vào cột đang thấp nhất */
  var tiles = {}, cols = 0;
  function tile(p) {
    if (tiles[p.id]) return tiles[p.id];
    var b = document.createElement("button"), t = tiles[p.id] = { el: b, r: p.coverRatio || 0.8 };
    b.type = "button"; b.className = "tile" + (p.coverBg ? " framed" : ""); b.dataset.id = p.id;
    if (p.coverBg) b.style.backgroundColor = p.coverBg;
    b.innerHTML = '<img src="' + esc(p.cover) + '" alt="" draggable="false"><span class="tile-info"><strong>' + esc(p.title) + "</strong><span>" + esc(catLabel(p.category)) + "</span></span>";
    b.style.aspectRatio = t.r;
    var img = b.firstChild;
    img.onload = function () {
      if (p.coverRatio || !img.naturalWidth) return;
      var r = img.naturalWidth / img.naturalHeight; t.r = clamp(r, 0.45, 2.4); // ảnh quá dài: hiện trọn trên nền tối
      if (t.r !== r) b.classList.add("fit"); b.style.aspectRatio = t.r; renderGrid();
    };
    return t;
  }
  function renderGrid() {
    var w = grid.clientWidth; cols = w >= 1180 ? 4 : w >= 820 ? 3 : w >= 520 ? 2 : 1;
    var list = PROJECTS.filter(function (p) { return activeFilter === "all" || p.category === activeFilter; }), hs = [], els = [];
    for (var i = 0; i < cols; i++) { hs.push(0); els.push(document.createElement("div")); els[i].className = "col"; }
    list.forEach(function (p) { var t = tile(p), c = hs.indexOf(Math.min.apply(null, hs)); hs[c] += 1 / t.r + 0.02; els[c].appendChild(t.el); });
    grid.replaceChildren.apply(grid, els);
  }
  new ResizeObserver(function () { var w = grid.clientWidth, c = w >= 1180 ? 4 : w >= 820 ? 3 : w >= 520 ? 2 : 1; if (c !== cols) renderGrid(); }).observe(grid);
  grid.addEventListener("click", function (e) {
    var c = e.target.closest(".tile"); if (!c) return;
    var p = PROJECTS.filter(function (x) { return x.id === c.dataset.id; })[0];
    if (p) openModal(p, c);
  });

  function initProfile() {
    $("#header-name").textContent = P.name; $("#header-zalo").href = P.zaloUrl;
    $("#footer-name").textContent = P.name; $("#footer-copyright-name").textContent = P.name;
    $("#footer-zalo-link").href = P.zaloUrl; $("#footer-fb-link").href = P.facebookUrl;
    $("#copy-email-btn").addEventListener("click", function () {
      var done = function () { toast("Đã sao chép: " + P.email); };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(P.email).then(done, fallback); else fallback();
      function fallback() {
        var t = document.createElement("textarea"); t.value = P.email; t.style.position = "fixed"; t.style.opacity = "0";
        document.body.appendChild(t); t.select(); try { document.execCommand("copy"); } catch (e) {} t.remove(); done();
      }
    });
  }

  /* Cursor spotlight (chỉ desktop) */
  function initSpot() {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    var el = $("#bg-spot"), tx = 0, ty = 0, x = 0, y = 0, run = false;
    function tick() {
      x += (tx - x) * 0.14; y += (ty - y) * 0.14;
      el.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0)";
      if (Math.abs(tx - x) + Math.abs(ty - y) > 0.5) requestAnimationFrame(tick); else run = false;
    }
    window.addEventListener("pointermove", function (e) {
      tx = e.clientX; ty = e.clientY;
      if (!el.classList.contains("on")) { x = tx; y = ty; el.classList.add("on"); }
      if (!run) { run = true; requestAnimationFrame(tick); }
    }, { passive: true });
    document.addEventListener("mouseleave", function () { el.classList.remove("on"); });
  }

  /* ============ Modal ============ */
  var modal = $("#modal"), host = $("#viewer-host"), current = null;

  /* ---------- Chế độ chỉnh sửa: bật bằng Ctrl+Shift+E hoặc thêm #edit vào địa chỉ ---------- */
  /* Sửa tiêu đề, mô tả, nhãn của mọi dự án ngay trên trang. Lưu trong trình duyệt này; bấm "Sao chép mã" rồi dán vào projects-data.js để áp dụng cho mọi người. */
  var EKEY = "portfolio-edits", editing = false, edits = {};
  try { edits = JSON.parse(localStorage.getItem(EKEY) || "{}") || {}; } catch (e) { edits = {}; }
  PROJECTS.forEach(function (p) { var o = edits[p.id]; if (o) { if (o.title) p.title = o.title; if (o.description != null) p.description = o.description; if (o.tags) p.tags = o.tags; } });
  function saveEdit(p, k, v) {
    p[k] = v; (edits[p.id] = edits[p.id] || {})[k] = v;
    try { localStorage.setItem(EKEY, JSON.stringify(edits)); } catch (e) {}
    delete tiles[p.id];
  }
  function editBar() {
    var b = $("#edit-bar");
    if (!editing) { if (b) b.remove(); return; }
    if (b) return;
    b = document.createElement("div"); b.id = "edit-bar"; b.className = "edit-bar";
    b.innerHTML = '<span>✎ Chế độ chỉnh sửa: mở dự án để sửa nhãn, tiêu đề, mô tả</span><button type="button" data-a="copy">Sao chép mã</button><button type="button" data-a="reset">Xóa chỉnh sửa</button><button type="button" data-a="code">Đổi mã</button><button type="button" data-a="off">Thoát</button>';
    b.addEventListener("click", function (e) {
      var a = e.target.dataset.a; if (!a) return;
      if (a === "off") { toggleEdit(false); return; }
      if (a === "code") { try { localStorage.removeItem("portfolio-edit-hash"); sessionStorage.removeItem("portfolio-unlocked"); } catch (x) {} toggleEdit(false); if (P.editHash) toast("Mã đang ghim trong projects-data.js, hãy sửa ở đó"); else requestEdit(); return; }
      if (a === "reset") { try { localStorage.removeItem(EKEY); } catch (x) {} location.hash = ""; location.reload(); return; }
      var txt = Object.keys(edits).map(function (id) {
        var o = edits[id], out = "// " + id + "\n";
        if (o.title) out += "title: " + JSON.stringify(o.title) + ",\n";
        if (o.description != null) out += "description: " + JSON.stringify(o.description) + ",\n";
        if (o.tags) out += "tags: " + JSON.stringify(o.tags) + ",\n";
        return out;
      }).join("\n") || "(chưa có chỉnh sửa nào)";
      var done = function () { toast("Đã sao chép. Dán vào đúng dự án trong projects-data.js"); };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(txt).then(done, function () { prompt("Sao chép đoạn này:", txt); }); else prompt("Sao chép đoạn này:", txt);
    });
    document.body.appendChild(b);
  }
  /* Khóa bằng mã: lần đầu tự đặt mã (lưu dạng băm SHA-256 trong trình duyệt); có thể ghim cố định bằng editHash trong projects-data.js */
  function sha(t) {
    if (!(window.crypto && crypto.subtle)) return Promise.reject(new Error("no-crypto"));
    return crypto.subtle.digest("SHA-256", new TextEncoder().encode("portfolio:" + t)).then(function (b) { return [].map.call(new Uint8Array(b), function (x) { return ("0" + x.toString(16)).slice(-2); }).join(""); });
  }
  function codeDialog(first) {
    return new Promise(function (res) {
      var d = document.createElement("div"); d.className = "code-dlg";
      d.innerHTML = '<form class="code-box" autocomplete="off"><strong>' + (first ? "Đặt mã chỉnh sửa (lần đầu)" : "Nhập mã chỉnh sửa") + '</strong>' +
        (first ? "<p>Mã này chỉ lưu dạng mã hóa trong trình duyệt của bạn. Nhớ kỹ mã vì không có cách lấy lại.</p>" : "") +
        '<input type="password" name="c" aria-label="Mã chỉnh sửa" autocomplete="new-password" minlength="4" required><p class="code-err" hidden></p>' +
        '<div><button type="submit">' + (first ? "Lưu mã" : "Mở khóa") + '</button><button type="button" data-x>Hủy</button></div></form>';
      var f = d.firstChild, inp = f.c, err = d.querySelector(".code-err");
      function done(v) { d.remove(); res(v); }
      f.onsubmit = function (e) { e.preventDefault(); if (inp.value.length < 4) { err.textContent = "Mã cần ít nhất 4 ký tự."; err.hidden = false; return; } done(inp.value); };
      d.querySelector("[data-x]").onclick = function () { done(null); };
      d.addEventListener("keydown", function (e) { e.stopPropagation(); if (e.key === "Escape") done(null); });
      document.body.appendChild(d); inp.focus();
    });
  }
  function unlock() {
    try { if (sessionStorage.getItem("portfolio-unlocked") === "1") return Promise.resolve(true); } catch (e) {}
    var saved = P.editHash || (function () { try { return localStorage.getItem("portfolio-edit-hash"); } catch (e) { return null; } })();
    function ok() { try { sessionStorage.setItem("portfolio-unlocked", "1"); } catch (e) {} return true; }
    function ask(tries) {
      return codeDialog(!saved).then(function (v) {
        if (v == null) return false;
        return sha(v).then(function (h) {
          if (!saved) { try { localStorage.setItem("portfolio-edit-hash", h); } catch (e) {} saved = h; toast("Đã đặt mã chỉnh sửa"); return ok(); }
          if (h === saved) return ok();
          toast(tries > 1 ? "Sai mã, thử lại" : "Sai mã"); return tries > 1 ? ask(tries - 1) : false;
        });
      });
    }
    return ask(3).catch(function () { toast("Trình duyệt này không hỗ trợ khóa mã (cần https)"); return false; });
  }
  function requestEdit() { if (editing) return toggleEdit(false); unlock().then(function (y) { if (y) toggleEdit(true); }); }
  function toggleEdit(on) { editing = on; document.body.classList.toggle("editing", on); editBar(); if (!on) { closeModal(); renderGrid(); } }
  document.addEventListener("keydown", function (e) { if (e.ctrlKey && e.shiftKey && (e.key === "E" || e.key === "e")) { e.preventDefault(); requestEdit(); } });
  function editFields(p) {
    var t = $("#modal-title"), d = $("#modal-desc"), g = $("#modal-tags");
    [t, d].forEach(function (n) { n.contentEditable = editing ? "plaintext-only" : "false"; n.classList.toggle("editable", editing); });
    if (!editing) return;
    t.oninput = function () { saveEdit(p, "title", t.textContent.trim()); };
    d.oninput = function () { saveEdit(p, "description", d.textContent.trim()); };
    g.innerHTML = '<input class="tag-input" aria-label="Nhãn, cách nhau bằng dấu phẩy" placeholder="Nhãn, cách nhau bằng dấu phẩy" value="' + esc((p.tags || []).join(", ")) + '">';
    g.firstChild.oninput = function () { saveEdit(p, "tags", this.value.split(",").map(function (x) { return x.trim(); }).filter(Boolean)); };
  }

  function openModal(p, trigger) {
    closeModal(true);
    lastFocus = trigger || document.activeElement;
    $("#modal-code").textContent = p.code + " / " + catLabel(p.category).toUpperCase();
    $("#modal-badge").textContent = p.badge;
    $("#modal-title").textContent = p.title; $("#modal-desc").textContent = p.description;
    $("#modal-tags").innerHTML = (p.tags || []).map(function (t) { return '<span class="tag">' + esc(t) + "</span>"; }).join("");
    editFields(p);
    modal.hidden = false; document.body.classList.add("modal-open");
    var factory = VIEWERS[p.viewerType];
    host.innerHTML = "";
    if (!factory) host.innerHTML = '<div class="td-msg">viewerType "' + esc(p.viewerType) + '" không hợp lệ.</div>';
    else current = factory(host, p);
    $("#modal-close").focus();
  }
  function closeModal(silent) {
    if (editing && !modal.hidden) renderGrid();
    if (current && current.destroy) current.destroy();
    current = null; host.innerHTML = "";
    if (modal.hidden) return;
    modal.hidden = true; document.body.classList.remove("modal-open");
    if (!silent && lastFocus && lastFocus.focus) lastFocus.focus();
  }
  $("#modal-close").addEventListener("click", function () { closeModal(); });
  modal.addEventListener("mousedown", function (e) { if (e.target === modal) closeModal(); });
  document.addEventListener("keydown", function (e) {
    if (modal.hidden) return;
    if (e.key === "Escape") { closeModal(); return; }
    if (current && current.onKey) current.onKey(e);
  });

  /* ---------- helpers viewer ---------- */
  function bar(groups) {
    return '<div class="vbar">' + groups.map(function (g) {
      return '<div class="vgroup">' + (g.label ? '<span class="vlabel">' + g.label + "</span>" : "") + g.items.map(function (b) {
        return '<button type="button" class="vbtn' + (b.on ? " is-on" : "") + '" ' + (b.id ? 'id="' + b.id + '" ' : "") + (b.data ? 'data-v="' + b.data + '" ' : "") + (b.title ? 'title="' + b.title + '" ' : "") + ">" + b.text + "</button>";
      }).join("") + "</div>";
    }).join("") + "</div>";
  }
  function setOn(group, btn) { [].forEach.call(group.querySelectorAll(".vbtn"), function (b) { b.classList.toggle("is-on", b === btn); }); }

  /* File .svg có ký tự "&" chưa mã hóa thì trình duyệt không vẽ được: tải lại, sửa "&" rồi trả về blob URL */
  function repairSvg(url) {
    if (!/\.svg([?#]|$)/i.test(url) || !window.fetch) return Promise.reject(new Error(url));
    return fetch(url).then(function (r) { if (!r.ok) throw new Error(url); return r.text(); }).then(function (s) {
      var fixed = s.replace(/&(?!(#\d+|#x[\da-f]+|\w+);)/gi, "&amp;");
      if (fixed === s) throw new Error(url);
      return URL.createObjectURL(new Blob([fixed], { type: "image/svg+xml" }));
    });
  }

  /* ============ 1. FLIPBOOK ============ */
  /* Tờ giấy đang lật = nhiều dải dọc nối tiếp nhau, mỗi dải xoay thêm một chút nên cả tờ cong như giấy thật.
     Mọi cỡ ảnh đều dùng được: tỉ lệ sách lấy theo trang bìa, ảnh khác tỉ lệ nằm trọn trong trang (không méo, không cắt),
     ảnh trang đôi (rộng gấp đôi bìa) tự tách thành 2 trang. */
  function flipbookFallback(el, p) {
    var STRIPS = 22, CURL = 1.7;
    el.innerHTML = '<div class="vstage fb-stage" id="fb-stage"><div class="td-msg" id="fb-msg">Đang tải trang…</div><div class="fb-wrap" id="fb-wrap"><div class="fb-book" id="fb-book">' +
      '<div class="fb-page left"></div><div class="fb-page right"></div><div class="fb-leaf" hidden></div></div></div></div><div class="vhint">KÉO MÉP TRANG ĐỂ LẬT</div>' +
      bar([{ items: [{ id: "fb-prev", text: "← Trước" }, { id: "fb-num", text: "" }, { id: "fb-next", text: "Sau →" }] }, { items: [{ id: "fb-zoom", text: "🔍 Phóng to" }] }]);
    var stage = $("#fb-stage", el), wrap = $("#fb-wrap", el), book = $("#fb-book", el), leafEl = $(".fb-leaf", el), leftEl = $(".fb-page.left", el), rightEl = $(".fb-page.right", el);
    var num = $("#fb-num", el); num.className = "fb-pageno"; num.disabled = true;
    var mq = window.matchMedia("(max-width: 720px)"), calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var single = mq.matches, zoom = 1, cur = 0, pages = [], blobs = [], ratio = 5 / 7, pw = 0, ph = 0, n = 0, dead = false, raf = 0;
    var L = null, strips = [], drag = null; // L = tờ đang lật { k, t: 0 → 1, mode }
    wrap.style.visibility = "hidden";

    /* ---- tải ảnh, đọc kích thước thật ---- */
    function loadPage(src, retry) {
      return new Promise(function (res) {
        var img = new Image();
        img.onload = function () { res({ src: src, w: img.naturalWidth || 500, h: img.naturalHeight || 700 }); };
        img.onerror = function () {
          if (retry) return res({ missing: true });
          repairSvg(src).then(function (u) { blobs.push(u); return loadPage(u, true); }).then(res, function () { res({ missing: true }); });
        };
        img.src = src;
      });
    }
    Promise.all((p.pages || []).map(function (s) { return loadPage(s); })).then(function (list) {
      if (dead) { blobs.forEach(function (u) { URL.revokeObjectURL(u); }); return; }
      var first = list.filter(function (g) { return !g.missing; })[0];
      ratio = p.pageRatio || (first ? first.w / first.h : ratio);
      list.forEach(function (g, i) {
        if (!g.missing && Math.abs(g.w / g.h / ratio - 2) < 0.08) pages.push({ src: g.src, half: 0 }, { src: g.src, half: 1 });
        else { g.file = i + 1; pages.push(g); }
      });
      $("#fb-msg", el).remove(); wrap.style.visibility = ""; count(); layout();
    });

    function count() { n = single ? pages.length : Math.ceil(pages.length / 2); }
    function front(k) { return single ? k : k * 2; }
    function back(k) { return single ? -1 : k * 2 + 1; }

    /* ---- vẽ trang i lên phần tử, dịch offX px (dùng cho từng dải) ---- */
    function paint(node, i, offX) {
      var g = pages[i], s = node.style;
      node.classList.toggle("missing", !!(g && g.missing)); node.classList.toggle("blank", !g);
      if (offX == null) node.textContent = g && g.missing ? "Không tải được ảnh trang " + g.file : "";
      if (!g || g.missing) { s.backgroundImage = "none"; return; }
      var dw = pw, dh = ph;
      if (g.half == null) { var k = Math.min(pw / g.w, ph / g.h); dw = g.w * k; dh = g.h * k; if (pw - dw < 1.5) dw = pw; if (ph - dh < 1.5) dh = ph; }
      s.backgroundImage = 'url("' + g.src.replace(/["\\\n]/g, encodeURIComponent) + '")';
      s.backgroundSize = (g.half == null ? dw : dw * 2) + "px " + dh + "px";
      s.backgroundPosition = ((pw - dw) / 2 - (g.half === 1 ? dw : 0) - (offX || 0)) + "px " + (ph - dh) / 2 + "px";
    }
    function layout() {
      if (!n) return;
      var cols = single ? 1 : 2, aw = stage.clientWidth - 40, ah = stage.clientHeight - (single ? 30 : 64);
      pw = Math.round(Math.max(80, Math.min(ah * ratio, aw / cols)) * zoom); ph = Math.round(pw / ratio);
      book.className = "fb-book" + (single ? " single" : "");
      book.style.setProperty("--pw", pw + "px"); book.style.setProperty("--ph", ph + "px");
      wrap.style.width = pw * cols + "px"; wrap.style.height = ph + "px";
      if (L) mount(); else rest();
    }
    function stack(c) { var o = []; for (var j = 1; j <= Math.min(5, c); j++) o.push(j * 1.2 + "px " + j * 0.8 + "px 0 " + (j % 2 ? "#cfc8b4" : "#f1ecdd")); return o.join(","); }
    function setPages(l, r) { // l, r = số thứ tự tờ nằm bên trái / bên phải
      leftEl.hidden = single || l < 0; rightEl.hidden = r >= n;
      if (!leftEl.hidden) { paint(leftEl, back(l)); leftEl.style.boxShadow = stack(l).replace(/(^|,)([\d.]+px)/g, "$1-$2"); }
      if (!rightEl.hidden) { paint(rightEl, front(r)); rightEl.style.boxShadow = stack(n - 1 - r); }
    }
    function shift(c) { return single ? 0 : c === 0 ? -pw / 2 : c === n ? pw / 2 : 0; }
    function last() { return single ? n - 1 : n; }
    function rest() {
      leafEl.hidden = true; leafEl.innerHTML = ""; strips = []; setPages(cur - 1, cur);
      book.style.transform = "translateX(" + shift(cur) + "px)"; book.style.setProperty("--cast", 0); label();
    }
    function label() {
      var N = pages.length, a = front(cur), t;
      if (single) t = pad2(cur + 1); else if (cur === 0) t = "01"; else t = pad2(a) + (a < N ? "–" + pad2(a + 1) : "");
      num.textContent = t + " / " + pad2(N);
      $("#fb-prev", el).disabled = cur === 0; $("#fb-next", el).disabled = cur >= last();
    }

    /* ---- tờ đang lật ---- */
    function mount() {
      var w = pw / STRIPS, parent = leafEl; leafEl.innerHTML = ""; strips = [];
      for (var i = 0; i < STRIPS; i++) {
        var s = document.createElement("div"), f = document.createElement("div"), b = document.createElement("div"), sw = w + (i < STRIPS - 1 ? 0.7 : 0);
        s.className = "fb-strip"; f.className = "fb-face"; b.className = "fb-face back";
        s.style.left = (i ? w : 0) + "px"; s.style.width = f.style.width = b.style.width = sw + "px";
        paint(f, front(L.k), i * w); paint(b, back(L.k), pw - i * w - sw);
        s.appendChild(f); s.appendChild(b); parent.appendChild(s); parent = s; strips.push([s, f, b]);
      }
      leafEl.hidden = false; setPages(L.k - 1, L.k + 1); pose();
    }
    function angles(t) { var a = Math.pow(t, CURL) * 180, e = (1 - Math.pow(1 - t, CURL)) * 180; return function (i) { return a + (e - a) * i / (STRIPS - 1); }; }
    function edgeX(t) { var a = angles(t), x = 0; for (var i = 0; i < STRIPS; i++) x += Math.cos(a(i) * Math.PI / 180); return x / STRIPS; }
    function solve(x) { var lo = 0, hi = 1; for (var i = 0; i < 16; i++) { var m = (lo + hi) / 2; if (edgeX(m) > x) lo = m; else hi = m; } return (lo + hi) / 2; }
    function pose() {
      var a = angles(L.t), prev = 0;
      strips.forEach(function (s, i) {
        var d = a(i), sh = Math.sin(d * Math.PI / 180), sn = Math.sin(a(Math.min(i + 1, STRIPS - 1)) * Math.PI / 180); s[0].style.transform = "rotateY(" + (prev - d).toFixed(3) + "deg)"; prev = d;
        s[1].style.setProperty("--a", (sh * 0.32).toFixed(3)); s[1].style.setProperty("--b", (sn * 0.32).toFixed(3)); // chuyển sáng tối liền mạch giữa các dải
        s[2].style.setProperty("--a", (sn * 0.24).toFixed(3)); s[2].style.setProperty("--b", (sh * 0.24).toFixed(3));
      });
      var s0 = shift(L.k), s1 = shift(L.k + 1);
      book.style.transform = "translateX(" + (s0 + (s1 - s0) * L.t).toFixed(2) + "px)";
      book.style.setProperty("--cast", Math.sin(L.t * Math.PI).toFixed(3));
    }
    function begin(k, t) { L = { k: k, t: t, target: t, mode: "follow" }; mount(); }
    function settle(to) { L.mode = "settle"; L.from = L.t; L.to = to; L.t0 = performance.now(); L.dur = calm ? 1 : 380 + 620 * Math.abs(to - L.t); if (to !== (cur > L.k ? 1 : 0)) cur = L.k + to; label(); run(); }
    function finish() { cur = L.k + L.to; L = null; rest(); }
    function run() { if (!raf) raf = requestAnimationFrame(tick); }
    function tick(now) {
      raf = 0; if (dead || !L) return;
      if (L.mode === "settle") {
        var q = clamp((now - L.t0) / L.dur, 0, 1), e = q < 0.5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2;
        L.t = L.from + (L.to - L.from) * e;
        if (q >= 1) { finish(); return; }
      } else L.t += (L.target - L.t) * 0.3;
      pose();
      if (L.mode === "settle" || Math.abs(L.target - L.t) > 0.0005) run();
    }
    function go(d) {
      if (!n) return;
      if (L && L.mode === "settle") finish();
      var k = d > 0 ? cur : cur - 1;
      if (cur + d < 0 || cur + d > last()) return;
      if (L && L.k !== k) { L = null; rest(); }
      if (!L) begin(k, d > 0 ? 0 : 1);
      settle(d > 0 ? 1 : 0);
    }
    function can(d) { return cur + d >= 0 && cur + d <= last(); }

    /* ---- kéo bằng chuột / ngón tay ---- */
    function side(e) { var r = wrap.getBoundingClientRect(), c = r.left + (single ? 0 : pw + shift(cur)); return { d: e.clientX >= c + (single ? pw * 0.3 : 0) ? 1 : -1, x: Math.abs(e.clientX - c) / pw, inY: e.clientY > r.top && e.clientY < r.bottom }; }
    stage.addEventListener("pointerdown", function (e) {
      if (!n || e.button) return;
      if (zoom !== 1 && e.pointerType !== "mouse") { drag = { tap: true, x: e.clientX, y: e.clientY, pan: true }; return; }
      if (zoom === 1 && L && L.mode === "settle") finish();
      var s = side(e);
      drag = { x: e.clientX, y: e.clientY, sl: stage.scrollLeft, st: stage.scrollTop, d: s.d, on: s.inY && s.x <= 1.03, pan: zoom !== 1, tap: true, v: 0, px: e.clientX, pt: e.timeStamp };
      if (stage.setPointerCapture) stage.setPointerCapture(e.pointerId);
    });
    stage.addEventListener("pointermove", function (e) {
      if (!drag) { peek(e); return; }
      var dx = e.clientX - drag.x;
      if (Math.abs(dx) + Math.abs(e.clientY - drag.y) > 6) drag.tap = false;
      if (drag.pan) { if (e.pointerType === "mouse") { stage.scrollLeft = drag.sl - dx; stage.scrollTop = drag.st - (e.clientY - drag.y); } return; }
      if (drag.tap || !drag.on) return;
      if (!drag.leaf) {
        if (single) drag.d = dx < 0 ? 1 : -1;
        if (!can(drag.d)) { drag.on = false; return; }
        var k = drag.d > 0 ? cur : cur - 1;
        if (L && L.k !== k) { L = null; rest(); }
        if (!L) begin(k, drag.d > 0 ? 0 : 1);
        L.mode = "follow"; drag.leaf = true;
      }
      drag.v = 0.6 * drag.v + 0.4 * (e.clientX - drag.px) / Math.max(1, e.timeStamp - drag.pt); drag.px = e.clientX; drag.pt = e.timeStamp;
      L.target = solve(clamp((drag.d > 0 ? 1 : -1) + dx / pw, -1, 1)); run();
    });
    function up(e) {
      var g = drag; drag = null; if (!g) return;
      if (g.leaf && L) { var fwd = g.d > 0, done = fwd ? L.target > 0.33 : L.target < 0.67; if (Math.abs(g.v) > 0.45) done = fwd ? g.v < 0 : g.v > 0; settle(e.type === "pointercancel" ? (fwd ? 0 : 1) : done === fwd ? 1 : 0); }
      else if (g.tap && g.on && !g.pan && e.type === "pointerup") go(g.d);
    }
    stage.addEventListener("pointerup", up); stage.addEventListener("pointercancel", up);
    // Rê chuột tới mép ngoài: góc giấy hơi nhấc lên để mời kéo
    function peek(e) {
      if (!n || e.pointerType !== "mouse" || zoom !== 1 || calm || (L && L.mode === "settle")) return;
      var s = side(e), ok = s.inY && s.x > 0.8 && s.x < 1.05 && can(s.d), k = s.d > 0 ? cur : cur - 1;
      stage.style.cursor = s.inY && s.x < 1.03 && can(s.d) ? "grab" : "";
      if (ok) { if (L && L.k !== k) { L = null; rest(); } if (!L) begin(k, s.d > 0 ? 0 : 1); L.target = s.d > 0 ? 0.1 : 0.9; run(); }
      else if (L) settle(cur > L.k ? 1 : 0);
    }
    stage.addEventListener("pointerleave", function () { if (!drag && L && L.mode === "follow") settle(cur > L.k ? 1 : 0); });

    $("#fb-prev", el).onclick = function () { go(-1); };
    $("#fb-next", el).onclick = function () { go(1); };
    $("#fb-zoom", el).onclick = function () {
      if (!n) return;
      zoom = zoom === 1 ? 1.9 : 1; this.textContent = zoom === 1 ? "🔍 Phóng to" : "🔍 Thu nhỏ"; this.classList.toggle("is-on", zoom !== 1); stage.classList.toggle("zoomed", zoom !== 1); stage.style.cursor = ""; layout();
      if (zoom !== 1) { stage.scrollLeft = (stage.scrollWidth - stage.clientWidth) / 2; stage.scrollTop = 0; }
    };
    var ro = new ResizeObserver(function () {
      if (dead || !n) return;
      if (mq.matches !== single) { if (L) { L = null; } var at = front(cur); single = mq.matches; count(); cur = clamp(single ? at : Math.ceil(at / 2), 0, last()); }
      layout(); label();
    });
    ro.observe(stage);
    return {
      onKey: function (e) { if (e.key === "ArrowLeft") { go(-1); e.preventDefault(); } else if (e.key === "ArrowRight") { go(1); e.preventDefault(); } },
      destroy: function () { dead = true; cancelAnimationFrame(raf); ro.disconnect(); blobs.forEach(function (u) { URL.revokeObjectURL(u); }); }
    };
  }

  /* ============ 1b. FLIPBOOK kiểu Heyzine (thư viện StPageFlip, MIT) ============ */
  /* Lật bằng cách kéo góc/mép trang: góc giấy gập chéo, bóng đổ theo, bìa cứng, có tiếng giấy, mục lục ảnh, tự lật, toàn màn hình.
     Không tải được thư viện (mất mạng) thì tự dùng trình lật dải ở trên. */
  var PF_URLS = ["https://cdn.jsdelivr.net/npm/page-flip@2.0.7/dist/js/page-flip.browser.js", "https://unpkg.com/page-flip@2.0.7/dist/js/page-flip.browser.js"], pfPromise;
  function loadPageFlip() {
    if (window.St && St.PageFlip) return Promise.resolve();
    if (pfPromise) return pfPromise;
    var chain = Promise.reject();
    PF_URLS.forEach(function (u) { chain = chain.catch(function () { return loadScript(u); }); });
    pfPromise = chain.then(function () { if (!(window.St && St.PageFlip)) throw new Error("pf"); }).catch(function (e) { pfPromise = null; throw e; });
    return pfPromise;
  }
  /* Menu là file PDF: pdf.js (tải từ mạng) vẽ từng trang ra ảnh JPG rồi dùng như danh sách ảnh */
  var PDFJS_BASE = "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/", pdfPromise;
  function loadPdfJs() {
    if (window.pdfjsLib) return Promise.resolve();
    if (pdfPromise) return pdfPromise;
    pdfPromise = loadScript(PDFJS_BASE + "pdf.min.js").then(function () {
      // worker khác nguồn bị chặn: nạp qua một worker nhỏ cùng nguồn
      pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob(["importScripts('" + PDFJS_BASE + "pdf.worker.min.js');"], { type: "text/javascript" }));
    }).catch(function (e) { pdfPromise = null; throw e; });
    return pdfPromise;
  }
  function pdfPages(url, blobs, onProg, isDead) {
    return loadPdfJs().then(function () { return pdfjsLib.getDocument(url).promise; }).then(function (doc) {
      var out = [], n = doc.numPages;
      function next(i) {
        if (i > n || isDead()) { doc.destroy(); return out; }
        if (onProg) onProg(i, n);
        return doc.getPage(i).then(function (pg) {
          var v1 = pg.getViewport({ scale: 1 }), k = Math.min(3, 1800 / Math.max(v1.width, v1.height)), v = pg.getViewport({ scale: k });
          var c = document.createElement("canvas"); c.width = Math.round(v.width); c.height = Math.round(v.height);
          return pg.render({ canvasContext: c.getContext("2d"), viewport: v, background: "#ffffff" }).promise.then(function () {
            return new Promise(function (res) { c.toBlob(res, "image/jpeg", 0.88); });
          });
        }).then(function (blob) { var u = URL.createObjectURL(blob); blobs.push(u); out.push(u); return next(i + 1); });
      }
      return next(1);
    });
  }
  // Đọc kích thước thật mọi trang; tự sửa SVG lỗi "&"; ảnh trang đôi tách thành 2 trang
  function preparePages(p, blobs, onProg, isDead) {
    function load(src, retry) {
      return new Promise(function (res) {
        var img = new Image();
        img.onload = function () { res({ src: src, w: img.naturalWidth || 500, h: img.naturalHeight || 700 }); };
        img.onerror = function () {
          if (retry) return res({ missing: true });
          repairSvg(src).then(function (u) { blobs.push(u); return load(u, true); }).then(res, function () { res({ missing: true }); });
        };
        img.src = src;
      });
    }
    var srcs = p.pages && p.pages.length ? Promise.resolve(p.pages) : p.pdf ? pdfPages(p.pdf, blobs, onProg, isDead || function () { return false; }) : Promise.resolve([]);
    return srcs.then(function (urls) { return Promise.all(urls.map(function (s) { return load(s); })); }).then(function (list) {
      var first = list.filter(function (g) { return !g.missing; })[0], ratio = p.pageRatio || (first ? first.w / first.h : 5 / 7), pages = [];
      list.forEach(function (g, i) {
        if (!g.missing && Math.abs(g.w / g.h / ratio - 2) < 0.08) pages.push({ src: g.src, half: 0 }, { src: g.src, half: 1 });
        else { g.file = i + 1; pages.push(g); }
      });
      return { pages: pages, ratio: ratio };
    });
  }
  function pageStyle(g) {
    if (!g || g.missing) return "";
    var s = "background-image:url('" + esc(g.src) + "');";
    return s + (g.half != null ? "background-size:200% 100%;background-position:" + (g.half ? "100%" : "0") + " 0" : "background-size:contain;background-position:center");
  }

  function flipbookViewer(el, p) {
    var inner = null, dead = false, blobs = [];
    el.innerHTML = '<div class="td-msg" id="fb-load">Đang tải trang…</div>';
    var prog = function (i, n) { var m = $("#fb-load", el); if (m) m.textContent = "Đang xử lý PDF: trang " + i + " / " + n + "…"; };
    Promise.all([loadPageFlip(), preparePages(p, blobs, prog, function () { return dead; })]).then(function (r) {
      if (dead) return;
      if (!r[1].pages.length) { el.innerHTML = '<div class="td-msg">Không đọc được trang nào. Kiểm tra đường dẫn <code>pages</code> hoặc <code>pdf</code>.</div>'; return; } el.innerHTML = ""; inner = pfViewer(el, p, r[1]);
    }, function () { if (!dead && !p.pdf) { el.innerHTML = ""; inner = flipbookFallback(el, p); } else if (!dead) el.innerHTML = '<div class="td-msg">Không tải được bộ đọc PDF. Kiểm tra mạng rồi mở lại.</div>'; });
    return {
      onKey: function (e) { if (inner && inner.onKey) inner.onKey(e); },
      destroy: function () { dead = true; if (inner && inner.destroy) inner.destroy(); blobs.forEach(function (u) { URL.revokeObjectURL(u); }); }
    };
  }

  function pfViewer(el, p, data) {
    var pages = data.pages, dRatio = data.ratio, ratio = data.ratio, N = pages.length, mq = window.matchMedia("(max-width: 720px)");
    var MARGIN = { glue: 0, screw: 2.5, ring: 3, coil: 1.5 }, WCM = p.pageWidthCm || 21; // MARGIN: phần gáy phải chừa thêm cạnh khổ thiết kế (cm); WCM: bề rộng khổ thiết kế (cm)
    var BINDS = [["glue", "Gáy keo"], ["screw", "Gáy ốc"], ["ring", "Gáy còng"], ["coil", "Gáy lò xo"]], bind = BINDS.some(function (b) { return b[0] === p.binding; }) ? p.binding : "glue", sStyle = p.screwStyle === "board" ? "board" : "leather"; // sStyle: gáy ốc bìa da + gỗ hoặc bìa bồi (ốc ngoài bìa)
    var single = mq.matches, zoom = 1, pf = null, host = null, fx = null, dead = false, soundOn = true, auto = 0, ac = null, thumbsOn = false, startAt = 0, pw = 0;
    el.innerHTML = '<div class="vstage fb-stage" id="fb-stage"><div class="fb-frame" id="fb-frame"><div class="fb-shift" id="fb-shift"></div></div></div><div class="fb-thumbs" id="fb-thumbs" hidden></div>' +
      '<div class="vhint">KÉO GÓC TRANG ĐỂ LẬT</div>' +
      bar([{ items: [{ id: "fb-prev", text: "← Trước" }, { id: "fb-num", text: "" }, { id: "fb-next", text: "Sau →" }] },
        { items: [{ id: "fb-thumb", text: "▦ Trang" }, { id: "fb-snd", text: "🔊 Âm thanh", on: true }, { id: "fb-auto", text: "▶ Tự lật" }, { id: "fb-zoom", text: "🔍 Phóng to" }, { id: "fb-full", text: "⛶ Toàn màn hình" }] },
        { label: "GÁY SÁCH", items: BINDS.map(function (b) { return { id: "fb-b-" + b[0], text: b[1], data: b[0], on: b[0] === bind }; }) },
        { label: "KIỂU ỐC", items: [{ id: "fb-s-leather", text: "Bìa da + gỗ", data: "leather", on: sStyle === "leather" }, { id: "fb-s-board", text: "Bìa bồi (ốc ngoài)", data: "board", on: sStyle === "board" }] },
        { items: [{ id: "fb-binfo", text: "" }] }]);
    var stage = $("#fb-stage", el), frame = $("#fb-frame", el), shiftEl = $("#fb-shift", el), thumbs = $("#fb-thumbs", el), num = $("#fb-num", el);
    num.className = "fb-pageno"; num.disabled = true;
    if (!document.fullscreenEnabled) $("#fb-full", el).hidden = true;

    // Lấy màu mép bìa (8 dải dọc) để gáy bìa bồi nối liền với thiết kế
    var edgeCols = {};
    [0, N - 1].forEach(function (pi) {
      var g = pages[pi]; if (!g || g.missing || g.half != null) return;
      var im = new Image(); im.onload = function () {
        if (dead) return;
        try {
          var cv = document.createElement("canvas"), W0 = 48, H0 = 64; cv.width = W0; cv.height = H0; var cx = cv.getContext("2d"); cx.drawImage(im, 0, 0, W0, H0);
          var out = {}; [["l", 0], ["r", W0 - 2]].forEach(function (e) {
            var st = []; for (var b = 0; b < 8; b++) { var d = cx.getImageData(e[1], b * 8, 2, 8).data, r = 0, gg = 0, bl = 0, n = d.length / 4; for (var k = 0; k < d.length; k += 4) { r += d[k]; gg += d[k + 1]; bl += d[k + 2]; } st.push("rgb(" + Math.round(r / n) + "," + Math.round(gg / n) + "," + Math.round(bl / n) + ")"); }
            out[e[0]] = "linear-gradient(180deg," + st.join(",") + ")";
          });
          edgeCols[pi] = out; if (bind === "screw" && sStyle === "board" && pf) build();
        } catch (er) {}
      }; im.src = g.src;
    });
    function applyRatio() { ratio = dRatio * (1 + MARGIN[bind] / WCM); var bi = $("#fb-binfo", el); $("#fb-s-leather", el).parentNode.hidden = bind !== "screw"; bi.disabled = true; bi.textContent = MARGIN[bind] ? "Chừa gáy " + MARGIN[bind] + " cm · khổ trang " + (WCM + MARGIN[bind]) + " cm" : "Không chừa thêm gáy"; }
    applyRatio();
    function idx() { return pf ? pf.getCurrentPageIndex() : 0; }
    function label() {
      var i = idx(), t = single || i === 0 || i >= N - 1 ? pad2(i + 1) : pad2(i + 1) + "–" + pad2(i + 2);
      num.textContent = t + " / " + pad2(N);
      var end = i >= N - 1 || (!single && i > 0 && i + 1 >= N - 1);
      $("#fb-prev", el).disabled = i === 0; $("#fb-next", el).disabled = end;
      depth(i);
      [].forEach.call(thumbs.children, function (b, k) { b.classList.toggle("is-on", k === i || (!single && i > 0 && i < N - 1 && k === i + 1)); });
    }
    // Chiều sâu cho sách: cong về gáy + nếp gáy khi mở 2 trang, chồng trang dày mỏng theo số trang đã lật, bóng đổ xuống nền
    function depth(i) {
      if (!fx) return;
      var spread = !single && i > 0 && i + 1 <= N - 1, gone = i, left = i === 0 ? 0 : (spread ? i : i), right = N - 1 - i - (spread ? 1 : 0), mx = Math.min(16, Math.max(4, pw * 0.035));
      fx.classList.toggle("spread", spread); fx.classList.toggle("alone", !spread); fx.classList.toggle("single", single);
      var l = fx.querySelector(".fb-stack.l"), r = fx.querySelector(".fb-stack.r");
      l.style.width = (left > 0 ? 1.5 + mx * left / N : 0) + "px"; r.style.width = (right > 0 ? 1.5 + mx * right / N : 0) + "px";
    }
    // Bìa và bìa sau nằm một mình nên dịch sách cho cân giữa khung
    function shift(next) {
      var i = idx(), x = 0;
      if (!single) { if (i === 0 && !next) x = -pw / 2; else if (i >= N - 1 && N % 2 === 0 && !next) x = pw / 2; }
      shiftEl.style.transform = "translateX(" + x + "px)";
    }
    function size() {
      var cols = single ? 1 : 2, aw = stage.clientWidth - 40, ah = stage.clientHeight - (single ? 30 : 64);
      pw = Math.round(Math.max(80, Math.min(ah * ratio, aw / cols)) * zoom);
      frame.style.width = pw * cols + "px"; frame.style.height = Math.round(pw / ratio) + "px";
    }
    function whoosh() {
      if (!soundOn) return;
      try {
        ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === "suspended") ac.resume();
        var len = Math.floor(ac.sampleRate * 0.4), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
        for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        var src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime;
        src.buffer = buf; f.type = "bandpass"; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(3200, t + 0.3); f.Q.value = 0.6;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.07); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
        src.connect(f); f.connect(g); g.connect(ac.destination); src.start(t); src.stop(t + 0.4);
      } catch (e) {}
    }
    function build() {
      if (pf) { startAt = idx(); try { pf.destroy(); } catch (e) {} pf = null; }
      shiftEl.innerHTML = ""; host = document.createElement("div"); host.className = "fb-host"; shiftEl.appendChild(host);
      fx = document.createElement("div"); fx.className = "fb-fx"; fx.innerHTML = '<i class="fb-floor"></i><i class="fb-stack l"></i><i class="fb-stack r"></i><i class="fb-curve l"></i><i class="fb-curve r"></i><i class="fb-crease"></i><div class="fb-bind"></div>'; shiftEl.appendChild(fx);
      size(); bindUI();
      var els_i = 0, els = pages.map(function (g) {
        var d = document.createElement("div"), m = MARGIN[bind], fr = 1 / (1 + m / WCM), pi = els_i, leftPage = !single && pi % 2 === 1, isCov = pi === 0 || pi === N - 1; d.className = "pf-page"; els_i++;
        // Khổ chừa gáy: ảnh thiết kế giữ nguyên tỉ lệ, phần chừa thêm nằm phía gáy. Gáy ốc: bìa là dải bản lề (da hoặc bồi) có rãnh gập + 3 ốc; trang trong có 3 lỗ đục. Gáy còng: 4 lỗ đục
        var side = m ? ";width:" + (fr * 100).toFixed(3) + "%" + (leftPage ? "" : ";margin-left:auto") : "", gut = "";
        if (m) {
          var cm1 = pw / (WCM + m), hinge = bind === "screw" && isCov, ys = bind === "ring" ? [0.14, 0.38, 0.62, 0.86] : bind === "screw" ? [0.14, 0.5, 0.86] : [], dd = Math.max(8, Math.min(20, (hinge ? 0.95 : 0.7) * cm1)).toFixed(1);
          var sd = leftPage ? "r" : "l", scr = ys.map(function (y) { return '<u class="' + (hinge ? "pf-sc" : "pf-hole") + '" style="top:' + (y * 100) + "%;width:" + dd + "px;height:" + dd + 'px"></u>'; }).join(""), wd = ((1 - fr) * 100).toFixed(3);
          if (hinge && sStyle === "leather") gut = '<i class="pf-gut ' + sd + '" style="width:' + wd + '%"><s class="pf-lth ' + sd + '">' + scr + "</s></i>"; // dải da là mảnh rời nằm đè lên tờ giấy, vẫn còn lề giấy bên cạnh
          else if (hinge) { var ec = edgeCols[pi] && edgeCols[pi][leftPage ? "r" : "l"]; gut = '<i class="pf-gut ' + sd + ' hinge board" style="width:' + wd + "%" + (ec ? ";background:" + ec : "") + '">' + scr + "</i>"; } // bìa bồi: gáy cùng tờ thiết kế, nối tiếp màu và hình ở mép bìa
          else gut = '<i class="pf-gut ' + sd + '" style="width:' + wd + '%">' + scr + "<b>" + m + " cm</b></i>";
        }
        if (g.missing) { d.classList.add("missing"); d.textContent = "Không tải được ảnh trang " + g.file; } else d.innerHTML = '<div class="pf-img" style="' + pageStyle(g) + side + '"></div>' + gut; // lib ghi đè style của trang nên ảnh nằm ở lớp con
        return d;
      });
      pf = new St.PageFlip(host, { width: 500, height: Math.round(500 / ratio), size: "stretch", minWidth: single ? 100000 : 50, maxWidth: 100000, minHeight: 50, maxHeight: 100000, usePortrait: single,
        autoSize: false, showCover: true, drawShadow: true, maxShadowOpacity: 0.55, flippingTime: 900, swipeDistance: 20, startPage: clamp(startAt, 0, N - 1), showPageCorners: true });
      host.style.minWidth = host.style.minHeight = "0"; host.style.width = host.style.height = "100%";
      pf.loadFromHTML(els);
      // Bìa trước/sau mặc định là bìa cứng; đổi sang mềm để lật cong như các trang trong
      var soft = function () { for (var i = 0; i < N; i++) pf.getPage(i).setDensity("soft"); };
      soft(); pf.on("changeOrientation", soft);
      pf.on("flip", function () { label(); shift(); });
      pf.on("changeState", function (e) {
        if (fx) fx.classList.toggle("flipping", e.data === "flipping" || e.data === "user_fold" || e.data === "fold_corner");
        if (e.data === "flipping") { whoosh(); shift(single ? false : idx() === 0 || idx() >= N - 1); }
        else if (e.data === "read") { shift(); label(); }
      });
      shiftEl.style.transition = "none"; shift(); label(); void shiftEl.offsetWidth; shiftEl.style.transition = "";
    }
    // Kiểu gáy sách: keo (gáy phẳng, cong về gáy), ốc (Chicago screw), còng (khoen còng), lò xo (xoắn nhỏ) — vẽ dọc đường gáy giữa sách
    function bindUI() {
      if (!fx) return; fx.dataset.bind = bind; fx.dataset.screw = sStyle;
      var ph = Math.round(pw / ratio), h = "", k, n, c = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
      var u = pw / (WCM + MARGIN[bind]); // px / cm
      if (bind === "coil") { var pitch = c(pw * 0.026, 7, 14), w = c(2 * 0.7 * u / 0.82, 10, 60); n = Math.max(12, Math.floor(ph / pitch)); for (k = 0; k < n; k++) h += '<i class="fb-coil" style="top:' + ((k + 0.5) * ph / n).toFixed(1) + "px;width:" + w.toFixed(1) + 'px"></i>'; }
      else if (bind === "ring") { var rw = c(2 * 1.5 * u + 8, 30, 120); h += '<i class="fb-rail" style="top:50%;height:100%"></i>'; [0.14, 0.38, 0.62, 0.86].forEach(function (y) { h += '<i class="fb-ring" style="top:' + (y * ph).toFixed(1) + "px;width:" + rw.toFixed(1) + "px;height:" + (rw * 0.78).toFixed(1) + 'px"></i>'; }); }
      else if (bind === "screw") { var d = c(1.1 * u, 10, 26); [0.12, 0.5, 0.88].forEach(function (y) { h += '<i class="fb-screw" style="top:' + (y * ph).toFixed(1) + "px;width:" + d.toFixed(1) + "px;height:" + d.toFixed(1) + 'px"></i>'; }); }
      fx.querySelector(".fb-bind").innerHTML = h;
    }
    $("#fb-s-leather", el).parentNode.addEventListener("click", function (e) { var b = e.target.closest(".vbtn"); if (!b) return; setOn(this, b); sStyle = b.dataset.v; build(); });
    $("#fb-b-glue", el).parentNode.addEventListener("click", function (e) { var b = e.target.closest(".vbtn"); if (!b) return; setOn(this, b); bind = b.dataset.v; applyRatio(); build(); });
    function relayout() { size(); bindUI(); if (pf) { pf.update(); shift(); } }
    function stopAuto() { clearInterval(auto); auto = 0; var b = $("#fb-auto", el); b.textContent = "▶ Tự lật"; b.classList.remove("is-on"); }
    function go(d) { if (!pf) return; if (d > 0) pf.flipNext(); else pf.flipPrev(); }
    $("#fb-prev", el).onclick = function () { go(-1); }; $("#fb-next", el).onclick = function () { go(1); };
    $("#fb-snd", el).onclick = function () { soundOn = !soundOn; this.textContent = soundOn ? "🔊 Âm thanh" : "🔇 Âm thanh"; this.classList.toggle("is-on", soundOn); if (soundOn) whoosh(); };
    $("#fb-auto", el).onclick = function () {
      if (auto) return stopAuto();
      this.textContent = "⏸ Dừng"; this.classList.add("is-on");
      auto = setInterval(function () { if (!pf) return; var i = idx(); if (i >= N - 1 || (!single && i > 0 && i + 1 >= N - 1)) { pf.flip(0); } else pf.flipNext(); }, 3200);
    };
    $("#fb-zoom", el).onclick = function () {
      zoom = zoom === 1 ? 1.9 : 1; this.textContent = zoom === 1 ? "🔍 Phóng to" : "🔍 Thu nhỏ"; this.classList.toggle("is-on", zoom !== 1); stage.classList.toggle("zoomed", zoom !== 1); relayout();
      if (zoom !== 1) { stage.scrollLeft = (stage.scrollWidth - stage.clientWidth) / 2; stage.scrollTop = 0; }
    };
    $("#fb-thumb", el).onclick = function () {
      thumbsOn = !thumbsOn; thumbs.hidden = !thumbsOn; this.classList.toggle("is-on", thumbsOn);
      if (thumbsOn && !thumbs.children.length) {
        thumbs.innerHTML = pages.map(function (g, i) { return '<button type="button" class="fb-th' + (g.missing ? " missing" : "") + '" style="aspect-ratio:' + dRatio + ";" + pageStyle(g) + '" aria-label="Trang ' + (i + 1) + '"><span>' + (i + 1) + "</span></button>"; }).join("");
        label();
      }
    };
    thumbs.addEventListener("click", function (e) { var b = e.target.closest(".fb-th"); if (b && pf) pf.flip([].indexOf.call(thumbs.children, b)); });
    $("#fb-full", el).onclick = function () {
      var dlg = el.closest(".modal-dialog"); if (!dlg) return;
      if (document.fullscreenElement) document.exitFullscreen(); else if (dlg.requestFullscreen) dlg.requestFullscreen().catch(function () {});
    };
    stage.addEventListener("pointerdown", stopAuto);
    var ro = new ResizeObserver(function () {
      if (dead) return;
      if (mq.matches !== single) { single = mq.matches; build(); } else relayout();
    });
    ro.observe(stage);
    build();
    return {
      onKey: function (e) { if (e.key === "ArrowLeft") { go(-1); e.preventDefault(); } else if (e.key === "ArrowRight") { go(1); e.preventDefault(); } },
      destroy: function () {
        dead = true; clearInterval(auto); ro.disconnect(); if (pf) { try { pf.destroy(); } catch (e) {} }
        if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen();
        if (ac) ac.close();
      }
    };
  }

  /* ============ 2. 3D PACKAGING (Three.js) ============ */
  var THREE_URLS = [
    ["https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js", "https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/controls/OrbitControls.js"],
    ["https://unpkg.com/three@0.147.0/build/three.min.js", "https://unpkg.com/three@0.147.0/examples/js/controls/OrbitControls.js"]
  ];
  var threePromise;
  function loadScript(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = function () { s.remove(); rej(new Error(src)); };
      document.head.appendChild(s);
    });
  }
  function loadThree() {
    if (window.THREE && THREE.OrbitControls) return Promise.resolve();
    if (threePromise) return threePromise;
    var chain = Promise.reject();
    THREE_URLS.forEach(function (pair) { chain = chain.catch(function () { return loadScript(pair[0]).then(function () { return loadScript(pair[1]); }); }); });
    threePromise = chain.catch(function (e) { threePromise = null; throw e; });
    return threePromise;
  }
  function loadTexture(url, renderer) {
    return new Promise(function (res) {
      var img = new Image(); img.crossOrigin = "anonymous";
      img.onload = function () {
        var w = img.naturalWidth || 1024, h = img.naturalHeight || 1024, k = Math.min(1, 2048 / Math.max(w, h));
        var c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(h * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        res(finish(c));
      };
      img.onerror = function () {
        var c = document.createElement("canvas"); c.width = 256; c.height = 256; var g = c.getContext("2d");
        g.fillStyle = "#555"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#ddd"; g.font = "20px sans-serif"; g.textAlign = "center"; g.fillText("Thiếu ảnh", 128, 130);
        res(finish(c));
      };
      img.src = url;
      function finish(c) {
        var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
        t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t;
      }
    });
  }

  function packaging3DViewer(el, p) {
    var m = p.model, dead = false, raf = 0, ro, renderer, scene, controls, cur = null, buildModel;
    var folds = m.shape === "box" && (m.boxType || (m.variants && m.variants.length));
    var isBox = m.shape === "box", SOFT = { value: 1 }, hand = { type: m.handleType || "cord", colors: {}, tex: null, upload: false }; // SOFT: độ mềm cạnh (1 = mềm, 0 = sắc nét); hand: loại quai, màu và texture (chỉ ruy băng) do người xem chọn
    var DIMS = m.shape === "box" ? [["Dài", 0], ["Rộng", 2], ["Cao", 1]] : [["Rộng", 0], ["Cao", 1], ["Hông", 2]]; // chỉ số trong model.size = [x, y, z]
    var BOX_LABELS = { "folding-eflute": "Hộp sóng E", "rigid-two-piece": "Âm dương", "magnetic-flip": "Nam châm", "sleeve-tray": "Có áo", "nested-set": "Hộp lồng", "tuck-end": "Nắp gài", "crash-lock-bottom": "Đáy khóa 4 cánh", "double-door-rigid": "Hộp 2 cánh" };
    var groupsDef = [{ items: [{ id: "td-auto", text: "⏸ Dừng xoay", on: true }, { id: "td-reset", text: "↺ Reset góc nhìn" }] },
      { label: "XEM MẶT", items: [{ text: "Trước", data: "front" }, { text: "Hông", data: "side" }, { text: "Sau", data: "back" }, { text: "Đáy", data: "bottom" }] }];
    if (m.variants && m.variants.length) groupsDef.push({ label: "QUY CÁCH", items: m.variants.map(function (v, i) { return { text: v.label || BOX_LABELS[v.boxType] || v.boxType, data: String(i), on: i === 0 }; }) });
    groupsDef.push({ label: "CẠNH", items: [{ text: "Mềm", data: "soft", on: true }, { text: "Sắc nét", data: "sharp" }] });
    groupsDef.push({ label: "ÁNH SÁNG", items: [{ text: "Studio dịu", data: "studio", on: true }, { text: "Đèn ấm nổi khối", data: "warm" }] });
    el.innerHTML = '<div class="vstage td-stage" id="td-stage"><div class="td-msg" id="td-msg">Đang tải khối 3D…</div></div><div class="vhint">KÉO ĐỂ XOAY · CUỘN / CHỤM ĐỂ ZOOM</div>' +
      (folds ? '<div class="td-unfold" id="td-unfold"><span class="td-ul">Đóng thành phẩm (0%)</span><input type="range" id="td-slider" min="0" max="100" step="1" value="0" aria-label="Mở khổ trải phẳng"><span class="td-ul">Khổ trải phẳng (100%)</span></div>' : "") +
      '<div class="td-size" id="td-size"><span class="td-ul">KÍCH THƯỚC (cm)</span>' + DIMS.map(function (d) { return '<label class="td-dim"><span>' + d[0] + '</span><input type="number" min="1" max="200" step="0.5" inputmode="decimal" data-i="' + d[1] + '" aria-label="' + d[0] + ' (cm)"></label>'; }).join("") +
      (isBox ? '<label class="td-dim"><span>Bìa (gsm)</span><input type="number" min="100" max="3000" step="50" inputmode="numeric" data-g="1" aria-label="Định lượng bìa (gsm)"></label><span class="td-ul" id="td-th"></span>' : "") +
      '<button type="button" class="vbtn" id="td-szreset">Về mặc định</button><span class="td-ul td-sheet" id="td-sheet"></span></div>' +
      (!isBox ? '<div class="td-size td-handle"><span class="td-ul">QUAI</span>' +
        '<div class="vgroup" id="td-htype"><button type="button" class="vbtn" data-v="cord">Quai dây</button><button type="button" class="vbtn" data-v="ribbon">Ruy băng</button></div>' +
        '<label class="td-dim"><span>Màu</span><input type="color" id="td-hcol" aria-label="Màu quai"></label>' +
        '<div class="vgroup" id="td-hmat" hidden><button type="button" class="vbtn is-on" data-v="plain">Trơn</button><button type="button" class="vbtn" data-v="cotton">Vân cotton</button><button type="button" class="vbtn" data-v="braid">Dây bện</button><button type="button" class="vbtn" data-v="upload">Tải ảnh…</button></div>' +
        '<input type="file" id="td-hfile" accept="image/*" hidden><button type="button" class="vbtn" id="td-hreset">Về mặc định</button></div>' : "") +
      bar(groupsDef);
    var stage = $("#td-stage", el), msg = $("#td-msg", el);

    loadThree().then(function () { if (!dead) return init(); }).catch(function (e) {
      if (!dead) msg.textContent = "Không tải được Three.js (kiểm tra mạng). Chi tiết: " + (e && e.message || "");
    });

    function init() {
      var size = m.size || [20, 20, 10], s = 3 / Math.max(size[0], size[1], size[2]), W = size[0] * s, H = size[1] * s, D = size[2] * s;
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.outputEncoding = THREE.sRGBEncoding; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      stage.appendChild(renderer.domElement);
      scene = new THREE.Scene();
      var camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
      var home = new THREE.Vector3(Math.max(W, D) * 1.6 + 2.2, H * 0.35 + 1, Math.max(W, D) * 2.2 + 4.5);
      if (folds) home.set(5.2, 4.2, 7.4);
      camera.position.copy(home);
      controls = new THREE.OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true; controls.dampingFactor = 0.08; controls.enablePan = false;
      controls.minDistance = 4; controls.maxDistance = 16; controls.maxPolarAngle = folds ? Math.PI * 0.58 : Math.PI; // túi: xoay được xuống tận mặt đáy
      controls.autoRotate = true; controls.autoRotateSpeed = 2.2; controls.target.set(0, folds ? 0.3 : 0.2, 0);

      var hemi = new THREE.HemisphereLight(0xffffff, 0x334433, 0.9), key = new THREE.DirectionalLight(0xffffff, 1.1), fill = new THREE.DirectionalLight(0xffffff, 0.4);
      key.position.set(3, 6, 4); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 5; key.shadow.bias = -0.0008; key.shadow.normalBias = 0.03;
      var sc = key.shadow.camera; sc.left = -5; sc.right = 5; sc.top = 5; sc.bottom = -5; sc.near = 1; sc.far = 20;
      fill.position.set(-4, 2, -3); scene.add(hemi, key, fill);
      var rim = new THREE.DirectionalLight(0xa3c882, 0); rim.position.set(2, 3, -5); scene.add(rim);
      var under = new THREE.DirectionalLight(0xffffff, 0.75); under.position.set(0, -6, 0); scene.add(under); // chỉ rọi mặt đáy
      function setLight(k) {
        if (k === "warm") { hemi.intensity = 0.28; hemi.color.set(0xffe2bd); key.color.set(0xffc27a); key.intensity = 1.9; key.position.set(-5, 3, 3.5); fill.intensity = 0.12; rim.intensity = 0.9; }
        else { hemi.intensity = 0.9; hemi.color.set(0xffffff); key.color.set(0xffffff); key.intensity = 1.1; key.position.set(3, 6, 4); fill.intensity = 0.4; rim.intensity = 0; }
      }
      var floorBase = 0, floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.45 }));
      floor.rotation.x = -Math.PI / 2; floor.position.y = -H / 2 - 0.002; floor.receiveShadow = true; scene.add(floor);

      var f = m.faces || {}, names = ["front", "back", "side", "top", "bottom"].filter(function (k) { return f[k]; });
      return Promise.all(names.map(function (k) { return loadTexture(f[k], renderer); })).then(function (ts) {
        if (dead) { ts.forEach(function (t) { t.dispose(); }); return; }
        var T = {}; names.forEach(function (k, i) { T[k] = ts[i]; });
        function disposeTree(o) {
          o.traverse(function (x) {
            if (x.geometry) x.geometry.dispose();
            if (x.material) (Array.isArray(x.material) ? x.material : [x.material]).forEach(function (mt) { if (mt.map) mt.map.dispose(); mt.dispose(); });
          });
        }
        buildModel = function (model) {
          if (cur) { scene.remove(cur.root); disposeTree(cur.root); cur = null; }
          var sz = model.size || [20, 20, 10], fold = model.shape === "box" && !!model.boxType;
          var sc2 = 3 / Math.max(sz[0], sz[1], sz[2]), w = sz[0] * sc2, h = sz[1] * sc2, d = sz[2] * sc2;
          floor.position.y = floorBase = -h / 2 - 0.002;
          var paper = new THREE.Color(model.color || "#dddddd");
          var mat = function (t) { return softMat(new THREE.MeshStandardMaterial({ map: t || null, color: t ? 0xffffff : paper, roughness: 0.62, metalness: 0.02, side: THREE.DoubleSide }), 0.05); };
          var g = new THREE.Group(), api = null;
          if (model.shape === "bag") buildBag(g, mat, T, w, h, d, model); else if (fold) { g.position.y = -h / 2; api = buildFold(g, model, T, sc2); } else buildBox(g, mat, T, w, h, d);
          g.traverse(function (o) { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
          scene.add(g); cur = { root: g, api: api };
          return cur;
        };
        var vi = 0, custom = {};
        function curModel() {
          var o = Object.assign({}, m.variants && m.variants.length ? Object.assign({}, m, m.variants[vi]) : m, custom[vi] || {});
          if (!isBox) { var ht = hand.type, hc = hand.colors[ht]; o.handleType = ht; o.handleColor = hc || (ht === "ribbon" ? m.ribbonColor || "#89B068" : m.handleColor || "#2E4A27"); o.handleTex = null; if (ht === "ribbon" && hand.tex) { o.handleTex = hand.tex; if (!hc && hand.upload) o.handleColor = "#ffffff"; } } // texture chỉ áp dụng cho ruy băng
          return o;
        }
        buildModel(curModel());
        msg.remove();
        function resize() { var w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); }
        resize(); ro = new ResizeObserver(resize); ro.observe(stage);
        (function loop() { if (dead) return; raf = requestAnimationFrame(loop); controls.update(); renderer.render(scene, camera); })();

        var auto = $("#td-auto", el);
        function setAuto(on) { controls.autoRotate = on; auto.textContent = on ? "⏸ Dừng xoay" : "▶ Tự xoay"; auto.classList.toggle("is-on", on); }
        auto.onclick = function () { setAuto(!controls.autoRotate); };
        function stopAuto() { if (controls.autoRotate) setAuto(false); }
        var VIEW = { front: [0, 1.45], side: [Math.PI / 2, 1.45], back: [Math.PI, 1.45], bottom: [0.35, 2.72] }, fly = 0;
        function flyTo(theta, phi, dist) {
          cancelAnimationFrame(fly); stopAuto();
          var a = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target)), t0 = performance.now();
          var dt = Math.atan2(Math.sin(theta - a.theta), Math.cos(theta - a.theta));
          (function go() {
            if (dead) return;
            var q = Math.min(1, (performance.now() - t0) / 800), e = 1 - Math.pow(1 - q, 3);
            camera.position.setFromSphericalCoords(a.radius + (dist - a.radius) * e, a.phi + (phi - a.phi) * e, a.theta + dt * e).add(controls.target);
            if (q < 1) fly = requestAnimationFrame(go);
          })();
        }
        $("#td-reset", el).onclick = function () { var h = new THREE.Spherical().setFromVector3(home.clone().sub(controls.target)); flyTo(h.theta, h.phi, h.radius); };
        var slider = $("#td-slider", el);
        function setSlider(v) { slider.value = v; slider.style.setProperty("--p", v + "%"); if (cur && cur.api) { cur.api.update(v / 100); floor.position.y = floorBase + cur.api.getLift(); } }
        if (slider) { slider.addEventListener("input", function () { stopAuto(); setSlider(+slider.value); }); setSlider(0); }
        var vgroups = el.querySelectorAll(".vbar .vgroup");
        if (m.variants && m.variants.length) vgroups[2].addEventListener("click", function (e) { var b = e.target.closest(".vbtn"); if (!b) return; setOn(this, b); vi = +b.dataset.v; buildModel(curModel()); if (slider) setSlider(0); fillSize(); });
        el.querySelectorAll(".vbar .vgroup")[1].addEventListener("click", function (e) { var b = e.target.closest(".vbtn"); if (b) flyTo(VIEW[b.dataset.v][0], VIEW[b.dataset.v][1], home.length()); });
        stage.addEventListener("pointerdown", function () { cancelAnimationFrame(fly); });
        $(".vbar .vgroup:last-child", el).addEventListener("click", function (e) { var b = e.target.closest(".vbtn"); if (!b) return; setOn(this, b); setLight(b.dataset.v); });

        var eg = el.querySelectorAll(".vbar .vgroup"); eg = eg[eg.length - 2];
        eg.addEventListener("click", function (e) { var b = e.target.closest(".vbtn"); if (!b) return; setOn(this, b); SOFT.value = b.dataset.v === "soft" ? 1 : 0; });

        /* ----- Kích thước tùy chỉnh (cm): dựng lại mô hình, giữ nguyên vị trí thanh trượt ----- */
        var szIn = [].slice.call(el.querySelectorAll("#td-size input")), sheetEl = $("#td-sheet", el), SINGLE = { "folding-eflute": 1, "tuck-end": 1, "magnetic-flip": 1, "crash-lock-bottom": 1, "double-door-rigid": 1 }, tmr = 0;
        function fillSize() {
          var cm0 = curModel(), sz = cm0.size || [20, 20, 10], gs = cm0.gsm || 1200;
          szIn.forEach(function (i) { if (document.activeElement !== i) i.value = i.dataset.g ? gs : +(+sz[+i.dataset.i]).toFixed(2); i.classList.remove("is-bad"); });
          if (isBox) $("#td-th", el).textContent = "≈ " + (gs / 600).toFixed(1) + " mm";
          var sh = cur && cur.api && cur.api.sheet;
          sheetEl.textContent = !folds ? "" : sh && SINGLE[curModel().boxType] ? "Khổ trải ≈ " + sh[0].toFixed(1) + " × " + sh[1].toFixed(1) + " cm" : "Gồm nhiều phần rời";
        }
        function applySize() {
          var sz = (curModel().size || [20, 20, 10]).slice(), gs = curModel().gsm || 1200, ok = true;
          szIn.forEach(function (i) {
            var v = parseFloat(i.value), g = !!i.dataset.g, good = isFinite(v) && (g ? v >= 100 && v <= 3000 : v >= 1 && v <= 200);
            if (good) { if (g) gs = v; else sz[+i.dataset.i] = v; i.classList.remove("is-bad"); } else { ok = false; i.classList.add("is-bad"); }
          });
          if (!ok) return;
          custom[vi] = isBox ? { size: sz, gsm: gs } : { size: sz }; buildModel(curModel()); if (slider) setSlider(+slider.value); fillSize();
        }
        szIn.forEach(function (i) { i.addEventListener("input", function () { clearTimeout(tmr); tmr = setTimeout(applySize, 200); }); i.addEventListener("blur", function () { clearTimeout(tmr); applySize(); fillSize(); }); });
        $("#td-szreset", el).onclick = function () { delete custom[vi]; buildModel(curModel()); if (slider) setSlider(+slider.value); fillSize(); };
        fillSize();

        /* ----- Quai túi: chọn màu, vân cotton / dây bện hoặc tải ảnh texture (chỉ giữ trong phiên xem) ----- */
        if (!isBox) {
          var hcol = $("#td-hcol", el), hfile = $("#td-hfile", el), hmat = $("#td-hmat", el), htype = $("#td-htype", el), type0 = m.handleType || "cord";
          function syncHandle() {
            [].forEach.call(htype.querySelectorAll(".vbtn"), function (b) { b.classList.toggle("is-on", b.dataset.v === hand.type); });
            hcol.value = curModel().handleColor === "#ffffff" && !hand.colors[hand.type] ? "#ffffff" : curModel().handleColor; hmat.hidden = hand.type !== "ribbon"; // chỉ ruy băng có phần texture
          }
          hcol.addEventListener("input", function () { hand.colors[hand.type] = hcol.value; buildModel(curModel()); });
          htype.addEventListener("click", function (e) { var b = e.target.closest(".vbtn"); if (!b || b.dataset.v === hand.type) return; hand.type = b.dataset.v; syncHandle(); buildModel(curModel()); });
          hmat.addEventListener("click", function (e) {
            var b = e.target.closest(".vbtn"); if (!b) return;
            if (b.dataset.v === "upload") { hfile.click(); return; }
            setOn(this, b); hand.tex = b.dataset.v === "plain" ? null : makeHandleTex(b.dataset.v); hand.upload = false; syncHandle(); buildModel(curModel());
          });
          hfile.addEventListener("change", function () {
            var f = hfile.files && hfile.files[0]; if (!f) return;
            var url = URL.createObjectURL(f), img = new Image();
            img.onload = function () { if (dead) return; hand.tex = new THREE.Texture(img); hand.tex.encoding = THREE.sRGBEncoding; hand.tex.needsUpdate = true; hand.upload = true; setOn(hmat, hmat.querySelector('[data-v="upload"]')); syncHandle(); buildModel(curModel()); };
            img.onerror = function () { URL.revokeObjectURL(url); }; img.src = url; hfile.value = "";
          });
          $("#td-hreset", el).onclick = function () { hand.colors = {}; hand.tex = null; hand.upload = false; hand.type = type0; setOn(hmat, hmat.querySelector('[data-v="plain"]')); syncHandle(); buildModel(curModel()); };
          syncHandle();
        }
      });
    }


    /* ----- Làm mềm cạnh: tối nhẹ và mờ dần về phía mép tấm để cạnh giấy bớt sắc, như bo góc ----- */
    function softMat(mt, r) {
      mt.onBeforeCompile = function (sh) {
        sh.uniforms.uSoft = SOFT; sh.uniforms.uR = { value: r };
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 aSize;\nvarying vec2 vRU;\nvarying vec2 vSz;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvRU = uv; vSz = aSize;");
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vRU;\nvarying vec2 vSz;\nuniform float uSoft;\nuniform float uR;")
          .replace("#include <color_fragment>", "#include <color_fragment>\n{ vec2 q = min(vRU, 1.0 - vRU) * vSz; float e = min(q.x, q.y); diffuseColor.rgb *= mix(1.0 - 0.30 * uSoft, 1.0, smoothstep(0.0, uR, e)); diffuseColor.rgb += 0.09 * uSoft * (1.0 - smoothstep(0.0, uR * 0.3, e)); }");
      };
      mt.customProgramCacheKey = function () { return "soft"; };
      return mt;
    }
    function sized(geo, a, b) { var n = geo.attributes.position.count, arr = new Float32Array(n * 2); for (var i = 0; i < n; i++) { arr[i * 2] = a; arr[i * 2 + 1] = b; } geo.setAttribute("aSize", new THREE.BufferAttribute(arr, 2)); return geo; }
    function sizedBox(geo, W, H, D) {
      var dims = [[D, H], [D, H], [W, D], [W, D], [W, H], [W, H]], arr = new Float32Array(geo.attributes.position.count * 2);
      for (var i = 0; i < arr.length / 2; i++) { var d = dims[Math.floor(i / 4)]; arr[i * 2] = d[0]; arr[i * 2 + 1] = d[1]; }
      geo.setAttribute("aSize", new THREE.BufferAttribute(arr, 2)); return geo;
    }
    /* ----- Texture quai: vân cotton / dây bện vẽ bằng canvas, hoặc ảnh người dùng tải lên ----- */
    function makeHandleTex(kind) {
      var c = document.createElement("canvas"); c.width = c.height = 128; var x = c.getContext("2d"), i;
      x.fillStyle = "#e9e9e9"; x.fillRect(0, 0, 128, 128);
      if (kind === "cotton") {
        for (i = 0; i < 128; i += 3) { x.fillStyle = "rgba(0,0,0,.08)"; x.fillRect(i, 0, 1, 128); x.fillRect(0, i, 128, 1); }
        for (i = 0; i < 2600; i++) { x.fillStyle = "rgba(0,0,0," + (Math.random() * 0.16).toFixed(3) + ")"; x.fillRect(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 2, 1); }
        for (i = 0; i < 900; i++) { x.fillStyle = "rgba(255,255,255," + (Math.random() * 0.4).toFixed(3) + ")"; x.fillRect(Math.random() * 128, Math.random() * 128, 1, 1 + Math.random() * 2); }
      } else {
        for (i = -128; i < 256; i += 16) {
          [[0, "rgba(0,0,0,.30)", 5], [3, "rgba(255,255,255,.35)", 2]].forEach(function (l) { x.strokeStyle = l[1]; x.lineWidth = l[2]; x.beginPath(); x.moveTo(i + l[0], 0); x.lineTo(i + l[0] + 64, 128); x.stroke(); });
        }
      }
      var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
    }
    function handleTexture(model, rx, ry) {
      if (!model.handleTex) return null;
      var t = model.handleTex.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; t.needsUpdate = true; return t;
    }
    // Đường cong quai mềm: rũ thấp, ngả ra ngoài mặt túi và hơi lệch, không dựng thành vòng cung cứng
    function handlePts(sg, z0, a, y0, H) {
      var pts = [], N = 16, rise = H * 0.30, lean = 0.34;
      for (var i = 0; i <= N; i++) {
        var t = i / N, sn = Math.sin(Math.PI * t);
        pts.push(new THREE.Vector3(-a + 2 * a * t + 0.05 * Math.sin(2 * Math.PI * t), y0 + rise * Math.pow(sn, 0.75), z0 + sg * (lean * Math.pow(sn, 1.1) + 0.03 * Math.sin(3 * Math.PI * t))));
      }
      return pts;
    }

    var ease = function (x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
    var seg = function (u, a, b) { return ease((u - a) / (b - a)); };

    /* ===== HỘP GẤP: mỗi mặt là 1 tấm mỏng treo trên bản lề (THREE.Group) đặt đúng đường cấn.
       Thanh trượt u (0..1) quay từng bản lề trong "cửa sổ" riêng của nó nên các mặt mở lần lượt, không xuyên nhau. ===== */
    function buildFold(root, model, T, s) {
      var sz = model.size, W = sz[0] * s, H = sz[1] * s, D = sz[2] * s, type = model.boxType, PI = Math.PI, P2 = PI / 2;
      var gsm = model.gsm || 1200, thCm = gsm / 6000; // bìa carton 1200gsm ≈ 2 mm (tỉ trọng ≈ 0.6 g/cm³)
      var th = Math.max(0.012, thCm * s), V = THREE.Vector3, AX = new V(1, 0, 0), AZ = new V(0, 0, 1);
      var edgeC = model.edge || ({ "folding-eflute": "#B8946A", "tuck-end": "#E8E2D2" }[type] || "#8d8a80");
      var rotMap = { back: PI, right: P2, left: -P2 };
      var lin = function (hex) { return new THREE.Color(hex).convertSRGBToLinear(); }; // renderer xuất sRGB nên đổi màu hex sang tuyến tính cho đúng tông
      var SR = Math.max(0.07, th * 2.4), mInner = softMat(new THREE.MeshStandardMaterial({ color: lin(model.inner || "#EDE5D2"), roughness: 0.85 }), SR);
      var cc = document.createElement("canvas"); cc.width = 4; cc.height = 64; var cx = cc.getContext("2d"), cg = cx.createLinearGradient(0, 0, 0, 64);
      cg.addColorStop(0, "rgba(0,0,0,0)"); cg.addColorStop(0.38, "rgba(0,0,0,.10)"); cg.addColorStop(0.5, "rgba(0,0,0,.62)"); cg.addColorStop(0.62, "rgba(255,255,255,.16)"); cg.addColorStop(1, "rgba(255,255,255,0)");
      cx.fillStyle = cg; cx.fillRect(0, 0, 4, 64);
      var creaseTex = new THREE.CanvasTexture(cc); creaseTex.encoding = THREE.sRGBEncoding;
      var mEdge = new THREE.MeshStandardMaterial({ color: lin(edgeC), roughness: 0.9 });
      var mAccent = new THREE.MeshStandardMaterial({ color: lin("#89B068"), roughness: 0.55 });
      var hs = [];
      function outerMat(name, tag, rot) {
        if (tag === "accent") return mAccent;
        var key = name === "left" || name === "right" ? "side" : name === "lid" ? "top" : name, t = T[key];
        if (t) { var c = t.clone(); c.center.set(0.5, 0.5); c.rotation = rot !== undefined ? rot : (rotMap[name] || 0); c.needsUpdate = true; return softMat(new THREE.MeshStandardMaterial({ map: c, roughness: 0.62, metalness: 0.02 }), SR); }
        return softMat(new THREE.MeshStandardMaterial({ color: lin(model.color || "#dddddd"), roughness: 0.6, metalness: 0.02 }), SR);
      }
      // Quy ước: mặt in (ngoài) là mặt -y của tấm; tấm nằm dưới mặt phẳng bản lề (khổ trải), gập lên thành hộp
      function panel(g, w, d, cx, cz, name, tag, rot) {
        var mesh = new THREE.Mesh(sized(new THREE.BoxGeometry(w, th, d), w, d), [mEdge, mEdge, mInner, outerMat(name, tag, rot), mEdge, mEdge]);
        mesh.position.set(cx, -th / 2, cz); g.add(mesh);
        if (g.userData.axis && g.userData.fold && !g.userData.cm) addCrease(g, g.userData.axis === AX ? w : d);
        return mesh;
      }
      // Vệt nếp gấp dọc đường cấn (cả mặt trong lẫn mặt ngoài), hiện rõ khi khổ trải phẳng và mờ dần khi gập
      function addCrease(g, len) {
        var cw = Math.max(th * 4.5, 0.09), isX = g.userData.axis === AX;
        var cm = new THREE.MeshBasicMaterial({ map: creaseTex, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
        [0.004, -th - 0.004].forEach(function (y) {
          var mm = new THREE.Mesh(new THREE.PlaneGeometry(len, cw), cm); mm.rotation.order = "YXZ"; mm.rotation.set(-P2, isX ? 0 : P2, 0); mm.position.y = y; g.add(mm);
        });
        g.userData.cm = cm;
      }
      function hinge(parent, x, z, axis, fold, a, b) {
        var g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g); g.userData = { axis: axis, fold: fold, a: a, b: b }; hs.push(g); return g;
      }
      function tray(parent, w, d, hh, win, tag) {
        panel(parent, w, d, 0, 0, "bottom", tag);
        var f = hinge(parent, 0, d / 2, AX, -P2, win[0], win[1]); panel(f, w, hh, 0, hh / 2, "front", tag);
        var bk = hinge(parent, 0, -d / 2, AX, P2, win[0], win[1]); panel(bk, w, hh, 0, -hh / 2, "back", tag);
        var r = hinge(parent, w / 2, 0, AZ, P2, win[0], win[1]); panel(r, hh, d, hh / 2, 0, "right", tag);
        var l = hinge(parent, -w / 2, 0, AZ, -P2, win[0], win[1]); panel(l, hh, d, -hh / 2, 0, "left", tag);
        return { f: f, bk: bk, r: r, l: l };
      }
      var flipG = new THREE.Group(), rig = new THREE.Group(), P0 = new THREE.Group(), motion = function () {};
      root.add(flipG); flipG.add(rig); rig.add(P0);

      if (type === "folding-eflute" || type === "tuck-end") {
        var tuck = type === "tuck-end", Dl = D + (tuck ? -2 : 2) * th, tgL = (tuck ? 0.3 : 0.4) * H;
        var t1 = tray(P0, W, D, H, [0.38, 0.72]);
        var lid = hinge(t1.bk, 0, -H, AX, P2, 0.14, 0.38); panel(lid, W, Dl, 0, -Dl / 2, "lid");
        var tg = hinge(lid, 0, -Dl, AX, P2, 0, 0.14); panel(tg, W * (tuck ? 0.8 : 1), tgL, 0, -tgL / 2, "tongue");
      } else if (type === "rigid-two-piece") {
        var Hb = 0.62 * H, Hl = 0.46 * H, gp = th * 0.5 + 0.01, Wl = W + 2 * (th + gp), Dl2 = D + 2 * (th + gp), PL = new THREE.Group();
        rig.add(PL); tray(P0, W, D, Hb, [0.62, 0.86]); tray(PL, Wl, Dl2, Hl, [0.62, 0.86]);
        var yL = Hb + Math.sqrt(Math.pow(Dl2 / 2 + th, 2) + Hl * Hl) + 0.06, sx = (W + 2 * Hb) / 2 + (Wl + 2 * Hl) / 2 + 0.3;
        motion = function (u) {
          var y1 = H + (yL - H) * seg(u, 0, 0.15);
          PL.position.set(sx / 2 * seg(u, 0.36, 0.5), y1 * (1 - seg(u, 0.5, 0.6)), 0);
          PL.rotation.x = PI * (1 - seg(u, 0.15, 0.36)); P0.position.x = -sx / 2 * seg(u, 0.36, 0.5);
        };
      } else if (type === "magnetic-flip") {
        var t3 = tray(P0, W, D, H, [0.42, 0.78]), Dl3 = D + 2 * th, lipL = 0.2 * H, tgL3 = 0.3 * H;
        var lid3 = hinge(t3.bk, 0, -H, AX, P2, 0.16, 0.42); panel(lid3, W, Dl3, 0, -Dl3 / 2, "lid");
        var lip = hinge(lid3, 0, -Dl3, AX, P2, 0, 0.16); panel(lip, W, lipL, 0, -lipL / 2, "lip");
        var tgh = hinge(lip, 0, -lipL, AX, 0, 0, 1); panel(tgh, W * 0.3, tgL3, 0, -tgL3 / 2, "tongue", "accent"); // lưỡi gà
      } else if (type === "sleeve-tray") {
        var gS = th * 0.5 + 0.01, Ht = H - gS - th, Ls = W * 0.5, Dt = D + 2 * (th + gS), Hsl = Ht + th + 2 * gS, PS = new THREE.Group();
        rig.add(PS); tray(P0, W, D, Ht, [0.74, 0.9]); panel(PS, Ls, Dt, 0, 0, "bottom");
        var fs = hinge(PS, 0, Dt / 2, AX, -P2, 0.54, 0.66); panel(fs, Ls, Hsl, 0, Hsl / 2, "front");
        var tsH = hinge(fs, 0, Hsl, AX, -P2, 0.42, 0.54); panel(tsH, Ls, Dt, 0, Dt / 2, "top");
        var bsH = hinge(tsH, 0, Dt, AX, -P2, 0.3, 0.42); panel(bsH, Ls, Hsl, 0, Hsl / 2, "back");
        var x1 = W / 2 + Ls / 2 + th * 3 + 0.12, x2 = W / 2 + Ht + Ls / 2 + 0.3;
        motion = function (u) { PS.position.set(x1 * seg(u, 0, 0.3) + (x2 - x1) * seg(u, 0.66, 0.74), -th - gS, 0); };
      } else if (type === "nested-set") {
        var Wc = W * 0.44, Dc = D * 0.8, Hc = H * 0.55, tm = tray(P0, W, D, H, [0.66, 0.88]), Dn = D + 2 * th;
        var lidn = hinge(tm.bk, 0, -H, AX, P2, 0, 0.18); panel(lidn, W, Dn, 0, -Dn / 2, "lid");
        var kids = [-1, 1].map(function (sg) { var k = new THREE.Group(); rig.add(k); tray(k, Wc, Dc, Hc, [0.46, 0.58], "accent"); k.userData.sg = sg; return k; });
        var yH = H + 0.25, zf = D / 2 + H + 0.3 + (Dc + 2 * Hc) / 2, xf = (Wc + 2 * Hc) / 2 + 0.15;
        motion = function (u) {
          var rise = seg(u, 0.18, 0.32), mv = seg(u, 0.32, 0.46), dn = seg(u, 0.58, 0.66);
          kids.forEach(function (k) { var sg = k.userData.sg; k.position.set(sg * (W * 0.25 + (xf - W * 0.25) * mv), (th + (yH - th) * rise) * (1 - dn), zf * mv); });
        };
      } else if (type === "crash-lock-bottom") {
        // Ống 4 vách nối nhau (vách trước đứng lên từ khổ trải), 4 cánh đáy khóa chồng nhau, nắp trên có lưỡi gài.
        // Thứ tự mở: lưỡi gài → nắp → 2 cánh đáy trên (trước/sau) → 2 cánh đáy dưới (hông) → vách → dựng xuống phẳng
        var lfB = D * 0.48, lfS = W * 0.47, Dtp = D - 2 * th, tgT = 0.22 * H;
        var pc = hinge(P0, 0, D / 2, AX, -P2, 0.74, 0.9); panel(pc, W, H, 0, H / 2, "front", null, 0);
        var rw = hinge(pc, W / 2, 0, AZ, P2, 0.62, 0.74); panel(rw, D, H, D / 2, H / 2, "right", null, 0);
        var bw = hinge(rw, D, 0, AZ, P2, 0.5, 0.62); panel(bw, W, H, W / 2, H / 2, "back", null, 0);
        var lw = hinge(bw, W, 0, AZ, P2, 0.38, 0.5); panel(lw, D, H, D / 2, H / 2, "left", null, 0);
        var fl1 = hinge(pc, 0, th * 1.2, AX, P2, 0.2, 0.32); panel(fl1, W - 2 * th, lfB, 0, -lfB / 2, "flap", null);
        var fl2 = hinge(bw, W / 2, th * 1.2, AX, P2, 0.2, 0.32); panel(fl2, W - 2 * th, lfB, 0, -lfB / 2, "flap", null);
        var fl3 = hinge(rw, D / 2, 0, AX, P2, 0.32, 0.44); panel(fl3, D - 2 * th, lfS, 0, -lfS / 2, "flap", null);
        var fl4 = hinge(lw, D / 2, 0, AX, P2, 0.32, 0.44); panel(fl4, D - 2 * th, lfS, 0, -lfS / 2, "flap", null);
        var lidc = hinge(bw, W / 2, H, AX, -P2, 0.07, 0.2); panel(lidc, W, Dtp, 0, Dtp / 2, "lid", null, 0);
        var tgc = hinge(lidc, 0, Dtp, AX, -P2, 0, 0.07); panel(tgc, W * 0.8, tgT, 0, tgT / 2, "tongue", null);
      } else if (type === "double-door-rigid") {
        var t5 = tray(P0, W, D, H, [0.3, 0.64]), Wd = W / 2 - th * 0.6;
        var dl = hinge(t5.l, -H, 0, AZ, -P2, 0, 0.22); panel(dl, Wd, D, -Wd / 2, 0, "doorL");
        var dr = hinge(t5.r, H, 0, AZ, P2, 0, 0.22); panel(dr, Wd, D, Wd / 2, 0, "doorR");
      }

      function applyHinges(u) {
        hs.forEach(function (g) {
          var d = g.userData, ang = d.fold * (1 - seg(u, d.a, d.b));
          g.quaternion.setFromAxisAngle(d.axis, ang);
          if (d.cm) d.cm.opacity = 0.95 * Math.pow(Math.max(0, 1 - Math.abs(ang) / (P2 * 0.85)), 1.3);
        });
      }
      // Đo khổ trải để căn giữa, thu vừa khung và chọn trục lật mặt in lên trên
      applyHinges(1); motion(1); root.updateMatrixWorld(true);
      var bb = new THREE.Box3().setFromObject(rig), c = bb.getCenter(new V()), bs = bb.getSize(new V());
      var fit = Math.min(1, 4.6 / Math.max(bs.x, bs.z)), aboutX = bs.x >= bs.z, R = (aboutX ? bs.z : bs.x) / 2;
      // Giữ phần cao nhất của khổ gấp (nắp bật lên, vách dựng) luôn nằm trong khung nhìn: vượt ngưỡng thì thu nhỏ mượt theo chiều cao
      var baseY = root.position.y, topLim = 1.55 - baseY, liftMax = Math.max(0, -baseY - 0.9) * 1.6, lift = 0; // hộp cao: nâng dần khổ trải (và sàn) để không tụt khỏi đáy khung
      function clampTop() {
        rig.scale.setScalar(1); rig.position.set(0, 0, 0); flipG.rotation.set(0, 0, 0); flipG.position.set(0, 0, 0);
        root.updateMatrixWorld(true);
        var top = new THREE.Box3().setFromObject(rig).max.y - root.position.y;
        return top > topLim ? topLim / top : 1;
      }
      function update(u) {
        applyHinges(u); motion(u);
        var cl = clampTop();
        lift = liftMax * seg(u, 0.45, 0.9); root.position.y = baseY + lift;
        var k = seg(u, 0.45, 0.9), fs2 = (1 + (fit - 1) * k) * cl, fl = seg(u, 0.9, 1), phi = PI * fl;
        rig.scale.setScalar(fs2); rig.position.set(-c.x * fs2 * k, 0, -c.z * fs2 * k);
        if (aboutX) flipG.rotation.set(phi, 0, 0); else flipG.rotation.set(0, 0, phi);
        flipG.position.y = R * fit * Math.sin(phi) + th * fs2 * fl;
      }
      update(0);
      return { update: update, getLift: function () { return lift; }, sheet: [bs.x / s, bs.z / s] };
    }

    function ribbonGeo(curve, width, n) {
      var pos = [], uv = [], idx = [], V = THREE.Vector3;
      for (var i = 0; i <= n; i++) {
        var t = i / n, p = curve.getPointAt(t), T = curve.getTangentAt(t).normalize();
        var nrm = new V(-T.y, T.x, 0).normalize(), psi = 0.35 * Math.sin(Math.PI * t);
        var w = nrm.multiplyScalar(Math.cos(psi)).add(new V(0, 0, Math.sin(psi))); w.sub(T.clone().multiplyScalar(w.dot(T))).normalize();
        pos.push(p.x + w.x * width / 2, p.y + w.y * width / 2, p.z + w.z * width / 2, p.x - w.x * width / 2, p.y - w.y * width / 2, p.z - w.z * width / 2);
        uv.push(0, t, 1, t);
        if (i < n) { var k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
      }
      var geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
      return geo;
    }
    // Quai ruy băng: dải dẹt rộng 2 cm (đúng tỉ lệ), luồn qua 2 khe ngang trên miệng túi, uốn mượt bằng CatmullRomCurve3
    function buildRibbon(g, W, H, D, model) {
      var s = W / model.size[0], rw = 2 * s, a = W * 0.22, y0 = H / 2 - H * 0.07, V = THREE.Vector3, col = new THREE.Color(model.handleColor || "#2E4A27").convertSRGBToLinear();
      var rm = new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.55, metalness: 0, side: THREE.DoubleSide }), rmap = handleTexture(model, 2, 10);
      if (rmap) rm.map = rmap;
      if ("sheen" in rm) { rm.sheen = 1; rm.sheenRoughness = 0.35; rm.sheenColor = col.clone().lerp(new THREE.Color(0xffffff), 0.55); } // ánh satin nếu hỗ trợ
      var slitM = new THREE.MeshBasicMaterial({ color: 0x0c0e0b });
      [1, -1].forEach(function (sg) {
        var z = sg * D / 2, tail = H * 0.08;
        var arc = handlePts(sg, z, a, y0, H), curve = new THREE.CatmullRomCurve3([new V(-a, y0 - tail, z - sg * 0.1)].concat(arc, [new V(a, y0 - tail, z - sg * 0.1)]), false, "centripetal");
        g.add(new THREE.Mesh(ribbonGeo(curve, rw, 72), rm));
        [-a, a].forEach(function (x) {
          var sl = new THREE.Mesh(new THREE.PlaneGeometry(rw * 1.25, Math.max(0.012, 0.25 * s)), slitM);
          sl.position.set(x, y0, z + sg * 0.004); if (sg < 0) sl.rotation.y = Math.PI; g.add(sl);
        });
      });
    }

    // Đáy túi chưa có ảnh: vẽ nếp gấp và mép dán như túi giấy thật
    function foldedBottom(W, D, color) {
      var c = document.createElement("canvas"), k = 1024 / W; c.width = 1024; c.height = Math.round(D * k);
      var x = c.getContext("2d"), w = c.width, h = c.height, i = h / 2;
      x.fillStyle = color || "#dddddd"; x.fillRect(0, 0, w, h);
      x.fillStyle = "rgba(0,0,0,.07)"; x.beginPath(); x.moveTo(0, 0); x.lineTo(i, i); x.lineTo(0, h); x.moveTo(w, 0); x.lineTo(w - i, i); x.lineTo(w, h); x.fill();
      x.fillStyle = "rgba(255,255,255,.14)"; x.fillRect(i * 0.55, h * 0.40, w - i * 1.1, h * 0.6);
      x.strokeStyle = "rgba(0,0,0,.28)"; x.lineWidth = 3;
      x.beginPath(); x.moveTo(0, 0); x.lineTo(i, i); x.lineTo(0, h); x.moveTo(w, 0); x.lineTo(w - i, i); x.lineTo(w, h); x.moveTo(i * 0.4, h * 0.40); x.lineTo(w - i * 0.4, h * 0.40); x.stroke();
      var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t;
    }
    function buildBox(g, mat, T, W, H, D) {
      var side = mat(T.side), mats = [side, side, mat(T.top), mat(T.bottom), mat(T.front), mat(T.back)];
      g.add(new THREE.Mesh(sizedBox(new THREE.BoxGeometry(W, H, D), W, H, D), mats));
    }
    function buildBag(g, mat, T, W, H, D, model) {
      var front = new THREE.Mesh(sized(new THREE.PlaneGeometry(W, H), W, H), mat(T.front)); front.position.z = D / 2; g.add(front);
      var back = new THREE.Mesh(sized(new THREE.PlaneGeometry(W, H), W, H), mat(T.back || T.front)); back.position.z = -D / 2; back.rotation.y = Math.PI; g.add(back);
      [-1, 1].forEach(function (sg) {
        var geo = sized(new THREE.PlaneGeometry(D, H, 2, 1), D, H), pos = geo.attributes.position;
        for (var i = 0; i < pos.count; i++) if (Math.abs(pos.getX(i)) < 1e-6) pos.setZ(i, -D * 0.16); // nếp gấp hông túi
        geo.computeVertexNormals();
        var mt = mat(T.side); mt.flatShading = true;
        var s = new THREE.Mesh(geo, mt); s.position.x = sg * W / 2; s.rotation.y = sg * Math.PI / 2; g.add(s);
      });
      var bottom = new THREE.Mesh(sized(new THREE.PlaneGeometry(W, D), W, D), mat(T.bottom || foldedBottom(W, D, model.color))); bottom.rotation.x = Math.PI / 2; bottom.position.y = -H / 2 + 0.003; g.add(bottom);
      if (model.handleType === "ribbon") { buildRibbon(g, W, H, D, model); return; }
      // Quai dây thường: dây luồn qua lỗ mắt cáo (khoen kim loại) đóng ở mặt trước và mặt sau, nút thắt nằm bên trong túi
      var hm = new THREE.MeshStandardMaterial({ color: model.handleColor || "#2E4A27", roughness: 0.96, metalness: 0 });
      var metal = new THREE.MeshStandardMaterial({ color: model.eyeletColor || "#cfc7b0", roughness: 0.38, metalness: 0.6, side: THREE.DoubleSide }), holeM = new THREE.MeshBasicMaterial({ color: 0x070908, side: THREE.DoubleSide });
      [1, -1].forEach(function (sg) {
        var zf = sg * D / 2, y0 = H / 2 - H * 0.07, a = W * 0.22;
        var arc = handlePts(sg, zf, a, y0, H), tail = 0.12;
        var curve = new THREE.CatmullRomCurve3([new THREE.Vector3(-a, y0 - 0.02, zf - sg * tail)].concat(arc, [new THREE.Vector3(a, y0 - 0.02, zf - sg * tail)]), false, "centripetal");
        g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 90, 0.019, 10, false), hm));
        [-a, a].forEach(function (x) {
          var hole = new THREE.Mesh(new THREE.CircleGeometry(0.027, 24), holeM); hole.position.set(x, y0, zf + sg * 0.004);
          var flange = new THREE.Mesh(new THREE.RingGeometry(0.029, 0.056, 28), metal); flange.position.set(x, y0, zf + sg * 0.006);
          var ring = new THREE.Mesh(new THREE.TorusGeometry(0.031, 0.009, 10, 28), metal); ring.position.set(x, y0, zf + sg * 0.008);
          if (sg < 0) { hole.rotation.y = flange.rotation.y = Math.PI; }
          g.add(hole, flange, ring);
        });
      });
    }

    return {
      destroy: function () {
        dead = true; cancelAnimationFrame(raf); if (ro) ro.disconnect();
        if (controls) controls.dispose();
        if (scene) scene.traverse(function (o) {
          if (o.geometry) o.geometry.dispose();
          if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (mt) { if (mt.map) mt.map.dispose(); mt.dispose(); });
        });
        if (renderer) { renderer.dispose(); if (renderer.forceContextLoss) renderer.forceContextLoss(); if (renderer.domElement.parentNode) renderer.domElement.remove(); }
        scene = renderer = controls = null;
      }
    };
  }

  /* ============ 3. FLAT INTERACTIVE ============ */
  /* Mặt vải: một lưới lò xo tính trên CPU (z = độ lún), WebGL2 dùng lưới đó để kéo giãn ảnh và đổ sáng.
     Máy không có WebGL2 hoặc mở bằng file:// thì tự dùng ảnh thường, vẫn nghiêng theo chuột. */
  function clothSurface(art, img) {
    var cv = document.createElement("canvas"), gl = cv.getContext("webgl2", { premultipliedAlpha: true, alpha: true });
    if (!gl) return null;
    var VS = "#version 300 es\nin vec2 p;out vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}";
    var FS = "#version 300 es\nprecision highp float;in vec2 uv;out vec4 o;uniform sampler2D img,hf;uniform vec2 asp;uniform float finish,lit,gx;" +
      "float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}" +
      "float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}" +
      "void main(){vec2 e=min(uv,1.-uv)*asp;float m=smoothstep(0.,.07,min(e.x,e.y));vec2 d=texture(hf,uv).yz;" +
      "vec4 c=texture(img,clamp(uv+d*.030*m/asp,0.,1.));vec3 n=normalize(vec3(-d*.55,1.)),l=normalize(vec3(-.45,.6,.8));" +
      "float s=clamp(dot(n,l)/l.z,.35,1.7);vec3 k=c.rgb;" +
      "if(finish<.5)k=mix(k,vec3(dot(k,vec3(.3,.59,.11))),.05)*mix(1.,s,.8);" +
      "else if(finish<1.5){k*=mix(1.,s,.9);float b=uv.x+(uv.y-.5)*.35+n.x*.9-gx;k+=c.a*(.30*exp(-b*b*90.)+.55*pow(max(dot(n,normalize(l+vec3(0,0,1))),0.),70.)*step(.02,length(d)));}" +
      "else{float g=ns(uv*asp*vec2(260.,40.))*.5+ns(uv*asp*vec2(50.,300.))*.5;k*=mix(1.,s,.8)*(.86+.22*g);}" +
      "k*=mix(1.,1.2,lit);o=vec4(min(k,vec3(c.a)),c.a);}";
    function sh(t, s) { var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; }
    var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var U = function (k) { return gl.getUniformLocation(pr, k); }, uF = U("finish"), uL = U("lit"), uG = U("gx");
    var nw = img.naturalWidth || 1200, nh = img.naturalHeight || 800, long = Math.max(nw, nh), ar = nw / nh;
    // Ảnh in rất lớn được thu về tối đa 4096px; SVG được phóng lên cho nét
    var want = Math.min(Math.max(long, 2000), 4096, gl.getParameter(gl.MAX_TEXTURE_SIZE)), src = document.createElement("canvas");
    src.width = Math.max(1, Math.round(nw * want / long)); src.height = Math.max(1, Math.round(nh * want / long)); src.getContext("2d").drawImage(img, 0, 0, src.width, src.height);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    function tex(unit, min) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); }
    tex(0, gl.LINEAR_MIPMAP_LINEAR);
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); } catch (e) { return null; } // file:// chặn đọc ảnh
    gl.generateMipmap(gl.TEXTURE_2D); src.width = src.height = 1;
    tex(1, gl.LINEAR); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.uniform1i(U("img"), 0); gl.uniform1i(U("hf"), 1);
    var G = 80, W = ar >= 1 ? G : Math.max(14, Math.round(G * ar)), H = ar >= 1 ? Math.max(14, Math.round(G / ar)) : G, z = new Float32Array(W * H), v = new Float32Array(W * H), buf = new Float32Array(W * H * 4);
    gl.uniform2f(U("asp"), ar >= 1 ? 1 : ar, ar >= 1 ? 1 / ar : 1);
    var R = Math.max(3.2, Math.min(W, H) * 0.25), calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    art.appendChild(cv); art.classList.add("cloth");

    function step(ptr, now) {
      var x, y, i, cx = ptr.x * (W - 1), cy = (1 - ptr.y) * (H - 1), dep = ptr.down ? 3.6 : 1.9;
      for (y = 1; y < H - 1; y++) for (x = 1; x < W - 1; x++) {
        i = y * W + x;
        var a = 0.22 * (z[i - 1] + z[i + 1] + z[i - W] + z[i + W] - 4 * z[i]) - 0.004 * z[i];
        if (!calm) a += 0.006 * Math.sin(x * 0.16 + now * 0.0013) * Math.sin(y * 0.13 - now * 0.0009 + x * 0.05); // gió nhẹ
        if (ptr.on) { var q = ((x - cx) * (x - cx) + (y - cy) * (y - cy)) / (R * R); if (q < 6) { var g = Math.exp(-q); a += (-dep - z[i]) * g * 0.10; } }
        v[i] = (v[i] + a) * 0.91;
      }
      for (i = 0; i < z.length; i++) z[i] += v[i];
    }
    return {
      draw: function (ptr, now, finish, lit, gx) {
        step(ptr, now); step(ptr, now);
        for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
          var i = y * W + x, l = x ? i - 1 : i, r = x < W - 1 ? i + 1 : i, d = y ? i - W : i, u = y < H - 1 ? i + W : i;
          buf[i * 4] = z[i]; buf[i * 4 + 1] = z[r] - z[l]; buf[i * 4 + 2] = z[u] - z[d];
        }
        gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, W, H, 0, gl.RGBA, gl.FLOAT, buf);
        gl.uniform1f(uF, finish); gl.uniform1f(uL, lit); gl.uniform1f(uG, gx);
        gl.viewport(0, 0, cv.width, cv.height); gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
      size: function (w, h) { var k = Math.min(window.devicePixelRatio || 1, 2); cv.width = Math.max(1, Math.round(w * k)); cv.height = Math.max(1, Math.round(h * k)); },
      destroy: function () { var x = gl.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); }
    };
  }

  function flatViewer(el, p) {
    el.innerHTML = '<div class="vstage fl-stage" id="fl-stage" data-mode="flat"><div class="fl-card" id="fl-card" data-mode="flat" data-finish="matte">' +
      '<div class="fl-art"><img alt="' + esc(p.title) + '" draggable="false"><i class="fl-matte"></i><i class="fl-tex"></i><i class="fl-gloss"></i><i class="fl-sheen"></i></div></div>' +
      (p.sizeLabel ? '<span class="fl-size">' + esc(p.sizeLabel) + "</span>" : "") + '</div><div class="vhint">RÊ CHUỘT ĐỂ ẤN VÀO MẶT VẢI · GIỮ CHUỘT ĐỂ ẤN SÂU</div>' +
      bar([{ label: "BỀ MẶT", items: [{ text: "Cán mờ", data: "matte", on: true }, { text: "Cán bóng", data: "gloss" }, { text: "Giấy mỹ thuật", data: "tex" }] },
        { label: "TRƯNG BÀY", items: [{ text: "Xem phẳng", data: "flat", on: true }, { text: "Hộp đèn Backlit", data: "backlit" }, { text: "Khung trưng bày", data: "frame" }] }]);
    var stage = $("#fl-stage", el), card = $("#fl-card", el), art = $(".fl-art", el), img = $("img", art), raf = 0, nx = 0, ny = 0, tx = 0, ty = 0, dead = false, cloth = null, blob;
    var ptr = { on: false, down: false, x: 0.5, y: 0.5 }, FIN = { matte: 0, gloss: 1, tex: 2 };
    var groups = el.querySelectorAll(".vgroup");
    groups[0].addEventListener("click", function (e) { var b = e.target.closest(".vbtn"); if (!b) return; setOn(this, b); card.dataset.finish = b.dataset.v; });
    groups[1].addEventListener("click", function (e) { var b = e.target.closest(".vbtn"); if (!b) return; setOn(this, b); card.dataset.mode = stage.dataset.mode = b.dataset.v; });
    // Khung tự tính theo tỉ lệ thật của ảnh: ngang, dọc, vuông hay rất dài đều nằm trọn trong khung xem
    function fit() {
      if (!img.naturalWidth && !img.complete) return;
      var r = (img.naturalWidth || 3) / (img.naturalHeight || 2), aw = stage.clientWidth - (stage.clientWidth < 600 ? 60 : 110), ah = stage.clientHeight - 110, w = Math.max(40, Math.min(aw, ah * r));
      art.style.width = w + "px"; art.style.height = w / r + "px"; if (cloth) cloth.size(w, w / r);
    }
    img.onload = function () { if (dead || cloth) return; fit(); cloth = clothSurface(art, img); fit(); };
    img.onerror = function () {
      if (blob) { art.innerHTML = '<div class="td-msg" style="position:static;line-height:1.5">Không tải được ảnh. Dùng file JPG, PNG, WebP hoặc SVG.</div>'; return; }
      blob = "x"; repairSvg(p.image).then(function (u) { blob = u; if (dead) URL.revokeObjectURL(u); else img.src = u; }, function () { img.onerror(); });
    };
    img.src = p.image;
    function frame(now) {
      if (dead) return; raf = requestAnimationFrame(frame);
      tx += (nx - tx) * 0.12; ty += (ny - ty) * 0.12; var k = cloth ? 0.4 : 1;
      card.style.transform = "rotateX(" + (-ty * 9 * k).toFixed(2) + "deg) rotateY(" + (tx * 12 * k).toFixed(2) + "deg)";
      card.style.setProperty("--mx", ((tx + 1) * 50).toFixed(1) + "%"); card.style.setProperty("--my", ((ty + 1) * 50).toFixed(1) + "%");
      card.style.setProperty("--gx", (15 + (tx + 1) * 35).toFixed(1) + "%");
      if (cloth) cloth.draw(ptr, now, FIN[card.dataset.finish], card.dataset.mode === "backlit" ? 1 : 0, 0.15 + (tx + 1) * 0.35);
    }
    raf = requestAnimationFrame(frame);
    function move(e) {
      var r = stage.getBoundingClientRect(), a = art.getBoundingClientRect();
      nx = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1); ny = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1);
      ptr.x = (e.clientX - a.left) / a.width; ptr.y = (e.clientY - a.top) / a.height; ptr.on = ptr.x > 0 && ptr.x < 1 && ptr.y > 0 && ptr.y < 1;
    }
    function off() { nx = ny = 0; ptr.on = ptr.down = false; }
    stage.addEventListener("pointermove", move);
    stage.addEventListener("pointerdown", function (e) { move(e); ptr.down = true; });
    stage.addEventListener("pointerup", function (e) { ptr.down = false; if (e.pointerType !== "mouse") off(); });
    stage.addEventListener("pointercancel", off); stage.addEventListener("pointerleave", off);
    stage.style.touchAction = "none";
    var ro = new ResizeObserver(function () { if (!dead) fit(); }); ro.observe(stage);
    return { destroy: function () { dead = true; cancelAnimationFrame(raf); ro.disconnect(); if (cloth) cloth.destroy(); if (blob && blob !== "x") URL.revokeObjectURL(blob); } };
  }

  /* ============ 4. HASHTAG SCALE ============ */
  function hashtagViewer(el, p) {
    var Wc = p.widthCm || 40, Hc = p.heightCm || 20, L = p.handleCm || Hc * 0.4, TH = (p.thicknessMm || 5) / 10;
    var state = { rulers: false, ref: "none", scene: "bokeh", hx: 0, hy: 0 }, hbx = 0, hby = 0, hW = 0, hH = 0, ppcNow = 1, hd = null, dead = false, raf = 0, calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches, ang = -20, tilt = 0, vel = 0, spin = !calm, goal = null, drag = null, prev = 0, tag, side;
    el.innerHTML = '<div class="vstage hs-stage" id="hs-stage" data-scene="bokeh"><div class="hs-world" id="hs-world"></div></div><div class="vhint">KÉO ĐỂ XOAY 360° · FORMEX ' + (p.thicknessMm || 5) + 'MM</div>' +
      bar([{ items: [{ id: "hs-spin", text: spin ? "⏸ Dừng xoay" : "▶ Tự xoay", on: spin }, { id: "hs-front", text: "Mặt trước" }, { id: "hs-back", text: "Mặt sau" }] }, { items: [{ id: "hs-ruler", text: "📏 Thước đo cm" }] },
        { label: "ĐỐI CHIẾU", items: [{ text: "Không", data: "none", on: true }, { text: "Khổ A4", data: "a4" }, { text: "Vai & tay cầm", data: "human" }] },
        { label: "NỀN", items: [{ text: "Tiệc đèn (Bokeh)", data: "bokeh", on: true }, { text: "Sự kiện sáng", data: "day" }, { text: "Nền tối", data: "dark" }] }]);
    var stage = $("#hs-stage", el), world = $("#hs-world", el), groups = el.querySelectorAll(".vgroup"), hint0 = $(".vhint", el).textContent;

    function build() {
      var a4 = state.ref === "a4", human = state.ref === "human";
      var Hh = Math.max(66, Hc + 26), Ww = a4 ? Wc + 29.7 + 18 : Math.max(70, Wc + 16);
      var ppc = Math.min(stage.clientWidth * 0.94 / Ww, (stage.clientHeight - 20) * 0.94 / Hh);
      var x0 = a4 ? Ww - Wc - 6 : (Ww - Wc) / 2, hb = Hh - 22, ht = hb - Hc, px = function (v) { return (v * ppc).toFixed(2) + "px"; };
      ppcNow = ppc; hbx = x0 + Wc / 2 - 4; hby = hb - L * 0.5 - 4.5; hW = Ww; hH = Hh;
      world.style.width = px(Ww); world.style.height = px(Hh);
      var h = "";
      if (human) {
        var cx = x0 + Wc / 2;
        h += '<svg class="hs-human" style="left:' + px(cx - 23) + ";top:" + px(Hh - 62) + ";width:" + px(46) + ";height:" + px(62) + '" viewBox="0 0 460 620" fill="currentColor"><ellipse cx="230" cy="118" rx="80" ry="108"/><rect x="190" y="200" width="80" height="150"/><path d="M0 620C0 450 50 365 170 335L290 335C410 365 460 450 460 620Z"/></svg>';
      }
      var t = TH * ppc;
      h += '<div id="hs-tag" style="left:' + px(x0) + ";top:" + px(ht) + ";width:" + px(Wc) + ";height:" + px(Hc) + ';transform-style:preserve-3d;transform-origin:50% 100% ' + (-t / 2).toFixed(2) + 'px">' +
        '<img class="hs-layer hs-shadow" src="' + esc(p.image) + '" alt="" style="transform:translateZ(' + (-t - 14) + 'px) translate(' + px(1.2) + "," + px(1.6) + ')">';
      var n = 8;
      // Mặt sau: có imageBack thì in ảnh đó, không thì để trắng màu Formex
      if (p.imageBack) h += '<img class="hs-layer hs-backface" src="' + esc(p.imageBack) + '" alt="" style="transform:translateZ(' + (-t - 0.4).toFixed(2) + 'px) rotateY(180deg)">';
      for (var i = n - 1; i >= 1; i--) h += '<img class="hs-layer hs-edge" src="' + esc(p.image) + '" alt="" style="transform:translateZ(' + (-t * i / (n - 1)).toFixed(2) + 'px)">';
      h += '<img class="hs-layer" src="' + esc(p.image) + '" alt="' + esc(p.title) + '">';
      h += "</div>";
      // Cán cầm nằm sẵn trong ảnh thiết kế (không vẽ thêm); cạnh dày Formex hiện khi nhìn ngang
      h += '<div class="hs-side" style="left:' + px(x0 + Wc / 2 - TH / 2) + ";top:" + px(ht + Hc * 0.08) + ";width:" + px(TH) + ";height:" + px(Hc * 0.84) + '"></div>';
      // Bàn tay ôm đúng giữa phần cán trong file và luôn hướng về người xem
      if (human) h += '<svg class="hs-hand" style="left:' + px(x0 + Wc / 2 - 4) + ";top:" + px(hb - L * 0.5 - 4.5) + ";width:" + px(8) + ";height:" + px(9) + '" viewBox="0 0 80 90" fill="currentColor" stroke="rgba(163,200,130,.4)" stroke-width="1.5">' +
        '<rect x="10" y="4" width="60" height="22" rx="11"/><rect x="7" y="24" width="66" height="22" rx="11"/><rect x="8" y="44" width="64" height="22" rx="11"/><rect x="13" y="64" width="54" height="21" rx="10.5"/></svg>';
      if (a4) h += '<div class="hs-a4" style="left:' + px(6) + ";top:" + px(Hh - 21 - 2) + ";width:" + px(29.7) + ";height:" + px(21) + '">A4 · 29.7 × 21 cm</div>';
      h += '<div class="hs-ruler">' +
        '<div class="hs-line" style="left:' + px(x0) + ";top:" + px(ht - 3) + ";width:" + px(Wc) + ';height:1px"></div>' +
        '<div class="hs-line" style="left:' + px(x0) + ";top:" + px(ht - 4) + ";width:" + px(Wc) + ";height:6px;background:repeating-linear-gradient(90deg,currentColor 0 1px,transparent 1px " + ppc.toFixed(2) + 'px)"></div>' +
        '<div class="hs-line" style="left:' + px(x0) + ";top:" + px(ht - 5) + ';width:1px;height:' + px(5) + '"></div><div class="hs-line" style="left:' + px(x0 + Wc) + ";top:" + px(ht - 5) + ';width:1px;height:' + px(5) + '"></div>' +
        '<span class="hs-lbl" style="left:' + px(x0 + Wc / 2) + ";top:" + px(ht - 5.5) + '">' + Wc + " cm</span>" +
        '<div class="hs-line" style="left:' + px(x0 + Wc + 2) + ";top:" + px(ht) + ";width:1px;height:" + px(Hc) + '"></div>' +
        '<div class="hs-line" style="left:' + px(x0 + Wc + 1.4) + ";top:" + px(ht) + ';width:' + px(1.2) + ';height:1px"></div><div class="hs-line" style="left:' + px(x0 + Wc + 1.4) + ";top:" + px(hb) + ';width:' + px(1.2) + ';height:1px"></div>' +
        '<span class="hs-lbl" style="left:' + px(x0 + Wc + 2) + ";top:" + px(ht + Hc / 2) + '">' + Hc + " cm</span></div>";
      world.innerHTML = h; tag = $("#hs-tag", world); side = $(".hs-side", world); placeHand(); pose();
      $(".vhint", el).textContent = human ? "KÉO BÀN TAY ĐỂ CANH VÀO CÁN · NHẤP ĐÚP ĐỂ ĐẶT LẠI" : hint0;
    }
    // Bàn tay kéo được: state.hx/hy là độ lệch (cm) so với vị trí mặc định ngay giữa cán
    function placeHand() {
      var hn = $(".hs-hand", world); if (!hn) return;
      state.hx = clamp(state.hx, -hbx, hW - 8 - hbx); state.hy = clamp(state.hy, -hby, hH - 9 - hby);
      hn.style.left = ((hbx + state.hx) * ppcNow).toFixed(2) + "px"; hn.style.top = ((hby + state.hy) * ppcNow).toFixed(2) + "px";
    }
    function pose() {
      if (!tag) return;
      tag.style.transform = "rotateX(" + tilt.toFixed(2) + "deg) rotateY(" + ang.toFixed(2) + "deg)";
      side.style.opacity = Math.abs(Math.cos(ang * Math.PI / 180)) < 0.05 ? 1 : 0;
    }
    function loop(now) {
      if (dead) return; raf = requestAnimationFrame(loop);
      var dt = Math.min(50, now - (prev || now)) / 16.7; prev = now;
      if (!drag) {
        if (goal != null) { ang += (goal - ang) * Math.min(1, 0.12 * dt); if (Math.abs(goal - ang) < 0.05) { ang = goal; goal = null; } }
        else { ang += (vel + (spin ? 0.55 : 0)) * dt; vel *= Math.pow(0.95, dt); }
        tilt += (0 - tilt) * 0.06 * dt;
      }
      pose();
    }
    raf = requestAnimationFrame(loop);
    var sb = $("#hs-spin", el);
    function setSpin(on) { spin = on; sb.textContent = on ? "⏸ Dừng xoay" : "▶ Tự xoay"; sb.classList.toggle("is-on", on); if (on) { goal = null; if (state.rulers) rb.onclick(); } }
    function face(deg) { setSpin(false); vel = 0; goal = deg + 360 * Math.round((ang - deg) / 360); }
    sb.onclick = function () { setSpin(!spin); };
    $("#hs-front", el).onclick = function () { face(0); }; $("#hs-back", el).onclick = function () { face(180); };
    stage.addEventListener("pointerdown", function (e) { if (e.button) return; drag = { x: e.clientX, y: e.clientY }; vel = 0; goal = null; if (spin) setSpin(false); if (stage.setPointerCapture) stage.setPointerCapture(e.pointerId); });
    stage.addEventListener("pointermove", function (e) {
      if (!drag) return; var dx = e.clientX - drag.x;
      ang += dx * 0.6; vel = 0.5 * vel + 0.5 * dx * 0.6; tilt = clamp(tilt - (e.clientY - drag.y) * 0.25, -25, 25); drag.x = e.clientX; drag.y = e.clientY; drag.t = e.timeStamp;
    });
    function drop(e) { if (drag && e.timeStamp - (drag.t || 0) > 80) vel = 0; drag = null; }
    stage.addEventListener("pointerup", drop); stage.addEventListener("pointercancel", drop);
    world.addEventListener("pointerdown", function (e) {
      var hn = e.target.closest && e.target.closest(".hs-hand"); if (!hn || e.button) return;
      e.stopPropagation(); face(0); // quay hashtag về mặt trước để canh tay cho dễ
      hd = { x: e.clientX, y: e.clientY, hx: state.hx, hy: state.hy }; hn.classList.add("drag"); if (hn.setPointerCapture) hn.setPointerCapture(e.pointerId);
    });
    world.addEventListener("pointermove", function (e) { if (!hd) return; state.hx = hd.hx + (e.clientX - hd.x) / ppcNow; state.hy = hd.hy + (e.clientY - hd.y) / ppcNow; placeHand(); });
    function dropHand() { hd = null; var hn = $(".hs-hand", world); if (hn) hn.classList.remove("drag"); }
    world.addEventListener("pointerup", dropHand); world.addEventListener("pointercancel", dropHand);
    world.addEventListener("dblclick", function (e) { if (e.target.closest && e.target.closest(".hs-hand")) { state.hx = state.hy = 0; placeHand(); } });
    var rb = $("#hs-ruler", el);
    rb.onclick = function () { state.rulers = !state.rulers; stage.classList.toggle("rulers-on", state.rulers); rb.classList.toggle("is-on", state.rulers); if (state.rulers) face(0); }; // đo thì quay về mặt trước
    groups[2].addEventListener("click", function (e) { var b = e.target.closest(".vbtn"); if (!b) return; setOn(this, b); state.ref = b.dataset.v; build(); });
    groups[3].addEventListener("click", function (e) { var b = e.target.closest(".vbtn"); if (!b) return; setOn(this, b); stage.dataset.scene = b.dataset.v; });
    var ro = new ResizeObserver(function () { if (!dead && stage.clientWidth) build(); }); ro.observe(stage);
    return {
      onKey: function (e) { var d = e.key === "ArrowLeft" ? -15 : e.key === "ArrowRight" ? 15 : 0; if (d) { setSpin(false); goal = (goal == null ? ang : goal) + d; e.preventDefault(); } },
      destroy: function () { dead = true; cancelAnimationFrame(raf); ro.disconnect(); }
    };
  }

  var VIEWERS = { "flipbook": flipbookViewer, "3d-packaging": packaging3DViewer, "flat-interactive": flatViewer, "hashtag-scale": hashtagViewer };

  renderTabs(); renderGrid(); initProfile(); initSpot(); if (location.hash === "#edit") requestEdit();
})();
