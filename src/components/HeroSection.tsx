"use client";

import React from "react";
import { ArrowDown, Compass, Play, Sparkles } from "lucide-react";
import type { RecommendedPlaylist, Song } from "@/types/music";

interface HeroSectionProps {
  featuredSongs: Song[];
  featuredPlaylist: RecommendedPlaylist | null;
  onExploreTracks: () => void;
  onExplorePlaylists: () => void;
  onPlaySong: (song: Song) => void;
  onOpenSongDetail: (song: Song) => void;
}

export function HeroSection({
  featuredSongs,
  featuredPlaylist,
  onExploreTracks,
  onExplorePlaylists,
  onPlaySong,
  onOpenSongDetail,
}: HeroSectionProps) {
  const showcaseTracks = featuredSongs.slice(0, 3);
  const heroTrack = showcaseTracks[0] ?? featuredPlaylist?.graph.seedSong ?? null;

  return (
    <section className="relative overflow-hidden rounded-[2rem] border border-[#85A3B2]/25 bg-gradient-to-br from-[#1E3442] via-[#142030] to-[#732553]/80 p-6 sm:p-10 lg:p-12 shadow-card">
      {/* MP088 Luminous Ambient Mesh Accents */}
      <div
        className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full opacity-45 blur-3xl"
        style={{ background: "radial-gradient(circle, #FF5C8D 0%, #732553 55%, transparent 75%)" }}
      />
      <div
        className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full opacity-25 blur-3xl"
        style={{ background: "radial-gradient(circle, #E9D8C8 0%, #732553 60%, transparent 78%)" }}
      />

      <div className="relative z-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
        {/* Left: Editorial Welcome Copy + Quick CTAs + Dataset Stat Strip */}
        <div className="lg:col-span-7 space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#FF5C8D]/45 bg-[#142030]/85 px-3.5 py-1.5 text-xs font-bold text-[#E9D8C8]">
            <span className="h-2 w-2 rounded-full bg-[#FF5C8D]" />
            <span>Spotify Music Explorer &amp; Auto Graph Playlist Engine</span>
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-[3.4rem] font-extrabold leading-[1.08] tracking-tight text-[#E9D8C8]">
            Jelajahi Ribuan Lagu,{" "}
            <span className="font-retro italic text-[#FF5C8D]">
              Temukan Vibe
            </span>{" "}
            Sempurnamu.
          </h1>

          <p className="max-w-xl text-sm sm:text-base leading-relaxed text-[#85A3B2]">
            Eksplorasi katalog Spotify skala besar secara instan, urutkan lagu
            berdasarkan fitur audio, simpan favoritmu, dan nikmati rekomendasi
            playlist otomatis yang dirangkai halus oleh algoritma{" "}
            <strong className="text-[#E9D8C8]">Weighted Graph</strong>.
          </p>

          {/* Primary & Secondary Quick Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onExploreTracks}
              className="inline-flex items-center gap-2 rounded-full bg-[#FF5C8D] px-6 py-3 text-sm font-extrabold text-[#142030] shadow-strawberry-glow transition-transform hover:scale-[1.03] active:scale-[0.98]"
            >
              <Compass className="h-4 w-4" />
              Explore Tracks
              <ArrowDown className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onExplorePlaylists}
              className="inline-flex items-center gap-2 rounded-full bg-[#E9D8C8] px-6 py-3 text-sm font-extrabold text-[#142030] shadow-siesta-glow transition-transform hover:scale-[1.03] active:scale-[0.98]"
            >
              <Sparkles className="h-4 w-4 text-[#732553]" />
              Auto Graph Playlist
            </button>
          </div>

          {/* Dataset & Algorithm Summary Pill Strip */}
          <div className="pt-3">
            <div className="inline-flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-[#85A3B2]/22 bg-[#142030]/85 px-4 py-2.5 font-mono text-[11px] sm:text-xs text-[#E9D8C8]">
              <span className="font-bold text-[#FF5C8D]">65,000+ Tracks</span>
              <span className="text-[#85A3B2]">•</span>
              <span className="font-bold text-[#E9D8C8]">13,000+ Artists</span>
              <span className="text-[#85A3B2]">•</span>
              <span className="text-[#85A3B2]">
                <strong className="text-[#E9D8C8]">O(log n)</strong> Search
              </span>
              <span className="text-[#85A3B2]">•</span>
              <span className="text-[#85A3B2]">
                <strong className="text-[#FF5C8D]">O(V+E)</strong> Graph
              </span>
            </div>
          </div>
        </div>

        {/* Right: Featured Visual Deck (NCS-style spotlight track card) */}
        <div className="lg:col-span-5">
          {heroTrack ? (
            <div className="relative mx-auto max-w-sm">
              {/* Decorative stacked cover cards behind spotlight */}
              {showcaseTracks[1]?.img && (
                <div className="pointer-events-none absolute -right-4 top-6 hidden sm:block h-44 w-44 rotate-6 overflow-hidden rounded-2xl border border-[#85A3B2]/25 opacity-50 shadow-xl">
                  <img
                    src={showcaseTracks[1].img}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </div>
              )}
              {showcaseTracks[2]?.img && (
                <div className="pointer-events-none absolute -left-4 bottom-6 hidden sm:block h-40 w-40 -rotate-6 overflow-hidden rounded-2xl border border-[#85A3B2]/25 opacity-45 shadow-xl">
                  <img
                    src={showcaseTracks[2].img}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </div>
              )}

              {/* Foreground Spotlight Track Card */}
              <div
                onClick={() => onOpenSongDetail(heroTrack)}
                className="group relative cursor-pointer overflow-hidden rounded-3xl border border-[#FF5C8D]/40 bg-[#142030] p-4 shadow-eggplant-glow transition-transform hover:-translate-y-1"
              >
                <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-[#1E3442]">
                  {heroTrack.img && (
                    <img
                      src={heroTrack.img}
                      alt={heroTrack.name}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  )}
                  <span className="absolute top-3 left-3 rounded-full bg-[#142030]/90 border border-[#E9D8C8]/25 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#E9D8C8]">
                    Spotlight Track
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onPlaySong(heroTrack);
                    }}
                    aria-label={`Play ${heroTrack.name}`}
                    className="absolute bottom-3 right-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#FF5C8D] text-[#142030] shadow-strawberry-glow transition-transform hover:scale-110"
                  >
                    <Play className="h-5 w-5 translate-x-[1px] fill-[#142030]" />
                  </button>
                </div>

                <div className="mt-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-base font-extrabold text-[#E9D8C8] group-hover:text-white">
                      {heroTrack.name}
                    </p>
                    <p className="truncate text-xs text-[#85A3B2]">
                      {heroTrack.artist}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#732553] px-2.5 py-1 font-mono text-[10px] font-bold text-[#E9D8C8]">
                    Detail →
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-sm animate-pulse rounded-3xl border border-[#85A3B2]/20 bg-[#142030] p-4">
              <div className="aspect-square w-full rounded-2xl bg-[#1E3442]" />
              <div className="mt-4 h-4 w-2/3 rounded-full bg-[#1E3442]" />
              <div className="mt-2 h-3 w-1/2 rounded-full bg-[#1E3442]" />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
