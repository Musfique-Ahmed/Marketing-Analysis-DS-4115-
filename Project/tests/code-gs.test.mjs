import { test } from "node:test";
import assert from "node:assert/strict";
import { load, plain } from "./load.mjs";

function makeGlobals() {
  let rows = [];
  const LockService = { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) };
  const SpreadsheetApp = {
    getActiveSpreadsheet: () => ({
      getSheetByName: (name) => name === "answers" ? fakeSheet() : null,
      insertSheet: () => fakeSheet(),
    }),
  };
  function fakeSheet() {
    return {
      getLastRow: () => rows.length,
      appendRow: (r) => rows.push(r),
      // Google Sheets reads a leading ' as "this is text" and does not give it back.
      getRange: () => ({ getValues: () => rows.map(r => r.map(v => typeof v === "string" ? v.replace(/^'/, "") : v)) }),
    };
  }
  const ContentService = {
    MimeType: { JSON: "json" },
    createTextOutput: (text) => ({
      setMimeType: () => ({ text }),
    }),
  };
  return { LockService, SpreadsheetApp, ContentService, getRows: () => rows };
}

function setup(globals) {
  const { get } = load(["survey/Code.gs"], globals);
  return { doPost: get("doPost"), COLUMNS: get("COLUMNS") };
}

function goodBody(overrides = {}) {
  const base = { id: "abc123", arm: "short" };
  for (const k of ["psi1","psi2","psi3","psi4","psi5","clear1","clear2","bt1","bt2","bt3","bt4","pi1","pi2","pi3","pi4","attention"]) {
    base[k] = 4;
  }
  return JSON.stringify({ ...base, ...overrides });
}

test("good answer saves with header row", () => {
  const g = makeGlobals();
  const { doPost, COLUMNS } = setup(g);
  const res = doPost({ postData: { contents: goodBody() } });
  assert.equal(JSON.parse(res.text).ok, true);
  const rows = g.getRows();
  assert.deepEqual(plain(rows[0]), plain(COLUMNS));
  assert.equal(rows.length, 2);
  assert.equal(rows[1][0], "'abc123");
});

test("same id twice saves only one row", () => {
  const g = makeGlobals();
  const { doPost } = setup(g);
  doPost({ postData: { contents: goodBody() } });
  doPost({ postData: { contents: goodBody() } });
  const rows = g.getRows();
  assert.equal(rows.length, 2); // header + one data row
});

test("bad id is rejected", () => {
  const g = makeGlobals();
  const { doPost } = setup(g);
  const res = doPost({ postData: { contents: goodBody({ id: "BAD_ID!" }) } });
  assert.equal(JSON.parse(res.text).ok, false);
  assert.equal(g.getRows().length, 0);
});

test("bad arm is rejected", () => {
  const g = makeGlobals();
  const { doPost } = setup(g);
  const res = doPost({ postData: { contents: goodBody({ arm: "control" }) } });
  assert.equal(JSON.parse(res.text).ok, false);
  assert.equal(g.getRows().length, 0);
});

test("rating out of range is rejected", () => {
  const g = makeGlobals();
  const { doPost } = setup(g);
  const res = doPost({ postData: { contents: goodBody({ psi1: 8 }) } });
  assert.equal(JSON.parse(res.text).ok, false);
});

test("rating not an integer is rejected", () => {
  const g = makeGlobals();
  const { doPost } = setup(g);
  const res = doPost({ postData: { contents: goodBody({ psi2: 3.5 }) } });
  assert.equal(JSON.parse(res.text).ok, false);
});

test("too long body is rejected", () => {
  const g = makeGlobals();
  const { doPost } = setup(g);
  const long = goodBody({ age: "x".repeat(3000) });
  const res = doPost({ postData: { contents: long } });
  assert.equal(JSON.parse(res.text).ok, false);
});

test("invalid JSON is rejected", () => {
  const g = makeGlobals();
  const { doPost } = setup(g);
  const res = doPost({ postData: { contents: "not json{{" } });
  assert.equal(JSON.parse(res.text).ok, false);
});

test("formula text prefixed with single quote", () => {
  const g = makeGlobals();
  const { doPost, COLUMNS } = setup(g);
  doPost({ postData: { contents: goodBody({ age: "=SUM(A1)" }) } });
  const rows = g.getRows();
  assert.equal(rows[1][plain(COLUMNS).indexOf("age")], "'=SUM(A1)");
});

test("text cut to 60 characters", () => {
  const g = makeGlobals();
  const { doPost } = setup(g);
  const longText = "A".repeat(80);
  doPost({ postData: { contents: goodBody({ age: longText }) } });
  const rows = g.getRows();
  const COLUMNS = plain(setup(g).COLUMNS);
  const ageCol = COLUMNS.indexOf("age");
  // value should be "'" + first 60 chars = 61 chars total
  assert.equal(String(rows[1][ageCol]).length, 61);
});

test("missing column saved as single quote", () => {
  const g = makeGlobals();
  const { doPost } = setup(g);
  // Don't include "age" field at all
  doPost({ postData: { contents: goodBody() } });
  const rows = g.getRows();
  const COLUMNS = plain(setup(g).COLUMNS);
  const ageCol = COLUMNS.indexOf("age");
  assert.equal(rows[1][ageCol], "'");
});

test("lock is always released", () => {
  let released = false;
  const LockService = {
    getScriptLock: () => ({ waitLock() {}, releaseLock() { released = true; } }),
  };
  const SpreadsheetApp = {
    getActiveSpreadsheet: () => { throw new Error("boom"); },
  };
  const ContentService = { MimeType: {}, createTextOutput: (t) => ({ setMimeType: () => ({ text: t }) }) };
  const { get } = load(["survey/Code.gs"], { LockService, SpreadsheetApp, ContentService });
  const doPost = get("doPost");
  doPost({ postData: { contents: goodBody() } });
  assert.ok(released);
});
