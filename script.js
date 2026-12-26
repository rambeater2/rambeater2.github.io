/**
 * ============================================================================
 * SCRIPT ĐIỀU KHIỂN PORTFOLIO — VANILLA JAVASCRIPT
 * ============================================================================
 * Tự động đọc dữ liệu từ `projects-data.js`:
 * - Hiển thị thông tin cá nhân & liên hệ
 * - Render lưới dự án & lọc theo danh mục
 * - Điều khiển Modal chi tiết (chuyển Mockup/Dieline, kéo trượt Before/After AI)
 * - Nút sao chép Email kèm thông báo nhỏ "Đã copy"
 */

(function () {
  "use strict";

  // Tham chiếu DOM
  const gridEl = document.getElementById("projects-grid");
  const filterTabs = document.querySelectorAll(".filter-tab");
  const countAllEl = document.getElementById("count-all");

  // Modal DOM
  const modalEl = document.getElementById("project-modal");
  const modalCloseBtn = document.getElementById("modal-close-btn");
  const modalCloseSecondary = document.getElementById("modal-close-secondary");
  const modalContactBtn = document.getElementById("modal-contact-btn");

  const modalCodeEl = document.getElementById("modal-code");
  const modalCategoryEl = document.getElementById("modal-category");
  const modalTitleEl = document.getElementById("modal-title");
  const modalDescEl = document.getElementById("modal-desc");
  const modalSpecsListEl = document.getElementById("modal-specs-list");

  const dielineSwitchEl = document.getElementById("dieline-switch");
  const btnModeMockup = document.getElementById("btn-mode-mockup");
  const btnModeDieline = document.getElementById("btn-mode-dieline");

  const visualStageEl = document.getElementById("visual-stage");
  const modalMainImg = document.getElementById("modal-main-img");
  const modalThumbsEl = document.getElementById("modal-thumbs");

  // Before / After Slider DOM
  const compareStageEl = document.getElementById("compare-stage");
  const compareBeforeImg = document.getElementById("compare-before-img");
  const compareAfterImg = document.getElementById("compare-after-img");
  const compareBeforeLayer = document.getElementById("compare-before-layer");
  const compareBeforeLabel = document.getElementById("compare-before-label");
  const compareAfterLabel = document.getElementById("compare-after-label");
  const compareHandle = document.getElementById("compare-handle");
  const compareRange = document.getElementById("compare-range");

  // Footer & Toast DOM
  const copyEmailBtn = document.getElementById("copy-email-btn");
  const copyEmailLabel = document.getElementById("copy-email-label");
  const toastEl = document.getElementById("toast");

  let activeProject = null;
  let lastFocusedCard = null;
  let toastTimer = null;

  /**
   * 1. Nạp thông tin cá nhân từ PROFILE_DATA
   */
  function initProfile() {
    if (typeof PROFILE_DATA === "undefined") return;

    const setText = (id, text) => {
      const el = document.getElementById(id);
      if (el && text) el.textContent = text;
    };

    setText("header-name", PROFILE_DATA.name);
    setText("header-role", PROFILE_DATA.roleTag);
    setText("hero-location", PROFILE_DATA.location);
    setText("hero-cmyk", PROFILE_DATA.accentCmyk);
    setText("footer-name", PROFILE_DATA.name);
    setText("footer-copyright-name", PROFILE_DATA.name);
    setText(
      "footer-cmyk-bar",
      `CMYK XANH RÊU — ${PROFILE_DATA.accentCmyk} (${PROFILE_DATA.accentHex})`
    );

    const zaloEl = document.getElementById("footer-zalo-link");
    if (zaloEl && PROFILE_DATA.zaloUrl) zaloEl.href = PROFILE_DATA.zaloUrl;

    const fbEl = document.getElementById("footer-fb-link");
    if (fbEl && PROFILE_DATA.facebookUrl) fbEl.href = PROFILE_DATA.facebookUrl;

    const behanceEl = document.getElementById("footer-behance-link");
    if (behanceEl && PROFILE_DATA.behanceUrl) behanceEl.href = PROFILE_DATA.behanceUrl;
  }

  /**
   * 2. Lấy nhãn chế độ hiển thị nhỏ ở góc ảnh thẻ dự án
   */
  function getModeBadgeText(project) {
    if (project.mode === "dieline") return "MOCKUP / DIELINE";
    if (project.mode === "compare") return "BEFORE / AFTER AI";
    return "XEM CHI TIẾT";
  }

  /**
   * 3. Render lưới thẻ dự án theo bộ lọc
   */
  function renderProjects(filter = "all") {
    if (typeof PROJECTS_DATA === "undefined") return;

    const items =
      filter === "all"
        ? PROJECTS_DATA
        : PROJECTS_DATA.filter((p) => p.category === filter);

    if (countAllEl) {
      countAllEl.textContent = String(PROJECTS_DATA.length);
    }

    gridEl.innerHTML = "";

    items.forEach((project) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "project-card";
      card.dataset.projectId = project.id;
      card.setAttribute("aria-label", `Xem chi tiết dự án ${project.title}`);

      card.innerHTML = `
        <span class="crop-mark crop-tl" aria-hidden="true"></span>
        <span class="crop-mark crop-tr" aria-hidden="true"></span>
        <span class="crop-mark crop-bl" aria-hidden="true"></span>
        <span class="crop-mark crop-br" aria-hidden="true"></span>

        <div class="card-media">
          <img src="${project.thumbnail}" alt="${project.title}" loading="lazy">
        </div>

        <div class="card-body">
          <div class="card-top-row">
            <span class="card-code">${project.code}</span>
            <div class="card-top-right">
              <span class="card-mode-tag">${getModeBadgeText(project)}</span>
              <span class="card-arrow" aria-hidden="true">↗</span>
            </div>
          </div>
          <h3 class="card-title">${project.title}</h3>
          <p class="card-summary">${project.summary}</p>
        </div>
      `;

      card.addEventListener("click", () => openModal(project, card));
      gridEl.appendChild(card);
    });
  }

  /**
   * 4. Khởi tạo bộ lọc danh mục (Filter Tabs)
   */
  function initFilters() {
    filterTabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const filter = tab.dataset.filter || "all";

        filterTabs.forEach((t) => {
          const isSelected = t === tab;
          t.classList.toggle("is-active", isSelected);
          t.setAttribute("aria-selected", String(isSelected));
        });

        renderProjects(filter);
      });
    });
  }

  /**
   * 5. Cập nhật vị trí thanh trượt Before / After
   */
  function updateComparePosition(value) {
    const percent = Math.max(0, Math.min(100, Number(value)));
    compareBeforeLayer.style.clipPath = `inset(0 ${100 - percent}% 0 0)`;
    compareHandle.style.left = `${percent}%`;
  }

  /**
   * 6. Cập nhật ảnh chính & trạng thái active của nút Mockup / Dieline
   */
  function setDielineMode(mode) {
    if (!activeProject || activeProject.mode !== "dieline") return;

    const isDieline = mode === "dieline";
    btnModeMockup.classList.toggle("is-active", !isDieline);
    btnModeDieline.classList.toggle("is-active", isDieline);

    const targetSrc = isDieline
      ? activeProject.dielineImage
      : activeProject.mockupImage;
    modalMainImg.src = targetSrc;
    modalMainImg.alt = isDieline
      ? `Bản vẽ khuôn bế ${activeProject.title}`
      : `Mockup thành phẩm ${activeProject.title}`;

    syncActiveThumb(targetSrc);
  }

  function syncActiveThumb(currentSrc) {
    const thumbBtns = modalThumbsEl.querySelectorAll(".thumb-btn");
    thumbBtns.forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.src === currentSrc);
    });
  }

  /**
   * 7. Mở cửa sổ xem chi tiết dự án (Modal)
   */
  function openModal(project, triggerEl) {
    activeProject = project;
    lastFocusedCard = triggerEl || null;

    // Thông tin chữ
    modalCodeEl.textContent = project.code;
    modalCategoryEl.textContent = project.categoryLabel;
    modalTitleEl.textContent = project.title;
    modalDescEl.textContent = project.description;

    // Render bảng thông số in ấn (Print Specs)
    modalSpecsListEl.innerHTML = "";
    (project.specs || []).forEach((spec) => {
      const row = document.createElement("div");
      row.className = "spec-row";
      row.innerHTML = `
        <dt>${spec.label}</dt>
        <dd>${spec.value}</dd>
      `;
      modalSpecsListEl.appendChild(row);
    });

    // Reset hiển thị các vùng trực quan
    dielineSwitchEl.hidden = true;
    visualStageEl.hidden = true;
    compareStageEl.hidden = true;
    modalThumbsEl.hidden = true;
    modalThumbsEl.innerHTML = "";

    // Chế độ 1: Bao bì / Túi giấy (Mockup <-> Dieline)
    if (project.mode === "dieline") {
      dielineSwitchEl.hidden = false;
      visualStageEl.hidden = false;
      setDielineMode("mockup");
      renderThumbnails(project.gallery || [], project.mockupImage);
    }
    // Chế độ 2: Xử lý AI (Thanh trượt Before / After)
    else if (project.mode === "compare") {
      compareStageEl.hidden = false;
      compareBeforeImg.src = project.beforeImage;
      compareBeforeImg.alt = `${project.beforeLabel || "Ảnh gốc"} — ${project.title}`;
      compareAfterImg.src = project.afterImage;
      compareAfterImg.alt = `${project.afterLabel || "Sau xử lý AI"} — ${project.title}`;
      compareBeforeLabel.textContent = project.beforeLabel || "Trước";
      compareAfterLabel.textContent = project.afterLabel || "Sau";

      compareRange.value = "50";
      updateComparePosition(50);
    }
    // Chế độ 3: Gallery nhiều ảnh (Decal & Tem nhãn)
    else {
      visualStageEl.hidden = false;
      const gallery = project.gallery || [];
      const firstSrc = gallery.length > 0 ? gallery[0].src : project.thumbnail;
      modalMainImg.src = firstSrc;
      modalMainImg.alt = project.title;
      renderThumbnails(gallery, firstSrc);
    }

    // Hiện Modal
    modalEl.hidden = false;
    document.body.classList.add("modal-open");
    modalCloseBtn.focus();
  }

  /**
   * 8. Render dãy ảnh phụ (thumbnails)
   */
  function renderThumbnails(gallery, activeSrc) {
    if (!gallery || gallery.length <= 1) return;

    modalThumbsEl.hidden = false;
    gallery.forEach((item) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "thumb-btn";
      btn.dataset.src = item.src;
      if (item.src === activeSrc) btn.classList.add("is-active");

      btn.innerHTML = `
        <img src="${item.src}" alt="${item.label}">
        <span>${item.label}</span>
      `;

      btn.addEventListener("click", () => {
        modalMainImg.src = item.src;
        modalMainImg.alt = `${activeProject.title} — ${item.label}`;
        syncActiveThumb(item.src);

        // Đồng bộ lại trạng thái nút Mockup/Dieline nếu đang ở dự án túi giấy
        if (activeProject && activeProject.mode === "dieline") {
          btnModeMockup.classList.toggle("is-active", item.type === "mockup");
          btnModeDieline.classList.toggle("is-active", item.type === "dieline");
        }
      });

      modalThumbsEl.appendChild(btn);
    });
  }

  /**
   * 9. Đóng Modal
   */
  function closeModal() {
    if (modalEl.hidden) return;
    modalEl.hidden = true;
    document.body.classList.remove("modal-open");
    activeProject = null;

    if (lastFocusedCard) {
      lastFocusedCard.focus();
      lastFocusedCard = null;
    }
  }

  /**
   * 10. Sao chép Email & Hiện thông báo nhỏ "Đã copy"
   */
  function showToast(message) {
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 2200);
  }

  async function handleCopyEmail() {
    const email =
      typeof PROFILE_DATA !== "undefined" ? PROFILE_DATA.email : "";
    if (!email) return;

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(email);
      } else {
        const tempInput = document.createElement("textarea");
        tempInput.value = email;
        tempInput.style.position = "fixed";
        tempInput.style.opacity = "0";
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand("copy");
        document.body.removeChild(tempInput);
      }

      copyEmailLabel.textContent = "Đã copy!";
      showToast(`Đã copy: ${email}`);
      setTimeout(() => {
        copyEmailLabel.textContent = "Sao chép Email";
      }, 2200);
    } catch {
      showToast(email);
    }
  }

  /**
   * 11. Gắn sự kiện tương tác
   */
  function initEvents() {
    btnModeMockup.addEventListener("click", () => setDielineMode("mockup"));
    btnModeDieline.addEventListener("click", () => setDielineMode("dieline"));

    compareRange.addEventListener("input", (e) => {
      updateComparePosition(e.target.value);
    });

    modalCloseBtn.addEventListener("click", closeModal);
    modalCloseSecondary.addEventListener("click", closeModal);
    modalContactBtn.addEventListener("click", closeModal);

    // Bấm ra ngoài vùng dialog để đóng
    modalEl.addEventListener("click", (e) => {
      if (e.target === modalEl) closeModal();
    });

    // Đóng bằng phím ESC
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !modalEl.hidden) {
        closeModal();
      }
    });

    if (copyEmailBtn) {
      copyEmailBtn.addEventListener("click", handleCopyEmail);
    }
  }

  // Khởi chạy
  initProfile();
  renderProjects("all");
  initFilters();
  initEvents();
})();
