import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Melodify — Spotify Music Explorer & Smart Graph Playlist Engine",
  description:
    "Explore 65,000+ Spotify tracks with custom from-scratch Trie/Binary Search, Merge/Quick Sort, and Weighted Graph (Dijkstra & BFS) Smart Playlist Generation.",
  keywords: [
    "Spotify",
    "Music Explorer",
    "Trie Search",
    "Merge Sort",
    "Quick Sort",
    "Graph Playlist Generator",
    "Dijkstra",
    "Next.js",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[#142030] text-[#E9D8C8] font-sans antialiased selection:bg-[#CDF27E] selection:text-[#142030] overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}
