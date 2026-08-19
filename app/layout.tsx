import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://games.sjojok.top"),
  title: "Memory Card · 私人通关博物馆",
  description: "保存我打完的世界，以及游戏之外只属于我的那部分。",
  openGraph: {
    title: "Memory Card · 私人通关博物馆",
    description: "我打完的 217 个世界，以及游戏之外只属于我的那部分。",
    type: "website",
    url: "https://games.sjojok.top",
    images: [{ url: "/og.png", width: 1536, height: 1024, alt: "Memory Card · 我打完的 217 个世界" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Memory Card · 私人通关博物馆",
    description: "我打完的 217 个世界，以及游戏之外只属于我的那部分。",
    images: ["/og.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
