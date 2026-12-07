# Second Look · Marketplace demo

A student concept for a class project (Group 8): Second Look checks Marketplace-style listings for recalls, fakes and scams before the buyer pays. Not Facebook, and not affiliated with or endorsed by Meta, CPSC or NHTSA. Listings, people, prices and labels are made up; product photos are illustrations.

Everything runs in the browser, so any static host works (GitHub Pages, Netlify). Open `index.html` through a web server, not by double-clicking it.

- `index.html` page layout and styles · `app.js` pages and wiring · `checker.js` verdicts, badges, decision policy and the agent trace
- `engine.js` rule checks and recall search · `recalls.json` 10,481 CPSC recalls and warnings (via Still Recalled, Apache 2.0)
- `ocr/` the on-device photo reader (Tesseract.js, Apache 2.0) · `img/` made-up label photos, plus `img/photos/` real listing photos from Pexels (free under the Pexels License; credits in `img/photos/CREDITS.txt`) · `data.js` made-up listings · `icons.js` Font Awesome Free icons (CC BY 4.0)
- `hosted.js` connects an optional Claude check when the site runs on the Modal build; on a static host it stays off

Recall pathway: for a recall match, the card shows what an owner should do: stop using it, get the refund or repair from the company (direct links for the demo products, checked against each CPSC notice; other recalls link to their notice), file a CPSC recall complaint if the company doesn't answer, and report injuries at SaferProducts.gov.

Demo path: open the baby rocker sleeper, the newborn lounger (recall pathway), the sealed Airwrap (press Message), the MALM dresser and the baby swing seat (the photo reader reads its label), then create a listing and check the review queue and audit log.

## Real photos

Put real listing photos in `img/photos/`, named after the listing and photo number, as .jpg. Each one replaces its illustration; anything missing keeps the illustration. Square photos look best.

| Listing | Files |
|---|---|
| Baby rocker sleeper | sleeper-1.jpg, sleeper-2.jpg |
| Dyson Airwrap, sealed | airwrap-1.jpg, airwrap-2.jpg |
| IKEA MALM dresser | malm-1.jpg, malm-2.jpg |
| 2014 Honda Civic | civic-1.jpg, civic-2.jpg |
| Velvet armchair | armchair-1.jpg, armchair-2.jpg |
| Road bike | bike-1.jpg, bike-2.jpg |
| Baby swing seat | swing-1.jpg |
| Jordan 1 sneakers | jordans-1.jpg, jordans-2.jpg |
| Drop-side crib | crib-1.jpg, crib-2.jpg |
| Monstera plant | plant-1.jpg, plant-2.jpg |
| Peloton bike | peloton-1.jpg, peloton-2.jpg |
| Oak table and chairs | table-1.jpg, table-2.jpg |
| Samsung TV | tv-1.jpg, tv-2.jpg |
| Standing desk | desk-1.jpg, desk-2.jpg |
| Arc lamp | lamp-1.jpg, lamp-2.jpg |
| Newborn lounger | lounger-1.jpg |

Verdicts come from the listing text and label photos, not from these pictures, so any similar-looking photo works.
