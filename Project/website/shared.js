// Parts used by both the website and the survey.
const LABELS = {
  none: "",
  short: "AI-generated influencer",
  explained: "MIRA is AI-generated. The NOVA team checks everything she says."
};
const el = id => document.getElementById(id);

function post(kind) {
  const text = LABELS[kind];
  return `<article class="post">
    <header><div class="face"></div><div><b>MIRA</b><span>Paid partnership with NOVA</span></div></header>
    <div class="pic"><img src="mira.svg" alt="Illustration of MIRA holding up a NOVA sneaker">
    ${text ? `<div class="tag ${kind === "explained" ? "long" : ""}">${text}</div>` : ""}</div>
    <p class="cap">My new NOVA sneakers. Light, bright and ready for a full day out.</p></article>`;
}

function question(name, text) {
  return `<fieldset class="q"><legend>${text}</legend><div class="scale">${[1, 2, 3, 4, 5, 6, 7].map(n =>
    `<label><input type="radio" name="${name}" value="${n}" aria-label="${n}${n === 1 ? ", strongly disagree" : n === 7 ? ", strongly agree" : ""}"><span>${n}</span></label>`).join("")}</div>
    <div class="ends"><span>Strongly disagree</span><span>Strongly agree</span></div></fieldset>`;
}

const PROFILE = `<article class="post"><header><div class="face"></div><div><b>MIRA</b><span>AI-generated influencer</span></div></header>
  <ul class="bio"><li>Good morning! Today I am planning a long walk by the lake and a new playlist.</li>
  <li>Rainy days are my favourite. Tea, a window seat and a good story.</li>
  <li>Tell me one small thing that made you smile this week.</li></ul></article>`;

// Reads named 1 to 7 answers from a form. Returns null if any is missing.
function answers(form, names) {
  const out = {};
  for (const n of names) {
    const v = new FormData(form).get(n);
    if (!v) { form.querySelector(`[name="${n}"]`).focus(); return null; }
    out[n] = Number(v);
  }
  return out;
}
