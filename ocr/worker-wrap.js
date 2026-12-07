/* Starts Tesseract's OCR worker with the English model bundled in eng-data.js.
   The model ships as a script instead of a binary file, and this wrapper hands it
   to Tesseract when it asks for eng.traineddata.gz, so nothing loads from another site. */
importScripts("eng-data.js");
const bin = atob(self.SL_ENG_B64);
const ENG = new Uint8Array(bin.length);
for (let i = 0; i < bin.length; i++) ENG[i] = bin.charCodeAt(i);
self.SL_ENG_B64 = null;
const realFetch = self.fetch.bind(self);
self.fetch = (url, opts) => String(url).endsWith("/eng.traineddata.gz")
  ? Promise.resolve(new Response(ENG.slice()))
  : realFetch(url, opts);
importScripts("worker.min.js");
