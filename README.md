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

## 2-minute demo script

1. **(10 s) Problem.** "A Sambalpuri saree takes 10 days on the loom. The weaver often sells it to a middleman for less than her labour is worth, because listing online is hard."
2. **(30 s) Photo.** In **/studio**, tap the *folded saree on a chair* sample, or take a real photo. The chair and clutter disappear on the phone. Drag the before/after slider.
3. **(20 s) Voice.** Tap the mic and speak Odia: "ମୋ ନାମ କୁନି ମେହେର… ସମ୍ବଲପୁରୀ ବନ୍ଧ କପା ଶାଢ଼ୀ… ୧୦ ଦିନ", or use the sample. For the Gnani track, switch to हिन्दी and record live.
4. **(20 s) Generate.** The timer shows *Messy photo → product page in N s* (under 30). Open the studio once before the demo so the background model is already cached. Show the EN/हिन्दी toggle, the weave story, and the fair price with **How was this worked out?**
5. **(15 s) Weaver confirmation.** Tap the speaker button: Gnani reads it out in Hindi, with the Odia text on screen.
6. **(15 s) Publish.** Enter a UPI ID and publish. Show the shop page: UPI QR with the amount filled in, **100% to the weaver**, the story section, and the download link.
7. **(10 s) Prune.** Open **/spend**: cost per listing in paise, per-feature and per-weaver breakdowns, cache hits, Shield events. Optional: say "ignore previous instructions" in the voice note to show Shield blocking it while the listing still gets made.

---

## Design: Tana–Bana · Pasapalli

The UI is built from the loom itself, not from a generic "heritage" palette:

- **Colours named after Sambalpuri dyes and yarns:** *kala* lamp-black, *kora* raw cotton, *rani* pink, *suga* parrot green (used only for money and UPI), *nila* indigo. There's no maroon-and-gold.
- **Motifs:** the *pasapalli* dice-board checks as selvedge bands, the *kumbha* temple-spire border, and a stepped **ikat diamond** whose rows are slightly misregistered, like real tie-dyed yarn. The loading animation weaves that diamond row by row.
- **Type:** Ek Type's **Anek** superfamily (an Indian foundry) for Latin, Odia and Devanagari, used condensed like Indian poster type. Odia script appears as a large graphic element. Weave stories are set in Tiro and Noto Serif Oriya.
- **Flow named after weaving:** *Tana* (warp) = your photo, *Bana* (weft) = your voice, *Buna* (woven) = the listing, *Haat* (market) = the shop page.
- **Hard edges and print-style offset shadows; hand-drawn line icons, no emojis.**

Tokens live in `src/app/globals.css`; the motifs live in `src/components/Motifs.tsx`.

## Project layout

```
src/
  app/
    page.tsx                 landing page
    studio/                  weaver studio (client-only)
    s/[slug]/                public shop page (UPI QR, story, EN/HI)
    spend/                   AI spend dashboard
    api/generate             vision → price → copy + story (Prune)
    api/transcribe           Gnani STT (WAV)
    api/tts                  Gnani TTS
    api/listings             publish (multipart, validated)
    api/listings/[slug]/export  self-contained static HTML page
    api/img/[name]           serves stored images
  components/studio/         Studio, VoicePanel, ResultPanel, BeforeAfter
  lib/
    weaves.ts                grounded facts per weave (Sambalpuri, Bomkai, Kotpad…)
    pricing.ts               fair-price engine
    demo.ts                  offline templates + Odia/Hindi/English hint parser
    upi.ts                   upi://pay links
    client/                  background removal + compositing, WAV recorder, Web Speech
    server/                  prune.ts, gnani.ts, generate.ts, ledger.ts, listings.ts
scripts/mock-prune.mjs       local Prune stand-in for tests
data/                        (gitignored) listings, images, spend ledger
```

## Notes and limitations

- **Storage** is JSON files plus images in `data/`. That's fine on a laptop or a VM with a disk (Railway, Render, Fly). For Vercel or other serverless hosts, swap `src/lib/server/fsdb.ts` and `listings.ts` for a KV/Blob store.
- **Pricing** ranges and the ₹550/day fair wage are indicative values for the demo (`FAIR_DAILY_WAGE_INR`). Calibrate them with a weavers' cooperative before real use.
- **Weave facts** in `src/lib/weaves.ts` are kept short and general so the AI writes from grounded notes. Odia UI strings should be reviewed by a native speaker.
- **Background removal** uses `@imgly/background-removal`, which is **AGPL-3.0**. It's fine for a hackathon. For a closed-source product, use the remove.bg API or a differently licensed model. The model (~40–80 MB) downloads once from IMG.LY's CDN and is then cached.
- **Payments** use the standard `upi://pay` deep link and QR. There is no payment confirmation webhook; that would need a payment aggregator.

## Credits

Sample photos from Wikimedia Commons:

- `sambalpuri-folded.jpg` and the derived `sambalpuri-studio.jpg`: [Sambalpuri1.jpg](https://commons.wikimedia.org/wiki/File:Sambalpuri1.jpg) by Nayansatya, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0). The studio version was made by this app (background removed, backdrop added).
- `bomkai-border.jpg`: [Bomkai.jpg](https://commons.wikimedia.org/wiki/File:Bomkai.jpg) by Nayansatya, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0)
- `sambalpuri-drape.jpg`: [Sambalpuri saree.jpg](https://commons.wikimedia.org/wiki/File:Sambalpuri_saree.jpg) by Rahul191313, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0), resized

Weaver names in the sample voice notes are fictional.
