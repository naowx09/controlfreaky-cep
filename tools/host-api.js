/* ============================================================================
   CONTROL FREAKY - CEP HOST API
   This block replaces the original ScriptUI buildUI() layer. Every animation
   operation below calls the original ExtendScript functions unchanged.
   ========================================================================== */

    var CF_STATE = { preset: "circle", color: DEFAULT_COLOR.slice(0), mode: MODE_STROKE };
    var CF_ALERTS = [];
    var currentPreset = "circle"; /* used by applyAppearanceToSelected */

    function cfAlert(message, title, details) {
        CF_ALERTS.push({ message: String(message == null ? "" : message), title: String(title || TOOL), details: details ? String(details) : "" });
    }

    function cfJson(value) { return JSON.stringify(value); }

    function cfBegin() { CF_ALERTS = []; }

    function cfParse(value) {
        if (!value) return {};
        try { return JSON.parse(String(value)); } catch (e) { return {}; }
    }

    function cfNum(value, fallback) {
        var n = parseFloat(value);
        return isFinite(n) ? n : fallback;
    }

    function cfState(raw) {
        /* p.state arrives as a real object from cfParse(payload). Accept a
           string too so the same helper works for direct calls and tests. */
        var s = (raw && typeof raw === "object") ? raw : cfParse(raw);
        if (s.color && s.color.length >= 3) {
            CF_STATE.color = [cfNum(s.color[0], DEFAULT_COLOR[0]), cfNum(s.color[1], DEFAULT_COLOR[1]), cfNum(s.color[2], DEFAULT_COLOR[2])];
        }
        if (s.mode === MODE_FILL || s.mode === MODE_STROKE) CF_STATE.mode = s.mode;
        if (s.preset && presets()[s.preset]) CF_STATE.preset = s.preset;
        return s;
    }

    function cfKeyState() {
        var k, available = false, shift = false, alt = false, ctrl = false;
        try {
            k = ScriptUI.environment.keyboardState;
            if (k) {
                available = true;
                shift = k.shiftKey === true;
                alt = k.altKey === true;
                ctrl = (k.ctrlKey === true || k.metaKey === true);
            }
        } catch (e) {}
        return { available: available, shift: shift, alt: alt, ctrl: ctrl };
    }

    function cfOptionsFrom(s) {
        var width = Math.max(0.0001, cfNum(s.width, 30));
        var height = Math.max(0.0001, cfNum(s.height, 30));
        var stroke = Math.max(0, cfNum(s.stroke, 3));
        var opacity = Math.max(1, Math.min(100, cfNum(s.opacity, 75)));
        var radius = Math.max(0, cfNum(s.radius, 14));
        var ox = cfNum(s.offsetX, 0), oy = cfNum(s.offsetY, 0);
        var rot = cfNum(s.visualRotation, 0), vs = Math.max(0.0001, cfNum(s.visualScale, 100));
        return {
            size: width, width: width, height: height,
            radius: Math.min(radius, Math.min(width, height) / 2),
            stroke: stroke, opacity: opacity,
            nameStyle: "CTRL_, name",
            namingName: trimText(s.namingName) || "name",
            sideMode: s.sideMode || "Auto",
            limbMode: s.limbMode || "Auto",
            color: CF_STATE.color, mode: CF_STATE.mode, scaleStroke: false,
            offset: [ox, oy], visualRotation: rot, visualScale: vs
        };
    }

    function cfSelectionSummary() {
        try {
            var comp = activeComp();
            if (!comp) return "No composition selected.";
            var sel = comp.selectedLayers;
            if (!sel || !sel.length) return comp.name + " - no layers selected";
            if (sel.length === 1) return comp.name + " - " + sel[0].name;
            return comp.name + " - " + sel.length + " layers selected";
        } catch (e) { return ""; }
    }

    function cfSelectedIKFKBlendState() {
        var comp = activeComp(), sel, chosen, ctrlLine, chainId, data, resolvedPair, endCtrl, blendProp, v;
        try {
            if (!comp) return null;
            sel = comp.selectedLayers; if (!sel || !sel.length) return null;
            chosen = sel[0];
            ctrlLine = commentLine(chosen, IK_CTRL_MARKER); if (!ctrlLine) return null;
            chainId = decodeURIComponent(ctrlLine.substring(IK_CTRL_MARKER.length)); if (!chainId) return null;
            data = parseAttachmentChainData(chosen);
            if (!data) {
                var i, candidate;
                for (i = 1; i <= comp.numLayers; i++) {
                    candidate = comp.layer(i);
                    if (commentLine(candidate, IK_CTRL_MARKER) === IK_CTRL_MARKER + encodeURIComponent(chainId)) {
                        data = parseAttachmentChainData(candidate); if (data) break;
                    }
                }
            }
            if (!data) return null;
            resolvedPair = resolveIKFKControllerPair(comp, chosen, data, chainId); if (!resolvedPair) return null;
            endCtrl = resolvedPair.end;
            blendProp = ikfkPseudoProperty(endCtrl, IKFK_BLEND_EFFECT); if (!blendProp) return null;
            try { v = Number(blendProp.valueAtTime(comp.time, false)); } catch (readTimeErr) { v = Number(blendProp.value); }
            if (!isFinite(v)) return null;
            if (v <= 0.001) return "ik";
            if (v >= 99.999) return "fk";
            return "mixed";
        } catch (modeStateErr) { return null; }
    }

    function cfBootstrap() {
        var settingsCurrent = loadSetting("settingsVersion", "") === SETTINGS_VERSION;
        var preset = loadSetting("preset", "circle");
        if (preset === "camera") preset = "roundedRect";
        if (!presets()[preset]) preset = "circle";
        var savedSize = settingsCurrent ? loadSetting("size", DEFAULT_SIZE) : DEFAULT_SIZE;
        var hasDims = settingsCurrent && loadSetting("width", "") !== "" && loadSetting("height", "") !== "";
        var width = hasDims ? loadSetting("width", savedSize) : savedSize;
        var height = hasDims ? loadSetting("height", savedSize) : savedSize;
        if (!hasDims && settingsCurrent && preset === "roundedRect") {
            width = "100";
            height = "60";
        }
        var linkedSetting = settingsCurrent ? loadSetting("dimensionsLinked", "") : "";
        var linked = linkedSetting === "" ? (parseFloat(width) === parseFloat(height)) : (linkedSetting === "1" || linkedSetting === "true");
        var state = {
            preset: preset,
            color: colorFromSetting(loadSetting("color", ""), DEFAULT_COLOR.slice(0)),
            mode: loadMode(),
            size: width,
            width: width,
            height: height,
            stroke: settingsCurrent ? loadSetting("stroke", DEFAULT_STROKE) : DEFAULT_STROKE,
            opacity: settingsCurrent ? loadSetting("opacity", DEFAULT_OPACITY) : DEFAULT_OPACITY,
            radius: "14",
            namingName: loadSetting("namingName", "name"),
            sideMode: loadSetting("sideMode", "Auto"),
            limbMode: loadSetting("limbMode", "Auto"),
            recentColors: loadSetting("recentColors", ""),
            presetDims: loadSetting("presetDims", ""),
            theme: loadSetting("theme", "Graphite"),
            uiScale: loadSetting("uiScale", "100"),
            uiScaleAuto: loadSetting("uiScaleAuto", "1"),
            uiManualScale: loadSetting("uiManualScale", ""),
            uiColumns: loadSetting("uiColumns", "2"),
            uiCompact: loadSetting("uiCompact", "0"),
            uiFooterHidden: loadSetting("uiFooterHidden", "0"),
            uiColumnMode: loadSetting("uiColumnMode", "balanced"),
            uiColumnLayout: loadSetting("uiColumnLayout", "auto"),
            dimensionsLinked: linked,
            offsetX: "0", offsetY: "0", visualRotation: "0", visualScale: "100"
        };
        saveSetting("settingsVersion", SETTINGS_VERSION);
        CF_STATE.preset = state.preset;
        CF_STATE.color = state.color;
        CF_STATE.mode = state.mode;
        return { state: state, version: "1.4.1", selection: cfSelectionSummary() };
    }

    function cfSaveSettings(p) {
        var keys = ["preset", "size", "width", "height", "dimensionsLinked", "presetDims", "stroke", "opacity", "namingName", "sideMode", "limbMode", "recentColors", "theme", "uiScale", "uiScaleAuto", "uiManualScale", "uiColumns", "uiCompact", "uiFooterHidden", "uiColumnMode", "uiColumnLayout", "mode", "fill", "color"];
        var i, key, value;
        for (i = 0; i < keys.length; i++) {
            key = keys[i];
            if (p[key] !== undefined && p[key] !== null) saveSetting(key, p[key] === true ? "1" : (p[key] === false ? "0" : p[key]));
        }
        if (p.color && p.color.length >= 3) saveSetting("color", colorToSetting(p.color));
        if (p.mode) saveSetting("fill", p.mode === MODE_FILL ? "1" : "0");
        return { summary: "" };
    }

    function cfPreflightIK(action) {
        var comp = activeComp();
        if (!comp) return { kind: "error", message: "Open or select a composition first." };

        if (action === "duplicate") {
            var sel = comp.selectedLayers;
            if (!sel || sel.length !== 1) return { kind: "error", message: "Select exactly one Control Freaky IK controller, then SHIFT+click CREATE RIG." };
            var info = duplicateLimbSourceInfo(sel[0]);
            if (!info) return { kind: "error", message: "The selected layer is not a compatible metadata-owned Control Freaky IK controller." };
            return { kind: "duplicate", naming: { name: info.base, side: oppositeSide(info.side), limb: info.limb } };
        }

        var input = puppetIKInput(comp);
        if (input) {
            var roles = puppetPinRoles(input.pins);
            var a = input.pins[roles.ends[0]], b = input.pins[roles.ends[1]], mid = input.pins[roles.middle];
            var inferred = createRigNameParts(input.layer.name);
            var inferredLimb = inferred.arm ? "Arm" : (inferred.leg ? "Leg" : (inferred.tail ? "Tail" : "None"));
            return {
                kind: "puppet",
                layer: input.layer.name,
                pins: { start: a.name, middle: mid.name, end: b.name },
                endOptions: [a.name, b.name],
                defaultEndIndex: 1,
                naming: { name: inferred.name || cleanNameToken(input.layer.name) || "limb", side: inferred.side || "None", limb: inferredLimb }
            };
        }

        var selected = comp.selectedLayers;
        if (!selected || selected.length !== 3) {
            return { kind: "error", message: "Select 3 limb layers, 3 Puppet Position Pins, or one Puppet layer containing exactly 3 Position Pins." };
        }
        var namingInfo = inferCreateRigNaming(selected);
        return {
            kind: "layers",
            confident: namingInfo.confident,
            naming: { name: namingInfo.name, side: namingInfo.side, limb: namingInfo.limb },
            layerNames: [selected[0].name, selected[1].name, selected[2].name]
        };
    }

    function cfCreateIK(p, x) {
        var s = cfState(p.state);
        var o = cfOptionsFrom(s);
        var mode = x.mode || "create";
        var summary = null;
        if (mode === "remove") {
            summary = removeSelectedIK();
        } else if (mode === "duplicate") {
            summary = cloneCleanIKArtworkPhase1(CF_STATE.preset, o, x.setup || null);
        } else {
            summary = doCreateIK(CF_STATE.preset, o, x.naming || null, x.setup || null);
        }
        return { summary: summary || "" };
    }

    function cfSwitchSolver(x) {
        var direction = x.direction, matchOnly = x.matchOnly === true, summary = null;
        if (direction === "toIK") {
            if (matchOnly) {
                summary = matchFKToCurrentIK(false);
                if (summary) summary = "Matched FK to IK";
            } else {
                if (cfSelectedIKFKBlendState() === "ik") return { summary: "Already in IK" };
                summary = matchIKToCurrentFK(true);
                if (summary) summary = "Working in IK";
            }
        } else {
            if (matchOnly) {
                summary = matchIKToCurrentFK(false);
                if (summary) summary = "Matched IK to FK";
            } else {
                if (cfSelectedIKFKBlendState() === "fk") return { summary: "Already in FK" };
                summary = matchFKToCurrentIK(true);
                if (summary) summary = "Working in FK";
            }
        }
        return { summary: summary || "" };
    }

    function cfCreateControllers(p, x) {
        var s = cfState(p.state);
        var o = cfOptionsFrom(s);
        return { summary: doCreateControllers(CF_STATE.preset, o, x.perLayer === true, x.noParent === true) || "" };
    }

    function cfParent(x) {
        return { summary: doParentChain(x.mode || "toLast") || "" };
    }

    function cfChainLayers(p) {
        p = p || {};
        var s = (p.state && typeof p.state === "object") ? cfState(p.state) : null;
        var options = {
            confirmed: p.confirmed === true,
            useNulls: p.useNulls !== false,
            expectedMode: p.expectedMode || "",
            pinOrder: p.pinOrder || []
        };
        if (s) {
            options.controllerPreset = CF_STATE.preset;
            options.controllerStyle = cfOptionsFrom(s);
        }
        return doChainLayers(options);
    }

    function cfJointPads(x) {
        return { summary: (x.align === true ? alignFirstAnchorToSecondSelected() : createIKPrepJointPads()) || "" };
    }

    function cfAttachment(x) {
        return { summary: (x.remove === true ? removeOptionalAttachment() : createDirectAttachmentV2()) || "" };
    }

    function cfTag(p, x) {
        var s = cfState(p.state);
        var o = cfOptionsFrom(s);
        var action = x.action || "toggle";
        var summary = null;
        if (action === "untag") summary = tagSelectedAsControllers(CF_STATE.preset, o, true);
        else if (action === "tag") summary = tagSelectedAsControllers(CF_STATE.preset, o, false);
        else summary = toggleControllerVisibility();
        return { summary: summary || "" };
    }

    function cfReplace(p, x) {
        var s = cfState(p.state);
        var o = cfOptionsFrom(s);
        var action = x.action || "appearance";
        var summary = null;
        if (action === "recolor") summary = recolorSelectedControllers(x.color || CF_STATE.color);
        else if (action === "shape") summary = replaceSelectedShapes(CF_STATE.preset, o);
        return { summary: summary || "" };
    }

    function cfExtract(p, x) {
        var s = cfState(p.state);
        var o = cfOptionsFrom(s);
        return { summary: (x.remove === true ? doRemoveExtraction() : doExtractControls(o, true)) || "" };
    }

    function cfMatchSelectedController(fullRecipe) {
        var comp = activeComp(), sel = comp ? comp.selectedLayers : [];
        var layer, meta, paint, mode, visual, w, h, stroke, opacity, radius;
        if (!comp || sel.length !== 1 || !isControlLayer(sel[0])) {
            cfAlert("Select exactly one CONTROL FREAKY controller to match.", TOOL);
            return null;
        }
        layer = sel[0]; meta = controlMeta(layer); paint = controlPaintFromArt(layer);
        mode = meta.mode || controlModeFromArt(layer) || MODE_FILL;
        visual = groupVisualTransform(layer);
        if (fullRecipe) CF_STATE.preset = (meta.preset && presets()[meta.preset]) ? meta.preset : CF_STATE.preset;
        w = isFinite(meta.width) ? meta.width : (isFinite(meta.size) ? meta.size : 30);
        h = isFinite(meta.height) ? meta.height : (isFinite(meta.size) ? meta.size : 30);
        stroke = isFinite(meta.stroke) ? meta.stroke : 3;
        opacity = isFinite(meta.opacity) ? meta.opacity : (paint && isFinite(paint.opacity) ? paint.opacity : 75);
        radius = isFinite(meta.radius) ? meta.radius : 14;
        if (fullRecipe && paint && paint.color) CF_STATE.color = [paint.color[0], paint.color[1], paint.color[2]];
        if (fullRecipe) CF_STATE.mode = (mode === MODE_STROKE) ? MODE_STROKE : MODE_FILL;
        saveSetting("size", w); saveSetting("stroke", stroke); saveSetting("opacity", opacity);
        if (fullRecipe) {
            saveSetting("preset", CF_STATE.preset);
            saveSetting("mode", CF_STATE.mode);
            saveSetting("fill", CF_STATE.mode === MODE_FILL ? "1" : "0");
            saveSetting("color", colorToSetting(CF_STATE.color));
        }
        return {
            width: w, height: h, stroke: stroke, opacity: opacity, radius: radius,
            offsetX: visual.offset[0], offsetY: visual.offset[1],
            visualRotation: visual.rotation, visualScale: visual.scale[0],
            preset: CF_STATE.preset, mode: CF_STATE.mode, color: CF_STATE.color,
            dimensionsLinked: Math.abs(w - h) < 0.01,
            summary: fullRecipe ? "Matched complete controller appearance" : "Matched controller settings"
        };
    }

    function cfAppearanceInfo() {
        var comp = activeComp(), sel = comp ? comp.selectedLayers : [];
        if (!comp) { cfAlert("Open or select a composition first.", TOOL); return {}; }
        if (sel.length !== 1 || !isControlLayer(sel[0])) {
            cfAlert("Select exactly one CONTROL FREAKY controller to edit its appearance.", TOOL);
            return {};
        }
        var layer = sel[0], meta = controlMeta(layer), visual = groupVisualTransform(layer);
        var paint = controlPaintFromArt(layer), mode = meta.mode || controlModeFromArt(layer) || MODE_FILL;
        if (!meta.v2) {
            var posFx = findEffectByName(layer, OFFSET_EFFECT_NAME);
            var rotFx = findEffectByName(layer, VISUAL_ROT_EFFECT_NAME);
            var scFx = findEffectByName(layer, VISUAL_SCALE_EFFECT_NAME), value;
            try {
                if (posFx) { value = posFx.property(1).value; visual.offset = [value[0], value[1]]; }
                if (rotFx) visual.rotation = rotFx.property(1).value;
                if (scFx) { value = scFx.property(1).value; visual.scale = [value[0], value[1]]; }
            } catch (legacyReadErr) {}
        }
        var original = {
            preset: (meta.preset && presets()[meta.preset]) ? meta.preset : (CF_STATE.preset || "circle"),
            width: isFinite(meta.width) ? meta.width : 30,
            height: isFinite(meta.height) ? meta.height : 30,
            radius: isFinite(meta.radius) ? meta.radius : 14,
            stroke: isFinite(meta.stroke) ? meta.stroke : 3,
            opacity: isFinite(meta.opacity) ? meta.opacity : (paint ? paint.opacity : 75),
            color: paint ? paint.color : CF_STATE.color,
            mode: mode,
            offset: [visual.offset[0], visual.offset[1]],
            visualRotation: visual.rotation,
            visualScale: visual.scale[0]
        };
        return { layer: layer.name, original: original };
    }

    function cfApplyAppearance(p) {
        var options = p.options || {};
        if (options.preset && presets()[options.preset]) CF_STATE.preset = options.preset;
        if (options.color && options.color.length >= 3) CF_STATE.color = [options.color[0], options.color[1], options.color[2]];
        if (options.mode === MODE_FILL || options.mode === MODE_STROKE) CF_STATE.mode = options.mode;
        return { summary: applyAppearanceToSelected(options) || "" };
    }

    function cfCommitAppearance(p) {
        /* Commit sequence: restore the original look first, then apply the
           final options. The restore leaves the controller at its pre-edit
           state, so one Ctrl/Cmd+Z after the final apply returns the whole
           controller to how it looked before EDIT APPEARANCE was opened. */
        var options = p.options || {}, original = p.original || null;
        if (original) {
            var restored = applyAppearanceToSelected(original);
            if (restored === null) return { summary: "" };
        }
        if (options.preset && presets()[options.preset]) CF_STATE.preset = options.preset;
        if (options.color && options.color.length >= 3) CF_STATE.color = [options.color[0], options.color[1], options.color[2]];
        if (options.mode === MODE_FILL || options.mode === MODE_STROKE) CF_STATE.mode = options.mode;
        return { summary: applyAppearanceToSelected(options) || "" };
    }

    function CF_api(action, payload, extra) {
        cfBegin();
        var p = cfParse(payload), x = cfParse(extra), data = null;
        try {
            switch (action) {
                case "bootstrap": data = cfBootstrap(); break;
                case "keyState": data = cfKeyState(); break;
                case "saveSettings": data = cfSaveSettings(p); break;
                case "status": data = { selection: cfSelectionSummary() }; break;
                case "createControllers": data = cfCreateControllers(p, x); break;
                case "preflightIK": data = cfPreflightIK(x.action || "create"); break;
                case "createIK": data = cfCreateIK(p, x); break;
                case "switchSolver": data = cfSwitchSolver(x); break;
                case "ikBlend": data = { ikBlend: cfSelectedIKFKBlendState() }; break;
                case "parent": data = cfParent(x); break;
                case "chainLayers": data = cfChainLayers(p); break;
                case "jointPads": data = cfJointPads(x); break;
                case "attachment": data = cfAttachment(x); break;
                case "tag": data = cfTag(p, x); break;
                case "replace": data = cfReplace(p, x); break;
                case "extract": data = cfExtract(p, x); break;
                case "match": data = cfMatchSelectedController(x.fullRecipe === true) || {}; break;
                case "getAppearance": data = cfAppearanceInfo(); break;
                case "applyAppearance": data = cfApplyAppearance(p); break;
                case "commitAppearance": data = cfCommitAppearance(p); break;
                case "suiteRun": data = cfSuiteRun(p); break;
                case "keymaster": data = cfKeymaster(p); break;
                case "quickRenamer": data = cfQuickRenamer(p); break;
                case "compPackager": data = cfCompPackager(p); break;
                case "dispatch": data = cfDispatch(p); break;
                case "trueComp": data = cfTrueComp(p); break;
                case "sequenceLayers": data = cfSequenceLayers(p); break;
                case "trimPaths": data = cfTrimPaths(p); break;
                case "arrow": data = cfArrow(p); break;
                case "anchorPoint": data = cfAnchorPoint(p); break;
                case "butthead": data = cfButthead(p); break;
                case "newNull": data = cfNewNull(p); break;
                case "springyInspect": data = cfSpringyInspect(p); break;
                case "springyApply": data = cfSpringyApply(p); break;
                case "springyRemove": data = cfSpringyRemove(p); break;
                case "curvyApply": data = cfCurvyApply(p); break;
                case "curvyApplyMulti": data = cfCurvyApplyMulti(p); break;
                case "curvyImport": data = cfCurvyImport(p); break;
                case "curvyImportClipboard": data = cfCurvyImportClipboard(p); break;
                default: throw new Error("Unknown CONTROL FREAKY action: " + action);
            }
            if (data.ok === false) {
                if (CF_ALERTS.length) data.alerts = CF_ALERTS;
                return cfJson(data);
            }
            data.ok = true;
            if (action !== "keyState") {
                data.selection = cfSelectionSummary();
                try { data.ikBlend = cfSelectedIKFKBlendState(); } catch (blendErr) {}
            }
            if (CF_ALERTS.length) data.alerts = CF_ALERTS;
            return cfJson(data);
        } catch (err) {
            return cfJson({
                ok: false,
                error: String(err && err.message ? err.message : err),
                details: typeof cfSuiteErrorDetails === "function" ? cfSuiteErrorDetails(err) : "",
                alerts: CF_ALERTS,
                selection: cfSelectionSummary()
            });
        }
    }

    /* CEP evalScript runs in the global scope, so publish the dispatcher. */
    try { $.global.CF_api = CF_api; } catch (cfExposeErr) {}
    try { thisObj.CF_api = CF_api; } catch (cfExposeErr2) {}
