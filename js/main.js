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
    "Durge": {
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
    "Dark Fantasy": "Durge", "Dark Urge": "Durge",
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
  var PRESET_DIMS_MIGRATION_KEY = "cfPresetDimsDefaultsV1";
  var UI_SCALE_REBASE_KEY = "cfUiScaleRebase100V1";

  var PRESET_KEYS = ["circle", "roundedRect", "arrowCross", "arrowDouble", "arrowRound", "arrow", "eye", "mouth", "head", "hand", "foot", "settings"];
  var PREVIEW_SCALE = { foot: 1.22, arrowDouble: 1.14 };

  var RIG_BUTTONS = [
    { id: "rigcreate", icon: "rigcreate", label: "Create Rig",
      hint: "Create an IK/FK rig on the selection",
      shiftLabel: "Duplicate Limb", shiftHint: "Duplicate the selected limb",
      altLabel: "Remove Rig", altHint: "Remove the rig from the selection",
      shiftBadge: "copy", altDestructive: true },
    { id: "toik", icon: "solverik", label: "Work in IK",
      hint: "Preserve pose and switch limb to IK",
      shiftLabel: "Match FK to IK", shiftHint: "Match FK to IK without switching" },
    { id: "tofk", icon: "solverfk", label: "Work in FK",
      hint: "Preserve pose and switch limb to FK",
      shiftLabel: "Match IK to FK", shiftHint: "Match IK to FK without switching" },
    { id: "attachment", icon: "attachmentpin", label: "Attachment",
      hint: "Attach selected artwork to its controller",
      altLabel: "Remove Attachment", altHint: "Remove the selected attachment", altDestructive: true },
    { id: "jointpads", icon: "jointpads", label: "Joint Pads",
      hint: "Create joint pads on the selected limb",
      shiftLabel: "Align Anchor", shiftHint: "Align the anchor to the target pad",
      shiftIcon: "anchoralign" },
    { id: "parent", icon: "parent", label: "Parenting",
      hint: "Parent selection to the last selected layer",
      shiftLabel: "Chain Layers", shiftHint: "Chain selected layers, path points or puppet pins", shiftIcon: "chain",
      altLabel: "Unparent", altHint: "Unparent selected layers", altIcon: "unparent" },
    { id: "replace", icon: "replace", label: "Appearance",
      hint: "Edit this controller's appearance",
      shiftLabel: "Replace Shapes", shiftHint: "Replace shapes with current style", shiftIcon: "replacepen",
      ctrlLabel: "Recolor Controllers", ctrlHint: "Recolor selected controllers", ctrlColor: true },
    { id: "tag", icon: "visibility", label: "Controllers",
      hint: "Show or hide selected controllers",
      shiftLabel: "Tag Controllers", shiftHint: "Tag selected controllers", shiftIcon: "tag",
      altLabel: "Untag Controllers", altHint: "Untag selected controllers", altIcon: "tag", altDestructive: true }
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
    uiScaleAuto: true,
    uiManualScale: null,
    uiCompact: false,
    uiFooterHidden: false,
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
  var mockCurvyImportIndex = 0;
  function mockCurvyAutoNodes(points) {
    var list = points.map(function (p) { return { t: p[0], v: p[1] }; });
    var n = list.length, h = [], d = [], slopes = [], i;
    for (i = 0; i < n - 1; i++) {
      h[i] = Math.max(1e-6, list[i + 1].t - list[i].t);
      d[i] = (list[i + 1].v - list[i].v) / h[i];
    }
    if (n === 2) { slopes = [d[0], d[0]]; }
    else {
      slopes[0] = 0; slopes[n - 1] = 0;
      for (i = 1; i < n - 1; i++) {
        if (d[i - 1] * d[i] <= 0) slopes[i] = 0;
        else {
          var w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1];
          slopes[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
        }
      }
    }
    var out = [];
    for (i = 0; i < n; i++) {
      var prevDt = i > 0 ? list[i].t - list[i - 1].t : 0;
      var nextDt = i < n - 1 ? list[i + 1].t - list[i].t : 0;
      out.push({
        t: list[i].t, v: list[i].v,
        hi: i > 0 ? [prevDt / 3, slopes[i] * prevDt / 3] : [0, 0],
        ho: i < n - 1 ? [nextDt / 3, slopes[i] * nextDt / 3] : [0, 0]
      });
    }
    return out;
  }
  var mockCurvyImports = [
    { source: "Opacity", keys: 4, points: [[0, 0], [0.24, -0.08], [0.62, 1.12], [1, 1]] },
    { source: "Position", keys: 5, points: [[0, 0], [0.22, -0.12], [0.58, 1.12], [0.82, 0.97], [1, 1]] },
    { source: "Scale", keys: 3, points: [[0, 0], [0.5, 1.2], [1, 1]] },
    { source: "Rotation", keys: 2, simple: [0, 0, 0.58, 1] }
  ];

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
          uiScale: state.uiScale, uiScaleAuto: state.uiScaleAuto, uiManualScale: state.uiManualScale == null ? "" : state.uiManualScale, uiCompact: state.uiCompact, uiFooterHidden: state.uiFooterHidden, uiColumnMode: state.uiColumnMode, uiColumnLayout: state.uiColumnLayout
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
    if (action === "curvyApply") {
      var curvyCurve = payload.curve;
      if (!(curvyCurve instanceof Array) || curvyCurve.length < 4) {
        return Promise.resolve({ ok: false, error: "The Curvy curve is not valid.", selection: MOCK_SELECTION });
      }
      return mockOk({ summary: "Curvy applied to selected keyframes (preview)", eased: 2, properties: 1, skippedRoving: 0 });
    }
    if (action === "curvyApplyMulti") {
      var curvyNodes = payload.nodes;
      if (!(curvyNodes instanceof Array) || curvyNodes.length < 2 || curvyNodes.length > 12) {
        return Promise.resolve({ ok: false, error: "The Multi curve is not valid.", selection: MOCK_SELECTION });
      }
      var curvyInserted = Math.max(0, curvyNodes.length - 2);
      return mockOk({
        summary: curvyInserted > 0
          ? "Multi curve applied · " + curvyInserted + " key" + (curvyInserted === 1 ? "" : "s") + " inserted (preview)"
          : "Multi curve applied to 1 property (preview)",
        inserted: curvyInserted,
        replaced: 0,
        properties: 1,
        skippedRoving: 0,
        warnings: []
      });
    }
    if (action === "curvyImport") {
      var mockImp = mockCurvyImports[mockCurvyImportIndex % mockCurvyImports.length];
      mockCurvyImportIndex++;
      var mockImpNodes = mockImp.points
        ? mockCurvyAutoNodes(mockImp.points)
        : [
            { t: 0, v: 0, hi: [0, 0], ho: [mockImp.simple[0], mockImp.simple[1]] },
            { t: 1, v: 1, hi: [1 - mockImp.simple[2], 1 - mockImp.simple[3]], ho: [0, 0] }
          ];
      return mockOk({
        summary: "Loaded easing from " + mockImp.source + " · " + mockImp.keys + " keys (mock)",
        nodes: mockImpNodes,
        kind: mockImpNodes.length === 2 ? "simple" : "multi",
        source: mockImp.source,
        keyCount: mockImp.keys,
        warnings: []
      });
    }
    if (action === "curvyImportClipboard") {
      return mockOk({
        nodes: [
          { t: 0, v: 0, hi: [0, 0], ho: [0.25, 0.1] },
          { t: 1, v: 1, hi: [0.75, 0], ho: [0, 0] }
        ],
        kind: "simple",
        keyCount: 2,
        propertyCount: 1,
        propertyIndex: 0,
        warnings: []
      });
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
    if (action === "chainLayers") {
      if (payload.confirmed) return mockOk({ summary: payload.useNulls === false ? "Preview mode - controllers chained (mock)" : "Preview mode - nulls chained (mock)" });
      return mockOk({ summary: "Preview mode - Chain Layers applied (mock)" });
    }
    if (action === "parent" || action === "jointPads" || action === "attachment" || action === "tag" || action === "replace") {
      return mockOk({ summary: "Preview mode - " + action + " applied (mock)" });
    }
    if (action === "keymaster") {
      var kmOp = payload.op || "";
      if (kmOp === "stretchBegin") {
        return mockOk({ keyStretch: { points: [0, 0.5, 1], count: 3, span: 1 } });
      }
      if (kmOp === "stretchPreview") {
        return mockOk({ keyStretch: { applied: true, percent: payload.percent == null ? 100 : payload.percent, message: "" } });
      }
      return mockOk({ summary: "" });
    }
    if (action === "quickRenamer") {
      if (payload.op === "inspect") {
        return mockOk({ quickRenamer: { kind: "layers", count: 3, label: "3 selected layers", names: ["Arm_L", "UpperArm_L", "Hand_L"] } });
      }
      return mockOk({ summary: "" });
    }
    if (action === "sequenceLayers") {
      if (payload.op === "inspect") {
        return mockOk({ sequenceLayers: { count: 5, label: "5 selected layers" } });
      }
      return mockOk({ summary: "Sequenced 5 layers (" + (payload.offset || 3) + "f offset, step " + (payload.step || 1) + ")" });
    }
    if (action === "compPackager") {
      if (payload.op === "inspect") {
        return mockOk({
          compPackager: {
            comps: [
              { id: 101, name: "Main_Comp", width: 1920, height: 1080, duration: 12 },
              { id: 102, name: "Title_Card", width: 1920, height: 1080, duration: 4 },
              { id: 103, name: "End_Card", width: 1920, height: 1080, duration: 3 }
            ],
            compIds: [101, 102, 103],
            count: 3,
            label: "3 compositions selected",
            exportName: "Project",
            defaultFolder: "C:\\Users\\Preview\\Documents",
            legacy: {
              currentMajor: 27,
              currentYear: 2027,
              targets: [
                { major: 26, year: 2026, label: "AE 2026 (26.x)" },
                { major: 25, year: 2025, label: "AE 2025 (25.x)" }
              ]
            }
          }
        });
      }
      if (payload.op === "browse") {
        return mockOk({ compPackager: { cancelled: false, folder: "C:\\Users\\Preview\\Desktop" } });
      }
      if (payload.op === "package") {
        var cpName = String(payload.exportName || "Project").replace(/[\\\/:*?"<>|]/g, "_").replace(/^\s+|\s+$/g, "");
        var cpDest = String(payload.destination || "C:\\Users\\Preview\\Documents").replace(/[\\\/]+$/, "");
        var cpRoot = cpDest + "\\" + cpName;
        var cpOutput = cpRoot + "\\01 Project\\" + cpName + ".aep";
        var cpLegacyValue = String(payload.legacyTarget == null ? "" : payload.legacyTarget);
        var cpLegacyYear = cpLegacyValue === "26" ? "2026" : cpLegacyValue === "25" ? "2025" : "";
        var cpLegacyFile = cpLegacyYear ? cpName + "_AE" + cpLegacyYear + ".aep" : "";
        return mockOk({
          message: "Package created successfully.\n\n" + cpOutput + (cpLegacyFile ? "\n\nLegacy copy saved: 01 Project\\" + cpLegacyFile : ""),
          outputPath: cpOutput,
          exportName: cpName,
          rootPath: cpRoot,
          reportPath: cpRoot + "\\" + cpName + "_Package_Report.txt",
          warnings: 0,
          fontsUsed: 1,
          fontsCopied: payload.collectFonts ? 1 : 0,
          fontsMissing: 0,
          legacyCreated: !!cpLegacyFile,
          legacyPath: cpLegacyFile ? cpRoot + "\\01 Project\\" + cpLegacyFile : ""
        });
      }
      return mockOk({ summary: "Preview mode - Comp Packager (mock)" });
    }
    if (action === "dispatch") {
      if (payload.op === "inspect") {
        return mockOk({
          dispatch: {
            comps: [
              { id: 201, name: "Main_Comp", width: 1920, height: 1080, duration: 12, fps: 30 },
              { id: 202, name: "Title_Card", width: 1920, height: 1080, duration: 4, fps: 30 },
              { id: 203, name: "End_Card", width: 1920, height: 1080, duration: 3, fps: 30 }
            ],
            compIds: [201, 202, 203],
            count: 3,
            projectName: "Project",
            projectFolder: "C:\\Users\\Preview\\Documents\\Project\\01 Project",
            defaultFolder: "C:\\Users\\Preview\\Documents\\Project\\04 Output",
            defaultFolderKind: "package"
          }
        });
      }
      if (payload.op === "browse") {
        return mockOk({ dispatch: { cancelled: false, folder: "C:\\Users\\Preview\\Desktop\\Renders" } });
      }
      if (payload.op === "dispatch") {
        var dpCount = (payload.items && payload.items.length) || 0;
        var dpRender = payload.renderNow === true;
        var dpFolder = String(payload.folder || "");
        var dpItems = payload.items || [];
        var dpOutputs = [];
        for (var dpIdx = 0; dpIdx < dpItems.length; dpIdx++) {
          dpOutputs.push({ comp: String(dpItems[dpIdx].id), path: dpFolder + "\\" + String(dpItems[dpIdx].fileBase || "output") + (payload.preset && payload.preset.ext ? payload.preset.ext : ".mov") });
        }
        return mockOk({
          summary: dpRender
            ? ("Rendered " + dpCount + " composition" + (dpCount === 1 ? "" : "s"))
            : ("Queued " + dpCount + " composition" + (dpCount === 1 ? "" : "s") + " in Render Queue"),
          queued: dpCount,
          rendered: dpRender ? dpCount : 0,
          renderNow: dpRender,
          folder: dpFolder,
          outputs: dpOutputs,
          outputTemplates: [],
          renderTemplates: []
        });
      }
      return mockOk({ summary: "Preview mode - Dispatch (mock)" });
    }
    if (action === "trueComp") {
      if (payload.op === "inspect") {
        return mockOk({
          trueComp: {
            compIds: [301, 302, 303],
            compNames: ["Main_Comp"],
            selectedCount: 1,
            compCount: 5,
            folderCount: 2,
            footageCount: 1,
            defaultFolder: "Duplicated Comps"
          }
        });
      }
      if (payload.op === "duplicate") {
        var tcCopies = parseInt(payload.copies, 10) || 1;
        var tcComps = 5 * tcCopies;
        var tcSummary = "Duplicated " + tcComps + " comp" + (tcComps === 1 ? "" : "s");
        if (tcCopies > 1) tcSummary += " (" + tcCopies + " copies)";
        if (payload.updateExpressions !== false) tcSummary += " · 2 expressions updated";
        if (payload.groupFolder) tcSummary += " · in " + (payload.folderName || "Duplicated Comps") + (tcCopies > 1 ? "1" : "");
        return mockOk({
          summary: tcSummary,
          copies: tcCopies,
          comps: tcComps,
          folders: payload.groupFolder ? tcCopies : 0,
          topDuplicates: tcCopies,
          expressions: payload.updateExpressions !== false ? 2 : 0,
          expressionErrors: []
        });
      }
      return mockOk({ summary: "Preview mode - True Comp Duplicator (mock)" });
    }
    if (action === "trimPaths") {
      if (payload.op === "begin") {
        return mockOk({ trimPaths: { layerCount: 2, strokeCount: 2, skipped: 0, demoJoint: "sharp", strokeWidth: 8, mixedStrokes: false, start: 0, end: 100, offset: 0, multiple: "Simultaneously", taperOn: false, taperStartLength: 38, taperEndLength: 38, taperStartWidth: 0, taperEndWidth: 0, taperStartEase: 0, taperEndEase: 0 } });
      }
      if (payload.op === "preview") return mockOk({ trimPaths: { applied: true } });
      if (payload.op === "apply") return mockOk({ summary: "Trim Paths applied to 2 layers (mock)" });
      return mockOk({ summary: "" });
    }
    if (action === "arrow") {
      if (payload.op === "begin") {
        return mockOk({ arrow: { layerCount: 2, strokeCount: 2, skipped: 0, demoJoint: "sharp", strokeWidth: 8, startStyle: "none", endStyle: "Triangle", size: 4, dashOn: false, dash: 13, gap: 15, cap: "butt", marching: false, marchSpeed: 40 } });
      }
      if (payload.op === "preview") return mockOk({ arrow: { applied: true } });
      if (payload.op === "apply") return mockOk({ summary: "End Arrows applied to 2 layers (mock)" });
      return mockOk({ summary: "" });
    }
    return mockOk({ summary: "Preview mode - " + action + " (mock)" });
  }

  /* --------------------------------------------------------------------------
     Theme
     -------------------------------------------------------------------------- */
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
    if (persist !== false) {
      saveSettings();
      refreshThemeLayout();
    }
  }

  function refreshThemeLayout() {
    autoFitCache = null;
    cancelPendingResizeWork();
    refreshResponsiveLayout();
    updateDuCorners();
    /* The display face is only requested when the theme turns it on; remeasure
       once it has loaded so page heights use the real font metrics. */
    if (document.fonts && document.fonts.load) {
      try {
        document.fonts.load('16px "MedievalSharp"').then(function () {
          autoFitCache = null;
          cancelPendingResizeWork();
          refreshResponsiveLayout();
          updateDuCorners();
        }).catch(function () {});
      } catch (fontErr) {}
    }
  }

  /* --------------------------------------------------------------------------
     Updates
     -------------------------------------------------------------------------- */
  var UPDATE_MISSING_MESSAGE = "The downloaded update file is missing. It may have been moved or deleted.";
  var updateInfo = null;
  var appVersion = "";
  var updateCheckBusy = false;
  var updatePhase = "idle";
  var updateReady = null;
  var updateToken = 0;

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

  function renderBuildBadge() {
    var badge = $("buildBadge");
    if (!badge) return;
    var version = String(currentVersion() || "").replace(/^v/i, "");
    if (!version) return;
    var full = "Control Freaky " + version;
    badge.textContent = "v" + version;
    badge.setAttribute("data-tip", full);
    badge.setAttribute("aria-label", full);
  }

  function getUpdateBridge() {
    var bridge = window.CF_UPDATE_BRIDGE;
    return bridge && typeof bridge === "object" ? bridge : null;
  }

  function updateFileExists(filePath) {
    if (!filePath) return false;
    var bridge = getUpdateBridge();
    if (!bridge || typeof bridge.fileExists !== "function") return true;
    try { return !!bridge.fileExists(String(filePath)); } catch (e) { return false; }
  }

  function updatePlatformKey() {
    var plat = "";
    try { plat = String(navigator.platform || ""); } catch (e) {}
    if (!plat) { try { plat = String(navigator.userAgent || ""); } catch (e2) {} }
    if (/mac/i.test(plat)) return "macos";
    if (/win/i.test(plat)) return "windows";
    var bridge = getUpdateBridge();
    if (bridge && typeof bridge.platform === "function") {
      try {
        var bp = String(bridge.platform() || "");
        if (bp === "darwin") return "macos";
        if (bp === "win32") return "windows";
      } catch (e3) {}
    }
    return "windows";
  }

  function updateAssetFor(info) {
    var downloads = info && info.downloads && typeof info.downloads === "object" ? info.downloads : null;
    var asset = downloads ? downloads[updatePlatformKey()] : null;
    if (!asset || !asset.url) throw new Error("No update package is available for this platform.");
    if (!/^https:\/\//i.test(String(asset.url))) throw new Error("Update downloads must use HTTPS.");
    return asset;
  }

  function updateErrorText(err) {
    var message = err && err.message ? String(err.message) : String(err || "");
    if (!message || /failed to fetch|networkerror|load failed/i.test(message)) {
      return "Couldn't reach the update server. Check your connection and try again.";
    }
    return message;
  }

  function isUpdateBusy() {
    return updatePhase === "downloading" || updatePhase === "verifying";
  }

  function clearUpdateReadyState() {
    updateReady = null;
    if (updatePhase === "ready") updatePhase = "idle";
  }

  function pruneMissingReadyDownload() {
    if (updatePhase !== "ready" || !updateReady) return false;
    if (updateFileExists(updateReady.filePath)) return false;
    clearUpdateReadyState();
    var overlay = $("updateReadyOverlay");
    if (overlay && !overlay.hidden) closeOverlay("updateReadyOverlay");
    return true;
  }

  function hideUpdateBanner() {
    $("updateBanner").hidden = true;
  }

  function renderUpdateBar() {
    var banner = $("updateBanner");
    if (!banner) return;
    if (!updateInfo || !updateInfo.version) {
      banner.hidden = true;
      return;
    }
    if (updatePhase === "ready" && updateReady && !updateFileExists(updateReady.filePath)) {
      clearUpdateReadyState();
      var readyOverlay = $("updateReadyOverlay");
      if (readyOverlay && !readyOverlay.hidden) closeOverlay("updateReadyOverlay");
    }
    var title = $("updateTitle");
    var label = $("updateVersionLabel");
    var action = $("updateDownloadBtn");
    var dismiss = $("updateLaterBtn");
    var version = updateInfo.version;
    var busy = isUpdateBusy();
    if (busy) {
      if (title) title.textContent = updatePhase === "verifying" ? "Verifying update\u2026" : "Downloading update\u2026";
      if (label) label.textContent = "Control Freaky " + version;
      if (action) {
        action.textContent = updatePhase === "verifying" ? "Verifying\u2026" : "Downloading\u2026";
        action.disabled = true;
        action.setAttribute("aria-busy", "true");
      }
      if (dismiss) dismiss.disabled = true;
    } else if (updatePhase === "ready" && updateReady) {
      if (title) title.textContent = "Update ready";
      if (label) label.textContent = "Control Freaky " + version + " is ready to install.";
      if (action) {
        action.textContent = "Install update";
        action.disabled = false;
        action.removeAttribute("aria-busy");
      }
      if (dismiss) dismiss.disabled = false;
    } else {
      if (title) title.textContent = "Update available";
      if (label) label.textContent = "Version " + version;
      if (action) {
        action.textContent = "Download update";
        action.disabled = false;
        action.removeAttribute("aria-busy");
      }
      if (dismiss) dismiss.disabled = false;
    }
    if (action) action.setAttribute("data-tip", busy ? "Downloading and verifying the update" : (updatePhase === "ready" && updateReady ? "Open the verified installer" : "Download and verify the update"));
    if (dismiss) dismiss.setAttribute("data-tip", busy ? "Wait for the update to finish" : "Hide until you reopen the panel");
  }

  function showUpdateBanner(info) {
    if (!info || !info.version) return;
    if (!isUpdateBusy() && updateReady && updateReady.version !== info.version) clearUpdateReadyState();
    if (!isUpdateBusy() && updateInfo && updateInfo.version !== info.version) clearUpdateReadyState();
    updateInfo = info;
    if (updatePhase === "ready" && updateReady && !updateFileExists(updateReady.filePath)) {
      clearUpdateReadyState();
      var readyOverlay = $("updateReadyOverlay");
      if (readyOverlay && !readyOverlay.hidden) closeOverlay("updateReadyOverlay");
    }
    $("updateBanner").hidden = false;
    renderUpdateBar();
  }

  function showUpdateReadyModal() {
    if (!updateReady) return false;
    if (!updateFileExists(updateReady.filePath)) {
      failMissingReadyDownload();
      return false;
    }
    var version = updateReady.version || (updateInfo && updateInfo.version) || currentVersion();
    $("updateReadyMessage").textContent = "Control Freaky " + version + " is downloaded and verified.";
    $("updateReadyPath").textContent = updateReady.filePath;
    var failed = $("updateFailedOverlay");
    if (failed && !failed.hidden) closeOverlay("updateFailedOverlay");
    var overlay = $("updateReadyOverlay");
    if (overlay.hidden) openOverlay("updateReadyOverlay");
    else { try { $("updateReadyInstallBtn").focus(); } catch (eFocus) {} }
    return true;
  }

  function showUpdateFailedModal(message) {
    var readyOverlay = $("updateReadyOverlay");
    if (readyOverlay && !readyOverlay.hidden) closeOverlay("updateReadyOverlay");
    $("updateFailedMessage").textContent = message || "The update could not be downloaded.";
    var overlay = $("updateFailedOverlay");
    if (overlay.hidden) openOverlay("updateFailedOverlay");
    else { try { $("updateFailedRetryBtn").focus(); } catch (eFocus) {} }
  }

  function failMissingReadyDownload() {
    clearUpdateReadyState();
    var readyOverlay = $("updateReadyOverlay");
    if (readyOverlay && !readyOverlay.hidden) closeOverlay("updateReadyOverlay");
    var banner = $("updateBanner");
    if (banner) banner.hidden = false;
    renderUpdateBar();
    showUpdateFailedModal(UPDATE_MISSING_MESSAGE);
  }

  function updateReleaseUrl() {
    var cfg = window.CF_CONFIG || {};
    return (updateInfo && updateInfo.releaseUrl) || cfg.releasesUrl || "";
  }

  function openExternal(url) {
    if (!url) return;
    try {
      if (window.cep && window.cep.util && typeof window.cep.util.openURLInDefaultBrowser === "function") {
        window.cep.util.openURLInDefaultBrowser(url);
        return;
      }
    } catch (e) {}
    try {
      if (window.__adobe_cep__ && typeof window.__adobe_cep__.openURLInDefaultBrowser === "function") {
        window.__adobe_cep__.openURLInDefaultBrowser(url);
        return;
      }
    } catch (e2) {}
    var bridge = getUpdateBridge();
    if (bridge && typeof bridge.openUrlExternal === "function") {
      try {
        Promise.resolve(bridge.openUrlExternal(url)).then(function (ok) {
          if (ok === false) { try { window.open(url, "_blank"); } catch (eOpen) {} }
        }, function () {
          try { window.open(url, "_blank"); } catch (eOpen2) {}
        });
        return;
      } catch (e3) {}
    }
    try { window.open(url, "_blank"); } catch (e4) {}
  }

  function updateOpenRelease() {
    var url = updateReleaseUrl();
    if (!url) return;
    openExternal(url);
    if (!$("updateReadyOverlay").hidden) closeOverlay("updateReadyOverlay");
    if (!$("updateFailedOverlay").hidden) closeOverlay("updateFailedOverlay");
  }

  function updateReadyOpen() {
    if (!updateReady || !updateReady.filePath || !updateFileExists(updateReady.filePath)) {
      failMissingReadyDownload();
      return;
    }
    var bridge = getUpdateBridge();
    if (!bridge || typeof bridge.openInstaller !== "function") {
      showUpdateFailedModal("The installer could not be opened. Use Release Page or Show in Folder.");
      return;
    }
    var filePath = updateReady.filePath;
    try {
      Promise.resolve(bridge.openInstaller(filePath)).then(function (ok) {
        if (ok === false) throw new Error("The installer could not be opened.");
        if (!$("updateReadyOverlay").hidden) closeOverlay("updateReadyOverlay");
        toast("Installer opened. Fully quit and reopen After Effects after installing.");
      }).catch(function (err) {
        showUpdateFailedModal(updateErrorText(err));
      });
    } catch (err) {
      showUpdateFailedModal(updateErrorText(err));
    }
  }

  function updateReadyReveal() {
    if (!updateReady || !updateReady.filePath || !updateFileExists(updateReady.filePath)) {
      failMissingReadyDownload();
      return;
    }
    var bridge = getUpdateBridge();
    if (!bridge || typeof bridge.revealInFolder !== "function") {
      showUpdateFailedModal("The folder could not be opened. Use Release Page.");
      return;
    }
    try {
      Promise.resolve(bridge.revealInFolder(updateReady.filePath)).then(function (ok) {
        if (ok === false) throw new Error("The folder could not be opened.");
      }).catch(function (err) {
        showUpdateFailedModal(updateErrorText(err));
      });
    } catch (err) {
      showUpdateFailedModal(updateErrorText(err));
    }
  }

  function startUpdateDownload() {
    if (isUpdateBusy()) return;
    if (updatePhase === "ready" && updateReady) {
      if (!updateFileExists(updateReady.filePath)) {
        failMissingReadyDownload();
        return;
      }
      showUpdateReadyModal();
      return;
    }
    var token = ++updateToken;
    updatePhase = "downloading";
    updateReady = null;
    var failedOverlay = $("updateFailedOverlay");
    if (failedOverlay && !failedOverlay.hidden) closeOverlay("updateFailedOverlay");
    var banner = $("updateBanner");
    if (banner) banner.hidden = false;
    renderUpdateBar();
    var downloadVersion = "";
    fetchUpdateManifest().then(function (info) {
      if (token !== updateToken) return null;
      if (!info || !info.version) throw new Error("Invalid update manifest.");
      if (!versionIsNewer(info.version, currentVersion())) {
        updateInfo = info;
        clearUpdateReadyState();
        updatePhase = "idle";
        hideUpdateBanner();
        toast("Control Freaky v" + currentVersion() + " is up to date");
        return null;
      }
      updateInfo = info;
      downloadVersion = info.version;
      var asset = updateAssetFor(info);
      var bridge = getUpdateBridge();
      if (!bridge || typeof bridge.downloadUpdate !== "function") {
        throw new Error("In-panel updates are not available in this build. Use Release Page.");
      }
      var payload = {
        url: String(asset.url),
        sha256: asset.sha256 ? String(asset.sha256) : "",
        file: asset.file ? String(asset.file) : "",
        fileName: asset.file ? String(asset.file) : ""
      };
      return Promise.resolve(bridge.downloadUpdate(payload, function (phase) {
        if (token !== updateToken) return;
        if (phase === "verifying" && updatePhase === "downloading") {
          updatePhase = "verifying";
          renderUpdateBar();
        }
      })).then(function (result) {
        if (token !== updateToken) return null;
        if (!result || !result.filePath) throw new Error("The update file was not saved.");
        if (!updateFileExists(result.filePath)) throw new Error(UPDATE_MISSING_MESSAGE);
        updateReady = {
          version: downloadVersion || (updateInfo && updateInfo.version) || "",
          filePath: String(result.filePath),
          fileName: String(result.fileName || payload.fileName || ""),
          sha256: String(result.sha256 || payload.sha256 || "")
        };
        updatePhase = "ready";
        renderUpdateBar();
        if (anyModalOpen()) {
          toast("Update downloaded and verified. Click Install update to continue.");
        } else {
          showUpdateReadyModal();
        }
        return null;
      });
    }).catch(function (err) {
      if (token !== updateToken) return;
      updatePhase = "idle";
      updateReady = null;
      renderUpdateBar();
      var message = updateErrorText(err);
      if (anyModalOpen()) toast("Update failed: " + message);
      else showUpdateFailedModal(message);
    });
  }

  function onUpdateActionClick() {
    if (isUpdateBusy()) return;
    if (updatePhase === "ready") {
      if (!updateReady) {
        updatePhase = "idle";
        renderUpdateBar();
        return;
      }
      if (!updateFileExists(updateReady.filePath)) {
        failMissingReadyDownload();
        return;
      }
      showUpdateReadyModal();
      return;
    }
    startUpdateDownload();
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
    pruneMissingReadyDownload();
    fetchUpdateManifest()
      .then(function (info) {
        var cfg = window.CF_CONFIG || {};
        pruneMissingReadyDownload();
        if (!info || !info.version) return;
        if (!versionIsNewer(info.version, localVersion)) return;
        if (!info.releaseUrl && !cfg.releasesUrl) return;
        showUpdateBanner(info);
      })
      .catch(function () {});
  }

  /* Manual check from the header settings menu: progress toast, up-to-date
     toast, existing update banner when a newer release exists, or an error modal. */
  function checkUpdatesFromMenu() {
    if (updateCheckBusy || isUpdateBusy()) return;
    updateCheckBusy = true;
    var localVersion = currentVersion();
    pruneMissingReadyDownload();
    toast("Checking for updates\u2026");
    fetchUpdateManifest()
      .then(function (info) {
        pruneMissingReadyDownload();
        if (!info || !info.version) throw new Error("Invalid update manifest.");
        if (versionIsNewer(info.version, localVersion)) {
          showUpdateBanner(info);
        } else {
          updateInfo = info;
          clearUpdateReadyState();
          hideUpdateBanner();
          toast("Control Freaky v" + localVersion + " is up to date");
        }
      })
      .catch(function () {
        var btn = $("themeBtn");
        if (btn) { try { btn.focus(); } catch (e) {} }
        showMessage("CONTROL FREAKY", "Couldn't check for updates. Check your connection and try again.");
      })
      .then(function () {
        updateCheckBusy = false;
      });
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

  function rigSolversCurrent() {
    return lastIkBlend || "";
  }

  function rigLabelFor(def, mods) {
    if (def.id === "toik" || def.id === "tofk") {
      if (mods.shift) return def.shiftLabel || (def.id === "toik" ? "Match FK to IK" : "Match IK to FK");
      var mode = rigSolversCurrent();
      if (def.id === "toik") {
        if (mode === "ik") return "IK Mode";
        if (mode === "fk" || mode === "mixed") return "Switch to IK";
        return "Work in IK";
      }
      if (mode === "fk") return "FK Mode";
      if (mode === "ik" || mode === "mixed") return "Switch to FK";
      return "Work in FK";
    }
    if (mods.alt && def.altLabel) return def.altLabel;
    if (mods.ctrl && def.ctrlLabel) return def.ctrlLabel;
    if (mods.shift && def.shiftLabel) return def.shiftLabel;
    return def.label;
  }

  function rigHintFor(def, mods) {
    if (def.id === "toik" || def.id === "tofk") {
      var mode = rigSolversCurrent();
      if (mods.shift) {
        return def.id === "toik"
          ? "Match FK to IK without switching"
          : "Match IK to FK without switching";
      }
      if (def.id === "toik") {
        if (mode === "ik") return "IK mode is active";
        if (mode === "fk") return "Match and switch FK to IK";
        if (mode === "mixed") return "Match and switch mixed rig to IK";
        return "Preserve pose and switch limb to IK";
      }
      if (mode === "fk") return "FK mode is active";
      if (mode === "ik") return "Match and switch IK to FK";
      if (mode === "mixed") return "Match and switch mixed rig to FK";
      return "Preserve pose and switch limb to FK";
    }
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

  function rigSvgFor(kind) {
    return window.CF_RIG_SVG ? window.CF_RIG_SVG(kind) : "";
  }

  function syncRigIcon(icon, kind) {
    if (!icon) return;
    if (icon.getAttribute("data-kind") !== kind) {
      icon.setAttribute("data-kind", kind);
      icon.innerHTML = rigSvgFor(kind);
    }
  }

  function updateRigIcons() {
    var mods = currentMods();
    $$(".rig-btn").forEach(function (btn) {
      var def = RIG_BY_ID[btn.getAttribute("data-rig")];
      if (!def) return;
      var kind = rigIconKind(def, mods);
      var icon = btn.querySelector(".rig-svg-icon");
      syncRigIcon(icon, kind);
      if (icon) {
        var tint = (mods.ctrl && def.ctrlColor) ? rgb01(state.color) : "";
        if (icon.style.color !== tint) icon.style.color = tint;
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
        } else if (rigDestructive(def, mods)) {
          badgeKind = "remove";
        }
        if (badgeKind) {
          overlay.classList.add("show");
          overlay.appendChild(rigBadge(badgeKind));
        }
      }
      var labelEl = btn.querySelector(".rig-label");
      var labelText = rigLabelFor(def, mods);
      if (labelEl && labelEl.textContent !== labelText) labelEl.textContent = labelText;
      if (btn.getAttribute("aria-label") !== labelText) btn.setAttribute("aria-label", labelText);
      var hint = rigHintFor(def, mods);
      btn.setAttribute("data-tip", hint);
      if (hoveredRig === def.id) $("rigHint").textContent = helperPlainTextFor(btn, hint);
    });
    refreshTitleHint();
    refreshTooltip();
    refreshFooterHint();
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
      /* First use of a shape always starts from that shape's own default:
         Rounded Rect 100 x 60 unlinked, every other shape 35 x 35 linked.
         Later edits are remembered per shape in state.presetDims. */
      dims = defaultDimsForPreset(key);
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
    clearTitleHint();
    var grid = $("rigGrid");
    grid.innerHTML = "";
    RIG_BUTTONS.forEach(function (def) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "rig-btn";
      btn.setAttribute("data-rig", def.id);
      btn.setAttribute("data-tip", rigHintFor(def, currentMods()));
      btn.setAttribute("aria-label", rigLabelFor(def, currentMods()));
      var icon = document.createElement("span");
      icon.className = "rig-svg-icon";
      icon.setAttribute("data-kind", def.icon);
      icon.setAttribute("aria-hidden", "true");
      icon.innerHTML = rigSvgFor(def.icon);
      btn.appendChild(icon);
      var overlay = document.createElement("span");
      overlay.className = "rig-overlay";
      btn.appendChild(overlay);
      var label = document.createElement("span");
      label.className = "rig-label";
      label.textContent = rigLabelFor(def, currentMods());
      btn.appendChild(label);
      btn.addEventListener("mouseenter", function () {
        hoveredRig = def.id;
        $("rigHint").textContent = helperPlainTextFor(btn, rigHintFor(def, currentMods()));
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

  /* Footer status line: transient feedback (Working… / host error) takes
     priority; otherwise the footer shows contextual helper text on
     hover/focus when no in-place helper is visible (compact-first, no
     repetition of section-head / panel-title hints). */
  var footerStatusText = "";
  var footerHintTarget = null;
  var footerHintRaw = "";

  function renderStatusText() {
    var el = $("statusText");
    if (!el) return;
    if (footerStatusText) {
      el.classList.remove("is-hint");
      el.style.removeProperty("--cat");
      if (el.textContent !== footerStatusText) el.textContent = footerStatusText;
      el.setAttribute("data-tip", footerStatusText);
      return;
    }
    el.removeAttribute("data-tip");
    if (footerHintTarget && footerHintRaw) {
      el.classList.add("is-hint");
      var cat = "";
      try { cat = getComputedStyle(footerHintTarget).getPropertyValue("--cat"); } catch (e) {}
      cat = cat ? cat.trim() : "";
      if (cat) el.style.setProperty("--cat", cat);
      else el.style.removeProperty("--cat");
      var html = formatHelperHint(footerHintTarget, footerHintRaw);
      if (el.innerHTML !== html) el.innerHTML = html;
    } else {
      el.classList.remove("is-hint");
      el.style.removeProperty("--cat");
      el.textContent = "";
    }
  }

  function setStatus(text) {
    footerStatusText = text || "";
    renderStatusText();
  }

  function setFooterHint(target) {
    var raw = footerHintRawFor(target);
    if (!raw || !isFooterHintEligible(target)) { clearFooterHint(); return; }
    if (footerHintTarget === target && footerHintRaw === raw) return;
    footerHintTarget = target;
    footerHintRaw = raw;
    renderStatusText();
  }

  function clearFooterHint() {
    if (!footerHintTarget && !footerHintRaw) return;
    footerHintTarget = null;
    footerHintRaw = "";
    renderStatusText();
  }

  function refreshFooterHint(force) {
    if (!footerHintTarget) return;
    var target = footerHintTarget;
    var raw = footerHintRawFor(target);
    if (!raw || !isFooterHintEligible(target)) { clearFooterHint(); return; }
    if (!force && footerHintRaw === raw) return;
    footerHintRaw = raw;
    renderStatusText();
  }

  function syncFooterHint(target) {
    if (isFooterHintEligible(target)) setFooterHint(target);
    else clearFooterHint();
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
    if ($("rigGrid") && $("rigGrid").children.length) updateRigIcons();
  }

  /* --------------------------------------------------------------------------
     Responsive layout
     -------------------------------------------------------------------------- */
  /* Per-layout, per-page zoom factors at SIZE 100%.
     Vertical (<720 px): matches the compact suite layout and the 89 / 96 / 89 look.
     Wide (>=720 px): Panel 1 stays single-column; pages 2/3 use the wide row
     layout and all three natural heights line up (~820 px at 875 px wide). */
  var ZOOM_TABLE = {
    vertical: { "1": 0.870, "2": 1.104, "3": 1.0235 },
    wide: { "1": 1.007, "2": 1.2535, "3": 0.989 }
  };
  var WIDE_BREAKPOINT = 720;
  var SCALE_MIN = 72;
  var SCALE_MAX = 150;
  var AUTO_FIT_MAX = 130;
  var autoFitCache = null;
  var lastAutoFitPercent = 100;
  var responsiveFrame = null;
  var exactResizeTimer = null;
  var liveResizeBase = null;
  var lastExactLayoutSig = "";
  var lastExactAvail = 0;
  var lastExactZoom = 1;
  var lastExactPct = 100;
  var headerPage = 1;
  var BRAND_WORDS = {
    1: ["Control", "Freaky"],
    2: ["Freaky", "Controls"],
    3: ["Freaky", "Controls"]
  };

  /* Dormant settings fields (kept for saved-settings compatibility only). */
  function normalizeColumnMode(value) {
    return (value === "early" || value === "later") ? value : "balanced";
  }

  function normalizeColumnLayout(value) {
    return (value === "one" || value === "two") ? value : "auto";
  }

  function isWideLayout() {
    try {
      if (window.matchMedia) return window.matchMedia("(min-width: " + WIDE_BREAKPOINT + "px)").matches;
    } catch (e) {}
    return window.innerWidth >= WIDE_BREAKPOINT;
  }

  function zoomForPage(page, scale) {
    var layout = isWideLayout() ? "wide" : "vertical";
    var base = ZOOM_TABLE[layout][page] || ZOOM_TABLE[layout]["1"];
    return Math.round((scale / 100) * base * 10000) / 10000;
  }

  /* Panel 1 is single-column everywhere; two-column layout and its controls
     were removed. Keep the class/attribute hooks that styling relies on. */
  function updateLayoutColumns() {
    var content = $("appContent");
    var workspace = document.querySelector(".workspace");
    if (!content || !workspace) return;
    if (!workspace.classList.contains("single")) workspace.classList.add("single");
    if (content.getAttribute("data-columns") !== "1") content.setAttribute("data-columns", "1");
  }

  var wordmarkClone = null;
  var wordmarkTimer = null;

  function clearWordmarkSwap() {
    if (wordmarkClone && wordmarkClone.parentNode) wordmarkClone.parentNode.removeChild(wordmarkClone);
    wordmarkClone = null;
    var h = $("brandWordmark");
    if (h) h.classList.remove("wordmark-in");
    if (wordmarkTimer) clearTimeout(wordmarkTimer);
    wordmarkTimer = null;
  }

  function playWordmarkSwap(h1, oldHtml) {
    if (!h1 || !h1.parentNode) return;
    clearWordmarkSwap();
    var reduce = false;
    try { reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
    if (reduce) return;
    var clone = document.createElement("div");
    clone.className = "brand-wordmark wordmark-clone";
    clone.setAttribute("aria-hidden", "true");
    clone.innerHTML = oldHtml;
    h1.parentNode.appendChild(clone);
    wordmarkClone = clone;
    void h1.offsetWidth;
    clone.classList.add("wordmark-out");
    h1.classList.add("wordmark-in");
    wordmarkTimer = setTimeout(clearWordmarkSwap, 540);
  }

  function setHeaderPage(page) {
    var n = (page === 2 || page === 3) ? page : 1;
    headerPage = n;
    clearTitleHint();
    var words = BRAND_WORDS[n] || BRAND_WORDS[1];
    var label = words.join(" ");
    var h1 = $("brandWordmark");
    var changed = false;
    var oldHtml = "";
    if (h1 && h1.getAttribute("aria-label") !== label) {
      oldHtml = h1.innerHTML;
      changed = true;
      h1.innerHTML = "";
      words.forEach(function (word) {
        var span = document.createElement("span");
        span.className = "brand-word";
        span.textContent = word;
        h1.appendChild(span);
      });
      h1.setAttribute("aria-label", label);
    }
    if (changed) playWordmarkSwap(h1, oldHtml);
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

  /* Measures the natural heights of all three pages at a given scale percent
     (the per-layout/per-page zoom table multiplied by scale/100). Saves,
     clears and restores every inline height/spread value so it can be called
     repeatedly while solving auto-fit. */
  function measureNaturalPages(scalePercent) {
    var content = $("appContent"), ws = document.querySelector(".workspace");
    var ap = document.querySelector(".action-pad"), p2 = $("suitePage2"), p3 = $("suitePage3");
    var z1 = zoomForPage("1", scalePercent);
    var z2 = zoomForPage("2", scalePercent);
    var z3 = zoomForPage("3", scalePercent);
    var body = document.body;
    var saved = {
      page: body.getAttribute("data-cf-page") || "1",
      zoom: content.style.zoom,
      wsDisplay: ws.style.display,
      apDisplay: ap.style.display,
      p2Hidden: p2.hidden,
      p3Hidden: p3.hidden,
      p2Min: p2.style.minHeight,
      p3Min: p3.style.minHeight,
      p2Gap: p2.style.gap,
      p3Gap: p3.style.gap,
      p2Extra: p2.style.getPropertyValue("--cf-section-extra"),
      p3Extra: p3.style.getPropertyValue("--cf-section-extra"),
      apPad: ap.style.paddingBottom,
      grow: ws.style.getPropertyValue("--cf-p1-grow")
    };

    p2.style.minHeight = "";
    p3.style.minHeight = "";
    p2.style.gap = "";
    p3.style.gap = "";
    p2.style.setProperty("--cf-section-extra", "0px");
    p3.style.setProperty("--cf-section-extra", "0px");
    ap.style.paddingBottom = "";
    ws.style.setProperty("--cf-p1-grow", "0px");

    var style = window.getComputedStyle(content);
    var contentGap = parseFloat(style.rowGap || style.gap) || 0;

    body.setAttribute("data-cf-page", "1");
    content.style.zoom = String(z1);
    ws.style.display = "";
    ap.style.display = "";
    p2.hidden = true;
    p3.hidden = true;
    void content.offsetHeight;
    var h1Logical = ws.offsetHeight + contentGap + ap.offsetHeight;
    var compact = content.classList.contains("compact");
    var p1Panels = ws.querySelectorAll(".panel");
    var p1Blocks = compact ? 1 : 0;
    for (var pi = 0; pi < p1Panels.length; pi++) {
      if (p1Panels[pi].offsetHeight > 0) p1Blocks++;
    }
    if (!p1Blocks) p1Blocks = 1;

    body.setAttribute("data-cf-page", "2");
    content.style.zoom = String(z2);
    ws.style.display = "none";
    ap.style.display = "none";
    p2.hidden = false;
    p3.hidden = true;
    void p2.offsetHeight;
    var baseGap2 = parseFloat(window.getComputedStyle(p2).rowGap) || 0;
    var h2Logical = p2.offsetHeight;
    var count2 = p2.children.length;

    body.setAttribute("data-cf-page", "3");
    p2.hidden = true;
    p3.hidden = false;
    content.style.zoom = String(z3);
    void p3.offsetHeight;
    var baseGap3 = parseFloat(window.getComputedStyle(p3).rowGap) || 0;
    var h3Logical = p3.offsetHeight;
    var count3 = p3.children.length;

    body.setAttribute("data-cf-page", saved.page);
    content.style.zoom = saved.zoom;
    ws.style.display = saved.wsDisplay;
    ap.style.display = saved.apDisplay;
    p2.hidden = saved.p2Hidden;
    p3.hidden = saved.p3Hidden;
    p2.style.minHeight = saved.p2Min;
    p3.style.minHeight = saved.p3Min;
    p2.style.gap = saved.p2Gap;
    p3.style.gap = saved.p3Gap;
    if (saved.p2Extra) p2.style.setProperty("--cf-section-extra", saved.p2Extra); else p2.style.removeProperty("--cf-section-extra");
    if (saved.p3Extra) p3.style.setProperty("--cf-section-extra", saved.p3Extra); else p3.style.removeProperty("--cf-section-extra");
    ap.style.paddingBottom = saved.apPad;
    if (saved.grow) ws.style.setProperty("--cf-p1-grow", saved.grow); else ws.style.removeProperty("--cf-p1-grow");

    return {
      zoom1: z1, zoom2: z2, zoom3: z3,
      h1L: h1Logical, h2L: h2Logical, h3L: h3Logical,
      h1: h1Logical * z1, h2: h2Logical * z2, h3: h3Logical * z3,
      blocks: p1Blocks, compact: compact,
      baseGap2: baseGap2, baseGap3: baseGap3,
      count2: count2, count3: count3
    };
  }

  function autoFitKey(avail) {
    return [window.innerWidth, window.innerHeight, avail, isWideLayout() ? "w" : "v",
      state.uiCompact ? "c" : "r", state.theme || ""].join("|");
  }

  /* Solves the common auto-fit scale percent (72–130) so the tallest page plus
     content padding fills the .app-scroll viewport. Auto-fit stays capped at
     AUTO_FIT_MAX (130) even though the manual SIZE slider reaches 150.
     Bounded secant estimate then bisection refinement; cached for the current
     width/height/layout. */
  function solveAutoFitPercent(avail) {
    if (!(avail > 0)) return 100;
    var key = autoFitKey(avail);
    if (autoFitCache && autoFitCache.key === key) return autoFitCache.percent;

    function evalScale(pct) {
      var m = measureNaturalPages(pct);
      var maxZ = Math.max(m.zoom1, m.zoom2, m.zoom3);
      var goal = avail - 18 * maxZ - 2;
      var target = Math.max(m.h1, m.h2, m.h3);
      return { pct: pct, target: target, goal: goal, diff: target - goal };
    }

    var hiPct = AUTO_FIT_MAX, loPct = SCALE_MIN;
    var hiE = evalScale(hiPct);
    var chosen;
    if (hiE.diff <= 0) {
      chosen = hiPct;
    } else {
      var loE = evalScale(loPct);
      if (loE.diff >= 0) {
        chosen = loPct;
      } else {
        var curPct = loPct + (hiPct - loPct) * (0 - loE.diff) / (hiE.diff - loE.diff);
        curPct = clamp(curPct, loPct, hiPct);
        var curE = evalScale(curPct);
        var lo = loPct, hi = hiPct;
        /* Largest scale that does not overflow. Layout wrapping can jump the
           natural height between two very close scales, so never return a
           scale with diff > 0; keep the best fitting (diff <= 0) candidate. */
        var bestPct = loPct;
        if (curE.diff <= 0) { bestPct = curPct; lo = curPct; } else { hi = curPct; }
        var iter = 0;
        /* Keep searching while we overflow or are more than 1 px under. */
        while ((curE.diff > 0 || curE.diff < -1.0) && iter < 8 && (hi - lo) > 0.02) {
          var nextPct = (lo + hi) / 2;
          var nextE = evalScale(nextPct);
          curE = nextE;
          curPct = nextPct;
          if (nextE.diff <= 0) { bestPct = nextPct; lo = nextPct; } else { hi = nextPct; }
          iter++;
        }
        chosen = bestPct;
      }
    }
    chosen = clamp(Math.round(chosen * 100) / 100, SCALE_MIN, AUTO_FIT_MAX);
    autoFitCache = { key: key, percent: chosen };
    return chosen;
  }

  function updateScaleUi(activePercent) {
    var auto = state.uiScaleAuto !== false;
    var btn = $("scaleModeBtn");
    var ctrl = document.querySelector(".scale-control");
    var slider = $("uiScaleSlider");
    var value = $("uiScaleValue");
    var manualPct = clamp(Math.round(num(state.uiScale, 100)), SCALE_MIN, SCALE_MAX);
    var pct = auto ? Math.round(activePercent) : manualPct;
    if (ctrl) ctrl.hidden = auto;
    if (slider) {
      slider.min = String(SCALE_MIN);
      slider.max = String(SCALE_MAX);
      slider.value = String(manualPct);
    }
    if (value) value.textContent = pct + "%";
    if (btn) {
      btn.classList.toggle("active", !auto);
      btn.classList.toggle("is-auto", auto);
      btn.setAttribute("aria-pressed", !auto ? "true" : "false");
      var tip = auto
        ? "Size: Auto-fit (" + pct + "%) \u2014 click for manual SIZE slider"
        : "Size: Manual (" + pct + "%) \u2014 click for auto-fit";
      if (btn.getAttribute("data-tip") !== tip) {
        btn.setAttribute("data-tip", tip);
        btn.setAttribute("aria-label", tip);
        try { document.dispatchEvent(new CustomEvent("cfrefresh-tip", { detail: { target: btn } })); } catch (e) {}
      }
    }
  }

  /* Shared page height: solves auto-fit (or uses the manual scale), measures
     all three pages at their own zooms, then equalises them. The tallest page
     defines target. Panel 1 grows internally; shorter suite pages cap gap
     growth at +4 logical px and spread the remainder into section padding. */
  function syncEqualPageHeights() {
    var content = $("appContent");
    var workspace = document.querySelector(".workspace");
    var actionPad = document.querySelector(".action-pad");
    var page2 = $("suitePage2");
    var page3 = $("suitePage3");
    if (!content || !workspace || !actionPad || !page2 || !page3) return;

    var scroll = document.querySelector(".app-scroll");
    var avail = scroll ? scroll.clientHeight : 0;
    var auto = state.uiScaleAuto !== false;
    var scalePercent;
    if (auto) {
      scalePercent = solveAutoFitPercent(avail);
      lastAutoFitPercent = scalePercent;
    } else {
      scalePercent = clamp(Math.round(num(state.uiScale, 100)), SCALE_MIN, SCALE_MAX);
      state.uiScale = scalePercent;
    }

    var m = measureNaturalPages(scalePercent);
    var z1 = m.zoom1, z2 = m.zoom2, z3 = m.zoom3;
    var h1Logical = m.h1L, h2Logical = m.h2L, h3Logical = m.h3L;
    var target = Math.max(m.h1, m.h2, m.h3);
    var blocks = m.blocks;
    var baseGap2 = m.baseGap2, baseGap3 = m.baseGap3;
    var count2 = m.count2, count3 = m.count3;

    if (target > 0) {
      var leftoverLogical = Math.max(0, target / z1 - h1Logical);
      var growLogical = blocks ? leftoverLogical / (blocks * 2) : 0;
      workspace.style.setProperty("--cf-p1-grow", growLogical.toFixed(3) + "px");
      var p1HeightLogical = h1Logical + growLogical * blocks * 2;
      var padLogical = Math.max(0, target / z1 - p1HeightLogical);
      if (padLogical < 0.05) padLogical = 0;
      actionPad.style.paddingBottom = padLogical > 0 ? Math.ceil(padLogical) + "px" : "";

      var spare2Logical = Math.max(0, target / z2 - h2Logical);
      var spare3Logical = Math.max(0, target / z3 - h3Logical);
      var MAX_GAP_EXTRA = 4;
      var extraGap2 = count2 > 1 ? Math.min(MAX_GAP_EXTRA, spare2Logical / (count2 - 1)) : 0;
      var extraGap3 = count3 > 1 ? Math.min(MAX_GAP_EXTRA, spare3Logical / (count3 - 1)) : 0;
      /* Each unit of --cf-section-extra normally spreads across 0.65 top
         padding + 0.7 bottom padding + 0.65 suite-head margin (2.0 total).
         Compact hides pages 2/3 .suite-head, so redirect that hidden share
         into the surviving padding weight (1.35) to fill the equalised height. */
      var perSectionExtraWeight = content.classList.contains("compact") ? 1.35 : 2.0;
      var extraPad2 = count2 > 0 ? Math.max(0, spare2Logical - extraGap2 * Math.max(0, count2 - 1)) / (count2 * perSectionExtraWeight) : 0;
      var extraPad3 = count3 > 0 ? Math.max(0, spare3Logical - extraGap3 * Math.max(0, count3 - 1)) / (count3 * perSectionExtraWeight) : 0;
      page2.style.gap = (baseGap2 + extraGap2).toFixed(2) + "px";
      page3.style.gap = (baseGap3 + extraGap3).toFixed(2) + "px";
      page2.style.setProperty("--cf-section-extra", extraPad2.toFixed(2) + "px");
      page3.style.setProperty("--cf-section-extra", extraPad3.toFixed(2) + "px");
      page2.style.minHeight = (target / z2).toFixed(2) + "px";
      page3.style.minHeight = (target / z3).toFixed(2) + "px";
    }

    /* measureNaturalPages restored the active page state; now set the real
       active-page zoom for the solved/manual scale. */
    var activePage = document.body.getAttribute("data-cf-page") || "1";
    content.style.zoom = String(activePage === "2" ? z2 : (activePage === "3" ? z3 : z1));
    updateScaleUi(scalePercent);
    rememberExactLayout();
  }

  function refreshResponsiveLayout() {
    updateLayoutColumns();
    updateHeaderFit();
    updateSwatchScroll();
    syncEqualPageHeights();
    updateDuCorners();
  }

  /* Dark Urge ("Durge" theme) content-area corner filigree overlay: positioned on the visible
     .app-scroll viewport (below header, above footer) and independent of scroll. */
  function updateDuCorners() {
    var el = $("duCorners");
    var scroll = document.querySelector(".app-scroll");
    if (!el || !scroll) return;
    var r = scroll.getBoundingClientRect();
    if (!(r.width > 0 && r.height > 0)) return;
    el.style.left = Math.round(r.left + 2) + "px";
    el.style.top = Math.round(r.top + 2) + "px";
    el.style.width = Math.max(0, Math.round(r.width - 4)) + "px";
    el.style.height = Math.max(0, Math.round(r.height - 4)) + "px";
  }

  function applyFooterVisibility() {
    var app = $("app");
    var footer = document.querySelector(".app > .statusbar");
    var hidden = state.uiFooterHidden === true;
    if (app) app.classList.toggle("hide-footer", hidden);
    if (footer) footer.hidden = hidden;
  }

  function layoutSignature() {
    var scroll = document.querySelector(".app-scroll");
    var topbar = document.querySelector(".topbar");
    return [
      window.innerWidth, window.innerHeight,
      scroll ? scroll.clientWidth : 0, scroll ? scroll.clientHeight : 0,
      topbar ? topbar.clientWidth : 0, topbar ? topbar.clientHeight : 0
    ].join("|");
  }

  function rememberExactLayout() {
    var content = $("appContent");
    var scroll = document.querySelector(".app-scroll");
    lastExactAvail = scroll ? scroll.clientHeight : 0;
    lastExactZoom = content ? (num(content.style.zoom, 0) || 1) : 1;
    lastExactPct = num(lastAutoFitPercent, 100) || 100;
    lastExactLayoutSig = layoutSignature();
  }

  function cancelPendingResizeWork() {
    if (responsiveFrame !== null) {
      try { window.cancelAnimationFrame(responsiveFrame); } catch (e) {}
      responsiveFrame = null;
    }
    if (exactResizeTimer) {
      clearTimeout(exactResizeTimer);
      exactResizeTimer = null;
    }
    liveResizeBase = null;
  }

  /* Option A live resize: while the AE panel is being dragged, apply only a
     provisional zoom derived from the last exact fit and the available height
     (one viewport read, no page measurements). One exact multi-page solve runs
     after the drag settles (~150 ms) to land the final equalised layout. */
  function applyProvisionalResizeFit() {
    var content = $("appContent");
    var scroll = document.querySelector(".app-scroll");
    var value = $("uiScaleValue");
    if (!content || !scroll) return;
    if (state.uiScaleAuto === false) return;
    if (!(scroll.clientHeight > 0) || !(window.innerHeight > 0)) return;
    if (!liveResizeBase) {
      var basePct = num(lastExactPct, 100);
      if (!(basePct > 0)) basePct = 100;
      var baseZoom = num(lastExactZoom, 0);
      if (!(baseZoom > 0)) baseZoom = zoomForPage(document.body.getAttribute("data-cf-page") || "1", basePct);
      liveResizeBase = {
        avail: lastExactAvail > 0 ? lastExactAvail : scroll.clientHeight,
        pct: basePct,
        zoom: baseZoom
      };
    }
    var base = liveResizeBase;
    var effBase = Math.max(120, base.avail - 20);
    var effNow = Math.max(120, scroll.clientHeight - 20);
    var pct = clamp(base.pct * effNow / effBase, SCALE_MIN, AUTO_FIT_MAX);
    var zoom = base.zoom * pct / base.pct;
    content.style.zoom = zoom.toFixed(4);
    if (value) value.textContent = Math.round(pct) + "%";
  }

  function scheduleResizeLayout() {
    if (responsiveFrame !== null) return;
    responsiveFrame = window.requestAnimationFrame(function () {
      responsiveFrame = null;
      if (layoutSignature() === lastExactLayoutSig) return;
      applyProvisionalResizeFit();
      if (exactResizeTimer) clearTimeout(exactResizeTimer);
      exactResizeTimer = setTimeout(function () {
        exactResizeTimer = null;
        liveResizeBase = null;
        autoFitCache = null;
        refreshResponsiveLayout();
      }, 150);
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
    var scale = clamp(Math.round(num(state.uiScale, 100)), SCALE_MIN, SCALE_MAX);
    state.uiScale = scale;
    autoFitCache = null;
    cancelPendingResizeWork();
    var compact = state.uiCompact === true;
    content.classList.toggle("compact", compact);
    syncCompactSwatch();
    applyFooterVisibility();
    updateLayoutColumns();
    updateHeaderFit();
    updateSwatchScroll();
    $("compactToggleBtn").classList.toggle("active", compact);
    $("compactToggleBtn").setAttribute("aria-pressed", compact ? "true" : "false");
    applyDragLabels();
    updateModifierLabels();
    clearTitleHint();
    refreshTooltip();
    syncEqualPageHeights();
    updateDuCorners();
  }

  function renderAll() {
    applyTheme(state.theme, false);
    renderBuildBadge();
    renderPresets();
    renderModes();
    renderSwatches();
    renderSliders();
    renderNaming();
    renderRig();
    updateHex();
    updateModifierLabels();
    applyUiLayout();
    renderUpdateBar();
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
      uiScaleAuto: state.uiScaleAuto,
      uiManualScale: state.uiManualScale == null ? "" : state.uiManualScale,
      uiCompact: state.uiCompact,
      uiFooterHidden: state.uiFooterHidden === true,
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
    else if (footerStatusText === "Working...") setStatus("");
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
    $("createBtn").textContent = compact ? "Create" : (MODS.shift && MODS.alt ? "Create each unparented" : MODS.shift ? "Create for each" : MODS.alt ? "Create unparented" : "Create Controllers");
    $("matchBtn").textContent = MODS.shift ? "Match all" : "Match";
    $("resetBtn").textContent = MODS.shift ? "Reset all" : "Reset";
    $("extractBtn").textContent = compact ? "Extract" : (MODS.alt ? "Remove extraction" : "Extract Controls");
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

  function applyDragLabels() {
    Object.keys(DRAGS).forEach(function (key) {
      var c = DRAGS[key];
      if (!c || !c.labelEl) return;
      c.labelEl.textContent = c.fullLabel;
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
  function chainHostCall(action, payload, extra) {
    if (window.CF_BRIDGE && typeof window.CF_BRIDGE.callHost === "function") {
      return window.CF_BRIDGE.callHost(action, payload, extra);
    }
    return callHost(action, payload, extra);
  }

  var CHAIN_USE_NULLS_KEY = "cfChainUseNulls";
  function chainUseNullsPref() {
    try {
      var v = window.localStorage.getItem(CHAIN_USE_NULLS_KEY);
      if (v === "0") return false;
      if (v === "1") return true;
    } catch (e) {}
    return true;
  }
  function saveChainUseNullsPref(value) {
    try { window.localStorage.setItem(CHAIN_USE_NULLS_KEY, value ? "1" : "0"); } catch (e) {}
  }

  /* Shared by Panel 1 Shift+Parenting and the Panel 2 Chain Layers tile.
     The host asks for options first for path/pin modes (Use nulls vs Panel 1
     controllers, plus puppet-pin order); confirming runs the chain. */
  function runChainLayers(opts) {
    opts = opts || {};
    var quiet = opts.silent === true;
    if (busy) return Promise.resolve(null);
    setBusy(true);
    return chainHostCall("chainLayers", {}, {}).then(function (res) {
      setBusy(false);
      if (!res) { handleResult(res, false); return null; }
      if (res.ok === false) { handleResult(res, false); refreshSelection(); return res; }
      if (res.needsChainModal || res.needsPinOrder) {
        return openChainLayersModal(res).then(function (choice) {
          if (!choice) return null;
          saveChainUseNullsPref(choice.useNulls);
          if (busy) return null;
          setBusy(true);
          var mode = res.mode || (res.needsPinOrder ? "pins" : "paths");
          var payload = {
            confirmed: true,
            useNulls: choice.useNulls,
            expectedMode: mode,
            state: state
          };
          if (mode === "pins") payload.pinOrder = choice.pinOrder || [];
          return chainHostCall("chainLayers", payload, {}).then(function (res2) {
            setBusy(false);
            if (res2 && res2.ok === false) handleResult(res2, false);
            else handleResult(res2, quiet);
            refreshSelection();
            return res2;
          });
        });
      }
      handleResult(res, quiet);
      refreshSelection();
      return res;
    }).catch(function (err) {
      setBusy(false);
      showMessage("CONTROL FREAKY", err && err.message ? err.message : String(err));
      return null;
    });
  }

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
      if (mods.alt) return run("parent", {}, { mode: "unparent" });
      if (mods.shift) return runChainLayers();
      return run("parent", {}, { mode: "toLast" });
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

  /* Keymaster Stretch Keys modal. Opens from the Panel 3 Stretch Keys tile.
     Always anchored at the earliest selected key. The slider is live: dragging
     previews the stretch in After Effects and Cancel restores the originals. */
  var KEY_STRETCH_MIN = 25, KEY_STRETCH_MAX = 400;
  var KEY_STRETCH_NOTE = "Drag the last keyframe or click the rail to stretch the selected keys from their start. Values and easing update when you release the slider.";
  var keyStretch = { open: false, opening: false, points: [0, 1], percent: 100, pending: null, busy: false, finishOp: null, dragging: false, errorText: "" };
  function keyStretchClamp(value) {
    var n = Number(value);
    if (!isFinite(n)) n = 100;
    return Math.max(KEY_STRETCH_MIN, Math.min(KEY_STRETCH_MAX, Math.round(n)));
  }
  function keyStretchHandleFraction(pct) {
    return (keyStretchClamp(pct) - KEY_STRETCH_MIN) / (KEY_STRETCH_MAX - KEY_STRETCH_MIN);
  }
  function keyStretchUpdateNote() {
    var note = $("keyStretchNote");
    if (!note) return;
    note.textContent = keyStretch.errorText || KEY_STRETCH_NOTE;
    note.classList.toggle("is-error", !!keyStretch.errorText);
  }
  function keyStretchRender() {
    var track = $("keyStretchTrack");
    var keysEl = $("keyStretchKeys");
    var label = $("keyStretchLabel");
    if (!track || !keysEl || !label) return;
    var pct = keyStretchClamp(keyStretch.percent);
    var handleFrac = keyStretchHandleFraction(pct);
    var points = keyStretch.points && keyStretch.points.length > 1 ? keyStretch.points : [0, 1];
    keysEl.innerHTML = "";
    for (var i = 0; i < points.length; i++) {
      var dot = document.createElement("span");
      var last = i === points.length - 1;
      dot.className = "key-stretch-diamond" + (i === 0 ? " is-anchor" : "") + (last ? " is-handle" : "") + (last && keyStretch.dragging ? " is-dragging" : "");
      dot.style.left = (Math.max(0, Math.min(1, Number(points[i]) || 0)) * handleFrac * 100).toFixed(2) + "%";
      keysEl.appendChild(dot);
    }
    label.textContent = "Stretch " + pct + "%";
    track.setAttribute("aria-valuenow", String(pct));
    track.setAttribute("aria-valuetext", "Stretch " + pct + "%");
    keyStretchUpdateNote();
  }
  function keyStretchRequestPreview() {
    if (!keyStretch.open) return;
    keyStretch.pending = keyStretchClamp(keyStretch.percent);
    keyStretchPump();
  }
  function keyStretchPump() {
    if (keyStretch.busy) return;
    if (keyStretch.finishOp) {
      var fin = keyStretch.finishOp;
      keyStretch.finishOp = null;
      keyStretch.pending = null;
      keyStretch.busy = true;
      callHost("keymaster", fin).then(function (res) {
        if (res && res.ok === false && fin.op === "stretchCommit") {
          var msg = (res.alerts && res.alerts[0] && res.alerts[0].message) || res.error || "Stretch Keys could not finish.";
          showMessage("Keymaster", msg, res.details || "");
        }
      }).catch(function (err) {
        if (fin.op === "stretchCommit") {
          showMessage("Keymaster", (err && err.message) ? err.message : String(err));
        }
      }).then(function () { keyStretch.busy = false; });
      return;
    }
    if (!keyStretch.open || keyStretch.pending === null) return;
    var pct = keyStretch.pending;
    keyStretch.pending = null;
    keyStretch.busy = true;
    callHost("keymaster", { op: "stretchPreview", percent: pct }).then(function (res) {
      if (!keyStretch.open) return;
      if (res && res.ok === false) {
        keyStretch.errorText = (res.alerts && res.alerts[0] && res.alerts[0].message) || res.error || "Stretch preview failed.";
      } else if (res && res.keyStretch) {
        keyStretch.errorText = res.keyStretch.applied === false ? (res.keyStretch.message || "That stretch overlaps existing keyframes.") : "";
      }
      keyStretchUpdateNote();
    }).catch(function (err) {
      if (!keyStretch.open) return;
      keyStretch.errorText = (err && err.message) ? err.message : String(err);
      keyStretchUpdateNote();
    }).then(function () {
      keyStretch.busy = false;
      keyStretchPump();
    });
  }
  function keyStretchSetPercent(value) {
    if (!keyStretch.open) return;
    var pct = keyStretchClamp(value);
    if (pct === keyStretch.percent) return;
    keyStretch.percent = pct;
    keyStretch.errorText = "";
    keyStretchRender();
  }
  function keyStretchPointerPercent(e) {
    var keysEl = $("keyStretchKeys");
    if (!keysEl) return keyStretch.percent;
    var rect = keysEl.getBoundingClientRect();
    if (!rect.width) return keyStretch.percent;
    var t = (e.clientX - rect.left) / rect.width;
    t = Math.max(0, Math.min(1, t));
    return KEY_STRETCH_MIN + t * (KEY_STRETCH_MAX - KEY_STRETCH_MIN);
  }
  function openKeyStretchModal() {
    if (keyStretch.open || keyStretch.opening || keyStretch.busy || keyStretch.finishOp) return;
    keyStretch.opening = true;
    callHost("keymaster", { op: "stretchBegin" }).then(function (res) {
      keyStretch.opening = false;
      if (!res || res.ok === false) {
        var msg = (res && res.alerts && res.alerts[0] && res.alerts[0].message) || (res && res.error) || "Select keyframes at two or more different times to stretch timing.";
        showMessage("Keymaster", msg, (res && res.details) || "");
        return;
      }
      var info = (res && res.keyStretch) || {};
      keyStretch.open = true;
      keyStretch.points = (info.points && info.points.length > 1) ? info.points : [0, 1];
      keyStretch.percent = 100;
      keyStretch.pending = null;
      keyStretch.busy = false;
      keyStretch.finishOp = null;
      keyStretch.dragging = false;
      keyStretch.errorText = "";
      keyStretchRender();
      openOverlay("keyStretchOverlay");
      setTimeout(function () {
        if (!keyStretch.open) return;
        try { $("keyStretchTrack").focus(); } catch (err) {}
      }, 0);
    }).catch(function (err) {
      keyStretch.opening = false;
      showMessage("Keymaster", (err && err.message) ? err.message : String(err));
    });
  }
  window.CF_KEYSTRETCH = { open: openKeyStretchModal };
  function applyKeyStretchModal() {
    if (!keyStretch.open) return;
    var pct = keyStretchClamp(keyStretch.percent);
    keyStretch.open = false;
    keyStretch.dragging = false;
    keyStretch.pending = null;
    keyStretch.finishOp = { op: "stretchCommit", percent: pct };
    closeOverlay("keyStretchOverlay");
    keyStretchPump();
  }
  function cancelKeyStretchModal() {
    if (!keyStretch.open) { if (!$("keyStretchOverlay").hidden) closeOverlay("keyStretchOverlay"); return; }
    keyStretch.open = false;
    keyStretch.dragging = false;
    keyStretch.pending = null;
    keyStretch.finishOp = { op: "stretchCancel" };
    closeOverlay("keyStretchOverlay");
    keyStretchPump();
  }

  /* Quick Renamer modal: token-aware batch rename for selected layers or items. */
  var quickRenamer = { open: false, opening: false, kind: "", label: "", names: [], previewNames: [] };
  function qrEscapeRegExp(text) {
    return String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }
  function qrIsSideToken(tok) {
    var u = String(tok).toUpperCase();
    return u === "L" || u === "R" || u === "C";
  }
  function qrLimbMatch(tok) {
    return String(tok).match(/^(upper|lower)?(arm|leg|tail)$/i);
  }
  function qrBuildName(original, opts, index) {
    var tokens = String(original == null ? "" : original).split("_");
    var body = [], side = "", i, tok;
    for (i = 0; i < tokens.length; i++) {
      tok = tokens[i];
      if (!tok) continue;
      if (qrIsSideToken(tok)) side = tok.toUpperCase();
      else body.push(tok);
    }
    if (opts.limb === "None") {
      var filtered = [];
      for (i = 0; i < body.length; i++) {
        var lm = qrLimbMatch(body[i]);
        if (lm) {
          if (lm[1]) filtered.push(lm[1].charAt(0).toUpperCase() + lm[1].slice(1).toLowerCase());
        } else {
          filtered.push(body[i]);
        }
      }
      body = filtered;
    } else if (opts.limb === "Arm" || opts.limb === "Leg" || opts.limb === "Tail") {
      var replaced = [];
      for (i = 0; i < body.length; i++) {
        var m = qrLimbMatch(body[i]);
        if (m) {
          var pre = m[1] ? m[1].charAt(0).toUpperCase() + m[1].slice(1).toLowerCase() : "";
          replaced.push(pre + opts.limb);
        } else {
          replaced.push(body[i]);
        }
      }
      body = replaced;
    }
    var core = body.join("_");
    if (opts.find) {
      core = core.replace(new RegExp(qrEscapeRegExp(opts.find), "gi"), function () { return opts.replace; });
    }
    core = opts.prefix + core + opts.suffix;
    var sideOut = opts.side === "Auto" ? side : (opts.side === "None" ? "" : opts.side);
    var out = core;
    if (sideOut) out += (out ? "_" : "") + sideOut;
    if (opts.number) {
      var num = opts.start + index * opts.step;
      var pad = Math.max(1, Math.min(6, Math.abs(opts.pad)));
      var n = String(Math.abs(num));
      while (n.length < pad) n = "0" + n;
      if (num < 0) n = "-" + n;
      out += (out ? "_" : "") + n;
    }
    out = String(out).replace(/^\s+|\s+$/g, "");
    return out || "Layer";
  }
  function qrReadOptions() {
    var start = parseInt($("quickRenamerStart").value, 10);
    var step = parseInt($("quickRenamerStep").value, 10);
    var pad = parseInt($("quickRenamerPad").value, 10);
    if (isNaN(start)) start = 1;
    if (isNaN(step) || step === 0) step = 1;
    if (isNaN(pad) || pad < 1) pad = 2;
    return {
      find: $("quickRenamerFind").value,
      replace: $("quickRenamerReplace").value,
      prefix: $("quickRenamerPrefix").value,
      suffix: $("quickRenamerSuffix").value,
      side: $("quickRenamerSide").value,
      limb: $("quickRenamerLimb").value,
      number: $("quickRenamerNumber").checked,
      start: start,
      step: step,
      pad: pad
    };
  }
  function qrNumberUi() {
    var on = $("quickRenamerNumber").checked;
    var wrap = document.querySelector(".quick-renamer-number");
    if (wrap) {
      wrap.classList.toggle("is-disabled", !on);
      wrap.classList.toggle("is-on", on);
    }
    ["quickRenamerStart", "quickRenamerStep", "quickRenamerPad"].forEach(function (id) {
      var el = $(id);
      if (el) el.disabled = !on;
    });
  }
  function countQuickRenamerChanges(opts) {
    var out = [], changed = 0, i;
    for (i = 0; i < quickRenamer.names.length; i++) {
      var next = qrBuildName(quickRenamer.names[i], opts, i);
      out.push(next);
      if (next !== quickRenamer.names[i]) changed++;
    }
    quickRenamer.previewNames = out;
    return changed;
  }
  function quickRenamerRenderPreview() {
    if (!quickRenamer.open) return;
    var opts = qrReadOptions();
    var changed = countQuickRenamerChanges(opts);
    var box = $("quickRenamerPreview");
    if (!box) return;
    box.innerHTML = "";
    var names = quickRenamer.names;
    var preview = quickRenamer.previewNames;
    if (!names.length) {
      var empty = document.createElement("div");
      empty.className = "quick-renamer-empty";
      empty.textContent = "Nothing selected.";
      box.appendChild(empty);
      $("quickRenamerSummary").textContent = "";
      return;
    }
    var limit = Math.min(names.length, 80);
    for (var i = 0; i < limit; i++) {
      var row = document.createElement("div");
      row.className = "quick-renamer-row" + (preview[i] === names[i] ? " is-unchanged" : "");
      var oldEl = document.createElement("span");
      oldEl.className = "quick-renamer-old";
      oldEl.textContent = names[i];
      var arrow = document.createElement("span");
      arrow.className = "quick-renamer-arrow";
      arrow.textContent = "\u2192";
      var newEl = document.createElement("span");
      newEl.className = "quick-renamer-new";
      newEl.textContent = preview[i];
      row.appendChild(oldEl); row.appendChild(arrow); row.appendChild(newEl);
      box.appendChild(row);
    }
    if (names.length > limit) {
      var more = document.createElement("div");
      more.className = "quick-renamer-empty";
      more.textContent = "\u2026 and " + (names.length - limit) + " more";
      box.appendChild(more);
    }
    $("quickRenamerSummary").textContent = changed + " of " + names.length + " will change";
  }
  function openQuickRenamerModal() {
    if (quickRenamer.open || quickRenamer.opening) return;
    quickRenamer.opening = true;
    callHost("quickRenamer", { op: "inspect" }).then(function (res) {
      quickRenamer.opening = false;
      if (!res || res.ok === false) {
        var msg = (res && res.alerts && res.alerts[0] && res.alerts[0].message) || (res && res.error) || "Select one or more layers or project items to rename.";
        showMessage("Quick Renamer", msg, (res && res.details) || "");
        return;
      }
      var info = (res && res.quickRenamer) || {};
      quickRenamer.open = true;
      quickRenamer.kind = info.kind || "items";
      quickRenamer.names = (info.names || []).slice();
      quickRenamer.label = info.label || (quickRenamer.names.length + " selected " + (quickRenamer.kind === "layers" ? "layers" : "project items"));
      $("quickRenamerFind").value = "";
      $("quickRenamerReplace").value = "";
      $("quickRenamerPrefix").value = "";
      $("quickRenamerSuffix").value = "";
      $("quickRenamerSide").value = "Auto";
      $("quickRenamerLimb").value = "Auto";
      $("quickRenamerNumber").checked = false;
      $("quickRenamerStart").value = "1";
      $("quickRenamerStep").value = "1";
      $("quickRenamerPad").value = "2";
      $("quickRenamerTarget").textContent = quickRenamer.label;
      qrNumberUi();
      quickRenamerRenderPreview();
      openOverlay("quickRenamerOverlay");
      setTimeout(function () {
        if (!quickRenamer.open) return;
        try { $("quickRenamerFind").focus(); } catch (err) {}
      }, 0);
    }).catch(function (err) {
      quickRenamer.opening = false;
      showMessage("Quick Renamer", (err && err.message) ? err.message : String(err));
    });
  }
  window.CF_QUICK_RENAMER = { open: openQuickRenamerModal };
  function cancelQuickRenamerModal() {
    if (!quickRenamer.open) {
      if (!$("quickRenamerOverlay").hidden) closeOverlay("quickRenamerOverlay");
      return;
    }
    quickRenamer.open = false;
    closeOverlay("quickRenamerOverlay");
  }
  function applyQuickRenamerModal() {
    if (!quickRenamer.open) return;
    var opts = qrReadOptions();
    countQuickRenamerChanges(opts);
    var names = quickRenamer.previewNames.slice();
    for (var i = 0; i < names.length; i++) {
      if (!names[i]) {
        showMessage("Quick Renamer", "Every new name must contain at least one character.");
        return;
      }
    }
    quickRenamer.open = false;
    closeOverlay("quickRenamerOverlay");
    run("quickRenamer", { op: "apply", names: names });
  }

  /* Sequence Layers modal: stagger selected layers in time. */
  var sequenceLayers = { open: false, opening: false, count: 0, label: "", offset: 3, step: 1, order: "down", randomRanks: [] };
  var SEQ_LAYERS_PREFS_KEY = "cfSequenceLayersPrefsV1";
  var SEQ_PREVIEW_MAX_ROWS = 10;
  function seqLayersClampInt(v, min, max, fallback) {
    var n = parseInt(v, 10);
    if (isNaN(n)) n = fallback;
    return clamp(n, min, max);
  }
  function seqLayersLoadPrefs() {
    var out = { offset: 3, step: 1, order: "down" };
    try {
      var raw = window.localStorage.getItem(SEQ_LAYERS_PREFS_KEY);
      if (raw) {
        var p = JSON.parse(raw);
        if (p) {
          out.offset = seqLayersClampInt(p.offset, 1, 120, 3);
          out.step = seqLayersClampInt(p.step, 1, 10, 1);
          if (p.order === "down" || p.order === "up" || p.order === "random") out.order = p.order;
        }
      }
    } catch (ePrefs) {}
    return out;
  }
  function seqLayersSavePrefs() {
    try {
      window.localStorage.setItem(SEQ_LAYERS_PREFS_KEY, JSON.stringify({ offset: sequenceLayers.offset, step: sequenceLayers.step, order: sequenceLayers.order }));
    } catch (eSave) {}
  }
  function seqLayersRandomRanks(n) {
    var ranks = [], i, j, tmp;
    for (i = 0; i < n; i++) ranks.push(i);
    for (i = n - 1; i > 0; i--) {
      j = Math.floor(Math.random() * (i + 1));
      tmp = ranks[i]; ranks[i] = ranks[j]; ranks[j] = tmp;
    }
    return ranks;
  }
  function seqLayersRenderPreview() {
    if (!sequenceLayers.open) return;
    var count = Math.max(2, sequenceLayers.count || 0);
    var offset = sequenceLayers.offset;
    var step = sequenceLayers.step;
    var order = sequenceLayers.order;
    if (DRAGS.seqStepDrag) {
      DRAGS.seqStepDrag.unit = step === 1 ? "layer" : "layers";
      updateDragVisual(DRAGS.seqStepDrag);
    }
    var target = $("sequenceLayersTarget");
    if (target) target.textContent = sequenceLayers.label || (count + " selected layers");
    var hint = $("seqHint");
    if (hint) hint.innerHTML = "Each layer starts <b>" + offset + "f</b> later every <b>" + step + "</b> layer" + (step === 1 ? "" : "s") + " in order. The first layer stays put; repeat Apply to add another cascade step.";
    var rows = $("seqRows");
    if (!rows) return;
    rows.innerHTML = "";
    var visible = Math.min(count, SEQ_PREVIEW_MAX_ROWS);
    var maxFrames = Math.max(0, Math.floor((count - 1) / step) * offset);
    var width = rows.clientWidth || 300;
    var maxShift = Math.max(0, width - 64);
    /* Scale over the sequence span plus a fixed 4-frame tail buffer so Offset
       changes visibly stretch the preview instead of cancelling out; frames are
       capped inside the strip so even offset 120 with 10 layers still fits. */
    var pxPerFrame = maxShift / (maxFrames + 4);
    for (var i = 0; i < visible; i++) {
      var rank;
      if (order === "up") rank = count - 1 - i;
      else if (order === "random") rank = sequenceLayers.randomRanks[i] || 0;
      else rank = i;
      var frames = Math.floor(rank / step) * offset;
      var px = Math.min(maxShift, frames * pxPerFrame);
      var row = document.createElement("div");
      row.className = "seq-row";
      var bar = document.createElement("span");
      bar.className = "seq-bar";
      bar.style.transform = "translateX(" + Math.round(px) + "px)";
      row.appendChild(bar);
      rows.appendChild(row);
    }
    if (count > visible) {
      var more = document.createElement("div");
      more.className = "seq-more";
      more.textContent = "\u2026 and " + (count - visible) + " more layer" + (count - visible === 1 ? "" : "s");
      rows.appendChild(more);
    }
  }
  function openSequenceLayersModal() {
    if (sequenceLayers.open || sequenceLayers.opening) return;
    sequenceLayers.opening = true;
    callHost("sequenceLayers", { op: "inspect" }).then(function (res) {
      sequenceLayers.opening = false;
      if (!res || res.ok === false) {
        var msg = (res && res.alerts && res.alerts[0] && res.alerts[0].message) || (res && res.error) || "Select two or more layers to sequence.";
        showMessage("Sequence Layers", msg, (res && res.details) || "");
        return;
      }
      var info = (res && res.sequenceLayers) || {};
      var prefs = seqLayersLoadPrefs();
      sequenceLayers.open = true;
      sequenceLayers.count = Math.max(2, parseInt(info.count, 10) || 2);
      sequenceLayers.label = info.label || (sequenceLayers.count + " selected layers");
      sequenceLayers.offset = prefs.offset;
      sequenceLayers.step = prefs.step;
      sequenceLayers.order = prefs.order;
      sequenceLayers.randomRanks = sequenceLayers.order === "random" ? seqLayersRandomRanks(sequenceLayers.count) : [];
      $("sequenceLayersTarget").textContent = sequenceLayers.label;
      setDragValue("seqOffsetDrag", sequenceLayers.offset, true);
      setDragValue("seqStepDrag", sequenceLayers.step, true);
      $$("#seqOrderGroup input[name='seqOrder']").forEach(function (input) {
        input.checked = input.value === sequenceLayers.order;
      });
      openOverlay("sequenceLayersOverlay");
      seqLayersRenderPreview();
    }).catch(function (err) {
      sequenceLayers.opening = false;
      showMessage("Sequence Layers", (err && err.message) ? err.message : String(err));
    });
  }
  window.CF_SEQUENCE_LAYERS = { open: openSequenceLayersModal };
  function cancelSequenceLayersModal() {
    if (!sequenceLayers.open) {
      if (!$("sequenceLayersOverlay").hidden) closeOverlay("sequenceLayersOverlay");
      return;
    }
    sequenceLayers.open = false;
    closeOverlay("sequenceLayersOverlay");
  }
  function applySequenceLayersModal() {
    if (!sequenceLayers.open) return;
    var opts = {
      op: "apply",
      offset: sequenceLayers.offset,
      step: sequenceLayers.step,
      order: sequenceLayers.order,
      count: sequenceLayers.count
    };
    if (sequenceLayers.order === "random") opts.ranks = sequenceLayers.randomRanks.slice();
    seqLayersSavePrefs();
    /* Keep the modal open so Apply can be pressed repeatedly; each press adds
       another cumulative cascade step. Close / x / Escape / backdrop dismiss. */
    run("sequenceLayers", opts);
  }
  function initSequenceLayersUi() {
    bindDrag("seqOffsetDrag", {
      initial: 3,
      onChange: function (v) {
        sequenceLayers.offset = Math.round(v);
        seqLayersSavePrefs();
        seqLayersRenderPreview();
      }
    });
    bindDrag("seqStepDrag", {
      initial: 1,
      onChange: function (v) {
        sequenceLayers.step = Math.round(v);
        seqLayersSavePrefs();
        seqLayersRenderPreview();
      }
    });
    $$("#seqOrderGroup input[name='seqOrder']").forEach(function (input) {
      input.addEventListener("change", function () {
        if (!input.checked) return;
        sequenceLayers.order = input.value;
        if (input.value === "random") sequenceLayers.randomRanks = seqLayersRandomRanks(sequenceLayers.count);
        seqLayersSavePrefs();
        seqLayersRenderPreview();
      });
    });
    $("sequenceLayersCancelBtn").addEventListener("click", cancelSequenceLayersModal);
    $("sequenceLayersCloseBtn").addEventListener("click", cancelSequenceLayersModal);
    $("sequenceLayersApplyBtn").addEventListener("click", applySequenceLayersModal);
  }

  /* Comp Packager modal: native themed shell around the Picky Packer engine. */
  var compPackager = { open: false, opening: false, busy: false, compIds: [], comps: [], legacyYears: {} };
  function cpCallHost(action, payload) {
    if (window.CF_BRIDGE && typeof window.CF_BRIDGE.callHost === "function") {
      return window.CF_BRIDGE.callHost(action, payload, {});
    }
    return callHost(action, payload, {});
  }
  function cpShowError(msg) {
    var el = $("cpError");
    if (!el) return;
    el.textContent = msg || "";
    el.hidden = !msg;
  }
  function cpUpdateDestPreview() {
    var nameEl = $("cpName"), folderEl = $("cpFolder");
    var parentEl = $("cpDestParent"), nameOut = $("cpDestName");
    if (!nameEl || !folderEl || !parentEl || !nameOut) return;
    var name = String(nameEl.value || "").replace(/^\s+|\s+$/g, "") || "Untitled";
    var folder = String(folderEl.value || "").replace(/^\s+|\s+$/g, "").replace(/[\\\/]+$/, "");
    parentEl.textContent = (folder || "\u2026") + "\\";
    nameOut.textContent = name;
    cpSyncLegacy();
  }
  function cpLegacyYear() {
    var select = $("cpLegacy");
    if (!select || !select.value) return "";
    var year = compPackager.legacyYears[String(select.value)];
    return year ? String(year) : "";
  }
  function cpSyncLegacy() {
    var select = $("cpLegacy"), hint = $("cpLegacyHint"), nameEl = $("cpLegacyName");
    if (!select || !hint) return;
    var year = cpLegacyYear();
    select.classList.toggle("is-off", !year);
    hint.hidden = !year;
    if (year && nameEl) {
      var name = String(($("cpName") && $("cpName").value) || "").replace(/^\s+|\s+$/g, "") || "Untitled";
      nameEl.textContent = name + "_AE" + year + ".aep";
    }
  }
  function cpPopulateLegacy(info) {
    var select = $("cpLegacy");
    if (!select) return;
    var legacy = (info && info.legacy) || {};
    var targets = legacy.targets || [];
    compPackager.legacyYears = {};
    select.innerHTML = "";
    var off = document.createElement("option");
    off.value = "";
    off.textContent = targets.length ? "Off" : "Unavailable";
    select.appendChild(off);
    targets.forEach(function (target) {
      var major = String(target.major);
      var year = target.year || (2000 + Number(target.major));
      compPackager.legacyYears[major] = year;
      var opt = document.createElement("option");
      opt.value = major;
      opt.textContent = target.label || ("AE " + year + " (" + major + ".x)");
      select.appendChild(opt);
    });
    select.disabled = !targets.length;
    select.value = "";
    cpSyncLegacy();
  }
  function cpSyncOptions() {
    var collect = $("cpCollect").checked;
    var proxies = $("cpProxies");
    var row = $("cpProxiesRow");
    if (!proxies || !row) return;
    proxies.disabled = !collect;
    row.classList.toggle("is-disabled", !collect);
    if (!collect) proxies.checked = false;
    else proxies.checked = true;
  }
  function cpFormatDuration(sec) {
    var s = Math.max(0, Math.round(Number(sec) || 0));
    if (s < 60) return s + "s";
    var m = Math.floor(s / 60), r = s % 60;
    return m + "m " + (r < 10 ? "0" : "") + r + "s";
  }
  function cpRenderComps(list) {
    var box = $("cpCompList");
    if (!box) return;
    box.innerHTML = "";
    list.forEach(function (comp) {
      var row = document.createElement("div");
      row.className = "cp-comp-row";
      row.setAttribute("role", "option");
      var dot = document.createElement("span");
      dot.className = "cp-comp-dot";
      dot.setAttribute("aria-hidden", "true");
      var name = document.createElement("span");
      name.className = "cp-comp-name";
      name.textContent = String(comp.name || "Untitled");
      var meta = document.createElement("span");
      meta.className = "cp-comp-meta";
      var w = Number(comp.width) || 0, h = Number(comp.height) || 0;
      meta.textContent = (w && h ? w + "\u00d7" + h + " \u00b7 " : "") + cpFormatDuration(comp.duration);
      row.appendChild(dot);
      row.appendChild(name);
      row.appendChild(meta);
      box.appendChild(row);
    });
  }
  function cpErrorMessage(res, fallback) {
    if (res && res.alerts && res.alerts.length) {
      var msgs = [];
      res.alerts.forEach(function (a) { if (a && a.message) msgs.push(a.message); });
      if (msgs.length) return msgs.join("\n\n");
    }
    if (res && res.error) return res.error;
    if (res && res.details) return res.details;
    return fallback;
  }
  function cpErrorDetails(res) {
    if (res && res.alerts && res.alerts.length) {
      var d = [];
      res.alerts.forEach(function (a) { if (a && a.details) d.push(a.details); });
      return d.join("\n\n");
    }
    return (res && res.details) || "";
  }
  function openCompPackagerModal() {
    if (compPackager.open || compPackager.opening) return;
    compPackager.opening = true;
    cpCallHost("compPackager", { op: "inspect" }).then(function (res) {
      compPackager.opening = false;
      if (!res || res.ok === false) {
        showMessage("Comp Packager", cpErrorMessage(res, "Select one or more compositions in the Project panel, or open a composition and try again."), cpErrorDetails(res));
        return;
      }
      var info = (res && res.compPackager) || {};
      var list = info.comps || [];
      if (!list.length) {
        showMessage("Comp Packager", "Select one or more compositions in the Project panel, or open a composition and try again.");
        return;
      }
      var ids = [];
      if (info.compIds && info.compIds.length) ids = info.compIds.slice();
      else list.forEach(function (c) { ids.push(c.id); });
      compPackager.open = true;
      compPackager.comps = list;
      compPackager.compIds = ids;
      compPackager.busy = false;
      $("cpCount").textContent = list.length + " selected";
      cpRenderComps(list);
      $("cpName").value = info.exportName || "Project";
      $("cpFolder").value = info.defaultFolder || "";
      cpUpdateDestPreview();
      $("cpCollect").checked = true;
      $("cpProxies").checked = true;
      $("cpFonts").checked = false;
      $("cpOpen").checked = true;
      cpPopulateLegacy(info);
      cpSyncOptions();
      cpShowError("");
      openOverlay("compPackagerOverlay");
      setTimeout(function () {
        if (!compPackager.open) return;
        try { $("cpName").focus(); $("cpName").select(); } catch (err) {}
      }, 0);
    }).catch(function (err) {
      compPackager.opening = false;
      showMessage("Comp Packager", err && err.message ? err.message : String(err));
    });
  }
  window.CF_COMP_PACKAGER = { open: openCompPackagerModal };
  function cancelCompPackagerModal() {
    if (compPackager.busy) return;
    if (!compPackager.open) {
      if (!$("compPackagerOverlay").hidden) closeOverlay("compPackagerOverlay");
      return;
    }
    compPackager.open = false;
    closeOverlay("compPackagerOverlay");
    cpShowError("");
  }
  function browseCompPackagerFolder() {
    if (compPackager.busy) return;
    var btn = $("cpBrowseBtn");
    if (btn) btn.disabled = true;
    cpCallHost("compPackager", { op: "browse", start: $("cpFolder").value }).then(function (res) {
      if (btn) btn.disabled = false;
      if (!res || res.ok === false) {
        showMessage("Comp Packager", cpErrorMessage(res, "Could not open the folder picker."), cpErrorDetails(res));
        return;
      }
      var info = (res && res.compPackager) || {};
      if (!info.cancelled && info.folder) {
        $("cpFolder").value = info.folder;
        cpUpdateDestPreview();
        cpShowError("");
      }
    }).catch(function (err) {
      if (btn) btn.disabled = false;
      showMessage("Comp Packager", err && err.message ? err.message : String(err));
    });
  }
  function exportCompPackagerModal() {
    if (!compPackager.open || compPackager.busy) return;
    var name = $("cpName").value.replace(/^\s+|\s+$/g, "");
    var folder = $("cpFolder").value.replace(/^\s+|\s+$/g, "");
    if (!name) {
      cpShowError("Enter an export name.");
      try { $("cpName").focus(); $("cpName").select(); } catch (eName) {}
      return;
    }
    if (!folder) {
      cpShowError("Choose an existing folder in which to create the package.");
      try { $("cpFolder").focus(); } catch (eFolder) {}
      return;
    }
    cpShowError("");
    var payload = {
      op: "package",
      compIds: compPackager.compIds.slice(),
      exportName: name,
      destination: folder,
      collectFootage: $("cpCollect").checked,
      includeProxies: $("cpCollect").checked && $("cpProxies").checked,
      collectFonts: $("cpFonts").checked,
      openFolder: $("cpOpen").checked,
      legacyTarget: $("cpLegacy") ? String($("cpLegacy").value || "") : ""
    };
    compPackager.busy = true;
    compPackager.open = false;
    closeOverlay("compPackagerOverlay");
    setBusy(true);
    cpCallHost("compPackager", payload).then(function (res) {
      compPackager.busy = false;
      setBusy(false);
      if (!res || res.ok === false) {
        showMessage("Comp Packager", cpErrorMessage(res, "The export did not complete."), cpErrorDetails(res));
        return;
      }
      var msg = res.message || ("Package created successfully.\n\n" + (res.outputPath || ""));
      showMessage("Comp Packager", msg);
    }).catch(function (err) {
      compPackager.busy = false;
      setBusy(false);
      showMessage("Comp Packager", err && err.message ? err.message : String(err));
    });
  }
  function initCompPackagerUi() {
    var collect = $("cpCollect");
    if (!collect) return;
    collect.addEventListener("change", cpSyncOptions);
    $("cpProxies").addEventListener("change", function () {
      if (!$("cpCollect").checked) $("cpProxies").checked = false;
    });
    $("cpBrowseBtn").addEventListener("click", browseCompPackagerFolder);
    $("cpLegacy").addEventListener("change", function () { cpSyncLegacy(); cpShowError(""); });
    $("cpCancelBtn").addEventListener("click", cancelCompPackagerModal);
    $("cpCloseBtn").addEventListener("click", cancelCompPackagerModal);
    $("cpExportBtn").addEventListener("click", exportCompPackagerModal);
    ["cpName", "cpFolder"].forEach(function (id) {
      var el = $(id);
      if (!el) return;
      el.addEventListener("input", function () { cpShowError(""); cpUpdateDestPreview(); });
      el.addEventListener("keydown", function (e) {
        if (e.key === "Enter") { e.preventDefault(); exportCompPackagerModal(); }
      });
    });
  }

  /* Dispatch modal: preset pills, token naming, package-aware output folder. */
  var DISPATCH_PREFS_KEY = "cfDispatchPresetsV1";
  var DISPATCH_BUILTIN_IDS = ["prores", "h264", "png"];
  var DISPATCH_BUILTIN_DEFAULTS = {
    prores: { id: "prores", label: "ProRes 422 HQ", folder: "Renders", file: "{comp}_v{index}", output: "Apple ProRes 422 HQ", render: "Best Settings", range: "fullcomp" },
    h264: { id: "h264", label: "H.264 mp4", folder: "Renders", file: "{comp}_v{index}", output: "H.264 - Match Render Settings - 15 Mbps", render: "Best Settings", range: "fullcomp" },
    png: { id: "png", label: "PNG Sequence", folder: "Renders", file: "{comp}_v{index}", output: "PNG Sequence", render: "Best Settings", range: "fullcomp" }
  };
  var DISPATCH_TOKEN_LIST = ["{comp}", "{index}", "{date}", "{time}", "{project}", "{project folder}"];
  var dispatch = {
    open: false, opening: false, busy: false,
    comps: [], compIds: [], items: [],
    project: {},
    presets: [], selected: "prores",
    store: null,
    folder: "", folderCustom: false,
    now: null,
    editor: { open: false, mode: "new", targetId: "", builtin: false, lastField: "dpeFile" }
  };
  function dpCallHost(action, payload) {
    if (window.CF_BRIDGE && typeof window.CF_BRIDGE.callHost === "function") {
      return window.CF_BRIDGE.callHost(action, payload, {});
    }
    return callHost(action, payload, {});
  }
  function dpTrim(s) { return String(s == null ? "" : s).replace(/^\s+|\s+$/g, ""); }
  function dpPad2(n) { return (n < 10 ? "0" : "") + n; }
  function dpDateStamp(d) { return d.getFullYear() + "-" + dpPad2(d.getMonth() + 1) + "-" + dpPad2(d.getDate()); }
  function dpTimeStamp(d) { return dpPad2(d.getHours()) + dpPad2(d.getMinutes()) + dpPad2(d.getSeconds()); }
  function dpSepFor(pathStr) { return String(pathStr || "").indexOf("\\") >= 0 ? "\\" : "/"; }
  function dpBaseName(pathStr) { return String(pathStr || "").replace(/[\\\/]+$/, "").split(/[\\\/]/).pop() || ""; }
  function dpSanitizeBase(value) {
    return dpTrim(value).replace(/[\\\/:*?"<>|]/g, "_").replace(/[\.\s]+$/g, "");
  }
  function dpExtFromTemplate(name) {
    var n = String(name || "").toLowerCase();
    if (n.indexOf("h.264") >= 0 || n.indexOf("h264") >= 0 || n.indexOf("mp4") >= 0) return ".mp4";
    if (n.indexOf("png") >= 0) return ".png";
    if (n.indexOf("jpeg") >= 0 || n.indexOf("jpg") >= 0) return ".jpg";
    if (n.indexOf("tiff") >= 0 || n.indexOf("tif") >= 0) return ".tif";
    if (n.indexOf("prores") >= 0 || n.indexOf("quicktime") >= 0 || n.indexOf("mov") >= 0) return ".mov";
    if (n.indexOf("avi") >= 0) return ".avi";
    if (n.indexOf("mxf") >= 0) return ".mxf";
    if (n.indexOf("wmv") >= 0) return ".wmv";
    return ".mov";
  }
  function dpStripExt(base, ext) {
    var e = String(ext || "").toLowerCase();
    var b = String(base || "");
    if (!e) return b;
    if (b.length > e.length && b.toLowerCase().slice(b.length - e.length) === e) return dpTrim(b.slice(0, b.length - e.length));
    return b;
  }
  function dpDefaultStore() {
    return { selected: "prores", builtins: {}, custom: [] };
  }
  function dpFindPresetInList(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function dpNormalizePresetFields(src, fallbackLabel) {
    src = src || {};
    return {
      label: dpTrim(src.label != null ? src.label : "") || fallbackLabel || "Custom preset",
      folder: dpTrim(src.folder != null ? src.folder : "") || "Renders",
      file: dpTrim(src.file != null ? src.file : "") || "{comp}_v{index}",
      output: dpTrim(src.output != null ? src.output : ""),
      render: dpTrim(src.render != null ? src.render : "") || "Best Settings",
      range: src.range === "workarea" ? "workarea" : "fullcomp"
    };
  }
  function dpLoadStore() {
    var raw = null;
    try { raw = window.localStorage.getItem(DISPATCH_PREFS_KEY); } catch (e) { raw = null; }
    var store = dpDefaultStore();
    if (!raw) return store;
    var parsed = null;
    try { parsed = JSON.parse(raw); } catch (e2) { parsed = null; }
    if (!parsed || typeof parsed !== "object") return store;
    if (parsed.selected && typeof parsed.selected === "string") store.selected = parsed.selected;
    if (parsed.builtins && typeof parsed.builtins === "object") {
      DISPATCH_BUILTIN_IDS.forEach(function (id) {
        var ov = parsed.builtins[id];
        if (!ov || typeof ov !== "object") return;
        var def = DISPATCH_BUILTIN_DEFAULTS[id];
        var merged = {
          label: ov.label != null ? ov.label : def.label,
          folder: ov.folder != null ? ov.folder : def.folder,
          file: ov.file != null ? ov.file : def.file,
          output: ov.output != null ? ov.output : def.output,
          render: ov.render != null ? ov.render : def.render,
          range: ov.range != null ? ov.range : def.range
        };
        store.builtins[id] = dpNormalizePresetFields(merged, def.label);
      });
    }
    if (parsed.custom && parsed.custom.length !== undefined) {
      for (var i = 0; i < parsed.custom.length; i++) {
        var c = parsed.custom[i];
        if (!c || typeof c !== "object") continue;
        var fields = dpNormalizePresetFields(c, "Custom preset");
        if (!fields.output) fields.output = "Apple ProRes 422 HQ";
        fields.id = (typeof c.id === "string" && c.id) ? c.id : ("dp_custom_" + i + "_" + Date.now());
        if (dpFindPresetInList(store.custom, fields.id)) fields.id = fields.id + "_" + i;
        store.custom.push(fields);
      }
    }
    return store;
  }
  function dpSaveStore(store) {
    try { window.localStorage.setItem(DISPATCH_PREFS_KEY, JSON.stringify(store)); } catch (e) {}
  }
  function dpBuildPresets(store) {
    var list = [];
    DISPATCH_BUILTIN_IDS.forEach(function (id) {
      var def = DISPATCH_BUILTIN_DEFAULTS[id];
      var preset = { id: id, builtin: true, label: def.label, folder: def.folder, file: def.file, output: def.output, render: def.render, range: def.range };
      var ov = store.builtins && store.builtins[id];
      if (ov) {
        preset.label = ov.label || preset.label;
        preset.folder = ov.folder || preset.folder;
        preset.file = ov.file || preset.file;
        preset.output = ov.output || preset.output;
        preset.render = ov.render || preset.render;
        preset.range = ov.range === "workarea" ? "workarea" : "fullcomp";
      }
      list.push(preset);
    });
    (store.custom || []).forEach(function (c) {
      list.push({
        id: c.id, builtin: false, label: c.label, folder: c.folder, file: c.file,
        output: c.output, render: c.render, range: c.range === "workarea" ? "workarea" : "fullcomp"
      });
    });
    return list;
  }
  function dpRefreshPresets() {
    dispatch.presets = dpBuildPresets(dispatch.store);
    if (!dpFindPresetInList(dispatch.presets, dispatch.selected)) dispatch.selected = "prores";
    dispatch.store.selected = dispatch.selected;
  }
  function dpFindPreset(id) {
    return dpFindPresetInList(dispatch.presets, id);
  }
  function dpActivePreset() {
    return dpFindPreset(dispatch.selected) || dispatch.presets[0] || null;
  }
  function dpTokenContext(comp, indexZero, forFile) {
    var proj = dispatch.project || {};
    var now = dispatch.now || new Date();
    return {
      compName: comp ? String(comp.name || "Untitled") : "Untitled",
      index: (Number(indexZero) || 0) + 1,
      projectName: proj.projectName || "Project",
      projectFolder: proj.projectFolder || "",
      projectFolderName: dpBaseName(proj.projectFolder) || proj.projectName || "Project",
      date: dpDateStamp(now),
      time: dpTimeStamp(now),
      forFile: !!forFile
    };
  }
  function dpResolveTokens(template, ctx) {
    var s = String(template == null ? "" : template);
    var comp = dpSanitizeBase(ctx.compName) || "Untitled";
    var project = dpSanitizeBase(ctx.projectName) || "Project";
    var folder = ctx.forFile ? dpSanitizeBase(ctx.projectFolderName) : String(ctx.projectFolder || "");
    s = s.replace(/\{comp\}/gi, comp);
    s = s.replace(/\{index\}/gi, dpPad2(ctx.index || 1));
    s = s.replace(/\{date\}/gi, ctx.date || "");
    s = s.replace(/\{time\}/gi, ctx.time || "");
    s = s.replace(/\{project folder\}/gi, folder);
    s = s.replace(/\{project\}/gi, project);
    return s;
  }
  function dpFileBaseFor(preset, index, comp) {
    var raw = dpResolveTokens((preset && preset.file) || "{comp}", dpTokenContext(comp, index, true));
    var base = dpSanitizeBase(raw);
    if (!base) base = dpSanitizeBase(comp && comp.name ? comp.name : "Untitled") || "Untitled";
    return base;
  }
  function dpDefaultFolderInfo() {
    var preset = dpActivePreset();
    var template = (preset && preset.folder) ? preset.folder : "Renders";
    var first = dispatch.comps.length ? dispatch.comps[0] : null;
    var resolved = dpResolveTokens(template, dpTokenContext(first, 0, false));
    resolved = dpTrim(resolved).replace(/[\\\/]+/g, "/").replace(/^\/+|\/+$/g, "");
    if (!resolved) resolved = "Renders";
    var proj = dispatch.project || {};
    if (proj.defaultFolderKind === "package" && proj.defaultFolder) {
      return { path: String(proj.defaultFolder), display: dpBaseName(proj.defaultFolder) || "04 Output", kind: "package" };
    }
    var sep = dpSepFor(proj.projectFolder || proj.defaultFolder || "");
    var root = String(proj.projectFolder || "").replace(/[\\\/]+$/, "");
    var path = root ? (root + sep + resolved.replace(/\//g, sep)) : resolved.replace(/\//g, sep);
    return { path: path, display: resolved, kind: "renders" };
  }
  function dpShowError(msg) {
    var el = $("dpError");
    if (!el) return;
    el.textContent = msg || "";
    el.hidden = !msg;
  }
  function dpShowEditorError(msg) {
    var el = $("dpeError");
    if (!el) return;
    el.textContent = msg || "";
    el.hidden = !msg;
  }
  function dpRenderFolderNote() {
    var note = $("dpFolderNote");
    if (!note) return;
    note.innerHTML = "";
    if (dispatch.folderCustom) {
      note.appendChild(document.createTextNode("Custom folder \u00b7 "));
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "dp-use-default";
      btn.id = "dpUseDefaultBtn";
      btn.textContent = "Use default";
      note.appendChild(btn);
    } else {
      var info = dpDefaultFolderInfo();
      note.appendChild(document.createTextNode(info.kind === "package" ? "Using package default - " : "Using default - "));
      var b = document.createElement("b");
      b.textContent = info.display;
      note.appendChild(b);
    }
  }
  function dpUpdateFolderUi() {
    var input = $("dpFolder");
    if (!input) return;
    input.value = dispatch.folder;
    input.readOnly = !dispatch.folderCustom;
    input.classList.toggle("is-default", !dispatch.folderCustom);
    dpRenderFolderNote();
  }
  function dpResetFolderDefault() {
    var info = dpDefaultFolderInfo();
    dispatch.folderCustom = false;
    dispatch.folder = info.path;
    dpUpdateFolderUi();
  }
  function dpSetFolderCustom(folder) {
    dispatch.folderCustom = true;
    dispatch.folder = folder;
    dpUpdateFolderUi();
    dpShowError("");
  }
  function dpRenderCompList() {
    var box = $("dpCompList");
    if (!box) return;
    box.innerHTML = "";
    var preset = dpActivePreset();
    var ext = dpExtFromTemplate(preset ? preset.output : "");
    dispatch.comps.forEach(function (comp, i) {
      var item = dispatch.items[i];
      var wrapItem = document.createElement("div");
      wrapItem.className = "dp-comp-item";
      var head = document.createElement("div");
      head.className = "dp-comp-row";
      var dot = document.createElement("span");
      dot.className = "dp-comp-dot";
      dot.setAttribute("aria-hidden", "true");
      var name = document.createElement("span");
      name.className = "dp-comp-name";
      name.textContent = String(comp.name || "Untitled");
      head.appendChild(dot);
      head.appendChild(name);
      var fileWrap = document.createElement("div");
      fileWrap.className = "dp-file-wrap";
      var input = document.createElement("input");
      input.type = "text";
      input.id = "dpFile" + i;
      input.className = "text dp-file-input";
      input.value = item ? item.base : "";
      input.autocomplete = "off";
      input.spellcheck = false;
      input.setAttribute("aria-label", "Output file name for " + (comp.name || "composition"));
      (function (idx, inp) {
        inp.addEventListener("input", function () {
          if (!dispatch.items[idx]) return;
          dispatch.items[idx].base = inp.value;
          dispatch.items[idx].dirty = inp.value !== dispatch.items[idx].auto;
          dpShowError("");
        });
        inp.addEventListener("keydown", function (e) {
          if (e.key === "Enter") e.preventDefault();
        });
      })(i, input);
      var extEl = document.createElement("span");
      extEl.className = "dp-file-ext";
      extEl.id = "dpExt" + i;
      extEl.textContent = ext;
      fileWrap.appendChild(input);
      fileWrap.appendChild(extEl);
      wrapItem.appendChild(head);
      wrapItem.appendChild(fileWrap);
      box.appendChild(wrapItem);
    });
  }
  function dpRenderPills() {
    var row = $("dpPresetRow");
    if (!row) return;
    row.innerHTML = "";
    dispatch.presets.forEach(function (preset) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "dp-pill" + (preset.id === dispatch.selected ? " is-on" : "");
      btn.setAttribute("role", "radio");
      btn.setAttribute("aria-checked", preset.id === dispatch.selected ? "true" : "false");
      btn.setAttribute("data-preset-id", preset.id);
      btn.title = "Right-click to edit preset";
      btn.textContent = preset.label;
      btn.addEventListener("click", function () { dpSelectPreset(preset.id); });
      btn.addEventListener("contextmenu", function (e) {
        e.preventDefault();
        dpOpenPresetMenu(preset.id, e.clientX, e.clientY);
      });
      row.appendChild(btn);
    });
    var add = document.createElement("button");
    add.type = "button";
    add.id = "dpAddPreset";
    add.className = "dp-pill dp-pill-add";
    add.textContent = "+";
    add.title = "Add custom preset";
    add.setAttribute("aria-label", "Add custom preset");
    add.addEventListener("click", function () { dpOpenPresetEditor("new", ""); });
    row.appendChild(add);
  }
  function dpApplyNaming() {
    var preset = dpActivePreset();
    var ext = dpExtFromTemplate(preset ? preset.output : "");
    for (var i = 0; i < dispatch.comps.length; i++) {
      var item = dispatch.items[i];
      if (!item) continue;
      var auto = dpFileBaseFor(preset, i, dispatch.comps[i]);
      item.auto = auto;
      if (!item.dirty) item.base = auto;
      var input = $("dpFile" + i);
      if (input && !item.dirty) input.value = item.base;
      var extEl = $("dpExt" + i);
      if (extEl) extEl.textContent = ext;
    }
  }
  function dpSelectPreset(id) {
    if (dispatch.busy) return;
    var preset = dpFindPreset(id);
    if (!preset) return;
    if (dispatch.selected !== id) {
      dispatch.selected = id;
      dispatch.store.selected = id;
      dpSaveStore(dispatch.store);
      dpRenderPills();
      dpApplyNaming();
      if (!dispatch.folderCustom) dpResetFolderDefault();
    }
    dpShowError("");
  }
  function dpClosePresetMenu() {
    var menu = $("dpPresetMenu");
    if (menu) menu.hidden = true;
  }
  function dpOpenPresetMenu(id, x, y) {
    var preset = dpFindPreset(id);
    var menu = $("dpPresetMenu");
    if (!preset || !menu) return;
    menu.innerHTML = "";
    function addItem(label, cls, fn) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "dp-menu-item" + (cls ? " " + cls : "");
      btn.setAttribute("role", "menuitem");
      btn.textContent = label;
      btn.addEventListener("click", function () { dpClosePresetMenu(); fn(); });
      menu.appendChild(btn);
    }
    addItem("Edit preset", "", function () { dpOpenPresetEditor("edit", id); });
    addItem("Duplicate as custom", "", function () { dpDuplicatePreset(id); });
    if (preset.builtin) addItem("Reset built-in", "", function () { dpResetBuiltinPreset(id); });
    else addItem("Delete preset", "danger", function () { dpDeleteCustomPreset(id); });
    menu.hidden = false;
    var mw = menu.offsetWidth || 176;
    var mh = menu.offsetHeight || 110;
    var vw = window.innerWidth || document.documentElement.clientWidth || 800;
    var vh = window.innerHeight || document.documentElement.clientHeight || 600;
    var left = Math.max(8, Math.min(x, vw - mw - 8));
    var top = Math.max(8, Math.min(y, vh - mh - 8));
    menu.style.left = Math.round(left) + "px";
    menu.style.top = Math.round(top) + "px";
  }
  function dpUniqueLabel(base) {
    var wanted = dpTrim(base) || "Custom preset";
    var candidate = wanted, n = 2, exists = true;
    while (exists) {
      exists = false;
      for (var i = 0; i < dispatch.presets.length; i++) {
        if (dispatch.presets[i].label.toLowerCase() === candidate.toLowerCase()) { exists = true; break; }
      }
      if (exists) { candidate = wanted + " " + n; n++; }
    }
    return candidate;
  }
  function dpDuplicatePreset(id) {
    var src = dpFindPreset(id);
    if (!src) return;
    var copy = {
      id: "dp_custom_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
      label: dpUniqueLabel(src.label + " copy"),
      folder: src.folder, file: src.file, output: src.output, render: src.render, range: src.range
    };
    dispatch.store.custom.push(copy);
    dispatch.selected = copy.id;
    dispatch.store.selected = copy.id;
    dpSaveStore(dispatch.store);
    dpRefreshPresets();
    dpRenderPills();
    dpApplyNaming();
    if (!dispatch.folderCustom) dpResetFolderDefault();
    dpShowError("");
    toast("Duplicated as \"" + copy.label + "\"");
  }
  function dpResetBuiltinPreset(id) {
    if (!DISPATCH_BUILTIN_DEFAULTS[id]) return;
    delete dispatch.store.builtins[id];
    dpSaveStore(dispatch.store);
    dpRefreshPresets();
    dpRenderPills();
    if (dispatch.selected === id) {
      dpApplyNaming();
      if (!dispatch.folderCustom) dpResetFolderDefault();
    }
    dpShowError("");
    toast("Reset " + DISPATCH_BUILTIN_DEFAULTS[id].label + " to defaults");
  }
  function dpDeleteCustomPreset(id) {
    var custom = dispatch.store.custom || [];
    var idx = -1;
    for (var i = 0; i < custom.length; i++) if (custom[i].id === id) { idx = i; break; }
    if (idx < 0) return;
    var wasSelected = dispatch.selected === id;
    custom.splice(idx, 1);
    if (wasSelected) dispatch.selected = "prores";
    dispatch.store.selected = dispatch.selected;
    dpSaveStore(dispatch.store);
    dpRefreshPresets();
    dpRenderPills();
    if (wasSelected) {
      dpApplyNaming();
      if (!dispatch.folderCustom) dpResetFolderDefault();
    }
    dpShowError("");
    toast("Preset deleted");
  }
  function dpSetEditorRange(range) {
    var val = range === "workarea" ? "workarea" : "fullcomp";
    $$("#dpeRangeRow input[name='dpeRange']").forEach(function (input) {
      input.checked = input.value === val;
      var pill = input.closest ? input.closest(".dp-range-pill") : null;
      if (pill) pill.classList.toggle("is-on", input.checked);
    });
  }
  function dpEditorFields() {
    var checked = document.querySelector("#dpeRangeRow input[name='dpeRange']:checked");
    return {
      label: dpTrim($("dpeName").value),
      folder: dpTrim($("dpeFolder").value),
      file: dpTrim($("dpeFile").value),
      output: dpTrim($("dpeOutput").value),
      render: dpTrim($("dpeRender").value) || "Best Settings",
      range: checked && checked.value === "workarea" ? "workarea" : "fullcomp"
    };
  }
  function dpUpdateEditorPreview() {
    var box = $("dpePreview");
    if (!box) return;
    var folderTpl = $("dpeFolder") ? $("dpeFolder").value : "Renders";
    var fileTpl = $("dpeFile") ? $("dpeFile").value : "{comp}_v{index}";
    var outputTpl = $("dpeOutput") ? $("dpeOutput").value : "";
    var first = dispatch.comps.length ? dispatch.comps[0] : { name: "Untitled" };
    var folder = dpTrim(dpResolveTokens(folderTpl || "Renders", dpTokenContext(first, 0, false))).replace(/[\\\/]+/g, "/").replace(/^\/+|\/+$/g, "");
    var base = dpSanitizeBase(dpResolveTokens(fileTpl || "{comp}_v{index}", dpTokenContext(first, 0, true)));
    if (!base) base = dpSanitizeBase(first.name) || "Untitled";
    box.innerHTML = "";
    if (folder) box.appendChild(document.createTextNode(folder + "/"));
    var b = document.createElement("b");
    b.textContent = base + dpExtFromTemplate(outputTpl);
    box.appendChild(b);
  }
  function dpOpenPresetEditor(mode, id) {
    if (!dispatch.open) return;
    dpClosePresetMenu();
    var fields, builtin = false, targetId = "";
    if (mode === "edit") {
      var preset = dpFindPreset(id);
      if (!preset) return;
      fields = { label: preset.label, folder: preset.folder, file: preset.file, output: preset.output, render: preset.render, range: preset.range };
      builtin = !!preset.builtin;
      targetId = preset.id;
    } else {
      fields = { label: "", folder: "Renders", file: "{comp}_v{index}", output: "", render: "Best Settings", range: "fullcomp" };
      mode = "new";
    }
    dispatch.editor.open = true;
    dispatch.editor.mode = mode;
    dispatch.editor.targetId = targetId;
    dispatch.editor.builtin = builtin;
    dispatch.editor.lastField = "dpeFile";
    $("dpeName").value = fields.label;
    $("dpeFolder").value = fields.folder;
    $("dpeFile").value = fields.file;
    $("dpeOutput").value = fields.output;
    $("dpeRender").value = fields.render;
    dpSetEditorRange(fields.range);
    $("dpeResetBtn").hidden = !builtin;
    dpShowEditorError("");
    dpUpdateEditorPreview();
    openOverlay("dispatchPresetOverlay");
    setTimeout(function () {
      if (!dispatch.editor.open) return;
      try {
        $("dpeName").focus();
        if (mode === "edit") $("dpeName").select();
      } catch (e) {}
    }, 0);
  }
  function dpCancelPresetEditor() {
    dispatch.editor.open = false;
    dpShowEditorError("");
    if (!$("dispatchPresetOverlay").hidden) closeOverlay("dispatchPresetOverlay");
  }
  function dpResetEditorBuiltin() {
    if (!dispatch.editor.open || !dispatch.editor.builtin) return;
    var def = DISPATCH_BUILTIN_DEFAULTS[dispatch.editor.targetId];
    if (!def) return;
    $("dpeName").value = def.label;
    $("dpeFolder").value = def.folder;
    $("dpeFile").value = def.file;
    $("dpeOutput").value = def.output;
    $("dpeRender").value = def.render;
    dpSetEditorRange(def.range);
    dpShowEditorError("");
    dpUpdateEditorPreview();
  }
  function dpSavePresetEditor() {
    if (!dispatch.editor.open) return;
    var fields = dpEditorFields();
    if (!fields.label) {
      dpShowEditorError("Enter a preset name.");
      try { $("dpeName").focus(); } catch (e1) {}
      return;
    }
    if (!fields.file) {
      dpShowEditorError("Enter a file template.");
      try { $("dpeFile").focus(); } catch (e2) {}
      return;
    }
    if (!fields.output) {
      dpShowEditorError("Enter an output module template.");
      try { $("dpeOutput").focus(); } catch (e3) {}
      return;
    }
    fields.folder = fields.folder || "Renders";
    fields.render = fields.render || "Best Settings";
    dpShowEditorError("");
    var mode = dispatch.editor.mode;
    var savedId;
    if (mode === "edit") {
      savedId = dispatch.editor.targetId;
      if (dispatch.editor.builtin) {
        dispatch.store.builtins[savedId] = fields;
      } else {
        var custom = dispatch.store.custom || [];
        for (var i = 0; i < custom.length; i++) {
          if (custom[i].id === savedId) {
            custom[i] = { id: savedId, label: fields.label, folder: fields.folder, file: fields.file, output: fields.output, render: fields.render, range: fields.range };
            break;
          }
        }
      }
    } else {
      savedId = "dp_custom_" + Date.now() + "_" + Math.floor(Math.random() * 1000);
      dispatch.store.custom.push({ id: savedId, label: fields.label, folder: fields.folder, file: fields.file, output: fields.output, render: fields.render, range: fields.range });
      dispatch.selected = savedId;
    }
    dispatch.store.selected = dispatch.selected;
    dpSaveStore(dispatch.store);
    dpRefreshPresets();
    dpRenderPills();
    dispatch.editor.open = false;
    closeOverlay("dispatchPresetOverlay");
    if (dispatch.selected === savedId) {
      dpApplyNaming();
      if (!dispatch.folderCustom) dpResetFolderDefault();
    }
    dpShowError("");
    toast(mode === "new" ? "Custom preset added" : "Preset saved");
  }
  function dpInsertToken(token) {
    var el = $(dispatch.editor.lastField === "dpeFolder" ? "dpeFolder" : "dpeFile");
    if (!el) return;
    var start = el.selectionStart, end = el.selectionEnd;
    var val = el.value || "";
    if (typeof start !== "number" || typeof end !== "number") { start = end = val.length; }
    el.value = val.slice(0, start) + token + val.slice(end);
    var pos = start + token.length;
    try { el.focus(); el.setSelectionRange(pos, pos); } catch (e) {}
    dpUpdateEditorPreview();
  }
  function dpRenderTokens() {
    var row = $("dpeTokens");
    if (!row) return;
    row.innerHTML = "";
    DISPATCH_TOKEN_LIST.forEach(function (token) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "dp-token";
      btn.textContent = token;
      btn.title = "Insert " + token;
      btn.addEventListener("mousedown", function (e) { e.preventDefault(); });
      btn.addEventListener("click", function () { dpInsertToken(token); });
      row.appendChild(btn);
    });
    var note = document.createElement("span");
    note.className = "dp-token dp-token-note";
    note.textContent = "extension is fixed by the preset";
    row.appendChild(note);
  }
  function openDispatchModal() {
    if (dispatch.open || dispatch.opening) return;
    dispatch.opening = true;
    dpCallHost("dispatch", { op: "inspect" }).then(function (res) {
      dispatch.opening = false;
      if (!res || res.ok === false) {
        showMessage("Dispatch", cpErrorMessage(res, "Select one or more compositions in the Project panel, or open a composition and try again."), cpErrorDetails(res));
        return;
      }
      var info = (res && res.dispatch) || {};
      var comps = info.comps || [];
      if (!comps.length) {
        showMessage("Dispatch", "Select one or more compositions in the Project panel, or open a composition and try again.");
        return;
      }
      var ids = [];
      if (info.compIds && info.compIds.length) ids = info.compIds.slice();
      else comps.forEach(function (c) { ids.push(c.id); });
      dispatch.store = dpLoadStore();
      dispatch.selected = dispatch.store.selected || "prores";
      dpRefreshPresets();
      dispatch.comps = comps;
      dispatch.compIds = ids;
      dispatch.project = {
        projectName: info.projectName || "Project",
        projectFolder: info.projectFolder || "",
        defaultFolder: info.defaultFolder || "",
        defaultFolderKind: info.defaultFolderKind === "package" ? "package" : "renders"
      };
      dispatch.now = new Date();
      var preset = dpActivePreset();
      dispatch.items = comps.map(function (comp, i) {
        var base = dpFileBaseFor(preset, i, comp);
        return { id: comp.id, base: base, auto: base, dirty: false };
      });
      dispatch.busy = false;
      dispatch.folderCustom = false;
      dispatch.editor.open = false;
      $("dpCount").textContent = comps.length + " selected";
      dpRenderCompList();
      dpRenderPills();
      dpResetFolderDefault();
      dpShowError("");
      dispatch.open = true;
      openOverlay("dispatchOverlay");
      setTimeout(function () {
        if (!dispatch.open) return;
        var first = $("dpFile0");
        if (first) { try { first.focus(); } catch (e) {} }
      }, 0);
    }).catch(function (err) {
      dispatch.opening = false;
      showMessage("Dispatch", err && err.message ? err.message : String(err));
    });
  }
  window.CF_DISPATCH = { open: openDispatchModal };
  function cancelDispatchModal() {
    if (dispatch.busy) return;
    dpClosePresetMenu();
    dispatch.open = false;
    dispatch.editor.open = false;
    dpShowError("");
    if (!$("dispatchPresetOverlay").hidden) closeOverlay("dispatchPresetOverlay");
    if (!$("dispatchOverlay").hidden) closeOverlay("dispatchOverlay");
  }
  function dpBrowseFolder() {
    if (!dispatch.open || dispatch.busy) return;
    var btn = $("dpBrowseBtn");
    if (btn) btn.disabled = true;
    dpCallHost("dispatch", { op: "browse", start: dispatch.folder || "" }).then(function (res) {
      if (btn) btn.disabled = false;
      if (!res || res.ok === false) {
        dpShowError(cpErrorMessage(res, "Could not open the folder picker."));
        return;
      }
      var info = (res && res.dispatch) || {};
      if (!info.cancelled && info.folder) dpSetFolderCustom(String(info.folder));
    }).catch(function (err) {
      if (btn) btn.disabled = false;
      dpShowError(err && err.message ? err.message : String(err));
    });
  }
  function dpSetBusyUi(on) {
    var modal = document.querySelector("#dispatchOverlay .dispatch-modal");
    if (modal) modal.classList.toggle("is-busy", !!on);
    ["dpQueueBtn", "dpRenderBtn", "dpCancelBtn", "dpCloseBtn", "dpBrowseBtn"].forEach(function (id) {
      var el = $(id);
      if (el) el.disabled = !!on;
    });
  }
  function dpCollectItems() {
    var preset = dpActivePreset();
    var ext = dpExtFromTemplate(preset ? preset.output : "");
    var items = [], seen = {};
    for (var i = 0; i < dispatch.comps.length; i++) {
      var item = dispatch.items[i] || {};
      var input = $("dpFile" + i);
      var raw = input ? input.value : item.base;
      var base = dpStripExt(dpSanitizeBase(raw), ext);
      if (!base) return { error: "Enter a file name for every composition.", focusIndex: i };
      var key = base.toLowerCase();
      if (seen[key]) return { error: "Two compositions use the same output file name: " + base + ext, focusIndex: i };
      seen[key] = true;
      items.push({ id: dispatch.comps[i].id, fileBase: base });
    }
    return { items: items };
  }
  function dpRunDispatch(renderNow) {
    if (!dispatch.open || dispatch.busy) return;
    dpClosePresetMenu();
    var folder = dpTrim($("dpFolder") ? $("dpFolder").value : dispatch.folder);
    if (!folder) {
      dpShowError("Choose an output folder.");
      try { $("dpBrowseBtn").focus(); } catch (eF) {}
      return;
    }
    var collected = dpCollectItems();
    if (collected.error) {
      dpShowError(collected.error);
      var focusEl = $("dpFile" + collected.focusIndex);
      if (focusEl) { try { focusEl.focus(); } catch (eI) {} }
      return;
    }
    var preset = dpActivePreset();
    if (!preset) { dpShowError("Choose a preset."); return; }
    if (!preset.output) {
      dpShowError("The selected preset has no output module template. Edit the preset and try again.");
      return;
    }
    var ext = dpExtFromTemplate(preset.output);
    var payload = {
      op: "dispatch",
      compIds: dispatch.compIds.slice(),
      folder: folder,
      renderNow: !!renderNow,
      preset: {
        label: preset.label,
        outputTemplate: preset.output,
        renderTemplate: preset.render || "Best Settings",
        range: preset.range === "workarea" ? "workarea" : "fullcomp",
        ext: ext
      },
      items: collected.items
    };
    dpShowError("");
    dispatch.busy = true;
    dpSetBusyUi(true);
    dpCallHost("dispatch", payload).then(function (res) {
      dispatch.busy = false;
      dpSetBusyUi(false);
      if (!res || res.ok === false) {
        if (!dispatch.open) return;
        dpShowError(cpErrorMessage(res, "Dispatch could not queue the selected compositions."));
        return;
      }
      var count = collected.items.length;
      var summary = res.summary || (renderNow
        ? ("Rendered " + count + " composition" + (count === 1 ? "" : "s"))
        : ("Queued " + count + " composition" + (count === 1 ? "" : "s") + " in Render Queue"));
      if (dispatch.open) {
        dispatch.open = false;
        dispatch.editor.open = false;
        if (!$("dispatchPresetOverlay").hidden) closeOverlay("dispatchPresetOverlay");
        closeOverlay("dispatchOverlay");
      }
      toast(summary);
    }).catch(function (err) {
      dispatch.busy = false;
      dpSetBusyUi(false);
      if (dispatch.open) dpShowError(err && err.message ? err.message : String(err));
    });
  }
  function initDispatchUi() {
    var row = $("dpPresetRow");
    if (!row) return;
    dpRenderTokens();
    $("dpBrowseBtn").addEventListener("click", dpBrowseFolder);
    $("dpCancelBtn").addEventListener("click", cancelDispatchModal);
    $("dpCloseBtn").addEventListener("click", cancelDispatchModal);
    $("dpQueueBtn").addEventListener("click", function () { dpRunDispatch(false); });
    $("dpRenderBtn").addEventListener("click", function () { dpRunDispatch(true); });
    $("dpFolder").addEventListener("input", function () {
      if (!dispatch.open || dispatch.busy) return;
      dispatch.folder = $("dpFolder").value;
      dpShowError("");
    });
    $("dpFolderNote").addEventListener("click", function (e) {
      var target = e.target && e.target.closest ? e.target.closest(".dp-use-default") : null;
      if (!target || dispatch.busy) return;
      dpResetFolderDefault();
      dpShowError("");
    });
    document.addEventListener("mousedown", function (e) {
      var menu = $("dpPresetMenu");
      if (!menu || menu.hidden) return;
      if (menu.contains(e.target)) return;
      dpClosePresetMenu();
    }, true);
    window.addEventListener("resize", function () { dpClosePresetMenu(); });
    $("dispatchOverlay").addEventListener("scroll", function () { dpClosePresetMenu(); }, true);
    ["dpeName", "dpeFolder", "dpeFile", "dpeOutput", "dpeRender"].forEach(function (id) {
      var el = $(id);
      if (!el) return;
      el.addEventListener("input", function () { dpShowEditorError(""); dpUpdateEditorPreview(); });
      el.addEventListener("keydown", function (e) {
        if (e.key === "Enter") { e.preventDefault(); dpSavePresetEditor(); }
      });
    });
    ["dpeFile", "dpeFolder"].forEach(function (id) {
      var el = $(id);
      if (!el) return;
      el.addEventListener("focus", function () { dispatch.editor.lastField = id; });
    });
    $$("#dpeRangeRow input[name='dpeRange']").forEach(function (input) {
      input.addEventListener("change", function () {
        if (!input.checked) return;
        dpSetEditorRange(input.value);
      });
    });
    $("dpeResetBtn").addEventListener("click", dpResetEditorBuiltin);
    $("dpeCancelBtn").addEventListener("click", dpCancelPresetEditor);
    $("dpeCloseBtn").addEventListener("click", dpCancelPresetEditor);
    $("dpeSaveBtn").addEventListener("click", dpSavePresetEditor);
  }

  /* True Comp Duplicator modal (slim v3). */
  var trueComp = { open: false, opening: false, busy: false, compIds: [], compNames: [], selectedCount: 0, selectedName: "" };
  function tcCallHost(action, payload) {
    if (window.CF_BRIDGE && typeof window.CF_BRIDGE.callHost === "function") {
      return window.CF_BRIDGE.callHost(action, payload, {});
    }
    return callHost(action, payload, {});
  }
  function tcTrim(v) { return String(v == null ? "" : v).replace(/^\s+|\s+$/g, ""); }
  function tcEsc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function tcPad(n, len) { var s = String(n); while (s.length < len) s = "0" + s; return s; }
  function tcRenameMode() {
    var c = document.querySelector("#trueCompOverlay input[name='tcRenameMode']:checked");
    return c ? c.value : "none";
  }
  function tcSetRenameMode(mode) {
    $$("#trueCompOverlay input[name='tcRenameMode']").forEach(function (r) { r.checked = r.value === mode; });
  }
  function tcCopiesValue() {
    var v = parseInt($("tcCopies").value, 10);
    return (isFinite(v) && v >= 1) ? v : 1;
  }
  function tcPreviewName(base, copyIndex, copies, mode, text) {
    var out = base;
    if (mode === "prefix") out = text + out;
    else if (mode === "suffix") out = out + text;
    if (copies > 1) {
      var m = /(\d+)$/.exec(out);
      if (m) out = out.substring(0, m.index) + tcPad(parseInt(m[1], 10) + copyIndex, m[1].length);
      else out = out + copyIndex;
    }
    return out;
  }
  function tcRenderPreview() {
    var box = $("tcPreview");
    if (!box) return;
    box.innerHTML = "";
    var base = trueComp.selectedName || "Comp";
    var copies = tcCopiesValue();
    var mode = tcRenameMode();
    var text = tcTrim($("tcRenameText").value);
    var frag = document.createDocumentFragment();
    function add(tag, cls, txt) {
      var e = document.createElement(tag);
      if (cls) e.className = cls;
      if (txt != null) e.textContent = txt;
      frag.appendChild(e);
      return e;
    }
    add("b", null, "COPIES");
    add("span", "tc-preview-name", base + (trueComp.selectedCount > 1 ? " +" + (trueComp.selectedCount - 1) : ""));
    add("span", "tc-preview-arrow", "→");
    var n = Math.min(copies, 3);
    for (var i = 1; i <= n; i++) {
      if (i > 1) add("span", "tc-preview-arrow", "·");
      add("span", "tc-name-chip", tcPreviewName(base, i, copies, mode, text));
    }
    if (copies > 3) add("span", "tc-preview-arrow", "+ " + (copies - 3) + " more");
    if ($("tcGroupFolder").checked) {
      add("span", "tc-preview-arrow", "in");
      add("span", "tc-name-chip", tcTrim($("tcFolderName").value) || "Duplicated Comps");
    }
    box.appendChild(frag);
  }
  function tcSync() {
    var mode = tcRenameMode();
    $("tcRenameReveal").hidden = mode === "none";
    $("tcRenameText").placeholder = mode === "prefix" ? "Prefix text — e.g. v2_" : "Suffix text — e.g. _Copy";
    $("tcFolderReveal").hidden = !$("tcGroupFolder").checked;
    tcRenderPreview();
  }
  function tcCollectErrors() {
    var errors = [];
    var mode = tcRenameMode();
    if (mode !== "none" && tcTrim($("tcRenameText").value) === "") {
      errors.push("No value supplied for " + (mode === "prefix" ? "Prefix" : "Suffix") + ".");
    }
    if ($("tcGroupFolder").checked && tcTrim($("tcFolderName").value) === "") {
      errors.push("No value supplied for Group Into Folder.");
    }
    var cv = tcTrim($("tcCopies").value);
    if (!/^\d+$/.test(cv) || parseInt(cv, 10) < 1) {
      errors.push("Invalid Copy Value — must be a positive integer greater than zero.");
    }
    return errors;
  }
  function tcShowErrors(errors) {
    var box = $("tcError");
    if (!box) return;
    if (!errors || !errors.length) { box.hidden = true; box.innerHTML = ""; return; }
    box.innerHTML = "<ul>" + errors.map(function (e) { return "<li>" + tcEsc(e) + "</li>"; }).join("") + "</ul>";
    box.hidden = false;
  }
  function tcClearErrorOnEdit() {
    if (!$("tcError").hidden) tcShowErrors(tcCollectErrors());
  }
  function tcHostMessage(res, fallback) {
    if (res && res.alerts && res.alerts.length && res.alerts[0] && res.alerts[0].message) return res.alerts[0].message;
    if (res && res.error) return res.error;
    if (res && res.message) return res.message;
    return fallback || "The action could not be completed.";
  }
  function tcHostDetails(res) {
    if (res && res.alerts && res.alerts.length) {
      var d = [];
      res.alerts.forEach(function (a) { if (a && a.details) d.push(a.details); });
      if (d.length) return d.join("\n\n");
    }
    return (res && res.details) || "";
  }
  function openTrueCompModal() {
    if (trueComp.open || trueComp.opening) return;
    trueComp.opening = true;
    tcCallHost("trueComp", { op: "inspect" }).then(function (res) {
      trueComp.opening = false;
      if (!res || res.ok === false) {
        showMessage("True Comp Duplicator", tcHostMessage(res, "Select one or more compositions in the Project panel."), tcHostDetails(res));
        return;
      }
      var info = (res && res.trueComp) || {};
      var ids = (info.compIds && info.compIds.length) ? info.compIds.slice() : [];
      if (!ids.length) {
        showMessage("True Comp Duplicator", "Select one or more compositions in the Project panel.");
        return;
      }
      trueComp.open = true;
      trueComp.busy = false;
      trueComp.compIds = ids;
      trueComp.compNames = info.compNames || [];
      trueComp.selectedCount = info.selectedCount || ids.length;
      trueComp.selectedName = trueComp.compNames.length ? trueComp.compNames[0] : "Comp";
      var label = trueComp.selectedCount > 1 ? (trueComp.selectedCount + " compositions") : tcEsc(trueComp.selectedName);
      $("tcTargetText").innerHTML = "Selected: <b>" + label + "</b> · " + (info.compCount || 1) + " comps, " + (info.folderCount || 0) + " folders, " + (info.footageCount || 0) + " footage";
      $("tcCopies").value = "1";
      tcSetRenameMode("none");
      $("tcRenameText").value = "";
      $("tcExpressions").checked = true;
      $("tcGroupFolder").checked = false;
      $("tcFolderName").value = "";
      tcShowErrors([]);
      tcSync();
      openOverlay("trueCompOverlay");
      setTimeout(function () {
        if (!trueComp.open) return;
        try { $("tcCopies").focus(); $("tcCopies").select(); } catch (err) {}
      }, 0);
    }).catch(function (err) {
      trueComp.opening = false;
      showMessage("True Comp Duplicator", err && err.message ? err.message : String(err));
    });
  }
  function cancelTrueCompModal() {
    if (trueComp.busy) return;
    if (!trueComp.open) {
      if (!$("trueCompOverlay").hidden) closeOverlay("trueCompOverlay");
      return;
    }
    trueComp.open = false;
    closeOverlay("trueCompOverlay");
    tcShowErrors([]);
  }
  function tcDuplicateSelected() {
    if (!trueComp.open || trueComp.busy) return;
    var errors = tcCollectErrors();
    tcShowErrors(errors);
    if (errors.length) { toast("Fix the highlighted fields"); return; }
    var payload = {
      op: "duplicate",
      compIds: trueComp.compIds.slice(),
      copies: parseInt(tcTrim($("tcCopies").value), 10),
      renameMode: tcRenameMode(),
      renameText: tcTrim($("tcRenameText").value),
      updateExpressions: $("tcExpressions").checked,
      groupFolder: $("tcGroupFolder").checked,
      folderName: tcTrim($("tcFolderName").value)
    };
    trueComp.busy = true;
    var btn = $("tcDuplicateBtn");
    var oldText = btn.textContent;
    btn.disabled = true; btn.textContent = "Duplicating…";
    $("tcCancelBtn").disabled = true; $("tcCloseBtn").disabled = true;
    function finishBusy() {
      trueComp.busy = false;
      btn.disabled = false; btn.textContent = oldText;
      $("tcCancelBtn").disabled = false; $("tcCloseBtn").disabled = false;
    }
    tcCallHost("trueComp", payload).then(function (res) {
      if (!res || res.ok === false) {
        finishBusy();
        var msg = tcHostMessage(res, "The duplication did not complete.");
        tcShowErrors([msg]);
        showMessage("True Comp Duplicator", msg, tcHostDetails(res));
        return;
      }
      finishBusy();
      trueComp.open = false;
      closeOverlay("trueCompOverlay");
      tcShowErrors([]);
      var summary = res.summary || "Duplicated selected compositions";
      toast(summary);
      if (res.expressionErrors && res.expressionErrors.length) {
        showMessage("True Comp Duplicator", summary, res.expressionErrors.join("\n\n"));
      }
    }).catch(function (err) {
      finishBusy();
      var msg = err && err.message ? err.message : String(err);
      tcShowErrors([msg]);
      showMessage("True Comp Duplicator", msg);
    });
  }
  function initTrueCompUi() {
    if (!$("trueCompOverlay")) return;
    $("tcCopiesMinus").addEventListener("click", function () {
      var v = tcCopiesValue() - 1;
      if (v < 1) v = 1;
      $("tcCopies").value = String(v);
      tcClearErrorOnEdit();
      tcRenderPreview();
    });
    $("tcCopiesPlus").addEventListener("click", function () {
      $("tcCopies").value = String(tcCopiesValue() + 1);
      tcClearErrorOnEdit();
      tcRenderPreview();
    });
    $("tcCopies").addEventListener("input", function () { tcClearErrorOnEdit(); tcRenderPreview(); });
    $$("#trueCompOverlay input[name='tcRenameMode']").forEach(function (r) {
      r.addEventListener("change", function () { tcClearErrorOnEdit(); tcSync(); });
    });
    $("tcRenameText").addEventListener("input", function () { tcClearErrorOnEdit(); tcRenderPreview(); });
    $("tcExpressions").addEventListener("change", tcClearErrorOnEdit);
    $("tcGroupFolder").addEventListener("change", function () { tcClearErrorOnEdit(); tcSync(); });
    $("tcFolderName").addEventListener("input", function () { tcClearErrorOnEdit(); tcRenderPreview(); });
    ["tcCopies", "tcRenameText", "tcFolderName"].forEach(function (id) {
      var el = $(id);
      if (!el) return;
      el.addEventListener("keydown", function (e) {
        if (e.key === "Enter") { e.preventDefault(); tcDuplicateSelected(); }
      });
    });
    $("tcCancelBtn").addEventListener("click", cancelTrueCompModal);
    $("tcCloseBtn").addEventListener("click", cancelTrueCompModal);
    $("tcDuplicateBtn").addEventListener("click", tcDuplicateSelected);
  }
  window.CF_TRUE_COMP = { open: openTrueCompModal };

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

  /* ---- Custom tooltips + suite section-line hints ---- */
  var tipTarget = null;
  var tipTimer = null;
  var hintSection = null;
  var hintTip = null;

  function hintEsc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  /* Short hints use " · " separators and "Shift: ..." / "Ctrl/Cmd: ..." / "Alt: ..."
     segments. Modifier keys become <kbd> chips; live modifier previews
     ("Fit Width — hold Shift") fold into the same chip form. */
  function formatSuiteHint(raw) {
    var text = String(raw || "").replace(/\s*\n\s*/g, " · ").trim();
    var hold = text.match(/^(.*?)\s+—\s+hold\s+(Shift|Alt|Option|Ctrl|Cmd|Ctrl\/Cmd)$/i);
    if (hold) {
      return '<span class="hint-seg hint-plain">' + hintEsc(hold[1]) + '</span>' +
        '<span class="hint-sep">·</span>' +
        '<span class="hint-seg"><kbd class="hint-key">' + hintEsc(hold[2]) + '</kbd></span>';
    }
    return text.split(/\s*·\s*/).map(function (seg) {
      var m = seg.match(/^(Shift|Ctrl\/Cmd|Alt):\s*(.*)$/i);
      if (m) {
        return '<span class="hint-seg"><kbd class="hint-key">' + hintEsc(m[1]) + '</kbd>' +
          '<span class="hint-desc">' + hintEsc(m[2]) + '</span></span>';
      }
      return '<span class="hint-seg hint-plain">' + hintEsc(seg) + '</span>';
    }).join('<span class="hint-sep">·</span>');
  }

  /* Footer helper scope: action / modifier hints only. Picker labels (colour
     swatches, shape presets/carousel, curve library tiles/tabs) and the long
     CREATE / EXTRACT helpers never write to the footer. */
  var FOOTER_HINT_EXCLUDE_SELECTOR = ".swatch, .swatch-arrow, #currentSwatchBtn, #hexLabel, #pickerBtn, #modeChip, .preset-btn, #shapePrevBtn, #shapeCurrentBtn, #shapeNextBtn, .shape-pop-tile, .shape-popover, .color-popover, .curvy-presets, .curvy-tab, #createBtn, #extractBtn";

  function labelsAreHidden() {
    var content = $("appContent");
    return !!(content && content.classList.contains("hide-labels"));
  }

  function isFooterHintExcluded(target) {
    return !!(target && target.closest && target.closest(FOOTER_HINT_EXCLUDE_SELECTOR));
  }

  function controlLabelFor(target) {
    if (!target || !labelsAreHidden()) return "";
    var holder = target.closest ? target.closest(".suite-tile, .rig-btn") : null;
    if (!holder) return "";
    var labelEl = holder.querySelector(".suite-label, .rig-label");
    return labelEl ? trim(labelEl.textContent || "") : "";
  }

  /* Returns { label, hint }. When labels are hidden, in-scope controls show
     their label once; if the hint already starts with that label (case-
     insensitive) the duplicate wording is collapsed. */
  function helperPartsFor(target, raw) {
    var hint = String(raw || "");
    var label = controlLabelFor(target);
    if (!label || !hint) return { label: label, hint: hint };
    var lowHint = hint.toLowerCase();
    var lowLabel = label.toLowerCase();
    var rest = hint;
    if (lowHint.indexOf(lowLabel) === 0) {
      rest = hint.slice(label.length).replace(/^\s*(?:[\u00b7\u2014\u2013\-:|]\s*)+/, "").trim();
    }
    return { label: label, hint: rest };
  }

  function formatHelperHint(target, raw) {
    var parts = helperPartsFor(target, raw);
    if (!parts.label) return formatSuiteHint(parts.hint);
    var html = '<span class="hint-label">' + hintEsc(parts.label) + "</span>";
    if (parts.hint) html += '<span class="hint-sep">·</span>' + formatSuiteHint(parts.hint);
    return html;
  }

  function helperPlainTextFor(target, raw) {
    var parts = helperPartsFor(target, raw);
    if (!parts.label) return parts.hint;
    return parts.hint ? parts.label + " · " + parts.hint : parts.label;
  }

  function footerHintRawFor(target) {
    if (!target || !target.getAttribute) return "";
    if (target.matches && target.matches(TITLE_HINT_TRIGGER_SELECTOR)) {
      var titleRaw = titleHintRawFor(target);
      if (titleRaw) return titleRaw;
    }
    return target.getAttribute("data-tip") || "";
  }

  function isInPlaceHintVisibleFor(target) {
    if (!target || !target.closest) return false;
    var section = target.closest(".suite-page .suite-section");
    if (section) {
      var head = section.querySelector(".suite-head");
      return !!(head && head.getClientRects().length > 0);
    }
    if (target.matches && target.matches(TITLE_HINT_TRIGGER_SELECTOR)) {
      if (!state.uiCompact) {
        var title = panelTitleForTrigger(target);
        if (title && title.getClientRects().length > 0 && titleHintRawFor(target)) return true;
      }
      if (target.closest("#rigGrid")) {
        var rh = $("rigHint");
        var raw = footerHintRawFor(target);
        if (rh && rh.getClientRects().length > 0) {
          if (rh.textContent === raw) return true;
          var isHovered = false;
          try { isHovered = target.matches(":hover"); } catch (e) {}
          if (isHovered) return true;
        }
      }
    }
    return false;
  }

  function isFooterHintEligible(target) {
    if (!target || !target.closest) return false;
    if (target.closest(".overlay, .modal")) return false;
    if (!target.closest("#app")) return false;
    if (isFooterHintExcluded(target)) return false;
    if (!footerHintRawFor(target)) return false;
    if (isInPlaceHintVisibleFor(target)) return false;
    return true;
  }

  function clearSuiteHint(section) {
    if (!section || section !== hintSection) return;
    var head = section.querySelector(".suite-head");
    var span = head && head.querySelector("span");
    if (head && span && section.__cfHintTitle !== undefined) {
      span.textContent = section.__cfHintTitle;
      head.classList.remove("is-hint");
    }
    hintSection = null;
    hintTip = null;
  }

  function showSuiteHint(section, tipEl) {
    if (!section || !tipEl) return;
    var head = section.querySelector(".suite-head");
    var span = head && head.querySelector("span");
    if (!head || !span) return;
    if (hintSection && hintSection !== section) clearSuiteHint(hintSection);
    if (section.__cfHintTitle === undefined) section.__cfHintTitle = span.textContent;
    var raw = tipEl.getAttribute("data-tip") || "";
    if (!raw) { clearSuiteHint(section); return; }
    var html = formatHelperHint(tipEl, raw);
    if (span.innerHTML !== html) span.innerHTML = html;
    head.classList.add("is-hint");
    hintSection = section;
    hintTip = tipEl;
  }

  /* Panel 1 title hints: MATCH/RESET, the NAMING fields, RIG tools and the
     panel titles themselves replace their panel title with a short helper
     line while hovered or focused. Reuses suite helper formatting (chips). */
  var titleHintTitle = null;
  var titleHintTrigger = null;
  var TITLE_HINT_TRIGGER_SELECTOR = "#matchBtn, #resetBtn, #nameField, #sideDropdown, #limbDropdown, #rigGrid .rig-btn, #appContent .workspace .panel-title[data-title-tip]";

  function panelTitleForTrigger(trigger) {
    var panel = trigger && trigger.closest ? trigger.closest(".workspace .panel") : null;
    return panel ? panel.querySelector(".panel-title") : null;
  }

  function titleHintRawFor(trigger) {
    if (!trigger) return "";
    if (trigger.closest && trigger.closest("#rigGrid")) {
      var def = RIG_BY_ID[trigger.getAttribute("data-rig")];
      return def ? rigHintFor(def, currentMods()) : "";
    }
    return trigger.getAttribute("data-title-tip") || "";
  }

  function clearTitleHint() {
    if (titleHintTitle) {
      if (titleHintTitle.__cfTitleHintHtml !== undefined) {
        titleHintTitle.textContent = titleHintTitle.__cfTitleHintText;
        delete titleHintTitle.__cfTitleHintText;
        delete titleHintTitle.__cfTitleHintHtml;
      }
      titleHintTitle.classList.remove("is-hint");
    }
    titleHintTitle = null;
    titleHintTrigger = null;
  }

  function showTitleHint(trigger) {
    if (!trigger || state.uiCompact) { clearTitleHint(); return; }
    var title = panelTitleForTrigger(trigger);
    var raw = titleHintRawFor(trigger);
    if (!title || !raw) { clearTitleHint(); return; }
    if (titleHintTitle !== title || titleHintTrigger !== trigger) {
      clearTitleHint();
      title.__cfTitleHintText = title.textContent;
      titleHintTitle = title;
      titleHintTrigger = trigger;
    }
    var html = formatHelperHint(trigger, raw);
    if (title.__cfTitleHintHtml !== html) {
      title.innerHTML = html;
      title.__cfTitleHintHtml = html;
    }
    title.classList.add("is-hint");
  }

  function refreshTitleHint() {
    if (!titleHintTrigger || !titleHintTitle) return;
    var raw = titleHintRawFor(titleHintTrigger);
    if (!raw) { clearTitleHint(); return; }
    var html = formatHelperHint(titleHintTrigger, raw);
    if (titleHintTitle.__cfTitleHintHtml !== html) {
      titleHintTitle.innerHTML = html;
      titleHintTitle.__cfTitleHintHtml = html;
    }
  }

  function isSuppressedTooltipControl(target) {
    if (!target || !target.closest) return false;
    if (target.closest(".workspace, .action-pad")) return true;
    return isFooterHintEligible(target);
  }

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
    if (target.closest && target.closest(".suite-page .suite-section")) return;
    if (isSuppressedTooltipControl(target)) return;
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
    if (target.closest && target.closest(".suite-page .suite-section")) return;
    if (isSuppressedTooltipControl(target)) return;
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
      var titleTrigger = e.target && e.target.closest ? e.target.closest(TITLE_HINT_TRIGGER_SELECTOR) : null;
      if (titleTrigger) showTitleHint(titleTrigger);
      else if (titleHintTrigger) clearTitleHint();
      var target = e.target && e.target.closest ? e.target.closest("[data-tip]") : null;
      var section = e.target && e.target.closest ? e.target.closest(".suite-page .suite-section") : null;
      syncFooterHint(target);
      if (section) {
        hideTooltip();
        if (target && section.contains(target)) showSuiteHint(section, target);
        else clearSuiteHint(section);
        return;
      }
      if (isSuppressedTooltipControl(target)) {
        hideTooltip();
        return;
      }
      clearSuiteHint(hintSection);
      if (target) scheduleTooltip(target);
    });
    document.addEventListener("mouseout", function (e) {
      if (titleHintTrigger && e.target && titleHintTrigger.contains(e.target)) {
        var toTitle = e.relatedTarget;
        if (!toTitle || !titleHintTrigger.contains(toTitle)) clearTitleHint();
      }
      var section = e.target && e.target.closest ? e.target.closest(".suite-page .suite-section") : null;
      if (section) {
        var toSec = e.relatedTarget;
        if (!toSec || !section.contains(toSec)) clearSuiteHint(section);
      }
      var from = e.target && e.target.closest ? e.target.closest("[data-tip]") : null;
      if (from) {
        var to = e.relatedTarget;
        if (!to || !to.closest || !to.closest("[data-tip]")) hideTooltip();
      }
      if (footerHintTarget) {
        var toFooter = e.relatedTarget;
        var stayingFooter = toFooter && footerHintTarget.contains(toFooter);
        var movingToTip = toFooter && toFooter.closest && toFooter.closest("[data-tip]");
        var leavingFooterTarget = e.target && (e.target === footerHintTarget || footerHintTarget.contains(e.target));
        if (!stayingFooter && !movingToTip && leavingFooterTarget) clearFooterHint();
      }
    });
    document.addEventListener("focusin", function (e) {
      var titleTrigger = e.target && e.target.closest ? e.target.closest(TITLE_HINT_TRIGGER_SELECTOR) : null;
      if (titleTrigger) showTitleHint(titleTrigger);
      else if (titleHintTrigger) clearTitleHint();
      var target = e.target && e.target.closest ? e.target.closest("[data-tip]") : null;
      var section = e.target && e.target.closest ? e.target.closest(".suite-page .suite-section") : null;
      syncFooterHint(target);
      if (section) {
        hideTooltip();
        if (target && section.contains(target)) showSuiteHint(section, target);
        else clearSuiteHint(section);
        return;
      }
      if (isSuppressedTooltipControl(target)) {
        hideTooltip();
        return;
      }
      clearSuiteHint(hintSection);
      if (target) showTooltip(target);
    });
    document.addEventListener("focusout", function (e) {
      if (titleHintTrigger && e.target && titleHintTrigger.contains(e.target)) {
        var toTitleFocus = e.relatedTarget;
        if (!toTitleFocus || !titleHintTrigger.contains(toTitleFocus)) clearTitleHint();
      }
      var section = e.target && e.target.closest ? e.target.closest(".suite-page .suite-section") : null;
      var to = e.relatedTarget;
      if (section && (!to || !section.contains(to))) clearSuiteHint(section);
      hideTooltip();
      if (footerHintTarget) {
        var stayingFooter = to && footerHintTarget.contains(to);
        var movingToTip = to && to.closest && to.closest("[data-tip]");
        var leavingFooterTarget = e.target && (e.target === footerHintTarget || footerHintTarget.contains(e.target));
        if (!stayingFooter && !movingToTip && leavingFooterTarget) clearFooterHint();
      }
    });
    document.addEventListener("mousedown", hideTooltip);
    document.addEventListener("cfrefresh-tip", function (e) {
      var changed = e.detail && e.detail.target;
      if (titleHintTrigger && changed === titleHintTrigger) refreshTitleHint();
      if (hintTip && changed === hintTip && hintSection) showSuiteHint(hintSection, hintTip);
      if (tipTarget && changed === tipTarget) refreshTooltip();
      if (footerHintTarget && changed && (footerHintTarget === changed || footerHintTarget.contains(changed) || changed.contains(footerHintTarget))) {
        refreshFooterHint();
      }
    });
    document.addEventListener("cfrefresh-labels", function () {
      if (hintSection && hintTip) showSuiteHint(hintSection, hintTip);
      refreshTitleHint();
      refreshFooterHint(true);
      if (hoveredRig) {
        var rigBtn = document.querySelector('#rigGrid .rig-btn[data-rig="' + hoveredRig + '"]');
        var def = RIG_BY_ID[hoveredRig];
        if (rigBtn && def) $("rigHint").textContent = helperPlainTextFor(rigBtn, rigHintFor(def, currentMods()));
      }
    });
    document.addEventListener("click", function (e) {
      if (e.target && e.target.closest && e.target.closest(".page-tab")) {
        clearSuiteHint(hintSection);
        clearTitleHint();
      }
    });
    window.addEventListener("blur", function () {
      clearSuiteHint(hintSection);
      clearTitleHint();
      hideTooltip();
      clearFooterHint();
    });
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

  /* ---- Chain Layers modal (options + puppet-pin order + pin map) ---- */
  var chainModalResolve = null;
  var chainModalMode = "";
  var chainModalLayerName = "";
  var chainModalPins = [];
  var chainModalOrder = [];
  var chainMapActiveId = "";

  function chainPinById(id) {
    for (var i = 0; i < chainModalPins.length; i++) {
      if (chainModalPins[i].id === id) return chainModalPins[i];
    }
    return null;
  }

  function orderedChainPins() {
    var out = [];
    chainModalOrder.forEach(function (id) {
      var item = chainPinById(id);
      if (item) out.push(item);
    });
    return out;
  }

  function openChainLayersModal(res) {
    return new Promise(function (resolve) {
      chainModalResolve = resolve;
      chainModalMode = res.mode || (res.needsPinOrder ? "pins" : "paths");
      chainModalLayerName = res.layerName || "";
      chainModalPins = (res.pins || []).map(function (pin) {
        return { id: pin.id, name: pin.name || "Pin", x: Number(pin.x) || 0, y: Number(pin.y) || 0 };
      });
      chainModalOrder = chainModalPins.map(function (pin) { return pin.id; });
      chainMapActiveId = "";
      $("pinOrderTitle").textContent = "CHAIN LAYERS";
      $("chainUseNulls").checked = chainUseNullsPref();
      var isPins = chainModalMode === "pins";
      var layerText = chainModalLayerName ? "\"" + chainModalLayerName + "\"" : "this layer";
      if (isPins) {
        $("pinOrderMessage").textContent = "Choose the chain order for the puppet pins on " + layerText +
          ". The first pin becomes the chain root; each following pin is parented to the one above it.";
      } else {
        var count = res.pointCount || 0;
        var pathExtra = (res.pathCount || 1) > 1 ? " across " + res.pathCount + " paths" : "";
        $("pinOrderMessage").textContent = "Chain " + count + " path point" + (count === 1 ? "" : "s") + pathExtra +
          " on " + layerText + ". The first point becomes the chain root; each following point is parented to the one above it.";
      }
      $("pinMapWrap").hidden = !isPins || !chainModalPins.length;
      $("pinOrderList").hidden = !isPins;
      $("pinOrderReverse").hidden = !isPins;
      $("pinOrderConfirm").textContent = "Chain";
      if (isPins) {
        renderChainPinList(-1, 0);
        renderChainPinMap();
      } else {
        $("pinOrderList").innerHTML = "";
        $("pinMap").innerHTML = "";
      }
      openOverlay("pinOrderOverlay");
    });
  }

  function highlightChainMapPin(id, on) {
    chainMapActiveId = on ? id : (chainMapActiveId === id ? "" : chainMapActiveId);
    var dots = $("pinMap").querySelectorAll(".pin-map-dot");
    Array.prototype.forEach.call(dots, function (dot) {
      dot.classList.toggle("is-active", dot.getAttribute("data-pin-id") === chainMapActiveId);
    });
  }

  function renderChainPinMap() {
    var svg = $("pinMap");
    if (!svg) return;
    svg.innerHTML = "";
    var pins = chainModalPins;
    if (!pins.length) return;
    var NS = "http://www.w3.org/2000/svg";
    var W = 280, H = 132, PAD = 22, i;
    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    pins.forEach(function (p) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    });
    var spanX = Math.max(1, maxX - minX), spanY = Math.max(1, maxY - minY);
    var scale = Math.min((W - PAD * 2) / spanX, (H - PAD * 2) / spanY);
    if (!isFinite(scale) || scale <= 0) scale = 1;
    var cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
    function mapPoint(p) {
      return [W / 2 + (p.x - cx) * scale, H / 2 + (p.y - cy) * scale];
    }
    var ordered = orderedChainPins();
    function el(name, attrs, text) {
      var node = document.createElementNS(NS, name);
      if (attrs) Object.keys(attrs).forEach(function (k) { node.setAttribute(k, attrs[k]); });
      if (text !== undefined) node.textContent = text;
      return node;
    }
    for (i = 1; i < ordered.length; i++) {
      var a = mapPoint(ordered[i - 1]), b = mapPoint(ordered[i]);
      svg.appendChild(el("line", { "class": "pin-map-link", x1: a[0].toFixed(1), y1: a[1].toFixed(1), x2: b[0].toFixed(1), y2: b[1].toFixed(1) }));
    }
    ordered.forEach(function (p, idx) {
      var m = mapPoint(p);
      var g = el("g", { "class": "pin-map-dot" + (chainMapActiveId === p.id ? " is-active" : ""), "data-pin-id": p.id });
      g.appendChild(el("title", null, (idx + 1) + ". " + p.name));
      g.appendChild(el("circle", { cx: m[0].toFixed(1), cy: m[1].toFixed(1), r: "11" }));
      g.appendChild(el("text", { x: m[0].toFixed(1), y: m[1].toFixed(1), dy: "0.35em" }, String(idx + 1)));
      svg.appendChild(g);
    });
  }

  function renderChainPinList(focusIdx, focusDir) {
    var list = $("pinOrderList");
    if (!list) return;
    list.innerHTML = "";
    var ordered = orderedChainPins();
    ordered.forEach(function (item, idx) {
      var row = document.createElement("li");
      row.className = "pin-order-row";
      row.setAttribute("data-pin-id", item.id);
      row.addEventListener("mouseenter", function () { highlightChainMapPin(item.id, true); });
      row.addEventListener("mouseleave", function () { highlightChainMapPin(item.id, false); });
      row.addEventListener("focusin", function () { highlightChainMapPin(item.id, true); });
      row.addEventListener("focusout", function () { highlightChainMapPin(item.id, false); });
      var num = document.createElement("span");
      num.className = "pin-order-num";
      num.textContent = String(idx + 1);
      var name = document.createElement("span");
      name.className = "pin-order-name";
      name.textContent = item.name;
      name.title = item.name;
      var up = document.createElement("button");
      up.type = "button";
      up.className = "pin-order-move";
      up.textContent = "\u2191";
      up.setAttribute("aria-label", "Move " + item.name + " up");
      up.disabled = idx === 0;
      up.addEventListener("click", function () { moveChainPin(idx, -1); });
      var down = document.createElement("button");
      down.type = "button";
      down.className = "pin-order-move";
      down.textContent = "\u2193";
      down.setAttribute("aria-label", "Move " + item.name + " down");
      down.disabled = idx === ordered.length - 1;
      down.addEventListener("click", function () { moveChainPin(idx, 1); });
      row.appendChild(num);
      row.appendChild(name);
      row.appendChild(up);
      row.appendChild(down);
      list.appendChild(row);
    });
    if (focusIdx >= 0) {
      var rows = list.querySelectorAll(".pin-order-row");
      var row = rows[focusIdx];
      if (row) {
        var moves = row.querySelectorAll(".pin-order-move");
        var target = moves[focusDir < 0 ? 0 : 1];
        if (!target || target.disabled) target = moves[focusDir < 0 ? 1 : 0];
        if (target) { try { target.focus(); } catch (e) {} }
      }
    }
  }

  function moveChainPin(idx, delta) {
    if (!chainModalOrder.length) return;
    var to = idx + delta;
    if (to < 0 || to >= chainModalOrder.length) return;
    var tmp = chainModalOrder[idx];
    chainModalOrder[idx] = chainModalOrder[to];
    chainModalOrder[to] = tmp;
    renderChainPinList(to, delta);
    renderChainPinMap();
  }

  function reverseChainPinOrder() {
    if (!chainModalOrder.length) return;
    chainModalOrder.reverse();
    renderChainPinList(-1, 0);
    renderChainPinMap();
    try { $("pinOrderConfirm").focus(); } catch (e) {}
  }

  function closeChainLayersModal(ok) {
    var resolve = chainModalResolve;
    var mode = chainModalMode;
    var order = chainModalOrder.slice();
    var useNulls = !!$("chainUseNulls").checked;
    chainModalResolve = null;
    chainModalMode = "";
    chainModalLayerName = "";
    chainModalPins = [];
    chainModalOrder = [];
    chainMapActiveId = "";
    closeOverlay("pinOrderOverlay");
    if (!resolve) return;
    if (!ok) { resolve(null); return; }
    resolve({ useNulls: useNulls, pinOrder: mode === "pins" ? order : null });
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
    $("colorCopyBtn").textContent = "Copy";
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
        btn.textContent = "Copied";
        if (copyTimer) clearTimeout(copyTimer);
        copyTimer = setTimeout(function () {
          copyTimer = null;
          if (colorModal.open) btn.textContent = "Copy";
        }, 1200);
      }).catch(function () {
        toast("Could not copy the hex value");
      });
    });

    $("colorCloseBtn").addEventListener("click", function () { closeColorModal(false); });
    $("colorCancelBtn").addEventListener("click", function () { closeColorModal(false); });
    $("colorDoneBtn").addEventListener("click", function () { closeColorModal(true); });
  }

  /* ---- Header settings dropdown ---- */
  var SETTINGS_CHECK_SVG = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8.5 6.3 11.7 13 4.5"/></svg>';
  var SETTINGS_ICONS = {
    appearance: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8Z"/><circle cx="13.5" cy="6.5" r=".65" fill="currentColor" stroke="none"/><circle cx="17.5" cy="10.5" r=".65" fill="currentColor" stroke="none"/><circle cx="8.5" cy="7.5" r=".65" fill="currentColor" stroke="none"/><circle cx="6.5" cy="12.5" r=".65" fill="currentColor" stroke="none"/></svg>',
    compact: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/><line x1="14" y1="10" x2="21" y2="3"/><line x1="3" y1="21" x2="10" y2="14"/></svg>',
    labels: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/></svg>',
    slider: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg>',
    footer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 15h18"/><path d="m15 8-3 3-3-3"/></svg>',
    updates: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></svg>'
  };

  function settingsEsc(value) {
    return String(value == null ? "" : value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function settingsMenuRow(action, label, opts) {
    opts = opts || {};
    var checkable = opts.checkable === true;
    var checked = opts.checked === true;
    var disabled = opts.disabled === true;
    var aside = opts.aside ? '<span class="settings-menu-aside">' + settingsEsc(opts.aside) + "</span>" : "";
    return '<button type="button" class="curvy-menu-item' + (disabled ? " is-disabled" : "") + '" role="' +
      (checkable ? "menuitemcheckbox" : "menuitem") + '"' +
      (checkable ? ' aria-checked="' + (checked ? "true" : "false") + '"' : "") +
      ' data-action="' + action + '"' + (disabled ? " disabled" : "") + ">" +
      '<span class="settings-check">' + (checked ? SETTINGS_CHECK_SVG : "") + "</span>" +
      '<span class="settings-menu-icon" aria-hidden="true">' + (SETTINGS_ICONS[action] || "") + "</span>" +
      '<span class="settings-menu-label">' + settingsEsc(label) + "</span>" + aside + "</button>";
  }

  function renderSettingsMenu() {
    var menu = $("settingsMenu");
    if (!menu) return;
    var hideFooter = state.uiFooterHidden === true;
    var content = $("appContent");
    var labelsShown = !(content && content.classList.contains("hide-labels"));
    var version = currentVersion();
    menu.innerHTML = [
      settingsMenuRow("appearance", "Appearance\u2026"),
      '<div class="curvy-menu-sep" role="separator"></div>',
      settingsMenuRow("compact", "Compact mode", { checkable: true, checked: state.uiCompact === true }),
      settingsMenuRow("labels", "Show labels", { checkable: true, checked: labelsShown }),
      settingsMenuRow("slider", "Show size slider", {
        checkable: true,
        checked: state.uiScaleAuto === false,
        disabled: hideFooter,
        aside: hideFooter ? "footer hidden" : ""
      }),
      settingsMenuRow("footer", "Hide footer", { checkable: true, checked: hideFooter }),
      '<div class="curvy-menu-sep" role="separator"></div>',
      settingsMenuRow("updates", "Check for Updates\u2026", { aside: version ? "v" + version : "" })
    ].join("");
  }

  function positionSettingsMenu() {
    var btn = $("themeBtn");
    var menu = $("settingsMenu");
    if (!btn || !menu) return;
    var r = btn.getBoundingClientRect();
    var mw = menu.offsetWidth || 208;
    var mh = menu.offsetHeight || 230;
    var left = Math.max(6, Math.min(window.innerWidth - mw - 6, r.right - mw));
    var top = r.bottom + 4;
    if (top + mh > window.innerHeight - 6) top = Math.max(6, r.top - mh - 4);
    menu.style.left = Math.round(left) + "px";
    menu.style.top = Math.round(top) + "px";
  }

  function enabledSettingsRows() {
    var menu = $("settingsMenu");
    if (!menu) return [];
    return $$(".curvy-menu-item:not(:disabled)", menu);
  }

  function openSettingsMenu(focusFirst) {
    var menu = $("settingsMenu");
    var btn = $("themeBtn");
    if (!menu || !btn) return;
    renderSettingsMenu();
    menu.hidden = false;
    positionSettingsMenu();
    btn.classList.add("is-open");
    btn.setAttribute("aria-expanded", "true");
    if (focusFirst !== false) {
      var rows = enabledSettingsRows();
      if (rows.length) { try { rows[0].focus(); } catch (e) {} }
    }
  }

  function closeSettingsMenu(returnFocus) {
    var menu = $("settingsMenu");
    var btn = $("themeBtn");
    if (!menu || menu.hidden) return;
    menu.hidden = true;
    if (btn) {
      btn.classList.remove("is-open");
      btn.setAttribute("aria-expanded", "false");
      if (returnFocus) { try { btn.focus(); } catch (e) {} }
    }
  }

  function refreshSettingsMenu(action) {
    var menu = $("settingsMenu");
    if (!menu || menu.hidden) return;
    renderSettingsMenu();
    positionSettingsMenu();
    if (!action) return;
    var again = menu.querySelector('[data-action="' + action + '"]');
    if (again && !again.disabled) {
      try { again.focus(); } catch (e) {}
    } else {
      var rows = enabledSettingsRows();
      if (rows.length) { try { rows[0].focus(); } catch (e) {} }
    }
  }

  /* ---- Footer right-click menu ---- */
  function renderFooterMenu() {
    var menu = $("footerMenu");
    if (!menu) return;
    menu.innerHTML = settingsMenuRow("footer", "Hide footer", {});
  }
  function positionFooterMenu(x, y) {
    var menu = $("footerMenu");
    if (!menu) return;
    var mw = menu.offsetWidth || 208;
    var mh = menu.offsetHeight || 40;
    var left = Math.max(6, Math.min(window.innerWidth - mw - 6, x));
    var top = Math.max(6, Math.min(window.innerHeight - mh - 6, y));
    menu.style.left = Math.round(left) + "px";
    menu.style.top = Math.round(top) + "px";
  }
  function openFooterMenu(x, y) {
    var menu = $("footerMenu");
    if (!menu) return;
    closeSettingsMenu(false);
    renderFooterMenu();
    menu.hidden = false;
    positionFooterMenu(x, y);
    var item = menu.querySelector("[data-action]");
    if (item) { try { item.focus(); } catch (e) {} }
  }
  function closeFooterMenu(returnFocus) {
    var menu = $("footerMenu");
    if (!menu || menu.hidden) return;
    menu.hidden = true;
    if (returnFocus) {
      var footer = document.querySelector(".app > .statusbar");
      if (footer) { try { footer.focus(); } catch (e) {} }
    }
  }

  function openAppearanceModal() {
    var btn = $("themeBtn");
    if (btn) { try { btn.focus(); } catch (e) {} }
    renderThemeSelect();
    openOverlay("themeOverlay");
  }

  function toggleCompactMode() {
    state.uiCompact = !state.uiCompact;
    applyUiLayout();
    saveSettings();
  }

  function toggleScaleMode() {
    if (state.uiScaleAuto !== false) {
      /* Entering manual mode: restore the last manual slider size if there is
         one; on the very first use start at the current auto-fit value so the
         switch causes no visual jump. */
      state.uiScaleAuto = false;
      if (state.uiManualScale !== null && state.uiManualScale !== undefined && isFinite(Number(state.uiManualScale))) {
        state.uiScale = clamp(Math.round(num(state.uiManualScale, state.uiScale)), SCALE_MIN, SCALE_MAX);
      } else {
        state.uiScale = clamp(Math.round(lastAutoFitPercent), SCALE_MIN, AUTO_FIT_MAX);
        state.uiManualScale = state.uiScale;
      }
    } else {
      /* Turning the slider off (auto-fit) keeps uiManualScale for the next time. */
      state.uiScaleAuto = true;
    }
    autoFitCache = null;
    applyUiLayout();
    saveSettings();
  }

  function setFooterHidden(hidden) {
    hidden = hidden === true;
    if ((state.uiFooterHidden === true) === hidden) return;
    state.uiFooterHidden = hidden;
    applyUiLayout();
    saveSettings();
  }

  function toggleLabelsFromMenu() {
    if (window.CF_SUITE && typeof window.CF_SUITE.toggleLabels === "function") {
      window.CF_SUITE.toggleLabels();
      return;
    }
    var btn = $("labelsToggleBtn");
    if (btn) btn.click();
  }

  function handleSettingsMenuAction(action) {
    if (action === "appearance") {
      closeSettingsMenu(false);
      openAppearanceModal();
      return;
    }
    if (action === "updates") {
      closeSettingsMenu(false);
      checkUpdatesFromMenu();
      return;
    }
    if (action === "compact") toggleCompactMode();
    else if (action === "labels") toggleLabelsFromMenu();
    else if (action === "slider") { if (state.uiFooterHidden !== true) toggleScaleMode(); }
    else if (action === "footer") setFooterHidden(!(state.uiFooterHidden === true));
    refreshSettingsMenu(action);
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
    $("updateDownloadBtn").addEventListener("click", onUpdateActionClick);
    $("updateLaterBtn").addEventListener("click", function () {
      if (isUpdateBusy()) return;
      hideUpdateBanner();
    });
    $("updateReadyCloseBtn").addEventListener("click", function () { closeOverlay("updateReadyOverlay"); });
    $("updateReadyReleaseBtn").addEventListener("click", updateOpenRelease);
    $("updateReadyRevealBtn").addEventListener("click", updateReadyReveal);
    $("updateReadyInstallBtn").addEventListener("click", updateReadyOpen);
    $("updateFailedCloseX").addEventListener("click", function () { closeOverlay("updateFailedOverlay"); });
    $("updateFailedCloseBtn").addEventListener("click", function () { closeOverlay("updateFailedOverlay"); });
    $("updateFailedReleaseBtn").addEventListener("click", updateOpenRelease);
    $("updateFailedRetryBtn").addEventListener("click", function () {
      if (!$("updateFailedOverlay").hidden) closeOverlay("updateFailedOverlay");
      startUpdateDownload();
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

    $("compactToggleBtn").addEventListener("click", toggleCompactMode);
    /* Panel drags arrive as window resize events; explicit UI actions
       (compact, footer, scale, page switch, library toggle, fonts) refresh
       through applyUiLayout()/CF_BRIDGE.refreshLayout(). No ResizeObserver is
       installed here: observer callbacks can fire for transient zero-size
       boxes (minimise, screenshots), which must not disturb the live scale. */
    window.addEventListener("resize", scheduleResizeLayout);
    window.addEventListener("resize", updateDuCorners);
    if (document.fonts && document.fonts.ready && document.fonts.ready.then) {
      try {
        document.fonts.ready.then(function () {
          autoFitCache = null;
          cancelPendingResizeWork();
          refreshResponsiveLayout();
        });
      } catch (fontErr) {}
    }
    $("scaleModeBtn").addEventListener("click", toggleScaleMode);
    $("uiScaleSlider").addEventListener("input", function () {
      state.uiScaleAuto = false;
      var manualValue = clamp(parseInt($("uiScaleSlider").value, 10) || 100, SCALE_MIN, SCALE_MAX);
      state.uiScale = manualValue;
      state.uiManualScale = manualValue;
      applyUiLayout();
      saveSettings();
    });
    function resetUiScale() {
      if (state.uiScaleAuto !== false) return;
      state.uiScale = 100;
      state.uiManualScale = 100;
      applyUiLayout();
      saveSettings();
    }
    $("uiScaleSlider").addEventListener("dblclick", resetUiScale);
    $("uiScaleValue").addEventListener("dblclick", resetUiScale);

    renderThemeSelect();
    $("themeSelect").addEventListener("change", function () { applyTheme($("themeSelect").value); });
    $("themeBtn").addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      var menu = $("settingsMenu");
      if (menu && menu.hidden) openSettingsMenu(true);
      else closeSettingsMenu(true);
    });
    var settingsMenuEl = $("settingsMenu");
    var footerEl = document.querySelector(".app > .statusbar");
    var footerMenuEl = $("footerMenu");
    if (footerEl) {
      footerEl.addEventListener("contextmenu", function (e) {
        e.preventDefault();
        e.stopPropagation();
        openFooterMenu(e.clientX, e.clientY);
      });
    }
    if (footerMenuEl) {
      footerMenuEl.addEventListener("click", function (e) {
        var item = e.target.closest ? e.target.closest("[data-action]") : null;
        if (!item || item.disabled) return;
        e.preventDefault();
        e.stopPropagation();
        if (item.getAttribute("data-action") === "footer") {
          closeFooterMenu(false);
          setFooterHidden(true);
        }
      });
      document.addEventListener("click", function (e) {
        if (footerMenuEl.hidden) return;
        var t = e.target;
        if (t && t.closest && t.closest("#footerMenu")) return;
        closeFooterMenu(false);
      }, true);
      document.addEventListener("keydown", function (e) {
        if (footerMenuEl.hidden) return;
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          closeFooterMenu(true);
        } else if (e.key === "Tab") {
          closeFooterMenu(false);
        }
      });
    }
    if (settingsMenuEl) {
      settingsMenuEl.addEventListener("click", function (e) {
        var item = e.target.closest ? e.target.closest("[data-action]") : null;
        if (!item || item.disabled) return;
        e.preventDefault();
        e.stopPropagation();
        handleSettingsMenuAction(item.getAttribute("data-action"));
      });
      document.addEventListener("click", function (e) {
        if (settingsMenuEl.hidden) return;
        var t = e.target;
        if (t && t.closest && (t.closest("#settingsMenu") || t.closest("#themeBtn"))) return;
        closeSettingsMenu(false);
      }, true);
      document.addEventListener("keydown", function (e) {
        if (settingsMenuEl.hidden) return;
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          closeSettingsMenu(true);
          return;
        }
        if (e.key === "Tab") {
          closeSettingsMenu(false);
          return;
        }
        if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Home" || e.key === "End") {
          var rows = enabledSettingsRows();
          if (!rows.length) return;
          var idx = rows.indexOf(document.activeElement);
          var next = idx;
          if (e.key === "ArrowDown") next = (idx + 1 + rows.length) % rows.length;
          else if (e.key === "ArrowUp") next = (idx - 1 + rows.length) % rows.length;
          else if (e.key === "Home") next = 0;
          else if (e.key === "End") next = rows.length - 1;
          e.preventDefault();
          e.stopPropagation();
          try { rows[next].focus(); } catch (err) {}
        }
      }, true);
      window.addEventListener("resize", function () {
        if (!settingsMenuEl.hidden) {
          renderSettingsMenu();
          positionSettingsMenu();
        }
      });
    }
    $("themeCloseBtn").addEventListener("click", function () { closeOverlay("themeOverlay"); });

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
    initSequenceLayersUi();
    initCompPackagerUi();
    initDispatchUi();
    initTrueCompUi();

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
    $("pinOrderCancel").addEventListener("click", function () { closeChainLayersModal(false); });
    $("pinOrderConfirm").addEventListener("click", function () { closeChainLayersModal(true); });
    $("pinOrderClose").addEventListener("click", function () { closeChainLayersModal(false); });
    $("pinOrderReverse").addEventListener("click", reverseChainPinOrder);
    function endKeyStretchDrag() {
      if (!keyStretch.dragging) return;
      keyStretch.dragging = false;
      document.removeEventListener("mousemove", onKeyStretchDragMove, true);
      document.removeEventListener("mouseup", endKeyStretchDrag, true);
      window.removeEventListener("blur", endKeyStretchDrag);
      keyStretchRender();
      keyStretchRequestPreview();
    }
    /* CEP on macOS stops tracking pointer-only drags; track with document-level
       mouse events like the Panel 1 sliders. */
    function onKeyStretchDragMove(e) {
      if (!keyStretch.dragging) return;
      e.preventDefault();
      keyStretchSetPercent(keyStretchPointerPercent(e));
    }
    $("keyStretchCloseBtn").addEventListener("click", cancelKeyStretchModal);
    $("keyStretchCancelBtn").addEventListener("click", cancelKeyStretchModal);
    $("keyStretchApplyBtn").addEventListener("click", applyKeyStretchModal);
    $("keyStretchTrack").addEventListener("mousedown", function (e) {
      if (!keyStretch.open || e.button !== 0) return;
      e.preventDefault();
      keyStretch.dragging = true;
      document.addEventListener("mousemove", onKeyStretchDragMove, true);
      document.addEventListener("mouseup", endKeyStretchDrag, true);
      window.addEventListener("blur", endKeyStretchDrag);
      keyStretchSetPercent(keyStretchPointerPercent(e));
      keyStretchRender();
    });
    $("keyStretchTrack").addEventListener("keydown", function (e) {
      if (!keyStretch.open) return;
      var step = e.shiftKey ? 10 : 1, pct = keyStretch.percent;
      if (e.key === "ArrowLeft" || e.key === "ArrowDown") { e.preventDefault(); keyStretchSetPercent(pct - step); }
      else if (e.key === "ArrowRight" || e.key === "ArrowUp") { e.preventDefault(); keyStretchSetPercent(pct + step); }
      else if (e.key === "Home") { e.preventDefault(); keyStretchSetPercent(KEY_STRETCH_MIN); }
      else if (e.key === "End") { e.preventDefault(); keyStretchSetPercent(KEY_STRETCH_MAX); }
      else if (e.key === "Enter") { e.preventDefault(); applyKeyStretchModal(); }
    });
    $("keyStretchTrack").addEventListener("keyup", function (e) {
      if (!keyStretch.open) return;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight" || e.key === "ArrowUp" || e.key === "ArrowDown" || e.key === "Home" || e.key === "End") {
        keyStretchRequestPreview();
      }
    });
    $("quickRenamerCloseBtn").addEventListener("click", cancelQuickRenamerModal);
    $("quickRenamerCancelBtn").addEventListener("click", cancelQuickRenamerModal);
    $("quickRenamerApplyBtn").addEventListener("click", applyQuickRenamerModal);
    ["quickRenamerFind", "quickRenamerReplace", "quickRenamerPrefix", "quickRenamerSuffix",
     "quickRenamerStart", "quickRenamerStep", "quickRenamerPad"].forEach(function (id) {
      var el = $(id);
      if (el) el.addEventListener("input", quickRenamerRenderPreview);
    });
    ["quickRenamerSide", "quickRenamerLimb"].forEach(function (id) {
      var el = $(id);
      if (el) el.addEventListener("change", quickRenamerRenderPreview);
    });
    $("quickRenamerNumber").addEventListener("change", function () {
      qrNumberUi();
      quickRenamerRenderPreview();
    });

    /* Backdrop + Escape */
    $$(".overlay").forEach(function (overlay) {
      overlay.addEventListener("mousedown", function (e) {
        if (e.target !== overlay) return;
        if (overlay.id === "appearanceOverlay") closeAppearance(true, false);
        else if (overlay.id === "namingOverlay") closeNaming(false);
        else if (overlay.id === "pinOrderOverlay") closeChainLayersModal(false);
        else if (overlay.id === "colorOverlay") closeColorModal(false);
        else if (overlay.id === "keyStretchOverlay") cancelKeyStretchModal();
        else if (overlay.id === "quickRenamerOverlay") cancelQuickRenamerModal();
        else if (overlay.id === "sequenceLayersOverlay") cancelSequenceLayersModal();
        else if (overlay.id === "compPackagerOverlay") cancelCompPackagerModal();
        else if (overlay.id === "dispatchPresetOverlay") dpCancelPresetEditor();
        else if (overlay.id === "dispatchOverlay") cancelDispatchModal();
        else if (overlay.id === "trueCompOverlay") cancelTrueCompModal();
        else if (overlay.id === "trimPathsOverlay" && window.CF_SHAPE_TOOLS) window.CF_SHAPE_TOOLS.cancelTrim();
        else if (overlay.id === "endArrowsOverlay" && window.CF_SHAPE_TOOLS) window.CF_SHAPE_TOOLS.cancelEndArrows();
        else if (overlay.id === "springyOverlay" && window.CF_SPRINGY) window.CF_SPRINGY.cancelModal();
        else if (overlay.id === "springyOverrideOverlay" && window.CF_SPRINGY) window.CF_SPRINGY.cancelOverride();
        else closeOverlay(overlay.id);
      });
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        var dpMenuEl = $("dpPresetMenu");
        if (dpMenuEl && !dpMenuEl.hidden) { e.preventDefault(); dpClosePresetMenu(); return; }
        if (!$("appearanceOverlay").hidden) { closeAppearance(true, false); return; }
        if (!$("colorOverlay").hidden) { closeColorModal(false); return; }
        if (!$("namingOverlay").hidden) { closeNaming(false); return; }
        if (!$("pinOrderOverlay").hidden) { closeChainLayersModal(false); return; }
        if (!$("keyStretchOverlay").hidden) { cancelKeyStretchModal(); return; }
        if (!$("quickRenamerOverlay").hidden) { cancelQuickRenamerModal(); return; }
        if (!$("sequenceLayersOverlay").hidden) { cancelSequenceLayersModal(); return; }
        if (!$("compPackagerOverlay").hidden) { cancelCompPackagerModal(); return; }
        if (!$("dispatchPresetOverlay").hidden) { dpCancelPresetEditor(); return; }
        if (!$("dispatchOverlay").hidden) { cancelDispatchModal(); return; }
        if (!$("trueCompOverlay").hidden) { cancelTrueCompModal(); return; }
        if (!$("trimPathsOverlay").hidden) { if (window.CF_SHAPE_TOOLS && typeof window.CF_SHAPE_TOOLS.escapeTrim === "function" && window.CF_SHAPE_TOOLS.escapeTrim()) return; if (window.CF_SHAPE_TOOLS) window.CF_SHAPE_TOOLS.cancelTrim(); else closeOverlay("trimPathsOverlay"); return; }
        if (!$("endArrowsOverlay").hidden) { if (window.CF_SHAPE_TOOLS && typeof window.CF_SHAPE_TOOLS.escapeEndArrows === "function" && window.CF_SHAPE_TOOLS.escapeEndArrows()) return; if (window.CF_SHAPE_TOOLS) window.CF_SHAPE_TOOLS.cancelEndArrows(); else closeOverlay("endArrowsOverlay"); return; }
        if (!$("updateReadyOverlay").hidden) { closeOverlay("updateReadyOverlay"); return; }
        if (!$("updateFailedOverlay").hidden) { closeOverlay("updateFailedOverlay"); return; }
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
    /* One-time SIZE reset for the new per-mode zoom baselines: previous slider
       tweaks (e.g. 89/96/120) are no longer the 100% reference. */
    var rebasedUiScale = false;
    var scaleRebased = false;
    try { scaleRebased = window.localStorage.getItem(UI_SCALE_REBASE_KEY) === "1"; } catch (e0) {}
    if (!scaleRebased) {
      rebasedUiScale = true;
      try { window.localStorage.setItem(UI_SCALE_REBASE_KEY, "1"); } catch (e0b) {}
    }
    var loadedAuto = (s.uiScaleAuto === undefined || s.uiScaleAuto === null)
      ? true
      : (s.uiScaleAuto === true || s.uiScaleAuto === "1" || s.uiScaleAuto === 1);
    var loadedScale = rebasedUiScale ? 100 : clamp(Math.round(num(s.uiScale, 100)), SCALE_MIN, SCALE_MAX);
    state.uiScale = loadedScale;
    state.uiScaleAuto = loadedAuto;
    /* Remembered manual slider size: explicit setting first; older builds may
       have only uiScale (manual mode, or a non-100 value saved while auto). */
    var savedManual = (s.uiManualScale !== undefined && s.uiManualScale !== null && String(s.uiManualScale) !== "")
      ? clamp(Math.round(num(s.uiManualScale, loadedScale)), SCALE_MIN, SCALE_MAX)
      : null;
    if (rebasedUiScale) {
      state.uiManualScale = null;
    } else if (savedManual !== null) {
      state.uiManualScale = savedManual;
    } else if (!loadedAuto || Math.round(loadedScale) !== 100) {
      state.uiManualScale = loadedScale;
    } else {
      state.uiManualScale = null;
    }
    state.uiCompact = s.uiCompact === true || s.uiCompact === "1" || s.uiCompact === 1;
    state.uiFooterHidden = s.uiFooterHidden === true || s.uiFooterHidden === "1" || s.uiFooterHidden === 1;
    state.uiColumnMode = normalizeColumnMode(s.uiColumnMode);
    state.uiColumnLayout = normalizeColumnLayout(s.uiColumnLayout);

    /* One-time cleanup for older builds that copied the previous shape's
       width/height into every newly visited shape. Keep the rectangle's own
       size; reset all other per-shape entries to their defaults once. */
    var migratedPresetDims = false;
    var alreadyMigrated = false;
    try { alreadyMigrated = window.localStorage.getItem(PRESET_DIMS_MIGRATION_KEY) === "1"; } catch (e) {}
    if (!alreadyMigrated) {
      migratedPresetDims = true;
      Object.keys(state.presetDims).forEach(function (key) {
        if (key !== "roundedRect") delete state.presetDims[key];
      });
      if (state.preset !== "roundedRect") {
        state.width = DEFAULT_SIZE;
        state.height = DEFAULT_SIZE;
        state.dimensionsLinked = true;
        state.presetDims[state.preset] = { width: DEFAULT_SIZE, height: DEFAULT_SIZE, linked: true };
      }
      try { window.localStorage.setItem(PRESET_DIMS_MIGRATION_KEY, "1"); } catch (e2) {}
    }
    return migratedPresetDims || rebasedUiScale;
  }

  function boot() {
    renderAll();
    callHost("bootstrap").then(function (res) {
      if (res && res.ok && res.state) {
        appVersion = res.version || (window.CF_CONFIG && window.CF_CONFIG.version) || "";
        var migratedPresetDims = applyBootstrapState(res.state);
        renderAll();
        updateHex();
        applyUiLayout();
        if (migratedPresetDims) saveSettings();
        setStatus("");
        if (res.ikBlend !== undefined) setIkBlend(res.ikBlend);
        checkForUpdates(appVersion);
      } else if (res && res.error) {
        showMessage("CONTROL FREAKY", res.error);
      }
    }).catch(function (err) {
      setStatus("After Effects host not connected. Open the panel inside After Effects.");
      if (HAS_CEP) showMessage("CONTROL FREAKY", err && err.message ? err.message : String(err));
    });

    setInterval(refreshSelection, 1600);
    window.addEventListener("focus", function () {
      refreshSelection();
      if (pruneMissingReadyDownload() && updateInfo) renderUpdateBar();
    });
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
    openOverlay: openOverlay,
    closeOverlay: closeOverlay,
    setHeaderPage: setHeaderPage,
    runChainLayers: runChainLayers,
    refreshLayout: function (invalidate) {
      if (invalidate === true) autoFitCache = null;
      cancelPendingResizeWork();
      refreshResponsiveLayout();
    },
    getExtensionPath: getExtensionPath,
    getMods: function () { return { shift: MODS.shift, alt: MODS.alt, ctrl: MODS.ctrl }; }
  };

  document.addEventListener("DOMContentLoaded", function () {
    wireEvents();
    boot();
  });
})();
