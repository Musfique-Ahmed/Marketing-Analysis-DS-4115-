import { test } from "node:test";
import assert from "node:assert/strict";
import { load, plain } from "./load.mjs";

const PREVIEW = ["website/shared.js", "website/survey-config.js", "website/survey.js"];
const LIVE = ["website/shared.js", "tests/survey-live.js", "website/survey.js"];
const ALL_ANSWERS = { FormData: class { get() { return "4"; } } };
const NO_ANSWERS = { FormData: class { get() { return null; } } };

function setup(files, globals = {}) {
  const s = load(files, globals);
  // Pre-create elements that render() will query via querySelector
  s.page("f").querySelector(".err");
  s.page("f").querySelector("button");
  return s;
}

async function submit(s) {
  await s.page("f").onsubmit({ preventDefault() {}, target: s.page("f") });
}

function setSelects(s, vals) {
  for (const [k, v] of Object.entries(vals)) s.page(k).value = v;
}

test("preview is not live and shows preview label", () => {
  const s = setup(PREVIEW);
  assert.equal(s.get("live"), false);
  assert.equal(s.page("preview").hidden, false);
});

test("page advances after answering scale questions", async () => {
  const s = setup(PREVIEW, ALL_ANSWERS);
  await submit(s); // consent page (button, no scales)
  assert.equal(s.get("page"), 1);
  await submit(s); // MIRA profile (scale answers)
  assert.equal(s.get("page"), 2);
});

test("missing scale answers prevent advancing", async () => {
  const s = setup(PREVIEW, NO_ANSWERS);
  await submit(s); // consent
  await submit(s); // MIRA profile with no answers
  assert.equal(s.get("page"), 1);
  assert.ok(s.page("f").querySelector(".err").textContent.length > 0);
});

test("missing select answers prevent advancing", async () => {
  const s = setup(PREVIEW, ALL_ANSWERS);
  for (let i = 0; i < 6; i++) await submit(s); // reach last page (index 6)
  assert.equal(s.get("page"), 6);
  await submit(s); // selects all empty
  assert.equal(s.get("page"), 6);
  assert.ok(s.page("f").querySelector(".err").textContent.length > 0);
});

test("finishing preview sends nothing and shows end of preview", async () => {
  let calls = 0;
  const s = setup(PREVIEW, { ...ALL_ANSWERS, fetch: async () => { calls++; } });
  for (let i = 0; i < 6; i++) await submit(s);
  setSelects(s, { age: "18-24", gender: "Woman", familiar: "Some", social: "1-2 hours", bought: "No" });
  await submit(s); // final page with selects filled
  assert.ok(s.page("f").innerHTML.includes("End of the preview"));
  assert.equal(calls, 0);
});

test("live survey sends data and stores done flag", async () => {
  let sent = null;
  const s = setup(LIVE, { ...ALL_ANSWERS, fetch: async (_url, opts) => { sent = JSON.parse(opts.body); return { json: async () => ({ ok: true }) }; } });
  for (let i = 0; i < 6; i++) await submit(s);
  setSelects(s, { age: "18-24", gender: "Woman", familiar: "Some", social: "1-2 hours", bought: "No" });
  await submit(s);
  assert.ok(sent);
  assert.equal(typeof sent.id, "string");
  assert.ok(["explained", "short"].includes(sent.arm));
  assert.ok(s.context.localStorage.getItem("trustlab-survey-done"));
});

test("failed send shows error and allows retry", async () => {
  let calls = 0;
  const s = setup(LIVE, { ...ALL_ANSWERS, fetch: async () => { calls++; return { json: async () => ({ ok: false }) }; } });
  for (let i = 0; i < 6; i++) await submit(s);
  setSelects(s, { age: "18-24", gender: "Woman", familiar: "Some", social: "1-2 hours", bought: "No" });
  await submit(s); // first attempt fails
  assert.equal(calls, 1);
  assert.ok(s.page("f").querySelector(".err").textContent.includes("not sent"));
  assert.equal(s.page("f").querySelector("button").disabled, false);
  await submit(s); // second attempt also fails (ok:false)
  assert.equal(calls, 2);
});

test("already done shows notice and does not render survey", () => {
  const store = new Map([["trustlab-survey-done", "1"]]);
  const s = load(LIVE, { ...ALL_ANSWERS, localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) } });
  assert.ok(s.page("f").innerHTML.includes("already taken"));
});
