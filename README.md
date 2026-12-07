# Second Look · Marketplace demo

A student concept for a class project (Group 8): Second Look checks Marketplace-style listings for recalls, fakes and scams before the buyer pays. Not Facebook, and not affiliated with or endorsed by Meta, CPSC or NHTSA. Listings, people, prices and labels are made up; product photos are illustrations.

Everything runs in the browser, so any static host works (GitHub Pages, Netlify). Open `index.html` through a web server, not by double-clicking it.

- `index.html` page layout and styles · `app.js` pages and wiring · `checker.js` verdicts, badges, decision policy and the agent trace
- `engine.js` rule checks and recall search · `recalls.json` 10,481 CPSC recalls and warnings (via Still Recalled, Apache 2.0)
- `ocr/` the on-device photo reader (Tesseract.js, Apache 2.0) · `img/` made-up label photos · `data.js` made-up listings · `icons.js` Font Awesome Free icons (CC BY 4.0)
- `hosted.js` connects an optional Claude check when the site runs on the Modal build; on a static host it stays off

Recall pathway: for a recall match, the card shows what an owner should do: stop using it, get the refund or repair from the company (direct links for the demo products, checked against each CPSC notice; other recalls link to their notice), file a CPSC recall complaint if the company doesn't answer, and report injuries at SaferProducts.gov.

Demo path: open the baby rocker sleeper, the newborn lounger (recall pathway), the sealed Airwrap (press Message), the MALM dresser and the baby swing seat (the photo reader reads its label), then create a listing and check the review queue and audit log.
