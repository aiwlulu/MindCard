import React from "react";
import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import ToastProvider from "@/components/ToastProvider";
import Nav from "@/components/Navigation";
import AuthContextProvider from "@/lib/store/auth-context";
import { MindmapProvider } from "@/lib/store/mindmap-context";
import { ThemeProvider } from "@/lib/store/theme-context";
import ProtectedRoute from "@/components/ProtectedRoute";
import { THEME_BOOT_SCRIPT } from "@/lib/theme";
import { OG_IMAGE, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";

// Self-hosted Figtree (OFL, app/fonts/figtree/OFL.txt): same Latin type on every OS.
// Chinese keeps the system face from --font-sans.
const figtree = localFont({
  src: "./fonts/figtree/figtree-latin-wght-normal.woff2",
  weight: "300 900",
  style: "normal",
  display: "swap",
  variable: "--font-figtree",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    url: "/",
    images: [OG_IMAGE],
  },
  twitter: { card: "summary_large_image", images: [OG_IMAGE.url] },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={figtree.variable}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <body suppressHydrationWarning={true}>
        {/* Applies the saved theme before first paint to avoid a flash. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
        <ThemeProvider>
          <AuthContextProvider>
            <MindmapProvider>
              <ToastProvider />
              <Nav />
              <ProtectedRoute>{children}</ProtectedRoute>
            </MindmapProvider>
          </AuthContextProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
