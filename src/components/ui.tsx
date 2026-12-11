import type { ButtonHTMLAttributes, ReactNode } from "react";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-3xl border border-line bg-card p-5 shadow-[0_1px_0_rgba(0,0,0,0.03)] sm:p-6 ${className}`}>{children}</section>;
}

export function StepHeader({ n, or, en, done, right }: { n: number; or: string; en: string; done?: boolean; right?: ReactNode }) {
  return (
    <div className="mb-4 flex items-start justify-between gap-3">
      <div className="flex items-center gap-3">
        <span
          className={`grid h-9 w-9 flex-none place-items-center rounded-full text-sm font-bold ${done ? "bg-leaf text-white" : "bg-kumkum text-white"}`}
          aria-hidden
        >
          {done ? "✓" : n}
        </span>
        <div className="leading-tight">
          <h2 className="text-lg font-semibold">{or}</h2>
          <p className="text-sm text-muted">{en}</p>
        </div>
      </div>
      {right}
    </div>
  );
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "soft"; size?: "md" | "lg" };
export function Button({ variant = "primary", size = "md", className = "", ...rest }: BtnProps) {
  const base = "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition disabled:cursor-not-allowed disabled:opacity-50";
  const sizes = { md: "px-4 py-2 text-sm", lg: "px-6 py-3.5 text-base" };
  const variants = {
    primary: "bg-kumkum text-white hover:bg-kumkum-deep",
    ghost: "border border-line bg-transparent text-ink hover:bg-line/50",
    soft: "bg-line/60 text-ink hover:bg-line",
  };
  return <button {...rest} className={`${base} ${sizes[size]} ${variants[variant]} ${className}`} />;
}

export function Chip({ children, tone = "default" }: { children: ReactNode; tone?: "default" | "good" | "warn" | "indigo" }) {
  const tones = {
    default: "bg-line/60 text-ink",
    good: "bg-leaf/10 text-leaf",
    warn: "bg-turmeric/20 text-[#7a5200]",
    indigo: "bg-indigo/10 text-indigo",
  };
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${tones[tone]}`}>{children}</span>;
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export const inputCls =
  "w-full rounded-xl border border-line bg-white px-3 py-2.5 text-[15px] outline-none transition placeholder:text-muted/60 focus:border-kumkum focus:ring-2 focus:ring-kumkum/15";
