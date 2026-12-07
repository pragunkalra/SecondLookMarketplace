/* Second Look Marketplace demo: pages and wiring. Checks come from checker.js + engine.js; listings from data.js. */
{
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ic = k => `<span class="i">${ICONS[k] || ""}</span>`;
const money = n => n ? "$" + Number(n).toLocaleString("en-US") : "Free";
const num = v => { const n = parseFloat(String(v ?? "").replace(/[^0-9.]/g, "")); return isFinite(n) && n > 0 ? n : 0; };
const CATNAME = Object.fromEntries(CATS.map(c => [c[0], c[1]]));
// A stand-in photo per category (img/photos/cat-<category>.jpg): used when a listing has no photo or a photo file is missing
const CATPHOTO = c => `img/photos/cat-${CATS.some(([k]) => k === c) ? c : "home"}.jpg`;
const fmtDate = d => { const [y, m, dd] = String(d).split("-").map(Number); return new Date(y, (m || 1) - 1, dd || 1).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }); };
const timeStr = t => new Date(t).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

/* ---------- state, kept in this browser only ---------- */
const KEY = "secondlook.marketplace.v1";
const saved = (() => { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch { return {}; } })();
const S = {
  ix: null, pct: 0, loadErr: false, newest: "", count: 0,
  user: Array.isArray(saved.user) ? saved.user : [],     // listings created here
  status: saved.status && typeof saved.status === "object" ? saved.status : {}, // id → removed | restored | info | appeal | held
  reports: saved.reports && typeof saved.reports === "object" ? saved.reports : {},
  audit: Array.isArray(saved.audit) ? saved.audit : [],
  ocr: {}, pix: {}, sample: null, view: "", draft: null, check: null,
};
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify({ user: S.user, status: S.status, reports: S.reports, audit: S.audit.slice(0, 300) })); } catch { /* storage full or blocked */ } };
const all = () => [...S.user, ...LISTINGS];
const byId = id => all().find(l => l.id === id);
const hasLabel = L => (L.photos || []).some(p => p.img && p.label);

/* ---------- running the check ---------- */
function an(L, source = "opened") {
  const userOcr = L.ocr || "", rd = S.ocr[L.id];
  const base = { source, photos: (L.photos || []).length, loading: !S.ix && !S.loadErr, loadErr: S.loadErr };
  let a = Checker.analyze(L, S.ix, { ...base, ocr: [userOcr, rd?.text].filter(Boolean).join("\n"), reader: rd || { state: userOcr ? "done" : "none", from: "your photos" } });
  if (!rd && !userOcr && a.needsReader) a = Checker.analyze(L, S.ix, { ...base, reader: { state: hasLabel(L) ? "busy" : "idle", from: "the label photo", pct: 0 } });
  return a;
}
function logDecision(L, a, by = "Second Look", note = "") {
  const k = [L.id, a.badge.label, a.policy.action, by, note].join("|");
  if (S.audit.some(e => e.k === k)) return;
  S.audit.unshift({ k, t: Date.now(), id: L.id, title: L.title, badge: a.badge.label, tone: a.badge.tone, recall: a.recall.word, fake: a.fake, scam: a.scam, action: a.policy.label, by, note });
  persist();
}

/* ---------- small pieces ---------- */
// A listing photo that fails to load swaps to its category's stand-in photo; if that fails too, the grey tile shows
document.addEventListener("error", e => { const t = e.target; if (!t?.classList?.contains("real")) return; if (t.dataset.fb && !t.dataset.tried) { t.dataset.tried = "1"; t.src = t.dataset.fb; } else t.remove(); }, true);
for (const L of LISTINGS) L.photos.forEach(p => { if (/^img\/photos\//.test(p.img || "")) p.fb = CATPHOTO(L.cat); });
function art(p) {
  if (!p) return "";
  const src = p.img || p.data || "";
  if (/^img\/photos\/[\w-]+\.jpg$/.test(src)) // a real listing photo
    return `<img class="real" src="${src}"${p.fb && p.fb !== src ? ` data-fb="${p.fb}"` : ""} alt="Listing photo" loading="lazy">`;
  return /^(img\/[\w.-]+|data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+)$/.test(src) ? `<img src="${esc(src)}" alt="${p.label ? "Photo of the product label" : "Listing photo"}" loading="lazy">` : "";
}
const firstPhoto = L => (L.photos && L.photos[0]) || { img: CATPHOTO(L.cat) };
const badge = a => `<span class="badge ${a.badge.tone}">${ic("shield")}${esc(a.badge.label)}</span>`;
const riskWord = v => v >= 50 ? "High" : v >= 20 ? "Some concern" : "Low";
const bar = v => `<span class="bar"><i class="${v >= 50 ? "hi" : v >= 20 ? "mid" : ""}" style="width:${Math.max(4, Math.min(100, v))}%"></i></span>`;
const initials = n => String(n || "?").split(/\s+/).map(w => w[0]).join("").slice(0, 2).toUpperCase();

let toastT = 0;
function toast(msg, icon = "info") {
  const t = $("#toast"); t.innerHTML = `${ic(icon)}<span>${esc(msg)}</span>`; t.classList.add("on");
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 3600);
}
function modal(title, body, buttons = []) {
  const m = $("#modal"), d = $("#dlg");
  d.innerHTML = `<div class="dlh"><h2 id="dlgT">${esc(title)}</h2><button class="circ" data-close aria-label="Close">${ic("x")}</button></div><div class="dlb">${body}</div>${buttons.length ? `<div class="dlf">${buttons.map((b, i) => `<button class="btn ${b.cls || ""}" data-b="${i}">${esc(b.label)}</button>`).join("")}</div>` : ""}`;
  m.hidden = false;
  const close = () => { m.hidden = true; d.innerHTML = ""; };
  d.onclick = e => { const c = e.target.closest("[data-close]"); if (c) return close(); const b = e.target.closest("[data-b]"); if (b) { const r = buttons[+b.dataset.b].on?.(d); if (r !== false) close(); } };
  m.onclick = e => { if (e.target === m) close(); };
  setTimeout(() => (d.querySelector("textarea,input,[data-b]") || d.querySelector("[data-close]"))?.focus(), 20);
  return close;
}
document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("#modal").hidden) { $("#modal").hidden = true; } });

/* ---------- top bar and sidebar ---------- */
$("#logo").innerHTML = ic("shield");
$("#tsIcon").innerHTML = ICONS.search;
$("#tabs").innerHTML = [["home", "Home"], ["video", "Video"], ["store", "Marketplace"], ["groups", "Groups"], ["game", "Gaming"]]
  .map(([k, n]) => `<button data-tab="${k}" class="${k === "store" ? "on" : ""}" aria-label="${n}">${ic(k)}</button>`).join("");
$("#tr").innerHTML = `<button class="circ opt" data-soon="Menu" aria-label="Menu">${ic("grid")}</button><button class="circ opt" data-soon="Messages" aria-label="Messages">${ic("chat")}</button><button class="circ" data-soon="Notifications" aria-label="Notifications">${ic("bell")}</button><button class="me" data-soon="Account">Group 8</button>`;
document.addEventListener("click", e => {
  const s = e.target.closest("[data-soon]"); if (s) { e.preventDefault(); toast(`${s.dataset.soon} isn't part of this demo. Marketplace and Second Look are.`); return; }
  const t = e.target.closest("[data-tab]"); if (t) { if (t.dataset.tab === "store") location.hash = "#/"; else toast("Only Marketplace is part of this demo."); }
});
$("#tsearch").addEventListener("keydown", e => { if (e.key === "Enter") { const q = e.target.value.trim(); location.hash = q ? "#/search/" + encodeURIComponent(q) : "#/"; } });

