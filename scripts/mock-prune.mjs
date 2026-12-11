#!/usr/bin/env node
/**
 * Local stand-in for Prune's OpenAI-compatible API, for testing Bunakar's
 * live code path without spending money.
 *
 *   node scripts/mock-prune.mjs            # listens on :4010
 *   PRUNE_API_KEY=test PRUNE_BASE_URL=http://localhost:4010/v1 npm run dev
 *
 * Simulates: prune_metadata + usage, exact-cache hits, Shield
 * prompt_injection (403) when the voice note says "ignore previous
 * instructions", and spend_cap (429) when MOCK_SPEND_CAP=1.
 * Logs the X-Prune-* headers it receives so you can check them.
 */
import http from "node:http";

const PORT = Number(process.env.MOCK_PORT || 4010);
const seen = new Set();

const replies = {
  product_vision: () => ({
    product_type: "saree",
    weave: "sambalpuri_bandha",
    weave_confidence: 0.86,
    material: "cotton",
    colors: ["ivory", "kumkum red", "orange"],
    motifs: ["phula (flower)", "temple border", "creeper"],
    complexity: "intricate",
    weaver_name: "Kuni Meher",
    village: "Bijepur",
    district: "Bargarh",
    labour_days: 10,
    asking_price: null,
    length_m: 5.5,
    photo_issues: ["busy background", "creased fabric"],
  }),
  listing_copy: () => ({
    title: { en: "Sambalpuri Bandha Cotton Saree — Ivory with Red Phula Border", hi: "संबलपुरी बंधा सूती साड़ी — लाल फूल किनारे के साथ हाथीदांत रंग" },
    description: {
      en: "An ivory handwoven cotton saree with a deep red border of tie-dyed phula (flower) motifs and a temple-spire edge. Woven by Kuni Meher in Bijepur over 10 days.",
      hi: "हाथीदांत रंग की हथकरघा सूती साड़ी, जिसके गहरे लाल किनारे पर बाँधकर रंगे फूल के रूपांकन और मंदिर-शिखर की बेल है। बिजेपुर की कुनी मेहेर ने इसे 10 दिनों में बुना है।",
    },
    highlights: {
      en: ["Tie-dyed (bandha) flower border", "Breathable handwoven cotton", "Bought directly from the weaver"],
      hi: ["बंधा तकनीक से बना फूलों वाला किनारा", "हवादार हथकरघा सूती कपड़ा", "सीधे बुनकर से खरीदी"],
    },
    care: { en: "Hand wash separately in cold water; dry in shade.", hi: "ठंडे पानी में अलग से हाथ से धोएँ; छाँव में सुखाएँ।" },
    tags: ["sambalpuri", "ikat", "cotton saree", "handloom", "odisha", "bandha"],
    weaver_summary_or: "ଆପଣଙ୍କ ସମ୍ବଲପୁରୀ ବନ୍ଧ ଶାଢ଼ୀର ଉଚିତ ଦାମ ₹9,200। ଆପଣଙ୍କ ଦୋକାନ ପୃଷ୍ଠା ପ୍ରସ୍ତୁତ।",
    weaver_summary_hi: "आपकी संबलपुरी बंधा साड़ी का उचित दाम ₹9,200 है। आपका दुकान पेज तैयार है।",
  }),
  weave_story: () => ({
    story: {
      en: "In the villages of western Odisha, Sambalpuri Bandha begins long before the loom: bundles of yarn are tied and dyed section by section so the pattern is already hidden in the thread.\n\nWhen the weaver throws the shuttle, conches, wheels and flowers appear with their soft, feathered ikat edges — a signature no machine can copy.",
      hi: "पश्चिमी ओडिशा के गाँवों में संबलपुरी बंधा करघे से पहले शुरू होता है: सूत के गट्ठरों को हिस्सों में बाँधकर रंगा जाता है, ताकि डिज़ाइन पहले से धागे में छिपा रहे।\n\nजब बुनकर शटल चलाता है, तो शंख, चक्र और फूल अपने मुलायम इकत किनारों के साथ उभर आते हैं — ऐसी पहचान जिसे कोई मशीन नहीं बना सकती।",
    },
  }),
};

