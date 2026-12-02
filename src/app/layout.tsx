import type { Metadata, Viewport } from "next";
import dynamic from "next/dynamic";
import { JetBrains_Mono, Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
import type { ReactNode } from "react";
import { MockSessionProvider } from "@/mock-data/MockSessionContext";
import "@/styles/tokens.css";
import "@/styles/globals.css";
import "@/styles/animations.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const DevStateSwitcher =
  process.env.NODE_ENV === "development"
    ? dynamic(() =>
        import("@/components/dev/DevStateSwitcher").then((mod) => mod.DevStateSwitcher)
      )
    : null;

export const metadata: Metadata = {
  title: "Yuvaan 2027 — Game Platform",
  description:
    "Interactive campus quest and gaming platform for Yuvaan 2027 at IIIT Guwahati.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0d1021",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body>
        <MockSessionProvider>
          {children}
          {DevStateSwitcher ? <DevStateSwitcher /> : null}
        </MockSessionProvider>
      </body>
    </html>
  );
}
