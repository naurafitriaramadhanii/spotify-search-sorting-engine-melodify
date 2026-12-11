"use client";

import React from "react";
import {
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  Cpu,
  Headphones,
  Loader2,
} from "lucide-react";
import {
  AUDIO_FEATURE_META,
  SORT_FEATURES,
  type AudioFeatureKey,
  type DatasetMeta,
  type SortAlgorithmType,
  type SortDirection,
  type SortMetrics,
} from "@/types/music";

interface SortPillBarProps {
  activeFeature: AudioFeatureKey;
  direction: SortDirection;
  algorithm: SortAlgorithmType;
  onlyWithPreview: boolean;
  isSorting: boolean;
  metrics: SortMetrics | null;
  meta: DatasetMeta | null;
  totalItems: number;
  onChangeFeature: (feature: AudioFeatureKey) => void;
  onToggleDirection: () => void;
  onChangeAlgorithm: (algo: SortAlgorithmType) => void;
  onToggleOnlyPreview: () => void;
}

export function SortPillBar({
  activeFeature,
  direction,
  algorithm,
  onlyWithPreview,
  isSorting,
  metrics,
  meta,
  totalItems,
  onChangeFeature,
  onToggleDirection,
  onChangeAlgorithm,
  onToggleOnlyPreview,
}: SortPillBarProps) {
  return (
    <section className="space-y-4">
      {/* Header Row matching NCS "Discover music" + MP088 controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#E9D8C8]">
              Discover music
            </h1>
            <span className="rounded-full border border-[#FF5C8D]/40 bg-[#732553]/60 px-3 py-0.5 font-mono text-[11px] font-semibold text-[#E9D8C8]">
              {totalItems.toLocaleString()} tracks
            </span>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-[#85A3B2]">
            {AUDIO_FEATURE_META[activeFeature].description}
            {meta && (
              <span className="hidden md:inline text-[#85A3B2]/80">
                {" "}
                — Diolah dari {meta.sourceRows.toLocaleString()} lagu{" "}
                <code className="text-[#E9D8C8]">Music.csv</code>.
              </span>
            )}
          </p>
        </div>

        {/* Algorithm Selector (Merge Sort vs Quick Sort) + MP3 Preview Filter */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-full border border-[#85A3B2]/25 bg-[#1E3442] p-1">
            <button
              type="button"
              onClick={() => onChangeAlgorithm("merge")}
              className={`rounded-full px-3 py-1 text-xs font-bold transition-all ${
                algorithm === "merge"
                  ? "bg-[#732553] text-[#E9D8C8] shadow-eggplant-glow"
                  : "text-[#85A3B2] hover:text-[#E9D8C8]"
              }`}
            >
              Merge Sort
            </button>
            <button
              type="button"
              onClick={() => onChangeAlgorithm("quick")}
              className={`rounded-full px-3 py-1 text-xs font-bold transition-all ${
                algorithm === "quick"
                  ? "bg-[#FF5C8D] text-[#142030] shadow-strawberry-glow"
                  : "text-[#85A3B2] hover:text-[#E9D8C8]"
              }`}
            >
              Quick Sort
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleOnlyPreview}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all ${
              onlyWithPreview
                ? "border-[#E9D8C8] bg-[#E9D8C8] text-[#142030]"
                : "border-[#85A3B2]/25 bg-[#1E3442] text-[#85A3B2] hover:border-[#FF5C8D]/50 hover:text-[#E9D8C8]"
            }`}
          >
            <Headphones className="h-3.5 w-3.5" />
            <span>MP3 Previews</span>
          </button>
        </div>
      </div>

      {/* MP088 Rounded Pill Container for Audio Feature Sorting */}
      <div className="rounded-3xl border border-[#85A3B2]/22 bg-[#1E3442]/80 p-3 sm:p-4 shadow-card backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {/* Audio Feature Sort Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {SORT_FEATURES.map((featureKey) => {
              const isActive = activeFeature === featureKey;
              const info = AUDIO_FEATURE_META[featureKey];
              return (
                <button
                  key={featureKey}
                  type="button"
                  onClick={() => onChangeFeature(featureKey)}
                  className={`rounded-full px-4 py-2 text-xs sm:text-sm transition-all duration-150 ${
                    isActive
                      ? "bg-[#FF5C8D] text-[#142030] font-extrabold shadow-strawberry-glow scale-[1.02]"
                      : "bg-[#142030]/85 text-[#E9D8C8] font-medium border border-[#85A3B2]/18 hover:bg-[#732553] hover:border-[#FF5C8D]/50 hover:text-white"
                  }`}
                >
                  {info.label}
                </button>
              );
            })}
          </div>

          {/* Direction Toggle (Asc / Desc) */}
          <button
            type="button"
            onClick={onToggleDirection}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#FF5C8D]/45 bg-[#142030] px-3.5 py-2 text-xs font-bold text-[#E9D8C8] transition-all hover:bg-[#732553] hover:border-[#FF5C8D]"
            title="Toggle Ascending / Descending Sort Order"
          >
            {direction === "desc" ? (
              <>
                <ArrowDownWideNarrow className="h-4 w-4 text-[#FF5C8D]" />
                <span>High → Low</span>
              </>
            ) : (
              <>
                <ArrowUpNarrowWide className="h-4 w-4 text-[#E9D8C8]" />
                <span>Low → High</span>
              </>
            )}
          </button>
        </div>

        {/* Live Sorting Execution Metrics Strip */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#85A3B2]/15 pt-2.5 text-[11px] sm:text-xs">
          <div className="flex flex-wrap items-center gap-2 font-mono">
            {isSorting ? (
              <span className="inline-flex items-center gap-1.5 text-[#FF5C8D]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Mengurutkan via{" "}
                {algorithm === "merge" ? "Merge Sort" : "3-Way Quick Sort"}...
              </span>
            ) : metrics ? (
              <>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#142030] border border-[#85A3B2]/20 px-2.5 py-0.5 text-[#E9D8C8]">
                  <Cpu className="h-3 w-3 text-[#FF5C8D]" />
                  {metrics.algorithm === "merge"
                    ? "Merge Sort"
                    : "3-Way Quick Sort"}
                </span>
                <span className="rounded-full bg-[#732553]/65 px-2.5 py-0.5 text-[#E9D8C8]">
                  Time:{" "}
                  <strong className="text-white">
                    {metrics.executionTimeMs.toFixed(2)} ms
                  </strong>
                </span>
                <span className="rounded-full bg-[#FF5C8D]/20 border border-[#FF5C8D]/30 px-2.5 py-0.5 text-[#E9D8C8]">
                  Comparisons:{" "}
                  <strong className="text-[#FF5C8D]">
                    {metrics.comparisons.toLocaleString()}
                  </strong>
                </span>
              </>
            ) : null}
          </div>

          <span className="font-mono text-[11px] text-[#85A3B2]">
            {algorithm === "merge"
              ? "Worst-case O(N log N) • Stable"
              : "Avg O(N log N) • 3-Way In-Place"}
          </span>
        </div>
      </div>
    </section>
  );
}
