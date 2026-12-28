import assert from "node:assert/strict";
import test from "node:test";
import { checkRules, claimsExperience, isClearLabel, labels, markAd, problems, trust } from "./agents.mjs";
import { cleanAd, fixAI } from "./server.mjs";

test("clear and unclear labels", () => {
  for (const t of ["AI-generated influencer", "Made with AI", "This is an AI model", "এআই-নির্মিত"]) assert.ok(isClearLabel(t), t);
  for (const t of ["Digital lifestyle creator", "Virtual creator", "Not AI-generated", "Said hello", "MAIN sale"]) assert.ok(!isClearLabel(t), t);
});
test("personal claims by an AI person", () => {
  for (const t of ["I wore these all day", "My feet feel amazing", "I'm loving this"]) assert.ok(claimsExperience(t), t);
  for (const t of ["Light sneakers for busy days", "MIRA shows the new NOVA sneakers"]) assert.ok(!claimsExperience(t), t);
});
const found = o => ({ label: "AI-generated", clear: true, onPicture: true, tooSmall: false, sponsor: "#ad", claims: [], ...o });
const result = (f, id) => checkRules(found(f)).find(r => r.id === id).result;
test("rules follow the findings", () => {
  assert.equal(result({}, "tiktok"), "ok"); assert.equal(result({}, "instagram"), "todo"); assert.equal(result({}, "bangladesh"), "info");
  for (const f of [{ label: null, clear: false }, { clear: false }, { onPicture: false }, { tooSmall: true }]) assert.equal(result(f, "newyork"), "fix");
  assert.equal(result({ claims: ["I wore these"] }, "experience"), "fix"); assert.equal(result({ sponsor: null }, "sponsor"), "fix");
});
test("a video needs the label on screen the whole time", () => {
  assert.equal(result({ stills: 6, labelled: 2 }, "time"), "todo"); assert.equal(result({ stills: 6, labelled: 6 }, "time"), "ok");
  assert.ok(!checkRules(found({})).some(r => r.id === "time"));
});
test("the writer's version is checked by code", () => {
  const ad = { caption: "I love them! Code MIRA10 for 10% off", brand: "NOVA", checked: false };
  const good = { caption_en: "Get 10% off with MIRA10", caption_bn: "MIRA10 দিয়ে ১০% ছাড়" };
  assert.deepEqual(problems(ad, good), []);
  assert.equal(problems(ad, { ...good, caption_en: "I love them, 50% off" }).length, 3);
});
test("the new caption still says it is an ad", () => {
  const w = { caption_en: "New saree", caption_bn: "নতুন শাড়ি" };
  assert.ok(markAd({}, w).caption_en.endsWith("#ad")); assert.ok(markAd({}, w).caption_bn.endsWith("#বিজ্ঞাপন"));
  assert.equal(markAd({ platformAd: true }, w).caption_en, "New saree"); assert.equal(markAd({}, { ...w, caption_en: "#ad New saree" }).caption_en, "#ad New saree");
});
test("labels are clear, and claim a human check only when it is true", () => {
  const ad = { name: "MIRA", brand: "NOVA", checked: false };
  assert.ok(isClearLabel(labels(ad).short_label) && isClearLabel(labels(ad).explained_label) && isClearLabel(labels(ad).label_bn));
  assert.ok(!labels(ad).explained_label.includes("checks")); assert.ok(labels({ ...ad, checked: true }).explained_label.includes("checks"));
});
test("trust numbers come from our model", () => {
  assert.equal(trust(3.6).state, "up"); assert.equal(trust(3.6).change, .38); assert.equal(trust(5.5).state, "down"); assert.equal(trust(null).average.diff, .195); assert.ok(trust(1).rough);
});
test("the text reader's Al becomes AI only in labels", () => {
  assert.equal(fixAI("Al-generated influencer"), "AI-generated influencer"); assert.equal(fixAI("Made with Al"), "Made with AI");
  for (const t of ["Al-Amin Store", "Shoes by Al-Amin", "Al Madina"]) assert.equal(fixAI(t), t);
});
test("bad input is refused", () => {
  assert.throws(() => cleanAd({})); assert.throws(() => cleanAd({ caption: "x", score: 9 })); assert.equal(cleanAd({ caption: "x", images: [{ type: "image/svg+xml", data: "aa" }] }).images.length, 0);
});
