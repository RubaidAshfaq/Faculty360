(function () {
  "use strict";

  const STORAGE_KEYS = {
    session: "faap_session_v2",
    activities: "faap_activities_v3",
  };

  const state = {
    session: loadJson(STORAGE_KEYS.session, null),
    activities: loadActivities(),
    loginRole: "faculty",
    loginFacultyId: "ASCO-02",
    pendingCategoryAfterLogin: null,
    activeTab: null,
    selectedMonth: "All Months",
    selectedCategory: "ALL",
    adminCategory: "ALL",
    facultyStatusFilter: "ALL",
    facultySearch: "",
    adminStatusFilter: "PENDING",
    adminSearch: "",
    directorySearch: "",
    directoryDesignation: "All",
    editingId: null,
    formCategoryId: ACTIVITY_CATEGORIES[0].id,
    formEvidenceDataUrl: null,
    formEvidenceLabel: "",
  };

  const el = (id) => document.getElementById(id);

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      showToast("Storage limit reached — try removing large attachments.");
    }
  }

  function loadActivities() {
    const saved = loadJson(STORAGE_KEYS.activities, null);
    if (Array.isArray(saved) && saved.length > 0) return saved;
    saveJson(STORAGE_KEYS.activities, INITIAL_ACTIVITIES);
    return structuredClone(INITIAL_ACTIVITIES);
  }

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getInitials(name) {
    const parts = String(name || "")
      .replace(/^(Prof\.|Dr\.|Ms\.|Mr\.|Col\.)\s*/gi, "")
      .replace(/\([^)]*\)/g, " ")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    return (parts[0] || "AS").slice(0, 2).toUpperCase();
  }

  function getFacultyById(id) {
    return FACULTY_DIRECTORY.find((m) => m.id === id) || null;
  }

  function getCategory(id) {
    return ACTIVITY_CATEGORIES.find((c) => c.id === id) || ACTIVITY_CATEGORIES[0];
  }

  function getStatusPill(statusKey) {
    const m = STATUS_META[statusKey] || STATUS_META.PENDING;
    return `<span class="pill ${m.pill}"><span class="material-symbols-outlined" style="font-size:13px;" aria-hidden="true">${m.icon}</span>${esc(m.label)}</span>`;
  }

  function renderAvatarHtml(name, color, photoUrl, sizeClass = "") {
    const initials = getInitials(name);
    if (photoUrl) {
      return `
        <div class="avatar ${sizeClass}" style="background:${esc(color)}22;color:${esc(color)};border:2px solid ${esc(color)};">
          <img src="${esc(photoUrl)}" alt="${esc(name)}" referrerpolicy="no-referrer" loading="lazy" data-fallback-initials="${esc(initials)}">
        </div>`;
    }
    return `<div class="avatar ${sizeClass}" style="background:${esc(color)}22;color:${esc(color)};border:2px solid ${esc(color)};">${esc(initials)}</div>`;
  }

  function hydratePhotoFallbacks(root = document) {
    root.querySelectorAll("img[data-fallback-initials]").forEach((img) => {
      if (img.dataset.bound) return;
      img.dataset.bound = "1";
      img.addEventListener("error", () => {
        const parent = img.parentElement;
        if (!parent) return;
        const initials = img.dataset.fallbackInitials || "AS";
        img.remove();
        if (!parent.querySelector(".faculty-tile-fallback")) {
          const span = document.createElement("span");
          span.textContent = initials;
          if (parent.classList.contains("faculty-tile-photo-wrap")) {
            span.className = "faculty-tile-fallback";
          }
          parent.prepend(span);
        }
      });
    });
  }

  let toastTimer = null;
  function showToast(msg) {
    const node = el("toast");
    node.textContent = msg;
    node.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      node.hidden = true;
    }, 2600);
  }

  /* =========================================================
     DYNAMIC CREATIVE LOADING PAGE
     ========================================================= */
  let loaderRaf = null;
  let loaderProgressTimer = null;

  function stopLoaderEffects() {
    if (loaderRaf) {
      cancelAnimationFrame(loaderRaf);
      loaderRaf = null;
    }
    if (loaderProgressTimer) {
      clearInterval(loaderProgressTimer);
      loaderProgressTimer = null;
    }
  }

  function startLoaderCanvas() {
    const canvas = el("loaderCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();

    const palette = ["#66B2FF", "#A5A4F3", "#5EEAD4", "#7DD3FC"];
    const nodes = Array.from({ length: reduced ? 16 : 38 }, (_, i) => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.45,
      vy: (Math.random() - 0.5) * 0.45,
      r: 1.5 + Math.random() * 2,
      color: palette[i % palette.length],
    }));

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        a.x += a.vx;
        a.y += a.vy;
        if (a.x < 0 || a.x > canvas.width) a.vx *= -1;
        if (a.y < 0 || a.y > canvas.height) a.vy *= -1;

        ctx.beginPath();
        ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
        ctx.fillStyle = a.color;
        ctx.fill();

        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          if (dist < 130) {
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = `rgba(102, 178, 255, ${(1 - dist / 130) * 0.16})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }
      if (!reduced) {
        loaderRaf = requestAnimationFrame(draw);
      }
    };
    draw();
  }

  function finishSplashLoader() {
    const splash = el("splashLoader");
    if (!splash || splash.hidden) return;
    stopLoaderEffects();
    splash.classList.add("is-leaving");
    setTimeout(() => {
      splash.hidden = true;
      splash.classList.remove("is-leaving");
    }, 420);
  }

  function runSplashLoader(durationMs = 2100) {
    const splash = el("splashLoader");
    const matrix = el("loaderTileMatrix");
    const bar = el("loaderProgressBar");
    const pct = el("loaderPercent");
    const statusText = el("loaderStatusText");
    const trackLabel = el("loaderTrackLabel");
    if (!splash || !matrix) return;

    stopLoaderEffects();
    splash.hidden = false;
    splash.classList.remove("is-leaving");

    matrix.innerHTML = ACTIVITY_CATEGORIES.map(
      (cat, idx) =>
        `<div class="matrix-tile" data-matrix-idx="${idx}" style="--tile-color:${esc(cat.color)};" title="${esc(cat.label)}">
           <span class="material-symbols-outlined">${esc(cat.icon)}</span>
         </div>`,
    ).join("");

    const messages = [
      "Initializing dark tile workspace…",
      "Loading 26 official ASCO Noida faculty profiles…",
      "Syncing 12 academic reporting tabs…",
      "Ready — opening ASCO Portal.",
    ];

    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const total = reduced ? 320 : durationMs;
    const started = performance.now();
    startLoaderCanvas();

    const tick = () => {
      const elapsed = performance.now() - started;
      const ratio = Math.min(1, elapsed / total);
      const percent = Math.round(ratio * 100);
      bar.style.width = `${percent}%`;
      pct.textContent = `${percent}%`;

      const litCount = Math.floor(ratio * ACTIVITY_CATEGORIES.length);
      matrix.querySelectorAll(".matrix-tile").forEach((tile, idx) => {
        tile.classList.toggle("lit", idx < litCount || ratio >= 1);
      });

      const msgIdx = Math.min(messages.length - 1, Math.floor(ratio * messages.length));
      statusText.textContent = messages[msgIdx];
      trackLabel.textContent = `${Math.min(ACTIVITY_CATEGORIES.length, litCount)}/12 tracks · ${FACULTY_DIRECTORY.length} faculty`;

      if (ratio >= 1) {
        clearInterval(loaderProgressTimer);
        loaderProgressTimer = null;
        setTimeout(finishSplashLoader, reduced ? 80 : 260);
      }
    };

    tick();
    loaderProgressTimer = setInterval(tick, 45);
  }

  /* =========================================================
     BENTO LOGIN VIEW
     ========================================================= */
  function hydrateQuickFillPhotos() {
    const fMember = getFacultyById("ASCO-02");
    const aMember = getFacultyById("ASCO-01");
    const fNode = el("quickFacultyAvatar");
    const aNode = el("quickAdminAvatar");
    if (fMember && fNode) {
      fNode.outerHTML = renderAvatarHtml(fMember.name, fMember.color, fMember.photoUrl, "sm");
    }
    if (aMember && aNode) {
      aNode.outerHTML = renderAvatarHtml(aMember.name, aMember.color, aMember.photoUrl, "sm");
    }
    hydratePhotoFallbacks(el("loginView"));
  }

  function hydrateLoginBento() {
    el("loginFacultyCount").textContent = String(FACULTY_DIRECTORY.length);
    el("loginTrackCount").textContent = String(ACTIVITY_CATEGORIES.length);
    el("loginLogCount").textContent = String(state.activities.length);

    // 8 featured faculty portrait tiles + "+18" tile
    const featuredIds = ["ASCO-01", "ASCO-02", "ASCO-03", "ASCO-04", "ASCO-06", "ASCO-08", "ASCO-09", "ASCO-14"];
    const featured = featuredIds.map((id) => getFacultyById(id)).filter(Boolean);
    const remaining = Math.max(0, FACULTY_DIRECTORY.length - featured.length);
    el("loginPortraitMosaic").innerHTML =
      featured
        .map(
          (m) => `
          <button type="button" class="mosaic-avatar-btn" data-quick-member="${esc(m.id)}" title="${esc(m.name)} (${esc(m.id)})" style="border-color:${esc(m.color)}66;">
            <img src="${esc(m.photoUrl)}" alt="${esc(m.name)}" referrerpolicy="no-referrer" loading="lazy" data-fallback-initials="${esc(getInitials(m.name))}">
          </button>`,
        )
        .join("") +
      `<button type="button" class="mosaic-avatar-btn mosaic-more-btn" id="mosaicMoreBtn" title="Browse all ${FACULTY_DIRECTORY.length} faculty tiles">+${remaining}</button>`;

    el("mosaicMoreBtn")?.addEventListener("click", openLoginDirectoryModal);

    // 12 activity reporting track preview tiles
    el("loginTrackGrid").innerHTML = ACTIVITY_CATEGORIES.map((cat) => {
      const count = state.activities.filter((a) => a.categoryId === cat.id).length;
      return `
        <button type="button" class="track-mini-tile" data-preview-track="${esc(cat.id)}" style="--tile-color:${esc(cat.color)};">
          <div class="track-mini-icon" style="background:${esc(cat.color)}22;color:${esc(cat.color)};">
            <span class="material-symbols-outlined">${esc(cat.icon)}</span>
          </div>
          <div class="track-mini-copy">
            <div class="track-mini-name">${esc(cat.label)}</div>
            <div class="track-mini-count font-mono">${count} log${count === 1 ? "" : "s"}</div>
          </div>
        </button>`;
    }).join("");

    hydratePhotoFallbacks(el("loginView"));
  }

  function selectLoginRole(role) {
    state.loginRole = role;
    const isFaculty = role === "faculty";
    state.loginFacultyId = isFaculty ? "ASCO-02" : "ASCO-01";
    el("roleFacultyBtn").setAttribute("aria-selected", String(isFaculty));
    el("roleAdminBtn").setAttribute("aria-selected", String(!isFaculty));
    el("emailInput").value = isFaculty ? "psachdeva@amity.edu" : "director.asco@amity.edu";
    el("loginBtnLabel").textContent = isFaculty ? "Sign In as Faculty" : "Sign In as Admin";
    el("quickFacultyBtn").classList.toggle("selected", isFaculty);
    el("quickAdminBtn").classList.toggle("selected", !isFaculty);
    el("loginError").hidden = true;
  }

  function fillDemo(role, facultyId) {
    const member = getFacultyById(facultyId);
    selectLoginRole(role);
    if (member) {
      state.loginFacultyId = member.id;
      el("emailInput").value = member.email;
    }
    el("passwordInput").value = ASCO_DEMO_PASSWORD;
  }

  function handleLoginSubmit(e) {
    e.preventDefault();
    const email = el("emailInput").value.trim().toLowerCase();
    const password = el("passwordInput").value.trim();

    if (!email.endsWith("@amity.edu") || password !== ASCO_DEMO_PASSWORD) {
      el("loginError").hidden = false;
      return;
    }

    const match = FACULTY_DIRECTORY.find((m) => m.email.toLowerCase() === email);
    let user = null;
    if (state.loginRole === "admin") {
      user = match && match.isAdmin
        ? match
        : email === "director.asco@amity.edu" || email === "admin@amity.edu"
          ? FACULTY_DIRECTORY[0]
          : null;
    } else {
      user = match || null;
    }

    if (!user) {
      el("loginError").hidden = false;
      return;
    }

    state.session = {
      role: state.loginRole,
      email: user.email,
      facultyId: user.id,
      facultyName: user.name,
      designation: user.designation,
      department: "Amity School of Communication, Noida",
      color: user.color,
      photoUrl: user.photoUrl,
      loggedInAt: new Date().toISOString(),
    };
    saveJson(STORAGE_KEYS.session, state.session);
    state.selectedMonth = "All Months";
    if (state.pendingCategoryAfterLogin) {
      if (state.session.role === "admin") {
        state.adminCategory = state.pendingCategoryAfterLogin;
        state.adminStatusFilter = "ALL";
        state.activeTab = "admin_reviews";
      } else {
        state.selectedCategory = state.pendingCategoryAfterLogin;
        state.activeTab = "faculty_home";
      }
      state.pendingCategoryAfterLogin = null;
    } else {
      state.selectedCategory = "ALL";
      state.adminCategory = "ALL";
      state.activeTab = state.session.role === "admin" ? "admin_home" : "faculty_home";
    }
    renderApp();
  }

  function signOut() {
    state.session = null;
    state.editingId = null;
    localStorage.removeItem(STORAGE_KEYS.session);
    hydrateLoginBento();
    renderApp();
  }

  /* =========================================================
     MODAL & FACULTY PHOTO TILES
     ========================================================= */
  function openModal(html) {
    el("modalPanel").innerHTML = html;
    el("modalRoot").hidden = false;
    hydratePhotoFallbacks(el("modalPanel"));
  }

  function closeModal() {
    el("modalRoot").hidden = true;
    el("modalPanel").innerHTML = "";
  }

  function renderFacultyPhotoTile(member, attrName, badgeText = null) {
    const initials = getInitials(member.name);
    return `
      <button type="button" class="apple-tile faculty-tile" ${attrName}="${esc(member.id)}">
        <div class="faculty-tile-photo-wrap" style="color:${esc(member.color)};">
          <img src="${esc(member.photoUrl)}" alt="${esc(member.name)}" referrerpolicy="no-referrer" loading="lazy" data-fallback-initials="${esc(initials)}">
          <div class="faculty-tile-badges">
            <span class="pill font-mono">${esc(member.id)}</span>
            ${badgeText !== null ? `<span class="pill font-mono">${esc(badgeText)}</span>` : ""}
          </div>
        </div>
        <div class="faculty-tile-body">
          <h4 class="faculty-tile-name">${esc(member.name)}</h4>
          <p class="faculty-tile-desig">${esc(member.designation)}</p>
          <p class="faculty-tile-spec">${esc(member.specialization)}</p>
          <p class="faculty-tile-email font-mono">${esc(member.email)}</p>
        </div>
      </button>`;
  }

  function openLoginDirectoryModal() {
    const renderGrid = (query = "") => {
      const q = query.trim().toLowerCase();
      const filtered = FACULTY_DIRECTORY.filter(
        (m) =>
          !q ||
          m.name.toLowerCase().includes(q) ||
          m.email.toLowerCase().includes(q) ||
          m.id.toLowerCase().includes(q) ||
          m.designation.toLowerCase().includes(q) ||
          m.specialization.toLowerCase().includes(q),
      );
      return filtered.map((m) => renderFacultyPhotoTile(m, "data-pick-member")).join("");
    };

    openModal(`
      <div class="section-header">
        <div>
          <h3>Official ASCO Faculty (${FACULTY_DIRECTORY.length})</h3>
          <p style="margin:2px 0 0;font-size:12px;color:var(--on-surface-variant);">Select any faculty tile to quick-fill sign-in credentials.</p>
        </div>
        <button class="icon-btn" type="button" data-close-modal aria-label="Close"><span class="material-symbols-outlined">close</span></button>
      </div>
      <input id="loginDirSearch" class="input" type="search" placeholder="Search name, ID, designation, or specialization">
      <div id="loginDirList" class="faculty-tiles-grid" style="max-height:58vh;overflow-y:auto;padding:2px;">
        ${renderGrid()}
      </div>
    `);

    el("loginDirSearch").addEventListener("input", (e) => {
      el("loginDirList").innerHTML = renderGrid(e.target.value);
      hydratePhotoFallbacks(el("loginDirList"));
    });
  }

  /* =========================================================
     NAVIGATION
     ========================================================= */
  function getTabs() {
    if (state.session.role === "admin") {
      const pending = state.activities.filter((a) => a.status === "PENDING").length;
      return [
        { id: "admin_home", label: "Overview", icon: "dashboard" },
        { id: "admin_reviews", label: "Reviews", icon: "fact_check", badge: pending },
        { id: "admin_directory", label: "Faculty", icon: "grid_view" },
        { id: "profile", label: "Profile", icon: "person" },
      ];
    }
    return [
      { id: "faculty_home", label: "Overview", icon: "dashboard" },
      { id: "faculty_log", label: "Log Activity", icon: "add_circle" },
      { id: "faculty_submissions", label: "Submissions", icon: "folder_copy" },
      { id: "profile", label: "Profile", icon: "person" },
    ];
  }

  function renderNav() {
    const tabs = getTabs();
    el("topRoleBadge").textContent = state.session.role === "admin" ? "Admin" : "Faculty";

    el("sidebarNav").innerHTML = tabs
      .map(
        (t) => `
        <button class="nav-item ${state.activeTab === t.id ? "active" : ""}" type="button" data-nav="${t.id}">
          <span class="material-symbols-outlined" aria-hidden="true">${t.icon}</span>
          <span>${esc(t.label)}</span>
          ${t.badge ? `<span class="nav-badge">${t.badge}</span>` : ""}
        </button>`,
      )
      .join("");

    el("bottomNav").innerHTML = tabs
      .map(
        (t) => `
        <button class="bottom-nav-btn ${state.activeTab === t.id ? "active" : ""}" type="button" data-nav="${t.id}">
          <span class="material-symbols-outlined" aria-hidden="true">${t.icon}</span>
          <span>${esc(t.label)}</span>
        </button>`,
      )
      .join("");
  }

  /* =========================================================
     SHARED TILE RENDERERS
     ========================================================= */
  function renderMonthChips() {
    return `<div class="chip-row">${ACADEMIC_MONTHS.map(
      (m) =>
        `<button class="chip ${state.selectedMonth === m ? "active" : ""}" type="button" data-month="${esc(m)}">${esc(m.replace(" 2026", " '26"))}</button>`,
    ).join("")}</div>`;
  }

  function renderKpi(label, value, sub, icon, color) {
    return `
      <div class="apple-tile kpi-card">
        <div class="kpi-top">
          <span>${esc(label)}</span>
          <span class="kpi-icon" style="background:${color}22;color:${color};">
            <span class="material-symbols-outlined" style="font-size:16px;" aria-hidden="true">${icon}</span>
          </span>
        </div>
        <div class="kpi-value">${esc(value)}</div>
        <div class="kpi-sub" style="color:${color};">${esc(sub)}</div>
      </div>`;
  }

  function renderCategoryTabsPanel(scopedActivities, activeCategoryId, attrName, options = {}) {
    const counts = ACTIVITY_CATEGORIES.map((c) => ({
      cat: c,
      count: scopedActivities.filter((a) => a.categoryId === c.id).length,
    }));
    const maxCount = Math.max(1, ...counts.map((x) => x.count));
    const heading = options.heading || "Activity Reporting Tabs (12)";
    const subtitle = options.subtitle || "Select any tab tile to filter the grid below.";
    const showAll = options.showAll !== false;
    const showQuickLog = Boolean(options.showQuickLog);

    return `
      <section class="apple-tile tabs-panel">
        <div class="section-header">
          <div>
            <h3>${esc(heading)}</h3>
            <p class="tile-caption">${esc(subtitle)}</p>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            ${activeCategoryId !== "ALL" && showAll ? `<button type="button" class="btn btn-ghost" style="font-size:12px;" ${attrName}="ALL">Show all</button>` : ""}
            ${showQuickLog && activeCategoryId !== "ALL" ? `<button type="button" class="btn btn-primary" style="min-height:36px;padding:6px 12px;font-size:12px;" data-log-in-category="${esc(activeCategoryId)}"><span class="material-symbols-outlined" style="font-size:15px;">add</span>Log in this tab</button>` : ""}
          </div>
        </div>
        <div class="tabs-grid-12">
          ${
            showAll
              ? `<button type="button" class="tab-tile ${activeCategoryId === "ALL" ? "active" : ""}" ${attrName}="ALL" style="--tile-color:#66B2FF;">
                   <div class="tab-tile-top">
                     <div class="tab-tile-icon" style="background:rgba(102,178,255,0.18);color:#66B2FF;">
                       <span class="material-symbols-outlined">grid_view</span>
                     </div>
                     <span class="tab-tile-count" style="color:#66B2FF;">${scopedActivities.length}</span>
                   </div>
                   <div class="tab-tile-label">All 12 Tabs</div>
                   <div class="bar-track"><div class="bar-fill" style="width:100%;background:#66B2FF;"></div></div>
                 </button>`
              : ""
          }
          ${counts
            .map(
              ({ cat, count }) => `
              <button type="button" class="tab-tile ${activeCategoryId === cat.id ? "active" : ""}" ${attrName}="${esc(cat.id)}" style="--tile-color:${esc(cat.color)};">
                <div class="tab-tile-top">
                  <div class="tab-tile-icon" style="background:${esc(cat.color)}22;color:${esc(cat.color)};">
                    <span class="material-symbols-outlined">${esc(cat.icon)}</span>
                  </div>
                  <span class="tab-tile-count" style="color:${count > 0 ? esc(cat.color) : "var(--outline)"};">${count}</span>
                </div>
                <div class="tab-tile-label">${esc(cat.label)}</div>
                <div class="bar-track"><div class="bar-fill" style="width:${count ? Math.max(12, (count / maxCount) * 100) : 0}%;background:${esc(cat.color)};"></div></div>
              </button>`,
            )
            .join("")}
        </div>
      </section>`;
  }

  function renderGuestInfoGrid(rec) {
    if (rec.categoryId !== "INDUSTRY_GUEST_MONTH") return "";
    if (!rec.guestName && !rec.guestAffiliation && !rec.eventOrClass && !rec.guestDate) return "";
    return `
      <div class="guest-info-grid">
        <div class="guest-info-cell">
          <span>Guest Name</span>
          <span title="${esc(rec.guestName || "—")}">${esc(rec.guestName || "—")}</span>
        </div>
        <div class="guest-info-cell">
          <span>Affiliation</span>
          <span title="${esc(rec.guestAffiliation || "—")}">${esc(rec.guestAffiliation || "—")}</span>
        </div>
        <div class="guest-info-cell">
          <span>Event / Class</span>
          <span title="${esc(rec.eventOrClass || "—")}">${esc(rec.eventOrClass || "—")}</span>
        </div>
        <div class="guest-info-cell">
          <span>Visit Date</span>
          <span class="font-mono">${esc(rec.guestDate || rec.activityDate || "—")}</span>
        </div>
      </div>`;
  }

  function renderActivityTile(rec, showFaculty, showQuickApprove) {
    const cat = getCategory(rec.categoryId);
    const hasRemarks = rec.adminRemarks && rec.adminRemarks.trim().length > 0;
    const isRev = rec.status === "NEEDS_REVISION";
    const fac = getFacultyById(rec.facultyId);

    return `
      <article class="apple-tile activity-card" data-open-activity="${rec.id}">
        <div class="activity-head">
          <div style="display:flex;align-items:center;gap:10px;min-width:0;">
            <div style="width:36px;height:36px;border-radius:10px;background:${cat.color}22;color:${cat.color};display:flex;align-items:center;justify-content:center;flex-shrink:0;">
              <span class="material-symbols-outlined" style="font-size:19px;" aria-hidden="true">${cat.icon}</span>
            </div>
            <div style="min-width:0;">
              <div style="font-size:11px;font-weight:600;color:${cat.color};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:170px;" title="${esc(cat.label)}">${esc(cat.shortLabel)}</div>
              <div class="font-mono" style="font-size:11px;color:var(--on-surface-variant);">${esc(rec.activityDate)}</div>
            </div>
          </div>
          ${getStatusPill(rec.status)}
        </div>
        <h4 class="activity-title">${esc(rec.title)}</h4>
        <p class="activity-venue">${esc(rec.venueOrJournal)}</p>
        ${renderGuestInfoGrid(rec)}
        ${
          showFaculty
            ? `<div style="display:flex;align-items:center;gap:8px;font-size:12px;">
                 ${renderAvatarHtml(rec.facultyName, rec.facultyColor, fac?.photoUrl || "", "sm")}
                 <div style="min-width:0;">
                   <div style="font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(rec.facultyName)}</div>
                   <div style="font-size:11px;color:var(--on-surface-variant);">${esc(rec.facultyDesignation)} · <span class="font-mono">${esc(rec.facultyId)}</span></div>
                 </div>
               </div>`
            : ""
        }
        ${
          hasRemarks
            ? `<div class="remarks-box" style="background:${isRev ? "var(--error-container)" : "var(--success-container)"};color:${isRev ? "var(--on-error-container)" : "var(--on-success-container)"};">
                 <span class="material-symbols-outlined" style="font-size:15px;flex-shrink:0;">rate_review</span>
                 <span>${esc(rec.adminRemarks)}</span>
               </div>`
            : ""
        }
        <div class="meta-row">
          <span class="meta-chip"><span class="material-symbols-outlined" style="font-size:12px;">verified</span>${esc(rec.indexingLevel)}</span>
          <span class="meta-chip"><span class="material-symbols-outlined" style="font-size:12px;">calendar_today</span>${esc(rec.academicMonth)}</span>
          ${rec.evidenceLabel ? `<span class="meta-chip" style="color:var(--primary);"><span class="material-symbols-outlined" style="font-size:12px;">attach_file</span>${esc(rec.evidenceLabel)}</span>` : ""}
        </div>
        ${
          showQuickApprove && rec.status === "PENDING"
            ? `<div class="card-actions">
                 <button type="button" class="btn btn-outline" style="flex:1;min-height:38px;padding:6px 10px;" data-open-activity="${rec.id}">Review</button>
                 <button type="button" class="btn btn-primary" style="flex:1;min-height:38px;padding:6px 10px;" data-quick-approve="${rec.id}">
                   <span class="material-symbols-outlined" style="font-size:16px;">check_circle</span>Approve
                 </button>
               </div>`
            : ""
        }
      </article>`;
  }

  function renderEmpty(message) {
    return `
      <div class="apple-tile empty-state">
        <div style="width:52px;height:52px;border-radius:12px;background:var(--primary-container);color:var(--primary);display:flex;align-items:center;justify-content:center;">
          <span class="material-symbols-outlined" style="font-size:26px;">description</span>
        </div>
        <h4 style="margin:4px 0 0;font-size:16px;">No tiles in this tab yet</h4>
        <p style="margin:0;font-size:13px;color:var(--on-surface-variant);max-width:360px;">${esc(message)}</p>
      </div>`;
  }

  /* =========================================================
     WORKSPACE VIEWS
     ========================================================= */
  function renderFacultyHome() {
    const s = state.session;
    const fac = getFacultyById(s.facultyId);
    const mine = state.activities.filter(
      (a) => a.facultyId === s.facultyId && (state.selectedMonth === "All Months" || a.academicMonth === state.selectedMonth),
    );
    const filtered = state.selectedCategory === "ALL" ? mine : mine.filter((a) => a.categoryId === state.selectedCategory);
    const approved = mine.filter((a) => a.status === "APPROVED").length;
    const pending = mine.filter((a) => a.status === "PENDING").length;
    const revisions = mine.filter((a) => a.status === "NEEDS_REVISION").length;
    const activeCatLabel = state.selectedCategory === "ALL" ? "Recent Activity Tiles" : getCategory(state.selectedCategory).label;

    return `
      <section class="hero-banner">
        <div class="hero-left">
          ${renderAvatarHtml(s.facultyName, s.color, fac?.photoUrl || s.photoUrl || "")}
          <div>
            <span class="pill pill-primary font-mono">${esc(s.facultyId)} · AY 2026–2027</span>
            <h2>${esc(s.facultyName)}</h2>
            <p>${esc(s.designation)} · ${esc(s.department)}</p>
          </div>
        </div>
        <button class="btn btn-primary" type="button" data-nav="faculty_log">
          <span class="material-symbols-outlined" style="font-size:18px;">add</span>Log Activity
        </button>
      </section>

      ${renderMonthChips()}

      <div class="kpi-grid">
        ${renderKpi("Logged Activities", mine.length, state.selectedMonth === "All Months" ? "AY 2026–2027" : state.selectedMonth, "assessment", "#66B2FF")}
        ${renderKpi("Approved", approved, "Verified by Director", "check_circle", "#86EFAC")}
        ${renderKpi("Pending Review", pending, "Awaiting sign-off", "pending_actions", "#FCD34D")}
        ${renderKpi("Needs Revision", revisions, revisions > 0 ? "Action requested" : "All clear", "warning", revisions > 0 ? "#FCA5A5" : "#7DD3FC")}
      </div>

      ${renderCategoryTabsPanel(mine, state.selectedCategory, "data-fcat", {
        heading: "Your 12 Activity Reporting Tabs",
        subtitle: "Click any tile to filter your submissions or log directly inside that tab.",
        showQuickLog: true,
      })}

      <div class="section-header">
        <h3 style="margin:0;">${esc(activeCatLabel)} <span class="pill pill-neutral font-mono" style="margin-left:6px;">${filtered.length}</span></h3>
        <button class="btn btn-ghost" type="button" data-nav="faculty_submissions">Open Submissions <span class="material-symbols-outlined" style="font-size:16px;">arrow_forward</span></button>
      </div>

      <div class="tiles-grid">
        ${
          filtered.length
            ? filtered.map((r) => renderActivityTile(r, false, false)).join("")
            : renderEmpty("No entries logged in this tab for the selected month yet. Click 'Log in this tab' above to add one.")
        }
      </div>
    `;
  }

  function renderFacultyLog() {
    const editing = state.editingId ? state.activities.find((a) => a.id === state.editingId) : null;
    if (editing && state.formEvidenceLabel === "" && !state.formEvidenceDataUrl) {
      state.formEvidenceLabel = editing.evidenceLabel || "";
      state.formEvidenceDataUrl = editing.evidenceDataUrl || null;
    }
    const activeCatId = state.formCategoryId || (editing ? editing.categoryId : ACTIVITY_CATEGORIES[0].id);
    const cat = getCategory(activeCatId);
    const today = new Date().toISOString().slice(0, 10);

    return `
      <div class="section-header">
        <div>
          <h2 class="font-display" style="margin:0;font-size:24px;">${editing ? "Edit Activity Submission" : "Log Academic Activity"}</h2>
          <p style="margin:4px 0 0;font-size:13px;color:var(--on-surface-variant);">Choose one of the 12 reporting tab tiles below, then enter your submission details.</p>
        </div>
        ${editing ? `<button class="btn btn-ghost" type="button" id="cancelEditBtn">Cancel</button>` : ""}
      </div>

      <section class="apple-tile tabs-panel">
        <div class="section-header">
          <div>
            <h3>1. Choose Reporting Tab Tile</h3>
            <p class="tile-caption">Currently selected: <strong style="color:${esc(cat.color)};">${esc(cat.label)}</strong></p>
          </div>
          <span class="pill pill-neutral font-mono">12 Tabs</span>
        </div>
        <div class="tabs-grid-12" id="logCategoryGrid">
          ${ACTIVITY_CATEGORIES.map(
            (c) => `
            <button type="button" class="tab-tile ${activeCatId === c.id ? "active" : ""}" data-select-log-cat="${esc(c.id)}" style="--tile-color:${esc(c.color)};">
              <div class="tab-tile-top">
                <div class="tab-tile-icon" style="background:${esc(c.color)}22;color:${esc(c.color)};">
                  <span class="material-symbols-outlined">${esc(c.icon)}</span>
                </div>
                ${activeCatId === c.id ? `<span class="material-symbols-outlined" style="font-size:16px;color:${esc(c.color)};">check_circle</span>` : ""}
              </div>
              <div class="tab-tile-label">${esc(c.label)}</div>
            </button>`,
          ).join("")}
        </div>
      </section>

      <form id="activityForm" class="apple-tile section-card">
        <input type="hidden" id="actCategory" value="${esc(activeCatId)}">
        <div class="section-header">
          <div style="display:flex;align-items:center;gap:10px;">
            <div style="width:36px;height:36px;border-radius:10px;background:${esc(cat.color)}22;color:${esc(cat.color)};display:flex;align-items:center;justify-content:center;">
              <span class="material-symbols-outlined">${esc(cat.icon)}</span>
            </div>
            <div>
              <h3>2. ${esc(cat.label)}</h3>
              <p class="tile-caption">Fill in the required details for this tab tile</p>
            </div>
          </div>
        </div>

        <div class="form-grid">
          <label class="field form-full">
            <span class="field-label">${esc(cat.titleLabel)} *</span>
            <input id="actTitle" class="input" required value="${esc(editing?.title || "")}" placeholder="${esc(cat.titlePlaceholder)}">
          </label>

          ${
            cat.hasGuestFields
              ? `<div class="guest-section-tile">
                   <div style="display:flex;align-items:center;gap:8px;">
                     <span class="material-symbols-outlined" style="color:var(--tertiary);font-size:19px;">record_voice_over</span>
                     <strong style="font-size:13.5px;color:var(--tertiary);">Industry Guest Details (Required)</strong>
                   </div>
                   <div class="form-grid">
                     <label class="field">
                       <span class="field-label">Name of the Guest *</span>
                       <input id="actGuestName" class="input" required value="${esc(editing?.guestName || "")}" placeholder="e.g., Mr. Rohan Kapoor">
                     </label>
                     <label class="field">
                       <span class="field-label">Guest Affiliation / Organization *</span>
                       <input id="actGuestAffiliation" class="input" required value="${esc(editing?.guestAffiliation || "")}" placeholder="e.g., VP Strategy, Ogilvy India">
                     </label>
                     <label class="field">
                       <span class="field-label">Event / Class *</span>
                       <input id="actEventOrClass" class="input" required value="${esc(editing?.eventOrClass || "")}" placeholder="e.g., BA (J&MC) Sem V — Newsroom Lab">
                     </label>
                     <label class="field">
                       <span class="field-label">Date of Guest Visit *</span>
                       <input id="actGuestDate" class="input font-mono" type="date" required value="${esc(editing?.guestDate || editing?.activityDate || today)}">
                     </label>
                   </div>
                 </div>`
              : ""
          }

          <label class="field">
            <span class="field-label">Role Performed</span>
            <select id="actRole" class="select">
              ${ROLE_OPTIONS.map((r) => `<option value="${esc(r)}" ${editing?.rolePerformed === r ? "selected" : ""}>${esc(r)}</option>`).join("")}
            </select>
          </label>
          <label class="field">
            <span class="field-label">Indexing / Recognition Level</span>
            <select id="actIndexing" class="select">
              ${INDEXING_LEVELS.map((l) => `<option value="${esc(l)}" ${(editing?.indexingLevel || cat.defaultIndexing) === l ? "selected" : ""}>${esc(l)}</option>`).join("")}
            </select>
          </label>
          <label class="field form-full">
            <span class="field-label">${esc(cat.venueLabel)} *</span>
            <input id="actVenue" class="input" required value="${esc(editing?.venueOrJournal || "")}" placeholder="${esc(cat.venuePlaceholder)}">
          </label>
          <label class="field">
            <span class="field-label">Academic Month</span>
            <select id="actMonth" class="select">
              ${SUBMISSION_MONTHS.map((m) => `<option value="${esc(m)}" ${editing?.academicMonth === m ? "selected" : ""}>${esc(m)}</option>`).join("")}
            </select>
          </label>
          <label class="field">
            <span class="field-label">Activity / Filing Date</span>
            <input id="actDate" class="input font-mono" type="date" value="${esc(editing?.activityDate || today)}">
          </label>
          <label class="field form-full">
            <span class="field-label">Summary &amp; Academic Outcomes *</span>
            <textarea id="actDesc" class="textarea" required placeholder="Briefly describe scope, DOI/ISBN/App No., participants, or outcomes...">${esc(editing?.description || "")}</textarea>
          </label>
          <div class="field form-full">
            <span class="field-label">Supporting Evidence (Optional image or PDF name)</span>
            <input id="actEvidenceFile" class="input" type="file" accept="image/*,.pdf">
            <div id="evidencePreviewArea" style="margin-top:8px;">
              ${
                state.formEvidenceDataUrl
                  ? `<img class="evidence-img" src="${state.formEvidenceDataUrl}" alt="Evidence preview">`
                  : state.formEvidenceLabel
                    ? `<span class="meta-chip"><span class="material-symbols-outlined" style="font-size:14px;">attach_file</span>${esc(state.formEvidenceLabel)}</span>`
                    : ""
              }
            </div>
          </div>
        </div>

        <div style="display:flex;gap:10px;flex-wrap:wrap;padding-top:8px;border-top:1px solid var(--outline-variant);">
          <button class="btn btn-outline" type="button" id="saveDraftBtn" style="flex:1;">
            <span class="material-symbols-outlined" style="font-size:18px;">save</span>Save Draft
          </button>
          <button class="btn btn-primary" type="submit" style="flex:1.4;">
            <span class="material-symbols-outlined" style="font-size:18px;">send</span>Submit for Review
          </button>
        </div>
      </form>
    `;
  }

  function renderFacultySubmissions() {
    const mine = state.activities.filter((a) => a.facultyId === state.session.facultyId);
    const q = state.facultySearch.trim().toLowerCase();
    const list = mine.filter(
      (a) =>
        (state.selectedCategory === "ALL" || a.categoryId === state.selectedCategory) &&
        (state.facultyStatusFilter === "ALL" || a.status === state.facultyStatusFilter) &&
        (!q ||
          a.title.toLowerCase().includes(q) ||
          a.venueOrJournal.toLowerCase().includes(q) ||
          (a.guestName || "").toLowerCase().includes(q) ||
          (a.guestAffiliation || "").toLowerCase().includes(q) ||
          getCategory(a.categoryId).label.toLowerCase().includes(q)),
    );

    const filters = [
      ["ALL", "All"],
      ["APPROVED", "Approved"],
      ["PENDING", "Pending"],
      ["NEEDS_REVISION", "Needs Revision"],
      ["DRAFT", "Draft"],
    ];

    return `
      <div class="section-header">
        <div>
          <h2 class="font-display" style="margin:0;font-size:24px;">My Submissions</h2>
          <p style="margin:4px 0 0;font-size:13px;color:var(--on-surface-variant);">Filter by any of the 12 tabs or approval status in tile format.</p>
        </div>
        <span class="pill pill-neutral font-mono">${list.length} tiles</span>
      </div>
      ${renderCategoryTabsPanel(mine, state.selectedCategory, "data-fcat", {
        heading: "Filter by Activity Tab (12)",
        subtitle: "Tap a tile to view submissions for that category.",
        showQuickLog: true,
      })}
      <input id="facultySearchInput" class="input" type="search" value="${esc(state.facultySearch)}" placeholder="Search title, journal, guest name, affiliation, or category">
      <div class="chip-row">
        ${filters.map(([k, l]) => `<button class="chip ${state.facultyStatusFilter === k ? "active" : ""}" type="button" data-fstatus="${k}">${esc(l)}</button>`).join("")}
      </div>
      <div class="tiles-grid">
        ${list.length ? list.map((r) => renderActivityTile(r, false, false)).join("") : renderEmpty("Try adjusting your search, status filter, or selected tab.")}
      </div>
    `;
  }

  function renderAdminHome() {
    const fac = getFacultyById(state.session.facultyId);
    const submitted = state.activities.filter(
      (a) => a.status !== "DRAFT" && (state.selectedMonth === "All Months" || a.academicMonth === state.selectedMonth),
    );
    const pending = submitted.filter((a) => a.status === "PENDING");
    const approvedCount = submitted.filter((a) => a.status === "APPROVED").length;
    const rate = submitted.length ? Math.round((approvedCount * 100) / submitted.length) : 0;

    const series = [
      ["October 2026", "Oct '26"],
      ["November 2026", "Nov '26"],
      ["December 2026", "Dec '26"],
    ].map(([full, label]) => {
      const items = state.activities.filter((a) => a.academicMonth === full && a.status !== "DRAFT");
      return {
        label,
        total: items.length,
        approved: items.filter((a) => a.status === "APPROVED").length,
      };
    });
    const maxTotal = Math.max(1, ...series.map((s) => s.total));

    const scopedList = state.adminCategory === "ALL" ? pending : submitted.filter((a) => a.categoryId === state.adminCategory);
    const listTitle = state.adminCategory === "ALL" ? "Awaiting Director Review" : getCategory(state.adminCategory).label;

    return `
      <section class="hero-banner">
        <div class="hero-left">
          ${renderAvatarHtml(state.session.facultyName, state.session.color, fac?.photoUrl || state.session.photoUrl || "")}
          <div>
            <span class="pill pill-primary font-mono">DIRECTOR · ${esc(state.session.facultyId)}</span>
            <h2>School Overview</h2>
            <p>${esc(state.session.facultyName)} · Official ASCO Directory (${FACULTY_DIRECTORY.length} Faculty)</p>
          </div>
        </div>
        <button class="btn btn-primary" type="button" data-nav="admin_reviews">
          <span class="material-symbols-outlined" style="font-size:18px;">fact_check</span>Review Queue (${pending.length})
        </button>
      </section>

      ${renderMonthChips()}

      <div class="kpi-grid">
        ${renderKpi("Official Faculty", FACULTY_DIRECTORY.length, "Amity Noida ASCO", "groups", "#66B2FF")}
        ${renderKpi("Submissions", submitted.length, "Excluding drafts", "assessment", "#A5A4F3")}
        ${renderKpi("Pending Review", pending.length, pending.length ? "Needs action" : "Queue cleared", "pending_actions", "#FCD34D")}
        ${renderKpi("Approval Rate", `${rate}%`, `${approvedCount} approved`, "check_circle", "#86EFAC")}
      </div>

      ${renderCategoryTabsPanel(submitted, state.adminCategory, "data-acat", {
        heading: "School-Wide 12 Reporting Tabs",
        subtitle: "Live tile counts across all 26 official faculty members.",
      })}

      <section class="apple-tile section-card">
        <div class="section-header">
          <h3>Monthly Submission Trend</h3>
          <span class="font-mono" style="font-size:12px;color:var(--on-surface-variant);">Total (Blue) vs Approved (Green)</span>
        </div>
        <div class="trend-chart">
          ${series
            .map(
              (s) => `
              <div class="trend-col">
                <div class="trend-bars">
                  <div class="trend-bar-wrap"><div class="trend-bar" style="height:${(s.total / maxTotal) * 100}%;background:var(--primary);"></div></div>
                  <div class="trend-bar-wrap"><div class="trend-bar" style="height:${(s.approved / maxTotal) * 100}%;background:var(--success);"></div></div>
                </div>
                <strong style="font-size:12px;">${esc(s.label)}</strong>
                <span class="font-mono" style="font-size:11px;color:var(--on-surface-variant);">${s.approved}/${s.total}</span>
              </div>`,
            )
            .join("")}
        </div>
      </section>

      <div class="section-header">
        <h3 style="margin:0;">${esc(listTitle)} <span class="pill pill-neutral font-mono" style="margin-left:6px;">${scopedList.length}</span></h3>
        <button class="btn btn-ghost" type="button" data-nav="admin_reviews">Full Queue <span class="material-symbols-outlined" style="font-size:16px;">arrow_forward</span></button>
      </div>

      <div class="tiles-grid">
        ${scopedList.length ? scopedList.slice(0, 9).map((r) => renderActivityTile(r, true, true)).join("") : renderEmpty("All faculty submissions for this filter have been reviewed.")}
      </div>
    `;
  }

  function renderAdminReviews() {
    const submitted = state.activities.filter((a) => a.status !== "DRAFT");
    const q = state.adminSearch.trim().toLowerCase();
    const list = submitted.filter(
      (a) =>
        (state.adminCategory === "ALL" || a.categoryId === state.adminCategory) &&
        (state.adminStatusFilter === "ALL" || a.status === state.adminStatusFilter) &&
        (!q ||
          a.title.toLowerCase().includes(q) ||
          a.facultyName.toLowerCase().includes(q) ||
          a.facultyId.toLowerCase().includes(q) ||
          (a.guestName || "").toLowerCase().includes(q) ||
          (a.guestAffiliation || "").toLowerCase().includes(q) ||
          getCategory(a.categoryId).label.toLowerCase().includes(q)),
    );

    const filters = [
      ["PENDING", "Pending"],
      ["NEEDS_REVISION", "Revisions"],
      ["APPROVED", "Approved"],
      ["ALL", "All"],
    ];

    return `
      <div class="section-header">
        <div>
          <h2 class="font-display" style="margin:0;font-size:24px;">Review Queue</h2>
          <p style="margin:4px 0 0;font-size:13px;color:var(--on-surface-variant);">Review submissions across all 12 reporting tab tiles.</p>
        </div>
        <span class="pill pill-neutral font-mono">${list.length} tiles</span>
      </div>
      ${renderCategoryTabsPanel(submitted, state.adminCategory, "data-acat", {
        heading: "Filter Queue by Tab (12)",
        subtitle: "Click any category tile to inspect its submissions.",
      })}
      <input id="adminSearchInput" class="input" type="search" value="${esc(state.adminSearch)}" placeholder="Search faculty, ID, title, guest name, or category">
      <div class="chip-row">
        ${filters
          .map(([k, l]) => {
            const count = k === "ALL" ? submitted.length : submitted.filter((a) => a.status === k).length;
            return `<button class="chip ${state.adminStatusFilter === k ? "active" : ""}" type="button" data-astatus="${k}">${esc(l)} (${count})</button>`;
          })
          .join("")}
      </div>
      <div class="tiles-grid">
        ${list.length ? list.map((r) => renderActivityTile(r, true, true)).join("") : renderEmpty("No submissions match your current review filter.")}
      </div>
    `;
  }

  function renderAdminDirectory() {
    const q = state.directorySearch.trim().toLowerCase();
    const filtered = FACULTY_DIRECTORY.filter(
      (m) =>
        (state.directoryDesignation === "All" || m.designation === state.directoryDesignation) &&
        (!q ||
          m.name.toLowerCase().includes(q) ||
          m.email.toLowerCase().includes(q) ||
          m.id.toLowerCase().includes(q) ||
          m.specialization.toLowerCase().includes(q)),
    );
    const designations = [
      "All",
      "Professor & Director",
      "Professor",
      "Associate Professor",
      "Assistant Professor-III",
      "Assistant Professor-II",
      "Assistant Professor-I",
    ];

    return `
      <div class="section-header">
        <div>
          <h2 class="font-display" style="margin:0;font-size:24px;">Faculty Photo Tiles</h2>
          <p style="margin:4px 0 0;font-size:13px;color:var(--on-surface-variant);">Official Amity School of Communication, Noida · ${FACULTY_DIRECTORY.length} Faculty Members</p>
        </div>
        <span class="pill pill-neutral font-mono">${filtered.length} shown</span>
      </div>
      <input id="dirSearchInput" class="input" type="search" value="${esc(state.directorySearch)}" placeholder="Search name, ID, email, or research area">
      <div class="chip-row">
        ${designations.map((d) => `<button class="chip ${state.directoryDesignation === d ? "active" : ""}" type="button" data-desig="${esc(d)}">${esc(d)}</button>`).join("")}
      </div>
      <div class="faculty-tiles-grid">
        ${filtered
          .map((m) => {
            const count = state.activities.filter((a) => a.facultyId === m.id && a.status !== "DRAFT").length;
            return renderFacultyPhotoTile(m, "data-open-faculty", `${count} log${count === 1 ? "" : "s"}`);
          })
          .join("")}
      </div>
    `;
  }

  function renderProfile() {
    const s = state.session;
    const fac = getFacultyById(s.facultyId);
    const scoped = s.role === "admin" ? state.activities : state.activities.filter((a) => a.facultyId === s.facultyId);
    const approved = scoped.filter((a) => a.status === "APPROVED").length;
    const pending = scoped.filter((a) => a.status === "PENDING").length;

    return `
      <h2 class="font-display" style="margin:0;font-size:24px;">Account &amp; Export</h2>
      <div class="profile-grid">
        <section class="apple-tile section-card">
          <div style="display:flex;align-items:center;gap:14px;">
            ${renderAvatarHtml(s.facultyName, s.color, fac?.photoUrl || s.photoUrl || "")}
            <div>
              <h3 style="margin:0;font-size:18px;">${esc(s.facultyName)}</h3>
              <p style="margin:2px 0;font-size:13px;color:var(--primary);">${esc(s.role === "admin" ? "Admin" : "Faculty")} · ${esc(s.designation)}</p>
              <p class="font-mono" style="margin:0;font-size:12px;color:var(--on-surface-variant);">${esc(s.facultyId)} · ${esc(s.email)}</p>
            </div>
          </div>
          <div class="kpi-grid" style="grid-template-columns:repeat(3,1fr);">
            <div class="category-tile" style="text-align:center;"><div class="font-mono" style="font-size:22px;font-weight:600;">${scoped.length}</div><div style="font-size:11px;color:var(--on-surface-variant);">Total</div></div>
            <div class="category-tile" style="text-align:center;"><div class="font-mono" style="font-size:22px;font-weight:600;color:var(--success);">${approved}</div><div style="font-size:11px;color:var(--on-surface-variant);">Approved</div></div>
            <div class="category-tile" style="text-align:center;"><div class="font-mono" style="font-size:22px;font-weight:600;color:var(--warning);">${pending}</div><div style="font-size:11px;color:var(--on-surface-variant);">Pending</div></div>
          </div>
        </section>

        <section class="apple-tile section-card">
          <h3 style="margin:0;font-size:16px;">Data &amp; Export</h3>
          <p style="margin:0;font-size:13px;color:var(--on-surface-variant);">All 12 reporting tabs persist locally in your browser. Locked to dark mode in tiles format.</p>
          <div style="display:flex;flex-wrap:wrap;gap:10px;">
            <button class="btn btn-outline" type="button" id="copyReportBtn">
              <span class="material-symbols-outlined" style="font-size:18px;">content_copy</span>Copy Summary
            </button>
            <button class="btn btn-outline" type="button" id="exportCsvBtn">
              <span class="material-symbols-outlined" style="font-size:18px;">download</span>Export CSV
            </button>
            <button class="btn btn-outline" type="button" id="profileReplayBtn">
              <span class="material-symbols-outlined" style="font-size:18px;">replay</span>Replay Intro
            </button>
            <a class="btn btn-outline" href="/asco-portal-debug.apk" download>
              <span class="material-symbols-outlined" style="font-size:18px;">android</span>Android APK
            </a>
            ${s.role === "admin" ? `<button class="btn btn-outline" type="button" id="resetDataBtn"><span class="material-symbols-outlined" style="font-size:18px;">restart_alt</span>Restore Defaults</button>` : ""}
          </div>
          <button class="btn btn-danger-soft" type="button" id="signOutBtn" style="align-self:flex-start;margin-top:auto;">
            <span class="material-symbols-outlined" style="font-size:18px;">logout</span>Sign Out
          </button>
        </section>
      </div>
    `;
  }

  /* =========================================================
     ACTIVITY DETAIL MODAL
     ========================================================= */
  function openActivityModal(id) {
    const rec = state.activities.find((a) => a.id === Number(id));
    if (!rec) return;
    const cat = getCategory(rec.categoryId);
    const fac = getFacultyById(rec.facultyId);
    const isAdmin = state.session.role === "admin";

    openModal(`
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
        <span class="pill" style="background:${esc(cat.color)}22;color:${esc(cat.color)};border:1px solid ${esc(cat.color)}55;">${esc(cat.label)}</span>
        <div style="display:flex;align-items:center;gap:6px;">
          ${getStatusPill(rec.status)}
          <button class="icon-btn" type="button" data-close-modal aria-label="Close"><span class="material-symbols-outlined">close</span></button>
        </div>
      </div>
      <h3 class="font-display" style="margin:0;font-size:21px;">${esc(rec.title)}</h3>
      <div style="display:flex;align-items:center;gap:10px;font-size:13px;">
        ${renderAvatarHtml(rec.facultyName, rec.facultyColor, fac?.photoUrl || "", "sm")}
        <div>
          <strong>${esc(rec.facultyName)}</strong>
          <div style="color:var(--on-surface-variant);font-size:12px;">${esc(rec.facultyDesignation)} · <span class="font-mono">${esc(rec.facultyId)}</span></div>
        </div>
      </div>
      ${renderGuestInfoGrid(rec)}
      <div class="detail-grid">
        <div class="detail-tile"><span>Venue / Journal / Body</span><span>${esc(rec.venueOrJournal)}</span></div>
        <div class="detail-tile"><span>Role Performed</span><span>${esc(rec.rolePerformed)}</span></div>
        <div class="detail-tile"><span>Academic Month</span><span>${esc(rec.academicMonth)}</span></div>
        <div class="detail-tile"><span>Date</span><span class="font-mono">${esc(rec.activityDate)}</span></div>
        <div class="detail-tile" style="grid-column:1 / -1;"><span>Indexing / Recognition Level</span><span>${esc(rec.indexingLevel)}</span></div>
      </div>
      <div>
        <div class="field-label" style="color:var(--on-surface-variant);margin-bottom:4px;">Summary &amp; Outcomes</div>
        <p style="margin:0;font-size:14px;line-height:1.55;">${esc(rec.description)}</p>
      </div>
      ${
        rec.evidenceDataUrl
          ? `<img class="evidence-img" src="${rec.evidenceDataUrl}" alt="Attached evidence">`
          : rec.evidenceLabel
            ? `<div class="meta-chip" style="padding:10px 12px;color:var(--primary);"><span class="material-symbols-outlined" style="font-size:16px;">attach_file</span>${esc(rec.evidenceLabel)}</div>`
            : ""
      }
      ${
        isAdmin
          ? `<div style="border-top:1px solid var(--outline-variant);padding-top:14px;display:flex;flex-direction:column;gap:10px;">
               <label class="field">
                 <span class="field-label">Director Review Remarks</span>
                 <textarea id="modalRemarks" class="textarea" placeholder="Add verification notes or requested revisions...">${esc(rec.adminRemarks || "")}</textarea>
               </label>
               <div id="remarksError" class="error-banner" hidden>Please provide a brief reason when requesting revisions.</div>
               <div style="display:flex;gap:10px;">
                 <button type="button" class="btn btn-danger-outline" id="modalReviseBtn" style="flex:1;">Request Revision</button>
                 <button type="button" class="btn btn-primary" id="modalApproveBtn" style="flex:1;">Approve</button>
               </div>
             </div>`
          : `
            ${
              rec.adminRemarks
                ? `<div class="remarks-box" style="background:${rec.status === "NEEDS_REVISION" ? "var(--error-container)" : "var(--success-container)"};color:${rec.status === "NEEDS_REVISION" ? "var(--on-error-container)" : "var(--on-success-container)"};">
                     <div><strong>Reviewer Remarks · ${esc(rec.reviewedBy || "Director")}</strong><div style="margin-top:4px;">${esc(rec.adminRemarks)}</div></div>
                   </div>`
                : ""
            }
            ${
              rec.status !== "APPROVED"
                ? `<div style="display:flex;justify-content:space-between;gap:10px;padding-top:10px;border-top:1px solid var(--outline-variant);">
                     <button type="button" class="btn btn-danger-soft" id="modalDeleteBtn">Delete</button>
                     <button type="button" class="btn btn-primary" id="modalEditBtn">Edit Entry</button>
                   </div>`
                : ""
            }`
      }
    `);

    if (isAdmin) {
      el("modalApproveBtn").addEventListener("click", () => {
        reviewActivity(rec.id, "APPROVED", el("modalRemarks").value.trim());
        closeModal();
      });
      el("modalReviseBtn").addEventListener("click", () => {
        const text = el("modalRemarks").value.trim();
        if (!text) {
          el("remarksError").hidden = false;
          return;
        }
        reviewActivity(rec.id, "NEEDS_REVISION", text);
        closeModal();
      });
    } else if (rec.status !== "APPROVED") {
      el("modalDeleteBtn")?.addEventListener("click", () => {
        state.activities = state.activities.filter((a) => a.id !== rec.id);
        saveJson(STORAGE_KEYS.activities, state.activities);
        closeModal();
        renderMain();
        showToast("Activity removed");
      });
      el("modalEditBtn")?.addEventListener("click", () => {
        state.editingId = rec.id;
        state.formCategoryId = rec.categoryId;
        state.formEvidenceLabel = rec.evidenceLabel || "";
        state.formEvidenceDataUrl = rec.evidenceDataUrl || null;
        state.activeTab = "faculty_log";
        closeModal();
        renderApp();
      });
    }
  }

  function reviewActivity(id, status, remarks) {
    state.activities = state.activities.map((a) =>
      a.id === Number(id)
        ? {
            ...a,
            status,
            adminRemarks: remarks || "",
            reviewedBy: state.session.facultyName,
            updatedAt: Date.now(),
          }
        : a,
    );
    saveJson(STORAGE_KEYS.activities, state.activities);
    renderNav();
    renderMain();
    showToast(status === "APPROVED" ? "Activity approved" : "Returned for revision");
  }

  function saveActivityForm(submitForReview) {
    const title = el("actTitle").value.trim();
    const venue = el("actVenue").value.trim();
    const desc = el("actDesc").value.trim();
    const categoryId = el("actCategory").value;
    const cat = getCategory(categoryId);

    if (!title || !venue || !desc) {
      showToast("Please fill Title, Venue / Journal, and Summary.");
      return;
    }

    const guestName = cat.hasGuestFields ? (el("actGuestName")?.value.trim() || "") : "";
    const guestAffiliation = cat.hasGuestFields ? (el("actGuestAffiliation")?.value.trim() || "") : "";
    const eventOrClass = cat.hasGuestFields ? (el("actEventOrClass")?.value.trim() || "") : "";
    const guestDate = cat.hasGuestFields ? (el("actGuestDate")?.value || "") : "";

    if (cat.hasGuestFields && (!guestName || !guestAffiliation || !eventOrClass || !guestDate)) {
      showToast("Please complete Guest Name, Affiliation, Event / Class, and Visit Date.");
      return;
    }

    const record = {
      id: state.editingId || Date.now(),
      facultyId: state.session.facultyId,
      facultyName: state.session.facultyName,
      facultyDesignation: state.session.designation,
      facultyColor: state.session.color,
      title,
      categoryId,
      rolePerformed: el("actRole").value,
      venueOrJournal: venue,
      academicMonth: el("actMonth").value,
      activityDate: el("actDate").value || guestDate,
      indexingLevel: el("actIndexing").value,
      description: desc,
      guestName,
      guestAffiliation,
      eventOrClass,
      guestDate,
      evidenceLabel: state.formEvidenceLabel || "",
      evidenceDataUrl: state.formEvidenceDataUrl || null,
      status: submitForReview ? "PENDING" : "DRAFT",
      adminRemarks: "",
      reviewedBy: "",
      updatedAt: Date.now(),
    };

    if (state.editingId) {
      state.activities = state.activities.map((a) => (a.id === state.editingId ? record : a));
    } else {
      state.activities = [record, ...state.activities];
    }
    saveJson(STORAGE_KEYS.activities, state.activities);
    state.editingId = null;
    state.formEvidenceDataUrl = null;
    state.formEvidenceLabel = "";
    state.selectedCategory = categoryId;
    state.activeTab = "faculty_submissions";
    renderApp();
    showToast(submitForReview ? "Activity submitted for review" : "Saved as draft");
  }

  /* =========================================================
     MAIN RENDER & WIRING
     ========================================================= */
  function renderMain() {
    const container = el("mainContent");
    switch (state.activeTab) {
      case "faculty_home":
        container.innerHTML = renderFacultyHome();
        break;
      case "faculty_log":
        container.innerHTML = renderFacultyLog();
        wireLogForm();
        break;
      case "faculty_submissions":
        container.innerHTML = renderFacultySubmissions();
        wireFacultySearch();
        break;
      case "admin_home":
        container.innerHTML = renderAdminHome();
        break;
      case "admin_reviews":
        container.innerHTML = renderAdminReviews();
        wireAdminSearch();
        break;
      case "admin_directory":
        container.innerHTML = renderAdminDirectory();
        wireDirSearch();
        break;
      case "profile":
        container.innerHTML = renderProfile();
        wireProfileActions();
        break;
      default:
        container.innerHTML = renderFacultyHome();
    }
    hydratePhotoFallbacks(container);
  }

  function wireLogForm() {
    el("activityForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      saveActivityForm(true);
    });
    el("saveDraftBtn")?.addEventListener("click", () => saveActivityForm(false));
    el("cancelEditBtn")?.addEventListener("click", () => {
      state.editingId = null;
      state.formEvidenceDataUrl = null;
      state.formEvidenceLabel = "";
      state.activeTab = "faculty_submissions";
      renderApp();
    });
    el("actEvidenceFile")?.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      state.formEvidenceLabel = file.name;
      if (file.type.startsWith("image/") && file.size <= 1_200_000) {
        const reader = new FileReader();
        reader.onload = () => {
          state.formEvidenceDataUrl = String(reader.result);
          el("evidencePreviewArea").innerHTML = `<img class="evidence-img" src="${state.formEvidenceDataUrl}" alt="Evidence preview">`;
        };
        reader.readAsDataURL(file);
      } else {
        state.formEvidenceDataUrl = null;
        el("evidencePreviewArea").innerHTML = `<span class="meta-chip"><span class="material-symbols-outlined" style="font-size:14px;">attach_file</span>${esc(file.name)}</span>`;
      }
    });
  }

  function wireSearchInput(id, key) {
    el(id)?.addEventListener("input", (e) => {
      state[key] = e.target.value;
      const pos = e.target.selectionStart;
      renderMain();
      const input = el(id);
      if (input) {
        input.focus();
        input.setSelectionRange(pos, pos);
      }
    });
  }

  function wireFacultySearch() {
    wireSearchInput("facultySearchInput", "facultySearch");
  }

  function wireAdminSearch() {
    wireSearchInput("adminSearchInput", "adminSearch");
  }

  function wireDirSearch() {
    wireSearchInput("dirSearchInput", "directorySearch");
  }

  function wireProfileActions() {
    el("signOutBtn")?.addEventListener("click", signOut);
    el("profileReplayBtn")?.addEventListener("click", () => runSplashLoader(2100));
    el("resetDataBtn")?.addEventListener("click", () => {
      state.activities = structuredClone(INITIAL_ACTIVITIES);
      saveJson(STORAGE_KEYS.activities, state.activities);
      renderNav();
      renderMain();
      showToast("Official 12-tab AY 2026–2027 seed restored");
    });
    el("copyReportBtn")?.addEventListener("click", async () => {
      const s = state.session;
      const scoped = s.role === "admin" ? state.activities : state.activities.filter((a) => a.facultyId === s.facultyId);
      const lines = [
        "ASCO Faculty Activity Summary (AY 2026–2027)",
        `Generated by: ${s.facultyName} (${s.facultyId})`,
        `Total: ${scoped.length} | Approved: ${scoped.filter((a) => a.status === "APPROVED").length} | Pending: ${scoped.filter((a) => a.status === "PENDING").length}`,
        "",
        ...scoped.map((r, i) => {
          const guestSuffix = r.guestName ? ` | Guest: ${r.guestName} (${r.guestAffiliation || ""})` : "";
          return `${i + 1}. [${STATUS_META[r.status]?.label || r.status}] ${r.title} — ${r.facultyName} (${getCategory(r.categoryId).label}, ${r.academicMonth}${guestSuffix})`;
        }),
      ];
      try {
        await navigator.clipboard.writeText(lines.join("\n"));
        showToast("Summary report copied to clipboard");
      } catch {
        showToast("Copy unavailable in this browser context");
      }
    });
    el("exportCsvBtn")?.addEventListener("click", () => {
      const s = state.session;
      const scoped = s.role === "admin" ? state.activities : state.activities.filter((a) => a.facultyId === s.facultyId);
      const csvCell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
      const header = [
        "ID",
        "Faculty ID",
        "Faculty Name",
        "Title",
        "Tab / Category",
        "Role",
        "Venue/Journal",
        "Guest Name",
        "Guest Affiliation",
        "Event / Class",
        "Guest Date",
        "Month",
        "Date",
        "Indexing",
        "Status",
        "Remarks",
      ];
      const rows = scoped.map((r) =>
        [
          r.id,
          r.facultyId,
          r.facultyName,
          r.title,
          getCategory(r.categoryId).label,
          r.rolePerformed,
          r.venueOrJournal,
          r.guestName || "",
          r.guestAffiliation || "",
          r.eventOrClass || "",
          r.guestDate || "",
          r.academicMonth,
          r.activityDate,
          r.indexingLevel,
          r.status,
          r.adminRemarks,
        ]
          .map(csvCell)
          .join(","),
      );
      const blob = new Blob([[header.join(","), ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "asco_portal_12tabs_ay2026_27.csv";
      a.click();
      URL.revokeObjectURL(url);
      showToast("CSV exported with all 12 tabs & guest fields");
    });
  }

  function renderApp() {
    document.documentElement.setAttribute("data-theme", "dark");
    if (!state.session) {
      el("loginView").hidden = false;
      el("workspaceView").hidden = true;
      hydrateLoginBento();
      return;
    }
    if (!state.activeTab) {
      state.activeTab = state.session.role === "admin" ? "admin_home" : "faculty_home";
    }
    el("loginView").hidden = true;
    el("workspaceView").hidden = false;
    renderNav();
    renderMain();
  }

  /* =========================================================
     GLOBAL EVENT BINDINGS
     ========================================================= */
  el("skipLoaderBtn").addEventListener("click", finishSplashLoader);
  el("replayLoaderBtn").addEventListener("click", () => runSplashLoader(2100));
  el("topReplayBtn").addEventListener("click", () => runSplashLoader(2100));

  el("roleFacultyBtn").addEventListener("click", () => selectLoginRole("faculty"));
  el("roleAdminBtn").addEventListener("click", () => selectLoginRole("admin"));
  el("quickFacultyBtn").addEventListener("click", () => fillDemo("faculty", "ASCO-02"));
  el("quickAdminBtn").addEventListener("click", () => fillDemo("admin", "ASCO-01"));
  el("loginForm").addEventListener("submit", handleLoginSubmit);
  el("togglePasswordBtn").addEventListener("click", () => {
    const inp = el("passwordInput");
    const isPw = inp.type === "password";
    inp.type = isPw ? "text" : "password";
    el("eyeIcon").textContent = isPw ? "visibility_off" : "visibility";
  });
  el("openLoginDirectoryBtn").addEventListener("click", openLoginDirectoryModal);
  el("openMosaicDirectoryBtn").addEventListener("click", openLoginDirectoryModal);

  el("modalRoot").addEventListener("click", (e) => {
    if (e.target === el("modalRoot") || e.target.closest("[data-close-modal]")) {
      closeModal();
    }
  });

  document.addEventListener("click", (e) => {
    const navBtn = e.target.closest("[data-nav]");
    if (navBtn && state.session) {
      const target = navBtn.dataset.nav;
      if (target === "faculty_log" && state.activeTab !== "faculty_log") {
        state.editingId = null;
        state.formEvidenceDataUrl = null;
        state.formEvidenceLabel = "";
      }
      state.activeTab = target;
      renderNav();
      renderMain();
      window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }

    const logInCat = e.target.closest("[data-log-in-category]");
    if (logInCat && state.session) {
      state.editingId = null;
      state.formCategoryId = logInCat.dataset.logInCategory;
      state.formEvidenceDataUrl = null;
      state.formEvidenceLabel = "";
      state.activeTab = "faculty_log";
      renderNav();
      renderMain();
      window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }

    const selectLogCat = e.target.closest("[data-select-log-cat]");
    if (selectLogCat) {
      state.formCategoryId = selectLogCat.dataset.selectLogCat;
      renderMain();
      return;
    }

    const fCatBtn = e.target.closest("[data-fcat]");
    if (fCatBtn) {
      state.selectedCategory = fCatBtn.dataset.fcat;
      renderMain();
      return;
    }

    const aCatBtn = e.target.closest("[data-acat]");
    if (aCatBtn) {
      state.adminCategory = aCatBtn.dataset.acat;
      renderMain();
      return;
    }

    const previewTrack = e.target.closest("[data-preview-track]");
    if (previewTrack && !state.session) {
      const cat = getCategory(previewTrack.dataset.previewTrack);
      state.pendingCategoryAfterLogin = cat.id;
      showToast(`Selected "${cat.shortLabel}" — sign in to open this tab`);
      el("emailInput")?.focus();
      return;
    }

    const quickMember = e.target.closest("[data-quick-member]");
    if (quickMember && !state.session) {
      const member = getFacultyById(quickMember.dataset.quickMember);
      if (member) {
        fillDemo(member.isAdmin ? "admin" : "faculty", member.id);
        showToast(`Quick-filled ${member.name}`);
      }
      return;
    }

    const monthBtn = e.target.closest("[data-month]");
    if (monthBtn) {
      state.selectedMonth = monthBtn.dataset.month;
      renderMain();
      return;
    }

    const fStatusBtn = e.target.closest("[data-fstatus]");
    if (fStatusBtn) {
      state.facultyStatusFilter = fStatusBtn.dataset.fstatus;
      renderMain();
      return;
    }

    const aStatusBtn = e.target.closest("[data-astatus]");
    if (aStatusBtn) {
      state.adminStatusFilter = aStatusBtn.dataset.astatus;
      renderMain();
      return;
    }

    const desigBtn = e.target.closest("[data-desig]");
    if (desigBtn) {
      state.directoryDesignation = desigBtn.dataset.desig;
      renderMain();
      return;
    }

    const quickApprove = e.target.closest("[data-quick-approve]");
    if (quickApprove) {
      e.stopPropagation();
      reviewActivity(quickApprove.dataset.quickApprove, "APPROVED", "Approved via Director quick review.");
      return;
    }

    const pickMember = e.target.closest("[data-pick-member]");
    if (pickMember) {
      const member = getFacultyById(pickMember.dataset.pickMember);
      if (member) {
        fillDemo(member.isAdmin ? "admin" : "faculty", member.id);
        closeModal();
        showToast(`Quick-filled ${member.name}`);
      }
      return;
    }

    const openAct = e.target.closest("[data-open-activity]");
    if (openAct) {
      openActivityModal(openAct.dataset.openActivity);
      return;
    }

    const openFac = e.target.closest("[data-open-faculty]");
    if (openFac) {
      const member = getFacultyById(openFac.dataset.openFaculty);
      if (!member) return;
      const recs = state.activities.filter((a) => a.facultyId === member.id && a.status !== "DRAFT");
      openModal(`
        <div class="section-header">
          <div style="display:flex;align-items:center;gap:12px;">
            ${renderAvatarHtml(member.name, member.color, member.photoUrl)}
            <div>
              <h3 style="margin:0;">${esc(member.name)}</h3>
              <p class="font-mono" style="margin:2px 0 0;font-size:12px;color:var(--on-surface-variant);">${esc(member.id)} · ${esc(member.designation)}</p>
              <a href="${esc(member.profileUrl)}" target="_blank" rel="noopener noreferrer" style="font-size:12px;color:var(--primary);text-decoration:none;">View official Amity profile ↗</a>
            </div>
          </div>
          <button class="icon-btn" type="button" data-close-modal aria-label="Close"><span class="material-symbols-outlined">close</span></button>
        </div>
        <p style="margin:0;font-size:13px;color:var(--on-surface-variant);">${esc(member.specialization)}</p>
        <div class="tiles-grid" style="max-height:46vh;overflow-y:auto;">
          ${recs.length ? recs.map((r) => renderActivityTile(r, false, state.session.role === "admin")).join("") : renderEmpty(`No submitted activities logged yet for ${member.name}.`)}
        </div>
      `);
    }
  });

  hydrateQuickFillPhotos();
  renderApp();
  runSplashLoader(2100);
})();
