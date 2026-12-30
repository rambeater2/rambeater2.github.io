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

  function renderGrid() {
    var list = PROJECTS.filter(function (p) { return activeFilter === "all" || p.category === activeFilter; });
    grid.innerHTML = list.map(function (p, i) {
      return '<button type="button" class="project-card" data-id="' + esc(p.id) + '" style="animation-delay:' + i * 60 + 'ms">' +
        '<div class="card-media"><img src="' + esc(p.cover) + '" alt="' + esc(p.title) + '" loading="lazy">' +
        '<span class="card-badge mono">' + esc(p.badge) + '</span><span class="card-code mono">' + esc(p.code) + "</span></div>" +
        '<div class="card-body"><div class="card-cat mono">' + esc(catLabel(p.category)) + '</div><h3 class="card-title">' + esc(p.title) + '</h3><p class="card-summary">' + esc(p.summary) + "</p></div></button>";
    }).join("");
  }
  grid.addEventListener("click", function (e) {
    var c = e.target.closest(".project-card"); if (!c) return;
    var p = PROJECTS.filter(function (x) { return x.id === c.dataset.id; })[0];
    if (p) openModal(p, c);
  });

  function initProfile() {
    $("#header-name").textContent = P.name; $("#header-role").textContent = P.roleTag;
    $("#hero-location").textContent = P.location; $("#footer-name").textContent = P.name; $("#footer-copyright-name").textContent = P.name;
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

  function openModal(p, trigger) {
    closeModal(true);
    lastFocus = trigger || document.activeElement;
    $("#modal-code").textContent = p.code + " / " + catLabel(p.category).toUpperCase();
    $("#modal-badge").textContent = p.badge;
    $("#modal-title").textContent = p.title; $("#modal-desc").textContent = p.description;
    $("#modal-tags").innerHTML = (p.tags || []).map(function (t) { return '<span class="tag">' + esc(t) + "</span>"; }).join("");
    modal.hidden = false; document.body.classList.add("modal-open");
    var factory = VIEWERS[p.viewerType];
    host.innerHTML = "";
    if (!factory) host.innerHTML = '<div class="td-msg">viewerType "' + esc(p.viewerType) + '" không hợp lệ.</div>';
    else current = factory(host, p);
    $("#modal-close").focus();
  }
  function closeModal(silent) {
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
  function flipbookViewer(el, p) {
    var pages = (p.pages || []).slice(), blobs = [], missing = {}, ratio = p.pageRatio || 5 / 7;
    el.innerHTML = '<div class="vstage fb-stage" id="fb-stage"><div class="fb-wrap" id="fb-wrap"><div class="fb-book" id="fb-book"></div>' +
      '<button class="fb-hit prev" id="fb-hit-prev" aria-label="Trang trước"></button><button class="fb-hit next" id="fb-hit-next" aria-label="Trang sau"></button></div></div>' +
      bar([{ items: [{ id: "fb-prev", text: "← Trước" }, { id: "fb-num", text: "" }, { id: "fb-next", text: "Sau →" }] }, { items: [{ id: "fb-zoom", text: "🔍 Phóng to" }] }]);
    var stage = $("#fb-stage", el), wrap = $("#fb-wrap", el), book = $("#fb-book", el);
    var num = $("#fb-num", el); num.className = "fb-pageno"; num.disabled = true; num.style.background = "none";
    var mq = window.matchMedia("(max-width: 720px)"), single = mq.matches, zoom = 1, flipped = 0, leaves = [], els = [], dead = false, zTimer;

    function build() {
      leaves = [];
      for (var i = 0; i < pages.length; i += single ? 1 : 2) leaves.push([i, !single && i + 1 < pages.length ? i + 1 : -1]);
      book.className = "fb-book" + (single ? " single" : "");
      book.innerHTML = leaves.map(function (l) {
        return '<div class="fb-leaf">' + face("front", l[0]) + face("back", l[1]) + "</div>";
      }).join("");
      els = [].slice.call(book.children);
      flipped = clamp(flipped, 0, leaves.length);
      layout(); update(true);
    }
    function face(side, i) {
      if (i < 0) return '<div class="fb-face ' + side + ' blank"></div>';
      if (missing[i]) return '<div class="fb-face ' + side + ' missing">Không tải được ảnh trang ' + (i + 1) + "</div>";
      return '<div class="fb-face ' + side + '" style="background-image:url(\'' + esc(pages[i]) + '\')"></div>';
    }
    // Trang lỗi ảnh: thử sửa SVG, không được thì hiện trang nền tối có chú thích thay vì trắng trơn
    function checkPages() {
      pages.forEach(function (src, i) {
        var img = new Image();
        img.onerror = function () {
          repairSvg(src).then(function (u) { blobs.push(u); if (dead) URL.revokeObjectURL(u); else pages[i] = u; }, function () { missing[i] = true; })
            .then(function () { if (!dead) build(); });
        };
        img.src = src;
      });
    }
    function layout() {
      var aw = stage.clientWidth - 36, ah = stage.clientHeight - 36, cols = single ? 1 : 2;
      var pw = Math.max(80, Math.min(ah * ratio, aw / cols)) * zoom, ph = pw / ratio;
      book.style.setProperty("--pw", pw + "px"); book.style.setProperty("--ph", ph + "px");
      wrap.style.width = pw * cols + "px"; wrap.style.height = ph + "px"; wrap.dataset.pw = pw;
      place();
    }
    function span() {
      var pw = +wrap.dataset.pw, n = leaves.length;
      if (single) return [0, pw, 0];
      if (flipped === 0 || flipped === n) return [pw / 2, pw * 1.5, flipped === 0 ? -pw / 2 : pw / 2];
      return [0, pw * 2, 0];
    }
    function place() {
      var pw = +wrap.dataset.pw, s = span(), w = pw * 0.22;
      book.style.transform = "translateX(" + s[2] + "px)";
      var pv = $("#fb-hit-prev", el), nx = $("#fb-hit-next", el);
      pv.style.left = s[0] + "px"; pv.style.width = w + "px"; nx.style.left = s[1] - w + "px"; nx.style.width = w + "px";
      pv.disabled = flipped === 0; nx.disabled = flipped >= leaves.length - (single ? 1 : 0);
    }
    function update(initial) {
      var n = leaves.length, top = n + 5;
      els.forEach(function (l, i) {
        var f = i < flipped;
        if (l.classList.contains("flipped") !== f && !initial) l.style.zIndex = top;
        else if (initial) l.style.zIndex = f ? i : n - i;
        l.classList.toggle("flipped", f);
      });
      clearTimeout(zTimer);
      zTimer = setTimeout(function () { els.forEach(function (l, i) { l.style.zIndex = i < flipped ? i : n - i; }); }, 880);
      var N = pages.length, t;
      if (single) t = pad2(flipped + 1) + " / " + pad2(N);
      else if (flipped === 0) t = "01 / " + pad2(N);
      else if (flipped * 2 + 1 > N) t = pad2(flipped * 2) + " / " + pad2(N);
      else t = pad2(flipped * 2) + "–" + pad2(flipped * 2 + 1) + " / " + pad2(N);
      num.textContent = t;
      place();
      $("#fb-prev", el).disabled = flipped === 0;
      $("#fb-next", el).disabled = single ? flipped >= leaves.length - 1 : flipped >= leaves.length;
    }
    function go(d) {
      var max = single ? leaves.length - 1 : leaves.length;
      var nf = clamp(flipped + d, 0, max); if (nf === flipped) return; flipped = nf; update();
    }
    $("#fb-prev", el).onclick = $("#fb-hit-prev", el).onclick = function () { go(-1); };
    $("#fb-next", el).onclick = $("#fb-hit-next", el).onclick = function () { go(1); };
    $("#fb-zoom", el).onclick = function () {
      zoom = zoom === 1 ? 1.9 : 1; this.textContent = zoom === 1 ? "🔍 Phóng to" : "🔍 Thu nhỏ"; this.classList.toggle("is-on", zoom !== 1); stage.classList.toggle("zoomed", zoom !== 1); layout();
    };
    var onRes = function () { if (dead) return; if (mq.matches !== single) { single = mq.matches; flipped = single ? Math.min(flipped * 2, pages.length - 1) : Math.floor(flipped / 2); build(); } else layout(); };
    window.addEventListener("resize", onRes);
    build(); checkPages();
    // swipe
    var sx = null;
    book.addEventListener("pointerdown", function (e) { sx = e.clientX; });
    book.addEventListener("pointerup", function (e) { if (sx != null && Math.abs(e.clientX - sx) > 50) go(e.clientX < sx ? 1 : -1); sx = null; });
    return {
      onKey: function (e) { if (e.key === "ArrowLeft") { go(-1); e.preventDefault(); } else if (e.key === "ArrowRight") { go(1); e.preventDefault(); } },
      destroy: function () { dead = true; clearTimeout(zTimer); window.removeEventListener("resize", onRes); blobs.forEach(function (u) { URL.revokeObjectURL(u); }); }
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
    var BOX_LABELS = { "folding-eflute": "Hộp sóng E", "rigid-two-piece": "Âm dương", "magnetic-flip": "Nam châm", "sleeve-tray": "Có áo", "nested-set": "Hộp lồng", "tuck-end": "Nắp gài", "crash-lock-bottom": "Đáy khóa 4 cánh", "double-door-rigid": "Hộp 2 cánh" };
    var groupsDef = [{ items: [{ id: "td-auto", text: "⏸ Dừng xoay", on: true }, { id: "td-reset", text: "↺ Reset góc nhìn" }] }];
    if (m.variants && m.variants.length) groupsDef.push({ label: "QUY CÁCH", items: m.variants.map(function (v, i) { return { text: v.label || BOX_LABELS[v.boxType] || v.boxType, data: String(i), on: i === 0 }; }) });
    groupsDef.push({ label: "ÁNH SÁNG", items: [{ text: "Studio dịu", data: "studio", on: true }, { text: "Đèn ấm nổi khối", data: "warm" }] });
    el.innerHTML = '<div class="vstage td-stage" id="td-stage"><div class="td-msg" id="td-msg">Đang tải khối 3D…</div></div><div class="vhint">KÉO ĐỂ XOAY · CUỘN / CHỤM ĐỂ ZOOM</div>' +
      (folds ? '<div class="td-unfold" id="td-unfold"><span class="td-ul">Đóng thành phẩm (0%)</span><input type="range" id="td-slider" min="0" max="100" step="1" value="0" aria-label="Mở khổ trải phẳng"><span class="td-ul">Khổ trải phẳng (100%)</span></div>' : "") +
      bar(groupsDef);
    var stage = $("#td-stage", el), msg = $("#td-msg", el);

    loadThree().then(function () { if (!dead) return init(); }).catch(function (e) {
      if (!dead) msg.textContent = "Không tải được Three.js (kiểm tra mạng). Chi tiết: " + (e && e.message || "");
    });

    function init() {
      var size = m.size || [20, 20, 10], s = folds ? 3 / Math.max(size[0], size[1], size[2]) : 3 / size[1], W = size[0] * s, H = size[1] * s, D = size[2] * s;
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
      controls.minDistance = 4; controls.maxDistance = 16; controls.maxPolarAngle = Math.PI * 0.58;
      controls.autoRotate = true; controls.autoRotateSpeed = 2.2; controls.target.set(0, folds ? 0.3 : 0.2, 0);

      var hemi = new THREE.HemisphereLight(0xffffff, 0x334433, 0.9), key = new THREE.DirectionalLight(0xffffff, 1.1), fill = new THREE.DirectionalLight(0xffffff, 0.4);
      key.position.set(3, 6, 4); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 5; key.shadow.bias = -0.0008; key.shadow.normalBias = 0.03;
      var sc = key.shadow.camera; sc.left = -5; sc.right = 5; sc.top = 5; sc.bottom = -5; sc.near = 1; sc.far = 20;
      fill.position.set(-4, 2, -3); scene.add(hemi, key, fill);
      var rim = new THREE.DirectionalLight(0xa3c882, 0); rim.position.set(2, 3, -5); scene.add(rim);
      function setLight(k) {
        if (k === "warm") { hemi.intensity = 0.28; hemi.color.set(0xffe2bd); key.color.set(0xffc27a); key.intensity = 1.9; key.position.set(-5, 3, 3.5); fill.intensity = 0.12; rim.intensity = 0.9; }
        else { hemi.intensity = 0.9; hemi.color.set(0xffffff); key.color.set(0xffffff); key.intensity = 1.1; key.position.set(3, 6, 4); fill.intensity = 0.4; rim.intensity = 0; }
      }
      var floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.45 }));
      floor.rotation.x = -Math.PI / 2; floor.position.y = -H / 2 - 0.002; floor.receiveShadow = true; scene.add(floor);

      var f = m.faces || {}, names = ["front", "back", "side", "top"].filter(function (k) { return f[k]; });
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
          var sc2 = fold ? 3 / Math.max(sz[0], sz[1], sz[2]) : 3 / sz[1], w = sz[0] * sc2, h = sz[1] * sc2, d = sz[2] * sc2;
          floor.position.y = -h / 2 - 0.002;
          var paper = new THREE.Color(model.color || "#dddddd");
          var mat = function (t) { return new THREE.MeshStandardMaterial({ map: t || null, color: t ? 0xffffff : paper, roughness: 0.62, metalness: 0.02, side: THREE.DoubleSide }); };
          var g = new THREE.Group(), api = null;
          if (model.shape === "bag") buildBag(g, mat, T, w, h, d, model); else if (fold) { g.position.y = -h / 2; api = buildFold(g, model, T, sc2); } else buildBox(g, mat, T, w, h, d);
          g.traverse(function (o) { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
          scene.add(g); cur = { root: g, api: api };
          return cur;
        };
        buildModel(m.variants && m.variants.length ? Object.assign({}, m, m.variants[0]) : m);
        msg.remove();
        function resize() { var w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); }
        resize(); ro = new ResizeObserver(resize); ro.observe(stage);
        (function loop() { if (dead) return; raf = requestAnimationFrame(loop); controls.update(); renderer.render(scene, camera); })();

        var auto = $("#td-auto", el);
        function setAuto(on) { controls.autoRotate = on; auto.textContent = on ? "⏸ Dừng xoay" : "▶ Tự xoay"; auto.classList.toggle("is-on", on); }
        auto.onclick = function () { setAuto(!controls.autoRotate); };
        $("#td-reset", el).onclick = function () { camera.position.copy(home); controls.target.set(0, folds ? 0.3 : 0.2, 0); controls.update(); };
        var slider = $("#td-slider", el);
        function setSlider(v) { slider.value = v; slider.style.setProperty("--p", v + "%"); if (cur && cur.api) cur.api.update(v / 100); }
        if (slider) { slider.addEventListener("input", function () { if (controls.autoRotate) setAuto(false); setSlider(+slider.value); }); setSlider(0); }
        var vgroups = el.querySelectorAll(".vbar .vgroup");
        if (m.variants && m.variants.length) vgroups[1].addEventListener("click", function (e) { var b = e.target.closest(".vbtn"); if (!b) return; setOn(this, b); buildModel(Object.assign({}, m, m.variants[+b.dataset.v])); if (slider) setSlider(0); });
        $(".vbar .vgroup:last-child", el).addEventListener("click", function (e) { var b = e.target.closest(".vbtn"); if (!b) return; setOn(this, b); setLight(b.dataset.v); });
      });
    }

    var ease = function (x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
    var seg = function (u, a, b) { return ease((u - a) / (b - a)); };

    /* ===== HỘP GẤP: mỗi mặt là 1 tấm mỏng treo trên bản lề (THREE.Group) đặt đúng đường cấn.
       Thanh trượt u (0..1) quay từng bản lề trong "cửa sổ" riêng của nó nên các mặt mở lần lượt, không xuyên nhau. ===== */
    function buildFold(root, model, T, s) {
      var sz = model.size, W = sz[0] * s, H = sz[1] * s, D = sz[2] * s, type = model.boxType, PI = Math.PI, P2 = PI / 2;
      var thCm = { "folding-eflute": 0.15, "rigid-two-piece": 0.2, "magnetic-flip": 0.2, "sleeve-tray": 0.12, "nested-set": 0.2, "tuck-end": 0.05, "crash-lock-bottom": 0.08, "double-door-rigid": 0.2 }[type] || 0.1;
      var th = Math.max(0.012, thCm * s), V = THREE.Vector3, AX = new V(1, 0, 0), AZ = new V(0, 0, 1);
      var edgeC = model.edge || ({ "folding-eflute": "#B8946A", "tuck-end": "#E8E2D2" }[type] || "#8d8a80");
      var rotMap = { back: PI, right: P2, left: -P2 };
      var lin = function (hex) { return new THREE.Color(hex).convertSRGBToLinear(); }; // renderer xuất sRGB nên đổi màu hex sang tuyến tính cho đúng tông
      var mInner = new THREE.MeshStandardMaterial({ color: lin(model.inner || "#EDE5D2"), roughness: 0.85 });
      var mEdge = new THREE.MeshStandardMaterial({ color: lin(edgeC), roughness: 0.9 });
      var mAccent = new THREE.MeshStandardMaterial({ color: lin("#89B068"), roughness: 0.55 });
      var hs = [];
      function outerMat(name, tag, rot) {
        if (tag === "accent") return mAccent;
        var key = name === "left" || name === "right" ? "side" : name === "lid" ? "top" : name, t = T[key];
        if (t) { var c = t.clone(); c.center.set(0.5, 0.5); c.rotation = rot !== undefined ? rot : (rotMap[name] || 0); c.needsUpdate = true; return new THREE.MeshStandardMaterial({ map: c, roughness: 0.62, metalness: 0.02 }); }
        return new THREE.MeshStandardMaterial({ color: lin(model.color || "#dddddd"), roughness: 0.6, metalness: 0.02 });
      }
      // Quy ước: mặt in (ngoài) là mặt -y của tấm; tấm nằm dưới mặt phẳng bản lề (khổ trải), gập lên thành hộp
      function panel(g, w, d, cx, cz, name, tag, rot) {
        var mesh = new THREE.Mesh(new THREE.BoxGeometry(w, th, d), [mEdge, mEdge, mInner, outerMat(name, tag, rot), mEdge, mEdge]);
        mesh.position.set(cx, -th / 2, cz); g.add(mesh); return mesh;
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

      function applyHinges(u) { hs.forEach(function (g) { var d = g.userData; g.quaternion.setFromAxisAngle(d.axis, d.fold * (1 - seg(u, d.a, d.b))); }); }
      // Đo khổ trải để căn giữa, thu vừa khung và chọn trục lật mặt in lên trên
      applyHinges(1); motion(1); root.updateMatrixWorld(true);
      var bb = new THREE.Box3().setFromObject(rig), c = bb.getCenter(new V()), bs = bb.getSize(new V());
      var fit = Math.min(1, 4.6 / Math.max(bs.x, bs.z)), aboutX = bs.x >= bs.z, R = (aboutX ? bs.z : bs.x) / 2;
      function update(u) {
        applyHinges(u); motion(u);
        var k = seg(u, 0.45, 0.9), fs2 = 1 + (fit - 1) * k, fl = seg(u, 0.9, 1), phi = PI * fl;
        rig.scale.setScalar(fs2); rig.position.set(-c.x * fs2 * k, 0, -c.z * fs2 * k);
        if (aboutX) flipG.rotation.set(phi, 0, 0); else flipG.rotation.set(0, 0, phi);
        flipG.position.y = R * fit * Math.sin(phi) + th * fs2 * fl;
      }
      update(0);
      return { update: update };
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
      var rm = new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.42, metalness: 0, side: THREE.DoubleSide });
      if ("sheen" in rm) { rm.sheen = 1; rm.sheenRoughness = 0.35; rm.sheenColor = col.clone().lerp(new THREE.Color(0xffffff), 0.55); } // ánh satin nếu hỗ trợ
      var slitM = new THREE.MeshBasicMaterial({ color: 0x0c0e0b });
      [1, -1].forEach(function (sg) {
        var z = sg * D / 2, tail = H * 0.08;
        var curve = new THREE.CatmullRomCurve3([
          new V(-a, y0 - tail, z - sg * 0.1), new V(-a, y0, z), new V(-a * 0.92, y0 + H * 0.2, z + sg * 0.09), new V(-a * 0.5, y0 + H * 0.38, z + sg * 0.17),
          new V(0, y0 + H * 0.43, z + sg * 0.19), new V(a * 0.5, y0 + H * 0.38, z + sg * 0.17), new V(a * 0.92, y0 + H * 0.2, z + sg * 0.09),
          new V(a, y0, z), new V(a, y0 - tail, z - sg * 0.1)], false, "catmullrom", 0.5);
        g.add(new THREE.Mesh(ribbonGeo(curve, rw, 72), rm));
        [-a, a].forEach(function (x) {
          var sl = new THREE.Mesh(new THREE.PlaneGeometry(rw * 1.25, Math.max(0.012, 0.25 * s)), slitM);
          sl.position.set(x, y0, z + sg * 0.004); if (sg < 0) sl.rotation.y = Math.PI; g.add(sl);
        });
      });
    }

    function buildBox(g, mat, T, W, H, D) {
      var side = mat(T.side), mats = [side, side, mat(T.top), mat(null), mat(T.front), mat(T.back)];
      g.add(new THREE.Mesh(new THREE.BoxGeometry(W, H, D), mats));
    }
    function buildBag(g, mat, T, W, H, D, model) {
      var front = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mat(T.front)); front.position.z = D / 2; g.add(front);
      var back = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mat(T.back || T.front)); back.position.z = -D / 2; back.rotation.y = Math.PI; g.add(back);
      [-1, 1].forEach(function (sg) {
        var geo = new THREE.PlaneGeometry(D, H, 2, 1), pos = geo.attributes.position;
        for (var i = 0; i < pos.count; i++) if (Math.abs(pos.getX(i)) < 1e-6) pos.setZ(i, -D * 0.16); // nếp gấp hông túi
        geo.computeVertexNormals();
        var mt = mat(T.side); mt.flatShading = true;
        var s = new THREE.Mesh(geo, mt); s.position.x = sg * W / 2; s.rotation.y = sg * Math.PI / 2; g.add(s);
      });
      var bottom = new THREE.Mesh(new THREE.PlaneGeometry(W, D), mat(null)); bottom.rotation.x = Math.PI / 2; bottom.position.y = -H / 2 + 0.003; g.add(bottom);
      if (model.handleType === "ribbon") { buildRibbon(g, W, H, D, model); return; }
      var hm = new THREE.MeshStandardMaterial({ color: model.handleColor || "#2E4A27", roughness: 0.8 });
      [1, -1].forEach(function (sg) {
        var z = sg * (D / 2 - 0.03), y0 = H / 2 - H * 0.05, a = W * 0.22;
        var curve = new THREE.CubicBezierCurve3(new THREE.Vector3(-a, y0, z), new THREE.Vector3(-a * 0.9, y0 + H * 0.5, z + sg * 0.15), new THREE.Vector3(a * 0.9, y0 + H * 0.5, z + sg * 0.15), new THREE.Vector3(a, y0, z));
        g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.028, 8, false), hm));
        [-a, a].forEach(function (x) { var k = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), hm); k.position.set(x, y0, z + sg * 0.01); g.add(k); });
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
  function flatViewer(el, p) {
    el.innerHTML = '<div class="vstage fl-stage" id="fl-stage" data-mode="flat"><div class="fl-card" id="fl-card" data-mode="flat" data-finish="matte">' +
      '<div class="fl-art"><img src="' + esc(p.image) + '" alt="' + esc(p.title) + '" draggable="false"><i class="fl-matte"></i><i class="fl-tex"></i><i class="fl-gloss"></i><i class="fl-sheen"></i></div></div>' +
      (p.sizeLabel ? '<span class="fl-size">' + esc(p.sizeLabel) + "</span>" : "") + "</div>" +
      bar([{ label: "BỀ MẶT", items: [{ text: "Cán mờ", data: "matte", on: true }, { text: "Cán bóng", data: "gloss" }, { text: "Giấy mỹ thuật", data: "tex" }] },
        { label: "TRƯNG BÀY", items: [{ text: "Xem phẳng", data: "flat", on: true }, { text: "Hộp đèn Backlit", data: "backlit" }, { text: "Khung trưng bày", data: "frame" }] }]);
    var stage = $("#fl-stage", el), card = $("#fl-card", el), raf = 0, nx = 0, ny = 0, tx = 0, ty = 0, active = false;
    var groups = el.querySelectorAll(".vgroup");
    groups[0].addEventListener("click", function (e) { var b = e.target.closest(".vbtn"); if (!b) return; setOn(this, b); card.dataset.finish = b.dataset.v; });
    groups[1].addEventListener("click", function (e) { var b = e.target.closest(".vbtn"); if (!b) return; setOn(this, b); card.dataset.mode = stage.dataset.mode = b.dataset.v; });
    function frame() {
      tx += (nx - tx) * 0.15; ty += (ny - ty) * 0.15;
      card.style.transform = "rotateX(" + (-ty * 9).toFixed(2) + "deg) rotateY(" + (tx * 12).toFixed(2) + "deg)";
      card.style.setProperty("--mx", ((tx + 1) * 50).toFixed(1) + "%"); card.style.setProperty("--my", ((ty + 1) * 50).toFixed(1) + "%");
      card.style.setProperty("--gx", (15 + (tx + 1) * 35).toFixed(1) + "%");
      if (active || Math.abs(nx - tx) + Math.abs(ny - ty) > 0.003) raf = requestAnimationFrame(frame); else raf = 0;
    }
    function kick() { if (!raf) raf = requestAnimationFrame(frame); }
    stage.addEventListener("pointermove", function (e) {
      var r = stage.getBoundingClientRect();
      nx = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1); ny = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1); active = true; kick();
    });
    stage.addEventListener("pointerleave", function () { nx = ny = 0; active = false; kick(); });
    stage.style.touchAction = "none"; nx = -0.25; ny = -0.1; kick();
    return { destroy: function () { cancelAnimationFrame(raf); } };
  }

  /* ============ 4. HASHTAG SCALE ============ */
  function hashtagViewer(el, p) {
    var Wc = p.widthCm || 40, Hc = p.heightCm || 20, L = p.handleCm || Hc * 0.4, TH = (p.thicknessMm || 5) / 10;
    var state = { rulers: false, ref: "none", scene: "bokeh" }, dead = false, raf = 0, nx = 0.35, ny = -0.1, tx = 0.35, ty = -0.1, tag;
    el.innerHTML = '<div class="vstage hs-stage" id="hs-stage" data-scene="bokeh"><div class="hs-world" id="hs-world"></div></div><div class="vhint">RÊ CHUỘT ĐỂ NGHIÊNG · 5MM FORMEX</div>' +
      bar([{ items: [{ id: "hs-ruler", text: "📏 Thước đo cm" }] },
        { label: "ĐỐI CHIẾU", items: [{ text: "Không", data: "none", on: true }, { text: "Khổ A4", data: "a4" }, { text: "Vai & tay cầm", data: "human" }] },
        { label: "NỀN", items: [{ text: "Tiệc đèn (Bokeh)", data: "bokeh", on: true }, { text: "Sự kiện sáng", data: "day" }, { text: "Nền tối", data: "dark" }] }]);
    var stage = $("#hs-stage", el), world = $("#hs-world", el), groups = el.querySelectorAll(".vgroup");

    function build() {
      var a4 = state.ref === "a4", human = state.ref === "human";
      var Hh = Math.max(66, Hc + 26), Ww = a4 ? Wc + 29.7 + 18 : Math.max(70, Wc + 16);
      var ppc = Math.min(stage.clientWidth * 0.94 / Ww, (stage.clientHeight - 20) * 0.94 / Hh);
      var x0 = a4 ? Ww - Wc - 6 : (Ww - Wc) / 2, hb = Hh - 22, ht = hb - Hc, px = function (v) { return (v * ppc).toFixed(2) + "px"; };
      world.style.width = px(Ww); world.style.height = px(Hh);
      var h = "";
      if (human) {
        var cx = x0 + Wc / 2;
        h += '<svg class="hs-human" style="left:' + px(cx - 23) + ";top:" + px(Hh - 62) + ";width:" + px(46) + ";height:" + px(62) + '" viewBox="0 0 460 620" fill="currentColor"><ellipse cx="230" cy="118" rx="80" ry="108"/><rect x="190" y="200" width="80" height="150"/><path d="M0 620C0 450 50 365 170 335L290 335C410 365 460 450 460 620Z"/></svg>';
      }
      var t = TH * ppc;
      h += '<div id="hs-tag" style="left:' + px(x0) + ";top:" + px(ht) + ";width:" + px(Wc) + ";height:" + px(Hc) + ';transform-style:preserve-3d;transform-origin:50% 100%">' +
        '<img class="hs-layer hs-shadow" src="' + esc(p.image) + '" alt="" style="transform:translateZ(' + (-t - 14) + 'px) translate(' + px(1.2) + "," + px(1.6) + ')">';
      var n = 8;
      for (var i = n - 1; i >= 1; i--) h += '<img class="hs-layer hs-edge" src="' + esc(p.image) + '" alt="" style="transform:translateZ(' + (-t * i / (n - 1)).toFixed(2) + 'px)">';
      h += '<img class="hs-layer" src="' + esc(p.image) + '" alt="' + esc(p.title) + '">';
      // Cán cầm nằm sẵn trong ảnh thiết kế (không vẽ thêm); bàn tay nằm trong #hs-tag để nghiêng cùng tấm
      if (human) h += '<svg class="hs-hand" style="left:' + px(Wc / 2 - 4) + ";top:" + px(Hc - L * 0.5 - 4.5) + ";width:" + px(8) + ";height:" + px(9) + ";transform:translateZ(" + (t * 0.5 + 1) + 'px)" viewBox="0 0 80 90" fill="currentColor" stroke="rgba(163,200,130,.4)" stroke-width="1.5">' +
        '<rect x="10" y="4" width="60" height="22" rx="11"/><rect x="7" y="24" width="66" height="22" rx="11"/><rect x="8" y="44" width="64" height="22" rx="11"/><rect x="13" y="64" width="54" height="21" rx="10.5"/></svg>';
      h += "</div>";
      if (a4) h += '<div class="hs-a4" style="left:' + px(6) + ";top:" + px(Hh - 21 - 2) + ";width:" + px(29.7) + ";height:" + px(21) + '">A4 · 29.7 × 21 cm</div>';
      h += '<div class="hs-ruler">' +
        '<div class="hs-line" style="left:' + px(x0) + ";top:" + px(ht - 3) + ";width:" + px(Wc) + ';height:1px"></div>' +
        '<div class="hs-line" style="left:' + px(x0) + ";top:" + px(ht - 4) + ";width:" + px(Wc) + ";height:6px;background:repeating-linear-gradient(90deg,currentColor 0 1px,transparent 1px " + ppc.toFixed(2) + 'px)"></div>' +
        '<div class="hs-line" style="left:' + px(x0) + ";top:" + px(ht - 5) + ';width:1px;height:' + px(5) + '"></div><div class="hs-line" style="left:' + px(x0 + Wc) + ";top:" + px(ht - 5) + ';width:1px;height:' + px(5) + '"></div>' +
        '<span class="hs-lbl" style="left:' + px(x0 + Wc / 2) + ";top:" + px(ht - 5.5) + '">' + Wc + " cm</span>" +
        '<div class="hs-line" style="left:' + px(x0 + Wc + 2) + ";top:" + px(ht) + ";width:1px;height:" + px(Hc) + '"></div>' +
        '<div class="hs-line" style="left:' + px(x0 + Wc + 1.4) + ";top:" + px(ht) + ';width:' + px(1.2) + ';height:1px"></div><div class="hs-line" style="left:' + px(x0 + Wc + 1.4) + ";top:" + px(hb) + ';width:' + px(1.2) + ';height:1px"></div>' +
        '<span class="hs-lbl" style="left:' + px(x0 + Wc + 2) + ";top:" + px(ht + Hc / 2) + '">' + Hc + " cm</span></div>";
      world.innerHTML = h; tag = $("#hs-tag", world); applyTilt();
    }
    function applyTilt() { if (tag) tag.style.transform = "rotateY(" + (tx * 22).toFixed(2) + "deg) rotateX(" + (-ty * 12).toFixed(2) + "deg)"; }
    function loop() {
      tx += (nx - tx) * 0.12; ty += (ny - ty) * 0.12; applyTilt();
      if (Math.abs(nx - tx) + Math.abs(ny - ty) > 0.002 && !dead) raf = requestAnimationFrame(loop); else raf = 0;
    }
    stage.addEventListener("pointermove", function (e) {
      var r = stage.getBoundingClientRect(); nx = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1); ny = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1); if (!raf) raf = requestAnimationFrame(loop);
    });
    stage.addEventListener("pointerleave", function () { nx = 0.35; ny = -0.1; if (!raf) raf = requestAnimationFrame(loop); });
    var rb = $("#hs-ruler", el);
    rb.onclick = function () { state.rulers = !state.rulers; stage.classList.toggle("rulers-on", state.rulers); rb.classList.toggle("is-on", state.rulers); };
    groups[1].addEventListener("click", function (e) { var b = e.target.closest(".vbtn"); if (!b) return; setOn(this, b); state.ref = b.dataset.v; build(); });
    groups[2].addEventListener("click", function (e) { var b = e.target.closest(".vbtn"); if (!b) return; setOn(this, b); stage.dataset.scene = b.dataset.v; });
    var ro = new ResizeObserver(function () { if (!dead && stage.clientWidth) build(); }); ro.observe(stage);
    return { destroy: function () { dead = true; cancelAnimationFrame(raf); ro.disconnect(); } };
  }

  var VIEWERS = { "flipbook": flipbookViewer, "3d-packaging": packaging3DViewer, "flat-interactive": flatViewer, "hashtag-scale": hashtagViewer };

  renderTabs(); renderGrid(); initProfile(); initSpot();
})();
