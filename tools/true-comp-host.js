/* ============================================================================
   CONTROL FREAKY - True Comp Duplicator host engine (slim v3)
   Native True Comp Duplicator modal host: inspect the selected comp
   hierarchy and duplicate it with copies, optional prefix/suffix rename,
   automatic trailing-number numbering, expression updates, optional group
   folder, and always selecting the new top-level duplicates.

   Core logic adapted from True Comp Duplicator v3.9.14 (Brennan Chapman),
   trimmed to the slim modal options. Unused legacy options (search/replace,
   label colour, exclude, depth limit, footage/solid duplication, collect
   dependencies) are intentionally not exposed here.
   ========================================================================== */

function cfTcFail(message, details) {
    return cfSuiteFail(message, "True Comp Duplicator", details || "");
}

function cfTcTrim(value) {
    return String(value == null ? "" : value).replace(/^\s+|\s+$/g, "");
}

function cfTcPad(num, size) {
    var s = String(num);
    while (s.length < size) s = "0" + s;
    return s;
}

function cfTcSelectedItems() {
    var sel = [];
    try { sel = app.project.selection || []; } catch (eSel) { sel = []; }
    return sel.slice(0);
}

function cfTcResolveComps(p) {
    var ids = p && p.compIds;
    var comps = [], i, j, k;
    if (ids && ids.length !== undefined && ids.length > 0) {
        var wanted = {};
        for (i = 0; i < ids.length; i++) wanted[String(ids[i])] = true;
        for (j = 1; j <= app.project.numItems; j++) {
            var item = null;
            try { item = app.project.item(j); } catch (eItem) { item = null; }
            if (item && item instanceof CompItem && wanted[String(item.id)]) {
                comps.push(item);
                delete wanted[String(item.id)];
            }
        }
        for (k in wanted) {
            if (wanted[k] === true) return { error: "The selected compositions changed. Reopen True Comp Duplicator and try again." };
        }
        if (!comps.length) return { error: "The selected compositions changed. Reopen True Comp Duplicator and try again." };
        return { comps: comps };
    }
    var selected = cfTcSelectedItems();
    for (i = 0; i < selected.length; i++) {
        if (!(selected[i] instanceof CompItem)) {
            return { error: "Select one or more compositions in the Project panel. (Footage and folders can't be duplicated here.)" };
        }
        comps.push(selected[i]);
    }
    if (!comps.length) return { error: "Select one or more compositions in the Project panel." };
    return { comps: comps };
}

/* Unique hierarchy counts for the modal target line: comps (selected +
   nested), file footage referenced, and folders containing those comps. */
function cfTcHierarchyInfo(comps) {
    var seenComp = {}, seenFootage = {}, seenFolder = {};
    var compsCount = 0, footageCount = 0, foldersCount = 0;
    var rootId = -1;
    try { rootId = app.project.rootFolder.id; } catch (eRoot) {}
    function visitComp(comp) {
        if (seenComp[String(comp.id)]) return;
        seenComp[String(comp.id)] = true;
        compsCount++;
        try {
            var pf = comp.parentFolder;
            if (pf && String(pf.id) !== String(rootId) && !seenFolder[String(pf.id)]) {
                seenFolder[String(pf.id)] = true;
                foldersCount++;
            }
        } catch (eFolder) {}
        var n = 0;
        try { n = comp.numLayers; } catch (eNum) { n = 0; }
        for (var i = 1; i <= n; i++) {
            var src = null;
            try { src = comp.layer(i).source; } catch (eSrc) { src = null; }
            if (!src) continue;
            if (src instanceof CompItem) {
                visitComp(src);
            } else {
                try {
                    if (src.mainSource instanceof FileSource && !seenFootage[String(src.id)]) {
                        seenFootage[String(src.id)] = true;
                        footageCount++;
                    }
                } catch (eMs) {}
            }
        }
    }
    for (var c = 0; c < comps.length; c++) visitComp(comps[c]);
    return { comps: compsCount, folders: foldersCount, footage: footageCount };
}

/* Shared naming helper. Applies prefix/suffix first. When copies > 1 a number
   at the very end of the name is bumped by the copy index; otherwise the copy
   index is appended. Digits elsewhere (e.g. a prefix "v2_") are left alone.
   With copies = 1 the name is unchanged apart from prefix/suffix. */