function side() {
  const pend = queue().filter(x => !x.resolved).length;
  const nav = (href, icon, label, on, extra = "") => `<a class="nav ${on ? "on" : ""}" href="${href}"><span class="ic">${ic(icon)}</span>${label}${extra}</a>`;
  const soon = (icon, label) => `<button class="nav" data-soon="${label}"><span class="ic">${ic(icon)}</span>${label}</button>`;
  const v = S.view;
  const cat = v === "c" ? S.arg : "";
  $("#side").innerHTML = `
  <div class="mchips">
    <a class="chip" href="#/sell">${ic("plus")} Sell</a>
    <a class="chip ${v === "browse" || v === "search" ? "on" : ""}" href="#/">${ic("store")} Browse all</a>
    <a class="chip ${v === "check" ? "on" : ""}" href="#/check">${ic("shield")} Check a listing</a>
    <a class="chip ${v === "review" ? "on" : ""}" href="#/review">${ic("queue")} Review queue${pend ? ` (${pend})` : ""}</a>
    <a class="chip ${v === "audit" ? "on" : ""}" href="#/audit">${ic("log")} Audit log</a>
    <a class="chip ${v === "how" ? "on" : ""}" href="#/how">${ic("help")} How it works</a>
    ${CATS.map(c => `<a class="chip ${cat === c[0] ? "on" : ""}" href="#/c/${c[0]}">${ic(c[2])} ${esc(c[1])}</a>`).join("")}
  </div>
  <div class="sfull">
    <div class="sh"><h1>Marketplace</h1><button class="circ" data-soon="Marketplace settings" aria-label="Settings">${ic("gear")}</button></div>
    <label class="tsearch sside"><span class="i">${ICONS.search}</span><span class="vh">Search Marketplace</span><input id="sideSearch" type="search" placeholder="Search Marketplace" autocomplete="off"></label>
    ${nav("#/", "store", "Browse all", v === "browse" || v === "search")}
    ${soon("bell", "Notifications")}${soon("inbox", "Inbox")}${soon("bag", "Buying")}
    ${nav("#/sell", "tag", "Selling", false)}
    <a class="create" href="#/sell">${ic("plus")} Create new listing</a>
    <div class="hr"></div>
    <h2>${ic("shield")} Second Look</h2>
    ${nav("#/check", "shield", "Check any listing", v === "check")}
    ${nav("#/review", "queue", "Review queue", v === "review", pend ? `<span class="cnt">${pend}</span>` : "")}
    ${nav("#/audit", "log", "Audit log", v === "audit")}
    ${nav("#/how", "help", "How it works", v === "how")}
    <div class="hr"></div>
    <h2>Location</h2><a class="locl" href="#/" data-soon="Location">Seattle, Washington · Within 40 mi</a>
    <div class="hr"></div>
    <h2>Categories</h2>
    ${CATS.map(c => nav(`#/c/${c[0]}`, c[2], esc(c[1]), cat === c[0])).join("")}
    <div class="hr"></div>
    <p class="data" id="dataLine">${dataLine()}</p>
    <p class="data">Student concept for a class project. Not Facebook, and not affiliated with or endorsed by Meta, CPSC or NHTSA. Listings, people and photos are made up.</p>
  </div>`;
  const ss = $("#sideSearch"); if (ss) ss.addEventListener("keydown", e => { if (e.key === "Enter") { const q = e.target.value.trim(); location.hash = q ? "#/search/" + encodeURIComponent(q) : "#/"; } });
}
const dataLine = () => S.ix ? `Second Look recall data: ${S.count.toLocaleString("en-US")} CPSC recalls and warnings, through ${fmtDate(S.newest)}.`
  : S.loadErr ? "Recall data didn't load. Scam, fake and banned-product rules still run." : `Loading Second Look recall data… ${S.pct}%`;

/* ---------- browse ---------- */
function browse(cat, q) {
  let list = all().filter(L => !["removed", "held", "appeal"].includes(S.status[L.id]));
  if (cat) list = list.filter(L => L.cat === cat);
  if (q) { const ws = q.toLowerCase().split(/\s+/).filter(Boolean); list = list.filter(L => ws.every(w => (L.title + " " + L.desc + " " + (CATNAME[L.cat] || "")).toLowerCase().includes(w))); }
  const rows = list.map(L => [L, an(L)]);
  const avoid = rows.filter(([, a]) => a.badge.tone === "stop").length, check = rows.filter(([, a]) => ["warn", "info"].includes(a.badge.tone)).length, ok = rows.filter(([, a]) => a.badge.tone === "ok").length;
  const head = q ? `Results for “${esc(q)}”` : cat ? esc(CATNAME[cat] || "Category") : "Today's picks";
  return `
  <div class="slbar"><span class="logo">${ic("shield")}</span><div class="grow"><b>Second Look checked ${rows.length} listing${rows.length === 1 ? "" : "s"} near you</b><span class="sub">${avoid} to avoid · ${check} to check before paying · ${ok} with no red flags${S.ix ? "" : " · recall data still loading"}</span></div><a class="btn tint" href="#/how">How it works</a></div>
  <div class="hdr"><h2>${head}</h2><a href="#/" data-soon="Location">${ic("pin")} Seattle · 40 mi</a></div>
  ${rows.length ? `<div class="grid">${rows.map(([L, a]) => `<a class="tile" href="#/item/${esc(L.id)}"><div class="ph">${art(firstPhoto(L))}${badge(a)}</div><div class="pr">${money(L.price)}</div><div class="tt">${esc(L.title)}</div><div class="lo">${esc(L.loc)}</div></a>`).join("")}</div>`
    : `<p class="empty">No listings match. <a class="sub" href="#/" style="text-decoration:underline">Browse all</a></p>`}
  <p class="fine">Made-up listings for a class demo; product photos are stock photos (Pexels) standing in for the items. Badges come from Second Look's real rule checks and recall search, run in your browser.</p>`;
}

