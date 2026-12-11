"use client";
import { useState } from "react";

/** Drag to compare the weaver's original photo with the studio shot. */
export function BeforeAfter({ before, after, alt }: { before: string; after: string; alt: string }) {
  const [pos, setPos] = useState(55);
  return (
    <div className="relative aspect-[4/5] w-full select-none overflow-hidden border-2 border-kala bg-kora">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={after} alt={alt} className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={before} alt="Original photo" className="absolute inset-0 h-full w-full object-cover" />
      </div>
      <div className="pointer-events-none absolute inset-y-0" style={{ left: `${pos}%` }}>
        <div className="pasapalli-sm h-full w-2 -translate-x-1/2" />
        <div className="condensed absolute top-1/2 grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center border-2 border-kala bg-kora-light text-sm font-extrabold">
          ⇆
        </div>
      </div>
      <span className="kicker pointer-events-none absolute left-0 top-0 bg-kala px-2.5 py-1.5 text-kora-light">Phone photo</span>
      <span className="kicker pointer-events-none absolute right-0 top-0 bg-rani px-2.5 py-1.5 text-white">Studio</span>
      <input
        type="range"
        min={0}
        max={100}
        value={pos}
        onChange={(e) => setPos(Number(e.target.value))}
        aria-label="Compare original and studio photo"
        className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
      />
    </div>
  );
}
