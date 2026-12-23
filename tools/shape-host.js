    /* ============================================================================
       SHAPE TOOLS - Trim Paths + End Arrows host engines (ES3 / ExtendScript)

       Trim Paths : CF Trim Paths operator (layer root, appended after existing
                    groups), native stroke taper and stroke width scaling, linear
                    draw-on keyframes (End / Start / Offset) over layer in -> out.
       End Arrows : CF Arrow groups (generated arrowhead shapes placed below the
                    Trim Paths operator so Trim never clips them). Their group
                    Position / Rotation / Scale expressions sample the source path
                    with pointOnPath()/tangentOnPath(), so arrowheads follow path
                    edits and animated Trim Paths live. Also handles dashes
                    (creating Dash/Gap properties on demand - stock strokes have
                    an empty Dashes group), caps, marching expression and the
                    shared stroke width.

       After Effects invalidates references obtained from shape Contents whenever
       contents are added/removed, so every update re-resolves strokes / operators
       fresh by index path from the layer root. Snapshots store index paths, not
       property handles. Preview runs outside undo groups; Cancel restores
       exactly; Apply restores first, then commits final inside one undo group.
       ========================================================================== */
    var CF_SHAPE_SESSION = null;

    function cfShClamp(v, lo, hi) {
        var n = Number(v);
        if (!isFinite(n)) n = lo;
        return n < lo ? lo : (n > hi ? hi : n);
    }
    function cfShNumOr(v, fallback) {
        var n = Number(v);
        return isFinite(n) ? n : fallback;
    }
    function cfShCopyArr(v) {
        if (!(v instanceof Array)) return v;
        var out = [], i;
        for (i = 0; i < v.length; i++) out.push(cfShCopyArr(v[i]));
        return out;
    }
    function cfShCopyShape(shape) {
        var s = new Shape(), i;
        s.vertices = cfShCopyArr(shape.vertices);
        s.inTangents = cfShCopyArr(shape.inTangents);
        s.outTangents = cfShCopyArr(shape.outTangents);
        s.closed = !!shape.closed;
        return s;
    }
    function cfShGet(prop) {
        if (!prop) return undefined;
        try { return prop.value; } catch (e) {}
        try { return prop.valueAtTime(0, false); } catch (e2) {}
        return undefined;
    }
    function cfShFindChild(group, matchName) {
        if (!group) return null;
        var i, p;
        try {
            for (i = 1; i <= group.numProperties; i++) {
                p = group.property(i);
                if (p && p.matchName === matchName) return p;
            }
        } catch (e) {}
        return null;
    }
    function cfShChildIndexByMatch(group, matchName) {
        if (!group) return -1;
        var i, p;
        try {
            for (i = 1; i <= group.numProperties; i++) {
                p = group.property(i);
                if (p && p.matchName === matchName) return i;
            }
        } catch (e) {}
        return -1;
    }
    function cfShRoot(layer) {
        if (!layer) return null;
        try { return layer.property("ADBE Root Vectors Group"); } catch (e) { return null; }
    }
    function cfShResolvePath(root, path) {
        if (!root || !path || !path.length) return null;
        var cur = root;
        for (var i = 0; i < path.length; i++) {
            try { cur = cur.property(path[i]); } catch (e) { return null; }
            if (!cur) return null;
        }
        return cur;
    }
    function cfShIsOurArrowGroupName(name) {
        return String(name || "").indexOf("CF Arrow") === 0;
    }
    function cfShCollect(layer) {
        var out = { strokes: [], shapes: [] }, root = cfShRoot(layer);
        if (!root) return out;
        function walk(group, prefix, depth) {
            var i, p, mn, nm;
            if (!group || depth > 24) return;
            for (i = 1; i <= group.numProperties; i++) {
                try { p = group.property(i); } catch (e0) { p = null; }
                if (!p) continue;
                mn = p.matchName;
                if (mn === "ADBE Vector Graphic - Stroke") {
                    out.strokes.push({ path: prefix.concat([i]), width: 8, cap: 1 });
                    continue;
                }
                if (mn === "ADBE Vector Shape") {
                    try { out.shapes.push({ path: prefix.concat([i]), shape: cfShCopyShape(p.value) }); } catch (eShape) {}
                    continue;
                }
                if (mn === "ADBE Vector Filter - Trim") continue;
                if (mn === "ADBE Vector Group") {
                    try { nm = String(p.name); } catch (eName) { nm = ""; }
                    if (cfShIsOurArrowGroupName(nm)) continue;
                }
                try { if (p.numProperties && p.numProperties > 0) walk(p, prefix.concat([i]), depth + 1); } catch (eWalk) {}
            }
        }
        walk(root, [], 0);
        return out;
    }
    function cfShStrokeWidthProp(stroke) { return cfShFindChild(stroke, "ADBE Vector Stroke Width"); }
    function cfShTaperGroup(stroke) { return cfShFindChild(stroke, "ADBE Vector Stroke Taper"); }
    function cfShTaperProp(stroke, mn) {
        var taper = cfShTaperGroup(stroke);
        return taper ? cfShFindChild(taper, mn) : null;
    }
    function cfShDashesGroup(stroke) { return cfShFindChild(stroke, "ADBE Vector Stroke Dashes"); }
    function cfShDashProp(stroke, mn) {
        var dashes = cfShDashesGroup(stroke);
        var p = dashes ? cfShFindChild(dashes, mn) : null;
        if (!p) p = cfShFindChild(stroke, mn);
        return p;
    }
    function cfShTrimOpInfoAtRoot(root) {
        /* prefer the operator named CF Trim Paths, else the first root Trim operator */
        var i, p, first = null, firstIdx = -1, name;
        if (!root) return { op: null, index: -1 };
        for (i = 1; i <= root.numProperties; i++) {
            try { p = root.property(i); } catch (e) { p = null; }
            if (!p || p.matchName !== "ADBE Vector Filter - Trim") continue;
            try { name = String(p.name); } catch (e2) { name = ""; }
            if (name === "CF Trim Paths") return { op: p, index: i };
            if (!first) { first = p; firstIdx = i; }
        }
        return { op: first, index: firstIdx };
    }
    function cfShReadTrimInfo(root, time) {
        var info = cfShTrimOpInfoAtRoot(root);
        var op = info.op;
        if (!op) return null;
        var t = time === undefined || time === null ? 0 : time;
        function val(mn, fb) {
            var p = cfShFindChild(op, mn);
            if (!p) return fb;
            try { return Number(p.valueAtTime(t, false)); } catch (e) {}
            try { return Number(p.value); } catch (e2) { return fb; }
        }
        return {
            start: val("ADBE Vector Trim Start", 0),
            end: val("ADBE Vector Trim End", 100),
            offset: val("ADBE Vector Trim Offset", 0),
            type: Math.round(val("ADBE Vector Trim Type", 1))
        };
    }
    function cfShTrimOpName(root) {
        var info = cfShTrimOpInfoAtRoot(root);
        if (!info.op) return "";
        try { return String(info.op.name); } catch (e) { return ""; }
    }

    /* ---------- property snapshots by index path (never stale) ---------- */
    function cfShCopyVal(v) {
        if (v instanceof Array) return cfShCopyArr(v);
        try { if (typeof Shape !== "undefined" && v instanceof Shape) return cfShCopyShape(v); } catch (e) {}
        return v;
    }
    function cfShCaptureAt(layer, indexPath) {
        var root = cfShRoot(layer);
        var prop = cfShResolvePath(root, indexPath);
        if (!prop) return null;
        var snap = { layer: layer, indexPath: indexPath.slice(), hadKeys: false, value: null, keys: [], expr: "", hasExpr: false };
        try { snap.value = cfShCopyVal(prop.value); } catch (e) {}
        try {
            var ex = prop.canSetExpression ? prop.expression : "";
            if (ex) { snap.hasExpr = true; snap.expr = String(ex); }
        } catch (e2) {}
        try {
            if (prop.numKeys > 0) {
                snap.hadKeys = true;
                for (var i = 1; i <= prop.numKeys; i++) {
                    var key = prop.key(i);
                    snap.keys.push({
                        time: key.time,
                        value: cfShCopyVal(key.value),
                        inType: key.inInterpolationType,
                        outType: key.outInterpolationType
                    });
                }
            }
        } catch (e3) {}
        return snap;
    }
    function cfShRestoreProp(snap) {
        if (!snap) return;
        var root = cfShRoot(snap.layer);
        var prop = cfShResolvePath(root, snap.indexPath);
        if (!prop) return;
        var i;
        try {
            while (prop.numKeys > 0) prop.removeKey(prop.numKeys);
            if (snap.hadKeys) {
                for (i = 0; i < snap.keys.length; i++) {
                    try { prop.setValueAtTime(snap.keys[i].time, snap.keys[i].value); } catch (ek) {}
                }
                for (i = 0; i < snap.keys.length; i++) {
                    try {
                        var idx = prop.nearestKeyIndex(snap.keys[i].time);
                        var key = prop.key(idx);
                        key.inInterpolationType = snap.keys[i].inType;
                        key.outInterpolationType = snap.keys[i].outType;
                    } catch (ek2) {}
                }
            } else {
                prop.setValue(snap.value);
            }
        } catch (e1) {}
        try {
            if (prop.canSetExpression) {
                if (snap.hasExpr) {
                    prop.expression = snap.expr;
                    try { prop.expressionEnabled = true; } catch (e2) {}
                } else {
                    prop.expression = "";
                    try { prop.expressionEnabled = false; } catch (e3) {}
                }
            }
        } catch (e4) {}
    }
    function cfShTouch(le, indexPath) {
        if (!indexPath || !indexPath.length) return null;
        var key = indexPath.join(".");
        var i;
        for (i = 0; i < le.captures.length; i++) if (le.captures[i].key === key) return le.captures[i];
        var snap = cfShCaptureAt(le.layer, indexPath);
        if (snap) { snap.key = key; le.captures.push(snap); }
        return snap;
    }
    function cfShSetStatic(prop, value) {
        if (!prop) return false;
        try { while (prop.numKeys > 0) prop.removeKey(prop.numKeys); } catch (e) {}
        try { prop.setValue(value); return true; } catch (e2) { return false; }
    }
    function cfShSetExpr(prop, expr) {
        if (!prop) return;
        try {
            if (prop.canSetExpression) {
                prop.expression = expr || "";
                try { prop.expressionEnabled = !!expr; } catch (e) {}
            }
        } catch (e2) {}
    }
    function cfShKeysLinear(prop) {
        if (!prop) return;
        try {
            if (typeof KeyframeInterpolationType === "undefined") return;
            for (var i = 1; i <= prop.numKeys; i++) {
                var k = prop.key(i);
                try { k.inInterpolationType = KeyframeInterpolationType.LINEAR; } catch (e1) {}
                try { k.outInterpolationType = KeyframeInterpolationType.LINEAR; } catch (e2) {}
            }
        } catch (e) {}
    }
    function cfShKeyedPair(prop, t0, v0, t1, v1) {
        if (!prop) return;
        try {
            while (prop.numKeys > 0) prop.removeKey(prop.numKeys);
            prop.setValueAtTime(t0, v0);
            prop.setValueAtTime(t1, v1);
            cfShKeysLinear(prop);
        } catch (e) {}
    }

    /* ---------- path bindings for arrowhead expressions ---------- */
    function cfShEscExprName(name) {
        return String(name).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
    }
    function cfShMatMul(T, M) {
        return [
            T[0] * M[0] + T[2] * M[1],
            T[1] * M[0] + T[3] * M[1],
            T[0] * M[2] + T[2] * M[3],
            T[1] * M[2] + T[3] * M[3],
            T[0] * M[4] + T[2] * M[5] + T[4],
            T[1] * M[4] + T[3] * M[5] + T[5]
        ];
    }
    function cfShGroupTransform(group) {
        var tg = cfShFindChild(group, "ADBE Vector Transform Group");
        if (!tg) return [1, 0, 0, 1, 0, 0];
        var anchor = cfShGet(cfShFindChild(tg, "ADBE Vector Anchor")) || [0, 0];
        var pos = cfShGet(cfShFindChild(tg, "ADBE Vector Position")) || [0, 0];
        var scale = cfShGet(cfShFindChild(tg, "ADBE Vector Scale")) || [100, 100];
        var rot = cfShNumOr(cfShGet(cfShFindChild(tg, "ADBE Vector Rotation")), 0);
        var ax = cfShNumOr(anchor[0], 0), ay = cfShNumOr(anchor[1], 0);
        var px = cfShNumOr(pos[0], 0), py = cfShNumOr(pos[1], 0);
        var sx = cfShNumOr(scale[0], 100) / 100, sy = cfShNumOr(scale[1], 100) / 100;
        var rad = rot * Math.PI / 180;
        var cs = Math.cos(rad), sn = Math.sin(rad);
        var a = cs * sx, b = sn * sx, c = -sn * sy, d = cs * sy;
        return [a, b, c, d, px - (a * ax + c * ay), py - (b * ax + d * ay)];
    }
    function cfShBindPath(layer, root, shapeIndexPath) {
        var shapeProp = cfShResolvePath(root, shapeIndexPath);
        if (!shapeProp) return null;
        var pathGroup = null;
        try { pathGroup = shapeProp.parentProperty; } catch (e) { pathGroup = null; }
        if (!pathGroup) return null;
        var names = [String(pathGroup.name)];
        var M = [1, 0, 0, 1, 0, 0];
        var cur = null;
        try { cur = pathGroup.parentProperty; } catch (e2) { cur = null; }
        var guard = 0;
        while (cur && cur !== root && guard++ < 64) {
            var mn = cur.matchName;
            if (mn === "ADBE Vector Group") {
                names.unshift(String(cur.name));
                M = cfShMatMul(cfShGroupTransform(cur), M);
            }
            try { cur = cur.parentProperty; } catch (e3) { cur = null; }
        }
        var ref = "";
        for (var i = 0; i < names.length; i++) ref += "content(\"" + cfShEscExprName(names[i]) + "\").";
        ref += "path";
        return { exprRef: ref, M: M };
    }

    /* ---------- CF Arrow groups (expression-driven arrowheads) ---------- */
    function cfShArrowGeo(style, len, strokeWidth, roundness) {
        /* canonical arrow pointing +X with its base point at the origin; the group
           transform expressions place and rotate it on the path */
        var v = [], it = [], ot = [], closed = true, kind = "fill", lineWidth = 0, i;
        function add(x, y) { v.push([x, y]); it.push([0, 0]); ot.push([0, 0]); }
        if (style === "Triangle") {
            var hw = len * 0.42;
            add(len * 0.65, 0);
            add(-len * 0.35, hw);
            add(-len * 0.35, -hw);
        } else if (style === "Rounded Triangle") {
            var rtRound = cfShClamp(roundness === undefined ? 50 : roundness, 0, 100);
            var hwRT = len * 0.42, cutRT = len * 0.0032 * rtRound;
            var baseVerts = [[len * 0.65, 0], [-len * 0.35, hwRT], [-len * 0.35, -hwRT]];
            for (var rti = 0; rti < 3; rti++) {
                var rtv = baseVerts[rti], rtp = baseVerts[(rti + 2) % 3], rtn = baseVerts[(rti + 1) % 3];
                var pdx = rtp[0] - rtv[0], pdy = rtp[1] - rtv[1], pl = Math.sqrt(pdx * pdx + pdy * pdy) || 1;
                var ndx = rtn[0] - rtv[0], ndy = rtn[1] - rtv[1], nl = Math.sqrt(ndx * ndx + ndy * ndy) || 1;
                pdx /= pl; pdy /= pl; ndx /= nl; ndy /= nl;
                var ax = rtv[0] + pdx * cutRT, ay = rtv[1] + pdy * cutRT;
                var bx = rtv[0] + ndx * cutRT, by = rtv[1] + ndy * cutRT;
                v.push([ax, ay]); it.push([0, 0]); ot.push([(rtv[0] - ax) * 2 / 3, (rtv[1] - ay) * 2 / 3]);
                v.push([bx, by]); it.push([(rtv[0] - bx) * 2 / 3, (rtv[1] - by) * 2 / 3]); ot.push([0, 0]);
            }
        } else if (style === "Chevron") {
            kind = "stroke"; closed = false; lineWidth = Math.max(1, strokeWidth * 0.7);
            var hw2 = len * 0.42;
            add(-len * 0.35, hw2);
            add(len * 0.65, 0);
            add(-len * 0.35, -hw2);
        } else if (style === "Dot") {
            var cx = len * 0.08, r = len * 0.32, k = r * 0.5522847498;
            v = [[cx + r, 0], [cx, r], [cx - r, 0], [cx, -r]];
            it = [[0, -k], [k, 0], [0, k], [-k, 0]];
            ot = [[0, k], [-k, 0], [0, -k], [k, 0]];
        } else if (style === "Square") {
            var cx2 = len * 0.06, hs = len * 0.34;
            add(cx2 + hs, hs);
            add(cx2 + hs, -hs);
            add(cx2 - hs, -hs);
            add(cx2 - hs, hs);
        } else if (style === "Bar") {
            var cx3 = len * 0.04, ha = len * 0.42, ht = Math.max(strokeWidth * 0.55, len * 0.14);
            add(cx3 + ht, ha);
            add(cx3 + ht, -ha);
            add(cx3 - ht, -ha);
            add(cx3 - ht, ha);
        } else {
            return null;
        }
        var shape = new Shape();
        shape.vertices = v;
        shape.inTangents = it;
        shape.outTangents = ot;
        shape.closed = closed;
        return { shape: shape, kind: kind, lineWidth: lineWidth };
    }
    function cfShFracStatements(isEnd, trimName) {
        var s = "var s=0,e=100,o=0;";
        if (trimName) {
            s += "var T=content(\"" + cfShEscExprName(trimName) + "\");s=T.start;e=T.end;o=T.offset;";
        }
        s += "var len=e-s,f=0;if(len>0.0001){if(len>=99.999){f=" + (isEnd ? "1" : "0") + ";}else{" +
            "var raw=" + (isEnd ? "e" : "s") + "/100+o/360;f=raw-Math.floor(raw);" +
            (isEnd ? "if(f<0.000001&&raw>0.000001){f=1;}" : "") + "}}";
        return s;
    }
    function cfShNumLit(v) {
        var r = Math.round(v * 100000) / 100000;
        var str = String(r);
        if (str.indexOf("e") >= 0 || str.indexOf("E") >= 0) str = r.toFixed(5);
        return str;
    }
    function cfShArrowExpressions(binding, isEnd, trimName) {
        var m = binding.M;
        var a = cfShNumLit(m[0]), b = cfShNumLit(m[1]), c = cfShNumLit(m[2]), d = cfShNumLit(m[3]), tx = cfShNumLit(m[4]), ty = cfShNumLit(m[5]);
        var frac = cfShFracStatements(isEnd, trimName);
        var pos = "var P=" + binding.exprRef + ";" + frac +
            "var pt=P.pointOnPath(f,time);" +
            "[" + a + "*pt[0]+" + c + "*pt[1]+" + tx + "," + b + "*pt[0]+" + d + "*pt[1]+" + ty + "]";
        /* one-sided interior tangent from pointOnPath: stable at endpoints and while
           the path is being edited (tangentOnPath handle values can jitter there) */
        var fA = isEnd ? "f-0.005" : "f";
        var fB = isEnd ? "f" : "f+0.005";
        var rot = "var P=" + binding.exprRef + ";" + frac +
            "var fa=" + fA + ";if(fa<0){fa=0;}if(fa>1){fa=1;}" +
            "var fb=" + fB + ";if(fb<0){fb=0;}if(fb>1){fb=1;}" +
            "var pa=P.pointOnPath(fa,time),pb=P.pointOnPath(fb,time);" +
            "var vx=" + a + "*(pb[0]-pa[0])+" + c + "*(pb[1]-pa[1]),vy=" + b + "*(pb[0]-pa[0])+" + d + "*(pb[1]-pa[1]);" +
            "Math.atan2(vy,vx)*180/Math.PI+" + (isEnd ? "0" : "180");
        var scale = "";
        if (trimName) {
            scale = "var s=0,e=100,o=0;var T=content(\"" + cfShEscExprName(trimName) + "\");s=T.start;e=T.end;o=T.offset;" +
                "(e-s>0.0001)?[100,100]:[0,0]";
        }
        return { pos: pos, rot: rot, scale: scale };
    }
    function cfShCreateArrowGroup(root, name, geo, color, opacity, binding, isEnd, trimName) {
        if (!root || !geo || !binding) return null;
        var grp = root.addProperty("ADBE Vector Group");
        try { grp.name = name; } catch (e0) {}
        var contents = null;
        try { contents = grp.property("ADBE Vectors Group"); } catch (e1) { contents = null; }
        if (!contents) contents = cfShFindChild(grp, "ADBE Vectors Group");
        if (!contents) return null;
        var pg = contents.addProperty("ADBE Vector Shape - Group");
        pg.property("ADBE Vector Shape").setValue(geo.shape);
        if (geo.kind === "fill") {
            var fill = contents.addProperty("ADBE Vector Graphic - Fill");
            try { fill.property("ADBE Vector Fill Color").setValue(color); } catch (eC) {}
            try { fill.property("ADBE Vector Fill Opacity").setValue(opacity); } catch (eO) {}
        } else {
            var st = contents.addProperty("ADBE Vector Graphic - Stroke");
            try { st.property("ADBE Vector Stroke Color").setValue(color); } catch (eC2) {}
            try { st.property("ADBE Vector Stroke Width").setValue(geo.lineWidth); } catch (eW) {}
            try { st.property("ADBE Vector Stroke Opacity").setValue(opacity); } catch (eO2) {}
            try { st.property("ADBE Vector Stroke Line Cap").setValue(1); } catch (eL1) {}
            try { st.property("ADBE Vector Stroke Line Join").setValue(1); } catch (eL2) {}
        }
        var ex = cfShArrowExpressions(binding, isEnd, trimName);
        var tg = cfShFindChild(grp, "ADBE Vector Transform Group");
        if (tg) {
            var posP = cfShFindChild(tg, "ADBE Vector Position");
            var rotP = cfShFindChild(tg, "ADBE Vector Rotation");
            var sclP = cfShFindChild(tg, "ADBE Vector Scale");
            if (posP) cfShSetExpr(posP, ex.pos);
            if (rotP) cfShSetExpr(rotP, ex.rot);
            if (sclP && ex.scale) cfShSetExpr(sclP, ex.scale);
        }
        return grp;
    }
    function cfShRemoveArrowGroups(root) {
        if (!root) return 0;
        var removed = 0, i, p, nm;
        for (i = root.numProperties; i >= 1; i--) {
            try { p = root.property(i); } catch (e0) { p = null; }
            if (!p || p.matchName !== "ADBE Vector Group") continue;
            try { nm = String(p.name); } catch (e1) { nm = ""; }
            if (cfShIsOurArrowGroupName(nm)) {
                try { p.remove(); removed++; } catch (e2) {}
            }
        }
        return removed;
    }
    function cfShDescribeArrowGroup(grp, end) {
        var contents = null;
        try { contents = grp.property("ADBE Vectors Group"); } catch (e0) { contents = null; }
        if (!contents) contents = cfShFindChild(grp, "ADBE Vectors Group");
        if (!contents) return null;
        var shape = null, hasFill = false, hasStroke = false, i, p, j, sp;
        for (i = 1; i <= contents.numProperties; i++) {
            try { p = contents.property(i); } catch (e1) { p = null; }
            if (!p) continue;
            if (p.matchName === "ADBE Vector Shape") {
                try { shape = cfShCopyShape(p.value); } catch (e2) {}
            } else if (p.matchName === "ADBE Vector Shape - Group") {
                sp = cfShFindChild(p, "ADBE Vector Shape");
                if (sp) { try { shape = cfShCopyShape(sp.value); } catch (e2b) {} }
            } else if (p.matchName === "ADBE Vector Graphic - Fill") hasFill = true;
            else if (p.matchName === "ADBE Vector Graphic - Stroke") hasStroke = true;
        }
        if (!shape) return null;
        var v = shape.vertices || [], n = v.length, style = null, roundness = 50;
        function dist(a, b) {
            var dx = a[0] - b[0], dy = a[1] - b[1];
            return Math.sqrt(dx * dx + dy * dy);
        }
        var hasTangents = false;
        for (j = 0; j < n; j++) {
            var it = shape.inTangents[j] || [0, 0], ot = shape.outTangents[j] || [0, 0];
            if (Math.abs(it[0]) + Math.abs(it[1]) + Math.abs(ot[0]) + Math.abs(ot[1]) > 0.0001) hasTangents = true;
        }
        if (hasFill && !hasStroke && n === 3 && shape.closed) style = "Triangle";
        else if (hasStroke && !hasFill && n === 3 && !shape.closed) style = "Chevron";
        else if (hasFill && !hasStroke && n === 6 && shape.closed) style = "Rounded Triangle";
        else if (hasFill && !hasStroke && n === 4 && shape.closed) {
            if (hasTangents) style = "Dot";
            else {
                var e0 = dist(v[0], v[1]), e1 = dist(v[1], v[2]), e2 = dist(v[2], v[3]), e3 = dist(v[3], v[0]);
                var mx = Math.max(Math.max(e0, e1), Math.max(e2, e3));
                var mn = Math.min(Math.min(e0, e1), Math.min(e2, e3));
                style = mn > 0 && (mx / mn) > 1.8 ? "Bar" : "Square";
            }
        }
        if (!style) return null;
        var len = 0;
        if (style === "Triangle" || style === "Chevron") {
            var tipIdx = style === "Triangle" ? 0 : 1;
            var b1 = v[style === "Triangle" ? 1 : 0], b2 = v[style === "Triangle" ? 2 : 2];
            len = dist(v[tipIdx], [(b1[0] + b2[0]) / 2, (b1[1] + b2[1]) / 2]);
        } else if (style === "Rounded Triangle") {
            /* Base middle segment v3-v4 = 0.84L - 2*cut, side segment v1-v2 =
               1.0846L - 2*cut; solve for L and cut to recover roundness. */
            var eBase = dist(v[3], v[4]), eSide = dist(v[1], v[2]);
            var sideK = Math.sqrt(1 + 0.42 * 0.42);
            len = (eSide - eBase) / (sideK - 0.84);
            if (len > 0.01) {
                var cutCalc = (0.84 * len - eBase) / 2;
                roundness = cfShClamp((cutCalc / (0.32 * len)) * 100, 0, 100);
                roundness = Math.round(roundness * 100) / 100;
            }
        } else if (style === "Dot") {
            var minx = v[0][0], maxx = v[0][0], miny = v[0][1], maxy = v[0][1];
            for (j = 1; j < 4; j++) {
                if (v[j][0] < minx) minx = v[j][0];
                if (v[j][0] > maxx) maxx = v[j][0];
                if (v[j][1] < miny) miny = v[j][1];
                if (v[j][1] > maxy) maxy = v[j][1];
            }
            len = Math.max(maxx - minx, maxy - miny) / 0.64;
        } else if (style === "Square") {
            len = dist(v[0], v[1]) / 0.68;
        } else {
            var mx2 = 0;
            for (j = 0; j < 4; j++) mx2 = Math.max(mx2, dist(v[j], v[(j + 1) % 4]));
            len = mx2 / 0.84;
        }
        if (!(len > 0.01)) return null;
        var desc = { end: end || "end", style: style, len: len };
        if (style === "Rounded Triangle") desc.roundness = roundness;
        return desc;
    }
    function cfShArrowPathIndexFromName(nm) {
        var m = String(nm).match(/ (\d+)$/);
        if (!m) return 0;
        var n = parseInt(m[1], 10);
        return (isFinite(n) && n >= 2) ? n - 1 : 0;
    }
    function cfShReadArrowGroups(root) {
        var descs = [], i, p, nm;
        if (!root) return descs;
        for (i = 1; i <= root.numProperties; i++) {
            try { p = root.property(i); } catch (e0) { p = null; }
            if (!p || p.matchName !== "ADBE Vector Group") continue;
            try { nm = String(p.name); } catch (e1) { nm = ""; }
            if (nm.indexOf("CF Arrow") !== 0) continue;
            var end = nm.indexOf("CF Arrow Start") === 0 ? "start" : "end";
            var d = cfShDescribeArrowGroup(p, end);
            if (d) {
                d.pathIndex = cfShArrowPathIndexFromName(nm);
                descs.push(d);
            }
        }
        return descs;
    }
    function cfShBuildArrowPlan(le, items, widthForLayer) {
        var plan = [], names = [], structParts = [], geoParts = [];
        if (!le.openPaths || !le.openPaths.length || !items || !items.length) {
            return { plan: plan, namesKey: "", structKey: "", geoKey: "" };
        }
        for (var k = 0; k < items.length; k++) {
            var item = items[k];
            if (!item || !item.style || item.style === "none") continue;
            var pi = item.pathIndex || 0;
            var entry = le.openPaths[pi];
            if (!entry || !entry.binding) continue;
            var isEnd = item.end !== "start";
            var len = Math.max(8, item.sizeFactor * widthForLayer);
            var rnd = item.roundness === undefined ? 50 : item.roundness;
            var geo = cfShArrowGeo(item.style, len, widthForLayer, rnd);
            if (!geo) continue;
            var nm = isEnd ? "CF Arrow End" : "CF Arrow Start";
            if (pi > 0) nm += " " + (pi + 1);
            var bindRef = String(entry.binding.exprRef || "");
            plan.push({ name: nm, geo: geo, binding: entry.binding, isEnd: isEnd, style: item.style });
            names.push(nm);
            structParts.push(nm + "|" + bindRef + "|" + geo.kind);
            geoParts.push(item.style + ":" + geo.kind + ":" + len.toFixed(3) + ":" + geo.lineWidth.toFixed(3) + (item.style === "Rounded Triangle" ? ":" + rnd.toFixed(3) : ""));
        }
        return { plan: plan, namesKey: names.join(";"), structKey: structParts.join(";"), geoKey: geoParts.join(";") };
    }
    function cfShArrowGroupList(root) {
        var out = [], i, p, nm;
        if (!root) return out;
        for (i = 1; i <= root.numProperties; i++) {
            try { p = root.property(i); } catch (e0) { p = null; }
            if (!p || p.matchName !== "ADBE Vector Group") continue;
            try { nm = String(p.name); } catch (e1) { nm = ""; }
            if (cfShIsOurArrowGroupName(nm)) out.push(p);
        }
        return out;
    }
    function cfShUpdateArrowGroups(le, plan, color, opacity) {
        var root = cfShRoot(le.layer);
        if (!root) return false;
        var existing = cfShArrowGroupList(root), i;
        if (existing.length !== plan.length) return false;
        for (i = 0; i < plan.length; i++) {
            var grp = existing[i], item = plan[i], nm = "";
            try { nm = String(grp.name); } catch (eN) { nm = ""; }
            if (nm !== item.name) return false;
            var contents = cfShFindChild(grp, "ADBE Vectors Group");
            if (!contents) return false;
            var pg = cfShFindChild(contents, "ADBE Vector Shape - Group");
            var sp = pg ? cfShFindChild(pg, "ADBE Vector Shape") : null;
            if (!sp) return false;
            try { sp.setValue(item.geo.shape); } catch (eS) { return false; }
            if (item.geo.kind === "fill") {
                var fill = cfShFindChild(contents, "ADBE Vector Graphic - Fill");
                if (fill) {
                    try { cfShFindChild(fill, "ADBE Vector Fill Color").setValue(color); } catch (eC) {}
                    try { cfShFindChild(fill, "ADBE Vector Fill Opacity").setValue(opacity); } catch (eO) {}
                }
            } else {
                var st = cfShFindChild(contents, "ADBE Vector Graphic - Stroke");
                if (st) {
                    try { cfShFindChild(st, "ADBE Vector Stroke Width").setValue(item.geo.lineWidth); } catch (eW) {}
                    try { cfShFindChild(st, "ADBE Vector Stroke Color").setValue(color); } catch (eC2) {}
                    try { cfShFindChild(st, "ADBE Vector Stroke Opacity").setValue(opacity); } catch (eO2) {}
                }
            }
        }
        return true;
    }
    /* Update arrow groups without removing/re-adding them while the user drags
       sliders (dash/gap, taper, stroke width, size). Recreating groups every
       preview made AE flicker; only structural changes (styles, ends, binding)
       trigger a rebuild, and size/width changes mutate the existing shape. */
    function cfShSyncArrows(le, items, widthForLayer, trimName) {
        var root = cfShRoot(le.layer);
        if (!root) return false;
        var planned = cfShBuildArrowPlan(le, items, widthForLayer);
        var color = le.color || [1, 1, 1], opacity = le.opacity === undefined || le.opacity === null ? 100 : le.opacity;
        if (!planned.plan.length) {
            var removedEmpty = cfShRemoveArrowGroups(root);
            le.arrowBuiltStructKey = null; le.arrowBuiltNamesKey = null; le.arrowBuiltGeoKey = null; le.arrowBuiltWidth = 0;
            if (removedEmpty > 0) { le.touchedArrows = true; return true; }
            return false;
        }
        var structKey = planned.structKey + "@" + String(trimName || "");
        if (le.arrowBuiltStructKey === structKey && le.arrowBuiltNamesKey === planned.namesKey) {
            if (le.arrowBuiltGeoKey === planned.geoKey) return false;
            if (cfShUpdateArrowGroups(le, planned.plan, color, opacity)) {
                le.arrowBuiltGeoKey = planned.geoKey;
                le.arrowBuiltWidth = widthForLayer;
                le.touchedArrows = true;
                return true;
            }
        }
        cfShRemoveArrowGroups(root);
        for (var k = 0; k < planned.plan.length; k++) {
            var item = planned.plan[k];
            cfShCreateArrowGroup(root, item.name, item.geo, color, opacity, item.binding, item.isEnd, trimName || "");
        }
        le.arrowBuiltStructKey = structKey;
        le.arrowBuiltNamesKey = planned.namesKey;
        le.arrowBuiltGeoKey = planned.geoKey;
        le.arrowBuiltWidth = widthForLayer;
        le.touchedArrows = true;
        return true;
    }
    function cfShRebuildArrows(le, items, widthForLayer, trimName) {
        var root = cfShRoot(le.layer);
        if (!root) return;
        cfShRemoveArrowGroups(root);
        le.arrowBuiltStructKey = null; le.arrowBuiltNamesKey = null; le.arrowBuiltGeoKey = null; le.arrowBuiltWidth = 0;
        var planned = cfShBuildArrowPlan(le, items, widthForLayer);
        var color = le.color || [1, 1, 1], opacity = le.opacity === undefined || le.opacity === null ? 100 : le.opacity;
        for (var k = 0; k < planned.plan.length; k++) {
            var item = planned.plan[k];
            cfShCreateArrowGroup(root, item.name, item.geo, color, opacity, item.binding, item.isEnd, trimName || "");
        }
    }

    /* ---------- shared layer / session helpers ---------- */
    function cfShPathShapesCurved(shapes) {
        var i, j;
        for (i = 0; i < shapes.length; i++) {
            var shape = shapes[i].shape;
            if (!shape) continue;
            var ins = shape.inTangents || [], outs = shape.outTangents || [];
            for (j = 0; j < ins.length; j++) {
                var it = ins[j] || [0, 0], ot = outs[j] || [0, 0];
                if (Math.abs(it[0]) + Math.abs(it[1]) + Math.abs(ot[0]) + Math.abs(ot[1]) > 0.0001) return true;
            }
        }
        return false;
    }
    function cfShFindTargetLayers() {
        var comp = app.project.activeItem;
        if (!(comp && comp instanceof CompItem)) return { error: "Open a composition first." };
        var sel = null;
        try { sel = comp.selectedLayers; } catch (e) {}
        if (!sel || !sel.length) return { error: "Select one or more shape layers." };
        var layers = [], skipped = 0, i;
        for (i = 0; i < sel.length; i++) {
            var layer = sel[i];
            if (!layer) continue;
            var locked = false;
            try { locked = !!layer.locked; } catch (eL) {}
            if (locked) { skipped++; continue; }
            if (!cfShRoot(layer)) { skipped++; continue; }
            layers.push(layer);
        }
        if (!layers.length) return { error: "Select at least one unlocked shape layer." };
        return { comp: comp, layers: layers, skipped: skipped };
    }
    function cfShBuildLayerEntry(layer) {
        var root = cfShRoot(layer);
        var collected = cfShCollect(layer);
        var le = {
            layer: layer, root: root, strokeInfos: [], shapes: collected.shapes, openPaths: [],
            captures: [], addedProps: [], dashExisting: {}, arrows: [], trimOpPath: null, createdOp: false, touchedArrows: false,
            primaryOrigWidth: 8, color: [1, 1, 1], opacity: 100
        };
        var i;
        for (i = 0; i < collected.strokes.length; i++) {
            var sInfo = collected.strokes[i];
            var stroke = cfShResolvePath(root, sInfo.path);
            var wProp = cfShStrokeWidthProp(stroke);
            var capProp = cfShFindChild(stroke, "ADBE Vector Stroke Line Cap");
            var capVal = 1;
            try { capVal = Math.round(Number(cfShGet(capProp))); } catch (eC) {}
            var dashesIdx = cfShChildIndexByMatch(stroke, "ADBE Vector Stroke Dashes");
            le.strokeInfos.push({
                path: sInfo.path,
                dashesPath: dashesIdx > 0 ? sInfo.path.concat([dashesIdx]) : null,
                width: Math.max(0.01, cfShNumOr(cfShGet(wProp), 8)),
                cap: capVal > 0 ? capVal : 1
            });
        }
        for (i = 0; i < collected.shapes.length; i++) {
            var shape = collected.shapes[i].shape;
            if (shape && !shape.closed) {
                var binding = cfShBindPath(layer, root, collected.shapes[i].path);
                if (binding) le.openPaths.push({ shapePath: collected.shapes[i].path, binding: binding });
            }
        }
        if (le.strokeInfos.length) {
            le.primaryOrigWidth = le.strokeInfos[0].width;
            var firstStroke = cfShResolvePath(root, le.strokeInfos[0].path);
            var col = cfShGet(cfShFindChild(firstStroke, "ADBE Vector Stroke Color"));
            if (col && col.length >= 3) le.color = [Number(col[0]), Number(col[1]), Number(col[2])];
            var opv = cfShGet(cfShFindChild(firstStroke, "ADBE Vector Stroke Opacity"));
            if (opv !== undefined && opv !== null && isFinite(Number(opv))) le.opacity = Number(opv);
        }
        var descs = cfShReadArrowGroups(root);
        for (i = 0; i < descs.length; i++) {
            descs[i].sizeFactor = descs[i].len / le.primaryOrigWidth;
            le.arrows.push({ end: descs[i].end, style: descs[i].style, sizeFactor: descs[i].sizeFactor, pathIndex: descs[i].pathIndex, roundness: descs[i].roundness });
        }
        return le;
    }
    function cfShPropertyByMatchOrName(group, matchName) {
        if (!group) return null;
        var p = cfShFindChild(group, matchName);
        if (p) return p;
        try { p = group.property(matchName); } catch (e) { p = null; }
        return p;
    }
    function cfShDashPropRevealed(prop, matchName) {
        if (!prop) return false;
        /* Hidden dash children report canSetExpression=false; revealed children true.
           Offset can remain visually hidden in AE after addProperty, so also treat a
           non-empty expression / non-zero value as previously applied. */
        try { if (prop.canSetExpression) return true; } catch (e0) {}
        if (matchName === "ADBE Vector Stroke Offset") {
            try { if (String(prop.expression || "").length > 0) return true; } catch (e1) {}
            try { var v = prop.value; if (typeof v === "number" && Math.abs(v) > 0.0001) return true; } catch (e2) {}
        }
        return false;
    }
    function cfShEnsureDashChild(le, groupPath, matchName, value, forApply) {
        if (!groupPath) return null;
        var root = cfShRoot(le.layer);
        var group = cfShResolvePath(root, groupPath);
        if (!group) {
            var parentStroke = cfShResolvePath(root, groupPath.slice(0, groupPath.length - 1));
            group = cfShDashesGroup(parentStroke);
        }
        if (!group) return null;
        /* AE's Dashes group is a named group whose seven children are present but
           hidden; addProperty reveals the child (a hidden property silently fails
           setValue). Only reveal when AE allows it so existing user dashes are
           never removed on Cancel. */
        var child = null, wasAdded = false;
        var addKey = groupPath.join(".") + "|" + matchName;
        var existedAtBegin = !!(le.dashExisting && le.dashExisting[addKey]);
        var alreadyRecorded = false, ai;
        for (ai = 0; ai < le.addedProps.length; ai++) if (le.addedProps[ai].key === addKey) alreadyRecorded = true;
        /* AE's canAddProperty always returns true for dash children; canSetExpression
           is true only once the child has been revealed. Check it before revealing. */
        var wasRevealed = false;
        if (!existedAtBegin && !alreadyRecorded) {
            var preChild = cfShPropertyByMatchOrName(group, matchName);
            wasRevealed = cfShDashPropRevealed(preChild, matchName);
        }
        if (!existedAtBegin && !alreadyRecorded && !wasRevealed) {
            try { child = group.addProperty(matchName); wasAdded = !!child; } catch (eAdd) { child = null; wasAdded = false; }
        }
        if (!child) child = cfShPropertyByMatchOrName(group, matchName);
        if (!child) {
            var root2 = cfShRoot(le.layer);
            var group2 = cfShResolvePath(root2, groupPath);
            if (!group2) {
                var stroke2 = cfShResolvePath(root2, groupPath.slice(0, groupPath.length - 1));
                group2 = cfShDashesGroup(stroke2);
            }
            child = group2 ? cfShPropertyByMatchOrName(group2, matchName) : null;
        }
        if (child && value !== null && value !== undefined) {
            try { child.setValue(value); } catch (eSet1) {
                try { cfShSetStatic(child, value); } catch (eSet2) {}
            }
        }
        if (wasAdded && !forApply && !existedAtBegin && !alreadyRecorded && !wasRevealed) {
            le.addedProps.push({ key: addKey, groupPath: groupPath.slice(), matchName: matchName });
        }
        return child;
    }
    function cfShRestoreSession(session) {
        if (!session) return;
        if (!session.dirty) return;
        var li, i;
        for (li = 0; li < session.layers.length; li++) {
            var le = session.layers[li];
            for (i = 0; i < le.captures.length; i++) cfShRestoreProp(le.captures[i]);
            var root = cfShRoot(le.layer);
            if (le.createdOp) {
                /* remove the operator this session created; scan fresh because arrow
                   group rebuilds may have shifted root child indices */
                for (var ri = root.numProperties; ri >= 1; ri--) {
                    var rp = null;
                    try { rp = root.property(ri); } catch (eR) { rp = null; }
                    if (rp && rp.matchName === "ADBE Vector Filter - Trim") {
                        try { rp.remove(); } catch (e0) {}
                        break;
                    }
                }
                le.createdOp = false;
            }
            if (le.addedProps && le.addedProps.length) {
                for (i = 0; i < le.addedProps.length; i++) {
                    var ap = le.addedProps[i];
                    var group = cfShResolvePath(root, ap.groupPath);
                    if (!group) continue;
                    var added = cfShFindChild(group, ap.matchName);
                    if (added) { try { added.remove(); } catch (e1) {} }
                }
                le.addedProps = [];
            }
            if (le.arrows.length || le.touchedArrows) {
                var trimName = cfShTrimOpName(root);
                cfShRebuildArrows(le, le.arrows, le.primaryOrigWidth, trimName);
                le.touchedArrows = false;
            }
        }
        session.dirty = false;
    }

    /* ============================================================================
       TRIM PATHS
       ========================================================================== */
    function cfShTrimState(p) {
        p = p || {};
        var anim = String(p.animate || "Off");
        if (anim !== "End" && anim !== "Start" && anim !== "Offset") anim = "Off";
        return {
            start: cfShClamp(p.start === undefined ? 0 : p.start, 0, 100),
            end: cfShClamp(p.end === undefined ? 100 : p.end, 0, 100),
            offset: cfShClamp(p.offset === undefined ? 0 : p.offset, -3600, 3600),
            multiple: String(p.multiple || "Simultaneously") === "Individually" ? "Individually" : "Simultaneously",
            strokeWidth: cfShClamp(p.strokeWidth === undefined ? 8 : p.strokeWidth, 0.1, 2000),
            taperOn: !!p.taperOn,
            taperStartLength: cfShClamp(p.taperStartLength === undefined ? 38 : p.taperStartLength, 0, 100),
            taperEndLength: cfShClamp(p.taperEndLength === undefined ? 38 : p.taperEndLength, 0, 100),
            taperStartWidth: cfShClamp(p.taperStartWidth === undefined ? 0 : p.taperStartWidth, 0, 100),
            taperEndWidth: cfShClamp(p.taperEndWidth === undefined ? 0 : p.taperEndWidth, 0, 100),
            taperStartEase: cfShClamp(p.taperStartEase === undefined ? 0 : p.taperStartEase, -100, 100),
            taperEndEase: cfShClamp(p.taperEndEase === undefined ? 0 : p.taperEndEase, -100, 100),
            cap: String(p.cap || "butt") === "round" ? "round" : "butt",
            animate: anim
        };
    }
    function cfShTrimAnim(layer, state, pStart, pEnd, pOff) {
        var t0 = 0, t1 = 0;
        try { t0 = layer.inPoint; t1 = layer.outPoint; } catch (e0) {}
        cfShSetStatic(pStart, state.start);
        cfShSetStatic(pEnd, state.end);
        cfShSetStatic(pOff, state.offset);
        if (!(t1 - t0 > 0.0001)) return;
        if (state.animate === "End") {
            cfShSetStatic(pStart, state.start);
            cfShKeyedPair(pEnd, t0, state.start, t1, state.end);
        } else if (state.animate === "Start") {
            cfShSetStatic(pEnd, state.end);
            cfShKeyedPair(pStart, t0, state.end, t1, state.start);
        } else if (state.animate === "Offset") {
            cfShKeyedPair(pOff, t0, state.offset, t1, state.offset + 360);
        }
    }
    function cfShTrimApply(session, state, forApply) {
        var li, si, i;
        for (li = 0; li < session.layers.length; li++) {
            var le = session.layers[li];
            var root = cfShRoot(le.layer);
            var scale = le.primaryOrigWidth > 0 ? state.strokeWidth / le.primaryOrigWidth : 1;
            /* stroke width + native stroke taper: resolve every property fresh (AE
               invalidates shape content references whenever contents change) */
            for (si = 0; si < le.strokeInfos.length; si++) {
                var info = le.strokeInfos[si];
                var stroke = cfShResolvePath(root, info.path);
                if (!stroke) continue;
                var wIdx = cfShChildIndexByMatch(stroke, "ADBE Vector Stroke Width");
                if (wIdx > 0) {
                    var wPath = info.path.concat([wIdx]);
                    if (!forApply) cfShTouch(le, wPath);
                    var wProp = cfShResolvePath(root, wPath);
                    cfShSetStatic(wProp, Math.max(0.01, info.width * scale));
                }
                var capIdx = cfShChildIndexByMatch(stroke, "ADBE Vector Stroke Line Cap");
                if (capIdx > 0) {
                    var capPath = info.path.concat([capIdx]);
                    if (!forApply) cfShTouch(le, capPath);
                    cfShSetStatic(cfShResolvePath(root, capPath), state.cap === "round" ? 2 : 1);
                }
                var taper = cfShTaperGroup(stroke);
                if (taper) {
                    var tBase = info.path.concat([cfShChildIndexByMatch(stroke, "ADBE Vector Stroke Taper")]);
                    var pair = [
                        ["ADBE Vector Taper Start Length", state.taperOn ? state.taperStartLength : 0],
                        ["ADBE Vector Taper End Length", state.taperOn ? state.taperEndLength : 0],
                        ["ADBE Vector Taper Start Width", state.taperStartWidth],
                        ["ADBE Vector Taper End Width", state.taperEndWidth],
                        ["ADBE Vector Taper Start Ease", state.taperStartEase],
                        ["ADBE Vector Taper End Ease", state.taperEndEase],
                        ["ADBE Vector Taper Length Units", state.taperOn ? 1 : null]
                    ];
                    for (i = 0; i < pair.length; i++) {
                        if (pair[i][1] === null) continue;
                        var tIdx = cfShChildIndexByMatch(taper, pair[i][0]);
                        if (tIdx <= 0) continue;
                        var tPath = tBase.concat([tIdx]);
                        if (!forApply) cfShTouch(le, tPath);
                        var tp = cfShResolvePath(root, tPath);
                        cfShSetStatic(tp, pair[i][1]);
                    }
                }
            }
            /* trim operator at the layer root (created on first use; removed on Cancel) */
            var infoOp = cfShTrimOpInfoAtRoot(root);
            var opIndex = infoOp.index;
            if (opIndex < 0) {
                var newOp = root.addProperty("ADBE Vector Filter - Trim");
                try { newOp.name = "CF Trim Paths"; } catch (eN0) {}
                opIndex = cfShChildIndexByMatch(root, "ADBE Vector Filter - Trim");
                if (opIndex < 0) continue;
                if (!forApply) le.createdOp = true;
                le.trimOpPath = [opIndex];
            } else {
                var opRef = cfShResolvePath(root, [opIndex]);
                try { opRef.name = "CF Trim Paths"; } catch (eN) {}
            }
            /* re-resolve the operator fresh after any rename */
            var op2 = cfShResolvePath(root, [opIndex]);
            if (!op2) continue;
            var pType = cfShFindChild(op2, "ADBE Vector Trim Type");
            var pStart = cfShFindChild(op2, "ADBE Vector Trim Start");
            var pEnd = cfShFindChild(op2, "ADBE Vector Trim End");
            var pOff = cfShFindChild(op2, "ADBE Vector Trim Offset");
            if (pType) cfShSetStatic(pType, state.multiple === "Individually" ? 2 : 1);
            cfShTrimAnim(le.layer, state, pStart, pEnd, pOff);
            if (le.arrows.length) {
                var trimName = cfShTrimOpName(root);
                cfShSyncArrows(le, le.arrows, le.primaryOrigWidth * scale, trimName);
            }
        }
    }
    function cfShReadTaperState(stroke, out) {
        var names = [
            ["ADBE Vector Taper Start Length", "taperStartLength", 38],
            ["ADBE Vector Taper End Length", "taperEndLength", 38],
            ["ADBE Vector Taper Start Width", "taperStartWidth", 0],
            ["ADBE Vector Taper End Width", "taperEndWidth", 0],
            ["ADBE Vector Taper Start Ease", "taperStartEase", 0],
            ["ADBE Vector Taper End Ease", "taperEndEase", 0]
        ];
        var i, any = false;
        for (i = 0; i < names.length; i++) {
            var p = cfShTaperProp(stroke, names[i][0]);
            if (p) {
                var v = cfShGet(p);
                if (v !== undefined && isFinite(Number(v))) { out[names[i][1]] = Number(v); any = true; }
            }
        }
        return any;
    }
    function cfTrimPaths(p) {
        var op = p && p.op ? String(p.op) : "begin";
        if (op === "cancel") {
            if (CF_SHAPE_SESSION && CF_SHAPE_SESSION.kind === "trim") {
                cfShRestoreSession(CF_SHAPE_SESSION);
                CF_SHAPE_SESSION = null;
            }
            return { summary: "" };
        }
        if (op === "preview") {
            var sPrev = CF_SHAPE_SESSION;
            if (!sPrev || sPrev.kind !== "trim") return cfSuiteFail("Trim Paths session is not active. Open the tool again.", "Trim Paths");
            try {
                cfShTrimApply(sPrev, cfShTrimState(p), false);
                sPrev.dirty = true;
                return { trimPaths: { applied: true } };
            } catch (errPrev) {
                return { trimPaths: { applied: false, message: "Trim Paths preview failed: " + String(errPrev) } };
            }
        }
        if (op === "apply") {
            var sApp = CF_SHAPE_SESSION;
            if (!sApp || sApp.kind !== "trim") return cfSuiteFail("Trim Paths session is not active. Open the tool again.", "Trim Paths");
            var stateApp = cfShTrimState(p);
            try {
                cfShRestoreSession(sApp);
                CF_SHAPE_SESSION = null;
                app.beginUndoGroup("CF Trim Paths");
                var undoOpen = true;
                try {
                    cfShTrimApply(sApp, stateApp, true);
                    app.endUndoGroup();
                    undoOpen = false;
                } catch (eInner) {
                    if (undoOpen) { try { app.endUndoGroup(); } catch (eEnd) {} }
                    throw eInner;
                }
                return { summary: "Trim Paths applied to " + sApp.layers.length + " layer" + (sApp.layers.length === 1 ? "" : "s") };
            } catch (errApp) {
                CF_SHAPE_SESSION = null;
                return cfSuiteFail("Trim Paths could not finish: " + String(errApp), "Trim Paths", cfSuiteErrorDetails(errApp));
            }
        }
        if (op !== "begin") return cfSuiteFail("Unknown Trim Paths action.", "Trim Paths");

        if (CF_SHAPE_SESSION) { cfShRestoreSession(CF_SHAPE_SESSION); CF_SHAPE_SESSION = null; }
        var found = cfShFindTargetLayers();
        if (found.error) return cfSuiteFail(found.error, "Trim Paths");
        var comp = found.comp;
        var session = { kind: "trim", comp: comp, time: comp.time, layers: [], dirty: false };
        var layerCount = 0, strokeCount = 0, demoJoint = "sharp", jointSet = false, i, si;
        var primaryWidth = 8, primarySet = false, mixed = false;
        for (i = 0; i < found.layers.length; i++) {
            var le = cfShBuildLayerEntry(found.layers[i]);
            if (!jointSet && le.shapes.length) {
                demoJoint = cfShPathShapesCurved(le.shapes) ? "curved" : "sharp";
                jointSet = true;
            }
            if (!le.shapes.length && !le.strokeInfos.length) continue;
            var root = cfShRoot(le.layer);
            var opInfo = cfShTrimOpInfoAtRoot(root);
            if (opInfo.op) {
                le.trimOpPath = [opInfo.index];
                cfShTouch(le, [opInfo.index, cfShChildIndexByMatch(opInfo.op, "ADBE Vector Trim Start")]);
                cfShTouch(le, [opInfo.index, cfShChildIndexByMatch(opInfo.op, "ADBE Vector Trim End")]);
                cfShTouch(le, [opInfo.index, cfShChildIndexByMatch(opInfo.op, "ADBE Vector Trim Offset")]);
                cfShTouch(le, [opInfo.index, cfShChildIndexByMatch(opInfo.op, "ADBE Vector Trim Type")]);
            }
            for (si = 0; si < le.strokeInfos.length; si++) {
                var sPath = le.strokeInfos[si].path;
                var stroke = cfShResolvePath(root, sPath);
                if (!stroke) continue;
                var wIdx = cfShChildIndexByMatch(stroke, "ADBE Vector Stroke Width");
                if (wIdx > 0) cfShTouch(le, sPath.concat([wIdx]));
                var capIdx0 = cfShChildIndexByMatch(stroke, "ADBE Vector Stroke Line Cap");
                if (capIdx0 > 0) cfShTouch(le, sPath.concat([capIdx0]));
                var taperIdx = cfShChildIndexByMatch(stroke, "ADBE Vector Stroke Taper");
                if (taperIdx > 0) {
                    var taperNode = cfShResolvePath(root, sPath.concat([taperIdx]));
                    var tNames = [
                        "ADBE Vector Taper Start Length", "ADBE Vector Taper End Length",
                        "ADBE Vector Taper Start Width", "ADBE Vector Taper End Width",
                        "ADBE Vector Taper Start Ease", "ADBE Vector Taper End Ease",
                        "ADBE Vector Taper Length Units"
                    ];
                    for (var ti = 0; ti < tNames.length; ti++) {
                        var tcIdx = cfShChildIndexByMatch(taperNode, tNames[ti]);
                        if (tcIdx > 0) cfShTouch(le, sPath.concat([taperIdx, tcIdx]));
                    }
                }
            }
            if (!primarySet && le.strokeInfos.length) {
                primaryWidth = le.primaryOrigWidth;
                primarySet = true;
            }
            strokeCount += le.strokeInfos.length;
            for (si = 0; si < le.strokeInfos.length; si++) {
                if (Math.abs(le.strokeInfos[si].width - primaryWidth) > 0.001) mixed = true;
            }
            session.layers.push(le);
            layerCount++;
        }
        if (!layerCount) return cfSuiteFail("Select one or more shape layers with vector paths.", "Trim Paths");
        CF_SHAPE_SESSION = session;

        var init = {
            layerCount: layerCount, strokeCount: strokeCount, skipped: found.skipped, demoJoint: demoJoint,
            strokeWidth: Math.round(primaryWidth * 10) / 10, mixedStrokes: mixed,
            start: 0, end: 100, offset: 0, multiple: "Simultaneously", cap: "butt",
            taperOn: false, taperStartLength: 38, taperEndLength: 38,
            taperStartWidth: 0, taperEndWidth: 0, taperStartEase: 0, taperEndEase: 0
        };
        var first = session.layers[0];
        if (first.strokeInfos.length) {
            var firstStrokeCap = cfShResolvePath(cfShRoot(first.layer), first.strokeInfos[0].path);
            var capValInit = 1;
            try { capValInit = Math.round(Number(cfShGet(cfShFindChild(firstStrokeCap, "ADBE Vector Stroke Line Cap")))); } catch (eCapInit) {}
            init.cap = capValInit === 2 ? "round" : "butt";
        }
        if (first.trimOpPath) {
            var ti2 = cfShReadTrimInfo(cfShRoot(first.layer), comp.time);
            if (ti2) {
                init.start = ti2.start; init.end = ti2.end; init.offset = ti2.offset;
                init.multiple = ti2.type === 2 ? "Individually" : "Simultaneously";
            }
            if (first.strokeInfos.length) {
                var firstStroke = cfShResolvePath(cfShRoot(first.layer), first.strokeInfos[0].path);
                var tOut = {
                    taperStartLength: 38, taperEndLength: 38, taperStartWidth: 0, taperEndWidth: 0, taperStartEase: 0, taperEndEase: 0
                };
                if (firstStroke && cfShReadTaperState(firstStroke, tOut)) {
                    init.taperStartLength = tOut.taperStartLength; init.taperEndLength = tOut.taperEndLength;
                    init.taperStartWidth = tOut.taperStartWidth; init.taperEndWidth = tOut.taperEndWidth;
                    init.taperStartEase = tOut.taperStartEase; init.taperEndEase = tOut.taperEndEase;
                    init.taperOn = (tOut.taperStartLength > 0.001 || tOut.taperEndLength > 0.001);
                }
            }
        }
        return { trimPaths: init };
    }

    /* ============================================================================
       END ARROWS
       ========================================================================== */
    function cfShArrowState(p) {
        p = p || {};
        function style(v) {
            var s = String(v || "none");
            return (s === "Triangle" || s === "Rounded Triangle" || s === "Chevron" || s === "Dot" || s === "Square" || s === "Bar") ? s : "none";
        }
        return {
            startStyle: style(p.startStyle),
            endStyle: style(p.endStyle),
            size: cfShClamp(p.size === undefined ? 4 : p.size, 1, 20),
            roundness: cfShClamp(p.roundness === undefined ? 50 : p.roundness, 0, 100),
            strokeWidth: cfShClamp(p.strokeWidth === undefined ? 8 : p.strokeWidth, 0.1, 2000),
            dashOn: !!p.dashOn,
            dash: cfShClamp(p.dash === undefined ? 13 : p.dash, 0.1, 1000),
            gap: cfShClamp(p.gap === undefined ? 15 : p.gap, 1, 1000),
            cap: String(p.cap || "butt") === "round" ? "round" : "butt",
            marching: !!p.marching,
            marchSpeed: cfShClamp(p.marchSpeed === undefined ? 40 : p.marchSpeed, -500, 500)
        };
    }
    function cfShExprNum(n) {
        var r = Math.round(n * 1000) / 1000;
        var s = String(r);
        if (s.indexOf("e") >= 0 || s.indexOf("E") >= 0) s = r.toFixed(3);
        return s;
    }
    function cfShReadMarchSpeed(prop) {
        if (!prop) return 0;
        try {
            var ex = String(prop.expression || "");
            var m = ex.match(/^\s*time\s*\*\s*(-?\d+(?:\.\d+)?)\s*$/);
            if (m) return parseFloat(m[1]);
        } catch (e) {}
        return 0;
    }
    function cfShArrowApply(session, state, forApply) {
        var li, si;
        for (li = 0; li < session.layers.length; li++) {
            var le = session.layers[li];
            var root = cfShRoot(le.layer);
            var scale = session.primaryWidth > 0 ? state.strokeWidth / session.primaryWidth : 1;
            for (si = 0; si < le.strokeInfos.length; si++) {
                var info = le.strokeInfos[si];
                /* Stock AE strokes ship with an empty Dashes group: create the
                   needed dash properties on demand (removed again on Cancel). */
                if (state.dashOn && info.dashesPath) {
                    cfShEnsureDashChild(le, info.dashesPath, "ADBE Vector Stroke Dash 1", Math.max(0.1, state.dash), forApply);
                    cfShEnsureDashChild(le, info.dashesPath, "ADBE Vector Stroke Gap 1", Math.max(1, state.gap), forApply);
                    if (state.marching && state.marchSpeed !== 0) cfShEnsureDashChild(le, info.dashesPath, "ADBE Vector Stroke Offset", 0, forApply);
                }
                /* resolve fresh AFTER any adds so the stroke reference is valid */
                var stroke = cfShResolvePath(root, info.path);
                if (!stroke) continue;
                var wIdx = cfShChildIndexByMatch(stroke, "ADBE Vector Stroke Width");
                if (wIdx > 0) {
                    var wPath = info.path.concat([wIdx]);
                    if (!forApply) cfShTouch(le, wPath);
                    var wProp = cfShResolvePath(root, wPath);
                    cfShSetStatic(wProp, Math.max(0.01, info.width * scale));
                }
                var capProp = cfShFindChild(stroke, "ADBE Vector Stroke Line Cap");
                if (capProp) cfShSetStatic(capProp, state.cap === "round" ? 2 : 1);
                var dashes = cfShDashesGroup(stroke);
                if (!dashes && info.dashesPath) dashes = cfShResolvePath(root, info.dashesPath);
                var d1 = dashes ? cfShPropertyByMatchOrName(dashes, "ADBE Vector Stroke Dash 1") : null;
                var g1 = dashes ? cfShPropertyByMatchOrName(dashes, "ADBE Vector Stroke Gap 1") : null;
                var d2 = dashes ? cfShPropertyByMatchOrName(dashes, "ADBE Vector Stroke Dash 2") : null;
                var g2 = dashes ? cfShPropertyByMatchOrName(dashes, "ADBE Vector Stroke Gap 2") : null;
                var d3 = dashes ? cfShPropertyByMatchOrName(dashes, "ADBE Vector Stroke Dash 3") : null;
                var g3 = dashes ? cfShPropertyByMatchOrName(dashes, "ADBE Vector Stroke Gap 3") : null;
                var offProp = dashes ? cfShPropertyByMatchOrName(dashes, "ADBE Vector Stroke Offset") : null;
                if (state.dashOn) {
                    if (d1) cfShSetStatic(d1, Math.max(0.1, state.dash));
                    if (g1) cfShSetStatic(g1, Math.max(1, state.gap));
                    if (d2) cfShSetStatic(d2, 0);
                    if (g2) cfShSetStatic(g2, 0);
                    if (d3) cfShSetStatic(d3, 0);
                    if (g3) cfShSetStatic(g3, 0);
                    if (offProp) {
                        if (state.marching && state.marchSpeed !== 0) {
                            cfShSetExpr(offProp, "time * " + cfShExprNum(state.marchSpeed));
                        } else {
                            cfShSetExpr(offProp, "");
                            cfShSetStatic(offProp, 0);
                        }
                    }
                } else {
                    if (d1) cfShSetStatic(d1, 0);
                    if (g1) cfShSetStatic(g1, 0);
                    if (d2) cfShSetStatic(d2, 0);
                    if (g2) cfShSetStatic(g2, 0);
                    if (d3) cfShSetStatic(d3, 0);
                    if (g3) cfShSetStatic(g3, 0);
                    if (offProp) {
                        cfShSetExpr(offProp, "");
                        cfShSetStatic(offProp, 0);
                    }
                }
            }
            /* rebuild CF Arrow groups below any CF Trim Paths operator */
            var items = [];
            for (var pi = 0; pi < le.openPaths.length; pi++) {
                if (state.startStyle !== "none") items.push({ end: "start", style: state.startStyle, sizeFactor: state.size, pathIndex: pi, roundness: state.roundness });
                if (state.endStyle !== "none") items.push({ end: "end", style: state.endStyle, sizeFactor: state.size, pathIndex: pi, roundness: state.roundness });
            }
            var trimName = cfShTrimOpName(root);
            cfShSyncArrows(le, items, le.primaryOrigWidth * scale, trimName);
        }
    }
    function cfArrow(p) {
        var op = p && p.op ? String(p.op) : "begin";
        if (op === "cancel") {
            if (CF_SHAPE_SESSION && CF_SHAPE_SESSION.kind === "arrow") {
                cfShRestoreSession(CF_SHAPE_SESSION);
                CF_SHAPE_SESSION = null;
            }
            return { summary: "" };
        }
        if (op === "preview") {
            var sPrev = CF_SHAPE_SESSION;
            if (!sPrev || sPrev.kind !== "arrow") return cfSuiteFail("End Arrows session is not active. Open the tool again.", "End Arrows");
            try {
                cfShArrowApply(sPrev, cfShArrowState(p), false);
                sPrev.dirty = true;
                return { arrow: { applied: true } };
            } catch (errPrev) {
                return { arrow: { applied: false, message: "End Arrows preview failed: " + String(errPrev) } };
            }
        }
        if (op === "apply") {
            var sApp = CF_SHAPE_SESSION;
            if (!sApp || sApp.kind !== "arrow") return cfSuiteFail("End Arrows session is not active. Open the tool again.", "End Arrows");
            var stateApp = cfShArrowState(p);
            try {
                cfShRestoreSession(sApp);
                CF_SHAPE_SESSION = null;
                app.beginUndoGroup("CF End Arrows");
                var undoOpen = true;
                try {
                    cfShArrowApply(sApp, stateApp, true);
                    app.endUndoGroup();
                    undoOpen = false;
                } catch (eInner) {
                    if (undoOpen) { try { app.endUndoGroup(); } catch (eEnd) {} }
                    throw eInner;
                }
                return { summary: "End Arrows applied to " + sApp.layers.length + " layer" + (sApp.layers.length === 1 ? "" : "s") };
            } catch (errApp) {
                CF_SHAPE_SESSION = null;
                return cfSuiteFail("End Arrows could not finish: " + String(errApp), "End Arrows", cfSuiteErrorDetails(errApp));
            }
        }
        if (op !== "begin") return cfSuiteFail("Unknown End Arrows action.", "End Arrows");

        if (CF_SHAPE_SESSION) { cfShRestoreSession(CF_SHAPE_SESSION); CF_SHAPE_SESSION = null; }
        var found = cfShFindTargetLayers();
        if (found.error) return cfSuiteFail(found.error, "End Arrows");
        var comp = found.comp;
        var session = { kind: "arrow", comp: comp, time: comp.time, layers: [], dirty: false, primaryWidth: 8 };
        var layerCount = 0, strokeCount = 0, demoJoint = "sharp", jointSet = false, i, si;
        var primarySet = false;
        for (i = 0; i < found.layers.length; i++) {
            var le = cfShBuildLayerEntry(found.layers[i]);
            if (!jointSet && le.shapes.length) {
                demoJoint = cfShPathShapesCurved(le.shapes) ? "curved" : "sharp";
                jointSet = true;
            }
            /* End Arrows only makes sense on layers that actually have a stroke */
            if (!le.strokeInfos.length) continue;
            var root = cfShRoot(le.layer);
            for (si = 0; si < le.strokeInfos.length; si++) {
                var sPath = le.strokeInfos[si].path;
                var stroke = cfShResolvePath(root, sPath);
                if (!stroke) continue;
                var wIdx = cfShChildIndexByMatch(stroke, "ADBE Vector Stroke Width");
                if (wIdx > 0) cfShTouch(le, sPath.concat([wIdx]));
                var capIdx = cfShChildIndexByMatch(stroke, "ADBE Vector Stroke Line Cap");
                if (capIdx > 0) cfShTouch(le, sPath.concat([capIdx]));
                var dashesIdx = cfShChildIndexByMatch(stroke, "ADBE Vector Stroke Dashes");
                if (dashesIdx > 0) {
                    var dashesPath = sPath.concat([dashesIdx]);
                    var dashesNode = cfShResolvePath(root, dashesPath);
                    var dashNames = [
                        "ADBE Vector Stroke Dash 1", "ADBE Vector Stroke Gap 1", "ADBE Vector Stroke Dash 2",
                        "ADBE Vector Stroke Gap 2", "ADBE Vector Stroke Dash 3", "ADBE Vector Stroke Gap 3",
                        "ADBE Vector Stroke Offset"
                    ];
                    for (var di = 0; di < dashNames.length; di++) {
                        var dcIdx = cfShChildIndexByMatch(dashesNode, dashNames[di]);
                        if (dcIdx > 0) {
                            var dcPath = dashesPath.concat([dcIdx]);
                            cfShTouch(le, dcPath);
                            var dcProp = cfShResolvePath(root, dcPath);
                            if (cfShDashPropRevealed(dcProp, dashNames[di])) le.dashExisting[dashesPath.join(".") + "|" + dashNames[di]] = true;
                        }
                    }
                }
            }
            if (!primarySet) { session.primaryWidth = le.primaryOrigWidth; primarySet = true; }
            strokeCount += le.strokeInfos.length;
            session.layers.push(le);
            layerCount++;
        }
        if (!layerCount) return cfSuiteFail("Select one or more stroked shape layers.", "End Arrows");
        CF_SHAPE_SESSION = session;

        var init = {
            layerCount: layerCount, strokeCount: strokeCount, skipped: found.skipped, demoJoint: demoJoint,
            strokeWidth: Math.round(session.primaryWidth * 10) / 10,
            startStyle: "none", endStyle: "Triangle", size: 4, roundness: 50,
            dashOn: false, dash: 13, gap: 15, cap: "butt", marching: false, marchSpeed: 40
        };
        for (i = 0; i < session.layers.length; i++) {
            if (session.layers[i].arrows.length) {
                var hasStart = false, hasEnd = false, roundnessSet = false;
                for (si = 0; si < session.layers[i].arrows.length; si++) {
                    var a = session.layers[i].arrows[si];
                    if (a.end === "start" && !hasStart) { init.startStyle = a.style; hasStart = true; }
                    if (a.end === "end" && !hasEnd) { init.endStyle = a.style; hasEnd = true; }
                    if (a.style === "Rounded Triangle" && !roundnessSet && a.roundness !== undefined) {
                        init.roundness = cfShClamp(a.roundness, 0, 100);
                        roundnessSet = true;
                    }
                    if (si === 0) {
                        var sz = Math.round(a.sizeFactor * 2) / 2;
                        init.size = Math.max(1, Math.min(20, sz > 0 ? sz : 4));
                    }
                }
                if (!hasStart) init.startStyle = "none";
                if (!hasEnd) init.endStyle = "none";
                break;
            }
        }
        var firstStroke0 = null;
        for (i = 0; i < session.layers.length && !firstStroke0; i++) {
            if (session.layers[i].strokeInfos.length) firstStroke0 = cfShResolvePath(cfShRoot(session.layers[i].layer), session.layers[i].strokeInfos[0].path);
        }
        if (firstStroke0) {
            var strokes0 = null, dashes0 = cfShDashesGroup(firstStroke0);
            var d1v = dashes0 ? cfShGet(cfShFindChild(dashes0, "ADBE Vector Stroke Dash 1")) : undefined;
            var g1v = dashes0 ? cfShGet(cfShFindChild(dashes0, "ADBE Vector Stroke Gap 1")) : undefined;
            var dash1 = cfShNumOr(d1v, 0), gap1 = cfShNumOr(g1v, 15);
            if (dash1 > 0.001) {
                init.dashOn = true;
                init.dash = Math.min(1000, Math.max(0.1, Math.round(dash1 * 10) / 10));
                init.gap = Math.min(1000, Math.max(1, Math.round(gap1)));
            }
            var capVal0 = 1;
            try { capVal0 = Math.round(Number(cfShGet(cfShFindChild(firstStroke0, "ADBE Vector Stroke Line Cap")))); } catch (eCap) {}
            init.cap = capVal0 === 2 ? "round" : "butt";
            var offProp0 = dashes0 ? cfShFindChild(dashes0, "ADBE Vector Stroke Offset") : null;
            var sp0 = cfShReadMarchSpeed(offProp0);
            if (Math.abs(sp0) > 0.0001) { init.marching = true; init.marchSpeed = Math.max(-500, Math.min(500, sp0)); }
        }
        return { arrow: init };
    }
