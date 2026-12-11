# Bunakar · ବୁଣାକାର

**AI storefronts for Odisha's handloom weavers: from loom to listing in 30 seconds.**

Sambalpuri and Bomkai weavers make beautiful products but lose most of the profit to middlemen, because photographing, describing, pricing and listing online is hard. With Bunakar, a weaver takes one phone photo and speaks a few lines in Odia. The app then produces:

- a clean **studio product shot**: background removed on the phone, placed on a backdrop
- an **English + Hindi listing** with the weave's **cultural story**
- a **fair price range** built from material + labour days at a fair wage + craft premium, with every step shown
- a **shareable shop page** with a **UPI QR** and pay button, so money goes straight to the weaver
- a **read-back in Hindi voice** (Odia text on screen) so the weaver can confirm before publishing

> **Demo moment:** a messy photo of a folded saree on a chair turns into a polished product page in under 30 seconds. Local testing took about 14 s with the background model cached; the AI part was timed against the mock gateway, not live Prune.

Built for **HackOdisha 6.0**, targeting the **Best Prune Track** and the **Gnani Voice AI track**.

---

## Quick start

```bash
npm install
cp .env.example .env.local      # optional; the app runs in demo mode with no keys
npm run dev                     # http://localhost:3000
```

Open **/studio**, tap a sample photo, tap **Use sample voice note**, then **Create my listing**.

| Key | Where to get it | Without it |
|---|---|---|
| `PRUNE_API_KEY` | [withprune.com/hackodisha](https://www.withprune.com/hackodisha) → add your OpenAI/Anthropic/Gemini key under *Connect → Providers* → create a `prune_…` key under *Connect → API Keys* | Demo mode: listings come from offline templates |
| `GNANI_API_KEY` | [app.gnani.ai/voice](https://app.gnani.ai/voice) (5,000 free credits) | The browser's speech recogniser is used for every language |

Everything else in `.env.example` has sensible defaults.

### Test the live AI path without spending money

```bash
node scripts/mock-prune.mjs                                          # fake Prune on :4010
PRUNE_API_KEY=test PRUNE_BASE_URL=http://localhost:4010/v1 npm run dev
```

The mock returns `usage` and `prune_metadata` (costs, cache hits, receipts). It also simulates Shield: saying *"ignore previous instructions"* in the voice note triggers a 403 `prompt_injection`, and `MOCK_SPEND_CAP=1` triggers a 429 `spend_cap`. It logs every `X-Prune-*` header it receives.

---

## How it works

```mermaid
flowchart LR
  A[Phone photo] -->|on-device IS-Net, WASM| B[Studio shot]
  V[Voice note] -->|Odia: browser speech<br/>Hindi/Bengali/English: Gnani Vachana| T[Transcript]
  B --> P
  T --> P[/api/generate/]
  P -->|1. product_vision<br/>gpt-4o-mini, image detail low| PR[(Prune gateway)]
  P -->|2. price: rules, no AI| $[Fair price]
  P -->|3. listing_copy EN+HI| PR
  P -->|4. weave_story, X-Prune-Cache: exact| PR
  PR --> L[Review screen]
  L -->|Gnani TTS, Hindi| W[Weaver hears it]
  L -->|publish| S[/s/slug shop page + UPI QR/]
  S --> H[Download as one HTML file]
```

| Step | What happens | Cost |
|---|---|---|
| Background removal | `@imgly/background-removal` (open-source IS-Net) runs in the browser. The photo isn't uploaded for this. | free |
| See | One vision call reads the weave, material, colours, motifs and complexity, and pulls the name, village, days and asking price from the voice note. | ~₹0.05 |
| Price | `src/lib/pricing.ts`: material + labour days × fair wage × weave/complexity premium. Explainable, and it warns when a weaver underprices their own labour. | free |
| Write | One text call for the EN + HI title, description, highlights, care and tags. | ~₹0.03 |
| Story | The weave story depends only on the weave, so `X-Prune-Cache: exact` makes every later listing of the same weave free. | ~₹0.02, then ₹0 |
| Read-back | Templated Odia/Hindi summary with the live price. Gnani Timbre speaks the Hindi. | ~₹0.002 |

**About ₹0.07–0.10 of AI per listing.** The `/spend` dashboard shows every call.

---

## Best Prune Track: how each criterion is met

| Criterion | In Bunakar |
|---|---|
| **Prune in the core AI flow** | All three LLM calls go through `https://api.withprune.com/v1` with the OpenAI SDK (`src/lib/server/prune.ts`). Without them there's no listing. |
| **Safety features** | Provider keys live only in Prune's vault; the app holds a `prune_…` key server-side. The voice note is untrusted input, so we send **`X-Prune-Injection: block`**. On a Shield block the app **drops the voice note and reruns from the photo alone**. Every Shield code is mapped to a clear message, and the weaver is never left on an error screen. |
| **Cost awareness** | `X-Prune-Feature-Id` (per feature) and hashed `X-Prune-Customer-Id` (per weaver, so customer budgets work). `X-Prune-Cache: exact` on the weave story. Vision uses `detail: low`. Pricing uses no AI at all. Costs come from `prune_metadata`, with a token estimate as fallback, and are shown **on every listing** and on **/spend**. Spend is capped twice: Prune's spend cap (429 `spend_cap`) and Bunakar's own `APP_DAILY_BUDGET_USD`. Both fall back to offline templates. |
| **A real product that works in the demo** | It runs end to end with no keys (demo mode), with keys (live), and against `scripts/mock-prune.mjs`. |

Remember to **send one real request** after adding your key, to unlock 30 days of Pro. Then screenshot *Dashboard → Requests* and the signed receipt for judging.

## Gnani Voice AI track

- **Speech-to-text:** Gnani Vachana `prisma-v3.0` (`POST api.vachana.ai/stt/v3`) handles Hindi, Bengali and English voice notes, plus `indic-auto`. The browser records with `MediaRecorder` and converts to **16 kHz mono WAV** on the device (`src/lib/client/audio.ts`), because Vachana doesn't list webm. Clips are capped at 28 s, under the 30 s REST limit.
- **Text-to-speech:** Gnani Timbre reads the listing summary and price back to the weaver in Hindi before publishing (`/api/tts`).
- **Odia:** Vachana doesn't support Odia yet (its 10 languages are bn, en, gu, hi, kn, ml, mr, pa, ta, te). Odia voice notes therefore use the browser's recogniser (`or-IN`), and the UI says so. When Gnani adds Odia, put `or-IN` in `GNANI_STT_LANGS`; no code change is needed.

---

## Credits

Sample photos from Wikimedia Commons:

- `sambalpuri-folded.jpg` and the derived `sambalpuri-studio.jpg`: [Sambalpuri1.jpg](https://commons.wikimedia.org/wiki/File:Sambalpuri1.jpg) by Nayansatya, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0). The studio version was made by this app (background removed, backdrop added).
- `bomkai-border.jpg`: [Bomkai.jpg](https://commons.wikimedia.org/wiki/File:Bomkai.jpg) by Nayansatya, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0)
- `sambalpuri-drape.jpg`: [Sambalpuri saree.jpg](https://commons.wikimedia.org/wiki/File:Sambalpuri_saree.jpg) by Rahul191313, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0), resized

