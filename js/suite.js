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
    "Visual Parenting": "visualParenting", "Chain Layers": "chainLayers", "Track Matte": "setMatte",
    "Depth Camera": "depthCamera", "Precompose": "precompose", "Quick Renamer": "quickRenamer",
    "Trim Paths": "trimPaths", "End Arrows": "endArrows",
    "Create Folder Structure": "createFolder", "Comp Packager": "compPackager",
    "Dispatch": "dispatch",
    "True Comp Duplicator": "trueComp",
    "Purge Disk & Memory Cache": "purgeCache",
    "Extend to Playhead": "extendPlayhead", "Time Remapper": "timeRemapper",
    "Freeze Last Frame": "freezeLastFrame", "Time Reverse Keys": "timeReverseKeys",
    "Snap Selected Keys": "snapKeys", "+5s Duration": "plus5s",
    "Fade In'N'Out": "fadeInOut", "Copy Ease": "copyEase", "Paste Ease": "pasteEase",
    "Paste Values": "pasteValues", "Remove Expressions": "removeExpressions",
    "To Playhead": "keyToPlayhead", "Clone": "keyClone",
    "Stretch Keys": "keyStretch", "Sequence Layers": "sequenceLayers",
    "Smoke": "smoke", "String": "string", "Sweat": "sweat"
  };
  var ANCHORS = ["Top Left", "Top", "Top Right", "Left", "Center", "Right", "Bottom Left", "Bottom", "Bottom Right"];

  function bridge() { return window.CF_BRIDGE || null; }
  function showToast(text) { var b = bridge(); if (b) b.toast(text); }
  function showMessage(title, text, details) { var b = bridge(); if (b) b.showMessage(title, text, details); }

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

  /* Copy Ease keeps the raw EaseCopy clipboard untouched, then asks the host
     to convert the copied ease into Curvy nodes. Curvy auto-loads the graph
     (no auto-apply); failures fall back to a toast and never break Copy Ease. */
  function copyEaseWithCurvy(mod) {
    var b = bridge();
    if (!b) return;
    b.callHost("suiteRun", { id: "copyEase", modifier: mod || "" }, {}).then(function (res) {
      handleResult(res);
      if (!res || res.ok === false) return;
      return b.callHost("curvyImportClipboard", {}, {}).then(function (cres) {
        if (!cres || cres.ok === false) {
          var reason = cres && cres.error ? String(cres.error) : "copied data isn't curve-compatible";
          showToast("Ease copied \u2014 Curvy preview skipped (" + reason + ")");
          return;
        }
        var loaded = window.CF_CURVY && typeof window.CF_CURVY.loadCopiedEase === "function" && window.CF_CURVY.loadCopiedEase(cres);
        if (!loaded) {
          showToast("Ease copied \u2014 Curvy preview skipped");
          return;
        }
        var msg = "Ease copied \u2014 loaded into Curvy";
        if (cres.propertyCount && cres.propertyCount > 1) {
          msg += " (" + (cres.propertyIndex ? ((cres.propertyIndex + 1) + " of ") : "first of ") + cres.propertyCount + " properties)";
        }
        showToast(msg);
      });
    }).catch(function (err) {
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
    updateLabelsCopy();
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
  function updateLabelsCopy() {
    if (!labelsBtn) return;
    var page = body.getAttribute("data-cf-page") || "1";
    var tip;
    if (page === "1") tip = labelsHidden ? "Show RIG labels" : "Hide RIG labels";
    else tip = labelsHidden ? "Show tile labels" : "Hide tile labels";
    if (labelsBtn.getAttribute("data-tip") !== tip) {
      labelsBtn.setAttribute("data-tip", tip);
      labelsBtn.setAttribute("aria-label", tip);
      try { document.dispatchEvent(new CustomEvent("cfrefresh-tip", { detail: { target: labelsBtn } })); } catch (e) {}
    }
  }
  function applyLabels() {
    app.classList.toggle("hide-labels", labelsHidden);
    if (!labelsBtn) return;
    labelsBtn.classList.toggle("active", labelsHidden);
    labelsBtn.setAttribute("aria-pressed", labelsHidden ? "true" : "false");
    updateLabelsCopy();
    try { document.dispatchEvent(new CustomEvent("cfrefresh-labels", { detail: { hidden: labelsHidden } })); } catch (e) {}
  }
  function toggleLabels() {
    labelsHidden = !labelsHidden;
    try { window.localStorage.setItem("cfHideLabels", labelsHidden ? "1" : "0"); } catch (e) {}
    applyLabels();
    showToast(labelsHidden ? "Labels hidden \u2014 icon view" : "Labels shown");
    return labelsHidden;
  }
  if (labelsBtn) {
    labelsBtn.addEventListener("click", toggleLabels);
  }
  window.CF_SUITE = {
    toggleLabels: toggleLabels,
    labelsShown: function () { return !labelsHidden; }
  };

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
    if (action === "fitComp") {
      var fitMod = clickModifier(e);
      var fitId = fitMod === "shift" ? "fitWidth" : (fitMod === "meta" ? "fitHeight" : "fitComp");
      callSuite("suiteRun", { id: fitId, modifier: "" });
      return;
    }
    if (action === "visualParenting") {
      var parentMod = clickModifier(e);
      callSuite("parent", {}, { mode: parentMod === "alt" ? "unparent" : "toLast" });
      return;
    }
    if (action === "chainLayers") {
      var chainBridge = bridge();
      if (chainBridge && chainBridge.runChainLayers) chainBridge.runChainLayers({ silent: true });
      else callSuite("chainLayers", {}, {});
      return;
    }
    if (action === "keyToPlayhead") {
      callSuite("keymaster", { op: "toPlayhead" });
      return;
    }
    if (action === "keyClone") {
      callSuite("keymaster", { op: "clone" });
      return;
    }
    if (action === "keyStretch") {
      if (window.CF_KEYSTRETCH && typeof window.CF_KEYSTRETCH.open === "function") window.CF_KEYSTRETCH.open();
      return;
    }
    if (action === "sequenceLayers") {
      if (window.CF_SEQUENCE_LAYERS && typeof window.CF_SEQUENCE_LAYERS.open === "function") window.CF_SEQUENCE_LAYERS.open();
      return;
    }
    if (action === "compPackager") {
      if (window.CF_COMP_PACKAGER && typeof window.CF_COMP_PACKAGER.open === "function") window.CF_COMP_PACKAGER.open();
      return;
    }
    if (action === "dispatch") {
      if (window.CF_DISPATCH && typeof window.CF_DISPATCH.open === "function") window.CF_DISPATCH.open();
      return;
    }
    if (action === "trueComp") {
      if (window.CF_TRUE_COMP && typeof window.CF_TRUE_COMP.open === "function") window.CF_TRUE_COMP.open();
      return;
    }
    if (action === "quickRenamer") {
      if (window.CF_QUICK_RENAMER && typeof window.CF_QUICK_RENAMER.open === "function") window.CF_QUICK_RENAMER.open();
      return;
    }
    if (action === "trimPaths") {
      if (window.CF_SHAPE_TOOLS && typeof window.CF_SHAPE_TOOLS.openTrimPaths === "function") window.CF_SHAPE_TOOLS.openTrimPaths();
      return;
    }
    if (action === "endArrows") {
      if (window.CF_SHAPE_TOOLS && typeof window.CF_SHAPE_TOOLS.openEndArrows === "function") window.CF_SHAPE_TOOLS.openEndArrows();
      return;
    }
    if (action) {
      var mod = clickModifier(e);
      /* Paste Ease combines Paste Values behind Ctrl/Cmd: the tile keeps its
         pasteEase action, so route the meta click to pasteValues here. */
      if (action === "copyEase") {
        copyEaseWithCurvy(mod);
      } else if (action === "pasteEase" && mod === "meta") {
        callSuite("suiteRun", { id: "pasteValues", modifier: "" });
      } else {
        callSuite("suiteRun", { id: action, modifier: mod });
      }
      return;
    }
  });

  /* ---------------- Modifier previews on suite tiles ---------------- */
  var IS_MAC = /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent || "");
  var ALT_ICONS = {
    "cap:butt:shift": '<path d="M11 21v-2.002"/><path d="M3 3h16a2 2 0 0 1 2 2v16"/><path d="M5 13H3"/><path d="M9 13h1a1 1 0 0 1 1 1v1"/>',
    "cap:projecting:shift": '<path d="M11 21v-2.002"/><path d="M3 3h8.002a2.4 2.4 0 0 1 1.704.706l7.588 7.588A2.4 2.4 0 0 1 21 12.998V21"/><path d="M5 13H3"/><path d="M9 13h1a1 1 0 0 1 1 1v1"/>',
    "cap:round:shift": '<path d="M11 21v-2.002"/><path d="M3 3h8a10 10 0 0 1 10 10v8"/><path d="M5 13H3"/><path d="M9 13h1a1 1 0 0 1 1 1v1"/>',
    "toggleFillStroke:shift": '<path d="M4 8h14l-3-3"/><path d="M20 16H6l3 3"/>',
    "shapeMask:meta": '<g class="cf-vp-fill"><path d="M10.6 2 21.8 7.2 15.6 21.9 2 13.4Z" fill="currentColor" stroke="none"/></g><g class="cf-vp-vector"><path d="m12.828 4.813 5.344 2.375"/><path d="m15.769 18.153 3.461-8.306"/><path d="m5.687 14.074 7.625 4.852"/><path d="M9.772 5.579 5.228 11.42"/><circle cx="11" cy="4" r="2"/><circle cx="15" cy="20" r="2"/><circle cx="20" cy="8" r="2"/><circle cx="4" cy="13" r="2"/></g>',
    "fitComp:shift": '<path d="m18 8 4 4-4 4"/><path d="M2 12h20"/><path d="m6 8-4 4 4 4"/>',
    "fitComp:meta": '<path d="M12 2v20"/><path d="m8 18 4 4 4-4"/><path d="m8 6 4-4 4 4"/>',
    "visualParenting:alt": '<g class="cf-ico-knife"><path d="M3 19l15-15l3 3l-6 6l2 2a14 14 0 0 1-14 4"/>' + (window.CF_KNIFE_GOO || "") + '</g>',
    "setMatte:shift": '<ellipse cx="12" cy="8.5" rx="8" ry="5"/><ellipse cx="12" cy="15.5" rx="8" ry="5"/>',
    "setMatte:alt": '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m5 19 14-14"/>',
    "precompose:shift": '<rect x="2" y="2" width="20" height="20" rx="3" stroke-dasharray="1 3"/><rect x="5" y="5" width="14" height="14" rx="2"/><circle class="cf-pp-sun" cx="9.3" cy="9.3" r="1.5"/><path class="cf-pp-mtn" d="M8 19 L12.5 12.6 a1.6 1.6 0 0 1 2.4 0 L19 19 Z"/>',
    "precompose:alt": '<g class="cf-pre-frame"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/></g><g class="cf-pre-sun"><circle cx="9" cy="9" r="2.8"/></g><g class="cf-pre-mtn"><path d="M6 21 L14.6 11.1 a2 2 0 0 1 2.8 0 L20.5 21 Z"/></g>',
    "extendPlayhead:shift": '<rect class="cf-ep2-bar cf-ep2-bar1" x="2.2" y="4.6" width="7.2" height="4.8" rx="1.4" fill="currentColor" stroke="none"/><rect class="cf-ep2-bar cf-ep2-bar2" x="4.2" y="11.2" width="7.2" height="4.8" rx="1.4" fill="currentColor" stroke="none"/><path class="cf-ep2-dots cf-ep2-dots1" d="M10.8 7h6.2" stroke-width="2" stroke-linecap="round" stroke-dasharray="0.1 2.2"/><path class="cf-ep2-dots cf-ep2-dots2" d="M12.8 13.6h4.2" stroke-width="2" stroke-linecap="round" stroke-dasharray="0.1 2.2"/><path d="M18.2 2.8h3.6v3.4l-1.8 2.2-1.8-2.2z" fill="currentColor" stroke="none" opacity=".55"/><path d="M20 8.4v12.6" stroke-width="1.6" opacity=".55"/>',
    "plus5s:meta": '<path d="M292.43,116.94l-140.29-.34c-44.2-.11-80.58,32.08-84.97,75.18-4.45,43.72,25.91,83.15,69.63,90.62,9.48,1.62,14.6,11.65,12.73,19.76-2.17,9.46-11,14.3-20.33,12.62-59.88-10.8-100.65-65.5-95.32-125.26,5.31-59.59,55.37-106.15,116.3-106.21l142.53-.12-22.07-22.78c-6.15-6.35-4.95-16.9,1.41-22.62s16.4-6.23,22.96.31l49.49,49.35c6.58,6.56,7.77,17.16.85,24.07l-50.32,50.3c-6.44,6.44-16.41,6.04-22.39.85-6.43-5.59-8.53-16.31-2.5-22.58L292.43,116.94Z"/><path d="M216.62,333.43c.01,9.8-7.75,16.32-16.15,16.57s-17.06-6.55-17.06-16.14l.08-101.72c0-8.91,8.19-15.25,16.03-15.47,8.32-.24,16.97,6.24,16.98,15.46L216.62,333.43Z"/><path d="M316.77,306.61c.06,24.04-17.55,42.32-40.35,43.26-23.06.94-42.99-17.31-43.03-41.01l-.1-49.88c-.04-23.56,18.43-41.86,41.25-42.21,22.89-.36,42.07,17.88,42.13,41.39L316.77,306.61ZM283.2,308.55l.1-49.57c0-5-3.22-8.55-7.89-8.95-3.33-.28-8.51,2.4-8.51,6.94l.05,52.98c0,4.46,5.05,6.99,8.41,6.7C279.29,316.31,283.19,313.61,283.2,308.55Z"/>',
    "fadeInOut:meta": '<path d="M6 21V4"/><path d="M6 5h11l-2.5 4L17 13H6"/>',
    "pasteEase:meta": '<path d="M11 14h10"/><path d="M16 4h2a2 2 0 0 1 2 2v1.344"/><path d="m17 18 4-4-4-4"/><path d="M8 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 1.793-1.113"/><rect x="8" y="2" width="8" height="4" rx="1"/>',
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
        st.svg.classList.toggle("has-goo", st.svg.innerHTML.indexOf("cf-knife-goo") !== -1);
        st.tile.setAttribute("data-tip", altLabel + " \u2014 hold " + modKeyLabel(active));
      } else {
        st.tile.classList.remove("mod-active");
        st.labelEl.textContent = st.origLabel;
        st.svg.innerHTML = st.origIcon;
        st.svg.classList.remove("has-goo");
        if (st.origTip != null) st.tile.setAttribute("data-tip", st.origTip);
      }
      try { document.dispatchEvent(new CustomEvent("cfrefresh-tip", { detail: { target: st.tile } })); } catch (e) {}
    });
  }
  document.addEventListener("cfmods", function (e) { updateSuiteMods(e.detail); });

  /* ---------------- Caps: path-morph hover/focus animation ---------------- */
  /* Round shows butt -> round, Butt shows projecting -> butt, Projecting shows
     butt -> projecting. Hold the starting shape for 0.30 s, then morph with an
     overshoot/settle ease. Reduced motion keeps the static default shape. */
  function initCapMorph() {
    var CAP_KEYS = ["hx", "rx", "yTop", "yBot", "c1x", "c1y", "c2y", "c3x"];
    var CAP_SHAPES = {
      Butt: { hx: 16.5, rx: 18, yTop: 5.5, yBot: 18.5, c1x: 17.328, c1y: 4.672, c2y: 19.328, c3x: 17.328 },
      Round: { hx: 14, rx: 22, yTop: 12, yBot: 12, c1x: 18.418, c1y: 7.582, c2y: 16.418, c3x: 18.418 },
      Projecting: { hx: 20, rx: 22, yTop: 6, yBot: 18, c1x: 21.105, c1y: 4.895, c2y: 19.105, c3x: 21.105 }
    };
    var CAP_MORPH = {
      Round: ["Butt", "Round"],
      Butt: ["Projecting", "Butt"],
      Projecting: ["Butt", "Projecting"]
    };
    var CAP_HOLD_MS = 300;
    var CAP_MORPH_MS = 620;
    function fmt(n) { return String(Math.round(n * 1000) / 1000); }
    function capPath(s) {
      return "M2 4 H" + fmt(s.hx) +
        " C" + fmt(s.c1x) + " 4 " + fmt(s.rx) + " " + fmt(s.c1y) + " " + fmt(s.rx) + " " + fmt(s.yTop) +
        " V" + fmt(s.yBot) +
        " C" + fmt(s.rx) + " " + fmt(s.c2y) + " " + fmt(s.c3x) + " 20 " + fmt(s.hx) + " 20 H2";
    }
    function easeOutBack(t) {
      var s = 1.75, u = t - 1;
      return 1 + (s + 1) * u * u * u + s * u * u;
    }
    function capPathEl(tile) {
      return tile.querySelector("svg > path:nth-child(3)");
    }
    function cancelCapMorph(tile) {
      if (tile.__cfCapRaf) {
        cancelAnimationFrame(tile.__cfCapRaf);
        tile.__cfCapRaf = null;
      }
    }
    function capDefault(tile, cap) {
      cancelCapMorph(tile);
      if (tile.classList.contains("mod-active")) return;
      var path = capPathEl(tile);
      if (path) path.setAttribute("d", capPath(CAP_SHAPES[cap]));
    }
    function playCapMorph(tile, cap) {
      if (tile.classList.contains("mod-active")) return;
      if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      var path = capPathEl(tile);
      if (!path) return;
      cancelCapMorph(tile);
      var seq = CAP_MORPH[cap];
      var from = CAP_SHAPES[seq[0]], to = CAP_SHAPES[seq[1]];
      var start = performance.now();
      path.setAttribute("d", capPath(from));
      function step(now) {
        var elapsed = now - start;
        if (elapsed < CAP_HOLD_MS) {
          path.setAttribute("d", capPath(from));
          tile.__cfCapRaf = requestAnimationFrame(step);
          return;
        }
        var t = Math.min(1, (elapsed - CAP_HOLD_MS) / CAP_MORPH_MS);
        if (t >= 1) {
          path.setAttribute("d", capPath(to));
          tile.__cfCapRaf = null;
          return;
        }
        var e = easeOutBack(t);
        var cur = {};
        CAP_KEYS.forEach(function (k) { cur[k] = from[k] + (to[k] - from[k]) * e; });
        path.setAttribute("d", capPath(cur));
        tile.__cfCapRaf = requestAnimationFrame(step);
      }
      tile.__cfCapRaf = requestAnimationFrame(step);
    }
    Array.prototype.forEach.call(document.querySelectorAll(".suite-caps-row .suite-tile[data-cap]"), function (tile) {
      var cap = tile.getAttribute("data-cap");
      if (!CAP_SHAPES[cap]) return;
      capDefault(tile, cap);
      tile.addEventListener("pointerenter", function () { playCapMorph(tile, cap); });
      tile.addEventListener("pointerleave", function () { capDefault(tile, cap); });
      tile.addEventListener("focusin", function () { playCapMorph(tile, cap); });
      tile.addEventListener("focusout", function () { capDefault(tile, cap); });
    });
  }

  /* ---------------- Curvy preview (drag handles + local library) ---------------- */
  (function initCurvy() {
  "use strict";

  var svg = document.getElementById("curvyGraph");
  if (!svg) return;

  var els = {
    undo: document.getElementById("curvyUndoBtn"),
    redo: document.getElementById("curvyRedoBtn"),
    libBtn: document.getElementById("curvyLibBtn"),
    saveBtn: document.getElementById("curvySaveBtn"),
    autoBtn: document.getElementById("curvyAutoBtn"),
    applyBtn: document.getElementById("curvyApplyBtn"),
    copyBtn: document.getElementById("curvyCopyBtn"),
    previewBtn: document.getElementById("curvyPreviewBtn"),
    preview: document.getElementById("curvyPreview"),
    library: document.getElementById("curvyLibrary"),
    tabDefault: document.getElementById("curvyTabDefault"),
    tabSaved: document.getElementById("curvyTabSaved"),
    tabMulti: document.getElementById("curvyTabMulti"),
    defaultWrap: document.getElementById("curvyDefaultPresets"),
    multiWrap: document.getElementById("curvyMultiPresets"),
    savedWrap: document.getElementById("curvySavedPresets"),
    menu: document.getElementById("curvyMenu")
  };

  var STORE_SAVED = "cfSuiteCurvesUnified";
  var LEGACY_SIMPLE = "cfSuiteCurves";
  var LEGACY_MULTI = "cfSuiteMultiCurves";
  var STORE_AUTO = "cfCurvyAutoApply";
  var STORE_LIB = "cfCurvyLibraryHidden";
  var IS_MAC = /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent || "");

  var LEFT = 5, RIGHT = 515, TOP = 8, BOTTOM = 252;
  var VIEW_W = 520, VIEW_H = 260;
  var DEFAULT_VIEW_MIN = 0, DEFAULT_VIEW_MAX = 1, DEFAULT_VIEW_SPAN = 1;
  var OVERSHOOT_PAD = 0.10;
  var VALUE_MIN = -2.0, VALUE_MAX = 3.0;
  var HANDLE_V_MIN = -2.2, HANDLE_V_MAX = 3.2;
  var GRID_COLS = 4, GRID_ROWS = 4;
  var viewMinVal = DEFAULT_VIEW_MIN;
  var viewSpanVal = DEFAULT_VIEW_SPAN;
  var MIN_GAP = 0.02;
  var HANDLE_X = 0.95;
  var MAX_NODES = 12;
  var MAX_SAVED = 12;
  var HISTORY_MAX = 50;

  var nodes = [];
  var selectedIndex = null;
  var activeTab = 1;
  var history = [];
  var historyIndex = -1;
  var drag = null;
  var guide = null;
  var ghost = null;
  var lastHover = null;
  var dragSavedSnap = null;
  var autoApply = false;
  var libHidden = false;
  var PREVIEW_MODES = ["glide", "pendulum", "scale"];
  var previewMode = "glide";
  var previewActive = false;
  var previewRaf = 0;
  var previewCycleStart = 0;
  var previewScene = null;
  var PREVIEW_SWING_BASE = -68, PREVIEW_SWING_AMP = 136;
  var PREVIEW_PIVOT_X = 260, PREVIEW_PIVOT_Y = 34, PREVIEW_ROD = 132;
  var menuOpen = false;
  var menuOpener = null;
  var curvyApplying = false;
  var pendingAutoPayload = null;
  var curvyImporting = false;
  var guidesEl = null, curveLayerEl = null, ghostEl = null, gridEl = null;

  var SIMPLE_DEFS = [
    { key: "simple:linear", kind: "simple", name: "Linear", values: [0, 0, 1, 1] },
    { key: "simple:ease", kind: "simple", name: "Ease", values: [0.25, 0.1, 0.25, 1] },
    { key: "simple:easeIn", kind: "simple", name: "Ease In", values: [0.42, 0, 1, 1] },
    { key: "simple:easeOut", kind: "simple", name: "Ease Out", values: [0, 0, 0.58, 1] },
    { key: "simple:easeInOut", kind: "simple", name: "Ease In-Out", values: [0.42, 0, 0.58, 1] }
  ];
  var MULTI_DEFS = [
    { key: "multi:anticipation", kind: "multi", name: "Anticipation", pts: [[0, 0], [0.28, -0.14], [1, 1]] },
    { key: "multi:overshoot", kind: "multi", name: "Overshoot", pts: [[0, 0], [0.56, 1.14], [0.8, 0.96], [1, 1]] },
    { key: "multi:back", kind: "multi", name: "Back", pts: [[0, 0], [0.22, -0.12], [0.58, 1.12], [0.82, 0.97], [1, 1]] },
    { key: "multi:bounce", kind: "multi", name: "Bounce", pts: [[0, 0], [0.36, 1], [0.52, 0.68], [0.68, 0.96], [0.82, 0.84], [0.93, 1], [1, 1]] },
    { key: "multi:elastic", kind: "multi", name: "Elastic", pts: [[0, 0], [0.24, 0.62], [0.42, 1.16], [0.57, 0.88], [0.72, 1.08], [0.86, 0.95], [1, 1]] },
    {
      key: "multi:sharpBounce", kind: "multi", name: "Sharp Bounce",
      nodes: [
        { t: 0, v: 0, hi: [0, 0], ho: [0.06, 0.006] },
        { t: 0.24, v: 1, hi: [0.06, 0.52], ho: [0.045, -0.46] },
        { t: 0.46, v: 1, hi: [0.07, 0.36], ho: [0.04, -0.26] },
        { t: 0.64, v: 1, hi: [0.055, 0.22], ho: [0.032, -0.15] },
        { t: 0.78, v: 1, hi: [0.042, 0.12], ho: [0.024, -0.085] },
        { t: 0.89, v: 1, hi: [0.03, 0.065], ho: [0.018, -0.045] },
        { t: 0.95, v: 1, hi: [0.02, 0.03], ho: [0.01, -0.02] },
        { t: 1, v: 1, hi: [0.012, 0.012], ho: [0, 0] }
      ]
    },
    {
      key: "multi:heavyBounce", kind: "multi", name: "Heavy Bounce",
      nodes: [
        { t: 0, v: 0, hi: [0, 0], ho: [0.08, 0.008] },
        { t: 0.34, v: 1, hi: [0.07, 0.54], ho: [0.065, -0.48] },
        { t: 0.62, v: 1, hi: [0.08, 0.34], ho: [0.05, -0.24] },
        { t: 0.84, v: 1, hi: [0.055, 0.18], ho: [0.04, -0.10] },
        { t: 1, v: 1, hi: [0.03, 0.02], ho: [0, 0] }
      ]
    }
  ];

  var EASE_IN_OUT_VALUES = [0.42, 0, 0.58, 1];
  var DEFAULTS = [];
  var saved = [];

  /* ---------------- Small utilities ---------------- */
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function r4(v) { return Math.round(v * 10000) / 10000; }
  function nearZero(v) { return Math.abs(v) < 1e-4; }
  function isCollapsedVec(vec) { return !vec || (nearZero(vec[0]) && nearZero(vec[1])); }
  function vecLen(vec) { return Math.sqrt(vec[0] * vec[0] + vec[1] * vec[1]); }
  function vectorsPaired(a, b) {
    if (!a || !b) return false;
    var la = vecLen(a), lb = vecLen(b);
    if (la < 1e-6 || lb < 1e-6) return false;
    var cross = a[0] * b[1] - a[1] * b[0];
    var dot = a[0] * b[0] + a[1] * b[1];
    if (!(dot > 0)) return false;
    return Math.abs(cross) <= 0.03 * la * lb;
  }
  function cloneNodes(list) {
    return (list || []).map(function (n) {
      return {
        t: n.t, v: n.v,
        hi: [n.hi ? n.hi[0] : 0, n.hi ? n.hi[1] : 0],
        ho: [n.ho ? n.ho[0] : 0, n.ho ? n.ho[1] : 0]
      };
    });
  }
  function normalizeNodes(list) {
    return (list || []).map(function (n) {
      return {
        t: r4(n.t), v: r4(n.v),
        hi: [r4(n.hi ? n.hi[0] : 0), r4(n.hi ? n.hi[1] : 0)],
        ho: [r4(n.ho ? n.ho[0] : 0), r4(n.ho ? n.ho[1] : 0)]
      };
    });
  }
  function nodesKey(list) { return JSON.stringify(normalizeNodes(list)); }
  function normalizePercent(v) { return v; }

  function simpleToNodes(values) {
    return [
      { t: 0, v: 0, hi: [0, 0], ho: [values[0], values[1]] },
      { t: 1, v: 1, hi: [1 - values[2], 1 - values[3]], ho: [0, 0] }
    ];
  }
  function nodesToSimpleValues(list) {
    if (!list || list.length !== 2) return null;
    return [list[0].ho[0], list[0].ho[1], 1 - list[1].hi[0], 1 - list[1].hi[1]];
  }
  function autoMultiSlopes(list) {
    var n = list.length, h = [], d = [], slopes = [], i;
    for (i = 0; i < n - 1; i++) {
      h[i] = Math.max(1e-6, list[i + 1].t - list[i].t);
      d[i] = (list[i + 1].v - list[i].v) / h[i];
    }
    if (n === 2) return [d[0], d[0]];
    slopes[0] = 0;
    slopes[n - 1] = 0;
    for (i = 1; i < n - 1; i++) {
      if (d[i - 1] * d[i] <= 0) slopes[i] = 0;
      else {
        var w1 = 2 * h[i] + h[i - 1];
        var w2 = h[i] + 2 * h[i - 1];
        slopes[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
      }
    }
    return slopes;
  }
  function makeMultiNodes(points) {
    var list = points.map(function (p) { return { t: p[0], v: p[1] }; });
    var slopes = autoMultiSlopes(list);
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var prevDt = i > 0 ? list[i].t - list[i - 1].t : 0;
      var nextDt = i < list.length - 1 ? list[i + 1].t - list[i].t : 0;
      out.push({
        t: list[i].t, v: list[i].v,
        hi: i > 0 ? [prevDt / 3, slopes[i] * prevDt / 3] : [0, 0],
        ho: i < list.length - 1 ? [nextDt / 3, slopes[i] * nextDt / 3] : [0, 0]
      });
    }
    return out;
  }
  function clampAllHandles(list) {
    var n = list.length;
    if (!n) return;
    for (var i = 0; i < n; i++) {
      var node = list[i];
      if (i === 0) node.hi = [0, 0];
      else {
        var prevDt = Math.max(1e-5, node.t - list[i - 1].t);
        node.hi[0] = clamp(node.hi[0], 0, prevDt * HANDLE_X);
        var inTip = clamp(node.v - node.hi[1], HANDLE_V_MIN, HANDLE_V_MAX);
        node.hi[1] = node.v - inTip;
      }
      if (i === n - 1) node.ho = [0, 0];
      else {
        var nextDt = Math.max(1e-5, list[i + 1].t - node.t);
        node.ho[0] = clamp(node.ho[0], 0, nextDt * HANDLE_X);
        var outTip = clamp(node.v + node.ho[1], HANDLE_V_MIN, HANDLE_V_MAX);
        node.ho[1] = outTip - node.v;
      }
    }
  }
  function sanitizeNodes(raw) {
    if (!Array.isArray(raw) || raw.length < 2 || raw.length > MAX_NODES) return null;
    var out = [], i;
    for (i = 0; i < raw.length; i++) {
      var n = raw[i];
      if (!n || typeof n !== "object") return null;
      var t = Number(n.t), v = Number(n.v);
      if (!isFinite(t) || !isFinite(v)) return null;
      function handle(h) {
        if (!Array.isArray(h) || h.length < 2) return [0, 0];
        var a = Number(h[0]), b = Number(h[1]);
        if (!isFinite(a) || !isFinite(b)) return [0, 0];
        return [a, b];
      }
      out.push({
        t: clamp(t, 0, 1),
        v: clamp(v, VALUE_MIN, VALUE_MAX),
        hi: handle(n.hi), ho: handle(n.ho)
      });
    }
    out.sort(function (a, b) { return a.t - b.t; });
    out[0].t = 0; out[0].v = 0; out[0].hi = [0, 0];
    out[out.length - 1].t = 1; out[out.length - 1].v = 1; out[out.length - 1].ho = [0, 0];
    for (i = 1; i < out.length; i++) {
      if (!(out[i].t > out[i - 1].t + 1e-4)) return null;
      if (out[i].hi[0] < 0) out[i].hi[0] = 0;
      if (out[i].ho[0] < 0) out[i].ho[0] = 0;
    }
    clampAllHandles(out);
    return out;
  }

  /* ---------------- Built-in definitions & storage ---------------- */
  SIMPLE_DEFS.forEach(function (def) {
    DEFAULTS.push({ key: def.key, kind: "simple", name: def.name, nodes: simpleToNodes(def.values) });
  });
  MULTI_DEFS.forEach(function (def) {
    DEFAULTS.push({ key: def.key, kind: "multi", name: def.name, nodes: def.nodes ? cloneNodes(def.nodes) : makeMultiNodes(def.pts) });
  });

  function findDefault(key) {
    for (var i = 0; i < DEFAULTS.length; i++) if (DEFAULTS[i].key === key) return DEFAULTS[i];
    return null;
  }
  function findDefaultByNodes(key) {
    for (var i = 0; i < DEFAULTS.length; i++) if (nodesKey(DEFAULTS[i].nodes) === key) return DEFAULTS[i];
    return null;
  }
  function findSavedIndexByKey(key) {
    for (var i = 0; i < saved.length; i++) if (nodesKey(saved[i].nodes) === key) return i;
    return -1;
  }
  function loadStoredSaved() {
    var raw = null, hasUnified = false;
    try {
      var stored = window.localStorage.getItem(STORE_SAVED);
      if (stored !== null) {
        raw = JSON.parse(stored || "[]");
        hasUnified = Array.isArray(raw);
      }
    } catch (eUnified) { hasUnified = false; raw = null; }
    if (hasUnified) {
      raw.forEach(function (entry) {
        var list = entry && entry.nodes ? entry.nodes : entry;
        var clean = sanitizeNodes(list);
        if (clean) saved.push({ nodes: clean });
      });
      return;
    }
    /* Migrate legacy Simple (cfSuiteCurves) + Multi (cfSuiteMultiCurves) stores. */
    var combined = [];
    try {
      var legacySimple = JSON.parse(window.localStorage.getItem(LEGACY_SIMPLE) || "[]");
      if (Array.isArray(legacySimple)) {
        legacySimple.forEach(function (v) {
          if (!Array.isArray(v) || v.length !== 4) return;
          var ok = true, nums = [];
          for (var q = 0; q < 4; q++) {
            var num = Number(v[q]);
            if (!isFinite(num)) { ok = false; break; }
            nums.push(num);
          }
          if (!ok) return;
          var clean = sanitizeNodes(simpleToNodes(nums));
          if (clean) combined.push({ nodes: clean });
        });
      }
    } catch (eLegacySimple) {}
    try {
      var legacyMulti = JSON.parse(window.localStorage.getItem(LEGACY_MULTI) || "[]");
      if (Array.isArray(legacyMulti)) {
        legacyMulti.forEach(function (list) {
          var clean = sanitizeNodes(list);
          if (clean) combined.push({ nodes: clean });
        });
      }
    } catch (eLegacyMulti) {}
    saved = combined;
    if (saved.length) {
      if (saved.length > MAX_SAVED) MAX_SAVED = saved.length;
      persistSaved();
    }
  }
  function persistSaved() {
    try {
      window.localStorage.setItem(STORE_SAVED, JSON.stringify(saved.map(function (s) { return { nodes: normalizeNodes(s.nodes) }; })));
    } catch (e) {}
  }

  /* ---------------- Geometry & curve maths ---------------- */
  function viewMaxVal() { return viewMinVal + viewSpanVal; }
  function project(t, v) {
    return [
      LEFT + t * (RIGHT - LEFT),
      BOTTOM - (v - viewMinVal) / viewSpanVal * (BOTTOM - TOP)
    ];
  }
  /* Auto-fit: keep the whole curve (all nodes + handle tips + anchors 0..1)
     visible with equal top/bottom padding by scaling the vertical view. */
  function fitViewToCurve() {
    if (!nodes.length) {
      viewMinVal = DEFAULT_VIEW_MIN;
      viewSpanVal = DEFAULT_VIEW_SPAN;
      return;
    }
    var minV = 0, maxV = 1, i;
    for (i = 0; i < nodes.length; i++) {
      var nd = nodes[i];
      if (nd.v < minV) minV = nd.v;
      if (nd.v > maxV) maxV = nd.v;
      if (i > 0) {
        var inTip = nd.v - nd.hi[1];
        if (inTip < minV) minV = inTip;
        if (inTip > maxV) maxV = inTip;
      }
      if (i < nodes.length - 1) {
        var outTip = nd.v + nd.ho[1];
        if (outTip < minV) minV = outTip;
        if (outTip > maxV) maxV = outTip;
      }
    }
    if (minV >= 0 && maxV <= 1) {
      /* Default: the 0…1 box fills the whole graph height. */
      viewMinVal = 0;
      viewSpanVal = 1;
      return;
    }
    /* Continuous overshoot scaling: no jump at the 0/1 threshold.
       Padding eases from 0 toward OVERSHOOT_PAD as overshoot grows, keeping
       the 0…1 box centered while making the overshoot clearly visible. */
    var over = Math.max(0, maxV - 1);
    var under = Math.max(0, 0 - minV);
    var total = over + under;
    if (total < 1e-9) {
      viewMinVal = 0;
      viewSpanVal = 1;
      return;
    }
    var pad = OVERSHOOT_PAD * total / (total + OVERSHOOT_PAD);
    viewMinVal = -under - pad;
    viewSpanVal = 1 + over + under + pad * 2;
  }
  function appZoom() {
    var content = document.getElementById("appContent");
    if (!content) return 1;
    var z = parseFloat(content.style.zoom);
    if (!isFinite(z) || z <= 0) {
      try { z = parseFloat(window.getComputedStyle(content).zoom); } catch (err) { z = 1; }
    }
    return isFinite(z) && z > 0 ? z : 1;
  }
  function visualSize(el) {
    var r = el.getBoundingClientRect();
    var w = r.width, h = r.height;
    var zoom = appZoom();
    var cw = el.clientWidth || 0;
    if (cw > 0 && Math.abs(zoom - 1) > 0.001) {
      var ratio = w / cw;
      if (Math.abs(ratio - 1) < Math.abs(ratio - zoom)) {
        w *= zoom;
        h *= zoom;
      }
    }
    return { w: w, h: h };
  }
  function clientToGraph(e) {
    var r = svg.getBoundingClientRect();
    var size = visualSize(svg);
    var rw = r.width || size.w || 1;
    var rh = r.height || size.h || 1;
    /* Legacy Chromium (<128) reports unzoomed rect coords under CSS zoom;
       modern Chromium reports visual coords. fx/fy are the visual scale. */
    var fx = size.w / rw;
    var fy = size.h / rh;
    if (!(fx > 0)) fx = 1;
    if (!(fy > 0)) fy = 1;
    var localX = (e.clientX - r.left * fx) / fx;
    var localY = (e.clientY - r.top * fy) / fy;
    return {
      x: localX * VIEW_W / rw,
      y: localY * VIEW_H / rh
    };
  }
  function clientToTV(e) {
    var g = clientToGraph(e);
    var t = (g.x - LEFT) / (RIGHT - LEFT);
    var v = viewMinVal + (BOTTOM - g.y) / (BOTTOM - TOP) * viewSpanVal;
    return { x: g.x, y: g.y, t: t, v: v, inside: g.x >= LEFT && g.x <= RIGHT && g.y >= TOP && g.y <= BOTTOM };
  }

  function cubicCoord(p0, p1, p2, p3, u) {
    var uu = 1 - u;
    return uu * uu * uu * p0 + 3 * uu * uu * u * p1 + 3 * uu * u * u * p2 + u * u * u * p3;
  }
  function segmentControls(A, B) {
    return {
      t: [A.t, A.t + A.ho[0], B.t - B.hi[0], B.t],
      v: [A.v, A.v + A.ho[1], B.v - B.hi[1], B.v]
    };
  }
  function solveSegmentU(segIndex, targetT) {
    var A = nodes[segIndex], B = nodes[segIndex + 1];
    var c = segmentControls(A, B);
    var lo = 0, hi = 1;
    for (var k = 0; k < 48; k++) {
      var mid = (lo + hi) / 2;
      if (cubicCoord(c.t[0], c.t[1], c.t[2], c.t[3], mid) < targetT) lo = mid;
      else hi = mid;
    }
    var u = (lo + hi) / 2;
    return {
      u: u,
      t: cubicCoord(c.t[0], c.t[1], c.t[2], c.t[3], u),
      v: cubicCoord(c.v[0], c.v[1], c.v[2], c.v[3], u),
      c: c
    };
  }
  function segmentIndexForT(t) {
    for (var i = 0; i < nodes.length - 1; i++) {
      if (t >= nodes[i].t && t <= nodes[i + 1].t) return i;
    }
    return -1;
  }
  function curveValueAtT(t) {
    if (!nodes.length) return 0;
    if (t <= nodes[0].t) return nodes[0].v;
    var last = nodes.length - 1;
    if (t >= nodes[last].t) return nodes[last].v;
    var seg = segmentIndexForT(t);
    if (seg < 0) return 0;
    return solveSegmentU(seg, t).v;
  }
  function validInsertTV(tv) {
    if (!tv || !tv.inside) return null;
    if (nodes.length >= MAX_NODES) return null;
    if (tv.t <= nodes[0].t + MIN_GAP || tv.t >= nodes[nodes.length - 1].t - MIN_GAP) return null;
    var seg = segmentIndexForT(tv.t);
    if (seg < 0) return null;
    var A = nodes[seg], B = nodes[seg + 1];
    if (tv.t - A.t < MIN_GAP || B.t - tv.t < MIN_GAP) return null;
    return { seg: seg, t: tv.t, v: curveValueAtT(tv.t) };
  }
  function ghostForClient(e) {
    if (!isAddMod(e)) return null;
    return validInsertTV(clientToTV(e));
  }

  /* ---------------- Curve mutation ---------------- */
  function addPointAtTV(tv, fromMenu) {
    if (!tv || !tv.inside) return false;
    if (nodes.length >= MAX_NODES) { showToast("Maximum 12 nodes"); return false; }
    var seg = segmentIndexForT(tv.t);
    if (seg < 0) return false;
    var A = nodes[seg], B = nodes[seg + 1];
    var tTarget = tv.t;
    if (tTarget - A.t < MIN_GAP || B.t - tTarget < MIN_GAP) {
      if (fromMenu) showToast("Too close to an existing point");
      return false;
    }
    if (tTarget <= nodes[0].t + 1e-5 || tTarget >= nodes[nodes.length - 1].t - 1e-5) return false;
    var sol = solveSegmentU(seg, tTarget);
    var u = sol.u;
    var c = sol.c;
    var P0 = [c.t[0], c.v[0]], P1 = [c.t[1], c.v[1]], P2 = [c.t[2], c.v[2]], P3 = [c.t[3], c.v[3]];
    function lerp(a, b, f) { return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; }
    var Q0 = lerp(P0, P1, u), Q1 = lerp(P1, P2, u), Q2 = lerp(P2, P3, u);
    var R0 = lerp(Q0, Q1, u), R1 = lerp(Q1, Q2, u);
    var S = lerp(R0, R1, u);
    var newNode = {
      t: S[0], v: S[1],
      hi: [S[0] - R0[0], S[1] - R0[1]],
      ho: [R1[0] - S[0], R1[1] - S[1]]
    };
    A.ho = [Q0[0] - P0[0], Q0[1] - P0[1]];
    B.hi = [P3[0] - Q2[0], P3[1] - Q2[1]];
    nodes.splice(seg + 1, 0, newNode);
    selectedIndex = seg + 1;
    ghost = null;
    guide = null;
    clampAllHandles(nodes);
    fitViewToCurve();
    render();
    pushHistory();
    maybeAutoApply();
    return true;
  }
  function deleteNode(idx) {
    if (!nodes || idx <= 0 || idx >= nodes.length - 1) return false;
    var left = nodes[idx - 1], right = nodes[idx + 1], mid = nodes[idx];
    var span = right.t - left.t;
    var ratioL = span / Math.max(1e-5, mid.t - left.t);
    var ratioR = span / Math.max(1e-5, right.t - mid.t);
    left.ho = [left.ho[0] * ratioL, left.ho[1] * ratioL];
    right.hi = [right.hi[0] * ratioR, right.hi[1] * ratioR];
    nodes.splice(idx, 1);
    selectedIndex = null;
    ghost = null;
    guide = null;
    clampAllHandles(nodes);
    fitViewToCurve();
    render();
    pushHistory();
    maybeAutoApply();
    return true;
  }
  function pullOutCollapsed(idx) {
    var n = nodes.length, node = nodes[idx];
    if (!node) return false;
    var prevDt = idx > 0 ? node.t - nodes[idx - 1].t : 0;
    var nextDt = idx < n - 1 ? nodes[idx + 1].t - node.t : 0;
    var hiMissing = idx > 0 && isCollapsedVec(node.hi);
    var hoMissing = idx < n - 1 && isCollapsedVec(node.ho);
    if (!hiMissing && !hoMissing) return false;
    if (idx > 0 && idx < n - 1) {
      /* Internal node: even out both handles to default gap/3 lengths along
         the live handle's tangent (one collapsed) or the auto tangent (both collapsed). */
      var liveHi = !isCollapsedVec(node.hi), liveHo = !isCollapsedVec(node.ho);
      var slope = 0;
      if (liveHi || liveHo) {
        var existingVec = liveHi ? node.hi : node.ho;
        slope = existingVec[0] > 1e-6 ? existingVec[1] / existingVec[0] : nodeAutoSlope(idx);
      } else {
        slope = nodeAutoSlope(idx);
      }
      applyDefaultSmoothHandles(idx, slope);
    } else {
      /* Endpoint: single inner handle, pulled out to its default gap/3 length. */
      var eSlope = nodeAutoSlope(idx);
      if (hiMissing) node.hi = [prevDt / 3, eSlope * prevDt / 3];
      if (hoMissing) node.ho = [nextDt / 3, eSlope * nextDt / 3];
    }
    selectedIndex = idx;
    ghost = null;
    guide = null;
    clampAllHandles(nodes);
    fitViewToCurve();
    render();
    pushHistory();
    maybeAutoApply();
    return true;
  }
  /* Set a default smooth pair: common tangent slope, handle x lengths = 1/3 of
     the adjacent time gaps (evening out previously long/shifted handles). */
  function applyDefaultSmoothHandles(idx, slope) {
    var node = nodes[idx];
    var prevDt = node.t - nodes[idx - 1].t;
    var nextDt = nodes[idx + 1].t - node.t;
    var dxHi = Math.max(1e-5, prevDt / 3);
    var dxHo = Math.max(1e-5, nextDt / 3);
    if (!isFinite(slope)) slope = 0;
    var hiMin = (node.v - HANDLE_V_MAX) / dxHi;
    var hiMax = (node.v - HANDLE_V_MIN) / dxHi;
    var hoMin = (HANDLE_V_MIN - node.v) / dxHo;
    var hoMax = (HANDLE_V_MAX - node.v) / dxHo;
    var lo = Math.max(hiMin, hoMin);
    var high = Math.min(hiMax, hoMax);
    if (lo <= high) slope = clamp(slope, lo, high);
    node.hi = [dxHi, slope * dxHi];
    node.ho = [dxHo, slope * dxHo];
  }
  function nodeAutoSlope(idx) {
    var n = nodes.length, node = nodes[idx];
    var slope = 0;
    if (n === 2) {
      slope = (nodes[1].v - nodes[0].v) / Math.max(1e-6, nodes[1].t - nodes[0].t);
    } else if (idx > 0 && idx < n - 1) {
      var prevDt = node.t - nodes[idx - 1].t;
      var nextDt = nodes[idx + 1].t - node.t;
      var dp = (node.v - nodes[idx - 1].v) / Math.max(1e-6, prevDt);
      var dn = (nodes[idx + 1].v - node.v) / Math.max(1e-6, nextDt);
      if (dp * dn > 0) {
        var w1 = 2 * nextDt + prevDt;
        var w2 = nextDt + 2 * prevDt;
        slope = (w1 + w2) / (w1 / dp + w2 / dn);
      }
    }
    return slope;
  }
  /* Re-pair a broken internal node into a smooth node: align hi/ho along the
     bisector of their current directions, keep each handle's x influence and
     clamp the common slope to both handles' vertical limits. */
  function smoothNodeHandles(idx) {
    var n = nodes.length, node = nodes[idx];
    if (!node || idx <= 0 || idx >= n - 1) return false;
    if (isCollapsedVec(node.hi) || isCollapsedVec(node.ho)) return false;
    if (vectorsPaired(node.hi, node.ho)) return false;
    if (idx > 0 && idx < n - 1) {
      var lhi = vecLen(node.hi), lho = vecLen(node.ho);
      var d = [node.hi[0] / lhi + node.ho[0] / lho, node.hi[1] / lhi + node.ho[1] / lho];
      var dl = vecLen(d);
      var slope = (dl > 1e-6 && d[0] > 1e-6) ? d[1] / d[0] : nodeAutoSlope(idx);
      applyDefaultSmoothHandles(idx, slope);
    }
    selectedIndex = idx;
    ghost = null;
    guide = null;
    clampAllHandles(nodes);
    fitViewToCurve();
    render();
    pushHistory();
    maybeAutoApply();
    return true;
  }
  function repairNodeHandles(idx) {
    if (pullOutCollapsed(idx)) return true;
    return smoothNodeHandles(idx);
  }
  function resetCurve() {
    nodes = cloneNodes(simpleToNodes(EASE_IN_OUT_VALUES));
    selectedIndex = null;
    ghost = null;
    guide = null;
    clampAllHandles(nodes);
    fitViewToCurve();
    render();
    pushHistory();
    showToast("Curve reset to Ease In-Out");
    maybeAutoApply();
  }

  /* ---------------- History ---------------- */
  function pushHistory() {
    var key = nodesKey(nodes);
    if (historyIndex >= 0 && history[historyIndex] === key) return false;
    history = history.slice(0, historyIndex + 1);
    history.push(key);
    if (history.length > HISTORY_MAX) history.shift();
    historyIndex = history.length - 1;
    updateHistoryButtons();
    return true;
  }
  function restoreHistory(delta) {
    var next = historyIndex + delta;
    if (next < 0 || next >= history.length) return;
    historyIndex = next;
    nodes = JSON.parse(history[next]);
    selectedIndex = null;
    ghost = null;
    guide = null;
    clampAllHandles(nodes);
    fitViewToCurve();
    render();
    maybeAutoApply();
  }
  function updateHistoryButtons() {
    els.undo.disabled = historyIndex <= 0;
    els.redo.disabled = historyIndex >= history.length - 1;
  }

  /* ---------------- Thumbnails & library ---------------- */
  function simpleThumbSvg(values) {
    var x0 = 6, y0 = 33, x3 = 50, y3 = 7;
    function px(v) { return (x0 + v * (x3 - x0)).toFixed(2); }
    function py(v) { return (y0 - v * (y0 - y3)).toFixed(2); }
    var c1x = px(values[0]), c1y = py(values[1]);
    var c2x = px(values[2]), c2y = py(values[3]);
    var d = "M" + x0 + " " + y0 + " C" + c1x + " " + c1y + " " + c2x + " " + c2y + " " + x3 + " " + y3;
    function dot(x, y) { return '<circle class="thumb-dot" cx="' + x + '" cy="' + y + '" r="1.25"/>'; }
    return '<svg viewBox="0 0 56 40" aria-hidden="true"><path d="' + d + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' + dot(c1x, c1y) + dot(c2x, c2y) + "</svg>";
  }
  function multiThumbSvg(list) {
    if (!list || list.length < 2) return "";
    var minV = Infinity, maxV = -Infinity, i;
    for (i = 0; i < list.length; i++) {
      if (list[i].v < minV) minV = list[i].v;
      if (list[i].v > maxV) maxV = list[i].v;
    }
    var span = Math.max(0.2, maxV - minV);
    var pad = span * 0.16;
    minV -= pad; maxV += pad; span = maxV - minV;
    function px(t) { return 6 + t * 44; }
    function py(v) { return 34 - (v - minV) / span * 28; }
    var d = "", dots = "";
    for (i = 0; i < list.length - 1; i++) {
      var A = list[i], B = list[i + 1];
      var p0 = [px(A.t), py(A.v)];
      var c1 = [px(A.t + A.ho[0]), py(A.v + A.ho[1])];
      var c2 = [px(B.t - B.hi[0]), py(B.v - B.hi[1])];
      var p3 = [px(B.t), py(B.v)];
      d += (i === 0 ? "M" + p0[0].toFixed(2) + " " + p0[1].toFixed(2) : "") +
        " C" + c1[0].toFixed(2) + " " + c1[1].toFixed(2) + " " + c2[0].toFixed(2) + " " + c2[1].toFixed(2) + " " + p3[0].toFixed(2) + " " + p3[1].toFixed(2);
    }
    for (i = 0; i < list.length; i++) {
      var endNode = i === 0 || i === list.length - 1;
      dots += '<circle class="thumb-dot" cx="' + px(list[i].t).toFixed(2) + '" cy="' + py(list[i].v).toFixed(2) + '" r="' + (endNode ? 1.1 : 1.25) + '"/>';
    }
    return '<svg viewBox="0 0 56 40" aria-hidden="true"><path d="' + d + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>' + dots + "</svg>";
  }
  function thumbForNodes(list) {
    if (list.length === 2) return simpleThumbSvg(nodesToSimpleValues(list));
    return multiThumbSvg(list);
  }

  function modClickLabel() { return IS_MAC ? "⌥ + click" : "Ctrl + click"; }
  function modPullLabel() { return IS_MAC ? "⌘ + click" : "Alt + click"; }

  function createCurveButton(def, savedIndex) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "curvy-preset";
    var isSaved = savedIndex >= 0;
    var list = def.nodes;
    var name = isSaved ? ("Saved curve " + (savedIndex + 1)) : def.name;
    var tip;
    if (isSaved) {
      btn.setAttribute("data-saved", String(savedIndex));
      tip = "Apply saved curve " + (savedIndex + 1) + (list.length === 2 ? " · Simple" : " · Multi · " + (list.length - 2) + " keys");
    } else {
      btn.setAttribute("data-preset", def.key);
      tip = def.kind === "simple"
        ? "Select " + def.name + " curve · Simple"
        : "Apply " + def.name + " · inserts " + (list.length - 2) + " key" + (list.length - 2 === 1 ? "" : "s");
    }
    btn.setAttribute("aria-label", name);
    btn.setAttribute("data-tip", tip);
    btn.__nodesKey = nodesKey(list);
    btn.innerHTML = thumbForNodes(list);
    btn.addEventListener("click", function () {
      loadNodes(list);
    });
    if (isSaved) {
      btn.addEventListener("contextmenu", function (e) {
        e.preventDefault();
        e.stopPropagation();
        var idx = parseInt(btn.getAttribute("data-saved"), 10);
        openMenu([{ label: "Delete Saved Curve", key: "", action: function () { removeSaved(idx); } }], e.clientX, e.clientY, btn);
      });
      btn.addEventListener("keydown", function (e) {
        if (e.key === "Delete" || e.key === "Backspace") {
          e.preventDefault();
          removeSaved(parseInt(btn.getAttribute("data-saved"), 10));
        }
      });
    }
    return btn;
  }
  function renderDefaults() {
    if (els.defaultWrap) els.defaultWrap.innerHTML = "";
    if (els.multiWrap) els.multiWrap.innerHTML = "";
    DEFAULTS.forEach(function (def) {
      var wrap = def.kind === "simple" ? els.defaultWrap : (els.multiWrap || els.defaultWrap);
      if (wrap) wrap.appendChild(createCurveButton(def, -1));
    });
  }
  function renderSaved() {
    els.savedWrap.innerHTML = "";
    if (!saved.length) {
      var empty = document.createElement("div");
      empty.className = "curvy-empty";
      empty.textContent = "No saved curves — press ♥ to save";
      els.savedWrap.appendChild(empty);
      return;
    }
    saved.forEach(function (entry, i) {
      els.savedWrap.appendChild(createCurveButton({ nodes: entry.nodes }, i));
    });
  }
  function syncActive() {
    var key = nodesKey(nodes);
    var tiles = document.querySelectorAll(".curvy-preset[data-preset], .curvy-preset[data-saved]");
    for (var i = 0; i < tiles.length; i++) {
      tiles[i].classList.toggle("active", tiles[i].__nodesKey === key);
    }
  }
  function saveCurrent() {
    var key = nodesKey(nodes);
    if (findDefaultByNodes(key) || findSavedIndexByKey(key) >= 0) {
      showToast("Curve already in library");
      return;
    }
    if (saved.length >= MAX_SAVED) {
      showToast("Curve library full (" + MAX_SAVED + " max)");
      return;
    }
    saved.push({ nodes: normalizeNodes(nodes) });
    persistSaved();
    renderSaved();
    setTab(3);
    render();
    showToast("Curve saved to library");
  }
  function removeSaved(index) {
    if (index < 0 || index >= saved.length) return;
    closeMenu(false);
    saved.splice(index, 1);
    persistSaved();
    renderSaved();
    render();
    showToast("Saved curve removed");
  }
  function loadNodes(list, opts) {
    nodes = cloneNodes(list);
    selectedIndex = null;
    ghost = null;
    guide = null;
    clampAllHandles(nodes);
    fitViewToCurve();
    render();
    pushHistory();
    if (!(opts && opts.noAuto)) maybeAutoApply();
  }
  var curvyFlashTimer = 0;
  function flashCopiedEaseGraph() {
    if (!svg) return;
    svg.classList.remove("is-copied-load");
    void svg.getBoundingClientRect();
    svg.classList.add("is-copied-load");
    if (curvyFlashTimer) clearTimeout(curvyFlashTimer);
    curvyFlashTimer = setTimeout(function () {
      svg.classList.remove("is-copied-load");
      curvyFlashTimer = 0;
    }, 1250);
  }
  function setTab(tab) {
    activeTab = tab === 2 ? 2 : (tab === 3 ? 3 : 1);
    if (els.defaultWrap) els.defaultWrap.hidden = activeTab !== 1;
    if (els.multiWrap) els.multiWrap.hidden = activeTab !== 2;
    if (els.savedWrap) els.savedWrap.hidden = activeTab !== 3;
    if (els.tabDefault) {
      els.tabDefault.classList.toggle("active", activeTab === 1);
      els.tabDefault.setAttribute("aria-selected", activeTab === 1 ? "true" : "false");
    }
    if (els.tabMulti) {
      els.tabMulti.classList.toggle("active", activeTab === 2);
      els.tabMulti.setAttribute("aria-selected", activeTab === 2 ? "true" : "false");
    }
    if (els.tabSaved) {
      els.tabSaved.classList.toggle("active", activeTab === 3);
      els.tabSaved.setAttribute("aria-selected", activeTab === 3 ? "true" : "false");
    }
    closeMenu(false);
  }

  /* ---------------- Apply / auto-apply / busy & error handling ---------------- */
  function allSections() { return { incoming: true, middle: true, outgoing: true }; }
  function sectionsFromEvent(e) {
    if (!e || !(e.shiftKey || e.ctrlKey || e.metaKey || e.altKey)) return allSections();
    return {
      incoming: !!e.shiftKey,
      middle: !!(e.ctrlKey || e.metaKey),
      outgoing: !!e.altKey
    };
  }
  function simpleValuesForApply() {
    var vals = nodesToSimpleValues(nodes) || [0, 0, 1, 1];
    var lo = [0, -2, 0, -2], hi = [1, 3, 1, 3];
    var out = [];
    for (var i = 0; i < 4; i++) out.push(r4(clamp(Number(vals[i]) || 0, lo[i], hi[i])));
    return out;
  }
  function curvyFailureText(res) {
    if (res && res.alerts && res.alerts.length && res.alerts[0] && res.alerts[0].message) return res.alerts[0].message;
    if (res && res.error) return res.error;
    return "Curvy could not be applied.";
  }
  function showCurvyFailure(res) {
    var title = "CURVY", body = "", details = [];
    if (res && res.alerts && res.alerts.length) {
      res.alerts.forEach(function (a) {
        if (a && a.title) title = a.title;
        if (a && a.message) body += (body ? "\n\n" : "") + a.message;
        if (a && a.details) details.push(a.details);
      });
    }
    if (!body) body = (res && res.error) || "Curvy could not be applied.";
    if (!details.length && res && res.details) details.push(res.details);
    showMessage(title, body, details.join("\n\n"));
  }
  function setCurvyBusy(busy) {
    curvyApplying = !!busy;
    if (!els.applyBtn) return;
    els.applyBtn.disabled = !!busy;
    els.applyBtn.classList.toggle("is-busy", !!busy);
    els.applyBtn.setAttribute("aria-busy", busy ? "true" : "false");
  }
  function finishCurvyCall(res, isAuto) {
    var warnings = res && res.warnings && res.warnings.length ? res.warnings : null;
    if (!res) {
      if (isAuto) showToast("Curvy could not be applied.");
      else showCurvyFailure(null);
    } else if (res.ok === false) {
      if (isAuto) {
        if (!res.quiet) showToast(curvyFailureText(res));
      } else showCurvyFailure(res);
    } else if (res.summary) {
      showToast(res.summary);
      if (warnings && !isAuto) showMessage("CURVY", res.summary, warnings.join("\n\n"));
    } else if (warnings && !isAuto) {
      showMessage("CURVY", "Some properties were skipped.", warnings.join("\n\n"));
    }
    setCurvyBusy(false);
    if (pendingAutoPayload) {
      var next = pendingAutoPayload;
      pendingAutoPayload = null;
      requestCurvyApply(next.action, next.payload, true);
    }
  }
  function requestCurvyApply(action, payload, isAuto) {
    var b = bridge();
    if (!b) return;
    if (curvyApplying) {
      if (isAuto) pendingAutoPayload = { action: action, payload: payload };
      return;
    }
    setCurvyBusy(true);
    b.callHost(action, payload).then(function (res) {
      finishCurvyCall(res, isAuto);
    }).catch(function (err) {
      if (isAuto) {
        showToast(err && err.message ? err.message : String(err));
        setCurvyBusy(false);
        if (pendingAutoPayload) {
          var next = pendingAutoPayload;
          pendingAutoPayload = null;
          requestCurvyApply(next.action, next.payload, true);
        }
      } else {
        finishCurvyCall({ ok: false, error: err && err.message ? err.message : String(err), alerts: [] }, false);
      }
    });
  }
  function maybeAutoApply() {
    if (!autoApply) return;
    if (nodes.length === 2) requestCurvyApply("curvyApply", { curve: simpleValuesForApply(), sections: allSections() }, true);
    else requestCurvyApply("curvyApplyMulti", { nodes: normalizeNodes(nodes) }, true);
  }
  function runManualApply(sections) {
    if (nodes.length === 2) requestCurvyApply("curvyApply", { curve: simpleValuesForApply(), sections: sections || allSections() }, false);
    else requestCurvyApply("curvyApplyMulti", { nodes: normalizeNodes(nodes) }, false);
  }

  /* ---------------- Copy from selected keyframes (host curvyImport) ---------------- */
  function copyFromSelection() {
    if (curvyImporting) return;
    var b = bridge();
    if (!b) return;
    curvyImporting = true;
    if (els.copyBtn) {
      els.copyBtn.disabled = true;
      els.copyBtn.classList.add("is-busy");
      els.copyBtn.setAttribute("aria-busy", "true");
    }
    function doneCopy() {
      curvyImporting = false;
      if (els.copyBtn) {
        els.copyBtn.disabled = false;
        els.copyBtn.classList.remove("is-busy");
        els.copyBtn.setAttribute("aria-busy", "false");
      }
    }
    b.callHost("curvyImport", {}).then(function (res) {
      doneCopy();
      if (!res) { showCurvyFailure(null); return; }
      if (res.ok === false) { showCurvyFailure(res); return; }
      var list = res.nodes || (res.curve && res.curve.nodes);
      var clean = sanitizeNodes(list);
      if (!clean) {
        showCurvyFailure({ ok: false, error: "The copied curve could not be loaded.", details: "Select two or more keyframes on one property and try again.", alerts: [] });
        return;
      }
      var summary = res.summary || ("Loaded easing from " + (res.source || "selection") + " · " + (res.keyCount || clean.length) + " keys");
      loadNodes(clean, { noAuto: true });
      showToast(summary);
      if (res.warnings && res.warnings.length) showMessage("CURVY", summary, res.warnings.join("\n\n"));
    }).catch(function (err) {
      doneCopy();
      showCurvyFailure({ ok: false, error: err && err.message ? err.message : String(err), alerts: [] });
    });
  }

  /* Bridge used by the Copy Ease tile: load a converted clipboard curve into
     the graph without auto-applying. The existing toast announces the load and
     the graph border pulses briefly; no persistent overlay sits over the plot. */
  function loadCopiedEaseFromClipboard(res) {
    var list = res && (res.nodes || (res.curve && res.curve.nodes));
    var clean = sanitizeNodes(list);
    if (!clean) return false;
    loadNodes(clean, { noAuto: true });
    flashCopiedEaseGraph();
    return true;
  }
  window.CF_CURVY = window.CF_CURVY || {};
  window.CF_CURVY.loadCopiedEase = loadCopiedEaseFromClipboard;

  /* ---------------- Curve animation preview (eye button) ---------------- */
  var PREVIEW_MOTION_MS = 1000;
  var PREVIEW_DWELL_MS = 120;
  var PREVIEW_CYCLE_MS = 1220;
  function setSvgHidden(el, hide) {
    if (!el) return;
    if (hide) el.setAttribute("hidden", "");
    else el.removeAttribute("hidden");
  }
  function curveValueRange() {
    var min = 0, max = 1, i;
    for (i = 0; i <= 180; i++) {
      var v = curveValueAtT(i / 180);
      if (v < min) min = v;
      if (v > max) max = v;
    }
    return { min: min, max: max };
  }
  function pendulumPoint(v) {
    var deg = PREVIEW_SWING_BASE + v * PREVIEW_SWING_AMP;
    var rad = deg * Math.PI / 180;
    return [
      PREVIEW_PIVOT_X + PREVIEW_ROD * Math.sin(rad),
      PREVIEW_PIVOT_Y + PREVIEW_ROD * Math.cos(rad)
    ];
  }
  function previewScaleRadius(v, baseR) {
    /* Scale animation 25% → 100% driven by the curve (overshoot grows past 100%). */
    var r = baseR * (0.25 + v * 0.75);
    return clamp(r, 0, 122);
  }
  function buildPreviewScene() {
    if (!els.preview) return;
    var range = curveValueRange();
    var mode = previewMode;
    var posFor;
    var html = "";
    if (mode === "pendulum") {
      posFor = pendulumPoint;
    } else if (mode === "scale") {
      posFor = null;
    } else {
      var xMin = 46, xMax = 474, yTrack = 130;
      var span = Math.max(1e-6, range.max - range.min);
      var glideXFor = function (v) { return xMin + (v - range.min) / span * (xMax - xMin); };
      posFor = function (v) { return [glideXFor(v), yTrack]; };
    }
    previewScene = { mode: mode, min: range.min, max: range.max, posFor: posFor, reverse: false };
    els.preview.classList.remove("is-reverse");
    if (mode === "pendulum") {
      var totalDeg = (range.max - range.min) * PREVIEW_SWING_AMP;
      if (totalDeg > 0.5 && totalDeg <= 359.5) {
        var arcD = "";
        for (var a = 0; a <= 72; a++) {
          var av = range.min + (range.max - range.min) * a / 72;
          var ap = posFor(av);
          arcD += (a === 0 ? "M" : "L") + ap[0].toFixed(2) + " " + ap[1].toFixed(2) + " ";
        }
        html += '<path class="curvy-preview-arc" d="' + arcD.replace(/\s+$/, "") + '"/>';
      }
      for (var d = 0; d <= 16; d++) {
        var dv = curveValueAtT(d / 16);
        var dp = posFor(dv);
        html += '<circle class="curvy-preview-dot" cx="' + dp[0].toFixed(2) + '" cy="' + dp[1].toFixed(2) + '" r="2.4"/>';
      }
      var p0 = posFor(0), p1 = posFor(1), sp = posFor(curveValueAtT(0));
      html += '<text class="curvy-preview-label" x="' + p0[0].toFixed(1) + '" y="208" text-anchor="middle">0</text>';
      html += '<text class="curvy-preview-label" x="' + p1[0].toFixed(1) + '" y="208" text-anchor="middle">10</text>';
      html += '<line id="curvyPreviewRod" class="curvy-preview-rod" x1="' + PREVIEW_PIVOT_X + '" y1="' + PREVIEW_PIVOT_Y + '" x2="' + sp[0].toFixed(2) + '" y2="' + sp[1].toFixed(2) + '"/>';
      html += '<circle class="curvy-preview-pivot" cx="' + PREVIEW_PIVOT_X + '" cy="' + PREVIEW_PIVOT_Y + '" r="4.5"/>';
      html += '<g id="curvyPreviewGhosts"></g><circle id="curvyPreviewBall" class="curvy-preview-ball" cx="' + sp[0].toFixed(2) + '" cy="' + sp[1].toFixed(2) + '" r="11"/>';
    } else if (mode === "scale") {
      var scx = 260, scy = 130, baseR = 60;
      previewScene.cx = scx;
      previewScene.cy = scy;
      previewScene.baseR = baseR;
      var sr0 = previewScaleRadius(curveValueAtT(0), baseR);
      html += '<circle id="curvyPreviewBall" class="curvy-preview-ball" cx="' + scx + '" cy="' + scy + '" r="' + sr0.toFixed(2) + '"/>';
      html += '<circle class="curvy-preview-ring" cx="' + scx + '" cy="' + scy + '" r="' + baseR + '" fill="none"/>';
      html += '<text class="curvy-preview-label" x="' + scx + '" y="' + (scy - baseR - 9) + '" text-anchor="middle">100%</text>';
    } else {
      var y = 130;
      var xs = posFor(0)[0], xt = posFor(1)[0];
      html += '<rect class="curvy-preview-track" x="28" y="' + (y - 20) + '" width="464" height="40" rx="20"/>';
      /* Even-time spacing dots show the easing distribution along the track. */
      for (var d2 = 0; d2 <= 16; d2++) {
        var dv2 = curveValueAtT(d2 / 16);
        var dx = posFor(dv2)[0];
        html += '<circle class="curvy-preview-dot" cx="' + dx.toFixed(2) + '" cy="' + y + '" r="2.4"/>';
      }
      html += '<line class="curvy-preview-tick" x1="' + xs.toFixed(1) + '" y1="' + (y - 26) + '" x2="' + xs.toFixed(1) + '" y2="' + (y + 26) + '"/>';
      html += '<line class="curvy-preview-tick" x1="' + xt.toFixed(1) + '" y1="' + (y - 26) + '" x2="' + xt.toFixed(1) + '" y2="' + (y + 26) + '"/>';
      html += '<text class="curvy-preview-label" x="' + xs.toFixed(1) + '" y="' + (y + 42) + '" text-anchor="middle">0</text>';
      html += '<text class="curvy-preview-label" x="' + xt.toFixed(1) + '" y="' + (y + 42) + '" text-anchor="middle">10</text>';
      html += '<g id="curvyPreviewGhosts"></g><circle id="curvyPreviewBall" class="curvy-preview-ball" cx="' + xs.toFixed(1) + '" cy="' + y + '" r="11"/>';
    }
    els.preview.innerHTML = html;
    previewScene.ballEl = document.getElementById("curvyPreviewBall");
    previewScene.ghostsEl = document.getElementById("curvyPreviewGhosts");
    previewScene.rodEl = document.getElementById("curvyPreviewRod");
    if (mode === "scale") {
      previewScene.ballX = previewScene.cx;
      previewScene.ballY = previewScene.cy;
      previewScene.ballR = previewScaleRadius(curveValueAtT(0), previewScene.baseR);
    } else {
      var startPos = posFor(curveValueAtT(0));
      previewScene.ballX = startPos[0];
      previewScene.ballY = startPos[1];
      previewScene.ballR = 11;
    }
    els.preview.setAttribute("aria-label", mode === "pendulum"
      ? "Curve animation preview: pendulum swing. Click to switch to scale preview."
      : mode === "scale"
        ? "Curve animation preview: ball scaling up from the center. Click to switch to ball glide."
        : "Curve animation preview: ball glide. Click to switch to pendulum swing.");
    previewCycleStart = 0;
  }
  function drawPreviewFrame(t, reverse) {
    if (!previewScene || !els.preview) return;
    reverse = !!reverse;
    if (previewScene.mode === "scale") {
      var sv = curveValueAtT(t);
      var sr = previewScaleRadius(sv, previewScene.baseR);
      if (previewScene.ballEl) previewScene.ballEl.setAttribute("r", sr.toFixed(2));
      if (previewScene.ghostsEl) previewScene.ghostsEl.innerHTML = "";
      previewScene.ballX = previewScene.cx;
      previewScene.ballY = previewScene.cy;
      previewScene.ballR = sr;
      previewScene.reverse = false;
      els.preview.classList.remove("is-reverse");
      return;
    }
    var posFor = previewScene.posFor;
    /* Reverse swing mirrors the same easing shape (1 − v(t)) — preview only. */
    var v = reverse ? 1 - curveValueAtT(t) : curveValueAtT(t);
    var p = posFor(v);
    var cx = p[0], cy = p[1];
    if (previewScene.ballEl) {
      previewScene.ballEl.setAttribute("cx", cx.toFixed(2));
      previewScene.ballEl.setAttribute("cy", cy.toFixed(2));
    }
    if (previewScene.rodEl) {
      previewScene.rodEl.setAttribute("x2", cx.toFixed(2));
      previewScene.rodEl.setAttribute("y2", cy.toFixed(2));
    }
    var ghosts = "";
    /* Light onion skin: just 3 same-size ghosts close behind the ball (opacity only). */
    for (var k = 1; k <= 3; k++) {
      var gt = t - k * 0.014;
      if (gt < 0) continue;
      var gv = reverse ? 1 - curveValueAtT(gt) : curveValueAtT(gt);
      var gp = posFor(gv);
      var op = (0.18 / k).toFixed(3);
      ghosts += '<circle class="curvy-preview-ghost" cx="' + gp[0].toFixed(2) + '" cy="' + gp[1].toFixed(2) + '" r="11" opacity="' + op + '"/>';
    }
    if (previewScene.ghostsEl) previewScene.ghostsEl.innerHTML = ghosts;
    previewScene.ballX = cx;
    previewScene.ballY = cy;
    previewScene.ballR = 11;
    previewScene.reverse = reverse;
    els.preview.classList.toggle("is-reverse", reverse);
  }
  function previewLoop(now) {
    if (!previewActive) { previewRaf = 0; return; }
    if (!previewCycleStart) previewCycleStart = now;
    var elapsed = now - previewCycleStart;
    var t, reverse = false;
    if (previewMode === "pendulum") {
      /* Pendulum ping-pong: forward → dwell → reverse (muted) → dwell → loop. */
      var cycle = (PREVIEW_MOTION_MS + PREVIEW_DWELL_MS) * 2;
      var phase = elapsed % cycle;
      if (phase < PREVIEW_MOTION_MS) {
        t = phase / PREVIEW_MOTION_MS;
      } else if (phase < PREVIEW_MOTION_MS + PREVIEW_DWELL_MS) {
        t = 1;
      } else if (phase < PREVIEW_MOTION_MS * 2 + PREVIEW_DWELL_MS) {
        t = (phase - PREVIEW_MOTION_MS - PREVIEW_DWELL_MS) / PREVIEW_MOTION_MS;
        reverse = true;
      } else {
        t = 1;
        reverse = true;
      }
    } else {
      var phase2 = elapsed % PREVIEW_CYCLE_MS;
      t = clamp(phase2 / PREVIEW_MOTION_MS, 0, 1);
    }
    drawPreviewFrame(t, reverse);
    previewRaf = requestAnimationFrame(previewLoop);
  }
  function startPreviewLoop() {
    stopPreviewLoop();
    previewCycleStart = 0;
    previewRaf = requestAnimationFrame(previewLoop);
  }
  function stopPreviewLoop() {
    if (previewRaf) cancelAnimationFrame(previewRaf);
    previewRaf = 0;
    previewCycleStart = 0;
  }
  function setPreviewActive(on) {
    on = !!on;
    if (on === previewActive) return;
    if (on && drag) onDragEnd();
    previewActive = on;
    if (!els.previewBtn || !els.preview) return;
    els.previewBtn.classList.toggle("active", on);
    els.previewBtn.setAttribute("aria-pressed", on ? "true" : "false");
    var label = on ? "Show curve graph" : "Preview curve animation";
    var tip = on ? "Show curve graph" : "Preview curve animation · hold for quick peek";
    els.previewBtn.setAttribute("aria-label", label);
    els.previewBtn.setAttribute("data-tip", tip);
    if (on) {
      selectedIndex = null;
      ghost = null;
      guide = null;
      closeMenu(false);
      setSvgHidden(svg, true);
      setSvgHidden(els.preview, false);
      buildPreviewScene();
      startPreviewLoop();
    } else {
      stopPreviewLoop();
      setSvgHidden(els.preview, true);
      setSvgHidden(svg, false);
      previewScene = null;
      render();
    }
  }

  function updateApplyUi() {
    var simple = nodes.length === 2;
    var tip = simple
      ? "Apply curve · Shift: incoming · Ctrl/Cmd: middle · Alt: outgoing"
      : "Apply multi-keyframe curve · replaces keys between anchors";
    els.applyBtn.setAttribute("data-tip", tip);
    els.applyBtn.setAttribute("aria-label", simple ? "Apply curve" : "Apply multi-keyframe curve");
  }

  /* ---------------- Menu ---------------- */
  function closeMenu(restoreFocus) {
    if (!els.menu || els.menu.hidden) return;
    els.menu.hidden = true;
    els.menu.innerHTML = "";
    menuOpen = false;
    document.removeEventListener("mousedown", onDocPointerDown, true);
    document.removeEventListener("keydown", onMenuKey, true);
    window.removeEventListener("blur", onWindowCloseMenu);
    window.removeEventListener("resize", onWindowCloseMenu);
    var opener = menuOpener;
    menuOpener = null;
    if (restoreFocus && opener && opener.focus) {
      try { opener.focus({ preventScroll: true }); } catch (e) { try { opener.focus(); } catch (e2) {} }
    }
  }
  function onDocPointerDown(e) {
    if (els.menu && !els.menu.contains(e.target)) closeMenu(false);
  }
  function onWindowCloseMenu() { closeMenu(false); }
  function onMenuKey(e) {
    if (!menuOpen) return;
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      closeMenu(true);
      return;
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      var items = Array.prototype.slice.call(els.menu.querySelectorAll(".curvy-menu-item"));
      if (!items.length) return;
      var idx = items.indexOf(document.activeElement);
      var next = e.key === "ArrowDown" ? (idx + 1) % items.length : (idx - 1 + items.length) % items.length;
      items[next].focus();
      return;
    }
    if (e.key === "Tab") closeMenu(false);
  }
  function openMenu(items, x, y, opener) {
    if (!els.menu) return;
    closeMenu(false);
    els.menu.innerHTML = "";
    items.forEach(function (item) {
      if (item.sep) {
        var sep = document.createElement("div");
        sep.className = "curvy-menu-sep";
        els.menu.appendChild(sep);
        return;
      }
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "curvy-menu-item";
      btn.setAttribute("role", "menuitem");
      var label = document.createElement("span");
      label.textContent = item.label;
      btn.appendChild(label);
      if (item.key) {
        var keyEl = document.createElement("span");
        keyEl.className = "curvy-menu-key";
        keyEl.textContent = item.key;
        btn.appendChild(keyEl);
      }
      btn.addEventListener("click", function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        closeMenu(true);
        item.action();
      });
      btn.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          ev.stopPropagation();
          closeMenu(true);
          item.action();
        }
      });
      els.menu.appendChild(btn);
    });
    els.menu.hidden = false;
    menuOpener = opener || null;
    var w = els.menu.offsetWidth, h = els.menu.offsetHeight;
    var left = Math.max(8, Math.min(x, (window.innerWidth || 800) - w - 8));
    var top = Math.max(8, Math.min(y, (window.innerHeight || 600) - h - 8));
    els.menu.style.left = left + "px";
    els.menu.style.top = top + "px";
    menuOpen = true;
    document.addEventListener("mousedown", onDocPointerDown, true);
    document.addEventListener("keydown", onMenuKey, true);
    window.addEventListener("blur", onWindowCloseMenu);
    window.addEventListener("resize", onWindowCloseMenu);
    var first = els.menu.querySelector(".curvy-menu-item");
    if (first) {
      try { first.focus({ preventScroll: true }); } catch (e1) { try { first.focus(); } catch (e2) {} }
    }
  }

  /* ---------------- Graph SVG rendering ---------------- */
  function baseSvgMarkup() {
    return '<g id="uniGrid"></g><g id="uniGuides"></g><g id="uniCurveLayer"></g>' +
      '<circle id="uniGhost" class="curvy-uni-ghost" r="4.5" style="display:none"/>';
  }
  function initSvg() {
    svg.innerHTML = baseSvgMarkup();
    gridEl = document.getElementById("uniGrid");
    guidesEl = document.getElementById("uniGuides");
    curveLayerEl = document.getElementById("uniCurveLayer");
    ghostEl = document.getElementById("uniGhost");
  }
  function updateGrid() {
    if (!gridEl) return;
    /* The bordered box is the 0…1 range with a regular 4 × 4 grid inside.
       It scales with the auto-fit view, so anything outside the border is overshoot. */
    var yTop = project(0, 1)[1];
    var yBottom = project(0, 0)[1];
    var html = "", i;
    for (i = 1; i < GRID_COLS; i++) {
      var x = (LEFT + (RIGHT - LEFT) * i / GRID_COLS).toFixed(2);
      html += '<line class="curvy-grid-line" x1="' + x + '" y1="' + yTop.toFixed(2) + '" x2="' + x + '" y2="' + yBottom.toFixed(2) + '"/>';
    }
    for (i = 1; i < GRID_ROWS; i++) {
      var v = i / GRID_ROWS;
      var y = project(0, v)[1];
      html += '<line class="curvy-grid-line" x1="' + LEFT + '" y1="' + y.toFixed(2) + '" x2="' + RIGHT + '" y2="' + y.toFixed(2) + '"/>';
    }
    html += '<rect class="curvy-grid-border" x="' + LEFT + '" y="' + yTop.toFixed(2) + '" width="' + (RIGHT - LEFT) + '" height="' + (yBottom - yTop).toFixed(2) + '" fill="none"/>';
    gridEl.innerHTML = html;
  }
  function updateGuides() {
    if (!guidesEl) return;
    if (!guide) { guidesEl.innerHTML = ""; return; }
    if (guide.axis === "h") {
      var y = project(0, guide.v)[1];
      guidesEl.innerHTML = '<line class="curvy-uni-guide" x1="' + LEFT + '" y1="' + y.toFixed(2) + '" x2="' + RIGHT + '" y2="' + y.toFixed(2) + '"/>';
    } else {
      var x = project(guide.t, 0)[0];
      guidesEl.innerHTML = '<line class="curvy-uni-guide" x1="' + x.toFixed(2) + '" y1="' + TOP + '" x2="' + x.toFixed(2) + '" y2="' + BOTTOM + '"/>';
    }
  }
  function vecForHandle(node, side) { return side === "out" ? node.ho : node.hi; }
  function handleVisible(i, side) {
    var isSimple = nodes.length === 2;
    var node = nodes[i];
    if (side === "out" && i >= nodes.length - 1) return false;
    if (side === "in" && i <= 0) return false;
    if (isSimple) return true;
    if (selectedIndex !== i) return false;
    return !isCollapsedVec(vecForHandle(node, side));
  }
  function updateCurveLayer() {
    if (!curveLayerEl) return;
    var html = "";
    var d = "", segHits = "", nodeHits = "", nodeDots = "", handles = "";
    var i;
    for (i = 0; i < nodes.length - 1; i++) {
      var A = nodes[i], B = nodes[i + 1];
      var p0 = project(A.t, A.v);
      var c1 = project(A.t + A.ho[0], A.v + A.ho[1]);
      var c2 = project(B.t - B.hi[0], B.v - B.hi[1]);
      var p3 = project(B.t, B.v);
      var cmd = "C" + c1[0].toFixed(2) + " " + c1[1].toFixed(2) + " " +
        c2[0].toFixed(2) + " " + c2[1].toFixed(2) + " " + p3[0].toFixed(2) + " " + p3[1].toFixed(2);
      d += (i === 0 ? "M" + p0[0].toFixed(2) + " " + p0[1].toFixed(2) + " " : " ") + cmd;
      segHits += '<path class="curvy-mp-seg-hit" data-uni-seg="' + i + '" d="M' + p0[0].toFixed(2) + " " + p0[1].toFixed(2) + " " + cmd + '"/>';
    }
    for (i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      var np = project(n.t, n.v);
      var isEnd = i === 0 || i === nodes.length - 1;
      var isSel = selectedIndex === i;
      var nx = np[0].toFixed(2), ny = np[1].toFixed(2);
      nodeHits += '<circle class="curvy-mp-node-hit' + (isEnd ? " is-end" : "") + '" data-uni-node="' + i + '" cx="' + nx + '" cy="' + ny + '" r="12"/>';
      if (isSel) {
        nodeDots += '<circle class="curvy-mp-selected-ring" cx="' + nx + '" cy="' + ny + '" r="8.5"/>';
      }
      nodeDots += '<circle class="curvy-mp-node' + (isEnd ? " is-end" : "") + (isSel ? " is-selected" : "") + '" cx="' + nx + '" cy="' + ny + '" r="' + (isEnd ? 3.6 : 4.2) + '"/>';
    }
    for (i = 0; i < nodes.length; i++) {
      var nd = nodes[i];
      var sides = ["in", "out"];
      for (var s = 0; s < sides.length; s++) {
        var side = sides[s];
        if (!handleVisible(i, side)) continue;
        var npos = project(nd.t, nd.v);
        var vec = side === "out" ? nd.ho : nd.hi;
        var tip = side === "out"
          ? project(nd.t + vec[0], nd.v + vec[1])
          : project(nd.t - vec[0], nd.v - vec[1]);
        var tx = tip[0].toFixed(2), ty = tip[1].toFixed(2);
        var nx2 = npos[0].toFixed(2), ny2 = npos[1].toFixed(2);
        var collapsed = isCollapsedVec(vec);
        handles += '<line class="curvy-mp-handle-arm" x1="' + nx2 + '" y1="' + ny2 + '" x2="' + tx + '" y2="' + ty + '"/>';
        handles += '<circle class="curvy-mp-handle-hit' + (collapsed ? " is-collapsed" : "") + '" data-uni-handle="' + side + '" data-uni-handle-node="' + i + '" cx="' + tx + '" cy="' + ty + '" r="11"/>';
        handles += '<circle class="curvy-mp-handle-dot" cx="' + tx + '" cy="' + ty + '" r="4"/>';
      }
    }
    html = '<path class="curvy-curve" pathLength="1" d="' + d + '"/>' + segHits + nodeHits + nodeDots + handles;
    curveLayerEl.innerHTML = html;
  }
  function updateGhost() {
    if (!ghostEl) return;
    if (!ghost || drag) {
      ghostEl.style.display = "none";
      return;
    }
    var p = project(ghost.t, ghost.v);
    ghostEl.setAttribute("cx", p[0].toFixed(2));
    ghostEl.setAttribute("cy", p[1].toFixed(2));
    ghostEl.style.display = "";
  }
  function matchedCurveName() {
    var key = nodesKey(nodes);
    var def = findDefaultByNodes(key);
    if (def) return def.name;
    var si = findSavedIndexByKey(key);
    if (si >= 0) return "Saved curve " + (si + 1);
    return null;
  }
  function render() {
    updateGrid();
    updateGuides();
    updateCurveLayer();
    updateApplyUi();
    updateHistoryButtons();
    syncActive();
    updateGhost();
    if (previewActive) {
      buildPreviewScene();
      if (!previewRaf) startPreviewLoop();
    }
  }

  /* ---------------- Drag interactions ---------------- */
  function isAddMod(e) { return IS_MAC ? !!e.altKey : !!e.ctrlKey; }
  function isPullMod(e) { return IS_MAC ? !!e.metaKey : !!e.altKey; }
  function closeMenuQuiet() { closeMenu(false); }

  function startNodeDrag(idx, e) {
    var node = nodes[idx];
    if (!node) return;
    if (idx <= 0 || idx >= nodes.length - 1) {
      selectedIndex = idx;
      render();
      return;
    }
    e.preventDefault();
    closeMenuQuiet();
    selectedIndex = idx;
    ghost = null;
    guide = null;
    drag = {
      kind: "node",
      nodeIndex: idx,
      startX: e.clientX,
      startY: e.clientY,
      t0: node.t,
      v0: node.v,
      span0: viewSpanVal,
      startSnap: nodesKey(nodes),
      moved: false
    };
    render();
    document.addEventListener("mousemove", onDragMove, true);
    document.addEventListener("mouseup", onDragEnd, true);
  }
  function startHandleDrag(idx, side, e) {
    var node = nodes[idx];
    if (!node) return;
    var vec0 = vecForHandle(node, side).slice(0);
    var pairExists = side === "out" ? idx > 0 : idx < nodes.length - 1;
    var pairSide = side === "out" ? "in" : "out";
    var pairVec0 = pairExists ? vecForHandle(node, pairSide).slice(0) : null;
    var pairCollapsed = !pairExists || isCollapsedVec(pairVec0) || isCollapsedVec(vec0);
    var pairSmooth = pairExists && vectorsPaired(vec0, pairVec0);
    var pairRatio = (pairSmooth) ? vecLen(pairVec0) / vecLen(vec0) : 0;
    var tipT0 = side === "out" ? node.t + vec0[0] : node.t - vec0[0];
    var tipV0 = side === "out" ? node.v + vec0[1] : node.v - vec0[1];
    e.preventDefault();
    closeMenuQuiet();
    selectedIndex = idx;
    ghost = null;
    guide = null;
    drag = {
      kind: "handle",
      nodeIndex: idx,
      side: side,
      pairExists: pairExists,
      pairSide: pairSide,
      pairCollapsed: pairCollapsed,
      pairSmooth: pairSmooth,
      pairRatio: pairRatio,
      startX: e.clientX,
      startY: e.clientY,
      t0: node.t,
      v0: node.v,
      tipT0: tipT0,
      tipV0: tipV0,
      vec0: vec0,
      pairVec0: pairVec0,
      span0: viewSpanVal,
      startSnap: nodesKey(nodes),
      moved: false
    };
    render();
    document.addEventListener("mousemove", onDragMove, true);
    document.addEventListener("mouseup", onDragEnd, true);
  }
  function onDragMove(e) {
    if (!drag) return;
    e.preventDefault();
    var dxPx = e.clientX - drag.startX;
    var dyPx = e.clientY - drag.startY;
    if (Math.abs(dxPx) < 1e-6 && Math.abs(dyPx) < 1e-6) {
      return;
    }
    drag.moved = true;
    var size = visualSize(svg);
    var dxUnits = dxPx * (VIEW_W / Math.max(1, size.w));
    var dyUnits = dyPx * (VIEW_H / Math.max(1, size.h));
    var dt = dxUnits / (RIGHT - LEFT);
    /* Freeze vertical sensitivity at drag start so auto-scaling never accelerates the drag. */
    var dragSpan = drag.span0 || viewSpanVal;
    var dv = -dyUnits * dragSpan / (BOTTOM - TOP);
    var shift = !!e.shiftKey;
    var axis = null;
    if (shift) axis = Math.abs(dxPx) >= Math.abs(dyPx) ? "h" : "v";
    if (axis === "h") dv = 0;
    if (axis === "v") dt = 0;
    var idx = drag.nodeIndex;
    var node = nodes[idx];
    if (drag.kind === "node") {
      var prevT = nodes[idx - 1].t + MIN_GAP;
      var nextT = nodes[idx + 1].t - MIN_GAP;
      node.t = clamp(drag.t0 + dt, prevT, nextT);
      node.v = clamp(drag.v0 + dv, VALUE_MIN, VALUE_MAX);
      clampAllHandles(nodes);
      fitViewToCurve();
      guide = shift ? { axis: axis === "h" ? "h" : "v", t: drag.t0, v: drag.v0 } : null;
    } else if (drag.kind === "handle") {
      var side = drag.side;
      var tipT = drag.tipT0 + dt;
      var tipV = drag.tipV0 + dv;
      var rawDx = side === "out" ? tipT - node.t : node.t - tipT;
      var rawDy = side === "out" ? tipV - node.v : node.v - tipV;
      var gap = side === "out" ? (nodes[idx + 1].t - node.t) : (node.t - nodes[idx - 1].t);
      var pixelDist = Math.sqrt(
        Math.pow((tipT - node.t) * (RIGHT - LEFT), 2) +
        Math.pow((tipV - node.v) * (BOTTOM - TOP) / viewSpanVal, 2)
      );
      var collapse = rawDx <= 0.002 || pixelDist < 8;
      var newVec;
      if (collapse) {
        newVec = [0, 0];
      } else {
        var dxc = clamp(rawDx, 0, gap * HANDLE_X);
        var dyc;
        if (side === "out") {
          var outTip = clamp(node.v + rawDy, HANDLE_V_MIN, HANDLE_V_MAX);
          dyc = outTip - node.v;
        } else {
          var inTip = clamp(node.v - rawDy, HANDLE_V_MIN, HANDLE_V_MAX);
          dyc = node.v - inTip;
        }
        newVec = [dxc, dyc];
      }
      if (newVec[0] === 0 && nearZero(newVec[1])) newVec = [0, 0];
      if (side === "out") node.ho = [newVec[0], newVec[1]];
      else node.hi = [newVec[0], newVec[1]];
      var independent = isPullMod(e);
      /* Only collinear (smooth) handle pairs move together. Once a pair is
         broken into a corner, or for sharp corner presets, normal dragging
         keeps the other handle fixed until the handles are made collinear again. */
      if (!independent && drag.pairExists && drag.pairSmooth) {
        if (isCollapsedVec(newVec) || drag.pairCollapsed) {
          if (drag.pairSide === "out") node.ho = [0, 0];
          else node.hi = [0, 0];
        } else {
          var paired = [newVec[0] * drag.pairRatio, newVec[1] * drag.pairRatio];
          if (drag.pairSide === "out") node.ho = paired;
          else node.hi = paired;
        }
      }
      clampAllHandles(nodes);
      fitViewToCurve();
      guide = shift
        ? (axis === "h" ? { axis: "h", t: drag.tipT0, v: drag.tipV0 } : { axis: "v", t: drag.tipT0, v: drag.tipV0 })
        : null;
    }
    render();
  }
  function onDragEnd() {
    if (!drag) return;
    var d = drag;
    drag = null;
    guide = null;
    document.removeEventListener("mousemove", onDragMove, true);
    document.removeEventListener("mouseup", onDragEnd, true);
    clampAllHandles(nodes);
    fitViewToCurve();
    render();
    if (nodesKey(nodes) !== d.startSnap) {
      pushHistory();
      maybeAutoApply();
    }
  }

  /* ---------------- Pointer events on the graph ---------------- */
  function nearestNodeIndexToClient(e) {
    var tv = clientToTV(e);
    var gx = tv.x, gy = tv.y;
    var best = -1, bestDist = 13;
    for (var i = 0; i < nodes.length; i++) {
      var p = project(nodes[i].t, nodes[i].v);
      var dist = Math.sqrt((p[0] - gx) * (p[0] - gx) + (p[1] - gy) * (p[1] - gy));
      if (dist <= bestDist) { bestDist = dist; best = i; }
    }
    return best;
  }

  function onGraphMouseDown(e) {
    if (e.button !== 0) return;
    /* Keep double-clicks on the graph from starting a text selection in the card. */
    e.preventDefault();
    var target = e.target;
    var nodeEl = target.closest ? target.closest("[data-uni-node]") : null;
    var handleEl = target.closest ? target.closest("[data-uni-handle]") : null;

    /* Ctrl+click (Win) / Option+click (Mac): add a point on the curve, or cut a node. */
    if (isAddMod(e)) {
      e.preventDefault();
      e.stopPropagation();
      closeMenuQuiet();
      if (nodeEl) {
        var delIdx = parseInt(nodeEl.getAttribute("data-uni-node"), 10);
        if (delIdx > 0 && delIdx < nodes.length - 1) {
          deleteNode(delIdx);
        } else {
          selectedIndex = delIdx;
          render();
        }
        return;
      }
      addPointAtTV(clientToTV(e), false);
      return;
    }

    /* Alt+click (Win) / Cmd+click (Mac): pull out collapsed handles (or start an independent handle drag). */
    if (isPullMod(e)) {
      if (handleEl) {
        var hIdx = parseInt(handleEl.getAttribute("data-uni-handle-node"), 10);
        var hSide = handleEl.getAttribute("data-uni-handle");
        if (!isCollapsedVec(vecForHandle(nodes[hIdx], hSide))) {
          startHandleDrag(hIdx, hSide, e);
          return;
        }
        e.preventDefault();
        selectedIndex = hIdx;
        if (!pullOutCollapsed(hIdx)) render();
        return;
      }
      if (nodeEl) {
        e.preventDefault();
        selectedIndex = parseInt(nodeEl.getAttribute("data-uni-node"), 10);
        if (!repairNodeHandles(selectedIndex)) render();
        return;
      }
      var nearIdx = nearestNodeIndexToClient(e);
      if (nearIdx >= 0) {
        e.preventDefault();
        selectedIndex = nearIdx;
        if (!repairNodeHandles(nearIdx)) render();
      }
      return;
    }

    /* Normal drags / selection */
    if (handleEl) {
      var hi = parseInt(handleEl.getAttribute("data-uni-handle-node"), 10);
      var hs = handleEl.getAttribute("data-uni-handle");
      startHandleDrag(hi, hs, e);
      return;
    }
    if (nodeEl) {
      var ni = parseInt(nodeEl.getAttribute("data-uni-node"), 10);
      startNodeDrag(ni, e);
      return;
    }
    if (selectedIndex !== null) {
      selectedIndex = null;
      render();
    }
    closeMenuQuiet();
  }

  function onGraphMouseMove(e) {
    lastHover = { clientX: e.clientX, clientY: e.clientY };
    if (drag) return;
    if (isAddMod(e)) {
      ghost = ghostForClient(e);
      svg.classList.toggle("curvy-graph-mode-add", true);
      updateGhost();
    } else {
      if (ghost) { ghost = null; updateGhost(); }
      svg.classList.remove("curvy-graph-mode-add");
    }
  }
  function onGraphMouseLeave() {
    lastHover = null;
    if (ghost) { ghost = null; updateGhost(); }
    svg.classList.remove("curvy-graph-mode-add");
  }

  function onGraphDblClick(e) {
    if (isAddMod(e) || isPullMod(e)) return;
    var target = e.target;
    if (target.closest && target.closest("[data-uni-node], [data-uni-handle], [data-uni-seg]")) return;
    e.preventDefault();
    try { if (window.getSelection) window.getSelection().removeAllRanges(); } catch (eSel) {}
    resetCurve();
  }

  function onGraphContextMenu(e) {
    e.preventDefault();
    e.stopPropagation();
    if (drag) return;
    closeMenuQuiet();
    var target = e.target;
    var nodeEl = target.closest ? target.closest("[data-uni-node]") : null;
    var segEl = target.closest ? target.closest("[data-uni-seg]") : null;
    var x = e.clientX, y = e.clientY;
    if (nodeEl) {
      var idx = parseInt(nodeEl.getAttribute("data-uni-node"), 10);
      selectedIndex = idx;
      render();
      var items = [];
      var collapsed = (idx > 0 && isCollapsedVec(nodes[idx].hi)) || (idx < nodes.length - 1 && isCollapsedVec(nodes[idx].ho));
      if (collapsed) {
        items.push({ label: "Pull Out Handles", key: modPullLabel(), action: function () { selectedIndex = idx; pullOutCollapsed(idx); } });
      }
      var broken = idx > 0 && idx < nodes.length - 1 &&
        !isCollapsedVec(nodes[idx].hi) && !isCollapsedVec(nodes[idx].ho) &&
        !vectorsPaired(nodes[idx].hi, nodes[idx].ho);
      if (broken) {
        items.push({ label: "Smooth Handles", key: modPullLabel(), action: function () { selectedIndex = idx; smoothNodeHandles(idx); } });
      }
      if (idx > 0 && idx < nodes.length - 1) {
        items.push({ label: "Delete Node", key: "Delete", action: function () { deleteNode(idx); } });
      }
      if (items.length) openMenu(items, x, y, svg);
      return;
    }
    if (segEl) {
      var tv = clientToTV(e);
      openMenu([
        { label: "Add Point Here", key: modClickLabel(), action: function () { addPointAtTV(tv, true); } },
        { sep: true },
        { label: "Reset to Ease In-Out", key: "Double-click empty", action: resetCurve }
      ], x, y, svg);
      return;
    }
    openMenu([{ label: "Reset to Ease In-Out", key: "Double-click empty", action: resetCurve }], x, y, svg);
  }

  /* ---------------- Other controls ---------------- */
  function applyLibraryState() {
    if (els.library) els.library.hidden = libHidden;
    if (els.libBtn) {
      els.libBtn.classList.toggle("active", !libHidden);
      els.libBtn.setAttribute("aria-pressed", libHidden ? "false" : "true");
      var label = libHidden ? "Show curve library" : "Hide curve library";
      els.libBtn.setAttribute("aria-label", label);
      els.libBtn.setAttribute("data-tip", label);
    }
  }
  function setAutoUi() {
    els.autoBtn.classList.toggle("active", autoApply);
    els.autoBtn.setAttribute("aria-pressed", autoApply ? "true" : "false");
  }

  /* ---------------- Event wiring ---------------- */
  els.undo.addEventListener("click", function () { restoreHistory(-1); });
  els.redo.addEventListener("click", function () { restoreHistory(1); });
  els.libBtn.addEventListener("click", function () {
    libHidden = !libHidden;
    try { window.localStorage.setItem(STORE_LIB, libHidden ? "1" : "0"); } catch (e) {}
    applyLibraryState();
    if (libHidden) closeMenuQuiet();
    /* Library visibility changes the Curvy section height; re-solve the
       auto-fit height immediately instead of waiting for a resize. */
    if (bridge() && bridge().refreshLayout) bridge().refreshLayout(true);
  });
  els.saveBtn.addEventListener("click", saveCurrent);
  els.copyBtn.addEventListener("click", copyFromSelection);

  /* Eye button: click toggles preview; press-and-hold shows preview only while held. */
  var PREVIEW_HOLD_MS = 180;
  var previewHold = { active: false, timer: 0, startedActive: false, heldLong: false, suppressClick: false, suppressTimer: 0 };
  function suppressPreviewClick() {
    previewHold.suppressClick = true;
    if (previewHold.suppressTimer) clearTimeout(previewHold.suppressTimer);
    previewHold.suppressTimer = setTimeout(function () {
      previewHold.suppressClick = false;
      previewHold.suppressTimer = 0;
    }, 90);
  }
  function onPreviewBtnDown(e) {
    if (e.button !== undefined && e.button !== 0) return;
    if (previewHold.active) return;
    previewHold.active = true;
    previewHold.startedActive = previewActive;
    previewHold.heldLong = false;
    if (previewHold.timer) clearTimeout(previewHold.timer);
    if (!previewActive) {
      /* Instant peek on press; a quick release keeps preview on (click), a long hold returns on release. */
      setPreviewActive(true);
    }
    previewHold.timer = setTimeout(function () {
      previewHold.timer = 0;
      if (previewHold.active) previewHold.heldLong = true;
    }, PREVIEW_HOLD_MS);
  }
  function finishPreviewHold(cancel) {
    if (!previewHold.active) return;
    previewHold.active = false;
    if (previewHold.timer) { clearTimeout(previewHold.timer); previewHold.timer = 0; }
    var startedActive = previewHold.startedActive;
    var heldLong = previewHold.heldLong;
    previewHold.heldLong = false;
    if (cancel) {
      if (!startedActive) { setPreviewActive(false); suppressPreviewClick(); }
      return;
    }
    if (!startedActive) {
      if (heldLong) setPreviewActive(false);
      suppressPreviewClick();
    } else if (heldLong) {
      /* Holding Eye while preview is already on: release returns to the graph. */
      setPreviewActive(false);
      suppressPreviewClick();
    }
  }
  els.previewBtn.addEventListener("mousedown", onPreviewBtnDown);
  document.addEventListener("mouseup", function () {
    if (previewHold.active) finishPreviewHold(false);
  });
  els.previewBtn.addEventListener("click", function () {
    if (previewHold.suppressClick) {
      previewHold.suppressClick = false;
      if (previewHold.suppressTimer) { clearTimeout(previewHold.suppressTimer); previewHold.suppressTimer = 0; }
      return;
    }
    setPreviewActive(!previewActive);
  });
  els.preview.addEventListener("click", function () {
    if (!previewActive) return;
    var idx = PREVIEW_MODES.indexOf(previewMode);
    previewMode = PREVIEW_MODES[(idx + 1) % PREVIEW_MODES.length];
    buildPreviewScene();
    startPreviewLoop();
  });
  els.autoBtn.addEventListener("click", function () {
    autoApply = !autoApply;
    try { window.localStorage.setItem(STORE_AUTO, autoApply ? "1" : "0"); } catch (e) {}
    setAutoUi();
    showToast("Auto apply curve " + (autoApply ? "on" : "off"));
  });
  els.applyBtn.addEventListener("click", function (e) {
    if (curvyApplying) return;
    runManualApply(nodes.length === 2 ? sectionsFromEvent(e) : allSections());
  });
  els.applyBtn.addEventListener("contextmenu", function (e) {
    e.preventDefault();
    e.stopPropagation();
    var x = e.clientX, y = e.clientY;
    if (nodes.length !== 2) {
      openMenu([{ label: "Apply Multi Curve", key: "", action: function () { runManualApply(allSections()); } }], x, y, els.applyBtn);
      return;
    }
    var midKey = (IS_MAC ? "Cmd" : "Ctrl") + " + click";
    var outKey = (IS_MAC ? "Option" : "Alt") + " + click";
    openMenu([
      { label: "Apply Curve", key: "", action: function () { runManualApply(allSections()); } },
      { sep: true },
      { label: "Apply curve in", key: "Shift + click", action: function () { runManualApply({ incoming: true, middle: false, outgoing: false }); } },
      { label: "Apply curve mid", key: midKey, action: function () { runManualApply({ incoming: false, middle: true, outgoing: false }); } },
      { label: "Apply curve out", key: outKey, action: function () { runManualApply({ incoming: false, middle: false, outgoing: true }); } }
    ], x, y, els.applyBtn);
  });
  els.tabDefault.addEventListener("click", function () { setTab(1); });
  if (els.tabMulti) els.tabMulti.addEventListener("click", function () { setTab(2); });
  els.tabSaved.addEventListener("click", function () { setTab(3); });

  svg.addEventListener("mousedown", onGraphMouseDown);
  svg.addEventListener("mousemove", onGraphMouseMove);
  svg.addEventListener("mouseleave", onGraphMouseLeave);
  svg.addEventListener("dblclick", onGraphDblClick);
  svg.addEventListener("contextmenu", onGraphContextMenu);

  document.addEventListener("keydown", function (e) {
    if (previewActive) return;
    if (e.key === "Delete" || e.key === "Backspace") {
      var tag = (e.target && e.target.tagName) ? String(e.target.tagName).toLowerCase() : "";
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      if (selectedIndex !== null && selectedIndex > 0 && selectedIndex < nodes.length - 1) {
        e.preventDefault();
        deleteNode(selectedIndex);
      }
    }
  });
  function refreshHoverFromKey(e) {
    if (!lastHover || drag) return;
    var pseudo = {
      clientX: lastHover.clientX, clientY: lastHover.clientY,
      altKey: !!e.altKey, ctrlKey: !!e.ctrlKey, metaKey: !!e.metaKey, shiftKey: !!e.shiftKey
    };
    if (isAddMod(pseudo)) {
      ghost = ghostForClient(pseudo);
      svg.classList.toggle("curvy-graph-mode-add", true);
      updateGhost();
    } else {
      if (ghost) { ghost = null; updateGhost(); }
      svg.classList.remove("curvy-graph-mode-add");
    }
  }
  document.addEventListener("keydown", refreshHoverFromKey);
  document.addEventListener("keyup", refreshHoverFromKey);
  window.addEventListener("blur", function () {
    if (previewHold.active) finishPreviewHold(true);
    if (ghost) { ghost = null; updateGhost(); }
    svg.classList.remove("curvy-graph-mode-add");
  });

  /* ---------------- Init ---------------- */
  try { autoApply = window.localStorage.getItem(STORE_AUTO) === "1"; } catch (eA) { autoApply = false; }
  try { libHidden = window.localStorage.getItem(STORE_LIB) === "1"; } catch (eL) { libHidden = false; }
  loadStoredSaved();
  initSvg();
  renderDefaults();
  renderSaved();
  nodes = cloneNodes(findDefault("simple:easeInOut").nodes);
  clampAllHandles(nodes);
  fitViewToCurve();
  history = [nodesKey(nodes)];
  historyIndex = 0;
  setTab(1);
  applyLibraryState();
  setAutoUi();
  render();
  })();

  /* ---------------- Anchor & Align pads ---------------- */
  var ALIGN_LABELS = {
    alignTop: "Align Top", alignBottom: "Align Bottom", alignLeft: "Align Left", alignRight: "Align Right",
    alignCenterH: "Center H", alignCenterV: "Center V", centerInComp: "Center in Comp"
  };
  var ALIGN_KEYS = {
    ArrowUp: ["alignTop", "top"], ArrowDown: ["alignBottom", "bottom"],
    ArrowLeft: ["alignLeft", "left"], ArrowRight: ["alignRight", "right"],
    h: ["alignCenterH", "centerH"], H: ["alignCenterH", "centerH"],
    v: ["alignCenterV", "centerV"], V: ["alignCenterV", "centerV"],
    c: ["centerInComp", "comp"], C: ["centerInComp", "comp"]
  };

  function initAnchorAlign() {
    var anchorCaption = document.getElementById("anchorCaption");
    if (anchorCaption) {
      Array.prototype.forEach.call(document.querySelectorAll(".anchor-btn"), function (btn) {
        var label = btn.getAttribute("data-anchor") || "";
        function show() { anchorCaption.textContent = label; anchorCaption.classList.add("is-active"); }
        function hide() { anchorCaption.textContent = "Anchor point"; anchorCaption.classList.remove("is-active"); }
        btn.addEventListener("mouseenter", show);
        btn.addEventListener("mouseleave", hide);
        btn.addEventListener("focus", show);
        btn.addEventListener("blur", hide);
      });
    }

    var pad = document.getElementById("alignPad");
    if (!pad) return;
    var highlight = document.getElementById("alignHighlight");
    var inner = pad.querySelector(".align-pad-inner");
    var alignCaption = document.getElementById("alignCaption");
    if (!inner) return;
    var current = null;

    function setActive(action, kind) {
      current = action ? { action: action, kind: kind } : null;
      if (!action) {
        if (highlight) {
          highlight.hidden = true;
          highlight.className = "align-highlight";
        }
        if (alignCaption) {
          alignCaption.textContent = "Align";
          alignCaption.classList.remove("is-active");
        }
        return;
      }
      if (highlight) {
        highlight.hidden = false;
        highlight.className = "align-highlight kind-" + kind;
      }
      if (alignCaption) {
        alignCaption.textContent = ALIGN_LABELS[action] || action;
        alignCaption.classList.add("is-active");
      }
    }

    /* 3 x 3 zones live as transparent DOM hit areas inside .align-pad-inner:
       top/bottom rows, left/right columns, and the centre cell split by
       diagonal clip-path triangles into Center H (top/bottom) and Center V
       (left/right). Native hit-testing keeps the zones visually accurate even
       inside CSS zoom (legacy CEP Chromium reports unzoomed rects while mouse
       clientX/Y are zoomed). Ctrl/Cmd anywhere on the pad → Center in Comp. */
    function resolve(e) {
      if (e.ctrlKey || e.metaKey) return { action: "centerInComp", kind: "comp" };
      var zone = e.target && e.target.closest ? e.target.closest("[data-align]") : null;
      if (!zone) return null;
      return { action: zone.getAttribute("data-align"), kind: zone.getAttribute("data-kind") };
    }

    function runAlign(action) {
      if (!action) return;
      callSuite("suiteRun", { id: action, modifier: "" });
    }

    pad.addEventListener("mousemove", function (e) {
      var hit = resolve(e);
      if (hit) setActive(hit.action, hit.kind);
      else setActive(null, null);
    });
    pad.addEventListener("mouseleave", function () { setActive(null, null); });
    pad.addEventListener("click", function (e) {
      var hit = resolve(e);
      if (!hit) return;
      setActive(hit.action, hit.kind);
      try { pad.focus({ preventScroll: true }); } catch (err) { try { pad.focus(); } catch (err2) {} }
      runAlign(hit.action);
    });
    pad.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") {
        if (current) {
          e.preventDefault();
          runAlign(current.action);
        }
        return;
      }
      var m = ALIGN_KEYS[e.key];
      if (!m) return;
      e.preventDefault();
      setActive(m[0], m[1]);
    });
    pad.addEventListener("blur", function () { setActive(null, null); });
  }

  /* ---------------- Variant right-click menus + hover dots ---------------- */
  var VARIANT_PANEL_DEFS = {
    matchBtn: { base: "Match Controller Values", variants: [["shift", "Match Complete Visual Recipe"]] },
    resetBtn: { base: "Reset Controller Values", variants: [["shift", "Reset Complete Creation Recipe"]] },
    createBtn: { base: "Create Controllers", variants: [
      ["shift", "Create One per Target"],
      ["alt", "Create in Place (Unparented)"],
      ["alt+shift", "Create for Each in Place"]
    ] },
    extractBtn: { base: "Extract Controls", variants: [["alt", "Remove Extraction"]] },
    "rig:rigcreate": { base: "Create Rig", variants: [["shift", "Duplicate Limb"], ["alt", "Remove Rig"]] },
    "rig:toik": { base: "Work in IK", variants: [["shift", "Match FK to IK"]] },
    "rig:tofk": { base: "Work in FK", variants: [["shift", "Match IK to FK"]] },
    "rig:attachment": { base: "Attachment", variants: [["alt", "Remove Attachment"]] },
    "rig:jointpads": { base: "Joint Pads", variants: [["shift", "Align Anchor"]] },
    "rig:parent": { base: "Parenting", variants: [["shift", "Chain Layers"], ["alt", "Unparent"]] },
    "rig:replace": { base: "Appearance", variants: [["shift", "Replace Shapes"], ["meta", "Recolor Controllers"]] },
    "rig:tag": { base: "Show / Hide Controllers", variants: [["shift", "Tag Controllers"], ["alt", "Untag Controllers"]] }
  };
  var VARIANT_RIG_ICONS = {
    "rig:rigcreate": { shift: "rigcreate", alt: "rigcreate" },
    "rig:toik": { shift: "solverik" },
    "rig:tofk": { shift: "solverfk" },
    "rig:attachment": { alt: "attachmentpin" },
    "rig:jointpads": { shift: "anchoralign" },
    "rig:parent": { shift: "chain", alt: "unparent" },
    "rig:replace": { shift: "replacepen", meta: "replace" },
    "rig:tag": { shift: "tag", alt: "tag" }
  };
  var variantMenuEl = null;
  var variantCurrentInfo = null;
  var variantLastFocus = null;

  function variantKeyLabel(mod) {
    if (!mod) return "Click";
    return mod.split("+").map(function (k) {
      if (k === "shift") return "Shift";
      if (k === "alt") return IS_MAC ? "Option" : "Alt";
      if (k === "meta") return "Ctrl/Cmd";
      return k;
    }).join("+");
  }

  function variantSuiteHas(tile) {
    if (!tile || tile.classList.contains("planned")) return false;
    return !!(tile.getAttribute("data-alt-shift") || tile.getAttribute("data-alt-meta") || tile.getAttribute("data-alt-alt"));
  }

  function variantPanelKey(btn) {
    if (!btn) return "";
    var key = btn.id;
    if (btn.classList.contains("rig-btn")) key = "rig:" + (btn.getAttribute("data-rig") || "");
    return key;
  }

  function variantAddCue(el) {
    if (!el) return;
    var existing = null;
    for (var i = 0; i < el.children.length; i++) {
      if (el.children[i].classList && el.children[i].classList.contains("variant-cue")) { existing = el.children[i]; break; }
    }
    if (!existing) {
      var cue = document.createElement("span");
      cue.className = "variant-cue";
      cue.setAttribute("aria-hidden", "true");
      cue.innerHTML = "<i></i><i></i><i></i>";
      el.appendChild(cue);
    }
    el.classList.add("has-variants");
  }

  function markVariantTargets() {
    if (!document.body) return;
    Array.prototype.forEach.call(document.querySelectorAll(".suite-page .suite-tile"), function (tile) {
      if (variantSuiteHas(tile)) variantAddCue(tile);
    });
    ["matchBtn", "resetBtn", "createBtn", "extractBtn"].forEach(function (id) {
      var btn = document.getElementById(id);
      if (btn && VARIANT_PANEL_DEFS[id]) variantAddCue(btn);
    });
    Array.prototype.forEach.call(document.querySelectorAll("#rigGrid .rig-btn"), function (btn) {
      if (VARIANT_PANEL_DEFS[variantPanelKey(btn)]) variantAddCue(btn);
    });
  }

  function variantSuiteItems(tile) {
    if (!variantSuiteHas(tile)) return null;
    var labelEl = tile.querySelector(".suite-label");
    var base = labelEl ? labelEl.textContent.trim() : (tile.getAttribute("data-name") || "Action");
    if (!base) return null;
    var items = [{ label: base, mod: "", key: "Click" }];
    var isSpringy = tile.hasAttribute("data-springy");
    ["shift", "meta", "alt"].forEach(function (kind) {
      var attr = tile.getAttribute("data-alt-" + kind);
      if (!attr) return;
      var label = attr;
      if (isSpringy && kind === "alt") label = "Remove Springy";
      items.push({ label: label, mod: kind, key: variantKeyLabel(kind) });
    });
    if (items.length <= 1) return null;
    var svg = tile.querySelector("svg");
    var baseSvg = svg ? svg.outerHTML : "";
    var iconColor = svg ? window.getComputedStyle(svg).color : "";
    var restoreMods = (bridge() && bridge().getMods) ? bridge().getMods() : { shift: false, alt: false, ctrl: false };
    items[0].iconHtml = baseSvg;
    items[0].iconColor = iconColor;
    items.slice(1).forEach(function (item) {
      var iconHtml = baseSvg;
      try {
        updateSuiteMods({
          shift: item.mod === "shift",
          alt: item.mod === "alt",
          ctrl: item.mod === "meta"
        });
        var curSvg = tile.querySelector("svg");
        if (tile.classList.contains("mod-active") && curSvg) iconHtml = curSvg.outerHTML;
      } catch (e) {}
      item.iconHtml = iconHtml;
      item.iconColor = iconColor;
    });
    updateSuiteMods(restoreMods);
    return items;
  }

  function variantPanelItems(btn) {
    var key = variantPanelKey(btn);
    var def = VARIANT_PANEL_DEFS[key];
    if (!def) return null;
    var items = [{ label: def.base, mod: "", key: "Click" }];
    def.variants.forEach(function (pair) {
      items.push({ label: pair[1], mod: pair[0], key: variantKeyLabel(pair[0]) });
    });
    if (key.indexOf("rig:") === 0) {
      var rigId = btn.getAttribute("data-rig") || "";
      var img = btn.querySelector("img");
      var baseKind = (window.CF_RIG_BASE_ICONS && window.CF_RIG_BASE_ICONS[rigId]) || "rigcreate";
      var overrides = VARIANT_RIG_ICONS[key] || {};
      items.forEach(function (item) {
        var parts = String(item.mod || "").split("+");
        var kind = baseKind;
        if (parts.indexOf("alt") !== -1 && overrides.alt) kind = overrides.alt;
        else if (parts.indexOf("meta") !== -1 && overrides.meta) kind = overrides.meta;
        else if (parts.indexOf("shift") !== -1 && overrides.shift) kind = overrides.shift;
        if (window.CF_RIG_SVG) {
          item.iconHtml = window.CF_RIG_SVG(kind);
          item.iconColor = "";
          if (rigId === "rigcreate" && parts.indexOf("shift") !== -1) item.iconMenuMod = "shift";
        } else if (img) {
          /* Legacy PNG fallback for an environment without the inline SVG set. */
          var baseSrc = img.getAttribute("src") || img.src || "";
          var src = baseSrc;
          if (kind !== baseKind) {
            var toneMatch = /_(light|dark)\.png(?:\?.*)?$/i.exec(baseSrc);
            var tone = toneMatch ? toneMatch[1] : "light";
            src = baseSrc.replace(/[^\/\\]+_(?:light|dark)\.png(?:\?.*)?$/i, kind + "_" + tone + ".png");
          }
          item.iconSrc = src;
        }
      });
    }
    return items;
  }

  function variantResolveTarget(node) {
    if (!node || !node.closest) return null;
    if (variantMenuEl && variantMenuEl.contains(node)) return null;
    var tile = node.closest(".suite-page .suite-tile");
    if (tile) {
      var items = variantSuiteItems(tile);
      if (!items) return null;
      return { target: tile, items: items, name: items[0].label };
    }
    var panel = node.closest("#matchBtn, #resetBtn, #createBtn, #extractBtn, #rigGrid .rig-btn");
    if (panel) {
      var pItems = variantPanelItems(panel);
      if (!pItems) return null;
      return { target: panel, items: pItems, name: pItems[0].label };
    }
    return null;
  }

  function variantCloseMenu() {
    if (!variantMenuEl || variantMenuEl.hidden) return;
    variantMenuEl.hidden = true;
    variantMenuEl.innerHTML = "";
    variantCurrentInfo = null;
  }

  function variantMenuItems() {
    return Array.prototype.slice.call(variantMenuEl.querySelectorAll(".curvy-menu-item"));
  }

  function variantOpenMenu(info, clientX, clientY) {
    variantCloseMenu();
    variantCurrentInfo = info;
    variantLastFocus = info.target;
    var base = info.items[0];
    var mods = info.items.slice(1);

    function addItem(item, isBase) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "curvy-menu-item" + (isBase ? " variant-menu-base" : "");
      btn.setAttribute("role", "menuitem");
      if (item.iconHtml || item.iconSrc) {
        var iconWrap = document.createElement("span");
        iconWrap.className = "variant-menu-icon";
        iconWrap.setAttribute("aria-hidden", "true");
        if (item.iconHtml) {
          iconWrap.innerHTML = item.iconHtml;
          if (item.iconColor) iconWrap.style.color = item.iconColor;
          if (item.iconMenuMod) {
            iconWrap.classList.add("rig-menu-icon");
            iconWrap.setAttribute("data-menu-mod", item.iconMenuMod);
          }
        } else if (item.iconSrc) {
          var im = document.createElement("img");
          im.src = item.iconSrc;
          im.alt = "";
          iconWrap.appendChild(im);
        }
        btn.appendChild(iconWrap);
      }
      var lab = document.createElement("span");
      lab.className = "variant-menu-label";
      lab.textContent = item.label;
      var key = document.createElement("span");
      key.className = "curvy-menu-key";
      key.textContent = item.key;
      btn.appendChild(lab);
      btn.appendChild(key);
      btn.addEventListener("click", function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        variantRunItem(info, item);
      });
      variantMenuEl.appendChild(btn);
    }

    addItem(base, true);
    if (mods.length) {
      var sep = document.createElement("div");
      sep.className = "curvy-menu-sep";
      sep.setAttribute("role", "separator");
      variantMenuEl.appendChild(sep);
      mods.forEach(function (it) { addItem(it, false); });
    }

    variantMenuEl.hidden = false;
    var width = variantMenuEl.offsetWidth || 240;
    var height = variantMenuEl.offsetHeight || 120;
    var x = clientX, y = clientY;
    if (!x && !y) {
      var r = info.target.getBoundingClientRect();
      x = r.left + 14;
      y = r.bottom - 4;
    }
    var winW = window.innerWidth || document.documentElement.clientWidth || 500;
    var winH = window.innerHeight || document.documentElement.clientHeight || 800;
    x = Math.max(4, Math.min(x, winW - width - 4));
    y = Math.max(4, Math.min(y, winH - height - 4));
    variantMenuEl.style.left = Math.round(x) + "px";
    variantMenuEl.style.top = Math.round(y) + "px";
    try {
      var first = variantMenuEl.querySelector(".curvy-menu-item");
      if (first) first.focus({ preventScroll: true });
    } catch (e) {}
  }

  function variantRunItem(info, item) {
    variantCloseMenu();
    var parts = String(item.mod || "").split("+").filter(Boolean);
    var mods = {
      shift: parts.indexOf("shift") !== -1,
      alt: parts.indexOf("alt") !== -1,
      meta: parts.indexOf("meta") !== -1
    };
    try {
      var ev = new MouseEvent("click", {
        bubbles: true,
        cancelable: true,
        view: window,
        button: 0,
        buttons: 1,
        shiftKey: mods.shift,
        altKey: mods.alt,
        ctrlKey: mods.meta,
        metaKey: false
      });
      info.target.dispatchEvent(ev);
    } catch (e) {}
  }

  function ensureVariantMenu() {
    if (variantMenuEl) return;
    variantMenuEl = document.createElement("div");
    variantMenuEl.id = "variantMenu";
    variantMenuEl.className = "curvy-menu variant-menu";
    variantMenuEl.setAttribute("role", "menu");
    variantMenuEl.setAttribute("aria-label", "Action versions");
    variantMenuEl.hidden = true;
    variantMenuEl.addEventListener("contextmenu", function (ev) { ev.preventDefault(); });
    variantMenuEl.addEventListener("mousedown", function (ev) { ev.stopPropagation(); }, true);
    variantMenuEl.addEventListener("keydown", function (ev) {
      var items = variantMenuItems();
      var idx = items.indexOf(document.activeElement);
      if (ev.key === "ArrowDown") {
        ev.preventDefault();
        items[(idx + 1 + items.length) % items.length].focus();
      } else if (ev.key === "ArrowUp") {
        ev.preventDefault();
        items[(idx - 1 + items.length) % items.length].focus();
      } else if (ev.key === "Home") {
        ev.preventDefault();
        items[0].focus();
      } else if (ev.key === "End") {
        ev.preventDefault();
        items[items.length - 1].focus();
      } else if (ev.key === "Escape") {
        ev.preventDefault();
        variantCloseMenu();
        if (variantLastFocus && variantLastFocus.focus) {
          try { variantLastFocus.focus({ preventScroll: true }); } catch (e) {}
        }
      } else if (ev.key === "Tab") {
        variantCloseMenu();
      }
    });
    document.body.appendChild(variantMenuEl);
  }

  function initVariantMenus() {
    ensureVariantMenu();
    markVariantTargets();
    [0, 80, 260, 800, 1500].forEach(function (delay) {
      window.setTimeout(markVariantTargets, delay);
    });
    var rigGrid = document.getElementById("rigGrid");
    if (rigGrid && window.MutationObserver) {
      try {
        new window.MutationObserver(markVariantTargets).observe(rigGrid, { childList: true });
      } catch (eMo) {}
    }
    document.addEventListener("contextmenu", function (ev) {
      var info = variantResolveTarget(ev.target);
      if (!info) return;
      ev.preventDefault();
      ev.stopPropagation();
      variantOpenMenu(info, ev.clientX, ev.clientY);
    }, true);
    document.addEventListener("mousedown", function (ev) {
      if (!variantMenuEl || variantMenuEl.hidden) return;
      if (variantMenuEl.contains(ev.target)) return;
      variantCloseMenu();
    }, true);
    document.addEventListener("click", function (ev) {
      if (variantMenuEl && !variantMenuEl.hidden && (!variantMenuEl.contains(ev.target))) variantCloseMenu();
      if (variantMenuEl && !variantMenuEl.hidden && ev.target && ev.target.closest && ev.target.closest(".page-tab")) variantCloseMenu();
    }, false);
    document.addEventListener("scroll", variantCloseMenu, true);
    window.addEventListener("blur", variantCloseMenu);
    window.addEventListener("resize", variantCloseMenu);
  }

  initAnchorAlign();
  initCapMorph();
  setupTileMods();
  initVariantMenus();
  applyLabels();
  setPage(1);
  var initialMods = bridge() && bridge().getMods ? bridge().getMods() : null;
  if (initialMods) updateSuiteMods(initialMods);
})();
