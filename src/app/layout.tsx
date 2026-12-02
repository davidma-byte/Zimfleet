import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import { SwRegister } from "@/components/PwaBits";
import { DemoStrip } from "@/components/DemoStrip";

// Fonts live in src/fonts so the app never needs the internet to draw its text.
const inter = localFont({
  src: "../fonts/inter-latin-wght-normal.woff2",
  variable: "--font-inter",
  weight: "100 900",
  display: "swap",
});
const grotesk = localFont({
  src: [
    { path: "../fonts/space-grotesk-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "../fonts/space-grotesk-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-grotesk",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ZimFleet",
  description: "Fleet dispatch, proof of delivery and trip profit for Zimbabwean operators.",
  applicationName: "ZimFleet",
  appleWebApp: { capable: true, title: "ZimFleet", statusBarStyle: "black-translucent" },
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: "#15181E",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${grotesk.variable}`}>
      <body>
        <StoreProvider>
          <DemoStrip />
          {children}
        </StoreProvider>
        <SwRegister />
      </body>
    </html>
  );
}
