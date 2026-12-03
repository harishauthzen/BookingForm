/**
 * ============================================================================
 * AUTHZEN INTELLIGENCE — CALENDLY-STYLE DEMO SCHEDULER & SMTP DELIVERY
 * ============================================================================
 * Pure Vanilla JavaScript — No Node.js, No Framework, No Database.
 * Features:
 *   - 3-Step Calendly Scheduling Flow (Software -> Date & Time -> Enter Details)
 *   - Toggle-unselect product on second click
 *   - Interactive Month Calendar + Split Time Slots + Timezone Auto-Detection
 *   - Client-side .ics Calendar Invite download
 *   - Direct cPanel Custom SMTP (send-demo.php) + EmailJS / Web3Forms / FormSubmit
 * ============================================================================
 */

(function () {
  "use strict";

  const CONFIG = window.DEMO_FORM_CONFIG;
  if (!CONFIG || !Array.isArray(CONFIG.products)) {
    console.error("Missing DEMO_FORM_CONFIG. Please make sure config.js is loaded.");
    return;
  }

  // --------------------------------------------------------------------------
  // EXACT INLINE SVG ICONS FROM https://authzeni.in/products.html
  // --------------------------------------------------------------------------
  const PRODUCT_ICONS = {
    altishub:
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></svg>',
    voyages:
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 000 20 14.5 14.5 0 000-20"/><path d="M2 12h20"/></svg>',
    rayops:
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>',
    primehost:
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="8" rx="2" ry="2"/><rect x="2" y="14" width="20" height="8" rx="2" ry="2"/><line x1="6" y1="6" x2="6.01" y2="6"/><line x1="6" y1="18" x2="6.01" y2="18"/></svg>',
    portal:
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><circle cx="12" cy="11" r="3"/><path d="M12 14v3"/></svg>',
    general:
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>',
    default:
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M9 9h6v6H9z"/></svg>'
  };

  const CHECK_ICON_SVG =
    '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';

  const AGENDA_CHECK_SVG =
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';

  // Available daily business time slots (24h hour & minute)
  const DAILY_TIME_SLOTS = [
    { hour: 10, minute: 0 },
    { hour: 10, minute: 30 },
    { hour: 11, minute: 0 },
    { hour: 11, minute: 30 },
    { hour: 12, minute: 0 },
    { hour: 12, minute: 30 },
    { hour: 14, minute: 0 },
    { hour: 14, minute: 30 },
    { hour: 15, minute: 0 },
    { hour: 15, minute: 30 },
    { hour: 16, minute: 0 },
    { hour: 16, minute: 30 },
    { hour: 17, minute: 0 },
    { hour: 17, minute: 30 },
    { hour: 18, minute: 0 }
  ];

  const EMAIL_DOMAIN_TYPOS = {
    "gmial.com": "gmail.com",
    "gamil.com": "gmail.com",
    "gnail.com": "gmail.com",
    "gmail.co": "gmail.com",
    "gmail.con": "gmail.com",
    "gmal.com": "gmail.com",
    "outlok.com": "outlook.com",
    "outllok.com": "outlook.com",
    "hotmial.com": "hotmail.com",
    "hotmal.com": "hotmail.com",
    "yaho.com": "yahoo.com",
    "yahooo.com": "yahoo.com",
    "icloud.co": "icloud.com",
    "protonmial.com": "protonmail.com"
  };

  // --------------------------------------------------------------------------
  // DOM REFERENCES
  // --------------------------------------------------------------------------
  const els = {
    brandLink: document.getElementById("brand-link"),
    brandMark: document.getElementById("brand-mark"),
    brandName: document.getElementById("brand-name"),
    setupPillBtn: document.getElementById("setup-pill-btn"),
    livePill: document.getElementById("live-pill"),

    // Stepper tabs
    stepTab1: document.getElementById("step-tab-1"),
    stepTab2: document.getElementById("step-tab-2"),
    stepTab3: document.getElementById("step-tab-3"),

    // Left Meeting Sidebar
    sidebarBackBtn: document.getElementById("sidebar-back-btn"),
    hostAvatar: document.getElementById("host-avatar"),
    hostOrg: document.getElementById("host-org"),
    sidebarProductBadge: document.getElementById("sidebar-product-badge"),
    sidebarProductIcon: document.getElementById("sidebar-product-icon"),
    sidebarProductCat: document.getElementById("sidebar-product-cat"),
    sidebarEventTitle: document.getElementById("sidebar-event-title"),
    sidebarEventSubtitle: document.getElementById("sidebar-event-subtitle"),
    sidebarDuration: document.getElementById("sidebar-duration"),
    sidebarScheduleItem: document.getElementById("sidebar-schedule-item"),
    sidebarScheduleText: document.getElementById("sidebar-schedule-text"),
    sidebarTimezone: document.getElementById("sidebar-timezone"),
    sidebarAgenda: document.getElementById("sidebar-agenda"),
    sidebarTags: document.getElementById("sidebar-tags"),
    sidebarHighlights: document.getElementById("sidebar-highlights"),

    // Step Panels
    panelStep1: document.getElementById("panel-step-1"),
    panelStep2: document.getElementById("panel-step-2"),
    panelStep3: document.getElementById("panel-step-3"),
    panelSuccess: document.getElementById("panel-success"),

    // Step 1: Products
    softwareFieldset: document.getElementById("software-fieldset"),
    productList: document.getElementById("product-list"),
    softwareError: document.getElementById("software-error"),
    toStep2Btn: document.getElementById("to-step-2-btn"),
    skipToDetailsFrom1: document.getElementById("skip-to-details-from-1"),

    // Step 2: Calendar & Time Slots
    calPrevBtn: document.getElementById("cal-prev-btn"),
    calNextBtn: document.getElementById("cal-next-btn"),
    calMonthLabel: document.getElementById("cal-month-label"),
    calDays: document.getElementById("cal-days"),
    timezoneSelect: document.getElementById("timezone-select"),
    slotsDateHeading: document.getElementById("slots-date-heading"),
    slotsList: document.getElementById("slots-list"),
    skipSlotBtn: document.getElementById("skip-slot-btn"),

    // Step 3: Details Form
    recapProductName: document.getElementById("recap-product-name"),
    recapSlotText: document.getElementById("recap-slot-text"),
    editScheduleBtn: document.getElementById("edit-schedule-btn"),
    form: document.getElementById("demo-form"),
    honeypot: document.getElementById("company_website"),
    groupName: document.getElementById("group-name"),
    nameInput: document.getElementById("user-name"),
    nameError: document.getElementById("name-error"),
    groupEmail: document.getElementById("group-email"),
    emailInput: document.getElementById("user-email"),
    emailError: document.getElementById("email-error"),
    emailSuggestion: document.getElementById("email-suggestion"),
    typoFixBtn: document.getElementById("typo-fix-btn"),
    userNotes: document.getElementById("user-notes"),
    notesCounter: document.getElementById("notes-counter"),
    formAlert: document.getElementById("form-alert"),
    submitBtn: document.getElementById("submit-btn"),
    btnContent: document.getElementById("btn-content"),
    btnLoading: document.getElementById("btn-loading"),

    // Step 4: Confirmation
    successIconWrap: document.getElementById("success-icon-wrap"),
    previewModeBadge: document.getElementById("preview-mode-badge"),
    successTitle: document.getElementById("success-title"),
    successDesc: document.getElementById("success-desc"),
    receiptRef: document.getElementById("receipt-ref"),
    receiptSoftware: document.getElementById("receipt-software"),
    receiptName: document.getElementById("receipt-name"),
    receiptEmail: document.getElementById("receipt-email"),
    receiptSchedule: document.getElementById("receipt-schedule"),
    receiptTimezone: document.getElementById("receipt-timezone"),
    receiptNotesRow: document.getElementById("receipt-notes-row"),
    receiptNotes: document.getElementById("receipt-notes"),
    payloadPreview: document.getElementById("payload-preview"),
    payloadCode: document.getElementById("payload-code"),
    openSetupFromReceipt: document.getElementById("open-setup-from-receipt"),
    downloadIcsBtn: document.getElementById("download-ics-btn"),
    resetFormBtn: document.getElementById("reset-form-btn"),

    // Setup Modal
    setupModal: document.getElementById("setup-modal"),
    modalCloseBtn: document.getElementById("modal-close-btn"),
    copyTemplateBtn: document.getElementById("copy-template-btn"),
    emailjsTemplateSample: document.getElementById("emailjs-template-sample")
  };

  // --------------------------------------------------------------------------
  // APPLICATION STATE (In-memory only — zero database)
  // --------------------------------------------------------------------------
  const todayRef = new Date();
  const state = {
    currentStep: 1, // 1 | 2 | 3 | 4
    selectedProductId: null,
    viewYear: todayRef.getFullYear(),
    viewMonth: todayRef.getMonth(), // 0-indexed
    selectedDateIso: null,          // YYYY-MM-DD
    selectedSlot: null,             // { hour, minute }
    timezone: "Asia/Kolkata",
    touched: {
      name: false,
      email: false
    },
    isSubmitting: false,
    lastSubmittedAt: 0,
    lastConfirmedPayload: null,
    phpSmtpStatus: "unknown" // "configured" | "unconfigured" | "unavailable"
  };

  const COOLDOWN_MS = 10000;
  const MAX_BOOKING_MONTHS_AHEAD = 5;

  // --------------------------------------------------------------------------
  // DATE & TIME FORMATTING HELPERS
  // --------------------------------------------------------------------------
  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function toIsoDate(year, monthIndex, day) {
    return `${year}-${pad2(monthIndex + 1)}-${pad2(day)}`;
  }

  function parseIsoDate(iso) {
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(y, m - 1, d);
  }

  function getTodayMidnight() {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  function isDateSelectable(dateObj) {
    const todayMid = getTodayMidnight();
    if (dateObj < todayMid) return false;
    // Sundays off (0 = Sun); Mon-Sat available
    if (dateObj.getDay() === 0) return false;
    // If today, ensure at least one future time slot remains
    if (dateObj.getTime() === todayMid.getTime()) {
      return getAvailableSlotsForDate(toIsoDate(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate())).length > 0;
    }
    return true;
  }

  function findNextAvailableIsoDate() {
    const cursor = getTodayMidnight();
    for (let i = 0; i < 60; i++) {
      if (isDateSelectable(cursor)) {
        return toIsoDate(cursor.getFullYear(), cursor.getMonth(), cursor.getDate());
      }
      cursor.setDate(cursor.getDate() + 1);
    }
    return null;
  }

  function formatTime12h(hour, minute) {
    const period = hour >= 12 ? "PM" : "AM";
    const h12 = hour % 12 || 12;
    return `${h12}:${pad2(minute)} ${period}`;
  }

  function getProductDurationMinutes(product) {
    if (!product || !product.duration) return 30;
    const m = String(product.duration).match(/(\d+)/);
    return m ? parseInt(m[1], 10) : 30;
  }

  function formatSlotRange(slot, durationMins) {
    if (!slot) return "";
    const startLabel = formatTime12h(slot.hour, slot.minute);
    const totalEndMins = slot.hour * 60 + slot.minute + (durationMins || 30);
    const endHour = Math.floor(totalEndMins / 60) % 24;
    const endMin = totalEndMins % 60;
    return `${startLabel} – ${formatTime12h(endHour, endMin)}`;
  }

  function formatLongDate(iso) {
    if (!iso) return "";
    const d = parseIsoDate(iso);
    return d.toLocaleDateString("en-US", {
      weekday: "long",
      month: "short",
      day: "numeric"
    });
  }

  function formatFullDateWithYear(iso) {
    if (!iso) return "";
    const d = parseIsoDate(iso);
    return d.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric"
    });
  }

  function getAvailableSlotsForDate(iso) {
    if (!iso) return [];
    const selected = parseIsoDate(iso);
    const now = new Date();
    const isToday =
      selected.getFullYear() === now.getFullYear() &&
      selected.getMonth() === now.getMonth() &&
      selected.getDate() === now.getDate();

    if (!isToday) return DAILY_TIME_SLOTS;

    // Require at least 45 minutes lead time for same-day demos
    const minMinutes = now.getHours() * 60 + now.getMinutes() + 45;
    return DAILY_TIME_SLOTS.filter((slot) => slot.hour * 60 + slot.minute >= minMinutes);
  }

  function detectInitialTimezone() {
    try {
      const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (!detected) return;
      const options = Array.from(els.timezoneSelect.options);
      const exists = options.some((opt) => opt.value === detected);
      if (!exists) {
        const opt = document.createElement("option");
        opt.value = detected;
        opt.textContent = `${detected.replace(/_/g, " ")} (Local)`;
        els.timezoneSelect.insertBefore(opt, els.timezoneSelect.firstChild);
      }
      els.timezoneSelect.value = detected;
      state.timezone = detected;
    } catch {
      state.timezone = els.timezoneSelect.value || "Asia/Kolkata";
    }
    updateTimezoneDisplay();
  }

  function updateTimezoneDisplay() {
    const selectedOpt = els.timezoneSelect.options[els.timezoneSelect.selectedIndex];
    els.sidebarTimezone.textContent = selectedOpt ? selectedOpt.textContent : state.timezone;
  }

  // --------------------------------------------------------------------------
  // CONFIGURATION & SMTP STATUS CHECK
  // --------------------------------------------------------------------------
  function isPlaceholder(val) {
    if (!val || typeof val !== "string") return true;
    const trimmed = val.trim();
    return (
      trimmed.length === 0 ||
      trimmed.startsWith("YOUR_") ||
      trimmed === "you@yourcompany.com" ||
      trimmed === "you@yourdomain.com"
    );
  }

  function isEmailConfigured() {
    const emailCfg = CONFIG.email || {};
    const provider = (emailCfg.provider || "php_smtp").toLowerCase();

    if (provider === "php_smtp") {
      return state.phpSmtpStatus === "configured";
    }
    if (provider === "emailjs") {
      const ej = emailCfg.emailjs || {};
      return !isPlaceholder(ej.publicKey) && !isPlaceholder(ej.serviceId) && !isPlaceholder(ej.templateId);
    }
    if (provider === "web3forms") {
      return !isPlaceholder((emailCfg.web3forms || {}).accessKey);
    }
    if (provider === "formsubmit") {
      const fs = emailCfg.formsubmit || {};
      return !isPlaceholder(fs.toEmail) && isValidEmail(fs.toEmail);
    }
    return false;
  }

  function refreshConnectionBadge() {
    const configured = isEmailConfigured();
    if (els.livePill) els.livePill.classList.toggle("hidden", !configured);
    if (els.setupPillBtn) els.setupPillBtn.classList.toggle("hidden", configured);
  }

  async function probePhpSmtpStatus() {
    const emailCfg = CONFIG.email || {};
    if ((emailCfg.provider || "php_smtp").toLowerCase() !== "php_smtp") return;
    if (window.location.protocol === "file:") {
      state.phpSmtpStatus = "unavailable";
      refreshConnectionBadge();
      return;
    }

    const endpoint = (emailCfg.phpSmtp && emailCfg.phpSmtp.endpoint) || "send-demo.php";
    try {
      const res = await fetch(`${endpoint}?action=status`, {
        method: "GET",
        headers: { Accept: "application/json" },
        cache: "no-store"
      });
      const contentType = res.headers.get("content-type") || "";
      if (!res.ok || !contentType.includes("application/json")) {
        state.phpSmtpStatus = "unavailable";
      } else {
        const data = await res.json();
        state.phpSmtpStatus = data && data.configured ? "configured" : "unconfigured";
      }
    } catch {
      state.phpSmtpStatus = "unavailable";
    }
    refreshConnectionBadge();
  }

  // --------------------------------------------------------------------------
  // VALIDATION HELPERS
  // --------------------------------------------------------------------------
  function isValidName(value) {
    const cleaned = value.trim();
    return cleaned.length >= 2 && cleaned.length <= 80;
  }

  function isValidEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
  }

  function getEmailSuggestion(email) {
    const parts = email.trim().toLowerCase().split("@");
    if (parts.length !== 2) return null;
    const [local, domain] = parts;
    if (!local || !domain) return null;
    const fixedDomain = EMAIL_DOMAIN_TYPOS[domain];
    return fixedDomain ? `${local}@${fixedDomain}` : null;
  }

  function getProductById(id) {
    return CONFIG.products.find((p) => p.id === id) || null;
  }

  function generateReferenceId() {
    return `AZ-${Math.floor(1000 + Math.random() * 9000)}`;
  }

  // --------------------------------------------------------------------------
  // STEP NAVIGATION & SIDEBAR SYNC
  // --------------------------------------------------------------------------
  function goToStep(stepNum) {
    if (stepNum > 1 && !getProductById(state.selectedProductId)) {
      els.softwareError.textContent = "Please select a software platform first.";
      return;
    }

    state.currentStep = stepNum;

    els.panelStep1.classList.toggle("hidden", stepNum !== 1);
    els.panelStep2.classList.toggle("hidden", stepNum !== 2);
    els.panelStep3.classList.toggle("hidden", stepNum !== 3);
    els.panelSuccess.classList.toggle("hidden", stepNum !== 4);

    // Calendly round back arrow visible on Steps 2 & 3
    els.sidebarBackBtn.classList.toggle("hidden", stepNum === 1 || stepNum === 4);

    // Update top stepper tabs
    const hasProduct = Boolean(getProductById(state.selectedProductId));
    els.stepTab2.disabled = !hasProduct || stepNum === 4;
    els.stepTab3.disabled = !hasProduct || stepNum === 4;
    els.stepTab1.disabled = stepNum === 4;

    [els.stepTab1, els.stepTab2, els.stepTab3].forEach((tab, idx) => {
      const num = idx + 1;
      tab.classList.toggle("active", stepNum === num);
      tab.classList.toggle("done", stepNum > num);
    });

    if (stepNum === 2) {
      if (!state.selectedDateIso) {
        const nextIso = findNextAvailableIsoDate();
        if (nextIso) {
          const d = parseIsoDate(nextIso);
          state.viewYear = d.getFullYear();
          state.viewMonth = d.getMonth();
          state.selectedDateIso = nextIso;
        }
      }
      renderCalendar();
      renderTimeSlots();
    }

    if (stepNum === 3) {
      updateDetailsRecap();
      els.nameInput.focus();
    }

    updateSidebarSchedule();
  }

  function updateSidebarProduct(product) {
    if (!product) {
      els.sidebarProductBadge.classList.add("hidden");
      els.sidebarEventTitle.textContent = "Software Product Demo";
      els.sidebarEventSubtitle.textContent =
        "Select a software platform — or choose General for other work-related inquiries — to preview the agenda and pick a meeting time.";
      els.sidebarDuration.textContent = "25–30 min live session";
      els.sidebarAgenda.classList.add("hidden");
      return;
    }

    els.sidebarProductBadge.classList.remove("hidden");
    els.sidebarProductBadge.style.setProperty("--sidebar-accent", product.accent || "#0069ff");
    els.sidebarProductBadge.style.setProperty("--sidebar-accent-soft", product.accentSoft || "#eef5ff");
    els.sidebarAgenda.style.setProperty("--sidebar-accent", product.accent || "#0069ff");

    els.sidebarProductIcon.innerHTML = PRODUCT_ICONS[product.icon] || PRODUCT_ICONS.default;
    els.sidebarProductCat.textContent = product.category;
    els.sidebarEventTitle.textContent = `${product.name} — Live Demo`;
    els.sidebarEventSubtitle.textContent = product.tagline || product.description || "";
    els.sidebarDuration.textContent = product.duration || "30 min live demo";

    els.sidebarTags.innerHTML = "";
    (product.tags || []).slice(0, 4).forEach((tag) => {
      const span = document.createElement("span");
      span.className = "agenda-tag";
      span.textContent = tag;
      els.sidebarTags.appendChild(span);
    });

    els.sidebarHighlights.innerHTML = "";
    (product.highlights || []).forEach((item) => {
      const li = document.createElement("li");
      li.innerHTML = AGENDA_CHECK_SVG;
      const text = document.createElement("span");
      text.textContent = item;
      li.appendChild(text);
      els.sidebarHighlights.appendChild(li);
    });

    els.sidebarAgenda.classList.remove("hidden");
  }

  function getFormattedScheduleSummary() {
    const product = getProductById(state.selectedProductId);
    const mins = getProductDurationMinutes(product);
    if (state.selectedDateIso && state.selectedSlot) {
      return `${formatFullDateWithYear(state.selectedDateIso)} · ${formatSlotRange(state.selectedSlot, mins)}`;
    }
    if (state.selectedDateIso) {
      return `${formatFullDateWithYear(state.selectedDateIso)} · Flexible time`;
    }
    return "";
  }

  function updateSidebarSchedule() {
    const summary = getFormattedScheduleSummary();
    if (summary && state.selectedSlot) {
      els.sidebarScheduleText.textContent = summary;
      els.sidebarScheduleItem.classList.remove("hidden");
    } else {
      els.sidebarScheduleItem.classList.add("hidden");
    }
  }

  function updateDetailsRecap() {
    const product = getProductById(state.selectedProductId);
    els.recapProductName.textContent = product ? `${product.name} (${product.category})` : "Software Demo";
    const summary = getFormattedScheduleSummary();
    els.recapSlotText.textContent = summary
      ? `${summary} (${state.timezone})`
      : `Flexible date & time (${state.timezone})`;
  }

  // --------------------------------------------------------------------------
  // STEP 1: RENDER & TOGGLE 5 AUTHZEN PRODUCTS
  // --------------------------------------------------------------------------
  function hydrateBrand() {
    const b = CONFIG.brand || {};
    if (b.name) {
      els.brandName.textContent = b.name;
      document.title = `Book a Product Demo | ${b.name}`;
    }
    if (b.logoMark) {
      els.brandMark.textContent = b.logoMark;
      els.hostAvatar.textContent = b.logoMark;
    }
    if (b.websiteUrl) {
      els.brandLink.href = b.websiteUrl;
    }
    if (b.receiverName) {
      els.hostOrg.textContent = "Authzen Intelligence";
    }
    refreshConnectionBadge();
  }

  function renderProductCards() {
    els.productList.innerHTML = "";

    CONFIG.products.forEach((product) => {
      const label = document.createElement("label");
      label.className = "product-option";
      label.dataset.productId = product.id;
      label.style.setProperty("--item-accent", product.accent || "#0069ff");
      label.style.setProperty("--item-accent-soft", product.accentSoft || "#eef5ff");

      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = "software";
      radio.value = product.id;
      radio.className = "product-radio-input";
      radio.required = true;

      const iconBox = document.createElement("span");
      iconBox.className = "product-card-icon";
      iconBox.style.backgroundColor = product.accentSoft || "#eef5ff";
      iconBox.style.color = product.accent || "#0069ff";
      iconBox.setAttribute("aria-hidden", "true");
      iconBox.innerHTML = PRODUCT_ICONS[product.icon] || PRODUCT_ICONS.default;

      const body = document.createElement("span");
      body.className = "product-card-body";

      const topRow = document.createElement("span");
      topRow.className = "product-card-top";

      const nameEl = document.createElement("span");
      nameEl.className = "product-card-name";
      nameEl.textContent = product.name;

      const catEl = document.createElement("span");
      catEl.className = "product-card-cat";
      catEl.textContent = product.category;

      const durEl = document.createElement("span");
      durEl.className = "product-card-duration";
      durEl.textContent = `${getProductDurationMinutes(product)} min`;

      topRow.appendChild(nameEl);
      topRow.appendChild(catEl);
      topRow.appendChild(durEl);

      const taglineEl = document.createElement("span");
      taglineEl.className = "product-card-tagline";
      taglineEl.textContent = product.tagline;

      body.appendChild(topRow);
      body.appendChild(taglineEl);

      const indicator = document.createElement("span");
      indicator.className = "product-radio-indicator";
      indicator.setAttribute("aria-hidden", "true");
      indicator.innerHTML = CHECK_ICON_SVG;

      label.appendChild(radio);
      label.appendChild(iconBox);
      label.appendChild(body);
      label.appendChild(indicator);

      // Click toggles selection (clicking selected product unselects it!)
      radio.addEventListener("click", function () {
        if (state.selectedProductId === product.id) {
          deselectProduct();
        } else {
          selectProduct(product.id);
        }
      });

      // Keyboard arrow support
      radio.addEventListener("change", function () {
        if (radio.checked && state.selectedProductId !== product.id) {
          selectProduct(product.id);
        }
      });

      els.productList.appendChild(label);
    });
  }

  function selectProduct(productId) {
    const product = getProductById(productId);
    if (!product) return;

    state.selectedProductId = product.id;

    els.productList.querySelectorAll(".product-option").forEach((card) => {
      const isMatch = card.dataset.productId === product.id;
      card.classList.toggle("selected", isMatch);
      card.title = isMatch ? "Click again to unselect" : "";
      const radio = card.querySelector("input[type='radio']");
      if (radio) radio.checked = isMatch;
    });

    els.softwareError.textContent = "";
    els.toStep2Btn.disabled = false;
    els.skipToDetailsFrom1.disabled = false;
    els.stepTab2.disabled = false;
    els.stepTab3.disabled = false;

    updateSidebarProduct(product);
    updateSidebarSchedule();
  }

  function deselectProduct() {
    state.selectedProductId = null;

    els.productList.querySelectorAll(".product-option").forEach((card) => {
      card.classList.remove("selected");
      card.title = "";
      const radio = card.querySelector("input[type='radio']");
      if (radio) radio.checked = false;
    });

    els.softwareError.textContent = "";
    els.toStep2Btn.disabled = true;
    els.skipToDetailsFrom1.disabled = true;
    els.stepTab2.disabled = true;
    els.stepTab3.disabled = true;

    updateSidebarProduct(null);
    updateSidebarSchedule();
  }

  // --------------------------------------------------------------------------
  // STEP 2: CALENDLY INTERACTIVE MONTH CALENDAR & SPLIT TIME SLOTS
  // --------------------------------------------------------------------------
  function renderCalendar() {
    const year = state.viewYear;
    const month = state.viewMonth;

    const firstOfMonth = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const startWeekday = firstOfMonth.getDay(); // 0=Sun..6=Sat

    els.calMonthLabel.textContent = firstOfMonth.toLocaleDateString("en-US", {
      month: "long",
      year: "numeric"
    });

    const todayMid = getTodayMidnight();
    const minMonthIdx = todayMid.getFullYear() * 12 + todayMid.getMonth();
    const maxMonthIdx = minMonthIdx + MAX_BOOKING_MONTHS_AHEAD;
    const curMonthIdx = year * 12 + month;

    els.calPrevBtn.disabled = curMonthIdx <= minMonthIdx;
    els.calNextBtn.disabled = curMonthIdx >= maxMonthIdx;

    els.calDays.innerHTML = "";

    // Leading empty cells
    for (let i = 0; i < startWeekday; i++) {
      const spacer = document.createElement("span");
      spacer.className = "cal-day-spacer";
      spacer.setAttribute("aria-hidden", "true");
      els.calDays.appendChild(spacer);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const dateObj = new Date(year, month, day);
      const iso = toIsoDate(year, month, day);
      const available = isDateSelectable(dateObj);
      const isToday = dateObj.getTime() === todayMid.getTime();
      const isSelected = state.selectedDateIso === iso;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cal-day-btn";
      btn.textContent = String(day);
      btn.disabled = !available;

      if (available) btn.classList.add("available");
      if (isToday) btn.classList.add("is-today");
      if (isSelected) btn.classList.add("selected");

      btn.setAttribute(
        "aria-label",
        `${dateObj.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}${available ? "" : " (unavailable)"}`
      );
      btn.setAttribute("aria-pressed", String(isSelected));

      if (available) {
        btn.addEventListener("click", () => {
          state.selectedDateIso = iso;
          state.selectedSlot = null;
          renderCalendar();
          renderTimeSlots();
          updateSidebarSchedule();
        });
      }

      els.calDays.appendChild(btn);
    }
  }

  function renderTimeSlots() {
    els.slotsList.innerHTML = "";

    if (!state.selectedDateIso) {
      els.slotsDateHeading.textContent = "Select a date";
      const empty = document.createElement("div");
      empty.className = "slots-empty";
      empty.textContent = "Choose a highlighted day on the calendar to view available times.";
      els.slotsList.appendChild(empty);
      return;
    }

    els.slotsDateHeading.textContent = formatLongDate(state.selectedDateIso);
    const slots = getAvailableSlotsForDate(state.selectedDateIso);

    if (slots.length === 0) {
      const empty = document.createElement("div");
      empty.className = "slots-empty";
      empty.textContent = "No remaining slots today. Please pick another day.";
      els.slotsList.appendChild(empty);
      return;
    }

    slots.forEach((slot) => {
      const isSelected =
        state.selectedSlot &&
        state.selectedSlot.hour === slot.hour &&
        state.selectedSlot.minute === slot.minute;

      const row = document.createElement("div");
      row.className = "slot-row" + (isSelected ? " is-selected" : "");

      const timeBtn = document.createElement("button");
      timeBtn.type = "button";
      timeBtn.className = "slot-time-btn";
      timeBtn.textContent = formatTime12h(slot.hour, slot.minute);
      timeBtn.setAttribute("aria-selected", String(Boolean(isSelected)));

      timeBtn.addEventListener("click", () => {
        if (isSelected) {
          state.selectedSlot = null;
        } else {
          state.selectedSlot = { hour: slot.hour, minute: slot.minute };
        }
        renderTimeSlots();
        updateSidebarSchedule();
      });

      row.appendChild(timeBtn);

      // Calendly signature side-by-side "Next" confirm button
      if (isSelected) {
        const nextBtn = document.createElement("button");
        nextBtn.type = "button";
        nextBtn.className = "slot-next-btn";
        nextBtn.textContent = "Next";
        nextBtn.addEventListener("click", () => {
          goToStep(3);
        });
        row.appendChild(nextBtn);
      }

      els.slotsList.appendChild(row);
    });
  }

  // --------------------------------------------------------------------------
  // STEP 3: FORM VALIDATION
  // --------------------------------------------------------------------------
  function validateName(showError) {
    const val = els.nameInput.value.trim();
    const valid = isValidName(val);
    els.groupName.classList.toggle("is-valid", valid);

    if (!valid && showError) {
      els.groupName.classList.add("has-error");
      els.nameError.textContent =
        val.length === 0 ? "Please enter your name." : "Name should be at least 2 characters.";
    } else {
      els.groupName.classList.remove("has-error");
      els.nameError.textContent = "";
    }
    return valid;
  }

  function validateEmail(showError) {
    const val = els.emailInput.value.trim();
    const valid = isValidEmail(val);
    els.groupEmail.classList.toggle("is-valid", valid);

    const suggestion = valid ? getEmailSuggestion(val) : null;
    if (suggestion) {
      els.typoFixBtn.textContent = suggestion;
      els.emailSuggestion.classList.remove("hidden");
    } else {
      els.emailSuggestion.classList.add("hidden");
    }

    if (!valid && showError) {
      els.groupEmail.classList.add("has-error");
      els.emailError.textContent =
        val.length === 0
          ? "Please enter your email address."
          : "Please enter a valid email address (e.g. name@company.com).";
    } else {
      els.groupEmail.classList.remove("has-error");
      els.emailError.textContent = "";
    }
    return valid;
  }

  function showFormAlert(message, type) {
    els.formAlert.textContent = message;
    els.formAlert.classList.remove("hidden", "alert-warning");
    if (type === "warning") els.formAlert.classList.add("alert-warning");
  }

  function clearFormAlert() {
    els.formAlert.textContent = "";
    els.formAlert.classList.add("hidden");
  }

  // --------------------------------------------------------------------------
  // EMAIL DELIVERY PROVIDERS (cPanel PHP SMTP / EmailJS / Web3Forms / FormSubmit)
  // --------------------------------------------------------------------------
  async function dispatchEmail(payload) {
    const emailCfg = CONFIG.email || {};
    const provider = (emailCfg.provider || "php_smtp").toLowerCase();

    if (provider === "php_smtp") return sendViaPhpSmtp(emailCfg.phpSmtp || {}, payload);
    if (provider === "emailjs") return sendViaEmailJS(emailCfg.emailjs, payload);
    if (provider === "web3forms") return sendViaWeb3Forms(emailCfg.web3forms, payload);
    if (provider === "formsubmit") return sendViaFormSubmit(emailCfg.formsubmit, payload);

    throw new Error(`Unsupported email provider "${provider}" in config.js.`);
  }

  async function sendViaPhpSmtp(phpCfg, payload) {
    const endpoint = phpCfg.endpoint || "send-demo.php";
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "X-Requested-With": "XMLHttpRequest"
      },
      body: JSON.stringify({
        reference_id: payload.referenceId,
        software_id: payload.product.id,
        user_name: payload.name,
        user_email: payload.email,
        preferred_date: payload.preferredDate,
        preferred_time: payload.preferredTime,
        user_notes: payload.notes,
        company_website: (els.honeypot && els.honeypot.value) || ""
      })
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.success === false) {
      throw new Error(data.message || `SMTP server request failed (${response.status})`);
    }
    return { provider: "Custom SMTP (cPanel PHP)", autoReplySent: Boolean(data.autoReplySent) };
  }

  async function sendViaEmailJS(ejConfig, payload) {
    const templateParams = {
      to_name: (CONFIG.brand && CONFIG.brand.receiverName) || "Authzen Solutions Team",
      to_email: ejConfig.toEmail || "you@yourdomain.com",
      from_name: payload.name,
      user_name: payload.name,
      user_email: payload.email,
      reply_to: payload.email,
      software_id: payload.product.id,
      software_name: payload.product.name,
      software_category: payload.product.category,
      preferred_date: payload.preferredDate || "Flexible",
      preferred_time: payload.preferredTime || "Flexible",
      user_notes: payload.notes || "None",
      reference_id: payload.referenceId,
      submitted_at: payload.submittedAt
    };

    if (window.emailjs && typeof window.emailjs.send === "function") {
      await window.emailjs.send(ejConfig.serviceId, ejConfig.templateId, templateParams, {
        publicKey: ejConfig.publicKey
      });
      return { provider: "EmailJS (SMTP)" };
    }

    const response = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        service_id: ejConfig.serviceId,
        template_id: ejConfig.templateId,
        user_id: ejConfig.publicKey,
        template_params: templateParams
      })
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "EmailJS error");
      throw new Error(`EmailJS failed (${response.status}): ${errorText}`);
    }
    return { provider: "EmailJS (SMTP)" };
  }

  async function sendViaWeb3Forms(w3Config, payload) {
    const response = await fetch("https://api.web3forms.com/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        access_key: w3Config.accessKey,
        subject: `New Demo Request: ${payload.product.name} — ${payload.name}`,
        from_name: payload.name,
        replyto: payload.email,
        "Reference ID": payload.referenceId,
        "Software Platform": `${payload.product.name} (${payload.product.category})`,
        "Full Name": payload.name,
        "Email Address": payload.email,
        "Preferred Date": payload.preferredDate || "Flexible",
        "Preferred Time": payload.preferredTime || "Flexible",
        Notes: payload.notes || "None",
        "Submitted At": payload.submittedAt
      })
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.success === false) {
      throw new Error(data.message || `Web3Forms request failed (${response.status})`);
    }
    return { provider: "Web3Forms" };
  }

  async function sendViaFormSubmit(fsConfig, payload) {
    const endpoint = `https://formsubmit.co/ajax/${encodeURIComponent(fsConfig.toEmail)}`;
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        _subject: `New Demo Request: ${payload.product.name} — ${payload.name}`,
        _replyto: payload.email,
        _template: "table",
        "Reference ID": payload.referenceId,
        "Software Platform": `${payload.product.name} (${payload.product.category})`,
        "Full Name": payload.name,
        "Email Address": payload.email,
        "Preferred Date": payload.preferredDate || "Flexible",
        "Preferred Time": payload.preferredTime || "Flexible",
        Notes: payload.notes || "None",
        "Submitted At": payload.submittedAt
      })
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.success === "false" || data.success === false) {
      throw new Error(data.message || `FormSubmit request failed (${response.status})`);
    }
    return { provider: "FormSubmit" };
  }

  function buildEmailPreviewText(payload) {
    const toEmail = (CONFIG.brand && CONFIG.brand.contactEmail) || "you@yourdomain.com";
    return [
      `To:       ${toEmail}`,
      `Reply-To: ${payload.name} <${payload.email}>`,
      `Subject:  New Demo Request: ${payload.product.name} — ${payload.name} [${payload.referenceId}]`,
      `---------------------------------------------------------`,
      `Software Platform: ${payload.product.name} (${payload.product.category})`,
      `Full Name:         ${payload.name}`,
      `Email Address:     ${payload.email}`,
      `Preferred Date:    ${payload.preferredDate || "Flexible"}`,
      `Preferred Time:    ${payload.preferredTime || "Flexible"}`,
      `Notes:             ${payload.notes || "None"}`,
      `Reference ID:      ${payload.referenceId}`,
      `Submitted At:      ${payload.submittedAt}`
    ].join("\n");
  }

  // --------------------------------------------------------------------------
  // CLIENT-SIDE .ICS CALENDAR FILE DOWNLOAD
  // --------------------------------------------------------------------------
  function downloadIcsInvite(payload) {
    if (!payload || !payload.dateIso || !payload.slot) return;

    const [y, m, d] = payload.dateIso.split("-").map(Number);
    const durationMins = getProductDurationMinutes(payload.product);
    const startDate = new Date(y, m - 1, d, payload.slot.hour, payload.slot.minute, 0);
    const endDate = new Date(startDate.getTime() + durationMins * 60000);

    const fmtLocal = (dt) =>
      `${dt.getFullYear()}${pad2(dt.getMonth() + 1)}${pad2(dt.getDate())}T${pad2(dt.getHours())}${pad2(dt.getMinutes())}00`;
    const fmtUtcNow = () => {
      const n = new Date();
      return `${n.getUTCFullYear()}${pad2(n.getUTCMonth() + 1)}${pad2(n.getUTCDate())}T${pad2(n.getUTCHours())}${pad2(n.getUTCMinutes())}${pad2(n.getUTCSeconds())}Z`;
    };

    const escapeIcs = (str) =>
      String(str || "")
        .replace(/\\/g, "\\\\")
        .replace(/;/g, "\\;")
        .replace(/,/g, "\\,")
        .replace(/\r?\n/g, "\\n");

    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Authzen Intelligence//Demo Scheduler//EN",
      "CALSCALE:GREGORIAN",
      "BEGIN:VEVENT",
      `UID:${payload.referenceId}@yourdomain.com`,
      `DTSTAMP:${fmtUtcNow()}`,
      `DTSTART:${fmtLocal(startDate)}`,
      `DTEND:${fmtLocal(endDate)}`,
      `SUMMARY:${escapeIcs(`${payload.product.name} — Live Product Demo (Authzen Intelligence)`)}`,
      `DESCRIPTION:${escapeIcs(`Reference: ${payload.referenceId}\nPlatform: ${payload.product.name}\nAttendee: ${payload.name} (${payload.email})\nNotes: ${payload.notes || "None"}\nWeb conferencing link will be sent by Authzen Intelligence.`)}`,
      "LOCATION:Online Video Meeting (Link emailed upon confirmation)",
      "END:VEVENT",
      "END:VCALENDAR"
    ].join("\r\n");

    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${payload.product.id}-demo-${payload.dateIso}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // --------------------------------------------------------------------------
  // SUBMIT & CONFIRMATION HANDLER
  // --------------------------------------------------------------------------
  function setSubmitting(loading) {
    state.isSubmitting = loading;
    els.submitBtn.disabled = loading;
    els.btnContent.classList.toggle("hidden", loading);
    els.btnLoading.classList.toggle("hidden", !loading);
  }

  function showConfirmation(payload, isPreviewMode) {
    state.lastConfirmedPayload = payload;
    goToStep(4);

    els.receiptRef.textContent = payload.referenceId;
    els.receiptSoftware.textContent = `${payload.product.name} — Live Product Demo`;
    els.receiptName.textContent = payload.name;
    els.receiptEmail.textContent = payload.email;
    els.receiptSchedule.textContent = payload.scheduleDisplay || "Flexible date & time";
    els.receiptTimezone.textContent = payload.timezone;

    if (payload.notes) {
      els.receiptNotes.textContent = payload.notes;
      els.receiptNotesRow.classList.remove("hidden");
    } else {
      els.receiptNotesRow.classList.add("hidden");
    }

    // Show "Add to Calendar (.ics)" button when a date & slot were chosen
    els.downloadIcsBtn.classList.toggle("hidden", !(payload.dateIso && payload.slot));

    if (isPreviewMode) {
      els.successIconWrap.classList.add("preview-mode");
      els.previewModeBadge.classList.remove("hidden");
      els.successTitle.textContent = "Schedule Preview Ready";
      els.successDesc.textContent =
        "Your Calendly-style booking form works! Upload these files with smtp-config.php to cPanel to send live booking emails.";
      els.payloadCode.textContent = buildEmailPreviewText(payload);
      els.payloadPreview.classList.remove("hidden");
    } else {
      els.successIconWrap.classList.remove("preview-mode");
      els.previewModeBadge.classList.add("hidden");
      els.successTitle.textContent = "You are scheduled!";
      els.successDesc.textContent = `Thanks, ${payload.name}! Your ${payload.product.name} demo request has been sent to Authzen Intelligence, and a confirmation email has been sent to ${payload.email} so you can review or update your schedule anytime.`;
      els.payloadPreview.classList.add("hidden");
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    clearFormAlert();

    if (state.isSubmitting) return;
    if (els.honeypot && els.honeypot.value.trim() !== "") return;

    state.touched.name = true;
    state.touched.email = true;

    const okName = validateName(true);
    const okEmail = validateEmail(true);
    const product = getProductById(state.selectedProductId);

    if (!product) {
      goToStep(1);
      els.softwareError.textContent = "Please select a software platform.";
      return;
    }

    if (!okName || !okEmail) {
      els.submitBtn.classList.remove("shake");
      void els.submitBtn.offsetWidth;
      els.submitBtn.classList.add("shake");
      if (!okName) els.nameInput.focus();
      else els.emailInput.focus();
      return;
    }

    const activeProvider = ((CONFIG.email && CONFIG.email.provider) || "php_smtp").toLowerCase();
    if (activeProvider === "php_smtp" && state.phpSmtpStatus === "unknown") {
      await probePhpSmtpStatus();
    }

    const now = Date.now();
    if (isEmailConfigured() && now - state.lastSubmittedAt < COOLDOWN_MS) {
      const remaining = Math.ceil((COOLDOWN_MS - (now - state.lastSubmittedAt)) / 1000);
      showFormAlert(`Please wait ${remaining} seconds before scheduling another demo.`, "warning");
      return;
    }

    const durationMins = getProductDurationMinutes(product);
    const formattedDate = state.selectedDateIso ? formatFullDateWithYear(state.selectedDateIso) : "";
    const formattedTime = state.selectedSlot
      ? `${formatSlotRange(state.selectedSlot, durationMins)} (${state.timezone})`
      : "";
    const scheduleDisplay =
      state.selectedDateIso && state.selectedSlot
        ? `${formattedDate} · ${formatSlotRange(state.selectedSlot, durationMins)}`
        : formattedDate
          ? `${formattedDate} · Flexible time`
          : "Flexible date & time";

    const payload = {
      referenceId: generateReferenceId(),
      product,
      name: els.nameInput.value.trim(),
      email: els.emailInput.value.trim(),
      dateIso: state.selectedDateIso,
      slot: state.selectedSlot,
      timezone: state.timezone,
      preferredDate: state.selectedDateIso ? `${state.selectedDateIso} (${formattedDate})` : "",
      preferredTime: formattedTime,
      scheduleDisplay,
      notes: els.userNotes.value.trim(),
      submittedAt: new Date().toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })
    };

    if (!isEmailConfigured()) {
      setSubmitting(true);
      window.setTimeout(() => {
        setSubmitting(false);
        showConfirmation(payload, true);
      }, 380);
      return;
    }

    setSubmitting(true);
    try {
      await dispatchEmail(payload);
      state.lastSubmittedAt = Date.now();
      showConfirmation(payload, false);
    } catch (err) {
      console.error("Demo email delivery failed:", err);
      const isFileProtocol = window.location.protocol === "file:";
      const fileHint = isFileProtocol
        ? " Note: Live SMTP sending runs via send-demo.php on cPanel (or a local PHP server)."
        : "";
      const errorDetail = (err && (err.text || err.message)) || "Network error";
      showFormAlert(
        `Could not schedule your demo right now (${errorDetail}). Please verify smtp-config.php and try again.${fileHint}`,
        "error"
      );
    } finally {
      setSubmitting(false);
    }
  }

  function resetAll() {
    els.form.reset();
    state.selectedDateIso = null;
    state.selectedSlot = null;
    state.lastConfirmedPayload = null;
    state.touched = { name: false, email: false };

    els.groupName.classList.remove("is-valid", "has-error");
    els.nameError.textContent = "";
    els.groupEmail.classList.remove("is-valid", "has-error");
    els.emailError.textContent = "";
    els.emailSuggestion.classList.add("hidden");
    els.notesCounter.textContent = "0 / 400";
    clearFormAlert();

    deselectProduct();
    goToStep(1);
  }

  // --------------------------------------------------------------------------
  // MODAL CONTROLS
  // --------------------------------------------------------------------------
  function openSetupModal() {
    els.setupModal.classList.remove("hidden");
    els.modalCloseBtn.focus();
  }

  function closeSetupModal() {
    els.setupModal.classList.add("hidden");
  }

  // --------------------------------------------------------------------------
  // EVENT BINDINGS & INIT
  // --------------------------------------------------------------------------
  function bindEvents() {
    // Step navigation
    els.toStep2Btn.addEventListener("click", () => goToStep(2));
    els.skipToDetailsFrom1.addEventListener("click", () => {
      state.selectedDateIso = null;
      state.selectedSlot = null;
      goToStep(3);
    });
    els.skipSlotBtn.addEventListener("click", () => {
      state.selectedSlot = null;
      goToStep(3);
    });
    els.editScheduleBtn.addEventListener("click", () => goToStep(2));

    els.sidebarBackBtn.addEventListener("click", () => {
      if (state.currentStep === 3) goToStep(2);
      else if (state.currentStep === 2) goToStep(1);
    });

    [els.stepTab1, els.stepTab2, els.stepTab3].forEach((tab) => {
      tab.addEventListener("click", () => {
        const targetStep = Number(tab.dataset.step);
        if (!tab.disabled && targetStep) goToStep(targetStep);
      });
    });

    // Calendar month navigation
    els.calPrevBtn.addEventListener("click", () => {
      if (els.calPrevBtn.disabled) return;
      state.viewMonth -= 1;
      if (state.viewMonth < 0) {
        state.viewMonth = 11;
        state.viewYear -= 1;
      }
      renderCalendar();
    });

    els.calNextBtn.addEventListener("click", () => {
      if (els.calNextBtn.disabled) return;
      state.viewMonth += 1;
      if (state.viewMonth > 11) {
        state.viewMonth = 0;
        state.viewYear += 1;
      }
      renderCalendar();
    });

    els.timezoneSelect.addEventListener("change", () => {
      state.timezone = els.timezoneSelect.value;
      updateTimezoneDisplay();
      updateSidebarSchedule();
      updateDetailsRecap();
    });

    // Form field validation
    els.nameInput.addEventListener("input", () => validateName(state.touched.name));
    els.nameInput.addEventListener("blur", () => {
      state.touched.name = true;
      validateName(true);
    });

    els.emailInput.addEventListener("input", () => validateEmail(state.touched.email));
    els.emailInput.addEventListener("blur", () => {
      state.touched.email = true;
      validateEmail(true);
    });

    els.typoFixBtn.addEventListener("click", () => {
      const fixed = els.typoFixBtn.textContent.trim();
      if (fixed) {
        els.emailInput.value = fixed;
        validateEmail(true);
        els.emailInput.focus();
      }
    });

    els.userNotes.addEventListener("input", () => {
      els.notesCounter.textContent = `${els.userNotes.value.length} / 400`;
    });

    els.form.addEventListener("submit", handleSubmit);
    els.downloadIcsBtn.addEventListener("click", () => downloadIcsInvite(state.lastConfirmedPayload));
    els.resetFormBtn.addEventListener("click", resetAll);

    // Setup modal
    if (els.setupPillBtn) els.setupPillBtn.addEventListener("click", openSetupModal);
    els.openSetupFromReceipt.addEventListener("click", openSetupModal);
    els.modalCloseBtn.addEventListener("click", closeSetupModal);
    els.setupModal.addEventListener("click", (e) => {
      if (e.target === els.setupModal) closeSetupModal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !els.setupModal.classList.contains("hidden")) closeSetupModal();
    });

    els.copyTemplateBtn.addEventListener("click", async () => {
      const text = els.emailjsTemplateSample.textContent;
      try {
        await navigator.clipboard.writeText(text);
        els.copyTemplateBtn.textContent = "Copied!";
        window.setTimeout(() => {
          els.copyTemplateBtn.textContent = "Copy Config";
        }, 2000);
      } catch {
        els.copyTemplateBtn.textContent = "Select & Copy";
      }
    });
  }

  function applyUrlPreselection() {
    try {
      const params = new URLSearchParams(window.location.search);
      const requestedProduct = params.get("product");
      if (requestedProduct && getProductById(requestedProduct)) {
        selectProduct(requestedProduct);
        goToStep(2);
      }
    } catch {
      // Ignore malformed query strings
    }
  }

  function init() {
    hydrateBrand();
    detectInitialTimezone();
    renderProductCards();
    bindEvents();
    goToStep(1);
    applyUrlPreselection();
    probePhpSmtpStatus();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
