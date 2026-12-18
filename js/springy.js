/* ============================================================================
   CONTROL FREAKY - Springy (Animate page)
   Parameter modal for the five Springy tools. Selection validation and preset
   application live in the host (tools/springy-host.js); this file only renders
   the controls and routes Apply / Override / Cancel through CF_BRIDGE.
   ========================================================================== */
(function () {
  "use strict";

  var $ = function (id) { return document.getElementById(id); };

  var TOOLS = {
    overshoot: {
      label: "Overshoot",
      title: "SPRINGY OVERSHOOT",
      controls: [
        { key: "bounce", name: "Bounce", type: "slider", min: 0, max: 100, step: 1, decimals: 0, default: 50, unit: "%" },
        { key: "settle", name: "Settle", type: "slider", min: 0, max: 100, step: 1, decimals: 0, default: 50, unit: "%" },
        { key: "speed", name: "Speed", type: "slider", min: 0.5, max: 8, step: 0.1, decimals: 1, default: 2.5, unit: "Hz" }
      ]
    },
    bounce: {
      label: "Bounce",
      title: "SPRINGY BOUNCE",
      controls: [
        { key: "height", name: "Height", type: "slider", min: 0, max: 95, step: 1, decimals: 0, default: 60, unit: "%" },
        { key: "gravity", name: "Gravity", type: "slider", min: 1, max: 100, step: 1, decimals: 0, default: 50, unit: "" }
      ]
    },
    loop: {
      label: "Loop",
      title: "SPRINGY LOOP",
      controls: [
        { key: "mode", name: "Mode", type: "popup", options: ["Cycle", "Ping-pong", "Offset", "Continue"], default: 1 },
        { key: "loopIn", name: "Loop In", type: "checkbox", default: false }
      ]
    },
    wiggle: {
      label: "Wiggle",
      title: "SPRINGY WIGGLE",
      controls: [
        { key: "amount", name: "Amount", type: "slider", min: 0, max: 500, step: 1, decimals: 0, default: 30, unit: "" },
        { key: "speed", name: "Speed", type: "slider", min: 0, max: 20, step: 0.1, decimals: 1, default: 2, unit: "/s" },
        { key: "loop", name: "Loop", type: "slider", min: 0, max: 20, step: 0.1, decimals: 1, default: 0, unit: "s", zeroOff: true },
        { key: "axis", name: "Axis", type: "popup", options: ["Both", "X", "Y"], default: 1 },
        { key: "jagged", name: "Jagged", type: "checkbox", default: false }
      ]
    },
    squash: {
      label: "Squash",
      title: "SPRINGY SQUASH",
      controls: [
        { key: "strength", name: "Strength", type: "slider", min: 0, max: 100, step: 1, decimals: 0, default: 50, unit: "%" },
        { key: "direction", name: "Direction", type: "popup", options: ["Follow", "Vertical"], default: 1 }
      ]
    }
  };

  var activeTool = null;
  var values = {};
  var applying = false;
  var inspecting = false;
  var removing = false;
  var lastFocus = null;
  var dragControls = [];

  function bridge() { return window.CF_BRIDGE || null; }

  function showMessage(title, body, details) {
    var b = bridge();
    if (b && b.showMessage) b.showMessage(title, body, details);
  }

  function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
  function toNum(v, fallback) {
    var n = parseFloat(v);
    return isFinite(n) ? n : fallback;
  }
  function roundTo(v, decimals) {
    var p = Math.pow(10, decimals || 0);
    return Math.round(v * p) / p;
  }
  function formatValue(v, decimals) {
    var r = roundTo(v, decimals || 0);
    if (Math.abs(r - Math.round(r)) < 0.00001) return String(Math.round(r));
    return String(r);
  }

  function handleFailure(res, fallbackTitle) {
    var title = fallbackTitle || "CONTROL FREAKY";
    var body = "";
    var details = [];
    if (res && res.alerts && res.alerts.length) {
      if (res.alerts[0] && res.alerts[0].title) title = res.alerts[0].title;
      res.alerts.forEach(function (a) {
        if (a && a.message) body += (body ? "\n\n" : "") + a.message;
        if (a && a.details) details.push(a.details);
      });
    }
    if (!body) body = (res && res.error) || "The action could not be completed.";
    if (!details.length && res && res.details) details.push(res.details);
    showMessage(title, body, details.join("\n\n"));
  }

  function clearTileBusy() {
    Array.prototype.forEach.call(document.querySelectorAll(".suite-tile[data-springy]"), function (tile) {
      tile.classList.remove("is-busy");
      tile.removeAttribute("aria-busy");
    });
  }

  function openTool(tool, opener) {
    if (inspecting || applying || removing || activeTool) return;
    var schema = TOOLS[tool];
    if (!schema || !bridge()) return;
    inspecting = true;
    Array.prototype.forEach.call(document.querySelectorAll('.suite-tile[data-springy="' + tool + '"]'), function (tile) {
      tile.classList.add("is-busy");
      tile.setAttribute("aria-busy", "true");
    });
    bridge().callHost("springyInspect", { tool: tool }).then(function (res) {
      inspecting = false;
      clearTileBusy();
      if (!res) { handleFailure(null, schema.title); return; }
      if (res.ok === false) { handleFailure(res, schema.title); return; }
      openModal(tool, res.target || {}, res.existing || { kind: "none", tool: "" }, opener || null);
    }).catch(function (err) {
      inspecting = false;
      clearTileBusy();
      showMessage(schema.title, err && err.message ? err.message : String(err));
    });
  }

  function openModal(tool, target, existing, opener) {
    var schema = TOOLS[tool];
    activeTool = tool;
    values = {};
    schema.controls.forEach(function (c) { values[c.key] = c["default"]; });

    $("springyTitle").textContent = schema.title;
    var propName = target.propertyName || target.propertyLabel || "Property";
    var layerName = target.layerName || "";
    $("springyTargetProp").textContent = propName;
    var layerEl = $("springyTargetLayer");
    layerEl.textContent = layerName;
    layerEl.hidden = !layerName;
    var hasExisting = !!(existing && existing.kind && existing.kind !== "none");
    var existingEl = $("springyExisting");
    existingEl.hidden = !hasExisting;
    $("springyExistingText").textContent = hasExisting ? "This property already has an existing control." : "";
    var removeBtn = $("springyRemoveBtn");
    if (removeBtn) removeBtn.hidden = !(existing && existing.kind === "springy");

    renderFields(tool);
    $("springyOverrideOverlay").hidden = true;
    $("springyOverlay").hidden = false;
    lastFocus = opener || document.activeElement;
    setApplying(false);
    setTimeout(function () {
      if ($("springyOverlay").hidden || applying) return;
      try { $("springyApplyBtn").focus(); } catch (e) {}
    }, 0);
  }

  function renderFields(tool) {
    var schema = TOOLS[tool];
    var wrap = $("springyFields");
    wrap.innerHTML = "";
    dragControls = [];
    schema.controls.forEach(function (c) {
      if (c.type === "slider") renderSlider(wrap, c);
      else if (c.type === "popup") renderPopup(wrap, c);
      else if (c.type === "checkbox") renderCheckbox(wrap, c);
    });
  }

  function unitFor(c, value) {
    if (c.zeroOff && Math.abs(value) < 0.00001) return "Off";
    return c.unit || "";
  }

  function renderSlider(wrap, c) {
    var row = document.createElement("div");
    row.className = "drag-row";
    var el = document.createElement("div");
    el.className = "drag-field springy-drag";
    el.setAttribute("role", "slider");
    el.setAttribute("tabindex", "0");
    el.setAttribute("aria-label", c.name);
    el.innerHTML = '<span class="drag-fill"></span><span class="drag-label"></span><span class="drag-value"></span>';
    row.appendChild(el);
    wrap.appendChild(row);

    var labelEl = el.querySelector(".drag-label");
    var valueEl = el.querySelector(".drag-value");
    var fillEl = el.querySelector(".drag-fill");
    labelEl.textContent = c.name;

    var state = { value: roundTo(values[c.key], c.decimals), dragging: false, editing: false };

    function setValue(v) {
      var next = clamp(toNum(v, state.value), c.min, c.max);
      next = roundTo(next, c.decimals);
      state.value = next;
      values[c.key] = next;
      update();
    }

    function update() {
      var pct = clamp((state.value - c.min) / (c.max - c.min), 0, 1) * 100;
      fillEl.style.width = pct + "%";
      valueEl.innerHTML = "";
      var numEl = document.createElement("span");
      numEl.className = "drag-number";
      numEl.textContent = formatValue(state.value, c.decimals);
      valueEl.appendChild(numEl);
      var unit = unitFor(c, state.value);
      if (unit) {
        var unitEl = document.createElement("span");
        unitEl.className = "drag-unit";
        unitEl.textContent = unit;
        valueEl.appendChild(unitEl);
      }
      el.setAttribute("aria-valuemin", String(c.min));
      el.setAttribute("aria-valuemax", String(c.max));
      el.setAttribute("aria-valuenow", String(state.value));
      el.setAttribute("aria-valuetext", formatValue(state.value, c.decimals) + (unit ? " " + unit : ""));
    }

    function valueFromX(clientX) {
      var rect = el.getBoundingClientRect();
      var t = clamp((clientX - rect.left) / Math.max(1, rect.width), 0, 1);
      return c.min + t * (c.max - c.min);
    }

    function endDrag() {
      if (!state.dragging) return;
      state.dragging = false;
      el.classList.remove("dragging");
      document.removeEventListener("mousemove", onMove, true);
      document.removeEventListener("mouseup", onUp, true);
      window.removeEventListener("blur", endDrag);
    }

    function onMove(e) {
      if (!state.dragging) return;
      e.preventDefault();
      setValue(valueFromX(e.clientX));
    }

    function onUp(e) {
      if (e && e.button !== 0) return;
      endDrag();
    }

    function enterEdit() {
      if (state.editing || applying) return;
      state.editing = true;
      el.classList.add("editing");
      var input = document.createElement("input");
      input.type = "text";
      input.inputMode = "decimal";
      input.className = "drag-input";
      input.setAttribute("aria-label", c.name);
      input.value = formatValue(state.value, c.decimals);
      el.appendChild(input);
      valueEl.style.visibility = "hidden";
      input.focus();
      input.select();
      function finish(applyValue) {
        if (!state.editing) return;
        state.editing = false;
        el.classList.remove("editing");
        var text = input.value;
        if (input.parentNode) input.parentNode.removeChild(input);
        valueEl.style.visibility = "";
        if (applyValue) {
          var parsed = parseFloat(String(text).replace(/,/g, ".").replace(/[^0-9\.\-]/g, ""));
          if (isFinite(parsed)) setValue(parsed);
          else update();
        } else {
          update();
        }
        try { el.focus(); } catch (e) {}
      }
      input.addEventListener("keydown", function (e) {
        if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); finish(true); }
        else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); finish(false); }
      });
      input.addEventListener("blur", function () { finish(true); });
      input.addEventListener("mousedown", function (e) { e.stopPropagation(); });
    }

    el.addEventListener("mousedown", function (e) {
      if (e.button !== 0 || state.editing || applying) return;
      e.preventDefault();
      state.dragging = true;
      el.classList.add("dragging");
      document.addEventListener("mousemove", onMove, true);
      document.addEventListener("mouseup", onUp, true);
      window.addEventListener("blur", endDrag);
      setValue(valueFromX(e.clientX));
    });
    el.addEventListener("contextmenu", function (e) {
      e.preventDefault();
      enterEdit();
    });
    el.addEventListener("dblclick", function (e) {
      if (e.target && e.target.closest && e.target.closest(".drag-value")) {
        e.preventDefault();
        enterEdit();
      }
    });
    el.addEventListener("keydown", function (e) {
      if (state.editing) return;
      var delta = 0;
      if (e.key === "ArrowRight" || e.key === "ArrowUp") delta = c.step;
      else if (e.key === "ArrowLeft" || e.key === "ArrowDown") delta = -c.step;
      else if (e.key === "PageUp") delta = c.step * 10;
      else if (e.key === "PageDown") delta = -c.step * 10;
      else if (e.key === "Home") { e.preventDefault(); setValue(c.min); return; }
      else if (e.key === "End") { e.preventDefault(); setValue(c.max); return; }
      if (!delta) return;
      e.preventDefault();
      if (e.shiftKey) delta *= 10;
      setValue(state.value + delta);
    });

    dragControls.push({ endDrag: endDrag });
    update();
  }

  function renderPopup(wrap, c) {
    var group = document.createElement("div");
    group.className = "springy-choice";
    var labelId = "springyLabel_" + c.key;
    var label = document.createElement("div");
    label.className = "springy-choice-label";
    label.id = labelId;
    label.textContent = c.name;
    var segments = document.createElement("div");
    segments.className = "springy-segments";
    segments.setAttribute("role", "radiogroup");
    segments.setAttribute("aria-labelledby", labelId);
    c.options.forEach(function (name, i) {
      var value = String(i + 1);
      var seg = document.createElement("label");
      seg.className = "springy-segment";
      var input = document.createElement("input");
      input.type = "radio";
      input.name = "springyField_" + c.key;
      input.value = value;
      input.checked = String(values[c.key]) === value;
      input.addEventListener("change", function () {
        if (input.checked) values[c.key] = parseInt(value, 10) || c["default"];
      });
      var text = document.createElement("span");
      text.textContent = name;
      seg.appendChild(input);
      seg.appendChild(text);
      segments.appendChild(seg);
    });
    group.appendChild(label);
    group.appendChild(segments);
    wrap.appendChild(group);
  }

  function renderCheckbox(wrap, c) {
    var label = document.createElement("label");
    label.className = "springy-switch";
    var text = document.createElement("span");
    text.className = "springy-switch-label";
    text.textContent = c.name;
    var input = document.createElement("input");
    input.type = "checkbox";
    input.checked = !!values[c.key];
    input.setAttribute("role", "switch");
    input.setAttribute("aria-label", c.name);
    input.addEventListener("change", function () { values[c.key] = !!input.checked; });
    var track = document.createElement("span");
    track.className = "springy-switch-track";
    track.setAttribute("aria-hidden", "true");
    label.appendChild(text);
    label.appendChild(input);
    label.appendChild(track);
    wrap.appendChild(label);
  }

  function snapshotValues() {
    var out = {};
    Object.keys(values).forEach(function (key) { out[key] = values[key]; });
    return out;
  }

  function setApplying(on, busyLabel) {
    applying = !!on;
    ["springyApplyBtn", "springyCancelBtn", "springyCloseBtn", "springyRemoveBtn",
     "springyOverrideOkBtn", "springyOverrideCancelBtn", "springyOverrideCloseBtn"].forEach(function (id) {
      var el = $(id);
      if (el) el.disabled = applying;
    });
    $("springyApplyBtn").textContent = applying ? (busyLabel || "APPLYING\u2026") : "APPLY";
    var fields = $("springyFields");
    if (fields) {
      fields.classList.toggle("is-busy", applying);
      fields.setAttribute("aria-busy", applying ? "true" : "false");
      Array.prototype.forEach.call(fields.querySelectorAll("select, input"), function (el) {
        el.disabled = applying;
      });
      if (applying) dragControls.forEach(function (c) { if (c.endDrag) c.endDrag(); });
    }
  }

  function clearDrags() {
    dragControls.forEach(function (c) { if (c.endDrag) c.endDrag(); });
    dragControls = [];
  }

  function restoreFocus() {
    var target = lastFocus;
    lastFocus = null;
    if (target && target.focus && document.body.contains(target)) {
      try { target.focus(); } catch (e) {}
    }
  }

  function closeAll() {
    clearDrags();
    $("springyOverlay").hidden = true;
    $("springyOverrideOverlay").hidden = true;
    activeTool = null;
    values = {};
    $("springyFields").innerHTML = "";
    var removeBtn = $("springyRemoveBtn");
    if (removeBtn) removeBtn.hidden = true;
    setApplying(false);
    restoreFocus();
  }

  function cancelModal() {
    if (applying) return;
    if ($("springyOverlay").hidden) return;
    closeAll();
  }

  function showOverride(existing) {
    var msg = $("springyOverrideMsg");
    if (existing && existing.kind === "springy") {
      msg.textContent = "This property already has a Springy control. Overriding replaces its controls and expression with the new Springy setup.";
    } else {
      msg.textContent = "This property already has an expression. Overriding replaces the expression without deleting unrelated effects on the layer.";
    }
    $("springyOverlay").hidden = true;
    $("springyOverrideOverlay").hidden = false;
    setTimeout(function () {
      if ($("springyOverrideOverlay").hidden || applying) return;
      try { $("springyOverrideCancelBtn").focus(); } catch (e) {}
    }, 0);
  }

  function cancelOverride() {
    if (applying) return;
    if ($("springyOverrideOverlay").hidden) return;
    $("springyOverrideOverlay").hidden = true;
    if (!activeTool) { closeAll(); return; }
    $("springyOverlay").hidden = false;
    setTimeout(function () {
      if ($("springyOverlay").hidden || applying) return;
      try { $("springyApplyBtn").focus(); } catch (e) {}
    }, 0);
  }

  function applyCurrent(override) {
    if (applying || !activeTool) return;
    var tool = activeTool;
    var schema = TOOLS[tool];
    var payload = { tool: tool, values: snapshotValues() };
    if (override) payload.override = true;
    try {
      var ext = bridge().getExtensionPath ? bridge().getExtensionPath() : "";
      if (ext) payload.extensionPath = String(ext);
    } catch (extErr) {}
    setApplying(true);
    bridge().callHost("springyApply", payload).then(function (res) {
      if (!res) {
        setApplying(false);
        closeAll();
        handleFailure(null, schema.title);
        return;
      }
      if (res.ok === false) {
        setApplying(false);
        closeAll();
        handleFailure(res, schema.title);
        return;
      }
      if (res.needsOverride) {
        setApplying(false);
        showOverride(res.existing);
        return;
      }
      closeAll();
    }).catch(function (err) {
      setApplying(false);
      closeAll();
      showMessage(schema.title, err && err.message ? err.message : String(err));
    });
  }

  /* Remove the Springy control on the property shown in the open modal. */
  function removeCurrent() {
    if (applying || !activeTool) return;
    var tool = activeTool;
    setApplying(true, "REMOVING\u2026");
    bridge().callHost("springyRemove", { tool: tool }).then(function (res) {
      if (!res) {
        setApplying(false);
        closeAll();
        handleFailure(null, "Remove Springy");
        return;
      }
      if (res.ok === false) {
        setApplying(false);
        closeAll();
        handleFailure(res, "Remove Springy");
        return;
      }
      closeAll();
      var b = bridge();
      if (b && b.toast) b.toast(res.summary || "Springy removed");
    }).catch(function (err) {
      setApplying(false);
      closeAll();
      showMessage("Remove Springy", err && err.message ? err.message : String(err));
    });
  }

  /* Alt+click on any Springy tile removes the Springy control from the
     selected property, whichever Springy tool applied it. */
  function removeFromTile(tool) {
    if (inspecting || applying || removing || activeTool || !bridge()) return;
    removing = true;
    Array.prototype.forEach.call(document.querySelectorAll(".suite-tile[data-springy]"), function (tile) {
      tile.classList.add("is-busy");
      tile.setAttribute("aria-busy", "true");
    });
    bridge().callHost("springyRemove", { tool: tool }).then(function (res) {
      removing = false;
      clearTileBusy();
      if (!res) { handleFailure(null, "Remove Springy"); return; }
      if (res.ok === false) { handleFailure(res, "Remove Springy"); return; }
      var b = bridge();
      if (b && b.toast) b.toast(res.summary || "Springy removed");
    }).catch(function (err) {
      removing = false;
      clearTileBusy();
      showMessage("Remove Springy", err && err.message ? err.message : String(err));
    });
  }

  function init() {
    var applyBtn = $("springyApplyBtn");
    if (!applyBtn) return;
    applyBtn.addEventListener("click", function () { applyCurrent(false); });
    $("springyCancelBtn").addEventListener("click", cancelModal);
    $("springyCloseBtn").addEventListener("click", cancelModal);
    var removeBtn = $("springyRemoveBtn");
    if (removeBtn) removeBtn.addEventListener("click", removeCurrent);
    $("springyOverrideOkBtn").addEventListener("click", function () { applyCurrent(true); });
    $("springyOverrideCancelBtn").addEventListener("click", cancelOverride);
    $("springyOverrideCloseBtn").addEventListener("click", cancelOverride);

    document.addEventListener("click", function (e) {
      var target = e.target;
      var tile = target && target.closest ? target.closest(".suite-tile[data-springy]") : null;
      if (!tile) return;
      if (tile.classList.contains("planned")) return;
      var tool = tile.getAttribute("data-springy");
      if (!tool || !TOOLS[tool]) return;
      if (e.altKey) { removeFromTile(tool); return; }
      openTool(tool, tile);
    });
  }

  init();

  window.CF_SPRINGY = {
    open: openTool,
    cancelModal: cancelModal,
    cancelOverride: cancelOverride
  };
})();
