/** UPI deep-link helpers (NPCI `upi://pay` URI scheme). */

const VPA_RE = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z][a-zA-Z0-9.\-]{1,64}$/;

export function isValidVpa(vpa: string): boolean {
  return VPA_RE.test(vpa.trim());
}

export function upiUri(opts: { vpa: string; name: string; amount?: number; note?: string; ref?: string }): string {
  const params = new URLSearchParams();
  params.set("pa", opts.vpa.trim());
  params.set("pn", opts.name.trim().slice(0, 50) || "Weaver");
  if (opts.amount && opts.amount > 0) params.set("am", opts.amount.toFixed(2));
  params.set("cu", "INR");
  if (opts.note) params.set("tn", opts.note.slice(0, 80));
  if (opts.ref) params.set("tr", opts.ref.slice(0, 35));
  // URLSearchParams encodes spaces as '+', which some UPI apps show literally.
  // Keep '@' literal in the VPA: some UPI apps don't decode %40.
  return `upi://pay?${params.toString().replace(/\+/g, "%20").replace(/%40/g, "@")}`;
}
