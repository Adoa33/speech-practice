/**
 * Speaking Practice - teacher backend (Google Apps Script)
 *
 * Paste this whole file into a Google Sheet's Apps Script editor
 * (Extensions > Apps Script), change TEACHER_CODE below, then deploy it as a
 * Web app. See TEACHER-SETUP.md for the step-by-step guide.
 *
 * What it stores in YOUR Google Sheet (nobody else can see it):
 *   Students : student number, class code, PIN (hashed - the real PIN is never stored)
 *   Attempts : one row per practice attempt - scores and transcript, NO audio
 *   Classes  : the tasks for each class
 */

// ====== CHANGE THIS to your own private teacher code (e.g. JON-2026) ======
var TEACHER_CODE = "CHANGE-ME";
// =========================================================================

var HEADERS = {
  Students: ["Student", "Class", "PIN (hashed)", "Joined"],
  Attempts: ["Time", "Student", "Class", "Task", "Words per min", "Fillers", "Pauses", "Repeats", "Seconds", "Words", "Transcript", "Attempt ID"],
  Classes:  ["Class", "Name", "Data (JSON)", "Updated"]
};
// Columns kept as plain text so Sheets never turns a transcript into a formula
// and student numbers keep their leading zeros (1-based).
var TEXT_COLS = { Students: [1, 2, 3], Attempts: [2, 3, 4, 11, 12], Classes: [1, 2, 3] };

var WRITES = { auth: 1, submit: 1, saveClass: 1, resetPin: 1 };
var MAX_FAILS = 8;       // wrong PINs / teacher codes allowed ...
var FAIL_WINDOW = 600;   // ... per this many seconds

function doGet() {
  return json_({ ok: true, app: "speech-practice", note: "This address is working. Paste it into the app's Teacher page." });
}

function doPost(e) {
  var out, lock = null;
  try {
    var req = JSON.parse(e.postData.contents);
    if (WRITES[req.a]) {
      lock = LockService.getScriptLock();
      lock.waitLock(25000);
    }
    out = handle_(req);
  } catch (err) {
    out = { ok: false, error: "server", detail: String(err) };
  } finally {
    if (lock) { try { lock.releaseLock(); } catch (x) {} }
  }
  return json_(out);
}

function handle_(req) {
  switch (req.a) {
    case "ping":      return teacherOnly_(req, ping_);
    case "saveClass": return teacherOnly_(req, saveClass_);
    case "results":   return teacherOnly_(req, results_);
    case "resetPin":  return teacherOnly_(req, resetPin_);
    case "getClass":  return getClass_(req);
    case "auth":      return auth_(req);
    case "progress":  return progress_(req);
    case "submit":    return submit_(req);
  }
  return { ok: false, error: "bad" };
}

/* ---------- helpers ---------- */

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function up_(s) { return String(s == null ? "" : s).trim().toUpperCase(); }
function str_(s, max) { return String(s == null ? "" : s).slice(0, max); }
function num_(n, max) { n = Number(n); return isFinite(n) && n >= 0 ? Math.min(Math.round(n), max) : 0; }

function sheet_(name) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    TEXT_COLS[name].forEach(function (c) { sh.getRange(1, c, sh.getMaxRows(), 1).setNumberFormat("@"); });
    sh.appendRow(HEADERS[name]);
    sh.getRange(1, 1, 1, HEADERS[name].length).setFontWeight("bold");
    sh.setFrozenRows(1);
  }
  return sh;
}
function rows_(name) {
  var sh = sheet_(name), n = sh.getLastRow();
  return n < 2 ? [] : sh.getRange(2, 1, n - 1, HEADERS[name].length).getValues();
}
function ms_(v) { return v instanceof Date ? v.getTime() : (Number(new Date(v)) || 0); }

/* Count failed tries so a stranger cannot guess PINs or the teacher code. */
function fails_(key) { return Number(CacheService.getScriptCache().get(key) || 0); }
function addFail_(key) { CacheService.getScriptCache().put(key, String(fails_(key) + 1), FAIL_WINDOW); }
function clearFails_(key) { CacheService.getScriptCache().remove(key); }

function teacherOnly_(req, fn) {
  if (fails_("tc") >= MAX_FAILS) return { ok: false, error: "locked" };
  if (TEACHER_CODE === "CHANGE-ME" || up_(req.tc) !== up_(TEACHER_CODE)) {
    addFail_("tc");
    return { ok: false, error: TEACHER_CODE === "CHANGE-ME" ? "setcode" : "badcode" };
  }
  clearFails_("tc");
  return fn(req);
}

function findStudent_(sid) {
  var r = rows_("Students");
  for (var i = 0; i < r.length; i++) {
    if (up_(r[i][0]) === sid) return { row: i + 2, sid: sid, cls: up_(r[i][1]), hash: String(r[i][2] || ""), joined: ms_(r[i][3]) };
  }
  return null;
}
function findClassRow_(code) {
  var r = rows_("Classes");
  for (var i = 0; i < r.length; i++) {
    if (up_(r[i][0]) === code) return { row: i + 2, data: r[i][2] };
  }
  return null;
}
function classObj_(code) {
  var c = findClassRow_(code);
  if (!c) return null;
  try { return JSON.parse(c.data); } catch (e) { return null; }
}
function attemptsFor_(sid) {
  var out = [], r = rows_("Attempts");
  for (var i = 0; i < r.length; i++) {
    if (up_(r[i][1]) !== sid) continue;
    out.push({ id: String(r[i][11]), task: String(r[i][3]), at: ms_(r[i][0]), wpm: r[i][4], fillers: r[i][5],
               pauses: r[i][6], rep: r[i][7], sec: r[i][8], words: r[i][9], transcript: String(r[i][10]) });
  }
  return out;
}

