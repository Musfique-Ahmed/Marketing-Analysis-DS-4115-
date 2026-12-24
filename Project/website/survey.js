// TRUSTLAB survey: short label against explained label. Connection is measured before the ad.
const live = SURVEY.endpoint.startsWith("https://script.google.com/") && SURVEY.contact.trim() !== "";
el("preview").hidden = live;
const DONE = "trustlab-survey-done";
const COLUMNS = ["id", "version", "started", "arm", "psi1", "psi2", "psi3", "psi4", "psi5", "adSeconds", "clear1", "clear2", "bt1", "bt2", "bt3", "bt4", "pi1", "pi2", "pi3", "pi4", "attention", "age", "gender", "familiar", "social", "bought", "totalSeconds"];
const draw = new Uint32Array(3); crypto.getRandomValues(draw);
const t0 = Date.now(), data = {
  id: draw[0].toString(36) + draw[1].toString(36), version: 1, started: new Date().toISOString().slice(0, 10), arm: draw[2] % 2 ? "explained" : "short"
};
let page = 0, adStart = 0;
const pick = (n, text, opts) => `<div class="field"><label for="${n}">${text}</label><select id="${n}" name="${n}"><option value="">Choose one</option>${opts.map(o => `<option>${o}</option>`).join("")}</select></div>`;
const rate = o => ({ names: Object.keys(o), scales: Object.entries(o).map(([n, t]) => question(n, t)).join("") });

const pages = [
  { button: "I am 18 or older and I agree", html: () => `<h2>What do you think of an AI influencer?</h2>
    <p>We are students at United International University. This survey is for our DS 4115 Marketing Analytics project. It takes about 4 minutes.</p>
    <ul><li>You will see posts by MIRA, an AI-generated influencer, and an ad for a made-up brand.</li><li>Taking part is your choice. You can close the page at any time, and nothing is sent until the end.</li>
    <li>We do not ask for your name, email or student ID. After you send your answers, we cannot find and delete them, because they carry no name.</li><li>We will report group results only.</li></ul>
    <p>Questions? ${live ? `<span id="contact"></span>` : "<b>Contact details go here.</b>"}</p>` },
  { html: () => `<h2>Meet MIRA</h2><p>Read her profile and posts. Then choose how much you agree with each sentence.</p>${PROFILE}`, ...rate({
    psi1: "MIRA’s content makes me feel comfortable, almost as if I were with a friend.", psi2: "I would enjoy having a friendly conversation with MIRA.", psi3: "I feel that I understand MIRA’s personality quite well.",
    psi4: "MIRA seems to understand the kinds of things that people like me want to know.", psi5: "When MIRA expresses an emotion or opinion, I can usually understand what is behind it." }) },
  { ad: true, html: () => `<h2>Look at this ad</h2><p>Take a moment to read the whole post, including its label.</p>${post(data.arm)}` },
  { html: () => "<h2>About the label</h2>", ...rate({ clear1: "The ad made it clear that MIRA is AI-generated.", clear2: "The ad told me who checks what MIRA says." }) },
  { html: () => "<h2>About NOVA</h2>", ...rate({ bt1: "I trust NOVA.", bt2: "I can rely on NOVA.", bt3: "NOVA seems to be an honest brand.", bt4: "I feel safe relying on NOVA." }) },
  { html: () => "<h2>About the sneakers</h2>", ...rate({ pi1: "I would consider buying the NOVA product shown in the post.", pi2: "I intend to buy a product like the one MIRA recommended from NOVA.", attention: "To show you are reading, please choose 6 here.", pi3: "I am interested in purchasing the advertised NOVA product.", pi4: "It is likely that I would buy the advertised NOVA product in the future." }) },
  { button: "Send my answers", selects: ["age", "gender", "familiar", "social", "bought"], html: () => `<h2>A little about you</h2>
    ${pick("age", "Age", ["18-24", "25-34", "35-44", "45+", "Prefer not to say"])}${pick("gender", "Gender", ["Woman", "Man", "Another answer", "Prefer not to say"])}
    ${pick("familiar", "Before today, how much did you know about AI influencers?", ["Nothing", "A little", "Some", "A lot"])}${pick("social", "Social media use on a normal day", ["Under 1 hour", "1-2 hours", "2-4 hours", "Over 4 hours"])}
    ${pick("bought", "Bought something an influencer recommended in the last 6 months?", ["Yes", "No", "Not sure"])}` }
];

function render() {
  const p = pages[page]; el("bar").value = page;
  el("f").innerHTML = `${p.html()}${p.scales || ""}<p class="err" role="alert"></p><button class="btn">${p.button || "Next"}</button>`;
  if (el("contact")) el("contact").textContent = "Contact " + SURVEY.contact;
  if (p.ad) adStart = Date.now();
  scrollTo(0, 0); const h = el("f").querySelector("h2"); h.tabIndex = -1; if (page) h.focus({ preventScroll: true });
}
const error = t => { el("f").querySelector(".err").textContent = t; };

el("f").onsubmit = async ev => {
  ev.preventDefault(); const p = pages[page];
  if (p.names) { const a = answers(ev.target, p.names); if (!a) return error("Please answer every question on this page."); Object.assign(data, a); }
  if (p.selects) for (const n of p.selects) { if (!el(n).value) { el(n).focus(); return error("Please choose an answer for every question."); } data[n] = el(n).value; }
  if (p.ad) data.adSeconds = Math.round((Date.now() - adStart) / 1000);
  if (page < pages.length - 1) { page++; return render(); }
  data.totalSeconds = Math.round((Date.now() - t0) / 1000);
  if (live && !await send()) return;
  finish();
};
async function send() {
  const b = el("f").querySelector("button"); if (b.disabled) return false;
  b.disabled = true; b.textContent = "Sending"; error("");
  try {
    const r = await fetch(SURVEY.endpoint, { method: "POST", body: JSON.stringify(data) });
    if (!(await r.json()).ok) throw 0;
    localStorage.setItem(DONE, "1"); return true;
  } catch { b.disabled = false; b.textContent = "Send my answers"; error("Your answers were not sent. Check your internet, then press the button again."); return false; }
}
function finish() {
  el("bar").value = 7;
  el("f").innerHTML = `<h2>${live ? "Thank you. Your answers were sent." : "End of the preview"}</h2>
    <p>MIRA and NOVA are not real. Half of the people see a short label and half see a longer one that says who checks MIRA’s posts. We want to know which label earns more trust.</p>
    <p>Please do not tell friends about the two labels until they finish the survey.</p>${live ? "" : `<details open><summary>What would be saved</summary><table>${COLUMNS.map(c => `<tr><td>${c}</td><td>${data[c]}</td></tr>`).join("")}</table></details>`}`;
  scrollTo(0, 0);
}
if (live && localStorage.getItem(DONE)) { el("bar").value = 7; el("f").innerHTML = "<h2>You have already taken this survey</h2><p>Thank you. We need one set of answers from each person.</p>"; }
else render();
