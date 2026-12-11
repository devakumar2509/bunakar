import type { Metadata, Viewport } from "next";
import { Anek_Devanagari, Anek_Latin, Anek_Odia, Noto_Serif_Oriya, Tiro_Devanagari_Hindi } from "next/font/google";
import "./globals.css";

// Ek Type's Anek superfamily (an Indian type foundry) for Latin, Odia and
// Devanagari, so all three scripts share one voice. Width axis = condensed
// poster headlines. Tiro + Noto Serif Oriya for the weave stories.
const anekLatin = Anek_Latin({ variable: "--font-anek-latin", subsets: ["latin"], axes: ["wdth"] });
const anekOdia = Anek_Odia({ variable: "--font-anek-odia", subsets: ["oriya"], axes: ["wdth"] });
const anekDeva = Anek_Devanagari({ variable: "--font-anek-deva", subsets: ["devanagari"], axes: ["wdth"] });
const tiro = Tiro_Devanagari_Hindi({ variable: "--font-tiro", subsets: ["latin", "devanagari"], weight: "400", style: ["normal", "italic"] });
const serifOdia = Noto_Serif_Oriya({ variable: "--font-serif-odia", subsets: ["oriya"] });

export const metadata: Metadata = {
  title: "Bunakar — from loom to listing",
  description:
    "A weaver snaps a photo and speaks in Odia. Bunakar weaves it into a studio product shot, an English + Hindi listing with the weave's story, a fair price and a UPI shop page.",
};

export const viewport: Viewport = { themeColor: "#161413", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${anekLatin.variable} ${anekOdia.variable} ${anekDeva.variable} ${tiro.variable} ${serifOdia.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
