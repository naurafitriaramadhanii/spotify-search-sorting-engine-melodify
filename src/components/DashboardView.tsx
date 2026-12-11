"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  BarChart3,
  Heart,
  Pause,
  PieChart,
  Play,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { getSpotifyTrackUrl, SpotifyIcon } from "@/lib/spotify";
import type {
  GenreInsights,
  PopularityInsights,
  Song,
} from "@/types/music";

interface DashboardViewProps {
  genreInsights: GenreInsights | null;
  popularityInsights: PopularityInsights | null;
  currentSong: Song | null;
  isPlaying: boolean;
  isFavorite: (song: Song) => boolean;
  onToggleFavorite: (song: Song) => void;
  onPlaySong: (song: Song, queue: Song[]) => void;
  onOpenSongDetail: (song: Song) => void;
  onExploreGenre: (genre: string) => void;
  onExploreSortedByPopularity: () => void;
}

// Distinct curated slice colors that stay legible & tasteful on the dark #220C12 surface
const PIE_SLICE_COLORS = [
  "#EBE0C2", // Warm Ivory (Top 1)
  "#C85A6C", // Dusty Rose
  "#9E3A4D", // Deep Berry
  "#D9A07E", // Soft Terracotta
  "#7B2D3E", // Merlot
  "#B48A92", // Muted Mauve
  "#E3C29F", // Sand Cream
  "#6B1F2E", // Dark Claret
  "#A96E68", // Warm Clay
  "#8C5866", // Vintage Plum
  "#54202C", // Deep Wine (Others)
];

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function buildDonutArcPath(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  startAngle: number,
  endAngle: number
): string {
  // Guard full 360-degree single slice
  const clampedEnd = endAngle - startAngle >= 359.9 ? startAngle + 359.9 : endAngle;
  const largeArc = clampedEnd - startAngle > 180 ? 1 : 0;

  const p1 = polarToCartesian(cx, cy, outerR, startAngle);
  const p2 = polarToCartesian(cx, cy, outerR, clampedEnd);
  const p3 = polarToCartesian(cx, cy, innerR, clampedEnd);
  const p4 = polarToCartesian(cx, cy, innerR, startAngle);

  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    "Z",
  ].join(" ");
}

interface PieSlice {
  id: string;
  label: string;
  count: number;
  percentage: number;
  avgPopularity: number | null;
  color: string;
  startAngle: number;
  endAngle: number;
  isAggregate: boolean;
}

