import type { Metadata, Viewport } from "next";
import { Fraunces, Manrope } from "next/font/google";
import "./globals.css";

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  display: "swap",
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "OutBound — Hong Kong family weekends",
  description:
    "Harbour walks, light 行山, parks and seasonal outings for Hong Kong families — with an age dial, Suggest another, and packing reminders.",
};

export const viewport: Viewport = {
  themeColor: "#d7e2e8",
  colorScheme: "light",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-HK">
      <body className={`${fraunces.variable} ${manrope.variable} antialiased`}>
        <a className="skip-link" href="#main">
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
