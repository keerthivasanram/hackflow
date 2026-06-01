import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "HackFlow — Hackathon Management Platform",
  description: "Create and manage world-class hackathons. Register teams, submit projects, and discover talent.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        {/* Fixed ambient glow orbs — full neon on dark, soft indigo/violet wash on light */}
        <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden opacity-50 dark:opacity-100" aria-hidden="true">
          <div className="absolute -left-40 top-[8%] size-[36rem] rounded-full bg-indigo-500/15 dark:bg-indigo-500/20 blur-[130px]" />
          <div className="absolute -right-40 top-[30%] size-[36rem] rounded-full bg-violet-500/15 dark:bg-purple-500/20 blur-[130px]" />
        </div>
        <div className="relative z-10 min-h-full flex flex-col flex-1">
          <Providers>{children}</Providers>
        </div>
      </body>
    </html>
  );
}
