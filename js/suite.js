/* ============================================================================
   CONTROL FREAKY - Suite pages (Utility / Animate)
   Tabs, footer labels toggle, Anchored grid, Butthead, suite script buttons
   and the interactive Curvy preview. Host work goes through CF_BRIDGE.callHost
   to the panel's CF_api bridge.
   ========================================================================== */
(function () {
  "use strict";

  var app = document.getElementById("appContent");
  var body = document.body;
  var tabs = document.querySelector(".page-tabs");
  var workspace = app.querySelector(".workspace");
  var actionPad = app.querySelector(".action-pad");
  var page2 = document.getElementById("suitePage2");
  var page3 = document.getElementById("suitePage3");
  var labelsBtn = document.getElementById("labelsToggleBtn");

  var ACTIONS = {
    "Align Left": "alignLeft", "Center H": "alignCenterH", "Align Right": "alignRight",
    "Align Top": "alignTop", "Center V": "alignCenterV", "Align Bottom": "alignBottom",
    "Center in Comp": "centerInComp", "New Null": "newNull",
    "Toggle Fill/Stroke": "toggleFillStroke", "Shape \u2194 Mask": "shapeMask",
    "Explode": "explode", "Merge": "merge",
    "Fit to Comp": "fitComp", "Fit Width": "fitWidth", "Fit Height": "fitHeight",
    "Visual Parenting": "visualParenting", "Daisy Chain": "daisyChain", "Set Matte": "setMatte",
    "Depth Camera": "depthCamera", "Precompose": "precompose", "Quick Renamer": "quickRenamer",
    "Create Folder Structure": "createFolder", "Comp Packager": "compPackager",
    "True Comp Duplicator": "trueComp",
    "Purge Disk & Memory Cache": "purgeCache",
    "Extend to Playhead": "extendPlayhead", "Time Remapper": "timeRemapper",
    "Freeze Last Frame": "freezeLastFrame", "Time Reverse Keys": "timeReverseKeys",
    "Snap Selected Keys": "snapKeys", "+5s Duration": "plus5s",
    "Fade In'N'Out": "fadeInOut", "Copy Ease": "copyEase", "Paste Ease": "pasteEase",
    "Paste Values": "pasteValues", "Remove Expressions": "removeExpressions",
    "Smoke": "smoke", "String": "string", "Sweat": "sweat"
  };
  var ANCHORS = ["Top Left", "Top", "Top Right", "Left", "Center", "Right", "Bottom Left", "Bottom", "Bottom Right"];

  function bridge() { return window.CF_BRIDGE || null; }
  function showToast(text) { var b = bridge(); if (b) b.toast(text); }
  function showMessage(title, text) { var b = bridge(); if (b) b.showMessage(title, text); }

  function handleResult(res) {
    if (!res) return;
    if (res.ok === false) {
      if (res.alerts && res.alerts.length) {
        var messages = [];
        var details = [];
        res.alerts.forEach(function (a) {
          if (a && a.message) messages.push(a.message);
          if (a && a.details) details.push(a.details);
        });
        showMessage(res.alerts[0].title || "CONTROL FREAKY", messages.join("\n\n") || res.error || "The action could not be completed.", details.join("\n\n"));
      } else {
        showMessage("CONTROL FREAKY", res.error || "The action could not be completed.", res.details || "");
      }
      return;
    }
    /* Successful suite actions are intentionally silent: no alert modal,
       no success toast. Only errors surface. */
  }

  function callSuite(action, payload, extra) {
    var b = bridge();
    if (!b) return;
    return b.callHost(action, payload || {}, extra || {}).then(handleResult).catch(function (err) {
      showMessage("CONTROL FREAKY", err && err.message ? err.message : String(err));
    });
  }

  /* ---------------- Tabs / pages ---------------- */
  function setPage(n) {
    body.setAttribute("data-cf-page", String(n));
    Array.prototype.forEach.call(tabs.querySelectorAll(".page-tab"), function (tab) {
      var active = tab.getAttribute("data-page") === String(n);
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", active ? "true" : "false");
    });
    workspace.style.display = n === 1 ? "" : "none";
    actionPad.style.display = n === 1 ? "" : "none";
    page2.hidden = n !== 2;
    page3.hidden = n !== 3;
    var b = bridge();
    if (b && b.setHeaderPage) b.setHeaderPage(n);
    if (b && b.refreshLayout) b.refreshLayout();
  }
  tabs.addEventListener("click", function (e) {
    var tab = e.target.closest(".page-tab");
    if (!tab) return;
    setPage(parseInt(tab.getAttribute("data-page"), 10));
  });

  /* ---------------- Labels toggle ---------------- */
  var labelsHidden = false;
  try { labelsHidden = window.localStorage.getItem("cfHideLabels") === "1"; } catch (e) {}
  function applyLabels() {
    app.classList.toggle("hide-labels", labelsHidden);
    if (!labelsBtn) return;
    labelsBtn.classList.toggle("active", labelsHidden);
    labelsBtn.setAttribute("aria-pressed", labelsHidden ? "true" : "false");
    var tip = labelsHidden ? "Show tile labels" : "Hide tile labels";
    labelsBtn.setAttribute("aria-label", tip);
    labelsBtn.setAttribute("data-tip", tip);
  }
  if (labelsBtn) {
    labelsBtn.addEventListener("click", function () {
      labelsHidden = !labelsHidden;
      try { window.localStorage.setItem("cfHideLabels", labelsHidden ? "1" : "0"); } catch (e) {}
      applyLabels();
      showToast(labelsHidden ? "Labels hidden \u2014 icon view" : "Labels shown");
    });
  }

  /* ---------------- Suite tile actions ---------------- */
  Array.prototype.forEach.call(document.querySelectorAll(".suite-page .suite-tile"), function (tile) {
    if (tile.classList.contains("planned") || tile.getAttribute("data-cap")) return;
    var labelEl = tile.querySelector(".suite-label");
    var key = labelEl ? ACTIONS[labelEl.textContent.trim()] : null;
    if (key) tile.setAttribute("data-suite-action", key);
  });

  function clickModifier(e) {
    if (e.altKey) return "alt";
    if (e.ctrlKey || e.metaKey) return "meta";
    if (e.shiftKey) return "shift";
    return "";
  }

  app.addEventListener("click", function (e) {
    var dot = e.target.closest(".anchor-btn");
    if (dot) {
      var idx = ANCHORS.indexOf(dot.getAttribute("data-anchor"));
      callSuite("anchorPoint", { index: idx < 0 ? 4 : idx });
      return;
    }
    var tile = e.target.closest(".suite-tile");
    if (!tile || !tile.closest(".suite-page")) return;
    var labelEl = tile.querySelector(".suite-label");
    var label = labelEl ? labelEl.textContent.trim() : (tile.getAttribute("data-name") || "Action");
    if (tile.classList.contains("planned")) {
      showToast("Planned \u2014 " + label + " (not in this build)");
      return;
    }
    var cap = tile.getAttribute("data-cap");
    if (cap) {
      callSuite("butthead", { style: cap.toLowerCase(), shift: !!e.shiftKey });
      return;
    }
    var action = tile.getAttribute("data-suite-action");
    if (action === "newNull") {
      callSuite("newNull", {});
      return;
    }
    if (action) callSuite("suiteRun", { id: action, modifier: clickModifier(e) });
  });

  /* ---------------- Modifier previews on suite tiles ---------------- */
  var IS_MAC = /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent || "");
  var ALT_ICONS = {
    "cap:butt:shift": '<path d="M5 19V5h14"/>',
    "cap:projecting:shift": '<path d="M5 19V11l6-6h8"/>',
    "cap:round:shift": '<path d="M5 19V10a5 5 0 0 1 5-5h9"/>',
    "toggleFillStroke:shift": '<path d="M4 8h14l-3-3"/><path d="M20 16H6l3 3"/>',
    "shapeMask:meta": '<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="12" cy="12" r="4"/>',
    "visualParenting:shift": '<path d="m9 15 6-6"/><path d="M8 17H7a5 5 0 0 1 0-10h2"/><path d="M16 7h1a5 5 0 0 1 5 5"/>',
    "setMatte:shift": '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M8 12h8"/>',
    "setMatte:meta": '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m5 19 14-14"/>',
    "precompose:shift": '<rect x="3" y="3" width="18" height="18" rx="2" stroke-dasharray="4 3"/><rect x="7" y="7" width="10" height="10" rx="1"/>',
    "precompose:alt": '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    "extendPlayhead:shift": '<rect x="3" y="8" width="12" height="10" rx="2"/><path d="M8 4h11a2 2 0 0 1 2 2v9"/><path d="M16 15h5m-2-2 2 2-2 2"/>',
    "plus5s:meta": '<path d="M292.43,116.94l-140.29-.34c-44.2-.11-80.58,32.08-84.97,75.18-4.45,43.72,25.91,83.15,69.63,90.62,9.48,1.62,14.6,11.65,12.73,19.76-2.17,9.46-11,14.3-20.33,12.62-59.88-10.8-100.65-65.5-95.32-125.26,5.31-59.59,55.37-106.15,116.3-106.21l142.53-.12-22.07-22.78c-6.15-6.35-4.95-16.9,1.41-22.62s16.4-6.23,22.96.31l49.49,49.35c6.58,6.56,7.77,17.16.85,24.07l-50.32,50.3c-6.44,6.44-16.41,6.04-22.39.85-6.43-5.59-8.53-16.31-2.5-22.58L292.43,116.94Z"/><path d="M216.62,333.43c.01,9.8-7.75,16.32-16.15,16.57s-17.06-6.55-17.06-16.14l.08-101.72c0-8.91,8.19-15.25,16.03-15.47,8.32-.24,16.97,6.24,16.98,15.46L216.62,333.43Z"/><path d="M316.77,306.61c.06,24.04-17.55,42.32-40.35,43.26-23.06.94-42.99-17.31-43.03-41.01l-.1-49.88c-.04-23.56,18.43-41.86,41.25-42.21,22.89-.36,42.07,17.88,42.13,41.39L316.77,306.61ZM283.2,308.55l.1-49.57c0-5-3.22-8.55-7.89-8.95-3.33-.28-8.51,2.4-8.51,6.94l.05,52.98c0,4.46,5.05,6.99,8.41,6.7C279.29,316.31,283.19,313.61,283.2,308.55Z"/>',
    "fadeInOut:meta": '<path d="M6 21V4"/><path d="M6 5h11l-2.5 4L17 13H6"/>',
    "springy:alt": '<path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/>'
  };
  var modTiles = [];

  function modKeyLabel(kind) {
    if (kind === "meta") return IS_MAC ? "Cmd" : "Ctrl";
    if (kind === "alt") return IS_MAC ? "Option" : "Alt";
    return "Shift";
  }
  function modKeyGlyph(kind) {
    if (kind === "meta") return IS_MAC ? "\u2318" : "Ctrl";
    if (kind === "alt") return IS_MAC ? "\u2325" : "Alt";
    return "\u21e7";
  }
  function altIconFor(tile, kind) {
    var cap = tile.getAttribute("data-cap");
    if (cap) return ALT_ICONS["cap:" + cap.toLowerCase() + ":" + kind];
    if (tile.hasAttribute("data-springy")) return ALT_ICONS["springy:" + kind];
    var action = tile.getAttribute("data-suite-action") || "";
    return ALT_ICONS[action + ":" + kind];
  }
  function setupTileMods() {
    Array.prototype.forEach.call(document.querySelectorAll(".suite-page .suite-tile"), function (tile) {
      var keys = ["alt", "meta", "shift"].filter(function (k) { return tile.hasAttribute("data-alt-" + k); });
      if (!keys.length) return;
      var svg = tile.querySelector("svg");
      var labelEl = tile.querySelector(".suite-label");
      if (!svg || !labelEl) return;
      var state = {
        tile: tile, keys: keys, svg: svg, labelEl: labelEl,
        origIcon: svg.innerHTML, origLabel: labelEl.textContent,
        origTip: tile.getAttribute("data-tip"), badges: {}, active: null
      };
      keys.forEach(function (k) {
        var badge = document.createElement("span");
        badge.className = "suite-mod-badge";
        badge.setAttribute("data-mod-key", k);
        badge.setAttribute("aria-hidden", "true");
        badge.textContent = modKeyGlyph(k);
        tile.appendChild(badge);
        state.badges[k] = badge;
      });
      modTiles.push(state);
    });
  }
  function updateSuiteMods(mods) {
    mods = mods || { shift: false, alt: false, ctrl: false };
    body.classList.toggle("mod-shift", !!mods.shift);
    body.classList.toggle("mod-meta", !!mods.ctrl);
    body.classList.toggle("mod-alt", !!mods.alt);
    modTiles.forEach(function (st) {
      var active = null;
      if (mods.alt && st.keys.indexOf("alt") !== -1) active = "alt";
      else if (mods.ctrl && st.keys.indexOf("meta") !== -1) active = "meta";
      else if (mods.shift && st.keys.indexOf("shift") !== -1) active = "shift";
      if (st.active === active) return;
      st.active = active;
      st.keys.forEach(function (k) { st.badges[k].classList.toggle("show", active === k); });
      if (active) {
        st.tile.classList.add("mod-active");
        var altLabel = st.tile.getAttribute("data-alt-" + active) || st.origLabel;
        st.labelEl.textContent = altLabel;
        st.svg.innerHTML = altIconFor(st.tile, active) || st.origIcon;
        st.tile.setAttribute("data-tip", altLabel + " \u2014 hold " + modKeyLabel(active));
      } else {
        st.tile.classList.remove("mod-active");
        st.labelEl.textContent = st.origLabel;
        st.svg.innerHTML = st.origIcon;
        if (st.origTip != null) st.tile.setAttribute("data-tip", st.origTip);
      }
      try { document.dispatchEvent(new CustomEvent("cfrefresh-tip", { detail: { target: st.tile } })); } catch (e) {}
    });
  }
  document.addEventListener("cfmods", function (e) { updateSuiteMods(e.detail); });

  /* ---------------- Curvy preview (drag handles + local library) ---------------- */
  (function initCurvy() {
    var svg = document.getElementById("curvyGraph");
    if (!svg) return;
    var curve = document.getElementById("curvyCurve");
    var guide1 = document.getElementById("curvyGuide1");
    var guide2 = document.getElementById("curvyGuide2");
    var h1 = document.getElementById("curvyHandle1");
    var h2 = document.getElementById("curvyHandle2");
    var hit1 = svg.querySelector('[data-curvy-handle="1"]');
    var hit2 = svg.querySelector('[data-curvy-handle="2"]');
    var readout = document.getElementById("curvyReadout");
    var presetsWrap = document.querySelector(".curvy-presets");
    var plusBtn = document.getElementById("curvyAddBtn");
    var classicFirst = presetsWrap.querySelector('.curvy-preset[data-curve="linear"]');
    var storeKey = "cfSuiteCurves";
    var P = { x0: 30, y0: 128, x3: 490, y3: 22, x1: 223.2, y1: 128, x2: 296.8, y2: 22 };
    var drag = null;
    var PRESETS = {
      linear: [0, 0, 1, 1], ease: [0.25, 0.1, 0.25, 1], easeIn: [0.42, 0, 1, 1],
      easeOut: [0, 0, 0.58, 1], easeInOut: [0.42, 0, 0.58, 1]
    };
    var customCurves = [];
    try {
      customCurves = JSON.parse(window.localStorage.getItem(storeKey) || "[]");
      if (!Array.isArray(customCurves)) customCurves = [];
      customCurves = customCurves.filter(function (c) {
        return Array.isArray(c) && c.length === 4 && c.every(function (n) { return typeof n === "number" && isFinite(n); });
      }).slice(0, 12);
    } catch (e) { customCurves = []; }

    function fmt(v) { return (Math.round(v * 100) / 100).toFixed(2).replace(/\.?0+$/, ""); }
    function render() {
      curve.setAttribute("d", "M" + P.x0 + " " + P.y0 + " C" + P.x1 + " " + P.y1 + " " + P.x2 + " " + P.y2 + " " + P.x3 + " " + P.y3);
      guide1.setAttribute("x1", P.x0); guide1.setAttribute("y1", P.y0); guide1.setAttribute("x2", P.x1); guide1.setAttribute("y2", P.y1);
      guide2.setAttribute("x1", P.x3); guide2.setAttribute("y1", P.y3); guide2.setAttribute("x2", P.x2); guide2.setAttribute("y2", P.y2);
      h1.setAttribute("cx", P.x1); h1.setAttribute("cy", P.y1);
      h2.setAttribute("cx", P.x2); h2.setAttribute("cy", P.y2);
      hit1.setAttribute("cx", P.x1); hit1.setAttribute("cy", P.y1);
      hit2.setAttribute("cx", P.x2); hit2.setAttribute("cy", P.y2);
      var w = P.x3 - P.x0, h = P.y0 - P.y3;
      readout.textContent = "cubic-bezier(" + fmt((P.x1 - P.x0) / w) + ", " + fmt((P.y0 - P.y1) / h) + ", " + fmt((P.x2 - P.x0) / w) + ", " + fmt((P.y0 - P.y2) / h) + ")";
    }
    function setCurve(v) {
      P.x1 = P.x0 + v[0] * (P.x3 - P.x0);
      P.y1 = P.y0 - v[1] * (P.y0 - P.y3);
      P.x2 = P.x0 + v[2] * (P.x3 - P.x0);
      P.y2 = P.y0 - v[3] * (P.y0 - P.y3);
    }
    function clearActive() {
      Array.prototype.forEach.call(presetsWrap.querySelectorAll(".curvy-preset"), function (b) { b.classList.remove("active"); });
    }
    function markActive(btn) { clearActive(); if (btn) btn.classList.add("active"); }
    function curveIcon(values) {
      function x(v) { return (4 + 16 * v).toFixed(2); }
      function y(v) { return (19 - 14 * v).toFixed(2); }
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19 C' + x(values[0]) + ' ' + y(values[1]) + ' ' + x(values[2]) + ' ' + y(values[3]) + ' 20 5"/></svg>';
    }
    function addCustomButton(values, index) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "curvy-preset custom";
      btn.setAttribute("data-custom-index", String(index));
      var label = "Custom curve " + (index + 1) + ": " + values.map(fmt).join(", ");
      btn.setAttribute("aria-label", label);
      btn.setAttribute("data-tip", label);
      btn.innerHTML = curveIcon(values);
      btn.addEventListener("click", function () {
        setCurve(values);
        markActive(btn);
        render();
      });
      presetsWrap.insertBefore(btn, classicFirst);
      return btn;
    }
    function renderCustomButtons() {
      Array.prototype.forEach.call(presetsWrap.querySelectorAll(".curvy-preset.custom"), function (b) { b.remove(); });
      customCurves.forEach(function (v, i) { addCustomButton(v, i); });
    }
    Array.prototype.forEach.call(presetsWrap.querySelectorAll(".curvy-preset[data-curve]"), function (b) {
      b.addEventListener("click", function () {
        var name = b.getAttribute("data-curve");
        if (!PRESETS[name]) return;
        setCurve(PRESETS[name]);
        markActive(b);
        render();
      });
    });
    renderCustomButtons();
    if (plusBtn) {
      plusBtn.addEventListener("click", function () {
        var w = P.x3 - P.x0, h = P.y0 - P.y3;
        var v = [
          Math.round(((P.x1 - P.x0) / w) * 100) / 100,
          Math.round(((P.y0 - P.y1) / h) * 100) / 100,
          Math.round(((P.x2 - P.x0) / w) * 100) / 100,
          Math.round(((P.y0 - P.y2) / h) * 100) / 100
        ];
        var exists = customCurves.some(function (c) {
          return c.every(function (n, i) { return Math.abs(n - v[i]) < 0.01; });
        });
        if (exists) { showToast("Curve already in library (mock)"); return; }
        customCurves.push(v);
        try { window.localStorage.setItem(storeKey, JSON.stringify(customCurves)); } catch (e) {}
        renderCustomButtons();
        var customs = presetsWrap.querySelectorAll(".curvy-preset.custom");
        markActive(customs[customs.length - 1]);
        showToast("Curve saved to library (mock)");
      });
    }
    function svgPoint(e) {
      var r = svg.getBoundingClientRect();
      return { x: (e.clientX - r.left) * 520 / r.width, y: (e.clientY - r.top) * 150 / r.height };
    }
    function startDrag(which, e) {
      e.preventDefault();
      drag = which;
      hit1.classList.toggle("dragging", which === 1);
      hit2.classList.toggle("dragging", which === 2);
      document.addEventListener("mousemove", onMove, true);
      document.addEventListener("mouseup", onUp, true);
    }
    function onMove(e) {
      if (!drag) return;
      e.preventDefault();
      var pt = svgPoint(e);
      var x = Math.max(P.x0, Math.min(P.x3, pt.x));
      var y = Math.max(P.y3, Math.min(P.y0, pt.y));
      if (drag === 1) { P.x1 = x; P.y1 = y; } else { P.x2 = x; P.y2 = y; }
      clearActive();
      render();
    }
    function onUp() {
      if (!drag) return;
      drag = null;
      hit1.classList.remove("dragging");
      hit2.classList.remove("dragging");
      document.removeEventListener("mousemove", onMove, true);
      document.removeEventListener("mouseup", onUp, true);
    }
    hit1.addEventListener("mousedown", function (e) { startDrag(1, e); });
    hit2.addEventListener("mousedown", function (e) { startDrag(2, e); });
    render();
  })();

  setupTileMods();
  applyLabels();
  setPage(1);
  var initialMods = bridge() && bridge().getMods ? bridge().getMods() : null;
  if (initialMods) updateSuiteMods(initialMods);
})();
