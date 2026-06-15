import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "阅读思维成长系统",
  description: "三个月跨学科阅读、主动回忆、复习、应用和原则沉淀系统。",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
