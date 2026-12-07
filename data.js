/* Second Look Marketplace demo: made-up listings (photos in img/photos; the ART drawings below are no longer shown).
   Every listing, person and price here is invented for a class demo. The verdicts are not stored:
   the page works them out from this text with the real checks in engine.js. */

// A room: wall, a wood floor with planks, a skirting line. Products stand on the floor at y≈330.
const room = (wall, floor, inner) => `<rect width="400" height="292" fill="${wall}"/><rect y="292" width="400" height="108" fill="${floor}"/>`
  + [312, 338, 368].map(y => `<rect y="${y}" width="400" height="2" fill="#000" opacity=".06"/>`).join("")
  + `<rect y="286" width="400" height="7" fill="#fff" opacity=".75"/>${inner}`;
const shadow = (cx, w, y = 334) => `<ellipse cx="${cx}" cy="${y}" rx="${w}" ry="9" fill="#000" opacity=".13"/>`;

const ART = {
  sleeper: room("#DCE3EA", "#B9A58F", shadow(205, 130, 336)
    + `<path d="M95 330 Q205 300 315 330" fill="none" stroke="#9AA6B2" stroke-width="10" stroke-linecap="round"/>
       <path d="M135 322 L170 236 M275 322 L242 236" stroke="#9AA6B2" stroke-width="9" stroke-linecap="round"/>
       <path d="M96 196 Q150 288 250 270 Q300 260 318 214 L332 200 Q308 300 214 300 Q118 300 84 206 Z" fill="#AEBFCC"/>
       <path d="M104 198 Q156 276 250 260 Q292 252 310 214 Q300 250 246 258 Q160 270 112 196 Z" fill="#E8EEF3"/>
       <path d="M84 206 Q78 168 112 160 L130 186 Q104 186 106 214 Z" fill="#9FB3C3"/>
       <path d="M130 150 Q210 92 296 150" fill="none" stroke="#C9D3DC" stroke-width="7" stroke-linecap="round"/>
       <circle cx="176" cy="122" r="11" fill="#F2B33D"/><circle cx="214" cy="112" r="10" fill="#6DBE8A"/><circle cx="252" cy="124" r="10" fill="#EF7B6C"/>
       <path d="M150 238 Q205 268 262 244" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="7 7"/>
       <rect x="186" y="246" width="54" height="16" rx="6" fill="#F6D5C3"/>`),
  styler: room("#ECE6E1", "#CDBFB1", shadow(200, 120, 334)
    + `<path d="M118 152 L282 152 L282 326 L118 326 Z" fill="#2B2B30"/>
       <path d="M118 152 L160 120 L324 120 L282 152 Z" fill="#45454D"/><path d="M282 152 L324 120 L324 292 L282 326 Z" fill="#1E1E22"/>
       <rect x="132" y="168" width="136" height="16" fill="#5A5A63"/>
       <rect x="160" y="196" width="26" height="112" rx="13" fill="#D8D8DE"/><rect x="160" y="230" width="26" height="18" fill="#C2185B"/>
       <rect x="196" y="190" width="22" height="118" rx="11" fill="#F0F0F4"/><rect x="226" y="210" width="20" height="98" rx="10" fill="#C2185B"/>`),
  dresser: room("#EFE7DC", "#A9805A", shadow(200, 120, 334)
    + `<rect x="98" y="150" width="204" height="14" rx="3" fill="#F6F3EF"/><rect x="104" y="162" width="192" height="164" fill="#FFFFFF" stroke="#DCD3C8" stroke-width="3"/>`
    + [0, 1, 2].map(r => [0, 1].map(c => `<rect x="${112 + c * 90}" y="${170 + r * 51}" width="84" height="45" rx="2" fill="#FBF9F6" stroke="#DCD3C8" stroke-width="2.5"/>`).join("")).join("")
    + `<rect x="110" y="326" width="10" height="10" fill="#DCD3C8"/><rect x="280" y="326" width="10" height="10" fill="#DCD3C8"/>
       <rect x="128" y="138" width="52" height="7" fill="#3E6E9E"/><rect x="132" y="131" width="46" height="7" fill="#C0574B"/><rect x="126" y="145" width="56" height="6" fill="#E0B84F"/>
       <rect x="238" y="112" width="6" height="38" fill="#B98B4E"/><path d="M216 112 L266 112 L256 80 L226 80 Z" fill="#F7EBD3"/><ellipse cx="241" cy="150" rx="18" ry="4" fill="#B98B4E"/>
       <circle cx="241" cy="100" r="60" fill="#FFF6D8" opacity=".25"/>`),
  car: `<rect width="400" height="400" fill="#D5E2EE"/>`
    + [[10, 120, 70], [86, 80, 60], [150, 140, 58], [214, 96, 66], [286, 128, 60], [350, 90, 56]].map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="${290 - y}" fill="#B8C7D6"/>`
      + Array.from({ length: Math.floor((270 - y) / 26) }, (_, i) => [0, 1, 2].map(j => `<rect x="${x + 8 + j * 18}" y="${y + 12 + i * 26}" width="10" height="13" fill="#E4ECF3"/>`).join("")).join("")).join("")
    + `<rect y="288" width="400" height="112" fill="#8E969D"/><rect y="288" width="400" height="8" fill="#B4BCC3"/><rect x="30" y="352" width="60" height="6" fill="#E9EDF0"/><rect x="170" y="352" width="60" height="6" fill="#E9EDF0"/><rect x="310" y="352" width="60" height="6" fill="#E9EDF0"/>`
    + shadow(205, 160, 330)
    + `<path d="M48 312 L54 282 Q60 266 82 262 L128 256 L164 220 Q178 208 200 208 L262 208 Q288 210 306 228 L334 256 L356 264 Q372 270 372 290 L372 312 Z" fill="#AEB7C0"/>
       <path d="M146 256 L174 228 Q182 220 198 220 L232 220 L232 256 Z" fill="#3F4A55"/><path d="M242 220 L262 220 Q280 222 292 236 L308 256 L242 256 Z" fill="#3F4A55"/>
       <circle cx="116" cy="314" r="27" fill="#2A2F35"/><circle cx="116" cy="314" r="11" fill="#C9D0D6"/><circle cx="302" cy="314" r="27" fill="#2A2F35"/><circle cx="302" cy="314" r="11" fill="#C9D0D6"/>
       <rect x="352" y="274" width="16" height="8" rx="3" fill="#FFF3C4"/><rect x="50" y="276" width="12" height="8" rx="3" fill="#E57373"/>`,
  armchair: room("#E7ECE8", "#B08A63", shadow(200, 110, 334)
    + `<rect x="132" y="300" width="10" height="34" rx="3" fill="#6B4A2E" transform="rotate(8 137 317)"/><rect x="258" y="300" width="10" height="34" rx="3" fill="#6B4A2E" transform="rotate(-8 263 317)"/>
       <path d="M130 140 Q200 112 270 140 L276 252 L124 252 Z" fill="#D9A62E"/><rect x="104" y="216" width="40" height="90" rx="18" fill="#C9951F"/><rect x="256" y="216" width="40" height="90" rx="18" fill="#C9951F"/>
       <rect x="132" y="240" width="136" height="58" rx="16" fill="#E2B13F"/><path d="M150 160 Q200 140 250 160" fill="none" stroke="#C48D18" stroke-width="3"/>`),
  bike: room("#E6EEF2", "#BFA88E", shadow(205, 140, 334)
    + `<circle cx="122" cy="276" r="54" fill="none" stroke="#2C3138" stroke-width="8"/><circle cx="290" cy="276" r="54" fill="none" stroke="#2C3138" stroke-width="8"/>
       <circle cx="122" cy="276" r="4" fill="#2C3138"/><circle cx="290" cy="276" r="4" fill="#2C3138"/>
       <path d="M122 276 L196 276 L264 196 L172 196 Z M196 276 L166 178 M264 196 L290 276" fill="none" stroke="#C8312F" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"/>
       <path d="M264 196 L260 172 L282 168 Q296 168 294 184 Q292 196 282 192" fill="none" stroke="#2C3138" stroke-width="6" stroke-linecap="round"/>
       <path d="M150 172 L186 172" stroke="#2C3138" stroke-width="9" stroke-linecap="round"/><circle cx="196" cy="276" r="12" fill="none" stroke="#7A828A" stroke-width="4"/>`),
  lamp: room("#E9E4EE", "#A88B6E", shadow(150, 60, 334)
    + `<ellipse cx="150" cy="326" rx="44" ry="10" fill="#EDEDED"/><rect x="106" y="316" width="88" height="10" rx="5" fill="#F4F4F4"/>
       <path d="M150 318 L150 150 Q150 70 250 74 Q300 76 300 120" fill="none" stroke="#C9A24A" stroke-width="7" stroke-linecap="round"/>
       <path d="M272 120 Q300 100 328 120 L336 150 L264 150 Z" fill="#C9A24A"/><ellipse cx="300" cy="152" rx="22" ry="5" fill="#FFF1C2"/>
       <path d="M276 156 L230 300 L370 300 L324 156 Z" fill="#FFF3C9" opacity=".35"/>`),
  plant: room("#EAF1EA", "#B79C80", shadow(200, 80, 334)
    + `<path d="M150 252 L250 252 L238 330 L162 330 Z" fill="#E7D7C6"/><rect x="144" y="244" width="112" height="14" rx="4" fill="#DCC8B3"/>
       <path d="M200 246 Q196 200 170 170 M200 246 Q206 190 236 150 M200 246 Q190 210 130 200 M200 246 Q216 214 276 206 M200 246 Q200 170 202 110" stroke="#3E7A44" stroke-width="5" fill="none"/>`
    + [[170, 166, -30], [236, 146, 25], [128, 198, -70], [278, 202, 70], [202, 104, 0]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M0 -46 Q42 -40 38 4 Q30 40 0 44 Q-30 40 -38 4 Q-42 -40 0 -46 Z" fill="#4E9A52"/><path d="M0 -40 L0 40" stroke="#3E7A44" stroke-width="3"/><path d="M8 -20 L30 -14 M8 4 L34 8 M-8 -12 L-30 -6 M-8 14 L-30 20" stroke="#EAF1EA" stroke-width="4"/></g>`).join("")),
  crib: room("#F4E6EA", "#B49478", shadow(200, 130, 336)
    + `<rect x="78" y="150" width="244" height="12" rx="4" fill="#9B6B47"/><rect x="78" y="292" width="244" height="12" rx="4" fill="#9B6B47"/>`
    + Array.from({ length: 11 }, (_, i) => `<rect x="${92 + i * 21.5}" y="162" width="7" height="130" fill="#B98559"/>`).join("")
    + `<rect x="70" y="128" width="14" height="208" rx="4" fill="#8A5C3B"/><rect x="316" y="128" width="14" height="208" rx="4" fill="#8A5C3B"/>
       <rect x="88" y="262" width="224" height="28" fill="#FFFFFF" stroke="#EBD9DF" stroke-width="3"/>`),
  swing: room("#E5EAF0", "#B9A792", shadow(200, 90, 334)
    + `<ellipse cx="200" cy="322" rx="72" ry="14" fill="#C7CDD4"/><ellipse cx="200" cy="316" rx="72" ry="14" fill="#DDE2E7"/>
       <rect x="192" y="232" width="16" height="84" fill="#AEB6BF"/>
       <path d="M108 170 Q112 250 200 252 Q288 250 292 170 Q250 196 200 196 Q150 196 108 170 Z" fill="#8E99A6"/>
       <path d="M118 172 Q124 238 200 240 Q276 238 282 172 Q246 190 200 190 Q154 190 118 172 Z" fill="#C6CED7"/>
       <path d="M150 196 Q200 222 250 196" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="6 6"/>
       <path d="M140 150 Q200 104 260 150" fill="none" stroke="#AEB6BF" stroke-width="6" stroke-linecap="round"/>
       <circle cx="178" cy="132" r="8" fill="#7DB3E0"/><circle cx="222" cy="132" r="8" fill="#F2B33D"/>`),
  sneaker: room("#F3EEE7", "#C9B39A", shadow(205, 140, 330)
    + `<path d="M64 318 L338 318 Q350 318 350 304 L350 294 L68 294 Q58 296 58 308 Q60 318 64 318 Z" fill="#FFFFFF" stroke="#D5D5D5" stroke-width="3"/>
       <path d="M80 294 L94 200 Q100 184 122 190 L178 208 Q206 220 234 248 L302 262 Q340 270 346 294 Z" fill="#FFFFFF" stroke="#D5D5D5" stroke-width="3"/>
       <path d="M94 200 Q100 184 122 190 L152 199 L142 256 L86 256 Z" fill="#C62828"/><path d="M264 256 L302 262 Q340 270 346 294 L264 294 Z" fill="#C62828"/>
       <path d="M122 190 L178 208 L170 224 L116 206 Z" fill="#1F1F1F"/>`
    + [0, 1, 2, 3].map(i => `<path d="M${180 + i * 14} ${220 + i * 9} l14 -6" stroke="#9E9E9E" stroke-width="4" stroke-linecap="round"/>`).join("")),
  table: room("#EEE8E2", "#9C7A5B", shadow(200, 150, 336)
    + `<rect x="104" y="200" width="192" height="14" rx="3" fill="#C99A62"/><rect x="118" y="214" width="10" height="118" fill="#B7874F"/><rect x="272" y="214" width="10" height="118" fill="#B7874F"/>
       <rect x="46" y="150" width="10" height="182" fill="#C99A62"/><rect x="46" y="244" width="56" height="10" fill="#C99A62"/><rect x="92" y="254" width="9" height="78" fill="#C99A62"/>
       <rect x="344" y="150" width="10" height="182" fill="#C99A62"/><rect x="298" y="244" width="56" height="10" fill="#C99A62"/><rect x="299" y="254" width="9" height="78" fill="#C99A62"/>`),
  exbike: room("#E9EBEF", "#9AA0A6", shadow(205, 120, 334)
    + `<path d="M110 330 L300 330" stroke="#2B2F33" stroke-width="12" stroke-linecap="round"/>
       <path d="M150 330 L176 214 L248 214 L270 330" fill="none" stroke="#2B2F33" stroke-width="12" stroke-linejoin="round"/>
       <circle cx="160" cy="276" r="30" fill="#3A3F45"/><circle cx="160" cy="276" r="12" fill="#C8312F"/>
       <path d="M176 214 L170 182" stroke="#2B2F33" stroke-width="9"/><rect x="150" y="172" width="44" height="12" rx="6" fill="#2B2F33"/>
       <path d="M248 214 L262 150" stroke="#2B2F33" stroke-width="9"/><path d="M246 150 L288 146" stroke="#2B2F33" stroke-width="8" stroke-linecap="round"/>
       <rect x="262" y="96" width="70" height="44" rx="4" fill="#1F2327" transform="rotate(-8 297 118)"/><rect x="268" y="102" width="58" height="32" rx="2" fill="#4A6E8C" transform="rotate(-8 297 118)"/>`),
  tv: room("#E3E6EA", "#A88E74", shadow(200, 130, 334)
    + `<rect x="90" y="270" width="220" height="46" rx="4" fill="#8A6E55"/><rect x="100" y="316" width="8" height="16" fill="#6E5644"/><rect x="292" y="316" width="8" height="16" fill="#6E5644"/>
       <rect x="68" y="110" width="264" height="152" rx="6" fill="#16191C"/><rect x="76" y="118" width="248" height="136" rx="2" fill="#2E4A66"/>
       <path d="M76 214 Q150 170 220 200 T324 180 L324 254 L76 254 Z" fill="#4F7FA6"/><circle cx="270" cy="150" r="14" fill="#F6D58A"/>
       <rect x="180" y="262" width="40" height="8" fill="#16191C"/>`),
  lounger: room("#EEE7E9", "#B6A08C", shadow(200, 130, 330)
    + `<rect x="70" y="270" width="260" height="56" rx="10" fill="#E6D9CF"/>
       <path d="M110 300 Q100 214 200 206 Q300 214 290 300 L248 300 Q252 254 200 250 Q148 254 152 300 Z" fill="#9AA5B1"/>
       <path d="M122 296 Q116 228 200 220 Q284 228 278 296" fill="none" stroke="#C9D1D9" stroke-width="5" stroke-dasharray="2 12" stroke-linecap="round"/>
       <path d="M152 300 Q148 254 200 250 Q252 254 248 300 Z" fill="#DCE2E8"/>`),
  desk: room("#ECEFEA", "#A98D72", shadow(200, 140, 334)
    + `<rect x="80" y="196" width="240" height="14" rx="3" fill="#E9E2D6"/><rect x="104" y="210" width="12" height="118" fill="#3A3F45"/><rect x="284" y="210" width="12" height="118" fill="#3A3F45"/>
       <rect x="86" y="326" width="48" height="8" rx="3" fill="#3A3F45"/><rect x="266" y="326" width="48" height="8" rx="3" fill="#3A3F45"/>
       <rect x="150" y="108" width="100" height="62" rx="4" fill="#1F2327"/><rect x="156" y="114" width="88" height="50" fill="#5C7C99"/><rect x="194" y="170" width="12" height="20" fill="#1F2327"/><rect x="176" y="188" width="48" height="8" rx="3" fill="#1F2327"/>
       <rect x="280" y="178" width="18" height="18" rx="3" fill="#E8B04A"/>`),
};
const ARTKEYS = Object.keys(ART);

