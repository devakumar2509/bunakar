"use client";

import { useState } from "react";

export function CopyUpi({ upiId }: { upiId: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={() =>
        void navigator.clipboard?.writeText(upiId).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        })
      }
      className="mt-2 max-w-full truncate border border-kala/40 bg-white px-2 py-1 font-mono text-xs hover:border-kala"
      title="Copy UPI ID"
    >
      {copied ? "Copied" : upiId}
    </button>
  );
}
