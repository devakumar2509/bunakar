import "server-only";
import QRCode from "qrcode";
import { MATERIAL_NAMES, PRODUCT_NAMES, inr } from "../i18n";
import type { Listing } from "../types";
import { upiUri } from "../upi";
import { WEAVE_BY_ID } from "../weaves";

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const paras = (s: string) =>
  s
    .split(/\n{2,}/)
    .map((p) => `<p>${esc(p.trim())}</p>`)
    .join("");

export function listingUpi(l: Listing): string {
  return upiUri({ vpa: l.weaver.upiId, name: l.weaver.name, amount: l.price, note: l.title.en.slice(0, 60), ref: l.slug });
}

export async function qrSvg(text: string, dark = "#161413"): Promise<string> {
  return QRCode.toString(text, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark, light: "#ffffff" } });
}

/**
 * A single self-contained HTML file (image + QR inlined) the weaver can
 * share on WhatsApp, host on any static host, or open offline.
 */
export async function renderStaticPage(l: Listing, image: Buffer, imageMime: string, pageUrl?: string): Promise<string> {
  const w = WEAVE_BY_ID[l.product.weave];
  const upi = listingUpi(l);
  const qr = await qrSvg(upi);
  const img = `data:${imageMime};base64,${image.toString("base64")}`;
  const meta = [PRODUCT_NAMES[l.product.type].en, MATERIAL_NAMES[l.product.material].en, l.product.labourDays ? `${l.product.labourDays} days on the loom` : null]
    .filter(Boolean)
    .join(" · ");
  const hiBlock = l.description.hi
    ? `<section lang="hi" class="hi"><h3>${esc(l.title.hi)}</h3>${paras(l.description.hi)}${l.story.hi ? `<h4>बुनाई की कहानी</h4>${paras(l.story.hi)}` : ""}</section>`
    : "";

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(l.title.en)} — ${esc(l.weaver.name)}</title>
<meta name="description" content="${esc(l.description.en.slice(0, 160))}">
<meta property="og:title" content="${esc(l.title.en)}"><meta property="og:description" content="${esc(l.description.en.slice(0, 160))}">
<style>
:root{--kala:#161413;--kora:#ece7dc;--kora-l:#f6f3ec;--rani:#d0145a;--suga:#19804a;--muted:#5f5950}
*{box-sizing:border-box}body{margin:0;background:var(--kora);color:var(--kala);font:17px/1.6 system-ui,-apple-system,"Segoe UI","Noto Sans","Noto Sans Devanagari","Noto Sans Oriya",sans-serif}
.checks{height:8px;background:repeating-conic-gradient(var(--kala) 0 25%,var(--kora-l) 0 50%) 0 0/8px 8px}
.kumbha{height:14px;background:linear-gradient(135deg,transparent 50%,var(--rani) 50%) 0 0/14px 14px repeat-x,linear-gradient(225deg,transparent 50%,var(--rani) 50%) 0 0/14px 14px repeat-x}
header{background:var(--kala);color:var(--kora-l)}header .in{max-width:980px;margin:0 auto;padding:12px 16px;font-weight:800;text-transform:uppercase;letter-spacing:.02em}
main{max-width:980px;margin:0 auto;padding:24px 16px 48px}
.grid{display:grid;gap:32px}@media(min-width:820px){.grid{grid-template-columns:1.1fr 1fr}}
.photo{border:2px solid var(--kala);background:var(--kora-l);box-shadow:8px 8px 0 var(--rani)}.photo img{width:100%;display:block}
.kicker{color:var(--rani);font-weight:700;letter-spacing:.16em;text-transform:uppercase;font-size:12px}
h1{font-size:34px;line-height:1.05;margin:6px 0 8px;text-transform:uppercase;font-weight:800}h3{margin:0 0 6px;text-transform:uppercase}h4{margin:18px 0 6px}
.meta{color:var(--muted);font-size:14px}.price{font-size:40px;font-weight:800;margin:14px 0}
.pay{border:2px solid var(--suga);background:#fff}.pay .row{display:flex;gap:16px;align-items:center;padding:14px}
.pay svg{width:132px;height:132px;flex:none}.btn{display:block;text-align:center;background:var(--suga);color:#fff;text-decoration:none;padding:12px 16px;font-weight:800;text-transform:uppercase;letter-spacing:.04em}
ul{padding-left:18px}.card{background:var(--kora-l);border:2px solid var(--kala);padding:18px;margin-top:18px}
.story{background:var(--kala);color:var(--kora-l);border:2px solid var(--kala);margin-top:28px}.story .in{padding:20px 22px;font-family:Georgia,"Noto Serif Oriya","Noto Serif Devanagari",serif;font-size:18px}
.hi{margin-top:18px}.foot{margin-top:28px;color:var(--muted);font-size:13px;text-align:center}
</style></head><body><header><div class="in">${esc(l.weaver.name)}&#39;s loom · ${esc([l.weaver.village, "Odisha"].filter(Boolean).join(", "))}</div><div class="checks"></div></header><main>
<div class="grid">
<div class="photo"><img src="${img}" alt="${esc(l.title.en)}"></div>
<div>
<div class="kicker">${esc(w.name.en)} · ${esc(w.region.en.split("—")[0].trim())}</div>
<h1>${esc(l.title.en)}</h1>
<div class="meta">${esc(meta)}</div>
<div class="price">${inr(l.price)}</div>
<div class="pay"><div class="row">${qr}<div><strong>Pay ${esc(l.weaver.name)} directly with any UPI app</strong><div class="meta">${esc(l.weaver.upiId)}</div></div></div><a class="btn" href="${esc(upi)}">Pay ${inr(l.price)} with UPI</a></div>
${paras(l.description.en)}
<ul>${l.highlights.en.map((h) => `<li>${esc(h)}</li>`).join("")}</ul>
</div></div>
<div class="story"><div class="kumbha"></div><div class="in"><div class="kicker">The story of the weave · ${esc(w.name.or)}</div>${paras(l.story.en)}</div></div>
<div class="card"><h3>Woven by ${esc(l.weaver.name)}</h3><div class="meta">${esc([l.weaver.village, l.weaver.district, "Odisha"].filter(Boolean).join(", "))}</div><p class="meta">Care: ${esc(l.care.en)}</p></div>
${hiBlock}
<div class="foot">Woven with Bunakar — storefronts for Odisha's handloom weavers${pageUrl ? ` · <a href="${esc(pageUrl)}">${esc(pageUrl)}</a>` : ""}</div>
</main></body></html>`;
}
