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
  title: { default: "DevLogs", template: "%s | DevLogs" },
  description: "Technical articles and editorial workspace.",
  icons: {
    icon: {
      url: "/branding/devlogs-icon.png",
      type: "image/png",
      sizes: "1254x1254",
    },
    apple: {
      url: "/branding/devlogs-icon.png",
      type: "image/png",
      sizes: "1254x1254",
    },
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} dark h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
