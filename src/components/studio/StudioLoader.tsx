"use client";

import dynamic from "next/dynamic";

/**
 * The studio is camera/mic/WASM heavy and reads browser-only APIs, so it is
 * rendered on the client only.
 */
const Studio = dynamic(() => import("./Studio").then((m) => m.Studio), {
  ssr: false,
  loading: () => (
    <div className="mx-auto w-full max-w-6xl px-4 pt-6">
      <div className="shimmer h-10 w-72 rounded-xl" />
      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <div className="shimmer h-96 rounded-3xl" />
        <div className="shimmer h-96 rounded-3xl" />
      </div>
    </div>
  ),
});

export function StudioLoader() {
  return <Studio />;
}
