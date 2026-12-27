/**
 * Nihongo Loop – máy chủ đồng bộ chạy trên Google Apps Script.
 * Chủ trang cài MỘT lần; người dùng chỉ dán link thư mục Google Drive của họ vào app.
 *
 * Triển khai: Deploy > New deployment > Web app > Execute as: Me > Who has access: Anyone.
 * Nên dùng một tài khoản Google riêng, Drive trống: script chạy bằng quyền của tài khoản này.
 *
 * Script chỉ mở thư mục đã chia sẻ "Bất kỳ ai có đường liên kết – Người chỉnh sửa",
 * và chỉ đọc/ghi các file có tên cố định bên dưới. Không đọc file nào khác trong thư mục.
 */
var FILES = { progress: 'nihongo-loop-progress.json', library: 'nihongo-loop-library.json' };
var BACKUP_FOLDER = 'nihongo-loop-backup';
var FORMAT = 'nihongo-sync-v1';
var MAX_CHARS = 20 * 1024 * 1024;

function doGet() { return reply_({ ok: true, app: 'nihongo-loop-sync', version: 2 }); }

function doPost(e) {
  try {
    var body = e && e.postData && e.postData.contents;
    if (!body || body.length > MAX_CHARS) throw fail_('BAD_REQUEST');
    var q = JSON.parse(body);
    var folder = openFolder_(q.folder, q.resourceKey);
    if (q.action === 'read') return reply_({ ok: true, name: folder.getName(), files: read_(folder, q.have || {}) });
    if (q.action === 'write') return reply_(write_(folder, q.files || {}));
    throw fail_('BAD_REQUEST');
  } catch (err) {
    console.error(err);
    return reply_({ ok: false, code: err && err.syncCode || 'SERVER' });
  }
}

function openFolder_(id, resourceKey) {
  if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{10,120}$/.test(id)) throw fail_('BAD_FOLDER');
  var folder, access, permission;
  try {
    folder = resourceKey ? DriveApp.getFolderByIdAndResourceKey(id, String(resourceKey)) : DriveApp.getFolderById(id);
    access = folder.getSharingAccess();
    permission = folder.getSharingPermission();
  } catch (err) { throw fail_('NOT_FOUND'); }
  // Không bao giờ đụng tới thư mục riêng tư, kể cả thư mục của chính tài khoản chạy script.
  if (access !== DriveApp.Access.ANYONE_WITH_LINK && access !== DriveApp.Access.ANYONE) throw fail_('NOT_SHARED');
  if (permission !== DriveApp.Permission.EDIT) throw fail_('READ_ONLY');
  return folder;
}

function find_(folder, name) { var it = folder.getFilesByName(name); return it.hasNext() ? it.next() : null; }

function load_(folder, key) {
  var file = find_(folder, FILES[key]);
  if (!file) return { file: null, doc: null };
  var text = file.getBlob().getDataAsString('UTF-8'), doc = null;
  try { doc = JSON.parse(text); } catch (err) { throw fail_('BAD_FILE'); }
  if (!doc || doc.format !== FORMAT || typeof doc.rev !== 'string') throw fail_('BAD_FILE');
  return { file: file, doc: doc, text: text };
}

function read_(folder, have) {
  var out = {};
  Object.keys(FILES).forEach(function (key) {
    var doc = load_(folder, key).doc;
    out[key] = !doc ? null : doc.rev === have[key] ? { rev: doc.rev, lineage: doc.lineage || [], same: true } : { rev: doc.rev, lineage: doc.lineage || [], savedAt: doc.savedAt, device: doc.device, data: doc.data };
  });
  return out;
}

function write_(folder, files) {
  var keys = Object.keys(files).filter(function (k) { return FILES.hasOwnProperty(k); });
  if (!keys.length) throw fail_('BAD_REQUEST');
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) throw fail_('BUSY');
  try {
    var current = {}, conflict = false;
    keys.forEach(function (k) {
      var f = files[k];
      if (!f || typeof f.rev !== 'string' || !f.data || typeof f.data !== 'object') throw fail_('BAD_REQUEST');
      current[k] = load_(folder, k);
      if ((current[k].doc ? current[k].doc.rev : null) !== (f.base || null)) conflict = true;
    });
    // Máy khác vừa lưu: không ghi đè, để app tải bản mới về gộp lại rồi gửi lần nữa.
    if (conflict) return { ok: false, code: 'CONFLICT' };
    keys.forEach(function (k) {
      var f = files[k], text = JSON.stringify({ format: FORMAT, rev: f.rev, lineage: lineage_(f.lineage), savedAt: new Date().toISOString(), device: String(f.device || '').slice(0, 60), data: f.data });
      if (current[k].file) { backup_(folder, k, current[k].text); current[k].file.setContent(text); }
      else folder.createFile(FILES[k], text, 'application/json');
    });
    return { ok: true };
  } finally { lock.releaseLock(); }
}

/**
 * Mỗi ngày sao lưu một lần, trước lần ghi đầu tiên trong ngày. Bảy file cố định theo thứ trong tuần
 * (progress-T2.json … progress-CN.json), tuần sau ghi đè lên file tuần trước nên không sinh thêm file.
 */
function backup_(folder, key, text) {
  var it = folder.getFoldersByName(BACKUP_FOLDER), box = it.hasNext() ? it.next() : folder.createFolder(BACKUP_FOLDER);
  var now = new Date(), name = slot_(key, now), file = find_(box, name);
  if (!file) { adopt_(box, key); file = find_(box, name); }
  if (!file) box.createFile(name, text, 'application/json');
  else if (day_(file.getLastUpdated()) !== day_(now)) file.setContent(text);
}
function day_(d) { return d.toISOString().slice(0, 10); }
function slot_(key, d) { return key + '-' + ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][d.getUTCDay()] + '.json'; }

/** Bản sao lưu của phiên bản trước (đặt tên theo ngày): đổi sang tên theo thứ để dùng tiếp, trùng thứ thì giữ bản mới hơn. */
function adopt_(box, key) {
  var old = new RegExp('^' + key + '-(\\d{4}-\\d{2}-\\d{2})\\.json$'), files = box.getFiles(), all = [];
  while (files.hasNext()) { var f = files.next(), m = old.exec(f.getName()); if (m) all.push({ file: f, day: m[1] }); }
  all.sort(function (a, b) { return a.day < b.day ? 1 : -1; });
  all.forEach(function (x) {
    var name = slot_(key, new Date(x.day + 'T00:00:00Z'));
    try { if (find_(box, name)) x.file.setTrashed(true); else x.file.setName(name); } catch (err) { console.warn(err); }
  });
}

/** Các lần lưu trước đó, để máy bị mất phản hồi nhận ra lần lưu của mình đã tới nơi. */
function lineage_(a) { return (Array.isArray(a) ? a : []).filter(function (x) { return typeof x === 'string' && x.length < 60; }).slice(0, 200); }

function fail_(code) { var e = new Error(code); e.syncCode = code; return e; }
function reply_(x) { return ContentService.createTextOutput(JSON.stringify(x)).setMimeType(ContentService.MimeType.JSON); }
