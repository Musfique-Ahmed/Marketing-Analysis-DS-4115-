import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { load, plain } from "./load.mjs";

describe("effect and state", () => {
  const { get } = load(["website/results.js", "website/model.js"]);
  const R = get("RESULTS");

  it("computes correct effect at x=2.5", () => {
    const f = plain(get("effect")(2.5));
    const expectedE = R.b + R.bx * 2.5;
    assert.ok(Math.abs(f.e - expectedE) < 1e-10);
  });

  it("computes correct effect at x=6", () => {
    const f = plain(get("effect")(6));
    const expectedE = R.b + R.bx * 6;
    assert.ok(Math.abs(f.e - expectedE) < 1e-10);
  });

  it("computes correct effect at x=4.63", () => {
    const f = plain(get("effect")(4.63));
    const expectedE = R.b + R.bx * 4.63;
    assert.ok(Math.abs(f.e - expectedE) < 1e-10);
  });

  it("state at x=2.5 is up", () => {
    const f = plain(get("effect")(2.5));
    assert.equal(get("state")(f), "up");
  });

  it("state at x=6 is down", () => {
    const f = plain(get("effect")(6));
    assert.equal(get("state")(f), "down");
  });

  it("state at x=4.63 is unclear", () => {
    const f = plain(get("effect")(4.63));
    assert.equal(get("state")(f), "unclear");
  });

  it("interval is symmetric around e", () => {
    const f = plain(get("effect")(3.0));
    const mid = (f.lo + f.hi) / 2;
    assert.ok(Math.abs(mid - f.e) < 1e-10);
    assert.ok(Math.abs(f.hi - f.e - (f.e - f.lo)) < 1e-10);
  });

  it("smaller asked widens the interval", () => {
    const narrow = plain(get("effect")(3.0));
    const wide = plain(get("effect")(3.0, 50));
    assert.ok(narrow.se < wide.se);
    assert.ok((narrow.hi - narrow.lo) < (wide.hi - wide.lo));
  });

  it("interval width decreases as asked increases", () => {
    const a = plain(get("effect")(4.0, 100));
    const b = plain(get("effect")(4.0, 200));
    assert.ok((b.hi - b.lo) < (a.hi - a.lo));
  });

  it("se formula matches manual calculation", () => {
    const x = 3.5;
    const f = plain(get("effect")(x));
    const expectedSe = Math.sqrt(R.v + 2 * x * R.c + x * x * R.vx);
    assert.ok(Math.abs(f.se - expectedSe) < 1e-10);
  });

  it("state is down when hi is just below zero", () => {
    const fake = { lo: -5, hi: -0.01 };
    assert.equal(get("state")(fake), "down");
  });

  it("state is up when lo is just above zero", () => {
    const fake = { lo: 0.01, hi: 5 };
    assert.equal(get("state")(fake), "up");
  });
});
