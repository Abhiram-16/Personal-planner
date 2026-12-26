import type { Metadata, Viewport } from "next";
import { Urbanist } from "next/font/google";
import { themeCss } from "@/lib/theme";
import { LOOK_SCRIPT } from "@/lib/appearance";
import { THEME_SCRIPT } from "@/lib/theme-pref";
import "./globals.css";

const urbanist = Urbanist({
  variable: "--font-urbanist",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Summit",
  description: "A calm daily planner for building discipline across every area of life.",
  applicationName: "Summit",
  // Opened from the home screen or the Dock, it runs in its own window.
  appleWebApp: { capable: true, title: "Summit", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f3ee" },
    { media: "(prefers-color-scheme: dark)", color: "#141110" },
  ],
};

// The theme and look scripts set data-theme, data-palette and friends on
// <html> before the first paint, so the server's markup and the browser's
// differ there on purpose.
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${urbanist.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <style dangerouslySetInnerHTML={{ __html: themeCss() }} />
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: LOOK_SCRIPT }} />
      </head>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
