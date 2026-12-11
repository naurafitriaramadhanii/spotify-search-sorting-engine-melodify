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
      {/* Header Row matching NCS "Discover music" + right action/telemetry */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Discover music
            </h1>
            <span className="rounded-full border border-[#6F4BF2]/40 bg-[#241C40] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#A38DF2]">
              {totalItems.toLocaleString()} tracks
            </span>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-[#85A3B2]">
            {AUDIO_FEATURE_META[activeFeature].description}
            {meta && (
              <span className="hidden md:inline text-[#85A3B2]/75">
                {" "}
                — Preprocessed from {meta.sourceRows.toLocaleString()} raw{" "}
                <code className="text-[#E9D8C8]">Music.csv</code> tracks.
              </span>
            )}
          </p>
        </div>

        {/* Algorithm Selector (Merge Sort vs Quick Sort) + MP3 Preview Filter */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-full border border-white/10 bg-[#241C40] p-1">
            <button
              type="button"
              onClick={() => onChangeAlgorithm("merge")}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                algorithm === "merge"
                  ? "bg-[#6F4BF2] text-white shadow-purple-glow"
                  : "text-[#85A3B2] hover:text-white"
              }`}
            >
              Merge Sort
            </button>
            <button
              type="button"
              onClick={() => onChangeAlgorithm("quick")}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                algorithm === "quick"
                  ? "bg-gradient-to-r from-[#FF5C8D] to-[#732553] text-white shadow-pink-glow"
                  : "text-[#85A3B2] hover:text-white"
              }`}
            >
              Quick Sort
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleOnlyPreview}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all ${
              onlyWithPreview
                ? "border-[#CDF27E]/60 bg-[#CDF27E]/15 text-[#CDF27E]"
                : "border-white/10 bg-[#241C40] text-[#85A3B2] hover:border-white/25 hover:text-[#E9D8C8]"
            }`}
          >
            <Headphones className="h-3.5 w-3.5" />
            <span>MP3 Previews</span>
          </button>
        </div>
      </div>

      {/* NCS-Style Rounded Pill Container for Audio Feature Sorting */}
      <div className="rounded-3xl border border-white/10 bg-[#241C40]/72 p-3 sm:p-4 shadow-card backdrop-blur-md">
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
                      ? "bg-[#CDF27E] text-[#142030] font-bold shadow-lime-glow scale-[1.02]"
                      : "bg-[#142030]/75 text-[#E9D8C8] font-medium border border-white/5 hover:bg-[#6F4BF2]/30 hover:border-[#6F4BF2]/40 hover:text-white"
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
            className="inline-flex items-center gap-1.5 rounded-full border border-[#6F4BF2]/45 bg-[#142030] px-3.5 py-2 text-xs font-semibold text-[#E9D8C8] transition-all hover:border-[#CDF27E] hover:text-[#CDF27E]"
            title="Toggle Ascending / Descending Sort Order"
          >
            {direction === "desc" ? (
              <>
                <ArrowDownWideNarrow className="h-4 w-4 text-[#CDF27E]" />
                <span>High → Low (Desc)</span>
              </>
            ) : (
              <>
                <ArrowUpNarrowWide className="h-4 w-4 text-[#FF5C8D]" />
                <span>Low → High (Asc)</span>
              </>
            )}
          </button>
        </div>

        {/* Live Sorting Execution Metrics Strip */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/8 pt-2.5 text-[11px] sm:text-xs">
          <div className="flex flex-wrap items-center gap-2 font-mono">
            {isSorting ? (
              <span className="inline-flex items-center gap-1.5 text-[#CDF27E]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Running manual {algorithm === "merge" ? "Merge Sort" : "3-Way Quick Sort"}...
              </span>
            ) : metrics ? (
              <>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#142030] border border-white/10 px-2.5 py-0.5 text-[#CDF27E]">
                  <Cpu className="h-3 w-3" />
                  {metrics.algorithm === "merge" ? "Merge Sort" : "3-Way Quick Sort"}
                </span>
                <span className="rounded-full bg-[#6F4BF2]/20 px-2.5 py-0.5 text-[#A38DF2]">
                  Time: <strong className="text-white">{metrics.executionTimeMs.toFixed(2)} ms</strong>
                </span>
                <span className="rounded-full bg-[#FF5C8D]/18 px-2.5 py-0.5 text-[#FF5C8D]">
                  Comparisons:{" "}
                  <strong className="text-white">
                    {metrics.comparisons.toLocaleString()}
                  </strong>
                </span>
                <span className="hidden md:inline-flex rounded-full bg-white/5 px-2.5 py-0.5 text-[#85A3B2]">
                  {metrics.algorithm === "merge" ? "Merges" : "Swaps"}:{" "}
                  <strong className="ml-1 text-[#E9D8C8]">
                    {metrics.swapsOrMerges.toLocaleString()}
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
