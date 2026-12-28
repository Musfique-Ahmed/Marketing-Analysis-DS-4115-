import { test } from "node:test";
import assert from "node:assert/strict";
import { load, plain } from "./load.mjs";

const FILES = ["results", "study", "model", "shared", "example", "study-page", "check"].map(f => `website/${f}.js`);
const setup = (globals = {}) => load(FILES, { signed: String, fmt: String, ...globals });

// esc

test("esc escapes all five HTML-special characters", () => {
  const { get } = setup();
  assert.equal(get('esc("<a>")'), "&lt;a&gt;");
  assert.equal(get('esc("&")'), "&amp;");
  assert.equal(get(`esc('"')`), "&quot;");
  assert.equal(get(`esc("'")`), "&#39;");
});

test("esc handles null, undefined and numbers", () => {
  const { get } = setup();
  assert.equal(get('esc(null)'), "");
  assert.equal(get('esc(undefined)'), "");
  assert.equal(get("esc(42)"), "42");
});

// stream

test("stream collects progress lines and returns the final result", async () => {
  const chunks = [
    '{"step":"read","state":"done","data":{"words":[]}}\n',
    '{"step":"trust"', '}\n{"result":{"sco', 're":99}}\n',
  ];
  let idx = 0;
  const body = new ReadableStream({
    pull(ctrl) {
      if (idx < chunks.length) ctrl.enqueue(new TextEncoder().encode(chunks[idx++]));
      else ctrl.close();
    },
  });
  const fakeFetch = async () => ({ ok: true, body });
  const { get } = setup({ fetch: fakeFetch });
  get("globalThis.__progress = []");
  const result = await get(
    'stream("api/test", {}, o => { __progress.push(o); })'
  );
  assert.deepEqual(plain(result), { score: 99 });
  const progress = plain(get("__progress"));
  assert.deepEqual(progress.map(p => p.step), ["read", "trust"]);
});

test("stream throws on a non-ok HTTP response", async () => {
  const fakeFetch = async () => ({
    ok: false,
    json: async () => ({ error: "server exploded" }),
  });
  const { get } = setup({ fetch: fakeFetch });
  await assert.rejects(
    get('stream("api/test", {}, () => {})'),
    /server exploded/
  );
});

test("stream throws on a network failure", async () => {
  const fakeFetch = async () => { throw new Error("connect ECONNREFUSED"); };
  const { get } = setup({ fetch: fakeFetch });
  await assert.rejects(
    get('stream("api/test", {}, () => {})'),
    /AI server is not running/
  );
});

test("stream throws when no result line arrives", async () => {
  const body = new ReadableStream({
    start(ctrl) {
      ctrl.enqueue(new TextEncoder().encode('{"step":"read"}\n'));
      ctrl.close();
    },
  });
  const fakeFetch = async () => ({ ok: true, body });
  const { get } = setup({ fetch: fakeFetch });
  await assert.rejects(
    get('stream("api/test", {}, () => {})'),
    /stopped before it finished/
  );
});

// loadEngines

test("loadEngines sets serverUp to false when fetch fails", async () => {
  const fakeFetch = async () => { throw new Error("nope"); };
  const { get, page } = setup({ fetch: fakeFetch });
  await get("loadEngines()");
  assert.equal(get("serverUp"), false);
  assert.match(page("engines").innerHTML, /AI server is not running/);
});

test("loadEngines selects local engine when it is ready", async () => {
  const fakeFetch = async () => ({
    ok: true,
    json: async () => ({
      local: { ready: true, name: "Local AI", note: "on device" },
      paid: { ready: false, name: "Claude", note: "cloud" },
    }),
  });
  const { get, page } = setup({ fetch: fakeFetch });
  await get("loadEngines()");
  assert.equal(get("serverUp"), true);
  assert.equal(get("engine"), "local");
  const html = page("engines").innerHTML;
  assert.match(html, /Local AI/);
  assert.match(html, /disabled/); // paid is disabled
});

test("loadEngines picks an engine that is ready", async () => {
  for (const [start, local, paid, want] of [["paid", true, false, "local"], ["local", false, true, "paid"], ["paid", false, false, "local"], ["paid", true, true, "paid"]]) {
    const list = { local: { ready: local, name: "Local AI", note: "" }, paid: { ready: paid, name: "Claude", note: "" } };
    const { get } = setup({ fetch: async () => ({ ok: true, json: async () => list }) });
    get(`engine = "${start}"`);
    await get("loadEngines()");
    assert.equal(get("engine"), want, `${start}, local ${local}, paid ${paid}`);
  }
});

// trustLine

test("trustLine returns study average when score is null", () => {
  const { get } = setup();
  const result = get('trustLine({ score: null, average: { diff: -3 } })');
  assert.match(result, /On average/);
  assert.match(result, /-3/);
});

test("trustLine returns prediction when score is provided", () => {
  const { get } = setup();
  const result = get(
    "trustLine({ score: 7, change: 2, lo: -1, hi: 4 })"
  );
  assert.match(result, /connection score of 7/);
  assert.match(result, /2 trust points/);
});

// stepNote

test("stepNote for read step lists found words", () => {
  const { get } = setup();
  const result = get(
    'stepNote("read", { words: [{ text: "hello" }, { text: "world" }] })'
  );
  assert.match(result, /Found 2 pieces/);
  assert.match(result, /hello/);
  assert.match(result, /world/);
});

test("stepNote for read step shows no words when empty", () => {
  const { get } = setup();
  const result = get('stepNote("read", { words: [] })');
  assert.match(result, /No words/);
});

test("stepNote for inspect step with clear label", () => {
  const { get } = setup();
  const result = get(
    'stepNote("inspect", { clear: true, claims: [], label: null })'
  );
  assert.match(result, /Clear AI label found/);
  assert.match(result, /No false personal claims/);
});

test("stepNote for inspect step with unclear label and claims", () => {
  const { get } = setup();
  const result = get(
    'stepNote("inspect", { clear: false, label: "AI generated", claims: ["c1"] })'
  );
  assert.match(result, /not a clear AI label/);
  assert.match(result, /1 false personal claim\./);
});

test("stepNote for rules step counts fixes", () => {
  const { get } = setup();
  const result = get(
    'stepNote("rules", [{ result: "fix" }, { result: "ok" }, { result: "fix" }])'
  );
  assert.match(result, /2 of 3 checks need a fix/);
});

test("stepNote for rules step with no fixes", () => {
  const { get } = setup();
  const result = get('stepNote("rules", [{ result: "ok" }])');
  assert.equal(result, "No problems found");
});

test("stepNote for write step shows new caption", () => {
  const { get } = setup();
  const result = get(
    'stepNote("write", { caption_en: "New ad text here" })'
  );
  assert.match(result, /New caption/);
  assert.match(result, /New ad text here/);
});

test("stepNote for critic step when approved on first round", () => {
  const { get } = setup();
  const result = get('stepNote("critic", { ok: true, round: 1 })');
  assert.equal(result, "Approved");
});

test("stepNote for critic step when sent back", () => {
  const { get } = setup();
  const result = get(
    'stepNote("critic", { ok: false, problems: ["too long", "no label"] })'
  );
  assert.match(result, /Sent back/);
  assert.match(result, /too long/);
});
