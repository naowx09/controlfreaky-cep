/* ============================================================================
   CONTROL FREAKY - Dispatch host engine
   Native Dispatch modal host: inspect selected comps/project defaults, browse
   folder, and queue comps into After Effects Render Queue with ProRes / H.264 /
   PNG (or custom) output module templates. Queue only by default; optional
   renderNow triggers renderQueue.render() after queueing.
   ========================================================================== */

function cfDpFail(message, details) {
    return cfSuiteFail(message, "Dispatch", details || "");
}

function cfDpNorm(value) {
    return String(value == null ? "" : value).toLowerCase().replace(/\s+/g, " ").replace(/^\s+|\s+$/g, "");
}

function cfDpTrim(value) {
    return String(value == null ? "" : value).replace(/^\s+|\s+$/g, "");
}

function cfDpSafeName(value, fallback) {
    var name = cfDpTrim(value).replace(/[\\\/:*?"<>|]/g, "_").replace(/[\.\s]+$/g, "");
    return name.length ? name : (fallback || "Untitled");
}

function cfDpEnsureFolder(folderPath) {
    var f = new Folder(folderPath);
    if (f.exists) return true;
    var parent = null;
    try { parent = f.parent; } catch (eP) { parent = null; }
    if (parent && parent.fsName && parent.fsName !== f.fsName && !parent.exists) {
        if (!cfDpEnsureFolder(parent.fsName)) return false;
    }
    try { return f.create(); } catch (eC) { return false; }
}

function cfDpJoinPath(folderPath, fileName) {
    var base = String(folderPath || "");
    var last = base.charAt(base.length - 1);
    if (last !== "/" && last !== "\\") base += "/";
    return base + fileName;
}

function cfDpSelectedComps() {
    var found = [];
    var selection = [];
    try { selection = app.project.selection || []; } catch (eSel) { selection = []; }
    var seen = {};
    var i;
    for (i = 0; i < selection.length; i++) {
        if (selection[i] instanceof CompItem && !seen[selection[i].id]) {
            seen[selection[i].id] = true;
            found.push(selection[i]);
        }
    }
    if (!found.length) {
        var active = null;
        try { active = app.project.activeItem; } catch (eActive) { active = null; }
        if (active && active instanceof CompItem) found.push(active);
    }
    return found;
}

function cfDpResolveComps(p) {
    var comps = [], i, j;
    var ids = p && p.compIds;
    if (ids && ids.length !== undefined && ids.length > 0) {
        var idsMap = {};
        for (i = 0; i < ids.length; i++) idsMap[Number(ids[i])] = true;
        for (j = 1; j <= app.project.numItems; j++) {
            var item = app.project.item(j);
            if (item instanceof CompItem && idsMap[item.id]) {
                comps.push(item);
                delete idsMap[item.id];
            }
        }
        for (var k in idsMap) {
            if (idsMap[k] === true) return { error: "The selected compositions changed. Reopen Dispatch and try again." };
        }
        if (!comps.length) return { error: "The selected compositions changed. Reopen Dispatch and try again." };
        return { comps: comps };
    }
    comps = cfDpSelectedComps();
    if (!comps.length) return { error: "Select one or more compositions in the Project panel, or open a composition and try again." };
    return { comps: comps };
}

function cfDpDirName(pathStr) {
    var p = String(pathStr == null ? "" : pathStr);
    while (p.length && (p.charAt(p.length - 1) === "/" || p.charAt(p.length - 1) === "\\")) p = p.substring(0, p.length - 1);
    var idx = Math.max(p.lastIndexOf("/"), p.lastIndexOf("\\"));
    return idx >= 0 ? p.substring(idx + 1) : p;
}

function cfDpParentPath(pathStr) {
    var p = String(pathStr == null ? "" : pathStr);
    while (p.length > 1 && (p.charAt(p.length - 1) === "/" || p.charAt(p.length - 1) === "\\")) p = p.substring(0, p.length - 1);
    var idx = Math.max(p.lastIndexOf("/"), p.lastIndexOf("\\"));
    if (idx < 0) return "";
    if (idx === 0) return p.charAt(0);
    var parent = p.substring(0, idx);
    if (parent.length === 2 && parent.charAt(1) === ":") parent += p.charAt(idx);
    return parent;
}

function cfDpProjectInfo() {
    var file = app.project.file;
    if (!file) return null;
    var full = String(file.fsName || file.toString());
    var folder = null;
    try { folder = file.parent; } catch (eP) { folder = null; }
    var folderPath = folder && folder.fsName ? String(folder.fsName) : "";
    if (!folderPath) folderPath = cfDpParentPath(full);
    /* Derive the folder name from the path itself: File/Folder.name can vary
       by host/locale, while fsName is the real path users see in Explorer. */
    var folderName = cfDpDirName(folderPath);
    var projectName = String(file.name || full.replace(/^.*[\\\/]/, "")).replace(/\.aep$/i, "");
    var defaultKind = "renders";
    var sep = folderPath.indexOf("\\") >= 0 ? "\\" : "/";
    var defaultFolder = folderPath + sep + "Renders";
    if (cfDpNorm(folderName) === "01 project") {
        var parent = null;
        try { parent = folder ? folder.parent : null; } catch (ePar) { parent = null; }
        var rootPath = parent && parent.fsName ? String(parent.fsName) : cfDpParentPath(folderPath);
        while (rootPath.length > 1 && (rootPath.charAt(rootPath.length - 1) === "/" || rootPath.charAt(rootPath.length - 1) === "\\")) {
            rootPath = rootPath.substring(0, rootPath.length - 1);
        }
        defaultFolder = rootPath + sep + "04 Output";
        defaultKind = "package";
    }
    return {
        projectFile: full,
        projectFolder: folderPath,
        projectName: projectName,
        defaultFolder: defaultFolder,
        defaultFolderKind: defaultKind
    };
}

function cfDpInspect() {
    if (!app.project) return cfDpFail("No After Effects project is open.");
    if (!app.project.file) return cfDpFail("Save the current project once before using Dispatch.");
    var comps = cfDpSelectedComps();
    if (!comps.length) return cfDpFail("Select one or more compositions in the Project panel, or open a composition and try again.");
    var proj = cfDpProjectInfo();
    var list = [], ids = [], i;
    for (i = 0; i < comps.length; i++) {
        var c = comps[i];
        var fps = 0;
        try { fps = Number(c.frameRate) || 0; } catch (eF) { fps = 0; }
        list.push({
            id: c.id,
            name: String(c.name),
            width: Number(c.width) || 0,
            height: Number(c.height) || 0,
            duration: Number(c.duration) || 0,
            fps: fps
        });
        ids.push(c.id);
    }
    return {
        dispatch: {
            comps: list,
            compIds: ids,
            count: list.length,
            projectName: proj.projectName,
            projectFolder: proj.projectFolder,
            defaultFolder: proj.defaultFolder,
            defaultFolderKind: proj.defaultFolderKind
        }
    };
}

function cfDpBrowse(p) {
    var startPath = p && p.start != null ? String(p.start) : "";
    var startFolder = null;
    try { if (startPath) startFolder = new Folder(startPath); } catch (e1) { startFolder = null; }
    if (!startFolder || !startFolder.exists) {
        try { startFolder = Folder.myDocuments; } catch (e2) { startFolder = null; }
    }
    var chosen = null;
    try {
        chosen = Folder.selectDialog("Choose where Dispatch should write rendered files", startFolder);
    } catch (e3) { chosen = null; }
    if (!chosen) return { dispatch: { cancelled: true, folder: "" } };
    return { dispatch: { cancelled: false, folder: chosen.fsName } };
}

function cfDpSignificantTokens(value) {
    var norm = cfDpNorm(value);
    var raw = norm.split(/[^a-z0-9.]+/);
    var out = [];
    var skip = { "the": 1, "a": 1, "match": 1, "render": 1, "settings": 1, "with": 1, "and": 1, "for": 1 };
    var i;
    for (i = 0; i < raw.length; i++) {
        var t = raw[i];
        if (!t) continue;
        if (skip[t]) continue;
        out.push(t);
    }
    return out;
}

function cfDpOutputMatchScore(templateName, wanted) {
    var t = cfDpNorm(templateName);
    var w = cfDpNorm(wanted);
    if (!t || !w) return 0;
    if (t === w) return 100;
    var tokens = cfDpSignificantTokens(wanted);
    if (!tokens.length) return t.indexOf(w) >= 0 ? 60 : 0;
    var matched = 0, i;
    for (i = 0; i < tokens.length; i++) {
        if (t.indexOf(tokens[i]) >= 0) matched++;
        /* Numbers matter: 15 Mbps must not silently fall back to 10 Mbps. */
        else if (/^[0-9]+$/.test(tokens[i])) return 0;
    }
    var ratio = matched / tokens.length;
    if (ratio < 0.6) return 0;
    var score = Math.round(ratio * 80) + (matched === tokens.length ? 10 : 0);
    if (w.indexOf("alpha") < 0 && t.indexOf("alpha") >= 0) score -= 15;
    if (w.indexOf("sequence") < 0 && t.indexOf("sequence") >= 0) score -= 8;
    return Math.max(1, score);
}

function cfDpPickOutputTemplate(templates, wanted) {
    if (!templates || !templates.length) return null;
    var best = null, bestScore = 0, i;
    for (i = 0; i < templates.length; i++) {
        var score = cfDpOutputMatchScore(templates[i], wanted);
        if (score > bestScore) {
            bestScore = score;
            best = templates[i];
        }
    }
    return best;
}

function cfDpPickRenderTemplate(templates, wanted) {
    if (!templates || !templates.length) return null;
    var want = cfDpNorm(wanted) || "best settings";
    var i;
    for (i = 0; i < templates.length; i++) {
        if (cfDpNorm(templates[i]) === want) return templates[i];
    }
    for (i = 0; i < templates.length; i++) {
        var t = cfDpNorm(templates[i]);
        if (t.indexOf(want) >= 0 || want.indexOf(t) >= 0) return templates[i];
    }
    if (want === "best settings" || want === "current settings") return templates[0];
    return null;
}

function cfDpExtFromTemplate(templateName) {
    var n = cfDpNorm(templateName);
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

function cfDpDispatch(p) {
    if (!app.project) return cfDpFail("No After Effects project is open.");
    if (!app.project.file) return cfDpFail("Save the current project once before using Dispatch.");
    var preset = (p && p.preset) || {};
    var folderPath = cfDpTrim(p && p.folder != null ? p.folder : "");
    if (!folderPath) return cfDpFail("Choose an output folder.");
    if (!cfDpEnsureFolder(folderPath)) return cfDpFail("Could not create output folder: " + folderPath);
    var resolved = cfDpResolveComps(p);
    if (resolved.error) return cfDpFail(resolved.error);
    var comps = resolved.comps;
    var wantedOut = cfDpTrim(preset.outputTemplate);
    if (!wantedOut) return cfDpFail("Choose an output module template in the preset.");
    var wantedRender = cfDpTrim(preset.renderTemplate) || "Best Settings";
    var range = cfDpNorm(preset.range) === "workarea" ? "workarea" : "fullcomp";
    var ext = cfDpTrim(preset.ext);
    if (!ext || ext.charAt(0) !== ".") ext = cfDpExtFromTemplate(wantedOut);
    ext = ext.replace(/[^A-Za-z0-9.]/g, "");

    var items = p && p.items;
    var byId = {};
    var i, j;
    if (items && items.length !== undefined) {
        for (i = 0; i < items.length; i++) {
            if (items[i] && items[i].id !== undefined) byId[Number(items[i].id)] = items[i];
        }
    }
    var fileBases = {};
    var seenNames = {};
    for (i = 0; i < comps.length; i++) {
        var comp = comps[i];
        var rec = byId[comp.id];
        var rawBase = rec && rec.fileBase != null ? String(rec.fileBase) : String(comp.name);
        rawBase = cfDpTrim(rawBase);
        if (!rawBase) return cfDpFail("Enter a file name for every composition.");
        var base = cfDpSafeName(rawBase, comp.name);
        if (base.length > ext.length && cfDpNorm(base).lastIndexOf(cfDpNorm(ext)) === cfDpNorm(base).length - cfDpNorm(ext).length) {
            base = cfDpTrim(base.substring(0, base.length - ext.length));
            if (!base) base = cfDpSafeName(comp.name, "Comp");
        }
        var candidate = (base + ext).toLowerCase();
        if (seenNames[candidate]) return cfDpFail("Two compositions use the same output file name: " + base + ext);
        seenNames[candidate] = true;
        fileBases[comp.id] = { base: base, fullName: base + ext };
    }

    var added = [];
    var outputs = [];
    var matchedOutNames = [];
    var matchedRenderNames = [];
    try {
        for (i = 0; i < comps.length; i++) {
            var c = comps[i];
            var rq = app.project.renderQueue.items.add(c);
            added.push(rq);
            var rTemplates = [];
            try { rTemplates = rq.templates || []; } catch (eRT) { rTemplates = []; }
            var matchedRender = cfDpPickRenderTemplate(rTemplates, wantedRender);
            if (!matchedRender && cfDpNorm(wantedRender) !== "best settings" && cfDpNorm(wantedRender) !== "current settings") {
                throw new Error("Render settings template not found: " + wantedRender);
            }
            if (matchedRender) {
                try { rq.applyTemplate(matchedRender); }
                catch (eApplyRender) { throw new Error("Could not apply render settings template '" + matchedRender + "': " + eApplyRender); }
            }
            if (range === "workarea") {
                try {
                    rq.timeSpanStart = c.workAreaStart;
                    rq.timeSpanDuration = c.workAreaDuration;
                } catch (eRange) {
                    throw new Error("Could not set Work area range: " + eRange);
                }
            }
            var om = rq.outputModule(1);
            var oTemplates = [];
            try { oTemplates = om.templates || []; } catch (eOT) { oTemplates = []; }
            var matchedOut = cfDpPickOutputTemplate(oTemplates, wantedOut);
            if (!matchedOut) throw new Error("No matching output module template found for: " + wantedOut + " (add or rename it in After Effects, or edit the preset)");
            try { om.applyTemplate(matchedOut); }
            catch (eApplyOut) { throw new Error("Could not apply output module template '" + matchedOut + "': " + eApplyOut); }
            var fileName = fileBases[c.id].fullName;
            if (cfDpNorm(matchedOut).indexOf("sequence") >= 0 && fileName.indexOf("[####]") < 0) {
                var dot = fileName.lastIndexOf(".");
                if (dot > 0) fileName = fileName.substring(0, dot) + "_[####]" + fileName.substring(dot);
                else fileName += "_[####]";
            }
            var outFile = new File(cfDpJoinPath(folderPath, fileName));
            try { om.file = outFile; } catch (eFile) { throw new Error("Could not set output file: " + eFile); }
            rq.render = true;
            matchedOutNames.push(matchedOut);
            matchedRenderNames.push(matchedRender || wantedRender);
            outputs.push({
                comp: String(c.name),
                path: outFile.fsName,
                outputTemplate: matchedOut,
                renderTemplate: matchedRender || wantedRender
            });
        }
    } catch (err) {
        for (j = 0; j < added.length; j++) {
            try { added[j].remove(); } catch (eRemove) {}
        }
        return cfDpFail("Dispatch could not queue: " + String(err), cfSuiteErrorDetails(err));
    }

    var rendered = 0;
    var statusKnown = false;
    if (p && p.renderNow === true) {
        try {
            app.project.renderQueue.render();
        } catch (eRender) {
            return cfDpFail("Queued " + added.length + " item(s), but rendering failed: " + String(eRender), cfSuiteErrorDetails(eRender));
        }
        try {
            if (typeof RQItemStatus !== "undefined" && RQItemStatus.DONE !== undefined) {
                statusKnown = true;
                for (i = 0; i < added.length; i++) {
                    if (added[i].status === RQItemStatus.DONE) rendered++;
                }
            }
        } catch (eStatus) { statusKnown = false; }
        if (!statusKnown) rendered = added.length;
    }

    var summary;
    if (p && p.renderNow === true) {
        summary = rendered === added.length
            ? "Rendered " + added.length + " composition" + (added.length === 1 ? "" : "s")
            : "Rendered " + rendered + " of " + added.length + " composition" + (added.length === 1 ? "" : "s");
    } else {
        summary = "Queued " + added.length + " composition" + (added.length === 1 ? "" : "s") + " in Render Queue";
    }
    return {
        summary: summary,
        queued: added.length,
        rendered: (p && p.renderNow === true) ? rendered : 0,
        renderNow: !!(p && p.renderNow === true),
        folder: folderPath,
        outputs: outputs,
        outputTemplates: matchedOutNames,
        renderTemplates: matchedRenderNames
    };
}

function cfDispatch(p) {
    var op = p && p.op ? String(p.op) : "inspect";
    try {
        if (op === "inspect") return cfDpInspect(p);
        if (op === "browse") return cfDpBrowse(p);
        if (op === "dispatch") return cfDpDispatch(p);
        return cfDpFail("Unknown Dispatch action.");
    } catch (err) {
        return cfDpFail("Dispatch failed: " + String(err), cfSuiteErrorDetails(err));
    }
}
