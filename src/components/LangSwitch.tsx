"use client";

import { useState, type ReactNode } from "react";

/** Renders both languages server-side; this just toggles which one is visible. */
export function LangSwitch({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<"en" | "hi">("en");
  return (
    <div data-lang={lang} className="group/lang">
      <div className="mb-5 inline-flex border-2 border-kala text-sm" role="tablist" aria-label="Language">
        {(["en", "hi"] as const).map((l) => (
          <button
            key={l}
            role="tab"
            aria-selected={lang === l}
            onClick={() => setLang(l)}
            className={`px-3 py-1 font-semibold ${lang === l ? "bg-kala text-kora-light" : "text-kala"}`}
          >
            {l === "en" ? "English" : "हिन्दी"}
          </button>
        ))}
      </div>
      {children}
    </div>
  );
}

export function En({ children }: { children: ReactNode }) {
  return <div className="group-data-[lang=hi]/lang:hidden">{children}</div>;
}

export function Hi({ children }: { children: ReactNode }) {
  return (
    <div lang="hi" className="hidden group-data-[lang=hi]/lang:block">
      {children}
    </div>
  );
}
