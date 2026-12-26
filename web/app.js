(function () {
  "use strict";

  const STORAGE_KEYS = {
    session: "faap_session",
    activities: "faap_activities_v1",
    theme: "faap_theme",
  };

  const state = {
    session: loadJson(STORAGE_KEYS.session, null),
    activities: loadActivities(),
    theme: localStorage.getItem(STORAGE_KEYS.theme) || "light",
    loginRole: "faculty",
    loginFacultyId: "ASCO-04",
    activeTab: null,
    selectedMonth: "All Months",
    facultyStatusFilter: "ALL",
    facultySearch: "",
    adminStatusFilter: "PENDING",
    adminSearch: "",
    directorySearch: "",
    directoryDesignation: "All",
    editingId: null,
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
      .replace(/^(Dr\.|Prof\.|Ms\.|Mr\.)\s+/i, "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    return (parts[0] || "AS").slice(0, 2).toUpperCase();
  }

  function getCategory(id) {
    return ACTIVITY_CATEGORIES.find((c) => c.id === id) || ACTIVITY_CATEGORIES[0];
  }

  function getStatusPill(statusKey) {
    const m = STATUS_META[statusKey] || STATUS_META.PENDING;
    return `<span class="pill ${m.pill}"><span class="material-symbols-outlined" style="font-size:13px;" aria-hidden="true">${m.icon}</span>${esc(m.label)}</span>`;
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

  function applyTheme() {
    const resolved =
      state.theme === "system"
        ? window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light"
        : state.theme;
    document.documentElement.setAttribute("data-theme", resolved);
    const iconName = resolved === "dark" ? "light_mode" : "dark_mode";
    ["loginThemeToggle", "workspaceThemeToggle"].forEach((id) => {
      const btn = el(id);
      if (btn) btn.querySelector("span").textContent = iconName;
    });
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute("data-theme");
    state.theme = current === "dark" ? "light" : "dark";
    localStorage.setItem(STORAGE_KEYS.theme, state.theme);
    applyTheme();
  }

  function setThemeMode(mode) {
    state.theme = mode;
    localStorage.setItem(STORAGE_KEYS.theme, mode);
    applyTheme();
    renderMain();
  }

  /* ---------------- LOGIN ---------------- */
  function selectLoginRole(role) {
    state.loginRole = role;
    const isFaculty = role === "faculty";
    state.loginFacultyId = isFaculty ? "ASCO-04" : "ASCO-01";
    el("roleFacultyBtn").setAttribute("aria-selected", String(isFaculty));
    el("roleAdminBtn").setAttribute("aria-selected", String(!isFaculty));
    el("emailInput").value = isFaculty ? "psachdeva@amity.edu" : "director.asco@amity.edu";
    el("loginBtnLabel").textContent = isFaculty ? "Sign In as Faculty" : "Sign In as Admin";
    el("quickFacultyBtn").classList.toggle("selected", isFaculty);
    el("quickAdminBtn").classList.toggle("selected", !isFaculty);
    el("loginError").hidden = true;
  }

  function fillDemo(role, facultyId) {
    const member = FACULTY_DIRECTORY.find((m) => m.id === facultyId);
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
      loggedInAt: new Date().toISOString(),
    };
    saveJson(STORAGE_KEYS.session, state.session);
    state.selectedMonth = "All Months";
    state.activeTab = state.session.role === "admin" ? "admin_home" : "faculty_home";
    renderApp();
  }

  function signOut() {
    state.session = null;
    state.editingId = null;
    localStorage.removeItem(STORAGE_KEYS.session);
    renderApp();
  }

  /* ---------------- MODAL ---------------- */
  function openModal(html) {
    el("modalPanel").innerHTML = html;
    el("modalRoot").hidden = false;
  }

  function closeModal() {
    el("modalRoot").hidden = true;
    el("modalPanel").innerHTML = "";
  }

  function openLoginDirectoryModal() {
    const renderList = (query = "") => {
      const q = query.trim().toLowerCase();
      const filtered = FACULTY_DIRECTORY.filter(
        (m) =>
          !q ||
          m.name.toLowerCase().includes(q) ||
          m.email.toLowerCase().includes(q) ||
          m.id.toLowerCase().includes(q) ||
          m.designation.toLowerCase().includes(q),
      );
      return filtered
        .map(
          (m) => `
          <button type="button" class="apple-tile faculty-card" data-pick-member="${esc(m.id)}" style="width:100%;text-align:left;box-shadow:none;">
            <span class="dot" style="background:${esc(m.color)};"></span>
            <div class="faculty-info">
              <h4>${esc(m.name)} <span class="font-mono" style="font-size:11px;color:var(--on-surface-variant);">${esc(m.id)}</span></h4>
              <p>${esc(m.designation)} · ${esc(m.email)}</p>
            </div>
          </button>`,
        )
        .join("");
    };

    openModal(`
      <div class="section-header">
        <h3>ASCO 40-Faculty Directory</h3>
        <button class="icon-btn" type="button" data-close-modal aria-label="Close"><span class="material-symbols-outlined">close</span></button>
      </div>
      <input id="loginDirSearch" class="input" type="search" placeholder="Search name, ID, or email">
      <div id="loginDirList" style="display:flex;flex-direction:column;gap:8px;max-height:360px;overflow-y:auto;">
        ${renderList()}
      </div>
    `);

    el("loginDirSearch").addEventListener("input", (e) => {
      el("loginDirList").innerHTML = renderList(e.target.value);
    });
  }

  /* ---------------- NAV ---------------- */
  function getTabs() {
    if (state.session.role === "admin") {
      const pending = state.activities.filter((a) => a.status === "PENDING").length;
      return [
        { id: "admin_home", label: "Overview", icon: "dashboard" },
        { id: "admin_reviews", label: "Reviews", icon: "fact_check", badge: pending },
        { id: "admin_directory", label: "Directory", icon: "groups" },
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

  /* ---------------- RENDER HELPERS ---------------- */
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
          <span class="kpi-icon" style="background:${color}1f;color:${color};">
            <span class="material-symbols-outlined" style="font-size:16px;" aria-hidden="true">${icon}</span>
          </span>
        </div>
        <div class="kpi-value">${esc(value)}</div>
        <div class="kpi-sub" style="color:${color};">${esc(sub)}</div>
      </div>`;
  }

  function renderActivityCard(rec, showFaculty, showQuickApprove) {
    const cat = getCategory(rec.categoryId);
    const hasRemarks = rec.adminRemarks && rec.adminRemarks.trim().length > 0;
    const isRev = rec.status === "NEEDS_REVISION";

    return `
      <article class="apple-tile activity-card" data-open-activity="${rec.id}">
        <div class="activity-head">
          <div style="display:flex;align-items:center;gap:10px;min-width:0;">
            <div style="width:38px;height:38px;border-radius:10px;background:${cat.color}1f;color:${cat.color};display:flex;align-items:center;justify-content:center;flex-shrink:0;">
              <span class="material-symbols-outlined" style="font-size:20px;" aria-hidden="true">${cat.icon}</span>
            </div>
            <div style="min-width:0;">
              <div style="font-size:12px;font-weight:600;color:${cat.color};">${esc(cat.label)}</div>
              <div class="font-mono" style="font-size:11px;color:var(--on-surface-variant);">${esc(rec.activityDate)}</div>
            </div>
          </div>
          ${getStatusPill(rec.status)}
        </div>
        <h4 class="activity-title">${esc(rec.title)}</h4>
        <p class="activity-venue">${esc(rec.venueOrJournal)}</p>
        ${
          showFaculty
            ? `<div style="display:flex;align-items:center;gap:8px;font-size:12px;">
                 <span class="dot" style="background:${esc(rec.facultyColor)};"></span>
                 <strong>${esc(rec.facultyName)}</strong>
                 <span style="color:var(--on-surface-variant);">· ${esc(rec.facultyDesignation)}</span>
                 <span class="font-mono" style="color:var(--on-surface-variant);">${esc(rec.facultyId)}</span>
               </div>`
            : ""
        }
        <div class="meta-row">
          <span class="meta-chip"><span class="material-symbols-outlined" style="font-size:12px;">verified</span>${esc(rec.indexingLevel)}</span>
          <span class="meta-chip"><span class="material-symbols-outlined" style="font-size:12px;">calendar_today</span>${esc(rec.academicMonth)}</span>
          ${rec.evidenceLabel ? `<span class="meta-chip" style="color:var(--primary);"><span class="material-symbols-outlined" style="font-size:12px;">attach_file</span>${esc(rec.evidenceLabel)}</span>` : ""}
        </div>
        ${
          hasRemarks
            ? `<div class="remarks-box" style="background:${isRev ? "var(--error-container)" : "var(--success-container)"};color:${isRev ? "var(--on-error-container)" : "var(--on-success-container)"};">
                 <span class="material-symbols-outlined" style="font-size:16px;flex-shrink:0;">rate_review</span>
                 <span>${esc(rec.adminRemarks)}</span>
               </div>`
            : ""
        }
        ${
          showQuickApprove && rec.status === "PENDING"
            ? `<div class="card-actions">
                 <button type="button" class="btn btn-outline" style="flex:1;" data-open-activity="${rec.id}">Review Notes</button>
                 <button type="button" class="btn btn-primary" style="flex:1;" data-quick-approve="${rec.id}">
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
        <h4 style="margin:4px 0 0;font-size:16px;">No activities found</h4>
        <p style="margin:0;font-size:13px;color:var(--on-surface-variant);max-width:360px;">${esc(message)}</p>
      </div>`;
  }

  /* ---------------- VIEWS ---------------- */
  function renderFacultyHome() {
    const s = state.session;
    const mine = state.activities.filter(
      (a) => a.facultyId === s.facultyId && (state.selectedMonth === "All Months" || a.academicMonth === state.selectedMonth),
    );
    const approved = mine.filter((a) => a.status === "APPROVED").length;
    const pending = mine.filter((a) => a.status === "PENDING").length;
    const revisions = mine.filter((a) => a.status === "NEEDS_REVISION").length;

    const catCounts = ACTIVITY_CATEGORIES.map((c) => ({
      cat: c,
      count: mine.filter((a) => a.categoryId === c.id).length,
    }))
      .filter((x) => x.count > 0)
      .sort((a, b) => b.count - a.count);
    const maxCat = Math.max(1, ...catCounts.map((c) => c.count));

    return `
      <section class="hero-banner">
        <div class="hero-left">
          <div class="avatar" style="background:${esc(s.color)}22;color:${esc(s.color)};border:2px solid ${esc(s.color)};">${esc(getInitials(s.facultyName))}</div>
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
        ${renderKpi("Logged Activities", mine.length, state.selectedMonth === "All Months" ? "AY 2026–2027" : state.selectedMonth, "assessment", "#0066CC")}
        ${renderKpi("Approved", approved, "Verified by Director", "check_circle", "#15803D")}
        ${renderKpi("Pending Review", pending, "Awaiting sign-off", "pending_actions", "#B45309")}
        ${renderKpi("Needs Revision", revisions, revisions > 0 ? "Action requested" : "All clear", "warning", revisions > 0 ? "#C81E1E" : "#0369A1")}
      </div>

      ${
        catCounts.length
          ? `<section class="apple-tile section-card">
               <div class="section-header"><h3>Activity Mix by Category</h3></div>
               ${catCounts
                 .map(
                   ({ cat, count }) => `
                   <div class="bar-row">
                     <div class="bar-label-row">
                       <span>${esc(cat.label)}</span>
                       <span class="font-mono" style="color:${cat.color};font-weight:600;">${count}</span>
                     </div>
                     <div class="bar-track"><div class="bar-fill" style="width:${(count / maxCat) * 100}%;background:${cat.color};"></div></div>
                   </div>`,
                 )
                 .join("")}
             </section>`
          : ""
      }

      <div class="section-header">
        <h3 style="margin:0;">Recent Submissions</h3>
        <button class="btn btn-ghost" type="button" data-nav="faculty_submissions">View All <span class="material-symbols-outlined" style="font-size:16px;">arrow_forward</span></button>
      </div>

      <div class="activity-list">
        ${mine.length ? mine.slice(0, 5).map((r) => renderActivityCard(r, false, false)).join("") : renderEmpty("No submissions logged for this period yet. Click Log Activity to add your first entry.")}
      </div>
    `;
  }

  function renderFacultyLog() {
    const editing = state.editingId ? state.activities.find((a) => a.id === state.editingId) : null;
    if (editing && state.formEvidenceLabel === "" && !state.formEvidenceDataUrl) {
      state.formEvidenceLabel = editing.evidenceLabel || "";
      state.formEvidenceDataUrl = editing.evidenceDataUrl || null;
    }
    const today = new Date().toISOString().slice(0, 10);

    return `
      <div class="section-header">
        <div>
          <h2 class="font-display" style="margin:0;font-size:24px;">${editing ? "Edit Activity Submission" : "Log Academic Activity"}</h2>
          <p style="margin:4px 0 0;font-size:13px;color:var(--on-surface-variant);">Record publications, FDPs, seminars, or mentoring with optional evidence.</p>
        </div>
        ${editing ? `<button class="btn btn-ghost" type="button" id="cancelEditBtn">Cancel</button>` : ""}
      </div>

      <form id="activityForm" class="apple-tile section-card">
        <div class="form-grid">
          <label class="field form-full">
            <span class="field-label">Activity Title *</span>
            <input id="actTitle" class="input" required value="${esc(editing?.title || "")}" placeholder="e.g., Media Literacy Workshop for NCR Faculty">
          </label>
          <label class="field">
            <span class="field-label">Category</span>
            <select id="actCategory" class="select">
              ${ACTIVITY_CATEGORIES.map((c) => `<option value="${c.id}" ${editing?.categoryId === c.id ? "selected" : ""}>${esc(c.label)}</option>`).join("")}
            </select>
          </label>
          <label class="field">
            <span class="field-label">Role Performed</span>
            <select id="actRole" class="select">
              ${ROLE_OPTIONS.map((r) => `<option value="${esc(r)}" ${editing?.rolePerformed === r ? "selected" : ""}>${esc(r)}</option>`).join("")}
            </select>
          </label>
          <label class="field form-full">
            <span class="field-label">Venue / Journal / Organization *</span>
            <input id="actVenue" class="input" required value="${esc(editing?.venueOrJournal || "")}" placeholder="e.g., Journal of Media Ethics or ASCO Studio">
          </label>
          <label class="field">
            <span class="field-label">Academic Month</span>
            <select id="actMonth" class="select">
              ${SUBMISSION_MONTHS.map((m) => `<option value="${esc(m)}" ${editing?.academicMonth === m ? "selected" : ""}>${esc(m)}</option>`).join("")}
            </select>
          </label>
          <label class="field">
            <span class="field-label">Activity Date</span>
            <input id="actDate" class="input font-mono" type="date" value="${esc(editing?.activityDate || today)}">
          </label>
          <label class="field form-full">
            <span class="field-label">Indexing / Recognition Level</span>
            <select id="actIndexing" class="select">
              ${INDEXING_LEVELS.map((l) => `<option value="${esc(l)}" ${editing?.indexingLevel === l ? "selected" : ""}>${esc(l)}</option>`).join("")}
            </select>
          </label>
          <label class="field form-full">
            <span class="field-label">Summary & Academic Outcomes *</span>
            <textarea id="actDesc" class="textarea" required placeholder="Briefly describe scope, participants, DOI/ISBN, or student outcomes...">${esc(editing?.description || "")}</textarea>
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
    const q = state.facultySearch.trim().toLowerCase();
    const list = state.activities.filter(
      (a) =>
        a.facultyId === state.session.facultyId &&
        (state.facultyStatusFilter === "ALL" || a.status === state.facultyStatusFilter) &&
        (!q ||
          a.title.toLowerCase().includes(q) ||
          a.venueOrJournal.toLowerCase().includes(q) ||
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
          <p style="margin:4px 0 0;font-size:13px;color:var(--on-surface-variant);">Track approval status and reviewer remarks.</p>
        </div>
        <span class="pill pill-neutral font-mono">${list.length} items</span>
      </div>
      <input id="facultySearchInput" class="input" type="search" value="${esc(state.facultySearch)}" placeholder="Search title, journal, or category">
      <div class="chip-row">
        ${filters.map(([k, l]) => `<button class="chip ${state.facultyStatusFilter === k ? "active" : ""}" type="button" data-fstatus="${k}">${esc(l)}</button>`).join("")}
      </div>
      <div class="activity-list">
        ${list.length ? list.map((r) => renderActivityCard(r, false, false)).join("") : renderEmpty("Try adjusting your search or status filter.")}
      </div>
    `;
  }

  function renderAdminHome() {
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

    return `
      <section class="hero-banner">
        <div class="hero-left">
          <div class="avatar" style="background:${esc(state.session.color)}22;color:${esc(state.session.color)};border:2px solid ${esc(state.session.color)};">GP</div>
          <div>
            <span class="pill pill-primary font-mono">DIRECTOR · ${esc(state.session.facultyId)}</span>
            <h2>School Overview</h2>
            <p>${esc(state.session.facultyName)} · Reviewing AY 2026–2027 submissions</p>
          </div>
        </div>
        <button class="btn btn-primary" type="button" data-nav="admin_reviews">
          <span class="material-symbols-outlined" style="font-size:18px;">fact_check</span>Review Queue (${pending.length})
        </button>
      </section>

      ${renderMonthChips()}

      <div class="kpi-grid">
        ${renderKpi("Faculty Directory", FACULTY_DIRECTORY.length, "ASCO-01 to ASCO-40", "groups", "#0066CC")}
        ${renderKpi("Submissions", submitted.length, "Excluding drafts", "assessment", "#5856D6")}
        ${renderKpi("Pending Review", pending.length, pending.length ? "Needs action" : "Queue cleared", "pending_actions", "#B45309")}
        ${renderKpi("Approval Rate", `${rate}%`, `${approvedCount} approved`, "check_circle", "#15803D")}
      </div>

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
        <h3 style="margin:0;">Awaiting Director Review</h3>
        <button class="btn btn-ghost" type="button" data-nav="admin_reviews">Full Queue <span class="material-symbols-outlined" style="font-size:16px;">arrow_forward</span></button>
      </div>

      <div class="activity-list">
        ${pending.length ? pending.slice(0, 4).map((r) => renderActivityCard(r, true, false)).join("") : renderEmpty("All faculty submissions for this period have been reviewed.")}
      </div>
    `;
  }

  function renderAdminReviews() {
    const submitted = state.activities.filter((a) => a.status !== "DRAFT");
    const q = state.adminSearch.trim().toLowerCase();
    const list = submitted.filter(
      (a) =>
        (state.adminStatusFilter === "ALL" || a.status === state.adminStatusFilter) &&
        (!q ||
          a.title.toLowerCase().includes(q) ||
          a.facultyName.toLowerCase().includes(q) ||
          a.facultyId.toLowerCase().includes(q) ||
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
          <p style="margin:4px 0 0;font-size:13px;color:var(--on-surface-variant);">Approve verified entries or request revisions with remarks.</p>
        </div>
        <span class="pill pill-neutral font-mono">${list.length} items</span>
      </div>
      <input id="adminSearchInput" class="input" type="search" value="${esc(state.adminSearch)}" placeholder="Search faculty, ID, title, or category">
      <div class="chip-row">
        ${filters
          .map(([k, l]) => {
            const count = k === "ALL" ? submitted.length : submitted.filter((a) => a.status === k).length;
            return `<button class="chip ${state.adminStatusFilter === k ? "active" : ""}" type="button" data-astatus="${k}">${esc(l)} (${count})</button>`;
          })
          .join("")}
      </div>
      <div class="activity-list">
        ${list.length ? list.map((r) => renderActivityCard(r, true, true)).join("") : renderEmpty("No submissions match your current review filter.")}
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
    const designations = ["All", "Director", "Professor", "Associate Prof.", "Assistant Prof."];

    return `
      <div class="section-header">
        <div>
          <h2 class="font-display" style="margin:0;font-size:24px;">Faculty Directory</h2>
          <p style="margin:4px 0 0;font-size:13px;color:var(--on-surface-variant);">Amity School of Communication · ${FACULTY_DIRECTORY.length} Members</p>
        </div>
        <span class="pill pill-neutral font-mono">${filtered.length} shown</span>
      </div>
      <input id="dirSearchInput" class="input" type="search" value="${esc(state.directorySearch)}" placeholder="Search name, ID, email, or specialization">
      <div class="chip-row">
        ${designations.map((d) => `<button class="chip ${state.directoryDesignation === d ? "active" : ""}" type="button" data-desig="${esc(d)}">${esc(d)}</button>`).join("")}
      </div>
      <div class="directory-grid">
        ${filtered
          .map((m) => {
            const count = state.activities.filter((a) => a.facultyId === m.id && a.status !== "DRAFT").length;
            return `
              <article class="apple-tile faculty-card" data-open-faculty="${esc(m.id)}">
                <div class="avatar sm" style="background:${esc(m.color)}22;color:${esc(m.color)};border:1.5px solid ${esc(m.color)}55;">${esc(getInitials(m.name))}</div>
                <div class="faculty-info">
                  <h4>${esc(m.name)} <span class="font-mono" style="font-size:11px;color:var(--on-surface-variant);">${esc(m.id)}</span></h4>
                  <p>${esc(m.designation)} · ${esc(m.specialization)}</p>
                  <p class="font-mono" style="color:var(--primary);font-size:11px;">${esc(m.email)}</p>
                </div>
                <span class="pill ${count ? "pill-primary" : "pill-neutral"} font-mono">${count}</span>
              </article>`;
          })
          .join("")}
      </div>
    `;
  }

  function renderProfile() {
    const s = state.session;
    const scoped = s.role === "admin" ? state.activities : state.activities.filter((a) => a.facultyId === s.facultyId);
    const approved = scoped.filter((a) => a.status === "APPROVED").length;
    const pending = scoped.filter((a) => a.status === "PENDING").length;

    return `
      <h2 class="font-display" style="margin:0;font-size:24px;">Account & Settings</h2>
      <section class="apple-tile section-card">
        <div style="display:flex;align-items:center;gap:14px;">
          <div class="avatar" style="background:${esc(s.color)}22;color:${esc(s.color)};border:2px solid ${esc(s.color)};">${esc(getInitials(s.facultyName))}</div>
          <div>
            <h3 style="margin:0;font-size:18px;">${esc(s.facultyName)}</h3>
            <p style="margin:2px 0;font-size:13px;color:var(--primary);">${esc(s.role === "admin" ? "Admin" : "Faculty")} · ${esc(s.designation)}</p>
            <p class="font-mono" style="margin:0;font-size:12px;color:var(--on-surface-variant);">${esc(s.facultyId)} · ${esc(s.email)}</p>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);text-align:center;padding-top:14px;border-top:1px solid var(--outline-variant);">
          <div><div class="font-mono" style="font-size:22px;font-weight:600;">${scoped.length}</div><div style="font-size:12px;color:var(--on-surface-variant);">Total</div></div>
          <div><div class="font-mono" style="font-size:22px;font-weight:600;">${approved}</div><div style="font-size:12px;color:var(--on-surface-variant);">Approved</div></div>
          <div><div class="font-mono" style="font-size:22px;font-weight:600;">${pending}</div><div style="font-size:12px;color:var(--on-surface-variant);">Pending</div></div>
        </div>
      </section>

      <section class="apple-tile section-card">
        <h3 style="margin:0;font-size:16px;">Appearance</h3>
        <div class="chip-row">
          ${["light", "dark", "system"]
            .map((mode) => `<button class="chip ${state.theme === mode ? "active" : ""}" type="button" data-theme-mode="${mode}" style="text-transform:capitalize;">${mode}</button>`)
            .join("")}
        </div>
      </section>

      <section class="apple-tile section-card">
        <h3 style="margin:0;font-size:16px;">Data & Export</h3>
        <p style="margin:0;font-size:13px;color:var(--on-surface-variant);">Entries and session credentials persist locally in your browser via localStorage.</p>
        <div style="display:flex;flex-wrap:wrap;gap:10px;">
          <button class="btn btn-outline" type="button" id="copyReportBtn">
            <span class="material-symbols-outlined" style="font-size:18px;">content_copy</span>Copy Summary Report
          </button>
          <button class="btn btn-outline" type="button" id="exportCsvBtn">
            <span class="material-symbols-outlined" style="font-size:18px;">download</span>Export CSV
          </button>
          <a class="btn btn-outline" href="/asco-portal-debug.apk" download>
            <span class="material-symbols-outlined" style="font-size:18px;">android</span>Download Android APK
          </a>
          ${s.role === "admin" ? `<button class="btn btn-outline" type="button" id="resetDataBtn"><span class="material-symbols-outlined" style="font-size:18px;">restart_alt</span>Restore Sample Data</button>` : ""}
        </div>
      </section>

      <button class="btn btn-danger-soft" type="button" id="signOutBtn" style="align-self:flex-start;">
        <span class="material-symbols-outlined" style="font-size:18px;">logout</span>Sign Out
      </button>
    `;
  }

  /* ---------------- ACTIVITY DETAIL MODAL ---------------- */
  function openActivityModal(id) {
    const rec = state.activities.find((a) => a.id === Number(id));
    if (!rec) return;
    const cat = getCategory(rec.categoryId);
    const isAdmin = state.session.role === "admin";

    openModal(`
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
        <span class="pill pill-primary">${esc(cat.label)}</span>
        <div style="display:flex;align-items:center;gap:6px;">
          ${getStatusPill(rec.status)}
          <button class="icon-btn" type="button" data-close-modal aria-label="Close"><span class="material-symbols-outlined">close</span></button>
        </div>
      </div>
      <h3 class="font-display" style="margin:0;font-size:21px;">${esc(rec.title)}</h3>
      <div style="display:flex;align-items:center;gap:8px;font-size:13px;">
        <span class="dot" style="background:${esc(rec.facultyColor)};"></span>
        <strong>${esc(rec.facultyName)}</strong>
        <span style="color:var(--on-surface-variant);">· ${esc(rec.facultyDesignation)} (${esc(rec.facultyId)})</span>
      </div>
      <div class="detail-grid">
        <div class="detail-row"><span>Venue / Journal</span><span>${esc(rec.venueOrJournal)}</span></div>
        <div class="detail-row"><span>Role Performed</span><span>${esc(rec.rolePerformed)}</span></div>
        <div class="detail-row"><span>Academic Month</span><span>${esc(rec.academicMonth)}</span></div>
        <div class="detail-row"><span>Date</span><span class="font-mono">${esc(rec.activityDate)}</span></div>
        <div class="detail-row"><span>Indexing / Level</span><span>${esc(rec.indexingLevel)}</span></div>
      </div>
      <div>
        <div class="field-label" style="color:var(--on-surface-variant);margin-bottom:4px;">Summary & Outcomes</div>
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
    if (!title || !venue || !desc) {
      showToast("Please fill Title, Venue / Journal, and Summary.");
      return;
    }

    const record = {
      id: state.editingId || Date.now(),
      facultyId: state.session.facultyId,
      facultyName: state.session.facultyName,
      facultyDesignation: state.session.designation,
      facultyColor: state.session.color,
      title,
      categoryId: el("actCategory").value,
      rolePerformed: el("actRole").value,
      venueOrJournal: venue,
      academicMonth: el("actMonth").value,
      activityDate: el("actDate").value,
      indexingLevel: el("actIndexing").value,
      description: desc,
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
    state.activeTab = "faculty_submissions";
    renderApp();
    showToast(submitForReview ? "Activity submitted for review" : "Saved as draft");
  }

  /* ---------------- MAIN RENDER ---------------- */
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

  function wireFacultySearch() {
    el("facultySearchInput")?.addEventListener("input", (e) => {
      state.facultySearch = e.target.value;
      const pos = e.target.selectionStart;
      renderMain();
      const input = el("facultySearchInput");
      if (input) {
        input.focus();
        input.setSelectionRange(pos, pos);
      }
    });
  }

  function wireAdminSearch() {
    el("adminSearchInput")?.addEventListener("input", (e) => {
      state.adminSearch = e.target.value;
      const pos = e.target.selectionStart;
      renderMain();
      const input = el("adminSearchInput");
      if (input) {
        input.focus();
        input.setSelectionRange(pos, pos);
      }
    });
  }

  function wireDirSearch() {
    el("dirSearchInput")?.addEventListener("input", (e) => {
      state.directorySearch = e.target.value;
      const pos = e.target.selectionStart;
      renderMain();
      const input = el("dirSearchInput");
      if (input) {
        input.focus();
        input.setSelectionRange(pos, pos);
      }
    });
  }

  function wireProfileActions() {
    el("signOutBtn")?.addEventListener("click", signOut);
    el("resetDataBtn")?.addEventListener("click", () => {
      state.activities = structuredClone(INITIAL_ACTIVITIES);
      saveJson(STORAGE_KEYS.activities, state.activities);
      renderNav();
      renderMain();
      showToast("Sample AY 2026–2027 data restored");
    });
    el("copyReportBtn")?.addEventListener("click", async () => {
      const s = state.session;
      const scoped = s.role === "admin" ? state.activities : state.activities.filter((a) => a.facultyId === s.facultyId);
      const lines = [
        `ASCO Faculty Activity Summary (AY 2026–2027)`,
        `Generated by: ${s.facultyName} (${s.facultyId})`,
        `Total: ${scoped.length} | Approved: ${scoped.filter((a) => a.status === "APPROVED").length} | Pending: ${scoped.filter((a) => a.status === "PENDING").length}`,
        "",
        ...scoped.map((r, i) => `${i + 1}. [${STATUS_META[r.status]?.label || r.status}] ${r.title} — ${r.facultyName} (${getCategory(r.categoryId).label}, ${r.academicMonth})`),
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
      const header = ["ID", "Faculty ID", "Faculty Name", "Title", "Category", "Role", "Venue/Journal", "Month", "Date", "Indexing", "Status", "Remarks"];
      const rows = scoped.map((r) =>
        [r.id, r.facultyId, r.facultyName, r.title, getCategory(r.categoryId).label, r.rolePerformed, r.venueOrJournal, r.academicMonth, r.activityDate, r.indexingLevel, r.status, r.adminRemarks]
          .map(csvCell)
          .join(","),
      );
      const blob = new Blob([[header.join(","), ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "asco_portal_report_ay2026_27.csv";
      a.click();
      URL.revokeObjectURL(url);
      showToast("CSV exported");
    });
  }

  function renderApp() {
    applyTheme();
    if (!state.session) {
      el("loginView").hidden = false;
      el("workspaceView").hidden = true;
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

  /* ---------------- GLOBAL EVENT BINDINGS ---------------- */
  el("roleFacultyBtn").addEventListener("click", () => selectLoginRole("faculty"));
  el("roleAdminBtn").addEventListener("click", () => selectLoginRole("admin"));
  el("quickFacultyBtn").addEventListener("click", () => fillDemo("faculty", "ASCO-04"));
  el("quickAdminBtn").addEventListener("click", () => fillDemo("admin", "ASCO-01"));
  el("loginForm").addEventListener("submit", handleLoginSubmit);
  el("togglePasswordBtn").addEventListener("click", () => {
    const inp = el("passwordInput");
    const isPw = inp.type === "password";
    inp.type = isPw ? "text" : "password";
    el("eyeIcon").textContent = isPw ? "visibility_off" : "visibility";
  });
  el("openLoginDirectoryBtn").addEventListener("click", openLoginDirectoryModal);
  el("loginThemeToggle").addEventListener("click", toggleTheme);
  el("workspaceThemeToggle").addEventListener("click", toggleTheme);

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

    const themeBtn = e.target.closest("[data-theme-mode]");
    if (themeBtn) {
      setThemeMode(themeBtn.dataset.themeMode);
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
      const member = FACULTY_DIRECTORY.find((m) => m.id === pickMember.dataset.pickMember);
      if (member) {
        fillDemo(member.isAdmin ? "admin" : "faculty", member.id);
        closeModal();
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
      const member = FACULTY_DIRECTORY.find((m) => m.id === openFac.dataset.openFaculty);
      if (!member) return;
      const recs = state.activities.filter((a) => a.facultyId === member.id && a.status !== "DRAFT");
      openModal(`
        <div class="section-header">
          <div style="display:flex;align-items:center;gap:12px;">
            <div class="avatar sm" style="background:${esc(member.color)}22;color:${esc(member.color)};border:1.5px solid ${esc(member.color)};">${esc(getInitials(member.name))}</div>
            <div>
              <h3 style="margin:0;">${esc(member.name)}</h3>
              <p class="font-mono" style="margin:2px 0 0;font-size:12px;color:var(--on-surface-variant);">${esc(member.id)} · ${esc(member.designation)}</p>
            </div>
          </div>
          <button class="icon-btn" type="button" data-close-modal aria-label="Close"><span class="material-symbols-outlined">close</span></button>
        </div>
        <p style="margin:0;font-size:13px;color:var(--primary);">${esc(member.specialization)}</p>
        <div class="activity-list" style="max-height:380px;overflow-y:auto;">
          ${recs.length ? recs.map((r) => renderActivityCard(r, false, false)).join("") : renderEmpty(`No submitted activities logged yet for ${member.name}.`)}
        </div>
      `);
    }
  });

  renderApp();
})();
