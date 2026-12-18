/* ============================================================================
   CONTROL FREAKY - CEP panel UI
   The animation engine lives in jsx/host.jsx. This file only renders the
   interface and dispatches the same operations the original ScriptUI panel did.
   ========================================================================== */
(function () {
  "use strict";

  var $ = function (id) { return document.getElementById(id); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
  function num(v, fallback) { var n = parseFloat(v); return isFinite(n) ? n : fallback; }
  function fmt(v) {
    var n = num(v, 0);
    if (Math.abs(n - Math.round(n)) < 0.00001) return String(Math.round(n));
    return String(Math.round(n * 10) / 10);
  }
  function trim(v) { return String(v == null ? "" : v).replace(/^\s+|\s+$/g, ""); }
  function rgb01(arr) {
    return "rgb(" + Math.round(clamp(arr[0], 0, 1) * 255) + "," + Math.round(clamp(arr[1], 0, 1) * 255) + "," + Math.round(clamp(arr[2], 0, 1) * 255) + ")";
  }
  function toHex(arr) {
    var out = "#";
    for (var i = 0; i < 3; i++) {
      var part = Math.round(clamp(arr[i], 0, 1) * 255).toString(16);
      out += part.length < 2 ? "0" + part : part;
    }
    return out.toUpperCase();
  }
  function parseHexColor(text) {
    var m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(trim(text));
    if (!m) return null;
    var hex = m[1];
    if (hex.length === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    var n = parseInt(hex, 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }
  function sameColor(a, b) {
    return a && b && Math.abs(a[0] - b[0]) < 0.01 && Math.abs(a[1] - b[1]) < 0.01 && Math.abs(a[2] - b[2]) < 0.01;
  }
  function rgbToHsv(arr) {
    var r = clamp(arr[0], 0, 1), g = clamp(arr[1], 0, 1), b = clamp(arr[2], 0, 1);
    var max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, h = 0;
    if (d > 0) {
      if (max === r) h = 60 * (((g - b) / d) % 6);
      else if (max === g) h = 60 * (((b - r) / d) + 2);
      else h = 60 * (((r - g) / d) + 4);
    }
    if (h < 0) h += 360;
    return [h, max === 0 ? 0 : d / max, max];
  }
  function hsvToRgb(h, s, v) {
    h = ((h % 360) + 360) % 360;
    s = clamp(s, 0, 1);
    v = clamp(v, 0, 1);
    var c = v * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = v - c, rgb;
    if (h < 60) rgb = [c, x, 0];
    else if (h < 120) rgb = [x, c, 0];
    else if (h < 180) rgb = [0, c, x];
    else if (h < 240) rgb = [0, x, c];
    else if (h < 300) rgb = [x, 0, c];
    else rgb = [c, 0, x];
    return [rgb[0] + m, rgb[1] + m, rgb[2] + m];
  }
  function parseRecentColors(text) {
    var out = [];
    if (!text) return out;
    String(text).split("|").forEach(function (entry) {
      var parts = entry.split(",").map(parseFloat);
      if (parts.length === 3 && isFinite(parts[0]) && isFinite(parts[1]) && isFinite(parts[2])) {
        var color = [clamp(parts[0], 0, 1), clamp(parts[1], 0, 1), clamp(parts[2], 0, 1)];
        if (out.length < 8 && !out.some(function (c) { return sameColor(c, color); })) out.push(color);
      }
    });
    return out;
  }
  function formatRecentColors(list) {
    return (list || []).map(function (c) { return c[0] + "," + c[1] + "," + c[2]; }).join("|");
  }
  function parsePresetDims(text) {
    var out = {};
    if (!text) return out;
    String(text).split(";").forEach(function (entry) {
      var halves = entry.split(":");
      if (halves.length !== 2) return;
      var values = halves[1].split(",");
      var width = clamp(parseFloat(values[0]), 1, 200);
      var height = clamp(parseFloat(values[1]), 1, 200);
      if (!isFinite(width) || !isFinite(height)) return;
      out[halves[0]] = { width: width, height: height, linked: values[2] === "1" };
    });
    return out;
  }
  function formatPresetDims(map) {
    return Object.keys(map || {}).sort().map(function (key) {
      var dims = map[key];
      return key + ":" + dims.width + "," + dims.height + "," + (dims.linked ? "1" : "0");
    }).join(";");
  }
  function debounce(fn, ms) {
    var t = null;
    return function () {
      var args = arguments, self = this;
      if (t) clearTimeout(t);
      t = setTimeout(function () { t = null; fn.apply(self, args); }, ms);
    };
  }

  /* --------------------------------------------------------------------------
     Themes - identical palettes to the original panel
     -------------------------------------------------------------------------- */
  function themeColor(hex) {
    var n = parseInt(hex.slice(1), 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, 1];
  }

  var THEMES = {
    "Graphite": {
      id: "graphite",
      panel: themeColor("#26272a"), section: themeColor("#2e3034"), control: themeColor("#373a3f"),
      hover: themeColor("#41454b"), border: themeColor("#4a4e55"), text: themeColor("#e9e7e2"),
      soft: themeColor("#a6a8ad"), accent: themeColor("#8fa7c4"), selected: themeColor("#6d839e"),
      input: themeColor("#1e2023"), track: themeColor("#3a3f46"), primary: themeColor("#5f748c"),
      solver: themeColor("#43c6d8")
    },
    "Dark Fantasy": {
      id: "dark-fantasy",
      panel: themeColor("#191818"), section: themeColor("#252323"), control: themeColor("#302d2c"),
      hover: themeColor("#3d3a38"), border: themeColor("#66605b"), text: themeColor("#d3c6b8"),
      soft: themeColor("#a39a91"), accent: themeColor("#b3a391"), selected: themeColor("#5a5048"),
      input: themeColor("#121111"), track: themeColor("#383433"), primary: themeColor("#7d4640"),
      solver: themeColor("#3f9f88")
    }
  };
  var THEME_NAMES = Object.keys(THEMES);
  /* Retired theme names (and the pre-1.0.7 names) fall back to Graphite. */
  var THEME_MIGRATIONS = {
    "Warm Graphite": "Graphite", "Espresso": "Graphite", "Terminal": "Graphite",
    "Midnight Blue": "Graphite", "Plum": "Graphite", "Light Parchment": "Graphite",
    "Slate": "Graphite", "Sage": "Graphite"
  };

  function normalizeThemeName(name) {
    if (THEMES[name]) return name;
    return THEME_MIGRATIONS[name] || "Graphite";
  }

  var COLOR_SWATCHES = [
    { name: "Cyan", color: [0.157, 0.843, 0.957] },
    { name: "Hot Pink", color: [1.000, 0.310, 0.639] },
    { name: "Electric Purple", color: [0.659, 0.459, 1.000] },
    { name: "Lime", color: [0.561, 0.890, 0.310] },
    { name: "Amber", color: [1.000, 0.710, 0.180] },
    { name: "Warm Red", color: [1.000, 0.231, 0.188] },
    { name: "Black", color: [0.067, 0.067, 0.067] },
    { name: "White", color: [0.961, 0.953, 0.933] }
  ];
  var DEFAULT_COLOR = [0.157, 0.843, 0.957];
  var DEFAULT_SIZE = 35, DEFAULT_STROKE = 3, DEFAULT_OPACITY = 75, DEFAULT_RADIUS = 14;

  var PRESET_KEYS = ["circle", "roundedRect", "arrowCross", "arrowDouble", "arrowRound", "arrow", "eye", "mouth", "head", "hand", "foot", "settings"];
  var PREVIEW_SCALE = { foot: 1.22, arrowDouble: 1.14 };

  var RIG_BUTTONS = [
    { id: "rigcreate", icon: "rigcreate", label: "CREATE RIG",
      hint: "Create Rig", shiftHint: "Duplicate Limb", altHint: "Remove Rig",
      shiftBadge: "copy", altDestructive: true },
    { id: "toik", icon: "solverik", label: "WORK IN IK",
      hint: "Work in IK", shiftHint: "Match FK to IK" },
    { id: "tofk", icon: "solverfk", label: "WORK IN FK",
      hint: "Work in FK", shiftHint: "Match IK to FK" },
    { id: "attachment", icon: "attachmentpin", label: "ATTACHMENT",
      hint: "Attachment", altHint: "Remove Attachment", altDestructive: true },
    { id: "jointpads", icon: "jointpads", label: "JOINT PADS",
      hint: "Joint Pads", shiftHint: "Align Anchor", shiftIcon: "anchoralign" },
    { id: "parent", icon: "parent", label: "PARENTING",
      hint: "Parenting", shiftHint: "Chain Layers", shiftIcon: "chain",
      altHint: "Remove Parenting", altDestructive: true },
    { id: "replace", icon: "replace", label: "APPEARANCE",
      hint: "Appearance", shiftHint: "Replace Shapes", shiftIcon: "replacepen",
      ctrlHint: "Recolor Controllers", ctrlColor: true },
    { id: "tag", icon: "visibility", label: "CONTROLLERS",
      hint: "Show / Hide Controllers", shiftIcon: "tag", shiftHint: "Tag Controllers",
      altIcon: "tag", altHint: "Untag Controllers", altDestructive: true }
  ];
  var RIG_BY_ID = {};
  RIG_BUTTONS.forEach(function (def) { RIG_BY_ID[def.id] = def; });
  var hoveredRig = null;

  var state = {
    preset: "circle",
    color: DEFAULT_COLOR.slice(0),
    recentColors: [],
    presetDims: {},
    mode: "stroke",
    width: DEFAULT_SIZE,
    height: DEFAULT_SIZE,
    stroke: DEFAULT_STROKE,
    opacity: DEFAULT_OPACITY,
    radius: DEFAULT_RADIUS,
    offsetX: 0,
    offsetY: 0,
    visualRotation: 0,
    visualScale: 100,
    namingName: "name",
    sideMode: "Auto",
    limbMode: "Auto",
    theme: "Graphite",
    dimensionsLinked: true,
    uiScale: 100,
    uiCompact: false,
    uiColumnMode: "balanced",
    uiColumnLayout: "auto"
  };

  var cs = new CSInterface();
  var HAS_CEP = cs.isInAdobeApplication();
  var busy = false;
  var polling = false;

  /* --------------------------------------------------------------------------
     Host bridge
     -------------------------------------------------------------------------- */
  function evalHost(code) {
    return new Promise(function (resolve, reject) {
      cs.evalScript(code, function (result) {
        if (result === undefined || result === null || result === "" || result === "EvalScript error.") {
          reject(new Error("After Effects did not return a result. Check that the CONTROL FREAKY host script loaded."));
          return;
        }
        try { resolve(JSON.parse(result)); }
        catch (err) { reject(new Error("Unexpected host response: " + String(result).slice(0, 300))); }
      });
    });
  }

  function callHost(action, payload, extra) {
    payload = payload || {};
    extra = extra || {};
    if (!HAS_CEP) return mockHost(action, payload, extra);
    var code = "CF_api(" + JSON.stringify(action) + "," + JSON.stringify(JSON.stringify(payload)) + "," + JSON.stringify(JSON.stringify(extra)) + ")";
    return evalHost(code);
  }

  /* Browser preview host. Mirrors the CF_api response shapes so the whole
     panel can be exercised in a plain browser without After Effects. */
  var MOCK_SELECTION = "Preview mode: After Effects is not connected.";
  var mockIkBlend = null;
  var mockAppearance = {
    preset: "circle", width: 35, height: 35, radius: 14, stroke: 3, opacity: 75,
    color: DEFAULT_COLOR.slice(0), mode: "stroke", offset: [0, 0], visualRotation: 0, visualScale: 100
  };
  var mockSpringy = {};

  function mockOk(data) {
    data = data || {};
    data.ok = true;
    data.selection = MOCK_SELECTION;
    return Promise.resolve(data);
  }

  function mockApplyAppearance(options) {
    options = options || {};
    var a = mockAppearance;
    if (options.preset) a.preset = options.preset;
    if (options.color && options.color.length >= 3) a.color = [options.color[0], options.color[1], options.color[2]];
    if (options.mode) a.mode = options.mode;
    ["width", "height", "radius", "stroke", "opacity", "visualRotation", "visualScale"].forEach(function (key) {
      if (options[key] !== undefined && isFinite(parseFloat(options[key]))) a[key] = parseFloat(options[key]);
    });
    if (options.offset && options.offset.length > 1) a.offset = [num(options.offset[0], 0), num(options.offset[1], 0)];
    return "1 controller updated (mock)";
  }

  function mockHost(action, payload, extra) {
    payload = payload || {};
    extra = extra || {};
    if (action === "bootstrap") {
      return mockOk({
        version: (window.CF_CONFIG && window.CF_CONFIG.version) || "preview",
        state: {
          preset: state.preset, color: state.color, mode: state.mode,
          size: state.width, width: state.width, height: state.height,
          stroke: state.stroke, opacity: state.opacity,
          namingName: state.namingName, sideMode: state.sideMode, limbMode: state.limbMode,
          recentColors: formatRecentColors(state.recentColors),
          presetDims: formatPresetDims(currentPresetDims()),
          theme: state.theme, dimensionsLinked: state.dimensionsLinked,
          uiScale: state.uiScale, uiCompact: state.uiCompact, uiColumnMode: state.uiColumnMode, uiColumnLayout: state.uiColumnLayout
        }
      });
    }
    if (action === "saveSettings") return mockOk({ summary: "" });
    if (action === "status") return mockOk({});
    if (action === "keyState") return mockOk({ available: false, shift: false, alt: false, ctrl: false });
    if (action === "createControllers") {
      return mockOk({ summary: extra.perLayer ? "Preview mode — controllers created for each layer (mock)" : "Preview mode — controller created (mock)" });
    }
    if (action === "extract") {
      return mockOk({ summary: extra.remove ? "Preview mode — extraction removed (mock)" : "Preview mode — controls extracted (mock)" });
    }
    if (action === "preflightIK") {
      if (extra.action === "duplicate") {
        return mockOk({ kind: "duplicate", naming: { name: "arm", side: "R", limb: "Arm" } });
      }
      return mockOk({
        kind: "layers", confident: true,
        naming: { name: "arm", side: "L", limb: "Arm" },
        layerNames: ["upper arm", "forearm", "hand"]
      });
    }
    if (action === "createIK") {
      var mode = extra.mode || "create";
      if (mode === "remove") return mockOk({ summary: "Preview mode — rig removed (mock)" });
      if (mode === "duplicate") return mockOk({ summary: "Preview mode — limb duplicated (mock)" });
      return mockOk({ summary: "Preview mode — IK/FK rig created (mock)" });
    }
    if (action === "switchSolver") {
      if (extra.direction === "toIK") {
        if (!extra.matchOnly) mockIkBlend = "ik";
        return mockOk({ summary: extra.matchOnly ? "Matched FK to IK (mock)" : "Working in IK (mock)", ikBlend: mockIkBlend });
      }
      if (!extra.matchOnly) mockIkBlend = "fk";
      return mockOk({ summary: extra.matchOnly ? "Matched IK to FK (mock)" : "Working in FK (mock)", ikBlend: mockIkBlend });
    }
    if (action === "match") {
      return mockOk({
        width: mockAppearance.width, height: mockAppearance.height,
        stroke: mockAppearance.stroke, opacity: mockAppearance.opacity,
        radius: mockAppearance.radius,
        offsetX: mockAppearance.offset[0], offsetY: mockAppearance.offset[1],
        visualRotation: mockAppearance.visualRotation, visualScale: mockAppearance.visualScale,
        preset: mockAppearance.preset, mode: mockAppearance.mode, color: mockAppearance.color,
        dimensionsLinked: Math.abs(mockAppearance.width - mockAppearance.height) < 0.01,
        summary: extra.fullRecipe ? "Matched complete controller appearance (mock)" : "Matched controller settings (mock)"
      });
    }
    if (action === "springyInspect") {
      var springyProp = payload.tool === "squash" ? "Scale" : "Position";
      var springyExisting = mockSpringy[payload.tool] || { kind: "none", tool: "" };
      return mockOk({
        target: {
          layerName: "Preview controller",
          propertyName: springyProp,
          propertyLabel: springyProp + " \u00b7 Preview controller",
          numKeys: 2
        },
        existing: springyExisting
      });
    }
    if (action === "springyApply") {
      if (mockSpringy[payload.tool] && payload.override !== true) {
        return mockOk({ needsOverride: true, existing: mockSpringy[payload.tool] });
      }
      mockSpringy[payload.tool] = { kind: "springy", tool: payload.tool || "" };
      return mockOk({ summary: "" });
    }
    if (action === "springyRemove") {
      var removeKey = "";
      if (mockSpringy[payload.tool]) removeKey = payload.tool;
      else {
        for (var mockTool in mockSpringy) {
          if (Object.prototype.hasOwnProperty.call(mockSpringy, mockTool)) { removeKey = mockTool; break; }
        }
      }
      if (!removeKey) {
        return Promise.resolve({
          ok: false,
          error: "This property has no Springy control to remove.",
          selection: MOCK_SELECTION
        });
      }
      delete mockSpringy[removeKey];
      return mockOk({ summary: "Springy removed" });
    }
    if (action === "getAppearance") {
      var a = mockAppearance;
      return mockOk({
        layer: "Preview controller",
        original: {
          preset: a.preset, width: a.width, height: a.height, radius: a.radius,
          stroke: a.stroke, opacity: a.opacity, color: a.color.slice(0), mode: a.mode,
          offset: [a.offset[0], a.offset[1]], visualRotation: a.visualRotation, visualScale: a.visualScale
        }
      });
    }
    if (action === "applyAppearance" || action === "commitAppearance") {
      return mockOk({ summary: mockApplyAppearance(payload.options) });
    }
    if (action === "parent" || action === "jointPads" || action === "attachment" || action === "tag" || action === "replace") {
      return mockOk({ summary: "Preview mode — " + action + " applied (mock)" });
    }
    return mockOk({ summary: "Preview mode — " + action + " (mock)" });
  }

  /* --------------------------------------------------------------------------
     Theme
     -------------------------------------------------------------------------- */
  function panelLuminance(theme) {
    var p = theme.panel;
    return (p[0] + p[1] + p[2]) / 3;
  }

  function applyTheme(name, persist) {
    name = normalizeThemeName(name);
    state.theme = name;
    var t = THEMES[name];
    var root = document.documentElement.style;
    root.setProperty("--panel", rgb01(t.panel));
    root.setProperty("--section", rgb01(t.section));
    root.setProperty("--control", rgb01(t.control));
    root.setProperty("--hover", rgb01(t.hover));
    root.setProperty("--border", rgb01(t.border));
    root.setProperty("--text", rgb01(t.text));
    root.setProperty("--soft", rgb01(t.soft));
    root.setProperty("--accent", rgb01(t.accent));
    root.setProperty("--selected", rgb01(t.selected));
    root.setProperty("--input", rgb01(t.input));
    root.setProperty("--track", rgb01(t.track));
    root.setProperty("--primary", rgb01(t.primary));
    root.setProperty("--solver", rgb01(t.solver || THEMES.Graphite.solver));
    root.setProperty("--on-accent", rgb01(t.input));
    /* Theme-scoped CSS (ornaments, display font, retro colours) keys off this. */
    document.body.setAttribute("data-cf-theme", t.id || "graphite");
    updateRigIcons();
    updateThemeUi();
    if (persist !== false) saveSettings();
  }

  /* --------------------------------------------------------------------------
     Updates
     -------------------------------------------------------------------------- */
  var updateInfo = null;
  var manualUpdateInfo = null;
  var appVersion = "";
  var updateCheckBusy = false;

  function versionParts(value) {
    return String(value || "0").replace(/^v/i, "").split(/[.+-]/).map(function (part) {
      return parseInt(part, 10) || 0;
    });
  }

  function versionIsNewer(remote, local) {
    var a = versionParts(remote), b = versionParts(local);
    var n = Math.max(a.length, b.length);
    for (var i = 0; i < n; i++) {
      if ((a[i] || 0) > (b[i] || 0)) return true;
      if ((a[i] || 0) < (b[i] || 0)) return false;
    }
    return false;
  }

  function currentVersion() {
    var cfg = window.CF_CONFIG || {};
    return appVersion || cfg.version || "0.0.0";
  }

  function nextVersion() {
    var parts = versionParts(currentVersion());
    while (parts.length < 3) parts.push(0);
    parts[2] = (parts[2] || 0) + 1;
    return parts.slice(0, 3).join(".");
  }

  function hideUpdateBanner() {
    $("updateBanner").hidden = true;
  }

  function showUpdateBanner(info) {
    updateInfo = info;
    $("updateVersionLabel").textContent = "Version " + info.version;
    $("updateBanner").hidden = false;
  }

  function openExternal(url) {
    if (!url) return;
    try {
      if (window.cep && window.cep.util && window.cep.util.openURLInDefaultBrowser) {
        window.cep.util.openURLInDefaultBrowser(url);
        return;
      }
    } catch (e) {}
    try { window.open(url, "_blank"); } catch (e2) {}
  }

  function fetchManifestUrl(url) {
    var controller = null, timer = null;
    try { controller = new AbortController(); } catch (e) {}
    if (controller) timer = setTimeout(function () { controller.abort(); }, 5000);
    return fetch(url, { cache: "no-store", signal: controller ? controller.signal : undefined })
      .then(function (response) {
        if (!response.ok) throw new Error("HTTP " + response.status);
        return response.json();
      })
      .then(function (info) {
        if (timer) clearTimeout(timer);
        return info;
      })
      .catch(function (err) {
        if (timer) clearTimeout(timer);
        throw err;
      });
  }

  function fetchUpdateManifest() {
    var cfg = window.CF_CONFIG || {};
    if (!cfg.updateUrl) return Promise.reject(new Error("Update check is not configured."));
    /* Development builds read the separate test channel so a test banner
       never has to touch the production updates.json users see. */
    if (cfg.dev === true && cfg.testUpdateUrl) {
      return fetchManifestUrl(cfg.testUpdateUrl).catch(function () {
        if (cfg.testUpdateUrl === cfg.updateUrl) throw new Error("Update check failed.");
        return fetchManifestUrl(cfg.updateUrl);
      });
    }
    return fetchManifestUrl(cfg.updateUrl);
  }

  function checkForUpdates(localVersion) {
    if (!HAS_CEP) return;
    fetchUpdateManifest()
      .then(function (info) {
        var cfg = window.CF_CONFIG || {};
        if (!info || !info.version) return;
        if (!versionIsNewer(info.version, localVersion)) return;
        if (!info.releaseUrl && !cfg.releasesUrl) return;
        showUpdateBanner(info);
      })
      .catch(function () {});
  }

  function showUpdateStatus(state, info) {
    var box = $("updateStatus");
    var title = $("updateStatusTitle");
    var body = $("updateStatusBody");
    var download = $("manualUpdateDownloadBtn");
    var retry = $("manualRetryBtn");
    box.hidden = false;
    box.className = "update-status " + state;
    download.hidden = true;
    retry.hidden = true;
    if (state === "checking") {
      title.textContent = "Checking for updates…";
      body.textContent = "";
    } else if (state === "ok") {
      title.textContent = "You're up to date";
      body.textContent = currentVersion() + " is the latest version.";
    } else if (state === "available") {
      title.textContent = "Update available";
      body.textContent = info.version + " is available. You're on " + currentVersion() + ".";
      download.hidden = false;
    } else {
      title.textContent = "Couldn't check for updates";
      body.textContent = "Check your connection and try again.";
      retry.hidden = false;
    }
  }

  function manualCheckForUpdates() {
    if (updateCheckBusy) return;
    updateCheckBusy = true;
    var button = $("checkUpdatesBtn");
    button.disabled = true;
    button.textContent = "CHECKING...";
    showUpdateStatus("checking");
    fetchUpdateManifest()
      .then(function (info) {
        if (!info || !info.version) throw new Error("Invalid update manifest.");
        if (versionIsNewer(info.version, currentVersion())) {
          manualUpdateInfo = info;
          showUpdateStatus("available", info);
          showUpdateBanner(info);
        } else {
          manualUpdateInfo = null;
          showUpdateStatus("ok");
        }
      })
      .catch(function () {
        manualUpdateInfo = null;
        showUpdateStatus("error");
      })
      .then(function () {
        updateCheckBusy = false;
        button.disabled = false;
        button.textContent = "CHECK FOR UPDATES";
      });
  }

  function renderSoftwareInfo() {
    var cfg = window.CF_CONFIG || {};
    $("softwareVersion").textContent = currentVersion();
    $("devTesting").hidden = cfg.dev !== true;
    $("updateStatus").hidden = true;
    if (cfg.dev === true) $("simulateUpdateBtn").textContent = "SIMULATE " + nextVersion() + " UPDATE";
  }

  function simulateUpdate() {
    var cfg = window.CF_CONFIG || {};
    var info = { version: nextVersion(), releaseUrl: cfg.releasesUrl || "" };
    manualUpdateInfo = info;
    showUpdateStatus("available", info);
    $("updateStatusTitle").textContent = "Update available (simulated)";
    $("updateStatusBody").textContent = info.version + " is a simulated update. You're on " + currentVersion() + ".";
    showUpdateBanner(info);
  }

  function currentMods() {
    return { shift: MODS.shift, alt: MODS.alt, ctrl: MODS.ctrl };
  }

  function rigIconKind(def, mods) {
    if (mods.alt && def.altIcon) return def.altIcon;
    if (mods.ctrl && def.ctrlIcon) return def.ctrlIcon;
    if (mods.shift && def.shiftIcon) return def.shiftIcon;
    return def.icon;
  }

  function rigHintFor(def, mods) {
    if (mods.alt && def.altHint) return def.altHint;
    if (mods.ctrl && def.ctrlHint) return def.ctrlHint;
    if (mods.shift && def.shiftHint) return def.shiftHint;
    return def.hint;
  }

  function rigDestructive(def, mods) {
    return !!(mods.alt && def.altDestructive);
  }

  function rigBadge(kind) {
    var NS = "http://www.w3.org/2000/svg";
    var badge = document.createElement("span");
    badge.className = "rig-badge " + kind;
    badge.setAttribute("aria-hidden", "true");
    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 16 16");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2.4");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    if (kind === "equals") {
      var top = document.createElementNS(NS, "path");
      top.setAttribute("d", "M3 6h10");
      var bottom = document.createElementNS(NS, "path");
      bottom.setAttribute("d", "M3 10h10");
      svg.appendChild(top);
      svg.appendChild(bottom);
    } else if (kind === "remove") {
      var cross = document.createElementNS(NS, "path");
      cross.setAttribute("d", "M4 4l8 8M12 4l-8 8");
      svg.appendChild(cross);
    } else {
      svg.setAttribute("stroke-width", "1.8");
      var back = document.createElementNS(NS, "rect");
      back.setAttribute("x", "5.5"); back.setAttribute("y", "5.5");
      back.setAttribute("width", "7"); back.setAttribute("height", "7"); back.setAttribute("rx", "1.5");
      var front = document.createElementNS(NS, "path");
      front.setAttribute("d", "M3.5 10.5v-6A1.5 1.5 0 0 1 5 3h6");
      svg.appendChild(back);
      svg.appendChild(front);
    }
    badge.appendChild(svg);
    return badge;
  }

  function paintIcon(color, tone) {
    var mask = window.CF_PAINT_MASKS && window.CF_PAINT_MASKS[tone];
    if (!mask) return null;
    var icon = document.createElement("i");
    icon.className = "paint-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.style.color = rgb01(color);
    var url = 'url("' + mask + '")';
    icon.style.webkitMaskImage = url;
    icon.style.maskImage = url;
    var lum = 0.2126 * color[0] + 0.7152 * color[1] + 0.0722 * color[2];
    icon.style.filter = lum < 0.35
      ? "drop-shadow(0 0 1px rgba(255,255,255,.65))"
      : "drop-shadow(0 0 1px rgba(0,0,0,.8))";
    return icon;
  }

  function updateRigIcons() {
    var theme = THEMES[state.theme] || THEMES["Graphite"];
    var tone = panelLuminance(theme) > 0.55 ? "dark" : "light";
    var mods = currentMods();
    $$(".rig-btn").forEach(function (btn) {
      var def = RIG_BY_ID[btn.getAttribute("data-rig")];
      if (!def) return;
      var kind = rigIconKind(def, mods);
      var img = btn.querySelector("img");
      if (img) {
        img.style.visibility = "";
        img.setAttribute("data-kind", kind);
        var src = "icons/" + kind + "_" + tone + ".png";
        if (img.getAttribute("src") !== src) img.src = src;
      }
      btn.classList.toggle("destructive", rigDestructive(def, mods));
      var overlay = btn.querySelector(".rig-overlay");
      if (overlay) {
        overlay.innerHTML = "";
        overlay.classList.remove("show");
        var badgeKind = null;
        if (def.id === "toik" || def.id === "tofk") {
          if (mods.shift && !mods.alt) badgeKind = "equals";
        } else if (!mods.alt && mods.shift && def.shiftBadge === "copy") {
          badgeKind = "copy";
        } else if (!mods.alt && !mods.shift && mods.ctrl && def.ctrlColor) {
          var brush = paintIcon(state.color, tone);
          if (brush) {
            overlay.classList.add("show");
            if (img) img.style.visibility = "hidden";
            overlay.appendChild(brush);
          }
        } else if (rigDestructive(def, mods)) {
          badgeKind = "remove";
        }
        if (badgeKind) {
          overlay.classList.add("show");
          overlay.appendChild(rigBadge(badgeKind));
        }
      }
      btn.setAttribute("data-tip", rigHintFor(def, mods));
      if (hoveredRig === def.id) $("rigHint").textContent = rigHintFor(def, mods);
    });
    refreshTooltip();
  }

  /* --------------------------------------------------------------------------
     Rendering
     -------------------------------------------------------------------------- */
  function updateHex() {
    var hex = toHex(state.color);
    $("hexLabel").textContent = hex;
    $("currentSwatchBtn").style.background = hex;
    $("currentSwatchBtn").setAttribute("aria-label", "Current color " + hex);
    $("currentSwatchBtn").setAttribute("data-tip", "Current color " + hex + " \u2014 click to choose");
  }

  function updatePreviewColor() {
    $("presetGrid").style.setProperty("--preview", rgb01(state.color));
    $("shapePicker").style.setProperty("--preview", rgb01(state.color));
    $$(".swatch").forEach(function (btn) {
      var c = btn.getAttribute("data-color").split(",").map(parseFloat);
      btn.classList.toggle("active", sameColor(state.color, c));
    });
  }

  function renderPresets() {
    var grid = $("presetGrid");
    grid.innerHTML = "";
    PRESET_KEYS.forEach(function (key) {
      var preview = window.CF_PREVIEWS && window.CF_PREVIEWS[key];
      if (!preview) return;
      var fillMode = state.mode === "fill";
      var paths = (fillMode ? preview.fillPaths : preview.strokePaths) || preview.paths || [];
      if (!paths.length) return;
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "preset-btn" + (key === state.preset ? " active" : "");
      btn.setAttribute("data-preset", key);
      btn.setAttribute("data-tip", "Use the " + preview.defaultName + " shape");
      if (PREVIEW_SCALE[key]) btn.style.setProperty("--preview-scale", String(PREVIEW_SCALE[key]));
      var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 100 100");
      var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", paths.join(" "));
      path.setAttribute("fill-rule", preview.rule || "nonzero");
      path.setAttribute("class", fillMode ? "shape-fill" : "shape-stroke");
      svg.appendChild(path);
      btn.appendChild(svg);
      btn.addEventListener("click", function () { setPreset(key); });
      grid.appendChild(btn);
    });
    updatePreviewColor();
    syncShapePicker();
  }

  function syncShapePicker() {
    var current = $("shapeCurrentBtn");
    if (!current) return;
    var active = document.querySelector("#presetGrid .preset-btn.active");
    current.innerHTML = "";
    if (!active) return;
    var svg = active.querySelector("svg");
    if (svg) current.appendChild(svg.cloneNode(true));
    var preset = active.getAttribute("data-preset") || state.preset;
    var preview = window.CF_PREVIEWS && window.CF_PREVIEWS[preset];
    var name = preview && preview.defaultName ? preview.defaultName : preset;
    current.setAttribute("data-preset", preset);
    current.setAttribute("data-tip", "Shape: " + name + " — click to choose another");
    current.setAttribute("aria-label", "Current shape: " + name + ". Click to choose another.");
  }

  function stepPreset(dir) {
    var keys = PRESET_KEYS.filter(function (key) { return window.CF_PREVIEWS && window.CF_PREVIEWS[key]; });
    if (!keys.length) return;
    var idx = keys.indexOf(state.preset);
    if (idx < 0) idx = 0;
    closeShapePopover();
    setPreset(keys[(idx + dir + keys.length) % keys.length]);
  }

  /* ---- Popovers: shape palette + quick colors ---- */
  var shapePopover = null;
  var colorPopover = null;

  function positionPopover(pop, x, y, anchorRect) {
    var w = pop.offsetWidth, h = pop.offsetHeight;
    var vw = window.innerWidth, vh = window.innerHeight;
    var left = anchorRect ? anchorRect.left + anchorRect.width / 2 - w / 2 : x - w / 2;
    var top = anchorRect ? anchorRect.bottom + 8 : y + 10;
    left = Math.max(8, Math.min(left, vw - w - 8));
    if (top + h > vh - 8) top = anchorRect ? anchorRect.top - h - 8 : y - h - 10;
    top = Math.max(8, Math.min(top, vh - h - 8));
    pop.style.left = Math.round(left) + "px";
    pop.style.top = Math.round(top) + "px";
  }

  function createPopover(controller) {
    var el = controller.pop;
    var state = { open: false, pointerDown: false, moved: false, pressX: 0, pressY: 0 };

    function tiles() { return $$(controller.tileSelector, el); }

    function tileAt(x, y) {
      var list = tiles();
      for (var i = 0; i < list.length; i++) {
        var r = list[i].getBoundingClientRect();
        if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return list[i];
      }
      return null;
    }

    function clearHover() {
      tiles().forEach(function (tile) { tile.classList.remove("drag-hover"); });
    }

    function openAt(x, y, anchorRect) {
      controller.build();
      el.hidden = false;
      state.open = true;
      state.moved = false;
      positionPopover(el, x, y, anchorRect);
    }

    function close() {
      document.removeEventListener("mousemove", onMove, true);
      document.removeEventListener("mouseup", onUp, true);
      window.removeEventListener("blur", onBlur);
      state.open = false;
      state.pointerDown = false;
      clearHover();
      el.hidden = true;
    }

    function onMove(e) {
      if (!state.pointerDown) return;
      var dx = e.clientX - state.pressX, dy = e.clientY - state.pressY;
      if (dx * dx + dy * dy > 16) state.moved = true;
      var tile = tileAt(e.clientX, e.clientY);
      clearHover();
      if (tile) tile.classList.add("drag-hover");
      if (state.moved) e.preventDefault();
    }

    function onUp(e) {
      if (!state.pointerDown) return;
      state.pointerDown = false;
      document.removeEventListener("mousemove", onMove, true);
      document.removeEventListener("mouseup", onUp, true);
      window.removeEventListener("blur", onBlur);
      if (!state.moved) return;
      var tile = tileAt(e.clientX, e.clientY);
      clearHover();
      if (tile) controller.activate(tile);
      else close();
    }

    function onBlur() {
      if (!state.pointerDown) return;
      document.removeEventListener("mousemove", onMove, true);
      document.removeEventListener("mouseup", onUp, true);
      window.removeEventListener("blur", onBlur);
      state.pointerDown = false;
    }

    function start(e) {
      e.preventDefault();
      state.pointerDown = true;
      state.moved = false;
      state.pressX = e.clientX;
      state.pressY = e.clientY;
      openAt(e.clientX, e.clientY, null);
      document.addEventListener("mousemove", onMove, true);
      document.addEventListener("mouseup", onUp, true);
      window.addEventListener("blur", onBlur);
    }

    function keyboardOpen(anchorRect) {
      if (state.open) { close(); return; }
      openAt(null, null, anchorRect);
      var first = el.querySelector(controller.tileSelector + ".active") || el.querySelector(controller.tileSelector);
      if (first) { try { first.focus(); } catch (err) {} }
    }

    document.addEventListener("mousedown", function (e) {
      if (!state.open || state.pointerDown) return;
      if (el.contains(e.target)) return;
      var trigger = controller.trigger;
      if (trigger && (e.target === trigger || trigger.contains(e.target))) return;
      close();
    }, true);

    document.addEventListener("keydown", function (e) {
      if (!state.open || e.key !== "Escape") return;
      e.stopPropagation();
      close();
    }, true);

    return {
      start: start,
      close: close,
      keyboardOpen: keyboardOpen,
      isOpen: function () { return state.open; },
      anchor: function () {
        return controller.trigger ? controller.trigger.getBoundingClientRect() : null;
      }
    };
  }

  function buildShapePopoverTiles() {
    var grid = $("shapePopoverGrid");
    grid.innerHTML = "";
    $$("#presetGrid .preset-btn").forEach(function (src) {
      var key = src.getAttribute("data-preset");
      var tile = document.createElement("button");
      tile.type = "button";
      tile.className = "shape-pop-tile" + (src.classList.contains("active") ? " active" : "");
      tile.setAttribute("data-preset", key);
      var preview = window.CF_PREVIEWS && window.CF_PREVIEWS[key];
      tile.setAttribute("aria-label", (preview && preview.defaultName) || key);
      tile.innerHTML = src.innerHTML;
      var scale = src.style.getPropertyValue("--preview-scale");
      if (scale) tile.style.setProperty("--preview-scale", scale);
      tile.addEventListener("mousedown", function (e) { e.preventDefault(); });
      tile.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        chooseShape(key);
      });
      grid.appendChild(tile);
    });
    var previewVar = getComputedStyle($("shapePicker")).getPropertyValue("--preview");
    if (previewVar) $("shapePopover").style.setProperty("--preview", previewVar.trim());
  }

  function closeShapePopover() {
    if (shapePopover) shapePopover.close();
  }

  function chooseShape(key) {
    closeShapePopover();
    setPreset(key);
  }

  function wireShapePopover() {
    var btn = $("shapeCurrentBtn");
    shapePopover = createPopover({
      pop: $("shapePopover"),
      tileSelector: ".shape-pop-tile",
      trigger: btn,
      build: buildShapePopoverTiles,
      activate: function (tile) { chooseShape(tile.getAttribute("data-preset")); }
    });
    btn.addEventListener("mousedown", function (e) {
      if (e.button !== 0) return;
      if (shapePopover.isOpen()) { shapePopover.close(); return; }
      shapePopover.start(e);
    });
    btn.addEventListener("click", function (e) {
      if (e.detail !== 0) return;
      shapePopover.keyboardOpen(btn.getBoundingClientRect());
    });
  }

  function buildColorPopoverTiles() {
    var palGrid = $("colorPopGrid");
    palGrid.innerHTML = "";
    COLOR_SWATCHES.forEach(function (sw) {
      var tile = document.createElement("button");
      tile.type = "button";
      tile.className = "color-pop-tile" + (sameColor(state.color, sw.color) ? " active" : "");
      tile.setAttribute("data-kind", "palette");
      tile.setAttribute("aria-label", sw.name);
      tile.style.background = rgb01(sw.color);
      tile._pick = function () {
        closeColorPopover();
        setColor(sw.color.slice(0));
      };
      palGrid.appendChild(tile);
    });
    var custom = document.createElement("button");
    custom.type = "button";
    custom.className = "color-pop-tile custom";
    custom.setAttribute("data-kind", "custom");
    custom.setAttribute("aria-label", "Custom color");
    custom.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 20l4-1 9-9a2.8 2.8 0 0 0-4-4l-9 9-1 5z"/><path d="M13 6l5 5"/></svg>';
    custom._pick = function () { closeColorPopover(); openColorModal(); };
    palGrid.appendChild(custom);

    var recentGrid = $("colorPopRecentGrid");
    recentGrid.innerHTML = "";
    state.recentColors.forEach(function (color) {
      var tile = document.createElement("button");
      tile.type = "button";
      tile.className = "color-pop-tile" + (sameColor(state.color, color) ? " active" : "");
      tile.setAttribute("data-kind", "recent");
      tile.setAttribute("aria-label", "Recent color " + toHex(color));
      tile.style.background = rgb01(color);
      tile._pick = function () {
        closeColorPopover();
        setColor(color.slice(0));
        rememberRecentColor(color);
        saveSettings();
      };
      recentGrid.appendChild(tile);
    });
    $("colorPopRecentWrap").hidden = !recentGrid.children.length;
    $$("#colorPopover .color-pop-tile").forEach(function (tile) {
      tile.addEventListener("mousedown", function (e) { e.preventDefault(); });
      tile.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (tile._pick) tile._pick();
      });
    });
  }

  function activateColorPopTile(tile) {
    if (tile && tile._pick) tile._pick();
  }

  function closeColorPopover() {
    if (colorPopover) colorPopover.close();
  }

  function wireColorPopover() {
    var btn = $("currentSwatchBtn");
    colorPopover = createPopover({
      pop: $("colorPopover"),
      tileSelector: ".color-pop-tile",
      trigger: btn,
      build: buildColorPopoverTiles,
      activate: activateColorPopTile
    });
    btn.addEventListener("mousedown", function (e) {
      if (e.button !== 0 || !state.uiCompact) return;
      if (colorPopover.isOpen()) { colorPopover.close(); return; }
      colorPopover.start(e);
    });
    btn.addEventListener("click", function (e) {
      if (e.detail !== 0 || !state.uiCompact) return;
      colorPopover.keyboardOpen(btn.getBoundingClientRect());
    });
  }

  function defaultDimsForPreset(key) {
    if (key === "roundedRect") return { width: 100, height: 60, linked: false };
    return { width: DEFAULT_SIZE, height: DEFAULT_SIZE, linked: true };
  }

  function setPreset(key) {
    if (key === state.preset) {
      renderPresets();
      return;
    }
    if (state.preset) {
      state.presetDims[state.preset] = { width: state.width, height: state.height, linked: state.dimensionsLinked };
    }
    state.preset = key;
    var dims = state.presetDims[key];
    if (!dims) {
      /* First use of this shape: Rounded Rect starts as a wide rectangle,
         every other shape inherits the size currently in the panel. */
      dims = key === "roundedRect"
        ? defaultDimsForPreset(key)
        : { width: state.width, height: state.height, linked: state.dimensionsLinked };
      state.presetDims[key] = dims;
    }
    state.width = clamp(dims.width, 1, 200);
    state.height = clamp(dims.height, 1, 200);
    state.dimensionsLinked = !!dims.linked;
    if (key === "roundedRect") state.radius = DEFAULT_RADIUS;
    renderPresets();
    renderSliders();
    saveSettings();
  }

  function updateModeChip() {
    var chip = $("modeChip");
    if (!chip) return;
    var isFill = state.mode === "fill";
    var next = isFill ? "Stroke" : "Fill";
    /* The circle inherits the chosen colour from --preview on #shapePicker. */
    chip.innerHTML = isFill
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7" fill="currentColor" stroke="none"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="5.8" fill="none" stroke="currentColor" stroke-width="2.6"/></svg>';
    var tip = "Paint mode: " + (isFill ? "Fill" : "Stroke") + " \u2014 click to switch to " + next;
    chip.setAttribute("data-tip", tip);
    chip.setAttribute("aria-label", tip);
  }

  function renderModes() {
    $$("#modeRow button").forEach(function (btn) {
      btn.classList.toggle("active", btn.getAttribute("data-mode") === state.mode);
    });
    updateModeChip();
  }

  function setMode(mode) {
    if (mode !== "fill" && mode !== "stroke") return;
    state.mode = mode;
    renderModes();
    renderPresets();
    saveSettings();
  }

  function renderSwatches() {
    var row = $("swatchRow");
    row.innerHTML = "";
    COLOR_SWATCHES.forEach(function (sw) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "swatch" + (sameColor(state.color, sw.color) ? " active" : "");
      btn.setAttribute("data-tip", sw.name);
      btn.setAttribute("data-color", sw.color.join(","));
      btn.style.background = rgb01(sw.color);
      btn.addEventListener("click", function () { setColor(sw.color.slice(0)); });
      row.appendChild(btn);
    });
    updateSwatchScroll();
    updatePreviewColor();
  }

  function setColor(color) {
    state.color = [color[0], color[1], color[2]];
    updateHex();
    updatePreviewColor();
    renderPresets();
    saveSettings();
  }

  function renderSliders() {
    setDragValue("widthDrag", state.width, true);
    setDragValue("heightDrag", state.height, true);
    setDragValue("strokeDrag", state.stroke, true);
    setDragValue("opacityDrag", state.opacity, true);
    $("linkBtn").setAttribute("aria-pressed", state.dimensionsLinked ? "true" : "false");
  }

  function renderNaming() {
    if (document.activeElement !== $("nameField")) $("nameField").value = state.namingName;
    $("sideDropdown").value = state.sideMode;
    $("limbDropdown").value = state.limbMode;
  }

  function renderRig() {
    hideTooltip();
    var grid = $("rigGrid");
    grid.innerHTML = "";
    RIG_BUTTONS.forEach(function (def) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "rig-btn";
      btn.setAttribute("data-rig", def.id);
      btn.setAttribute("data-tip", def.hint);
      var img = document.createElement("img");
      img.setAttribute("data-kind", def.icon);
      img.alt = def.label;
      img.draggable = false;
      btn.appendChild(img);
      var overlay = document.createElement("span");
      overlay.className = "rig-overlay";
      btn.appendChild(overlay);
      btn.addEventListener("mouseenter", function () {
        hoveredRig = def.id;
        $("rigHint").textContent = rigHintFor(def, currentMods());
      });
      btn.addEventListener("mouseleave", function () {
        if (hoveredRig === def.id) hoveredRig = null;
        $("rigHint").textContent = "Hover a tool for actions.";
      });
      btn.addEventListener("click", function (e) { handleRigClick(def.id, e); });
      grid.appendChild(btn);
    });
    updateSolverHighlight(lastIkBlend);
    updateRigIcons();
  }

  function setStatus(text) {
    $("statusText").textContent = text || "";
    $("statusText").setAttribute("data-tip", text || "");
  }

  var lastIkBlend = null;

  function updateSolverHighlight(mode) {
    lastIkBlend = mode || null;
    $$(".rig-btn").forEach(function (btn) {
      var id = btn.getAttribute("data-rig");
      if (id !== "toik" && id !== "tofk") return;
      var active = (id === "toik" && mode === "ik") || (id === "tofk" && mode === "fk");
      var mixed = mode === "mixed";
      btn.classList.toggle("mode-active", !!active);
      btn.classList.toggle("mode-mixed", !!mixed);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
  }

  function setIkBlend(mode) {
    updateSolverHighlight(mode);
  }

  /* --------------------------------------------------------------------------
     Responsive layout
     -------------------------------------------------------------------------- */
  var UI_BASE_ZOOM = 1.15;          /* 100% SIZE is 15% larger than the old baseline */
  var PAGE1_ZOOM_FACTOR = 0.85;     /* Panel 1 (Rigging) sits at 85% of the suite pages at the same SIZE */
  var ROOMY_COLUMN_THRESHOLDS = { early: 680, balanced: 560, later: 420 };
  var COMPACT_COLUMN_THRESHOLDS = { early: 430, balanced: 340, later: 260 };
  var APP_CONTENT_MAX_WIDTH = 920;
  var APP_CONTENT_SIDE_PADDING = 20;
  var responsiveFrame = null;
  var headerPage = 1;
  var BRAND_WORDS = {
    1: ["Control", "Freaky"],
    2: ["Freaky", "Controls"],
    3: ["Freaky", "Controls"]
  };

  function normalizeColumnMode(value) {
    return (value === "early" || value === "later") ? value : "balanced";
  }

  function normalizeColumnLayout(value) {
    return (value === "one" || value === "two") ? value : "auto";
  }

  function roomyColumnThreshold() {
    return ROOMY_COLUMN_THRESHOLDS[state.uiColumnMode] || ROOMY_COLUMN_THRESHOLDS.balanced;
  }

  function compactColumnThreshold() {
    return COMPACT_COLUMN_THRESHOLDS[state.uiColumnMode] || COMPACT_COLUMN_THRESHOLDS.balanced;
  }

  var COLUMN_GLYPHS = {
    auto: '<span class="col-cycle-letter">A</span>',
    one: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="1.5" y="2" width="13" height="5" rx="1.3"/><rect x="1.5" y="9" width="13" height="5" rx="1.3"/></svg>',
    two: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="1.5" y="2" width="5.5" height="12" rx="1.3"/><rect x="9" y="2" width="5.5" height="12" rx="1.3"/></svg>'
  };

  function columnCycleTip(mode) {
    if (mode === "one") return "Columns: One column \u2014 click for two columns";
    if (mode === "two") return "Columns: Two columns \u2014 click for Auto";
    return "Columns: Auto \u2014 click for one column";
  }

  function updateColumnCycleButton() {
    var btn = $("columnCycleBtn");
    if (!btn) return;
    var mode = normalizeColumnLayout(state.uiColumnLayout);
    var glyph = $("columnCycleGlyph");
    if (glyph) glyph.innerHTML = COLUMN_GLYPHS[mode] || COLUMN_GLYPHS.auto;
    btn.classList.toggle("is-auto", mode === "auto");
    btn.classList.toggle("active", mode !== "auto");
    btn.setAttribute("aria-pressed", mode !== "auto" ? "true" : "false");
    var tip = columnCycleTip(mode);
    btn.setAttribute("data-tip", tip);
    btn.setAttribute("aria-label", tip);
  }

  function uiZoomForScale(scale) {
    return Math.round((scale / 100) * UI_BASE_ZOOM * 1000) / 1000;
  }

  function pageZoomFactor() {
    var page = document.body ? document.body.getAttribute("data-cf-page") : "1";
    return (page === "2" || page === "3") ? 1 : PAGE1_ZOOM_FACTOR;
  }

  function effectiveZoomForScale(scale) {
    return Math.round(uiZoomForScale(scale) * pageZoomFactor() * 10000) / 10000;
  }

  function effectiveWorkspaceWidth() {
    var scroll = document.querySelector(".app-scroll");
    if (!scroll) return 0;
    var scale = clamp(Math.round(num(state.uiScale, 100)), 55, 160);
    var zoom = Math.max(0.01, effectiveZoomForScale(scale));
    var panelWidth = scroll.clientWidth || document.documentElement.clientWidth || window.innerWidth || 0;
    var logicalWidth = panelWidth / zoom;
    if (logicalWidth > APP_CONTENT_MAX_WIDTH) logicalWidth = APP_CONTENT_MAX_WIDTH;
    return Math.max(0, logicalWidth - APP_CONTENT_SIDE_PADDING);
  }

  function updateLayoutColumns() {
    var content = $("appContent");
    var workspace = document.querySelector(".workspace");
    if (!content || !workspace) return;
    var mode = normalizeColumnLayout(state.uiColumnLayout);
    var single;
    if (mode === "one") {
      single = true;
    } else if (mode === "two") {
      single = false;
    } else {
      var compact = state.uiCompact === true;
      var breakpoint = compact ? compactColumnThreshold() : roomyColumnThreshold();
      single = effectiveWorkspaceWidth() < breakpoint;
    }
    workspace.classList.toggle("single", single);
    content.setAttribute("data-columns", single ? "1" : "2");
  }

  function setHeaderPage(page) {
    var n = (page === 2 || page === 3) ? page : 1;
    headerPage = n;
    var words = BRAND_WORDS[n] || BRAND_WORDS[1];
    var label = words.join(" ");
    var h1 = $("brandWordmark");
    if (h1 && h1.getAttribute("aria-label") !== label) {
      h1.innerHTML = "";
      words.forEach(function (word) {
        var span = document.createElement("span");
        span.className = "brand-word";
        span.textContent = word;
        h1.appendChild(span);
      });
      h1.setAttribute("aria-label", label);
    }
    updateHeaderFit();
  }

  function updateHeaderFit() {
    var topbar = document.querySelector(".topbar");
    if (!topbar) return;
    var logo = topbar.querySelector(".logo");
    var brand = topbar.querySelector(".brand");
    var copy = topbar.querySelector(".brand-copy");
    var wordmark = topbar.querySelector(".brand-wordmark");
    var actions = topbar.querySelector(".top-actions");
    if (!logo || !brand || !copy || !wordmark || !actions) return;
    /* Three states: normal single line, stacked two lines at a smaller size,
       then hidden below the smallest threshold. The header is unscaled and
       identical in roomy and compact, so measurements stay stable. */
    topbar.classList.remove("brand-stacked", "brand-hidden");
    var topStyle = window.getComputedStyle(topbar);
    var brandStyle = window.getComputedStyle(brand);
    var topGap = parseFloat(topStyle.columnGap || topStyle.gap) || 0;
    var brandGap = parseFloat(brandStyle.columnGap || brandStyle.gap) || 0;
    var sidePad = (parseFloat(topStyle.paddingLeft) || 0) + (parseFloat(topStyle.paddingRight) || 0);
    var available = topbar.clientWidth - sidePad;
    function neededWidth() {
      return logo.offsetWidth + brandGap + wordmark.scrollWidth + topGap + actions.offsetWidth;
    }
    if (neededWidth() <= available + 0.5) return;
    topbar.classList.add("brand-stacked");
    if (neededWidth() <= available + 0.5) return;
    topbar.classList.remove("brand-stacked");
    topbar.classList.add("brand-hidden");
  }

  function updateSwatchScroll() {
    var row = $("swatchRow");
    var prev = $("swatchPrevBtn");
    var next = $("swatchNextBtn");
    var strip = document.querySelector(".swatch-strip");
    if (!row || !prev || !next || !strip) return;
    if (strip.offsetParent === null) {
      prev.hidden = true;
      next.hidden = true;
      return;
    }
    var fullWidth = strip.clientWidth;
    var count = row.children.length;
    var rowStyle = window.getComputedStyle(row);
    var gap = parseFloat(rowStyle.columnGap || rowStyle.gap || "0") || 0;
    var sw = count ? row.children[0] : null;
    var swStyle = sw ? window.getComputedStyle(sw) : null;
    var minW = swStyle ? (parseFloat(swStyle.minWidth) || parseFloat(swStyle.width) || 26) : 26;
    var minContent = count * minW + Math.max(0, count - 1) * gap;
    var overflow = count > 0 && minContent > fullWidth + 1;
    prev.hidden = !overflow;
    next.hidden = !overflow;
    if (!overflow) {
      row.scrollLeft = 0;
      return;
    }
    updateSwatchArrows();
  }

  function updateSwatchArrows() {
    var row = $("swatchRow"), prev = $("swatchPrevBtn"), next = $("swatchNextBtn");
    if (!row || !prev || !next || prev.hidden) return;
    var max = Math.max(0, row.scrollWidth - row.clientWidth);
    prev.disabled = row.scrollLeft <= 1;
    next.disabled = row.scrollLeft >= max - 1;
  }

  function scrollSwatches(dir) {
    var row = $("swatchRow");
    if (!row) return;
    var step = Math.max(50, Math.round(row.clientWidth * 0.65));
    if (row.scrollBy) {
      try { row.scrollBy({ left: dir * step, behavior: "smooth" }); return; } catch (e) {}
    }
    row.scrollLeft += dir * step;
  }

  function refreshResponsiveLayout() {
    var content = $("appContent");
    if (content) {
      var scale = clamp(Math.round(num(state.uiScale, 100)), 55, 160);
      content.style.zoom = String(effectiveZoomForScale(scale));
    }
    updateLayoutColumns();
    updateHeaderFit();
    updateSwatchScroll();
  }

  function scheduleResponsiveLayout() {
    if (responsiveFrame !== null) return;
    responsiveFrame = window.requestAnimationFrame(function () {
      responsiveFrame = null;
      refreshResponsiveLayout();
    });
  }

  /* Compact shape card: the colour swatch chip lives inside #shapePicker;
     moving back to the colour row restores the roomy layout. */
  function syncCompactSwatch() {
    var content = $("appContent");
    var btn = $("currentSwatchBtn");
    var picker = $("shapePicker");
    var home = document.querySelector(".colors-panel .color-row");
    var strip = document.querySelector(".colors-panel .swatch-strip");
    if (!content || !btn || !picker || !home) return;
    if (content.classList.contains("compact")) {
      if (btn.parentNode !== picker) picker.appendChild(btn);
    } else if (btn.parentNode !== home) {
      if (strip && strip.parentNode === home) home.insertBefore(btn, strip);
      else home.appendChild(btn);
    }
  }

  function applyUiLayout() {
    var content = $("appContent");
    var workspace = document.querySelector(".workspace");
    if (!content || !workspace) return;
    var scale = clamp(Math.round(num(state.uiScale, 100)), 55, 160);
    state.uiScale = scale;
    var compact = state.uiCompact === true;
    content.style.zoom = String(effectiveZoomForScale(scale));
    content.classList.toggle("compact", compact);
    syncCompactSwatch();
    updateLayoutColumns();
    updateHeaderFit();
    updateColumnCycleButton();
    updateSwatchScroll();
    $("compactToggleBtn").classList.toggle("active", compact);
    $("compactToggleBtn").setAttribute("aria-pressed", compact ? "true" : "false");
    var colSelect = $("columnModeSelect");
    if (colSelect) colSelect.value = state.uiColumnMode;
    $("uiScaleSlider").value = String(scale);
    $("uiScaleValue").textContent = scale + "%";
    applyDragLabels(compact);
    updateModifierLabels();
    refreshTooltip();
  }

  function renderAll() {
    applyTheme(state.theme, false);
    renderPresets();
    renderModes();
    renderSwatches();
    renderSliders();
    renderNaming();
    renderRig();
    updateHex();
    updateModifierLabels();
    applyUiLayout();
  }

  /* --------------------------------------------------------------------------
     Settings persistence
     -------------------------------------------------------------------------- */
  var saveTimer = null;
  var saveInFlight = false;
  var savePending = false;

  function currentPresetDims() {
    var map = {};
    Object.keys(state.presetDims).forEach(function (key) { map[key] = state.presetDims[key]; });
    if (state.preset) map[state.preset] = { width: state.width, height: state.height, linked: state.dimensionsLinked };
    return map;
  }

  function settingsPayload() {
    return {
      preset: state.preset,
      size: state.width,
      width: state.width,
      height: state.height,
      dimensionsLinked: state.dimensionsLinked,
      presetDims: formatPresetDims(currentPresetDims()),
      stroke: state.stroke,
      opacity: state.opacity,
      namingName: state.namingName,
      sideMode: state.sideMode,
      limbMode: state.limbMode,
      mode: state.mode,
      fill: state.mode === "fill" ? "1" : "0",
      color: state.color,
      recentColors: formatRecentColors(state.recentColors),
      theme: state.theme,
      uiScale: state.uiScale,
      uiCompact: state.uiCompact,
      uiColumnMode: state.uiColumnMode,
      uiColumnLayout: state.uiColumnLayout
    };
  }

  function flushSettings() {
    if (saveInFlight) { savePending = true; return; }
    saveInFlight = true;
    callHost("saveSettings", settingsPayload()).catch(function () {}).then(function () {
      saveInFlight = false;
      if (savePending) {
        savePending = false;
        saveTimer = setTimeout(function () { saveTimer = null; flushSettings(); }, 0);
      }
    });
  }

  function saveSettings() {
    savePending = true;
    if (saveInFlight) return;
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(function () { saveTimer = null; flushSettings(); }, 250);
  }

  /* --------------------------------------------------------------------------
     Operation helpers
     -------------------------------------------------------------------------- */
  function setBusy(value) {
    busy = value;
    document.body.classList.toggle("busy", value);
    document.body.setAttribute("aria-busy", value ? "true" : "false");
    if (value) setStatus("Working...");
  }

  function handleResult(res, silent) {
    if (!res) {
      if (!silent) showMessage("CONTROL FREAKY", "After Effects did not return a result.");
      return false;
    }
    if (res.ok === false) {
      var text = res.error || "The operation could not be completed.";
      var detail = res.details || "";
      if (res.alerts && res.alerts.length) {
        text = res.alerts.map(function (a) { return a.message; }).join("\n\n");
        detail = res.alerts.map(function (a) { return a.details || ""; }).filter(function (d) { return !!d; }).join("\n\n");
      }
      if (!silent) showMessage((res.alerts && res.alerts[0] && res.alerts[0].title) || "CONTROL FREAKY", text, detail);
      if (res.selection) setStatus(res.selection);
      return false;
    }
    if (res.alerts && res.alerts.length) {
      if (!silent) {
        var okDetail = res.alerts.map(function (a) { return a.details || ""; }).filter(function (d) { return !!d; }).join("\n\n");
        showMessage(res.alerts[0].title || "CONTROL FREAKY", res.alerts.map(function (a) { return a.message; }).join("\n\n"), okDetail);
      }
    } else if (res.summary && !silent) {
      toast(res.summary);
    }
    if (res.selection) setStatus(res.selection);
    if (res.ikBlend !== undefined) setIkBlend(res.ikBlend);
    if (res.width !== undefined && res.preset) applyMatch(res);
    return true;
  }

  function run(action, payload, extra, silent) {
    if (busy) return Promise.resolve(null);
    setBusy(true);
    return callHost(action, payload, extra)
      .then(function (res) {
        handleResult(res, silent);
        return res;
      })
      .catch(function (err) {
        if (!silent) showMessage("CONTROL FREAKY", err && err.message ? err.message : String(err));
        return null;
      })
      .then(function (res) {
        setBusy(false);
        refreshSelection();
        return res;
      });
  }

  function refreshSelection() {
    if (!HAS_CEP || busy || polling || document.hidden) return;
    polling = true;
    callHost("status").then(function (res) {
      polling = false;
      if (res && res.ok) {
        if (res.selection) setStatus(res.selection);
        setIkBlend(res.ikBlend);
      }
    }).catch(function () { polling = false; });
  }

  function applyMatch(match) {
    state.width = num(match.width, state.width);
    state.height = num(match.height, state.height);
    state.stroke = num(match.stroke, state.stroke);
    state.opacity = num(match.opacity, state.opacity);
    state.radius = num(match.radius, state.radius);
    state.offsetX = num(match.offsetX, 0);
    state.offsetY = num(match.offsetY, 0);
    state.visualRotation = num(match.visualRotation, 0);
    state.visualScale = num(match.visualScale, 100);
    state.preset = match.preset || state.preset;
    state.mode = match.mode || state.mode;
    if (match.color && match.color.length >= 3) state.color = [match.color[0], match.color[1], match.color[2]];
    state.dimensionsLinked = match.dimensionsLinked === true;
    renderPresets();
    renderModes();
    renderSliders();
    updateHex();
    updatePreviewColor();
    saveSettings();
  }

  /* --------------------------------------------------------------------------
     Modifier preview labels
     -------------------------------------------------------------------------- */
  var MODS = { shift: false, alt: false, ctrl: false };
  var pointerInside = false;
  var keyPolling = false;
  var keyTimer = null;

  function applyMods(shift, alt, ctrl) {
    shift = !!shift; alt = !!alt; ctrl = !!ctrl;
    if (MODS.shift === shift && MODS.alt === alt && MODS.ctrl === ctrl) return;
    MODS.shift = shift; MODS.alt = alt; MODS.ctrl = ctrl;
    updateModifierLabels();
    try {
      document.dispatchEvent(new CustomEvent("cfmods", { detail: { shift: shift, alt: alt, ctrl: ctrl } }));
    } catch (e) {}
  }

  function modsFromEvent(e) {
    if (!e) return;
    applyMods(e.shiftKey, e.altKey, e.ctrlKey || e.metaKey);
  }

  function pollKeyState() {
    if (!pointerInside || keyPolling || busy || document.hidden) return;
    keyPolling = true;
    callHost("keyState").then(function (res) {
      keyPolling = false;
      if (pointerInside && res && res.ok && res.available) applyMods(res.shift, res.alt, res.ctrl);
    }).catch(function () { keyPolling = false; });
  }

  function startKeyPolling() {
    if (keyTimer) return;
    keyTimer = setInterval(pollKeyState, 220);
    pollKeyState();
  }

  function stopKeyPolling() {
    if (keyTimer) clearInterval(keyTimer);
    keyTimer = null;
  }

  function updateModifierLabels() {
    var compact = state.uiCompact === true;
    $("createBtn").textContent = compact ? "CREATE" : (MODS.shift && MODS.alt ? "CREATE EACH UNPARENTED" : MODS.shift ? "CREATE FOR EACH" : MODS.alt ? "CREATE UNPARENTED" : "CREATE CONTROLLERS");
    $("matchBtn").textContent = MODS.shift ? "MATCH ALL" : "MATCH";
    $("resetBtn").textContent = MODS.shift ? "RESET ALL" : "RESET";
    $("extractBtn").textContent = compact ? "EXTRACT" : (MODS.alt ? "REMOVE EXTRACTION" : "EXTRACT CONTROLS");
    updateRigIcons();
  }

  function readMods(e) {
    return {
      shift: !!(e && e.shiftKey),
      alt: !!(e && e.altKey),
      ctrl: !!(e && (e.ctrlKey || e.metaKey))
    };
  }

  document.addEventListener("keydown", function (e) {
    applyMods(e.shiftKey, e.altKey, e.ctrlKey || e.metaKey);
  });
  document.addEventListener("keyup", function (e) {
    applyMods(e.shiftKey, e.altKey, e.ctrlKey || e.metaKey);
  });

  /* --------------------------------------------------------------------------
     Drag fields
     -------------------------------------------------------------------------- */
  var DRAGS = {};
  var SHORT_DRAG_LABELS = { widthDrag: "W", heightDrag: "H", strokeDrag: "Str", opacityDrag: "O" };

  function applyDragLabels(compact) {
    Object.keys(DRAGS).forEach(function (key) {
      var c = DRAGS[key];
      if (!c || !c.labelEl) return;
      c.labelEl.textContent = compact ? c.shortLabel : c.fullLabel;
    });
  }

  function dragRound(c, value) {
    var p = Math.pow(10, c.decimals);
    return Math.round(value * p) / p;
  }

  function dragText(c, value) {
    if (c.decimals > 0) return fmt(value);
    return String(Math.round(value));
  }

  function updateDragVisual(c) {
    var pct = clamp((c.value - c.min) / (c.max - c.min), 0, 1) * 100;
    if (c.visualStyle === "indicator" && c.indicator) {
      c.indicator.style.left = pct + "%";
    } else if (c.fill) {
      if (c.min < 0 && c.max > 0) {
        var zero = clamp((0 - c.min) / (c.max - c.min), 0, 1) * 100;
        c.fill.style.left = Math.min(zero, pct) + "%";
        c.fill.style.width = Math.abs(pct - zero) + "%";
      } else {
        c.fill.style.left = "0%";
        c.fill.style.width = pct + "%";
      }
    }
    c.valueEl.innerHTML = "";
    var number = document.createElement("span");
    number.className = "drag-number";
    number.textContent = dragText(c, c.value);
    c.valueEl.appendChild(number);
    if (c.unit) {
      var unit = document.createElement("span");
      unit.className = "drag-unit";
      unit.textContent = c.unit;
      c.valueEl.appendChild(unit);
    }
    c.el.setAttribute("aria-valuemin", String(c.min));
    c.el.setAttribute("aria-valuemax", String(c.max));
    c.el.setAttribute("aria-valuenow", String(c.value));
    c.el.setAttribute("aria-valuetext", dragText(c, c.value) + (c.unit ? " " + c.unit : ""));
  }

  function setDragValue(id, value, silent) {
    var c = DRAGS[id];
    if (!c) return;
    var v = dragRound(c, clamp(num(value, c.value), c.min, c.max));
    var changed = v !== c.value;
    c.value = v;
    updateDragVisual(c);
    if (changed && !silent) c.onChange(v);
  }

  function enterDragEdit(id) {
    var c = DRAGS[id];
    if (!c || c.editing) return;
    c.editing = true;
    c.el.classList.add("editing");
    var input = document.createElement("input");
    input.type = "text";
    input.inputMode = "decimal";
    input.className = "drag-input";
    input.value = dragText(c, c.value);
    c.el.appendChild(input);
    c.valueEl.style.visibility = "hidden";
    input.focus();
    input.select();
    function finish(apply) {
      if (!c.editing) return;
      c.editing = false;
      c.el.classList.remove("editing");
      var text = input.value;
      if (input.parentNode) input.parentNode.removeChild(input);
      c.valueEl.style.visibility = "";
      if (apply) {
        var parsed = parseFloat(String(text).replace(/,/g, ".").replace(/[^0-9\.\-]/g, ""));
        if (isFinite(parsed)) setDragValue(id, parsed, false);
        else updateDragVisual(c);
      } else {
        updateDragVisual(c);
      }
      try { c.el.focus(); } catch (focusErr) {}
    }
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); finish(true); }
      else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); finish(false); }
    });
    input.addEventListener("blur", function () { finish(true); });
    input.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
  }

  function bindDrag(id, options) {
    var el = $(id);
    if (!el) return;
    var c = {
      el: el,
      min: num(el.getAttribute("data-min"), 0),
      max: num(el.getAttribute("data-max"), 100),
      step: num(el.getAttribute("data-step"), 1),
      decimals: parseInt(el.getAttribute("data-decimals"), 10) || 0,
      unit: el.getAttribute("data-unit") || "",
      label: el.getAttribute("data-label") || "",
      value: num(options.initial, 0),
      onChange: options.onChange || function () {},
      visualStyle: el.getAttribute("data-style") === "indicator" ? "indicator" : "fill",
      dragging: false,
      editing: false
    };
    if (c.visualStyle === "indicator") {
      el.innerHTML = '<span class="drag-indicator-layer"><span class="drag-center"></span><span class="drag-indicator"></span></span><span class="drag-label"></span><span class="drag-value"></span>';
      c.indicator = el.querySelector(".drag-indicator");
    } else {
      el.innerHTML = '<span class="drag-fill"></span><span class="drag-label"></span><span class="drag-value"></span>';
      c.fill = el.querySelector(".drag-fill");
    }
    c.valueEl = el.querySelector(".drag-value");
    var labelEl = el.querySelector(".drag-label");
    labelEl.textContent = c.label;
    c.labelEl = labelEl;
    c.fullLabel = c.label;
    c.shortLabel = SHORT_DRAG_LABELS[id] || c.label;
    el.setAttribute("aria-label", c.label);
    DRAGS[id] = c;

    function valueFromClientX(clientX) {
      var rect = el.getBoundingClientRect();
      var t = (clientX - rect.left) / Math.max(1, rect.width);
      return c.min + clamp(t, 0, 1) * (c.max - c.min);
    }

    function endMouseDrag() {
      if (!c.dragging) return;
      c.dragging = false;
      el.classList.remove("dragging");
      document.removeEventListener("mousemove", onMouseMove, true);
      document.removeEventListener("mouseup", onMouseUp, true);
      window.removeEventListener("blur", endMouseDrag);
    }

    function onMouseMove(e) {
      if (!c.dragging) return;
      e.preventDefault();
      setDragValue(id, valueFromClientX(e.clientX), false);
    }

    function onMouseUp(e) {
      if (e && e.button !== 0) return;
      endMouseDrag();
    }

    el.addEventListener("mousedown", function (e) {
      if (e.button !== 0 || c.editing) return;
      e.preventDefault();
      c.dragging = true;
      el.classList.add("dragging");
      document.addEventListener("mousemove", onMouseMove, true);
      document.addEventListener("mouseup", onMouseUp, true);
      window.addEventListener("blur", endMouseDrag);
      setDragValue(id, valueFromClientX(e.clientX), false);
    });

    el.addEventListener("contextmenu", function (e) {
      e.preventDefault();
      enterDragEdit(id);
    });
    el.addEventListener("dblclick", function (e) {
      if (e.target && e.target.closest && e.target.closest(".drag-value")) {
        e.preventDefault();
        enterDragEdit(id);
      }
    });
    el.addEventListener("keydown", function (e) {
      if (c.editing) return;
      var delta = 0;
      if (e.key === "ArrowRight" || e.key === "ArrowUp") delta = c.step;
      else if (e.key === "ArrowLeft" || e.key === "ArrowDown") delta = -c.step;
      else if (e.key === "PageUp") delta = c.step * 10;
      else if (e.key === "PageDown") delta = -c.step * 10;
      else if (e.key === "Home") { e.preventDefault(); setDragValue(id, c.min, false); return; }
      else if (e.key === "End") { e.preventDefault(); setDragValue(id, c.max, false); return; }
      if (!delta) return;
      e.preventDefault();
      if (e.shiftKey) delta *= 10;
      setDragValue(id, c.value + delta, false);
    });

    updateDragVisual(c);
  }

  function initControllerDrags() {
    bindDrag("widthDrag", {
      initial: state.width,
      onChange: function (v) {
        state.width = v;
        if (state.dimensionsLinked) {
          state.height = v;
          setDragValue("heightDrag", v, true);
        }
        saveSettings();
      }
    });
    bindDrag("heightDrag", {
      initial: state.height,
      onChange: function (v) {
        state.height = v;
        if (state.dimensionsLinked) {
          state.width = v;
          setDragValue("widthDrag", v, true);
        }
        saveSettings();
      }
    });
    bindDrag("strokeDrag", {
      initial: state.stroke,
      onChange: function (v) { state.stroke = v; saveSettings(); }
    });
    bindDrag("opacityDrag", {
      initial: state.opacity,
      onChange: function (v) { state.opacity = v; saveSettings(); }
    });
  }

  /* --------------------------------------------------------------------------
     Rig click handling
     -------------------------------------------------------------------------- */
  function handleRigClick(id, e) {
    var mods = readMods(e);
    if (id === "rigcreate") return handleRigCreate(mods);
    if (id === "toik") return run("switchSolver", {}, { direction: "toIK", matchOnly: mods.shift });
    if (id === "tofk") return run("switchSolver", {}, { direction: "toFK", matchOnly: mods.shift });
    if (id === "attachment") {
      return run("attachment", {}, { remove: mods.alt });
    }
    if (id === "jointpads") return run("jointPads", {}, { align: mods.shift });
    if (id === "parent") {
      var mode = mods.alt ? "unparent" : (mods.shift ? "chain" : "toLast");
      return run("parent", {}, { mode: mode });
    }
    if (id === "replace") {
      if (mods.ctrl) return run("replace", { state: state }, { action: "recolor", color: state.color });
      if (mods.shift) return run("replace", { state: state }, { action: "shape" });
      return openAppearance();
    }
    if (id === "tag") {
      var action = mods.alt ? "untag" : (mods.shift ? "tag" : "toggle");
      return run("tag", { state: state }, { action: action });
    }
  }

  function handleRigCreate(mods) {
    if (mods.alt) {
      return run("createIK", { state: state }, { mode: "remove" });
    }
    if (busy) return;
    setBusy(true);
    var action = mods.shift ? "duplicate" : "create";
    callHost("preflightIK", {}, { action: action }).then(function (pre) {
      setBusy(false);
      if (!pre || pre.ok === false) { handleResult(pre); return; }
      if (pre.kind === "error") { showMessage("CONTROL FREAKY", pre.message || "The selection is not compatible with this operation."); return; }

      if (pre.kind === "duplicate") {
        return openNamingModal({
          title: "DUPLICATE LIMB",
          message: "Naming only. Use Flip Art afterward if you want opposite-facing artwork.",
          naming: pre.naming,
          confirmLabel: "DUPLICATE"
        }).then(function (setup) {
          if (!setup) return;
          return run("createIK", { state: state }, { mode: "duplicate", setup: { name: setup.name, side: setup.side, limb: setup.limb, flip: false, includeAttachments: true } });
        });
      }

      if (pre.kind === "puppet") {
        return openNamingModal({
          title: "CREATE PUPPET IK",
          message: "Confirm the rig identity and choose which endpoint becomes the End IK control.",
          naming: pre.naming,
          confirmLabel: "CREATE PUPPET IK",
          showEnd: true,
          endOptions: pre.endOptions,
          defaultEndIndex: pre.defaultEndIndex,
          pins: pre.pins
        }).then(function (setup) {
          if (!setup) return;
          return run("createIK", { state: state }, { mode: "create", setup: { endIndex: setup.endIndex, naming: { name: setup.name, side: setup.side, limb: setup.limb } } });
        });
      }

      if (pre.kind === "layers" && !pre.confident) {
        return openNamingModal({
          title: "CREATE RIG",
          message: "CONTROL FREAKY could not identify every naming field with certainty. Confirm or change the rig identity.",
          naming: pre.naming,
          confirmLabel: "CREATE"
        }).then(function (naming) {
          if (!naming) return;
          return run("createIK", { state: state }, { mode: "create", naming: { name: naming.name, side: naming.side, limb: naming.limb } });
        });
      }

      return run("createIK", { state: state }, { mode: "create", naming: pre.naming });
    }).catch(function (err) {
      setBusy(false);
      showMessage("CONTROL FREAKY", err && err.message ? err.message : String(err));
    });
  }

  /* --------------------------------------------------------------------------
     Modals
     -------------------------------------------------------------------------- */
  var lastFocus = null;
  var FOCUSABLE_SELECTOR = 'button:not([disabled]):not([hidden]), [href], input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

  function visibleFocusable(root) {
    return $$(FOCUSABLE_SELECTOR, root).filter(function (el) {
      if (el.hidden) return false;
      if (el.closest && el.closest("[hidden]")) return false;
      return !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
    });
  }

  function anyModalOpen() {
    return $$(".overlay").some(function (overlay) { return !overlay.hidden; });
  }

  function openOverlay(id) {
    hideTooltip();
    lastFocus = document.activeElement;
    var overlay = $(id);
    overlay.hidden = false;
    var modal = overlay.querySelector(".modal") || overlay;
    var primary = modal.querySelector(".modal-actions .btn.primary");
    var target = primary || visibleFocusable(modal)[0] || modal;
    if (target === modal && !modal.hasAttribute("tabindex")) modal.setAttribute("tabindex", "-1");
    setTimeout(function () {
      if (overlay.hidden) return;
      try { target.focus(); } catch (err) {}
    }, 0);
  }
  function closeOverlay(id) {
    $(id).hidden = true;
    var focusBack = lastFocus;
    lastFocus = null;
    if (focusBack && focusBack.focus) { try { focusBack.focus(); } catch (err) {} }
  }

  var toastTimer = null;
  function toast(text) {
    var el = $("toast");
    el.textContent = text;
    var bar = document.querySelector(".topbar");
    var top = 46;
    if (bar) {
      var rect = bar.getBoundingClientRect();
      if (rect.bottom) top = Math.max(8, Math.round(rect.bottom + 6));
    }
    el.style.top = top + "px";
    el.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 2400);
  }

  function showMessage(title, body, details) {
    $("messageTitle").textContent = title || "CONTROL FREAKY";
    $("messageBody").textContent = body || "";
    var wrap = $("messageDetailsWrap");
    var box = $("messageDetails");
    var pre = $("messageDetailsText");
    if (wrap && box && pre) {
      var detailText = details == null ? "" : String(details);
      if (detailText) {
        pre.textContent = detailText;
        box.open = false;
        wrap.hidden = false;
      } else {
        pre.textContent = "";
        box.open = false;
        wrap.hidden = true;
      }
    }
    openOverlay("messageOverlay");
    $("messageOk").focus();
  }

  /* ---- Custom tooltips ---- */
  var tipTarget = null;
  var tipTimer = null;

  function hideTooltip() {
    var el = $("tooltip");
    if (el) el.hidden = true;
    if (tipTimer) clearTimeout(tipTimer);
    tipTimer = null;
    tipTarget = null;
  }

  function showTooltip(target) {
    var el = $("tooltip");
    if (!el || !target) return;
    var text = target.getAttribute("data-tip") || "";
    if (!text) { hideTooltip(); return; }
    el.textContent = text;
    el.hidden = false;
    el.style.left = "0px";
    el.style.top = "0px";
    var rect = target.getBoundingClientRect();
    var tw = el.offsetWidth, th = el.offsetHeight;
    var vw = window.innerWidth, vh = window.innerHeight;
    var x = rect.left + rect.width / 2 - tw / 2;
    var y = rect.bottom + 8;
    if (y + th > vh - 8) y = rect.top - th - 8;
    x = Math.max(8, Math.min(x, vw - tw - 8));
    y = Math.max(8, Math.min(y, vh - th - 8));
    el.style.left = x + "px";
    el.style.top = y + "px";
  }

  function scheduleTooltip(target) {
    if (!target) return;
    var el = $("tooltip");
    if (el && !el.hidden) {
      if (tipTimer) clearTimeout(tipTimer);
      tipTimer = null;
      tipTarget = target;
      showTooltip(target);
      return;
    }
    if (tipTarget === target) return;
    if (tipTimer) clearTimeout(tipTimer);
    tipTarget = target;
    tipTimer = setTimeout(function () {
      if (tipTarget === target) showTooltip(target);
    }, 320);
  }

  function refreshTooltip() {
    if (!tipTarget) return;
    var el = $("tooltip");
    if (el && !el.hidden) showTooltip(tipTarget);
  }

  function wireTooltips() {
    document.addEventListener("mouseover", function (e) {
      var target = e.target && e.target.closest ? e.target.closest("[data-tip]") : null;
      if (target) scheduleTooltip(target);
    });
    document.addEventListener("mouseout", function (e) {
      var from = e.target && e.target.closest ? e.target.closest("[data-tip]") : null;
      if (!from) return;
      var to = e.relatedTarget;
      if (to && to.closest && to.closest("[data-tip]")) return;
      hideTooltip();
    });
    document.addEventListener("focusin", function (e) {
      var target = e.target && e.target.closest ? e.target.closest("[data-tip]") : null;
      if (target) showTooltip(target);
    });
    document.addEventListener("focusout", hideTooltip);
    document.addEventListener("mousedown", hideTooltip);
    document.addEventListener("cfrefresh-tip", function (e) {
      if (tipTarget && e.detail && e.detail.target === tipTarget) refreshTooltip();
    });
    window.addEventListener("blur", hideTooltip);
  }

  /* ---- Naming / IK setup ---- */
  var namingResolve = null;
  var namingOptions = null;

  function openNamingModal(opts) {
    return new Promise(function (resolve) {
      namingResolve = resolve;
      namingOptions = opts || {};
      $("namingTitle").textContent = namingOptions.title || "CREATE RIG";
      $("namingMessage").textContent = namingOptions.message || "";
      $("namingName").value = (namingOptions.naming && namingOptions.naming.name) || "limb";
      $("namingSide").value = (namingOptions.naming && namingOptions.naming.side) || "None";
      $("namingLimb").value = (namingOptions.naming && namingOptions.naming.limb) || "None";
      $("namingConfirm").textContent = namingOptions.confirmLabel || "CREATE";
      $("namingEndWrap").hidden = !namingOptions.showEnd;

      if (namingOptions.showEnd) {
        var wrap = $("namingEndOptions");
        wrap.innerHTML = "";
        (namingOptions.endOptions || []).forEach(function (name, index) {
          var label = document.createElement("label");
          label.className = "radio-option";
          var radio = document.createElement("input");
          radio.type = "radio";
          radio.name = "cfEndChoice";
          radio.value = String(index);
          radio.checked = index === namingOptions.defaultEndIndex;
          radio.addEventListener("change", updateNamingChain);
          var span = document.createElement("span");
          span.textContent = name;
          label.appendChild(radio);
          label.appendChild(span);
          wrap.appendChild(label);
        });
        updateNamingChain();
      }

      openOverlay("namingOverlay");
      setTimeout(function () { $("namingName").focus(); $("namingName").select(); }, 30);
    });
  }

  function selectedEndIndex() {
    var checked = document.querySelector('input[name="cfEndChoice"]:checked');
    return checked ? parseInt(checked.value, 10) : (namingOptions && namingOptions.defaultEndIndex) || 0;
  }

  function updateNamingChain() {
    if (!namingOptions || !namingOptions.showEnd) return;
    var opts = namingOptions.endOptions || [];
    var idx = selectedEndIndex();
    var endName = opts[idx] || "";
    var startName = opts[idx === 0 ? 1 : 0] || "";
    var middle = namingOptions.pins ? namingOptions.pins.middle : "";
    $("namingChain").textContent = "Start      " + startName + "\nMiddle    " + middle + "\nEnd        " + endName;
  }

  function closeNaming(ok) {
    var resolve = namingResolve;
    var opts = namingOptions;
    namingResolve = null;
    namingOptions = null;
    closeOverlay("namingOverlay");
    if (!resolve) return;
    if (!ok) { resolve(null); return; }
    resolve({
      name: trim($("namingName").value) || "limb",
      side: $("namingSide").value || "None",
      limb: $("namingLimb").value || "None",
      endIndex: selectedEndIndex()
    });
  }

  /* ---- Appearance editor ---- */
  var appEditor = { open: false, original: null, layer: "", linked: true };

  function openAppearance() {
    if (busy) return;
    setBusy(true);
    callHost("getAppearance").then(function (res) {
      setBusy(false);
      if (!res || res.ok === false || !res.original) { handleResult(res); return; }
      appEditor.open = true;
      appEditor.original = res.original;
      appEditor.layer = res.layer || "Controller";
      appEditor.linked = Math.abs(res.original.width - res.original.height) < 0.01;
      $("appLayerName").textContent = appEditor.layer;
      $("appTitle").textContent = "EDIT APPEARANCE";
      $("appRadiusRow").hidden = res.original.preset !== "roundedRect";
      setEditorFields(res.original);
      openOverlay("appearanceOverlay");
    }).catch(function (err) {
      setBusy(false);
      showMessage("CONTROL FREAKY", err && err.message ? err.message : String(err));
    });
  }

  function setEditorFields(o) {
    o = o || {};
    setDragValue("appWidthDrag", o.width === undefined ? 30 : o.width, true);
    setDragValue("appHeightDrag", o.height === undefined ? 30 : o.height, true);
    setDragValue("appRadiusDrag", o.radius === undefined ? 14 : o.radius, true);
    setDragValue("appStrokeDrag", o.stroke === undefined ? 3 : o.stroke, true);
    setDragValue("appOpacityDrag", o.opacity === undefined ? 75 : o.opacity, true);
    setDragValue("appOffsetXDrag", o.offset && o.offset.length ? o.offset[0] : 0, true);
    setDragValue("appOffsetYDrag", o.offset && o.offset.length > 1 ? o.offset[1] : 0, true);
    setDragValue("appRotationDrag", o.visualRotation === undefined ? 0 : o.visualRotation, true);
    setDragValue("appScaleDrag", o.visualScale === undefined ? 100 : o.visualScale, true);
    $("appLinkBtn").setAttribute("aria-pressed", appEditor.linked ? "true" : "false");
  }

  function readEditorOptions() {
    var o = appEditor.original || {};
    var width = DRAGS.appWidthDrag ? DRAGS.appWidthDrag.value : 30;
    var height = DRAGS.appHeightDrag ? DRAGS.appHeightDrag.value : 30;
    var radius = DRAGS.appRadiusDrag ? DRAGS.appRadiusDrag.value : 0;
    return {
      preset: o.preset,
      width: width,
      height: height,
      radius: Math.min(radius, Math.min(width, height) / 2),
      stroke: DRAGS.appStrokeDrag ? DRAGS.appStrokeDrag.value : 3,
      opacity: DRAGS.appOpacityDrag ? DRAGS.appOpacityDrag.value : 75,
      color: o.color || state.color,
      mode: o.mode || state.mode,
      offset: [
        DRAGS.appOffsetXDrag ? DRAGS.appOffsetXDrag.value : 0,
        DRAGS.appOffsetYDrag ? DRAGS.appOffsetYDrag.value : 0
      ],
      visualRotation: DRAGS.appRotationDrag ? DRAGS.appRotationDrag.value : 0,
      visualScale: DRAGS.appScaleDrag ? DRAGS.appScaleDrag.value : 100,
      size: 30,
      scaleStroke: false
    };
  }

  var previewAppearance = debounce(function () {
    if (!appEditor.open) return;
    var options = readEditorOptions();
    callHost("applyAppearance", { options: options }).then(function (res) {
      if (res && res.ok === false) handleResult(res, true);
    }).catch(function () {});
  }, 140);

  function applyEditorLink(source) {
    if (!appEditor.linked) return;
    if (source === "width") {
      setDragValue("appHeightDrag", DRAGS.appWidthDrag.value, true);
    } else if (source === "height") {
      setDragValue("appWidthDrag", DRAGS.appHeightDrag.value, true);
    }
  }

  function initAppearanceDrags() {
    var defaults = {
      appWidthDrag: 30, appHeightDrag: 30, appRadiusDrag: 14,
      appStrokeDrag: 3, appOpacityDrag: 75, appOffsetXDrag: 0,
      appOffsetYDrag: 0, appRotationDrag: 0, appScaleDrag: 100
    };
    function changed(id, mirrorId) {
      return function (v) {
        if (appEditor.linked && mirrorId) setDragValue(mirrorId, v, true);
        previewAppearance();
      };
    }
    bindDrag("appWidthDrag", { initial: defaults.appWidthDrag, onChange: changed("appWidthDrag", "appHeightDrag") });
    bindDrag("appHeightDrag", { initial: defaults.appHeightDrag, onChange: changed("appHeightDrag", "appWidthDrag") });
    bindDrag("appRadiusDrag", { initial: defaults.appRadiusDrag, onChange: changed("appRadiusDrag") });
    bindDrag("appStrokeDrag", { initial: defaults.appStrokeDrag, onChange: changed("appStrokeDrag") });
    bindDrag("appOpacityDrag", { initial: defaults.appOpacityDrag, onChange: changed("appOpacityDrag") });
    bindDrag("appOffsetXDrag", { initial: defaults.appOffsetXDrag, onChange: changed("appOffsetXDrag") });
    bindDrag("appOffsetYDrag", { initial: defaults.appOffsetYDrag, onChange: changed("appOffsetYDrag") });
    bindDrag("appRotationDrag", { initial: defaults.appRotationDrag, onChange: changed("appRotationDrag") });
    bindDrag("appScaleDrag", { initial: defaults.appScaleDrag, onChange: changed("appScaleDrag") });
  }

  function closeAppearance(applyOriginal, silent) {
    var original = appEditor.original;
    appEditor.open = false;
    closeOverlay("appearanceOverlay");
    if (applyOriginal && original) {
      callHost("applyAppearance", { options: original }).then(function (res) {
        if (!silent && res && res.ok) toast("Appearance restored");
        refreshSelection();
      }).catch(function () {});
    } else {
      refreshSelection();
    }
  }

  function applyAppearanceNow() {
    var options = readEditorOptions();
    var original = appEditor.original;
    appEditor.open = false;
    closeOverlay("appearanceOverlay");
    setBusy(true);
    callHost("commitAppearance", { options: options, original: original }).then(function (res) {
      setBusy(false);
      if (handleResult(res) && res && res.ok) toast("Appearance applied");
    }).catch(function (err) {
      setBusy(false);
      showMessage("CONTROL FREAKY", err && err.message ? err.message : String(err));
    });
  }

  /* ---- Color picker modal ---- */
  var colorModal = { open: false, draft: [0, 0, 0], h: 0, s: 0, v: 0, drag: null };
  var colorDragEnd = function () {};

  function colorModalHexError(show) {
    var el = $("colorHexError");
    el.hidden = !show;
    if (show) el.textContent = "Enter a hex color like #28D7F4.";
  }

  function updateColorModalUi(syncHex) {
    if (syncHex !== false) $("colorHexInput").value = toHex(colorModal.draft);
    $("svField").style.background = rgb01(hsvToRgb(colorModal.h, 1, 1));
    $("svCursor").style.left = (colorModal.s * 100) + "%";
    $("svCursor").style.top = ((1 - colorModal.v) * 100) + "%";
    $("hueThumb").style.left = ((colorModal.h / 360) * 100) + "%";
    $("hueSlider").setAttribute("aria-valuenow", String(Math.round(colorModal.h)));
    $("colorPreview").style.background = rgb01(colorModal.draft);
    $$(".color-modal .modal-swatch").forEach(function (btn) {
      var parts = btn.getAttribute("data-color").split(",").map(parseFloat);
      btn.classList.toggle("active", sameColor(colorModal.draft, parts));
    });
  }

  function colorModalSetFromHsv(h, s, v, syncHex) {
    colorModal.h = ((h % 360) + 360) % 360;
    colorModal.s = clamp(s, 0, 1);
    colorModal.v = clamp(v, 0, 1);
    colorModal.draft = hsvToRgb(colorModal.h, colorModal.s, colorModal.v);
    updateColorModalUi(syncHex);
  }

  function colorModalSetFromRgb(rgb, syncHex) {
    colorModal.draft = [clamp(rgb[0], 0, 1), clamp(rgb[1], 0, 1), clamp(rgb[2], 0, 1)];
    var hsv = rgbToHsv(colorModal.draft);
    colorModal.h = hsv[0];
    colorModal.s = hsv[1];
    colorModal.v = hsv[2];
    updateColorModalUi(syncHex);
  }

  function colorToRgbString(color) {
    return color[0] + "," + color[1] + "," + color[2];
  }

  function renderColorModalSwatches() {
    var wrap = $("colorModalSwatches");
    wrap.innerHTML = "";
    COLOR_SWATCHES.forEach(function (sw) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "modal-swatch";
      btn.setAttribute("data-color", colorToRgbString(sw.color));
      btn.setAttribute("data-tip", sw.name);
      btn.setAttribute("aria-label", sw.name);
      btn.style.background = rgb01(sw.color);
      btn.addEventListener("click", function () {
        colorModalHexError(false);
        colorModalSetFromRgb(sw.color, true);
      });
      wrap.appendChild(btn);
    });

    var recentWrap = $("colorRecentRow");
    recentWrap.innerHTML = "";
    if (!state.recentColors.length) {
      var empty = document.createElement("span");
      empty.className = "software-note";
      empty.textContent = "No recent colors yet.";
      recentWrap.appendChild(empty);
      return;
    }
    state.recentColors.forEach(function (color) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "modal-swatch";
      btn.setAttribute("data-color", colorToRgbString(color));
      btn.setAttribute("data-tip", toHex(color));
      btn.setAttribute("aria-label", "Recent color " + toHex(color));
      btn.style.background = rgb01(color);
      btn.addEventListener("click", function () {
        colorModalHexError(false);
        colorModalSetFromRgb(color, true);
      });
      recentWrap.appendChild(btn);
    });
  }

  function rememberRecentColor(color) {
    state.recentColors = state.recentColors.filter(function (c) { return !sameColor(c, color); });
    state.recentColors.unshift(color.slice());
    if (state.recentColors.length > 8) state.recentColors.length = 8;
  }

  function openColorModal() {
    if (busy || colorModal.open) return;
    colorModal.open = true;
    colorModalHexError(false);
    $("colorCopyBtn").textContent = "COPY";
    renderColorModalSwatches();
    colorModalSetFromRgb(state.color, true);
    openOverlay("colorOverlay");
    setTimeout(function () {
      if (!colorModal.open) return;
      $("colorHexInput").focus();
      $("colorHexInput").select();
    }, 30);
  }

  function closeColorModal(commit) {
    if (!colorModal.open) return;
    colorDragEnd();
    colorModal.open = false;
    closeOverlay("colorOverlay");
    if (commit) {
      var color = colorModal.draft.slice();
      setColor(color);
      rememberRecentColor(color);
      saveSettings();
    }
  }

  function legacyCopyText(text) {
    return new Promise(function (resolve, reject) {
      try {
        var area = document.createElement("textarea");
        area.value = text;
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        var ok = document.execCommand("copy");
        document.body.removeChild(area);
        if (ok) resolve(); else reject(new Error("Copy failed"));
      } catch (err) { reject(err); }
    });
  }

  function copyTextToClipboard(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        return navigator.clipboard.writeText(text).catch(function () { return legacyCopyText(text); });
      }
    } catch (e) {}
    return legacyCopyText(text);
  }

  function bindColorModal() {
    var sv = $("svField"), hue = $("hueSlider"), hexInput = $("colorHexInput");
    var copyTimer = null;

    function svFromEvent(e) {
      var rect = sv.getBoundingClientRect();
      var s = clamp((e.clientX - rect.left) / Math.max(1, rect.width), 0, 1);
      var v = 1 - clamp((e.clientY - rect.top) / Math.max(1, rect.height), 0, 1);
      colorModalHexError(false);
      colorModalSetFromHsv(colorModal.h, s, v, true);
    }

    function hueFromEvent(e) {
      var rect = hue.getBoundingClientRect();
      var h = clamp((e.clientX - rect.left) / Math.max(1, rect.width), 0, 1) * 360;
      colorModalHexError(false);
      colorModalSetFromHsv(h, colorModal.s === 0 ? 1 : colorModal.s, colorModal.v === 0 ? 1 : colorModal.v, true);
    }

    function onMove(e) {
      if (colorModal.drag === "sv") svFromEvent(e);
      else if (colorModal.drag === "hue") hueFromEvent(e);
    }

    function endDrag() {
      if (!colorModal.drag) return;
      colorModal.drag = null;
      document.removeEventListener("mousemove", onMove, true);
      document.removeEventListener("mouseup", endDrag, true);
      window.removeEventListener("blur", endDrag);
    }
    colorDragEnd = endDrag;

    function startDrag(kind, e, apply) {
      if (e.button !== 0) return;
      e.preventDefault();
      colorModal.drag = kind;
      document.addEventListener("mousemove", onMove, true);
      document.addEventListener("mouseup", endDrag, true);
      window.addEventListener("blur", endDrag);
      apply(e);
    }

    sv.addEventListener("mousedown", function (e) { startDrag("sv", e, svFromEvent); });
    hue.addEventListener("mousedown", function (e) { startDrag("hue", e, hueFromEvent); });

    hue.addEventListener("keydown", function (e) {
      var delta = 0;
      if (e.key === "ArrowRight" || e.key === "ArrowUp") delta = e.shiftKey ? 10 : 1;
      else if (e.key === "ArrowLeft" || e.key === "ArrowDown") delta = e.shiftKey ? -10 : -1;
      else if (e.key === "Home") { e.preventDefault(); colorModalSetFromHsv(0, colorModal.s || 1, colorModal.v || 1, true); return; }
      else if (e.key === "End") { e.preventDefault(); colorModalSetFromHsv(360, colorModal.s || 1, colorModal.v || 1, true); return; }
      if (!delta) return;
      e.preventDefault();
      colorModalSetFromHsv(colorModal.h + delta, colorModal.s || 1, colorModal.v || 1, true);
    });

    hexInput.addEventListener("input", function () {
      var rgb = parseHexColor(hexInput.value);
      if (rgb) {
        colorModalHexError(false);
        colorModalSetFromRgb(rgb, false);
      } else if (trim(hexInput.value).replace(/^#/, "").length >= 6) {
        colorModalHexError(true);
      }
    });
    hexInput.addEventListener("blur", function () {
      if (!colorModal.open) return;
      if (!parseHexColor(hexInput.value)) {
        colorModalHexError(true);
        hexInput.value = toHex(colorModal.draft);
      }
    });
    hexInput.addEventListener("keydown", function (e) {
      if (e.key !== "Enter") return;
      e.preventDefault();
      e.stopPropagation();
      var rgb = parseHexColor(hexInput.value);
      if (!rgb) { colorModalHexError(true); return; }
      colorModalHexError(false);
      colorModalSetFromRgb(rgb, true);
      closeColorModal(true);
    });

    $("colorCopyBtn").addEventListener("click", function () {
      var btn = $("colorCopyBtn");
      copyTextToClipboard(toHex(colorModal.draft)).then(function () {
        btn.textContent = "COPIED";
        if (copyTimer) clearTimeout(copyTimer);
        copyTimer = setTimeout(function () {
          copyTimer = null;
          if (colorModal.open) btn.textContent = "COPY";
        }, 1200);
      }).catch(function () {
        toast("Could not copy the hex value");
      });
    });

    $("colorCloseBtn").addEventListener("click", function () { closeColorModal(false); });
    $("colorCancelBtn").addEventListener("click", function () { closeColorModal(false); });
    $("colorDoneBtn").addEventListener("click", function () { closeColorModal(true); });
  }

  /* ---- Theme modal ---- */
  function renderThemeSelect() {
    var select = $("themeSelect");
    if (!select) return;
    if (!select.options.length) {
      THEME_NAMES.forEach(function (name) {
        var opt = document.createElement("option");
        opt.value = name;
        opt.textContent = name;
        select.appendChild(opt);
      });
    }
    updateThemeUi();
  }

  function updateThemeUi() {
    var select = $("themeSelect");
    if (select && select.value !== state.theme) select.value = state.theme;
    var wrap = $("themeSwatches");
    if (!wrap) return;
    var t = THEMES[state.theme] || THEMES["Graphite"];
    wrap.innerHTML = "";
    [t.panel, t.section, t.control, t.accent, t.text].forEach(function (c) {
      var i = document.createElement("i");
      i.style.background = rgb01(c);
      wrap.appendChild(i);
    });
  }

  /* --------------------------------------------------------------------------
     Event wiring
     -------------------------------------------------------------------------- */
  function wireEvents() {
    wireTooltips();
    $("updateDownloadBtn").addEventListener("click", function () {
      var cfg = window.CF_CONFIG || {};
      var url = updateInfo && updateInfo.releaseUrl ? updateInfo.releaseUrl : cfg.releasesUrl;
      openExternal(url);
    });
    $("updateLaterBtn").addEventListener("click", function () {
      hideUpdateBanner();
    });
    var appEl = $("app");
    appEl.addEventListener("mouseenter", function (e) {
      pointerInside = true;
      modsFromEvent(e);
      startKeyPolling();
    });
    appEl.addEventListener("mousemove", function (e) {
      pointerInside = true;
      modsFromEvent(e);
    });
    appEl.addEventListener("mouseleave", function () {
      pointerInside = false;
      stopKeyPolling();
      applyMods(false, false, false);
    });

    wireShapePopover();
    $("shapePrevBtn").addEventListener("click", function () { stepPreset(-1); });
    $("shapeNextBtn").addEventListener("click", function () { stepPreset(1); });

    $("compactToggleBtn").addEventListener("click", function () { state.uiCompact = !state.uiCompact; applyUiLayout(); saveSettings(); });
    $("columnCycleBtn").addEventListener("click", function () {
      var mode = normalizeColumnLayout(state.uiColumnLayout);
      state.uiColumnLayout = mode === "auto" ? "one" : (mode === "one" ? "two" : "auto");
      updateLayoutColumns();
      updateColumnCycleButton();
      updateSwatchScroll();
      saveSettings();
    });
    $("columnModeSelect").addEventListener("change", function () {
      state.uiColumnMode = normalizeColumnMode(this.value);
      updateLayoutColumns();
      saveSettings();
    });
    window.addEventListener("resize", scheduleResponsiveLayout);
    if (window.ResizeObserver) {
      try {
        var scrollEl = document.querySelector(".app-scroll");
        var topbarEl = document.querySelector(".topbar");
        if (scrollEl) {
          var layoutObserver = new window.ResizeObserver(scheduleResponsiveLayout);
          layoutObserver.observe(scrollEl);
          if (topbarEl) layoutObserver.observe(topbarEl);
        }
      } catch (roErr) {}
    }
    if (document.fonts && document.fonts.ready && document.fonts.ready.then) {
      try { document.fonts.ready.then(scheduleResponsiveLayout); } catch (fontErr) {}
    }
    $("uiScaleSlider").addEventListener("input", function () {
      state.uiScale = parseInt($("uiScaleSlider").value, 10) || 100;
      applyUiLayout();
      saveSettings();
    });
    function resetUiScale() { state.uiScale = 100; applyUiLayout(); saveSettings(); }
    $("uiScaleSlider").addEventListener("dblclick", resetUiScale);
    $("uiScaleValue").addEventListener("dblclick", resetUiScale);

    renderThemeSelect();
    $("themeSelect").addEventListener("change", function () { applyTheme($("themeSelect").value); });
    $("themeBtn").addEventListener("click", function () {
      renderThemeSelect();
      renderSoftwareInfo();
      $("columnModeSelect").value = state.uiColumnMode;
      openOverlay("themeOverlay");
    });
    $("themeCloseBtn").addEventListener("click", function () { closeOverlay("themeOverlay"); });
    $("checkUpdatesBtn").addEventListener("click", manualCheckForUpdates);
    $("manualRetryBtn").addEventListener("click", manualCheckForUpdates);
    $("manualUpdateDownloadBtn").addEventListener("click", function () {
      var cfg = window.CF_CONFIG || {};
      var url = manualUpdateInfo && manualUpdateInfo.releaseUrl ? manualUpdateInfo.releaseUrl : cfg.releasesUrl;
      openExternal(url);
    });
    $("simulateUpdateBtn").addEventListener("click", simulateUpdate);

    $$("#modeRow button").forEach(function (btn) {
      btn.addEventListener("click", function () { setMode(btn.getAttribute("data-mode")); });
    });
    var modeChipBtn = $("modeChip");
    if (modeChipBtn) {
      modeChipBtn.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        setMode(state.mode === "fill" ? "stroke" : "fill");
      });
    }

    $("linkBtn").addEventListener("click", function () {
      state.dimensionsLinked = !state.dimensionsLinked;
      if (state.dimensionsLinked) {
        state.height = state.width;
      }
      renderSliders();
      saveSettings();
    });

    initControllerDrags();

    $("matchBtn").addEventListener("click", function (e) {
      var mods = readMods(e);
      run("match", { state: state }, { fullRecipe: mods.shift });
    });
    $("resetBtn").addEventListener("click", function (e) {
      var mods = readMods(e);
      if (mods.shift) resetAllSettings(); else resetControllerSettings();
    });

    bindColorModal();
    wireColorPopover();
    $("pickerBtn").addEventListener("click", openColorModal);
    $("hexLabel").addEventListener("click", openColorModal);
    $("swatchPrevBtn").addEventListener("click", function () { scrollSwatches(-1); });
    $("swatchNextBtn").addEventListener("click", function () { scrollSwatches(1); });
    $("swatchRow").addEventListener("scroll", updateSwatchArrows);

    $("nameField").addEventListener("input", function () {
      state.namingName = trim($("nameField").value) || "name";
      saveSettings();
    });
    $("nameField").addEventListener("blur", function () {
      $("nameField").value = state.namingName;
    });
    $("sideDropdown").addEventListener("change", function () {
      state.sideMode = $("sideDropdown").value;
      saveSettings();
    });
    $("limbDropdown").addEventListener("change", function () {
      state.limbMode = $("limbDropdown").value;
      saveSettings();
    });

    $("createBtn").addEventListener("click", function (e) {
      var mods = readMods(e);
      run("createControllers", { state: state }, { perLayer: mods.shift, noParent: mods.alt });
    });
    $("extractBtn").addEventListener("click", function (e) {
      var mods = readMods(e);
      run("extract", { state: state }, { remove: mods.alt });
    });

    /* Appearance editor */
    initAppearanceDrags();

    $("appLinkBtn").addEventListener("click", function () {
      appEditor.linked = !appEditor.linked;
      $("appLinkBtn").setAttribute("aria-pressed", appEditor.linked ? "true" : "false");
      if (appEditor.linked) {
        applyEditorLink("width");
        previewAppearance();
      }
    });
    $("appResetBtn").addEventListener("click", function () {
      if (!appEditor.original) return;
      setEditorFields(appEditor.original);
      previewAppearance();
    });
    $("appApplyBtn").addEventListener("click", applyAppearanceNow);
    $("appCancelBtn").addEventListener("click", function () { closeAppearance(true, false); });
    $("appCloseBtn").addEventListener("click", function () { closeAppearance(true, false); });

    /* Modal close buttons */
    $$("[data-close]").forEach(function (btn) {
      btn.addEventListener("click", function () { closeOverlay(btn.getAttribute("data-close")); });
    });
    $("messageOk").addEventListener("click", function () { closeOverlay("messageOverlay"); });
    $("namingCancel").addEventListener("click", function () { closeNaming(false); });
    $("namingConfirm").addEventListener("click", function () { closeNaming(true); });

    /* Backdrop + Escape */
    $$(".overlay").forEach(function (overlay) {
      overlay.addEventListener("mousedown", function (e) {
        if (e.target !== overlay) return;
        if (overlay.id === "appearanceOverlay") closeAppearance(true, false);
        else if (overlay.id === "namingOverlay") closeNaming(false);
        else if (overlay.id === "colorOverlay") closeColorModal(false);
        else if (overlay.id === "springyOverlay" && window.CF_SPRINGY) window.CF_SPRINGY.cancelModal();
        else if (overlay.id === "springyOverrideOverlay" && window.CF_SPRINGY) window.CF_SPRINGY.cancelOverride();
        else closeOverlay(overlay.id);
      });
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        if (!$("appearanceOverlay").hidden) { closeAppearance(true, false); return; }
        if (!$("colorOverlay").hidden) { closeColorModal(false); return; }
        if (!$("namingOverlay").hidden) { closeNaming(false); return; }
        if (!$("messageOverlay").hidden) { closeOverlay("messageOverlay"); return; }
        if (!$("springyOverrideOverlay").hidden) {
          if (window.CF_SPRINGY) window.CF_SPRINGY.cancelOverride();
          else closeOverlay("springyOverrideOverlay");
          return;
        }
        if (!$("springyOverlay").hidden) {
          if (window.CF_SPRINGY) window.CF_SPRINGY.cancelModal();
          else closeOverlay("springyOverlay");
          return;
        }
        if (!$("themeOverlay").hidden) { closeOverlay("themeOverlay"); }
        return;
      }
      if (e.key === "Tab") {
        var openOverlayEl = $$(".overlay").filter(function (overlay) { return !overlay.hidden; }).pop();
        if (!openOverlayEl) return;
        var items = visibleFocusable(openOverlayEl);
        if (!items.length) { e.preventDefault(); return; }
        var first = items[0], last = items[items.length - 1], active = document.activeElement;
        if (e.shiftKey) {
          if (active === first || !openOverlayEl.contains(active)) { e.preventDefault(); last.focus(); }
        } else if (active === last || !openOverlayEl.contains(active)) {
          e.preventDefault();
          first.focus();
        }
        return;
      }
    });
  }

  /* --------------------------------------------------------------------------
     Reset
     -------------------------------------------------------------------------- */
  function resetControllerSettings() {
    var dims = defaultDimsForPreset(state.preset);
    state.presetDims = {};
    state.presetDims[state.preset] = dims;
    state.width = dims.width;
    state.height = dims.height;
    state.stroke = DEFAULT_STROKE;
    state.opacity = DEFAULT_OPACITY;
    state.radius = DEFAULT_RADIUS;
    state.offsetX = 0;
    state.offsetY = 0;
    state.visualRotation = 0;
    state.visualScale = 100;
    state.dimensionsLinked = dims.linked;
    renderSliders();
    renderPresets();
    saveSettings();
    toast("Controller settings reset");
  }

  function resetAllSettings() {
    state.color = DEFAULT_COLOR.slice(0);
    state.mode = "fill";
    state.preset = "circle";
    state.presetDims = { circle: defaultDimsForPreset("circle") };
    state.dimensionsLinked = true;
    state.width = DEFAULT_SIZE;
    state.height = DEFAULT_SIZE;
    state.stroke = DEFAULT_STROKE;
    state.opacity = DEFAULT_OPACITY;
    state.radius = DEFAULT_RADIUS;
    state.offsetX = 0;
    state.offsetY = 0;
    state.visualRotation = 0;
    state.visualScale = 100;
    state.namingName = "name";
    state.sideMode = "Auto";
    state.limbMode = "Auto";
    renderAll();
    updateHex();
    saveSettings();
    toast("All creation settings reset");
  }

  /* --------------------------------------------------------------------------
     Bootstrap
     -------------------------------------------------------------------------- */
  function applyBootstrapState(s) {
    state.preset = s.preset && window.CF_PREVIEWS[s.preset] ? s.preset : "circle";
    state.color = (s.color && s.color.length >= 3) ? [num(s.color[0], DEFAULT_COLOR[0]), num(s.color[1], DEFAULT_COLOR[1]), num(s.color[2], DEFAULT_COLOR[2])] : DEFAULT_COLOR.slice(0);
    state.recentColors = parseRecentColors(s.recentColors);
    state.presetDims = parsePresetDims(s.presetDims);
    state.mode = (s.mode === "fill" || s.mode === "stroke") ? s.mode : "stroke";
    var bootWidth = clamp(num(s.width, num(s.size, DEFAULT_SIZE)), 1, 200);
    var bootHeight = clamp(num(s.height, bootWidth), 1, 200);
    state.width = bootWidth;
    state.height = bootHeight;
    state.stroke = clamp(num(s.stroke, DEFAULT_STROKE), 0, 50);
    state.opacity = clamp(num(s.opacity, DEFAULT_OPACITY), 1, 100);
    state.namingName = s.namingName || "name";
    state.sideMode = s.sideMode || "Auto";
    state.limbMode = s.limbMode || "Auto";
    state.theme = normalizeThemeName(s.theme);
    if (s.dimensionsLinked === undefined || s.dimensionsLinked === null) state.dimensionsLinked = Math.abs(bootWidth - bootHeight) < 0.01;
    else state.dimensionsLinked = s.dimensionsLinked === true || s.dimensionsLinked === "1" || s.dimensionsLinked === 1;
    state.presetDims[state.preset] = { width: state.width, height: state.height, linked: state.dimensionsLinked };
    state.uiScale = clamp(Math.round(num(s.uiScale, 100)), 55, 160);
    state.uiCompact = s.uiCompact === true || s.uiCompact === "1" || s.uiCompact === 1;
    state.uiColumnMode = normalizeColumnMode(s.uiColumnMode);
    state.uiColumnLayout = normalizeColumnLayout(s.uiColumnLayout);
  }

  function boot() {
    renderAll();
    callHost("bootstrap").then(function (res) {
      if (res && res.ok && res.state) {
        applyBootstrapState(res.state);
        renderAll();
        updateHex();
        applyUiLayout();
        setStatus(res.selection || "");
        if (res.ikBlend !== undefined) setIkBlend(res.ikBlend);
        appVersion = res.version || (window.CF_CONFIG && window.CF_CONFIG.version) || "";
        checkForUpdates(appVersion);
      } else if (res && res.error) {
        showMessage("CONTROL FREAKY", res.error);
      }
    }).catch(function (err) {
      setStatus("After Effects host not connected. Open the panel inside After Effects.");
      if (HAS_CEP) showMessage("CONTROL FREAKY", err && err.message ? err.message : String(err));
    });

    setInterval(refreshSelection, 1600);
    window.addEventListener("focus", refreshSelection);
  }

  function getExtensionPath() {
    if (!HAS_CEP) return "";
    try {
      var p = cs.getSystemPath(SystemPath.EXTENSION);
      return p ? String(p) : "";
    } catch (err) {
      return "";
    }
  }

  /* Minimal bridge for the suite pages module (js/suite.js). */
  window.CF_BRIDGE = {
    callHost: callHost,
    toast: toast,
    showMessage: showMessage,
    setHeaderPage: setHeaderPage,
    refreshLayout: refreshResponsiveLayout,
    getExtensionPath: getExtensionPath,
    getMods: function () { return { shift: MODS.shift, alt: MODS.alt, ctrl: MODS.ctrl }; }
  };

  document.addEventListener("DOMContentLoaded", function () {
    wireEvents();
    boot();
  });
})();