function cfTcNumberTrailing(name, copyIndex, copies) {
    var out = String(name == null ? "" : name);
    if (!(copies > 1)) return out;
    var m = /(\d+)$/.exec(out);
    if (m) {
        var oldStr = m[1];
        var bumped = parseInt(oldStr, 10) + copyIndex;
        return out.substring(0, m.index) + cfTcPad(bumped, oldStr.length);
    }
    return out + copyIndex;
}

function cfTcRename(baseName, copyIndex, opts) {
    var name = String(baseName == null ? "" : baseName);
    if (opts.renameMode === "prefix") name = opts.renameText + name;
    else if (opts.renameMode === "suffix") name = name + opts.renameText;
    return cfTcNumberTrailing(name, copyIndex, opts.copies);
}

function cfTcFolderName(baseName, copyIndex, opts) {
    /* Group folder keeps the typed name (with trailing copy numbering when
       there are multiple copies); prefix/suffix do not apply to it. */
    return cfTcNumberTrailing(baseName, copyIndex, opts.copies);
}

function cfTcMappedLayerName(sourceComp, destComp, layerName) {
    var idx = -1, i;
    try {
        for (i = 1; i <= sourceComp.numLayers; i++) {
            if (sourceComp.layer(i).name === layerName) { idx = i; break; }
        }
        if (idx < 1) return null;
        return destComp.layer(idx).name;
    } catch (e) {
        return null;
    }
}

function cfTcTransformExpression(expression, myDestComp, records) {
    var expr = String(expression);
    var i;

    /* 1) comp("OldName") -> comp("NewName") for duplicated comps. */
    for (i = 0; i < records.length; i++) {
        var oldName = records[i].source.name;
        var newName = records[i].dest.name;
        if (oldName !== newName) {
            expr = expr.split('comp("' + oldName + '")').join('comp("' + newName + '")');
        }
    }

    /* 2) comp("DestName").layer("LayerName") -> mapped layer name. */
    var compLayerRe = /comp\("([^"]+)"\)\.layer\("([^"]+)"\)/g;
    expr = expr.replace(compLayerRe, function (match, compName, layerName) {
        for (var r = 0; r < records.length; r++) {
            if (records[r].dest.name === compName) {
                var mapped = cfTcMappedLayerName(records[r].source, records[r].dest, layerName);
                if (mapped != null) return 'comp("' + compName + '").layer("' + mapped + '")';
                return match;
            }
        }
        return match;
    });

    /* 3) thisComp.layer("LayerName") -> mapped layer name in the duplicate. */
    var myRecord = null;
    for (i = 0; i < records.length; i++) {
        if (records[i].dest === myDestComp || records[i].dest.id === myDestComp.id) { myRecord = records[i]; break; }
    }
    if (myRecord) {
        var thisLayerRe = /thisComp\.layer\("([^"]+)"\)/g;
        expr = expr.replace(thisLayerRe, function (match, layerName) {
            var mapped2 = cfTcMappedLayerName(myRecord.source, myRecord.dest, layerName);
            if (mapped2 != null) return 'thisComp.layer("' + mapped2 + '")';
            return match;
        });
    }
    return expr;
}

function cfTcProcessProperties(group, myDestComp, records, out) {
    var count = 0, i;
    try { count = group.numProperties; } catch (eNum) { count = 0; }
    for (i = 1; i <= count; i++) {
        var prop = null;
        try { prop = group.property(i); } catch (eProp) { prop = null; }
        if (!prop) continue;
        var isGroup = false;
        try { isGroup = (prop.numProperties !== undefined && prop.numProperties > 0); } catch (eGrp) { isGroup = false; }
        if (isGroup) {
            cfTcProcessProperties(prop, myDestComp, records, out);
        }
        var canSet = false;
        try { canSet = !!prop.canSetExpression; } catch (eCan) { canSet = false; }
        if (!canSet) continue;
        var orig = "";
        try { orig = prop.expression; } catch (eExp) { orig = ""; }
        if (!orig || orig === "") continue;
        var enabled = true, errText = "";
        try { enabled = prop.expressionEnabled !== false; } catch (eEn) {}
        try { errText = prop.expressionError || ""; } catch (eErr) { errText = ""; }
        if (!enabled || errText) continue;
        var changed = cfTcTransformExpression(orig, myDestComp, records);
        if (changed === orig) continue;
        try {
            prop.expression = changed;
            out.updated++;
        } catch (eSet) {
            out.errors.push((myDestComp.name || "Comp") + " - " + (prop.name || "property") + ": " + String(eSet));
        }
    }
    return out;
}

