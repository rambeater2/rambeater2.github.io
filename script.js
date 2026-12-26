/**
 * LOGIC SHOWCASE PORTFOLIO — THUẦN JAVASCRIPT (KHÔNG DÙNG THƯ VIỆN NGOÀI)
 * Gồm:
 *  - Đổ thông tin liên hệ từ PROFILE_DATA
 *  - Lọc & hiển thị lưới dự án từ PROJECTS_DATA
 *  - Gallery Lightbox: chuyển nhiều ảnh bằng mũi tên, thumbnail, phím ← / →
 *    và đóng bằng nút X, bấm ra ngoài nền tối, hoặc phím ESC
 *  - Nút sao chép Email kèm thông báo "Đã copy"
 */

(function () {
  "use strict";

  let activeFilter = "all";
  let currentProject = null;
  let currentImageIndex = 0;
  let toastTimer = null;

  // DOM helpers
  const $ = (id) => document.getElementById(id);

  // Elements
  const projectsGrid = $("projects-grid");
  const filterTabs = Array.from(document.querySelectorAll(".filter-tab"));
  const countAllEl = $("count-all");

  const lightbox = $("project-lightbox");
  const lightboxCode = $("lightbox-code");
  const lightboxCounter = $("lightbox-counter");
  const lightboxMainImg = $("lightbox-main-img");
  const lightboxThumbs = $("lightbox-thumbs");
  const lightboxTitle = $("lightbox-title");
  const lightboxDesc = $("lightbox-desc");
  const lightboxTags = $("lightbox-tags");
  const lightboxCloseBtn = $("lightbox-close-btn");
  const lightboxPrevBtn = $("lightbox-prev");
  const lightboxNextBtn = $("lightbox-next");

  const copyEmailBtn = $("copy-email-btn");
  const toastEl = $("toast");

  /* ------------------------------------------------------------------------
   * 1. NẠP THÔNG TIN HỒ SƠ & LIÊN HỆ
   * --------------------------------------------------------------------- */
  function hydrateProfile() {
    if (typeof PROFILE_DATA === "undefined") return;

    const { name, roleTag, location, zaloUrl, zaloLabel, facebookUrl, behanceUrl } =
      PROFILE_DATA;

    if ($("header-name")) $("header-name").textContent = name;
    if ($("header-role")) $("header-role").textContent = roleTag;
    if ($("hero-location")) $("hero-location").textContent = location;
    if ($("footer-name")) $("footer-name").textContent = name;
    if ($("footer-copyright-name")) $("footer-copyright-name").textContent = name;

    const zaloLink = $("footer-zalo-link");
    if (zaloLink) {
      zaloLink.href = zaloUrl || "#";
      zaloLink.textContent = zaloLabel || "Nhắn Zalo";
    }
    if ($("footer-fb-link")) $("footer-fb-link").href = facebookUrl || "#";
    if ($("footer-behance-link")) $("footer-behance-link").href = behanceUrl || "#";
  }

  /* ------------------------------------------------------------------------
   * 2. HIỂN THỊ LƯỚI DỰ ÁN & BỘ LỌC
   * --------------------------------------------------------------------- */
  function getFilteredProjects() {
    if (typeof PROJECTS_DATA === "undefined") return [];
    if (activeFilter === "all") return PROJECTS_DATA;
    return PROJECTS_DATA.filter((item) => item.category === activeFilter);
  }

  function renderProjects() {
    const items = getFilteredProjects();
    if (countAllEl && typeof PROJECTS_DATA !== "undefined") {
      countAllEl.textContent = String(PROJECTS_DATA.length);
    }

    projectsGrid.innerHTML = "";

    items.forEach((project) => {
      const coverSrc =
        Array.isArray(project.images) && project.images.length > 0
          ? project.images[0]
          : "";

      const card = document.createElement("button");
      card.type = "button";
      card.className = "project-card";
      card.setAttribute("aria-label", `Xem chi tiết dự án ${project.title}`);
      card.innerHTML = `
        <div class="card-media">
          <img
            src="${escapeAttr(coverSrc)}"
            alt="${escapeAttr(project.title)}"
            class="card-img"
            loading="lazy"
          >
        </div>
        <div class="card-body">
          <span class="card-code mono">${escapeHtml(project.code || "")}</span>
          <h3 class="card-title">${escapeHtml(project.title || "")}</h3>
          <p class="card-summary">${escapeHtml(project.summary || "")}</p>
        </div>
      `;

      card.addEventListener("click", () => openLightbox(project));
      projectsGrid.appendChild(card);
    });
  }

  function bindFilterTabs() {
    filterTabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const nextFilter = tab.dataset.filter || "all";
        if (nextFilter === activeFilter) return;

        activeFilter = nextFilter;
        filterTabs.forEach((t) => {
          const isActive = t === tab;
          t.classList.toggle("is-active", isActive);
          t.setAttribute("aria-selected", String(isActive));
        });

        renderProjects();
      });
    });
  }

  /* ------------------------------------------------------------------------
   * 3. GALLERY LIGHTBOX / MODAL
   * --------------------------------------------------------------------- */
  function openLightbox(project) {
    currentProject = project;
    currentImageIndex = 0;

    lightboxCode.textContent = project.code || "";
    lightboxTitle.textContent = project.title || "";
    lightboxDesc.textContent = project.description || project.summary || "";

    // Tags (tối đa 3 tag gọn đẹp)
    lightboxTags.innerHTML = "";
    (project.tags || []).slice(0, 4).forEach((tag) => {
      const chip = document.createElement("span");
      chip.className = "tag-chip";
      chip.textContent = tag;
      lightboxTags.appendChild(chip);
    });

    renderLightboxGallery();

    lightbox.hidden = false;
    document.body.classList.add("modal-open");
    lightboxCloseBtn.focus();
  }

  function closeLightbox() {
    if (lightbox.hidden) return;
    lightbox.hidden = true;
    document.body.classList.remove("modal-open");
    currentProject = null;
  }

  function renderLightboxGallery() {
    if (!currentProject) return;
    const images = Array.isArray(currentProject.images) ? currentProject.images : [];
    const total = images.length;

    if (total === 0) {
      lightboxMainImg.src = "";
      lightboxCounter.textContent = "0 / 0";
      lightboxThumbs.innerHTML = "";
      lightboxPrevBtn.hidden = true;
      lightboxNextBtn.hidden = true;
      return;
    }

    const src = images[currentImageIndex];
    lightboxMainImg.src = src;
    lightboxMainImg.alt = `${currentProject.title} — ảnh ${currentImageIndex + 1}`;
    lightboxCounter.textContent = `${currentImageIndex + 1} / ${total}`;

    const showNav = total > 1;
    lightboxPrevBtn.hidden = !showNav;
    lightboxNextBtn.hidden = !showNav;
    lightboxThumbs.hidden = !showNav;

    // Dải thumbnail bên dưới
    lightboxThumbs.innerHTML = "";
    images.forEach((imgSrc, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `thumb-btn${idx === currentImageIndex ? " is-active" : ""}`;
      btn.setAttribute("aria-label", `Xem ảnh ${idx + 1}`);
      btn.innerHTML = `<img src="${escapeAttr(imgSrc)}" alt="">`;
      btn.addEventListener("click", () => {
        currentImageIndex = idx;
        updateActiveImage();
      });
      lightboxThumbs.appendChild(btn);
    });
  }

  function updateActiveImage() {
    if (!currentProject) return;
    const images = currentProject.images || [];
    if (images.length === 0) return;

    lightboxMainImg.style.opacity = "0.25";
    setTimeout(() => {
      lightboxMainImg.src = images[currentImageIndex];
      lightboxMainImg.alt = `${currentProject.title} — ảnh ${currentImageIndex + 1}`;
      lightboxMainImg.style.opacity = "1";
    }, 80);

    lightboxCounter.textContent = `${currentImageIndex + 1} / ${images.length}`;

    Array.from(lightboxThumbs.querySelectorAll(".thumb-btn")).forEach((btn, idx) => {
      btn.classList.toggle("is-active", idx === currentImageIndex);
    });
  }

  function stepImage(delta) {
    if (!currentProject || !Array.isArray(currentProject.images)) return;
    const total = currentProject.images.length;
    if (total <= 1) return;
    currentImageIndex = (currentImageIndex + delta + total) % total;
    updateActiveImage();
  }

  function bindLightbox() {
    lightboxCloseBtn.addEventListener("click", closeLightbox);
    lightboxPrevBtn.addEventListener("click", () => stepImage(-1));
    lightboxNextBtn.addEventListener("click", () => stepImage(1));

    // Bấm ra ngoài hộp thoại để đóng
    lightbox.addEventListener("click", (event) => {
      if (event.target === lightbox) {
        closeLightbox();
      }
    });

    // Hỗ trợ bàn phím: ESC đóng, mũi tên trái/phải chuyển ảnh
    document.addEventListener("keydown", (event) => {
      if (lightbox.hidden) return;
      if (event.key === "Escape") {
        closeLightbox();
      } else if (event.key === "ArrowLeft") {
        stepImage(-1);
      } else if (event.key === "ArrowRight") {
        stepImage(1);
      }
    });
  }

  /* ------------------------------------------------------------------------
   * 4. SAO CHÉP EMAIL & TOAST
   * --------------------------------------------------------------------- */
  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 2200);
  }

  function bindCopyEmail() {
    if (!copyEmailBtn) return;
    copyEmailBtn.addEventListener("click", async () => {
      const email =
        typeof PROFILE_DATA !== "undefined" && PROFILE_DATA.email
          ? PROFILE_DATA.email
          : "quachkhaitrung.print@gmail.com";

      try {
        await navigator.clipboard.writeText(email);
      } catch (_err) {
        const tempInput = document.createElement("textarea");
        tempInput.value = email;
        tempInput.style.position = "fixed";
        tempInput.style.opacity = "0";
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand("copy");
        document.body.removeChild(tempInput);
      }

      showToast("Đã copy");
    });
  }

  /* ------------------------------------------------------------------------
   * TIỆN ÍCH AN TOÀN HTML
   * --------------------------------------------------------------------- */
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function escapeAttr(str) {
    return escapeHtml(str).replace(/'/g, "&#39;");
  }

  /* ------------------------------------------------------------------------
   * KHỞI CHẠY
   * --------------------------------------------------------------------- */
  hydrateProfile();
  renderProjects();
  bindFilterTabs();
  bindLightbox();
  bindCopyEmail();
})();
