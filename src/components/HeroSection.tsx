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

/**
 * Spotify-Style Solid Flat Hero Banner (zero gradients, zero harsh borders)
 * Palette: #000000 (corset), #220C12 (damask), #430102 (rose), #EBE0C2 (rosary)
 */
export function HeroSection({
  featuredSongs,
  featuredPlaylist,
  onExploreTracks,
  onExplorePlaylists,
  onPlaySong,
  onOpenSongDetail,
}: HeroSectionProps) {
  // Prefer spotlight tracks that have real cover art so the hero showcase always pops
  const showcaseTracks = featuredSongs.filter((s) => Boolean(s.img)).slice(0, 3);
  const heroTrack =
    showcaseTracks[0] ?? featuredPlaylist?.graph.seedSong ?? featuredSongs[0] ?? null;

  return (
    <section className="relative overflow-hidden rounded-[2rem] bg-[#220C12] p-6 sm:p-10 lg:p-12 shadow-panel">
      {/* Concert Background Layer (30% opacity, flat dark base without gradient) */}
      <img
        src="/images/concert-hero.jpg?v=3"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-30 select-none"
      />

      <div className="relative z-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
        {/* Left: Editorial Welcome Copy + Quick CTAs + Dataset Stat Strip */}
        <div className="lg:col-span-7 space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#430102] px-4 py-1.5 text-xs font-bold text-[#EBE0C2]">
            <span className="h-2 w-2 rounded-full bg-[#EBE0C2]" />
            <span>Spotify Music Explorer &amp; Auto Graph Playlist Engine</span>
          </div>

          <h1 className="font-brand text-3xl sm:text-5xl lg:text-[3.35rem] font-extrabold leading-[1.08] tracking-tight text-[#EBE0C2]">
            Jelajahi Ribuan Lagu, Temukan Vibe Sempurnamu.
          </h1>

          <p className="max-w-xl text-sm sm:text-base leading-relaxed text-[#EBE0C2]/70">
            Eksplorasi katalog Spotify skala besar secara instan, urutkan lagu
            berdasarkan fitur audio, simpan favoritmu, dan nikmati rekomendasi
            playlist otomatis yang dirangkai halus oleh algoritma{" "}
            <strong className="text-[#EBE0C2]">Weighted Graph</strong>.
          </p>

          {/* Primary & Secondary Quick Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onExploreTracks}
              className="inline-flex items-center gap-2 rounded-full bg-[#EBE0C2] px-6 py-3 text-sm font-extrabold text-[#000000] shadow-md transition-transform hover:scale-[1.03] active:scale-[0.98]"
            >
              <Compass className="h-4 w-4" />
              Explore Tracks
              <ArrowDown className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onExplorePlaylists}
              className="inline-flex items-center gap-2 rounded-full bg-[#430102] px-6 py-3 text-sm font-extrabold text-[#EBE0C2] shadow-md transition-all hover:bg-[#000000] active:scale-[0.98]"
            >
              <Sparkles className="h-4 w-4" />
              Auto Graph Playlist
            </button>
          </div>

          {/* Dataset & Algorithm Summary Pill Strip */}
          <div className="pt-3">
            <div className="inline-flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl bg-[#000000]/75 px-4 py-2.5 font-mono text-[11px] sm:text-xs text-[#EBE0C2]">
              <span className="font-bold text-[#EBE0C2]">65,000+ Tracks</span>
              <span className="text-[#EBE0C2]/40">•</span>
              <span className="font-bold text-[#EBE0C2]">13,000+ Artists</span>
              <span className="text-[#EBE0C2]/40">•</span>
              <span className="text-[#EBE0C2]/75">
                <strong className="text-[#EBE0C2]">O(log n)</strong> Search
              </span>
              <span className="text-[#EBE0C2]/40">•</span>
              <span className="text-[#EBE0C2]/75">
                <strong className="text-[#EBE0C2]">O(V+E)</strong> Graph
              </span>
            </div>
          </div>
        </div>

        {/* Right: Featured Pop-Up Spotlight Track Card */}
        <div className="lg:col-span-5">
          {heroTrack ? (
            <div className="relative mx-auto max-w-sm">
              {/* Decorative stacked covers behind spotlight */}
              {showcaseTracks[1]?.img && (
                <div className="pointer-events-none absolute -right-4 top-6 hidden sm:block h-44 w-44 rotate-6 overflow-hidden rounded-2xl opacity-40 shadow-popup">
                  <img
                    src={showcaseTracks[1].img}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </div>
              )}
              {showcaseTracks[2]?.img && (
                <div className="pointer-events-none absolute -left-4 bottom-6 hidden sm:block h-40 w-40 -rotate-6 overflow-hidden rounded-2xl opacity-35 shadow-popup">
                  <img
                    src={showcaseTracks[2].img}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </div>
              )}

              {/* Foreground Borderless Pop-Up Spotlight Card */}
              <div
                onClick={() => onOpenSongDetail(heroTrack)}
                className="group relative cursor-pointer overflow-hidden rounded-[26px] bg-[#430102] p-4 shadow-popup-hover ring-1 ring-[#EBE0C2]/45 transition-all duration-300 hover:-translate-y-2 hover:scale-[1.02]"
              >
                <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-[#000000]">
                  {heroTrack.img && (
                    <img
                      src={heroTrack.img}
                      alt={heroTrack.name}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  )}
                  <span className="absolute top-3 left-3 rounded-full bg-[#000000]/85 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#EBE0C2]">
                    Spotlight Track
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onPlaySong(heroTrack);
                    }}
                    aria-label={`Play ${heroTrack.name}`}
                    className="absolute bottom-3 right-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#EBE0C2] text-[#000000] shadow-md transition-transform hover:scale-110"
                  >
                    <Play className="h-5 w-5 translate-x-[1px] fill-[#000000]" />
                  </button>
                </div>

                <div className="mt-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-base font-extrabold text-[#EBE0C2]">
                      {heroTrack.name}
                    </p>
                    <p className="truncate text-xs text-[#EBE0C2]/70">
                      {heroTrack.artist}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#220C12] px-3 py-1 font-mono text-[10px] font-bold text-[#EBE0C2]">
                    Detail →
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-sm animate-pulse rounded-[26px] bg-[#430102] p-4 shadow-popup">
              <div className="aspect-square w-full rounded-2xl bg-[#220C12]" />
              <div className="mt-4 h-4 w-2/3 rounded-full bg-[#220C12]" />
              <div className="mt-2 h-3 w-1/2 rounded-full bg-[#220C12]" />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