function cfTcUpdateExpressions(duplicateRecords) {
    var out = { updated: 0, errors: [] };
    for (var i = 0; i < duplicateRecords.length; i++) {
        var destComp = duplicateRecords[i].dest;
        for (var j = 1; j <= destComp.numLayers; j++) {
            var layer = null;
            try { layer = destComp.layer(j); } catch (eLayer) { layer = null; }
            if (!layer) continue;
            cfTcProcessProperties(layer, destComp, duplicateRecords, out);
        }
    }
    return out;
}

function cfTcDupComp(sourceComp, groupFolder, mapComp, records, opts, copyIndex, created) {
    var dest = sourceComp.duplicate();
    created.push(dest);
    dest.name = cfTcRename(sourceComp.name, copyIndex, opts);
    mapComp[String(sourceComp.id)] = dest;
    records.push({ source: sourceComp, dest: dest });
    if (groupFolder) {
        try { dest.parentFolder = groupFolder; } catch (eParent) {}
    }
    /* Relink nested comp layers; shared sub-comps are duplicated once per copy
       and every reference points to the same duplicate. Footage/solids remain
       shared with the original (legacy default). */
    for (var i = 1; i <= dest.numLayers; i++) {
        var layer = null;
        try { layer = dest.layer(i); } catch (eLayer) { layer = null; }
        if (!layer) continue;
        var src = null;
        try { src = layer.source; } catch (eSrc) { src = null; }
        if (!src || !(src instanceof CompItem)) continue;
        var mapped = mapComp[String(src.id)];
        if (!mapped) mapped = cfTcDupComp(src, groupFolder, mapComp, records, opts, copyIndex, created);
        try {
            layer.replaceSource(mapped, false);
        } catch (eRep) {
            throw new Error("Could not relink layer \"" + layer.name + "\": " + String(eRep));
        }
    }
    return dest;
}

function cfTcNormalizeOptions(p) {
    var copies = parseInt(p && p.copies, 10);
    if (!isFinite(copies) || copies < 1) copies = NaN;
    var renameMode = String((p && p.renameMode) || "none").toLowerCase();
    if (renameMode !== "prefix" && renameMode !== "suffix") renameMode = "none";
    return {
        copies: copies,
        renameMode: renameMode,
        renameText: cfTcTrim(p && p.renameText),
        updateExpressions: !(p && p.updateExpressions === false),
        groupFolder: !!(p && p.groupFolder),
        folderName: cfTcTrim(p && p.folderName)
    };
}

function cfTcInspect(p) {
    var resolved = cfTcResolveComps({});
    if (resolved.error) return cfTcFail(resolved.error);
    var comps = resolved.comps;
    var info = cfTcHierarchyInfo(comps);
    var ids = [], i, names = [];
    for (i = 0; i < comps.length; i++) {
        ids.push(comps[i].id);
        names.push(comps[i].name);
    }
    return {
        trueComp: {
            compIds: ids,
            compNames: names,
            selectedCount: comps.length,
            compCount: info.comps,
            folderCount: info.folders,
            footageCount: info.footage,
            defaultFolder: "Duplicated Comps"
        }
    };
}

