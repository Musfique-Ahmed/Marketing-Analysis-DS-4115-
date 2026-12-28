import { describe, before, after, test } from "node:test";
import assert from "node:assert/strict";
import { fakeHub } from "./fake-hub.mjs";

process.env.PORT = '18765';
const { cleanAd, server } = await import('../server/server.mjs');
const BASE = "http://127.0.0.1:18765";

before(async () => {
  await new Promise(resolve => server.listen(18765, "127.0.0.1", resolve));
});

after(() => {
  server.closeAllConnections();
  return new Promise(resolve => server.close(resolve));
});

describe("cleanAd", () => {
  test("trims and defaults caption, name, brand; coerces video/checked/platformAd to boolean", () => {
    const ad = cleanAd({ caption: "  hello world  ", name: "", brand: "" });
    assert.equal(ad.caption, "hello world");
    assert.equal(ad.name, "the influencer");
    assert.equal(ad.brand, "the brand");
    assert.equal(ad.video, false);
    assert.equal(ad.checked, false);
    assert.equal(ad.platformAd, false);
    assert.equal(ad.score, null);
  });

  test("caps caption at 1200 chars, typed at 400, name at 40, brand at 60", () => {
    const ad = cleanAd({
      caption: "a".repeat(1300),
      typed: "b".repeat(500),
      name: "n".repeat(50),
      brand: "r".repeat(70)
    });
    assert.equal(ad.caption.length, 1200);
    assert.equal(ad.typed.length, 400);
    assert.equal(ad.name.length, 40);
    assert.equal(ad.brand.length, 60);
  });

  test("score outside 1-7 throws; null and empty string become null", () => {
    assert.throws(() => cleanAd({ caption: "x", score: 0 }), /1 to 7/);
    assert.throws(() => cleanAd({ caption: "x", score: 8 }), /1 to 7/);
    assert.equal(cleanAd({ caption: "x", score: null }).score, null);
    assert.equal(cleanAd({ caption: "x", score: "" }).score, null);
  });

  test("filters images by type and data; caps at six", () => {
    const good = { type: "image/png", data: "abc123" };
    const badType = { type: "image/gif", data: "abc123" };
    const badData = { type: "image/png", data: "<script>" };
    const sixGood = Array.from({ length: 6 }, () => ({ type: "image/jpeg", data: "AA=" }));
    const ad = cleanAd({ caption: "x", images: [good, badType, badData] });
    assert.equal(ad.images.length, 1);
    const capped = cleanAd({ caption: "x", images: [...sixGood, good] });
    assert.equal(capped.images.length, 6);
  });

  test("throws when no content is provided", () => {
    assert.throws(() => cleanAd({}), /Add a picture/);
  });
});

describe("static file serving and routing", () => {
  test("GET / returns index.html with text/html content type", async () => {
    const res = await fetch(BASE + "/");
    assert.equal(res.status, 200);
    assert.ok(res.headers.get("content-type").includes("text/html"));
  });

  test("unknown extension returns 404", async () => {
    const res = await fetch(BASE + "/style.xyz");
    assert.equal(res.status, 404);
  });

  test("foreign Origin header returns 403", async () => {
    const res = await fetch(BASE + "/", { headers: { origin: "http://evil.com" } });
    assert.equal(res.status, 403);
  });

  test("encoded path traversal is not served", async () => {
    const res = await fetch(BASE + "/..%2fserver%2frules.json");
    assert.equal(res.status, 404);
  });

  test("PUT method returns 405", async () => {
    const res = await fetch(BASE + "/", { method: "PUT" });
    assert.equal(res.status, 405);
  });
});

describe("API endpoints", () => {
  test("GET /api/engines returns the engines as JSON", async t => {
    fakeHub(t);
    const res = await fetch(BASE + "/api/engines");
    assert.equal(res.status, 200);
    const { local, paid } = await res.json();
    assert.equal(local.ready, true);
    assert.equal(typeof paid.ready, "boolean");
  });

  test("POST /api/check with wrong content type returns 415", async () => {
    const res = await fetch(BASE + "/api/check", {
      method: "POST",
      headers: { "content-type": "text/plain" },
      body: "hello"
    });
    assert.equal(res.status, 415);
  });

  test("POST /api/check with bad JSON returns 400", async () => {
    const res = await fetch(BASE + "/api/check", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "not json{{{"
    });
    assert.equal(res.status, 400);
  });

  test("POST /api/chat with no user message returns 400", async () => {
    const res = await fetch(BASE + "/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ messages: [] })
    });
    assert.equal(res.status, 400);
  });
});
