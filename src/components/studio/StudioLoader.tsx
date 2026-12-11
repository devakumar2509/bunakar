"use client";

import dynamic from "next/dynamic";
import { IkatDiamond } from "../Motifs";

/**
 * The studio is camera/mic/WASM heavy and reads browser-only APIs, so it is
 * rendered on the client only.
 */
const Studio = dynamic(() => import("./Studio").then((m) => m.Studio), {
  ssr: false,
  loading: () => (
    <div className="mx-auto grid w-full max-w-6xl place-items-center px-4 py-24">
      <IkatDiamond size={11} cell={6} animated />
      <p className="kicker mt-4 text-muted">Setting up the loom…</p>
    </div>
  ),
});

export function StudioLoader() {
  return <Studio />;
}
