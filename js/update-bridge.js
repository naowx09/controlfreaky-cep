/* Control Freaky - in-panel update bridge (CEP Node / mixed-context).
   Handles HTTPS download + checksum verification, saving to Downloads (temp
   fallback), file existence checks and native launch helpers. Exposed as
   window.CF_UPDATE_BRIDGE in the panel; createBridge() is exported for tests. */
(function (root) {
  "use strict";

  var MAX_ZXP_BYTES = 40 * 1024 * 1024;
  var MAX_CHECKSUM_BYTES = 4096;
  var MAX_REDIRECTS = 5;
  var REQUEST_TIMEOUT_MS = 30000;

  function nodeRequire(name) {
    try {
      if (root && root.cep_node && typeof root.cep_node.require === "function") {
        return root.cep_node.require(name);
      }
    } catch (e1) {}
    try {
      if (typeof require === "function") return require(name);
    } catch (e2) {}
    throw new Error("Node module unavailable: " + name);
  }

  function createBridge(overrides) {
    overrides = overrides || {};
    var modules = overrides.modules || {};
    function req(name) {
      if (modules[name]) return modules[name];
      return nodeRequire(name);
    }
    function platform() {
      try { return String(req("process").platform || ""); } catch (e) { return ""; }
    }

    function fileExists(filePath) {
      if (!filePath || typeof filePath !== "string") return false;
      try { return !!req("fs").existsSync(filePath); } catch (e) { return false; }
    }

    function downloadBuffer(targetUrl, maxBytes, redirectsLeft) {
      return new Promise(function (resolve, reject) {
        var urlMod, https, Buf;
        try {
          urlMod = req("url");
          https = req("https");
          Buf = req("buffer").Buffer;
        } catch (eDeps) { reject(eDeps); return; }
        var parsed = null;
        try {
          if (typeof urlMod.URL === "function") parsed = new urlMod.URL(String(targetUrl || ""));
          else parsed = urlMod.parse(String(targetUrl || ""));
        } catch (eParse) { parsed = null; }
        if (!parsed || parsed.protocol !== "https:" || !parsed.hostname) {
          reject(new Error("Update downloads must use HTTPS."));
          return;
        }
        var settled = false;
        function fail(err) {
          if (settled) return;
          settled = true;
          reject(err instanceof Error ? err : new Error(String(err)));
        }
        function done(value) {
          if (settled) return;
          settled = true;
          resolve(value);
        }
        var request;
        try {
          request = https.get(String(targetUrl), function (res) {
            var status = Number(res && res.statusCode);
            var headers = (res && res.headers) || {};
            if (status >= 300 && status < 400 && headers.location) {
              try { if (typeof res.resume === "function") res.resume(); } catch (eResume) {}
              var left = redirectsLeft === undefined ? MAX_REDIRECTS : redirectsLeft;
              if (left <= 0) { fail(new Error("Too many update download redirects.")); return; }
              var nextUrl = "";
              try {
                if (typeof urlMod.URL === "function") nextUrl = new urlMod.URL(String(headers.location), String(targetUrl)).toString();
                else nextUrl = urlMod.resolve(String(targetUrl), String(headers.location));
              } catch (eResolve) {
                fail(new Error("The update download redirect was invalid."));
                return;
              }
              downloadBuffer(nextUrl, maxBytes, left - 1).then(done, fail);
              return;
            }
            if (status !== 200) { fail(new Error("Update download failed (HTTP " + status + ").")); return; }
            var chunks = [], total = 0;
            res.on("data", function (chunk) {
              var buf = (chunk && typeof chunk !== "string" && chunk.length !== undefined) ? chunk : Buf.from(chunk == null ? [] : chunk);
              total += buf.length;
              if (total > maxBytes) {
                try { if (typeof request.destroy === "function") request.destroy(); } catch (eDestroy) {}
                fail(new Error("The update download is larger than expected."));
                return;
              }
              chunks.push(buf);
            });
            res.on("error", fail);
            res.on("end", function () {
              try { done(Buf.concat(chunks, total)); } catch (eCat) { fail(eCat); }
            });
          });
        } catch (eGet) { fail(eGet); return; }
        if (request && typeof request.on === "function") request.on("error", fail);
        if (request && typeof request.setTimeout === "function") {
          request.setTimeout(REQUEST_TIMEOUT_MS, function () {
            try { if (typeof request.destroy === "function") request.destroy(); } catch (eT) {}
            fail(new Error("The update download timed out."));
          });
        } else if (request && typeof request.destroy === "function") {
          setTimeout(function () {
            try { request.destroy(); } catch (eT2) {}
            fail(new Error("The update download timed out."));
          }, REQUEST_TIMEOUT_MS);
        }
      });
    }

    function parseChecksum(text) {
      var m = /\b([a-fA-F0-9]{64})\b/.exec(String(text == null ? "" : text));
      return m ? m[1].toLowerCase() : null;
    }

    function sha256Hex(bytes) {
      var crypto = req("crypto");
      return crypto.createHash("sha256").update(bytes).digest("hex");
    }

    function sanitizeFileName(name) {
      var base = String(name == null ? "" : name).replace(/^.*[\\\/]/, "");
      base = base.replace(/[^A-Za-z0-9._-]/g, "_").replace(/^\.+/, "");
      if (!base) base = "ControlFreaky-update.zxp";
      if (!/\.zxp$/i.test(base)) base += ".zxp";
      return base;
    }

    function saveUpdateFile(fileName, bytes) {
      var fs = req("fs"), os = req("os"), path = req("path");
      var safeName = sanitizeFileName(fileName);
      var dirs = [];
      try { dirs.push(path.join(os.homedir(), "Downloads")); } catch (eHome) {}
      try { dirs.push(os.tmpdir()); } catch (eTmp) {}
      var lastErr = null;
      for (var i = 0; i < dirs.length; i++) {
        var dir = dirs[i];
        if (!dir) continue;
        try {
          try { if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true }); } catch (eMkdir) {}
          var dest = path.join(dir, safeName);
          fs.writeFileSync(dest, bytes);
          if (fs.existsSync(dest)) return dest;
          lastErr = new Error("Could not verify the saved update file.");
        } catch (eSave) { lastErr = eSave; }
      }
      throw lastErr || new Error("Could not save the update file.");
    }

    function downloadUpdate(asset, onPhase) {
      return new Promise(function (resolve, reject) {
        if (!asset || typeof asset !== "object") { reject(new Error("No update package information was provided.")); return; }
        var url = String(asset.url || "");
        if (!/^https:\/\//i.test(url)) { reject(new Error("Update downloads must use HTTPS.")); return; }
        var checksumUrl = url + ".sha256";
        downloadBuffer(checksumUrl, MAX_CHECKSUM_BYTES).then(function (checksumBytes) {
          var expected = parseChecksum(String(checksumBytes.toString("utf8") || ""));
          if (!expected) throw new Error("The update checksum file is invalid.");
          if (asset.sha256 && String(asset.sha256).toLowerCase() !== expected) {
            throw new Error("The update checksum does not match the release manifest.");
          }
          return downloadBuffer(url, MAX_ZXP_BYTES).then(function (bytes) {
            if (typeof onPhase === "function") { try { onPhase("verifying"); } catch (ePhase) {} }
            var actual = sha256Hex(bytes);
            if (actual !== expected) throw new Error("The downloaded update failed verification (checksum mismatch).");
            var fileName = sanitizeFileName(asset.fileName || asset.file || "ControlFreaky-update.zxp");
            var filePath = saveUpdateFile(fileName, bytes);
            return { filePath: filePath, fileName: fileName, size: bytes.length, sha256: actual };
          });
        }).then(resolve, reject);
      });
    }

    function spawnDetached(command, args, hide) {
      return new Promise(function (resolve, reject) {
        var cp;
        try { cp = req("child_process"); } catch (eCp) { reject(eCp); return; }
        var opts = { detached: true, stdio: "ignore", windowsHide: hide !== false };
        var child;
        try { child = cp.spawn(command, args, opts); } catch (eSpawn) { reject(eSpawn); return; }
        var settled = false;
        if (child && typeof child.once === "function") {
          child.once("error", function (err) {
            if (settled) return;
            settled = true;
            reject(err instanceof Error ? err : new Error(String(err)));
          });
          child.once("spawn", function () {
            if (settled) return;
            settled = true;
            resolve(true);
          });
        } else {
          resolve(true);
        }
        try { if (child && typeof child.unref === "function") child.unref(); } catch (eUnref) {}
      });
    }

    function openInstaller(filePath) {
      var plat = platform();
      if (plat === "win32") return spawnDetached("cmd.exe", ["/c", "start", "", String(filePath)], true);
      if (plat === "darwin") return spawnDetached("open", [String(filePath)], true);
      return spawnDetached("xdg-open", [String(filePath)], true);
    }

    function revealInFolder(filePath) {
      var plat = platform();
      if (plat === "win32") {
        var dir = String(filePath || "");
        try { dir = req("path").dirname(dir); } catch (eDir) {}
        /* explorer must be visible (windowsHide:false) or no window appears. */
        return spawnDetached("explorer.exe", [String(dir)], false);
      }
      if (plat === "darwin") return spawnDetached("open", ["-R", String(filePath)], true);
      var dir2 = String(filePath || "");
      try { dir2 = req("path").dirname(dir2); } catch (eDir2) {}
      return spawnDetached("xdg-open", [dir2], true);
    }

    function openUrlExternal(targetUrl) {
      var url = String(targetUrl || "");
      if (!url) return Promise.reject(new Error("No URL supplied."));
      var plat = platform();
      if (plat === "win32") return spawnDetached("cmd.exe", ["/c", "start", "", url], true);
      if (plat === "darwin") return spawnDetached("open", [url], true);
      return spawnDetached("xdg-open", [url], true);
    }

    return {
      platform: platform,
      fileExists: fileExists,
      downloadUpdate: downloadUpdate,
      openInstaller: openInstaller,
      revealInFolder: revealInFolder,
      openUrlExternal: openUrlExternal,
      _internal: {
        downloadBuffer: downloadBuffer,
        parseChecksum: parseChecksum,
        sha256Hex: sha256Hex,
        sanitizeFileName: sanitizeFileName,
        saveUpdateFile: saveUpdateFile
      }
    };
  }

  /* Browser preview / QA bridge. Node is absent in a plain browser, so the
     panel gets an in-memory mock with the same method surface. Saved paths
     live in a mutable map so tests can delete a file to exercise the
     missing-file guard. Calls are recorded in `calls` for assertions. */
  function createPreviewBridge() {
    var saved = {};
    var calls = [];
    var failMode = null;
    var delay = 80;
    return {
      preview: true,
      calls: calls,
      savedPaths: saved,
      setDelay: function (ms) { delay = Math.max(0, parseInt(ms, 10) || 0); },
      failNext: function (message) {
        failMode = message == null ? "The downloaded update failed verification (checksum mismatch)." : String(message);
      },
      removeFile: function (filePath) {
        if (filePath) delete saved[String(filePath)];
      },
      fileExists: function (filePath) {
        return !!filePath && typeof filePath === "string" &&
          Object.prototype.hasOwnProperty.call(saved, filePath) && !!saved[filePath];
      },
      platform: function () {
        var plat = "";
        try { plat = String(navigator.platform || ""); } catch (e) {}
        if (/mac/i.test(plat)) return "darwin";
        if (/win/i.test(plat)) return "win32";
        return "linux";
      },
      downloadUpdate: function (asset, onPhase) {
        return new Promise(function (resolve, reject) {
          if (!asset || !asset.url) { reject(new Error("No update package information was provided.")); return; }
          var fileName = String(asset.fileName || asset.file || "ControlFreaky-update.zxp").replace(/^.*[\\\/]/, "");
          if (!/\.zxp$/i.test(fileName)) fileName += ".zxp";
          var filePath = "Downloads/" + fileName;
          setTimeout(function () {
            if (typeof onPhase === "function") { try { onPhase("verifying"); } catch (ePhase) {} }
            if (failMode) {
              var message = failMode;
              failMode = null;
              reject(new Error(message));
              return;
            }
            saved[filePath] = true;
            resolve({ filePath: filePath, fileName: fileName, size: 0, sha256: String(asset.sha256 || "") });
          }, delay);
        });
      },
      openInstaller: function (filePath) {
        calls.push({ action: "openInstaller", filePath: String(filePath) });
        return Promise.resolve(true);
      },
      revealInFolder: function (filePath) {
        calls.push({ action: "revealInFolder", filePath: String(filePath) });
        return Promise.resolve(true);
      },
      openUrlExternal: function (url) {
        calls.push({ action: "openUrlExternal", url: String(url) });
        return Promise.resolve(true);
      }
    };
  }

  function hasNodeRuntime() {
    try {
      if (root && root.cep_node && typeof root.cep_node.require === "function") return true;
    } catch (eCep) {}
    try {
      if (typeof require === "function") return true;
    } catch (eReq) {}
    return false;
  }

  var api = hasNodeRuntime() ? createBridge() : createPreviewBridge();
  try {
    if (typeof module !== "undefined" && module.exports) {
      module.exports = { createBridge: createBridge, createPreviewBridge: createPreviewBridge, bridge: api, MAX_ZXP_BYTES: MAX_ZXP_BYTES, MAX_CHECKSUM_BYTES: MAX_CHECKSUM_BYTES, MAX_REDIRECTS: MAX_REDIRECTS, REQUEST_TIMEOUT_MS: REQUEST_TIMEOUT_MS };
    }
  } catch (eModule) {}
  try { if (root) root.CF_UPDATE_BRIDGE = api; } catch (eRoot) {}
})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : this));
