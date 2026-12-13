import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Rota: open shifts demo",
  description: "A prototype with invented sample data.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-AU">
      <body>{children}</body>
    </html>
  );
}
