// Google Apps Script: saves each finished survey as one row in this Google Sheet.
// Setup steps are in SETUP.md.
const COLUMNS = ["id", "version", "started", "arm", "psi1", "psi2", "psi3", "psi4", "psi5", "adSeconds", "clear1", "clear2", "bt1", "bt2", "bt3", "bt4", "pi1", "pi2", "pi3", "pi4", "attention", "age", "gender", "familiar", "social", "bought", "totalSeconds"];
const RATINGS = ["psi1", "psi2", "psi3", "psi4", "psi5", "clear1", "clear2", "bt1", "bt2", "bt3", "bt4", "pi1", "pi2", "pi3", "pi4", "attention"];

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    if (e.postData.contents.length > 3000) return reply(false);
    const d = JSON.parse(e.postData.contents);
    const good = /^[a-z0-9]{6,20}$/.test(d.id) && ["short", "explained"].includes(d.arm) &&
      RATINGS.every(k => Number.isInteger(d[k]) && d[k] >= 1 && d[k] <= 7);
    if (!good) return reply(false);
    lock.waitLock(20000);
    const book = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = book.getSheetByName("answers") || book.insertSheet("answers");
    if (sheet.getLastRow() === 0) sheet.appendRow(COLUMNS);
    // Pressing Send twice must not create two rows.
    const seen = sheet.getRange(1, 1, sheet.getLastRow(), 1).getValues().some(r => String(r[0]) === d.id);
    // Text is cut short, and a leading = + - @ is blocked so it cannot run as a formula.
    if (!seen) sheet.appendRow(COLUMNS.map(k => typeof d[k] === "number" ? d[k] : "'" + String(d[k] === undefined ? "" : d[k]).slice(0, 60)));
    return reply(true);
  } catch (err) {
    return reply(false);
  } finally {
    lock.releaseLock();
  }
}
function reply(ok) {
  return ContentService.createTextOutput(JSON.stringify({ ok: ok })).setMimeType(ContentService.MimeType.JSON);
}
