(() => {
  "use strict";

  const CONFIG = window.ADMIN_PANEL_CONFIG || {};
  const POLL_INTERVAL_MS =
    typeof CONFIG.pollIntervalMs === "number" && CONFIG.pollIntervalMs >= 5000
      ? CONFIG.pollIntervalMs
      : 20000;

  const STORAGE_KEYS = {
    apiBaseUrl: "deep9_admin_api_base_url",
    soundEnabled: "deep9_admin_sound_enabled",
    browserNotifyEnabled: "deep9_admin_browser_notify_enabled",
  };

  const state = {
    apiBaseUrl: "",
    adminToken: "",
    adminIdentity: "",
    activeTab: "orders",
    statusFilter: "pending",
    searchQuery: "",
    orders: [],
    counts: { all: 0, pending: 0, approved: 0, rejected: 0 },
    loadingOrders: false,
    processingIds: new Set(),
    knownPendingIds: new Set(),
    hasLoadedBaseline: false,
    soundEnabled: loadBoolPref(STORAGE_KEYS.soundEnabled, true),
    browserNotifyEnabled: loadBoolPref(STORAGE_KEYS.browserNotifyEnabled, false),
    pollTimerId: null,
    audioCtx: null,
  };

  const els = {
    authView: document.getElementById("authView"),
    dashboardView: document.getElementById("dashboardView"),
    loginForm: document.getElementById("loginForm"),
    apiBaseInput: document.getElementById("apiBaseInput"),
    passcodeInput: document.getElementById("passcodeInput"),
    authErrorBox: document.getElementById("authErrorBox"),
    loginSubmitBtn: document.getElementById("loginSubmitBtn"),

    sidebar: document.getElementById("sidebar"),
    sidebarBackdrop: document.getElementById("sidebarBackdrop"),
    mobileMenuBtn: document.getElementById("mobileMenuBtn"),
    navItems: Array.from(document.querySelectorAll(".nav-item")),
    sidebarPendingBadge: document.getElementById("sidebarPendingBadge"),
    connectedOriginLabel: document.getElementById("connectedOriginLabel"),
    lastPollLabel: document.getElementById("lastPollLabel"),
    logoutBtn: document.getElementById("logoutBtn"),

    topbarTitle: document.getElementById("topbarTitle"),
    topbarSubtitle: document.getElementById("topbarSubtitle"),
    quickSoundBtn: document.getElementById("quickSoundBtn"),
    quickSoundLabel: document.getElementById("quickSoundLabel"),
    quickNotifyBtn: document.getElementById("quickNotifyBtn"),
    quickNotifyLabel: document.getElementById("quickNotifyLabel"),
    manualRefreshBtn: document.getElementById("manualRefreshBtn"),

    newOrderBanner: document.getElementById("newOrderBanner"),
    newOrderBannerTitle: document.getElementById("newOrderBannerTitle"),
    newOrderBannerDesc: document.getElementById("newOrderBannerDesc"),
    jumpToPendingBtn: document.getElementById("jumpToPendingBtn"),
    dismissBannerBtn: document.getElementById("dismissBannerBtn"),
    globalToastBox: document.getElementById("globalToastBox"),

    ordersSection: document.getElementById("ordersSection"),
    configSection: document.getElementById("configSection"),
    notificationsSection: document.getElementById("notificationsSection"),

    kpiPending: document.getElementById("kpiPending"),
    kpiApproved: document.getElementById("kpiApproved"),
    kpiRejected: document.getElementById("kpiRejected"),
    kpiAll: document.getElementById("kpiAll"),
    filterCountPending: document.getElementById("filterCountPending"),
    filterCountApproved: document.getElementById("filterCountApproved"),
    filterCountRejected: document.getElementById("filterCountRejected"),
    filterCountAll: document.getElementById("filterCountAll"),
    filterButtons: Array.from(document.querySelectorAll(".seg-btn")),
    orderSearchInput: document.getElementById("orderSearchInput"),
    ordersListContainer: document.getElementById("ordersListContainer"),

    transferConfigForm: document.getElementById("transferConfigForm"),
    cfgBankName: document.getElementById("cfgBankName"),
    cfgAccountHolder: document.getElementById("cfgAccountHolder"),
    cfgIban: document.getElementById("cfgIban"),
    cfgAccountNumber: document.getElementById("cfgAccountNumber"),
    cfgStcPay: document.getElementById("cfgStcPay"),
    cfgInstructions: document.getElementById("cfgInstructions"),
    configUpdatedLabel: document.getElementById("configUpdatedLabel"),
    saveConfigBtn: document.getElementById("saveConfigBtn"),
    reloadConfigBtn: document.getElementById("reloadConfigBtn"),

    toggleSoundSettingBtn: document.getElementById("toggleSoundSettingBtn"),
    browserPermDesc: document.getElementById("browserPermDesc"),
    requestBrowserPermBtn: document.getElementById("requestBrowserPermBtn"),
    testAlertBtn: document.getElementById("testAlertBtn"),

    receiptLightbox: document.getElementById("receiptLightbox"),
    lightboxTitle: document.getElementById("lightboxTitle"),
    lightboxOpenLink: document.getElementById("lightboxOpenLink"),
    lightboxCloseBtn: document.getElementById("lightboxCloseBtn"),
    lightboxImage: document.getElementById("lightboxImage"),
  };

  function loadBoolPref(key, fallback) {
    try {
      const val = localStorage.getItem(key);
      if (val === "true") return true;
      if (val === "false") return false;
      return fallback;
    } catch {
      return fallback;
    }
  }

  function savePref(key, value) {
    try {
      localStorage.setItem(key, String(value));
    } catch {
      // Ignore storage quota errors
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
      throw new Error("رابط خادم اللعبة يجب أن يستخدم بروتوكول HTTP أو HTTPS فقط.");
    }
    return parsed.origin + parsed.pathname.replace(/\/+$/, "");
  }

  function sanitizeHttpUrl(rawUrl) {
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

  function openReceiptLightbox(url, titleText) {
    const safeUrl = sanitizeHttpUrl(url);
    if (!safeUrl) return;
    els.lightboxTitle.textContent = titleText || "معاينة صورة الإيصال";
    els.lightboxImage.src = safeUrl;
    els.lightboxOpenLink.href = safeUrl;
    els.receiptLightbox.classList.remove("hidden");
  }

  function closeReceiptLightbox() {
    els.receiptLightbox.classList.add("hidden");
    els.lightboxImage.src = "";
  }

  function buildApiUrl(path) {
    return `${state.apiBaseUrl}${path}`;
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

  function showAuthError(msg) {
    els.authErrorBox.textContent = msg;
    els.authErrorBox.classList.remove("hidden");
  }

  function clearAuthError() {
    els.authErrorBox.textContent = "";
    els.authErrorBox.classList.add("hidden");
  }

  function showToast(message, type = "success") {
    els.globalToastBox.textContent = message;
    els.globalToastBox.className = `alert-box ${type === "error" ? "alert-error" : "alert-success"}`;
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      els.globalToastBox.classList.add("hidden");
    }, 5500);
  }

  function unlockAudioContext() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!state.audioCtx) {
      state.audioCtx = new AudioCtx();
    }
    if (state.audioCtx.state === "suspended") {
      state.audioCtx.resume().catch(() => {});
    }
    return state.audioCtx;
  }

  function playAlertChime() {
    if (!state.soundEnabled) return;
    try {
      const ctx = unlockAudioContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const notes = [
        { freq: 659.25, start: 0, dur: 0.14 },
        { freq: 880.0, start: 0.16, dur: 0.22 },
      ];

      notes.forEach((n) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(n.freq, now + n.start);

        gain.gain.setValueAtTime(0.001, now + n.start);
        gain.gain.exponentialRampToValueAtTime(0.18, now + n.start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + n.start + n.dur);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + n.start);
        osc.stop(now + n.start + n.dur + 0.02);
      });
    } catch {
      // Ignore autoplay blocks until user interaction
    }
  }

  function getNotificationPermission() {
    if (typeof window === "undefined" || !("Notification" in window)) {
      return "unsupported";
    }
    return Notification.permission;
  }

  function triggerBrowserNotification(title, body) {
    if (!state.browserNotifyEnabled) return;
    if (getNotificationPermission() !== "granted") return;
    try {
      const notification = new Notification(title, {
        body,
        tag: "deep9-new-transfer-order",
        renotify: true,
      });
      notification.onclick = () => {
        try {
          window.focus();
          switchTab("orders");
          state.statusFilter = "pending";
          syncFilterButtons();
          renderOrders();
          notification.close();
        } catch {
          // ignore
        }
      };
    } catch {
      // ignore Notification constructor errors
    }
  }

  function syncNotificationUI() {
    els.quickSoundLabel.textContent = state.soundEnabled ? "الصوت: مفعّل" : "الصوت: مكتوم";
    els.toggleSoundSettingBtn.textContent = state.soundEnabled ? "تعطيل الصوت" : "تفعيل الصوت";

    const perm = getNotificationPermission();
    if (perm === "unsupported") {
      els.quickNotifyLabel.textContent = "الإشعارات غير مدعومة";
      els.quickNotifyBtn.disabled = true;
      els.requestBrowserPermBtn.disabled = true;
      els.browserPermDesc.textContent = "هذا المتصفح لا يدعم إشعارات سطح المكتب.";
      return;
    }

    if (perm === "granted") {
      els.quickNotifyBtn.disabled = false;
      els.requestBrowserPermBtn.disabled = false;
      els.quickNotifyLabel.textContent = state.browserNotifyEnabled
        ? "إشعار المتصفح: مفعّل"
        : "إشعار المتصفح: متوقف";
      els.requestBrowserPermBtn.textContent = state.browserNotifyEnabled
        ? "إيقاف إشعارات المتصفح"
        : "تشغيل إشعارات المتصفح";
      els.browserPermDesc.textContent = state.browserNotifyEnabled
        ? "حالة الإذن: مسموح ومفعّل لإرسال تنبيه فوري عند وصول الطلبات."
        : "حالة الإذن: مسموح من المتصفح، وموقوف مؤقتاً من اللوحة.";
    } else if (perm === "denied") {
      els.quickNotifyLabel.textContent = "الإشعارات محظورة";
      els.browserPermDesc.textContent =
        "حالة الإذن: محظور من إعدادات المتصفح. يرجى السماح للإشعارات من شريط العنوان.";
      els.requestBrowserPermBtn.textContent = "محظور من المتصفح";
    } else {
      els.quickNotifyLabel.textContent = "تفعيل إشعارات المتصفح";
      els.requestBrowserPermBtn.textContent = "طلب إذن الإشعارات";
      els.browserPermDesc.textContent = "حالة الإذن: لم يُمنح بعد. اضغط للسماح بإشعارات المتصفح.";
    }
  }

  async function toggleOrRequestBrowserNotifications() {
    const perm = getNotificationPermission();
    if (perm === "unsupported") {
      showToast("متصفحك الحالي لا يدعم إشعارات النظام.", "error");
      return;
    }
    if (perm === "denied") {
      showToast("تم حظر الإشعارات من المتصفح. فعّلها من إعدادات الموقع ثم حدّث الصفحة.", "error");
      return;
    }
    if (perm === "default") {
      const result = await Notification.requestPermission();
      if (result === "granted") {
        state.browserNotifyEnabled = true;
        savePref(STORAGE_KEYS.browserNotifyEnabled, true);
        showToast("تم تفعيل إشعارات المتصفح بنجاح.");
      } else {
        state.browserNotifyEnabled = false;
        savePref(STORAGE_KEYS.browserNotifyEnabled, false);
        showToast("لم تتم الموافقة على إشعارات المتصفح.", "error");
      }
      syncNotificationUI();
      return;
    }

    state.browserNotifyEnabled = !state.browserNotifyEnabled;
    savePref(STORAGE_KEYS.browserNotifyEnabled, state.browserNotifyEnabled);
    syncNotificationUI();
    showToast(state.browserNotifyEnabled ? "تم تفعيل إشعارات المتصفح." : "تم إيقاف إشعارات المتصفح.");
  }

  async function apiFetch(path, options = {}) {
    const headers = new Headers(options.headers || {});
    if (state.adminToken) {
      headers.set("x-admin-token", state.adminToken);
    }
    if (options.body && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }

    const response = await fetch(buildApiUrl(path), {
      ...options,
      headers,
    });

    const payload = await response.json().catch(() => ({}));
    if (response.status === 401 || response.status === 403) {
      if (state.adminToken && path !== "/api/admin/auth") {
        handleSessionExpired(payload?.error || "انتهت صلاحية الجلسة الإدارية أو تم رفض الصلاحية.");
      }
    }

    if (!response.ok || payload?.success === false) {
      throw new Error(payload?.error || `خطأ من الخادم (${response.status})`);
    }

    return payload;
  }

  function handleSessionExpired(reason) {
    logout(reason);
  }

  function startPolling() {
    stopPolling();
    state.pollTimerId = setInterval(() => {
      if (!state.adminToken) return;
      fetchOrders({ silent: true, isPoll: true }).catch(() => {});
    }, POLL_INTERVAL_MS);
  }

  function stopPolling() {
    if (state.pollTimerId) {
      clearInterval(state.pollTimerId);
      state.pollTimerId = null;
    }
  }

  function logout(authErrorMsg = "") {
    stopPolling();
    state.adminToken = "";
    state.adminIdentity = "";
    state.orders = [];
    state.counts = { all: 0, pending: 0, approved: 0, rejected: 0 };
    state.knownPendingIds = new Set();
    state.hasLoadedBaseline = false;

    els.passcodeInput.value = "";
    els.newOrderBanner.classList.add("hidden");
    els.dashboardView.classList.add("hidden");
    els.authView.classList.remove("hidden");

    if (authErrorMsg) {
      showAuthError(authErrorMsg);
    } else {
      clearAuthError();
    }
  }

  function switchTab(tabName) {
    state.activeTab = tabName;
    els.navItems.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabName);
    });

    els.ordersSection.classList.toggle("hidden", tabName !== "orders");
    els.configSection.classList.toggle("hidden", tabName !== "config");
    els.notificationsSection.classList.toggle("hidden", tabName !== "notifications");

    if (tabName === "orders") {
      els.topbarTitle.textContent = "طلبات التحويل المباشر";
      els.topbarSubtitle.textContent = "فحص دوري كل 20 ثانية للطلبات الجديدة قيد المراجعة";
    } else if (tabName === "config") {
      els.topbarTitle.textContent = "إعدادات الحساب البنكي";
      els.topbarSubtitle.textContent = "تحديث بيانات التحويل الظاهرة للاعبين داخل المتجر";
    } else {
      els.topbarTitle.textContent = "التنبيهات والإشعارات";
      els.topbarSubtitle.textContent = "إعداد الصوت وإشعارات المتصفح والتكامل الفوري مع Telegram";
    }

    closeMobileSidebar();
  }

  function openMobileSidebar() {
    els.sidebar.classList.add("open");
    els.sidebarBackdrop.classList.remove("hidden");
  }

  function closeMobileSidebar() {
    els.sidebar.classList.remove("open");
    els.sidebarBackdrop.classList.add("hidden");
  }

  function syncFilterButtons() {
    els.filterButtons.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.status === state.statusFilter);
    });
  }

  function updateCountsUI() {
    const c = state.counts;
    els.kpiPending.textContent = String(c.pending);
    els.kpiApproved.textContent = String(c.approved);
    els.kpiRejected.textContent = String(c.rejected);
    els.kpiAll.textContent = String(c.all);
    els.sidebarPendingBadge.textContent = String(c.pending);
    els.filterCountPending.textContent = String(c.pending);
    els.filterCountApproved.textContent = String(c.approved);
    els.filterCountRejected.textContent = String(c.rejected);
    els.filterCountAll.textContent = String(c.all);

    document.title =
      c.pending > 0
        ? `(${c.pending}) طلبات معلقة — إدارة ملوك الأعماق`
        : "إدارة طلبات التحويل — ملوك الأعماق";
  }

  function createMetaCell(labelText, valueNodeOrText) {
    const cell = document.createElement("div");
    cell.className = "meta-cell";

    const label = document.createElement("span");
    label.className = "meta-cell-label";
    label.textContent = labelText;

    const val = document.createElement("div");
    val.className = "meta-cell-value";
    if (typeof valueNodeOrText === "string") {
      val.textContent = valueNodeOrText;
    } else {
      val.appendChild(valueNodeOrText);
    }

    cell.append(label, val);
    return cell;
  }

  function renderOrders() {
    const query = state.searchQuery.trim().toLowerCase();
    const filtered = state.orders.filter((order) => {
      if (state.statusFilter !== "all" && order.status !== state.statusFilter) {
        return false;
      }
      if (!query) return true;
      const haystack = [
        order.id,
        order.referenceNumber,
        order.normalizedReference,
        order.playerName,
        order.playerEmail,
        order.userId,
        order.packageTitle,
        order.senderName,
        order.proofNote,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });

    els.ordersListContainer.textContent = "";

    if (state.loadingOrders && state.orders.length === 0) {
      const loadingBox = document.createElement("div");
      loadingBox.className = "empty-state";
      loadingBox.textContent = "جاري تحميل طلبات التحويل من الخادم...";
      els.ordersListContainer.appendChild(loadingBox);
      return;
    }

    if (filtered.length === 0) {
      const emptyBox = document.createElement("div");
      emptyBox.className = "empty-state";
      emptyBox.textContent = "لا توجد طلبات مطابقة للتصفية أو البحث الحالي.";
      els.ordersListContainer.appendChild(emptyBox);
      return;
    }

    const fragment = document.createDocumentFragment();

    filtered.forEach((order) => {
      const card = document.createElement("article");
      card.className = "order-card";

      // Header
      const head = document.createElement("div");
      head.className = "order-card-head";

      const titleWrap = document.createElement("div");
      const titleRow = document.createElement("div");
      titleRow.className = "order-title-row";

      const pkgTitle = document.createElement("h4");
      pkgTitle.className = "order-package";
      pkgTitle.textContent = order.packageTitle || order.packageId;

      const statusBadge = document.createElement("span");
      statusBadge.className = `status-badge status-${order.status}`;
      statusBadge.textContent =
        order.status === "pending"
          ? "قيد المراجعة"
          : order.status === "approved"
            ? "معتمد"
            : "مرفوض";

      titleRow.append(pkgTitle, statusBadge);

      const subId = document.createElement("div");
      subId.className = "muted-meta tabular-nums";
      subId.textContent = `${order.id} • ${formatDateTime(order.createdAt)}`;
      titleWrap.append(titleRow, subId);

      const priceBlock = document.createElement("div");
      priceBlock.className = "order-price-block";

      const amountEl = document.createElement("div");
      amountEl.className = "order-amount tabular-nums";
      amountEl.textContent = `${Number(order.amountSar || 0)} ${order.currency || "SAR"}`;

      const rewardEl = document.createElement("div");
      rewardEl.className = "order-reward tabular-nums";
      rewardEl.textContent = order.hasCargoShips
        ? `${Number(order.givesGems || 0).toLocaleString("en-US")} جوهرة + 3 سفن شحن`
        : `${Number(order.givesGems || 0).toLocaleString("en-US")} جوهرة`;

      priceBlock.append(amountEl, rewardEl);
      head.append(titleWrap, priceBlock);

      // Meta grid
      const grid = document.createElement("div");
      grid.className = "order-meta-grid";

      const refContainer = document.createElement("div");
      refContainer.className = "ref-row";
      const hasRef = Boolean(order.referenceNumber && String(order.referenceNumber).trim());
      if (hasRef) {
        const refCode = document.createElement("code");
        refCode.className = "ref-code";
        refCode.dir = "ltr";
        refCode.textContent = order.referenceNumber;

        const copyRefBtn = document.createElement("button");
        copyRefBtn.type = "button";
        copyRefBtn.className = "btn btn-ghost btn-sm";
        copyRefBtn.textContent = "نسخ";
        copyRefBtn.addEventListener("click", () => {
          const valueToCopy = order.referenceNumber || "";
          navigator.clipboard
            ?.writeText(valueToCopy)
            .then(() => showToast(`تم نسخ رقم المرجع: ${valueToCopy}`))
            .catch(() => {});
        });
        refContainer.append(refCode, copyRefBtn);
      } else {
        const noRefSpan = document.createElement("span");
        noRefSpan.className = "muted-meta";
        noRefSpan.textContent = "غير مرفق (راجع صورة الإيصال)";
        refContainer.appendChild(noRefSpan);
      }

      grid.append(
        createMetaCell(
          "اللاعب",
          order.playerName
            ? `${order.playerName}${order.playerEmail ? ` (${order.playerEmail})` : ""}`
            : order.playerEmail || order.userId
        ),
        createMetaCell("معرف اللاعب (User ID)", order.userId || "—"),
        createMetaCell("اسم المحوّل البنكي", order.senderName || "غير مرفق"),
        createMetaCell("رقم المرجع / العملية", refContainer)
      );

      card.append(head, grid);

      if (order.proofNote) {
        const proofBox = document.createElement("div");
        proofBox.className = "note-box";
        proofBox.textContent = `ملاحظة التحويل: ${order.proofNote}`;
        card.appendChild(proofBox);
      }

      const safeReceiptUrl = sanitizeHttpUrl(order.receiptSignedUrl || order.receiptUrl);
      if (safeReceiptUrl) {
        const receiptBox = document.createElement("div");
        receiptBox.className = "receipt-box";

        const rHead = document.createElement("div");
        rHead.className = "receipt-box-head";

        const rTitle = document.createElement("span");
        rTitle.className = "receipt-box-title";
        rTitle.textContent = "صورة إيصال التحويل المرفقة";

        const rActions = document.createElement("div");
        rActions.className = "receipt-actions";

        const zoomBtn = document.createElement("button");
        zoomBtn.type = "button";
        zoomBtn.className = "btn btn-secondary btn-sm";
        zoomBtn.textContent = "تكبير الصورة";
        zoomBtn.addEventListener("click", () => {
          openReceiptLightbox(safeReceiptUrl, `إيصال التحويل — ${order.referenceNumber || order.id}`);
        });

        const openLink = document.createElement("a");
        openLink.href = safeReceiptUrl;
        openLink.target = "_blank";
        openLink.rel = "noopener noreferrer";
        openLink.className = "btn btn-ghost btn-sm";
        openLink.textContent = "فتح في تبويب جديد";

        rActions.append(zoomBtn, openLink);
        rHead.append(rTitle, rActions);

        const thumbBtn = document.createElement("button");
        thumbBtn.type = "button";
        thumbBtn.className = "receipt-thumb-btn";
        thumbBtn.title = "اضغط لتكبير صورة الإيصال";
        thumbBtn.addEventListener("click", () => {
          openReceiptLightbox(safeReceiptUrl, `إيصال التحويل — ${order.referenceNumber || order.id}`);
        });

        const thumbImg = document.createElement("img");
        thumbImg.src = safeReceiptUrl;
        thumbImg.alt = `إيصال التحويل للطلب ${order.referenceNumber || order.id}`;
        thumbImg.className = "receipt-thumb";
        thumbImg.loading = "lazy";
        thumbImg.addEventListener("error", () => {
          thumbBtn.classList.add("hidden");
          const fallbackMsg = document.createElement("span");
          fallbackMsg.className = "receipt-fallback-msg";
          fallbackMsg.textContent =
            "تعذر عرض معاينة الصورة مباشرة. جرّب زر الفتح في تبويب جديد أو تأكد من إعداد bucket باسم receipts في Supabase.";
          receiptBox.appendChild(fallbackMsg);
        });

        thumbBtn.appendChild(thumbImg);
        receiptBox.append(rHead, thumbBtn);
        card.appendChild(receiptBox);
      } else {
        const noReceipt = document.createElement("div");
        noReceipt.className = "receipt-empty";
        noReceipt.textContent = "صورة الإيصال: لم يُرفق اللاعب صورة إيصال لهذا الطلب.";
        card.appendChild(noReceipt);
      }

      if (order.status === "pending") {
        const isBusy = state.processingIds.has(order.id);
        const actionsRow = document.createElement("div");
        actionsRow.className = "order-actions-row";

        const noteInput = document.createElement("input");
        noteInput.type = "text";
        noteInput.className = "input-control order-note-input";
        noteInput.placeholder = "ملاحظة المراجعة (اختياري للاعتماد أو سبب الرفض)...";
        noteInput.maxLength = 300;
        noteInput.disabled = isBusy;

        const approveBtn = document.createElement("button");
        approveBtn.type = "button";
        approveBtn.className = "btn btn-primary btn-sm";
        approveBtn.textContent = isBusy ? "جاري التنفيذ..." : "اعتماد وإضافة الجواهر";
        approveBtn.disabled = isBusy;
        approveBtn.addEventListener("click", () => {
          handleOrderAction(order.id, "approve", noteInput.value);
        });

        const rejectBtn = document.createElement("button");
        rejectBtn.type = "button";
        rejectBtn.className = "btn btn-danger-outline btn-sm";
        rejectBtn.textContent = "رفض الطلب";
        rejectBtn.disabled = isBusy;
        rejectBtn.addEventListener("click", () => {
          handleOrderAction(order.id, "reject", noteInput.value);
        });

        actionsRow.append(noteInput, approveBtn, rejectBtn);
        card.appendChild(actionsRow);
      } else {
        const reviewBox = document.createElement("div");
        reviewBox.className = "note-box";
        const reviewedDate = formatDateTime(order.reviewedAt);
        const parts = [`تمت المراجعة: ${reviewedDate}`];
        if (order.reviewedBy) parts.push(`بواسطة: ${order.reviewedBy}`);
        if (order.reviewNote) parts.push(`الملاحظة: ${order.reviewNote}`);
        reviewBox.textContent = parts.join(" • ");
        card.appendChild(reviewBox);
      }

      fragment.appendChild(card);
    });

    els.ordersListContainer.appendChild(fragment);
  }

  function showNewOrdersAlert(newlyArrivedOrders) {
    const count = newlyArrivedOrders.length;
    const latest = newlyArrivedOrders[0];
    els.newOrderBannerTitle.textContent =
      count === 1
        ? "وصل طلب تحويل بنكي جديد قيد المراجعة"
        : `وصلت ${count} طلبات تحويل بنكية جديدة قيد المراجعة`;

    els.newOrderBannerDesc.textContent = latest.referenceNumber
      ? `${latest.playerName || "لاعب"} — ${latest.packageTitle} (${latest.amountSar} ${latest.currency}) • مرجع: ${latest.referenceNumber}`
      : `${latest.playerName || "لاعب"} — ${latest.packageTitle} (${latest.amountSar} ${latest.currency})`;
    els.newOrderBanner.classList.remove("hidden");

    playAlertChime();
    triggerBrowserNotification(
      els.newOrderBannerTitle.textContent,
      `${latest.playerName || "لاعب"} • ${latest.packageTitle} (${latest.amountSar} ر.س)`
    );
  }

  async function fetchOrders({ silent = false, isPoll = false } = {}) {
    if (!state.adminToken) return;
    if (!silent) {
      state.loadingOrders = true;
      renderOrders();
    }

    try {
      const data = await apiFetch("/api/admin/transfer-orders?status=all");
      const orders = Array.isArray(data.orders) ? data.orders : [];
      const counts = data.counts || {
        all: orders.length,
        pending: orders.filter((o) => o.status === "pending").length,
        approved: orders.filter((o) => o.status === "approved").length,
        rejected: orders.filter((o) => o.status === "rejected").length,
      };

      const currentPendingOrders = orders.filter((o) => o.status === "pending");
      const currentPendingIds = new Set(currentPendingOrders.map((o) => o.id));

      if (state.hasLoadedBaseline && isPoll) {
        const newlyArrived = currentPendingOrders.filter((o) => !state.knownPendingIds.has(o.id));
        if (newlyArrived.length > 0) {
          showNewOrdersAlert(newlyArrived);
        }
      }

      state.knownPendingIds = currentPendingIds;
      state.hasLoadedBaseline = true;
      state.orders = orders;
      state.counts = counts;
      state.loadingOrders = false;

      const timeStr = new Intl.DateTimeFormat("ar-SA", { timeStyle: "medium" }).format(new Date());
      els.lastPollLabel.textContent = `آخر فحص: ${timeStr}`;

      updateCountsUI();
      renderOrders();
    } catch (err) {
      state.loadingOrders = false;
      if (!silent) {
        showToast(err.message || "تعذر تحميل الطلبات من الخادم.", "error");
        renderOrders();
      }
    }
  }

  async function handleOrderAction(orderId, action, reviewNote) {
    if (state.processingIds.has(orderId)) return;
    state.processingIds.add(orderId);
    renderOrders();

    try {
      const endpoint =
        action === "approve"
          ? `/api/admin/transfer-orders/${encodeURIComponent(orderId)}/approve`
          : `/api/admin/transfer-orders/${encodeURIComponent(orderId)}/reject`;

      const res = await apiFetch(endpoint, {
        method: "POST",
        body: JSON.stringify({ reviewNote: String(reviewNote || "").trim() }),
      });

      showToast(
        res.message ||
          (action === "approve" ? "تم اعتماد الطلب وصرف المكافآت." : "تم رفض الطلب بنجاح.")
      );
      await fetchOrders({ silent: true, isPoll: false });
    } catch (err) {
      showToast(err.message || "تعذر تنفيذ العملية على الطلب.", "error");
    } finally {
      state.processingIds.delete(orderId);
      renderOrders();
    }
  }

  async function loadTransferConfig() {
    try {
      const data = await apiFetch("/api/transfer-config");
      const cfg = data.config || {};
      els.cfgBankName.value = cfg.bankName || "";
      els.cfgAccountHolder.value = cfg.accountHolder || "";
      els.cfgIban.value = cfg.iban || "";
      els.cfgAccountNumber.value = cfg.accountNumber || "";
      els.cfgStcPay.value = cfg.stcPay || "";
      els.cfgInstructions.value = cfg.instructions || "";
      els.configUpdatedLabel.textContent = cfg.updatedAt
        ? `آخر تحديث: ${formatDateTime(cfg.updatedAt)}`
        : "";
    } catch (err) {
      showToast(err.message || "تعذر تحميل بيانات التحويل البنكي.", "error");
    }
  }

  async function handleSaveTransferConfig(event) {
    event.preventDefault();
    els.saveConfigBtn.disabled = true;
    els.saveConfigBtn.textContent = "جاري الحفظ...";

    try {
      const data = await apiFetch("/api/admin/transfer-config", {
        method: "PUT",
        body: JSON.stringify({
          bankName: els.cfgBankName.value,
          accountHolder: els.cfgAccountHolder.value,
          iban: els.cfgIban.value,
          accountNumber: els.cfgAccountNumber.value,
          stcPay: els.cfgStcPay.value,
          instructions: els.cfgInstructions.value,
        }),
      });
      if (data.config?.updatedAt) {
        els.configUpdatedLabel.textContent = `آخر تحديث: ${formatDateTime(data.config.updatedAt)}`;
      }
      showToast(data.message || "تم حفظ بيانات التحويل البنكي بنجاح.");
    } catch (err) {
      showToast(err.message || "تعذر حفظ بيانات التحويل البنكي.", "error");
    } finally {
      els.saveConfigBtn.disabled = false;
      els.saveConfigBtn.textContent = "حفظ بيانات التحويل";
    }
  }

  async function handleLoginSubmit(event) {
    event.preventDefault();
    clearAuthError();
    unlockAudioContext();

    let normalizedBase = "";
    try {
      normalizedBase = normalizeApiBaseUrl(els.apiBaseInput.value);
    } catch (err) {
      showAuthError(err.message);
      return;
    }

    const passcode = els.passcodeInput.value.trim();
    if (!passcode) {
      showAuthError("يرجى إدخال رمز الدخول الإداري.");
      return;
    }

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

      // Verify /api/admin/me explicitly
      const me = await apiFetch("/api/admin/me");
      if (!me.isAdmin) {
        state.adminToken = "";
        throw new Error("فشل التحقق من صلاحية الإدارة من الخادم.");
      }

      savePref(STORAGE_KEYS.apiBaseUrl, normalizedBase);
      els.passcodeInput.value = "";
      els.connectedOriginLabel.textContent = normalizedBase || window.location.origin;

      els.authView.classList.add("hidden");
      els.dashboardView.classList.remove("hidden");

      syncNotificationUI();
      await Promise.all([fetchOrders({ silent: false, isPoll: false }), loadTransferConfig()]);
      startPolling();
    } catch (err) {
      state.adminToken = "";
      showAuthError(err.message || "تعذر الاتصال بالخادم أو رمز الإدارة غير صحيح.");
    } finally {
      els.loginSubmitBtn.disabled = false;
      els.loginSubmitBtn.textContent = "دخول إلى لوحة المراجعة";
    }
  }

  function init() {
    // Prefill API Base URL from localStorage or config.js
    let savedBase = "";
    try {
      savedBase = localStorage.getItem(STORAGE_KEYS.apiBaseUrl) || "";
    } catch {
      savedBase = "";
    }
    const initialBase = savedBase || String(CONFIG.apiBaseUrl || "").trim();
    els.apiBaseInput.value = initialBase;

    els.loginForm.addEventListener("submit", handleLoginSubmit);
    els.logoutBtn.addEventListener("click", () => logout(""));

    els.navItems.forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    els.mobileMenuBtn.addEventListener("click", openMobileSidebar);
    els.sidebarBackdrop.addEventListener("click", closeMobileSidebar);

    els.filterButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        state.statusFilter = btn.dataset.status || "pending";
        syncFilterButtons();
        renderOrders();
      });
    });

    els.orderSearchInput.addEventListener("input", (e) => {
      state.searchQuery = e.target.value || "";
      renderOrders();
    });

    els.manualRefreshBtn.addEventListener("click", async () => {
      unlockAudioContext();
      els.manualRefreshBtn.disabled = true;
      els.manualRefreshBtn.textContent = "جاري التحديث...";
      await fetchOrders({ silent: false, isPoll: true });
      els.manualRefreshBtn.disabled = false;
      els.manualRefreshBtn.textContent = "تحديث الآن";
    });

    const toggleSound = () => {
      unlockAudioContext();
      state.soundEnabled = !state.soundEnabled;
      savePref(STORAGE_KEYS.soundEnabled, state.soundEnabled);
      syncNotificationUI();
      if (state.soundEnabled) {
        playAlertChime();
      }
    };

    els.quickSoundBtn.addEventListener("click", toggleSound);
    els.toggleSoundSettingBtn.addEventListener("click", toggleSound);
    els.quickNotifyBtn.addEventListener("click", toggleOrRequestBrowserNotifications);
    els.requestBrowserPermBtn.addEventListener("click", toggleOrRequestBrowserNotifications);

    els.testAlertBtn.addEventListener("click", () => {
      unlockAudioContext();
      playAlertChime();
      if (state.browserNotifyEnabled && getNotificationPermission() === "granted") {
        triggerBrowserNotification(
          "اختبار تنبيه — ملوك الأعماق",
          "هذا إشعار تجريبي للتأكد من عمل التنبيهات الفورية عند وصول طلب جديد."
        );
      }
      els.newOrderBannerTitle.textContent = "تنبيه تجريبي: نظام الإشعارات يعمل بنجاح";
      els.newOrderBannerDesc.textContent =
        "سيظهر هذا الشريط مع تنبيه صوتي (وإشعار متصفح إذا تم السماح به) عند وصول أي طلب جديد.";
      els.newOrderBanner.classList.remove("hidden");
    });

    els.jumpToPendingBtn.addEventListener("click", () => {
      switchTab("orders");
      state.statusFilter = "pending";
      syncFilterButtons();
      renderOrders();
      els.newOrderBanner.classList.add("hidden");
    });

    els.dismissBannerBtn.addEventListener("click", () => {
      els.newOrderBanner.classList.add("hidden");
    });

    els.transferConfigForm.addEventListener("submit", handleSaveTransferConfig);
    els.reloadConfigBtn.addEventListener("click", loadTransferConfig);

    els.lightboxCloseBtn.addEventListener("click", closeReceiptLightbox);
    els.receiptLightbox.addEventListener("click", (e) => {
      if (e.target === els.receiptLightbox) {
        closeReceiptLightbox();
      }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !els.receiptLightbox.classList.contains("hidden")) {
        closeReceiptLightbox();
      }
    });

    syncNotificationUI();
  }

  init();
})();
