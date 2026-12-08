/*
 * Minimal CSInterface for CEP panels.
 * Only the methods used by CONTROL FREAKY are implemented, plus a few common
 * helpers so the file can be reused by other internal extensions.
 */
function CSInterface() {}

CSInterface.prototype.evalScript = function (script, callback) {
  if (typeof callback !== "function") callback = function () {};
  try {
    window.__adobe_cep__.evalScript(script, callback);
  } catch (err) {
    callback("EvalScript error.");
  }
};

CSInterface.prototype.getHostEnvironment = function () {
  try {
    return JSON.parse(window.__adobe_cep__.getHostEnvironment());
  } catch (err) {
    return {};
  }
};

CSInterface.prototype.getSystemPath = function (pathType) {
  try {
    return decodeURI(window.__adobe_cep__.getSystemPath(pathType));
  } catch (err) {
    return "";
  }
};

CSInterface.prototype.getApplicationPath = function () {
  var env = this.getHostEnvironment();
  var appId = env.appId || "AEFT";
  var path = this.getSystemPath(SystemPath.APPLICATION);
  return path;
};

CSInterface.prototype.addEventListener = function (type, listener, obj) {
  try {
    window.__adobe_cep__.addEventListener(type, listener, obj);
  } catch (err) {}
};

CSInterface.prototype.removeEventListener = function (type, listener, obj) {
  try {
    window.__adobe_cep__.removeEventListener(type, listener, obj);
  } catch (err) {}
};

CSInterface.prototype.dispatchEvent = function (event) {
  try {
    window.__adobe_cep__.dispatchEvent(event);
  } catch (err) {}
};

CSInterface.prototype.getExtensions = function (extensionIds) {
  try {
    return JSON.parse(window.__adobe_cep__.getExtensions(extensionIds));
  } catch (err) {
    return { extensions: [] };
  }
};

CSInterface.prototype.requestOpenExtension = function (extensionId, params) {
  try {
    window.__adobe_cep__.requestOpenExtension(extensionId, params);
  } catch (err) {}
};

CSInterface.prototype.closeExtension = function () {
  try {
    window.__adobe_cep__.closeExtension();
  } catch (err) {}
};

CSInterface.prototype.getCurrentApiVersion = function () {
  try {
    return JSON.parse(window.__adobe_cep__.getCurrentApiVersion());
  } catch (err) {
    return {};
  }
};

CSInterface.prototype.isInAdobeApplication = function () {
  return typeof window.__adobe_cep__ !== "undefined";
};

var SystemPath = {
  USER_DATA: "userData",
  COMMON_FILES: "commonFiles",
  MY_DOCUMENTS: "myDocuments",
  APPLICATION: "application",
  EXTENSION: "extension",
  HOST_APPLICATION: "hostApplication"
};

var ThemeColor = {
  DARKEST: "darkest",
  DARKER: "darker",
  DARK: "dark",
  LIGHT: "light",
  LIGHTER: "lighter",
  LIGHTEST: "lightest"
};

CSInterface.THEME_COLOR_CHANGED_EVENT = "com.adobe.csxs.events.ThemeColorChanged";
