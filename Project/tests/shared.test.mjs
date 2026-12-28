import { test } from "node:test";
import assert from "node:assert/strict";
import { load, plain } from "./load.mjs";

function setup() {
  return load(["website/shared.js"], {
    FormData: class { constructor(f) { this.f = f; } get(n) { return this.f.values[n] ?? null; } }
  });
}

test("LABELS has empty string for none and non-empty strings for short and explained", () => {
  const { get } = setup();
  const labels = plain(get("LABELS"));
  assert.equal(labels.none, "");
  assert.ok(labels.short.length > 0);
  assert.ok(labels.explained.length > 0);
});

test("el returns the page element for a given id", () => {
  const { get } = setup();
  const result = get("el")("myId");
  assert.equal(result.id, "myId");
});

test("post('none') renders no tag div", () => {
  const { get } = setup();
  const html = get("post")("none");
  assert.ok(html.includes("<article"));
  assert.ok(!html.includes('<div class="tag'));
});

test("post('short') includes label text in a tag div without long class", () => {
  const { get } = setup();
  const html = get("post")("short");
  assert.ok(html.includes("AI-generated influencer"));
  assert.match(html, /class="tag\s*"/);
  assert.ok(!html.includes("long"));
});

test("post('explained') includes explained text with long class", () => {
  const { get } = setup();
  const html = get("post")("explained");
  assert.ok(html.includes("MIRA is AI-generated"));
  assert.match(html, /class="tag long"/);
});

test("question generates fieldset with legend and 7 radio inputs", () => {
  const { get } = setup();
  const html = get("question")("trust", "I trust MIRA");
  assert.ok(html.includes('<fieldset class="q">'));
  assert.ok(html.includes("<legend>I trust MIRA</legend>"));
  const matches = html.match(/type="radio"/g);
  assert.equal(matches.length, 7);
  for (let i = 1; i <= 7; i++) assert.ok(html.includes(`value="${i}"`));
});

test("answers returns numeric object when all values are present", () => {
  const { get } = setup();
  const form = { values: { q1: "3", q2: "5" }, querySelector() {} };
  const result = plain(get("answers")(form, ["q1", "q2"]));
  assert.deepEqual(result, { q1: 3, q2: 5 });
});

test("answers returns null and focuses the missing field", () => {
  const { get } = setup();
  let focusedSelector = null;
  const form = { values: { q1: "4" }, querySelector(s) { return { focus() { focusedSelector = s; } }; } };
  const result = get("answers")(form, ["q1", "q2"]);
  assert.equal(result, null);
  assert.equal(focusedSelector, '[name="q2"]');
});
