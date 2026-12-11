import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Melodify — Spotify Music Explorer & Smart Playlist Engine",
  description:
    "Explore 65,000+ Spotify tracks with instant Trie Search, Merge Sort, Favorites, Spotify integration, and automatic Graph-powered playlists.",
  keywords: [
    "Spotify",
    "Music Explorer",
    "Smart Playlist",
    "Trie Search",
    "Merge Sort",
    "Graph Recommendation",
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
          href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,SOFT,WONK,wght@0,9..144,100,1,700..900;1,9..144,100,1,700..900&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[#142030] text-[#E9D8C8] font-sans antialiased selection:bg-[#FF5C8D] selection:text-[#142030] overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}
