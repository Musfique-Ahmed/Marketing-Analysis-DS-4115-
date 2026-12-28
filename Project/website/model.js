// Our model from the 600-person study. Used by the website and by the AI server, so both give the same numbers.
// Expected change in trust caused by the label at connection score x.
// `asked` adds the extra uncertainty from surveying only some followers.
function effect(x, asked = Infinity) {
  const R = RESULTS, e = R.b + R.bx * x;
  const se = Math.sqrt(R.v + 2 * x * R.c + x * x * R.vx + (R.bx * R.sd) ** 2 / asked);
  return { e, se, lo: e - 1.96 * se, hi: e + 1.96 * se };
}
const state = f => f.lo > 0 ? "up" : f.hi < 0 ? "down" : "unclear";
