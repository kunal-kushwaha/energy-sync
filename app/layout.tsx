import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "EnergySync | Communicate with Empathy",
  description: "Stop guessing how your emails land. Align your message with your recipient's psychological energy in seconds. Powered by Insights Discovery®.",
  keywords: ["email", "communication", "insights discovery", "personality", "empathy", "professional communication"],
  openGraph: {
    title: "EnergySync | Communicate with Empathy",
    description: "Align your message with your recipient's psychological energy in seconds.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen font-sans antialiased">{children}</body>
    </html>
  );
}
