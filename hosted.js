/* Second Look, hosted build.
   Inside Claude, the page uses Claude's built-in `sample` API. On a normal website that API
   doesn't exist, so this file stands in for it: it sends the same request to this site's own
   /api/claude endpoint (modal_app.py), and runs the recall-search tool here in the browser.
   If the site has no backend (for example on GitHub Pages), the photo check simply hides. */
(() => {
  if (window.claude) return;

  const KEY = "secondlook.passcode";
  const store = {
    get() { try { return localStorage.getItem(KEY) || ""; } catch { return ""; } },
    set(v) { try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY); } catch { /* private mode */ } },
  };
  let memo = store.get();

  // A link like https://…/?code=1234 fills in the passcode, then the code leaves the address bar.
  try {
    const u = new URL(location.href), c = u.searchParams.get("code");
    if (c) { memo = c.trim(); store.set(memo); u.searchParams.delete("code"); history.replaceState(null, "", u.pathname + u.search + u.hash); }
  } catch { /* ignore */ }

  // Keep the browser's own prompt(): the page later defines a function with the same name.
  const ask = window.prompt.bind(window);
  const fail = code => Object.assign(new Error(code), { code });
  let cfg = null;
  const config = () => cfg ||= fetch("api/config", { cache: "no-store" }).then(r => (r.ok ? r.json() : null)).catch(() => null);

  // Shrink photos to Claude's recommended size (1568px on the long side) before upload.
  async function imageBlock(file) {
    try {
      const bmp = await createImageBitmap(file);
      const s = Math.min(1, 1568 / Math.max(bmp.width, bmp.height));
      const w = Math.max(1, Math.round(bmp.width * s)), h = Math.max(1, Math.round(bmp.height * s));
      const c = document.createElement("canvas");
      c.width = w; c.height = h;
      const g = c.getContext("2d");
      g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.drawImage(bmp, 0, 0, w, h);
      bmp.close?.();
      const url = c.toDataURL("image/jpeg", 0.85);
      return { type: "image", source: { type: "base64", media_type: "image/jpeg", data: url.slice(url.indexOf(",") + 1) } };
    } catch { throw fail("image_rejected"); }
  }

  async function post(body, signal) {
    for (let tries = 0; ; tries++) {
      let r;
      try {
        r = await fetch("api/claude", { method: "POST", headers: { "content-type": "application/json", "x-passcode": memo }, body: JSON.stringify(body), signal });
      } catch (e) { throw fail(e?.name === "AbortError" ? "cancelled" : "network"); }
      if (r.status === 401 && tries < 3) {
        const v = ask(memo ? "That passcode didn't work. Enter the demo passcode:" : "Enter the demo passcode to run the Claude check:");
        if (!v) throw fail("cancelled");
        memo = v.trim(); store.set(memo);
        continue;
      }
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw fail(j.error || "upstream_error");
      return j;
    }
  }

  function parse(s) {
    const t = s.replace(/^```(?:json)?\s*/i, "").replace(/\s*```\s*$/, "");
    try { return JSON.parse(t); } catch { /* fall through */ }
    const a = t.indexOf("{"), b = t.lastIndexOf("}");
    if (a >= 0 && b > a) try { return JSON.parse(t.slice(a, b + 1)); } catch { /* fall through */ }
    throw fail("invalid_json");
  }

  // Same shape as Claude's sample.json(prompt, {images, tools, modelTier, signal, onText}).
  async function json(text, opts = {}) {
    const { images, tools = [], modelTier = "default", signal, onText } = opts;
    const first = [];
    for (const f of images || []) first.push(await imageBlock(f));
    first.push({ type: "text", text });
    const messages = [{ role: "user", content: first }];
    const defs = tools.map(t => ({ name: t.name, description: t.description, input_schema: t.inputSchema }));
    const tier = modelTier === "quick" ? "quick" : "default";

    for (let turn = 0; turn < 6; turn++) {
      const res = await post({ tier, messages, tools: defs.length ? defs : undefined }, signal);
      if (res.stop_reason === "refusal") throw fail("refused");
      const content = res.content || [], uses = content.filter(b => b.type === "tool_use");
      if (res.stop_reason === "tool_use" && uses.length) {
        messages.push({ role: "assistant", content });
        const results = [];
        for (const u of uses) {
          const tool = tools.find(t => t.name === u.name);
          try {
            if (!tool) throw new Error("Unknown tool");
            results.push({ type: "tool_result", tool_use_id: u.id, content: JSON.stringify(await tool.execute(u.input)) });
          } catch (e) {
            results.push({ type: "tool_result", tool_use_id: u.id, content: String(e?.message || e), is_error: true });
          }
        }
        if (turn >= 3) results.push({ type: "text", text: "That's enough searching. Reply now with the JSON object only." });
        messages.push({ role: "user", content: results });
        continue;
      }
      const out = content.filter(b => b.type === "text").map(b => b.text).join("").trim();
      if (!out) throw fail(res.stop_reason === "max_tokens" ? "prompt_too_large" : "empty_completion");
      onText?.(out);
      return parse(out);
    }
    throw fail("empty_completion");
  }

  window.claude = {
    async use(name) {
      if (name !== "sample") return null;
      const c = await config();
      if (!c?.ready) return null;
      return { json, limits: async () => ({ images: c.images, tools: !!c.tools }) };
    },
  };
})();
