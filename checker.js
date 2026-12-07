/* Second Look agent: listing in, verdict out.
   Rules engine and recall search (engine.js) gather the evidence; this file turns it into the buyer's verdict,
   the badge, the decision-policy action (note, warn, hold, block) and a trace of the five workflow steps. */
const Checker = (() => {
  const YEAR = new Date().getFullYear();
  const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
  const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
  const money = n => "$" + Number(n).toLocaleString("en-US");

  // OCR often reads o as 0 and l as 1 inside words ("mamaR00"): search those words both ways
  const variants = t => {
    const v = (String(t || "").match(/[A-Za-z0-9]+/g) || []).filter(w => /[01]/.test(w) && (w.match(/[A-Za-z]/g) || []).length >= 3)
      .map(w => w.replace(/0/g, "o").replace(/1/g, "l"));
    return v.length ? "\n" + v.join(" ") : "";
  };

  const sellerLine = s => !s ? "" : typeof s === "string" ? "Seller: " + s
    : `Seller: Joined in ${s.joined} · ${s.ratings ? s.ratings + " ratings" : "No ratings yet"}`;

  // Short phrases for badges and one-line summaries
  const SHORT = [ // listed in the order they're worth mentioning
    [/^(?:Price is|New item at) (\d+)%/, f => /(\d+)%/.exec(f.label)[1] + "% of retail"],
    [/^Asks for payment/, f => /zelle/i.test(f.ev) ? "Zelle only" : /cash ?app/i.test(f.ev) ? "Cash App only" : `${f.ev} payment`],
    [/^Offers to ship/, () => "offers to ship"], [/^Wants money before/, () => "wants a deposit"], [/^Mentions a verification code/, () => "asks for a code"],
    [/^Language used for fakes/, f => `"${f.ev}" wording`], [/^Several of the same/, () => "several in stock"], [/^Moves the chat/, () => "moves chat off-app"],
    [/^Phone number/, () => "phone number in ad"], [/^Brand-new seller/, () => "new account"], [/^Seller says they can't meet/, () => "seller can't meet"],
    [/^Overpayment/, () => "overpayment story"], [/^Rental paid/, () => "rent before viewing"], [/^Pet that has/, () => "pet must be shipped"],
    [/^Pressure/, () => "rush pressure"], [/^Sold as new or sealed/, () => "sold sealed"], [/^Often counterfeited/, () => "often-faked brand"],
    [/^No box/, () => "no box or receipt"], [/^No seller ratings/, () => "no ratings"],
  ];
  const rank = f => { const i = SHORT.findIndex(([re]) => re.test(f.label)); return i < 0 ? 99 : i; };
  const shortOf = f => { const m = SHORT.find(([re]) => re.test(f.label)); return m ? m[1](f) : f.label; };
  const BAN_SHORT = { "Inclined infant sleepers are banned": "Inclined sleepers banned since 2022", "Crib bumpers are banned": "Crib bumpers are banned",
    "Drop-side cribs can't be resold": "Drop-side cribs can't be resold", "Crib may be too old to sell": "Crib may be too old to sell" };

  // A short name for a recall notice, from its product field or title
  const nameOf = r => {
    let p = String(r.p || "").split(/[;,(]/)[0].trim();
    if (!p || p.length > 46) p = String(r.t || "").replace(/^.*?\bRecalls?\b\s*/i, "").replace(/\s+Due to.*$/i, "").trim();
    return p.length > 46 ? p.slice(0, 44).trim() + "…" : p;
  };
  const cpscUrl = u => /^https:\/\//.test(u || "") ? u : "https://www.cpsc.gov/" + String(u || "").replace(/^\/+/, "");

  /* Recall pathway for owners: stop using it, get the remedy from the company, escalate to CPSC, report injuries.
     Company pages below were checked against each CPSC notice's "Consumer Contact" in Dec 2026; other recalls link to their notice. */
  const FP = { firm: "Fisher-Price (Mattel)", url: "https://www.service.mattel.com", where: "click “Recalls & Safety Alerts”", phone: "866-812-6518", how: "a refund or voucher" };
  const IKEA = { firm: "IKEA", url: "https://ikea.us/IKEA2016DresserRecall", where: "", phone: "866-856-4532", how: "a refund or a free wall-anchoring kit" };
  const NOTE7 = { firm: "Samsung", url: "https://www.samsung.com", where: "", phone: "844-365-6197", how: "a refund or a replacement phone" };
  const KIDDE = { firm: "Kidde", url: "https://www.kidde.com/home-safety/en/us/support/product-alerts/", where: "", phone: "800-880-6788", how: "a free replacement extinguisher" };
  const BOPPY = { firm: "The Boppy Company", url: "https://www.boppy.com", where: "click “Recall & Safety Alert”", phone: "800-416-1355", how: "a refund" };
  const COMPANY = { "19105": FP, "23088": FP, "18040": IKEA, "16204": IKEA, "21198": BOPPY, "W23-219": BOPPY,
    "22200": { firm: "UPPAbaby (now handles 4moms)", url: "https://uppababy.com/mamaroo-4moms-recall/", where: "", phone: "844-823-3132", how: "a free strap fastener" },
    "23201": { firm: "Peloton", url: "https://www.onepeloton.com", where: "click “Product Recalls” at the bottom of the page", phone: "866-679-9129", how: "a free replacement seat post" },
    "21128": { firm: "Peloton", url: "https://www.onepeloton.com", where: "click “Product Recalls” at the bottom of the page", phone: "866-679-9129", how: "a free rear guard repair" },
    "16266": NOTE7, "17011": NOTE7,
    "25063": { firm: "Stanley", url: "https://www.stanley1913tmrecall.expertinquiry.com", where: "", phone: "866-792-5445", how: "a free replacement lid" },
    "27055": { firm: "Bodum USA", url: "https://www.bodumfrenchpressrecall.expertinquiry.com", where: "", phone: "888-879-8213", how: "a free plastic stirring spoon and warning label" },
    "25193": { firm: "Segway", url: "https://service.segway.com/recall", where: "", phone: "800-914-6110", how: "a free maintenance kit" },
    "15079": KIDDE };
  const firmOf = r => { const m = /^(?:CPSC,?\s+(?:and\s+)?)?(.{2,60}?)\s+(?:Recalls|Reannounces|Expands|Announces)\b/.exec(r.t || "") || /Recalled by\s+(.{2,60}?)(?:\s+Due\b|;|$)/.exec(r.t || ""); return m ? m[1].trim() : ""; };
  const kindOf = t => /refund/i.test(t) ? "Refund" : /repair|fix|retrofit|kit|fastener|seat post|anchor/i.test(t) ? "Free repair" : /replac/i.test(t) ? "Replacement" : "";
  function pathway(h) {
    if (!h) return null;
    const r = h.r, co = COMPANY[r.i], text = String(r.r || "");
    const path = "/" + String(r.u || "").replace(/^https?:\/\/(www\.)?cpsc\.gov\//, "").replace(/^\/+/, "");
    return { id: r.i, level: h.level, all: !!r.a, firm: co?.firm || firmOf(r) || "the company", url: co?.url || "", where: co?.where || "", phone: co?.phone || "",
      how: co?.how || "", kind: kindOf(co?.how || text), text, notice: cpscUrl(r.u), complaint: "https://www.cpsc.gov/form/recall-complaint-form?path=" + encodeURIComponent(path), verified: !!co };
  }

  /* opts: ocr (text read from photos), source ("opened" | "posted" | "pasted"), photos (count),
     reader ({state: "idle" | "busy" | "done" | "none", from, pct}), loading, loadErr */
  function analyze(L, ix, opts = {}) {
    const ocr = String(opts.ocr || "").trim();
    const body = [L.title, L.desc].map(s => String(s || "").trim()).filter(Boolean).join("\n");
    const text = [body, ocr].filter(Boolean).join("\n\n");
    const full = [text, sellerLine(L.seller)].filter(Boolean).join("\n");
    const t0 = now();
    const R = Engine.rules(full, +L.price || 0, +L.retail || 0, YEAR);
    const specials = Engine.special(text);
    const t1 = now();
    const hits = ix && text ? Engine.search(ix, text + variants(ocr)) : [];
    const t2 = now();

    const banned = specials.filter(s => s.kind === "banned"), vehicle = specials.some(s => s.kind === "vehicle");
    const likely = hits.filter(h => h.level === "likely"), possible = hits.filter(h => h.level === "possible"), similar = hits.filter(h => h.level === "similar");
    const allUnits = likely.some(h => h.r.a), top = Math.max(R.fake, R.scam);
    const flags = [...R.flags].sort((a, b) => b.w - a.w);
    const main = R.scam >= R.fake ? "scam" : "fake", key = f => (rank(f) === 0 ? 0 : 1000) + (f.cat === main ? 0 : 100) + rank(f);
    const shortFlags = n => cap([...new Set(flags.filter(f => f.w >= 8).sort((a, b) => key(a) - key(b)).map(shortOf))].slice(0, n).join(", "));
    const hasText = !!text, waiting = !ix && opts.loading;

    // Verdict for the buyer: same order as the decision policy
    let v;
    if (!hasText) v = opts.reader?.state === "busy" ? ["Reading photo", "wait", "Reading the text on your photo…", "Reading photo"]
      : ["Can't read it", "warn", "No brand or model number found. Take a close, sharp, straight-on photo of the label, or type what it says.", "No text found"];
    else if (banned.length) v = ["Don't buy", "stop", banned[0].body, (BAN_SHORT[banned[0].title] || banned[0].title) + (likely.length ? ", and recalled" : "")];
    else if (allUnits) v = ["Don't buy", "stop", "Every unit of this product was recalled. Selling a recalled product is illegal.", `Every unit recalled: ${nameOf(likely.find(h => h.r.a).r)}`];
    else if (top >= 50) v = ["Walk away", "stop", R.scam >= R.fake ? "This listing shows several classic scam patterns." : "Strong signs this is a counterfeit.", shortFlags(3)];
    else if (likely.length) v = ["Check model first", "warn", "It matches a recall that covers certain models or dates. Check the label before you pay.", "A recall covers certain models and dates"];
    else if (top < 20 && !hits.length && vehicle) v = ["Check the VIN", "info", "Vehicle recalls are run by NHTSA, not CPSC. Run the VIN through NHTSA's lookup before you buy.", "Vehicle recalls are NHTSA's: check by VIN"];
    else if (waiting && top < 20) v = ["Checking", "wait", "Loading recall data. Scam and fake rules have already run.", "Checking recalls…"];
    else if (top >= 20 || possible.length || similar.length) v = ["Be careful", "warn",
      possible.length ? "A recall for this brand may apply. Check the model before paying." : similar.length ? "Similar products were recalled. Ask for the brand and model number." : "A few warning signs. Read them before you reply.",
      possible.length ? "Possible recall: check the model" : similar.length ? "Similar products recalled: ask for the model" : shortFlags(3)];
    else v = ["No red flags", "ok", "Nothing stood out. That isn't a guarantee: inspect it and test it in person.", "No recall, scam or fake signs found"];
    const verdict = { stamp: v[0], tone: v[1], line: v[2], short: v[3] };

    // Badge on the listing photo
    const badge = !hasText ? { label: verdict.stamp, tone: verdict.tone }
      : banned.length ? { label: "Banned product", tone: "stop" } : allUnits ? { label: "Recalled", tone: "stop" }
      : top >= 50 ? { label: R.scam >= R.fake ? "Likely scam" : "Likely fake", tone: "stop" }
      : verdict.stamp === "Check model first" ? { label: "Check model", tone: "warn" } : verdict.stamp === "Check the VIN" ? { label: "Check the VIN", tone: "info" }
      : verdict.stamp === "Be careful" ? { label: "Be careful", tone: "warn" } : verdict.stamp === "Checking" ? { label: "Checking…", tone: "wait" } : { label: "Checked", tone: "ok" };

    // Decision policy (fixed thresholds, as on the slides)
    const policy = banned.length ? { action: "block", label: "Block at upload; a reviewer confirms" }
      : allUnits ? { action: "hold", label: "Hold the listing for review" }
      : top >= 50 ? { action: "warn_message", label: "Warn the buyer before the first message" }
      : likely.length ? { action: "warn", label: "Warn the buyer: check the model first" }
      : possible.length || similar.length || vehicle ? { action: "note", label: vehicle && !hits.length ? "Note to buyer: check the VIN with NHTSA" : "Note to buyer only" }
      : { action: "none", label: "No interruption" };

    // Recall row on the card
    const topHit = likely[0] || possible[0] || similar[0];
    const recall = !hasText ? { word: "Nothing to check yet" }
      : banned.length ? { word: likely.length ? `Banned, and matches CPSC recall: ${nameOf(likely[0].r)}` : "Banned product type", url: likely.length ? cpscUrl(likely[0].r.u) : banned[0].url }
      : likely.length ? { word: `Matches CPSC recall: ${nameOf(likely[0].r)}`, url: cpscUrl(likely[0].r.u) }
      : possible.length ? { word: `Possible match: ${nameOf(possible[0].r)}`, url: cpscUrl(possible[0].r.u) }
      : similar.length ? { word: "Similar products recalled", url: cpscUrl(similar[0].r.u) }
      : vehicle ? { word: "Checked by VIN with NHTSA", url: "https://www.nhtsa.gov/recalls" }
      : waiting ? { word: "Loading recall data…" } : opts.loadErr ? { word: "Recall data unavailable" } : { word: "No recall found" };

    // Questions to send the seller, from templates
    const q = [];
    if (banned.length) q.push("This product can't legally be sold. Don't buy it; report the listing instead.");
    else {
      if (likely.length || possible.length || similar.length) q.push("Can you send a clear photo of the label with the model number and the date it was made?");
      if (likely.length) q.push("Has it had the recall repair or replacement part?");
      if (vehicle) q.push("What's the VIN? I'd like to check it for open recalls before I come by.");
      if (R.scam >= 20) q.push("Can we meet somewhere public and I'll pay when I've seen it?");
      if (R.fake >= 20) q.push("Can you send a photo of the serial number or style code, and the receipt?");
      if (!q.length) q.push("Is it still available? When could I come see it?");
    }

    // Workflow trace
    const n = k => flags.filter(f => f.cat === k).length;
    const words = (body.match(/\S+/g) || []).length, s = L.seller && typeof L.seller === "object" ? L.seller : null;
    const rd = opts.reader || { state: "idle" };
    const readerText = rd.state === "busy" ? `Photo reader: reading ${rd.from || "the photo"}… ${rd.pct || 0}%`
      : rd.state === "done" ? (ocr ? `Photo reader read ${rd.from || "the photo"}: “${ocr.replace(/\s+/g, " ").slice(0, 70)}${ocr.length > 70 ? "…" : ""}”` : `Photo reader found no text in ${rd.from || "the photos"}`)
      : rd.state === "none" ? "Photo reader: not needed, the listing text was enough" : "Photo reader: no label photo to read";
    const trace = [
      { name: "Receives", text: opts.source === "posted" ? "A seller is posting this listing" : opts.source === "pasted" ? "A listing was pasted or a screenshot added" : "A buyer opened this listing" },
      { name: "Collects", text: [L.price ? money(L.price) : "No price", `${words} words`, opts.photos ? `${opts.photos} photo${opts.photos > 1 ? "s" : ""}` : "", s ? `seller joined ${s.joined}, ${s.ratings || "no"} ratings` : ""].filter(Boolean).join(" · ") },
      { name: "Decides, uses tools", items: [
        `Rules engine: ${n("scam")} scam, ${n("fake")} fake and ${banned.length} banned-product signal${n("scam") + n("fake") + banned.length === 1 ? "" : "s"} (${(t1 - t0).toFixed(1)} ms)`,
        ix ? `Recall search over ${ix.docs.length.toLocaleString("en-US")} CPSC notices: ${likely.length ? "strong match" : possible.length ? "possible match" : similar.length ? "similar products only" : "no match"}${topHit ? `, ${nameOf(topHit.r)}` : ""} (${(t2 - t1).toFixed(1)} ms)`
          : opts.loadErr ? "Recall search: recall data didn't load, skipped" : "Recall search: waiting for recall data",
        readerText,
        `Scores: recall ${likely.length ? "strong" : possible.length ? "possible" : similar.length ? "similar only" : "none"} · fake ${R.fake} · scam ${R.scam}`,
      ] },
      { name: "Acts", text: `${badge.label} · ${policy.label}` },
      { name: "Handles errors", text: opts.loadErr ? "Recall data didn't load, so the rule checks ran alone"
        : policy.action === "block" || policy.action === "hold" ? "A human reviewer confirms before anything is removed"
        : (possible.length || similar.length) && rd.state !== "done" ? "Not sure: asks for a label photo instead of guessing" : "Nothing to escalate" },
    ];

    const path = hasText ? pathway(likely[0] || possible[0]) : null;
    return { text, ocr, flags, fake: R.fake, scam: R.scam, brand: R.brand, specials, hits, likely, possible, similar, banned, vehicle, pathway: path,
      verdict, badge, policy, recall, questions: q, trace, hasText, needsReader: !banned.length && !allUnits && !likely.length && (possible.length > 0 || similar.length > 0) };
  }

  return { analyze, variants, sellerLine, nameOf, cpscUrl, money };
})();
if (typeof module !== "undefined") module.exports = Checker;