/* ---------- the Second Look card ---------- */
function pathBlock(a, mode) {
  const p = a.pathway; if (!p) return "";
  const sure = p.level === "likely", ext = ic("ext");
  const what = p.how || (p.kind ? "the " + p.kind.toLowerCase() : "the recall remedy");
  const title = mode === "posted" ? `Instead of selling it, get ${what} from ${p.firm}` : sure ? "Already own one? The recall pathway" : "If yours turns out to be covered: the recall pathway";
  return `<details class="path"${sure ? " open" : ""}><summary>${ic("info")} ${esc(title)}</summary>
    <ol>
      <li><b>Stop using it.</b> ${p.text ? esc(p.text) : "Follow the steps in the CPSC notice."}</li>
      <li><b>Get ${esc(what)} from ${esc(p.firm)}.</b> ${p.url ? `<a href="${esc(p.url)}" target="_blank" rel="noopener">Go to ${esc(p.firm)}'s recall page ${ext}</a>${p.where ? `, then ${esc(p.where)}` : ""}` : `<a href="${esc(p.notice)}" target="_blank" rel="noopener">The company's contact is in the CPSC notice ${ext}</a>`}${p.phone ? `. Or call ${esc(p.phone)}.` : ""}</li>
      <li><b>No answer from the company?</b> <a href="${esc(p.complaint)}" target="_blank" rel="noopener">File a recall complaint with CPSC ${ext}</a></li>
      <li><b>Someone hurt, or a close call?</b> <a href="https://www.saferproducts.gov/" target="_blank" rel="noopener">Report it at SaferProducts.gov ${ext}</a></li>
    </ol>
    ${p.kind ? `<p class="small">Remedy in the CPSC notice: ${esc(p.kind)}${p.verified ? ". Company page checked against the notice's consumer contact." : "."}</p>` : ""}
  </details>`;
}
function slCard(L, a, mode) {
  const rd = S.ocr[L.id];
  const head = { opened: "Checked when you opened this listing", posted: "Checking as you write", pasted: "Instant check" }[mode] || "";
  const reading = rd?.state === "busy" || (a.trace[2].items[2] || "").includes("reading");
  const readerLine = reading ? `<div class="reader"><span class="dot"></span><span>${esc(rd?.pct != null && rd?.state === "busy" ? `Photo reader: ${rd.stage || "reading"} ${rd.from || "the label photo"}… ${rd.pct}%` : "Photo reader: getting ready to read the label photo…")}</span></div>`
    : a.ocr && mode === "opened" ? `<div class="reader">${ic("camera")}<span>Read the label in ${esc(rd?.from || "the photos")}. The recall search ran again with it.</span></div>` : "";
  return `<section class="slc ${a.verdict.tone}" aria-label="Second Look check">
    <div class="slh"><span class="logo">${ic("shield")}</span><b>Second Look</b><span class="grow"></span><span class="sub">${esc(head)}</span></div>
    <div class="vbox ${a.verdict.tone}"><div class="vrow"><span class="stamp">${esc(a.verdict.stamp)}</span><span class="pill">${esc(a.badge.label)}</span></div><p>${esc(a.verdict.line)}</p></div>
    ${readerLine}
    <dl class="rows"><dt>Recall</dt><dd>${esc(a.recall.word)}</dd><dt>Fake risk</dt><dd>${riskWord(a.fake)} ${bar(a.fake)}</dd><dt>Scam risk</dt><dd>${riskWord(a.scam)} ${bar(a.scam)}</dd></dl>
    ${pathBlock(a, mode)}
    <div class="slf">${a.recall.url ? `<a href="${esc(a.recall.url)}" target="_blank" rel="noopener">${/nhtsa/.test(a.recall.url) ? "Open NHTSA's VIN lookup" : "View the CPSC notice"} ${ic("ext")}</a>` : ""}<span class="grow"></span>${mode === "opened" ? `<button class="lnk" data-act="report">${ic("flag")} Report listing</button>` : ""}</div>
    <details class="ev"${S.openEv ? " open" : ""}><summary>Why? See the evidence and the agent's steps</summary>${evidence(L, a, mode)}</details>
    <p class="pol">${ic("gavel")} Decision policy: ${esc(a.policy.label)}</p>
  </section>`;
}
function evidence(L, a, mode) {
  const out = [];
  const cards = [...a.specials.map(s => `<div class="rc ${s.kind === "banned" ? "stop" : "info"}"><div class="tags"><span class="tag">${s.kind === "banned" ? "Banned" : s.kind === "vehicle" ? "NHTSA" : "Worth checking"}</span></div><b>${esc(s.title)}</b><p>${esc(s.body)}</p>${s.vin ? `<p>VIN: <code>${esc(s.vin)}</code></p>` : ""}${s.url ? `<p><a class="sub" style="text-decoration:underline" href="${esc(s.url)}" target="_blank" rel="noopener">Source</a></p>` : ""}</div>`),
    ...a.hits.slice(0, 3).map(h => { const r = h.r, lv = { likely: ["Strong match", "stop"], possible: ["Possible match", "warn"], similar: ["Same kind of product", "info"] }[h.level] || ["Match", "warn"];
      return `<div class="rc ${lv[1]}"><div class="tags"><span class="tag">${lv[0]}</span><span class="tag info">${r.x ? "CPSC warning" : "Recalled"} ${esc(fmtDate(r.d))}</span><span class="tag info">${r.a ? "Every unit" : "Certain models"}</span></div><b>${esc(r.t)}</b>${r.h ? `<p>${esc(r.h)}</p>` : ""}${r.w ? `<p><strong>How to tell:</strong> ${esc(r.w)}</p>` : ""}<p><a class="sub" style="text-decoration:underline" href="${esc(Checker.cpscUrl(r.u))}" target="_blank" rel="noopener">Read the CPSC notice</a></p></div>`; })];
  out.push(`<h4>Recalls and bans</h4>${cards.length ? cards.join("") : `<p class="small">${S.ix ? "No CPSC recall or warning matched the brand and product named here." : esc(dataLine())}</p>`}`);
  out.push(`<h4>Scam and fake signals</h4>${a.flags.length ? `<ul class="flags">${a.flags.map(f => `<li><b>${esc(f.label)}</b>${f.ev ? `<q>${esc(f.ev)}</q> ` : ""}${esc(f.why)}</li>`).join("")}</ul>` : `<p class="small">No scam or counterfeit wording found.</p>`}`);
  if (mode === "opened") out.push(`<h4>Ask the seller</h4><div class="qs">${a.questions.map(q => `<button data-ask="${esc(q)}">${esc(q)}</button>`).join("")}</div>`);
  out.push(`<h4>What the agent did</h4><ol class="trace">${a.trace.map(s => `<li><b>${esc(s.name)}</b>${s.text ? esc(s.text) : ""}${s.items ? `<ul>${s.items.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}</li>`).join("")}</ol>`);
  if (mode === "opened" && hasLabel(L) && S.ocr[L.id]?.state !== "busy") out.push(`<p><button class="btn tint" data-act="read">${ic("camera")} ${S.ocr[L.id] ? "Read the label photo again" : "Run the photo reader on the label photo"}</button></p>`);
  if (S.sample) out.push(`<p><button class="btn tint" data-act="ai">${ic("ai")} Ask the AI photo reader (Claude) to read the photos</button></p>`);
  return out.join("");
}

/* ---------- item page ---------- */
function itemPage(id) {
  const L = byId(id);
  if (!L) return `<div class="page" style="padding:24px"><h1>Listing not found</h1><p class="lede">It may have been removed. <a href="#/" style="color:var(--blue)">Back to Marketplace</a></p></div>`;
  const a = an(L, "opened"), i = Math.min(S.pix[id] || 0, L.photos.length - 1), st = S.status[id];
  logDecision(L, a);
  if (a.needsReader && hasLabel(L) && !S.ocr[id]) setTimeout(() => readLabels(L), 300);
  const ph = L.photos.length ? L.photos : [firstPhoto(L)];
  return `<div class="item">
    <div class="stage">
      <a class="close" href="#/" aria-label="Back to Marketplace">${ic("x")}</a>
      <div class="photo" id="photo">${art(ph[i])}${ph[i].label ? `<span class="lab">Label photo</span>` : ""}</div>
      ${ph.length > 1 ? `<button class="arrow l" data-ph="-1" aria-label="Previous photo">${ic("left")}</button><button class="arrow r" data-ph="1" aria-label="Next photo">${ic("right")}</button>
      <div class="thumbs">${ph.map((p, k) => `<button class="${k === i ? "on" : ""}" data-pi="${k}" aria-label="Photo ${k + 1}">${art(p)}</button>`).join("")}</div>` : ""}
    </div>
    <div class="infoc" id="infoc">
      <div class="crumbs"><a href="#/">Marketplace</a>›<a href="#/c/${esc(L.cat)}">${esc(CATNAME[L.cat] || "Listings")}</a></div>
      <h1>${esc(L.title)}</h1>
      <div class="price">${money(L.price)}</div>
      <div class="meta">Listed ${esc(L.ago || "just now")} in ${esc(L.loc)}</div>
      ${st === "removed" ? `<div class="removed">A reviewer removed this listing after Second Look flagged it. The seller can appeal.</div>` : st === "held" ? `<div class="removed">Held for review: buyers can't see this listing until a reviewer decides.</div>` : ""}
      <div id="slwrap">${slCard(L, a, "opened")}</div>
      <div class="acts"><button class="btn blue" data-act="msg">${ic("chat")} Message</button><button class="btn sq" data-soon="Save" aria-label="Save">${ic("save")}</button><button class="btn sq" data-soon="Share" aria-label="Share">${ic("share")}</button><button class="btn sq" data-soon="More options" aria-label="More">${ic("more")}</button></div>
      <div class="hrl"></div>
      <h3>Details</h3>
      <div class="kv"><span>Condition</span><b>${esc(L.cond || "Used")}</b></div>
      <p class="desc">${esc(L.desc)}</p>
      <div class="hrl"></div>
      <h3>Seller information</h3>
      <div class="seller"><span class="av">${esc(initials(L.seller?.name))}</span><div><b>${esc(L.seller?.name || "Seller")}</b><div class="meta">Joined in ${esc(L.seller?.joined || "")} · ${L.seller?.ratings ? esc(L.seller.ratings) + " ratings" : "No ratings yet"}</div></div></div>
      <p class="fine">Concept demo: a made-up listing; the photos are stock photos standing in for the item${hasLabel(L) ? ", plus a made-up label" : ""}. Second Look's verdict above is computed live from the listing.</p>
    </div>
  </div>`;
}
function refreshCard(L) {
  if (S.view !== "item" || S.arg !== L.id) return;
  const w = $("#slwrap"); if (!w) return;
  S.openEv = !!w.querySelector("details[open]");
  w.innerHTML = slCard(L, an(L, "opened"), "opened");
}
function showPhoto(L, i) {
  const ph = L.photos; i = (i + ph.length) % ph.length; S.pix[L.id] = i;
  $("#photo").innerHTML = art(ph[i]) + (ph[i].label ? `<span class="lab">Label photo</span>` : "");
  $$(".thumbs button").forEach((b, k) => b.classList.toggle("on", k === i));
}

async function readLabels(L) {
  if (S.ocr[L.id]?.state === "busy") return;
  const labels = L.photos.map((p, i) => [p, i]).filter(([p]) => p.img && p.label);
  if (!labels.length) return;
  S.ocr[L.id] = { state: "busy", text: "", from: `photo ${labels[0][1] + 1}`, pct: 0, stage: "loading" };
  refreshCard(L);
  const texts = [];
  try {
    for (const [p, i] of labels) {
      S.ocr[L.id].from = `photo ${i + 1}`;
      const blob = await (await fetch(p.img)).blob();
      texts.push(await OCR.read(blob, (stage, pct) => { Object.assign(S.ocr[L.id], { stage, pct }); updateReader(L); }));
    }
    S.ocr[L.id] = { state: "done", text: texts.filter(Boolean).join("\n\n"), from: labels.map(([, i]) => `photo ${i + 1}`).join(" and ") };
  } catch (e) {
    S.ocr[L.id] = { state: "done", text: "", from: "the label photo", err: true };
    toast("The photo reader didn't load here, so the check used the listing text only.", "warn");
  }
  const a = an(L, "opened"); logDecision(L, a, "Second Look", "after the photo reader");
  refreshCard(L);
}
function updateReader(L) {
  const el = $("#slwrap .reader span:last-child"), o = S.ocr[L.id];
  if (el && o && S.view === "item" && S.arg === L.id) el.textContent = `Photo reader: ${o.stage === "loading" ? "loading the text reader for" : "reading"} ${o.from}… ${o.pct}%${o.stage === "loading" ? " (one-time 8 MB download)" : ""}`;
}

function messageFlow(L) {
  const a = an(L, "opened"), act = a.policy.action, st = S.status[L.id];
  const composer = () => modal("Message " + (L.seller?.name || "the seller"), `
    <p class="small">About: <b>${esc(L.title)}</b> · ${money(L.price)}</p>
    <textarea class="inp" id="msgTxt">Hi, is this available?</textarea>
    <p class="small" style="margin-top:10px">Second Look suggests asking:</p>
    <div class="qs">${a.questions.filter(q => !/can't legally/.test(q)).map(q => `<button data-q="${esc(q)}">${esc(q)}</button>`).join("")}</div>`,
    [{ label: "Cancel" }, { label: "Send", cls: "blue", on: () => { toast("Demo only: messages aren't sent anywhere.", "chat"); } }]);
  if (st === "removed") return toast("This listing was removed by a reviewer.", "stop");
  if (act === "block" || act === "hold") {
    modal("Second Look paused this listing", `<div class="vbox stop" style="--tone:var(--red);--tint:var(--redTint)"><div class="vrow"><span class="stamp">${esc(a.verdict.stamp)}</span><span class="pill">${esc(a.badge.label)}</span></div><p>${esc(a.verdict.line)}</p></div>
      <p>Policy: <b>${esc(a.policy.label)}</b>. In production, buyers wouldn't see this listing until a reviewer decides. In this demo it stays visible so you can see the verdict.</p>`,
      [{ label: "Report it", cls: "", on: () => reportFlow(L) }, { label: "Back to listing", cls: "blue" }]);
    return;
  }
  if (act === "warn_message") {
    modal("Before you message this seller", `<div class="vbox stop" style="--tone:var(--red);--tint:var(--redTint)"><div class="vrow"><span class="stamp">${esc(a.verdict.stamp)}</span><span class="pill">${esc(a.badge.label)}</span></div><p>${esc(a.verdict.short)}</p></div>
      <ul class="flags">${a.flags.slice(0, 4).map(f => `<li><b>${esc(f.label)}</b>${esc(f.why)}</li>`).join("")}</ul>
      <p class="small" style="margin-top:10px">Meet in person, inspect it, and never pay before you have the item.</p>`,
      [{ label: "Message anyway", on: () => { setTimeout(composer, 30); } }, { label: "Back to safety", cls: "blue" }]);
    logDecision(L, a, "Second Look", "warned before first message");
    return;
  }
  composer();
}
$("#modal").addEventListener("click", e => { const q = e.target.closest("[data-q]"); if (q) { const t = $("#msgTxt"); if (t) t.value = q.dataset.q; } });

function reportFlow(L) {
  setTimeout(() => modal("Report listing", `<p>Why are you reporting <b>${esc(L.title)}</b>?</p>
    ${["Recalled or banned product", "Scam", "Counterfeit", "Something else"].map((r, i) => `<label class="radio"><input type="radio" name="why" value="${esc(r)}"${i ? "" : " checked"}> ${esc(r)}</label>`).join("")}
    <p class="small">Reports go to the trust and safety review queue. A person decides; Second Look's evidence is attached.</p>`,
    [{ label: "Cancel" }, { label: "Submit report", cls: "blue", on: d => {
      const why = d.querySelector("input[name=why]:checked")?.value || "Something else";
      S.reports[L.id] = { why, t: Date.now() }; if (S.status[L.id] === "restored") delete S.status[L.id];
      const a = an(L, "opened"); logDecision(L, a, "Buyer report", why); persist(); side();
      toast("Thanks. It's in the review queue with Second Look's evidence.", "queue");
    } }]), 30);
}

/* ---------- photo reader: Tesseract.js on this device ---------- */
const OCR = (() => {
  let wp = null, chain = Promise.resolve(), onLog = null;
  const words = t => (String(t).match(/[A-Za-z0-9]{2,}/g) || []).length;
  const load = src => new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => no(new Error(src)); document.head.appendChild(s); });
  function worker() {
    if (!wp) {
      wp = (async () => {
        if (!window.Tesseract) await load("ocr/tesseract.min.js");
        const base = new URL("ocr/", location.href).href;
        const w = await Tesseract.createWorker("eng", 1, { workerPath: base + "worker-wrap.js", workerBlobURL: false, corePath: base, langPath: base + "lang", cacheMethod: "none",
          logger: m => onLog?.(m.status === "recognizing text" ? "reading" : "loading", Math.round((m.progress || 0) * 100)) });
        await w.setParameters({ tessedit_pageseg_mode: "3" }); // automatic layout: labels mix big and small lettering
        return w;
      })();
      wp.catch(() => { wp = null; });
    }
    return wp;
  }
  async function canvases(blob) {
    // Two versions of the photo: high contrast helps coloured and faded print, the plain one keeps bold model numbers intact
    const bmp = await createImageBitmap(blob);
    const k = Math.min(2, 2400 / Math.max(bmp.width, bmp.height)); // Tesseract reads best at about this size
    const make = filter => { const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      const g = c.getContext("2d"); g.filter = filter; g.drawImage(bmp, 0, 0, c.width, c.height); return c; }; // default smoothing: "high" loses big bold lettering
    const out = [make("grayscale(1) contrast(1.6)"), make("none")]; bmp.close?.();
    return out;
  }
  // Lines from both readings; a line already contained in another is dropped
  function merge(a, b) {
    const key = l => l.toLowerCase().replace(/[^a-z0-9]/g, "");
    const lines = [...a.split("\n"), ...b.split("\n")].map(l => l.trim()).filter(Boolean), out = [];
    for (const l of lines) { const k = key(l); if (k && !lines.some(o => o !== l && key(o).length > k.length && key(o).includes(k)) && !out.some(o => key(o) === k)) out.push(l); }
    return out.join("\n");
  }
  function clean(data) {
    const out = [];
    for (const b of data.blocks || []) for (const p of b.paragraphs || []) for (const l of p.lines || []) {
      const w = (l.words || []).map(x => ({ t: x.text.replace(/[™®©]/g, ""), c: x.confidence }))
        .filter(x => /[A-Za-z0-9]/.test(x.t) && (x.c >= 45 || (x.c >= 30 && /[A-Za-z]/.test(x.t) && /\d/.test(x.t) && x.t.length >= 4))).map(x => x.t);
      if (words(w.join(" "))) out.push(w.join(" "));
    }
    const t = out.join("\n");
    return words(t) >= 2 ? t : "";
  }
  function read(blob, progress) {
    const job = chain.then(async () => {
      onLog = progress; progress?.("loading", 0);
      const w = await worker();
      const [hi, plain] = await canvases(blob);
      let { data } = await w.recognize(hi, {}, { text: true, blocks: true }), t = clean(data);
      if (words(t) < 3) { // sparse label text: try the "find text anywhere" mode
        await w.setParameters({ tessedit_pageseg_mode: "11" });
        ({ data } = await w.recognize(hi, {}, { text: true, blocks: true }));
        await w.setParameters({ tessedit_pageseg_mode: "3" });
        const t2 = clean(data); if (words(t2) > words(t)) t = t2;
      }
      const t3 = clean((await w.recognize(plain, {}, { text: true, blocks: true })).data);
      return merge(t, t3);
    });
    chain = job.catch(() => {});
    return job.finally(() => { onLog = null; });
  }
  return { read };
})();

