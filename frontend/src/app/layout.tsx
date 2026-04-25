import type { Metadata } from "next";
import { Syne } from "next/font/google";
import { DM_Sans } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/AuthContext";
import { Toaster } from "sonner";

const syne = Syne({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-syne",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-dm",
});

export const metadata: Metadata = {
  title: "Scrapr – AI-Powered Web Scraping",
  description: "Scrape anything. Understand everything. AI-powered extraction with clean JSON & CSV.",
  openGraph: {
    title: "Scrapr – AI-Powered Web Scraping",
    description: "AI-powered web scraping, instant extraction, clean JSON & CSV export.",
    url: "https://scrapr.calvinandrean.web.id",
    siteName: "Scrapr",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${syne.variable} ${dmSans.variable}`}>
      <body>
        <AuthProvider>
          {children}
          <Toaster position="top-right" richColors />
        </AuthProvider>
      </body>
    </html>
  );
}
