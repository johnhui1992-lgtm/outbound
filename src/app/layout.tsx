import type { Metadata, Viewport } from "next";
import { Figtree, Great_Vibes, Libre_Baskerville, Oswald } from "next/font/google";
import "./globals.css";

const oswald = Oswald({
  variable: "--font-oswald",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
});

const greatVibes = Great_Vibes({
  variable: "--font-great-vibes",
  weight: "400",
  subsets: ["latin"],
  display: "swap",
});

const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
  display: "swap",
});

const libre = Libre_Baskerville({
  variable: "--font-libre",
  weight: ["400", "700"],
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "OUTBOUND — Weekend places for your family",
  description:
    "Hong Kong harbour walks, light 行山, parks and seasonal outings — age dial, Suggest another, packing, and a family calendar.",
};

export const viewport: Viewport = {
  themeColor: "#9ec4ce",
  colorScheme: "light",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en-HK"
      className={`${oswald.variable} ${greatVibes.variable} ${figtree.variable} ${libre.variable}`}
    >
      <body className="antialiased">
        <a className="skip-link" href="#main">
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