/* Optional: an AI photo reader when the page has Claude (inside Claude, or on the Modal build). It only extracts fields; the rules decide. */
async function aiRead(blobs) {
  const res = await S.sample.json('Read these product photos (labels, tags, packaging or a listing screenshot). Extract only text you can actually see. Reply with only JSON: {"brand":string|null,"product":string|null,"model":string|null,"date_code":string|null,"other_text":string|null}', { images: blobs.slice(0, 5), modelTier: "default" });
  return [res?.brand, res?.product, res?.model ? "Model " + res.model : "", res?.date_code ? "Date code " + res.date_code : "", res?.other_text].filter(Boolean).map(String).join("\n");
}

/* ---------- photos picked by a person (seller form and checker) ---------- */
function photoBox(ctx, prefix) {
  // ctx: { photos: [{file, url, text, state}], onChange }
  const box = $(`#${prefix}Drop`), inp = $(`#${prefix}Files`), th = $(`#${prefix}Thumbs`);
  const paint = () => { th.innerHTML = ctx.photos.map((p, i) => `<figure class="${p.state === "busy" ? "reading" : ""}"><img src="${esc(p.url)}" alt="Photo ${i + 1}"><button data-rm="${i}" aria-label="Remove photo ${i + 1}">${ic("x")}</button></figure>`).join(""); };
  const add = async files => {
    for (const f of files) if (/^image\/(jpeg|png|webp|gif)$/.test(f.type) && ctx.photos.length < 5) ctx.photos.push({ file: f, url: URL.createObjectURL(f), text: "", state: "wait" });
    paint(); ctx.onChange();
    for (const p of ctx.photos.filter(p => p.state === "wait")) {
      p.state = "busy"; paint(); ctx.onChange();
      try { p.text = await OCR.read(p.file, (stage, pct) => { ctx.stage = stage; ctx.pct = pct; ctx.onProgress?.(); }); } catch { p.text = ""; ctx.err = true; }
      p.state = "done"; paint(); ctx.onChange();
    }
  };
  ctx.add = add; ctx.paint = paint;
  inp.addEventListener("change", () => { add([...inp.files]); inp.value = ""; });
  box.addEventListener("dragover", e => { e.preventDefault(); box.classList.add("over"); });
  box.addEventListener("dragleave", () => box.classList.remove("over"));
  box.addEventListener("drop", e => { e.preventDefault(); box.classList.remove("over"); add([...e.dataTransfer.files]); });
  th.addEventListener("click", e => { const b = e.target.closest("[data-rm]"); if (!b) return; const p = ctx.photos.splice(+b.dataset.rm, 1)[0]; URL.revokeObjectURL(p.url); paint(); ctx.onChange(); });
  paint();
}
const photoText = ctx => ctx.photos.map(p => p.text).filter(Boolean).join("\n\n");
const reading = ctx => ctx.photos.some(p => p.state === "busy" || p.state === "wait");
async function sampleFile(src) { const b = await (await fetch(src)).blob(); return new File([b], src.split("/").pop(), { type: b.type || "image/jpeg" }); }
const dropHTML = (prefix, hint) => `<div class="drop" id="${prefix}Drop"><label class="btn tint pick">${ic("camera")} Add photos<input id="${prefix}Files" type="file" accept="image/*" multiple hidden></label><p>${hint}</p><div class="pthumbs" id="${prefix}Thumbs"></div></div>`;

