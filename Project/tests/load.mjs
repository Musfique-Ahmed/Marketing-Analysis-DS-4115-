// Runs the website's plain scripts in a sandbox with a fake page, so tests need no browser and no packages.
import { readFileSync } from "node:fs";
import vm from "node:vm";

export function fakeElement(id = "") {
  const kids = {}, listeners = {}, classes = new Set();
  return {
    id, value: "", innerHTML: "", textContent: "", hidden: false, disabled: false, checked: false, style: {}, dataset: {}, files: [], listeners,
    classList: { add: (...c) => c.forEach(x => classes.add(x)), remove: (...c) => c.forEach(x => classes.delete(x)), contains: c => classes.has(c),
      toggle: (c, on = !classes.has(c)) => { on ? classes.add(c) : classes.delete(c); return on; } },
    addEventListener(type, fn) { (listeners[type] ||= []).push(fn); }, removeEventListener() {},
    querySelector(s) { return kids[s] ||= fakeElement(s); }, querySelectorAll() { return []; }, closest() { return null; },
    setAttribute(k, v) { this[k] = String(v); }, getAttribute(k) { return this[k] ?? null; }, removeAttribute(k) { delete this[k]; },
    append() {}, appendChild(c) { return c; }, remove() {}, focus() { this.focused = true; }, click() {}, scrollIntoView() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 400 }), getContext: () => ({ measureText: t => ({ width: t.length * 10 }) })
  };
}

// load(["website/shared.js"], { fetch }) returns { get, page, context }.
// get("post") reads any top-level name or expression, including const and let. page("id") is the fake element with that id.
export function load(files, globals = {}) {
  const els = {}, page = id => els[id] ||= fakeElement(id), store = new Map();
  const context = vm.createContext({
    console, URL, URLSearchParams, TextEncoder, TextDecoder, TextDecoderStream, Blob, FormData, AbortController, structuredClone, setTimeout, clearTimeout,
    crypto: globalThis.crypto, innerWidth: 1000, scrollTo() {}, addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }),
    location: { protocol: "http:", hostname: "localhost", href: "http://localhost/", origin: "http://localhost", hash: "", search: "" }, navigator: { userAgent: "test" },
    localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) },
    fetch: async () => { throw new Error("no network in tests"); },
    document: { getElementById: page, createElement: t => fakeElement(t), querySelector: s => page(s), querySelectorAll: () => [], addEventListener() {}, body: page("body"), documentElement: page("html") },
    ...globals
  });
  context.window = context; context.self = context;
  for (const f of files) vm.runInContext(readFileSync(new URL("../" + f, import.meta.url), "utf8"), context, { filename: f });
  return { get: x => vm.runInContext(`(${x})`, context), page, context };
}

// Copies a sandbox value so assert.deepEqual can compare it with a normal one.
export const plain = v => JSON.parse(JSON.stringify(v));
