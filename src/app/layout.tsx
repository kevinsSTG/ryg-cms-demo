import type { Metadata } from "next";
import { Bebas_Neue, Cormorant_Garamond, Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const bebas = Bebas_Neue({ subsets: ["latin"], weight: "400", variable: "--font-bebas" });
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: "500",
  style: "italic",
  variable: "--font-cormorant",
});

export const metadata: Metadata = {
  title: "Redtail Golf Center",
  description:
    "Golf lessons, custom club fitting, junior programs, the practice range and the course at Redtail Golf Center in Beaverton, Oregon.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${bebas.variable} ${cormorant.variable}`}>
      <body className="bg-page font-sans text-body">{children}</body>
    </html>
  );
}