/* ---------- create a listing (seller flow) ---------- */
function sellPage() {
  return `<div class="sellw">
    <form class="sellf" id="sellForm" autocomplete="off">
      <div class="crumbs"><a href="#/">Marketplace</a>›<span>Create listing</span></div>
      <h1>Item for sale</h1>
      <p class="small" style="margin:0 0 10px">Second Look checks your listing as you write, before buyers see it.</p>
      <p class="small" style="margin:0 0 6px">Try a sample listing:</p>
      <div class="chips">${Object.entries(SAMPLES).map(([k, s]) => `<button type="button" class="chip" data-fill="${k}">${esc(s.label)}</button>`).join("")}</div>
      ${dropHTML("sell", "Add the item and its label. The photo reader reads model numbers and dates off label photos.")}
      <div class="chips" aria-label="Sample label photos">${LABEL_PHOTOS.map(([src, n]) => `<button type="button" class="chip" data-lbl="${esc(src)}">+ ${esc(n)}</button>`).join("")}</div>
      <label class="fld"><span>Title</span><input class="inp" id="fTitle" maxlength="100" required></label>
      <div class="row2"><label class="fld"><span>Price</span><input class="inp" id="fPrice" inputmode="decimal" placeholder="$"></label>
      <label class="fld"><span>Category</span><select class="inp" id="fCat">${CATS.map(c => `<option value="${c[0]}">${esc(c[1])}</option>`).join("")}</select></label></div>
      <label class="fld"><span>Condition</span><select class="inp" id="fCond">${["New", "Used - like new", "Used - good", "Used - fair"].map(c => `<option>${c}</option>`).join("")}</select></label>
      <label class="fld"><span>Description</span><textarea class="inp" id="fDesc" placeholder="Brand, model, size, how it's been used, pickup details"></textarea></label>
      <label class="fld"><span>Location</span><input class="inp" id="fLoc" value="Seattle, WA"></label>
      <button class="btn blue" id="publish" type="submit" style="width:100%;margin-top:6px">Publish</button>
    </form>
    <div class="sellp">
      <div><div class="card pv" style="padding:0;overflow:hidden" id="preview"></div>
        <div class="card" style="margin-top:16px"><h2>Your listings</h2><ul class="mine" id="mine"></ul></div></div>
      <div id="nudge"></div>
    </div>
  </div>`;
}
function sellWire() {
  const ctx = S.draft = { photos: [], onChange: () => upd(), onProgress: () => upd(true) };
  photoBox(ctx, "sell");
  const f = { title: $("#fTitle"), price: $("#fPrice"), cat: $("#fCat"), cond: $("#fCond"), desc: $("#fDesc"), loc: $("#fLoc") };
  let t = 0, retail = 0;
  const listing = () => ({ id: "draft", title: f.title.value.trim(), price: num(f.price.value), retail, cat: f.cat.value, cond: f.cond.value, desc: f.desc.value.trim(), loc: f.loc.value.trim() || "Seattle, WA",
    seller: { name: "You (Group 8)", joined: 2018, ratings: 12 }, photos: [] });
  function upd(progressOnly) {
    const L = listing(), ocr = photoText(ctx), busy = reading(ctx);
    const a = Checker.analyze(L, S.ix, { source: "posted", ocr, photos: ctx.photos.length, loading: !S.ix && !S.loadErr, loadErr: S.loadErr,
      reader: busy ? { state: "busy", from: "your photo", pct: ctx.pct || 0 } : ctx.photos.length ? { state: "done", from: "your photos" } : { state: "none" } });
    const p0 = ctx.photos[0];
    $("#preview").innerHTML = `<div class="ph">${p0 ? `<img src="${esc(p0.url)}" alt="">` : art({ img: CATPHOTO(L.cat) })}${L.title || ocr ? badge(a) : ""}</div><div class="pvb"><div class="pr">${money(L.price)}</div><div class="tt">${esc(L.title || "Title")}</div><div class="lo">Listed just now in ${esc(L.loc)}</div></div>`;
    if (progressOnly) return;
    $("#nudge").innerHTML = nudge(L, a, busy, ocr);
    const btn = $("#publish"); btn.textContent = ["block", "hold"].includes(a.policy.action) ? "Submit for review" : "Publish"; btn.className = "btn " + (["block", "hold"].includes(a.policy.action) ? "red" : "blue");
    S.draftA = a;
  }
  const soon = () => { clearTimeout(t); t = setTimeout(upd, 180); };
  [f.title, f.price, f.desc, f.loc].forEach(x => x.addEventListener("input", soon));
  [f.cat, f.cond].forEach(x => x.addEventListener("change", soon));
  $("#sellForm").addEventListener("click", async e => {
    const k = e.target.closest("[data-fill]")?.dataset.fill;
    if (k) { $$("[data-fill]", $("#sellForm")).forEach(c => c.setAttribute("aria-pressed", String(c.dataset.fill === k))); const s = SAMPLES[k]; f.title.value = s.title; f.price.value = s.price; f.cat.value = s.cat; f.desc.value = s.desc; retail = s.retail || 0; f.cond.value = /sealed|brand new/i.test(s.title + s.desc) ? "New" : "Used - good"; upd(); }
    const src = e.target.closest("[data-lbl]")?.dataset.lbl;
    if (src) ctx.add([await sampleFile(src)]);
  });
  $("#sellForm").addEventListener("submit", async e => {
    e.preventDefault();
    const L = listing();
    if (!L.title) { f.title.focus(); toast("Add a title first.", "info"); return; }
    if (reading(ctx)) { toast("Reading your photos first…", "camera"); }
    while (reading(ctx)) await new Promise(r => setTimeout(r, 200));
    L.ocr = photoText(ctx);
    L.id = "u" + Date.now().toString(36); L.ago = "just now";
    L.photos = [];
    if (ctx.photos[0]) { try { L.photos.push({ data: await thumbData(ctx.photos[0].file) }); } catch { /* keep the category stand-in photo */ } }
    for (const p of ctx.photos.slice(1)) if (p.text) L.photos.push({ data: await thumbData(p.file).catch(() => ""), label: true });
    L.photos = L.photos.filter(p => p.data);
    if (!L.photos.length) L.photos = [{ img: CATPHOTO(L.cat) }];
    const a = an(L, "posted");
    S.user.unshift(L);
    const held = ["block", "hold"].includes(a.policy.action);
    if (held) S.status[L.id] = "held";
    logDecision(L, a, "Second Look", held ? "held at upload" : "posted");
    persist();
    if (held) { toast("Sent for review. A reviewer decides before anything is removed, and you can appeal.", "queue"); location.hash = "#/review"; }
    else { toast(`Published. Second Look: ${a.badge.label}.`, "ok"); location.hash = "#/item/" + L.id; }
  });
  $("#mine").addEventListener("click", e => { const d = e.target.closest("[data-del]"); if (!d) return; S.user = S.user.filter(l => l.id !== d.dataset.del); delete S.status[d.dataset.del]; persist(); mine(); });
  mine(); upd();
}
function mine() {
  const el = $("#mine"); if (!el) return;
  el.innerHTML = S.user.length ? S.user.map(L => { const a = an(L), st = S.status[L.id];
    const label = st === "held" ? ["Held for review", "stop"] : st === "removed" ? ["Removed", "stop"] : st === "appeal" ? ["Appealed", "warn"] : ["Live", "ok"];
    return `<li><div class="ph">${art(firstPhoto(L))}</div><div class="grow"><a href="#/item/${esc(L.id)}"><b>${esc(L.title)}</b></a><div class="small">${money(L.price)} · Second Look: ${esc(a.badge.label)}</div></div><span class="st ${label[1]}">${label[0]}</span><button class="btn sq" data-del="${esc(L.id)}" aria-label="Delete ${esc(L.title)}">${ic("trash")}</button></li>`; }).join("")
    : `<li class="small">Nothing yet. Listings you publish here stay in this browser.</li>`;
}
async function thumbData(file) {
  const bmp = await createImageBitmap(file), k = Math.min(1, 640 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height); bmp.close?.();
  return c.toDataURL("image/jpeg", .8);
}
function nudge(L, a, busy, ocr) {
  if (!L.title && !L.desc && !ocr) return `<div class="card nudge"><div class="slh"><span class="logo">${ic("shield")}</span><b>Second Look seller check</b></div><p class="small" style="margin-top:10px">Start typing, add a photo or try a sample. Second Look checks recalls, banned products and scam wording before you publish.</p></div>`;
  const tips = [];
  for (const f of a.flags) {
    if (/payment with no buyer/.test(f.label)) tips.push(`Remove “${f.ev}”: buyers are warned about payment apps with no protection. Offer cash at pickup.`);
    else if (/ship instead/.test(f.label)) tips.push("Offer local pickup. Shipping paid outside checkout is flagged to buyers.");
    else if (/off Facebook|Phone number/.test(f.label)) tips.push("Take out the phone number. Keep the conversation in Marketplace messages.");
    else if (/fakes/.test(f.label)) tips.push(`“${f.ev}” is how counterfeits are described, so buyers will see a warning.`);
    else if (/Wants money before/.test(f.label)) tips.push("Don't ask for a deposit to hold the item.");
  }
  const T = {
    block: ["This item can't be listed", a.verdict.line + " If you submit it, a reviewer confirms before anything happens, and you can appeal."],
    hold: ["This matches a recall that covers every unit", "It'll be held for review. If yours had the recall fix, add a photo that shows it."],
    warn_message: ["Buyers will see a warning before messaging you", a.verdict.short + "."],
    warn: ["Buyers will see “Check model” on your listing", "A recall covers certain models or dates. Add a clear photo of the label with the model number and date so buyers can see whether yours is covered."],
    note: ["Add the brand and model number", a.vehicle ? "Vehicle recalls go by VIN. Add it so buyers can check NHTSA's lookup." : "Similar products were recalled. The brand and model on the label let buyers check yours."],
    none: ["Looks good", "Buyers will see a Checked badge. Second Look found no recall, banned product or scam wording."],
  }[a.policy.action];
  return `<section class="card nudge slc ${a.verdict.tone}" style="margin:0">
    <div class="slh"><span class="logo">${ic("shield")}</span><b>Second Look seller check</b><span class="grow"></span><span class="sub">Checking as you write</span></div>
    <div class="vbox ${a.verdict.tone}"><div class="vrow"><span class="stamp" style="font-size:19px">${esc(T[0])}</span><span class="pill">${esc(a.badge.label)}</span></div><p>${esc(T[1])}</p>${tips.length ? `<ul>${[...new Set(tips)].map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}</div>
    ${busy ? `<div class="reader"><span class="dot"></span><span>Photo reader: reading your photo…</span></div>` : ocr ? `<div class="reader">${ic("camera")}<span>Read from your photos: “${esc(ocr.replace(/\s+/g, " ").slice(0, 90))}${ocr.length > 90 ? "…" : ""}”</span></div>` : ""}
    <dl class="rows"><dt>Recall</dt><dd>${esc(a.recall.word)}</dd><dt>Fake risk</dt><dd>${riskWord(a.fake)} ${bar(a.fake)}</dd><dt>Scam risk</dt><dd>${riskWord(a.scam)} ${bar(a.scam)}</dd></dl>
    ${pathBlock(a, "posted")}
    <details class="ev"><summary>See the evidence and the agent's steps</summary>${evidence(L, a, "posted")}</details>
    <p class="pol">${ic("gavel")} Decision policy: ${esc(a.policy.label)}</p>
  </section>`;
}

/* ---------- check any listing (paste or screenshot) ---------- */
function checkPage() {
  return `<div class="page" id="chkRoot">
    <h1>Check any listing</h1>
    <p class="lede">Paste a real listing, or add a screenshot of it or a photo of the item's label. Second Look reads it in your browser and checks it against every CPSC recall.</p>
    <div class="two">
      <div class="card">
        ${dropHTML("chk", "Screenshots of a listing, or a close photo of the label (model number and date). Up to 5.")}
        <div class="chips">${LABEL_PHOTOS.map(([src, n]) => `<button type="button" class="chip" data-lbl="${esc(src)}">+ ${esc(n)}</button>`).join("")}</div>
        <label class="fld"><span>Listing text</span><textarea class="inp" id="cTxt" placeholder="Title, price, description and the seller line"></textarea></label>
        <label class="fld" id="cOcrBox" hidden><span>Text read from your photos (fix anything it misread)</span><textarea class="inp" id="cOcr" style="min-height:90px"></textarea></label>
        <div class="row2"><label class="fld"><span>Asking price</span><input class="inp" id="cPrice" inputmode="decimal" placeholder="Found in the text"></label><label class="fld"><span>Price new (optional)</span><input class="inp" id="cRetail" inputmode="decimal" placeholder="$"></label></div>
        <p class="small" style="margin:0 0 6px">Samples:</p>
        <div class="chips" style="margin-bottom:0">${Object.entries(SAMPLES).map(([k, s]) => `<button type="button" class="chip" data-fill="${k}">${esc(s.label)}</button>`).join("")}<button type="button" class="chip" data-fill="">Clear</button></div>
      </div>
      <div id="cOut"></div>
    </div>
  </div>`;
}
function checkWire() {
  const ctx = S.check = { photos: [], onChange: () => upd(), onProgress: () => upd() };
  photoBox(ctx, "chk");
  let ocrEdited = false, priceTouched = false, t = 0;
  const upd = () => {
    if (!ocrEdited) $("#cOcr").value = photoText(ctx);
    $("#cOcrBox").hidden = !ctx.photos.length;
    const raw = $("#cTxt").value.trim(), lines = raw.split("\n"), ocr = $("#cOcr").value.trim();
    if (!priceTouched) { const p = Engine.price(raw + "\n" + ocr); $("#cPrice").value = p ? p : ""; }
    const L = { id: "check", title: lines[0] || "", desc: lines.slice(1).join("\n"), price: num($("#cPrice").value), retail: num($("#cRetail").value), photos: ctx.photos };
    const busy = reading(ctx);
    const a = Checker.analyze(L, S.ix, { source: "pasted", ocr, photos: ctx.photos.length, loading: !S.ix && !S.loadErr, loadErr: S.loadErr,
      reader: busy ? { state: "busy", from: "your photo", pct: ctx.pct || 0 } : ctx.photos.length ? { state: "done", from: "your photos" } : { state: "none" } });
    if (!raw && !ocr && !ctx.photos.length) { $("#cOut").innerHTML = `<div class="card"><div class="slh"><span class="logo">${ic("shield")}</span><b>Second Look</b></div><p class="small" style="margin-top:10px">Paste a listing, add a screenshot, or pick a sample.</p></div>`; return; }
    const open = !!$("#cOut details[open]");
    $("#cOut").innerHTML = slCard(L, a, "pasted").replace('<details class="ev">', `<details class="ev"${open ? " open" : ""}>`)
      + (busy ? `<div class="reader"><span class="dot"></span><span>Photo reader: ${ctx.stage === "loading" ? "loading the text reader (one-time 8 MB)" : "reading your photo"}… ${ctx.pct || 0}%</span></div>` : "")
      + (ctx.err ? `<p class="small">The photo reader didn't load here. Type the brand and model from the label instead.</p>` : "");
  };
  const soon = () => { clearTimeout(t); t = setTimeout(upd, 180); };
  $("#cTxt").addEventListener("input", soon);
  $("#cOcr").addEventListener("input", () => { ocrEdited = true; soon(); });
  $("#cPrice").addEventListener("input", () => { priceTouched = !!$("#cPrice").value; soon(); });
  $("#cRetail").addEventListener("input", soon);
  $("#chkRoot").addEventListener("click", async e => {
    const fill = e.target.closest("[data-fill]");
    if (fill) { const s = SAMPLES[fill.dataset.fill]; $("#cTxt").value = s ? `${s.title}\n${money(s.price)}\n\n${s.desc}\n\nSeller: ${s.seller}` : ""; $("#cRetail").value = s?.retail || ""; priceTouched = false;
      if (!s) { ctx.photos.forEach(p => URL.revokeObjectURL(p.url)); ctx.photos.length = 0; ocrEdited = false; $("#cOcr").value = ""; ctx.paint(); } upd(); }
    const src = e.target.closest("[data-lbl]")?.dataset.lbl; if (src) ctx.add([await sampleFile(src)]);
    if (e.target.closest("[data-act=ai]") && S.sample) { try { toast("Asking the AI photo reader…", "ai"); const txt = await aiRead(ctx.photos.map(p => p.file)); ocrEdited = true; $("#cOcr").value = ($("#cOcr").value + "\n" + txt).trim(); upd(); } catch { toast("The AI photo reader isn't available right now.", "warn"); } }
  });
  upd();
}

