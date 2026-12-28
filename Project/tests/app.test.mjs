import { test } from "node:test";
import assert from "node:assert/strict";
import { load, plain } from "./load.mjs";

const FILES = ["results", "study", "model", "shared", "qrcode", "example", "study-page", "check", "app"].map(f => `website/${f}.js`);
const setup = () => load(FILES);
const GOOD = { score: 3, asked: 100, budget: 50000, margin: 500, reach: 20000, rlo: 0.5, rhi: 1.5, pass: 10 };
const fill = (page, values) => { for (const [k, v] of Object.entries({ ...GOOD, ...values })) page(k).value = String(v); };

test("numbers, money and signs are written the same way everywhere", () => {
  const { get } = setup(), fmt = get("fmt"), taka = get("taka"), signed = get("signed");
  assert.equal(fmt(1234567.8), "1,234,568");
  assert.equal(taka(1000), "৳1,000");
  assert.equal(taka(-1000), "\u2212৳1,000");
  assert.equal(signed(1.5), "+1.50");
  assert.equal(signed(-1.5), "\u22121.50");
  assert.equal(signed(-0.004), "0.00");
});

test("chances near 0 and 1 are never shown as certain", () => {
  const chance = setup().get("chance");
  assert.deepEqual([1, 0.99, 0.5, 0.01, 0].map(chance), ["Over 99%", "99%", "50%", "1%", "Under 1%"]);
});

test("the random numbers repeat for one seed and stay from 0 to 1", () => {
  const rng = setup().get("rng"), draw = seed => { const r = rng(seed); return Array.from({ length: 1000 }, r); };
  assert.deepEqual(draw(1), draw(1));
  assert.notDeepEqual(draw(1), draw(2));
  assert.ok(draw(1).every(v => v >= 0 && v < 1));
});

test("simulated profits repeat, are sorted and stay within what is possible", () => {
  const { get } = setup(), f = get("effect")(3), run = p => [...get("simulate")({ ...GOOD, ...p }, f, 2000)];
  const out = run();
  assert.equal(out.length, 2000);
  assert.deepEqual(out, run());
  assert.ok(out.every((v, i) => i === 0 || v >= out[i - 1]));
  assert.ok(out[0] >= -GOOD.budget && out.at(-1) <= GOOD.reach * GOOD.margin - GOOD.budget);
  assert.ok(run({ rlo: 0, rhi: 0 }).every(v => v === -GOOD.budget));
});

test("a plan with missing or impossible numbers is refused", () => {
  const { get, page } = setup();
  const bad = values => { fill(page, values); return get("readPlan")().bad; };
  assert.equal(bad({}), "");
  for (const v of [{ budget: "" }, { budget: -1 }, { margin: "abc" }]) assert.match(bad(v), /every box/);
  for (const v of [{ asked: 0 }, { margin: 0 }, { reach: 0 }]) assert.match(bad(v), /above 0/);
  for (const v of [{ rlo: 3, rhi: 2 }, { rhi: 101 }]) assert.match(bad(v), /buying rate/);
});

test("advice follows the model and flags scores outside the study", () => {
  const { get } = setup(), advice = score => get("advice")({ score, asked: 600 });
  assert.deepEqual([2.5, 4.63, 6].map(x => advice(x).s), ["up", "unclear", "down"]);
  assert.deepEqual([2.4, 2.5, 6, 6.1].map(x => advice(x).outside), [true, false, false, true]);
  assert.match(advice(2.5).head, /rise/);
  assert.match(advice(6).head, /care/);
});

test("the planner shows results for a good plan and hides them for a bad one", () => {
  const { get, page } = setup();
  fill(page); get("update")();
  assert.equal(page("planOut").hidden, false);
  const plan = plain(get("plan"));
  assert.equal(plan.need, 100);
  assert.ok(plan.p10 <= plan.p50 && plan.p50 <= plan.p90);
  assert.match(page("hist").innerHTML, /^<svg/);
  assert.doesNotMatch(page("hist").innerHTML + page("money").innerHTML, /NaN|undefined/);
  fill(page, { reach: 50 }); get("update")();
  assert.match(page("money").innerHTML, /Not possible/);
  fill(page, { budget: "" }); get("update")();
  assert.equal(page("planOut").hidden, true);
  assert.match(page("planErr").textContent, /every box/);
});

test("the brief needs a working plan", () => {
  const { get, page } = setup();
  fill(page, { budget: "" }); get("update")(); get("brief")();
  assert.match(page("sheet").innerHTML, /missing or wrong number/);
  fill(page); get("update")(); get("brief")();
  assert.match(page("sheet").innerHTML, /needs 100 sales/);
  assert.doesNotMatch(page("sheet").innerHTML, /NaN|undefined/);
});
