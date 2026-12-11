import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { StudioLoader } from "@/components/studio/StudioLoader";

export const metadata: Metadata = { title: "Studio — Bunakar" };

export default function StudioPage() {
  return (
    <>
      <SiteHeader active="studio" />
      <main className="flex-1">
        <StudioLoader />
      </main>
    </>
  );
}
