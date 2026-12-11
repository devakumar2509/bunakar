"use client";

import { useState, type ReactNode } from "react";

/** Renders both languages server-side; this just toggles which one is visible. */
export function LangSwitch({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<"en" | "hi">("en");
  return (
    <div data-lang={lang} className="group/lang">
      <div className="mb-4 inline-flex rounded-full bg-line/60 p-1 text-sm" role="tablist" aria-label="Language">
        {(["en", "hi"] as const).map((l) => (
          <button
            key={l}
            role="tab"
            aria-selected={lang === l}
            onClick={() => setLang(l)}
            className={`rounded-full px-3 py-1 font-medium ${lang === l ? "bg-white shadow" : "text-muted"}`}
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
