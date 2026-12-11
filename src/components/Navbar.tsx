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
import type { SearchResult, Song } from "@/types/music";

export type ActiveTab = "discover" | "favorites";

interface NavbarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  searchQuery: string;
  searchResult: SearchResult | null;
  isSearching: boolean;
  onSearchChange: (query: string) => void;
  onPlaySong: (song: Song) => void;
  onOpenSongDetail: (song: Song) => void;
  isFavorite: (song: Song) => boolean;
  onToggleFavorite: (song: Song) => void;
  favoriteCount: number;
}

export function Navbar({
  activeTab,
  onTabChange,
  searchQuery,
  searchResult,
  isSearching,
  onSearchChange,
  onPlaySong,
  onOpenSongDetail,
  isFavorite,
  onToggleFavorite,
  favoriteCount,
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
    <header className="sticky top-0 z-50 w-full border-b border-[#85A3B2]/25 bg-[#142030] shadow-lg">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Left: Groovy Vintage / Retro Display Serif Brand Title + Discover/Favorites Nav */}
        <div className="flex items-center gap-6 lg:gap-8">
          <button
            type="button"
            onClick={() => onTabChange("discover")}
            className="group flex items-center gap-3 text-left focus:outline-none"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#FF5C8D] via-[#732553] to-[#1E3442] shadow-strawberry-glow transition-transform group-hover:scale-105">
              <SpotifyIcon className="h-5 w-5 text-[#E9D8C8]" />
            </span>
            <div className="flex flex-col leading-none">
              <span className="font-retro text-2xl font-black italic tracking-tight text-[#E9D8C8] group-hover:text-white">
                Melodify
              </span>
              <span className="font-retro text-[11px] font-bold italic tracking-wide text-[#FF5C8D]">
                Spotify Explorer
              </span>
            </div>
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
                  ? "bg-[#732553] text-[#E9D8C8] border border-[#FF5C8D]/60 shadow-eggplant-glow"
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

        {/* Right: High-Contrast Solid Pill Search Bar + Favorites Quick Button */}
        <div className="flex flex-1 md:flex-none items-center justify-end gap-3">
          <div
            ref={dropdownRef}
            className="relative z-[100] w-full max-w-md md:w-[360px] lg:w-[440px]"
          >
            {/* High-Contrast Solid Siesta Tan (#E9D8C8) Search Bar */}
            <div className="flex items-center rounded-full bg-[#E9D8C8] border-2 border-[#FF5C8D]/55 px-4 py-2 shadow-siesta-glow transition-all focus-within:border-[#FF5C8D] focus-within:ring-4 focus-within:ring-[#FF5C8D]/30">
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

            {/* 100% SOLID (NON-TRANSPARENT) High Z-Index Search Results Dropdown */}
            {dropdownOpen && (
              <div className="absolute right-0 mt-2.5 z-[110] w-full min-w-[320px] sm:w-[480px] overflow-hidden rounded-3xl border-2 border-[#FF5C8D]/60 bg-[#142030] shadow-[0_28px_70px_rgba(4,8,16,0.98)]">
                {/* Solid Opaque Top Status Bar (no Binary/Linear labels) */}
                <div className="flex items-center justify-between gap-2 border-b border-[#85A3B2]/25 bg-[#1E3442] px-4 py-2.5 text-xs">
                  <div className="flex items-center gap-2 font-semibold text-[#E9D8C8]">
                    <Zap className="h-3.5 w-3.5 text-[#FF5C8D]" />
                    <span>Instant Prefix Search</span>
                  </div>

                  {searchQuery.trim().length > 0 && searchResult ? (
                    <span className="rounded-full bg-[#732553] border border-[#FF5C8D]/40 px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#E9D8C8]">
                      {searchResult.executionTimeMs.toFixed(2)} ms •{" "}
                      {searchResult.totalMatches.toLocaleString()} hasil
                    </span>
                  ) : (
                    <span className="font-mono text-[11px] text-[#85A3B2]">
                      Trie Index Ready
                    </span>
                  )}
                </div>

                {/* Solid Background Results List */}
                <div className="max-h-[390px] overflow-y-auto bg-[#142030] p-2.5">
                  {!searchQuery.trim() ? (
                    <div className="px-3 py-5 text-center">
                      <p className="text-xs font-bold text-[#E9D8C8]">
                        Cari dari 24.000+ lagu &amp; artis Spotify
                      </p>
                      <p className="mt-1 text-[11px] text-[#85A3B2]">
                        Klik salah satu lagu untuk melihat detail lengkap, memutar
                        preview, atau membuka di Spotify.
                      </p>
                      <div className="mt-3.5 flex flex-wrap justify-center gap-1.5">
                        {[
                          "Blinding",
                          "BTS",
                          "Weeknd",
                          "Dua Lipa",
                          "Love",
                          "Star",
                        ].map((sample) => (
                          <button
                            key={sample}
                            type="button"
                            onClick={() => onSearchChange(sample)}
                            className="rounded-full border border-[#85A3B2]/30 bg-[#1E3442] px-3 py-1 text-xs font-semibold text-[#E9D8C8] transition-colors hover:border-[#FF5C8D] hover:bg-[#732553]"
                          >
                            {sample}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : isSearching ? (
                    <div className="flex items-center justify-center gap-2 py-8 text-xs text-[#85A3B2]">
                      <Activity className="h-4 w-4 animate-spin text-[#FF5C8D]" />
                      Mencari lagu...
                    </div>
                  ) : searchResult && searchResult.matches.length > 0 ? (
                    <div className="space-y-1.5">
                      {searchResult.matches.map((song) => {
                        const fav = isFavorite(song);
                        return (
                          <div
                            key={song.idx}
                            onClick={() => {
                              onOpenSongDetail(song);
                              setDropdownOpen(false);
                            }}
                            className="group flex cursor-pointer items-center gap-3 rounded-2xl border border-transparent bg-[#1E3442]/65 p-2 transition-all hover:border-[#FF5C8D]/50 hover:bg-[#1E3442]"
                          >
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onPlaySong(song);
                              }}
                              aria-label={`Play ${song.name}`}
                              className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-[#142030] border border-[#85A3B2]/25"
                            >
                              {song.img && (
                                <img
                                  src={song.img}
                                  alt={song.name}
                                  className="h-full w-full object-cover"
                                  loading="lazy"
                                />
                              )}
                              <span className="absolute inset-0 flex items-center justify-center bg-[#142030]/75 opacity-0 transition-opacity group-hover:opacity-100">
                                <Play className="h-4 w-4 fill-[#FF5C8D] text-[#FF5C8D]" />
                              </span>
                            </button>

                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-bold text-[#E9D8C8] group-hover:text-white">
                                {song.name}
                              </p>
                              <p className="truncate text-xs text-[#85A3B2]">
                                {song.artist}
                              </p>
                            </div>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onToggleFavorite(song);
                                }}
                                aria-label={
                                  fav
                                    ? `Hapus ${song.name} dari favorit`
                                    : `Simpan ${song.name} ke favorit`
                                }
                                className={`flex h-8 w-8 items-center justify-center rounded-full border transition-all ${
                                  fav
                                    ? "border-[#FF5C8D] bg-[#FF5C8D] text-[#142030]"
                                    : "border-[#85A3B2]/30 bg-[#142030] text-[#85A3B2] hover:border-[#FF5C8D] hover:text-[#FF5C8D]"
                                }`}
                              >
                                <Heart
                                  className={`h-3.5 w-3.5 ${
                                    fav ? "fill-[#142030]" : ""
                                  }`}
                                />
                              </button>

                              <a
                                href={getSpotifyTrackUrl(song)}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                title="Buka di Spotify"
                                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#85A3B2]/30 bg-[#142030] text-[#E9D8C8] transition-all hover:border-[#FF5C8D] hover:bg-[#732553] hover:text-white"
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
                      Tidak ada lagu yang cocok untuk &ldquo;{searchQuery}&rdquo;.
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
      <div className="flex items-center gap-2 border-t border-[#85A3B2]/15 bg-[#142030] px-4 py-2 md:hidden">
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