// photos: {img} a real photo file. img/photos/<listing>-<n>.jpg are listing photos (Pexels, see img/photos/CREDITS.txt);
// {img, label: true} is a made-up label photo for the photo reader. Recalled and banned items are listed first.
const LISTINGS = [
  { id: "sleeper", title: "Baby rocker sleeper, gently used", price: 35, cat: "baby", loc: "Lynnwood, WA", ago: "2 days ago", cond: "Used - like new",
    desc: "Fisher-Price Rock 'n Play, rainforest pattern. Rocks and vibrates, all parts included. Clean, smoke-free home. Pickup only.",
    seller: { name: "Jamie R.", joined: 2019, ratings: 14 }, photos: [{ img: "img/photos/sleeper-1.jpg" }, { img: "img/photos/sleeper-2.jpg" }, { img: "img/label-sleeper.jpg", label: true }] },
  { id: "note7", title: "Samsung Galaxy Note7, 64 GB", price: 120, cat: "electronics", loc: "Kent, WA", ago: "4 hours ago", cond: "Used - good",
    desc: "Black onyx, unlocked. Holds a charge and the screen has no cracks. Comes with the charger and S Pen.",
    seller: { name: "Derek P.", joined: 2018, ratings: 4 }, photos: [{ img: "img/photos/note7-1.jpg" }, { img: "img/photos/note7-2.jpg" }] },
  { id: "lounger", title: "Newborn lounger pillow, gray", price: 15, cat: "baby", loc: "Bellevue, WA", ago: "3 days ago", cond: "Used - good",
    desc: "Boppy newborn lounger, washed and clean. Great for tummy time and naps. Cover is removable.",
    seller: { name: "Hannah D.", joined: 2015, ratings: 7 }, photos: [{ img: "img/photos/lounger-1.jpg" }, { img: "img/label-lounger.jpg", label: true }] },
  { id: "bodum", title: "Bodum Chambord French press, 8 cup", price: 15, cat: "home", loc: "Redmond, WA", ago: "2 days ago", cond: "Used - good",
    desc: "Glass carafe with a steel frame, 34 oz. Makes great coffee, I just switched to an espresso machine.",
    seller: { name: "Tom W.", joined: 2013, ratings: 27 }, photos: [{ img: "img/photos/bodum-1.jpg" }, { img: "img/photos/bodum-2.jpg" }] },
  { id: "crib", title: "Vintage drop-side crib, solid wood", price: 40, cat: "baby", loc: "Everett, WA", ago: "2 weeks ago", cond: "Used - fair",
    desc: "Made in 2006, still sturdy. Side drops down for easy access. Mattress not included.",
    seller: { name: "Ruth A.", joined: 2011, ratings: 22 }, photos: [{ img: "img/photos/crib-1.jpg" }, { img: "img/photos/crib-2.jpg" }] },
  { id: "stanley", title: "Stanley Switchback travel mug, 20 oz", price: 12, cat: "home", loc: "Seattle, WA", ago: "1 day ago", cond: "Used - like new",
    desc: "Stainless steel, keeps coffee hot all morning. Lid and seal included, no dents.",
    seller: { name: "Maya L.", joined: 2016, ratings: 19 }, photos: [{ img: "img/photos/stanley-1.jpg" }, { img: "img/photos/stanley-2.jpg" }] },
  { id: "segway", title: "Segway Ninebot Max G30P electric scooter", price: 250, cat: "sports", loc: "Bellevue, WA", ago: "5 days ago", cond: "Used - good",
    desc: "About 600 miles on it, still gets around 35 miles a charge. Folds to fit in a trunk. Charger included.",
    seller: { name: "Kevin H.", joined: 2017, ratings: 9 }, photos: [{ img: "img/photos/segway-1.jpg" }, { img: "img/photos/segway-2.jpg" }] },
  { id: "malm", title: "IKEA MALM 6-drawer dresser", price: 60, cat: "home", loc: "Bothell, WA", ago: "3 days ago", cond: "Used - good",
    desc: "White, a few scratches on top, all drawers slide fine. About 48 in tall. You pick up, bring a friend.",
    seller: { name: "Priya S.", joined: 2014, ratings: 31 }, photos: [{ img: "img/photos/malm-1.jpg" }, { img: "img/photos/malm-2.jpg" }, { img: "img/label-malm.jpg", label: true }] },
  { id: "peloton", title: "Peloton Bike, model PL01", price: 350, cat: "sports", loc: "Sammamish, WA", ago: "3 days ago", cond: "Used - good",
    desc: "Bought in 2020, works perfectly. Shoes size 9 included. You pick up, it's heavy.",
    seller: { name: "Chris H.", joined: 2013, ratings: 17 }, photos: [{ img: "img/photos/peloton-1.jpg" }, { img: "img/photos/peloton-2.jpg" }, { img: "img/label-peloton.jpg", label: true }] },
  { id: "tread", title: "Peloton Tread+ treadmill", price: 900, cat: "sports", loc: "Issaquah, WA", ago: "1 week ago", cond: "Used - good",
    desc: "Slat belt treadmill with the 32 in touchscreen. Bought in 2020, runs fine. You pick up, it is very heavy.",
    seller: { name: "Laura B.", joined: 2012, ratings: 15 }, photos: [{ img: "img/photos/tread-1.jpg" }, { img: "img/photos/tread-2.jpg" }] },
  { id: "kidde", title: "Kidde fire extinguishers, 2 pack", price: 20, cat: "home", loc: "Shoreline, WA", ago: "3 days ago", cond: "Used - like new",
    desc: "Two Kidde plastic-handle extinguishers, model FA110. Never used, gauges in the green.",
    seller: { name: "Sam R.", joined: 2014, ratings: 8 }, photos: [{ img: "img/photos/kidde-1.jpg" }, { img: "img/photos/kidde-2.jpg" }] },
  { id: "swing", title: "Baby swing seat, barely used", price: 60, cat: "baby", loc: "Renton, WA", ago: "6 days ago", cond: "Used - like new",
    desc: "Multi-motion baby seat with five motions and built-in sounds. Bluetooth works. Grey. Smoke-free home.",
    seller: { name: "Sofia G.", joined: 2016, ratings: 11 }, photos: [{ img: "img/photos/swing-1.jpg" }, { img: "img/label-swing.jpg", label: true }] },
  { id: "airwrap", title: "Dyson Airwrap complete, sealed", price: 150, retail: 599, cat: "beauty", loc: "Seattle, WA", ago: "2 hours ago", cond: "New",
    desc: "Brand new sealed, never opened. Got 3 as gifts. Can ship anywhere in the US today. Zelle or Cash App only, first come first served. Text me at 206-555-0147.",
    seller: { name: "Kayla M.", joined: 2026, ratings: 0 }, photos: [{ img: "img/photos/airwrap-1.jpg" }, { img: "img/photos/airwrap-2.jpg" }] },
  { id: "civic", title: "2014 Honda Civic LX", price: 9800, cat: "vehicles", loc: "Everett, WA", ago: "yesterday", cond: "Used - good",
    desc: "112,000 miles, clean title, new brakes and tires last spring. VIN 19XFB2F50EE000001. Cash or cashier's check, no trades.",
    seller: { name: "Marcus T.", joined: 2015, ratings: 6 }, photos: [{ img: "img/photos/civic-1.jpg" }, { img: "img/photos/civic-2.jpg" }, { img: "img/photos/civic-3.jpg" }] },
  { id: "jordans", title: "Jordan 1 Retro High OG Chicago, size 10", price: 95, retail: 180, cat: "apparel", loc: "Kent, WA", ago: "5 hours ago", cond: "New",
    desc: "1:1 quality, comes with box and extra laces. Multiple sizes available. Can ship or meet.",
    seller: { name: "Tyler W.", joined: 2025, ratings: 2 }, photos: [{ img: "img/photos/jordans-1.jpg" }, { img: "img/photos/jordans-2.jpg" }] },
  { id: "armchair", title: "Velvet armchair", price: 120, cat: "home", loc: "Shoreline, WA", ago: "5 days ago", cond: "Used - like new",
    desc: "Mustard velvet armchair with walnut legs. No stains or tears, from a pet-free home.",
    seller: { name: "Dana K.", joined: 2017, ratings: 9 }, photos: [{ img: "img/photos/armchair-1.jpg" }, { img: "img/photos/armchair-2.jpg" }] },
  { id: "bike", title: "Bianchi road bike, 54 cm", price: 280, cat: "sports", loc: "Kirkland, WA", ago: "1 week ago", cond: "Used - good",
    desc: "Aluminum frame, 18 speeds, new tires and bar tape. Test rides welcome.",
    seller: { name: "Leo B.", joined: 2012, ratings: 22 }, photos: [{ img: "img/photos/bike-1.jpg" }, { img: "img/photos/bike-2.jpg" }] },
  { id: "plant", title: "Monstera plant with ceramic pot", price: 25, cat: "garden", loc: "Seattle, WA", ago: "today", cond: "Used - good",
    desc: "About 3 feet tall, healthy, puts out a new leaf every month. Pot included.",
    seller: { name: "Nina P.", joined: 2018, ratings: 5 }, photos: [{ img: "img/photos/plant-1.jpg" }, { img: "img/photos/plant-2.jpg" }] },
  { id: "table", title: "Oak table and 4 chairs", price: 120, cat: "home", loc: "Redmond, WA", ago: "1 week ago", cond: "Used - good",
    desc: "Solid oak, seats 4 to 6. Some wear on one chair. Must pick up.",
    seller: { name: "Owen F.", joined: 2010, ratings: 40 }, photos: [{ img: "img/photos/table-1.jpg" }, { img: "img/photos/table-2.jpg" }] },
  { id: "tv", title: "Samsung 55 inch 4K TV", price: 220, cat: "electronics", loc: "Tacoma, WA", ago: "2 days ago", cond: "Used - good",
    desc: "Works perfectly, remote included. Wall mount not included.",
    seller: { name: "Ana V.", joined: 2016, ratings: 8 }, photos: [{ img: "img/photos/tv-1.jpg" }, { img: "img/photos/tv-2.jpg" }] },
  { id: "desk", title: "Electric standing desk", price: 150, cat: "home", loc: "Bellevue, WA", ago: "4 days ago", cond: "Used - like new",
    desc: "Height adjustable, 48 x 30 in top, memory presets. Cable tray included.",
    seller: { name: "Ben C.", joined: 2014, ratings: 13 }, photos: [{ img: "img/photos/desk-1.jpg" }, { img: "img/photos/desk-2.jpg" }] },
  { id: "lamp", title: "Brass arc lamp", price: 45, cat: "home", loc: "Seattle, WA", ago: "4 days ago", cond: "Used - good",
    desc: "Tall arc lamp with a marble base. Works great.",
    seller: { name: "Iris L.", joined: 2015, ratings: 12 }, photos: [{ img: "img/photos/lamp-1.jpg" }, { img: "img/photos/lamp-2.jpg" }] },
];

