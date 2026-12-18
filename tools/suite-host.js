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
