// Stands in for the local AI, so tests never reach the real one. Call it before anything that asks the AI.
import http from "node:http";
import { EventEmitter } from "node:events";

// `replies` are used in order, one per AI call. An object is sent as JSON text, a string as is, and
// { hub: {...}, status } replaces the hub's whole answer. Returns the list of requests it received.
export function fakeHub(t, replies = []) {
  const asked = [], queue = [...replies];
  t.mock.method(http, "request", (opts, onResponse) => {
    const req = new EventEmitter();
    req.setTimeout = () => req; req.destroy = e => { if (e) req.emit("error", e); return req; };
    req.end = body => {
      let status = 200, answer = { state: "idle" };
      if (opts.path === "/api/ask") {
        asked.push(JSON.parse(body));
        if (!queue.length) throw new Error("the test gave no reply for this AI call");
        const r = queue.shift();
        if (r?.hub) { answer = r.hub; status = r.status ?? 200; }
        else answer = { state: "done", output: typeof r === "string" ? r : JSON.stringify(r) };
      }
      setImmediate(() => {
        const res = new EventEmitter(); res.statusCode = status; res.setEncoding = () => {};
        onResponse(res); res.emit("data", JSON.stringify(answer)); res.emit("end");
      });
      return req;
    };
    return req;
  });
  return asked;
}
