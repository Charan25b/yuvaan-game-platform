import type { Metadata, Viewport } from "next";
import dynamic from "next/dynamic";
import { Bricolage_Grotesque, IBM_Plex_Sans, JetBrains_Mono } from "next/font/google";
import type { ReactNode } from "react";
import { MockSessionProvider } from "@/mock-data/MockSessionContext";
import "@/styles/tokens.css";
import "@/styles/globals.css";
import "@/styles/animations.css";

const bricolageGrotesque = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
  display: "swap",
});

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  variable: "--font-ibm-plex-sans",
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
  themeColor: "#F8F7F2",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${bricolageGrotesque.variable} ${ibmPlexSans.variable} ${jetbrainsMono.variable}`}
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
