import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { AIError, askJSON, engines } from "../server/ai.mjs";
import { fakeHub } from "./fake-hub.mjs";

describe("engines", () => {
  it("reports local ready when hub is up and paid off by default", async (t) => {
    fakeHub(t);
    const result = await engines();
    assert.equal(result.local.ready, true);
    assert.equal(result.paid.ready, false);
  });

  it("paid engine reports not ready when turned off", async (t) => {
    fakeHub(t);
    const result = await engines();
    assert.equal(result.paid.ready, false);
    assert.match(result.paid.note, /turned off/i);
  });
});

describe("askJSON", () => {
  it("returns parsed JSON on success", async (t) => {
    const asked = fakeHub(t, [{ score: 5, reason: "ok" }]);
    const result = await askJSON({ engine: "local", name: "test", prompt: "analyze", check: () => null });
    assert.equal(result.score, 5);
    assert.equal(asked.length, 1);
  });

  it("extracts JSON surrounded by other text", async (t) => {
    fakeHub(t, ['Here is the result: {"score":3,"reason":"fine"} hope that helps!']);
    const result = await askJSON({ engine: "local", name: "test", prompt: "analyze", check: () => null });
    assert.equal(result.score, 3);
  });

  it("retries after check rejects and second brief contains the reason", async (t) => {
    const asked = fakeHub(t, [
      { score: 99 },
      { score: 50 }
    ]);
    const result = await askJSON({
      engine: "local", name: "test", prompt: "analyze",
      check: (data) => data.score === 99 ? "score must be under 90" : null
    });
    assert.equal(result.score, 50);
    assert.equal(asked.length, 2);
    assert.match(asked[1].brief, /score must be under 90/);
  });

  it("retries after invalid JSON", async (t) => {
    const asked = fakeHub(t, ["not json at all", '{"ok":true}']);
    const result = await askJSON({ engine: "local", name: "test", prompt: "analyze", check: () => null });
    assert.equal(result.ok, true);
    assert.equal(asked.length, 2);
    assert.match(asked[1].brief, /not valid JSON/);
  });

  it("throws AIError after two failures", async (t) => {
    fakeHub(t, [
      { bad: 1 },
      { bad: 2 }
    ]);
    await assert.rejects(
      askJSON({ engine: "local", name: "test", prompt: "analyze", check: () => "always fails" }),
      (err) => err instanceof AIError && /failed twice/.test(err.message)
    );
  });

  it("throws AIError on hub refusal (500)", async (t) => {
    fakeHub(t, [{ hub: { error: "x" }, status: 500 }]);
    await assert.rejects(
      askJSON({ engine: "local", name: "test", prompt: "analyze", check: () => null }),
      (err) => err instanceof AIError && err.message === "x"
    );
  });

  it("throws AIError when task is stopped", async (t) => {
    fakeHub(t, [{ hub: { state: "stopped" } }]);
    await assert.rejects(
      askJSON({ engine: "local", name: "test", prompt: "analyze", check: () => null }),
      (err) => err instanceof AIError && /stopped/.test(err.message)
    );
  });

  it("paid engine throws when turned off", async (t) => {
    fakeHub(t);
    await assert.rejects(
      askJSON({ engine: "paid", name: "test", prompt: "analyze", check: () => null }),
      (err) => err instanceof AIError && /turned off/.test(err.message)
    );
  });

  it("sends job, name, and max_tokens fields to the hub", async (t) => {
    const asked = fakeHub(t, [{ done: true }]);
    await askJSON({ engine: "local", name: "myStep", prompt: "do stuff", check: () => null, maxTokens: 42 });
    assert.equal(asked[0].job, "TRUSTLAB website");
    assert.equal(asked[0].name, "myStep");
    assert.equal(asked[0].max_tokens, 42);
  });
});