/* ---------- review queue (trust and safety) ---------- */
function queue() {
  const out = [];
  for (const L of all()) {
    const a = an(L), st = S.status[L.id], rep = S.reports[L.id];
    const flagged = ["block", "hold"].includes(a.policy.action);
    if (!flagged && !rep && !st) continue;
    out.push({ L, a, st, rep, flagged, resolved: ["removed", "restored", "info"].includes(st) });
  }
  return out.sort((x, y) => x.resolved - y.resolved);
}
function reviewPage() {
  const q = queue(), pend = q.filter(x => !x.resolved);
  const row = ({ L, a, st, rep, flagged, resolved }) => `<div class="q">
    <a class="ph" href="#/item/${esc(L.id)}">${art(firstPhoto(L))}</a>
    <div><h3><a href="#/item/${esc(L.id)}">${esc(L.title)}</a></h3>
      <p class="small">${money(L.price)} · ${esc(L.loc)} · seller ${esc(L.seller?.name || "")}${String(L.id).startsWith("u") ? " · posted in this demo" : ""}</p>
      <p><span class="st ${a.badge.tone}">${esc(a.badge.label)}</span> ${esc(a.verdict.line)}</p>
      <p class="small">${flagged ? `Flagged by Second Look · ${esc(a.policy.label)}` : ""}${flagged && rep ? " · " : ""}${rep ? `Buyer report: ${esc(rep.why)}` : ""}${st === "appeal" ? " · Seller appealed" : ""}</p>
      <p class="small">Recall: ${esc(a.recall.word)} · fake ${a.fake} · scam ${a.scam}${a.recall.url ? ` · <a href="${esc(a.recall.url)}" target="_blank" rel="noopener" style="text-decoration:underline">evidence</a>` : ""}</p>
      ${resolved ? `<p><span class="st ${st === "removed" ? "stop" : "ok"}">${st === "removed" ? "Removed by reviewer" : st === "info" ? "Waiting on the seller's label photo" : "Kept up, buyers still see the warning"}</span></p>` : ""}
    </div>
    <div class="qa">${resolved
      ? `<button class="btn" data-rv="undo" data-id="${esc(L.id)}">${ic("undo")} Undo</button>${st === "removed" ? `<button class="btn" data-rv="appeal" data-id="${esc(L.id)}">Simulate a seller appeal</button>` : ""}`
      : `<button class="btn red" data-rv="removed" data-id="${esc(L.id)}">Confirm removal</button><button class="btn" data-rv="restored" data-id="${esc(L.id)}">Keep it up</button><button class="btn" data-rv="info" data-id="${esc(L.id)}">Ask for a label photo</button>`}</div>
  </div>`;
  return `<div class="page">
    <h1>Trust and safety review queue</h1>
    <p class="lede">Second Look holds what the decision policy says to hold; a person makes every removal. Banned products and recalls that cover every unit land here, along with buyer reports. Sellers can appeal any decision.</p>
    <div class="card"><h2>${pend.length} waiting for a reviewer</h2>${q.length ? q.map(row).join("") : `<p class="small">Nothing to review.</p>`}</div>
  </div>`;
}
function reviewAct(id, act) {
  const L = byId(id); if (!L) return;
  if (act === "undo") { delete S.status[id]; }
  else if (act === "appeal") { S.status[id] = "appeal"; }
  else S.status[id] = act;
  const a = an(L);
  const note = { removed: "removal confirmed", restored: "kept up with buyer warning", info: "asked seller for a label photo", appeal: "seller appealed", undo: "decision undone" }[act];
  S.audit.unshift({ k: id + "|" + act + "|" + Date.now(), t: Date.now(), id, title: L.title, badge: a.badge.label, tone: a.badge.tone, recall: a.recall.word, fake: a.fake, scam: a.scam, action: note, by: "Reviewer", note: "" });
  persist(); render();
  toast(act === "removed" ? "Removed. The seller is told why and can appeal." : `Done: ${note}.`, "gavel");
}

