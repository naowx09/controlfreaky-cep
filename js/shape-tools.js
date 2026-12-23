/* ============================================================================
   CONTROL FREAKY - Shape tools (Trim Paths + End Arrows modals)
   The stage is always the same fixed jointed demo stroke (sharp corner or
   smooth bend, matching the selected layer's path character). Controls are
   compact Panel 1 CONTROLLER-style drag sliders (drag to scrub, right-click
   to type a value). Every change is sent to the host as a live preview;
   Cancel restores and Apply commits in one undo group inside After Effects.
   ========================================================================== */
(function () {
  "use strict";

  var NS = "http://www.w3.org/2000/svg";
  var SAMPLE_PATHS = {
    sharp: "M44 76 L 228 72 L 376 146",
    curved: "M44 76 Q 233 50 376 146"
  };
  var STYLE_CYCLE = ["Triangle", "Rounded Triangle", "Chevron", "Dot", "Square", "Bar"];
  var DASH_PRESETS = [
    { on: false, dash: 13, gap: 15 },
    { on: true, dash: 13, gap: 15 },
    { on: true, dash: 27, gap: 17 }
  ];
  var TRIM_DEFAULTS = {
    start: 0, end: 100, offset: 0, multiple: "Simultaneously", animate: "Off",
    cap: "butt", taperOn: false,
    taperStartLength: 38, taperEndLength: 38,
    taperStartWidth: 0, taperEndWidth: 0, taperStartEase: 0, taperEndEase: 0
  };
  var ARROW_DEFAULTS = {
    startStyle: "none", endStyle: "Triangle", size: 4, roundness: 50,
    dashOn: false, dash: 13, gap: 15, cap: "butt", marching: false, marchSpeed: 40, preset: 0
  };

  function $(id) { return document.getElementById(id); }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function mod(n, m) { return ((n % m) + m) % m; }
  function num(v, fallback) { var n = parseFloat(v); return isNaN(n) ? fallback : n; }
  function round1(v) { return Math.round(v * 10) / 10; }
  function svgEl(tag, attrs) {
    var el = document.createElementNS(NS, tag);
    if (attrs) for (var k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k)) el.setAttribute(k, attrs[k]);
    return el;
  }
  function copyDefaults(def) { var o = {}; for (var k in def) if (Object.prototype.hasOwnProperty.call(def, k)) o[k] = def[k]; return o; }
  function mergeState(op, st) { var o = { op: op }; for (var k in st) if (Object.prototype.hasOwnProperty.call(st, k)) o[k] = st[k]; return o; }
  function bridge() { return window.CF_BRIDGE || null; }
  function callHost(action, payload) {
    var b = bridge();
    if (!b || typeof b.callHost !== "function") return Promise.reject(new Error("Host bridge is not available."));
    return b.callHost(action, payload || {}, {});
  }
  function showError(title, res, fallback) {
    var msg = (res && res.alerts && res.alerts[0] && res.alerts[0].message) || (res && res.error) || fallback || "The action could not be completed.";
    var details = (res && res.details) || "";
    var b = bridge();
    if (b && typeof b.showMessage === "function") b.showMessage(title, msg, details);
    else if (typeof window.alert === "function") window.alert(title + ": " + msg);
  }
  function openOverlay(id) { var b = bridge(); if (b && b.openOverlay) b.openOverlay(id); else $(id).hidden = false; }
  function closeOverlay(id) { var b = bridge(); if (b && b.closeOverlay) b.closeOverlay(id); else $(id).hidden = true; }
  function setSamplePathToAll(kind) {
    var d = SAMPLE_PATHS[kind === "curved" ? "curved" : "sharp"];
    var ids = ["tpsGhostPath", "easGhostLine", "easLine", "easDashHit"];
    for (var i = 0; i < ids.length; i++) { var el = $(ids[i]); if (el) el.setAttribute("d", d); }
    return d;
  }

  /* ======================================================================
     DRAG-FIELD SLIDERS (same look & behaviour as Panel 1 CONTROLLER fields:
     drag / click to scrub, right-click or double-click the value to type)
     ====================================================================== */
  var dragFields = {};
  function buildDragField(id, onChange) {
    var el = $(id);
    if (!el) return null;
    var c = {
      id: id, el: el,
      min: num(el.getAttribute("data-min"), 0),
      max: num(el.getAttribute("data-max"), 100),
      step: num(el.getAttribute("data-step"), 1),
      decimals: parseInt(el.getAttribute("data-decimals"), 10) || 0,
      unit: el.getAttribute("data-unit") || "",
      label: el.getAttribute("data-label") || "",
      visualStyle: (el.getAttribute("data-style") === "indicator" || (num(el.getAttribute("data-min"), 0) < 0 && num(el.getAttribute("data-max"), 100) > 0)) ? "indicator" : "fill",
      value: 0, onChange: onChange || function () {},
      disabled: false, dragging: false, editing: false,
      dragRelative: false, dragStartX: 0, dragStartPos: 0, dragWidth: 0, dragCeil: 0
    };
    /* Soft track max (data-max) for visuals/precision; dragging past the right
       edge climbs to data-drag-max; typing/keyboard can reach data-hard-max. */
    c.dragMax = Math.max(c.max, num(el.getAttribute("data-drag-max"), c.max));
    c.hardMax = Math.max(c.dragMax, num(el.getAttribute("data-hard-max"), c.dragMax));
    var hasDragAttr = el.getAttribute("data-drag-max") !== null;
    var hasHardAttr = el.getAttribute("data-hard-max") !== null;
    if (c.visualStyle === "indicator") {
      el.innerHTML = '<span class="drag-indicator-layer"><span class="drag-center"></span><span class="drag-indicator"></span></span><span class="drag-label"></span><span class="drag-value"></span>';
      c.indicator = el.querySelector(".drag-indicator");
    } else {
      el.innerHTML = '<span class="drag-fill"></span><span class="drag-label"></span><span class="drag-value"></span>';
      c.fill = el.querySelector(".drag-fill");
    }
    c.labelEl = el.querySelector(".drag-label");
    c.valueEl = el.querySelector(".drag-value");
    c.labelEl.textContent = c.label;
    el.setAttribute("aria-label", c.label);
    function formatValue(v) {
      var p = Math.pow(10, c.decimals);
      return String(Math.round(v * p) / p);
    }
    function refresh() {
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
      number.textContent = formatValue(c.value);
      c.valueEl.appendChild(number);
      if (c.unit) {
        var unit = document.createElement("span");
        unit.className = "drag-unit";
        unit.textContent = c.unit;
        c.valueEl.appendChild(unit);
      }
      el.setAttribute("aria-valuemin", String(c.min));
      el.setAttribute("aria-valuemax", String(c.hardMax));
      el.setAttribute("aria-valuenow", String(c.value));
      el.setAttribute("aria-valuetext", formatValue(c.value) + (c.unit ? " " + c.unit : ""));
      el.classList.toggle("is-overflow", c.value > c.max + 1e-9);
    }
    c.refresh = refresh;
    c.format = formatValue;
    c.set = function (v, silent) {
      var n = clamp(num(v, c.value), c.min, c.hardMax);
      var p = Math.pow(10, c.decimals);
      var rounded = Math.round(Math.round(n / c.step) * c.step * p) / p;
      if (rounded > c.hardMax) rounded = c.hardMax;
      if (rounded < c.min) rounded = c.min;
      var changed = rounded !== c.value;
      c.value = rounded;
      refresh();
      if (changed && !silent) c.onChange(rounded, c);
      return rounded;
    };
    c.setMax = function (mx) {
      c.max = Math.max(c.min + 0.1, mx);
      if (!hasDragAttr) c.dragMax = c.max;
      if (!hasHardAttr) c.hardMax = Math.max(c.dragMax, c.max);
      el.setAttribute("data-max", String(c.max));
      refresh();
    };
    c.setDisabled = function (off) {
      c.disabled = !!off;
      el.classList.toggle("is-disabled", c.disabled);
      el.setAttribute("aria-disabled", c.disabled ? "true" : "false");
      el.setAttribute("tabindex", c.disabled ? "-1" : "0");
    };
    function overflowSpanFor(width) { return Math.max(70, width * 0.5); }
    function overflowRateFor(width) {
      return c.dragMax > c.max ? (c.dragMax - c.max) / overflowSpanFor(width) : (c.max - c.min) / width;
    }
    function valueToVirtualPos(v, width) {
      var normalRate = (c.max - c.min) / width;
      if (v <= c.max + 1e-9) return (v - c.min) / normalRate;
      return width + (v - c.max) / overflowRateFor(width);
    }
    function virtualPosToValue(pos, width) {
      var normalRate = (c.max - c.min) / width;
      if (pos <= width) return c.min + clamp(pos, 0, width) * normalRate;
      var ceiling = c.dragCeil || c.dragMax;
      return Math.min(ceiling, c.max + (pos - width) * overflowRateFor(width));
    }
    function valueFromClientX(clientX, dragMode) {
      var rect = el.getBoundingClientRect();
      var width = Math.max(1, rect.width);
      if (dragMode && c.dragMax > c.max && clientX > rect.right) {
        var over = clamp((clientX - rect.right) / overflowSpanFor(width), 0, 1);
        return c.max + over * (c.dragMax - c.max);
      }
      var t = (clientX - rect.left) / width;
      return c.min + clamp(t, 0, 1) * (c.max - c.min);
    }
    function onMove(e) {
      if (!c.dragging) return;
      e.preventDefault();
      if (c.dragRelative) {
        var width = c.dragWidth || Math.max(1, el.getBoundingClientRect().width);
        c.set(virtualPosToValue(c.dragStartPos + (e.clientX - c.dragStartX), width), false);
      } else {
        c.set(valueFromClientX(e.clientX, true), false);
      }
    }
    function onUp() {
      if (!c.dragging) return;
      c.dragging = false;
      c.dragRelative = false;
      el.classList.remove("dragging");
      document.removeEventListener("mousemove", onMove, true);
      document.removeEventListener("mouseup", onUp, true);
      window.removeEventListener("blur", onUp);
    }
    function enterEdit() {
      if (c.disabled || c.editing) return;
      c.editing = true;
      el.classList.add("editing");
      var input = document.createElement("input");
      input.type = "text";
      input.inputMode = "decimal";
      input.className = "drag-input";
      input.value = formatValue(c.value);
      el.appendChild(input);
      c.valueEl.style.visibility = "hidden";
      input.focus();
      input.select();
      function finish(apply) {
        if (!c.editing) return;
        c.editing = false;
        el.classList.remove("editing");
        var text = input.value;
        if (input.parentNode) input.parentNode.removeChild(input);
        c.valueEl.style.visibility = "";
        if (apply) {
          var parsed = parseFloat(String(text).replace(/,/g, ".").replace(/[^0-9.\-]/g, ""));
          if (isFinite(parsed)) c.set(parsed, false);
          else refresh();
        } else {
          refresh();
        }
        try { el.focus(); } catch (focusErr) {}
      }
      input.addEventListener("keydown", function (e) {
        if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); finish(true); }
        else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); finish(false); }
      });
      input.addEventListener("blur", function () { finish(true); });
      input.addEventListener("mousedown", function (e) { e.stopPropagation(); });
    }
    /* CEP on macOS stops tracking pointer-only drags; use the document-level
       mouse-event drag path validated in AE for the Panel 1 sliders. */
    el.addEventListener("mousedown", function (e) {
      if (c.disabled || c.editing) return;
      if (e.button !== 0) return;
      e.preventDefault();
      c.dragging = true;
      el.classList.add("dragging");
      document.addEventListener("mousemove", onMove, true);
      document.addEventListener("mouseup", onUp, true);
      window.addEventListener("blur", onUp);
      /* In overflow, keep moving relative to the current value instead of
         snapping back to the pointer position inside the 0-60 track. */
      var startRect = el.getBoundingClientRect();
      var startWidth = Math.max(1, startRect.width);
      if (c.dragMax > c.max && c.value > c.max + 1e-9) {
        c.dragRelative = true;
        c.dragStartX = e.clientX;
        c.dragWidth = startWidth;
        c.dragCeil = Math.max(c.dragMax, c.value);
        c.dragStartPos = valueToVirtualPos(c.value, startWidth);
      } else {
        c.dragRelative = false;
        c.dragCeil = c.dragMax;
        c.set(valueFromClientX(e.clientX, true), false);
      }
    });
    el.addEventListener("contextmenu", function (e) { e.preventDefault(); enterEdit(); });
    el.addEventListener("dblclick", function (e) {
      if (e.target && e.target.closest && e.target.closest(".drag-value")) { e.preventDefault(); enterEdit(); }
    });
    el.addEventListener("keydown", function (e) {
      if (c.disabled || c.editing) return;
      var delta = 0;
      if (e.key === "ArrowRight" || e.key === "ArrowUp") delta = c.step;
      else if (e.key === "ArrowLeft" || e.key === "ArrowDown") delta = -c.step;
      else if (e.key === "PageUp") delta = c.step * 10;
      else if (e.key === "PageDown") delta = -c.step * 10;
      else if (e.key === "Home") { e.preventDefault(); c.set(c.min, false); return; }
      else if (e.key === "End") { e.preventDefault(); c.set(c.hardMax, false); return; }
      if (!delta) return;
      e.preventDefault();
      if (e.shiftKey) delta *= 10;
      c.set(c.value + delta, false);
    });
    refresh();
    dragFields[id] = c;
    return c;
  }
  function setField(id, v) { var c = dragFields[id]; if (c) c.set(v, true); }
  function disableField(id, off) { var c = dragFields[id]; if (c) c.setDisabled(off); }
  function setFieldMax(id, mx) { var c = dragFields[id]; if (c) c.setMax(mx); }

  /* ======================================================================
     TRIM PATHS
     ====================================================================== */
  var trimTool = { open: false, opening: false, busy: false, pending: null, defaultWidth: 8, defaultCap: "butt", joint: "sharp" };
  var trim = copyDefaults(TRIM_DEFAULTS);
  trim.strokeWidth = 8;
  var tpsStage = $("tpsStage");
  var trimPath = $("tpsGhostPath");
  var trimRibbon = $("tpsRibbon");
  var trimGripsBox = $("tpsGrips");
  var trimHandles = $("tpsHandles");
  var trimStartHandle = $("tpsStartHandle");
  var trimEndHandle = $("tpsEndHandle");
  var trimAnimRaf = null;
  var trimAnimStart = 0;
  var trimPathLength = 1000;
  var TRIM_READY = false;

  var GRIP_WIDTH_BASE = 10;
  var GRIP_WIDTH_TRAVEL = 26;
  var GRIP_LENGTH_LIFT = 22;
  var EASE_F_MIN = Math.pow(0.5, 4);
  var EASE_F_MAX = Math.pow(0.5, 1 / 1.75);
  var trimGripEls = {};

  function easeCurve(p, ease) {
    p = clamp(p, 0, 1);
    if (p <= 0) return 0;
    if (p >= 1) return 1;
    var exponent = 1 - 0.75 * (clamp(ease, -100, 100) / 100);
    return Math.pow(p, exponent);
  }
  function easeShoulder(ease) {
    var n = 1 - 0.75 * (clamp(ease, -100, 100) / 100);
    return clamp(Math.pow(0.5, 1 / n), EASE_F_MIN, EASE_F_MAX);
  }
  function easeFromF(f) {
    f = clamp(f, EASE_F_MIN, EASE_F_MAX);
    var n = Math.log(0.5) / Math.log(f);
    return clamp((1 - n) / 0.75 * 100, -100, 100);
  }
  function taperFactor(u, st) {
    if (!st.taperOn) return 1;
    var sl = clamp(st.taperStartLength, 0, 100) / 100;
    var el = clamp(st.taperEndLength, 0, 100) / 100;
    var sw = clamp(st.taperStartWidth, 0, 100) / 100;
    var ew = clamp(st.taperEndWidth, 0, 100) / 100;
    var f = 1;
    if (sl > 0 && u < sl) {
      var p0 = easeCurve(u / sl, st.taperStartEase);
      f = Math.min(f, sw + (1 - sw) * p0);
    }
    if (el > 0 && u > 1 - el) {
      var p1 = easeCurve((1 - u) / el, st.taperEndEase);
      f = Math.min(f, ew + (1 - ew) * p1);
    }
    return Math.max(0.002, f);
  }
  function trimRange(phase) {
    var a = trim.start / 100, b = trim.end / 100;
    if (trim.animate === "End") return [a, a + (b - a) * phase];
    if (trim.animate === "Start") return [b + (a - b) * phase, b];
    return [a, b];
  }
  function trimP(u) {
    var a = trim.start / 100, b = trim.end / 100;
    var raw = a + (b - a) * u + trim.offset / 360;
    var t = raw - Math.floor(raw);
    if (t < 1e-9 && raw > 1e-9) t = 1;
    return trimPath.getPointAtLength(t * trimPathLength);
  }
  function trimNormalAt(u) {
    var d = 0.004;
    var p0 = trimP(Math.max(0, u - d));
    var p1 = trimP(Math.min(1, u + d));
    var tx = p1.x - p0.x, ty = p1.y - p0.y;
    var l = Math.sqrt(tx * tx + ty * ty) || 1;
    tx /= l; ty /= l;
    var nx = -ty, ny = tx;
    if (ny > 0) { nx = -nx; ny = -ny; }
    return { x: nx, y: ny, tx: tx, ty: ty };
  }
  function setLine(line, a, b) {
    line.setAttribute("x1", a.x.toFixed(2));
    line.setAttribute("y1", a.y.toFixed(2));
    line.setAttribute("x2", b.x.toFixed(2));
    line.setAttribute("y2", b.y.toFixed(2));
  }
  function buildTrimGrips() {
    if (trimGripsBox.childNodes.length) return;
    ["start", "end"].forEach(function (end) {
      ["width", "length", "ease"].forEach(function (kind) {
        var g = svgEl("g", {
          "class": "cfs-grip cfs-grip-kind-" + kind,
          id: "tpsGrip-" + end + "-" + kind,
          "data-kind": kind, "data-end": end
        });
        var line = null, rail = null;
        if (kind === "width") {
          rail = svgEl("line", { "class": "cfs-grip-line cfs-grip-rail" });
          g.appendChild(rail);
        }
        if (kind === "width" || kind === "length") {
          line = svgEl("line", { "class": "cfs-grip-line" });
          g.appendChild(line);
        }
        var hit = svgEl("circle", { "class": "cfs-grip-hit", r: 11 });
        var shape;
        if (kind === "width") {
          shape = svgEl("circle", { "class": "cfs-grip-shape cfs-grip-width", r: 4.2 });
        } else if (kind === "length") {
          shape = svgEl("polygon", { "class": "cfs-grip-shape cfs-grip-length", points: "0,-4.8 4.8,0 0,4.8 -4.8,0" });
        } else {
          shape = svgEl("g", { "class": "cfs-grip-shape" });
          shape.appendChild(svgEl("circle", { "class": "cfs-grip-ease", r: 4.2 }));
          shape.appendChild(svgEl("circle", { "class": "cfs-grip-ease-dot", r: 1.5 }));
        }
        var title = svgEl("title", {});
        g.appendChild(hit);
        g.appendChild(shape);
        g.appendChild(title);
        g.addEventListener("mousedown", function (e) { startTrimDrag(kind, e, g, end); });
        trimGripsBox.appendChild(g);
        trimGripEls[end + "-" + kind] = { g: g, line: line, rail: rail, title: title };
      });
    });
  }
  function renderTrimGrips() {
    buildTrimGrips();
    var animating = trim.animate !== "Off";
    var showAll = trim.taperOn && !animating && (trim.end - trim.start) > 0.5;
    trimGripsBox.style.opacity = showAll ? "1" : "0";
    trimGripsBox.style.pointerEvents = showAll ? "auto" : "none";
    if (!showAll) return;
    ["start", "end"].forEach(function (end) {
      var isStart = end === "start";
      var tipU = isStart ? 0 : 1;
      var dir = isStart ? 1 : -1;
      var lenPct = clamp(isStart ? trim.taperStartLength : trim.taperEndLength, 0, 100);
      var widPct = clamp(isStart ? trim.taperStartWidth : trim.taperEndWidth, 0, 100);
      var easeVal = clamp(isStart ? trim.taperStartEase : trim.taperEndEase, -100, 100);
      var z = lenPct / 100, w = widPct / 100;
      var tip = trimP(tipU);
      var nt = trimNormalAt(tipU);
      var low = { x: -nt.x, y: -nt.y };
      var knobDist = GRIP_WIDTH_BASE + GRIP_WIDTH_TRAVEL * w;
      var wKnob = { x: tip.x + low.x * knobDist, y: tip.y + low.y * knobDist };
      var wEls = trimGripEls[end + "-width"];
      setLine(wEls.line, { x: tip.x - wKnob.x, y: tip.y - wKnob.y }, { x: 0, y: 0 });
      setLine(wEls.rail,
        { x: tip.x + low.x * GRIP_WIDTH_BASE - wKnob.x, y: tip.y + low.y * GRIP_WIDTH_BASE - wKnob.y },
        { x: tip.x + low.x * (GRIP_WIDTH_BASE + GRIP_WIDTH_TRAVEL) - wKnob.x, y: tip.y + low.y * (GRIP_WIDTH_BASE + GRIP_WIDTH_TRAVEL) - wKnob.y });
      wEls.g.setAttribute("transform", "translate(" + wKnob.x.toFixed(2) + " " + wKnob.y.toFixed(2) + ")");
      wEls.title.textContent = "Tip width " + Math.round(widPct) + "% — drag along the arm. Shift mirrors to the other end.";
      var lenU = clamp(tipU + dir * z, 0, 1);
      var lp = trimP(lenU);
      var nl = trimNormalAt(lenU);
      var lKnob = { x: lp.x + nl.x * GRIP_LENGTH_LIFT, y: lp.y + nl.y * GRIP_LENGTH_LIFT };
      var lEls = trimGripEls[end + "-length"];
      setLine(lEls.line, { x: lp.x - lKnob.x, y: lp.y - lKnob.y }, { x: 0, y: 0 });
      lEls.g.setAttribute("transform", "translate(" + lKnob.x.toFixed(2) + " " + lKnob.y.toFixed(2) + ")");
      lEls.title.textContent = "Taper length " + Math.round(lenPct) + "% — drag along the stroke. Shift mirrors to the other end.";
      var eEls = trimGripEls[end + "-ease"];
      var showEase = z > 0.03;
      eEls.g.style.opacity = showEase ? "1" : "0";
      eEls.g.style.pointerEvents = showEase ? "auto" : "none";
      if (showEase) {
        var f = easeShoulder(easeVal);
        var easeU = clamp(tipU + dir * z * f, 0, 1);
        var ep = trimP(easeU);
        var ne = trimNormalAt(easeU);
        var edgeOff = (trim.strokeWidth / 2) * ((w + 1) / 2);
        eEls.g.setAttribute("transform", "translate(" + (ep.x + ne.x * edgeOff).toFixed(2) + " " + (ep.y + ne.y * edgeOff).toFixed(2) + ")");
      }
      eEls.title.textContent = "Taper ease " + Math.round(easeVal) + " — drag along the taper slope (toward the tip = ramps earlier, inward = ramps later). Shift mirrors to the other end.";
    });
  }
  function buildTrimRibbon(rangeA, rangeB, extraOffsetDeg) {
    trimRibbon.innerHTML = "";
    if (!(rangeB > rangeA + 0.0001)) return;
    var offsetFrac = (trim.offset + (extraOffsetDeg || 0)) / 360;
    var N = 110, chunks = [], cur = [], prevT = null, i, ci, j;
    for (i = 0; i <= N; i++) {
      var u = i / N;
      var raw = rangeA + (rangeB - rangeA) * u + offsetFrac;
      var t = raw - Math.floor(raw);
      if (t < 1e-9 && raw > 1e-9) t = 1;
      if (prevT !== null && t < prevT - 1e-6) {
        if (cur.length > 1) chunks.push(cur);
        cur = [];
      }
      var pt = trimPath.getPointAtLength(t * trimPathLength);
      cur.push({ x: pt.x, y: pt.y, u: u });
      prevT = t;
    }
    if (cur.length > 1) chunks.push(cur);
    for (ci = 0; ci < chunks.length; ci++) {
      var c = chunks[ci];
      if (c.length < 2) continue;
      var left = [], right = [];
      for (j = 0; j < c.length; j++) {
        var prev = c[Math.max(0, j - 1)], next = c[Math.min(c.length - 1, j + 1)];
        var tx = next.x - prev.x, ty = next.y - prev.y;
        var len = Math.sqrt(tx * tx + ty * ty) || 1;
        tx /= len; ty /= len;
        var nx = -ty, ny = tx;
        var half = (trim.strokeWidth * taperFactor(c[j].u, trim)) / 2;
        left.push((c[j].x + nx * half).toFixed(2) + "," + (c[j].y + ny * half).toFixed(2));
        right.push((c[j].x - nx * half).toFixed(2) + "," + (c[j].y - ny * half).toFixed(2));
      }
      trimRibbon.appendChild(svgEl("polygon", { "class": "cfs-ribbon-poly", points: left.concat(right.reverse()).join(" ") }));
      if (trim.cap === "round") {
        var capPts = [c[0], c[c.length - 1]];
        for (var ek = 0; ek < capPts.length; ek++) {
          var cp = capPts[ek];
          var cr = (trim.strokeWidth * taperFactor(cp.u, trim)) / 2;
          if (cr > 0.05) trimRibbon.appendChild(svgEl("circle", { "class": "cfs-ribbon-cap", cx: cp.x.toFixed(2), cy: cp.y.toFixed(2), r: cr.toFixed(2) }));
        }
      }
    }
  }
  function renderTrim(phase) {
    if (!TRIM_READY) return;
    var ph = phase === undefined ? 1 : phase;
    var range = trimRange(ph);
    var extraOffset = trim.animate === "Offset" ? ph * 360 : 0;
    buildTrimRibbon(range[0], range[1], extraOffset);
    var ps = trimP(0), pe = trimP(1);
    trimStartHandle.setAttribute("cx", ps.x.toFixed(2));
    trimStartHandle.setAttribute("cy", ps.y.toFixed(2));
    trimEndHandle.setAttribute("cx", pe.x.toFixed(2));
    trimEndHandle.setAttribute("cy", pe.y.toFixed(2));
    var animating = trim.animate !== "Off";
    trimHandles.style.opacity = animating ? "0.18" : "1";
    trimHandles.style.pointerEvents = animating ? "none" : "auto";
    renderTrimGrips();
  }
  function trimAnimTick(now) {
    if (trim.animate === "Off" || !trimTool.open) { trimAnimRaf = null; return; }
    var dur = 1800, hold = trim.animate === "Offset" ? 0 : 350;
    var elapsed = now - trimAnimStart;
    if (elapsed > dur + hold) { trimAnimStart = now; elapsed = 0; }
    renderTrim(clamp(elapsed / dur, 0, 1));
    trimAnimRaf = requestAnimationFrame(trimAnimTick);
  }
  function startTrimAnimation() {
    if (trimAnimRaf) { cancelAnimationFrame(trimAnimRaf); trimAnimRaf = null; }
    trimAnimStart = performance.now();
    if (trim.animate === "Off") { renderTrim(1); return; }
    trimAnimRaf = requestAnimationFrame(trimAnimTick);
  }
  function stopTrimAnimation() {
    if (trimAnimRaf) { cancelAnimationFrame(trimAnimRaf); trimAnimRaf = null; }
  }
  function trimAnimHintText() {
    var map = {
      End: "· End draws on 0→100% (linear, layer duration)",
      Start: "· Start draws back 100→0% (linear, layer duration)",
      Offset: "· Offset travels +360° around the path (linear, layer duration)"
    };
    return map[trim.animate] || "";
  }
  function openTrimMore() {
    var pop = $("tpsMorePop");
    if (pop) pop.hidden = false;
  }
  function closeTrimMore() {
    var pop = $("tpsMorePop");
    if (pop) pop.hidden = true;
  }
  function toggleTrimMore() {
    var pop = $("tpsMorePop");
    if (pop) pop.hidden = !pop.hidden;
  }
  function updateTaperFieldState() {
    var ids = ["tpsTaperStartLength", "tpsTaperEndLength", "tpsTaperStartWidth", "tpsTaperEndWidth", "tpsTaperStartEase", "tpsTaperEndEase"];
    for (var i = 0; i < ids.length; i++) disableField(ids[i], !trim.taperOn);
  }
  function syncTaperToggleUi() {
    var on = !!trim.taperOn;
    var wrap = $("tpsTaperToggle");
    if (wrap) wrap.classList.toggle("is-on", on);
    var state = $("tpsTaperState");
    if (state) state.textContent = on ? "On" : "Off";
  }
  function syncTrimFields() {
    setField("tpsStart", trim.start);
    setField("tpsEnd", trim.end);
    setField("tpsOffset", trim.offset);
    setField("tpsStrokeWidth", trim.strokeWidth);
    setField("tpsTaperStartLength", trim.taperStartLength);
    setField("tpsTaperEndLength", trim.taperEndLength);
    setField("tpsTaperStartWidth", trim.taperStartWidth);
    setField("tpsTaperEndWidth", trim.taperEndWidth);
    setField("tpsTaperStartEase", trim.taperStartEase);
    setField("tpsTaperEndEase", trim.taperEndEase);
    $("tpsMultiple").value = trim.multiple;
    $("tpsTaperOn").checked = trim.taperOn;
    syncTaperToggleUi();
    Array.prototype.forEach.call(document.querySelectorAll('input[name="tpsAnimate"]'), function (r) { r.checked = r.value === trim.animate; });
    Array.prototype.forEach.call(document.querySelectorAll('input[name="tpsCap"]'), function (r) { r.checked = r.value === trim.cap; });
    $("tpsAnimHint").textContent = trimAnimHintText();
    updateTaperFieldState();
  }
  function svgPointFromEvent(svg, e) {
    var pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    var ctm = svg.getScreenCTM();
    return ctm ? pt.matrixTransform(ctm.inverse()) : pt;
  }
  function nearestPathT(x, y) {
    var best = 0, bestDist = Infinity, i, t, p, d, step, j, tt, pp, dd;
    for (i = 0; i <= 180; i++) {
      t = i / 180;
      p = trimPath.getPointAtLength(t * trimPathLength);
      d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
      if (d < bestDist) { bestDist = d; best = t; }
    }
    step = 1 / 180;
    for (j = 0; j <= 20; j++) {
      tt = clamp(best - step + (j / 20) * step * 2, 0, 1);
      pp = trimPath.getPointAtLength(tt * trimPathLength);
      dd = (pp.x - x) * (pp.x - x) + (pp.y - y) * (pp.y - y);
      if (dd < bestDist) { bestDist = dd; best = tt; }
    }
    return best;
  }
  function nearestTrimU(x, y) {
    var best = 0, bestDist = Infinity, i, u, p, d, step, j, uu, pp, dd;
    for (i = 0; i <= 140; i++) {
      u = i / 140;
      p = trimP(u);
      d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
      if (d < bestDist) { bestDist = d; best = u; }
    }
    step = 1 / 140;
    for (j = 0; j <= 16; j++) {
      uu = clamp(best - step + (j / 16) * step * 2, 0, 1);
      pp = trimP(uu);
      dd = (pp.x - x) * (pp.x - x) + (pp.y - y) * (pp.y - y);
      if (dd < bestDist) { bestDist = dd; best = uu; }
    }
    return best;
  }
  var trimDrag = null;
  function startTrimDrag(type, e, el, end) {
    if (trim.animate !== "Off") return;
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    var p0 = svgPointFromEvent(tpsStage, e);
    var isGrip = type === "width" || type === "length" || type === "ease";
    var drag = {
      type: type, end: end || null, el: el,
      startU: 0, startD: 0, startLen: 0, startW: 0, startEase: 0, easeAtGrab: 0, zone: 0
    };
    if (isGrip) {
      var isStart = end === "start";
      var tipU = isStart ? 0 : 1;
      if (type === "width") {
        var tip = trimP(tipU);
        var nt = trimNormalAt(tipU);
        var low = { x: -nt.x, y: -nt.y };
        drag.startD = (p0.x - tip.x) * low.x + (p0.y - tip.y) * low.y;
        drag.startW = clamp(isStart ? trim.taperStartWidth : trim.taperEndWidth, 0, 100);
      } else if (type === "length") {
        drag.startU = nearestTrimU(p0.x, p0.y);
        drag.startLen = clamp(isStart ? trim.taperStartLength : trim.taperEndLength, 0, 100);
      } else if (type === "ease") {
        var z = clamp(isStart ? trim.taperStartLength : trim.taperEndLength, 0, 100) / 100;
        drag.zone = Math.max(z, 0.0001);
        drag.startU = nearestTrimU(p0.x, p0.y);
        drag.easeAtGrab = easeFromF((isStart ? drag.startU : 1 - drag.startU) / drag.zone);
        drag.startEase = clamp(isStart ? trim.taperStartEase : trim.taperEndEase, -100, 100);
      }
    }
    trimDrag = drag;
    if (el) el.classList.add("is-dragging");
    document.addEventListener("mousemove", onTrimDragMove, true);
    document.addEventListener("mouseup", onTrimDragEnd, true);
    window.addEventListener("blur", onTrimDragEnd);
  }
  function onTrimDragMove(e) {
    if (!trimDrag) return;
    e.preventDefault();
    var d = trimDrag;
    var p = svgPointFromEvent(tpsStage, e);
    if (d.type === "start" || d.type === "end") {
      var t = nearestPathT(p.x, p.y);
      var off = mod(trim.offset, 360);
      var u = off < 1e-6 ? t * 100 : mod(t - off / 360, 1) * 100;
      if (d.type === "start") trim.start = clamp(Math.min(u, trim.end - 0.5), 0, 100);
      else trim.end = clamp(Math.max(u, trim.start + 0.5), 0, 100);
      syncTrimFields();
      renderTrim(1);
      trimSendPreview();
      return;
    }
    var isStart = d.end === "start";
    var mirror = e.shiftKey;
    if (d.type === "width") {
      var tip = trimP(isStart ? 0 : 1);
      var nt = trimNormalAt(isStart ? 0 : 1);
      var low = { x: -nt.x, y: -nt.y };
      var proj = (p.x - tip.x) * low.x + (p.y - tip.y) * low.y;
      var wVal = clamp(d.startW + (proj - d.startD) / GRIP_WIDTH_TRAVEL * 100, 0, 100);
      if (isStart) { trim.taperStartWidth = wVal; if (mirror) trim.taperEndWidth = wVal; }
      else { trim.taperEndWidth = wVal; if (mirror) trim.taperStartWidth = wVal; }
    } else if (d.type === "length") {
      var uL = nearestTrimU(p.x, p.y);
      var deltaL = (isStart ? (uL - d.startU) : (d.startU - uL)) * 100;
      var lVal = clamp(d.startLen + deltaL, 0, 100);
      if (isStart) { trim.taperStartLength = lVal; if (mirror) trim.taperEndLength = lVal; }
      else { trim.taperEndLength = lVal; if (mirror) trim.taperStartLength = lVal; }
    } else if (d.type === "ease") {
      var uE = nearestTrimU(p.x, p.y);
      var fNow = (isStart ? uE : 1 - uE) / d.zone;
      var eVal = clamp(d.startEase + easeFromF(fNow) - d.easeAtGrab, -100, 100);
      if (isStart) { trim.taperStartEase = eVal; if (mirror) trim.taperEndEase = eVal; }
      else { trim.taperEndEase = eVal; if (mirror) trim.taperStartEase = eVal; }
    }
    syncTrimFields();
    renderTrim(1);
    trimSendPreview();
  }
  function onTrimDragEnd() {
    if (!trimDrag) return;
    if (trimDrag.el) trimDrag.el.classList.remove("is-dragging");
    trimDrag = null;
    document.removeEventListener("mousemove", onTrimDragMove, true);
    document.removeEventListener("mouseup", onTrimDragEnd, true);
    window.removeEventListener("blur", onTrimDragEnd);
  }
  function trimReadState() {
    return {
      start: trim.start, end: trim.end, offset: trim.offset, multiple: trim.multiple,
      strokeWidth: trim.strokeWidth, taperOn: trim.taperOn,
      taperStartLength: trim.taperStartLength, taperEndLength: trim.taperEndLength,
      taperStartWidth: trim.taperStartWidth, taperEndWidth: trim.taperEndWidth,
      taperStartEase: trim.taperStartEase, taperEndEase: trim.taperEndEase,
      cap: trim.cap, animate: trim.animate
    };
  }
  function trimPump() {
    if (trimTool.busy || trimTool.pending === null || !trimTool.open) return;
    var state = trimTool.pending;
    trimTool.pending = null;
    trimTool.busy = true;
    callHost("trimPaths", mergeState("preview", state)).then(function (res) {
      if (res && res.trimPaths && res.trimPaths.applied === false) {
        if (!trimTool.errorShown) { trimTool.errorShown = true; showError("Trim Paths", res, res.trimPaths.message); }
      } else if (res && res.ok === false) {
        if (!trimTool.errorShown) { trimTool.errorShown = true; showError("Trim Paths", res); }
      }
    }).catch(function (err) {
      if (!trimTool.errorShown) { trimTool.errorShown = true; showError("Trim Paths", null, err && err.message ? err.message : String(err)); }
    }).then(function () {
      trimTool.busy = false;
      if (trimTool.open && trimTool.pending !== null) trimPump();
    });
  }
  function trimSendPreview() {
    if (!trimTool.open) return;
    trimTool.pending = trimReadState();
    trimPump();
  }
  function trimApplyInfo(info) {
    trim.start = clamp(num(info.start, 0), 0, 100);
    trim.end = clamp(num(info.end, 100), 0, 100);
    trim.offset = clamp(num(info.offset, 0), -360, 360);
    trim.multiple = info.multiple === "Individually" ? "Individually" : "Simultaneously";
    trim.strokeWidth = Math.max(0.1, num(info.strokeWidth, 8));
    trim.taperOn = !!info.taperOn;
    trim.taperStartLength = num(info.taperStartLength, 38);
    trim.taperEndLength = num(info.taperEndLength, 38);
    trim.taperStartWidth = num(info.taperStartWidth, 0);
    trim.taperEndWidth = num(info.taperEndWidth, 0);
    trim.taperStartEase = num(info.taperStartEase, 0);
    trim.taperEndEase = num(info.taperEndEase, 0);
    trim.cap = info.cap === "round" ? "round" : "butt";
    trim.animate = "Off";
    trimTool.defaultWidth = trim.strokeWidth;
    trimTool.defaultCap = trim.cap;
    trimTool.joint = info.demoJoint === "curved" ? "curved" : "sharp";
    setFieldMax("tpsStrokeWidth", Math.max(40, Math.ceil(trim.strokeWidth * 2 / 5) * 5));
    setSamplePathToAll(trimTool.joint);
    trimPathLength = trimPath.getTotalLength();
    trimTool.errorShown = false;
    syncTrimFields();
  }
  function resetTrimControls() {
    var keepWidth = trimTool.defaultWidth, keepCap = trimTool.defaultCap;
    var d = copyDefaults(TRIM_DEFAULTS);
    for (var k in d) trim[k] = d[k];
    trim.strokeWidth = keepWidth;
    trim.cap = keepCap;
    trimTool.pending = null;
    syncTrimFields();
    startTrimAnimation();
    trimSendPreview();
  }
  function bindTrimUi() {
    if (!trimPath) return;
    trimPathLength = trimPath.getTotalLength();
    TRIM_READY = true;
    trimStartHandle.addEventListener("mousedown", function (e) { startTrimDrag("start", e, trimStartHandle); });
    trimEndHandle.addEventListener("mousedown", function (e) { startTrimDrag("end", e, trimEndHandle); });
    buildDragField("tpsStart", function (v) {
      trim.start = v;
      if (trim.start > trim.end) { trim.end = v; setField("tpsEnd", v); }
      if (trim.animate === "Off") renderTrim(1);
      trimSendPreview();
    });
    buildDragField("tpsEnd", function (v) {
      trim.end = v;
      if (trim.end < trim.start) { trim.start = v; setField("tpsStart", v); }
      if (trim.animate === "Off") renderTrim(1);
      trimSendPreview();
    });
    buildDragField("tpsOffset", function (v) {
      trim.offset = v;
      if (trim.animate === "Off") renderTrim(1);
      trimSendPreview();
    });
    buildDragField("tpsStrokeWidth", function (v) {
      trim.strokeWidth = v;
      if (trim.animate === "Off") renderTrim(1);
      trimSendPreview();
    });
    buildDragField("tpsTaperStartLength", function (v) { trim.taperStartLength = v; if (trim.animate === "Off") renderTrim(1); trimSendPreview(); });
    buildDragField("tpsTaperEndLength", function (v) { trim.taperEndLength = v; if (trim.animate === "Off") renderTrim(1); trimSendPreview(); });
    buildDragField("tpsTaperStartWidth", function (v) { trim.taperStartWidth = v; if (trim.animate === "Off") renderTrim(1); trimSendPreview(); });
    buildDragField("tpsTaperEndWidth", function (v) { trim.taperEndWidth = v; if (trim.animate === "Off") renderTrim(1); trimSendPreview(); });
    buildDragField("tpsTaperStartEase", function (v) { trim.taperStartEase = v; if (trim.animate === "Off") renderTrim(1); trimSendPreview(); });
    buildDragField("tpsTaperEndEase", function (v) { trim.taperEndEase = v; if (trim.animate === "Off") renderTrim(1); trimSendPreview(); });
    var trimStageBox = trimPath.parentNode;
    if (trimStageBox) {
      trimStageBox.addEventListener("contextmenu", function (e) {
        e.preventDefault();
        e.stopPropagation();
        toggleTrimMore();
      });
    }
    var morePop = $("tpsMorePop");
    if (morePop) {
      morePop.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    }
    var moreClose = $("tpsMoreCloseBtn");
    if (moreClose) moreClose.addEventListener("click", closeTrimMore);
    document.addEventListener("mousedown", function (e) {
      if (!trimTool.open) return;
      var pop = $("tpsMorePop");
      if (!pop || pop.hidden) return;
      if (e.target && (pop.contains(e.target) || (trimStageBox && trimStageBox.contains(e.target)))) return;
      closeTrimMore();
    }, true);
    $("tpsMultiple").addEventListener("change", function () { trim.multiple = this.value; trimSendPreview(); });
    Array.prototype.forEach.call(document.querySelectorAll('input[name="tpsCap"]'), function (radio) {
      radio.addEventListener("change", function () {
        if (!this.checked) return;
        trim.cap = this.value === "round" ? "round" : "butt";
        if (trim.animate === "Off") renderTrim(1);
        trimSendPreview();
      });
    });
    $("tpsTaperOn").addEventListener("change", function () {
      trim.taperOn = this.checked;
      syncTaperToggleUi();
      updateTaperFieldState();
      if (trim.animate === "Off") renderTrim(1);
      trimSendPreview();
    });
    Array.prototype.forEach.call(document.querySelectorAll('input[name="tpsAnimate"]'), function (radio) {
      radio.addEventListener("change", function () {
        if (!this.checked) return;
        trim.animate = this.value;
        if (trim.animate === "Offset" && (trim.end - trim.start) >= 99) {
          trim.start = 20; trim.end = 60;
          setField("tpsStart", 20); setField("tpsEnd", 60);
        }
        $("tpsAnimHint").textContent = trimAnimHintText();
        startTrimAnimation();
        trimSendPreview();
      });
    });
    $("trimPathsResetBtn").addEventListener("click", resetTrimControls);
    $("trimPathsCancelBtn").addEventListener("click", cancelTrimModal);
    $("trimPathsCloseBtn").addEventListener("click", cancelTrimModal);
    $("trimPathsApplyBtn").addEventListener("click", applyTrimModal);
  }

  function openTrimPathsModal() {
    if (trimTool.open || trimTool.opening) return;
    trimTool.opening = true;
    callHost("trimPaths", { op: "begin" }).then(function (res) {
      trimTool.opening = false;
      if (!res || res.ok === false) { showError("Trim Paths", res); return; }
      trimApplyInfo(res.trimPaths || {});
      trimTool.open = true;
      trimTool.busy = false;
      trimTool.pending = null;
      closeTrimMore();
      renderTrim(1);
      openOverlay("trimPathsOverlay");
      startTrimAnimation();
    }).catch(function (err) {
      trimTool.opening = false;
      showError("Trim Paths", null, err && err.message ? err.message : String(err));
    });
  }
  function cancelTrimModal() {
    if (trimDrag) onTrimDragEnd();
    trimTool.pending = null;
    closeTrimMore();
    stopTrimAnimation();
    if (!trimTool.open) {
      if (!$("trimPathsOverlay").hidden) closeOverlay("trimPathsOverlay");
      return;
    }
    trimTool.open = false;
    closeOverlay("trimPathsOverlay");
    callHost("trimPaths", { op: "cancel" }).catch(function () {});
  }
  function applyTrimModal() {
    if (!trimTool.open) return;
    var state = trimReadState();
    trimTool.pending = null;
    closeTrimMore();
    stopTrimAnimation();
    trimTool.open = false;
    closeOverlay("trimPathsOverlay");
    callHost("trimPaths", mergeState("apply", state)).then(function (res) {
      if (res && res.ok === false) showError("Trim Paths", res);
    }).catch(function (err) {
      showError("Trim Paths", null, err && err.message ? err.message : String(err));
    });
  }
  function escapeTrimModal() {
    var pop = $("tpsMorePop");
    if (pop && !pop.hidden) { closeTrimMore(); return true; }
    return false;
  }

  /* ======================================================================
     END ARROWS
     ====================================================================== */
  var arrowTool = { open: false, opening: false, busy: false, pending: null, defaultWidth: 8, defaultCap: "butt", joint: "sharp", sizePopEnd: null };
  var arrows = copyDefaults(ARROW_DEFAULTS);
  arrows.strokeWidth = 8;
  var easStage = $("easStage");
  var easLine = $("easLine");
  var easShapes = $("easShapes");
  var easHits = $("easHits");
  var easDashHit = $("easDashHit");
  var arrowPathLength = 1000;
  var startInfo = { x: 0, y: 0, tx: 1, ty: 0 };
  var endInfo = { x: 0, y: 0, tx: 1, ty: 0 };
  var marchRaf = null, marchLast = 0, dashOffset = 0;
  var ARROW_READY = false;
  var arrowDrag = null;
  var dashDrag = null;
  var lastArrowRenderKey = "";

  function normVec(dx, dy) { var l = Math.sqrt(dx * dx + dy * dy) || 1; return { x: dx / l, y: dy / l }; }
  function refreshArrowGeometry() {
    if (!easLine) return;
    arrowPathLength = easLine.getTotalLength();
    var startP0 = easLine.getPointAtLength(0);
    var startP1 = easLine.getPointAtLength(1);
    var endP0 = easLine.getPointAtLength(arrowPathLength - 1);
    var endP1 = easLine.getPointAtLength(arrowPathLength);
    var startTangent = normVec(startP1.x - startP0.x, startP1.y - startP0.y);
    var endTangent = normVec(endP1.x - endP0.x, endP1.y - endP0.y);
    startInfo = { x: startP0.x, y: startP0.y, tx: startTangent.x, ty: startTangent.y };
    endInfo = { x: endP1.x, y: endP1.y, tx: endTangent.x, ty: endTangent.y };
  }
  function pointsStr(arr) { return arr.map(function (p) { return p.x.toFixed(2) + "," + p.y.toFixed(2); }).join(" "); }
  function renderArrowTip(end, info, style) {
    var ghost = style === "none";
    var outX = end === "start" ? -info.tx : info.tx;
    var outY = end === "start" ? -info.ty : info.ty;
    var dir = { x: outX, y: outY };
    var perp = { x: -outY, y: outX };
    var len = Math.max(8, arrows.size * arrows.strokeWidth);
    var tip = { x: info.x + dir.x * len * 0.65, y: info.y + dir.y * len * 0.65 };
    var base = { x: info.x - dir.x * len * 0.35, y: info.y - dir.y * len * 0.35 };
    var halfW = len * 0.42;
    var baseTop = { x: base.x + perp.x * halfW, y: base.y + perp.y * halfW };
    var baseBot = { x: base.x - perp.x * halfW, y: base.y - perp.y * halfW };
    var g = svgEl("g", { "class": "cfs-arrow-tip-group" + (arrowDrag && arrowDrag.end === end && arrowDrag.dragged ? " is-dragging" : "") });
    if (ghost) {
      g.appendChild(svgEl("polygon", { "class": "cfs-arrow-tip cfs-ghost", points: pointsStr([tip, baseTop, baseBot]) }));
      return g;
    }
    if (style === "Triangle") {
      g.appendChild(svgEl("polygon", { "class": "cfs-arrow-tip", points: pointsStr([tip, baseTop, baseBot]) }));
    } else if (style === "Rounded Triangle") {
      var rtVerts = [tip, baseTop, baseBot];
      var rtCut = len * 0.32 * (clamp(num(arrows.roundness, 50), 0, 100) / 100);
      var rtA = [], rtB = [];
      for (var rti = 0; rti < 3; rti++) {
        var rtv = rtVerts[rti], rtp = rtVerts[(rti + 2) % 3], rtn = rtVerts[(rti + 1) % 3];
        var dp = normVec(rtp.x - rtv.x, rtp.y - rtv.y);
        var dn = normVec(rtn.x - rtv.x, rtn.y - rtv.y);
        rtA.push({ x: rtv.x + dp.x * rtCut, y: rtv.y + dp.y * rtCut });
        rtB.push({ x: rtv.x + dn.x * rtCut, y: rtv.y + dn.y * rtCut });
      }
      var rtD = "M" + rtA[0].x.toFixed(2) + " " + rtA[0].y.toFixed(2);
      for (var rtj = 0; rtj < 3; rtj++) {
        rtD += " Q" + rtVerts[rtj].x.toFixed(2) + " " + rtVerts[rtj].y.toFixed(2) + " " + rtB[rtj].x.toFixed(2) + " " + rtB[rtj].y.toFixed(2);
        if (rtj < 2) rtD += " L" + rtA[rtj + 1].x.toFixed(2) + " " + rtA[rtj + 1].y.toFixed(2);
      }
      rtD += " Z";
      g.appendChild(svgEl("path", { "class": "cfs-arrow-tip", d: rtD }));
    } else if (style === "Chevron") {
      g.appendChild(svgEl("path", {
        "class": "cfs-arrow-tip cfs-chevron",
        d: "M" + baseTop.x.toFixed(2) + " " + baseTop.y.toFixed(2) + " L" + tip.x.toFixed(2) + " " + tip.y.toFixed(2) + " L" + baseBot.x.toFixed(2) + " " + baseBot.y.toFixed(2)
      }));
    } else if (style === "Dot") {
      var c = { x: info.x + dir.x * len * 0.08, y: info.y + dir.y * len * 0.08 };
      g.appendChild(svgEl("circle", { "class": "cfs-arrow-tip", cx: c.x.toFixed(2), cy: c.y.toFixed(2), r: (len * 0.32).toFixed(2) }));
    } else if (style === "Square") {
      var cs = { x: info.x + dir.x * len * 0.06, y: info.y + dir.y * len * 0.06 };
      var hs = len * 0.34;
      var pts = [
        { x: cs.x + dir.x * hs + perp.x * hs, y: cs.y + dir.y * hs + perp.y * hs },
        { x: cs.x + dir.x * hs - perp.x * hs, y: cs.y + dir.y * hs - perp.y * hs },
        { x: cs.x - dir.x * hs - perp.x * hs, y: cs.y - dir.y * hs - perp.y * hs },
        { x: cs.x - dir.x * hs + perp.x * hs, y: cs.y - dir.y * hs + perp.y * hs }
      ];
      g.appendChild(svgEl("polygon", { "class": "cfs-arrow-tip", points: pointsStr(pts) }));
    } else if (style === "Bar") {
      var cb = { x: info.x + dir.x * len * 0.04, y: info.y + dir.y * len * 0.04 };
      var ha = len * 0.42;
      var ht = Math.max(arrows.strokeWidth * 0.55, len * 0.14);
      var bpts = [
        { x: cb.x + perp.x * ha + dir.x * ht, y: cb.y + perp.y * ha + dir.y * ht },
        { x: cb.x + perp.x * ha - dir.x * ht, y: cb.y + perp.y * ha - dir.y * ht },
        { x: cb.x - perp.x * ha - dir.x * ht, y: cb.y - perp.y * ha - dir.y * ht },
        { x: cb.x - perp.x * ha + dir.x * ht, y: cb.y - perp.y * ha + dir.y * ht }
      ];
      g.appendChild(svgEl("polygon", { "class": "cfs-arrow-tip", points: pointsStr(bpts) }));
    }
    return g;
  }
  function renderArrows() {
    if (!ARROW_READY) return;
    easLine.style.strokeWidth = arrows.strokeWidth + "px";
    if (arrows.dashOn) {
      easLine.setAttribute("stroke-dasharray", round1(arrows.dash) + " " + Math.round(arrows.gap));
      easLine.setAttribute("stroke-linecap", arrows.cap);
    } else {
      easLine.removeAttribute("stroke-dasharray");
      easLine.setAttribute("stroke-linecap", arrows.cap);
    }
    var renderKey = [arrows.startStyle, arrows.endStyle, arrows.size, arrows.roundness, arrows.strokeWidth, arrowTool.joint].join("|");
    if (renderKey !== lastArrowRenderKey) {
      lastArrowRenderKey = renderKey;
      easShapes.innerHTML = "";
      easHits.innerHTML = "";
      ["start", "end"].forEach(function (end) {
        var info = end === "start" ? startInfo : endInfo;
        var style = end === "start" ? arrows.startStyle : arrows.endStyle;
        easShapes.appendChild(renderArrowTip(end, info, style));
        var outX = end === "start" ? -info.tx : info.tx;
        var outY = end === "start" ? -info.ty : info.ty;
        var perp = { x: -outY, y: outX };
        var len = Math.max(8, arrows.size * arrows.strokeWidth);
        var tip = { x: info.x + outX * (len * 0.65 + 12), y: info.y + outY * (len * 0.65 + 12) };
        var hb = { x: info.x - outX * (len * 0.35 + 8), y: info.y - outY * (len * 0.35 + 8) };
        var hw = Math.max(18, len * 0.42 + 8);
        var hit = svgEl("polygon", {
          "class": "cfs-arrow-tip-hit",
          points: pointsStr([tip, { x: hb.x + perp.x * hw, y: hb.y + perp.y * hw }, { x: hb.x - perp.x * hw, y: hb.y - perp.y * hw }]),
          tabindex: "0", role: "button",
          "aria-label": (end === "start" ? "Start" : "End") + " arrowhead: " + (style === "none" ? "none" : style) + ". Click to cycle both tips, Shift-click to cycle this tip only, Alt-click to remove, drag to resize, right-click to open the size slider."
        });
        hit.addEventListener("mousedown", function (e) { startArrowDrag(end, e); });
        hit.addEventListener("contextmenu", function (e) { openArrowSizePop(hit, e, end); });
        hit.addEventListener("keydown", function (e) {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (e.altKey) setArrowStyle(end, "none");
            else cycleArrowStyle(end, e);
          }
        });
        easHits.appendChild(hit);
      });
    }
    updateArrowUi();
    updateMarching();
  }
  function setArrowStyle(end, style) {
    if (end === "start") arrows.startStyle = style; else arrows.endStyle = style;
    renderArrows();
    arrowSendPreview();
  }
  function cycleArrowStyle(end, e) {
    var cur = end === "start" ? arrows.startStyle : arrows.endStyle;
    var other = end === "start" ? arrows.endStyle : arrows.startStyle;
    var solo = !!(e && e.shiftKey);
    if (cur === "none") { setArrowStyle(end, other !== "none" ? other : "Triangle"); return; }
    var next = STYLE_CYCLE[(STYLE_CYCLE.indexOf(cur) + 1) % STYLE_CYCLE.length];
    if (solo || other === "none") { setArrowStyle(end, next); return; }
    arrows.startStyle = next;
    arrows.endStyle = next;
    renderArrows();
    arrowSendPreview();
  }
  function syncArrowSizePop() {
    var row = $("easRoundnessRow");
    if (!row) return;
    var end = arrowTool.sizePopEnd;
    var style = end === "start" ? arrows.startStyle : (end === "end" ? arrows.endStyle : "");
    row.hidden = style !== "Rounded Triangle";
  }
  function closeArrowSizePop() {
    var pop = $("easSizePop");
    if (pop) pop.hidden = true;
    arrowTool.sizePopEnd = null;
  }
  function openArrowSizePop(hit, e, end) {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    try { if (hit && hit.blur) hit.blur(); } catch (eBlur) {}
    closeArrowSizePop();
    var stage = $("easStageWrap"), pop = $("easSizePop");
    if (!stage || !pop || !hit) return;
    arrowTool.sizePopEnd = end || null;
    syncArrowSizePop();
    setField("easSizeSlider", arrows.size);
    setField("easRoundnessSlider", arrows.roundness);
    pop.hidden = false;
    var box = hit.getBoundingClientRect(), sbox = stage.getBoundingClientRect(), pbox = pop.getBoundingClientRect();
    var left = box.left - sbox.left + box.width / 2 - pbox.width / 2;
    var top = box.top - sbox.top - pbox.height - 6;
    if (top < 4) top = box.bottom - sbox.top + 6;
    left = clamp(left, 4, Math.max(4, sbox.width - pbox.width - 4));
    top = clamp(top, 4, Math.max(4, sbox.height - pbox.height - 4));
    pop.style.left = Math.round(left) + "px";
    pop.style.top = Math.round(top) + "px";
  }
  function updateArrowUi() {
    setField("easStrokeWidth", arrows.strokeWidth);
    setField("easDashLength", arrows.dash);
    setField("easDashGap", arrows.gap);
    setField("easMarchSpeed", arrows.marchSpeed);
    setField("easSizeSlider", arrows.size);
    setField("easRoundnessSlider", arrows.roundness);
    syncArrowSizePop();
    $("easDashOn").checked = arrows.dashOn;
    $("easDashCard").classList.toggle("is-on", arrows.dashOn);
    $("easMarchOn").checked = arrows.marching;
    $("easMarchOn").disabled = !arrows.dashOn;
    Array.prototype.forEach.call(document.querySelectorAll('input[name="easDashCap"]'), function (radio) {
      radio.checked = radio.value === arrows.cap;
    });
    disableField("easDashLength", !arrows.dashOn);
    disableField("easDashGap", !arrows.dashOn);
    disableField("easMarchSpeed", !arrows.dashOn || !arrows.marching);
    var sizeLbl = $("easSizeLabel");
    if (sizeLbl) sizeLbl.textContent = round1(arrows.size) + "×w";
  }
  function marchTick(now) {
    if (!arrows.dashOn || !arrows.marching || !arrowTool.open) { marchRaf = null; return; }
    var dt = Math.min(60, now - marchLast);
    marchLast = now;
    var cycle = Math.max(2, arrows.dash + arrows.gap);
    dashOffset = mod(dashOffset + arrows.marchSpeed * dt / 1000, cycle);
    easLine.setAttribute("stroke-dashoffset", (-dashOffset).toFixed(2));
    marchRaf = requestAnimationFrame(marchTick);
  }
  function updateMarching() {
    if (arrows.dashOn && arrows.marching && arrowTool.open) {
      if (!marchRaf) { marchLast = performance.now(); marchRaf = requestAnimationFrame(marchTick); }
    } else {
      if (marchRaf) { cancelAnimationFrame(marchRaf); marchRaf = null; }
      easLine.removeAttribute("stroke-dashoffset");
      dashOffset = 0;
    }
  }
  function startArrowDrag(end, e) {
    if (e.button !== 0) { e.preventDefault(); return; }
    e.preventDefault();
    e.stopPropagation();
    closeArrowSizePop();
    arrowDrag = { end: end, startX: e.clientX, startSize: arrows.size, dragged: false };
    document.addEventListener("mousemove", onArrowDragMove, true);
    document.addEventListener("mouseup", onArrowDragEnd, true);
    window.addEventListener("blur", onArrowDragEnd);
  }
  function onArrowDragMove(e) {
    if (!arrowDrag) return;
    e.preventDefault();
    var dx = e.clientX - arrowDrag.startX;
    if (Math.abs(dx) > 4) arrowDrag.dragged = true;
    if (!arrowDrag.dragged) return;
    var ns = clamp(Math.round((arrowDrag.startSize + dx * 0.04) * 2) / 2, 1, 20);
    if (ns !== arrows.size) {
      arrows.size = ns;
      renderArrows();
      arrowSendPreview();
    }
  }
  function onArrowDragEnd(e) {
    if (!arrowDrag) return;
    var drag = arrowDrag;
    arrowDrag = null;
    document.removeEventListener("mousemove", onArrowDragMove, true);
    document.removeEventListener("mouseup", onArrowDragEnd, true);
    window.removeEventListener("blur", onArrowDragEnd);
    if (!drag.dragged && e && e.type === "mouseup") {
      if (e.altKey) setArrowStyle(drag.end, "none");
      else cycleArrowStyle(drag.end, e);
    } else {
      renderArrows();
    }
  }
  function applyDashPreset(index) {
    var p = DASH_PRESETS[index];
    arrows.preset = index;
    arrows.dashOn = p.on;
    arrows.dash = p.dash;
    arrows.gap = p.gap;
    renderArrows();
    arrowSendPreview();
  }
  function onDashDragMove(e) {
    if (!dashDrag) return;
    e.preventDefault();
    var dx = e.clientX - dashDrag.startX;
    if (Math.abs(dx) > 4) dashDrag.dragged = true;
    if (!dashDrag.dragged) return;
    easDashHit.classList.add("is-dragging");
    if (!arrows.dashOn) { arrows.dashOn = true; arrows.dash = 13; arrows.gap = 15; }
    arrows.preset = -1;
    if (e.shiftKey) arrows.gap = clamp(Math.round(dashDrag.startGap + dx * 0.4), 1, 200);
    else arrows.dash = clamp(round1(dashDrag.startDash + dx * 0.3), 0.1, 200);
    renderArrows();
    arrowSendPreview();
  }
  function onDashDragEnd(e) {
    if (!dashDrag) return;
    var drag = dashDrag;
    dashDrag = null;
    easDashHit.classList.remove("is-dragging");
    document.removeEventListener("mousemove", onDashDragMove, true);
    document.removeEventListener("mouseup", onDashDragEnd, true);
    window.removeEventListener("blur", onDashDragEnd);
    if (!drag.dragged && e && e.type === "mouseup") {
      var next = arrows.preset < 0 ? 1 : (arrows.preset + 1) % DASH_PRESETS.length;
      applyDashPreset(next);
    }
  }
  function arrowReadState() {
    return {
      startStyle: arrows.startStyle, endStyle: arrows.endStyle, size: arrows.size, roundness: arrows.roundness,
      strokeWidth: arrows.strokeWidth, dashOn: arrows.dashOn, dash: arrows.dash, gap: arrows.gap,
      cap: arrows.cap, marching: arrows.marching, marchSpeed: arrows.marchSpeed
    };
  }
  function arrowPump() {
    if (arrowTool.busy || arrowTool.pending === null || !arrowTool.open) return;
    var state = arrowTool.pending;
    arrowTool.pending = null;
    arrowTool.busy = true;
    callHost("arrow", mergeState("preview", state)).then(function (res) {
      if (res && res.arrow && res.arrow.applied === false) {
        if (!arrowTool.errorShown) { arrowTool.errorShown = true; showError("End Arrows", res, res.arrow.message); }
      } else if (res && res.ok === false) {
        if (!arrowTool.errorShown) { arrowTool.errorShown = true; showError("End Arrows", res); }
      }
    }).catch(function (err) {
      if (!arrowTool.errorShown) { arrowTool.errorShown = true; showError("End Arrows", null, err && err.message ? err.message : String(err)); }
    }).then(function () {
      arrowTool.busy = false;
      if (arrowTool.open && arrowTool.pending !== null) arrowPump();
    });
  }
  function arrowSendPreview() {
    if (!arrowTool.open) return;
    arrowTool.pending = arrowReadState();
    arrowPump();
  }
  function arrowApplyInfo(info) {
    var d = copyDefaults(ARROW_DEFAULTS);
    for (var k in d) arrows[k] = d[k];
    arrows.startStyle = (info.startStyle === "none" || STYLE_CYCLE.indexOf(info.startStyle) >= 0) ? info.startStyle : "none";
    arrows.endStyle = (info.endStyle === "none" || STYLE_CYCLE.indexOf(info.endStyle) >= 0) ? info.endStyle : "Triangle";
    arrows.size = clamp(num(info.size, 4), 1, 20);
    arrows.roundness = clamp(num(info.roundness, 50), 0, 100);
    arrows.strokeWidth = Math.max(0.1, num(info.strokeWidth, 8));
    arrows.dashOn = !!info.dashOn;
    arrows.dash = clamp(num(info.dash, 13), 0.1, 1000);
    arrows.gap = clamp(num(info.gap, 15), 1, 1000);
    arrows.cap = info.cap === "round" ? "round" : "butt";
    arrows.marching = !!info.marching;
    arrows.marchSpeed = clamp(num(info.marchSpeed, 40), -500, 500);
    arrows.preset = arrows.dashOn ? -1 : 0;
    arrowTool.defaultWidth = arrows.strokeWidth;
    arrowTool.defaultCap = arrows.cap;
    arrowTool.joint = info.demoJoint === "curved" ? "curved" : "sharp";
    setFieldMax("easStrokeWidth", Math.max(40, Math.ceil(arrows.strokeWidth * 2 / 5) * 5));
    setSamplePathToAll(arrowTool.joint);
    refreshArrowGeometry();
    lastArrowRenderKey = "";
    arrowTool.errorShown = false;
    updateArrowUi();
  }
  function resetArrowControls() {
    var keepWidth = arrowTool.defaultWidth, keepCap = arrowTool.defaultCap;
    var d = copyDefaults(ARROW_DEFAULTS);
    for (var k in d) arrows[k] = d[k];
    arrows.strokeWidth = keepWidth;
    arrows.cap = keepCap;
    arrows.startStyle = "none";
    arrowTool.pending = null;
    updateArrowUi();
    renderArrows();
    arrowSendPreview();
  }
  function bindArrowUi() {
    if (!easLine) return;
    refreshArrowGeometry();
    ARROW_READY = true;
    easDashHit.addEventListener("mousedown", function (e) {
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      dashDrag = {
        startX: e.clientX,
        startDash: arrows.dashOn ? arrows.dash : 13,
        startGap: arrows.dashOn ? arrows.gap : 15,
        dragged: false
      };
      document.addEventListener("mousemove", onDashDragMove, true);
      document.addEventListener("mouseup", onDashDragEnd, true);
      window.addEventListener("blur", onDashDragEnd);
    });
    buildDragField("easStrokeWidth", function (v) {
      arrows.strokeWidth = v;
      renderArrows();
      arrowSendPreview();
    });
    buildDragField("easDashLength", function (v) {
      arrows.dash = v;
      arrows.preset = -1;
      renderArrows();
      arrowSendPreview();
    });
    buildDragField("easDashGap", function (v) {
      arrows.gap = v;
      arrows.preset = -1;
      renderArrows();
      arrowSendPreview();
    });
    buildDragField("easMarchSpeed", function (v) {
      arrows.marchSpeed = v;
      arrowSendPreview();
    });
    buildDragField("easSizeSlider", function (v) {
      arrows.size = v;
      renderArrows();
      arrowSendPreview();
    });
    buildDragField("easRoundnessSlider", function (v) {
      arrows.roundness = v;
      renderArrows();
      arrowSendPreview();
    });
    var sizePop = $("easSizePop");
    if (sizePop) sizePop.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    var sizeClose = $("easSizeCloseBtn");
    if (sizeClose) sizeClose.addEventListener("click", closeArrowSizePop);
    document.addEventListener("mousedown", function (e) {
      if (!arrowTool.open) return;
      var pop = $("easSizePop");
      if (!pop || pop.hidden) return;
      if (e.target && pop.contains(e.target)) return;
      closeArrowSizePop();
    }, true);
    $("easDashOn").addEventListener("change", function () {
      arrows.dashOn = this.checked;
      if (arrows.dashOn && arrows.preset === 0) { arrows.preset = 1; arrows.dash = 13; arrows.gap = 15; }
      if (!arrows.dashOn) arrows.preset = 0;
      updateArrowUi();
      renderArrows();
      arrowSendPreview();
    });
    Array.prototype.forEach.call(document.querySelectorAll('input[name="easDashCap"]'), function (radio) {
      radio.addEventListener("change", function () {
        if (!this.checked) return;
        arrows.cap = this.value === "round" ? "round" : "butt";
        renderArrows();
        arrowSendPreview();
      });
    });
    $("easMarchOn").addEventListener("change", function () {
      arrows.marching = this.checked;
      updateArrowUi();
      updateMarching();
      arrowSendPreview();
    });
    $("endArrowsResetBtn").addEventListener("click", resetArrowControls);
    $("endArrowsCancelBtn").addEventListener("click", cancelEndArrowsModal);
    $("endArrowsCloseBtn").addEventListener("click", cancelEndArrowsModal);
    $("endArrowsApplyBtn").addEventListener("click", applyEndArrowsModal);
  }
  function openEndArrowsModal() {
    if (arrowTool.open || arrowTool.opening) return;
    arrowTool.opening = true;
    callHost("arrow", { op: "begin" }).then(function (res) {
      arrowTool.opening = false;
      if (!res || res.ok === false) { showError("End Arrows", res); return; }
      arrowApplyInfo(res.arrow || {});
      arrowTool.open = true;
      arrowTool.busy = false;
      arrowTool.pending = null;
      closeArrowSizePop();
      renderArrows();
      updateMarching();
      openOverlay("endArrowsOverlay");
      /* live preview right away so arrowheads/dashes show on first open */
      arrowSendPreview();
    }).catch(function (err) {
      arrowTool.opening = false;
      showError("End Arrows", null, err && err.message ? err.message : String(err));
    });
  }
  function cancelEndArrowsModal() {
    arrowTool.pending = null;
    closeArrowSizePop();
    if (marchRaf) { cancelAnimationFrame(marchRaf); marchRaf = null; }
    if (!arrowTool.open) {
      if (!$("endArrowsOverlay").hidden) closeOverlay("endArrowsOverlay");
      return;
    }
    arrowTool.open = false;
    closeOverlay("endArrowsOverlay");
    callHost("arrow", { op: "cancel" }).catch(function () {});
  }
  function applyEndArrowsModal() {
    if (!arrowTool.open) return;
    var state = arrowReadState();
    arrowTool.pending = null;
    closeArrowSizePop();
    if (marchRaf) { cancelAnimationFrame(marchRaf); marchRaf = null; }
    arrowTool.open = false;
    closeOverlay("endArrowsOverlay");
    callHost("arrow", mergeState("apply", state)).then(function (res) {
      if (res && res.ok === false) showError("End Arrows", res);
    }).catch(function (err) {
      showError("End Arrows", null, err && err.message ? err.message : String(err));
    });
  }
  function escapeEndArrowsModal() {
    var pop = $("easSizePop");
    if (pop && !pop.hidden) { closeArrowSizePop(); return true; }
    return false;
  }

  /* ---------------- init ---------------- */
  bindTrimUi();
  bindArrowUi();

  window.CF_SHAPE_TOOLS = {
    openTrimPaths: openTrimPathsModal,
    openEndArrows: openEndArrowsModal,
    cancelTrim: cancelTrimModal,
    cancelEndArrows: cancelEndArrowsModal,
    applyTrim: applyTrimModal,
    applyEndArrows: applyEndArrowsModal,
    escapeTrim: escapeTrimModal,
    escapeEndArrows: escapeEndArrowsModal
  };
})();
