/* ============================================================================
   CONTROL FREAKY - Comp Packager host engine
   Native Comp Packager modal host: inspect, browse, package. The packaging
   engine (safe save -> temp copy -> reduce -> collect/organise -> save ->
   reopen original -> report) is carried over from Picky Packer v0.1 B006 and
   extended with best-effort font scanning/collection and a fonts report section.
   ========================================================================== */
var CF_CP_HOST_API = null;
function cfCompPackagerHostFactory() {

    var SCRIPT_NAME = "Comp Packager";
    var VERSION = "0.1 B006";

    function fail(message) {
        cfAlert(SCRIPT_NAME + "\n\n" + message);
        return false;
    }

    function safeName(value) {
        var name = String(value || "Untitled");
        name = name.replace(/[\\\/:*?\"<>|]/g, "_");
        name = name.replace(/^\s+|\s+$/g, "");
        name = name.replace(/[\.\s]+$/g, "");
        return name.length ? name : "Untitled";
    }

    function ensureFolder(folder) {
        if (folder.exists) return true;
        return folder.create();
    }

    function joinPath(folder, child) {
        return new File(folder.fsName + "/" + child);
    }

    function joinFolder(folder, child) {
        return new Folder(folder.fsName + "/" + child);
    }

    function filePathString(file) {
        if (file && file.fsName) return String(file.fsName);
        return String(file || "");
    }

    function pathKey(file) {
        var value = filePathString(file).replace(/\\/g, "/");
        if ($.os.toLowerCase().indexOf("windows") >= 0) value = value.toLowerCase();
        return value;
    }

    function normalizedPath(file) {
        return pathKey(file);
    }

    function xmlEscapeAttribute(value) {
        return String(value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&apos;");
    }

    function xmlUnescapeAttribute(value) {
        return String(value)
            .replace(/&quot;/g, "\"")
            .replace(/&apos;/g, "'")
            .replace(/&lt;/g, "<")
            .replace(/&gt;/g, ">")
            .replace(/&#x([0-9a-fA-F]+);/g, function (m, hex) { return String.fromCharCode(parseInt(hex, 16)); })
            .replace(/&#([0-9]+);/g, function (m, dec) { return String.fromCharCode(parseInt(dec, 10)); })
            .replace(/&amp;/g, "&");
    }

    function isLayeredStillExtension(ext) {
        return ext === "psd" || ext === "psb" || ext === "ai" || ext === "pdf";
    }

    /* AE's FootageItem.replace() loads the whole file for layered stills and
       drops the PSD/AI layer binding (the item flattens to the merged image).
       Relink those items by patching only the stored XML fileReference fullpath
       values instead: layer index, layer dimensions, layer styles and any
       custom item name survive untouched, even after a manual rename. */
    function patchAepxFileReferences(aepxFile, replacements, report) {
        if (!aepxFile || !aepxFile.exists) throw new Error("Temporary project XML was not created.");
        var byKey = {};
        var i;
        for (i = 0; i < replacements.length; i++) {
            var fromKey = pathKey(replacements[i].from);
            if (!fromKey || byKey[fromKey]) continue;
            byKey[fromKey] = {
                fromPath: filePathString(replacements[i].from),
                toPath: filePathString(replacements[i].to),
                count: 0
            };
        }

        var raw = "";
        aepxFile.encoding = "UTF-8";
        if (!aepxFile.open("r")) throw new Error("Could not read the temporary project XML.");
        try { raw = aepxFile.read(); } finally { try { aepxFile.close(); } catch (eClose) {} }

        var re = /<(?:[A-Za-z0-9_]+:)?fileReference\b[^>]*\bfullpath="([^"]*)"/g;
        var output = "";
        var lastIndex = 0;
        var match = null;
        var total = 0;
        while ((match = re.exec(raw)) !== null) {
            output += raw.substring(lastIndex, match.index);
            var attrValue = match[1];
            var attrKey = pathKey(xmlUnescapeAttribute(attrValue));
            if (byKey[attrKey]) {
                var entry = byKey[attrKey];
                var prefix = match[0].substring(0, match[0].length - attrValue.length - 1);
                output += prefix + xmlEscapeAttribute(entry.toPath) + "\"";
                entry.count++;
                total++;
            } else {
                output += match[0];
            }
            lastIndex = match.index + match[0].length;
        }
        output += raw.substring(lastIndex);

        var patchedFiles = 0;
        for (i = 0; i < replacements.length; i++) {
            var checkKey = pathKey(replacements[i].from);
            if (byKey[checkKey] && byKey[checkKey].count <= 0) {
                throw new Error("Could not find the layered source path in the project XML: " + byKey[checkKey].fromPath);
            }
        }
        for (i = 0; i < replacements.length; i++) {
            var seenKey = pathKey(replacements[i].from);
            if (byKey[seenKey] && byKey[seenKey].count > 0) {
                patchedFiles++;
                delete byKey[seenKey];
            }
        }

        aepxFile.encoding = "UTF-8";
        if (!aepxFile.open("w")) throw new Error("Could not write the patched project XML.");
        try { aepxFile.write(output); } finally { try { aepxFile.close(); } catch (eClose2) {} }

        if (report) {
            report.layeredXmlRefs += total;
            report.layeredXmlFiles += patchedFiles;
        }
        return total;
    }

    function uniqueFile(folder, fileName, reserved) {
        var dot = fileName.lastIndexOf(".");
        var stem = dot > 0 ? fileName.substring(0, dot) : fileName;
        var ext = dot > 0 ? fileName.substring(dot) : "";
        var candidate = new File(folder.fsName + "/" + fileName);
        var key = normalizedPath(candidate);
        var index = 2;
        while (candidate.exists || reserved[key]) {
            var suffix = "_" + (index < 10 ? "00" : index < 100 ? "0" : "") + index;
            candidate = new File(folder.fsName + "/" + stem + suffix + ext);
            key = normalizedPath(candidate);
            index++;
        }
        reserved[key] = true;
        return candidate;
    }

    function copyFile(source, destination) {
        if (!source || !source.exists) return false;
        return source.copy(destination.fsName);
    }

    function extensionOf(fileName) {
        var dot = fileName.lastIndexOf(".");
        return dot >= 0 ? fileName.substring(dot + 1).toLowerCase() : "";
    }

    function mediaCategory(item, sourceFile, folders) {
        var ext = extensionOf(sourceFile.name);
        var audio = { wav:1, aif:1, aiff:1, mp3:1, m4a:1, aac:1, flac:1, ogg:1 };
        var still = { png:1, jpg:1, jpeg:1, tif:1, tiff:1, tga:1, bmp:1, gif:1, webp:1, exr:1, psd:1, ai:1, eps:1, dpx:1, cin:1 };
        var sequence = false;
        try {
            sequence = !!(still[ext] && item.mainSource && !item.mainSource.isStill && /\d+\.[^\.]+$/.test(sourceFile.name));
        } catch (ignore) {}
        if (sequence) return { folder: folders.sequences, type: "sequence" };
        if (audio[ext]) return { folder: folders.audio, type: "file" };
        if (still[ext]) return { folder: folders.images, type: "file" };
        return { folder: folders.video, type: "file" };
    }

    function sequenceParts(fileName) {
        var match = fileName.match(/^(.*?)(\d+)(\.[^\.]+)$/);
        if (!match) return null;
        return { prefix: match[1], digits: match[2].length, suffix: match[3] };
    }

    function escapeRegExp(text) {
        return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }

    function removeTree(folder) {
        if (!folder || !folder.exists) return;
        var entries = folder.getFiles();
        var i;
        for (i = 0; i < entries.length; i++) {
            if (entries[i] instanceof Folder) removeTree(entries[i]);
            else try { entries[i].remove(); } catch (ignore) {}
        }
        try { folder.remove(); } catch (ignore2) {}
    }

    function copySequence(sourceFile, destinationFolder, reserved) {
        var parts = sequenceParts(sourceFile.name);
        if (!parts) return null;
        var matcher = new RegExp("^" + escapeRegExp(parts.prefix) + "(\\d{" + parts.digits + "})" + escapeRegExp(parts.suffix) + "$", "i");
        var entries = sourceFile.parent.getFiles();
        var matches = [];
        var i;
        for (i = 0; i < entries.length; i++) {
            if (entries[i] instanceof File && matcher.test(entries[i].name)) matches.push(entries[i]);
        }
        matches.sort(function(a, b) { return a.name < b.name ? -1 : a.name > b.name ? 1 : 0; });
        if (!matches.length) return null;

        var sequenceFolderName = safeName(parts.prefix.replace(/[._\-\s]+$/g, "")) + "_sequence";
        var targetSequenceFolder = joinFolder(destinationFolder, sequenceFolderName);
        var suffix = 2;
        while (targetSequenceFolder.exists) {
            targetSequenceFolder = joinFolder(destinationFolder, sequenceFolderName + "_" + (suffix < 10 ? "00" : suffix < 100 ? "0" : "") + suffix);
            suffix++;
        }
        if (!ensureFolder(targetSequenceFolder)) return null;

        var firstCopied = null;
        for (i = 0; i < matches.length; i++) {
            var target = uniqueFile(targetSequenceFolder, matches[i].name, reserved);
            if (!copyFile(matches[i], target)) {
                removeTree(targetSequenceFolder);
                return null;
            }
            if (!firstCopied) firstCopied = target;
        }
        return { first: firstCopied, count: matches.length, folder: targetSequenceFolder };
    }

    function selectedComps() {
        var selection = app.project.selection;
        var found = [];
        var seen = {};
        var i;
        for (i = 0; i < selection.length; i++) {
            if (selection[i] instanceof CompItem && !seen[selection[i].id]) {
                seen[selection[i].id] = true;
                found.push(selection[i]);
            }
        }
        if (!found.length && app.project.activeItem && app.project.activeItem instanceof CompItem) {
            found.push(app.project.activeItem);
        }
        return found;
    }

    function defaultExportName(comps) {
        if (comps.length === 1) return safeName(comps[0].name);

        var projectName = "Project";
        try {
            if (app.project && app.project.file) {
                projectName = app.project.file.name.replace(/\.aep$/i, "");
            }
        } catch (ignore) {}
        return safeName(projectName);
    }

    function createFolders(parent, exportName) {
        var root = joinFolder(parent, exportName);
        if (root.exists) return { error: "A folder named '" + exportName + "' already exists at the chosen location." };
        if (!ensureFolder(root)) return { error: "Could not create the package folder." };

        var result = {
            root: root,
            project: joinFolder(root, "01 Project"),
            assets: joinFolder(root, "02 Assets"),
            documents: joinFolder(root, "03 Documents"),
            output: joinFolder(root, "04 Output"),
            bin: joinFolder(root, "05 Bin")
        };
        result.fonts = joinFolder(result.documents, "Fonts");
        result.video = joinFolder(result.assets, "Video");
        result.audio = joinFolder(result.assets, "Audio");
        result.images = joinFolder(result.assets, "Images");
        result.sequences = joinFolder(result.assets, "Sequences");
        result.imports = joinFolder(result.assets, "Imports");
        result.proxies = joinFolder(result.assets, "Proxies");
        result.proxyVideo = joinFolder(result.proxies, "Video");
        result.proxySequences = joinFolder(result.proxies, "Sequences");

        var all = [
            result.project, result.assets, result.video, result.audio,
            result.images, result.sequences, result.imports,
            result.proxies, result.proxyVideo, result.proxySequences,
            result.documents, result.output, result.bin
        ];
        var i;
        for (i = 0; i < all.length; i++) {
            if (!ensureFolder(all[i])) return { error: "Could not create package folder: " + all[i].fsName, root: root };
        }
        return result;
    }

    function writeList(file, heading, values) {
        if (!values.length) return;
        file.writeln(heading);
        var i;
        for (i = 0; i < values.length; i++) file.writeln("- " + values[i]);
        file.writeln("");
    }

    function writeReport(root, exportName, compNames, report) {
        var file = new File(root.fsName + "/" + exportName + "_Package_Report.txt");
        file.encoding = "UTF-8";
        if (!file.open("w")) return false;
        try {
            file.writeln(SCRIPT_NAME + " " + VERSION);
            file.writeln("Package: " + exportName);
            file.writeln("Created: " + new Date().toString());
            file.writeln("");
            file.writeln("ROOT COMPOSITIONS");
            var i;
            for (i = 0; i < compNames.length; i++) file.writeln("- " + compNames[i]);
            file.writeln("");
            file.writeln("COLLECTED ASSETS");
            file.writeln("Unique source files copied: " + report.copied);
            file.writeln("Duplicate source references reused: " + report.duplicatesReused);
            file.writeln("Source items relinked: " + report.relinked);
            file.writeln("Layered still items relinked via project XML: " + report.layeredXmlStills);
            file.writeln("Project XML source paths patched: " + report.layeredXmlRefs);
            file.writeln("Sequence frames copied: " + report.sequenceFrames);
            file.writeln("");
            file.writeln("PROXIES");
            file.writeln("Unique proxy files copied: " + report.proxies);
            file.writeln("Proxy sequence frames copied: " + report.proxySequenceFrames);
            file.writeln("Proxy items relinked: " + report.proxyItemsRelinked);
            file.writeln("Duplicate proxy references reused: " + report.proxyDuplicatesReused);
            file.writeln("");
            file.writeln("PACKAGED AEP ORGANISATION");
            file.writeln("Main compositions organised: " + report.organizedMain);
            file.writeln("Precompositions organised: " + report.organizedPrecomps);
            file.writeln("File-backed assets organised: " + report.organizedAssets);
            file.writeln("Generated solids organised: " + report.organizedSolids);
            file.writeln("Recognised import folders preserved: " + report.organizedImports);
            file.writeln("Empty legacy folders removed: " + report.removedLegacyFolders);
            file.writeln("");
            file.writeln("LEGACY VERSION COPY");
            file.writeln("Legacy copy requested: " + (report.legacyRequested ? ("AE " + report.legacyYear + " (" + report.legacyMajor + ".x)") : "No"));
            if (report.legacyRequested) {
                file.writeln("Legacy copy created: " + (report.legacyCreated ? report.legacySavedName : "No"));
                if (report.legacyMessage) file.writeln(report.legacyMessage);
            }
            file.writeln("");
            file.writeln("INTERNAL AFTER EFFECTS SOURCES");
            file.writeln("Solids and generated sources retained: " + report.internalSources);
            file.writeln("");
            file.writeln("FONTS USED");
            file.writeln("Font collection: " + (report.fontCollectionEnabled ? "On (best effort)" : "Off"));
            file.writeln("Unique fonts used: " + report.fontsUsed.length);
            file.writeln("Font files copied: " + report.fontsCopied.length);
            file.writeln("Fonts needing manual installation: " + report.fontsMissing.length);
            if (!report.fontsUsed.length) {
                file.writeln("- No text-layer fonts found in the packaged compositions.");
            } else {
                var fi, fj, fStatus;
                for (fi = 0; fi < report.fontsUsed.length; fi++) {
                    fStatus = report.fontCollectionEnabled ? "install manually" : "not collected (font collection off)";
                    for (fj = 0; fj < report.fontsCopied.length; fj++) {
                        if (report.fontsCopied[fj].indexOf(report.fontsUsed[fi] + " | ") === 0) {
                            fStatus = "copied as " + report.fontsCopied[fj].substring((report.fontsUsed[fi] + " | ").length);
                            break;
                        }
                    }
                    file.writeln("- " + report.fontsUsed[fi] + " | " + fStatus);
                }
            }
            if (report.fontCollectionEnabled) {
                file.writeln("Font licensing note: Font files were copied only when found locally. Verify font licenses before sharing this package.");
            }
            file.writeln("");
            file.writeln("ATTENTION REQUIRED");
            file.writeln("Missing file-backed sources: " + report.missing.length);
            file.writeln("Missing proxies: " + report.missingProxies.length);
            file.writeln("Placeholder sources: " + report.placeholders.length);
            file.writeln("Copy failures: " + report.copyFailures.length);
            file.writeln("Relink failures: " + report.relinkFailures.length);
            file.writeln("Proxy failures: " + report.proxyFailures.length);
            file.writeln("Fonts missing (Collect fonts on): " + report.fontsMissing.length);
            file.writeln("Font copy failures: " + report.fontCopyFailures.length);
            file.writeln("");
            writeList(file, "MISSING FILE-BACKED SOURCES", report.missing);
            writeList(file, "MISSING PROXIES", report.missingProxies);
            writeList(file, "PLACEHOLDER SOURCES", report.placeholders);
            writeList(file, "COPY FAILURES", report.copyFailures);
            writeList(file, "RELINK FAILURES", report.relinkFailures);
            writeList(file, "PROXY FAILURES", report.proxyFailures);
            writeList(file, "FONTS NEEDING MANUAL INSTALLATION", report.fontsMissing);
            writeList(file, "FONT COPY FAILURES", report.fontCopyFailures);
            file.writeln("NOT PACKAGED AUTOMATICALLY");
            file.writeln("- Font files that could not be located locally (install manually)");
            file.writeln("- Third-party plugins and effects");
            file.writeln("- Effect-specific external assets, LUTs, scripts, or Dynamic Link dependencies");
            file.writeln("- Historical source AEP files whose origin cannot be proven from the current project");
            file.close();
            return true;
        } catch (error) {
            try { file.close(); } catch (ignore) {}
            return false;
        }
    }

    function isSolidSource(source) {
        try { return source instanceof SolidSource; } catch (ignore) { return false; }
    }

    function isPlaceholderSource(source) {
        try { return source instanceof PlaceholderSource; } catch (ignore) { return false; }
    }

    function isFileSource(source) {
        try { return source instanceof FileSource; } catch (ignore) { return false; }
    }

    function missingDescription(item) {
        var missingPath = "";
        try { missingPath = item.mainSource.missingFootagePath || ""; } catch (ignore) {}
        return item.name + (missingPath ? " | " + missingPath : "");
    }

    function isProxyCapable(item) {
        return (item instanceof FootageItem) || (item instanceof CompItem);
    }

    function sequenceCandidate(source, sourceFile) {
        if (!source || !sourceFile) return false;
        var still = { png:1, jpg:1, jpeg:1, tif:1, tiff:1, tga:1, bmp:1, gif:1, webp:1, exr:1, psd:1, dpx:1, cin:1 };
        var ext = extensionOf(sourceFile.name);
        try { return !!(still[ext] && !source.isStill && /\d+\.[^\.]+$/.test(sourceFile.name)); }
        catch (ignore) { return false; }
    }

    function sourceSequenceKey(sourceFile) {
        var parts = sequenceParts(sourceFile.name);
        if (!parts) return normalizedPath(sourceFile);
        return normalizedPath(sourceFile.parent) + "|" + parts.prefix.toLowerCase() + "|" + parts.digits + "|" + parts.suffix.toLowerCase();
    }

    function proxyMissingDescription(item, proxySource) {
        var missingPath = "";
        try { missingPath = proxySource.missingFootagePath || ""; } catch (ignore) {}
        return item.name + (missingPath ? " | " + missingPath : " | assigned proxy file is unavailable");
    }

    function packageProxy(item, folders, reserved, proxyFileMap, proxySequenceMap, report) {
        if (!isProxyCapable(item)) return;

        var proxySource = null;
        try { proxySource = item.proxySource; } catch (ignoreProxy) {}
        if (!proxySource) return;

        var originalUseProxy = false;
        try { originalUseProxy = !!item.useProxy; } catch (ignoreUse) {}

        var sourceFile = null;
        try { sourceFile = proxySource.file; } catch (ignoreFile) {}
        if (!sourceFile || !sourceFile.exists) {
            report.missingProxies.push(proxyMissingDescription(item, proxySource));
            return;
        }

        if (sequenceCandidate(proxySource, sourceFile)) {
            var sequenceKey = sourceSequenceKey(sourceFile);
            var sequenceResult = proxySequenceMap[sequenceKey];
            if (!sequenceResult) {
                sequenceResult = copySequence(sourceFile, folders.proxySequences, reserved);
                if (sequenceResult) {
                    proxySequenceMap[sequenceKey] = sequenceResult;
                    report.proxySequenceFrames += sequenceResult.count;
                }
            } else {
                report.proxyDuplicatesReused++;
            }

            if (!sequenceResult || !sequenceResult.first) {
                report.proxyFailures.push(item.name + " | proxy sequence could not be copied: " + sourceFile.fsName);
                return;
            }

            try {
                item.setProxyWithSequence(sequenceResult.first, false);
                item.useProxy = originalUseProxy;
                report.proxyItemsRelinked++;
            } catch (sequenceProxyError) {
                report.proxyFailures.push(item.name + " | proxy sequence copied but relink failed: " + sequenceProxyError.toString());
            }
            return;
        }

        var key = normalizedPath(sourceFile);
        var target = proxyFileMap[key];
        if (!target) {
            target = uniqueFile(folders.proxyVideo, sourceFile.name, reserved);
            if (!copyFile(sourceFile, target)) {
                report.proxyFailures.push(item.name + " | proxy could not be copied: " + sourceFile.fsName);
                return;
            }
            proxyFileMap[key] = target;
            report.proxies++;
        } else {
            report.proxyDuplicatesReused++;
        }

        try {
            item.setProxy(target);
            item.useProxy = originalUseProxy;
            report.proxyItemsRelinked++;
        } catch (error) {
            report.proxyFailures.push(item.name + " | proxy copied but relink failed: " + error.toString());
        }
    }

    function packageFootage(folders, includeProxies, report) {
        var reserved = {};
        var copiedMap = {};
        var layeredSourceKeys = {};
        var layeredStillMap = [];
        var sequenceMap = {};
        var proxyFileMap = {};
        var proxySequenceMap = {};
        var i;

        for (i = 1; i <= app.project.numItems; i++) {
            var item = app.project.item(i);
            if (!(item instanceof FootageItem)) continue;

            var source = null;
            try { source = item.mainSource; } catch (ignoreSource) {}

            if (isSolidSource(source)) {
                report.internalSources++;
            } else if (isPlaceholderSource(source)) {
                report.placeholders.push(item.name);
            } else if (isFileSource(source)) {
                var sourceFile = null;
                try { sourceFile = item.file; } catch (ignoreMainFile) {}
                if (!sourceFile || !sourceFile.exists) {
                    report.missing.push(missingDescription(item));
                } else {
                    var category = mediaCategory(item, sourceFile, folders);
                    if (category.type === "sequence") {
                        var sequenceKey = sourceSequenceKey(sourceFile);
                        var sequenceResult = sequenceMap[sequenceKey];
                        if (!sequenceResult) {
                            sequenceResult = copySequence(sourceFile, category.folder, reserved);
                            if (sequenceResult) sequenceMap[sequenceKey] = sequenceResult;
                        } else {
                            report.duplicatesReused++;
                        }
                        if (sequenceResult && sequenceResult.first) {
                            try {
                                item.replaceWithSequence(sequenceResult.first, false);
                                report.relinked++;
                                if (report.sequenceKeysCounted[sequenceKey] !== true) {
                                    report.sequenceFrames += sequenceResult.count;
                                    report.sequenceKeysCounted[sequenceKey] = true;
                                }
                            } catch (sequenceRelinkError) {
                                report.relinkFailures.push(item.name + " | sequence copied but relink failed: " + sequenceRelinkError.toString());
                            }
                        } else {
                            report.copyFailures.push(item.name + " | could not copy sequence from " + sourceFile.fsName);
                        }
                    } else {
                        var sourceKey = normalizedPath(sourceFile);
                        var copied = copiedMap[sourceKey];
                        if (!copied) {
                            copied = uniqueFile(category.folder, sourceFile.name, reserved);
                            if (copyFile(sourceFile, copied)) {
                                copiedMap[sourceKey] = copied;
                                report.copied++;
                            } else {
                                report.copyFailures.push(item.name + " | could not copy " + sourceFile.fsName);
                                copied = null;
                            }
                        } else {
                            report.duplicatesReused++;
                        }
                        if (copied) {
                            if (isLayeredStillExtension(extensionOf(sourceFile.name))) {
                                /* Queue layered stills for XML path patching instead of
                                   item.replace(), which would flatten the PSD/AI layer. */
                                if (!layeredSourceKeys[sourceKey]) {
                                    layeredSourceKeys[sourceKey] = true;
                                    layeredStillMap.push({ from: sourceFile, to: copied });
                                }
                                report.relinked++;
                                report.layeredXmlStills++;
                            } else {
                                try {
                                    item.replace(copied);
                                    report.relinked++;
                                } catch (relinkError) {
                                    report.relinkFailures.push(item.name + " | copied but relink failed: " + relinkError.toString());
                                }
                            }
                        }
                    }
                }
            } else {
                report.internalSources++;
            }
        }

        if (includeProxies) {
            for (i = 1; i <= app.project.numItems; i++) {
                packageProxy(app.project.item(i), folders, reserved, proxyFileMap, proxySequenceMap, report);
            }
        }
        return layeredStillMap;
    }

    function folderNameLooksImported(name) {
        var value = String(name || "");
        return /\.aep$/i.test(value) || /^imports?$/i.test(value) || /^imported([ _-]|$)/i.test(value);
    }

    function hasFolderAncestor(item, folders) {
        var current = null;
        try { current = item.parentFolder; } catch (ignore) {}
        while (current && current !== app.project.rootFolder) {
            var i;
            for (i = 0; i < folders.length; i++) if (current === folders[i]) return true;
            try { current = current.parentFolder; } catch (error) { current = null; }
        }
        return false;
    }

    function projectPanelCategory(item) {
        if (!(item instanceof FootageItem)) return null;
        var source = null;
        var file = null;
        try { source = item.mainSource; } catch (ignoreSource) {}
        if (isSolidSource(source)) return "solid";
        if (!isFileSource(source)) return null;
        try { file = item.file; } catch (ignoreFile) {}
        if (!file) return null;
        var ext = extensionOf(file.name);
        var audio = { wav:1, aif:1, aiff:1, mp3:1, m4a:1, aac:1, flac:1, ogg:1 };
        var still = { png:1, jpg:1, jpeg:1, tif:1, tiff:1, tga:1, bmp:1, gif:1, webp:1, exr:1, psd:1, ai:1, eps:1, dpx:1, cin:1 };
        if (sequenceCandidate(source, file)) return "sequence";
        if (audio[ext]) return "audio";
        if (still[ext]) return "image";
        return "video";
    }

    function organizePackagedProject(mainIds, report) {
        var originalItems = [];
        var i;
        for (i = 1; i <= app.project.numItems; i++) originalItems.push(app.project.item(i));

        var comps = app.project.items.addFolder("01 COMPS");
        var main = app.project.items.addFolder("MAIN");
        main.parentFolder = comps;
        var precomps = app.project.items.addFolder("PRECOMPS");
        precomps.parentFolder = comps;

        var assets = app.project.items.addFolder("02 ASSETS");
        var video = app.project.items.addFolder("VIDEO"); video.parentFolder = assets;
        var audio = app.project.items.addFolder("AUDIO"); audio.parentFolder = assets;
        var images = app.project.items.addFolder("IMAGES"); images.parentFolder = assets;
        var sequences = app.project.items.addFolder("SEQUENCES"); sequences.parentFolder = assets;
        var imports = app.project.items.addFolder("IMPORTS"); imports.parentFolder = assets;
        var solids = app.project.items.addFolder("03 SOLIDS");

        var recognizedImports = [];
        for (i = 0; i < originalItems.length; i++) {
            var candidate = originalItems[i];
            if (candidate instanceof FolderItem && candidate.parentFolder === app.project.rootFolder && folderNameLooksImported(candidate.name)) {
                recognizedImports.push(candidate);
            }
        }
        for (i = 0; i < recognizedImports.length; i++) {
            recognizedImports[i].parentFolder = imports;
            report.organizedImports++;
        }

        for (i = 0; i < originalItems.length; i++) {
            var item = originalItems[i];
            if (item instanceof FolderItem) continue;
            if (hasFolderAncestor(item, recognizedImports)) continue;

            if (item instanceof CompItem) {
                if (mainIds[item.id]) {
                    item.parentFolder = main;
                    report.organizedMain++;
                } else {
                    item.parentFolder = precomps;
                    report.organizedPrecomps++;
                }
                continue;
            }

            var category = projectPanelCategory(item);
            if (category === "solid") {
                item.parentFolder = solids;
                report.organizedSolids++;
            } else if (category === "video") {
                item.parentFolder = video;
                report.organizedAssets++;
            } else if (category === "audio") {
                item.parentFolder = audio;
                report.organizedAssets++;
            } else if (category === "image") {
                item.parentFolder = images;
                report.organizedAssets++;
            } else if (category === "sequence") {
                item.parentFolder = sequences;
                report.organizedAssets++;
            }
        }

        cleanupEmptyLegacyFolders(
            [comps, main, precomps, assets, video, audio, images, sequences, imports, solids].concat(recognizedImports),
            report
        );
    }

    function isProtectedProjectFolder(folder, protectedFolders) {
        var i;
        for (i = 0; i < protectedFolders.length; i++) {
            if (folder === protectedFolders[i]) return true;
        }
        return false;
    }

    function cleanupEmptyLegacyFolders(protectedFolders, report) {
        var removed = 0;
        var changed = true;
        while (changed) {
            changed = false;
            var folders = [];
            var i;
            for (i = 1; i <= app.project.numItems; i++) {
                var item = app.project.item(i);
                if (item instanceof FolderItem && item !== app.project.rootFolder) folders.push(item);
            }
            for (i = folders.length - 1; i >= 0; i--) {
                var folder = folders[i];
                if (isProtectedProjectFolder(folder, protectedFolders)) continue;
                if (folder.numItems === 0) {
                    try {
                        folder.remove();
                        removed++;
                        changed = true;
                    } catch (ignoreRemove) {}
                }
            }
        }
        report.removedLegacyFolders += removed;
    }

    function warningCount(report) {
        return report.missing.length + report.missingProxies.length + report.placeholders.length + report.copyFailures.length + report.relinkFailures.length + report.proxyFailures.length + report.fontsMissing.length + report.fontCopyFailures.length;
    }



    function parseAppMajor() {
        var value = "";
        try { value = String(app.version || ""); } catch (eVer) {}
        var match = /^(\d+)/.exec(value);
        return match ? parseInt(match[1], 10) : 0;
    }

    function yearForMajor(major) {
        return (major >= 20 && major < 100) ? (2000 + major) : major;
    }

    /* AE exposes previous-major Save a Copy As only through menu commands;
       resolve the native command id for the target major version. Returns
       null when the target is not offered by this AE version/language. */
    function legacyTargetForMajor(major) {
        if (!major || major < 1) return null;
        var labels = [
            "Save a Copy As " + major + ".x...",
            "Save a Copy As " + major + ".x\u2026",
            "Save a Copy As " + major + ".x"
        ];
        var i, id = 0;
        for (i = 0; i < labels.length; i++) {
            try { id = app.findMenuCommandId(labels[i]); } catch (eFind) { id = 0; }
            if (id && id > 0) {
                return {
                    major: major,
                    year: yearForMajor(major),
                    label: "AE " + yearForMajor(major) + " (" + major + ".x)",
                    commandId: id
                };
            }
        }
        return null;
    }

    function availableLegacyTargets() {
        var current = parseAppMajor();
        var targets = [];
        if (!current) return { currentMajor: 0, currentYear: 0, targets: targets };
        var candidates = [current - 1, current - 2];
        var i;
        for (i = 0; i < candidates.length; i++) {
            var target = legacyTargetForMajor(candidates[i]);
            if (target) targets.push(target);
        }
        return { currentMajor: current, currentYear: yearForMajor(current), targets: targets };
    }

    /* Run AE's own Save a Copy As <major>.x dialog on the packaged working
       project, then pick up the copy the user saved into 01 Project. Public
       scripting has no silent version parameter, so this is intentionally a
       one-time native Save dialog; cancelling simply skips the legacy copy. */
    function aepFileMap(folder) {
        var map = {};
        var entries = [];
        try { entries = folder.getFiles(); } catch (eGet) { entries = []; }
        var i;
        for (i = 0; i < entries.length; i++) {
            var entry = entries[i];
            if (!(entry instanceof File)) continue;
            if (!/\.aep$/i.test(entry.name)) continue;
            map[normalizedPath(entry)] = true;
        }
        return map;
    }

    function newestNewAep(folder, beforeMap, excludePath) {
        var entries = [];
        try { entries = folder.getFiles(); } catch (eGet) { entries = []; }
        var excludeKey = excludePath ? normalizedPath(excludePath) : "";
        var candidates = [], i;
        for (i = 0; i < entries.length; i++) {
            var entry = entries[i];
            if (!(entry instanceof File)) continue;
            if (!/\.aep$/i.test(entry.name)) continue;
            var key = normalizedPath(entry);
            if (beforeMap[key]) continue;
            if (excludeKey && key === excludeKey) continue;
            candidates.push(entry);
        }
        if (!candidates.length) return null;
        candidates.sort(function (a, b) {
            var at = 0, bt = 0;
            try { at = new Date(a.modified).getTime(); } catch (eA) { at = 0; }
            try { bt = new Date(b.modified).getTime(); } catch (eB) { bt = 0; }
            return bt - at;
        });
        return candidates[0];
    }

    function createLegacyCopy(folders, exportName, target, outputProject, report) {
        report.legacyRequested = true;
        report.legacyMajor = target.major;
        report.legacyYear = target.year;
        report.legacyFileName = exportName + "_AE" + target.year + ".aep";
        var projectBefore = aepFileMap(folders.project);
        var tempBefore = aepFileMap(Folder.temp);
        try {
            app.executeCommand(target.commandId);
        } catch (eExec) {
            report.legacyMessage = "Save a Copy As command failed: " + eExec.toString();
            return;
        }
        /* The native dialog may open in 01 Project (preferred) or in AE's
           remembered temp folder; pick up whichever new .aep it wrote. */
        var found = newestNewAep(folders.project, projectBefore, outputProject);
        if (!found) found = newestNewAep(Folder.temp, tempBefore, null);
        if (!found) {
            report.legacyMessage = "Legacy copy was not found in 01 Project (Save dialog cancelled or copy saved outside the package folder).";
            return;
        }
        var finalFile = found;
        var desired = joinPath(folders.project, report.legacyFileName);
        if (normalizedPath(found) !== normalizedPath(desired)) {
            try {
                if (desired.exists) desired.remove();
                if (found.copy(desired.fsName)) {
                    found.remove();
                    finalFile = new File(desired.fsName);
                }
            } catch (eMove) {}
        }
        if (normalizedPath(finalFile) !== normalizedPath(desired)) {
            report.legacyMessage = "Legacy copy was saved outside 01 Project and could not be moved into the package: " + found.fsName;
            return;
        }
        report.legacyCreated = true;
        report.legacySavedName = finalFile.name;
        report.legacyMessage = "Saved to 01 Project/" + finalFile.name + " (native Save a Copy As " + target.major + ".x).";
    }

    /* ---------------- Comp Packager native modal bridge ---------------- */
    function inspectOp() {
        if (!app.project) return cfSuiteFail("No After Effects project is open.", SCRIPT_NAME);
        if (!app.project.file) return cfSuiteFail("Save the current project once before using Comp Packager.", SCRIPT_NAME);
        var comps = selectedComps();
        if (!comps.length) return cfSuiteFail("Select one or more compositions in the Project panel, or open a composition and try again.", SCRIPT_NAME);
        var list = [], ids = [], i;
        for (i = 0; i < comps.length; i++) {
            var c = comps[i];
            list.push({
                id: c.id,
                name: String(c.name),
                width: Number(c.width) || 0,
                height: Number(c.height) || 0,
                duration: Number(c.duration) || 0
            });
            ids.push(c.id);
        }
        var docs = "";
        try { docs = Folder.myDocuments.fsName; } catch (eDocs) {}
        return {
            compPackager: {
                comps: list,
                compIds: ids,
                count: list.length,
                label: list.length + " composition" + (list.length === 1 ? "" : "s") + " selected",
                exportName: defaultExportName(comps),
                defaultFolder: docs,
                legacy: availableLegacyTargets()
            }
        };
    }

    function browseOp(p) {
        var startPath = p && p.start != null ? String(p.start) : "";
        var startFolder = null;
        try { if (startPath) startFolder = new Folder(startPath); } catch (e1) { startFolder = null; }
        if (!startFolder || !startFolder.exists) {
            try { startFolder = Folder.myDocuments; } catch (e2) { startFolder = null; }
        }
        var chosen = null;
        try {
            chosen = Folder.selectDialog("Choose where Comp Packager should create the package folder", startFolder);
        } catch (e3) { chosen = null; }
        if (!chosen) return { compPackager: { cancelled: true, folder: "" } };
        return { compPackager: { cancelled: false, folder: chosen.fsName } };
    }

    function resolvePackageComps(p) {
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
                if (idsMap.hasOwnProperty(k)) return { error: "The selected compositions changed. Reopen Comp Packager and try again." };
            }
            if (!comps.length) return { error: "The selected compositions changed. Reopen Comp Packager and try again." };
            return { comps: comps };
        }
        comps = selectedComps();
        if (!comps.length) return { error: "Select one or more compositions in the Project panel, or open a composition and try again." };
        return { comps: comps };
    }

    function packageOp(p) {
        if (!app.project) return cfSuiteFail("No After Effects project is open.", SCRIPT_NAME);
        if (!app.project.file) return cfSuiteFail("Save the current project once before using Comp Packager.", SCRIPT_NAME);
        var rawName = p && p.exportName != null ? String(p.exportName) : "";
        if (rawName.replace(/^\s+|\s+$/g, "") === "") return cfSuiteFail("Enter an export name.", SCRIPT_NAME);
        var exportName = safeName(rawName);
        var destination = null;
        try { destination = new Folder(p && p.destination != null ? String(p.destination) : ""); } catch (eDest) { destination = null; }
        if (!destination || !p.destination || !destination.exists) {
            return cfSuiteFail("Choose an existing folder in which to create the package.", SCRIPT_NAME);
        }
        var resolved = resolvePackageComps(p);
        if (resolved.error) return cfSuiteFail(resolved.error, SCRIPT_NAME);
        var comps = resolved.comps;
        var legacyMajor = 0;
        if (p && p.legacyTarget !== undefined && p.legacyTarget !== null && String(p.legacyTarget).replace(/^\s+|\s+$/g, "") !== "") {
            legacyMajor = parseInt(String(p.legacyTarget), 10) || 0;
            if (!legacyMajor) return cfSuiteFail("Choose a valid legacy AEP version or turn Legacy AEP copy off.", SCRIPT_NAME);
        }
        var legacyTarget = legacyMajor ? legacyTargetForMajor(legacyMajor) : null;
        if (legacyMajor && !legacyTarget) return cfSuiteFail("The selected legacy AEP version is not available in this After Effects version.", SCRIPT_NAME);
        var options = {
            exportName: exportName,
            destination: destination,
            collectFootage: !(p && p.collectFootage === false),
            includeProxies: false,
            collectFonts: !!(p && p.collectFonts === true),
            openFolder: !(p && p.openFolder === false)
        };
        options.includeProxies = options.collectFootage && !(p && p.includeProxies === false);

        var folders = createFolders(options.destination, options.exportName);
        if (folders.error) {
            if (folders.root) removeTree(folders.root);
            return cfSuiteFail(folders.error, SCRIPT_NAME);
        }

        var originalFile = app.project.file;
        var compIds = [];
        var compNames = [];
        var i;
        for (i = 0; i < comps.length; i++) {
            compIds.push(comps[i].id);
            compNames.push(comps[i].name);
        }

        var stamp = new Date().getTime();
        /* Keep temporary working copies inside 01 Project (removed before the
           native legacy Save dialog) so AE's remembered save folder points at
           the package instead of the system temp directory. */
        var tempFile = new File(folders.project.fsName + "/CompPackager_tmp_" + stamp + ".aep");
        var tempAepxFile = new File(folders.project.fsName + "/CompPackager_tmp_" + stamp + ".aepx");
        var outputProject = joinPath(folders.project, options.exportName + ".aep");
        var report = {
            copied: 0,
            duplicatesReused: 0,
            relinked: 0,
            layeredXmlStills: 0,
            layeredXmlFiles: 0,
            layeredXmlRefs: 0,
            sequenceFrames: 0,
            sequenceKeysCounted: {},
            proxies: 0,
            proxySequenceFrames: 0,
            proxyItemsRelinked: 0,
            proxyDuplicatesReused: 0,
            internalSources: 0,
            organizedMain: 0,
            organizedPrecomps: 0,
            organizedAssets: 0,
            organizedSolids: 0,
            organizedImports: 0,
            removedLegacyFolders: 0,
            legacyRequested: !!legacyTarget,
            legacyMajor: legacyMajor,
            legacyYear: legacyTarget ? legacyTarget.year : 0,
            legacyFileName: legacyTarget ? (exportName + "_AE" + legacyTarget.year + ".aep") : "",
            legacyCreated: false,
            legacySavedName: "",
            legacyMessage: "",
            fontCollectionEnabled: options.collectFonts,
            fontsUsed: [],
            fontsCopied: [],
            fontsMissing: [],
            fontCopyFailures: [],
            missing: [],
            missingProxies: [],
            placeholders: [],
            copyFailures: [],
            relinkFailures: [],
            proxyFailures: []
        };
        var succeeded = false;
        var errorMessage = "";

        try {
            app.project.save(originalFile);
            app.project.save(tempFile);

            var workingComps = [];
            var ids = {};
            for (i = 0; i < compIds.length; i++) ids[compIds[i]] = true;
            for (i = 1; i <= app.project.numItems; i++) {
                var projectItem = app.project.item(i);
                if (projectItem instanceof CompItem && ids[projectItem.id]) workingComps.push(projectItem);
            }
            if (workingComps.length !== compIds.length) throw new Error("One or more selected compositions could not be recovered in the working copy.");

            app.project.reduceProject(workingComps);
            var layeredStillMap = [];
            if (options.collectFootage) layeredStillMap = packageFootage(folders, options.includeProxies, report);
            organizePackagedProject(ids, report);
            collectFonts(folders, report, options.collectFonts);
            if (layeredStillMap.length) {
                /* Save the working project as XML so layered stills (PSD/PSB/AI/PDF)
                   can be relinked by path only, preserving their stored layer index,
                   layer dimensions, styles and custom item names. */
                app.project.save(tempAepxFile);
                patchAepxFileReferences(tempAepxFile, layeredStillMap, report);
                app.project.close(CloseOptions.DO_NOT_SAVE_CHANGES);
                var patchedProject = app.open(tempAepxFile);
                if (!patchedProject) throw new Error("After Effects could not reopen the patched project XML.");
            }
            app.project.save(outputProject);
            try { if (tempFile.exists) tempFile.remove(); } catch (ignoreTmpA) {}
            try { if (tempAepxFile.exists) tempAepxFile.remove(); } catch (ignoreTmpB) {}
            if (legacyTarget) createLegacyCopy(folders, options.exportName, legacyTarget, outputProject, report);
            if (!writeReport(folders.root, options.exportName, compNames, report)) throw new Error("The package was created, but the package report could not be written.");
            succeeded = true;
        } catch (error) {
            errorMessage = error.toString();
        }

        try {
            app.open(originalFile);
        } catch (restoreError) {
            errorMessage += (errorMessage ? "\n\n" : "") + "Could not reopen the original project: " + restoreError.toString() + "\nOriginal project: " + originalFile.fsName;
            succeeded = false;
        }

        try { if (tempFile.exists) tempFile.remove(); } catch (ignoreTemp) {}
        try { if (tempAepxFile.exists) tempAepxFile.remove(); } catch (ignoreTempXml) {}

        if (!succeeded) {
            removeTree(folders.root);
            return cfSuiteFail("The export did not complete.\n\n" + errorMessage, SCRIPT_NAME);
        }

        if (options.openFolder) {
            try { folders.root.execute(); } catch (ignoreOpen) {}
        }

        var message = "Package created successfully.\n\n" + outputProject.fsName;
        if (report.legacyRequested) {
            if (report.legacyCreated) message += "\n\nLegacy copy saved: 01 Project/" + report.legacySavedName;
            else message += "\n\nLegacy AEP copy was not added (Save dialog cancelled or saved outside 01 Project).";
        }
        var warnings = warningCount(report);
        if (warnings) message += "\n\nCompleted with " + warnings + " warning(s). See the package report.";
        return {
            message: message,
            outputPath: outputProject.fsName,
            exportName: options.exportName,
            rootPath: folders.root.fsName,
            reportPath: folders.root.fsName + "/" + options.exportName + "_Package_Report.txt",
            warnings: warnings,
            fontsUsed: report.fontsUsed.length,
            fontsCopied: report.fontsCopied.length,
            fontsMissing: report.fontsMissing.length,
            legacyCreated: report.legacyCreated,
            legacyPath: report.legacyCreated ? (folders.project.fsName + "/" + report.legacySavedName) : ""
        };
    }

    /* ---------------- Best-effort font collection ---------------- */
    function fontKey(value) {
        return String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    }

    function scanUsedFonts() {
        var out = [], seen = {};
        function addFont(td) {
            if (!td) return;
            var ps = "", fam = "", sty = "";
            try { ps = String(td.font || ""); } catch (e1) {}
            try { fam = String(td.fontFamily || ""); } catch (e2) {}
            try { sty = String(td.fontStyle || ""); } catch (e3) {}
            if (!ps && !fam) return;
            var label = fam ? (fam + (sty ? " " + sty : "")) : ps;
            var key = (ps || fam || label).toLowerCase();
            if (seen[key]) return;
            seen[key] = true;
            var keys = [];
            if (ps) keys.push(ps);
            if (fam) keys.push(fam);
            if (fam && sty) { keys.push(fam + " " + sty); keys.push(fam + sty); }
            out.push({ label: label, keys: keys });
        }
        var i, j;
        for (i = 1; i <= app.project.numItems; i++) {
            var item = app.project.item(i);
            if (!(item instanceof CompItem)) continue;
            var numLayers = 0;
            try { numLayers = item.numLayers; } catch (eNum) { numLayers = 0; }
            for (j = 1; j <= numLayers; j++) {
                var layer = null;
                try { layer = item.layer(j); } catch (eLayer) { layer = null; }
                if (!layer) continue;
                try { if (typeof TextLayer === "undefined" || !(layer instanceof TextLayer)) continue; } catch (eTL) { continue; }
                var prop = null;
                try { prop = layer.property("ADBE Text Properties").property("ADBE Text Document"); } catch (eP) { prop = null; }
                if (!prop) { try { prop = layer.property("Source Text"); } catch (eP2) { prop = null; } }
                if (!prop) continue;
                var td = null;
                try { td = prop.value; } catch (eV) { td = null; }
                addFont(td);
            }
        }
        return out;
    }

    function fontDirs() {
        var dirs = [];
        var os = "";
        try { os = String($.os || "").toLowerCase(); } catch (eOs) { os = ""; }
        if (os.indexOf("windows") >= 0) {
            var windir = "";
            try { windir = $.getenv("WINDIR") || ""; } catch (eW) {}
            if (!windir) windir = "C:/Windows";
            dirs.push(windir.replace(/\\/g, "/") + "/Fonts");
            var local = "";
            try { local = $.getenv("LOCALAPPDATA") || ""; } catch (eL) {}
            if (local) dirs.push(local.replace(/\\/g, "/") + "/Microsoft/Windows/Fonts");
            var appdata = "";
            try { appdata = $.getenv("APPDATA") || ""; } catch (eA) {}
            if (appdata) dirs.push(appdata.replace(/\\/g, "/") + "/Adobe/CoreSync/plugins/livetype");
            dirs.push("C:/Program Files/Common Files/Adobe/Fonts");
        } else {
            dirs.push("/Library/Fonts");
            dirs.push("/System/Library/Fonts");
            dirs.push("/System/Library/Fonts/Supplemental");
            dirs.push("/Library/Application Support/Adobe/Fonts");
            try { dirs.push(Folder.userData.parent.fsName + "/Library/Fonts"); } catch (eH1) {}
            try { dirs.push(Folder.userData.fsName + "/Library/Fonts"); } catch (eH2) {}
        }
        return dirs;
    }

    function fontFileIndex() {
        var dirs = fontDirs();
        var files = [], seen = {};
        var i, j;
        for (i = 0; i < dirs.length; i++) {
            var folder = null;
            try { folder = new Folder(dirs[i]); } catch (eF) { folder = null; }
            if (!folder || !folder.exists) continue;
            var entries = [];
            try { entries = folder.getFiles(); } catch (eG) { entries = []; }
            for (j = 0; j < entries.length; j++) {
                var entry = entries[j];
                if (!(entry instanceof File)) continue;
                var ext = extensionOf(entry.name);
                if (ext !== "ttf" && ext !== "otf" && ext !== "ttc" && ext !== "otc") continue;
                var normPath = normalizedPath(entry);
                if (seen[normPath]) continue;
                seen[normPath] = true;
                var base = entry.name.replace(/\.[^.]+$/, "");
                files.push({ file: entry, key: fontKey(base) });
            }
        }
        return files;
    }

    function findFontFile(font, files) {
        var i, k;
        for (i = 0; i < files.length; i++) {
            for (k = 0; k < font.keys.length; k++) {
                var fk = fontKey(font.keys[k]);
                if (fk && fk === files[i].key) return files[i].file;
            }
        }
        return null;
    }

    function collectFonts(folders, report, collect) {
        var used = scanUsedFonts();
        var i;
        report.fontsUsed = [];
        for (i = 0; i < used.length; i++) report.fontsUsed.push(used[i].label);
        if (!collect || !used.length) return;
        if (!folders.fonts || !ensureFolder(folders.fonts)) {
            report.fontCopyFailures.push("Could not create folder: " + (folders.fonts ? folders.fonts.fsName : "03 Documents/Fonts"));
            return;
        }
        var index = fontFileIndex();
        var reserved = {};
        var copiedByPath = {};
        for (i = 0; i < used.length; i++) {
            var font = used[i];
            var file = findFontFile(font, index);
            if (!file) {
                report.fontsMissing.push(font.label);
                continue;
            }
            var key = normalizedPath(file);
            var copiedName = copiedByPath[key];
            if (!copiedName) {
                var target = uniqueFile(folders.fonts, file.name, reserved);
                if (copyFile(file, target)) {
                    copiedByPath[key] = target.name;
                    copiedName = target.name;
                    report.fontsCopied.push(font.label + " | " + target.name);
                } else {
                    report.fontCopyFailures.push(font.label + " | could not copy " + file.fsName);
                }
            } else {
                report.fontsCopied.push(font.label + " | " + copiedName);
            }
        }
    }

    function handleOp(p) {
        var op = p && p.op ? String(p.op) : "inspect";
        if (op === "inspect") return inspectOp(p);
        if (op === "browse") return browseOp(p);
        if (op === "package") return packageOp(p);
        return cfSuiteFail("Unknown Comp Packager action.", SCRIPT_NAME);
    }

    return { handle: handleOp };
}

function cfCompPackager(p) {
    if (!CF_CP_HOST_API) CF_CP_HOST_API = cfCompPackagerHostFactory();
    var op = p && p.op ? String(p.op) : "inspect";
    try {
        if (op === "inspect" || op === "browse" || op === "package") return CF_CP_HOST_API.handle(p);
        return cfSuiteFail("Unknown Comp Packager action.", "Comp Packager");
    } catch (err) {
        return cfSuiteFail("Comp Packager failed: " + String(err), "Comp Packager", cfSuiteErrorDetails(err));
    }
}