/* ---------- audit log ---------- */
function auditPage() {
  return `<div class="page">
    <h1>Audit log</h1>
    <p class="lede">Every check, score and decision, with its evidence, so reviewers can audit precision and the A/B test can be analyzed. This demo keeps the log in your browser.</p>
    <div class="card scroll">${S.audit.length ? `<table class="tbl"><thead><tr><th>When</th><th>Listing</th><th>Result</th><th>Recall</th><th style="text-align:right">Fake</th><th style="text-align:right">Scam</th><th>Decision</th><th>By</th></tr></thead><tbody>
      ${S.audit.slice(0, 200).map(e => `<tr><td>${esc(timeStr(e.t))}</td><td><a href="#/item/${esc(e.id)}" style="text-decoration:underline">${esc(e.title)}</a></td><td><span class="st ${esc(e.tone)}">${esc(e.badge)}</span></td><td>${esc(e.recall)}</td><td class="n">${esc(e.fake)}</td><td class="n">${esc(e.scam)}</td><td>${esc(e.action)}${e.note ? ` <span class="small">(${esc(e.note)})</span>` : ""}</td><td>${esc(e.by)}</td></tr>`).join("")}
      </tbody></table>` : `<p class="small">No entries yet. Open a listing, publish one or review the queue.</p>`}
      <p style="margin:12px 0 0"><button class="btn" id="clearLog">${ic("trash")} Clear the log</button></p></div>
  </div>`;
}

