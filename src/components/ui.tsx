import type { ButtonHTMLAttributes, ReactNode } from "react";
import { IkatDiamond } from "./Motifs";

/** A woven panel: hard black edge with a checked selvedge along the top. */
export function Card({ children, className = "", selvedge = true }: { children: ReactNode; className?: string; selvedge?: boolean }) {
  return <section className={`panel ${selvedge ? "panel-selvedge pt-8" : "pt-5"} px-5 pb-5 sm:px-6 sm:pb-6 ${className}`}>{children}</section>;
}

/** Step header: loom term (Tana / Bana / Buna) + Odia instruction + English. */
export function StepHeader({ n, loom, or, en, done, right }: { n: number; loom?: string; or: string; en: string; done?: boolean; right?: ReactNode }) {
  return (
    <div className="mb-5 flex items-start justify-between gap-3">
      <div className="flex items-start gap-3">
        <span className="relative grid h-12 w-12 flex-none place-items-center bg-kala text-kora-light" aria-hidden>
          {done ? (
            <svg viewBox="0 0 24 24" className="h-6 w-6 text-suga">
              <path d="M4 12l5 5L20 6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="square" />
            </svg>
          ) : (
            <span className="condensed text-2xl font-extrabold">{String(n).padStart(2, "0")}</span>
          )}
        </span>
        <div className="leading-tight">
          {loom && <div className="kicker text-rani">{loom}</div>}
          <h2 className="text-xl font-bold" lang="or">
            {or}
          </h2>
          <p className="text-sm text-muted">{en}</p>
        </div>
      </div>
      {right}
    </div>
  );
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "soft" | "rani"; size?: "md" | "lg" };
export function Button({ variant = "primary", size = "md", className = "", ...rest }: BtnProps) {
  const base = "inline-flex items-center justify-center gap-2 font-semibold transition disabled:cursor-not-allowed disabled:opacity-45";
  const sizes = { md: "px-4 py-2 text-sm", lg: "px-6 py-4 text-lg condensed uppercase tracking-wide" };
  const variants = {
    primary: "btn-print border-2 border-kala bg-kala text-kora-light",
    rani: "border-2 border-kala bg-rani text-white hover:bg-rani-deep",
    ghost: "border-2 border-kala bg-transparent text-kala hover:bg-kala hover:text-kora-light",
    soft: "border-2 border-transparent bg-kala/8 text-kala hover:border-kala",
  };
  return <button {...rest} className={`${base} ${sizes[size]} ${variants[variant]} ${className}`} />;
}

export function Chip({ children, tone = "default" }: { children: ReactNode; tone?: "default" | "good" | "warn" | "nila" | "rani" }) {
  const tones = {
    default: "border-kala/25 text-kala",
    good: "border-suga bg-suga/10 text-suga",
    warn: "border-haldi bg-haldi/15 text-kala",
    nila: "border-nila bg-nila/10 text-nila",
    rani: "border-rani bg-rani/10 text-rani-deep",
  };
  return <span className={`inline-flex items-center gap-1 border px-2 py-0.5 text-xs font-semibold ${tones[tone]}`}>{children}</span>;
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-semibold">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

/** Small ikat diamond used as a list bullet. */
export function Bullet() {
  return <IkatDiamond size={5} cell={2.4} jitter={false} className="mt-1.5 flex-none" />;
}

export const inputCls =
  "w-full border-2 border-kala/80 bg-white px-3 py-2.5 text-[16px] outline-none transition placeholder:text-muted/60 focus:border-rani focus:shadow-[3px_3px_0_0_var(--rani)]";
