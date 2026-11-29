import type { Metadata, Viewport } from "next";
import { Source_Sans_3, Syne } from "next/font/google";
import "./globals.css";

const syne = Syne({
  variable: "--font-syne",
  subsets: ["latin"],
  display: "swap",
});

const sourceSans = Source_Sans_3({
  variable: "--font-source-sans",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "OutBound — Hong Kong family weekends",
  description:
    "Harbour walks, light 行山, parks and seasonal outings for Hong Kong families — age dial, Suggest another, packing, and a family calendar.",
};

export const viewport: Viewport = {
  themeColor: "#dceaf1",
  colorScheme: "light",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-HK" className={`${syne.variable} ${sourceSans.variable}`}>
      <body className="antialiased">
        <a className="skip-link" href="#main">
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