/* ---------- how it works ---------- */
function howPage() {
  const steps = [["Receives", "A listing is posted or opened. Here: when you open a listing, publish one, or paste one."], ["Collects", "Text, price, photos and seller signals such as account age and ratings."],
    ["Decides, uses tools", "Rules engine, recall search over CPSC notices, and the photo reader when the model or date is only on a label."], ["Acts", "Badge and verdict for the buyer, a nudge for the seller, risky listings held for review, and the recall pathway for owners."],
    ["Handles errors", "Recall data down: the rules still run. Not sure: ask for a label photo. Removals: a person decides."]];
  const parts = [["Rules engine", "Scam, fake and banned-product patterns", "Runs here"], ["Recall search", `BM25 over ${S.count ? S.count.toLocaleString("en-US") : "10,481"} CPSC notices, then model and date codes`, "Runs here"],
    ["Photo reader", "Reads model numbers and date codes off label photos and screenshots", "Runs here (on-device text reader). With Claude available, an AI reader can also extract fields"],
    ["Scoring", "Recall, fake and scam scores from the evidence", "Rule-based here; Jev scoring engine in production"], ["Decision policy", "Note, warn, hold or block, with fixed thresholds", "Runs here"],
    ["Review queue and audit log", "People approve every removal; every decision is logged", "Runs here, saved in this browser"],
    ["Recall pathway", "Stop using it, get the refund or repair from the company, escalate to CPSC, report injuries", "Runs here: remedy text for every recall; company pages checked for the demo products"]];
  return `<div class="page">
    <h1>How Second Look works</h1>
    <p class="lede">Second Look checks every listing for recalls, fakes and scams before the buyer pays. Rules go first; AI reads only what the rules can't.</p>
    <div class="steps">${steps.map(([b, p], i) => `<div class="step"><div class="n">${i + 1}</div><b>${b}</b><p>${p}</p></div>`).join("")}</div>
    <div class="nums">${[["20 / 20", "recalled products caught on the held-out test"], ["0", "strong false alarms on 20 safe items"], ["14 / 15", "scam or fake listings flagged"], ["0 / 15", "false alarms on normal listings"]].map(([n, l]) => `<div class="card"><div class="big">${n}</div><div class="small">${l}</div></div>`).join("")}</div>
    <div class="two">
      <div class="card scroll"><h2>What runs in this demo</h2><table class="tbl"><thead><tr><th>Part</th><th>Job</th><th>In this demo</th></tr></thead><tbody>${parts.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
      <div class="card"><h2>Decision policy</h2><table class="tbl"><tbody>${[["Banned type (inclined sleeper, drop-side crib)", "Block at upload; reviewer confirms"], ["Strong recall match, every unit", "Hold for review"], ["Strong match, certain models", "Warn buyer: check model first"], ["Scam or fake score 50+", "Warning before first message"], ["Possible or similar match", "Note to buyer only"], ["Everything else", "No interruption"]].map(r => `<tr><td>${esc(r[0])}</td><td><b>${esc(r[1])}</b></td></tr>`).join("")}</tbody></table>
        <p class="small">In this demo, listings that were already up stay visible with their badge so you can see each verdict. New listings that hit block or hold go to the review queue instead.</p></div>
    </div>
    <div class="card" style="margin-top:20px"><h2>Try it in the demo</h2><ul class="small" style="margin:0;padding-left:18px;line-height:1.7">
      <li>Open the <a href="#/item/sleeper" style="text-decoration:underline">baby rocker sleeper</a>, the <a href="#/item/airwrap" style="text-decoration:underline">sealed Airwrap</a> and the <a href="#/item/malm" style="text-decoration:underline">MALM dresser</a> to see the verdict above Message.</li>
      <li>Open the <a href="#/item/swing" style="text-decoration:underline">baby swing seat</a>: its text doesn't name the model, so the photo reader reads the label and the recall search runs again.</li>
      <li>Press Message on the Airwrap to see the warning before the first message.</li>
      <li>Open the <a href="#/item/lounger" style="text-decoration:underline">newborn lounger</a>: every unit was recalled, so the card shows the recall pathway, with a link to the company's recall page.</li>
      <li><a href="#/sell" style="text-decoration:underline">Create a listing</a> to see the seller nudge, then check the <a href="#/review" style="text-decoration:underline">review queue</a> and <a href="#/audit" style="text-decoration:underline">audit log</a>.</li></ul></div>
    <div class="card" style="margin-top:20px"><h2>About this demo</h2>
      <p class="small">Student concept for a class project (Group 8). Not Facebook, and not affiliated with or endorsed by Meta, Facebook, CPSC or NHTSA. Listings, people, prices and labels are made up; product photos are free stock photos from Pexels that stand in for the items.</p>
      <p class="small">Recall data: U.S. CPSC recalls and product warnings via <a href="https://github.com/usv240/still-recalled" target="_blank" rel="noopener" style="text-decoration:underline">Still Recalled</a> (Apache 2.0)${S.newest ? `, through ${esc(fmtDate(S.newest))}` : ""}. Photo text: <a href="https://github.com/naptha/tesseract.js" target="_blank" rel="noopener" style="text-decoration:underline">Tesseract.js</a> (Apache 2.0). Icons: Font Awesome Free (CC BY 4.0). Listing photos: <a href="https://www.pexels.com" target="_blank" rel="noopener" style="text-decoration:underline">Pexels</a> (Pexels License); the listings themselves are made up. Vehicle recalls: <a href="https://www.nhtsa.gov/recalls" target="_blank" rel="noopener" style="text-decoration:underline">NHTSA</a>.</p>
      <p><button class="btn" id="resetDemo">${ic("undo")} Reset the demo</button></p></div>
  </div>`;
}

/* ---------- router ---------- */
function render() {
  const h = location.hash.replace(/^#\/?/, "");
  const [name, ...rest] = h.split("/");
  const arg = decodeURIComponent(rest.join("/") || "");
  const view = ({ "": "browse", c: "c", search: "search", item: "item", sell: "sell", check: "check", review: "review", audit: "audit", how: "how" })[name] || "browse";
  const changed = S.view !== view || S.arg !== arg;
  S.view = view; S.arg = arg;
  document.body.dataset.view = view === "c" || view === "search" ? "browse" : view;
  if (changed) S.openEv = false;
  const v = $("#view");
  v.innerHTML = view === "item" ? itemPage(arg) : view === "sell" ? sellPage() : view === "check" ? checkPage() : view === "review" ? reviewPage() : view === "audit" ? auditPage() : view === "how" ? howPage()
    : browse(view === "c" ? arg : "", view === "search" ? arg : "");
  side();
  if (view === "sell") sellWire();
  if (view === "check") checkWire();
  if (view === "search") $("#tsearch").value = arg; else if (changed) $("#tsearch").value = "";
  if (changed) { window.scrollTo(0, 0); }
  document.title = (view === "item" ? (byId(arg)?.title || "Listing") + " · " : view === "sell" ? "Create listing · " : "") + "Second Look · Marketplace demo";
}
window.addEventListener("hashchange", render);

$("#view").addEventListener("click", e => {
  const L = S.view === "item" ? byId(S.arg) : null;
  const pd = e.target.closest("[data-ph]"); if (pd && L) return showPhoto(L, (S.pix[L.id] || 0) + +pd.dataset.ph);
  const pi = e.target.closest("[data-pi]"); if (pi && L) return showPhoto(L, +pi.dataset.pi);
  const act = e.target.closest("[data-act]")?.dataset.act;
  if (act === "msg" && L) return messageFlow(L);
  if (act === "report" && L) return reportFlow(L);
  if (act === "read" && L) { delete S.ocr[L.id]; S.openEv = true; return readLabels(L); }
  if (act === "ai" && L && S.sample) {
    (async () => { try { toast("Asking the AI photo reader…", "ai"); const blobs = []; for (const p of L.photos) if (p.img) blobs.push(await (await fetch(p.img)).blob());
      if (!blobs.length) { toast("This listing has no label photo to read.", "info"); return; }
      const txt = await aiRead(blobs); S.ocr[L.id] = { state: "done", text: [S.ocr[L.id]?.text, txt].filter(Boolean).join("\n"), from: "the photos (AI reader)" }; refreshCard(L); } catch { toast("The AI photo reader isn't available right now.", "warn"); } })();
    return;
  }
  const ask = e.target.closest("[data-ask]"); if (ask && L) { messageFlow(L); setTimeout(() => { const t = $("#msgTxt"); if (t) t.value = ask.dataset.ask; }, 60); return; }
  const rv = e.target.closest("[data-rv]"); if (rv) return reviewAct(rv.dataset.id, rv.dataset.rv);
  if (e.target.closest("#clearLog")) { S.audit = []; persist(); render(); return; }
  if (e.target.closest("#resetDemo")) { modal("Reset the demo?", "<p>This clears listings you created, review decisions, reports and the audit log in this browser.</p>", [{ label: "Cancel" }, { label: "Reset", cls: "red", on: () => { S.user = []; S.status = {}; S.reports = {}; S.audit = []; S.ocr = {}; persist(); render(); toast("Demo reset.", "undo"); } }]); }
});
document.addEventListener("keydown", e => {
  if (S.view !== "item" || !$("#modal").hidden || /input|textarea|select/i.test(document.activeElement?.tagName || "")) return;
  const L = byId(S.arg); if (!L || L.photos.length < 2) return;
  if (e.key === "ArrowRight") showPhoto(L, (S.pix[L.id] || 0) + 1);
  if (e.key === "ArrowLeft") showPhoto(L, (S.pix[L.id] || 0) - 1);
});

/* ---------- start ---------- */
render();

(async () => { // recall data, with progress; rule checks work before and without it
  try {
    const res = await fetch("recalls.json");
    if (!res.ok || !res.body) throw new Error("load");
    const total = Math.max(+res.headers.get("content-length") || 0, 6.1e6), reader = res.body.getReader(), parts = [];
    let got = 0, last = 0;
    for (;;) {
      const { done, value } = await reader.read(); if (done) break;
      parts.push(value); got += value.length; S.pct = Math.min(99, Math.round(got / total * 100));
      if (Date.now() - last > 150) { last = Date.now(); const d = $("#dataLine"); if (d) d.textContent = dataLine(); }
    }
    const rows = JSON.parse(await new Blob(parts).text());
    S.ix = Engine.buildIndex(rows); S.count = rows.length; S.newest = rows[0]?.d || "";
  } catch { S.loadErr = true; }
  if (S.view === "sell") { side(); S.draft?.onChange(); } else if (S.view === "check") { side(); S.check?.onChange(); } else render();
})();

(async () => { // Claude, when the page has it (inside Claude, or on the Modal build); never on a plain static host
  try { const s = window.claude && typeof window.claude.use === "function" ? await window.claude.use("sample") : null; if (s) { S.sample = s; if (S.view === "item") render(); else if (S.view === "check") S.check?.onChange(); } } catch { /* not available */ }
})();
}
