"use client";

import React, { useState } from "react";
import {
  BarChart3,
  Heart,
  Pause,
  Play,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { getSpotifyTrackUrl, SpotifyIcon } from "@/lib/spotify";
import type { PopularityInsights, Song } from "@/types/music";

interface PopularityViewProps {
  insights: PopularityInsights | null;
  currentSong: Song | null;
  isPlaying: boolean;
  isFavorite: (song: Song) => boolean;
  onToggleFavorite: (song: Song) => void;
  onPlaySong: (song: Song, queue: Song[]) => void;
  onOpenSongDetail: (song: Song) => void;
  onExploreSortedByPopularity: () => void;
}

export function PopularityView({
  insights,
  currentSong,
  isPlaying,
  isFavorite,
  onToggleFavorite,
  onPlaySong,
  onOpenSongDetail,
  onExploreSortedByPopularity,
}: PopularityViewProps) {
  const [topLimit, setTopLimit] = useState<10 | 15 | 25>(15);
  const [hoveredBucket, setHoveredBucket] = useState<number | null>(null);

  if (!insights) {
    return (
      <div className="rounded-[2rem] bg-[#220C12] p-12 text-center text-sm text-[#EBE0C2]/70 shadow-panel">
        Menghitung statistik popularitas dari 65.795 lagu...
      </div>
    );
  }

  const maxBucketCount = Math.max(
    1,
    ...insights.buckets.map((b) => b.count)
  );
  const visibleTopSongs = insights.topSongs.slice(0, topLimit);

  const highPct =
    insights.totalWithScore > 0
      ? ((insights.tierCounts.high / insights.totalWithScore) * 100).toFixed(1)
      : "0.0";
  const medPct =
    insights.totalWithScore > 0
      ? ((insights.tierCounts.medium / insights.totalWithScore) * 100).toFixed(1)
      : "0.0";
  const lowPct =
    insights.totalWithScore > 0
      ? ((insights.tierCounts.low / insights.totalWithScore) * 100).toFixed(1)
      : "0.0";

  return (
    <section className="space-y-8">
      {/* Header Banner */}
      <div className="rounded-[2rem] bg-[#430102] p-6 sm:p-8 shadow-panel">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#220C12] px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-[#EBE0C2]">
              <BarChart3 className="h-3.5 w-3.5" />
              Dataset Analytics • Music_enriched.csv
            </span>
            <h1 className="mt-2.5 font-brand text-3xl sm:text-4xl font-extrabold tracking-tight text-[#EBE0C2]">
              Song Popularity Insights
            </h1>
            <p className="mt-1.5 max-w-2xl text-xs sm:text-sm text-[#EBE0C2]/75">
              Visualisasi distribusi, ringkasan skor, dan peringkat lagu berdasarkan
              kolom <code className="font-mono text-[#EBE0C2]">popularity</code> aktual
              dari{" "}
              <strong className="text-[#EBE0C2]">
                {insights.totalWithScore.toLocaleString()}
              </strong>{" "}
              lagu pada dataset (bukan data trending real-time).
            </p>
          </div>

          <button
            type="button"
            onClick={onExploreSortedByPopularity}
            className="inline-flex items-center gap-2 rounded-full bg-[#EBE0C2] px-5 py-2.5 text-xs font-extrabold text-[#000000] transition-transform hover:scale-[1.03]"
          >
            <TrendingUp className="h-4 w-4" />
            Urutkan Discover via Popularity
          </button>
        </div>
      </div>

      {/* 1. Popularity Overview Summary Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-[24px] bg-[#220C12] p-5 shadow-popup">
          <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#EBE0C2]/60">
            Average Popularity
          </p>
          <p className="mt-2 font-brand text-3xl font-extrabold text-[#EBE0C2]">
            {insights.averagePopularity.toFixed(1)}
            <span className="ml-1 text-base font-semibold text-[#EBE0C2]/55">
              / 100
            </span>
          </p>
          <p className="mt-1.5 font-mono text-xs text-[#EBE0C2]/65">
            Median: {insights.medianPopularity} •{" "}
            {insights.totalWithScore.toLocaleString()} tracks
          </p>
        </div>

        <div className="rounded-[24px] bg-[#220C12] p-5 shadow-popup">
          <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#EBE0C2]/60">
            Highest Popularity
          </p>
          <p className="mt-2 font-brand text-3xl font-extrabold text-[#EBE0C2]">
            {insights.highestPopularity}
            <span className="ml-1 text-base font-semibold text-[#EBE0C2]/55">
              / 100
            </span>
          </p>
          <p className="mt-1.5 font-mono text-xs text-[#EBE0C2]/65">
            Range skor: {insights.lowestPopularity} – {insights.highestPopularity}
          </p>
        </div>

        <div className="rounded-[24px] bg-[#220C12] p-5 shadow-popup">
          <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#EBE0C2]/60">
            High Score (70–100)
          </p>
          <p className="mt-2 font-brand text-3xl font-extrabold text-[#EBE0C2]">
            {insights.tierCounts.high.toLocaleString()}
          </p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#000000]">
            <div
              className="h-full rounded-full bg-[#EBE0C2]"
              style={{ width: `${highPct}%` }}
            />
          </div>
          <p className="mt-1.5 font-mono text-xs text-[#EBE0C2]/65">
            {highPct}% dari seluruh lagu
          </p>
        </div>

        <div className="rounded-[24px] bg-[#220C12] p-5 shadow-popup">
          <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#EBE0C2]/60">
            Medium (40–69) / Low (0–39)
          </p>
          <p className="mt-2 font-brand text-xl font-extrabold text-[#EBE0C2]">
            {insights.tierCounts.medium.toLocaleString()}{" "}
            <span className="text-[#EBE0C2]/45">/</span>{" "}
            {insights.tierCounts.low.toLocaleString()}
          </p>
          <div className="mt-3 flex h-1.5 w-full overflow-hidden rounded-full bg-[#000000]">
            <div
              className="h-full bg-[#EBE0C2]"
              style={{ width: `${medPct}%` }}
            />
            <div
              className="h-full bg-[#430102]"
              style={{ width: `${lowPct}%` }}
            />
          </div>
          <p className="mt-1.5 font-mono text-xs text-[#EBE0C2]/65">
            Med {medPct}% • Low {lowPct}%
          </p>
        </div>
      </div>

      {/* 2. Popularity Distribution Bar Chart (10 Buckets across all 65,795 rows) */}
      <div className="rounded-[28px] bg-[#220C12] p-5 sm:p-7 shadow-panel space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-[#EBE0C2]">
              Popularity Distribution
            </h2>
            <p className="text-xs text-[#EBE0C2]/65">
              Distribusi jumlah lagu pada tiap rentang skor popularitas (0–100).
            </p>
          </div>
          {hoveredBucket !== null && insights.buckets[hoveredBucket] && (
            <div className="rounded-full bg-[#430102] px-4 py-1.5 font-mono text-xs font-bold text-[#EBE0C2]">
              Score {insights.buckets[hoveredBucket].label}:{" "}
              {insights.buckets[hoveredBucket].count.toLocaleString()} lagu (
              {insights.buckets[hoveredBucket].percentage}%)
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-[#000000]/75 p-4 sm:p-6">
          <div className="grid h-60 grid-cols-10 items-end gap-2 sm:gap-3">
            {insights.buckets.map((bucket, idx) => {
              const heightPct = Math.max(
                4,
                Math.round((bucket.count / maxBucketCount) * 100)
              );
              const isHovered = hoveredBucket === idx;
              return (
                <div
                  key={bucket.label}
                  onMouseEnter={() => setHoveredBucket(idx)}
                  onMouseLeave={() => setHoveredBucket(null)}
                  className="group flex h-full flex-col items-center justify-end gap-2 cursor-pointer"
                >
                  <span
                    className={`font-mono text-[10px] font-bold transition-colors ${
                      isHovered ? "text-[#EBE0C2]" : "text-[#EBE0C2]/55"
                    }`}
                  >
                    {bucket.count >= 1000
                      ? `${(bucket.count / 1000).toFixed(1)}k`
                      : bucket.count}
                  </span>
                  <div className="flex w-full flex-1 items-end">
                    <div
                      className={`w-full rounded-t-xl transition-all duration-200 ${
                        isHovered
                          ? "bg-[#EBE0C2] shadow-play-glow"
                          : "bg-[#430102] group-hover:bg-[#EBE0C2]"
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="font-mono text-[10px] sm:text-[11px] font-semibold text-[#EBE0C2]/75">
                    {bucket.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3. Top Popular Songs Ranked Horizontal Bar Chart */}
      <div className="rounded-[28px] bg-[#220C12] p-5 sm:p-7 shadow-panel space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#EBE0C2]" />
              <h2 className="text-lg sm:text-xl font-extrabold text-[#EBE0C2]">
                Top Popular Songs
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-[#EBE0C2]/65">
              Peringkat lagu dengan skor popularitas tertinggi pada dataset. Klik
              baris lagu untuk melihat detail lengkap.
            </p>
          </div>

          <div className="inline-flex items-center gap-1 rounded-full bg-[#000000] p-1">
            {([10, 15, 25] as const).map((limit) => (
              <button
                key={limit}
                type="button"
                onClick={() => setTopLimit(limit)}
                className={`rounded-full px-3 py-1 font-mono text-xs font-bold transition-all ${
                  topLimit === limit
                    ? "bg-[#EBE0C2] text-[#000000]"
                    : "text-[#EBE0C2]/70 hover:text-[#EBE0C2]"
                }`}
              >
                Top {limit}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          {visibleTopSongs.map((song, idx) => {
            const score = song.popularity ?? 0;
            const isNowPlaying = currentSong?.idx === song.idx;
            const fav = isFavorite(song);

            return (
              <div
                key={song.idx}
                onClick={() => onOpenSongDetail(song)}
                className={`group grid cursor-pointer grid-cols-12 items-center gap-3 rounded-2xl p-2.5 sm:p-3 transition-all ${
                  isNowPlaying
                    ? "bg-[#430102] shadow-popup-hover ring-1 ring-[#EBE0C2]/45"
                    : "bg-[#000000]/55 hover:bg-[#430102]"
                }`}
              >
                {/* Rank & Play */}
                <div className="col-span-2 sm:col-span-1 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onPlaySong(song, visibleTopSongs);
                    }}
                    aria-label={`Play ${song.name}`}
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-mono text-xs font-extrabold transition-all ${
                      isNowPlaying
                        ? "bg-[#EBE0C2] text-[#000000]"
                        : "bg-[#220C12] text-[#EBE0C2] group-hover:bg-[#EBE0C2] group-hover:text-[#000000]"
                    }`}
                  >
                    {isNowPlaying && isPlaying ? (
                      <Pause className="h-3.5 w-3.5 fill-[#000000]" />
                    ) : (
                      <>
                        <span className="group-hover:hidden">#{idx + 1}</span>
                        <Play className="hidden h-3.5 w-3.5 translate-x-[0.5px] fill-current group-hover:block" />
                      </>
                    )}
                  </button>
                </div>

                {/* Cover + Title + Artist */}
                <div className="col-span-7 sm:col-span-5 flex items-center gap-3 min-w-0">
                  <img
                    src={song.img || "/images/vinyl-logo.png"}
                    alt={song.name}
                    loading="lazy"
                    className="h-11 w-11 shrink-0 rounded-xl object-cover bg-[#000000]"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#EBE0C2]">
                      {song.name}
                    </p>
                    <p className="truncate text-xs text-[#EBE0C2]/65">
                      {song.artist || "Unknown Artist"}
                      {song.year ? ` • ${song.year}` : ""}
                    </p>
                  </div>
                </div>

                {/* Horizontal Popularity Bar */}
                <div className="hidden sm:flex col-span-4 items-center gap-3">
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#220C12]">
                    <div
                      className="h-full rounded-full bg-[#EBE0C2] transition-all duration-300"
                      style={{ width: `${Math.max(4, score)}%` }}
                    />
                  </div>
                  <span className="w-10 text-right font-mono text-xs font-extrabold text-[#EBE0C2]">
                    {score}
                  </span>
                </div>

                {/* Score (mobile) + Favorite + Spotify */}
                <div className="col-span-3 sm:col-span-2 flex items-center justify-end gap-1.5">
                  <span className="sm:hidden rounded-full bg-[#430102] px-2 py-0.5 font-mono text-[11px] font-bold text-[#EBE0C2]">
                    {score}
                  </span>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFavorite(song);
                    }}
                    aria-label={`Toggle favorite for ${song.name}`}
                    className={`flex h-8 w-8 items-center justify-center rounded-full transition-all ${
                      fav
                        ? "bg-[#EBE0C2] text-[#430102]"
                        : "bg-[#220C12] text-[#EBE0C2]/75 hover:bg-[#EBE0C2] hover:text-[#000000]"
                    }`}
                  >
                    <Heart
                      className={`h-3.5 w-3.5 ${fav ? "fill-[#430102]" : ""}`}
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
                    <SpotifyIcon className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
