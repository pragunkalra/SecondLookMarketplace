/* Second Look engine: recall search + rule checks. Pure functions, no DOM. */
const Engine = (() => {
  const STOP = new Set(("a an and or the of for to in on at by with from is it its this that be are was were as but not no yes all any our your my me we you i he she they them his her has have had will can just very also so if than then there here into out up down off over under about only one two three " +
    "new used like great good excellent condition works working work perfect pickup pick meet price firm obo cash sale selling sell sold comes come included includes include size color colour brand gently smoke free home pet clean please message msg thanks thank available asking local listed ago hours hour days day week weeks month months year years seller joined facebook ratings rating miles mile " +
    "recalls recall recalled reannounces reannounce announces announce expands expanded expand issues warns warn consumers consumer stop using immediately due hazard hazards risk injury injuries serious death deaths violate violates mandatory standard federal following after additional reports reported more than million thousand units because cpsc").split(/\s+/));
  const FIRM_NOISE = new Set("inc llc co corp corporation company group usa us america american international products product brands brand distribution distributors industries manufacturing ltd limited holdings enterprises global trading store stores sales retail kids baby babies home".split(" "));
  const ALIASES = [[/fisher\s+price/g, "fisherprice"], [/\b4\s+moms\b/g, "4moms"], [/\bmama\s+roo\b/g, "mamaroo"], [/\brock\s*(?:n|and|&)\s*play\b/g, "rock play"], [/\bair\s+wrap\b/g, "airwrap"], [/\bpack\s*(?:n|and|&)\s*play\b/g, "pack play"]];

  const stem = t => t.length > 4 && t.endsWith("ies") ? t.slice(0, -3) + "y" : t.length > 3 && t.endsWith("s") && !t.endsWith("ss") ? t.slice(0, -1) : t;
  function norm(s) {
    let x = String(s || "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "")
      .replace(/['’`]/g, "").replace(/\+/g, " plus ").replace(/\b[a-z0-9]+(?:-[a-z0-9]+)+\b/g, m => m.replace(/-/g, "") + " " + m.replace(/-/g, " "));
    for (const [re, to] of ALIASES) x = x.replace(re, to);
    return x;
  }
  const toks = s => norm(s).split(/[^a-z0-9]+/).filter(t => t.length > 1 && !STOP.has(t) && !/^\d{1,2}$/.test(t)).map(stem);
  const codeKey = s => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");

  /* ---------- recall index ---------- */
  const VERB = /\b(?:Recalls?|Recalled|Reannounces|Announces?|Expands|Issues|Warns|Urges?)\b/;
  function buildIndex(rows) {
    const docs = [], post = new Map(), firmDf = new Map();
    let total = 0;
    rows.forEach((r, i) => {
      const head = (r.t || "").split(/\s(?:Due to|Because|After|Following an?)\s/i)[0];
      const vm = VERB.exec(head);
      const byFirm = /\bRecalled by\s+(.+)$/i.exec(head);
      const titleProd = byFirm ? head.slice(0, byFirm.index) : vm ? head.slice(vm.index + vm[0].length) : "";
      const prodToks = new Set(toks(r.p + " " + titleProd));
      let firmPart = r.x ? (r.p || "").split(/\s+/)[0] : byFirm ? byFirm[1] : (vm ? head.slice(0, vm.index) : head.split(/\s+/)[0]);
      firmPart = firmPart.split(",").pop().replace(/\b(?:and|to|by)\s*$/i, "");
      const ft = toks(firmPart).filter(t => !FIRM_NOISE.has(t) && /[a-z]/.test(t));
      const firm = new Set(ft.filter((t, k) => k === 0 || !prodToks.has(t)));
      firm.forEach(t => firmDf.set(t, (firmDf.get(t) || 0) + 1));
      const segs = (r.p + ", " + titleProd).split(/,|;|&|\band\b|\bor\b|\bincluding\b|\bwith\b/i)
        .map(x => toks(x).filter(t => !firm.has(t) && !FIRM_NOISE.has(t))).filter(x => x.length);
      const all = toks(head + " " + r.p + " " + (r.c || []).join(" "));
      const tf = new Map();
      for (const t of all) tf.set(t, (tf.get(t) || 0) + 1);
      tf.forEach((n, t) => { let p = post.get(t); if (!p) post.set(t, p = []); p.push(i, n); });
      total += all.length;
      docs.push({ r, firm, segs, toks: new Set(all), len: all.length, codes: new Set((r.c || []).map(codeKey).filter(c => c.length >= 3 && /\d/.test(c))) });
    });
    const N = docs.length, idf = new Map();
    post.forEach((p, t) => { const df = p.length / 2; idf.set(t, Math.log(1 + (N - df + 0.5) / (df + 0.5))); });
    const brandy = new Set();
    firmDf.forEach((n, t) => { const df = (post.get(t) || []).length / 2; if (df && n / df >= 0.5 && idf.get(t) > 4) brandy.add(t); });
    return { docs, post, idf, brandy, avg: total / Math.max(1, N), N, byId: new Map(docs.map(d => [d.r.i, d.r])) };
  }

  function listingCodes(text) {
    const out = new Set();
    for (const m of String(text).matchAll(/\b[A-Za-z0-9][A-Za-z0-9.\-\/]{2,18}[A-Za-z0-9]\b/g)) {
      const k = codeKey(m[0]);
      if (k.length >= 4 && /\d/.test(k) && (/[a-z]/.test(k) || k.length >= 6) && !/^(19|20)\d\d$/.test(k)) out.add(k);
    }
    // photo text often reads 0 as O and 1 as l or I inside model numbers: try those spellings too
    for (const k of [...out]) if (/[a-z]/.test(k) && /\d/.test(k)) {
      const o = k.replace(/o/g, "0"), l = k.replace(/[il]/g, "1"), both = o.replace(/[il]/g, "1");
      for (const v of [o, l, both]) if (v !== k && /[a-z]/.test(v)) out.add(v);
    }
    // a plain number right after "Model", "Item" or "Style" (as on product labels) is a model number too
    for (const m of String(text).matchAll(/\b(?:model|mod[eè]le|item|style|sku|art)\.?\s*(?:no\.?|number|#)?\s*[:#]?\s*([A-Za-z0-9][A-Za-z0-9.\-\/]{1,18}[A-Za-z0-9])\b/gi)) {
      const k = codeKey(m[1]);
      if (k.length >= 3 && /\d/.test(k)) out.add(k);
    }
    return out;
  }

  function search(ix, text, opts = {}) {
    if (!ix) return [];
    const lines = String(text || "").split(/\n/);
    const q = new Map();
    toks(lines[0]).forEach(t => q.set(t, 2));
    toks(lines.slice(1).join(" ")).forEach(t => { if (!q.has(t)) q.set(t, 1); });
    const codes = listingCodes(text);
    const qs = new Set(q.keys());
    const qBrands = [...qs].filter(t => ix.brandy.has(t)), namesBrand = qBrands.length > 0;
    const scores = new Map(), k1 = 1.2, b = 0.75;
    q.forEach((w, t) => {
      const p = ix.post.get(t); if (!p) return;
      const idf = ix.idf.get(t);
      for (let j = 0; j < p.length; j += 2) {
        const d = ix.docs[p[j]], f = p[j + 1];
        scores.set(p[j], (scores.get(p[j]) || 0) + idf * (f * (k1 + 1)) / (f + k1 * (1 - b + b * d.len / ix.avg)) * w);
      }
    });
    const idf = t => ix.idf.get(t) || 0, hits = [];
    scores.forEach((s, di) => {
      const d = ix.docs[di];
      const codeHit = [...d.codes].find(c => codes.has(c)) || null;
      let fm = 0, ft = 0;
      d.firm.forEach(t => { ft += idf(t); if (qs.has(t)) fm += idf(t); });
      const brandHit = ft > 0 && fm / ft >= 0.75 && fm > 3.5;
      let cov = 0, n = 0, rare = false, got = 0;
      for (const seg of d.segs) {
        let have = 0, want = 0, k = 0, rr = false;
        for (const t of seg) { const v = idf(t); want += v; if (qs.has(t)) { have += v; k++; if (v > 7) rr = true; } }
        const c = want ? have / want : 0;
        if (c > cov || (c === cov && have > got)) { cov = c; n = k; rare = rr; got = have; }
      }
      let level = null;
      if (codeHit && (brandHit || n >= 1)) level = "likely";
      else if (brandHit && cov >= 0.6 && (n >= 2 || rare)) level = "likely";
      else if (brandHit && n >= 1 && (cov >= 0.3 || rare)) level = "possible";
      else if (codeHit && codeHit.length >= 6) level = "possible";
      else if (rare && n >= 2 && cov >= 0.5 && qBrands.every(t => d.toks.has(t))) level = "possible";
      else if (!namesBrand && n >= 2 && cov >= 0.75) level = "similar";
      if (level || opts.raw) hits.push({ r: d.r, level, score: s + (codeHit ? 50 : 0) + (brandHit ? 5 : 0) + cov * 10, codeHit: !!codeHit, brandHit, cov });
    });
    if (opts.raw) return hits.sort((a, b) => b.score - a.score).slice(0, opts.limit || 8);
    const rank = { likely: 0, possible: 1, similar: 2 };
    hits.sort((a, b) => rank[a.level] - rank[b.level] || b.score - a.score);
    const strong = hits.filter(h => h.level !== "similar");
    return strong.length ? strong.slice(0, opts.limit || 8) : hits.slice(0, 3);
  }

  /* ---------- rule checks ---------- */
  const BRANDS = [
    ["Apple", /\b(apple|airpods?|iphone|ipad|apple watch|macbook)\b/i, "Ask for the serial number and look it up at checkcoverage.apple.com before you meet. Pair or unlock it in front of you."],
    ["Beats / Bose / Sony audio", /\b(beats|bose|quietcomfort|wh-?1000xm\d|galaxy buds)\b/i, "Ask for the serial number and check it with the maker. Pair it to your own phone before paying."],
    ["Dyson", /\b(dyson|airwrap|supersonic|corrale)\b/i, "Fakes are common at deep discounts. Ask for the serial number (on the handle or base) and check it with Dyson; test every attachment."],
    ["Sneakers", /\b(jordans?|air jordan|yeezy|nike dunks?|dunk low|travis scott|off-?white|new balance 550|air force 1)\b/i, "Compare the style code on the inside size tag with the box label and the brand's own photos. Use an authentication app or service for anything over about $150."],
    ["Designer bags and accessories", /\b(louis vuitton|lv|gucci|chanel|herm[eè]s|birkin|prada|dior|goyard|saint laurent|ysl|bottega|celine|fendi|balenciaga|coach|michael kors|kate spade)\b/i, "Ask for receipts and close-ups of the date code or serial, stitching and hardware. Pay only after an authentication service or the brand's store checks it."],
    ["Luxury watches", /\b(rolex|omega|cartier|tag heuer|audemars|patek|breitling|tudor)\b/i, "Have a jeweler or watchmaker inspect it before any money changes hands. Ask for box, papers and service records."],
    ["Eyewear", /\b(ray-?ban|oakley)\b/i, "Check the logo etching on the lens and the model code inside the temple against the brand's site."],
    ["Outerwear", /\b(canada goose|moncler|north face|arcteryx|arc'?teryx)\b/i, "Check the inner labels and authenticity tag against the brand's site; fakes often get fonts and stitching wrong."],
    ["Jewelry", /\b(tiffany|pandora|david yurman|van cleef|cartier love)\b/i, "Look for the maker's hallmark and metal stamp, and have a jeweler test it."],
    ["Trading cards", /\b(pok[eé]mon|psa ?\d+|bgs|cgc|charizard|graded card)\b/i, "Look up the certification number on the grading company's own site and compare the slab photos."],
    ["Collectible toys", /\b(labubu|pop ?mart|lego|jellycat|squishmallows?)\b/i, "Knock-offs are widespread. Compare the item and box print closely with the brand's official photos."],
    ["Game gear", /\b(ps5 controller|dualsense|joy-?cons?|switch games?|xbox controller)\b/i, "Fake controllers and game cards are common. Test it in a console before paying."],
    ["Drinkware", /\b(stanley|yeti|owala)\b/i, "Check the base and lid markings against the brand's photos; dupes are sold as originals."],
    ["Fragrance and beauty", /\b(perfume|cologne|eau de|creed|sauvage|chanel no|charlotte tilbury)\b/i, "Counterfeit fragrance is common online. Check the batch code on the box and bottle match."],
  ];

  const R = (id, cat, w, re, label, why) => ({ id, cat, w, re, label, why });
  const RULES = [
    R("pay", "scam", 25, /\b(zelle|cash ?app|cashapp|venmo|paypal (?:f&f|ff|friends)|friends (?:and|&) family|western union|moneygram|wire transfer|gift ?cards?|bitcoin|btc|crypto|usdt)\b/i, "Asks for payment with no buyer protection", "Zelle, Cash App, Venmo friends-and-family, gift cards and wires can't be reversed. Scammers ask for them for that reason."),
    R("deposit", "scam", 30, /\b(deposit|hold it for you|to hold it|reserve it|holding fee)\b/i, "Wants money before you see it", "A deposit to 'hold' an item is the most common Marketplace scam. Pay only when the item is in your hands."),
    R("ship", "scam", 12, /\b(ship(?:ping)? only|can ship|will ship|i(?:'ll| will) ship|ship anywhere|nationwide shipping|shipping available|fedex|usps label)\b/i, "Offers to ship instead of meeting", "Shipped items paid for outside Marketplace checkout have no protection, and you can't inspect them first."),
    R("offsite", "scam", 18, /\b(text me|call me|whats ?app|telegram|email me|reach me at|contact me at|dm me on)\b/i, "Moves the chat off Facebook", "Scammers move to text or WhatsApp to dodge Facebook's scam filters and leave no record."),
    R("phone", "scam", 12, /\(?\b\d{3}\)?[\s.\-]\d{3}[\s.\-]\d{4}\b|[\w.+-]+@[\w-]+\.[a-z]{2,}/i, "Phone number or email in the listing", "Contact details in the listing usually mean the seller wants to talk off-platform."),
    R("code", "scam", 45, /\b(verification code|google voice|6[- ]digit code|send (?:me )?(?:the|a|that) code)\b/i, "Mentions a verification code", "Never share a code sent to your phone. It is used to hijack your number or open accounts in your name."),
    R("absent", "scam", 18, /\b(deployed|military|out of (?:town|state|the country)|overseas|relocat(?:ed|ing) for work|my (?:late )?(?:husband|wife|son|daughter|father|mother) (?:passed|died))\b/i, "Seller says they can't meet", "Stories about being deployed or out of town are used to explain why you must pay before seeing the item."),
    R("overpay", "scam", 35, /\b(overpa(?:y|id)|extra (?:money|amount)|send (?:back )?the difference|my mover|shipping agent|courier will)\b/i, "Overpayment or courier story", "Overpayment and 'my mover will pick it up' stories end with you refunding money from a fake payment."),
    R("rush", "scam", 8, /\b(first come,? first serv(?:e|ed)|today only|must go today|need (?:it )?gone (?:today|asap|tonight)|urgent(?:ly)?|quick sale)\b/i, "Pressure to decide fast", "Urgency is meant to stop you from checking. A real deal survives a day of questions."),
    R("keys", "scam", 40, /\b(keys? (?:will be )?(?:mailed|shipped|sent)|security deposit|first month'?s rent)\b/i, "Rental paid before a viewing", "Fake rentals ask for a deposit before you can tour the place. See it in person and check who owns it."),
    R("pets", "scam", 25, /\b(puppy|puppies|kitten|kittens)\b[\s\S]{0,200}\b(ship|deliver|nanny|crate|flight)\b/i, "Pet that has to be shipped", "Pet ads that require shipping, crate or 'pet nanny' fees are a common scam."),
    R("rep", "fake", 55, /(?:\b(replicas?|1:1|1 ?to ?1|aaa\+?|mirror quality|unauthori[sz]ed authentic|super ?copy|dupes?|knock-?offs?|look-?alike|inspired by)\b|\bua\b)/i, "Language used for fakes", "Words like 1:1, replica, UA or 'inspired' are how counterfeits are described."),
    R("multi", "fake", 22, /\b(\d+ (?:available|in stock|pairs|units|of them)|all sizes|multiple (?:sizes|available|units)|bulk|wholesale|got \d+)\b/i, "Several of the same item", "One person rarely owns several new copies of a pricey item. Stock like this is often counterfeit or stolen."),
    R("noproof", "fake", 10, /\b(no (?:box|receipt|papers|tags|serial)|without (?:the )?(?:box|receipt|papers))\b/i, "No box, receipt or papers", "Missing proof isn't proof of a fake, but it removes the easy ways to check."),
  ];

  function hit(re, text) { const m = re.exec(text); return m ? m[0].trim().slice(0, 60) : null; }

  function rules(text, price, retail, nowYear) {
    const t = String(text || ""), flags = [];
    for (const r of RULES) { const e = hit(r.re, t); if (e) flags.push({ cat: r.cat, w: r.w, label: r.label, why: r.why, ev: e }); }
    const brand = BRANDS.find(b => b[1].test(t));
    const joined = /joined (?:facebook )?in (\d{4})/i.exec(t);
    if (joined && +joined[1] >= nowYear - 1) flags.push({ cat: "scam", w: 14, label: "Brand-new seller account", why: "Accounts made in the last year are used for most scam listings. Look for ratings and a real profile.", ev: joined[0] });
    if (/\bno ratings yet\b/i.test(t)) flags.push({ cat: "scam", w: 5, label: "No seller ratings yet", why: "Not a problem on its own, but there's no history to lean on.", ev: "No ratings yet" });
    const isNew = hit(/\b(brand new|bnib|nib|sealed|never opened|new in box|unopened)\b/i, t);
    if (brand) {
      flags.push({ cat: "fake", w: 15, label: `Often counterfeited: ${brand[0]}`, why: brand[2], ev: hit(brand[1], t) });
      if (isNew) flags.push({ cat: "fake", w: 8, label: "Sold as new or sealed", why: "Sealed packaging is easy to fake and stops you checking the item.", ev: isNew });
    }
    const p = +price, rp = +retail;
    if (p > 0 && rp > 0 && (brand || isNew)) {
      const ratio = p / rp;
      if (ratio < 0.4) flags.push({ cat: "fake", w: 30, label: `Price is ${Math.round(ratio * 100)}% of new`, why: "Deep discounts on in-demand items are the clearest sign of a fake or a scam.", ev: `$${p} vs $${rp} new` });
      else if (ratio < 0.6 && isNew) flags.push({ cat: "fake", w: 12, label: `New item at ${Math.round(ratio * 100)}% of retail`, why: "Sealed items rarely sell this far below retail.", ev: `$${p} vs $${rp} new` });
    }
    const sum = c => Math.min(95, flags.filter(f => f.cat === c).reduce((a, f) => a + f.w, 0));
    return { flags, brand: brand ? { name: brand[0], tip: brand[2] } : null, fake: sum("fake"), scam: sum("scam") };
  }

  /* ---------- banned products, vehicles ---------- */
  function special(text) {
    const t = String(text || ""), out = [];
    const nt = norm(t);
    if (/\b(rock play|inclined? sleeper|rocking sleeper|sleeper rocker)\b/.test(nt))
      out.push({ kind: "banned", title: "Inclined infant sleepers are banned", body: "Since Nov 12, 2022 the Safe Sleep for Babies Act makes it illegal to sell any inclined sleeper for infants, whatever its age.", url: "https://www.cpsc.gov/Business--Manufacturing/Business-Education/Business-Guidance/Inclined-Sleepers" });
    if (/\b(crib bumpers?|bumper pads?|padded (?:crib )?liners?|slat covers?|bumper guards?)\b/.test(nt) && !/\bmesh\b/.test(nt))
      out.push({ kind: "banned", title: "Crib bumpers are banned", body: "Padded crib bumpers, vinyl bumper guards and slat covers can't legally be sold under the Safe Sleep for Babies Act. Non-padded mesh liners are allowed.", url: "https://cpsc.gov/Business--Manufacturing/Business-Education/Business-Guidance/Crib-Bumpers" });
    const crib = /\bcribs?\b/.test(nt) && !/\b(crib mattress|crib sheet)\b/.test(nt);
    if (/\bdrop ?side\b/.test(nt) || /\bdropside\b/.test(nt))
      out.push({ kind: "banned", title: "Drop-side cribs can't be resold", body: "Traditional drop-side cribs fail the federal crib standard that took effect June 28, 2011, and can't be sold, even secondhand.", url: "https://www.cpsc.gov/onsafety/2011/06/the-new-crib-standard-questions-and-answers" });
    else if (crib) {
      const y = [...t.matchAll(/\b(19[5-9]\d|200\d|2010|2011)\b/g)].map(m => +m[1]);
      out.push(y.length && Math.min(...y) <= 2011
        ? { kind: "banned", title: "Crib may be too old to sell", body: "Most cribs made before June 28, 2011 don't meet the federal crib standard and can't be resold. Ask for the date label.", url: "https://www.cpsc.gov/Business--Manufacturing/Business-Education/ResaleThrift-Stores-Information-Center/Stop-Online-Sale-of-Recalled-Products" }
        : { kind: "note", title: "Check the crib's date label", body: "Cribs made before June 28, 2011 generally can't be resold. The manufacture date is on a label on the frame.", url: "https://www.cpsc.gov/FAQ/Full-Size-Baby-Cribs" });
    }
    const vin = (t.toUpperCase().match(/\b[A-HJ-NPR-Z0-9]{17}\b/g) || []).find(v => /\d/.test(v) && /[A-Z]/.test(v));
    const car = /\b(19[89]\d|20[0-3]\d)\s+(acura|audi|bmw|buick|cadillac|chevy|chevrolet|chrysler|dodge|fiat|ford|genesis|gmc|honda|hyundai|infiniti|jeep|kia|land rover|lexus|lincoln|mazda|mercedes|mini|mitsubishi|nissan|porsche|ram|subaru|tesla|toyota|volkswagen|vw|volvo|harley|yamaha|kawasaki|suzuki)\b/i.test(t) || /\b(clean title|salvage title|rebuilt title|odometer|mileage)\b/i.test(t);
    if (vin || car) out.push({ kind: "vehicle", title: vin ? "Check this VIN for open recalls" : "Vehicles are checked by VIN", body: vin ? "Vehicle recalls are run by NHTSA, not CPSC. Paste this VIN into NHTSA's lookup to see unrepaired recalls." : "Vehicle recalls are run by NHTSA, not CPSC. Ask the seller for the 17-character VIN and enter it in NHTSA's lookup.", url: "https://www.nhtsa.gov/recalls", vin: vin || null });
    if (/\b(car ?seats?|booster seats?|infant car seats?|carseat)\b/i.test(t)) out.push({ kind: "vehicle", title: "Car seats are checked with NHTSA", body: "Search the brand and model on NHTSA's Car Seats tab. Read the manufacture date on the seat's label, check it hasn't expired, and ask whether it has been in a crash.", url: "https://www.nhtsa.gov/recalls" });
    if (/\btires?\b/i.test(t) && /\b(dot|tread|set of 4|wheels?)\b/i.test(t)) out.push({ kind: "vehicle", title: "Tires are checked with NHTSA", body: "Tire recalls go by the DOT code on the sidewall. Ask for a photo of it.", url: "https://www.nhtsa.gov/recalls" });
    return out;
  }

  function price(text) {
    const m = /\$\s?(\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{2})?/.exec(String(text || ""));
    return m ? +m[1].replace(/,/g, "") : null;
  }

  return { buildIndex, search, rules, special, price, toks };
})();
if (typeof module !== "undefined") module.exports = Engine;
