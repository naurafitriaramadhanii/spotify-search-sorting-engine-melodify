"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Activity,
  GitBranch,
  Play,
  Search,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import type {
  SearchAlgorithmType,
  SearchResult,
  Song,
} from "@/types/music";

export type ActiveTab = "discover" | "graph" | "benchmark";

interface NavbarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  searchQuery: string;
  searchAlgorithm: SearchAlgorithmType;
  searchResult: SearchResult | null;
  isSearching: boolean;
  onSearchChange: (query: string, algorithm?: SearchAlgorithmType) => void;
  onPlaySong: (song: Song) => void;
  onBuildGraph: (song: Song) => void;
  onOpenGraphDrawer: () => void;
  graphCount: number;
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
  onBuildGraph,
  onOpenGraphDrawer,
  graphCount,
  trieNodeCount,
}: NavbarProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  // Global "/" shortcut to focus the pill Search Bar (just like ncs.io)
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

  const navItems: Array<{ id: ActiveTab; label: string }> = [
    { id: "discover", label: "Discover" },
    { id: "graph", label: "Graph Visualizer" },
    { id: "benchmark", label: "Algo Benchmark" },
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-white/10 bg-[#142030]/82 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Left: Brand Logo + Navigation Links (NCS layout structure) */}
        <div className="flex items-center gap-6 lg:gap-8">
          <button
            type="button"
            onClick={() => onTabChange("discover")}
            className="group flex items-center gap-2.5 text-left focus:outline-none"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#6F4BF2] via-[#732553] to-[#FF5C8D] shadow-purple-glow transition-transform group-hover:scale-105">
              <span className="flex items-end gap-[2.5px] h-4">
                <span className="w-[3px] h-2.5 rounded-full bg-[#CDF27E]" />
                <span className="w-[3px] h-4 rounded-full bg-white" />
                <span className="w-[3px] h-3 rounded-full bg-[#CDF27E]" />
              </span>
            </span>
            <span className="text-xl font-extrabold tracking-tight text-white">
              MELO<span className="text-[#CDF27E]">DIFY</span>
            </span>
          </button>

          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-1"
          >
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  className={`relative rounded-full px-4 py-1.5 text-sm font-medium transition-all ${
                    isActive
                      ? "bg-[#241C40] text-[#CDF27E] border border-[#6F4BF2]/40"
                      : "text-[#E9D8C8]/80 hover:text-white hover:bg-white/5 border border-transparent"
                  }`}
                >
                  {item.label}
                  {item.id === "graph" && (
                    <span className="ml-1.5 inline-flex items-center rounded-full bg-[#FF5C8D]/25 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#FF5C8D]">
                      AI
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Right: Pill Search Bar with "/" shortcut + Graph Quick CTA */}
        <div className="flex flex-1 md:flex-none items-center justify-end gap-3">
          <div ref={dropdownRef} className="relative w-full max-w-md md:w-[340px] lg:w-[400px]">
            <div className="flex items-center rounded-full bg-[#241C40] border border-[#6F4BF2]/45 px-3.5 py-2 transition-all focus-within:border-[#CDF27E] focus-within:shadow-lime-glow">
              <Search className="h-4 w-4 shrink-0 text-[#A38DF2]" />
              <input
                ref={inputRef}
                type="text"
                value={searchQuery}
                onFocus={() => setDropdownOpen(true)}
                onChange={(e) => {
                  onSearchChange(e.target.value);
                  setDropdownOpen(true);
                }}
                placeholder="Search track or artist (Trie / Binary)..."
                aria-label="Search Spotify tracks or artists"
                className="mx-2.5 w-full bg-transparent text-sm text-[#E9D8C8] placeholder-[#85A3B2]/80 focus:outline-none"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => {
                    onSearchChange("");
                    inputRef.current?.focus();
                  }}
                  className="rounded-full p-0.5 text-[#85A3B2] hover:bg-white/10 hover:text-white"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : (
                <kbd className="hidden sm:inline-flex h-5 min-w-[20px] items-center justify-center rounded-md border border-white/15 bg-[#142030] px-1.5 font-mono text-[11px] font-medium text-[#85A3B2]">
                  /
                </kbd>
              )}
            </div>

            {/* Instant Autocomplete Search Dropdown with Real-Time ms Telemetry */}
            {dropdownOpen && (
              <div className="absolute right-0 mt-2.5 w-full min-w-[320px] sm:w-[460px] overflow-hidden rounded-3xl border border-white/12 bg-[#1B1834]/96 shadow-2xl backdrop-blur-2xl">
                {/* Algorithm Selector Strip */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#142030]/75 px-4 py-2.5">
                  <div className="flex items-center gap-1.5">
                    {(["trie", "binary", "linear"] as SearchAlgorithmType[]).map(
                      (algo) => {
                        const active = searchAlgorithm === algo;
                        return (
                          <button
                            key={algo}
                            type="button"
                            onClick={() => onSearchChange(searchQuery, algo)}
                            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all ${
                              active
                                ? "bg-[#CDF27E] text-[#142030]"
                                : "bg-[#241C40] text-[#85A3B2] hover:text-white"
                            }`}
                          >
                            {SEARCH_ALGO_LABELS[algo].name}{" "}
                            <span className="font-mono opacity-75">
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
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-gradient-to-r from-[#6F4BF2]/18 via-[#241C40] to-[#FF5C8D]/18 px-4 py-2 text-xs">
                    <div className="flex items-center gap-2 font-mono">
                      <Zap className="h-3.5 w-3.5 text-[#CDF27E]" />
                      <span className="text-white font-semibold">
                        {SEARCH_ALGO_LABELS[searchResult.algorithm].name}:{" "}
                        {searchResult.executionTimeMs.toFixed(3)} ms
                      </span>
                      <span className="text-[#85A3B2]">vs</span>
                      <span className="text-[#FF5C8D]">
                        Linear: {searchResult.linearBaselineMs.toFixed(2)} ms
                      </span>
                    </div>
                    {searchResult.algorithm !== "linear" && (
                      <span className="rounded-full bg-[#CDF27E]/20 border border-[#CDF27E]/40 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#CDF27E]">
                        {searchResult.speedupFactor}x faster
                      </span>
                    )}
                  </div>
                )}

                {/* Search Results List */}
                <div className="max-h-[380px] overflow-y-auto p-2">
                  {!searchQuery.trim() ? (
                    <div className="px-3 py-5 text-center">
                      <p className="text-xs font-medium text-[#E9D8C8]">
                        Instant Prefix Autocomplete across 24,000 tracks
                      </p>
                      <p className="mt-1 text-[11px] text-[#85A3B2]">
                        Try typing a song title or artist name to compare{" "}
                        <span className="text-[#CDF27E]">Trie</span>,{" "}
                        <span className="text-[#A38DF2]">Binary Search</span>, and{" "}
                        <span className="text-[#FF5C8D]">Linear Search</span> live.
                      </p>
                      <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                        {["Blinding", "BTS", "Weeknd", "Dua Lipa", "Love", "Star"].map(
                          (sample) => (
                            <button
                              key={sample}
                              type="button"
                              onClick={() => onSearchChange(sample)}
                              className="rounded-full border border-white/10 bg-[#241C40] px-3 py-1 text-xs text-[#E9D8C8] transition-colors hover:border-[#CDF27E]/60 hover:text-[#CDF27E]"
                            >
                              {sample}
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  ) : isSearching ? (
                    <div className="flex items-center justify-center gap-2 py-8 text-xs text-[#85A3B2]">
                      <Activity className="h-4 w-4 animate-spin text-[#CDF27E]" />
                      Traversing {SEARCH_ALGO_LABELS[searchAlgorithm].name} index...
                    </div>
                  ) : searchResult && searchResult.matches.length > 0 ? (
                    <div className="space-y-1">
                      <div className="flex items-center justify-between px-2.5 py-1 text-[11px] text-[#85A3B2]">
                        <span>
                          Showing {searchResult.matches.length} of{" "}
                          {searchResult.totalMatches.toLocaleString()} matches
                        </span>
                        <span className="font-mono">
                          {searchResult.nodesVisited.toLocaleString()} ops
                        </span>
                      </div>
                      {searchResult.matches.map((song) => (
                        <div
                          key={song.idx}
                          className="group flex items-center gap-3 rounded-2xl p-2 transition-colors hover:bg-white/5"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              onPlaySong(song);
                              setDropdownOpen(false);
                            }}
                            className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-[#1E3442] border border-white/10"
                          >
                            {song.img && (
                              <img
                                src={song.img}
                                alt={song.name}
                                className="h-full w-full object-cover"
                                loading="lazy"
                              />
                            )}
                            <span className="absolute inset-0 flex items-center justify-center bg-[#142030]/60 opacity-0 transition-opacity group-hover:opacity-100">
                              <Play className="h-4 w-4 fill-[#CDF27E] text-[#CDF27E]" />
                            </span>
                          </button>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-[#E9D8C8]">
                              {song.name}
                            </p>
                            <p className="truncate text-xs text-[#85A3B2]">
                              {song.artist}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="hidden sm:inline-flex rounded-full bg-[#6F4BF2]/20 px-2 py-0.5 font-mono text-[10px] text-[#A38DF2]">
                              E {song.energy.toFixed(2)}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                onBuildGraph(song);
                                setDropdownOpen(false);
                              }}
                              title="Generate Smart Graph Playlist from this track"
                              className="inline-flex items-center gap-1 rounded-full bg-[#241C40] border border-[#6F4BF2]/40 px-2.5 py-1 text-[11px] font-semibold text-[#CDF27E] transition-all hover:bg-[#CDF27E] hover:text-[#142030]"
                            >
                              <GitBranch className="h-3 w-3" />
                              Graph
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="py-8 text-center text-xs text-[#85A3B2]">
                      No tracks matched &ldquo;{searchQuery}&rdquo; via{" "}
                      {SEARCH_ALGO_LABELS[searchAlgorithm].name}.
                      {searchAlgorithm === "binary" && (
                        <p className="mt-1 text-[11px] text-[#A38DF2]">
                          Tip: Binary Search matches exact prefixes from the start of
                          title/artist. Switch to Trie for word-token matching.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Right CTA Pill (NCS "Sign in" position -> Smart Graph Queue Launcher) */}
          <button
            type="button"
            onClick={onOpenGraphDrawer}
            className="hidden sm:inline-flex items-center gap-2 rounded-full bg-[#CDF27E] px-4 py-2 text-xs font-bold text-[#142030] shadow-lime-glow transition-transform hover:scale-[1.03] active:scale-[0.98]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Graph Queue</span>
            {graphCount > 0 && (
              <span className="rounded-full bg-[#142030]/15 px-1.5 py-0.5 font-mono text-[10px]">
                {graphCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Tabs */}
      <div className="flex items-center gap-1 border-t border-white/5 px-4 py-2 md:hidden overflow-x-auto">
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              className={`shrink-0 rounded-full px-3.5 py-1 text-xs font-semibold transition-all ${
                isActive
                  ? "bg-[#CDF27E] text-[#142030]"
                  : "bg-[#241C40] text-[#E9D8C8]/80"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </header>
  );
}
