(() => {
  "use strict";

  const CONFIG = window.CHAT_BAN_PANEL_CONFIG || {};
  const POLL_INTERVAL_MS =
    typeof CONFIG.pollIntervalMs === "number" && CONFIG.pollIntervalMs >= 10000
      ? CONFIG.pollIntervalMs
      : 30000;

  const STORAGE_KEYS = {
    apiBaseUrl: "deep9_chat_ban_api_base_url",
    adminDisplayName: "deep9_chat_ban_admin_name",
  };

  const state = {
    apiBaseUrl: "",
    adminToken: "",
    adminIdentity: "",
    adminDisplayName: loadPref(STORAGE_KEYS.adminDisplayName, ""),
    players: [],
    totalMatched: 0,
    bannedTotal: 0,
    scannedCount: 0,
    banFilter: "all",
    query: "",
    loadingPlayers: false,
    selectedPlayerId: "",
    selectedPlayerDetail: null,
    loadingDetail: false,
    detailError: "",
    modalPlayer: null,
    submittingBan: false,
    unbanConfirmId: "",
    submittingUnban: false,
    pollTimerId: null,
    countdownTimerId: null,
  };

  const els = {
    authView: document.getElementById("authView"),
    appView: document.getElementById("appView"),
    loginForm: document.getElementById("loginForm"),
    apiBaseInput: document.getElementById("apiBaseInput"),
    adminDisplayNameInput: document.getElementById("adminDisplayNameInput"),
    passcodeInput: document.getElementById("passcodeInput"),
    authErrorBox: document.getElementById("authErrorBox"),
    loginSubmitBtn: document.getElementById("loginSubmitBtn"),

    connectedOriginLabel: document.getElementById("connectedOriginLabel"),
    lastUpdatedLabel: document.getElementById("lastUpdatedLabel"),
    refreshBtn: document.getElementById("refreshBtn"),
    logoutBtn: document.getElementById("logoutBtn"),
    toastBox: document.getElementById("toastBox"),

    kpiScanned: document.getElementById("kpiScanned"),
    kpiBanned: document.getElementById("kpiBanned"),
    kpiMatched: document.getElementById("kpiMatched"),

    searchForm: document.getElementById("searchForm"),
    searchInput: document.getElementById("searchInput"),
    clearSearchBtn: document.getElementById("clearSearchBtn"),
    filterBtns: Array.from(document.querySelectorAll(".seg-btn[data-ban-filter]")),

    playersCountMeta: document.getElementById("playersCountMeta"),
    playersList: document.getElementById("playersList"),
    detailPanel: document.getElementById("detailPanel"),

    banModal: document.getElementById("banModal"),
    banForm: document.getElementById("banForm"),
    banModalTitle: document.getElementById("banModalTitle"),
    banModalCloseBtn: document.getElementById("banModalCloseBtn"),
    banTargetName: document.getElementById("banTargetName"),
    banTargetId: document.getElementById("banTargetId"),
    banAdminNameInput: document.getElementById("banAdminNameInput"),
    banReasonInput: document.getElementById("banReasonInput"),
    banModalError: document.getElementById("banModalError"),
    banCancelBtn: document.getElementById("banCancelBtn"),
    banSubmitBtn: document.getElementById("banSubmitBtn"),
    banDurationRadios: Array.from(document.querySelectorAll('input[name="banDuration"]')),
  };

  function loadPref(key, fallback) {
    try {
      const val = localStorage.getItem(key);
      return val !== null ? String(val) : fallback;
    } catch {
      return fallback;
    }
  }

  function savePref(key, value) {
    try {
      localStorage.setItem(key, String(value));
    } catch {
      // ignore storage errors
    }
  }

  function normalizeApiBaseUrl(raw) {
    const trimmed = String(raw || "").trim();
    if (!trimmed) return "";
    let parsed;
    try {
      parsed = new URL(trimmed);
    } catch {
      throw new Error("صيغة رابط خادم اللعبة غير صالحة. يجب أن يبدأ بـ https:// أو http://");
    }
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      throw new Error("يجب أن يستخدم رابط الخادم بروتوكول HTTP أو HTTPS فقط.");
    }
    return parsed.origin + parsed.pathname.replace(/\/+$/, "");
  }

  function sanitizeImageUrl(rawUrl) {
    const clean = String(rawUrl || "").trim();
    if (!clean) return "";
    try {
      const parsed = new URL(clean);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        return parsed.toString();
      }
      return "";
    } catch {
      return "";
    }
  }

  function formatNumber(n) {
    try {
      return new Intl.NumberFormat("ar-SA").format(Number(n || 0));
    } catch {
      return String(n || 0);
    }
  }

  function formatDateTime(iso) {
    if (!iso) return "—";
    try {
      return new Intl.DateTimeFormat("ar-SA", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(iso));
    } catch {
      return String(iso);
    }
  }

  function formatRemainingMs(ms) {
    const safe = Math.max(0, Number(ms || 0));
    if (safe <= 0) return "منتهي";
    const totalSec = Math.ceil(safe / 1000);
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    return [h, m, s].map((v) => String(v).padStart(2, "0")).join(":");
  }

  function getActiveBan(rawBan) {
    if (!rawBan || typeof rawBan !== "object" || rawBan.active !== true) return null;
    if (rawBan.type !== "1h" && rawBan.type !== "24h" && rawBan.type !== "permanent") return null;
    if (rawBan.type !== "permanent") {
      const expMs = Date.parse(String(rawBan.expiresAt || ""));
      if (!Number.isFinite(expMs) || Date.now() >= expMs) return null;
    }
    return rawBan;
  }

  function getDurationLabel(type) {
    if (type === "1h") return "حظر ساعة واحدة";
    if (type === "24h") return "حظر 24 ساعة";
    if (type === "permanent") return "حظر دائم";
    return "حظر الشات";
  }

  function getShortBanLabel(type) {
    if (type === "1h") return "محظور (ساعة)";
    if (type === "24h") return "محظور (24 س)";
    if (type === "permanent") return "محظور دائم";
    return "محظور";
  }

  function getActionLabel(action) {
    if (action === "edit") return "تعديل حظر";
    if (action === "unban") return "رفع حظر";
    return "حظر جديد";
  }

  function getDefaultAdminName() {
    if (state.adminDisplayName && state.adminDisplayName.trim()) {
      return state.adminDisplayName.trim();
    }
    if (state.adminIdentity && state.adminIdentity !== "admin_passcode") {
      return state.adminIdentity;
    }
    return "";
  }

  function createBadge(text, variant) {
    const el = document.createElement("span");
    el.className = `badge badge-${variant || "muted"}`;
    el.textContent = text;
    return el;
  }

  function createAvatar(rawAvatar, large) {
    const wrap = document.createElement("div");
    wrap.className = `avatar-chip${large ? " avatar-chip-lg" : ""}`;
    const safeUrl = sanitizeImageUrl(rawAvatar);
    if (safeUrl) {
      const img = document.createElement("img");
      img.src = safeUrl;
      img.alt = "";
      img.loading = "lazy";
      img.addEventListener("error", () => {
        wrap.textContent = "⚓";
      });
      wrap.appendChild(img);
    } else {
      const txt = String(rawAvatar || "").trim();
      wrap.textContent = txt && txt.length <= 4 ? txt : "⚓";
    }
    return wrap;
  }

  function showToast(msg, type) {
    els.toastBox.textContent = msg;
    els.toastBox.className = `alert-box ${type === "error" ? "alert-error" : "alert-success"}`;
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      els.toastBox.classList.add("hidden");
    }, 5500);
  }

  function showAuthError(msg) {
    els.authErrorBox.textContent = msg;
    els.authErrorBox.classList.remove("hidden");
  }

  function clearAuthError() {
    els.authErrorBox.textContent = "";
    els.authErrorBox.classList.add("hidden");
  }

  async function copyText(text, label) {
    try {
      await navigator.clipboard.writeText(String(text || ""));
      showToast(`تم نسخ ${label}.`, "success");
    } catch {
      showToast(`تعذر النسخ التلقائي لـ ${label}.`, "error");
    }
  }

  async function apiFetch(path, options) {
    const opts = options || {};
    const headers = new Headers(opts.headers || {});
    if (state.adminToken) {
      headers.set("x-admin-token", state.adminToken);
    }
    if (opts.body && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }

    const res = await fetch(`${state.apiBaseUrl}${path}`, {
      ...opts,
      headers,
    });

    const data = await res.json().catch(() => ({}));
    if ((res.status === 401 || res.status === 403) && state.adminToken && path !== "/api/admin/auth") {
      logout(data?.error || "انتهت صلاحية الجلسة الإدارية. يرجى تسجيل الدخول مجدداً.");
    }

    if (!res.ok || data?.success === false) {
      throw new Error(data?.error || `خطأ من الخادم (${res.status})`);
    }
    return data;
  }

  function startTimers() {
    stopTimers();
    state.pollTimerId = setInterval(() => {
      if (!state.adminToken) return;
      fetchPlayers({ silent: true }).catch(() => {});
    }, POLL_INTERVAL_MS);

    state.countdownTimerId = setInterval(() => {
      const nodes = els.detailPanel.querySelectorAll("[data-expires-at]");
      const nowMs = Date.now();
      let expiredNow = false;
      nodes.forEach((node) => {
        const expMs = Number(node.getAttribute("data-expires-at") || 0);
        if (!expMs) return;
        const remaining = expMs - nowMs;
        if (remaining > 0) {
          node.textContent = formatRemainingMs(remaining);
          node.classList.add("active");
          node.classList.remove("expired");
        } else {
          node.textContent = "منتهي";
          node.classList.remove("active");
          node.classList.add("expired");
          expiredNow = true;
        }
      });
      if (expiredNow && state.selectedPlayerDetail) {
        renderPlayersList();
        renderPlayerDetail();
      }
    }, 1000);
  }

  function stopTimers() {
    if (state.pollTimerId) {
      clearInterval(state.pollTimerId);
      state.pollTimerId = null;
    }
    if (state.countdownTimerId) {
      clearInterval(state.countdownTimerId);
      state.countdownTimerId = null;
    }
  }

  function logout(message) {
    stopTimers();
    closeBanModal();
    state.adminToken = "";
    state.adminIdentity = "";
    state.players = [];
    state.selectedPlayerId = "";
    state.selectedPlayerDetail = null;
    state.detailError = "";
    state.unbanConfirmId = "";

    els.appView.classList.add("hidden");
    els.authView.classList.remove("hidden");
    if (message) {
      showAuthError(message);
    } else {
      clearAuthError();
    }
  }

  function syncKpis() {
    els.kpiScanned.textContent = formatNumber(state.scannedCount);
    els.kpiBanned.textContent = formatNumber(state.bannedTotal);
    els.kpiMatched.textContent = formatNumber(state.totalMatched);
  }

  function renderPlayersList() {
    els.playersList.textContent = "";

    if (state.loadingPlayers) {
      const box = document.createElement("div");
      box.className = "empty-state";
      box.textContent = "جاري تحميل اللاعبين...";
      els.playersList.appendChild(box);
      return;
    }

    els.playersCountMeta.textContent = `${formatNumber(state.players.length)} / ${formatNumber(state.totalMatched)}`;

    if (state.players.length === 0) {
      const box = document.createElement("div");
      box.className = "empty-state";
      box.textContent =
        state.banFilter === "banned"
          ? "لا يوجد لاعبون محظورون حالياً."
          : state.query
            ? "لا توجد نتائج مطابقة لهذا البحث."
            : "لا يوجد لاعبون لعرضهم.";
      els.playersList.appendChild(box);
      return;
    }

    const frag = document.createDocumentFragment();
    state.players.forEach((player) => {
      const activeBan = getActiveBan(player.chatBan);
      const row = document.createElement("button");
      row.type = "button";
      row.className = `player-row${player.id === state.selectedPlayerId ? " active" : ""}${activeBan ? " is-banned" : ""}`;
      row.addEventListener("click", () => fetchPlayerDetail(player.id));

      const top = document.createElement("div");
      top.className = "player-row-top";

      const idWrap = document.createElement("div");
      idWrap.className = "player-identity";
      idWrap.appendChild(createAvatar(player.avatar, false));

      const nameWrap = document.createElement("div");
      nameWrap.className = "name-wrap";
      const nameEl = document.createElement("div");
      nameEl.className = "player-name";
      nameEl.textContent = player.name || "قبطان بدون اسم";
      const idEl = document.createElement("div");
      idEl.className = "player-id";
      idEl.dir = "ltr";
      idEl.textContent = player.id;
      nameWrap.append(nameEl, idEl);
      idWrap.appendChild(nameWrap);

      top.append(idWrap, createBadge(`م.${formatNumber(player.level)}`, "info"));

      const footer = document.createElement("div");
      footer.className = "player-row-footer";
      footer.appendChild(
        activeBan
          ? createBadge(getShortBanLabel(activeBan.type), "danger")
          : createBadge("غير محظور", "ok")
      );

      if (activeBan && activeBan.bannedBy) {
        const bySpan = document.createElement("span");
        bySpan.className = "muted-meta";
        bySpan.textContent = `بواسطة: ${activeBan.bannedBy}`;
        footer.appendChild(bySpan);
      }

      row.append(top, footer);
      frag.appendChild(row);
    });

    els.playersList.appendChild(frag);
  }

  function renderPlayerDetail() {
    els.detailPanel.textContent = "";

    if (state.loadingDetail) {
      const box = document.createElement("div");
      box.className = "empty-state";
      box.textContent = "جاري تحميل بيانات اللاعب...";
      els.detailPanel.appendChild(box);
      return;
    }

    if (state.detailError) {
      const box = document.createElement("div");
      box.className = "alert-box alert-error";
      box.textContent = state.detailError;
      els.detailPanel.appendChild(box);
      return;
    }

    const p = state.selectedPlayerDetail;
    if (!p) {
      const box = document.createElement("div");
      box.className = "empty-state";
      box.textContent = "اختر لاعباً من القائمة أو ابحث عنه لإدارة حالة الحظر في الشات العام.";
      els.detailPanel.appendChild(box);
      return;
    }

    const activeBan = getActiveBan(p.chatBan);
    const frag = document.createDocumentFragment();

    // 1. Identity Card
    const identityCard = document.createElement("article");
    identityCard.className = "card";

    const header = document.createElement("div");
    header.className = "detail-header";

    const hero = document.createElement("div");
    hero.className = "detail-hero";
    hero.appendChild(createAvatar(p.avatar, true));

    const heroText = document.createElement("div");
    const nameEl = document.createElement("h3");
    nameEl.className = "detail-name";
    nameEl.textContent = p.name || "قبطان بدون اسم";

    const idRow = document.createElement("div");
    idRow.className = "detail-id-row";
    const idCode = document.createElement("code");
    idCode.className = "ref-code";
    idCode.dir = "ltr";
    idCode.textContent = p.id;
    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "btn btn-ghost btn-sm";
    copyBtn.textContent = "نسخ المعرّف";
    copyBtn.addEventListener("click", () => copyText(p.id, "معرّف اللاعب"));
    idRow.append(idCode, copyBtn);

    heroText.append(nameEl, idRow);
    hero.appendChild(heroText);

    const actionsTop = document.createElement("div");
    actionsTop.className = "action-row";
    actionsTop.appendChild(
      activeBan
        ? createBadge(getDurationLabel(activeBan.type), "danger")
        : createBadge("غير محظور", "ok")
    );
    const topBanBtn = document.createElement("button");
    topBanBtn.type = "button";
    topBanBtn.className = activeBan ? "btn btn-danger-outline btn-sm" : "btn btn-danger btn-sm";
    topBanBtn.textContent = activeBan ? "تعديل الحظر" : "حظر الشخص";
    topBanBtn.addEventListener("click", () => openBanModal(p));
    actionsTop.appendChild(topBanBtn);

    header.append(hero, actionsTop);

    const metaRow = document.createElement("div");
    metaRow.className = "detail-meta-row";
    [
      `المستوى: ${formatNumber(p.level)}`,
      `القبيلة: ${p.tribeName || p.tribeId || "بدون قبيلة"}`,
      `البريد: ${p.email || "—"}`,
      `آخر نشاط: ${formatDateTime(p.lastActiveAt || p.updatedAt)}`,
    ].forEach((txt) => {
      const span = document.createElement("span");
      span.textContent = txt;
      metaRow.appendChild(span);
    });

    identityCard.append(header, metaRow);
    frag.appendChild(identityCard);

    // 2. Chat Ban Control Card
    const banCard = document.createElement("article");
    banCard.className = `card${activeBan ? " is-banned-card" : ""}`;

    const banHead = document.createElement("div");
    banHead.className = "section-head";
    const banTitle = document.createElement("h4");
    banTitle.textContent = "حالة حظر الشات العام";
    banHead.append(
      banTitle,
      activeBan
        ? createBadge(getDurationLabel(activeBan.type), "danger")
        : createBadge("مسموح له بالكتابة", "ok")
    );
    banCard.appendChild(banHead);

    if (!activeBan) {
      const row = document.createElement("div");
      row.className = "unbanned-row";
      const note = document.createElement("div");
      note.className = "note-box";
      note.textContent =
        "هذا اللاعب غير محظور حالياً ويمكنه الكتابة في الشات العام. اضغط زر حظر الشخص لاختيار مدة الحظر (ساعة واحدة، 24 ساعة، أو دائم).";
      const banBtn = document.createElement("button");
      banBtn.type = "button";
      banBtn.className = "btn btn-danger";
      banBtn.textContent = "حظر الشخص";
      banBtn.addEventListener("click", () => openBanModal(p));
      row.append(note, banBtn);
      banCard.appendChild(row);
    } else {
      const reasonBox = document.createElement("div");
      reasonBox.className = "reason-box";
      const rLabel = document.createElement("span");
      rLabel.className = "reason-label";
      rLabel.textContent = "سبب الحظر";
      const rText = document.createElement("span");
      rText.className = "reason-text";
      rText.textContent = activeBan.reason || "—";
      reasonBox.append(rLabel, rText);
      banCard.appendChild(reasonBox);

      const grid = document.createElement("div");
      grid.className = "ban-info-grid";

      const addTile = (lbl, val, extraEl) => {
        const tile = document.createElement("div");
        tile.className = "info-tile";
        const l = document.createElement("span");
        l.className = "meta-label";
        l.textContent = lbl;
        tile.appendChild(l);
        if (extraEl) {
          tile.appendChild(extraEl);
        } else {
          const v = document.createElement("span");
          v.className = "meta-value";
          v.textContent = val;
          tile.appendChild(v);
        }
        grid.appendChild(tile);
      };

      addTile("اسم الإداري الذي نفّذ القرار", activeBan.bannedBy || "الإدارة");
      addTile("تاريخ تنفيذ الحظر", formatDateTime(activeBan.bannedAt));

      if (activeBan.type === "permanent" || !activeBan.expiresAt) {
        addTile("وقت انتهاء الحظر", "دائم حتى تقوم الإدارة برفع الحظر");
        addTile("المدة المتبقية", "دائم");
      } else {
        const expMs = Date.parse(activeBan.expiresAt);
        const remMs = Math.max(0, expMs - Date.now());
        addTile("وقت انتهاء الحظر المؤقت", formatDateTime(activeBan.expiresAt));
        const remEl = document.createElement("span");
        remEl.className = `countdown ${remMs > 0 ? "active" : "expired"}`;
        remEl.setAttribute("data-expires-at", String(expMs));
        remEl.textContent = remMs > 0 ? formatRemainingMs(remMs) : "منتهي";
        addTile("العداد التنازلي المتبقي", "", remEl);
      }

      banCard.appendChild(grid);

      const actions = document.createElement("div");
      actions.className = "action-row";

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "btn btn-secondary";
      editBtn.disabled = state.submittingUnban;
      editBtn.textContent = "تعديل الحظر";
      editBtn.addEventListener("click", () => openBanModal(p));
      actions.appendChild(editBtn);

      if (state.unbanConfirmId === p.id) {
        const confirmBtn = document.createElement("button");
        confirmBtn.type = "button";
        confirmBtn.className = "btn btn-primary";
        confirmBtn.disabled = state.submittingUnban;
        confirmBtn.textContent = state.submittingUnban ? "جاري رفع الحظر..." : "تأكيد رفع الحظر";
        confirmBtn.addEventListener("click", () => liftBan(p));

        const cancelBtn = document.createElement("button");
        cancelBtn.type = "button";
        cancelBtn.className = "btn btn-ghost";
        cancelBtn.disabled = state.submittingUnban;
        cancelBtn.textContent = "إلغاء";
        cancelBtn.addEventListener("click", () => {
          state.unbanConfirmId = "";
          renderPlayerDetail();
        });

        actions.append(confirmBtn, cancelBtn);
      } else {
        const unbanBtn = document.createElement("button");
        unbanBtn.type = "button";
        unbanBtn.className = "btn btn-danger-outline";
        unbanBtn.disabled = state.submittingUnban;
        unbanBtn.textContent = "رفع الحظر";
        unbanBtn.addEventListener("click", () => {
          state.unbanConfirmId = p.id;
          renderPlayerDetail();
        });
        actions.appendChild(unbanBtn);
      }

      banCard.appendChild(actions);
    }

    frag.appendChild(banCard);

    // 3. Audit History Card
    const historyCard = document.createElement("article");
    historyCard.className = "card";
    const histHead = document.createElement("div");
    histHead.className = "section-head";
    const histTitle = document.createElement("h4");
    histTitle.textContent = "سجل قرارات الحظر لهذا اللاعب";
    const history = Array.isArray(p.chatBanHistory) ? p.chatBanHistory : [];
    histHead.append(histTitle, createBadge(`${formatNumber(history.length)} إجراء`, "muted"));
    historyCard.appendChild(histHead);

    if (history.length === 0) {
      const emptyNote = document.createElement("div");
      emptyNote.className = "note-box";
      emptyNote.textContent = "لا يوجد سجل قرارات حظر سابقة لهذا اللاعب.";
      historyCard.appendChild(emptyNote);
    } else {
      const list = document.createElement("div");
      list.className = "history-list";
      history.forEach((entry) => {
        const item = document.createElement("div");
        item.className = "history-row";

        const top = document.createElement("div");
        top.className = "history-top";
        const variant =
          entry.action === "unban" ? "ok" : entry.action === "edit" ? "warn" : "danger";
        const label =
          entry.action === "unban" || !entry.type
            ? getActionLabel(entry.action)
            : `${getActionLabel(entry.action)} • ${getDurationLabel(entry.type)}`;
        const timeEl = document.createElement("span");
        timeEl.className = "muted-meta tabular-nums";
        timeEl.textContent = formatDateTime(entry.at);
        top.append(createBadge(label, variant), timeEl);

        const reasonEl = document.createElement("div");
        reasonEl.className = "history-reason";
        reasonEl.textContent = entry.reason || "—";

        const metaEl = document.createElement("div");
        metaEl.className = "history-meta";
        const expiryNote = entry.expiresAt ? ` • ينتهي: ${formatDateTime(entry.expiresAt)}` : "";
        metaEl.textContent = `الإداري: ${entry.adminName || "الإدارة"}${expiryNote}`;

        item.append(top, reasonEl, metaEl);
        list.appendChild(item);
      });
      historyCard.appendChild(list);
    }

    frag.appendChild(historyCard);
    els.detailPanel.appendChild(frag);
  }

  function openBanModal(player) {
    if (!player || !player.id) return;
    const activeBan = getActiveBan(player.chatBan);
    state.modalPlayer = player;

    els.banModalError.classList.add("hidden");
    els.banModalError.textContent = "";
    els.banModalTitle.textContent = activeBan
      ? "تعديل حظر اللاعب من الشات العام"
      : "حظر اللاعب من الشات العام";
    els.banSubmitBtn.textContent = activeBan ? "حفظ تعديل الحظر" : "تنفيذ الحظر";
    els.banTargetName.textContent = player.name || "قبطان بدون اسم";
    els.banTargetId.textContent = player.id;

    const selectedType = activeBan ? activeBan.type : "1h";
    els.banDurationRadios.forEach((radio) => {
      radio.checked = radio.value === selectedType;
    });

    els.banAdminNameInput.value = activeBan?.bannedBy || getDefaultAdminName() || "";
    els.banReasonInput.value = activeBan?.reason || "";

    els.banModal.classList.remove("hidden");
    setTimeout(() => {
      if (!els.banAdminNameInput.value.trim()) {
        els.banAdminNameInput.focus();
      } else {
        els.banReasonInput.focus();
      }
    }, 30);
  }

  function closeBanModal() {
    els.banModal.classList.add("hidden");
    state.modalPlayer = null;
    els.banModalError.classList.add("hidden");
    els.banModalError.textContent = "";
  }

  async function handleBanSubmit(event) {
    event.preventDefault();
    const player = state.modalPlayer;
    if (!player || !player.id || state.submittingBan) return;

    const checkedRadio = els.banDurationRadios.find((r) => r.checked);
    const duration = checkedRadio ? checkedRadio.value : "1h";
    const adminName = String(els.banAdminNameInput.value || "").trim();
    const reason = String(els.banReasonInput.value || "").trim();

    els.banModalError.classList.add("hidden");
    els.banModalError.textContent = "";

    if (adminName.length < 2) {
      els.banModalError.textContent = "يرجى إدخال اسم الإداري المنفّذ للقرار (حرفين على الأقل).";
      els.banModalError.classList.remove("hidden");
      els.banAdminNameInput.focus();
      return;
    }

    if (reason.length < 2) {
      els.banModalError.textContent = "يرجى كتابة سبب واضح للحظر (حرفين على الأقل).";
      els.banModalError.classList.remove("hidden");
      els.banReasonInput.focus();
      return;
    }

    state.submittingBan = true;
    els.banSubmitBtn.disabled = true;
    const origText = els.banSubmitBtn.textContent;
    els.banSubmitBtn.textContent = "جاري الحفظ...";

    try {
      const data = await apiFetch(`/api/admin/players/${encodeURIComponent(player.id)}/ban`, {
        method: "POST",
        body: JSON.stringify({ duration, reason, adminName }),
      });

      state.adminDisplayName = adminName;
      savePref(STORAGE_KEYS.adminDisplayName, adminName);
      state.unbanConfirmId = "";

      if (state.selectedPlayerDetail && state.selectedPlayerDetail.id === player.id) {
        state.selectedPlayerDetail = {
          ...state.selectedPlayerDetail,
          chatBan: data.chatBan || null,
          chatBanHistory: Array.isArray(data.chatBanHistory)
            ? data.chatBanHistory
            : state.selectedPlayerDetail.chatBanHistory,
        };
      }

      closeBanModal();
      showToast(
        data.action === "edit"
          ? `تم تعديل حظر اللاعب ${player.name || player.id} (${getDurationLabel(duration)}).`
          : `تم حظر اللاعب ${player.name || player.id} من الشات العام (${getDurationLabel(duration)}).`,
        "success"
      );
      await fetchPlayers({ silent: true });
      renderPlayerDetail();
    } catch (err) {
      els.banModalError.textContent = err.message || "تعذر تنفيذ قرار الحظر.";
      els.banModalError.classList.remove("hidden");
    } finally {
      state.submittingBan = false;
      els.banSubmitBtn.disabled = false;
      els.banSubmitBtn.textContent = origText;
    }
  }

  async function liftBan(player) {
    if (!player || !player.id || state.submittingUnban) return;
    state.submittingUnban = true;
    renderPlayerDetail();

    try {
      const adminName = getDefaultAdminName() || state.adminIdentity || "الإدارة";
      const data = await apiFetch(`/api/admin/players/${encodeURIComponent(player.id)}/unban`, {
        method: "POST",
        body: JSON.stringify({ adminName }),
      });

      state.unbanConfirmId = "";
      if (state.selectedPlayerDetail && state.selectedPlayerDetail.id === player.id) {
        state.selectedPlayerDetail = {
          ...state.selectedPlayerDetail,
          chatBan: null,
          chatBanHistory: Array.isArray(data.chatBanHistory)
            ? data.chatBanHistory
            : state.selectedPlayerDetail.chatBanHistory,
        };
      }

      showToast(`تم رفع الحظر عن اللاعب ${player.name || player.id}.`, "success");
      await fetchPlayers({ silent: true });
      renderPlayerDetail();
    } catch (err) {
      showToast(err.message || "تعذر رفع الحظر عن اللاعب.", "error");
    } finally {
      state.submittingUnban = false;
      renderPlayerDetail();
    }
  }

  async function fetchPlayers(options) {
    if (!state.adminToken) return;
    const silent = Boolean(options && options.silent);
    if (!silent) {
      state.loadingPlayers = true;
      renderPlayersList();
    }

    try {
      const params = new URLSearchParams();
      if (state.query.trim()) {
        params.set("q", state.query.trim());
      }
      params.set("sort", "recent");
      params.set("limit", "100");
      if (state.banFilter !== "all") {
        params.set("banFilter", state.banFilter);
      }

      const data = await apiFetch(`/api/admin/players?${params.toString()}`);
      state.players = Array.isArray(data.players) ? data.players : [];
      state.totalMatched = Number(data.totalMatched ?? state.players.length);
      state.bannedTotal = Number(data.bannedTotal ?? 0);
      state.scannedCount = Number(data.scannedCount ?? state.players.length);
      state.loadingPlayers = false;

      els.lastUpdatedLabel.textContent = formatDateTime(new Date().toISOString());
      syncKpis();
      renderPlayersList();

      if (!silent && !state.selectedPlayerId && state.players.length > 0 && state.query.trim()) {
        fetchPlayerDetail(state.players[0].id);
      }
    } catch (err) {
      state.loadingPlayers = false;
      renderPlayersList();
      if (!silent) {
        showToast(err.message || "تعذر جلب قائمة اللاعبين.", "error");
      }
    }
  }

  async function fetchPlayerDetail(playerId) {
    if (!state.adminToken || !playerId) return;
    state.selectedPlayerId = String(playerId);
    state.unbanConfirmId = "";
    state.loadingDetail = true;
    state.detailError = "";
    renderPlayersList();
    renderPlayerDetail();

    try {
      const data = await apiFetch(`/api/admin/players/${encodeURIComponent(state.selectedPlayerId)}`);
      state.selectedPlayerDetail = data.player || null;
      state.loadingDetail = false;
      renderPlayerDetail();
    } catch (err) {
      state.selectedPlayerDetail = null;
      state.loadingDetail = false;
      state.detailError = err.message || "تعذر تحميل ملف اللاعب.";
      renderPlayerDetail();
    }
  }

  async function handleLogin(event) {
    event.preventDefault();
    clearAuthError();

    let normalizedBase = "";
    try {
      normalizedBase = normalizeApiBaseUrl(els.apiBaseInput.value);
    } catch (err) {
      showAuthError(err.message);
      return;
    }

    const passcode = String(els.passcodeInput.value || "").trim();
    if (!passcode) {
      showAuthError("يرجى إدخال رمز الدخول الإداري.");
      return;
    }

    const adminName = String(els.adminDisplayNameInput.value || "").trim();
    state.apiBaseUrl = normalizedBase;
    els.loginSubmitBtn.disabled = true;
    els.loginSubmitBtn.textContent = "جاري التحقق...";

    try {
      const authData = await apiFetch("/api/admin/auth", {
        method: "POST",
        body: JSON.stringify({ passcode }),
      });
      if (!authData.adminToken) {
        throw new Error("لم يرجع الخادم رمز جلسة إدارية صالحاً.");
      }

      state.adminToken = authData.adminToken;
      state.adminIdentity = authData.identity || "admin_passcode";

      const me = await apiFetch("/api/admin/me");
      if (!me.isAdmin) {
        state.adminToken = "";
        throw new Error("فشل التحقق من صلاحية الإدارة من الخادم.");
      }

      savePref(STORAGE_KEYS.apiBaseUrl, normalizedBase);
      if (adminName) {
        state.adminDisplayName = adminName;
        savePref(STORAGE_KEYS.adminDisplayName, adminName);
      }

      els.passcodeInput.value = "";
      els.connectedOriginLabel.textContent = normalizedBase || window.location.origin;

      els.authView.classList.add("hidden");
      els.appView.classList.remove("hidden");

      await fetchPlayers({ silent: false });
      startTimers();
    } catch (err) {
      state.adminToken = "";
      showAuthError(err.message || "تعذر الاتصال بالخادم أو رمز الإدارة غير صحيح.");
    } finally {
      els.loginSubmitBtn.disabled = false;
      els.loginSubmitBtn.textContent = "دخول إلى لوحة حظر الشات";
    }
  }

  function init() {
    const savedBase = loadPref(STORAGE_KEYS.apiBaseUrl, "");
    els.apiBaseInput.value = savedBase || String(CONFIG.apiBaseUrl || "").trim();
    els.adminDisplayNameInput.value = state.adminDisplayName || "";

    els.loginForm.addEventListener("submit", handleLogin);
    els.logoutBtn.addEventListener("click", () => logout(""));

    els.refreshBtn.addEventListener("click", async () => {
      els.refreshBtn.disabled = true;
      els.refreshBtn.textContent = "جاري التحديث...";
      await fetchPlayers({ silent: false });
      if (state.selectedPlayerId) {
        await fetchPlayerDetail(state.selectedPlayerId);
      }
      els.refreshBtn.disabled = false;
      els.refreshBtn.textContent = "تحديث";
    });

    els.searchForm.addEventListener("submit", (e) => {
      e.preventDefault();
      state.query = String(els.searchInput.value || "").trim();
      fetchPlayers({ silent: false });
    });

    els.clearSearchBtn.addEventListener("click", () => {
      els.searchInput.value = "";
      state.query = "";
      state.selectedPlayerId = "";
      state.selectedPlayerDetail = null;
      state.detailError = "";
      fetchPlayers({ silent: false });
      renderPlayerDetail();
    });

    els.filterBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        state.banFilter = btn.dataset.banFilter || "all";
        els.filterBtns.forEach((b) =>
          b.classList.toggle("active", b.dataset.banFilter === state.banFilter)
        );
        fetchPlayers({ silent: false });
      });
    });

    els.banForm.addEventListener("submit", handleBanSubmit);
    els.banModalCloseBtn.addEventListener("click", closeBanModal);
    els.banCancelBtn.addEventListener("click", closeBanModal);
    els.banModal.addEventListener("click", (e) => {
      if (e.target === els.banModal) {
        closeBanModal();
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !els.banModal.classList.contains("hidden")) {
        closeBanModal();
      }
    });
  }

  init();
})();
