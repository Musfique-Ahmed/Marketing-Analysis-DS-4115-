import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { trust, labels, inspect, write, criticise, checkAd, chat } from "../server/agents.mjs";
import { fakeHub } from "./fake-hub.mjs";

const opts = { engine: "local" };
const say = () => {};

describe("trust", () => {
  it("returns null score when input is null", () => {
    const result = trust(null);
    assert.equal(result.score, null);
    assert.equal(typeof result.average.diff, "number");
  });

  it("computes change and bounds for a valid score", () => {
    const result = trust(4.5);
    assert.equal(result.score, 4.5);
    assert.ok(typeof result.change === "number");
    assert.ok(result.lo <= result.hi);
    assert.ok(typeof result.state === "string");
  });

  it("marks rough when score is out of range", () => {
    const low = trust(0.5);
    assert.equal(low.rough, true);
    const high = trust(8);
    assert.equal(high.rough, true);
  });
});

describe("labels", () => {
  it("returns correct label structure for an ad with name and brand", () => {
    const ad = { name: "mira", brand: "NOVA" };
    const result = labels(ad);
    assert.equal(result.short_label, "AI-generated influencer");
    assert.ok(result.explained_label.includes("Mira"));
    assert.ok(result.label_bn.length > 0);
  });

  it("includes checked statement when ad.checked is true", () => {
    const ad = { name: "sara", brand: "STYLE", checked: true };
    const result = labels(ad);
    assert.ok(result.explained_label.includes("team checks"));
  });
});

describe("inspect", () => {
  it("extracts AI label and experience claims from ad content", async (t) => {
    const asked = fakeHub(t, [
      { ai_label: "AI-generated", label_is_clear: true, experience_claims: ["I love this product"] }
    ]);
    const ad = {
      name: "Mira",
      caption: "Check out this AI-generated influencer! I love this product!",
      said: "",
      images: [],
      video: false,
      platformAd: false
    };
    const words = [{ text: "AI-generated", frame: 0 }];
    const result = await inspect(ad, words, opts);
    assert.ok(result.label);
    assert.equal(result.clear, true);
    assert.ok(Array.isArray(result.claims));
    assert.ok(asked.length === 1);
  });

  it("handles video with multiple stills", async (t) => {
    const asked = fakeHub(t, [
      { ai_label: "AI-powered", label_is_clear: true, experience_claims: [] }
    ]);
    const ad = {
      name: "Alex",
      caption: "This AI-powered creator is amazing!",
      said: "",
      images: [{}, {}, {}],
      video: true,
      platformAd: false
    };
    const words = [
      { text: "AI-powered", frame: 0 },
      { text: "AI-powered", frame: 1 }
    ];
    const result = await inspect(ad, words, opts);
    assert.equal(result.stills, 3);
    assert.equal(result.labelled, 2);
  });

  it("detects sponsor when platformAd is true", async (t) => {
    const asked = fakeHub(t, [
      { ai_label: null, label_is_clear: false, experience_claims: [] }
    ]);
    const ad = {
      name: "Zara",
      caption: "Great deal!",
      said: "",
      images: [],
      video: false,
      platformAd: true
    };
    const words = [];
    const result = await inspect(ad, words, opts);
    assert.ok(result.sponsor);
  });
});

describe("write", () => {
  it("rewrites caption removing experience claims", async (t) => {
    const asked = fakeHub(t, [
      { caption_en: "Meet the jacket. Get 15% off.", caption_bn: "জ্যাকেট দেখুন। ১৫% ছাড়।", why: "Removed personal claim" }
    ]);
    const ad = { name: "Mira", brand: "NOVA", caption: "I love how warm this jacket is! 15% off!" };
    const found = { claims: ["I love how warm this jacket is"] };
    const t_result = { score: 4.5 };
    const feedback = [];
    const result = await write(ad, found, t_result, feedback, opts);
    assert.ok(result.caption_en);
    assert.ok(result.caption_bn);
    assert.ok(result.short_label);
    assert.equal(asked.length, 1);
  });

  it("includes brand name in explanation", async (t) => {
    const asked = fakeHub(t, [
      { caption_en: "Check this out.", caption_bn: "এটা দেখুন।", why: "Simple change" }
    ]);
    const ad = { name: "Sara", brand: "FASHION", caption: "Nice product!" };
    const found = { claims: [] };
    const t_result = { score: 5 };
    const feedback = [];
    const result = await write(ad, found, t_result, feedback, opts);
    assert.ok(result.explained_label.includes("Sara"));
  });
});