/* ---------- student actions ---------- */

function validHash_(h) { return /^[\w:+\/=\-]{1,200}$/.test(h); }

// Log in, or (create:true) create the account with a class code.
function auth_(req) {
  var sid = up_(req.sid), h = String(req.h || ""), code = up_(req.code);
  if (!sid || !validHash_(h)) return { ok: false, error: "bad" };
  var fk = "p:" + sid;
  if (fails_(fk) >= MAX_FAILS) return { ok: false, error: "locked" };
  var st = findStudent_(sid);
  if (!st) {
    if (!req.create) return { ok: false, error: "nouser" };
    if (!classObj_(code)) return { ok: false, error: "noclass" };
    sheet_("Students").appendRow([sid, code, h, new Date()]);
    st = { cls: code };
  } else if (st.hash === "") {
    // PIN was reset by the teacher: the student's next login sets the new PIN.
    sheet_("Students").getRange(st.row, 3).setValue(h);
  } else if (st.hash !== h) {
    addFail_(fk);
    return { ok: false, error: req.create ? "exists" : "badpin" };
  }
  clearFails_(fk);
  return { ok: true, classCode: st.cls, "class": classObj_(st.cls), attempts: attemptsFor_(sid) };
}

function verify_(req) {
  var sid = up_(req.sid), h = String(req.h || "");
  if (!sid || !validHash_(h)) return { err: { ok: false, error: "bad" } };
  if (fails_("p:" + sid) >= MAX_FAILS) return { err: { ok: false, error: "locked" } };
  var st = findStudent_(sid);
  if (!st) return { err: { ok: false, error: "nouser" } };
  if (st.hash === "") return { err: { ok: false, error: "badauth" } };
  if (st.hash !== h) { addFail_("p:" + sid); return { err: { ok: false, error: "badauth" } }; }
  return { st: st };
}

function getClass_(req) {
  var c = classObj_(up_(req.code));
  return c ? { ok: true, "class": c } : { ok: false, error: "noclass" };
}

function progress_(req) {
  var v = verify_(req);
  if (v.err) return v.err;
  return { ok: true, classCode: v.st.cls, "class": classObj_(v.st.cls), attempts: attemptsFor_(v.st.sid) };
}

function submit_(req) {
  var v = verify_(req);
  if (v.err) return v.err;
  var a = req.att || {}, id = str_(a.id, 40);
  if (!id) return { ok: false, error: "bad" };
  var sh = sheet_("Attempts"), n = sh.getLastRow();
  if (n > 1) {
    var ids = sh.getRange(2, 12, n - 1, 1).getValues();
    for (var i = 0; i < ids.length; i++) if (String(ids[i][0]) === id) return { ok: true, dup: true };
  }
  var at = Number(a.at), when = isFinite(at) && at > 0 && at <= Date.now() + 60000 ? new Date(at) : new Date();
  sh.appendRow([when, v.st.sid, v.st.cls, str_(a.task, 60), num_(a.wpm, 1000), num_(a.fillers, 10000), num_(a.pauses, 10000),
                num_(a.rep, 10000), num_(a.sec, 36000), num_(a.words, 100000), str_(a.transcript, 20000), id]);
  return { ok: true };
}

/* ---------- teacher actions (need the teacher code) ---------- */

function ping_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  sheet_("Students"); sheet_("Attempts"); sheet_("Classes");
  return { ok: true, sheetUrl: ss.getUrl(), sheetName: ss.getName() };
}

function saveClass_(req) {
  var c = req["class"] || {}, code = up_(c.code);
  if (!code || !/^[A-Z0-9_-]{2,30}$/.test(code) || !Array.isArray(c.tasks)) return { ok: false, error: "bad" };
  var data = JSON.stringify({ code: code, name: str_(c.name, 100) || code, tasks: c.tasks });
  if (data.length > 45000) return { ok: false, error: "toobig" };
  var found = findClassRow_(code), sh = sheet_("Classes");
  if (found) sh.getRange(found.row, 1, 1, 4).setValues([[code, str_(c.name, 100) || code, data, new Date()]]);
  else sh.appendRow([code, str_(c.name, 100) || code, data, new Date()]);
  return { ok: true, code: code };
}

function results_() {
  var students = rows_("Students").map(function (r) {
    return { sid: up_(r[0]), cls: up_(r[1]), hasPin: String(r[2] || "") !== "", joined: ms_(r[3]) };
  });
  var attempts = rows_("Attempts").map(function (r) {
    return { sid: up_(r[1]), cls: up_(r[2]), task: String(r[3]), at: ms_(r[0]), wpm: r[4], fillers: r[5], pauses: r[6], rep: r[7], sec: r[8], words: r[9] };
  });
  var classes = rows_("Classes").map(function (r) {
    try { return JSON.parse(r[2]); } catch (e) { return null; }
  }).filter(function (c) { return c; });
  return { ok: true, students: students, attempts: attempts, classes: classes, sheetUrl: SpreadsheetApp.getActiveSpreadsheet().getUrl() };
}

// Forget a student's PIN so they can choose a new one next time they log in.
function resetPin_(req) {
  var st = findStudent_(up_(req.sid));
  if (!st) return { ok: false, error: "nouser" };
  sheet_("Students").getRange(st.row, 3).setValue("");
  clearFails_("p:" + st.sid);
  return { ok: true };
}
