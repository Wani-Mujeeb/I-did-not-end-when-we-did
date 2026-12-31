(function () {
  "use strict";

  const DEFAULT_CONFIG = {
    title: "I did not end when we did",
    author: "Sadaf Bhat",
    format: "Paperback",
    currencySymbol: "₹",
    price: 499,
    currencyCode: "INR",
    instagramHandle: "your_instagram_handle",
    isPlaceholderHandle: true
  };

  const MIN_QTY = 1;
  const MAX_QTY = 25;

  function readNonEmptyString(value, fallback) {
    if (typeof value !== "string") return fallback;
    const trimmed = value.trim();
    return trimmed || fallback;
  }

  function readPositivePrice(value, fallback) {
    let parsed = value;
    if (typeof value === "string") {
      const trimmed = value.trim();
      if (!/^\d+(?:\.\d+)?$/.test(trimmed)) return fallback;
      parsed = Number(trimmed);
    }
    if (
      typeof parsed !== "number" ||
      !Number.isFinite(parsed) ||
      parsed <= 0 ||
      parsed * MAX_QTY > Number.MAX_SAFE_INTEGER
    ) {
      return fallback;
    }
    return parsed;
  }

  function sanitizeInstagramHandle(value, fallback) {
    if (typeof value !== "string") return fallback;
    const cleaned = value
      .trim()
      .replace(/^(?:https?:\/\/)?(?:www\.)?instagram\.com\//i, "")
      .split(/[?#]/)[0]
      .replace(/\/+$/, "")
      .replace(/^@+/, "")
      .trim();
    return /^[A-Za-z0-9._]{1,30}$/.test(cleaned) ? cleaned : fallback;
  }

  function formatAmount(amount) {
    return String(Number(amount.toPrecision(12)));
  }

  function addMediaQueryListener(mq, handler) {
    if (!mq) return;
    if (typeof mq.addEventListener === "function") {
      mq.addEventListener("change", handler);
    } else if (typeof mq.addListener === "function") {
      mq.addListener(handler);
    }
  }

  function setTextForAll(selector, value) {
    const els = document.querySelectorAll(selector);
    for (let i = 0; i < els.length; i++) {
      if (els[i].textContent !== value) {
        els[i].textContent = value;
      }
    }
  }

  function setAttrForAll(selector, attr, value) {
    const els = document.querySelectorAll(selector);
    for (let i = 0; i < els.length; i++) {
      if (els[i].getAttribute(attr) !== value) {
        els[i].setAttribute(attr, value);
      }
    }
  }

  function focusSafely(el) {
    if (!el || typeof el.focus !== "function") return;
    try {
      el.focus({ preventScroll: true });
    } catch (_) {
      el.focus();
    }
  }

  const rawConfig =
    window.BOOK_CONFIG && typeof window.BOOK_CONFIG === "object" ? window.BOOK_CONFIG : {};

  const config = {
    title: readNonEmptyString(rawConfig.title, DEFAULT_CONFIG.title),
    author: readNonEmptyString(rawConfig.author, DEFAULT_CONFIG.author),
    format: readNonEmptyString(rawConfig.format, DEFAULT_CONFIG.format),
    currencySymbol: readNonEmptyString(rawConfig.currencySymbol, DEFAULT_CONFIG.currencySymbol),
    price: readPositivePrice(rawConfig.price, DEFAULT_CONFIG.price),
    currencyCode: readNonEmptyString(
      rawConfig.currencyCode,
      DEFAULT_CONFIG.currencyCode
    ).toUpperCase(),
    isPlaceholderHandle:
      typeof rawConfig.isPlaceholderHandle === "boolean"
        ? rawConfig.isPlaceholderHandle
        : DEFAULT_CONFIG.isPlaceholderHandle
  };

  const cleanHandle = sanitizeInstagramHandle(
    rawConfig.instagramHandle,
    DEFAULT_CONFIG.instagramHandle
  );
  const isUsingPlaceholder =
    config.isPlaceholderHandle ||
    cleanHandle.toLowerCase() === DEFAULT_CONFIG.instagramHandle.toLowerCase();
  const displayHandle = "@" + cleanHandle;
  const instagramUrl = "https://www.instagram.com/" + encodeURIComponent(cleanHandle) + "/";
  const formatLower = config.format.toLowerCase();
  const unitPrice = config.currencySymbol + formatAmount(config.price);

  // Hydrate Instagram handles, links, placeholder badge, book metadata, and <meta name="description">
  setTextForAll(".js-ig-handle", displayHandle);
  setAttrForAll(".js-ig-link", "href", instagramUrl);

  if (!isUsingPlaceholder) {
    const badgeEls = document.querySelectorAll(".js-placeholder-badge");
    for (let k = 0; k < badgeEls.length; k++) {
      badgeEls[k].classList.add("is-hidden");
    }
  }

  setTextForAll(".js-book-title", config.title);
  setTextForAll(".js-book-author", config.author);
  setTextForAll(".js-book-format", config.format);
  setTextForAll(".js-book-format-lower", formatLower);
  setTextForAll(".js-unit-price", unitPrice);
  setTextForAll(".js-unit-price-code", unitPrice + " " + config.currencyCode);
  setTextForAll(".js-unit-price-paren", unitPrice + " (" + config.currencyCode + ")");
  setTextForAll(".js-currency-code", config.currencyCode);

  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) {
    const expectedDesc =
      config.title +
      " is the newly published first book by " +
      config.author +
      ", about how she moved on from a difficult parting. Available in " +
      formatLower +
      " for " +
      unitPrice +
      " via Instagram DM.";
    if (metaDesc.getAttribute("content") !== expectedDesc) {
      metaDesc.setAttribute("content", expectedDesc);
    }
    setAttrForAll('meta[property="og:description"], meta[name="twitter:description"]', "content", expectedDesc);
  }

  if (config.title !== DEFAULT_CONFIG.title || config.author !== DEFAULT_CONFIG.author) {
    const expectedTitle = config.title + " — " + config.author;
    if (document.title !== expectedTitle) {
      document.title = expectedTitle;
    }
    setAttrForAll('meta[property="og:title"], meta[name="twitter:title"]', "content", expectedTitle);
  }

  // Mobile navigation toggle, Escape, outside click, focusout/focusin, and desktop matchMedia sync
  const navToggle = document.querySelector(".nav-toggle");
  const siteNav = document.getElementById("site-nav");

  function setNavOpen(isOpen, restoreFocus) {
    if (!navToggle || !siteNav) return;
    const nextState = Boolean(isOpen);
    if (siteNav.classList.contains("is-open") !== nextState) {
      siteNav.classList.toggle("is-open", nextState);
      navToggle.setAttribute("aria-expanded", String(nextState));
    }
    if (!nextState && restoreFocus) {
      navToggle.focus();
    }
  }

  if (navToggle && siteNav) {
    navToggle.addEventListener("click", function () {
      setNavOpen(!siteNav.classList.contains("is-open"), false);
    });

    siteNav.addEventListener("click", function (event) {
      const link = event.target && event.target.closest ? event.target.closest("a") : null;
      if (!link || !siteNav.contains(link)) return;
      const wasOpen = siteNav.classList.contains("is-open");
      setNavOpen(false, false);
      if (!wasOpen) return;

      const href = link.getAttribute("href");
      if (href && href.charAt(0) === "#" && href.length > 1) {
        const target = document.getElementById(href.slice(1));
        if (target && target !== document.body && typeof target.focus === "function") {
          try {
            target.focus({ preventScroll: true });
          } catch (_) {
            // Skip bare focus() fallback to avoid interrupting smooth anchor scroll
          }
        }
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && siteNav.classList.contains("is-open")) {
        setNavOpen(false, true);
      }
    });

    document.addEventListener("click", function (event) {
      if (!siteNav.classList.contains("is-open")) return;
      if (!siteNav.contains(event.target) && !navToggle.contains(event.target)) {
        setNavOpen(false, false);
      }
    });

    document.addEventListener("focusin", function (event) {
      if (!siteNav.classList.contains("is-open")) return;
      if (!siteNav.contains(event.target) && !navToggle.contains(event.target)) {
        setNavOpen(false, false);
      }
    });

    if (window.matchMedia) {
      const mobileNavQuery = window.matchMedia("(max-width: 680px)");
      if (!mobileNavQuery.matches && siteNav.classList.contains("is-open")) {
        setNavOpen(false, false);
      }
      addMediaQueryListener(mobileNavQuery, function (event) {
        if (!event.matches && siteNav.classList.contains("is-open")) {
          setNavOpen(false, false);
        }
      });
    }
  }

  // 3D book rAF-throttled mouse pointer tilt
  const BASE_ANGLES = { rx: 4, ry: -14 };

  const bookStage = document.getElementById("book-stage");
  const bookObject = document.getElementById("book-object");
  let isTilting = false;
  let tiltFrameId = 0;
  let pendingPointerX = 0;
  let pendingPointerY = 0;

  const fineHoverQuery = window.matchMedia
    ? window.matchMedia("(hover: hover) and (pointer: fine)")
    : null;
  const reducedMotionQuery = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : null;

  function canTiltBook() {
    return Boolean(
      fineHoverQuery &&
        fineHoverQuery.matches &&
        reducedMotionQuery &&
        !reducedMotionQuery.matches
    );
  }

  function cancelPendingTiltFrame() {
    if (tiltFrameId) {
      window.cancelAnimationFrame(tiltFrameId);
      tiltFrameId = 0;
    }
  }

  function resetBookTilt() {
    cancelPendingTiltFrame();
    if (!bookObject || !isTilting) return;
    bookObject.classList.remove("is-tilting");
    isTilting = false;
    bookObject.style.setProperty("--rx", BASE_ANGLES.rx + "deg");
    bookObject.style.setProperty("--ry", BASE_ANGLES.ry + "deg");
  }

  function applyTiltFrame() {
    tiltFrameId = 0;
    if (!bookStage || !bookObject || !canTiltBook()) return;

    const rect = bookStage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const xRatio = (pendingPointerX - rect.left) / rect.width - 0.5;
    const yRatio = (pendingPointerY - rect.top) / rect.height - 0.5;

    if (!isTilting) {
      bookObject.classList.add("is-tilting");
      isTilting = true;
    }
    bookObject.style.setProperty("--ry", (BASE_ANGLES.ry + xRatio * 12).toFixed(2) + "deg");
    bookObject.style.setProperty("--rx", (BASE_ANGLES.rx - yRatio * 10).toFixed(2) + "deg");
  }

  function handleStagePointerMove(event) {
    if (typeof event.pointerType === "string" && event.pointerType !== "mouse") {
      resetBookTilt();
      return;
    }
    if (!canTiltBook()) return;

    pendingPointerX = event.clientX;
    pendingPointerY = event.clientY;
    if (!tiltFrameId) {
      tiltFrameId = window.requestAnimationFrame(applyTiltFrame);
    }
  }

  if (bookStage && bookObject) {
    if ("PointerEvent" in window) {
      bookStage.addEventListener("pointermove", handleStagePointerMove);
      bookStage.addEventListener("pointerleave", resetBookTilt);
      bookStage.addEventListener("pointercancel", resetBookTilt);
    } else {
      bookStage.addEventListener("mousemove", handleStagePointerMove);
      bookStage.addEventListener("mouseleave", resetBookTilt);
    }

    window.addEventListener("blur", resetBookTilt);

    const handleTiltCapabilityChange = function () {
      if (!canTiltBook()) {
        resetBookTilt();
      }
    };
    addMediaQueryListener(fineHoverQuery, handleTiltCapabilityChange);
    addMediaQueryListener(reducedMotionQuery, handleTiltCapabilityChange);

    bookObject.style.setProperty("--rx", BASE_ANGLES.rx + "deg");
    bookObject.style.setProperty("--ry", BASE_ANGLES.ry + "deg");
  }

  // Order quantity, live total price, DM template, and clipboard actions
  const qtyInput = document.getElementById("qty-input");
  const qtyDecrease = document.getElementById("qty-decrease");
  const qtyIncrease = document.getElementById("qty-increase");
  const totalPriceEl = document.getElementById("total-price");
  const dmPreviewEl = document.getElementById("dm-message-preview");
  const copyBtn = document.getElementById("copy-dm-btn");
  const copyStatus = document.getElementById("copy-status");
  const orderIgBtn = document.getElementById("order-ig-btn");

  let copyStatusTimer = null;
  let copyBtnTimer = null;
  let copyAnnounceFrame = 0;
  let lastValidQty = MIN_QTY;
  let lastRenderedQty = null;
  let lastDmMessage = "";

  function parseStrictInt(value) {
    const trimmed = String(value == null ? "" : value).trim();
    if (!/^\d+$/.test(trimmed)) return null;
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : MAX_QTY;
  }

  function clampQty(parsed) {
    if (parsed === null || parsed < MIN_QTY) return MIN_QTY;
    if (parsed > MAX_QTY) return MAX_QTY;
    return parsed;
  }

  function readQtyFromInput() {
    if (!qtyInput) {
      lastValidQty = MIN_QTY;
      return lastValidQty;
    }
    if (qtyInput.validity && qtyInput.validity.badInput) {
      return lastValidQty;
    }
    const parsed = parseStrictInt(qtyInput.value);
    if (parsed !== null) {
      lastValidQty = clampQty(parsed);
    }
    return lastValidQty;
  }

  function buildDmMessage(qty, totalFormatted) {
    const copyWord = qty === 1 ? "1 " + formatLower + " copy" : qty + " " + formatLower + " copies";
    return (
      'Hi! I would like to order "' +
      config.title +
      '" by ' +
      config.author +
      " (" +
      copyWord +
      ", " +
      config.currencySymbol +
      totalFormatted +
      " " +
      config.currencyCode +
      "). Please share how I can complete the order."
    );
  }

  function clearCopyFeedback() {
    window.clearTimeout(copyStatusTimer);
    window.clearTimeout(copyBtnTimer);
    if (copyAnnounceFrame) {
      window.cancelAnimationFrame(copyAnnounceFrame);
      copyAnnounceFrame = 0;
    }
    if (copyBtn && copyBtn.classList.contains("is-copied")) {
      copyBtn.classList.remove("is-copied");
    }
    if (copyStatus && copyStatus.textContent !== "") {
      copyStatus.textContent = "";
    }
  }

  function renderOrderSummary(qty) {
    if (qty === lastRenderedQty) return;
    lastRenderedQty = qty;

    const totalFormatted = formatAmount(config.price * qty);
    lastDmMessage = buildDmMessage(qty, totalFormatted);

    if (totalPriceEl) {
      const nextPriceText = config.currencySymbol + totalFormatted;
      if (totalPriceEl.textContent !== nextPriceText) {
        totalPriceEl.textContent = nextPriceText;
      }
    }
    if (dmPreviewEl && dmPreviewEl.textContent !== lastDmMessage) {
      dmPreviewEl.textContent = lastDmMessage;
    }
    if (qtyDecrease) {
      const disableDecrease = !qtyInput || qty <= MIN_QTY;
      if (disableDecrease && document.activeElement === qtyDecrease && qtyInput) {
        focusSafely(qtyInput);
      }
      if (qtyDecrease.disabled !== disableDecrease) {
        qtyDecrease.disabled = disableDecrease;
      }
    }
    if (qtyIncrease) {
      const disableIncrease = !qtyInput || qty >= MAX_QTY;
      if (disableIncrease && document.activeElement === qtyIncrease && qtyInput) {
        focusSafely(qtyInput);
      }
      if (qtyIncrease.disabled !== disableIncrease) {
        qtyIncrease.disabled = disableIncrease;
      }
    }
  }

  function updateOrderSummary(normalizeInput) {
    const qty = readQtyFromInput();
    if (qtyInput && normalizeInput !== false) {
      const nextValue = String(qty);
      if (qtyInput.value !== nextValue || (qtyInput.validity && qtyInput.validity.badInput)) {
        qtyInput.value = nextValue;
      }
    }
    renderOrderSummary(qty);
    return qty;
  }

  function stepQuantity(delta) {
    if (!qtyInput) return;
    const nextQty = clampQty(readQtyFromInput() + delta);
    if (nextQty !== lastRenderedQty) {
      clearCopyFeedback();
    }
    lastValidQty = nextQty;
    const nextValue = String(nextQty);
    if (qtyInput.value !== nextValue || (qtyInput.validity && qtyInput.validity.badInput)) {
      qtyInput.value = nextValue;
    }
    renderOrderSummary(nextQty);
  }

  function copyTextSynchronously(text) {
    let textarea = null;
    const previouslyFocused = document.activeElement;
    try {
      textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.top = "0";
      textarea.style.left = "0";
      textarea.style.width = "2em";
      textarea.style.height = "2em";
      textarea.style.padding = "0";
      textarea.style.border = "none";
      textarea.style.outline = "none";
      textarea.style.boxShadow = "none";
      textarea.style.background = "transparent";
      textarea.style.opacity = "0";
      textarea.style.fontSize = "16px";
      document.body.appendChild(textarea);

      focusSafely(textarea);
      textarea.select();
      if (typeof textarea.setSelectionRange === "function") {
        textarea.setSelectionRange(0, text.length);
      }

      return Boolean(document.execCommand("copy"));
    } catch (_) {
      return false;
    } finally {
      if (textarea && textarea.parentNode) {
        textarea.parentNode.removeChild(textarea);
      }
      if (previouslyFocused && previouslyFocused !== document.body) {
        focusSafely(previouslyFocused);
      }
    }
  }

  function fallbackCopyText(text) {
    return new Promise(function (resolve, reject) {
      if (copyTextSynchronously(text)) {
        resolve();
      } else {
        reject(new Error("Copy command failed"));
      }
    });
  }

  function copyTextToClipboard(text) {
    if (
      navigator.clipboard &&
      typeof navigator.clipboard.writeText === "function" &&
      window.isSecureContext
    ) {
      try {
        return Promise.resolve(navigator.clipboard.writeText(text)).catch(function () {
          return fallbackCopyText(text);
        });
      } catch (_) {
        return fallbackCopyText(text);
      }
    }
    return fallbackCopyText(text);
  }

  function showCopyMessage(msg) {
    if (!copyStatus) return;
    window.clearTimeout(copyStatusTimer);
    if (copyAnnounceFrame) {
      window.cancelAnimationFrame(copyAnnounceFrame);
      copyAnnounceFrame = 0;
    }

    if (copyStatus.textContent === msg) {
      copyStatus.textContent = "";
      copyAnnounceFrame = window.requestAnimationFrame(function () {
        copyAnnounceFrame = 0;
        if (copyStatus) {
          copyStatus.textContent = msg;
        }
      });
    } else {
      copyStatus.textContent = msg;
    }

    copyStatusTimer = window.setTimeout(function () {
      if (copyStatus) {
        copyStatus.textContent = "";
      }
    }, 4500);
  }

  function flashCopiedButton() {
    if (!copyBtn) return;
    copyBtn.classList.add("is-copied");
    window.clearTimeout(copyBtnTimer);
    copyBtnTimer = window.setTimeout(function () {
      copyBtn.classList.remove("is-copied");
    }, 2200);
  }

  if (qtyDecrease) {
    qtyDecrease.addEventListener("click", function () {
      stepQuantity(-1);
    });
  }

  if (qtyIncrease) {
    qtyIncrease.addEventListener("click", function () {
      stepQuantity(1);
    });
  }

  if (qtyInput) {
    qtyInput.addEventListener("input", function () {
      const prevQty = lastRenderedQty;
      const nextQty = updateOrderSummary(false);
      if (nextQty !== prevQty) {
        clearCopyFeedback();
      }
    });
    qtyInput.addEventListener("change", function () {
      updateOrderSummary(true);
    });
    qtyInput.addEventListener("blur", function () {
      updateOrderSummary(true);
    });
    qtyInput.addEventListener("keydown", function (event) {
      if (event.key === "Enter") {
        updateOrderSummary(true);
      }
    });
  }

  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      const qty = updateOrderSummary(true);
      const message = lastDmMessage || buildDmMessage(qty, formatAmount(config.price * qty));
      copyTextToClipboard(message)
        .then(function () {
          flashCopiedButton();
          showCopyMessage("Order message copied. Paste it into your Instagram DM.");
        })
        .catch(function () {
          showCopyMessage("Select and copy the message above to send via Instagram DM.");
        });
    });
  }

  if (orderIgBtn) {
    orderIgBtn.addEventListener("click", function () {
      const qty = updateOrderSummary(true);
      const message = lastDmMessage || buildDmMessage(qty, formatAmount(config.price * qty));
      // Copy synchronously before target="_blank" tab navigation shifts document focus
      if (copyTextSynchronously(message)) {
        showCopyMessage("Order message copied so you can paste it right into DM.");
      } else if (
        navigator.clipboard &&
        typeof navigator.clipboard.writeText === "function" &&
        window.isSecureContext
      ) {
        Promise.resolve(navigator.clipboard.writeText(message))
          .then(function () {
            showCopyMessage("Order message copied so you can paste it right into DM.");
          })
          .catch(function () {});
      }
    });
  }

  window.addEventListener("pageshow", function (event) {
    if (event.persisted) {
      setNavOpen(false, false);
      resetBookTilt();
      clearCopyFeedback();
      lastRenderedQty = null;
      updateOrderSummary(true);
    } else if (qtyInput && qtyInput.value !== String(lastValidQty)) {
      updateOrderSummary(true);
    }
  });

  updateOrderSummary(true);
})();
