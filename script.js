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
    var m = p.model, dead = false, raf = 0, ro, renderer, scene, controls;
    el.innerHTML = '<div class="vstage td-stage" id="td-stage"><div class="td-msg" id="td-msg">Đang tải khối 3D…</div></div><div class="vhint">KÉO ĐỂ XOAY · CUỘN / CHỤM ĐỂ ZOOM</div>' +
      bar([{ items: [{ id: "td-auto", text: "⏸ Dừng xoay", on: true }, { id: "td-reset", text: "↺ Reset góc nhìn" }] },
        { label: "ÁNH SÁNG", items: [{ text: "Studio dịu", data: "studio", on: true }, { text: "Đèn ấm nổi khối", data: "warm" }] }]);
    var stage = $("#td-stage", el), msg = $("#td-msg", el);

    loadThree().then(function () { if (!dead) return init(); }).catch(function (e) {
      if (!dead) msg.textContent = "Không tải được Three.js (kiểm tra mạng). Chi tiết: " + (e && e.message || "");
    });

    function init() {
      var size = m.size || [20, 20, 10], s = 3 / size[1], W = size[0] * s, H = size[1] * s, D = size[2] * s;
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.outputEncoding = THREE.sRGBEncoding; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      stage.appendChild(renderer.domElement);
      scene = new THREE.Scene();
      var camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
      var home = new THREE.Vector3(Math.max(W, D) * 1.6 + 2.2, H * 0.35 + 1, Math.max(W, D) * 2.2 + 4.5);
      camera.position.copy(home);
      controls = new THREE.OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true; controls.dampingFactor = 0.08; controls.enablePan = false;
      controls.minDistance = 4; controls.maxDistance = 16; controls.maxPolarAngle = Math.PI * 0.58;
      controls.autoRotate = true; controls.autoRotateSpeed = 2.2; controls.target.set(0, 0.2, 0);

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
        var paper = new THREE.Color(m.color || "#dddddd");
        var mat = function (t) { return new THREE.MeshStandardMaterial({ map: t || null, color: t ? 0xffffff : paper, roughness: 0.62, metalness: 0.02, side: THREE.DoubleSide }); };
        var g = new THREE.Group();
        if (m.shape === "bag") buildBag(g, mat, T, W, H, D, m); else buildBox(g, mat, T, W, H, D);
        g.traverse(function (o) { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
        scene.add(g); msg.remove();
        function resize() { var w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); }
        resize(); ro = new ResizeObserver(resize); ro.observe(stage);
        (function loop() { if (dead) return; raf = requestAnimationFrame(loop); controls.update(); renderer.render(scene, camera); })();

        var auto = $("#td-auto", el);
        auto.onclick = function () { controls.autoRotate = !controls.autoRotate; auto.textContent = controls.autoRotate ? "⏸ Dừng xoay" : "▶ Tự xoay"; auto.classList.toggle("is-on", controls.autoRotate); };
        $("#td-reset", el).onclick = function () { camera.position.copy(home); controls.target.set(0, 0.2, 0); controls.update(); };
        $(".vbar .vgroup:last-child", el).addEventListener("click", function (e) { var b = e.target.closest(".vbtn"); if (!b) return; setOn(this, b); setLight(b.dataset.v); });
        var ph = $("#td-stage", el); ph.addEventListener("pointerdown", function () { /* người dùng chủ động xoay */ });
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
    var Wc = p.widthCm || 40, Hc = p.heightCm || 20, L = p.handleCm || 18, TH = (p.thicknessMm || 5) / 10;
    var state = { rulers: false, ref: "none", scene: "bokeh" }, dead = false, raf = 0, nx = 0.35, ny = -0.1, tx = 0.35, ty = -0.1, tag;
    el.innerHTML = '<div class="vstage hs-stage" id="hs-stage" data-scene="bokeh"><div class="hs-world" id="hs-world"></div></div><div class="vhint">RÊ CHUỘT ĐỂ NGHIÊNG · 5MM FORMEX</div>' +
      bar([{ items: [{ id: "hs-ruler", text: "📏 Thước đo cm" }] },
        { label: "ĐỐI CHIẾU", items: [{ text: "Không", data: "none", on: true }, { text: "Khổ A4", data: "a4" }, { text: "Vai & tay cầm", data: "human" }] },
        { label: "NỀN", items: [{ text: "Tiệc đèn (Bokeh)", data: "bokeh", on: true }, { text: "Sự kiện sáng", data: "day" }, { text: "Nền tối", data: "dark" }] }]);
    var stage = $("#hs-stage", el), world = $("#hs-world", el), groups = el.querySelectorAll(".vgroup");

    function build() {
      var a4 = state.ref === "a4", human = state.ref === "human";
      var Hh = Math.max(66, Hc + 4 + 0.6 * L + 22), Ww = a4 ? Wc + 29.7 + 18 : Math.max(70, Wc + 16);
      var ppc = Math.min(stage.clientWidth * 0.94 / Ww, (stage.clientHeight - 20) * 0.94 / Hh);
      var x0 = a4 ? Ww - Wc - 6 : (Ww - Wc) / 2, handY = Hh - 22, hb = handY - 0.6 * L, ht = hb - Hc, px = function (v) { return (v * ppc).toFixed(2) + "px"; };
      world.style.width = px(Ww); world.style.height = px(Hh);
      var h = "";
      if (human) {
        var cx = x0 + Wc / 2;
        h += '<svg class="hs-human" style="left:' + px(cx - 23) + ";top:" + px(Hh - 62) + ";width:" + px(46) + ";height:" + px(62) + '" viewBox="0 0 460 620" fill="currentColor"><ellipse cx="230" cy="118" rx="80" ry="108"/><rect x="190" y="200" width="80" height="150"/><path d="M0 620C0 450 50 365 170 335L290 335C410 365 460 450 460 620Z"/></svg>';
      }
      var t = TH * ppc;
      h += '<div id="hs-tag" style="left:' + px(x0) + ";top:" + px(ht) + ";width:" + px(Wc) + ";height:" + px(Hc) + ';transform-style:preserve-3d;transform-origin:50% 100%">' +
        '<img class="hs-layer hs-shadow" src="' + esc(p.image) + '" alt="" style="transform:translateZ(' + (-t - 14) + 'px) translate(' + px(1.2) + "," + px(1.6) + ')">' +
        '<div class="hs-handle" style="left:' + px(Wc / 2 - 0.9) + ";top:" + px(Hc - 1) + ";width:" + px(1.8) + ";height:" + px(L + 1) + ";transform:translateZ(" + (-t * 0.5) + 'px)"></div>';
      var n = 8;
      for (var i = n - 1; i >= 1; i--) h += '<img class="hs-layer hs-edge" src="' + esc(p.image) + '" alt="" style="transform:translateZ(' + (-t * i / (n - 1)).toFixed(2) + 'px)">';
      h += '<img class="hs-layer" src="' + esc(p.image) + '" alt="' + esc(p.title) + '">';
      // Bàn tay nằm trong #hs-tag để luôn nghiêng cùng cán và ôm đúng tâm cán
      if (human) h += '<svg class="hs-hand" style="left:' + px(Wc / 2 - 4) + ";top:" + px(Hc + L * 0.55 - 4.5) + ";width:" + px(8) + ";height:" + px(9) + ";transform:translateZ(" + (t * 0.5 + 1) + 'px)" viewBox="0 0 80 90" fill="currentColor" stroke="rgba(163,200,130,.4)" stroke-width="1.5">' +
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
