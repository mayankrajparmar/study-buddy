import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Toaster } from "sonner";
import { ServiceWorkerRegistrar } from "@/components/pwa/service-worker-registrar";
import { themeScript } from "@/components/theme/theme";
import "./globals.css";

// Fonts from The Programmer Bro design system, self-hosted (no external requests).
const montserrat = localFont({
  variable: "--font-montserrat",
  display: "swap",
  src: [
    { path: "../assets/fonts/montserrat-400.woff2", weight: "400", style: "normal" },
    { path: "../assets/fonts/montserrat-600.woff2", weight: "600", style: "normal" },
    { path: "../assets/fonts/montserrat-700.woff2", weight: "700", style: "normal" },
    { path: "../assets/fonts/montserrat-800.woff2", weight: "800", style: "normal" },
  ],
});

const sourceSans = localFont({
  variable: "--font-source-sans",
  display: "swap",
  src: [
    { path: "../assets/fonts/source-sans-3-400.woff2", weight: "400", style: "normal" },
    { path: "../assets/fonts/source-sans-3-400-italic.woff2", weight: "400", style: "italic" },
    { path: "../assets/fonts/source-sans-3-600.woff2", weight: "600", style: "normal" },
  ],
});

const jetbrainsMono = localFont({
  variable: "--font-jetbrains-mono",
  display: "swap",
  src: [{ path: "../assets/fonts/jetbrains-mono-400.woff2", weight: "400", style: "normal" }],
});

export const metadata: Metadata = {
  title: { default: "Study Buddy", template: "%s · Study Buddy" },
  description: "A study planner that won't let you skip.",
  applicationName: "Study Buddy",
  appleWebApp: { capable: true, title: "Study Buddy", statusBarStyle: "black-translucent" },
  icons: { apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: "#0a0a0a",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      data-theme="dark"
      suppressHydrationWarning
      className={`${montserrat.variable} ${sourceSans.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="bg-bg text-fg min-h-dvh">
        {children}
        <Toaster
          position="top-center"
          toastOptions={{
            className: "!bg-surface-raised !text-fg !border-line-strong !font-sans",
          }}
        />
        <ServiceWorkerRegistrar />
      </body>
    </html>
  );
}