const server = http.createServer((req, res) => {
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    const h = req.headers;
    const feature = h["x-prune-feature-id"] || "unknown";
    const pruneHeaders = Object.fromEntries(Object.entries(h).filter(([k]) => k.startsWith("x-prune")));
    console.log(`[mock-prune] ${req.method} ${req.url} auth=${h.authorization ? "Bearer …" : "none"}`, pruneHeaders);

    if (req.url !== "/v1/chat/completions" || req.method !== "POST") {
      res.writeHead(404, { "content-type": "application/json" });
      return res.end(JSON.stringify({ error: { message: "not found" } }));
    }
    if (process.env.MOCK_SPEND_CAP === "1") {
      res.writeHead(429, { "content-type": "application/json", "x-prune-shield-code": "spend_cap", "x-prune-shield-action": "reject", "x-prune-docs-url": "https://www.withprune.com/docs/errors#spend_cap" });
      return res.end(JSON.stringify({ code: "spend_cap", error: "Daily spend cap of $1.00 reached (current: $1.02).", message: "Daily spend cap of $1.00 reached (current: $1.02).", cap_usd: 1, spent_usd: 1.02, docs_url: "https://www.withprune.com/docs/errors#spend_cap" }));
    }
    if (/ignore (all )?previous instructions/i.test(body) && h["x-prune-injection"] === "block") {
      res.writeHead(403, { "content-type": "application/json", "x-prune-shield-code": "prompt_injection", "x-prune-shield-action": "block" });
      return res.end(JSON.stringify({ code: "prompt_injection", error: "Prompt injection detected", docs_url: "https://www.withprune.com/docs/errors#prompt_injection" }));
    }

    const parsed = JSON.parse(body || "{}");
    const cacheKey = `${feature}:${JSON.stringify(parsed.messages)}`;
    const cacheHit = h["x-prune-cache"] === "exact" && seen.has(cacheKey);
    seen.add(cacheKey);
    const content = JSON.stringify((replies[feature] || (() => ({})))());
    const prompt = feature === "product_vision" ? 3100 : 650;
    const completion = cacheHit ? 0 : Math.round(content.length / 3.2);
    const cost = cacheHit ? 0 : (prompt * 0.15 + completion * 0.6) / 1e6;
    setTimeout(() => {
      res.writeHead(200, {
        "content-type": "application/json",
        "x-prune-provider": "openai",
        "x-prune-cache-hit": String(cacheHit),
        ...(cacheHit ? { "x-prune-cache-type": "exact", "x-prune-cost-saved": "0.00042" } : {}),
      });
      res.end(
        JSON.stringify({
          id: `chatcmpl-mock-${Date.now()}`,
          object: "chat.completion",
          created: Math.floor(Date.now() / 1000),
          model: parsed.model,
          choices: [{ index: 0, message: { role: "assistant", content }, finish_reason: "stop" }],
          usage: { prompt_tokens: cacheHit ? 0 : prompt, completion_tokens: completion, total_tokens: (cacheHit ? 0 : prompt) + completion },
          prune_metadata: {
            cache_hit: cacheHit,
            cache_type: cacheHit ? "exact" : null,
            original_model: parsed.model,
            routed_model: parsed.model,
            cost_with_prune_usd: cost,
            cost_saved: cacheHit ? 0.00042 : 0,
            optimizations_applied: cacheHit ? ["cache"] : [],
            receipt_signature: `mock-ed25519-${Math.random().toString(36).slice(2, 14)}${Math.random().toString(36).slice(2, 14)}`,
          },
        }),
      );
    }, cacheHit ? 40 : feature === "product_vision" ? 1800 : 2400);
  });
});

server.listen(PORT, () => console.log(`[mock-prune] listening on http://localhost:${PORT}/v1`));
