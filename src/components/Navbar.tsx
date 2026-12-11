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

  // Global "/" shortcut to focus Search Bar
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
    <header className="sticky top-0 z-50 w-full bg-[#000000] shadow-[0_6px_24px_rgba(0,0,0,0.85)]">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Left: Vinyl Disc Logo + Montserrat "Melodify" Brand Title + Discover/Favorites Nav */}
        <div className="flex items-center gap-6 lg:gap-8">
          <button
            type="button"
            onClick={() => onTabChange("discover")}
            className="group flex items-center gap-3 text-left focus:outline-none"
          >
            <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full bg-[#000000] shadow-md transition-transform duration-500 group-hover:rotate-45">
              <img
                src="/images/vinyl-logo.png"
                alt="Melodify Vinyl Logo"
                className="h-full w-full object-cover"
              />
            </span>
            <span className="font-brand text-xl sm:text-2xl font-extrabold tracking-tight text-[#EBE0C2] group-hover:text-white">
              Melodify
            </span>
          </button>

          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-2"
          >
            <button
              type="button"
              onClick={() => onTabChange("discover")}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition-all ${
                activeTab === "discover"
                  ? "bg-[#EBE0C2] text-[#000000]"
                  : "bg-[#220C12] text-[#EBE0C2]/80 hover:bg-[#430102] hover:text-[#EBE0C2]"
              }`}
            >
              <Compass className="h-4 w-4" />
              Discover
            </button>

            <button
              type="button"
              onClick={() => onTabChange("favorites")}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition-all ${
                activeTab === "favorites"
                  ? "bg-[#EBE0C2] text-[#000000]"
                  : "bg-[#220C12] text-[#EBE0C2]/80 hover:bg-[#430102] hover:text-[#EBE0C2]"
              }`}
            >
              <Heart
                className={`h-4 w-4 ${
                  activeTab === "favorites"
                    ? "fill-[#430102] text-[#430102]"
                    : favoriteCount > 0
                    ? "fill-[#EBE0C2] text-[#EBE0C2]"
                    : ""
                }`}
              />
              Favorites
              <span
                className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                  activeTab === "favorites"
                    ? "bg-[#430102] text-[#EBE0C2]"
                    : "bg-[#430102] text-[#EBE0C2]"
                }`}
              >
                {favoriteCount}
              </span>
            </button>
          </nav>
        </div>

        {/* Right: High-Contrast Solid Rosary (#EBE0C2) Search Bar + Favorites Quick Button */}
        <div className="flex flex-1 md:flex-none items-center justify-end gap-3">
          <div
            ref={dropdownRef}
            className="relative z-[100] w-full max-w-md md:w-[360px] lg:w-[440px]"
          >
            {/* Solid High-Contrast Pill Search Bar */}
            <div className="flex items-center rounded-full bg-[#EBE0C2] px-4 py-2.5 shadow-md transition-all focus-within:ring-2 focus-within:ring-[#430102]">
              <Search className="h-4 w-4 shrink-0 text-[#430102]" />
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
                className="mx-2.5 w-full bg-transparent text-sm font-semibold text-[#000000] placeholder-[#220C12]/60 focus:outline-none"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => {
                    onSearchChange("");
                    inputRef.current?.focus();
                  }}
                  className="rounded-full p-0.5 text-[#430102] hover:bg-[#000000]/10 hover:text-[#000000]"
                  aria-label="Clear search"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : (
                <kbd className="hidden sm:inline-flex h-5 min-w-[22px] items-center justify-center rounded-md bg-[#220C12] px-1.5 font-mono text-[11px] font-bold text-[#EBE0C2]">
                  /
                </kbd>
              )}
            </div>

            {/* 100% SOLID High Z-Index Search Results Dropdown (Damask #220C12 + Rose #430102) */}
            {dropdownOpen && (
              <div className="absolute right-0 mt-2.5 z-[110] w-full min-w-[320px] sm:w-[480px] overflow-hidden rounded-3xl bg-[#220C12] shadow-[0_28px_70px_rgba(0,0,0,0.98)] ring-1 ring-[#430102]">
                {/* Solid Top Status Strip */}
                <div className="flex items-center justify-between gap-2 bg-[#430102] px-4 py-2.5 text-xs">
                  <div className="flex items-center gap-2 font-bold text-[#EBE0C2]">
                    <Zap className="h-3.5 w-3.5 text-[#EBE0C2]" />
                    <span>Instant Prefix Search</span>
                  </div>

                  {searchQuery.trim().length > 0 && searchResult ? (
                    <span className="rounded-full bg-[#220C12] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#EBE0C2]">
                      {searchResult.executionTimeMs.toFixed(2)} ms •{" "}
                      {searchResult.totalMatches.toLocaleString()} hasil
                    </span>
                  ) : (
                    <span className="font-mono text-[11px] text-[#EBE0C2]/75">
                      Trie Index Ready
                    </span>
                  )}
                </div>

                {/* Solid Results Container */}
                <div className="max-h-[390px] overflow-y-auto bg-[#220C12] p-2.5">
                  {!searchQuery.trim() ? (
                    <div className="px-3 py-5 text-center">
                      <p className="text-xs font-bold text-[#EBE0C2]">
                        Cari dari 24.000+ lagu &amp; artis Spotify
                      </p>
                      <p className="mt-1 text-[11px] text-[#EBE0C2]/65">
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
                            className="rounded-full bg-[#000000] px-3 py-1 text-xs font-semibold text-[#EBE0C2] transition-colors hover:bg-[#430102]"
                          >
                            {sample}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : isSearching ? (
                    <div className="flex items-center justify-center gap-2 py-8 text-xs text-[#EBE0C2]/75">
                      <Activity className="h-4 w-4 animate-spin text-[#EBE0C2]" />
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
                            className="group flex cursor-pointer items-center gap-3 rounded-2xl bg-[#000000]/55 p-2 transition-colors hover:bg-[#430102]"
                          >
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onPlaySong(song);
                              }}
                              aria-label={`Play ${song.name}`}
                              className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-[#000000]"
                            >
                              {song.img && (
                                <img
                                  src={song.img}
                                  alt={song.name}
                                  className="h-full w-full object-cover"
                                  loading="lazy"
                                />
                              )}
                              <span className="absolute inset-0 flex items-center justify-center bg-[#000000]/75 opacity-0 transition-opacity group-hover:opacity-100">
                                <Play className="h-4 w-4 fill-[#EBE0C2] text-[#EBE0C2]" />
                              </span>
                            </button>

                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-bold text-[#EBE0C2]">
                                {song.name}
                              </p>
                              <p className="truncate text-xs text-[#EBE0C2]/65">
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
                                className={`flex h-8 w-8 items-center justify-center rounded-full transition-all ${
                                  fav
                                    ? "bg-[#EBE0C2] text-[#430102]"
                                    : "bg-[#220C12] text-[#EBE0C2]/75 hover:bg-[#EBE0C2] hover:text-[#000000]"
                                }`}
                              >
                                <Heart
                                  className={`h-3.5 w-3.5 ${
                                    fav ? "fill-[#430102]" : ""
                                  }`}
                                />
                              </button>

                              <a
                                href={getSpotifyTrackUrl(song)}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                title="Buka di Spotify"
                                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#220C12] text-[#EBE0C2] transition-all hover:bg-[#EBE0C2] hover:text-[#000000]"
                              >
                                <SpotifyIcon className="h-4 w-4" />
                              </a>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="py-8 text-center text-xs text-[#EBE0C2]/65">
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
            className={`hidden sm:inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-extrabold transition-all hover:scale-[1.03] active:scale-[0.98] ${
              activeTab === "favorites"
                ? "bg-[#EBE0C2] text-[#000000]"
                : "bg-[#430102] text-[#EBE0C2] hover:bg-[#EBE0C2] hover:text-[#000000]"
            }`}
          >
            <Heart
              className={`h-3.5 w-3.5 ${
                favoriteCount > 0 ? "fill-current" : ""
              }`}
            />
            <span>Favorites</span>
            <span className="rounded-full bg-[#000000]/25 px-1.5 py-0.5 font-mono text-[10px]">
              {favoriteCount}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile Navigation Tabs */}
      <div className="flex items-center gap-2 bg-[#000000] px-4 pb-2.5 md:hidden">
        <button
          type="button"
          onClick={() => onTabChange("discover")}
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all ${
            activeTab === "discover"
              ? "bg-[#EBE0C2] text-[#000000]"
              : "bg-[#220C12] text-[#EBE0C2]"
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
              ? "bg-[#EBE0C2] text-[#000000]"
              : "bg-[#220C12] text-[#EBE0C2]"
          }`}
        >
          <Heart className="h-3.5 w-3.5" />
          Favorites ({favoriteCount})
        </button>
      </div>
    </header>
  );
}