export function DashboardView({
  genreInsights,
  popularityInsights,
  currentSong,
  isPlaying,
  isFavorite,
  onToggleFavorite,
  onPlaySong,
  onOpenSongDetail,
  onExploreGenre,
  onExploreSortedByPopularity,
}: DashboardViewProps) {
  const [activeSliceIdx, setActiveSliceIdx] = useState<number | null>(null);
  const [topLimit, setTopLimit] = useState<10 | 15 | 25>(15);
  const [hoveredBucket, setHoveredBucket] = useState<number | null>(null);

  // Build Top 10 Genre slices + 1 "Genre Lainnya" slice so the Pie Chart stays crisp & readable
  const pieSlices = useMemo<PieSlice[]>(() => {
    if (!genreInsights || genreInsights.stats.length === 0) return [];

    const total = genreInsights.totalCategorized || 1;
    const top10 = genreInsights.stats.slice(0, 10);
    const rest = genreInsights.stats.slice(10);

    const combined: Array<{
      id: string;
      label: string;
      count: number;
      percentage: number;
      avgPopularity: number | null;
      isAggregate: boolean;
    }> = top10.map((s) => ({
      id: s.genre,
      label: s.genre,
      count: s.count,
      percentage: s.percentage,
      avgPopularity: s.avgPopularity,
      isAggregate: false,
    }));

    if (rest.length > 0) {
      let restCount = 0;
      let restPopWeighted = 0;
      let restPopCount = 0;
      for (let i = 0; i < rest.length; i++) {
        restCount += rest[i].count;
        if (rest[i].avgPopularity !== null) {
          restPopWeighted += rest[i].avgPopularity! * rest[i].count;
          restPopCount += rest[i].count;
        }
      }
      combined.push({
        id: "__other_genres__",
        label: `${rest.length} Genre Lainnya`,
        count: restCount,
        percentage: Math.round((restCount / total) * 1000) / 10,
        avgPopularity:
          restPopCount > 0
            ? Math.round((restPopWeighted / restPopCount) * 10) / 10
            : null,
        isAggregate: true,
      });
    }

    let currentAngle = 0;
    return combined.map((item, idx) => {
      const sweep = (item.count / total) * 360;
      const startAngle = currentAngle;
      const endAngle = currentAngle + sweep;
      currentAngle = endAngle;

      return {
        ...item,
        color: PIE_SLICE_COLORS[idx % PIE_SLICE_COLORS.length],
        startAngle,
        endAngle,
      };
    });
  }, [genreInsights]);

  if (!genreInsights || !popularityInsights) {
    return (
      <div className="rounded-[2rem] bg-[#220C12] p-12 text-center text-sm text-[#EBE0C2]/70 shadow-panel">
        Menyiapkan ringkasan statistik musik...
      </div>
    );
  }

  const focusedSlice =
    activeSliceIdx !== null ? pieSlices[activeSliceIdx] ?? null : null;
  const topGenre = genreInsights.stats[0];

  const maxBucketCount = Math.max(
    1,
    ...popularityInsights.buckets.map((b) => b.count)
  );
  const visibleTopSongs = popularityInsights.topSongs.slice(0, topLimit);

  const highPct =
    popularityInsights.totalWithScore > 0
      ? (
          (popularityInsights.tierCounts.high /
            popularityInsights.totalWithScore) *
          100
        ).toFixed(1)
      : "0.0";
  const medPct =
    popularityInsights.totalWithScore > 0
      ? (
          (popularityInsights.tierCounts.medium /
            popularityInsights.totalWithScore) *
          100
        ).toFixed(1)
      : "0.0";
  const lowPct =
    popularityInsights.totalWithScore > 0
      ? (
          (popularityInsights.tierCounts.low /
            popularityInsights.totalWithScore) *
          100
        ).toFixed(1)
      : "0.0";

  return (
    <section className="space-y-8">
      {/* Header Banner */}
      <div className="rounded-[2rem] bg-[#430102] p-6 sm:p-8 shadow-panel">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#220C12] px-3 py-1 text-xs font-bold text-[#EBE0C2]">
              <PieChart className="h-3.5 w-3.5" />
              Dashboard Musik
            </span>
            <h1 className="mt-2.5 font-brand text-3xl sm:text-4xl font-extrabold tracking-tight text-[#EBE0C2]">
              Statistik Genre &amp; Popularitas
            </h1>
            <p className="mt-1.5 max-w-2xl text-xs sm:text-sm text-[#EBE0C2]/75">
              Jelajahi sebaran {genreInsights.uniqueGenres} genre musik serta
              peringkat popularitas lagu di katalog Melodify.
            </p>
          </div>

          <button
            type="button"
            onClick={onExploreSortedByPopularity}
            className="inline-flex items-center gap-2 rounded-full bg-[#EBE0C2] px-5 py-2.5 text-xs font-extrabold text-[#000000] transition-transform hover:scale-[1.03]"
          >
            <TrendingUp className="h-4 w-4" />
            Jelajahi Lagu Terpopuler
          </button>
        </div>
      </div>

      {/* SECTION 1: GENRE PIE CHART DASHBOARD */}
      <div className="rounded-[28px] bg-[#220C12] p-5 sm:p-7 shadow-panel space-y-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#EBE0C2]">
              Distribusi Genre Lagu
            </h2>
            <p className="mt-0.5 text-xs sm:text-sm text-[#EBE0C2]/65">
              Arahkan kursor ke diagram untuk melihat detail, atau klik genre untuk
              langsung menjelajahi lagunya.
            </p>
          </div>

          {topGenre && (
            <div className="inline-flex items-center gap-2 rounded-full bg-[#430102] px-4 py-1.5 text-xs font-bold text-[#EBE0C2]">
              <span>Genre Terbanyak:</span>
              <span className="text-white">
                {topGenre.genre} ({topGenre.percentage}%)
              </span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          {/* Interactive SVG Pie / Donut Chart */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center">
            <div className="relative flex w-full max-w-[340px] items-center justify-center">
              <svg
                viewBox="0 0 320 320"
                className="h-auto w-full select-none"
                role="img"
                aria-label="Pie chart distribusi genre lagu Melodify"
              >
                {pieSlices.map((slice, idx) => {
                  const isActive = activeSliceIdx === idx;
                  const outerR = isActive ? 142 : 132;
                  const innerR = 76;
                  const pathD = buildDonutArcPath(
                    160,
                    160,
                    outerR,
                    innerR,
                    slice.startAngle,
                    slice.endAngle
                  );

                  return (
                    <path
                      key={slice.id}
                      d={pathD}
                      fill={slice.color}
                      stroke="#220C12"
                      strokeWidth={2}
                      className="cursor-pointer transition-all duration-200"
                      opacity={
                        activeSliceIdx === null || isActive ? 1 : 0.45
                      }
                      onMouseEnter={() => setActiveSliceIdx(idx)}
                      onMouseLeave={() => setActiveSliceIdx(null)}
                      onClick={() => {
                        if (!slice.isAggregate) {
                          onExploreGenre(slice.label);
                        }
                      }}
                    />
                  );
                })}
              </svg>

              {/* Center Readout Inside Donut */}
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-10 text-center">
                {focusedSlice ? (
                  <>
                    <span className="truncate max-w-[140px] text-xs font-extrabold text-[#EBE0C2]">
                      {focusedSlice.label}
                    </span>
                    <span className="mt-0.5 font-brand text-2xl font-extrabold text-white">
                      {focusedSlice.percentage}%
                    </span>
                    <span className="font-mono text-[11px] text-[#EBE0C2]/70">
                      {focusedSlice.count.toLocaleString()} lagu
                    </span>
                    {focusedSlice.avgPopularity !== null && (
                      <span className="mt-0.5 font-mono text-[10px] text-[#EBE0C2]/60">
                        Avg Pop {focusedSlice.avgPopularity}
                      </span>
                    )}
                  </>
                ) : (
                  <>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#EBE0C2]/60">
                      Total Genre
                    </span>
                    <span className="mt-0.5 font-brand text-3xl font-extrabold text-[#EBE0C2]">
                      {genreInsights.uniqueGenres}
                    </span>
                    <span className="font-mono text-[11px] text-[#EBE0C2]/65">
                      {genreInsights.totalCategorized.toLocaleString()} lagu
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Right: Interactive Legend & All Genres Grid */}
          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {pieSlices.map((slice, idx) => {
                const isActive = activeSliceIdx === idx;
                return (
                  <button
                    key={slice.id}
                    type="button"
                    disabled={slice.isAggregate}
                    onMouseEnter={() => setActiveSliceIdx(idx)}
                    onMouseLeave={() => setActiveSliceIdx(null)}
                    onClick={() => {
                      if (!slice.isAggregate) {
                        onExploreGenre(slice.label);
                      }
                    }}
                    className={`flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 text-left transition-all ${
                      isActive
                        ? "bg-[#430102] ring-1 ring-[#EBE0C2]/45"
                        : "bg-[#000000]/55 hover:bg-[#430102]"
                    } disabled:cursor-default`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="h-3.5 w-3.5 shrink-0 rounded-full"
                        style={{ backgroundColor: slice.color }}
                      />
                      <div className="min-w-0">
                        <p className="truncate text-xs sm:text-sm font-bold text-[#EBE0C2]">
                          {slice.label}
                        </p>
                        <p className="font-mono text-[10px] text-[#EBE0C2]/60">
                          {slice.count.toLocaleString()} lagu
                          {slice.avgPopularity !== null
                            ? ` • Pop ${slice.avgPopularity}`
                            : ""}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <span className="font-mono text-xs font-extrabold text-[#EBE0C2]">
                        {slice.percentage}%
                      </span>
                      {!slice.isAggregate && (
                        <ArrowRight className="h-3.5 w-3.5 text-[#EBE0C2]/60" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Quick Pills for Remaining Smaller Genres */}
            {genreInsights.stats.length > 10 && (
              <div className="rounded-2xl bg-[#000000]/50 p-3.5">
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#EBE0C2]/60">
                  Genre Lainnya (Klik untuk menjelajahi)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {genreInsights.stats.slice(10).map((g) => (
                    <button
                      key={g.genre}
                      type="button"
                      onClick={() => onExploreGenre(g.genre)}
                      className="rounded-full bg-[#220C12] px-3 py-1 text-xs font-semibold text-[#EBE0C2] transition-colors hover:bg-[#EBE0C2] hover:text-[#000000]"
                    >
                      {g.genre}{" "}
                      <span className="font-mono text-[10px] opacity-70">
                        ({g.count.toLocaleString()})
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* SECTION 2: POPULARITY SUMMARY OVERVIEW */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-[24px] bg-[#220C12] p-5 shadow-popup">
          <p className="text-xs font-bold uppercase tracking-wider text-[#EBE0C2]/60">
            Rata-Rata Popularitas
          </p>
          <p className="mt-2 font-brand text-3xl font-extrabold text-[#EBE0C2]">
            {popularityInsights.averagePopularity.toFixed(1)}
            <span className="ml-1 text-base font-semibold text-[#EBE0C2]/55">
              / 100
            </span>
          </p>
          <p className="mt-1.5 text-xs text-[#EBE0C2]/65">
            Median {popularityInsights.medianPopularity} dari{" "}
            {popularityInsights.totalWithScore.toLocaleString()} lagu
          </p>
        </div>

        <div className="rounded-[24px] bg-[#220C12] p-5 shadow-popup">
          <p className="text-xs font-bold uppercase tracking-wider text-[#EBE0C2]/60">
            Popularitas Tertinggi
          </p>
          <p className="mt-2 font-brand text-3xl font-extrabold text-[#EBE0C2]">
            {popularityInsights.highestPopularity}
            <span className="ml-1 text-base font-semibold text-[#EBE0C2]/55">
              / 100
            </span>
          </p>
          <p className="mt-1.5 text-xs text-[#EBE0C2]/65">
            Rentang skor {popularityInsights.lowestPopularity} –{" "}
            {popularityInsights.highestPopularity}
          </p>
        </div>

        <div className="rounded-[24px] bg-[#220C12] p-5 shadow-popup">
          <p className="text-xs font-bold uppercase tracking-wider text-[#EBE0C2]/60">
            Popularitas Tinggi (70–100)
          </p>
          <p className="mt-2 font-brand text-3xl font-extrabold text-[#EBE0C2]">
            {popularityInsights.tierCounts.high.toLocaleString()}
          </p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#000000]">
            <div
              className="h-full rounded-full bg-[#EBE0C2]"
              style={{ width: `${highPct}%` }}
            />
          </div>
          <p className="mt-1.5 text-xs text-[#EBE0C2]/65">
            {highPct}% dari seluruh katalog
          </p>
        </div>

        <div className="rounded-[24px] bg-[#220C12] p-5 shadow-popup">
          <p className="text-xs font-bold uppercase tracking-wider text-[#EBE0C2]/60">
            Menengah (40–69) / Rendah (0–39)
          </p>
          <p className="mt-2 font-brand text-xl font-extrabold text-[#EBE0C2]">
            {popularityInsights.tierCounts.medium.toLocaleString()}{" "}
            <span className="text-[#EBE0C2]/45">/</span>{" "}
            {popularityInsights.tierCounts.low.toLocaleString()}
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
          <p className="mt-1.5 text-xs text-[#EBE0C2]/65">
            Menengah {medPct}% • Rendah {lowPct}%
          </p>
        </div>
      </div>

      {/* SECTION 3: POPULARITY DISTRIBUTION BAR CHART */}
      <div className="rounded-[28px] bg-[#220C12] p-5 sm:p-7 shadow-panel space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-[#EBE0C2]" />
              <h2 className="text-lg sm:text-xl font-extrabold text-[#EBE0C2]">
                Distribusi Skor Popularitas
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-[#EBE0C2]/65">
              Jumlah lagu berdasarkan rentang nilai popularitas (0–100).
            </p>
          </div>
          {hoveredBucket !== null && popularityInsights.buckets[hoveredBucket] && (
            <div className="rounded-full bg-[#430102] px-4 py-1.5 font-mono text-xs font-bold text-[#EBE0C2]">
              Skor {popularityInsights.buckets[hoveredBucket].label}:{" "}
              {popularityInsights.buckets[hoveredBucket].count.toLocaleString()}{" "}
              lagu ({popularityInsights.buckets[hoveredBucket].percentage}%)
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-[#000000]/75 p-4 sm:p-6">
          <div className="grid h-56 grid-cols-10 items-end gap-2 sm:gap-3">
            {popularityInsights.buckets.map((bucket, idx) => {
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

      {/* SECTION 4: TOP POPULAR SONGS RANKED LIST */}
      <div className="rounded-[28px] bg-[#220C12] p-5 sm:p-7 shadow-panel space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#EBE0C2]" />
              <h2 className="text-lg sm:text-xl font-extrabold text-[#EBE0C2]">
                Lagu Terpopuler
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-[#EBE0C2]/65">
              Peringkat lagu dengan skor popularitas tertinggi. Klik lagu untuk
              melihat detail lengkap.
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
                      {song.genre ? ` • ${song.genre}` : ""}
                      {song.year ? ` • ${song.year}` : ""}
                      {!song.preview ? " • Preview tidak tersedia" : ""}
                    </p>
                  </div>
                </div>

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
