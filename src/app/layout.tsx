import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { Toaster } from "sonner";

export const metadata: Metadata = {
  title: "MemeRadar | Meme Coin Monitoring",
  description: "Real-time monitoring for trending meme coins. Spot rising opportunities by volume, news, and momentum. Track watchlist and get signals for entry points.",
  icons: {
    icon: "/favicon.ico",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-zinc-950 text-white antialiased dark">
        {children}
        <Toaster position="top-center" richColors closeButton />
      </body>
    </html>
  );
}
