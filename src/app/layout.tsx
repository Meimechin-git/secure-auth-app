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
  title: "SecureAuth - 堅牢な認証・認可システム",
  description: "Next.js と Prisma (SQLite) を用いたセッションベースの堅牢な認証・認可アプリケーション。マルチセッション管理や管理者によるユーザー統制ダッシュボードを搭載しています。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ja"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-bg-gray text-text-primary">{children}</body>
    </html>
  );
}
