import { test } from "node:test";
import assert from "node:assert/strict";
import { fakeElement, load } from "./load.mjs";

// The page builds its cards as text, so read each card's controls (and all their options) back from that text.
function setup() {
  const cards = [], charts = [];
  const document = { getElementById: id => env.page(id), querySelectorAll: () => [], querySelector(s) {
    const id = s.match(/data-c="([^"]+)"/)[1], html = env.page("study").innerHTML.split(`data-c="${id}"`)[1].split("</article>")[0];
    const card = fakeElement(id);
    card.controls = [...html.matchAll(/<select data-k="(\w+)">(.*?)<\/select>|<input[^>]*data-k="(\w+)"[^>]*>/gs)].map(m => {
      const c = fakeElement(), attr = n => m[0].match(new RegExp(` ${n}="([^"]*)"`))?.[1];
      c.options = m[1] ? [...m[2].matchAll(/<option([^>]*)>([^<]*)/g)].map(([, a, t]) => ({ value: a.match(/value="([^"]*)"/)?.[1] ?? t, selected: /selected/.test(a) }))
        : [attr("value"), attr("min"), attr("max")].map(value => ({ value }));
      c.dataset.k = m[1] || m[3]; c.value = (c.options.find(o => o.selected) || c.options[0]).value;
      return c;
    });
    card.querySelectorAll = q => q === "[data-k]" ? card.controls : [];
    cards.push(card);
    return card;
  } };
  const init = () => { const c = { options: [], resized: 0, setOption(o) { c.options.push(o); }, resize() { c.resized++; } }; charts.push(c); return c; };
  const env = load(["website/results.js", "website/study.js", "website/model.js", "website/shared.js", "website/study-page.js"],
    { document, echarts: { init }, IntersectionObserver: class { observe() {} } });
  env.get("studyPage")();
  return { ...env, cards, charts };
}
function checkOption(o, where) {
  assert.ok(o.series.length > 0, `${where}: no series`);
  const numbers = v => typeof v === "number" ? assert.ok(Number.isFinite(v), `${where}: ${v} in the data`) : Array.isArray(v) ? v.forEach(numbers) : v?.value !== undefined && numbers(v.value);
  for (const s of o.series) numbers(s.data ?? []);
}

test("every card draws a chart with clean numbers and a sentence under it", () => {
  const { cards, charts, page } = setup();
  assert.equal(charts.length, page("study").innerHTML.match(/<article class="card"/g).length);
  charts.forEach((c, i) => {
    assert.equal(c.options.length, 1);
    checkOption(c.options[0], cards[i].id);
    const text = cards[i].querySelector(".live").textContent;
    assert.ok(text && !/NaN|undefined|null/.test(text), `${cards[i].id}: ${text}`);
  });
});

test("every choice in every control draws clean numbers", () => {
  const { cards, charts } = setup();
  let tried = 0;
  cards.forEach((card, i) => card.controls.forEach(control => control.options.forEach(({ value }) => {
    control.value = value;
    card.querySelector(".ctl").listeners.input.forEach(f => f());
    const where = `${card.id}, ${control.dataset.k} = ${value}`, text = card.querySelector(".live").textContent;
    checkOption(charts[i].options.at(-1), where);
    assert.ok(!/NaN|undefined|null/.test(text), `${where}: ${text}`);
    tried++;
  })));
  assert.ok(tried > 20, `only ${tried} choices were found`);
});

test("headline KPI uses the Brand trust effect from STUDY", () => {
  const { page, get } = setup();
  const S = get("STUDY");
  const e = S.effects.find(x => x.name === "Brand trust");
  const expected = (e.diff > 0 ? "+" : e.diff < 0 ? "\u2212" : "") + Math.abs(e.diff).toFixed(2);
  assert.ok(page("study").innerHTML.includes(`<b>${expected}</b>`), `headline should contain ${expected}`);
});

test("second call resizes existing charts without building again", () => {
  const { get, charts } = setup(), before = charts.length;
  get("studyPage")();
  assert.equal(charts.length, before);
  assert.ok(charts.every(c => c.resized === 1));
});

test("study page innerHTML includes all section ids", () => {
  const { page } = setup();
  for (const id of ["people", "effect", "finding", "links", "ml", "decide"]) {
    assert.ok(page("study").innerHTML.includes(`id="s-${id}"`), `missing section s-${id}`);
  }
});

