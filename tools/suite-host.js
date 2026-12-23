/* ============================================================================
   CONTROL FREAKY - SUITE (Utility / Animate) host actions
   Runs the approved control-freaky suite scripts inside the panel host.
   CF_SUITE_DATA is injected by tools/build-host.js before this block.
   ========================================================================== */

    function cfSuiteFail(message, title, details) {
        cfAlert(message, title || TOOL, details || "");
        return { ok: false, error: "", alerts: CF_ALERTS };
    }

    function cfSuiteErrorDetails(err) {
        if (!err) return "";
        var text = String(err);
        try {
            if (err.line) text += "\nLine " + err.line;
            if (err.fileName) text += "\nFile " + err.fileName;
        } catch (e) {}
        return text;
    }

    function cfSuiteEvalScript(code, title) {
        var clean = String(code || "")
            .replace(/^[ \t]*#target[^\r\n]*/gm, "")
            .replace(/^[ \t]*#targetengine[^\r\n]*/gm, "");
        var thisObj = null;
        var collected = [];
        var alert = function (msg) { collected.push(String(msg == null ? "" : msg)); };
        var thrown = null;
        try {
            eval(clean);
        } catch (err) {
            thrown = err;
        }
        /* Many older tools report failure with alert() instead of throwing.
           Treat only human-readable failures as errors; success dialogs stay
           silent. This is the one place we normalise that behaviour. */
        var failureRe = /error|fail|could not|couldn't|cannot|can't|unable|please|select|no |nothing|must|required|missing|invalid|open |first|empty|skipped|warning|not |requires|save the current|enter an export|choose an existing|oops|access to write|stopped because|rolled back|try again|make sure|is locked|launch the easecopy|easecopy panel/i;
        var hadError = !!thrown;
        var i;
        for (i = 0; i < collected.length; i++) {
            if (thrown || failureRe.test(collected[i])) {
                cfAlert(collected[i], title);
                hadError = true;
            }
        }
        if (thrown) {
            var raw = String(thrown);
            var msg = thrown && thrown.message ? String(thrown.message) : raw;
            msg = msg.replace(/^Error:\s*/i, "").replace(/^Error\s+/i, "");
            if (!msg) msg = (title || "The tool") + " could not finish.";
            cfAlert(msg, title, cfSuiteErrorDetails(thrown));
            return false;
        }
        return !hadError;
    }

    function cfSuiteRun(p) {
        var id = p && p.id;
        var base = CF_SUITE_DATA[id];
        if (!base) return { ok: false, error: "Unknown Control Freaky suite action: " + id };
        var entry = base;
        var title = base.title || id;
        var mod = p && p.modifier;
        if (mod && entry.modifiers && entry.modifiers[mod]) entry = entry.modifiers[mod];
        if (entry.kind === "menu") {
            try {
                app.executeCommand(Number(entry.commandId));
                return { summary: "" };
            } catch (menuErr) {
                return cfSuiteFail(title + " could not run.", title, cfSuiteErrorDetails(menuErr));
            }
        }
        if (entry.kind === "script") {
            cfSuiteEvalScript(entry.code, title);
            return CF_ALERTS.length ? { ok: false, error: "", alerts: CF_ALERTS } : { summary: "" };
        }
        return cfSuiteFail(title + " is not available in this build.", title, "");
    }

    /* 2D transform math read directly from transform properties. This does not
       depend on sourcePointToComp updating after an anchor/parent change within
       the same script run, which is what caused the visual jump. */
    function cfReadScalar(prop, time) {
        if (!prop) return 0;
        try {
            if (prop.valueAtTime) {
                var v = prop.valueAtTime(time, false);
                if (typeof v === "number") return v;
            }
        } catch (e1) {}
        try {
            var v2 = prop.value;
            if (typeof v2 === "number") return v2;
        } catch (e2) {}
        return 0;
    }

    function cfRead2D(prop, time) {
        if (!prop) return [0, 0];
        try {
            if (prop.dimensionsSeparated) {
                var kids = [];
                for (var k = 1; k <= prop.numProperties && kids.length < 2; k++) {
                    var kp = prop.property(k);
                    if (kp && typeof kp.numKeys === "number") kids.push(cfReadScalar(kp, time));
                }
                if (kids.length >= 2) return [kids[0], kids[1]];
            }
        } catch (sepErr) {}
        var value = null;
        try { if (prop.valueAtTime) value = prop.valueAtTime(time, false); } catch (e1) { value = null; }
        if (value === null) { try { value = prop.value; } catch (e2) { value = null; } }
        if (value && typeof value !== "string" && typeof value.length === "number") return [Number(value[0]) || 0, Number(value[1]) || 0];
        if (typeof value === "number") return [value, 0];
        var values = [];
        try {
            for (var i = 1; i <= prop.numProperties && values.length < 2; i++) {
                var child = prop.property(i);
                if (!child || typeof child.numKeys !== "number") continue;
                values.push(cfReadScalar(child, time));
            }
        } catch (e3) {}
        if (values.length >= 2) return [values[0], values[1]];
        return [0, 0];
    }

    function cfLayerLinearData(layer, time) {
        var tr = layer.property("ADBE Transform Group");
        if (!tr) return null;
        var anchor = cfRead2D(tr.property("ADBE Anchor Point"), time);
        var position = cfRead2D(tr.property("ADBE Position"), time);
        var scale = cfRead2D(tr.property("ADBE Scale"), time);
        var rotation = cfReadScalar(tr.property("ADBE Rotate Z"), time) * Math.PI / 180;
        return { anchor: anchor, position: position, sx: scale[0] / 100, sy: scale[1] / 100, rotation: rotation };
    }

    function cfLayerToParentPoint(layer, point, time) {
        var data = cfLayerLinearData(layer, time);
        if (!data) return [point[0], point[1]];
        var x = (point[0] - data.anchor[0]) * data.sx;
        var y = (point[1] - data.anchor[1]) * data.sy;
        var cos = Math.cos(data.rotation), sin = Math.sin(data.rotation);
        return [data.position[0] + x * cos - y * sin, data.position[1] + x * sin + y * cos];
    }

    function cfLayerToCompPoint(layer, point, time) {
        var chain = [], walk = layer;
        while (walk) { chain.unshift(walk); walk = walk.parent; }
        var current = [Number(point[0]) || 0, Number(point[1]) || 0];
        for (var i = chain.length - 1; i >= 0; i--) current = cfLayerToParentPoint(chain[i], current, time);
        return current;
    }

    function cfCompToParentPoint(layer, point, time) {
        var chain = [], walk = layer.parent;
        while (walk) { chain.unshift(walk); walk = walk.parent; }
        var current = [Number(point[0]) || 0, Number(point[1]) || 0];
        for (var i = 0; i < chain.length; i++) {
            var data = cfLayerLinearData(chain[i], time);
            if (!data) continue;
            var sx = data.sx || 0.000001, sy = data.sy || 0.000001;
            var dx = current[0] - data.position[0], dy = current[1] - data.position[1];
            var cos = Math.cos(data.rotation), sin = Math.sin(data.rotation);
            var rx = dx * cos + dy * sin;
            var ry = -dx * sin + dy * cos;
            current = [data.anchor[0] + rx / sx, data.anchor[1] + ry / sy];
        }
        return current;
    }

    function cfLayerChainIs2D(layer) {
        var walk = layer;
        while (walk) {
            try { if (walk.threeDLayer) return false; } catch (e) {}
            walk = walk.parent;
        }
        return true;
    }

    function cfSuiteSetPosition(layer, values, time) {
        var tr = layer.property("ADBE Transform Group");
        if (!tr) return false;
        var posProp = tr.property("ADBE Position");
        if (!posProp) return false;
        try {
            if (posProp.dimensionsSeparated) {
                var xProp = tr.property("ADBE Position_0");
                var yProp = tr.property("ADBE Position_1");
                if (xProp && yProp) {
                    cfSuiteSetProp(xProp, values[0], time);
                    cfSuiteSetProp(yProp, values[1], time);
                    return true;
                }
            }
        } catch (sepErr) {}
        var oldP = posProp.value;
        var next = (oldP && oldP.length) ? oldP.slice(0) : [values[0], values[1]];
        next[0] = values[0];
        next[1] = values[1];
        cfSuiteSetProp(posProp, next, time);
        return true;
    }

    function cfSuiteCompPoint(layer, pt, time) {
        try {
            if (layer.sourcePointToComp) return layer.sourcePointToComp(pt, time);
        } catch (spErr) {}
        try {
            var tr = layer.property("ADBE Transform Group");
            var pos = tr.property("ADBE Position");
            if (pos) return pos.value;
        } catch (posErr) {}
        return [pt[0], pt[1]];
    }

    /* Position is stored in parent space. Convert a composition-space delta
       into that parent's local X/Y basis (same approach as the alignment
       tools); unparented layers use the delta directly. */
    function cfSuiteCompDeltaToParentDelta(layer, dx, dy) {
        if (!layer.parent) return [dx, dy];
        var parent = layer.parent;
        try {
            if (typeof parent.sourcePointToComp !== "function") return [dx, dy];
            var origin = parent.sourcePointToComp([0, 0]);
            var xPoint = parent.sourcePointToComp([1, 0]);
            var yPoint = parent.sourcePointToComp([0, 1]);
            var xx = xPoint[0] - origin[0];
            var xy = xPoint[1] - origin[1];
            var yx = yPoint[0] - origin[0];
            var yy = yPoint[1] - origin[1];
            var det = xx * yy - yx * xy;
            if (Math.abs(det) < 0.000000001) return [dx, dy];
            return [
                (dx * yy - yx * dy) / det,
                (xx * dy - dx * xy) / det
            ];
        } catch (basisErr) {
            return [dx, dy];
        }
    }

    function cfSuiteSetProp(prop, value, time) {
        if (!prop) return;
        try {
            if (prop.numKeys > 0) prop.setValueAtTime(time, value);
            else prop.setValue(value);
        } catch (setErr) {
            try { prop.setValue(value); } catch (setErr2) {}
        }
    }

    /* Move a layer visually by a composition-space delta. Position lives in
       parent space, so convert through the parent's local basis first. */
    function cfSuiteMoveInComp(layer, dx, dy, time) {
        if (!layer || (Math.abs(dx) < 0.00001 && Math.abs(dy) < 0.00001)) return true;
        var tr = layer.property("ADBE Transform Group");
        if (!tr) return false;
        var delta = cfSuiteCompDeltaToParentDelta(layer, dx, dy);
        if (!delta) return false;
        var posProp = tr.property("ADBE Position");
        if (!posProp) return false;
        if (posProp.dimensionsSeparated) {
            var xProp = tr.property("ADBE Position_0");
            var yProp = tr.property("ADBE Position_1");
            if (!xProp || !yProp) return false;
            cfSuiteSetProp(xProp, xProp.value + delta[0], time);
            cfSuiteSetProp(yProp, yProp.value + delta[1], time);
        } else {
            var oldP = posProp.value;
            if (!oldP || oldP.length < 2) return false;
            var next = oldP.slice(0);
            next[0] = oldP[0] + delta[0];
            next[1] = oldP[1] + delta[1];
            cfSuiteSetProp(posProp, next, time);
        }
        return true;
    }

    function cfAnchorPoint(p) {
        var comp = activeComp();
        if (!comp) return cfSuiteFail("Open or select a composition first.", "Anchor Point");
        var sel = comp.selectedLayers;
        if (!sel || !sel.length) return cfSuiteFail("Select at least one layer first.", "Anchor Point");
        var idx = parseInt(p && p.index, 10);
        if (!(idx >= 0 && idx <= 8)) idx = 4;
        var col = idx % 3, row = Math.floor(idx / 3);
        var time = comp.time, count = 0, i;
        app.beginUndoGroup("Control Freaky - Anchor Point");
        try {
            for (i = 0; i < sel.length; i++) {
                var layer = sel[i];
                if (layer.locked) continue;
                var rect;
                try { rect = layer.sourceRectAtTime(time, false); } catch (rectErr) { rect = null; }
                if (!rect || (!rect.width && !rect.height)) continue;
                var x = col === 0 ? rect.left : (col === 1 ? rect.left + rect.width / 2 : rect.left + rect.width);
                var y = row === 0 ? rect.top : (row === 1 ? rect.top + rect.height / 2 : rect.top + rect.height);
                var tr = layer.property("ADBE Transform Group");
                if (!tr) continue;
                var anchorProp = tr.property("ADBE Anchor Point");
                var posProp = tr.property("ADBE Position");
                if (!anchorProp || !posProp) continue;
                var oldA = anchorProp.value;
                var newA = oldA.length > 2 ? [x, y, oldA[2]] : [x, y];
                if (cfLayerChainIs2D(layer)) {
                    /* Map the new anchor coordinate through the old transform,
                       then put the layer position there in parent space. The
                       whole visual transform stays identical. */
                    var compTarget = cfLayerToCompPoint(layer, [newA[0], newA[1]], time);
                    var parentTarget = layer.parent ? cfCompToParentPoint(layer, compTarget, time) : compTarget;
                    cfSuiteSetProp(anchorProp, newA, time);
                    cfSuiteSetPosition(layer, parentTarget, time);
                } else {
                    /* 3D fallback: probe and correct; 3D projection needs a
                       separate movement model from the 2D anchor shortcut. */
                    var probe = oldA.length > 2 ? [0, 0, 0] : [0, 0];
                    var refBefore = cfSuiteCompPoint(layer, probe, time);
                    cfSuiteSetProp(anchorProp, newA, time);
                    var refAfter = cfSuiteCompPoint(layer, probe, time);
                    if (refBefore && refAfter && refBefore.length >= 2 && refAfter.length >= 2) {
                        cfSuiteMoveInComp(layer, refBefore[0] - refAfter[0], refBefore[1] - refAfter[1], time);
                    }
                }
                count++;
            }
        } catch (anchorErr) {
            try { app.endUndoGroup(); } catch (endErr) {}
            return cfSuiteFail("Could not set the anchor point on the selected layers.", "Anchor Point", cfSuiteErrorDetails(anchorErr));
        }
        app.endUndoGroup();
        if (!count) return cfSuiteFail("Select an unlocked layer with visible content to set its anchor point.", "Anchor Point");
        return { summary: "Anchor point set on " + count + " layer" + (count === 1 ? "" : "s") };
    }

    function cfLayerInList(candidate, list) {
        if (!candidate || !list) return false;
        for (var i = 0; i < list.length; i++) if (list[i] === candidate) return true;
        return false;
    }

    function cfNewNull(p) {
        var comp = activeComp();
        if (!comp) return cfSuiteFail("Open or select a composition first.", "New Null");
        var sel = comp.selectedLayers;
        var time = comp.time;
        var selected = [];
        if (sel && sel.length) {
            for (var s = 0; s < sel.length; s++) if (!sel[s].locked) selected.push(sel[s]);
            if (!selected.length) return cfSuiteFail("The selected layer(s) are locked. Unlock a layer or deselect them first.", "New Null");
        }
        app.beginUndoGroup("Control Freaky - New Null");
        try {
            var posX = comp.width / 2, posY = comp.height / 2, posZ = 0;
            var any3D = false, zTotal = 0, zCount = 0;
            for (var a = 0; a < selected.length; a++) {
                if (selected[a].threeDLayer) any3D = true;
            }
            if (selected.length) {
                var sx = 0, sy = 0, n = 0;
                for (var i = 0; i < selected.length; i++) {
                    var layer = selected[i];
                    var tr = layer.property("ADBE Transform Group");
                    if (!tr) continue;
                    var anchorProp = tr.property("ADBE Anchor Point");
                    if (!anchorProp) continue;
                    var av = anchorProp.value;
                    var cp = cfLayerChainIs2D(layer)
                        ? cfLayerToCompPoint(layer, [av[0], av[1]], time)
                        : cfSuiteCompPoint(layer, av, time);
                    if (!cp || cp.length < 2) continue;
                    sx += cp[0]; sy += cp[1]; n++;
                    if (cp.length > 2) { zTotal += cp[2]; zCount++; }
                }
                if (!n) { app.endUndoGroup(); return cfSuiteFail("Select an unlocked layer with a position to parent to the null.", "New Null"); }
                posX = sx / n; posY = sy / n;
                if (zCount) posZ = zTotal / zCount;
            }

            /* Inherit the selected layers' shared parent: P -> Null -> layer.
               Mixed-parent selections fall back to the first parent found; AE's
               parent setter counterbalances transforms so visuals stay fixed
               regardless of which parent the null inherits. */
            var targetParent = null;
            var haveParent = false, sameParent = true;
            for (var tp = 0; tp < selected.length; tp++) {
                var lp = selected[tp].parent || null;
                if (!haveParent) { targetParent = lp; haveParent = true; }
                else if (lp !== targetParent) sameParent = false;
            }
            if (!sameParent) {
                targetParent = null;
                for (var tp2 = 0; tp2 < selected.length; tp2++) {
                    if (selected[tp2].parent) { targetParent = selected[tp2].parent; break; }
                }
            }
            while (targetParent && cfLayerInList(targetParent, selected)) targetParent = targetParent.parent || null;
            for (var tp3 = targetParent; tp3; tp3 = tp3.parent) {
                try { if (tp3.threeDLayer) any3D = true; } catch (threeDCheckErr) {}
            }

            var nullLayer = null;
            try { nullLayer = comp.layers.addNull(comp.duration); } catch (nullDurErr) { nullLayer = comp.layers.addNull(); }
            nullLayer.name = "Null " + nullLayer.index;
            try { nullLayer.label = 9; } catch (labelErr) {}
            if (any3D) { try { nullLayer.threeDLayer = true; } catch (threeDErr) {} }
            var nullTr = nullLayer.property("ADBE Transform Group");
            if (nullTr) {
                var nullPosProp = nullTr.property("ADBE Position");
                if (nullPosProp) nullPosProp.setValue(any3D ? [posX, posY, posZ] : [posX, posY]);
            }

            /* AE's parent attribute calculates transform offsets to counteract
               jumps. Use it for the null and for each child; do not add manual
               position compensation on top of AE's offset calculation. */
            if (targetParent) {
                try { nullLayer.parent = targetParent; } catch (nullParentErr) {}
            }
            var parented = 0;
            for (var j = 0; j < selected.length; j++) {
                try {
                    selected[j].parent = nullLayer;
                    parented++;
                } catch (parentErr) {}
            }
            try {
                for (var k = 0; k < comp.numLayers; k++) comp.layer(k + 1).selected = false;
                nullLayer.selected = true;
            } catch (selErr) {}
            app.endUndoGroup();
            if (parented) return { summary: "Null created and parented to " + parented + " layer" + (parented === 1 ? "" : "s") };
            return { summary: "Null created at comp center" };
        } catch (nullErr) {
            try { app.endUndoGroup(); } catch (endErr) {}
            return cfSuiteFail("Could not create a null layer.", "New Null", cfSuiteErrorDetails(nullErr));
        }
    }

    function cfButthead(p) {
        var comp = activeComp();
        if (!comp) return cfSuiteFail("Open or select a composition first.", "Butthead");
        var sel = comp.selectedLayers;
        if (!sel || !sel.length) return cfSuiteFail("Select at least one shape layer.", "Butthead");
        var style = p && p.style;
        var shift = !!(p && p.shift);
        var capMap = { butt: 1, round: 2, projecting: 3 };
        var joinMap = { round: 2, miter: 1, bevel: 3 };
        var capVal = capMap[style], joinVal = joinMap[style];
        if (!capVal && !joinVal) return cfSuiteFail("Unknown stroke style.", "Butthead");
        var changed = 0;
        function applyStrokes(group) {
            var i, j;
            for (i = group.numProperties; i >= 1; i--) {
                var prop = group.property(i);
                if (!prop) continue;
                var mn = prop.matchName;
                if (mn === "ADBE Vector Graphic - Stroke") {
                    for (j = prop.numProperties; j >= 1; j--) {
                        var child = prop.property(j);
                        if (!child) continue;
                        try {
                            if (!shift && child.matchName === "ADBE Vector Stroke Line Cap" && capVal) {
                                if (child.value !== capVal) { child.setValue(capVal); changed++; }
                            } else if (shift && child.matchName === "ADBE Vector Stroke Line Join" && joinVal) {
                                if (child.value !== joinVal) { child.setValue(joinVal); changed++; }
                            }
                        } catch (setErr) {}
                    }
                } else {
                    try { if (prop.numProperties && prop.numProperties > 0) applyStrokes(prop); } catch (walkErr) {}
                }
            }
        }
        app.beginUndoGroup("Control Freaky - Butthead");
        var layers = 0, k;
        try {
            for (k = 0; k < sel.length; k++) {
                var layer = sel[k];
                if (layer.locked) continue;
                var root;
                try { root = layer.property("ADBE Root Vectors Group"); } catch (rootErr) { root = null; }
                if (!root) continue;
                var before = changed;
                applyStrokes(root);
                if (changed > before) layers++;
            }
        } catch (btErr) {
            try { app.endUndoGroup(); } catch (endErr2) {}
            return cfSuiteFail("Could not update the stroke cap or join.", "Butthead", cfSuiteErrorDetails(btErr));
        }
        app.endUndoGroup();
        if (!changed) return { summary: shift ? "No stroke joins changed" : "No stroke caps changed" };
        var what = shift ? (style === "butt" ? "Miter joins" : (style === "round" ? "Round joins" : "Bevel joins"))
            : (style === "round" ? "Round caps" : (style === "butt" ? "Butt caps" : "Projecting caps"));
        return { summary: what + " set on " + layers + " layer" + (layers === 1 ? "" : "s") };
    }

    /* ============================================================================
       KEYMASTER tools
       To Playhead / Clone / Nudge Keys: move, clone or shift selected keyframes.
       Stretch Keys: live anchored-at-start stretch preview slider.
       ========================================================================== */

    var CF_KM_PREVIEW = null;

    function cfKmSortNumbers(list) {
        var i, j, tmp;
        for (i = 0; i < list.length; i++) {
            for (j = i + 1; j < list.length; j++) {
                if (list[j] < list[i]) {
                    tmp = list[i]; list[i] = list[j]; list[j] = tmp;
                }
            }
        }
        return list;
    }

    function cfKmIsKeyedProperty(prop) {
        try {
            if (!prop) return false;
            if (prop.propertyType !== PropertyType.PROPERTY) return false;
            if (typeof prop.numKeys !== "number" || prop.numKeys < 1) return false;
            return true;
        } catch (e) {
            return false;
        }
    }

    function cfKmSelectedIndices(prop) {
        var out = [], seen = {}, i, idx, sel = null, n = 0;
        try { sel = prop.selectedKeys; } catch (e1) { sel = null; }
        if (sel && sel.length) {
            for (i = 0; i < sel.length; i++) {
                idx = parseInt(sel[i], 10);
                if (!isNaN(idx) && idx >= 1 && idx <= prop.numKeys && !seen[idx]) {
                    seen[idx] = true;
                    out.push(idx);
                }
            }
        }
        if (!out.length) {
            try {
                n = prop.numKeys;
                for (i = 1; i <= n; i++) {
                    var isSel = false;
                    try { isSel = prop.keySelected(i) === true; } catch (e2) { isSel = false; }
                    if (isSel) out.push(i);
                }
            } catch (e3) {}
        }
        return cfKmSortNumbers(out);
    }

    function cfKmScanGroup(group, out, depth) {
        if (!group || depth > 14) return;
        var count = 0, i;
        try { count = group.numProperties || 0; } catch (e0) { count = 0; }
        for (i = 1; i <= count; i++) {
            var item = null;
            try { item = group.property(i); } catch (e1) { item = null; }
            if (!item) continue;
            try {
                if (item.propertyType === PropertyType.PROPERTY) {
                    if (cfKmIsKeyedProperty(item)) {
                        var idx = cfKmSelectedIndices(item);
                        if (idx.length) out.push({ prop: item, indices: idx });
                    }
                } else {
                    cfKmScanGroup(item, out, depth + 1);
                }
            } catch (e2) {}
        }
    }

    function cfKmContainsProp(list, prop) {
        var i;
        for (i = 0; i < list.length; i++) {
            if (list[i].prop === prop) return true;
        }
        return false;
    }

    function cfKmCollectSelected(comp) {
        var out = [], i;
        try {
            var layers = comp.selectedLayers;
            for (i = 0; i < layers.length; i++) {
                cfKmScanGroup(layers[i], out, 0);
            }
        } catch (eLayers) {}
        try {
            var props = comp.selectedProperties;
            for (i = 0; i < props.length; i++) {
                var prop = props[i];
                if (!cfKmIsKeyedProperty(prop)) continue;
                if (cfKmContainsProp(out, prop)) continue;
                var idx = cfKmSelectedIndices(prop);
                if (idx.length) out.push({ prop: prop, indices: idx });
            }
        } catch (eProps) {}
        return out;
    }

    function cfKmCaptureLayerSelection(comp) {
        var out = [], i;
        try {
            var layers = comp.selectedLayers;
            for (i = 0; i < layers.length; i++) out.push(layers[i]);
        } catch (e) {}
        return out;
    }

    function cfKmCaptureKey(prop, index) {
        var key = {
            oldTime: 0,
            value: null,
            inInterp: null,
            outInterp: null,
            hasInterp: false,
            inEase: null,
            outEase: null,
            hasEase: false,
            tempCont: false,
            hasTempCont: false,
            tempAuto: false,
            hasTempAuto: false,
            spatial: false,
            inTan: null,
            outTan: null,
            spCont: false,
            hasSpCont: false,
            spAuto: false,
            hasSpAuto: false,
            roving: false,
            label: -1
        };
        try { key.oldTime = prop.keyTime(index); } catch (eT) {}
        try { key.value = prop.keyValue(index); } catch (eV) {}
        try {
            key.inInterp = prop.keyInInterpolationType(index);
            key.outInterp = prop.keyOutInterpolationType(index);
            key.hasInterp = true;
        } catch (eI) {}
        try {
            key.inEase = prop.keyInTemporalEase(index);
            key.outEase = prop.keyOutTemporalEase(index);
            key.hasEase = true;
        } catch (eE) {}
        try {
            key.tempCont = prop.keyTemporalContinuous(index);
            key.hasTempCont = true;
        } catch (eC) {}
        try {
            key.tempAuto = prop.keyTemporalAutoBezier(index);
            key.hasTempAuto = true;
        } catch (eA) {}
        try {
            key.spatial = (prop.propertyValueType === PropertyValueType.TwoD_SPATIAL || prop.propertyValueType === PropertyValueType.ThreeD_SPATIAL);
        } catch (eS) {}
        if (key.spatial) {
            try { key.inTan = prop.keyInSpatialTangent(index); } catch (eT1) {}
            try { key.outTan = prop.keyOutSpatialTangent(index); } catch (eT2) {}
            try { key.spCont = prop.keySpatialContinuous(index); key.hasSpCont = true; } catch (eS1) {}
            try { key.spAuto = prop.keySpatialAutoBezier(index); key.hasSpAuto = true; } catch (eS2) {}
            try { key.roving = prop.keyRoving(index) === true; } catch (eR) {}
        }
        try {
            if (typeof prop.keyLabel === "function") {
                var lbl = prop.keyLabel(index);
                if (typeof lbl === "number" && lbl >= 0) key.label = lbl;
            }
        } catch (eL) {}
        return key;
    }

    function cfKmCloneKey(key, newTime) {
        return {
            oldTime: key.oldTime,
            newTime: newTime,
            value: key.value,
            inInterp: key.inInterp,
            outInterp: key.outInterp,
            hasInterp: key.hasInterp,
            inEase: key.inEase,
            outEase: key.outEase,
            hasEase: key.hasEase,
            tempCont: key.tempCont,
            hasTempCont: key.hasTempCont,
            tempAuto: key.tempAuto,
            hasTempAuto: key.hasTempAuto,
            spatial: key.spatial,
            inTan: key.inTan,
            outTan: key.outTan,
            spCont: key.spCont,
            hasSpCont: key.hasSpCont,
            spAuto: key.spAuto,
            hasSpAuto: key.hasSpAuto,
            roving: key.roving,
            label: key.label
        };
    }

    function cfKmRemoveKeys(prop, indices) {
        var i;
        for (i = indices.length - 1; i >= 0; i--) {
            prop.removeKey(indices[i]);
        }
    }

    function cfKmInsertKey(prop, key, newTime) {
        var idx = prop.addKey(newTime);
        try { prop.setValueAtKey(idx, key.value); } catch (eV) {}
        try {
            if (key.hasInterp && key.inInterp !== null && key.outInterp !== null) {
                prop.setInterpolationTypeAtKey(idx, key.inInterp, key.outInterp);
            }
        } catch (eI) {}
        try {
            if (key.hasEase && key.inEase && key.outEase) {
                prop.setTemporalEaseAtKey(idx, key.inEase, key.outEase);
            }
        } catch (eE) {}
        try {
            if (key.hasTempCont) prop.setTemporalContinuousAtKey(idx, key.tempCont);
        } catch (eC) {}
        try {
            if (key.hasTempAuto) prop.setTemporalAutoBezierAtKey(idx, key.tempAuto);
        } catch (eA) {}
        if (key.spatial) {
            try {
                if (key.inTan && key.outTan) prop.setSpatialTangentsAtKey(idx, key.inTan, key.outTan);
            } catch (eT) {}
            try {
                if (key.hasSpCont) prop.setSpatialContinuousAtKey(idx, key.spCont);
            } catch (eS) {}
            try {
                if (key.hasSpAuto) prop.setSpatialAutoBezierAtKey(idx, key.spAuto);
            } catch (eSA) {}
        }
        try {
            if (key.label >= 0 && typeof prop.setLabelAtKey === "function") prop.setLabelAtKey(idx, key.label);
        } catch (eL) {}
        try { prop.setSelectedAtKey(idx, true); } catch (eSel) {}
        return idx;
    }

    function cfKmRestoreRoving(prop, keys) {
        var i;
        for (i = 0; i < keys.length; i++) {
            if (!keys[i].spatial || !keys[i].roving) continue;
            try {
                var t = keys[i].newTime !== undefined ? keys[i].newTime : keys[i].oldTime;
                var idx = prop.nearestKeyIndex(t);
                try { prop.setRovingAtKey(idx, true); } catch (rErr) {}
            } catch (eR) {}
        }
    }

    function cfKmSelectedRange(ops) {
        var minT = Infinity, maxT = -Infinity, i, k;
        for (i = 0; i < ops.length; i++) {
            var op = ops[i];
            for (k = 0; k < op.indices.length; k++) {
                try {
                    var t = op.prop.keyTime(op.indices[k]);
                    if (t < minT) minT = t;
                    if (t > maxT) maxT = t;
                } catch (eT) {}
            }
        }
        if (minT === Infinity) return null;
        return { min: minT, max: maxT };
    }

    function cfKmBuildShiftSnaps(ops, delta) {
        var snaps = [], i, k;
        for (i = 0; i < ops.length; i++) {
            var op = ops[i];
            var snap = { prop: op.prop, indices: op.indices.slice(0), keys: [] };
            for (k = 0; k < op.indices.length; k++) {
                var key = cfKmCaptureKey(op.prop, op.indices[k]);
                key.newTime = key.oldTime + delta;
                snap.keys.push(key);
            }
            snaps.push(snap);
        }
        return snaps;
    }

    function cfKmBuildStretchSnaps(ops, anchorTime, factor) {
        var snaps = [], i, k;
        for (i = 0; i < ops.length; i++) {
            var op = ops[i];
            var snap = { prop: op.prop, indices: op.indices.slice(0), keys: [] };
            for (k = 0; k < op.indices.length; k++) {
                var key = cfKmCaptureKey(op.prop, op.indices[k]);
                key.newTime = anchorTime + (key.oldTime - anchorTime) * factor;
                snap.keys.push(key);
            }
            snaps.push(snap);
        }
        return snaps;
    }

    function cfKmBuildStretchSnapsFromOriginals(origSnaps, anchorTime, factor) {
        var snaps = [], i, k;
        for (i = 0; i < origSnaps.length; i++) {
            var orig = origSnaps[i];
            var snap = { prop: orig.prop, indices: orig.indices.slice(0), keys: [] };
            for (k = 0; k < orig.keys.length; k++) {
                var key = cfKmCloneKey(orig.keys[k], anchorTime + (orig.keys[k].oldTime - anchorTime) * factor);
                snap.keys.push(key);
            }
            snaps.push(snap);
        }
        return snaps;
    }

    function cfKmCheckSnaps(snaps, removeSelected, frameDuration, what) {
        var eps = frameDuration * 0.01;
        var i, j, k, t, list;
        for (i = 0; i < snaps.length; i++) {
            var snap = snaps[i];
            var prop = snap.prop;
            var removeMap = {};
            if (removeSelected) {
                for (k = 0; k < snap.indices.length; k++) removeMap[snap.indices[k]] = true;
            }
            list = [];
            for (k = 0; k < snap.keys.length; k++) {
                t = snap.keys[k].newTime;
                if (t < -eps) return "That would place keyframes before time 0.";
                if (t < 0) { t = 0; snap.keys[k].newTime = 0; }
                list.push(t);
            }
            for (k = 0; k < list.length; k++) {
                for (j = k + 1; j < list.length; j++) {
                    if (Math.abs(list[k] - list[j]) < eps) {
                        return "Two selected keyframes would land on the same time.";
                    }
                }
            }
            var num = 0;
            try { num = prop.numKeys; } catch (eN) { num = 0; }
            for (j = 1; j <= num; j++) {
                if (removeSelected && removeMap[j]) continue;
                var et = prop.keyTime(j);
                for (k = 0; k < list.length; k++) {
                    if (Math.abs(et - list[k]) < eps) {
                        return what + " would overlap an existing keyframe. Move the playhead to an empty time and try again.";
                    }
                }
            }
        }
        return "";
    }

    function cfKmPreserveSelection(layerRefs, snaps) {
        var i, k, eps = 0.0001;
        for (i = 0; i < layerRefs.length; i++) {
            try { layerRefs[i].selected = true; } catch (eL) {}
        }
        for (i = 0; i < snaps.length; i++) {
            var snap = snaps[i];
            for (k = 0; k < snap.keys.length; k++) {
                var key = snap.keys[k];
                var t = key.newTime !== undefined ? key.newTime : key.oldTime;
                try {
                    var idx = snap.prop.nearestKeyIndex(t);
                    if (idx >= 1 && Math.abs(snap.prop.keyTime(idx) - t) < eps) {
                        snap.prop.setSelectedAtKey(idx, true);
                    }
                } catch (eK) {}
            }
        }
    }

    function cfKmRemoveKeyAtTime(prop, time, frameDuration) {
        var eps = frameDuration * 0.01, idx = -1;
        try { idx = prop.nearestKeyIndex(time); } catch (eN) { idx = -1; }
        if (idx >= 1) {
            try {
                if (Math.abs(prop.keyTime(idx) - time) < eps) {
                    prop.removeKey(idx);
                    return true;
                }
            } catch (eR) {}
        }
        try {
            for (var i = prop.numKeys; i >= 1; i--) {
                if (Math.abs(prop.keyTime(i) - time) < eps) {
                    prop.removeKey(i);
                    return true;
                }
            }
        } catch (eF) {}
        return false;
    }

    function cfKmApplyMoveSnaps(comp, snaps, label, layerRefs) {
        var undoOpen = false, i, k;
        var fd = (comp && comp.frameDuration) || (1 / 30);
        try {
            app.beginUndoGroup(label);
            undoOpen = true;
            for (i = 0; i < snaps.length; i++) {
                var snap = snaps[i];
                for (k = 0; k < snap.keys.length; k++) {
                    cfKmRemoveKeyAtTime(snap.prop, snap.keys[k].oldTime, fd);
                }
                for (k = 0; k < snap.keys.length; k++) {
                    cfKmInsertKey(snap.prop, snap.keys[k], snap.keys[k].newTime);
                }
                cfKmRestoreRoving(snap.prop, snap.keys);
            }
        } finally {
            if (undoOpen) {
                try { app.endUndoGroup(); } catch (eEnd) {}
            }
        }
        cfKmPreserveSelection(layerRefs, snaps);
    }

    function cfKmApplyCloneSnaps(comp, snaps, layerRefs) {
        var undoOpen = false, i, k;
        try {
            app.beginUndoGroup("Clone Keys at Playhead");
            undoOpen = true;
            for (i = 0; i < snaps.length; i++) {
                var snap = snaps[i];
                var prop = snap.prop;
                for (k = 0; k < snap.keys.length; k++) {
                    cfKmInsertKey(prop, snap.keys[k], snap.keys[k].newTime);
                }
                cfKmRestoreRoving(prop, snap.keys);
                for (k = 0; k < snap.keys.length; k++) {
                    try {
                        var oi = prop.nearestKeyIndex(snap.keys[k].oldTime);
                        if (oi >= 1 && Math.abs(prop.keyTime(oi) - snap.keys[k].oldTime) < 0.0001) {
                            prop.setSelectedAtKey(oi, false);
                        }
                    } catch (eO) {}
                }
            }
        } finally {
            if (undoOpen) {
                try { app.endUndoGroup(); } catch (eEnd2) {}
            }
        }
        cfKmPreserveSelection(layerRefs, snaps);
    }

    /* ---- Live stretch preview session ---- */

    function cfKmRemoveKeysAtTimes(prop, times, frameDuration) {
        var eps = frameDuration * 0.01, i, j;
        var num = 0;
        try { num = prop.numKeys; } catch (eN) { num = 0; }
        for (i = num; i >= 1; i--) {
            var t = prop.keyTime(i), hit = false;
            for (j = 0; j < times.length; j++) {
                if (Math.abs(t - times[j]) < eps) { hit = true; break; }
            }
            if (hit) {
                try { prop.removeKey(i); } catch (eR) {}
            }
        }
    }

    function cfKmSessionRestoreOriginalRaw(session) {
        if (!session) return;
        if (!session.applied) {
            session.percent = 100;
            return;
        }
        var i, k, times;
        if (session.currentSnaps) {
            for (i = 0; i < session.currentSnaps.length; i++) {
                var cur = session.currentSnaps[i];
                times = [];
                for (k = 0; k < cur.keys.length; k++) times.push(cur.keys[k].newTime);
                cfKmRemoveKeysAtTimes(cur.prop, times, session.frameDuration);
            }
        }
        for (i = 0; i < session.snaps.length; i++) {
            var snap = session.snaps[i];
            for (k = 0; k < snap.keys.length; k++) {
                cfKmInsertKey(snap.prop, snap.keys[k], snap.keys[k].oldTime);
            }
            cfKmRestoreRoving(snap.prop, snap.keys);
        }
        session.applied = false;
        session.currentSnaps = null;
        session.percent = 100;
        cfKmPreserveSelection(session.layers, session.snaps);
    }

    function cfKmSessionClear() {
        CF_KM_PREVIEW = null;
    }

    function cfKmSessionRestoreAndClear(session) {
        if (session) {
            try { cfKmSessionRestoreOriginalRaw(session); } catch (e) {}
        }
        CF_KM_PREVIEW = null;
    }

    function cfKmRescaleSessionSnaps(currentSnaps, anchor, ratio) {
        var out = [], i, k;
        for (i = 0; i < currentSnaps.length; i++) {
            var cur = currentSnaps[i];
            var snap = { prop: cur.prop, indices: cur.indices ? cur.indices.slice(0) : [], keys: [] };
            for (k = 0; k < cur.keys.length; k++) {
                var key = cfKmCloneKey(cur.keys[k], anchor + (cur.keys[k].newTime - anchor) * ratio);
                snap.keys.push(key);
            }
            out.push(snap);
        }
        return out;
    }

    function cfKmCheckIncrementalSnaps(snaps, skipTimesList, frameDuration, what) {
        var eps = frameDuration * 0.01;
        var i, j, k, t, list;
        for (i = 0; i < snaps.length; i++) {
            var snap = snaps[i];
            var prop = snap.prop;
            var skip = (skipTimesList && skipTimesList[i]) ? skipTimesList[i] : [];
            list = [];
            for (k = 0; k < snap.keys.length; k++) {
                t = snap.keys[k].newTime;
                if (t < -eps) return "That would place keyframes before time 0.";
                if (t < 0) { t = 0; snap.keys[k].newTime = 0; }
                list.push(t);
            }
            for (k = 0; k < list.length; k++) {
                for (j = k + 1; j < list.length; j++) {
                    if (Math.abs(list[k] - list[j]) < eps) {
                        return "Two selected keyframes would land on the same time.";
                    }
                }
            }
            var num = 0;
            try { num = prop.numKeys; } catch (eN) { num = 0; }
            for (j = 1; j <= num; j++) {
                var et = prop.keyTime(j), isSkipped = false;
                for (k = 0; k < skip.length; k++) {
                    if (Math.abs(et - skip[k]) < eps) { isSkipped = true; break; }
                }
                if (isSkipped) continue;
                for (k = 0; k < list.length; k++) {
                    if (Math.abs(et - list[k]) < eps) {
                        return what + " would overlap an existing keyframe. Move the playhead to an empty time and try again.";
                    }
                }
            }
        }
        return "";
    }

    /* Apply a stretch percent to the baseline original state. Leaves the
       originals untouched when a collision/negative guard fails. */
    function cfKmSessionTryApplyRaw(session, pct) {
        if (pct === 100) {
            session.percent = 100;
            return "";
        }
        var factor = pct / 100;
        var candidate = cfKmBuildStretchSnapsFromOriginals(session.snaps, session.range.min, factor);
        var collision = cfKmCheckSnaps(candidate, true, session.frameDuration, "Stretch Keys");
        if (collision) return collision;
        var i, k;
        for (i = 0; i < session.snaps.length; i++) {
            var orig = session.snaps[i];
            for (k = 0; k < orig.keys.length; k++) {
                cfKmRemoveKeyAtTime(orig.prop, orig.keys[k].oldTime, session.frameDuration);
            }
            var cand = candidate[i];
            for (k = 0; k < cand.keys.length; k++) {
                cfKmInsertKey(orig.prop, cand.keys[k], cand.keys[k].newTime);
            }
            cfKmRestoreRoving(orig.prop, cand.keys);
        }
        session.applied = true;
        session.currentSnaps = candidate;
        session.percent = pct;
        cfKmPreserveSelection(session.layers, candidate);
        return "";
    }

    function cfKmSessionSetPercent(session, pct) {
        var prev = session.percent;
        if (Math.abs(prev - pct) < 0.0001 && session.applied === (pct !== 100)) return "";
        if (!session.applied) {
            if (pct === 100) { session.percent = 100; return ""; }
            var err0 = cfKmSessionTryApplyRaw(session, pct);
            if (err0) { session.percent = prev; return err0; }
            session.percent = pct;
            return "";
        }
        if (pct === 100) {
            cfKmSessionRestoreOriginalRaw(session);
            session.percent = 100;
            return "";
        }
        // Incremental preview: rescale the currently stretched keys once
        // instead of restoring originals and rebuilding (avoids extra flash).
        var ratio = pct / prev;
        var next = cfKmRescaleSessionSnaps(session.currentSnaps, session.range.min, ratio);
        var skipTimes = [], i, k;
        for (i = 0; i < session.currentSnaps.length; i++) {
            var times = [];
            for (k = 0; k < session.currentSnaps[i].keys.length; k++) {
                times.push(session.currentSnaps[i].keys[k].newTime);
            }
            skipTimes.push(times);
        }
        var collision = cfKmCheckIncrementalSnaps(next, skipTimes, session.frameDuration, "Stretch Keys");
        if (collision) { session.percent = prev; return collision; }
        for (i = 0; i < session.currentSnaps.length; i++) {
            var cur = session.currentSnaps[i];
            cfKmRemoveKeysAtTimes(cur.prop, skipTimes[i], session.frameDuration);
            var nextSnap = next[i];
            for (k = 0; k < nextSnap.keys.length; k++) {
                cfKmInsertKey(cur.prop, nextSnap.keys[k], nextSnap.keys[k].newTime);
            }
            cfKmRestoreRoving(cur.prop, nextSnap.keys);
        }
        session.applied = true;
        session.currentSnaps = next;
        session.percent = pct;
        cfKmPreserveSelection(session.layers, next);
        return "";
    }

    function cfKmNormalizePoints(snaps, range, frameDuration) {
        var times = [], i, k;
        for (i = 0; i < snaps.length; i++) {
            for (k = 0; k < snaps[i].keys.length; k++) times.push(snaps[i].keys[k].oldTime);
        }
        times = cfKmSortNumbers(times);
        var span = range.max - range.min;
        var eps = frameDuration * 0.001;
        var points = [], j, val, dup;
        if (!(span > eps)) return [0];
        for (i = 0; i < times.length; i++) {
            val = (times[i] - range.min) / span;
            if (val < 0) val = 0;
            if (val > 1) val = 1;
            dup = false;
            for (j = 0; j < points.length; j++) {
                if (Math.abs(points[j] - val) < 0.01) { dup = true; break; }
            }
            if (!dup) points.push(val);
        }
        // Guarantee both ends are present.
        if (!points.length || points[0] > 0.01) points.unshift(0);
        else points[0] = 0;
        if (points[points.length - 1] < 0.99) points.push(1);
        else points[points.length - 1] = 1;
        // Keep the visual slider readable: sample down to at most 12 diamonds.
        if (points.length > 12) {
            var sampled = [], max = points.length - 1;
            for (i = 0; i < 12; i++) {
                sampled.push(points[Math.round(i * max / 11)]);
            }
            sampled[0] = 0;
            sampled[sampled.length - 1] = 1;
            points = sampled;
        }
        return points;
    }

    function cfKeymaster(p) {
        var op = p && p.op ? String(p.op) : "";
        if (!op) return cfSuiteFail("Unknown Keymaster action.", "Keymaster");

        if (op === "stretchCancel") {
            if (CF_KM_PREVIEW) cfKmSessionRestoreAndClear(CF_KM_PREVIEW);
            return { summary: "" };
        }

        if (op === "stretchPreview") {
            var sessionP = CF_KM_PREVIEW;
            if (!sessionP) return cfSuiteFail("Stretch session is not active. Open Stretch Keys again.", "Keymaster");
            var pctP = p && p.percent !== undefined ? parseFloat(p.percent) : NaN;
            if (isNaN(pctP) || pctP < 25 || pctP > 400) {
                return { keyStretch: { applied: false, percent: sessionP.percent, message: "Enter a stretch percentage between 25% and 400%." } };
            }
            pctP = Math.round(pctP);
            var errP = "";
            try {
                errP = cfKmSessionSetPercent(sessionP, pctP);
            } catch (previewErr) {
                errP = "Stretch preview failed: " + String(previewErr);
            }
            return { keyStretch: { applied: !errP, percent: errP ? sessionP.percent : pctP, message: errP } };
        }

        if (op === "stretchCommit") {
            var sessionC = CF_KM_PREVIEW;
            if (!sessionC) return cfSuiteFail("Stretch session is not active. Open Stretch Keys again.", "Keymaster");
            var pctC = p && p.percent !== undefined ? parseFloat(p.percent) : 100;
            if (isNaN(pctC) || pctC < 25 || pctC > 400) {
                return cfSuiteFail("Enter a stretch percentage between 25% and 400%.", "Keymaster");
            }
            pctC = Math.round(pctC);
            try {
                // Restore originals outside the undo group, then apply the final
                // stretch once inside one undo group so Undo returns to originals.
                if (sessionC.applied) cfKmSessionRestoreOriginalRaw(sessionC);
                if (pctC === 100) {
                    cfKmSessionClear();
                    return { summary: "" };
                }
                var candidateC = cfKmBuildStretchSnapsFromOriginals(sessionC.snaps, sessionC.range.min, pctC / 100);
                var collisionC = cfKmCheckSnaps(candidateC, true, sessionC.frameDuration, "Stretch Keys");
                if (collisionC) {
                    cfKmSessionClear();
                    return cfSuiteFail(collisionC, "Keymaster");
                }
                cfKmApplyMoveSnaps(sessionC.comp, candidateC, "Stretch Keys", sessionC.layers);
                cfKmSessionClear();
                return { summary: "" };
            } catch (commitErr) {
                cfKmSessionRestoreAndClear(sessionC);
                return cfSuiteFail("Stretch Keys could not finish: " + String(commitErr), "Keymaster", cfSuiteErrorDetails(commitErr));
            }
        }

        var comp = app.project.activeItem;
        if (!(comp && comp instanceof CompItem)) {
            return cfSuiteFail("Open a composition first.", "Keymaster");
        }

        if (op === "stretchBegin") {
            if (CF_KM_PREVIEW) cfKmSessionRestoreAndClear(CF_KM_PREVIEW);
            var opsB = cfKmCollectSelected(comp);
            if (!opsB.length) return cfSuiteFail("Select one or more keyframes first.", "Keymaster");
            var rangeB = cfKmSelectedRange(opsB);
            if (!rangeB) return cfSuiteFail("Select one or more keyframes first.", "Keymaster");
            var fdB = comp.frameDuration || (1 / 30);
            if (!(rangeB.max - rangeB.min > fdB * 0.001)) {
                return cfSuiteFail("Select keyframes at two or more different times to stretch timing.", "Keymaster");
            }
            var snapsB = cfKmBuildShiftSnaps(opsB, 0);
            var layersB = cfKmCaptureLayerSelection(comp);
            CF_KM_PREVIEW = {
                comp: comp,
                snaps: snapsB,
                range: rangeB,
                frameDuration: fdB,
                layers: layersB,
                applied: false,
                percent: 100,
                currentSnaps: null
            };
            var pointsB = cfKmNormalizePoints(snapsB, rangeB, fdB);
            var countB = 0, bi;
            for (bi = 0; bi < snapsB.length; bi++) countB += snapsB[bi].keys.length;
            return {
                keyStretch: {
                    points: pointsB,
                    count: countB,
                    span: rangeB.max - rangeB.min
                }
            };
        }

        if (CF_KM_PREVIEW) cfKmSessionRestoreAndClear(CF_KM_PREVIEW);

        var ops = cfKmCollectSelected(comp);
        if (!ops.length) return cfSuiteFail("Select one or more keyframes first.", "Keymaster");
        var frameDuration = comp.frameDuration || (1 / 30);
        var range = cfKmSelectedRange(ops);
        if (!range) return cfSuiteFail("Select one or more keyframes first.", "Keymaster");
        var layerRefs = cfKmCaptureLayerSelection(comp);
        var snaps = null, collision = "";
        try {
            if (op === "toPlayhead") {
                var delta = comp.time - range.min;
                if (Math.abs(delta) < frameDuration * 0.001) return { summary: "" };
                snaps = cfKmBuildShiftSnaps(ops, delta);
                collision = cfKmCheckSnaps(snaps, true, frameDuration, "To Playhead");
                if (collision) return cfSuiteFail(collision, "Keymaster");
                cfKmApplyMoveSnaps(comp, snaps, "Move Keys to Playhead", layerRefs);
                return { summary: "" };
            }
            if (op === "clone") {
                var deltaClone = comp.time - range.min;
                if (Math.abs(deltaClone) < frameDuration * 0.001) {
                    return cfSuiteFail("The playhead is on the start of the selected keys. Move it to an empty time first.", "Keymaster");
                }
                snaps = cfKmBuildShiftSnaps(ops, deltaClone);
                collision = cfKmCheckSnaps(snaps, false, frameDuration, "Clone");
                if (collision) return cfSuiteFail(collision, "Keymaster");
                cfKmApplyCloneSnaps(comp, snaps, layerRefs);
                return { summary: "" };
            }
            if (op === "nudge") {
                var frames = 1;
                if (p && p.frames !== undefined && p.frames !== null) {
                    frames = parseInt(p.frames, 10);
                    if (isNaN(frames)) frames = 1;
                }
                if (frames === 0) return { summary: "" };
                snaps = cfKmBuildShiftSnaps(ops, frames * frameDuration);
                collision = cfKmCheckSnaps(snaps, true, frameDuration, "Nudge Keys");
                if (collision) return cfSuiteFail(collision, "Keymaster");
                cfKmApplyMoveSnaps(comp, snaps, "Nudge Keys", layerRefs);
                return { summary: "" };
            }
            if (op === "stretch") {
                var pct = p && p.percent !== undefined ? parseFloat(p.percent) : NaN;
                if (isNaN(pct) || pct < 25 || pct > 400) {
                    return cfSuiteFail("Enter a stretch percentage between 25% and 400%.", "Keymaster");
                }
                var factor = pct / 100;
                if (Math.abs(factor - 1) < 0.0001) return { summary: "" };
                snaps = cfKmBuildStretchSnaps(ops, range.min, factor);
                collision = cfKmCheckSnaps(snaps, true, frameDuration, "Stretch Keys");
                if (collision) return cfSuiteFail(collision, "Keymaster");
                cfKmApplyMoveSnaps(comp, snaps, "Stretch Keys", layerRefs);
                return { summary: "" };
            }
            return cfSuiteFail("Unknown Keymaster action.", "Keymaster");
        } catch (err) {
            return cfSuiteFail("Keymaster could not finish: " + String(err), "Keymaster", cfSuiteErrorDetails(err));
        }
    }

    /* ============================================================================
       QUICK RENAMER
       Inspect selected layers (priority) or project items, then apply a list of
       new names produced by the Quick Renamer modal.
       ========================================================================== */
    function cfQuickRenamer(p) {
        var op = p && p.op ? String(p.op) : "inspect";
        var comp = app.project.activeItem;
        var layers = null;
        if (comp && comp instanceof CompItem) {
            try {
                if (comp.selectedLayers && comp.selectedLayers.length) layers = comp.selectedLayers;
            } catch (eLayers) { layers = null; }
        }
        if (op === "inspect") {
            var i;
            if (layers && layers.length) {
                var layerNames = [];
                for (i = 0; i < layers.length; i++) layerNames.push(String(layers[i].name));
                return {
                    quickRenamer: {
                        kind: "layers",
                        count: layers.length,
                        label: layers.length + " selected layer" + (layers.length === 1 ? "" : "s"),
                        names: layerNames
                    }
                };
            }
            var items = [];
            try { items = app.project.selection || []; } catch (eSel) { items = []; }
            if (items && items.length) {
                var itemNames = [];
                for (i = 0; i < items.length; i++) itemNames.push(String(items[i].name));
                return {
                    quickRenamer: {
                        kind: "items",
                        count: items.length,
                        label: items.length + " selected project item" + (items.length === 1 ? "" : "s"),
                        names: itemNames
                    }
                };
            }
            return cfSuiteFail("Select one or more layers or project items to rename.", "Quick Renamer");
        }
        if (op === "apply") {
            var newNames = p && p.names && p.names.length !== undefined ? p.names : null;
            if (!newNames) return cfSuiteFail("No names were provided.", "Quick Renamer");
            var targets = null;
            if (layers && layers.length) {
                targets = layers;
            } else {
                var selItems = [];
                try { selItems = app.project.selection || []; } catch (eSel2) { selItems = []; }
                if (selItems && selItems.length) targets = selItems;
            }
            if (!targets || !targets.length) return cfSuiteFail("Select one or more layers or project items to rename.", "Quick Renamer");
            if (targets.length !== newNames.length) return cfSuiteFail("The selection changed. Reopen Quick Renamer and try again.", "Quick Renamer");
            var clean = [], iName, val;
            for (iName = 0; iName < newNames.length; iName++) {
                val = String(newNames[iName] == null ? "" : newNames[iName]).replace(/^\s+|\s+$/g, "");
                if (!val) return cfSuiteFail("Every new name must contain at least one character.", "Quick Renamer");
                clean.push(val);
            }
            var undoOpen = false;
            app.beginUndoGroup("Quick Renamer");
            undoOpen = true;
            try {
                for (iName = 0; iName < targets.length; iName++) {
                    targets[iName].name = clean[iName];
                }
            } catch (renameErr) {
                if (undoOpen) { try { app.endUndoGroup(); } catch (eEnd) {} undoOpen = false; }
                return cfSuiteFail("Quick Renamer could not finish: " + String(renameErr), "Quick Renamer", cfSuiteErrorDetails(renameErr));
            }
            if (undoOpen) { try { app.endUndoGroup(); } catch (eEnd2) {} }
            return { summary: "" };
        }
        return cfSuiteFail("Unknown Quick Renamer action.", "Quick Renamer");
    }

    /* ============================================================================
       SEQUENCE LAYERS
       Staggers selected layers in time: rank in the chosen order shifts a layer
       later by floor(rank / step) * offset frames. Uses layer.startTime so
       keyframes, expressions and durations move with the layer; repeat Apply
       adds another cascade step (cumulative). One balanced undo group.
       ========================================================================== */
    function cfSeqSortByIndex(list) {
        var out = [], i, j, key;
        for (i = 0; i < list.length; i++) out.push(list[i]);
        for (i = 1; i < out.length; i++) {
            key = out[i];
            j = i - 1;
            while (j >= 0 && Number(out[j].index) > Number(key.index)) {
                out[j + 1] = out[j];
                j--;
            }
            out[j + 1] = key;
        }
        return out;
    }

    function cfSeqRandomRanks(n) {
        var ranks = [], i, j, tmp;
        for (i = 0; i < n; i++) ranks.push(i);
        for (i = n - 1; i > 0; i--) {
            j = Math.floor(Math.random() * (i + 1));
            tmp = ranks[i]; ranks[i] = ranks[j]; ranks[j] = tmp;
        }
        return ranks;
    }

    function cfSeqValidRanks(ranks, n) {
        if (!ranks || ranks.length !== n) return false;
        var seen = {}, i, v;
        for (i = 0; i < n; i++) {
            v = Number(ranks[i]);
            if (isNaN(v) || v !== Math.floor(v) || v < 0 || v >= n) return false;
            if (seen[v]) return false;
            seen[v] = true;
        }
        return true;
    }

    function cfSequenceLayers(p) {
        var op = p && p.op ? String(p.op) : "inspect";
        var comp = app.project ? app.project.activeItem : null;
        if (!(comp instanceof CompItem)) return cfSuiteFail("Open a composition first.", "Sequence Layers");
        var selected = [];
        try {
            if (comp.selectedLayers && comp.selectedLayers.length) {
                var si;
                for (si = 0; si < comp.selectedLayers.length; si++) selected.push(comp.selectedLayers[si]);
            }
        } catch (eSel) {}
        if (op === "inspect") {
            if (selected.length < 2) return cfSuiteFail("Select two or more layers to sequence.", "Sequence Layers");
            return {
                sequenceLayers: {
                    count: selected.length,
                    label: selected.length + " selected layer" + (selected.length === 1 ? "" : "s")
                }
            };
        }
        if (op === "apply") {
            var n = selected.length;
            if (n < 2) return cfSuiteFail("Select two or more layers to sequence.", "Sequence Layers");
            if (p.count !== undefined && p.count !== null && Number(p.count) !== n) {
                return cfSuiteFail("The selection changed. Reopen Sequence Layers and try again.", "Sequence Layers");
            }
            var offset = parseInt(p.offset, 10);
            var step = parseInt(p.step, 10);
            if (isNaN(offset) || offset < 1 || offset > 120) return cfSuiteFail("Offset must be between 1 and 120 frames.", "Sequence Layers");
            if (isNaN(step) || step < 1 || step > 10) return cfSuiteFail("Step must be between 1 and 10 layers.", "Sequence Layers");
            var order = String(p.order || "down");
            if (order !== "down" && order !== "up" && order !== "random") return cfSuiteFail("Unknown sequence order.", "Sequence Layers");
            var frameRate = Number(comp.frameRate);
            if (!isFinite(frameRate) || frameRate <= 0) return cfSuiteFail("The active composition has no usable frame rate.", "Sequence Layers");
            var topDown = cfSeqSortByIndex(selected);
            var ranks = [], i, rank;
            for (i = 0; i < n; i++) ranks.push(0);
            if (order === "up") {
                for (i = 0; i < n; i++) ranks[i] = n - 1 - i;
            } else if (order === "random") {
                if (cfSeqValidRanks(p.ranks, n)) {
                    for (i = 0; i < n; i++) ranks[i] = Number(p.ranks[i]);
                } else {
                    ranks = cfSeqRandomRanks(n);
                }
            } else {
                for (i = 0; i < n; i++) ranks[i] = i;
            }
            var frameDur = 1 / frameRate;
            var undoOpen = false;
            app.beginUndoGroup("Sequence Layers");
            undoOpen = true;
            try {
                for (i = 0; i < n; i++) {
                    rank = ranks[i];
                    var shiftFrames = Math.floor(rank / step) * offset;
                    if (shiftFrames > 0) {
                        var st = Number(topDown[i].startTime);
                        if (isNaN(st)) st = 0;
                        topDown[i].startTime = st + shiftFrames * frameDur;
                    }
                }
                for (i = 0; i < n; i++) {
                    try { topDown[i].selected = true; } catch (eReselect) {}
                }
            } catch (seqErr) {
                if (undoOpen) { try { app.endUndoGroup(); } catch (eEnd) {} undoOpen = false; }
                return cfSuiteFail("Sequence Layers could not finish: " + String(seqErr), "Sequence Layers", cfSuiteErrorDetails(seqErr));
            }
            if (undoOpen) { try { app.endUndoGroup(); } catch (eEnd2) {} }
            return { summary: "Sequenced " + n + " layers (" + offset + "f offset, step " + step + ")" };
        }
        return cfSuiteFail("Unknown Sequence Layers action.", "Sequence Layers");
    }