describe("criticise", () => {
  it("returns ok true when caption has no problems", async (t) => {
    const asked = fakeHub(t, [
      { ok: true, problems: [] }
    ]);
    const ad = { name: "Mira", brand: "NOVA", caption: "Great jacket!" };
    const w = { caption_en: "Meet the jacket.", caption_bn: "জ্যাকেট দেখুন।" };
    const result = await criticise(ad, w, opts);
    assert.equal(result.ok, true);
    assert.deepEqual(result.problems, []);
  });

  it("returns ok false with problems when caption adds false claims", async (t) => {
    const asked = fakeHub(t, [
      { ok: false, problems: ["Added product fact not in original"] }
    ]);
    const ad = { name: "Mira", brand: "NOVA", caption: "Jacket on sale." };
    const w = { caption_en: "Warm jacket with free shipping!", caption_bn: "উষ্ণ জ্যাকেট!" };
    const result = await criticise(ad, w, opts);
    assert.equal(result.ok, false);
    assert.ok(result.problems.length > 0);
  });

  it("catches fixed problems before calling AI", async (t) => {
    const asked = fakeHub(t, []);
    const ad = { name: "Mira", brand: "NOVA", caption: "Use code SAVE20" };
    const w = { caption_en: "Great deal!", caption_bn: "চমৎকার ডিল!" };
    const result = await criticise(ad, w, opts);
    assert.equal(result.ok, false);
    assert.ok(result.problems.some(p => p.includes("code")));
    assert.equal(asked.length, 0);
  });
});

describe("checkAd", () => {
  it("runs full pipeline with inspect, rules, trust, write and criticise", async (t) => {
    const asked = fakeHub(t, [
      { ai_label: "AI-generated", label_is_clear: true, experience_claims: ["I love this"] },
      { caption_en: "Check out the product.", caption_bn: "পণ্য দেখুন।", why: "Removed claim" },
      { ok: true, problems: [] }
    ]);
    const ad = {
      name: "Mira",
      brand: "NOVA",
      caption: "I love this AI-generated product!",
      said: "",
      images: [],
      video: false,
      platformAd: false,
      score: 4.2
    };
    const words = [{ text: "AI-generated", frame: 0 }];
    const calls = [];
    const sayFn = (step, state, data) => calls.push({ step, state });
    const result = await checkAd(ad, words, opts, sayFn);
    assert.ok(result.found);
    assert.ok(result.rules);
    assert.ok(result.trust);
    assert.ok(result.fix);
    assert.ok(result.verdict);
    assert.equal(asked.length, 3);
    assert.ok(calls.some(c => c.step === "inspect" && c.state === "done"));
  });

  it("retries write and criticise when verdict is not ok", async (t) => {
    const asked = fakeHub(t, [
      { ai_label: null, label_is_clear: false, experience_claims: [] },
      { caption_en: "Bad caption", caption_bn: "খারাপ", why: "test" },
      { ok: false, problems: ["Missing offer"] },
      { caption_en: "Good caption with 15% off", caption_bn: "১৫% ছাড়", why: "Fixed" },
      { ok: true, problems: [] }
    ]);
    const ad = { name: "Sara", brand: "STYLE", caption: "15% off today!", said: "", images: [], video: false, platformAd: false, score: 3.8 };
    const words = [];
    const result = await checkAd(ad, words, opts, say);
    assert.equal(result.verdict.ok, true);
    assert.equal(asked.length, 5);
  });
});

describe("chat", () => {
  it("answers question about study facts", async (t) => {
    const asked = fakeHub(t, [
      { answer: "The label raised trust by 0.15 points.", sources: ["S2"] }
    ]);
    const messages = [{ role: "user", text: "What was the effect on brand trust?" }];
    const result = await chat(messages, opts, say);
    assert.ok(result.answer);
    assert.ok(Array.isArray(result.sources));
    assert.equal(asked.length, 1);
  });

  it("uses trust_effect tool when score is in question", async (t) => {
    const asked = fakeHub(t, [
      { answer: "Your connection score of 5.2 gives a trust change.", sources: ["S5"] }
    ]);
    const messages = [{ role: "user", text: "My connection score is 5.2" }];
    const calls = [];
    const sayFn = (step, state, data) => calls.push({ step, state });
    const result = await chat(messages, opts, sayFn);
    assert.ok(result.used);
    assert.equal(result.used.tool, "trust_effect");
    assert.equal(calls[0].step, "tool");
  });

  it("handles tool request and continues", async (t) => {
    const asked = fakeHub(t, [
      { tool: "break_even", args: { cost: 100, profit_per_sale: 5 } },
      { answer: "You need 20 sales to break even.", sources: [] }
    ]);
    const messages = [{ role: "user", text: "If cost is 100 and profit per sale is 5?" }];
    const result = await chat(messages, opts, say);
    assert.ok(result.answer.includes("20"));
    assert.equal(asked.length, 2);
  });

  it("returns sources with text and link", async (t) => {
    const asked = fakeHub(t, [
      { answer: "Study has limits.", sources: ["S9"] }
    ]);
    const messages = [{ role: "user", text: "What are the study limits?" }];
    const result = await chat(messages, opts, say);
    assert.ok(result.sources.length > 0);
    assert.ok(result.sources[0].id === "S9");
    assert.ok(typeof result.sources[0].text === "string");
  });
});