function cfTcDuplicate(p) {
    var resolved = cfTcResolveComps(p || {});
    if (resolved.error) return cfTcFail(resolved.error);
    var comps = resolved.comps;
    var opts = cfTcNormalizeOptions(p || {});
    if (isNaN(opts.copies)) return cfTcFail("Invalid Copy Value — must be a positive integer greater than zero.");
    if (opts.renameMode !== "none" && opts.renameText === "") {
        return cfTcFail("No value supplied for " + (opts.renameMode === "prefix" ? "Prefix" : "Suffix") + ".");
    }
    if (opts.groupFolder && opts.folderName === "") return cfTcFail("No value supplied for Group Into Folder.");

    var originalSelection = cfTcSelectedItems();
    var createdComps = [];
    var createdFolders = [];
    var allTopDuplicates = [];
    var totalExpressions = 0;
    var expressionErrors = [];
    var copyIndex, i;

    app.beginUndoGroup("True Comp Duplicator");
    try {
        for (copyIndex = 1; copyIndex <= opts.copies; copyIndex++) {
            var groupFolder = null;
            if (opts.groupFolder) {
                var fName = cfTcFolderName(opts.folderName, copyIndex, opts);
                groupFolder = app.project.items.addFolder(fName);
                createdFolders.push(groupFolder);
                var sample = comps[0];
                var placeParent = null;
                try {
                    var pf = sample.parentFolder;
                    if (pf && pf.parentFolder) placeParent = pf.parentFolder;
                    else placeParent = pf || app.project.rootFolder;
                } catch (ePf) { placeParent = null; }
                if (placeParent) {
                    try { groupFolder.parentFolder = placeParent; } catch (eParent) {}
                }
            }
            var mapComp = {};
            var records = [];
            var topDuplicates = [];
            for (i = 0; i < comps.length; i++) {
                var dest = mapComp[String(comps[i].id)];
                if (!dest) dest = cfTcDupComp(comps[i], groupFolder, mapComp, records, opts, copyIndex, createdComps);
                topDuplicates.push(dest);
            }
            if (opts.updateExpressions) {
                var expRes = cfTcUpdateExpressions(records);
                totalExpressions += expRes.updated;
                for (i = 0; i < expRes.errors.length; i++) expressionErrors.push(expRes.errors[i]);
            }
            for (i = 0; i < topDuplicates.length; i++) allTopDuplicates.push(topDuplicates[i]);
        }
    } catch (err) {
        for (i = createdComps.length - 1; i >= 0; i--) {
            try { createdComps[i].remove(); } catch (eRemoveComp) {}
        }
        for (i = createdFolders.length - 1; i >= 0; i--) {
            try { createdFolders[i].remove(); } catch (eRemoveFolder) {}
        }
        try { app.endUndoGroup(); } catch (eEndFail) {}
        for (i = 0; i < originalSelection.length; i++) {
            try { originalSelection[i].selected = true; } catch (eReselect) {}
        }
        return cfTcFail("True Comp Duplicator could not finish.", err && err.message ? String(err.message) : String(err));
    }
    try { app.endUndoGroup(); } catch (eEnd) {}

    /* Always select the new top-level duplicates (replaces the original
       Project panel selection). */
    for (i = 1; i <= app.project.numItems; i++) {
        try { app.project.item(i).selected = false; } catch (eClear) {}
    }
    for (i = 0; i < allTopDuplicates.length; i++) {
        try { allTopDuplicates[i].selected = true; } catch (eSelect) {}
    }

    var totalComps = createdComps.length;
    var summary = "Duplicated " + totalComps + " comp" + (totalComps === 1 ? "" : "s");
    if (opts.copies > 1) summary += " (" + opts.copies + " copies)";
    if (totalExpressions > 0) summary += " · " + totalExpressions + " expression" + (totalExpressions === 1 ? "" : "s") + " updated";
    if (createdFolders.length === 1) summary += " · in " + createdFolders[0].name;
    else if (createdFolders.length > 1) summary += " · in " + createdFolders.length + " new folders";
    return {
        summary: summary,
        copies: opts.copies,
        comps: totalComps,
        folders: createdFolders.length,
        topDuplicates: allTopDuplicates.length,
        expressions: totalExpressions,
        expressionErrors: expressionErrors,
        selectedIds: (function () {
            var out = [];
            for (var s = 0; s < allTopDuplicates.length; s++) out.push(allTopDuplicates[s].id);
            return out;
        })()
    };
}

function cfTrueComp(p) {
    var op = (p && p.op) ? String(p.op) : "inspect";
    if (op === "duplicate") return cfTcDuplicate(p);
    if (op === "inspect") return cfTcInspect(p);
    return cfTcFail("Unknown True Comp Duplicator operation: " + op);
}
