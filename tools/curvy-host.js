/* ============================================================================
   CONTROL FREAKY - CURVY host action (Animate page)
   Applies a simple cubic-bezier curve to selected keyframes as AE temporal
   ease. Curve values are normalized [x1, y1, x2, y2] (0..1). Sections:
   incoming / middle / outgoing around each contiguous selection run.
   ========================================================================== */

    function cfCurvyFail(message, details) {
        cfAlert(message, "Curvy", details || "");
        return { ok: false, error: "" };
    }

    function cfCurvyClamp(v, lo, hi) {
        if (!isFinite(v)) v = lo;
        return Math.max(lo, Math.min(hi, v));
    }

    function cfCurvyIsArray(v) {
        return Object.prototype.toString.call(v) === "[object Array]";
    }

    function cfCurvySanitizeCurve(raw) {
        if (!cfCurvyIsArray(raw) || raw.length < 4) return null;
        var c = [
            Number(raw[0]), Number(raw[1]), Number(raw[2]), Number(raw[3])
        ];
        var i;
        for (i = 0; i < 4; i++) {
            if (!isFinite(c[i])) return null;
        }
        /* x stays inside the unit graph; y may overshoot/undershoot. */
        c[0] = cfCurvyClamp(c[0], 0, 1);
        c[1] = cfCurvyClamp(c[1], -2, 3);
        c[2] = cfCurvyClamp(c[2], 0, 1);
        c[3] = cfCurvyClamp(c[3], -2, 3);
        return c;
    }

    /* Convert cubic-bezier(x1,y1,x2,y2) to AE temporal-ease terms:
       outgoing/incoming influence (% of segment) and relative speed
       (1 = segment average speed). Linear-equivalent curves use LINEAR. */
    function cfCurvySpec(curve) {
        var x1 = curve[0], y1 = curve[1], x2 = curve[2], y2 = curve[3];
        var linear = Math.abs(y1 - x1) <= 0.0001 && Math.abs(y2 - x2) <= 0.0001;
        var x1e = cfCurvyClamp(x1, 0.001, 1);
        var x2e = cfCurvyClamp(x2, 0, 0.999);
        var outInfluence = x1e * 100;
        var inInfluence = (1 - x2e) * 100;
        var outRel = linear ? 1 : y1 / x1e;
        var inRel = linear ? 1 : (1 - y2) / (1 - x2e);
        return {
            linear: linear,
            outInfluence: cfCurvyClamp(outInfluence, 0.1, 100),
            inInfluence: cfCurvyClamp(inInfluence, 0.1, 100),
            outRel: outRel,
            inRel: inRel
        };
    }

    function cfCurvySections(p) {
        var s = p && p.sections;
        if (!s || typeof s !== "object") {
            return { incoming: true, middle: true, outgoing: true };
        }
        return {
            incoming: s.incoming !== false && s.incoming !== 0 && s.incoming !== "0",
            middle: s.middle !== false && s.middle !== 0 && s.middle !== "0",
            outgoing: s.outgoing !== false && s.outgoing !== 0 && s.outgoing !== "0"
        };
    }

    function cfCurvyEaseCount(prop, keyIndex, outSide) {
        var arr = null;
        try {
            arr = outSide ? prop.keyOutTemporalEase(keyIndex) : prop.keyInTemporalEase(keyIndex);
        } catch (e) { arr = null; }
        if (arr && arr.length) return arr.length;
        var vt = null;
        try { vt = prop.propertyValueType; } catch (e2) {}
        if (vt === PropertyValueType.TwoD) return 2;
        if (vt === PropertyValueType.ThreeD) return 3;
        return 1;
    }

    function cfCurvyIsSpatial(prop) {
        try {
            return prop.propertyValueType === PropertyValueType.TwoD_SPATIAL ||
                prop.propertyValueType === PropertyValueType.ThreeD_SPATIAL;
        } catch (e) { return false; }
    }

    function cfCurvyPathLength(prop, a, b) {
        var v0 = prop.keyValue(a);
        var v1 = prop.keyValue(b);
        if (!cfCurvyIsArray(v0) || !cfCurvyIsArray(v1)) return null;
        var ot = [], it = [];
        try { ot = prop.keyOutSpatialTangent(a) || []; } catch (e1) { ot = []; }
        try { it = prop.keyInSpatialTangent(b) || []; } catch (e2) { it = []; }
        var n = Math.max(v0.length, v1.length, 2);
        var p0 = [], p1 = [], p2 = [], p3 = [], d;
        for (d = 0; d < n; d++) {
            var a0 = Number(v0[d]) || 0;
            var a3 = Number(v1[d]) || 0;
            p0.push(a0);
            p3.push(a3);
            p1.push(a0 + (Number(ot[d]) || 0));
            p2.push(a3 + (Number(it[d]) || 0));
        }
        var len = 0, prev = null;
        var steps = 64;
        for (var s = 0; s <= steps; s++) {
            var t = s / steps, u = 1 - t;
            var uu = u * u, tt = t * t;
            var b0 = uu * u, b1 = 3 * uu * t, b2 = 3 * u * tt, b3 = tt * t;
            var pt = [];
            for (d = 0; d < n; d++) {
                pt.push(b0 * p0[d] + b1 * p1[d] + b2 * p2[d] + b3 * p3[d]);
            }
            if (prev) {
                var sq = 0;
                for (d = 0; d < n; d++) {
                    var diff = pt[d] - prev[d];
                    sq += diff * diff;
                }
                len += Math.sqrt(sq);
            }
            prev = pt;
        }
        return len;
    }

    /* Average speeds of segment a -> b per ease entry (units/ease dimension). */
    function cfCurvySlopes(prop, a, b) {
        var stretch = 100;
        try {
            var layer = prop.propertyGroup(prop.propertyDepth);
            if (layer && layer.stretch) stretch = layer.stretch;
        } catch (eLayer) { stretch = 100; }
        if (!(stretch > 0)) stretch = 100;
        var dur = (prop.keyTime(b) - prop.keyTime(a)) * 100 / stretch;
        if (!(dur > 0) || !isFinite(dur)) return null;
        var n = Math.max(1, cfCurvyEaseCount(prop, a, true), cfCurvyEaseCount(prop, b, false));
        var v0 = prop.keyValue(a);
        var v1 = prop.keyValue(b);
        var out = [], i;
        if (cfCurvyIsSpatial(prop)) {
            var plen = cfCurvyPathLength(prop, a, b);
            if (plen === null) plen = 0;
            var avg = plen / dur;
            for (i = 0; i < n; i++) out.push(avg);
            return out;
        }
        if (typeof v0 === "number" && typeof v1 === "number") {
            var ds = (v1 - v0) / dur;
            for (i = 0; i < n; i++) out.push(ds);
            return out;
        }
        if (cfCurvyIsArray(v0) && cfCurvyIsArray(v1)) {
            var numeric = true;
            var k;
            for (k = 0; k < v0.length; k++) {
                if (typeof v0[k] !== "number") { numeric = false; break; }
            }
            if (numeric) {
                for (k = 0; k < v1.length; k++) {
                    if (typeof v1[k] !== "number") { numeric = false; break; }
                }
            }
            if (numeric) {
                for (i = 0; i < n; i++) {
                    var x0 = i < v0.length ? v0[i] : 0;
                    var x1 = i < v1.length ? v1[i] : 0;
                    out.push((x1 - x0) / dur);
                }
                return out;
            }
        }
        /* Shape paths, masks, text documents and other custom values ease their
           overall normalized progress (average speed 1/duration). */
        var progress = 1 / dur;
        for (i = 0; i < n; i++) out.push(progress);
        return out;
    }

    function cfCurvyMakeEases(prop, keyIndex, outSide, slopes, rel, influence) {
        var count = cfCurvyEaseCount(prop, keyIndex, outSide);
        var arr = [];
        var inf = cfCurvyClamp(influence, 0.1, 100);
        for (var d = 0; d < count; d++) {
            var base = 0;
            if (slopes && slopes.length) {
                base = slopes[Math.min(d, slopes.length - 1)];
                if (!isFinite(base)) base = 0;
            }
            var speed = rel * base;
            if (!isFinite(speed)) speed = 0;
            arr.push(new KeyframeEase(speed, inf));
        }
        return arr;
    }

    function cfCurvyApply(p) {
        var comp = app.project.activeItem;
        if (!(comp && comp instanceof CompItem)) {
            return cfCurvyFail("Open a composition first.");
        }
        var curve = cfCurvySanitizeCurve(p && p.curve);
        if (!curve) {
            return cfCurvyFail("The Curvy curve is not valid.");
        }
        var spec = cfCurvySpec(curve);
        var sections = cfCurvySections(p);
        if (!sections.incoming && !sections.middle && !sections.outgoing) {
            return cfCurvyFail("Nothing to apply: no section is selected.");
        }

        var props = [];
        try { props = comp.selectedProperties || []; } catch (eProps) { props = []; }
        if (!props.length) {
            var noSelSimple = cfCurvyFail("Select keyframes first.", "Select one or more keyframes in the timeline, then press Apply.");
            noSelSimple.quiet = true;
            return noSelSimple;
        }

        var plans = [];
        var selectedKeyCount = 0;
        var rovingCount = 0;
        var pi, ki;

        for (pi = 0; pi < props.length; pi++) {
            var prop = props[pi];
            if (!prop) continue;
            try {
                if (prop.propertyType !== PropertyType.PROPERTY) continue;
            } catch (eType) { continue; }
            var numKeys = 0;
            try { numKeys = prop.numKeys; } catch (eNum) { numKeys = 0; }
            if (numKeys < 2) continue;
            var bezierOk = true;
            try {
                if (typeof prop.isInterpolationTypeValid === "function") {
                    bezierOk = prop.isInterpolationTypeValid(KeyframeInterpolationType.BEZIER);
                }
            } catch (eValid) { bezierOk = true; }
            if (!bezierOk) continue;
            var sel = [];
            try { sel = prop.selectedKeys || []; } catch (eSel) { sel = []; }
            if (!sel.length) continue;
            selectedKeyCount += sel.length;
            var keys = [];
            var seen = {};
            for (ki = 0; ki < sel.length; ki++) {
                var idx = Math.round(Number(sel[ki]));
                if (!isFinite(idx) || idx < 1 || idx > numKeys) continue;
                if (seen["k" + idx]) continue;
                seen["k" + idx] = true;
                var isRoving = false;
                try { isRoving = !!prop.keyRoving(idx); } catch (eRov) { isRoving = false; }
                if (isRoving) { rovingCount++; continue; }
                keys.push(idx);
            }
            if (!keys.length) continue;
            keys.sort(function (a, b) { return a - b; });

            /* Contiguous runs of selected keys: incoming handle of each run's
               first key, outgoing handle of each run's last key, and middle
               gaps between consecutive keys inside a run. */
            var tasks = [];
            var runs = [];
            var runStart = 0, r;
            for (r = 1; r <= keys.length; r++) {
                if (r === keys.length || keys[r] !== keys[r - 1] + 1) {
                    runs.push({ start: keys[runStart], end: keys[r - 1], keys: keys.slice(runStart, r) });
                    runStart = r;
                }
            }
            for (r = 0; r < runs.length; r++) {
                var run = runs[r];
                if (sections.incoming && run.start > 1) {
                    tasks.push({ key: run.start, side: "in", a: run.start - 1, b: run.start, rel: spec.inRel, influence: spec.inInfluence });
                }
                if (sections.outgoing && run.end < numKeys) {
                    tasks.push({ key: run.end, side: "out", a: run.end, b: run.end + 1, rel: spec.outRel, influence: spec.outInfluence });
                }
                if (sections.middle) {
                    for (ki = 0; ki + 1 < run.keys.length; ki++) {
                        var kA = run.keys[ki], kB = run.keys[ki + 1];
                        tasks.push({ key: kA, side: "out", a: kA, b: kB, rel: spec.outRel, influence: spec.outInfluence });
                        tasks.push({ key: kB, side: "in", a: kA, b: kB, rel: spec.inRel, influence: spec.inInfluence });
                    }
                }
            }
            if (!tasks.length) continue;

            /* Measure slopes before changing any keyframe. */
            var byKey = {};
            var slopeCache = {};
            var validTasks = 0;
            for (ki = 0; ki < tasks.length; ki++) {
                var task = tasks[ki];
                var segId = task.a + ":" + task.b;
                var slopes;
                if (Object.prototype.hasOwnProperty.call(slopeCache, segId)) {
                    slopes = slopeCache[segId];
                } else {
                    slopes = cfCurvySlopes(prop, task.a, task.b);
                    slopeCache[segId] = slopes;
                }
                if (!slopes && !spec.linear) continue;
                if (!slopes && spec.linear) slopes = [];
                task.slopes = slopes;
                var keyId = "k" + task.key;
                if (!byKey[keyId]) byKey[keyId] = { key: task.key, inTask: null, outTask: null };
                if (task.side === "in") byKey[keyId].inTask = task;
                else byKey[keyId].outTask = task;
                validTasks++;
            }
            if (!validTasks) continue;
            plans.push({ prop: prop, byKey: byKey, taskCount: validTasks, selectedKeys: keys.slice(0) });
        }

        if (!selectedKeyCount) {
            var noSelSimple2 = cfCurvyFail("Select keyframes first.", "Select one or more keyframes in the timeline, then press Apply.");
            noSelSimple2.quiet = true;
            return noSelSimple2;
        }
        if (!plans.length) {
            if (rovingCount > 0 && rovingCount >= selectedKeyCount) {
                return cfCurvyFail("Selected keyframes are roving.", "Rove Across Time keys pass speed straight through; turn off Roving on the keyframes you want to ease.");
            }
            var onlyIn = sections.incoming && !sections.middle && !sections.outgoing;
            var onlyMid = !sections.incoming && sections.middle && !sections.outgoing;
            var onlyOut = !sections.incoming && !sections.middle && sections.outgoing;
            if (onlyIn) {
                return cfCurvyFail("Curve in needs an unselected key before the selected keyframes.", "Select keyframes that have at least one unselected key just before them, or apply with no modifier to ease every section.");
            }
            if (onlyMid) {
                return cfCurvyFail("Curve mid needs two adjacent selected keyframes.", "Select at least two adjacent keyframes, or apply with no modifier to ease every section.");
            }
            if (onlyOut) {
                return cfCurvyFail("Curve out needs an unselected key after the selected keyframes.", "Select keyframes that have at least one unselected key just after them, or apply with no modifier to ease every section.");
            }
            return cfCurvyFail("No keyframes to ease in the chosen section.", "Select more keyframes or apply with no modifier to ease every section.");
        }

        var easedKeys = 0;
        var easedProperties = 0;
        app.beginUndoGroup("Apply Curvy Ease");
        try {
            for (pi = 0; pi < plans.length; pi++) {
                var plan = plans[pi];
                var pr = plan.prop;
                var keyNames = [];
                var kn;
                for (kn in plan.byKey) {
                    if (Object.prototype.hasOwnProperty.call(plan.byKey, kn)) keyNames.push(kn);
                }
                keyNames.sort(function (a, b) {
                    return Number(a.slice(1)) - Number(b.slice(1));
                });
                for (var q = 0; q < keyNames.length; q++) {
                    var entry = plan.byKey[keyNames[q]];
                    var k = entry.key;
                    var inTask = entry.inTask;
                    var outTask = entry.outTask;
                    var inType = null, outType = null;
                    try {
                        inType = pr.keyInInterpolationType(k);
                        outType = pr.keyOutInterpolationType(k);
                    } catch (eIt) { continue; }
                    var inEase = null, outEase = null;
                    try {
                        inEase = pr.keyInTemporalEase(k);
                        outEase = pr.keyOutTemporalEase(k);
                    } catch (eEase) { inEase = null; outEase = null; }

                    var newIn = inEase;
                    var newOut = outEase;
                    var newInType = inType;
                    var newOutType = outType;
                    var anyBezier = false;

                    if (inTask) {
                        if (spec.linear) {
                            newInType = KeyframeInterpolationType.LINEAR;
                        } else {
                            newInType = KeyframeInterpolationType.BEZIER;
                            newIn = cfCurvyMakeEases(pr, k, false, inTask.slopes, inTask.rel, inTask.influence);
                            anyBezier = true;
                        }
                    }
                    if (outTask) {
                        if (spec.linear) {
                            newOutType = KeyframeInterpolationType.LINEAR;
                        } else {
                            newOutType = KeyframeInterpolationType.BEZIER;
                            newOut = cfCurvyMakeEases(pr, k, true, outTask.slopes, outTask.rel, outTask.influence);
                            anyBezier = true;
                        }
                    }

                    var wasContinuous = false;
                    try {
                        if (typeof pr.keyTemporalContinuous === "function" && pr.keyTemporalContinuous(k)) wasContinuous = true;
                    } catch (eCont) { wasContinuous = false; }
                    if (wasContinuous) {
                        try { pr.setTemporalContinuousAtKey(k, false); } catch (eSetCont) {}
                    }

                    if (anyBezier && newIn && newOut) {
                        pr.setTemporalEaseAtKey(k, newIn, newOut);
                    }
                    if (newInType !== inType || newOutType !== outType || (inTask || outTask)) {
                        pr.setInterpolationTypeAtKey(k, newInType, newOutType);
                    }
                    easedKeys++;
                }
                if (keyNames.length) easedProperties++;
            }
        } catch (err) {
            try { app.endUndoGroup(); } catch (endErr) {}
            var msg = err && err.message ? String(err.message) : String(err);
            return cfCurvyFail("Curvy could not apply to all selected keyframes.", msg);
        }
        try { app.endUndoGroup(); } catch (endErr2) {}
        for (pi = 0; pi < plans.length; pi++) {
            cfCurvySetKeySelection(plans[pi].prop, plans[pi].selectedKeys || []);
        }

        var summary = "Curvy applied to " + easedKeys + " keyframe" + (easedKeys === 1 ? "" : "s");
        if (rovingCount > 0) summary += " · skipped " + rovingCount + " roving";
        return { summary: summary, eased: easedKeys, properties: easedProperties, skippedRoving: rovingCount };
    }

    /* ==========================================================================
       Multi-keyframe ("Extended") Curvy curve
       --------------------------------------------------------------
       nodes: ordered [{ t, v, hi:[dx,dy], ho:[dx,dy] }] with fixed anchors
       (0,0) and (1,1). The first and last selected keys are anchors; all
       existing keys strictly between them are replaced by one key per
       internal node. Each sub-segment becomes an AE temporal ease; spatial
       properties also get explicit motion-path tangents along the original
       anchor path (with tangent-continuous extrapolation for overshoot).
       ========================================================================== */

    function cfCurvyPropLabel(prop, index) {
        var name = "";
        try { name = prop.name; } catch (eName) { name = ""; }
        if (!name) name = "Property " + (index + 1);
        return String(name);
    }

    function cfCurvyHandleArray(raw) {
        if (!cfCurvyIsArray(raw) || raw.length < 2) return [0, 0];
        var a = Number(raw[0]), b = Number(raw[1]);
        if (!isFinite(a)) a = 0;
        if (!isFinite(b)) b = 0;
        return [a, b];
    }

    function cfCurvyMultiClampHandles(list) {
        var n = list.length, i;
        for (i = 0; i < n; i++) {
            var nd = list[i];
            if (i === 0) {
                nd.hi = [0, 0];
            } else {
                var prevDt = Math.max(1e-5, nd.t - list[i - 1].t);
                nd.hi[0] = cfCurvyClamp(nd.hi[0], 0, prevDt * 0.95);
                var inTip = cfCurvyClamp(nd.v - nd.hi[1], -2.2, 3.2);
                nd.hi[1] = nd.v - inTip;
            }
            if (i === n - 1) {
                nd.ho = [0, 0];
            } else {
                var nextDt = Math.max(1e-5, list[i + 1].t - nd.t);
                nd.ho[0] = cfCurvyClamp(nd.ho[0], 0, nextDt * 0.95);
                var outTip = cfCurvyClamp(nd.v + nd.ho[1], -2.2, 3.2);
                nd.ho[1] = outTip - nd.v;
            }
        }
    }

    function cfCurvyMultiSanitize(raw) {
        if (!cfCurvyIsArray(raw) || raw.length < 2 || raw.length > 12) return null;
        var out = [], i;
        for (i = 0; i < raw.length; i++) {
            var n = raw[i];
            if (!n || typeof n !== "object") return null;
            var t = Number(n.t), v = Number(n.v);
            if (!isFinite(t) || !isFinite(v)) return null;
            out.push({
                t: cfCurvyClamp(t, 0, 1),
                v: cfCurvyClamp(v, -2, 3),
                hi: cfCurvyHandleArray(n.hi),
                ho: cfCurvyHandleArray(n.ho)
            });
        }
        out.sort(function (a, b) { return a.t - b.t; });
        out[0].t = 0;
        out[0].v = 0;
        out[0].hi = [0, 0];
        out[out.length - 1].t = 1;
        out[out.length - 1].v = 1;
        out[out.length - 1].ho = [0, 0];
        for (i = 1; i < out.length; i++) {
            if (!(out[i].t > out[i - 1].t + 1e-4)) return null;
            if (out[i].hi[0] < 0) out[i].hi[0] = 0;
            if (out[i].ho[0] < 0) out[i].ho[0] = 0;
        }
        cfCurvyMultiClampHandles(out);
        return out;
    }

    /* One sub-segment as a unit cubic-bezier. Local y values may leave 0..1
       (overshoot / anticipation / back handles) and are kept finite. */
    function cfCurvyMultiSegSpec(a, b) {
        var dt = b.t - a.t;
        if (!(dt > 1e-6)) return null;
        var dv = b.v - a.v;
        var x1 = cfCurvyClamp(a.ho[0] / dt, 0.001, 0.999);
        var x2 = cfCurvyClamp(1 - b.hi[0] / dt, 0.001, 0.999);
        var den = dv;
        if (Math.abs(den) < 1e-4) den = den < 0 ? -1e-4 : 1e-4;
        var y1 = cfCurvyClamp(a.ho[1] / den, -6, 7);
        var y2 = cfCurvyClamp(1 - b.hi[1] / den, -6, 7);
        var linear = Math.abs(y1 - x1) <= 1e-4 && Math.abs(y2 - x2) <= 1e-4;
        return {
            linear: linear,
            outInfluence: cfCurvyClamp(x1 * 100, 0.1, 100),
            inInfluence: cfCurvyClamp((1 - x2) * 100, 0.1, 100),
            outRel: linear ? 1 : y1 / x1,
            inRel: linear ? 1 : (1 - y2) / (1 - x2)
        };
    }

    function cfCurvyNumericArray(v) {
        if (!cfCurvyIsArray(v) || !v.length) return false;
        for (var i = 0; i < v.length; i++) {
            if (typeof v[i] !== "number" || !isFinite(v[i])) return false;
        }
        return true;
    }

    function cfCurvyShapeValue(v) {
        if (!v || typeof v !== "object" || cfCurvyIsArray(v)) return false;
        var verts = null;
        try { verts = v.vertices; } catch (e1) { verts = null; }
        if (!verts) return false;
        try { return typeof verts.length === "number"; } catch (e2) { return false; }
    }

    function cfCurvyTextValue(v) {
        if (!v || typeof v !== "object" || cfCurvyIsArray(v)) return false;
        try { if (typeof v.text === "string") return true; } catch (e1) {}
        try { if (typeof v.font === "string") return true; } catch (e2) {}
        return false;
    }

    function cfCurvyShapeArrays(v) {
        var verts = [], ins = [], outs = [];
        var closed = false;
        try { verts = v.vertices || []; } catch (e1) { verts = []; }
        try { ins = v.inTangents || []; } catch (e2) { ins = []; }
        try { outs = v.outTangents || []; } catch (e3) { outs = []; }
        try { closed = !!v.closed; } catch (e4) { closed = false; }
        return { vertices: verts, inTangents: ins, outTangents: outs, closed: closed };
    }

    function cfCurvyShapePoint(a, b, prog) {
        var ax = Number(a && a.length > 0 ? a[0] : 0) || 0;
        var ay = Number(a && a.length > 1 ? a[1] : 0) || 0;
        var bx = Number(b && b.length > 0 ? b[0] : 0) || 0;
        var by = Number(b && b.length > 1 ? b[1] : 0) || 0;
        return [ax + prog * (bx - ax), ay + prog * (by - ay)];
    }

    function cfCurvyShapeAt(sa, sb, prog) {
        var n = sa.vertices.length;
        var verts = [], ins = [], outs = [];
        for (var i = 0; i < n; i++) {
            verts.push(cfCurvyShapePoint(sa.vertices[i], sb.vertices[i], prog));
            var ai = i < sa.inTangents.length ? sa.inTangents[i] : null;
            var bi = i < sb.inTangents.length ? sb.inTangents[i] : null;
            ins.push(cfCurvyShapePoint(ai, bi, prog));
            var ao = i < sa.outTangents.length ? sa.outTangents[i] : null;
            var bo = i < sb.outTangents.length ? sb.outTangents[i] : null;
            outs.push(cfCurvyShapePoint(ao, bo, prog));
        }
        var sh = new Shape();
        sh.vertices = verts;
        sh.inTangents = ins;
        sh.outTangents = outs;
        sh.closed = sa.closed;
        return sh;
    }

    function cfCurvyIsColorProp(prop) {
        try {
            return prop.propertyValueType === PropertyValueType.COLOR;
        } catch (e) { return false; }
    }

    /* --- Spatial path sampling (arc-length progress -> cubic parameter u) --- */
    function cfCurvySpatialPath(prop, kA, kB) {
        var v0 = prop.keyValue(kA);
        var v1 = prop.keyValue(kB);
        if (!cfCurvyNumericArray(v0) || !cfCurvyNumericArray(v1)) return null;
        var dims = Math.max(v0.length, v1.length);
        var ot = [], it = [];
        try { ot = prop.keyOutSpatialTangent(kA) || []; } catch (e1) { ot = []; }
        try { it = prop.keyInSpatialTangent(kB) || []; } catch (e2) { it = []; }
        var C0 = [], C1 = [], C2 = [], C3 = [], d;
        for (d = 0; d < dims; d++) {
            var a0 = d < v0.length ? Number(v0[d]) : 0;
            var a3 = d < v1.length ? Number(v1[d]) : 0;
            if (!isFinite(a0)) a0 = 0;
            if (!isFinite(a3)) a3 = 0;
            var otd = d < ot.length ? Number(ot[d]) : 0;
            var itd = d < it.length ? Number(it[d]) : 0;
            if (!isFinite(otd)) otd = 0;
            if (!isFinite(itd)) itd = 0;
            C0.push(a0);
            C3.push(a3);
            C1.push(a0 + otd);
            C2.push(a3 + itd);
        }

        function pointAt(u) {
            var uu = 1 - u;
            var b0 = uu * uu * uu;
            var b1 = 3 * uu * uu * u;
            var b2 = 3 * uu * u * u;
            var b3 = u * u * u;
            var pt = [];
            for (var q = 0; q < dims; q++) {
                pt.push(b0 * C0[q] + b1 * C1[q] + b2 * C2[q] + b3 * C3[q]);
            }
            return pt;
        }
        function derivAt(u) {
            var uu = 1 - u;
            var d0 = 3 * uu * uu;
            var d1 = 6 * uu * u;
            var d2 = 3 * u * u;
            var out = [];
            for (var q = 0; q < dims; q++) {
                out.push(d0 * (C1[q] - C0[q]) + d1 * (C2[q] - C1[q]) + d2 * (C3[q] - C2[q]));
            }
            return out;
        }
        function vecLen(arr) {
            var s = 0;
            for (var q = 0; q < arr.length; q++) s += arr[q] * arr[q];
            return Math.sqrt(s);
        }
        function vecSub(a, b) {
            var out = [];
            for (var q = 0; q < a.length; q++) out.push(a[q] - b[q]);
            return out;
        }
        function vecScale(a, f) {
            var out = [];
            for (var q = 0; q < a.length; q++) out.push(a[q] * f);
            return out;
        }
        function unit(arr) {
            var len = vecLen(arr);
            var out = [];
            for (var q = 0; q < arr.length; q++) out.push(len > 1e-12 ? arr[q] / len : 0);
            return out;
        }

        var STEPS = 160;
        var cum = [0];
        var prevPt = pointAt(0);
        var samples = [prevPt];
        var i;
        for (i = 1; i <= STEPS; i++) {
            var curPt = pointAt(i / STEPS);
            samples.push(curPt);
            var diff = vecSub(curPt, prevPt);
            cum.push(cum[i - 1] + vecLen(diff));
            prevPt = curPt;
        }
        var totalLen = cum[STEPS];
        var d0vec = derivAt(0);
        var d1vec = derivAt(1);
        var d0len = vecLen(d0vec);
        var d1len = vecLen(d1vec);
        var startUnit = unit(d0len > 1e-9 ? d0vec : vecSub(samples[1], samples[0]));
        var endUnit = unit(d1len > 1e-9 ? d1vec : vecSub(samples[STEPS], samples[STEPS - 1]));

        function arcU(prog) {
            if (!(totalLen > 1e-12)) return prog;
            var target = prog * totalLen;
            var lo = 0, hi = STEPS;
            while (lo + 1 < hi) {
                var mid = (lo + hi) >> 1;
                if (cum[mid] <= target) lo = mid; else hi = mid;
            }
            var span = cum[hi] - cum[lo];
            var f = span > 1e-12 ? (target - cum[lo]) / span : 0;
            if (f < 0) f = 0;
            if (f > 1) f = 1;
            return (lo + f) / STEPS;
        }

        /* Returns point, cubic parameter u and whether the cubic derivative is usable. */
        function sample(prog) {
            if (prog === 0) return { value: pointAt(0), u: 0, ok: true };
            if (prog === 1) return { value: pointAt(1), u: 1, ok: true };
            if (prog > 1) {
                if (d1len > 1e-9 && totalLen > 1e-12) {
                    var uOver = 1 + (prog - 1) * totalLen / d1len;
                    return { value: pointAt(uOver), u: uOver, ok: true };
                }
                return { value: vecAdd(pointAt(1), vecScale(endUnit, (prog - 1) * totalLen)), u: 1, ok: false };
            }
            if (prog < 0) {
                if (d0len > 1e-9 && totalLen > 1e-12) {
                    var uUnder = prog * totalLen / d0len;
                    return { value: pointAt(uUnder), u: uUnder, ok: true };
                }
                return { value: vecAdd(pointAt(0), vecScale(startUnit, prog * totalLen)), u: 0, ok: false };
            }
            var u = arcU(prog);
            return { value: pointAt(u), u: u, ok: true };
        }
        function vecAdd(a, b) {
            var out = [];
            for (var q = 0; q < a.length; q++) out.push(a[q] + b[q]);
            return out;
        }

        var origIn = [], origOut = [];
        try { origIn = prop.keyInSpatialTangent(kA) || []; } catch (e3) { origIn = []; }
        try { origOut = prop.keyOutSpatialTangent(kB) || []; } catch (e4) { origOut = []; }
        function cleanTangent(arr, fallback) {
            if (!cfCurvyIsArray(arr) || !arr.length) return fallback;
            var out = [];
            for (var q = 0; q < dims; q++) {
                var val = q < arr.length ? Number(arr[q]) : 0;
                if (!isFinite(val)) val = 0;
                out.push(val);
            }
            return out;
        }
        var zeroVec = [];
        for (d = 0; d < dims; d++) zeroVec.push(0);

        return {
            dims: dims,
            sample: sample,
            pointAt: pointAt,
            derivAt: derivAt,
            vecScale: vecScale,
            vecSub: vecSub,
            zeroVec: zeroVec,
            anchorIn: cleanTangent(origIn, zeroVec),
            anchorOut: cleanTangent(origOut, zeroVec)
        };
    }

    function cfCurvySpatialNodes(sp, nodes) {
        var n = nodes.length, i;
        var samples = [];
        for (i = 0; i < n; i++) samples.push(sp.sample(nodes[i].v));
        var inT = [], outT = [];
        for (i = 0; i < n; i++) {
            inT.push(null);
            outT.push(null);
        }
        for (i = 0; i < n - 1; i++) {
            var a = samples[i], b = samples[i + 1];
            var outVec, inVec;
            if (a.ok && b.ok) {
                var du = b.u - a.u;
                outVec = sp.vecScale(sp.derivAt(a.u), du / 3);
                inVec = sp.vecScale(sp.derivAt(b.u), -du / 3);
            } else {
                var diff = sp.vecSub(b.value, a.value);
                outVec = sp.vecScale(diff, 1 / 3);
                inVec = sp.vecScale(diff, -1 / 3);
            }
            outT[i] = outVec;
            inT[i + 1] = inVec;
        }
        return {
            values: samples,
            inT: inT,
            outT: outT,
            anchorIn: sp.anchorIn,
            anchorOut: sp.anchorOut
        };
    }

    /* --- Per-property planning (no writes yet) --- */
    function cfCurvyMultiPlanProp(prop, label, keys, nodes) {
        var kA = keys[0], kB = keys[keys.length - 1];
        var vA, vB;
        try {
            vA = prop.keyValue(kA);
            vB = prop.keyValue(kB);
        } catch (eVal) {
            return { skip: label + " skipped: its keyframe values could not be read." };
        }
        var n = nodes.length, i;
        var spatial = cfCurvyIsSpatial(prop);
        var color = cfCurvyIsColorProp(prop);
        var plan = { prop: prop, label: label, kA: kA, kB: kB, inserted: n - 2, replaced: kB - kA - 1, values: null, kind: "", spatial: null };

        if (typeof vA === "number" && typeof vB === "number") {
            if (!isFinite(vA) || !isFinite(vB)) return { skip: label + " skipped: its keyframe values are not finite." };
            plan.kind = "scalar";
            plan.values = [];
            for (i = 0; i < n; i++) plan.values.push(vA + nodes[i].v * (vB - vA));
            return { plan: plan };
        }

        if (spatial) {
            if (!cfCurvyNumericArray(vA) || !cfCurvyNumericArray(vB)) {
                return { skip: label + " skipped: its spatial keyframe values are not numeric." };
            }
            var sp = cfCurvySpatialPath(prop, kA, kB);
            if (!sp) return { skip: label + " skipped: its spatial motion path could not be read." };
            var spNodes = cfCurvySpatialNodes(sp, nodes);
            plan.kind = "spatial";
            plan.spatial = spNodes;
            plan.values = [];
            for (i = 0; i < n; i++) plan.values.push(spNodes.values[i].value);
            return { plan: plan };
        }

        if (cfCurvyNumericArray(vA) && cfCurvyNumericArray(vB)) {
            if (vA.length !== vB.length) {
                return { skip: label + " skipped: its anchor keyframes have different value dimensions." };
            }
            var dims = vA.length;
            plan.kind = "array";
            plan.values = [];
            for (i = 0; i < n; i++) {
                var p = nodes[i].v;
                var arr = [];
                for (var d = 0; d < dims; d++) {
                    var val = vA[d] + p * (vB[d] - vA[d]);
                    if (color) val = cfCurvyClamp(val, 0, 1);
                    arr.push(val);
                }
                plan.values.push(arr);
            }
            return { plan: plan };
        }

        if (cfCurvyShapeValue(vA) && cfCurvyShapeValue(vB)) {
            var sa = cfCurvyShapeArrays(vA);
            var sb = cfCurvyShapeArrays(vB);
            if (sa.vertices.length !== sb.vertices.length) {
                return { skip: label + " skipped: Shape/Mask Path vertex counts differ between the anchor keyframes (" + sa.vertices.length + " vs " + sb.vertices.length + ")." };
            }
            if (!sa.vertices.length) {
                return { skip: label + " skipped: its Shape/Mask Path has no vertices to interpolate." };
            }
            try {
                plan.kind = "shape";
                plan.values = [];
                for (i = 0; i < n; i++) plan.values.push(cfCurvyShapeAt(sa, sb, nodes[i].v));
            } catch (eShape) {
                return { skip: label + " skipped: its Shape/Mask Path values could not be interpolated." };
            }
            return { plan: plan };
        }

        if (cfCurvyTextValue(vA) || cfCurvyTextValue(vB)) {
            return { skip: label + " skipped: text values can't be interpolated by a Multi curve (use Simple mode for text)." };
        }
        return { skip: label + " skipped: Multi curves support numeric, spatial, color/slider and Shape/Mask Path keyframes only." };
    }

    function cfCurvySpeedsFromFactors(factors, slope, durTotal) {
        var out = [];
        var safeSlope = isFinite(slope) ? slope : 0;
        var safeDur = durTotal > 1e-9 ? durTotal : 1e-9;
        for (var d = 0; d < factors.length; d++) {
            var f = Number(factors[d]);
            if (!isFinite(f)) f = 0;
            var sp = f * safeSlope / safeDur;
            if (!isFinite(sp)) sp = 0;
            out.push(sp);
        }
        return out;
    }

    function cfCurvyMakeEasesFromSpeeds(prop, keyIndex, outSide, speeds, influence) {
        var count = cfCurvyEaseCount(prop, keyIndex, outSide);
        var arr = [];
        var inf = cfCurvyClamp(influence, 0.1, 100);
        for (var d = 0; d < count; d++) {
            var base = 0;
            if (speeds && speeds.length) {
                base = speeds[Math.min(d, speeds.length - 1)];
                if (!isFinite(base)) base = 0;
            }
            arr.push(new KeyframeEase(base, inf));
        }
        return arr;
    }

    /* --- Per-property writes (inside the undo group) --- */
    function cfCurvyMultiApplyPlan(plan, nodes) {
        var prop = plan.prop, kA = plan.kA, kB = plan.kB;
        var n = nodes.length, i;
        var tA = prop.keyTime(kA);
        var tB = prop.keyTime(kB);
        var needInterior = n - 2;
        var existingInterior = kB - kA - 1;
        var lastAnchor = kA + n - 1;
        var targetTimes = [];
        for (i = 1; i < n - 1; i++) {
            targetTimes.push(tA + nodes[i].t * (tB - tA));
        }
        /* Reuse existing interior keys when the span already has one key per
           node at the same times (repeated auto-apply / copied-ease loads).
           Removing and re-adding keys on every apply clears AE's timeline key
           selection, which stopped continuous auto-apply on the first drag. */
        var reuseInterior = (existingInterior === needInterior);
        if (reuseInterior) {
            var timeTol = 0.0005;
            for (i = 0; i < needInterior; i++) {
                if (Math.abs(prop.keyTime(kA + 1 + i) - targetTimes[i]) > timeTol) {
                    reuseInterior = false;
                    break;
                }
            }
        }
        var nodeKeys = [kA];
        if (reuseInterior) {
            for (i = 0; i < needInterior; i++) {
                var existingKey = kA + 1 + i;
                if (typeof prop.setValueAtKey === "function") {
                    prop.setValueAtKey(existingKey, plan.values[i + 1]);
                }
                nodeKeys.push(existingKey);
            }
            plan.inserted = 0;
            plan.replaced = needInterior;
        } else {
            for (i = kB - 1; i > kA; i--) {
                prop.removeKey(i);
            }
            for (i = 1; i < n - 1; i++) {
                var added = prop.addKey(targetTimes[i - 1]);
                if (typeof prop.setValueAtKey === "function") {
                    prop.setValueAtKey(added, plan.values[i]);
                }
                nodeKeys.push(added);
            }
        }
        var stretch = 100;
        try {
            var layer = prop.propertyGroup(prop.propertyDepth);
            if (layer && layer.stretch) stretch = layer.stretch;
        } catch (eStretch) { stretch = 100; }
        if (!(stretch > 0)) stretch = 100;
        var durTotal = (tB - tA) * 100 / stretch;
        if (!(durTotal > 1e-9)) durTotal = 1e-9;

        /* Absolute speed factors: dP/dt = factor * (d graph v / dt).
           Using anchor value deltas (or anchor path length for spatial) gives
           correct non-zero speeds even between keys with equal values. */
        var factors;
        if (plan.kind === "spatial") {
            var pathLen = cfCurvyPathLength(prop, kA, lastAnchor);
            if (pathLen === null || !isFinite(pathLen)) pathLen = 0;
            factors = [pathLen];
        } else if (plan.kind === "shape") {
            factors = [1];
        } else if (plan.kind === "array") {
            factors = [];
            var av = prop.keyValue(kA), bv = prop.keyValue(lastAnchor);
            if (cfCurvyNumericArray(av) && cfCurvyNumericArray(bv)) {
                var adims = Math.max(av.length, bv.length);
                for (var ad = 0; ad < adims; ad++) {
                    var x0 = ad < av.length ? Number(av[ad]) : 0;
                    var x1v = ad < bv.length ? Number(bv[ad]) : 0;
                    if (!isFinite(x0)) x0 = 0;
                    if (!isFinite(x1v)) x1v = 0;
                    factors.push(x1v - x0);
                }
            }
            if (!factors.length) factors = [0];
        } else {
            var sv0 = Number(prop.keyValue(kA)), sv1 = Number(prop.keyValue(lastAnchor));
            if (!isFinite(sv0)) sv0 = 0;
            if (!isFinite(sv1)) sv1 = 0;
            factors = [sv1 - sv0];
        }

        /* (Interior keys were written above; the last anchor now sits at lastAnchor.) */
        nodeKeys.push(lastAnchor);
        plan.selFrom = kA;
        plan.selTo = lastAnchor;

        var byKey = {};
        function entry(k) {
            var id = "k" + k;
            if (!byKey[id]) byKey[id] = { key: k, inTask: null, outTask: null };
            return byKey[id];
        }
        for (i = 0; i < n - 1; i++) {
            var spec = cfCurvyMultiSegSpec(nodes[i], nodes[i + 1]);
            if (!spec) continue;
            var ka = nodeKeys[i], kb = nodeKeys[i + 1];
            var A = nodes[i], B = nodes[i + 1];
            var outSpeeds = null, inSpeeds = null;
            if (!spec.linear) {
                var outSlope = A.ho[0] > 1e-7 ? A.ho[1] / A.ho[0] : 0;
                var inSlope = B.hi[0] > 1e-7 ? B.hi[1] / B.hi[0] : 0;
                outSpeeds = cfCurvySpeedsFromFactors(factors, outSlope, durTotal);
                inSpeeds = cfCurvySpeedsFromFactors(factors, inSlope, durTotal);
            }
            entry(ka).outTask = { linear: spec.linear, speeds: outSpeeds, influence: spec.outInfluence };
            entry(kb).inTask = { linear: spec.linear, speeds: inSpeeds, influence: spec.inInfluence };
        }

        var keyNames = [];
        var kn;
        for (kn in byKey) {
            if (Object.prototype.hasOwnProperty.call(byKey, kn)) keyNames.push(kn);
        }
        keyNames.sort(function (a, b) {
            return Number(a.slice(1)) - Number(b.slice(1));
        });
        for (var q = 0; q < keyNames.length; q++) {
            var ent = byKey[keyNames[q]];
            var k = ent.key;
            var inTask = ent.inTask;
            var outTask = ent.outTask;
            var inType = null, outType = null;
            try {
                inType = prop.keyInInterpolationType(k);
                outType = prop.keyOutInterpolationType(k);
            } catch (eIt) { continue; }
            var inEase = null, outEase = null;
            try {
                inEase = prop.keyInTemporalEase(k);
                outEase = prop.keyOutTemporalEase(k);
            } catch (eEase) { inEase = null; outEase = null; }

            var newIn = inEase, newOut = outEase;
            var newInType = inType, newOutType = outType;
            var anyBezier = false;
            if (inTask) {
                if (inTask.linear) {
                    newInType = KeyframeInterpolationType.LINEAR;
                } else {
                    newInType = KeyframeInterpolationType.BEZIER;
                    newIn = cfCurvyMakeEasesFromSpeeds(prop, k, false, inTask.speeds, inTask.influence);
                    anyBezier = true;
                }
            }
            if (outTask) {
                if (outTask.linear) {
                    newOutType = KeyframeInterpolationType.LINEAR;
                } else {
                    newOutType = KeyframeInterpolationType.BEZIER;
                    newOut = cfCurvyMakeEasesFromSpeeds(prop, k, true, outTask.speeds, outTask.influence);
                    anyBezier = true;
                }
            }
            var wasContinuous = false;
            try {
                if (typeof prop.keyTemporalContinuous === "function" && prop.keyTemporalContinuous(k)) wasContinuous = true;
            } catch (eCont2) { wasContinuous = false; }
            if (wasContinuous) {
                try { prop.setTemporalContinuousAtKey(k, false); } catch (eSetCont) {}
            }
            if (newInType !== inType || newOutType !== outType || inTask || outTask) {
                prop.setInterpolationTypeAtKey(k, newInType, newOutType);
            }
            if (anyBezier && newIn && newOut) {
                prop.setTemporalEaseAtKey(k, newIn, newOut);
            }
        }

        /* Spatial tangents are written last so any interpolation-type changes
           above cannot reset the explicit motion-path control points. */
        if (plan.kind === "spatial" && plan.spatial) {
            var spNodes = plan.spatial;
            for (i = 0; i < nodeKeys.length; i++) {
                var sk = nodeKeys[i];
                try {
                    if (typeof prop.setSpatialAutoBezierAtKey === "function") prop.setSpatialAutoBezierAtKey(sk, false);
                } catch (eAuto) {}
                try {
                    if (typeof prop.keySpatialContinuousAtKey === "function" && prop.keySpatialContinuousAtKey(sk)) {
                        prop.setSpatialContinuousAtKey(sk, false);
                    }
                } catch (eCont) {}
                var inT = i === 0 ? spNodes.anchorIn : spNodes.inT[i];
                var outT = i === nodeKeys.length - 1 ? spNodes.anchorOut : spNodes.outT[i];
                try {
                    if (typeof prop.setSpatialTangentsAtKey === "function" && inT && outT) {
                        prop.setSpatialTangentsAtKey(sk, inT, outT);
                    }
                } catch (eTan) {}
            }
        }
    }

    /* Kease-style key selection restore: AE clears keyframe selection when a
       script removes/adds keys; setSelectedAtKey puts the selection back so
       Auto-apply can keep adjusting the same span, while deselecting keys in
       the timeline still turns Auto-apply off. Guarded: setSelectedAtKey can
       throw on hidden properties or hold keys. */
    function cfCurvySetKeySelection(prop, indices) {
        if (!prop) return 0;
        var hasSetter = false;
        try { hasSetter = typeof prop.setSelectedAtKey === "function"; } catch (eChk) { hasSetter = false; }
        if (!hasSetter) return 0;
        var want = {}, i, cur = [], count = 0;
        for (i = 0; i < indices.length; i++) want["k" + indices[i]] = true;
        try { cur = prop.selectedKeys || []; } catch (eCur) { cur = []; }
        for (i = 0; i < cur.length; i++) {
            if (!want["k" + cur[i]]) {
                try { prop.setSelectedAtKey(cur[i], false); } catch (eOff) {}
            }
        }
        for (i = 0; i < indices.length; i++) {
            try { prop.setSelectedAtKey(indices[i], true); count++; } catch (eOn) {}
        }
        return count;
    }
    function cfCurvySelectRange(prop, fromIdx, toIdx) {
        var list = [];
        for (var k = fromIdx; k <= toIdx; k++) list.push(k);
        return cfCurvySetKeySelection(prop, list);
    }

    function cfCurvyApplyMulti(p) {
        var comp = app.project.activeItem;
        if (!(comp && comp instanceof CompItem)) {
            return cfCurvyFail("Open a composition first.");
        }
        var nodes = cfCurvyMultiSanitize(p && p.nodes);
        if (!nodes) {
            return cfCurvyFail("The Multi curve is not valid.", "Use 2 to 12 nodes with ascending time values.");
        }
        var props = [];
        try { props = comp.selectedProperties || []; } catch (eProps) { props = []; }

        var totalSelected = 0;
        var totalNonRoving = 0;
        var totalRoving = 0;
        var anchorReady = 0;
        var warnings = [];
        var plans = [];
        var pi, ki;

        for (pi = 0; pi < props.length; pi++) {
            var prop = props[pi];
            if (!prop) continue;
            try {
                if (prop.propertyType !== PropertyType.PROPERTY) continue;
            } catch (eType) { continue; }
            var numKeys = 0;
            try { numKeys = prop.numKeys; } catch (eNum) { numKeys = 0; }
            if (numKeys < 2) continue;
            var bezierOk = true;
            try {
                if (typeof prop.isInterpolationTypeValid === "function") {
                    bezierOk = prop.isInterpolationTypeValid(KeyframeInterpolationType.BEZIER);
                }
            } catch (eValid) { bezierOk = true; }
            if (!bezierOk) continue;
            var sel = [];
            try { sel = prop.selectedKeys || []; } catch (eSel) { sel = []; }
            if (!sel.length) continue;
            totalSelected += sel.length;
            var keys = [];
            var seen = {};
            for (ki = 0; ki < sel.length; ki++) {
                var idx = Math.round(Number(sel[ki]));
                if (!isFinite(idx) || idx < 1 || idx > numKeys) continue;
                if (seen["k" + idx]) continue;
                seen["k" + idx] = true;
                var isRoving = false;
                try { isRoving = !!prop.keyRoving(idx); } catch (eRov) { isRoving = false; }
                if (isRoving) { totalRoving++; continue; }
                keys.push(idx);
            }
            if (!keys.length) continue;
            keys.sort(function (a, b) { return a - b; });
            if (keys.length < 2) {
                totalNonRoving += keys.length;
                continue;
            }
            totalNonRoving += keys.length;
            if (keys.length < 2) continue;
            anchorReady++;
            var label = cfCurvyPropLabel(prop, pi);
            var planned = cfCurvyMultiPlanProp(prop, label, keys, nodes);
            if (planned.plan) plans.push(planned.plan);
            else if (planned.skip) warnings.push(planned.skip);
        }

        if (!totalSelected && !plans.length) {
            var noSelMulti = cfCurvyFail("Select keyframes first.", "Select at least two keyframes in the timeline, then press Apply.");
            noSelMulti.quiet = true;
            return noSelMulti;
        }
        if (!plans.length) {
            if (totalNonRoving < 2) {
                if (totalRoving > 0 && totalSelected <= totalRoving) {
                    return cfCurvyFail("Selected keyframes are roving.", "Rove Across Time keys pass speed straight through; turn off Roving on the keyframes you want to use as anchors.");
                }
                if (totalRoving > 0) {
                    return cfCurvyFail("Multi curve needs two non-roving anchor keyframes.", "Roving keyframes are skipped. Select at least two non-roving keyframes, then press Apply.");
                }
                return cfCurvyFail("Multi curve needs at least two keyframes.", "Select at least two keyframes in the timeline, then press Apply. The first and last selected keys become anchors.");
            }
            if (anchorReady === 0) {
                return cfCurvyFail("Multi curve needs two selected keyframes on one property.", "Select at least two keyframes on the same property; the first and last selected keys become anchors.");
            }
            if (warnings.length) {
                return cfCurvyFail("No keyframes could take the Multi curve.", warnings.join("\n"));
            }
            return cfCurvyFail("No keyframes could take the Multi curve.", "Select keyframes on Bezier-capable properties, then press Apply.");
        }

        var inserted = 0, replaced = 0, appliedProps = 0;
        app.beginUndoGroup("Apply Multi Curvy");
        try {
            for (pi = 0; pi < plans.length; pi++) {
                try {
                    plans[pi].anchorTA = plans[pi].prop.keyTime(plans[pi].kA);
                    plans[pi].anchorTB = plans[pi].prop.keyTime(plans[pi].kB);
                } catch (eAnchor) {}
                cfCurvyMultiApplyPlan(plans[pi], nodes);
                inserted += plans[pi].inserted;
                replaced += plans[pi].replaced;
                appliedProps++;
            }
        } catch (err) {
            try { app.endUndoGroup(); } catch (endErr) {}
            var msg = err && err.message ? String(err.message) : String(err);
            return cfCurvyFail("Multi curve could not apply to all selected keyframes.", msg);
        }
        try { app.endUndoGroup(); } catch (endErr2) {}

        /* Put the selection back (anchor → last anchor span) after structural
           key edits so Auto-apply keeps working and deselecting keys in the
           timeline turns it off. */
        for (pi = 0; pi < plans.length; pi++) {
            if (plans[pi].selFrom !== undefined && plans[pi].selTo !== undefined && plans[pi].selTo >= plans[pi].selFrom) {
                cfCurvySelectRange(plans[pi].prop, plans[pi].selFrom, plans[pi].selTo);
            }
        }

        var summary;
        if (inserted > 0) {
            summary = "Multi curve applied · " + inserted + " key" + (inserted === 1 ? "" : "s") + " inserted";
            if (replaced > 0) summary += ", " + replaced + " replaced";
            summary += " · " + appliedProps + " propert" + (appliedProps === 1 ? "y" : "ies");
        } else {
            summary = "Multi curve applied to " + appliedProps + " propert" + (appliedProps === 1 ? "y" : "ies");
        }
        if (totalRoving > 0) summary += " · skipped " + totalRoving + " roving";
        return {
            summary: summary,
            inserted: inserted,
            replaced: replaced,
            properties: appliedProps,
            skippedRoving: totalRoving,
            warnings: warnings
        };
    }

    /* ==========================================================================
       Curvy import ("Copy from selected keyframes")
       Reads one selected property's span (first → last selected key, including
       all keys in between) and reconstructs unified graph nodes + handles.
       ========================================================================== */

    function cfCurvyEaseSide(prop, keyIndex, outSide, dim) {
        var type = null;
        try {
            type = outSide ? prop.keyOutInterpolationType(keyIndex) : prop.keyInInterpolationType(keyIndex);
        } catch (eType) { type = KeyframeInterpolationType.BEZIER; }
        var side = {
            linear: type === KeyframeInterpolationType.LINEAR,
            hold: type === KeyframeInterpolationType.HOLD,
            influence: 16.667,
            speed: 0
        };
        if (side.linear || side.hold) return side;
        var arr = null;
        try { arr = outSide ? prop.keyOutTemporalEase(keyIndex) : prop.keyInTemporalEase(keyIndex); } catch (eEase) { arr = null; }
        if (arr && arr.length) {
            var idx = dim;
            if (!(idx >= 0 && idx < arr.length)) idx = arr.length - 1;
            if (idx < 0) idx = 0;
            var e = arr[idx];
            var inf = Number(e.influence), sp = Number(e.speed);
            if (isFinite(inf)) side.influence = cfCurvyClamp(inf, 0.1, 100);
            if (isFinite(sp)) side.speed = sp;
            if (arr.length > 1 && dim === 0) {
                for (var q = 1; q < arr.length; q++) {
                    var infq = Number(arr[q].influence);
                    var spq = Number(arr[q].speed);
                    if ((isFinite(infq) && Math.abs(infq - side.influence) > 0.05) ||
                        (isFinite(spq) && Math.abs(spq - side.speed) > 1e-6)) {
                        side.multiDim = true;
                        break;
                    }
                }
            }
        }
        return side;
    }

    function cfCurvyShapeFlat(v) {
        var sa = cfCurvyShapeArrays(v);
        var n = sa.vertices.length;
        var out = [];
        function pushPoint(p) {
            var x = Number(p && p.length > 0 ? p[0] : 0) || 0;
            var y = Number(p && p.length > 1 ? p[1] : 0) || 0;
            out.push(x);
            out.push(y);
        }
        for (var i = 0; i < n; i++) {
            pushPoint(sa.vertices[i]);
            pushPoint(i < sa.inTangents.length ? sa.inTangents[i] : null);
            pushPoint(i < sa.outTangents.length ? sa.outTangents[i] : null);
        }
        return out;
    }

    /* Arc-length progress of each internal key's value projected onto the anchor
       cubic motion path (same outer tangents the Multi apply engine uses). */
    function cfCurvyImportSpatialProgress(prop, kA, kB, ks) {
        var vA = prop.keyValue(kA), vB = prop.keyValue(kB);
        if (!cfCurvyNumericArray(vA) || !cfCurvyNumericArray(vB)) return null;
        var dims = Math.max(vA.length, vB.length);
        var ot = [], it = [];
        try { ot = prop.keyOutSpatialTangent(kA) || []; } catch (e1) { ot = []; }
        try { it = prop.keyInSpatialTangent(kB) || []; } catch (e2) { it = []; }
        var C0 = [], C1 = [], C2 = [], C3 = [], d;
        for (d = 0; d < dims; d++) {
            var a0 = d < vA.length ? Number(vA[d]) : 0;
            var a3 = d < vB.length ? Number(vB[d]) : 0;
            if (!isFinite(a0)) a0 = 0;
            if (!isFinite(a3)) a3 = 0;
            var otd = d < ot.length ? Number(ot[d]) : 0;
            var itd = d < it.length ? Number(it[d]) : 0;
            if (!isFinite(otd)) otd = 0;
            if (!isFinite(itd)) itd = 0;
            C0.push(a0);
            C3.push(a3);
            C1.push(a0 + otd);
            C2.push(a3 + itd);
        }
        function pointAt(u) {
            var uu = 1 - u;
            var b0 = uu * uu * uu;
            var b1 = 3 * uu * uu * u;
            var b2 = 3 * uu * u * u;
            var b3 = u * u * u;
            var pt = [];
            for (var q = 0; q < dims; q++) pt.push(b0 * C0[q] + b1 * C1[q] + b2 * C2[q] + b3 * C3[q]);
            return pt;
        }
        var STEPS = 160;
        var samples = [], cum = [0];
        var prev = pointAt(0);
        samples.push(prev);
        var i;
        for (i = 1; i <= STEPS; i++) {
            var pt = pointAt(i / STEPS);
            samples.push(pt);
            var sq = 0;
            for (d = 0; d < dims; d++) {
                var diff = pt[d] - prev[d];
                sq += diff * diff;
            }
            cum.push(cum[i - 1] + Math.sqrt(sq));
            prev = pt;
        }
        var total = cum[STEPS];
        if (!(total > 1e-9)) return { ok: false };
        var vals = [];
        for (var qi = 0; qi < ks.length; qi++) {
            if (qi === 0) { vals.push(0); continue; }
            if (qi === ks.length - 1) { vals.push(1); continue; }
            var kv = prop.keyValue(ks[qi]);
            if (!cfCurvyNumericArray(kv)) return null;
            var best = 0, bestD = Infinity;
            for (i = 0; i <= STEPS; i++) {
                var sample = samples[i];
                var dsq = 0;
                for (d = 0; d < dims; d++) {
                    var vv = d < kv.length ? Number(kv[d]) : 0;
                    var sd = sample[d];
                    var df = (isFinite(vv) ? vv : 0) - sd;
                    dsq += df * df;
                }
                if (dsq < bestD) { bestD = dsq; best = i; }
            }
            vals.push(cum[best] / total);
        }
        return { ok: true, vals: vals };
    }

    function cfCurvyImportProgress(prop, ks, tNorms, warnings, label) {
        var count = ks.length, i, d;
        var first = prop.keyValue(ks[0]), last = prop.keyValue(ks[count - 1]);
        var vals = [];
        if (cfCurvyIsSpatial(prop)) {
            var sp = cfCurvyImportSpatialProgress(prop, ks[0], ks[count - 1], ks);
            if (sp && sp.ok) return { vals: sp.vals, mode: "spatial" };
            warnings.push(label + ": spatial path has zero length; loaded time-based nodes.");
            return { vals: tNorms.slice(0), mode: "fallback" };
        }
        if (typeof first === "number" && typeof last === "number" && isFinite(first) && isFinite(last)) {
            var delta = last - first;
            if (Math.abs(delta) > 1e-9) {
                for (i = 0; i < count; i++) {
                    var val = Number(prop.keyValue(ks[i]));
                    if (!isFinite(val)) val = first;
                    vals.push((val - first) / delta);
                }
                return { vals: vals, mode: "scalar" };
            }
            warnings.push(label + ": anchor values are equal; loaded time-based nodes.");
            return { vals: tNorms.slice(0), mode: "fallback" };
        }
        if (cfCurvyNumericArray(first) && cfCurvyNumericArray(last)) {
            var dims = Math.min(first.length, last.length);
            var denom = 0;
            for (d = 0; d < dims; d++) {
                var dd = last[d] - first[d];
                denom += dd * dd;
            }
            if (denom > 1e-12) {
                var approx = false;
                for (i = 0; i < count; i++) {
                    var vi = prop.keyValue(ks[i]);
                    var vv = cfCurvyNumericArray(vi) ? vi : first;
                    var dot = 0, err = 0;
                    for (d = 0; d < dims; d++) {
                        var dj = last[d] - first[d];
                        var xv = d < vv.length ? Number(vv[d]) : 0;
                        if (!isFinite(xv)) xv = first[d];
                        dot += (xv - first[d]) * dj;
                    }
                    var prog = dot / denom;
                    vals.push(prog);
                    for (d = 0; d < dims; d++) {
                        var expect = first[d] + prog * (last[d] - first[d]);
                        var actual = d < vv.length ? Number(vv[d]) : first[d];
                        if (!isFinite(actual)) actual = first[d];
                        var e = actual - expect;
                        err += e * e;
                    }
                    if (err > 1e-6 * (denom + 1)) approx = true;
                }
                if (approx) warnings.push(label + ": internal values are off the straight anchor line; nodes use projected progress.");
                return { vals: vals, mode: "array" };
            }
            warnings.push(label + ": anchor values are equal; loaded time-based nodes.");
            return { vals: tNorms.slice(0), mode: "fallback" };
        }
        if (cfCurvyShapeValue(first) && cfCurvyShapeValue(last)) {
            var f0 = cfCurvyShapeFlat(first), f1 = cfCurvyShapeFlat(last);
            if (f0.length && f1.length === f0.length) {
                var den = 0;
                for (var j = 0; j < f0.length; j++) {
                    var df = f1[j] - f0[j];
                    den += df * df;
                }
                if (den > 1e-12) {
                    var shapeApprox = false;
                    for (i = 0; i < count; i++) {
                        var pi = prop.keyValue(ks[i]);
                        if (!cfCurvyShapeValue(pi)) {
                            warnings.push(label + ": Shape Path values are inconsistent; loaded time-based nodes.");
                            return { vals: tNorms.slice(0), mode: "fallback" };
                        }
                        var fv = cfCurvyShapeFlat(pi);
                        if (fv.length !== f0.length) {
                            warnings.push(label + ": Shape Path vertex counts change in the span; loaded time-based nodes.");
                            return { vals: tNorms.slice(0), mode: "fallback" };
                        }
                        var dot2 = 0;
                        for (var j2 = 0; j2 < f0.length; j2++) dot2 += (fv[j2] - f0[j2]) * (f1[j2] - f0[j2]);
                        var pShape = dot2 / den;
                        vals.push(pShape);
                        var errS = 0;
                        for (var j3 = 0; j3 < f0.length; j3++) {
                            var expS = f0[j3] + pShape * (f1[j3] - f0[j3]);
                            var de = fv[j3] - expS;
                            errS += de * de;
                        }
                        if (errS > 1e-6 * (den + 1)) shapeApprox = true;
                    }
                    if (shapeApprox) warnings.push(label + ": Shape Path progress is approximate.");
                    return { vals: vals, mode: "shape" };
                }
            }
            warnings.push(label + ": Shape Path anchors are equal or incompatible; loaded time-based nodes.");
            return { vals: tNorms.slice(0), mode: "fallback" };
        }
        warnings.push(label + ": values can't be reconstructed; loaded time-based nodes.");
        return { vals: tNorms.slice(0), mode: "fallback" };
    }

    function cfCurvyImportBuild(prop, ks, tNorms, vVals, warnings, label) {
        var count = ks.length, i;
        var nodes = [];
        for (i = 0; i < count; i++) {
            nodes.push({ t: tNorms[i], v: vVals[i], hi: [0, 0], ho: [0, 0] });
        }
        var multiDimWarned = false;
        for (i = 0; i < count - 1; i++) {
            var kA = ks[i], kB = ks[i + 1];
            var dt = tNorms[i + 1] - tNorms[i];
            if (!(dt > 1e-7)) return { fail: "Two keyframes in the span share the same time." };
            var dv = vVals[i + 1] - vVals[i];
            var slopes = null;
            try { slopes = cfCurvySlopes(prop, kA, kB); } catch (eS) { slopes = null; }
            var di = 0, bestAbs = -1;
            if (slopes && slopes.length) {
                for (var q = 0; q < slopes.length; q++) {
                    var ab = Math.abs(Number(slopes[q]) || 0);
                    if (ab > bestAbs) { bestAbs = ab; di = q; }
                }
            }
            var avg = slopes && slopes.length ? Number(slopes[Math.min(di, slopes.length - 1)]) : 0;
            if (!isFinite(avg)) avg = 0;
            var eo = cfCurvyEaseSide(prop, kA, true, di);
            var ei = cfCurvyEaseSide(prop, kB, false, di);
            if (eo.hold || ei.hold) {
                return { fail: "Hold keyframes can't be loaded into the graph.", detail: "Hold timing can't be shown as a curve. Use Bezier or Linear keyframes in the span." };
            }
            if ((eo.multiDim || ei.multiDim) && !multiDimWarned) {
                multiDimWarned = true;
                warnings.push(label + ": per-dimension eases differ; used the strongest dimension.");
            }
            var ho, hi;
            if (eo.linear) {
                ho = [dt / 3, dv / 3];
            } else {
                var x1 = cfCurvyClamp(eo.influence / 100, 0.001, 0.999);
                var relO = Math.abs(avg) > 1e-9 ? eo.speed / avg : 0;
                var y1 = relO * x1;
                if (!isFinite(y1)) y1 = 0;
                ho = [x1 * dt, y1 * dv];
            }
            if (ei.linear) {
                hi = [dt / 3, dv / 3];
            } else {
                var part = cfCurvyClamp(ei.influence / 100, 0.001, 0.999);
                var relI = Math.abs(avg) > 1e-9 ? ei.speed / avg : 0;
                var yIn = relI * part;
                if (!isFinite(yIn)) yIn = 0;
                hi = [part * dt, yIn * dv];
            }
            nodes[i].ho = [ho[0], ho[1]];
            nodes[i + 1].hi = [hi[0], hi[1]];
        }
        return { nodes: nodes };
    }

    function cfCurvyImport(p) {
        var comp = app.project.activeItem;
        if (!(comp && comp instanceof CompItem)) {
            return cfCurvyFail("Open a composition first.");
        }
        var props = [];
        try { props = comp.selectedProperties || []; } catch (eProps) { props = []; }
        if (!props.length) {
            return cfCurvyFail("Select keyframes first.", "Select at least two keyframes on one property, then press Copy.");
        }
        var active = [];
        var pi, si;
        for (pi = 0; pi < props.length; pi++) {
            var prop = props[pi];
            if (!prop) continue;
            try {
                if (prop.propertyType !== PropertyType.PROPERTY) continue;
            } catch (eType) { continue; }
            var sel0 = [];
            try { sel0 = prop.selectedKeys || []; } catch (eSel) { sel0 = []; }
            if (sel0 && sel0.length) active.push(prop);
        }
        if (!active.length) {
            return cfCurvyFail("Select keyframes first.", "Select at least two keyframes on one property, then press Copy.");
        }
        if (active.length > 1) {
            return cfCurvyFail("Select keyframes on one property only.", "Copy loads one curve at a time. Select keyframes on a single property.");
        }
        var target = active[0];
        var label = cfCurvyPropLabel(target, 0);
        var numKeys = 0;
        try { numKeys = target.numKeys; } catch (eNum) { numKeys = 0; }
        if (numKeys < 2) {
            return cfCurvyFail("Select at least two keyframes.", "Copy needs a first and a last selected keyframe on the same property.");
        }
        var sel = [];
        try { sel = target.selectedKeys || []; } catch (eSel2) { sel = []; }
        var keys = [], roving = 0, seen = {};
        for (si = 0; si < sel.length; si++) {
            var idx = Math.round(Number(sel[si]));
            if (!isFinite(idx) || idx < 1 || idx > numKeys) continue;
            if (seen["k" + idx]) continue;
            seen["k" + idx] = true;
            var isRoving = false;
            try { isRoving = !!target.keyRoving(idx); } catch (eRov) { isRoving = false; }
            if (isRoving) { roving++; continue; }
            keys.push(idx);
        }
        if (!keys.length) {
            return cfCurvyFail("Selected keyframes are roving.", "Rove Across Time keys don't hold a fixed ease. Select non-roving keyframes, then press Copy.");
        }
        if (keys.length < 2) {
            return cfCurvyFail("Select at least two keyframes.", "Copy needs a first and a last selected keyframe on the same property.");
        }
        keys.sort(function (a, b) { return a - b; });
        var kA = keys[0], kB = keys[keys.length - 1];
        if (kA === kB) {
            return cfCurvyFail("Select at least two keyframes.", "Copy needs a first and a last selected keyframe on the same property.");
        }
        var ks = [], k, i;
        for (k = kA; k <= kB; k++) ks.push(k);
        var rawTimes = [];
        for (i = 0; i < ks.length; i++) {
            var kt = Number(target.keyTime(ks[i]));
            if (!isFinite(kt)) return cfCurvyFail("Could not read the selected keyframes.", "AE returned an invalid key time for " + label + ".");
            rawTimes.push(kt);
        }
        var t0 = rawTimes[0], t1 = rawTimes[rawTimes.length - 1];
        var spanT = t1 - t0;
        if (!(Math.abs(spanT) > 1e-6)) {
            return cfCurvyFail("Keyframes have no duration.", "The first and last selected keyframes share the same time.");
        }
        var tNorms = [];
        for (i = 0; i < rawTimes.length; i++) {
            tNorms.push(cfCurvyClamp((rawTimes[i] - t0) / spanT, 0, 1));
        }
        tNorms[0] = 0;
        tNorms[tNorms.length - 1] = 1;
        var warnings = [];
        if (roving > 0) {
            warnings.push("Skipped " + roving + " roving selected keyframe" + (roving === 1 ? "" : "s") + ".");
        }
        var progress = cfCurvyImportProgress(target, ks, tNorms, warnings, label);
        var vVals = progress.vals;
        var clamped = false;
        for (i = 0; i < vVals.length; i++) {
            if (!isFinite(vVals[i])) vVals[i] = tNorms[i];
            if (vVals[i] < -2 || vVals[i] > 3) clamped = true;
        }
        var built = cfCurvyImportBuild(target, ks, tNorms, vVals, warnings, label);
        if (built.fail) return cfCurvyFail(built.fail, built.detail || "Choose a different keyframe range.");
        if (clamped) warnings.push(label + ": progress values were outside the graph range and were clamped.");
        var clean = cfCurvyMultiSanitize(built.nodes);
        if (!clean) {
            return cfCurvyFail("The copied curve could not be built.", "Try a shorter keyframe span, or select two keys for a Simple curve.");
        }
        var summary = "Loaded easing from " + label + " · " + ks.length + " key" + (ks.length === 1 ? "" : "s");
        return {
            summary: summary,
            nodes: clean,
            kind: clean.length === 2 ? "simple" : "multi",
            source: label,
            keyCount: ks.length,
            warnings: warnings
        };
    }

    /* ---------------- Copy Ease clipboard bridge ----------------
       Reads the EaseCopy clipboard JSON written by Copy Ease and converts the
       first supported copied property into Curvy nodes. Failures return a
       lightweight error (no AE alert) so the panel can show a fallback toast. */
    function cfCurvyClipFail(reason) {
        return {
            ok: false,
            skipped: true,
            error: String(reason || "copied ease can't be shown as a curve")
        };
    }

    function cfCurvyClipboardFile() {
        var paths = [];
        var i, f;
        try {
            var ud = String(Folder.userData.fsName || Folder.userData.toString());
            ud = ud.replace(/[\\\/]+$/, "");
            paths.push(ud + "/Aescripts/EaseCopy/EaseCopyKBAR_Clipboard.json");
        } catch (e1) {}
        try {
            var td = String(Folder.temp.fsName || Folder.temp.toString());
            td = td.replace(/[\\\/]+$/, "");
            paths.push(td + "/EaseCopyKBAR_Clipboard.json");
        } catch (e2) {}
        for (i = 0; i < paths.length; i++) {
            try {
                f = new File(paths[i]);
                if (f && f.exists) return f;
            } catch (eFile) {}
        }
        return null;
    }

    function cfCurvyClipReadClipboard() {
        var file = cfCurvyClipboardFile();
        if (!file) return { fail: "no EaseCopy clipboard found" };
        var text = "";
        try {
            file.encoding = "UTF-8";
            if (!file.open("r")) return { fail: "copied ease could not be read" };
            text = file.read();
            file.close();
        } catch (eRead) {
            try { file.close(); } catch (eClose) {}
            return { fail: "copied ease could not be read" };
        }
        if (!text) return { fail: "copied ease is empty" };
        var data = null;
        try { data = JSON.parse(text); } catch (eParse) { return { fail: "copied ease data is not valid" }; }
        if (!data || !cfCurvyIsArray(data.keyData) || !data.keyData.length) {
            return { fail: "no copied ease found" };
        }
        return { records: data.keyData };
    }

    function cfCurvyClipGroups(records) {
        var groups = [], cur = [], prev = null, i;
        for (i = 0; i < records.length; i++) {
            var r = records[i];
            if (!r || typeof r !== "object") continue;
            var newGroup = false;
            if (prev) {
                if (r.prop !== prev.prop) newGroup = true;
                else {
                    var tNow = Number(r.curKeyTime), tPrev = Number(prev.curKeyTime);
                    if (isFinite(tNow) && isFinite(tPrev) && tNow < tPrev - 1e-7) newGroup = true;
                    var kNow = Number(r.curKeyIndex), kPrev = Number(prev.curKeyIndex);
                    if (isFinite(kNow) && isFinite(kPrev) && kNow <= kPrev) newGroup = true;
                }
            }
            if (newGroup && cur.length) { groups.push(cur); cur = []; }
            cur.push(r);
            prev = r;
        }
        if (cur.length) groups.push(cur);
        return groups;
    }

    function cfCurvyClipNum(v) {
        var n = Number(v);
        return isFinite(n) ? n : 0;
    }

    function cfCurvyClipNumArray(v) {
        if (!cfCurvyIsArray(v) || !v.length) return false;
        for (var i = 0; i < v.length; i++) {
            if (typeof v[i] !== "number" || !isFinite(v[i])) return false;
        }
        return true;
    }

    function cfCurvyClipSpatialInfo(group) {
        var n = group.length, i, d;
        for (i = 0; i < n; i++) {
            if (!cfCurvyClipNumArray(group[i].curKeyValue)) return null;
        }
        var dims = group[0].curKeyValue.length;
        for (i = 1; i < n; i++) dims = Math.max(dims, group[i].curKeyValue.length);
        var segSamples = [], segLengths = [];
        for (i = 0; i < n - 1; i++) {
            var vA = group[i].curKeyValue;
            var vB = group[i + 1].curKeyValue;
            var ot = cfCurvyClipNumArray(group[i].ost) ? group[i].ost : [];
            var it = cfCurvyClipNumArray(group[i + 1].ist) ? group[i + 1].ist : [];
            var C0 = [], C1 = [], C2 = [], C3 = [];
            for (d = 0; d < dims; d++) {
                var a0 = cfCurvyClipNum(d < vA.length ? vA[d] : 0);
                var a3 = cfCurvyClipNum(d < vB.length ? vB[d] : 0);
                var otd = cfCurvyClipNum(d < ot.length ? ot[d] : 0);
                var itd = cfCurvyClipNum(d < it.length ? it[d] : 0);
                C0.push(a0);
                C1.push(a0 + otd);
                C2.push(a3 + itd);
                C3.push(a3);
            }
            var STEPS = 96;
            var samples = [];
            var prev = null;
            var len = 0;
            for (var s = 0; s <= STEPS; s++) {
                var u = s / STEPS;
                var uu = 1 - u;
                var b0 = uu * uu * uu;
                var b1 = 3 * uu * uu * u;
                var b2 = 3 * uu * u * u;
                var b3 = u * u * u;
                var pt = [];
                for (d = 0; d < dims; d++) {
                    pt.push(b0 * C0[d] + b1 * C1[d] + b2 * C2[d] + b3 * C3[d]);
                }
                if (prev) {
                    var sq = 0;
                    for (d = 0; d < dims; d++) {
                        var df = pt[d] - prev[d];
                        sq += df * df;
                    }
                    len += Math.sqrt(sq);
                }
                samples.push({ pt: pt, cum: len });
                prev = pt;
            }
            segSamples.push(samples);
            segLengths.push(len);
        }
        var total = 0;
        for (i = 0; i < segLengths.length; i++) total += segLengths[i];
        if (!(total > 1e-9)) return null;
        var offsets = [], base = 0;
        for (i = 0; i < segLengths.length; i++) { offsets.push(base); base += segLengths[i]; }
        var vals = [];
        for (i = 0; i < n; i++) {
            if (i === 0) { vals.push(0); continue; }
            if (i === n - 1) { vals.push(1); continue; }
            var kv = group[i].curKeyValue;
            var bestD = Infinity, bestCum = 0;
            for (var si = 0; si < segSamples.length; si++) {
                var ss = segSamples[si];
                for (var q = 0; q < ss.length; q++) {
                    var dsq = 0;
                    for (d = 0; d < dims; d++) {
                        var av = cfCurvyClipNum(d < ss[q].pt.length ? ss[q].pt[d] : 0);
                        var bv = cfCurvyClipNum(d < kv.length ? kv[d] : 0);
                        var dd = av - bv;
                        dsq += dd * dd;
                    }
                    if (dsq < bestD) {
                        bestD = dsq;
                        bestCum = offsets[si] + ss[q].cum;
                    }
                }
            }
            vals.push(bestCum / total);
        }
        return { vals: vals, segLengths: segLengths, spatial: true };
    }

    function cfCurvyClipProgress(group, tNorms, warnings) {
        var n = group.length, i, d;
        var type = Number(group[0].prop);
        var SP2 = 6412, SP3 = 6413;
        try {
            if (typeof PropertyValueType !== "undefined") {
                if (PropertyValueType.TwoD_SPATIAL !== undefined) SP2 = PropertyValueType.TwoD_SPATIAL;
                if (PropertyValueType.ThreeD_SPATIAL !== undefined) SP3 = PropertyValueType.ThreeD_SPATIAL;
            }
        } catch (eType) {}
        if (type === SP2 || type === SP3) {
            var sp = cfCurvyClipSpatialInfo(group);
            if (sp) return sp;
            warnings.push("spatial path has zero length; loaded time-based nodes.");
            return { vals: tNorms.slice(0), segLengths: null, spatial: false };
        }
        var first = group[0].curKeyValue;
        var last = group[n - 1].curKeyValue;
        if (typeof first === "number" && typeof last === "number" && isFinite(first) && isFinite(last)) {
            var delta = last - first;
            if (Math.abs(delta) > 1e-9) {
                var sVals = [];
                for (i = 0; i < n; i++) sVals.push((cfCurvyClipNum(group[i].curKeyValue) - first) / delta);
                return { vals: sVals, segLengths: null, spatial: false };
            }
            warnings.push("anchor values are equal; loaded time-based nodes.");
            return { vals: tNorms.slice(0), segLengths: null, spatial: false };
        }
        if (cfCurvyClipNumArray(first) && cfCurvyClipNumArray(last)) {
            var dims = Math.min(first.length, last.length);
            var denom = 0;
            for (d = 0; d < dims; d++) {
                var dd = last[d] - first[d];
                denom += dd * dd;
            }
            if (denom > 1e-12) {
                var aVals = [];
                for (i = 0; i < n; i++) {
                    var vi = group[i].curKeyValue;
                    if (!cfCurvyClipNumArray(vi)) return { vals: tNorms.slice(0), segLengths: null, spatial: false };
                    var dot = 0;
                    for (d = 0; d < dims; d++) {
                        dot += (cfCurvyClipNum(vi[d]) - first[d]) * (last[d] - first[d]);
                    }
                    aVals.push(dot / denom);
                }
                return { vals: aVals, segLengths: null, spatial: false };
            }
            warnings.push("anchor values are equal; loaded time-based nodes.");
            return { vals: tNorms.slice(0), segLengths: null, spatial: false };
        }
        warnings.push("values could not be projected; loaded time-based nodes.");
        return { vals: tNorms.slice(0), segLengths: null, spatial: false };
    }

    function cfCurvyClipEaseSide(rec, outSide, dim) {
        var LINEAR = 6612, BEZIER = 6613, HOLD = 6614;
        try {
            if (typeof KeyframeInterpolationType !== "undefined") {
                if (KeyframeInterpolationType.LINEAR !== undefined) LINEAR = KeyframeInterpolationType.LINEAR;
                if (KeyframeInterpolationType.BEZIER !== undefined) BEZIER = KeyframeInterpolationType.BEZIER;
                if (KeyframeInterpolationType.HOLD !== undefined) HOLD = KeyframeInterpolationType.HOLD;
            }
        } catch (eInterp) {}
        var rawType = outSide ? rec.outin : rec.inin;
        var type = Number(rawType);
        if (!isFinite(type)) type = BEZIER;
        var side = {
            linear: type === LINEAR,
            hold: type === HOLD,
            influence: 16.667,
            speed: 0,
            multiDim: false
        };
        if (side.linear || side.hold) return side;
        var arr = outSide ? rec.oe : rec.ie;
        if (!cfCurvyIsArray(arr) || !arr.length) return side;
        var idx = dim;
        if (!(idx >= 0 && idx < arr.length)) idx = arr.length - 1;
        if (idx < 0) idx = 0;
        var e = arr[idx];
        if (e) {
            var inf = Number(e.influence), sp = Number(e.speed);
            if (isFinite(inf)) side.influence = cfCurvyClamp(inf, 0.1, 100);
            if (isFinite(sp)) side.speed = sp;
        }
        if (arr.length > 1 && dim === 0) {
            for (var q = 1; q < arr.length; q++) {
                var infq = Number(arr[q].influence), spq = Number(arr[q].speed);
                if ((isFinite(infq) && Math.abs(infq - side.influence) > 0.05) ||
                    (isFinite(spq) && Math.abs(spq - side.speed) > 1e-6)) {
                    side.multiDim = true;
                    break;
                }
            }
        }
        return side;
    }

    function cfCurvyClipBuild(group, tNorms, vVals, progress, warnings) {
        var n = group.length, nodes = [], i, d;
        for (i = 0; i < n; i++) {
            nodes.push({ t: tNorms[i], v: vVals[i], hi: [0, 0], ho: [0, 0] });
        }
        var multiDimWarned = false;
        for (i = 0; i < n - 1; i++) {
            var a = group[i], b = group[i + 1];
            var dt = tNorms[i + 1] - tNorms[i];
            if (!(dt > 1e-7)) return { fail: "two keyframes share the same time" };
            var dv = vVals[i + 1] - vVals[i];
            var durSec = Number(b.curKeyTime) - Number(a.curKeyTime);
            if (!(durSec > 1e-7)) return { fail: "two keyframes share the same time" };
            var di = 0, avg = 0;
            if (progress && progress.spatial) {
                var segLen = progress.segLengths && progress.segLengths.length ? progress.segLengths[i] : 0;
                avg = segLen / durSec;
                di = 0;
            } else if (typeof a.curKeyValue === "number" && typeof b.curKeyValue === "number") {
                avg = (Number(b.curKeyValue) - Number(a.curKeyValue)) / durSec;
                di = 0;
            } else if (cfCurvyClipNumArray(a.curKeyValue) && cfCurvyClipNumArray(b.curKeyValue)) {
                var va = a.curKeyValue, vb = b.curKeyValue;
                var dmax = Math.max(va.length, vb.length), bestAbs = -1;
                for (d = 0; d < dmax; d++) {
                    var sl = (cfCurvyClipNum(d < vb.length ? vb[d] : 0) - cfCurvyClipNum(d < va.length ? va[d] : 0)) / durSec;
                    if (Math.abs(sl) > bestAbs) {
                        bestAbs = Math.abs(sl);
                        di = d;
                        avg = sl;
                    }
                }
                if (bestAbs < 0) { di = 0; avg = 0; }
            }
            var eo = cfCurvyClipEaseSide(a, true, di);
            var ei = cfCurvyClipEaseSide(b, false, di);
            if (eo.hold || ei.hold) return { fail: "Hold keyframes can't be shown as a curve" };
            if ((eo.multiDim || ei.multiDim) && !multiDimWarned) {
                multiDimWarned = true;
                warnings.push("per-dimension eases differ; used the strongest dimension.");
            }
            var ho, hi;
            if (eo.linear) {
                ho = [dt / 3, dv / 3];
            } else {
                var x1 = cfCurvyClamp(eo.influence / 100, 0.001, 999 / 1000);
                var relO = Math.abs(avg) > 1e-9 ? eo.speed / avg : 0;
                var y1 = relO * x1;
                if (!isFinite(y1)) y1 = 0;
                ho = [x1 * dt, y1 * dv];
            }
            if (ei.linear) {
                hi = [dt / 3, dv / 3];
            } else {
                var part = cfCurvyClamp(ei.influence / 100, 0.001, 999 / 1000);
                var relI = Math.abs(avg) > 1e-9 ? ei.speed / avg : 0;
                var yIn = relI * part;
                if (!isFinite(yIn)) yIn = 0;
                hi = [part * dt, yIn * dv];
            }
            nodes[i].ho = ho;
            nodes[i + 1].hi = hi;
        }
        return { nodes: nodes };
    }

    function cfCurvyClipConvertGroup(group) {
        var warnings = [], i;
        if (!group || group.length < 2) return { fail: "at least two keyframes are needed" };
        if (group.length > 12) return { fail: "more than 12 keyframes (Curvy graph limit)" };
        var times = [];
        for (i = 0; i < group.length; i++) {
            var t = Number(group[i].curKeyTime);
            if (!isFinite(t)) return { fail: "key time is invalid" };
            times.push(t);
        }
        for (i = 1; i < times.length; i++) {
            if (!(times[i] > times[i - 1] + 1e-7)) return { fail: "two keyframes share the same time" };
        }
        var t0 = times[0], t1 = times[times.length - 1];
        var span = t1 - t0;
        if (!(span > 1e-6)) return { fail: "keyframes have no duration" };
        var tNorms = [];
        for (i = 0; i < times.length; i++) tNorms.push((times[i] - t0) / span);
        tNorms[0] = 0;
        tNorms[tNorms.length - 1] = 1;
        var progress = cfCurvyClipProgress(group, tNorms, warnings);
        var vVals = progress.vals;
        var clamped = false;
        for (i = 0; i < vVals.length; i++) {
            if (!isFinite(vVals[i])) vVals[i] = tNorms[i];
            if (vVals[i] < -2 || vVals[i] > 3) clamped = true;
        }
        vVals[0] = 0;
        vVals[vVals.length - 1] = 1;
        var built = cfCurvyClipBuild(group, tNorms, vVals, progress, warnings);
        if (built.fail) return { fail: built.fail };
        if (clamped) warnings.push("progress values were outside the graph range and were clamped.");
        var clean = cfCurvyMultiSanitize(built.nodes);
        if (!clean) return { fail: "the copied curve could not be built" };
        return { nodes: clean, warnings: warnings };
    }

    function cfCurvyImportClipboard(p) {
        var read = cfCurvyClipReadClipboard();
        if (read.fail) return cfCurvyClipFail(read.fail);
        var groups = cfCurvyClipGroups(read.records);
        if (!groups.length) return cfCurvyClipFail("no copied ease found");
        var lastReason = "";
        for (var g = 0; g < groups.length; g++) {
            var conv = cfCurvyClipConvertGroup(groups[g]);
            if (conv.nodes) {
                return {
                    nodes: conv.nodes,
                    kind: conv.nodes.length === 2 ? "simple" : "multi",
                    keyCount: conv.nodes.length,
                    propertyCount: groups.length,
                    propertyIndex: g,
                    warnings: conv.warnings || []
                };
            }
            if (!lastReason) lastReason = conv.fail || "copied ease can't be shown as a curve";
        }
        return cfCurvyClipFail(lastReason);
    }
