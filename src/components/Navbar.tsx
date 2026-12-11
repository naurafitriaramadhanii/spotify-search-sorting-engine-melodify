"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Activity,
  Compass,
  Heart,
  Play,
  Search,
  X,
  Zap,
} from "lucide-react";
import { getSpotifyTrackUrl, SpotifyIcon } from "@/lib/spotify";
import type {
  SearchAlgorithmType,
  SearchResult,
  Song,
} from "@/types/music";

export type ActiveTab = "discover" | "favorites";

interface NavbarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  searchQuery: string;
  searchAlgorithm: SearchAlgorithmType;
  searchResult: SearchResult | null;
  isSearching: boolean;
  onSearchChange: (query: string, algorithm?: SearchAlgorithmType) => void;
  onPlaySong: (song: Song) => void;
  isFavorite: (song: Song) => boolean;
  onToggleFavorite: (song: Song) => void;
  favoriteCount: number;
  trieNodeCount: number;
}

const SEARCH_ALGO_LABELS: Record<
  SearchAlgorithmType,
  { name: string; bigO: string }
> = {
  trie: { name: "Trie", bigO: "O(P+K)" },
  binary: { name: "Binary", bigO: "O(log N)" },
  linear: { name: "Linear", bigO: "O(N)" },
};

export function Navbar({
  activeTab,
  onTabChange,
  searchQuery,
  searchAlgorithm,
  searchResult,
  isSearching,
  onSearchChange,
  onPlaySong,
  isFavorite,
  onToggleFavorite,
  favoriteCount,
  trieNodeCount,
}: NavbarProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  // Global "/" shortcut to focus the high-contrast Search Bar
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInputFocused =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);

      if (e.key === "/" && !isInputFocused) {
        e.preventDefault();
        inputRef.current?.focus();
        setDropdownOpen(true);
      } else if (e.key === "Escape") {
        setDropdownOpen(false);
        inputRef.current?.blur();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Close search dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#85A3B2]/20 bg-[#142030]/90 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Left: Brand Logo + Streamlined Navigation (Discover & Favorites only) */}
        <div className="flex items-center gap-6 lg:gap-8">
          <button
            type="button"
            onClick={() => onTabChange("discover")}
            className="group flex items-center gap-2.5 text-left focus:outline-none"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#FF5C8D] via-[#732553] to-[#1E3442] shadow-strawberry-glow transition-transform group-hover:scale-105">
              <span className="flex items-end gap-[2.5px] h-4">
                <span className="w-[3px] h-2.5 rounded-full bg-[#E9D8C8]" />
                <span className="w-[3px] h-4 rounded-full bg-white" />
                <span className="w-[3px] h-3 rounded-full bg-[#FF5C8D]" />
              </span>
            </span>
            <span className="text-xl font-extrabold tracking-tight text-[#E9D8C8]">
              MELO<span className="text-[#FF5C8D]">DIFY</span>
            </span>
          </button>

          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-1.5"
          >
            <button
              type="button"
              onClick={() => onTabChange("discover")}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold transition-all ${
                activeTab === "discover"
                  ? "bg-[#732553] text-[#E9D8C8] border border-[#FF5C8D]/55 shadow-eggplant-glow"
                  : "text-[#85A3B2] hover:text-[#E9D8C8] hover:bg-[#1E3442] border border-transparent"
              }`}
            >
              <Compass className="h-4 w-4" />
              Discover
            </button>

            <button
              type="button"
              onClick={() => onTabChange("favorites")}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold transition-all ${
                activeTab === "favorites"
                  ? "bg-[#FF5C8D] text-[#142030] border border-[#FF5C8D] shadow-strawberry-glow"
                  : "text-[#85A3B2] hover:text-[#E9D8C8] hover:bg-[#1E3442] border border-transparent"
              }`}
            >
              <Heart
                className={`h-4 w-4 ${
                  activeTab === "favorites"
                    ? "fill-[#142030] text-[#142030]"
                    : favoriteCount > 0
                    ? "fill-[#FF5C8D] text-[#FF5C8D]"
                    : ""
                }`}
              />
              Favorites
              <span
                className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                  activeTab === "favorites"
                    ? "bg-[#142030]/20 text-[#142030]"
                    : "bg-[#732553] text-[#E9D8C8]"
                }`}
              >
                {favoriteCount}
              </span>
            </button>
          </nav>
        </div>

        {/* Right: High-Contrast Siesta Tan (#E9D8C8) Pill Search Bar + Favorites Quick Button */}
        <div className="flex flex-1 md:flex-none items-center justify-end gap-3">
          <div
            ref={dropdownRef}
            className="relative w-full max-w-md md:w-[360px] lg:w-[430px]"
          >
            {/* High-contrast Siesta Tan (#E9D8C8) search input with Hēi Sè Black (#142030) ink (15.12:1 contrast) */}
            <div className="flex items-center rounded-full bg-[#E9D8C8] border-2 border-[#FF5C8D]/45 px-4 py-2 shadow-siesta-glow transition-all focus-within:border-[#FF5C8D] focus-within:ring-4 focus-within:ring-[#FF5C8D]/25">
              <Search className="h-4 w-4 shrink-0 text-[#732553]" />
              <input
                ref={inputRef}
                type="text"
                value={searchQuery}
                onFocus={() => setDropdownOpen(true)}
                onChange={(e) => {
                  onSearchChange(e.target.value);
                  setDropdownOpen(true);
                }}
                placeholder="Cari judul lagu atau artis Spotify..."
                aria-label="Search Spotify tracks or artists"
                className="mx-2.5 w-full bg-transparent text-sm font-semibold text-[#142030] placeholder-[#1E3442]/65 focus:outline-none"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => {
                    onSearchChange("");
                    inputRef.current?.focus();
                  }}
                  className="rounded-full p-0.5 text-[#732553] hover:bg-[#142030]/10 hover:text-[#142030]"
                  aria-label="Clear search"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : (
                <kbd className="hidden sm:inline-flex h-5 min-w-[22px] items-center justify-center rounded-md bg-[#142030] px-1.5 font-mono text-[11px] font-bold text-[#E9D8C8]">
                  /
                </kbd>
              )}
            </div>

            {/* Instant Autocomplete Search Dropdown with Real-Time ms Telemetry */}
            {dropdownOpen && (
              <div className="absolute right-0 mt-2.5 w-full min-w-[320px] sm:w-[480px] overflow-hidden rounded-3xl border border-[#85A3B2]/30 bg-[#1E3442]/98 shadow-2xl backdrop-blur-2xl">
                {/* Algorithm Selector Strip */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#85A3B2]/20 bg-[#142030]/85 px-4 py-2.5">
                  <div className="flex items-center gap-1.5">
                    {(["trie", "binary", "linear"] as SearchAlgorithmType[]).map(
                      (algo) => {
                        const active = searchAlgorithm === algo;
                        return (
                          <button
                            key={algo}
                            type="button"
                            onClick={() => onSearchChange(searchQuery, algo)}
                            className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition-all ${
                              active
                                ? "bg-[#FF5C8D] text-[#142030]"
                                : "bg-[#1E3442] text-[#85A3B2] hover:text-[#E9D8C8]"
                            }`}
                          >
                            {SEARCH_ALGO_LABELS[algo].name}{" "}
                            <span className="font-mono opacity-80">
                              {SEARCH_ALGO_LABELS[algo].bigO}
                            </span>
                          </button>
                        );
                      }
                    )}
                  </div>
                  <span className="font-mono text-[10px] text-[#85A3B2]">
                    {trieNodeCount > 0
                      ? `${trieNodeCount.toLocaleString()} Trie nodes`
                      : "Indexing..."}
                  </span>
                </div>

                {/* Live Execution Time Comparison Bar */}
                {searchQuery.trim().length > 0 && searchResult && (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#85A3B2]/20 bg-gradient-to-r from-[#732553]/70 via-[#1E3442] to-[#732553]/40 px-4 py-2 text-xs">
                    <div className="flex items-center gap-2 font-mono">
                      <Zap className="h-3.5 w-3.5 text-[#FF5C8D]" />
                      <span className="font-bold text-[#E9D8C8]">
                        {SEARCH_ALGO_LABELS[searchResult.algorithm].name}:{" "}
                        {searchResult.executionTimeMs.toFixed(3)} ms
                      </span>
                      <span className="text-[#85A3B2]">vs</span>
                      <span className="text-[#E9D8C8]/80">
                        Linear: {searchResult.linearBaselineMs.toFixed(2)} ms
                      </span>
                    </div>
                    {searchResult.algorithm !== "linear" && (
                      <span className="rounded-full bg-[#FF5C8D] px-2.5 py-0.5 font-mono text-[11px] font-extrabold text-[#142030]">
                        {searchResult.speedupFactor}x faster
                      </span>
                    )}
                  </div>
                )}

                {/* Search Results List */}
                <div className="max-h-[380px] overflow-y-auto p-2">
                  {!searchQuery.trim() ? (
                    <div className="px-3 py-5 text-center">
                      <p className="text-xs font-bold text-[#E9D8C8]">
                        Instant Prefix Search di 24.000+ lagu Spotify
                      </p>
                      <p className="mt-1 text-[11px] text-[#85A3B2]">
                        Ketik judul atau artis untuk membandingkan kecepatan{" "}
                        <span className="text-[#FF5C8D] font-semibold">Trie</span>,{" "}
                        <span className="text-[#E9D8C8] font-semibold">Binary Search</span>, dan{" "}
                        <span className="text-[#85A3B2] font-semibold">Linear Search</span>.
                      </p>
                      <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                        {["Blinding", "BTS", "Weeknd", "Dua Lipa", "Love", "Star"].map(
                          (sample) => (
                            <button
                              key={sample}
                              type="button"
                              onClick={() => onSearchChange(sample)}
                              className="rounded-full border border-[#85A3B2]/25 bg-[#142030] px-3 py-1 text-xs font-medium text-[#E9D8C8] transition-colors hover:border-[#FF5C8D] hover:bg-[#732553]"
                            >
                              {sample}
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  ) : isSearching ? (
                    <div className="flex items-center justify-center gap-2 py-8 text-xs text-[#85A3B2]">
                      <Activity className="h-4 w-4 animate-spin text-[#FF5C8D]" />
                      Mencari dengan {SEARCH_ALGO_LABELS[searchAlgorithm].name}...
                    </div>
                  ) : searchResult && searchResult.matches.length > 0 ? (
                    <div className="space-y-1">
                      <div className="flex items-center justify-between px-2.5 py-1 text-[11px] text-[#85A3B2]">
                        <span>
                          Menampilkan {searchResult.matches.length} dari{" "}
                          {searchResult.totalMatches.toLocaleString()} hasil
                        </span>
                        <span className="font-mono">
                          {searchResult.nodesVisited.toLocaleString()} ops
                        </span>
                      </div>
                      {searchResult.matches.map((song) => {
                        const fav = isFavorite(song);
                        return (
                          <div
                            key={song.idx}
                            className="group flex items-center gap-3 rounded-2xl p-2 transition-colors hover:bg-[#142030]/60"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                onPlaySong(song);
                                setDropdownOpen(false);
                              }}
                              className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-[#142030] border border-[#85A3B2]/20"
                            >
                              {song.img && (
                                <img
                                  src={song.img}
                                  alt={song.name}
                                  className="h-full w-full object-cover"
                                  loading="lazy"
                                />
                              )}
                              <span className="absolute inset-0 flex items-center justify-center bg-[#142030]/65 opacity-0 transition-opacity group-hover:opacity-100">
                                <Play className="h-4 w-4 fill-[#FF5C8D] text-[#FF5C8D]" />
                              </span>
                            </button>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-bold text-[#E9D8C8]">
                                {song.name}
                              </p>
                              <p className="truncate text-xs text-[#85A3B2]">
                                {song.artist}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => onToggleFavorite(song)}
                                aria-label={
                                  fav
                                    ? `Hapus ${song.name} dari favorit`
                                    : `Simpan ${song.name} ke favorit`
                                }
                                className={`flex h-8 w-8 items-center justify-center rounded-full border transition-all ${
                                  fav
                                    ? "border-[#FF5C8D] bg-[#FF5C8D]/20 text-[#FF5C8D]"
                                    : "border-[#85A3B2]/25 bg-[#142030] text-[#85A3B2] hover:border-[#FF5C8D] hover:text-[#FF5C8D]"
                                }`}
                              >
                                <Heart
                                  className={`h-3.5 w-3.5 ${
                                    fav ? "fill-[#FF5C8D]" : ""
                                  }`}
                                />
                              </button>
                              <a
                                href={getSpotifyTrackUrl(song)}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Buka di Spotify"
                                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#85A3B2]/25 bg-[#142030] text-[#E9D8C8] transition-all hover:border-[#FF5C8D] hover:bg-[#732553] hover:text-white"
                              >
                                <SpotifyIcon className="h-4 w-4" />
                              </a>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="py-8 text-center text-xs text-[#85A3B2]">
                      Tidak ada lagu yang cocok untuk &ldquo;{searchQuery}&rdquo; via{" "}
                      {SEARCH_ALGO_LABELS[searchAlgorithm].name}.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Right CTA Pill -> Favorites Shortcut */}
          <button
            type="button"
            onClick={() => onTabChange("favorites")}
            className={`hidden sm:inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-extrabold transition-all hover:scale-[1.03] active:scale-[0.98] ${
              activeTab === "favorites"
                ? "bg-[#E9D8C8] text-[#142030] shadow-siesta-glow"
                : "bg-[#FF5C8D] text-[#142030] shadow-strawberry-glow"
            }`}
          >
            <Heart
              className={`h-3.5 w-3.5 ${
                favoriteCount > 0 ? "fill-[#142030]" : ""
              }`}
            />
            <span>Favorites</span>
            <span className="rounded-full bg-[#142030]/18 px-1.5 py-0.5 font-mono text-[10px]">
              {favoriteCount}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile Navigation Tabs (Discover & Favorites only) */}
      <div className="flex items-center gap-2 border-t border-[#85A3B2]/15 px-4 py-2 md:hidden">
        <button
          type="button"
          onClick={() => onTabChange("discover")}
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all ${
            activeTab === "discover"
              ? "bg-[#FF5C8D] text-[#142030]"
              : "bg-[#1E3442] text-[#E9D8C8]"
          }`}
        >
          <Compass className="h-3.5 w-3.5" />
          Discover
        </button>
        <button
          type="button"
          onClick={() => onTabChange("favorites")}
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all ${
            activeTab === "favorites"
              ? "bg-[#FF5C8D] text-[#142030]"
              : "bg-[#1E3442] text-[#E9D8C8]"
          }`}
        >
          <Heart className="h-3.5 w-3.5" />
          Favorites ({favoriteCount})
        </button>
      </div>
    </header>
  );
}
