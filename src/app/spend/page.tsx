import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { countListings } from "@/lib/server/listings";
import { USD_INR, summary } from "@/lib/server/ledger";
import { MODEL_TEXT, MODEL_VISION, PRUNE_BASE_URL, pruneConfigured } from "@/lib/server/prune";
import { gnaniConfigured } from "@/lib/server/gnani";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "AI ledger — Bunakar" };

const rupees = (usd: number, digits = 2) => `₹${(usd * USD_INR).toFixed(digits)}`;
const usd = (v: number) => `$${v.toFixed(v < 0.01 ? 5 : 3)}`;

const FEATURES: Record<string, string> = {
  product_vision: "Product vision",
  listing_copy: "Listing copy (EN + HI)",
  weave_story: "Weave story (cached)",
  speech_to_text: "Gnani speech-to-text",
  text_to_speech: "Gnani text-to-speech",
};

function Kpi({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="border-2 border-kala bg-kora-light p-5">
      <div className="kicker text-muted">{label}</div>
      <div className="display mt-2 text-5xl tabular-nums">{value}</div>
      {sub && <div className="mt-0.5 text-sm text-muted">{sub}</div>}
    </div>
  );
}

export default async function SpendPage() {
  const s = await summary(await countListings());
  const prunePaidCalls = s.recent.length ? s.liveCalls : 0;
  const perListing = s.listings ? s.totalUsd / s.listings : 0;
  const budgetPct = Math.min(100, (s.todayUsd / s.budgetUsd) * 100);
  const maxFeature = Math.max(0.000001, ...s.byFeature.map((f) => f.usd));
  const configured = pruneConfigured();

  return (
    <>
      <SiteHeader active="spend" />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-20 pt-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="kicker text-rani">Every paisa the AI costs</div>
            <h1 className="display mt-1 text-5xl uppercase sm:text-6xl">
              <span lang="or">ଖାତା</span> · AI ledger
            </h1>
            <p className="mt-1 text-muted">Every AI call Bunakar makes, what it cost, and what Prune blocked or cached.</p>
          </div>
          <div className="text-right text-sm text-muted">
            {configured ? (
              <>
                Live via <span className="font-mono">{PRUNE_BASE_URL}</span>
                <br />
                vision <span className="font-mono">{MODEL_VISION}</span> · text <span className="font-mono">{MODEL_TEXT}</span>
              </>
            ) : (
              <>Demo mode — set PRUNE_API_KEY to go live</>
            )}
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Kpi label="Cost per listing" value={rupees(perListing, 3)} sub={`${usd(perListing)} · ${s.listings} listings`} />
          <Kpi label="Spent today" value={rupees(s.todayUsd)} sub={`of ${rupees(s.budgetUsd, 0)} app budget`} />
          <Kpi label="AI calls" value={String(s.calls)} sub={`${prunePaidCalls} live via Prune`} />
          <Kpi label="Cache hits · blocked" value={`${s.cacheHits} · ${s.blocked}`} sub={s.savedUsd ? `Prune saved ${usd(s.savedUsd)}` : "Shield + cache events"} />
        </div>

        <div className="mt-4 border-2 border-kala bg-kora-light p-5">
          <div className="flex items-center justify-between text-sm">
            <span className="font-semibold">Today vs Bunakar&apos;s daily budget</span>
            <span className="tabular-nums text-muted">
              {usd(s.todayUsd)} / {usd(s.budgetUsd)}
            </span>
          </div>
          <div className="mt-2 h-4 border-2 border-kala bg-white">
            <div className={`h-full ${budgetPct > 85 ? "bg-rani" : "bg-suga"}`} style={{ width: `${Math.max(1, budgetPct)}%` }} />
          </div>
          <p className="mt-2 text-xs text-muted">
            Two layers of protection: Bunakar stops calling the AI once its own daily budget is used (APP_DAILY_BUDGET_USD), and Prune&apos;s spend cap rejects
            calls with <span className="font-mono">429 spend_cap</span>. Either way the weaver still gets a listing from offline templates.
          </p>
        </div>

        <div className="mt-6 grid gap-5 lg:grid-cols-2">
          <section className="border-2 border-kala bg-kora-light p-5">
            <h2 className="condensed text-2xl font-extrabold uppercase">By feature</h2>
            <p className="text-xs text-muted">Tagged with the X-Prune-Feature-Id header</p>
            <ul className="mt-3 grid gap-3">
              {s.byFeature.length === 0 && <li className="text-sm text-muted">No calls yet — create a listing in the studio.</li>}
              {s.byFeature.map((f) => (
                <li key={f.feature}>
                  <div className="flex justify-between text-sm">
                    <span>{FEATURES[f.feature] ?? f.feature}</span>
                    <span className="tabular-nums text-muted">
                      {f.calls} calls · {f.tokens.toLocaleString()} tok · {rupees(f.usd, 3)}
                    </span>
                  </div>
                  <div className="mt-1 h-2.5 bg-kala/10">
                    <div className="h-full bg-rani" style={{ width: `${Math.max(2, (f.usd / maxFeature) * 100)}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className="border-2 border-kala bg-kora-light p-5">
            <h2 className="condensed text-2xl font-extrabold uppercase">By weaver</h2>
            <p className="text-xs text-muted">Hashed id sent as X-Prune-Customer-Id, so Prune can cap any one account</p>
            <table className="mt-3 w-full text-sm">
              <tbody>
                {s.byWeaver.slice(0, 8).map((w) => (
                  <tr key={w.weaverId} className="border-t border-line/70">
                    <td className="py-1.5 font-mono text-xs">{w.weaverId}</td>
                    <td className="py-1.5 text-right tabular-nums text-muted">{w.calls} calls</td>
                    <td className="py-1.5 text-right tabular-nums">{rupees(w.usd, 3)}</td>
                  </tr>
                ))}
                {s.byWeaver.length === 0 && (
                  <tr>
                    <td className="text-muted">No weavers yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
            {s.shieldCodes.length > 0 && (
              <div className="mt-4">
                <h3 className="kicker text-muted">Prune Shield events</h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  {s.shieldCodes.map((c) => (
                    <span key={c.code} className="border border-haldi bg-haldi/15 px-2 py-0.5 font-mono text-xs">
                      {c.code} × {c.count}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>

        <section className="mt-6 overflow-hidden border-2 border-kala bg-kora-light">
          <div className="p-5 pb-2">
            <h2 className="condensed text-2xl font-extrabold uppercase">Recent calls</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead className="kicker bg-kala text-left text-kora-light">
                <tr>
                  <th className="px-5 py-2">Time</th>
                  <th className="px-2 py-2">Feature</th>
                  <th className="px-2 py-2">Model</th>
                  <th className="px-2 py-2 text-right">Tokens</th>
                  <th className="px-2 py-2 text-right">Cost</th>
                  <th className="px-2 py-2">Status</th>
                  <th className="px-5 py-2">Receipt</th>
                </tr>
              </thead>
              <tbody>
                {s.recent.map((e) => (
                  <tr key={e.id} className="border-t border-line/70">
                    <td className="px-5 py-2 tabular-nums text-muted">{new Date(e.at).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</td>
                    <td className="px-2 py-2">{FEATURES[e.feature] ?? e.feature}</td>
                    <td className="px-2 py-2 font-mono text-xs">
                      {e.routedModel && e.routedModel !== e.model ? `${e.model} → ${e.routedModel}` : e.model}
                    </td>
                    <td className="px-2 py-2 text-right tabular-nums">{(e.promptTokens + e.completionTokens).toLocaleString()}</td>
                    <td className="px-2 py-2 text-right tabular-nums">
                      {rupees(e.costUsd, 4)}
                      {e.costSource === "estimate" && <span className="text-muted"> est</span>}
                    </td>
                    <td className="px-2 py-2">
                      {e.status === "blocked" ? (
                        <span className="border border-haldi bg-haldi/15 px-2 py-0.5 font-mono text-xs">{e.shieldCode}</span>
                      ) : e.status === "error" ? (
                        <span className="border border-rani px-2 py-0.5 font-mono text-xs text-rani">{e.shieldCode || "error"}</span>
                      ) : e.cacheHit ? (
                        <span className="border border-suga px-2 py-0.5 text-xs text-suga">cache hit</span>
                      ) : e.status === "demo" ? (
                        <span className="text-xs text-muted">offline</span>
                      ) : (
                        <span className="text-xs text-suga">ok · {e.via}</span>
                      )}
                    </td>
                    <td className="px-5 py-2 font-mono text-xs text-muted">{e.receipt ? `${e.receipt}…` : "—"}</td>
                  </tr>
                ))}
                {s.recent.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-5 py-6 text-center text-muted">
                      No AI calls yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="mt-6 grid gap-5 lg:grid-cols-2">
          <div className="border-2 border-kala bg-kora-light p-5 text-sm leading-relaxed">
            <h2 className="condensed text-2xl font-extrabold uppercase">How Bunakar uses Prune</h2>
            <ul className="mt-2 grid gap-1.5">
              <li>• One base URL (<span className="font-mono">api.withprune.com/v1</span>) with the OpenAI SDK; no provider key in this app.</li>
              <li>• <span className="font-mono">X-Prune-Injection: block</span>: the weaver&apos;s voice note is untrusted input, so Shield blocks injection attempts.</li>
              <li>• <span className="font-mono">X-Prune-Feature-Id</span> + <span className="font-mono">X-Prune-Customer-Id</span>: per-feature and per-weaver cost.</li>
              <li>• <span className="font-mono">X-Prune-Cache: exact</span> on the weave story; every Sambalpuri listing after the first reuses it.</li>
              <li>• Pricing runs on rules, and the cheap vision call uses <span className="font-mono">detail: low</span>.</li>
              <li>• Shield codes (spend_cap, prompt_injection, rate_limit…) fall back to offline templates instead of an error screen.</li>
            </ul>
          </div>
          <div className="border-2 border-kala bg-kora-light p-5 text-sm leading-relaxed">
            <h2 className="condensed text-2xl font-extrabold uppercase">Voice (Gnani)</h2>
            <p className="mt-2">
              {gnaniConfigured() ? "Connected." : "Not configured: browser speech recognition is used."} Gnani Vachana transcribes Hindi, Bengali and English voice notes and reads the
              listing back in Hindi. It doesn&apos;t support Odia yet, so Odia voice notes use the browser&apos;s recogniser. Adding
              <span className="font-mono"> or-IN</span> to GNANI_STT_LANGS switches Odia over once Gnani supports it.
            </p>
          </div>
        </section>
      </main>
    </>
  );
}