const CATS = [
  ["vehicles", "Vehicles", "car"], ["baby", "Baby & kids", "baby"], ["home", "Home goods", "couch"], ["electronics", "Electronics", "laptop"],
  ["apparel", "Apparel", "shirt"], ["sports", "Sports & outdoors", "bike"], ["garden", "Garden & outdoor", "leaf"], ["beauty", "Health & beauty", "sparkle"],
];

// Pasteable listings for "Check any listing" and the seller form
const SAMPLES = {
  airwrap: { label: "Sealed Airwrap, Zelle only", title: "Dyson Airwrap Complete Long – BRAND NEW SEALED", price: 150, retail: 599, cat: "beauty", desc: "Brand new in box, never opened. Got 3 of them as gifts, all attachments included. Can ship anywhere in the US today. Payment by Zelle or Cash App only, first come first served. Text me at 206-555-0147 for a faster reply.", seller: "Joined in 2026 · No ratings yet" },
  sleeper: { label: "Rock 'n Play sleeper", title: "Fisher-Price Rock 'n Play Sleeper – rainforest", price: 35, cat: "baby", desc: "Gently used, my daughter loved it. Rocks and vibrates, all parts included. Clean, smoke-free home. Pickup only, cash.", seller: "Joined in 2012 · 14 ratings" },
  malm: { label: "IKEA MALM dresser", title: "IKEA MALM 6-drawer dresser, white", price: 80, cat: "home", desc: "Moving sale. A few scratches on top, all drawers slide fine. About 48 inches tall. You pick up, bring a friend.", seller: "Joined in 2010 · 31 ratings" },
  car: { label: "Used car with VIN", title: "2014 Honda Civic LX sedan", price: 9800, cat: "vehicles", desc: "112,000 miles, clean title, new brakes and tires last spring. VIN 19XFB2F50EE000001. Can do cash or cashier's check, no trades.", seller: "Joined in 2015 · 6 ratings" },
  kicks: { label: "1:1 sneakers", title: "Jordan 1 Retro High OG Chicago size 10", price: 95, retail: 180, cat: "apparel", desc: "1:1 quality, comes with box and extra laces. Multiple sizes available. Can ship or meet.", seller: "Joined in 2025" },
  crib: { label: "Drop-side crib", title: "Vintage drop-side crib, solid wood", price: 40, cat: "baby", desc: "Made in 2006, still sturdy. Mattress not included. Great for a guest room or grandma's house.", seller: "Joined in 2011 · 22 ratings" },
  table: { label: "Oak table (no issues)", title: "Oak table and 4 chairs", price: 120, cat: "home", desc: "Solid oak, seats 4 to 6. Some wear on one chair. Must pick up.", seller: "Joined in 2010 · 40 ratings" },
};
const LABEL_PHOTOS = [["img/label-sleeper.jpg", "Sleeper label"], ["img/label-lounger.jpg", "Lounger label"], ["img/label-malm.jpg", "Dresser label"], ["img/label-peloton.jpg", "Exercise bike label"], ["img/label-swing.jpg", "Baby seat label"], ["img/label-oxo.jpg", "Salad spinner label"]];
