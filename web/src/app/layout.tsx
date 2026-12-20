import "./globals.css"; // first: declares the cascade-layer order

import type { Metadata } from "next";
import { Atkinson_Hyperlegible_Mono, Host_Grotesk } from "next/font/google";
import { Theme } from "@astryxdesign/core/theme";
import { defaultThemeSlug, themes } from "../astryx-themes";
import { SnapshotBanner } from "@/components/SnapshotBanner";
import { TopBar } from "@/components/TopBar";

const host = Host_Grotesk({ variable: "--font-host", subsets: ["latin"], weight: ["400", "500"] });
const atkinson = Atkinson_Hyperlegible_Mono({ variable: "--font-atkinson", subsets: ["latin"], weight: ["400", "500"] });

export const metadata: Metadata = {
  title: "Argus: real-time payment fraud detection",
  description:
    "A live, explainable fraud detection system: streaming features, LightGBM, conformal decisions, SHAP reason codes and drift monitoring.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${host.variable} ${atkinson.variable}`}>
      <body>
        <Theme theme={themes[defaultThemeSlug]} mode="dark">
          <TopBar />
          <main className="container flex flex-col gap-8 pb-16 pt-8"><SnapshotBanner />{children}</main>
        </Theme>
      </body>
    </html>
  );
}
