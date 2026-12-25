import type { Metadata } from "next";
import { preload } from "react-dom";
import { TooltipProvider } from "@/components/ui/tooltip";
// 書体の本体（等幅の Geist Mono）。名前の変数と、届くまでの代わりの書体は fonts.css
import "@fontsource-variable/geist-mono/index.css";
// 英数字の分だけは先に読み込む（台本の編集欄で使うので、代わりの書体から入れ替わって見えるのを防ぐ）
import geistMonoLatin from "@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2" with { turbopackModuleType: "asset" };
import "./fonts.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "ScriptStudio",
  description: "企画から台本まで、ひとつの画面で",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // <head> に <link rel="preload"> を手で書くと、同じ先読みが2本出るので、関数で頼む
  preload(geistMonoLatin, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  return (
    <html
      lang="ja"
      className="h-full antialiased"
    >
      <body className="h-full overflow-hidden">
        <TooltipProvider>{children}</TooltipProvider>
      </body>
    </html>
  );
}
