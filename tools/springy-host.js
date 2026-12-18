/* ============================================================================
   CONTROL FREAKY - SPRINGY host actions (Animate page)
   Adds/updates Control Freaky's own Springy pseudo-effect presets and writes
   the expression for the selected property.
   ========================================================================== */

    var CF_SPRINGY = {
        overshoot: {
            label: "Overshoot",
            file: "springy-overshoot.ffx",
            matchName: "Pseudo/CFSpringyOvershoot",
            effectName: "Springy - Overshoot",
            needsKeys: true,
            controls: [
                { key: "bounce", name: "Bounce", type: "slider", min: 0, max: 100, step: 1, def: 50, precision: 0, unit: "%" },
                { key: "settle", name: "Settle", type: "slider", min: 0, max: 100, step: 1, def: 50, precision: 0, unit: "%" },
                { key: "speed", name: "Speed", type: "slider", min: 0.5, max: 8, step: 0.1, def: 2.5, precision: 1, unit: "Hz" }
            ]
        },
        bounce: {
            label: "Bounce",
            file: "springy-bounce.ffx",
            matchName: "Pseudo/CFSpringyBounce",
            effectName: "Springy - Bounce",
            needsKeys: true,
            controls: [
                { key: "height", name: "Height", type: "slider", min: 0, max: 95, step: 1, def: 60, precision: 0, unit: "%" },
                { key: "gravity", name: "Gravity", type: "slider", min: 1, max: 100, step: 1, def: 50, precision: 0, unit: "" }
            ]
        },
        loop: {
            label: "Loop",
            file: "springy-loop.ffx",
            matchName: "Pseudo/CFSpringyLoop",
            effectName: "Springy - Loop",
            needsKeys: true,
            controls: [
                { key: "mode", name: "Mode", type: "popup", options: ["Cycle", "Ping-pong", "Offset", "Continue"], def: 1 },
                { key: "loopIn", name: "Loop In", type: "checkbox", def: false }
            ]
        },
        wiggle: {
            label: "Wiggle",
            file: "springy-wiggle.ffx",
            matchName: "Pseudo/CFSpringyWiggle",
            effectName: "Springy - Wiggle",
            needsKeys: false,
            controls: [
                { key: "amount", name: "Amount", type: "slider", min: 0, max: 500, step: 1, def: 30, precision: 0, unit: "" },
                { key: "speed", name: "Speed", type: "slider", min: 0, max: 20, step: 0.1, def: 2, precision: 1, unit: "/s" },
                { key: "loop", name: "Loop", type: "slider", min: 0, max: 20, step: 0.1, def: 0, precision: 1, unit: "s", zeroOff: true },
                { key: "axis", name: "Axis", type: "popup", options: ["Both", "X", "Y"], def: 1 },
                { key: "jagged", name: "Jagged", type: "checkbox", def: false }
            ]
        },
        squash: {
            label: "Squash",
            file: "springy-squash.ffx",
            matchName: "Pseudo/CFSpringySquash",
            effectName: "Springy - Squash",
            needsKeys: false,
            controls: [
                { key: "strength", name: "Strength", type: "slider", min: 0, max: 100, step: 1, def: 50, precision: 0, unit: "%" },
                { key: "direction", name: "Direction", type: "popup", options: ["Follow", "Vertical"], def: 1 }
            ]
        }
    };

    function cfSpringyTitle(tool) {
        var schema = CF_SPRINGY[tool];
        return schema ? "Springy " + schema.label : "Springy";
    }

    function cfSpringyFail(tool, message, details) {
        cfAlert(message, cfSpringyTitle(tool), details || "");
        return { ok: false, error: "", alerts: CF_ALERTS };
    }

    function cfSpringyClean(tool, values) {
        var schema = CF_SPRINGY[tool];
        var out = {};
        values = values && typeof values === "object" ? values : {};
        for (var i = 0; i < schema.controls.length; i++) {
            var c = schema.controls[i];
            var v = values[c.key];
            if (v === undefined || v === null || v === "") v = c.def;
            if (c.type === "checkbox") {
                out[c.key] = (v === true || v === 1 || v === "1" || v === "true" || v === "on");
            } else if (c.type === "popup") {
                var n = Math.round(Number(v));
                if (!isFinite(n)) n = c.def;
                out[c.key] = Math.max(1, Math.min(c.options.length, n));
            } else {
                var num = Number(v);
                if (!isFinite(num)) num = c.def;
                num = Math.max(c.min, Math.min(c.max, num));
                if (c.step) num = Math.round(num / c.step) * c.step;
                var p = Math.pow(10, c.precision || 0);
                out[c.key] = Math.round(num * p) / p;
            }
        }
        return out;
    }

    function cfSpringyLayerOf(prop) {
        var p = prop;
        try {
            while (p && p.propertyDepth > 0) p = p.parentProperty;
        } catch (e) { return null; }
        return p && p.matchName !== "ADBE Effect Parade" ? p : null;
    }

    function cfSpringyIsControl(prop) {
        var p = prop && prop.parentProperty;
        while (p && p.propertyDepth > 0) {
            try {
                if (p.matchName && String(p.matchName).indexOf("Pseudo/CFSpringy") === 0) return true;
            } catch (e) {}
            p = p.parentProperty;
        }
        return false;
    }

    function cfSpringyPositionMoving(layer) {
        var tg = null;
        try { tg = layer.property("ADBE Transform Group"); } catch (e) { tg = null; }
        if (!tg) return false;
        var pos = null;
        try { pos = tg.property("ADBE Position"); } catch (e2) { pos = null; }
        if (!pos) return false;
        var separated = false;
        try { separated = !!pos.dimensionsSeparated; } catch (e3) {}
        if (!separated) {
            try { if (pos.numKeys > 1) return true; } catch (e4) {}
            try { if (pos.expression && String(pos.expression).length) return true; } catch (e5) {}
            return false;
        }
        var names = ["ADBE Position_0", "ADBE Position_1", "ADBE Position_2"];
        for (var i = 0; i < names.length; i++) {
            var q = null;
            try { q = tg.property(names[i]); } catch (e6) { q = null; }
            if (!q) continue;
            try { if (q.numKeys > 1) return true; } catch (e7) {}
            try { if (q.expression && String(q.expression).length) return true; } catch (e8) {}
        }
        return false;
    }

    function cfSpringyIsNumericProperty(prop) {
        try {
            var vt = prop.propertyValueType;
            if (typeof PropertyValueType !== "undefined") {
                if (vt === PropertyValueType.OneD || vt === PropertyValueType.TwoD || vt === PropertyValueType.ThreeD ||
                    vt === PropertyValueType.TwoD_SPATIAL || vt === PropertyValueType.ThreeD_SPATIAL) return true;
                if (vt === PropertyValueType.COLOR) return false;
            }
        } catch (e) {}
        try {
            var v = prop.value;
            if (typeof v === "number") return true;
            if (v && typeof v.length === "number" && v.length >= 2 && v.length <= 3) {
                for (var i = 0; i < v.length; i++) if (typeof v[i] !== "number" || !isFinite(v[i])) return false;
                return true;
            }
        } catch (e2) {}
        return false;
    }

    function cfSpringySelectedProperty(comp) {
        var props = null;
        try { props = comp.selectedProperties || []; } catch (e) { props = []; }
        var picked = [];
        for (var i = 0; i < props.length; i++) {
            var p = props[i];
            if (!p) continue;
            if (typeof p.numKeys !== "number") continue;
            if (typeof p.canSetExpression === "undefined") continue;
            picked.push(p);
        }
        if (!picked.length) return { error: "Select a property in the Timeline first (for example Position, Scale, Rotation or Opacity)." };
        if (picked.length > 1) return { error: "Select one property at a time for Springy." };
        return { prop: picked[0] };
    }

    function cfSpringyAnalyze(tool) {
        var schema = CF_SPRINGY[tool];
        if (!schema) return { error: "Unknown Springy tool." };
        var comp = activeComp();
        if (!comp) return { error: "Open or select a composition first." };
        var pick = cfSpringySelectedProperty(comp);
        if (pick.error) return { error: pick.error };
        var prop = pick.prop;
        var layer = cfSpringyLayerOf(prop);
        if (!layer) return { error: "Select a property on a layer." };
        if (layer.locked) return { error: "Unlock the layer first." };
        try { if (prop.canSetExpression === false) return { error: "This property can't take an expression." }; } catch (ce) {}
        if (cfSpringyIsControl(prop)) return { error: "That property is a Springy control. Select an animated property instead." };
        if (!cfSpringyIsNumericProperty(prop)) return { error: "Springy works on numeric properties such as Position, Scale, Rotation, Opacity or sliders." };
        if (schema.needsKeys && prop.numKeys < 2) return { error: schema.label + " needs a property with at least two keyframes." };
        if (tool === "squash") {
            if (prop.matchName !== "ADBE Scale") return { error: "Squash works on Scale — select the layer's Scale property." };
            if (!cfSpringyPositionMoving(layer)) return { error: "Squash needs Position animation on this layer." };
        }
        var expr = "";
        try { expr = String(prop.expression || ""); } catch (e) {}
        var existing = { kind: "none", tool: "" };
        if (expr) {
            var m = /^\s*\/\/ CF Springy ([A-Za-z]+)/.exec(expr);
            if (m && CF_SPRINGY[String(m[1]).toLowerCase()]) {
                existing.kind = "springy";
                existing.tool = String(m[1]).toLowerCase();
            } else {
                existing.kind = "expression";
            }
        }
        return { comp: comp, layer: layer, prop: prop, existing: existing, error: null };
    }

    function cfSpringyInspect(p) {
        var tool = p && p.tool;
        var a = cfSpringyAnalyze(tool);
        if (a.error) return cfSpringyFail(tool, a.error, "");
        return {
            target: {
                layerName: a.layer.name,
                propertyName: a.prop.name,
                propertyLabel: a.prop.name + " \u00b7 " + a.layer.name,
                numKeys: a.prop.numKeys
            },
            existing: a.existing
        };
    }

    function cfSpringyFindEffect(layer, tool) {
        var schema = CF_SPRINGY[tool];
        var parade = null;
        try { parade = layer.property("ADBE Effect Parade"); } catch (e) { parade = null; }
        if (!parade) return null;
        for (var i = 1; i <= parade.numProperties; i++) {
            var fx = null;
            try { fx = parade.property(i); } catch (e2) { fx = null; }
            if (!fx) continue;
            try { if (String(fx.matchName) === schema.matchName) return fx; } catch (e3) {}
        }
        return null;
    }

    function cfSpringyNormalizeRoot(root) {
        root = String(root || "");
        if (!root) return "";
        if (root.substring(0, 7).toLowerCase() === "file://") {
            root = root.substring(7);
            if (root.substring(0, 10).toLowerCase() === "localhost/") root = root.substring(9);
            if (root.charAt(0) !== "/" && root.charAt(1) !== ":") root = "/" + root;
            if (root.charAt(0) === "/" && root.charAt(2) === ":") {
                var drive = root.charAt(1).toLowerCase();
                if (drive >= "a" && drive <= "z") root = root.slice(1);
            }
        }
        root = root.replace(/\\/g, "/");
        while (root.length > 1 && root.charAt(root.length - 1) === "/") root = root.slice(0, -1);
        return root;
    }

    function cfSpringyPresetFile(tool, extensionPath) {
        var schema = CF_SPRINGY[tool];
        var root = cfSpringyNormalizeRoot(extensionPath);
        if (!root) {
            try {
                var hostFile = new File($.fileName);
                root = cfSpringyNormalizeRoot(hostFile.parent.parent.fsName);
            } catch (e) { root = ""; }
        }
        if (!root) return null;
        return new File(root + "/pseudo-effects/" + schema.file);
    }

    function cfSpringyCaptureSelection(comp) {
        var saved = { layers: [], props: [] };
        var i, j, k;
        for (i = 1; i <= comp.numLayers; i++) {
            var l = null;
            try { l = comp.layer(i); } catch (e) { l = null; }
            saved.layers.push(l ? !!l.selected : false);
        }
        var props = null;
        try { props = comp.selectedProperties || []; } catch (e2) { props = []; }
        for (i = 0; i < props.length; i++) {
            var prop = props[i];
            if (!prop) continue;
            try {
                var path = [];
                var q = prop;
                var owner = null;
                while (q && q.propertyDepth > 0) {
                    path.unshift(q.propertyIndex);
                    q = q.parentProperty;
                }
                owner = q;
                if (!owner) continue;
                var keys = [];
                try {
                    var sk = prop.selectedKeys || [];
                    for (j = 0; j < sk.length; j++) keys.push(sk[j]);
                } catch (e3) {}
                saved.props.push({ layerIndex: owner.index, path: path, keys: keys });
            } catch (e4) {}
        }
        return saved;
    }

    function cfSpringyRestoreSelection(comp, saved) {
        var i, j, k;
        for (i = 0; i < saved.layers.length; i++) {
            try { comp.layer(i + 1).selected = !!saved.layers[i]; } catch (e) {}
        }
        for (i = 0; i < saved.props.length; i++) {
            var sp = saved.props[i];
            try {
                var l = comp.layer(sp.layerIndex);
                var q = l;
                for (j = 0; j < sp.path.length; j++) q = q.property(sp.path[j]);
                if (!q) continue;
                q.selected = true;
                for (k = 0; k < sp.keys.length; k++) {
                    try { if (typeof q.setSelectedAtKey === "function") q.setSelectedAtKey(sp.keys[k], true); } catch (e2) {}
                }
            } catch (e3) {}
        }
    }

    function cfSpringyAddPreset(layer, tool, extensionPath) {
        var file = cfSpringyPresetFile(tool, extensionPath);
        if (!file || !file.exists) throw new Error("The Springy pseudo-effect preset is missing (" + CF_SPRINGY[tool].file + ").");
        var comp = layer.containingComp;
        var saved = cfSpringyCaptureSelection(comp);
        var i;
        for (i = 1; i <= comp.numLayers; i++) {
            try { comp.layer(i).selected = false; } catch (e) {}
        }
        try {
            layer.selected = true;
            layer.applyPreset(file);
        } finally {
            cfSpringyRestoreSelection(comp, saved);
        }
        var fx = cfSpringyFindEffect(layer, tool);
        if (!fx) throw new Error("After Effects did not add the Springy effect.");
        return fx;
    }

    function cfSpringySetControl(fx, name, value, time) {
        var slot = null;
        try { slot = fx.property(name); } catch (e) { slot = null; }
        if (!slot) throw new Error("The Springy effect is missing its \"" + name + "\" control.");
        try {
            if (slot.numKeys > 0) slot.setValueAtTime(time, value);
            else slot.setValue(value);
        } catch (setErr) {
            throw new Error("Could not set the \"" + name + "\" control: " + setErr.toString());
        }
    }

    function cfSpringySetControls(fx, tool, values, time) {
        var schema = CF_SPRINGY[tool];
        for (var i = 0; i < schema.controls.length; i++) {
            var c = schema.controls[i];
            var v = values[c.key];
            if (c.type === "checkbox") v = v ? 1 : 0;
            cfSpringySetControl(fx, c.name, v, time);
        }
    }

    function cfSpringyScanOldUse(group, oldTool, found) {
        var count = 0;
        try { count = group.numProperties || 0; } catch (e) { count = 0; }
        for (var i = 1; i <= count; i++) {
            var p = null;
            try { p = group.property(i); } catch (e2) { p = null; }
            if (!p) continue;
            if (typeof p.numKeys === "number") {
                try {
                    var expr = String(p.expression || "");
                    if (/^\s*\/\/ CF Springy /.test(expr)) {
                        var m = /^\s*\/\/ CF Springy ([A-Za-z]+)/.exec(expr);
                        if (m && String(m[1]).toLowerCase() === oldTool) found.count++;
                    }
                } catch (e3) {}
            } else {
                cfSpringyScanOldUse(p, oldTool, found);
            }
        }
    }

    function cfSpringyRemoveEffect(layer, tool) {
        var parade = null;
        try { parade = layer.property("ADBE Effect Parade"); } catch (e) { parade = null; }
        if (!parade) return;
        var schema = CF_SPRINGY[tool];
        for (var i = parade.numProperties; i >= 1; i--) {
            var fx = null;
            try { fx = parade.property(i); } catch (e2) { fx = null; }
            if (!fx) continue;
            try {
                if (String(fx.matchName) === schema.matchName) fx.remove();
            } catch (e3) {}
        }
    }

    function cfSpringyExpression(tool) {
        var schema = CF_SPRINGY[tool];
        var head = "// CF Springy " + tool + "\n";
        var common = [
            "function sAdd(a, b) { if (a instanceof Array) { var r = []; for (var i = 0; i < a.length; i++) r.push(a[i] + (b instanceof Array ? b[i] : b)); return r; } return a + b; }",
            "function sMul(a, k) { if (a instanceof Array) { var r = []; for (var i = 0; i < a.length; i++) r.push(a[i] * k); return r; } return a * k; }",
            "function sLen(a) { if (!(a instanceof Array)) return Math.abs(a); var s = 0; for (var i = 0; i < a.length; i++) s += a[i] * a[i]; return Math.sqrt(s); }",
            "var n = 0; if (numKeys > 0) { n = nearestKey(time).index; if (key(n).time > time) n--; }",
            "function arrival(n) { var from = key(n - 1).time, span = key(n).time - from, v = velocityAtTime(key(n).time - thisComp.frameDuration / 10); var aim = sLen(v), top = aim, peak = v; for (var i = 0; i < 16; i++) { var s = velocityAtTime(from + span * (i + 0.5) / 16), m = sLen(s); if (m > top) { top = m; peak = s; } } return aim > 0 ? sMul(v, top / aim) : peak; }"
        ].join("\n");
        function ctrl(name) {
            return "effect(" + JSON.stringify(schema.effectName) + ")(" + JSON.stringify(name) + ")";
        }
        var body = "";
        if (tool === "overshoot") {
            body = [
                "var bounce = " + ctrl("Bounce") + " / 100;",
                "var decay = 1 + " + ctrl("Settle") + " / 100 * 9;",
                "var w = 2 * Math.PI * Math.max(0.1, " + ctrl("Speed") + ");",
                "var out = value;",
                "if (n > 1) {",
                "  var t = time - key(n).time;",
                "  var v = arrival(n);",
                "  out = sAdd(value, sMul(v, bounce * Math.sin(w * t) / w / Math.exp(decay * t)));",
                "}",
                "out;"
            ].join("\n");
        } else if (tool === "bounce") {
            body = [
                "var height = Math.min(0.95, Math.max(0, " + ctrl("Height") + " / 100));",
                "var pull = Math.max(0.1, " + ctrl("Gravity") + " / 10);",
                "var out = value;",
                "if (n > 1 && height > 0) {",
                "  var t = time - key(n).time;",
                "  var v = arrival(n);",
                "  var speed = sLen(v);",
                "  if (speed > 0) {",
                "    var g = speed * pull, hop = speed * height, span = 2 * hop / g, start = 0;",
                "    while (start + span < t && span > thisComp.frameDuration / 20) { start += span; hop *= height; span *= height; }",
                "    if (start + span >= t) { var d = t - start; out = sAdd(value, sMul(v, -d * (hop - g * d / 2) / speed)); }",
                "  }",
                "}",
                "out;"
            ].join("\n");
        } else if (tool === "loop") {
            body = [
                'var kinds = ["cycle", "pingpong", "offset", "continue"];',
                "var kind = kinds[Math.max(0, Math.min(3, Math.round(" + ctrl("Mode") + ") - 1))];",
                "var before = " + ctrl("Loop In") + " > 0.5;",
                "var out = value;",
                "if (numKeys > 1) {",
                "  if (time > key(numKeys).time) out = loopOut(kind);",
                "  else if (before && time < key(1).time) out = loopIn(kind);",
                "}",
                "out;"
            ].join("\n");
        } else if (tool === "wiggle") {
            body = [
                "var amount = " + ctrl("Amount") + ";",
                "var freq = Math.max(0, " + ctrl("Speed") + ");",
                "var span = Math.max(0, " + ctrl("Loop") + ");",
                "var axis = Math.round(" + ctrl("Axis") + ");",
                "var octaves = " + ctrl("Jagged") + " > 0.5 ? 4 : 1;",
                "function shake(t) { return sAdd(wiggle(freq, amount, octaves, 0.5, t), sMul(valueAtTime(t), -1)); }",
                "var d;",
                "if (span > 0) { var u = time % span; if (u < 0) u += span; var f = u / span; d = sAdd(sMul(shake(u), 1 - f), sMul(shake(u - span), f)); }",
                "else d = shake(time);",
                "if (d instanceof Array) { for (var i = 0; i < d.length; i++) if ((axis == 2 && i > 0) || (axis == 3 && i != 1)) d[i] = 0; }",
                "sAdd(value, d);"
            ].join("\n");
        } else if (tool === "squash") {
            body = [
                "var strength = Math.max(0, " + ctrl("Strength") + ") / 100;",
                "var vertical = Math.round(" + ctrl("Direction") + ") == 2;",
                "var v = transform.position.velocity;",
                "var speed = Math.sqrt(v[0] * v[0] + v[1] * v[1]);",
                "var s = 1 + strength * 0.6 * speed / (speed + 1000);",
                "var bias = -1;",
                "if (!vertical) bias = speed > 0 ? (v[0] * v[0] - v[1] * v[1]) / (speed * speed) : 0;",
                "var sx = Math.pow(s, bias);",
                "var out = []; for (var i = 0; i < value.length; i++) out.push(value[i]);",
                "out[0] = value[0] * sx; out[1] = value[1] / sx;",
                "out;"
            ].join("\n");
        }
        return head + common + "\n" + body;
    }

    function cfSpringyApply(p) {
        var tool = p && p.tool;
        var schema = CF_SPRINGY[tool];
        if (!schema) return cfSpringyFail(tool, "Unknown Springy tool.", "");
        var a = cfSpringyAnalyze(tool);
        if (a.error) return cfSpringyFail(tool, a.error, "");
        var existing = a.existing;
        if (existing.kind !== "none" && p.override !== true) {
            return { ok: true, needsOverride: true, existing: existing };
        }
        var values = cfSpringyClean(tool, p && p.values);
        var oldTool = existing.kind === "springy" ? existing.tool : "";
        var oldExpr = "";
        var oldEnabled = false;
        try { oldExpr = String(a.prop.expression || ""); oldEnabled = a.prop.expressionEnabled !== false; } catch (e) {}
        var comp = a.comp, layer = a.layer, prop = a.prop;
        var title = cfSpringyTitle(tool);
        app.beginUndoGroup(title);
        var fx = null, added = false, oldControls = null;
        try {
            fx = cfSpringyFindEffect(layer, tool);
            if (!fx) {
                fx = cfSpringyAddPreset(layer, tool, p && p.extensionPath);
                added = true;
            } else {
                oldControls = {};
                for (var ci = 0; ci < schema.controls.length; ci++) {
                    var cn = schema.controls[ci].name;
                    try { oldControls[cn] = fx.property(cn).value; } catch (snapErr) {}
                }
            }
            var expr = cfSpringyExpression(tool);
            prop.expression = expr;
            try { prop.expressionEnabled = true; } catch (ee) {}
            var exprErr = "";
            try { exprErr = String(prop.expressionError || ""); } catch (ee2) {}
            if (exprErr) throw new Error(exprErr);
            cfSpringySetControls(fx, tool, values, comp.time);
            if (oldTool && oldTool !== tool) {
                var found = { count: 0 };
                cfSpringyScanOldUse(layer, oldTool, found);
                if (!found.count) cfSpringyRemoveEffect(layer, oldTool);
            }
            app.endUndoGroup();
            return { summary: "" };
        } catch (err) {
            try { prop.expression = oldExpr; } catch (re) {}
            try { prop.expressionEnabled = oldEnabled; } catch (re2) {}
            if (added && fx) {
                try { fx.remove(); } catch (re3) {}
            } else if (fx && oldControls) {
                for (var ri = 0; ri < schema.controls.length; ri++) {
                    var rn = schema.controls[ri].name;
                    if (oldControls.hasOwnProperty(rn)) {
                        try { cfSpringySetControl(fx, rn, oldControls[rn], comp.time); } catch (restoreErr) {}
                    }
                }
            }
            try { app.endUndoGroup(); } catch (endErr) {}
            return cfSpringyFail(tool, "Could not apply " + title + ".", cfSuiteErrorDetails(err));
        }
    }

    /* Resolve the selected property for removal. Removal does not depend on
       the tool's apply rules (keys, Scale/Position checks); it only needs a
       selected property carrying a recognizable Springy expression. */
    function cfSpringySelectedForRemove() {
        var comp = activeComp();
        if (!comp) return { error: "Open or select a composition first." };
        var pick = cfSpringySelectedProperty(comp);
        if (pick.error) return { error: pick.error };
        var prop = pick.prop;
        var layer = cfSpringyLayerOf(prop);
        if (!layer) return { error: "Select a property on a layer." };
        if (layer.locked) return { error: "Unlock the layer first." };
        if (cfSpringyIsControl(prop)) return { error: "That property is a Springy control. Select an animated property instead." };
        var expr = "";
        try { expr = String(prop.expression || ""); } catch (e) {}
        if (!expr || !/\S/.test(expr)) return { error: "This property has no Springy control to remove." };
        var m = /^\s*\/\/ CF Springy ([A-Za-z]+)/.exec(expr);
        var tool = m ? String(m[1]).toLowerCase() : "";
        if (!tool || !CF_SPRINGY[tool]) return { error: "This property uses a different expression, not a Springy control." };
        return { comp: comp, prop: prop, layer: layer, tool: tool, error: null };
    }

    /* Remove the Springy control from the selected property. Only a
       recognized "// CF Springy <tool>" expression is touched; the tool's
       pseudo-effect is removed only when no other property on the layer still
       uses it. Both changes share one undo group. */
    function cfSpringyRemove(p) {
        var target = cfSpringySelectedForRemove();
        if (target.error) {
            cfAlert(target.error, "Remove Springy", "");
            return { ok: false, error: "", alerts: CF_ALERTS };
        }
        var tool = target.tool;
        var layer = target.layer;
        var prop = target.prop;
        var oldExpr = "";
        try { oldExpr = String(prop.expression || ""); } catch (e0) {}
        app.beginUndoGroup("Remove Springy");
        try {
            prop.expression = "";
            var found = { count: 0 };
            cfSpringyScanOldUse(layer, tool, found);
            if (!found.count) cfSpringyRemoveEffect(layer, tool);
            app.endUndoGroup();
            return { summary: "Springy removed" };
        } catch (err) {
            try { prop.expression = oldExpr; } catch (re) {}
            try { app.endUndoGroup(); } catch (endErr) {}
            cfAlert("Could not remove Springy.", "Remove Springy", cfSuiteErrorDetails(err));
            return { ok: false, error: "", alerts: CF_ALERTS };
        }
    }
