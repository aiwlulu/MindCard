import React from "react";
import localFont from "next/font/local";
import "./globals.css";
import Head from "./head";
import ToastProvider from "@/components/ToastProvider";
import Nav from "@/components/Navigation";
import AuthContextProvider from "@/lib/store/auth-context";
import { MindmapProvider } from "@/lib/store/mindmap-context";
import { ThemeProvider } from "@/lib/store/theme-context";
import ProtectedRoute from "@/components/ProtectedRoute";
import { THEME_BOOT_SCRIPT } from "@/lib/theme";

// Self-hosted Figtree (OFL, app/fonts/figtree/OFL.txt): same Latin type on every OS.
// Chinese keeps the system face from --font-sans.
const figtree = localFont({
  src: "./fonts/figtree/figtree-latin-wght-normal.woff2",
  weight: "300 900",
  style: "normal",
  display: "swap",
  variable: "--font-figtree",
});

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
      <Head />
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
