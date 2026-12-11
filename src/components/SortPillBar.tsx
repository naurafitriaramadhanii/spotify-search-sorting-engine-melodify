"use client";

import React from "react";
import {
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  Headphones,
  Loader2,
  Sparkles,
} from "lucide-react";
import {
  AUDIO_FEATURE_META,
  SORT_FEATURES,
  type AudioFeatureKey,
  type DatasetMeta,
  type SortDirection,
  type SortMetrics,
} from "@/types/music";

interface SortPillBarProps {
  activeFeature: AudioFeatureKey;
  direction: SortDirection;
  onlyWithPreview: boolean;
  isSorting: boolean;
  metrics: SortMetrics | null;
  meta: DatasetMeta | null;
  totalItems: number;
  onChangeFeature: (feature: AudioFeatureKey) => void;
  onToggleDirection: () => void;
  onToggleOnlyPreview: () => void;
}

export function SortPillBar({
  activeFeature,
  direction,
  onlyWithPreview,
  isSorting,
  metrics,
  meta,
  totalItems,
  onChangeFeature,
  onToggleDirection,
  onToggleOnlyPreview,
}: SortPillBarProps) {
  return (
    <section id="discover-section" className="scroll-mt-24 space-y-4">
      {/* Header Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#EBE0C2]">
              Discover music
            </h2>
            <span className="rounded-full bg-[#430102] px-3 py-0.5 font-mono text-[11px] font-bold text-[#EBE0C2]">
              {totalItems.toLocaleString()} tracks
            </span>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-[#EBE0C2]/65">
            {AUDIO_FEATURE_META[activeFeature].description}
            {meta && (
              <span className="hidden md:inline text-[#EBE0C2]/50">
                {" "}
                — Dari {meta.sourceRows.toLocaleString()} katalog lagu Spotify.
              </span>
            )}
          </p>
        </div>

        {/* MP3 Preview Filter */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleOnlyPreview}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition-all ${
              onlyWithPreview
                ? "bg-[#EBE0C2] text-[#000000]"
                : "bg-[#220C12] text-[#EBE0C2]/80 hover:bg-[#430102] hover:text-[#EBE0C2]"
            }`}
          >
            <Headphones className="h-3.5 w-3.5" />
            <span>MP3 Previews Only</span>
          </button>
        </div>
      </div>

      {/* Spotify-style Flat Rounded Pill Container (Damask #220C12, zero borders/gradients) */}
      <div className="rounded-3xl bg-[#220C12] p-3.5 sm:p-4 shadow-panel">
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
                      ? "bg-[#EBE0C2] text-[#000000] font-extrabold scale-[1.02]"
                      : "bg-[#000000]/65 text-[#EBE0C2]/85 font-semibold hover:bg-[#430102] hover:text-[#EBE0C2]"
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
            className="inline-flex items-center gap-1.5 rounded-full bg-[#430102] px-4 py-2 text-xs font-bold text-[#EBE0C2] transition-all hover:bg-[#EBE0C2] hover:text-[#000000]"
            title="Toggle Ascending / Descending Sort Order"
          >
            {direction === "desc" ? (
              <>
                <ArrowDownWideNarrow className="h-4 w-4" />
                <span>High → Low</span>
              </>
            ) : (
              <>
                <ArrowUpNarrowWide className="h-4 w-4" />
                <span>Low → High</span>
              </>
            )}
          </button>
        </div>

        {/* Concise Sort Status Strip */}
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 pt-2.5 text-[11px] sm:text-xs">
          <div className="flex flex-wrap items-center gap-2 font-mono">
            {isSorting ? (
              <span className="inline-flex items-center gap-1.5 text-[#EBE0C2]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Mengurutkan katalog lagu...
              </span>
            ) : metrics ? (
              <>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#000000]/65 px-3 py-1 text-[#EBE0C2]">
                  <Sparkles className="h-3 w-3 text-[#EBE0C2]" />
                  Sorted in <strong>{metrics.executionTimeMs.toFixed(2)} ms</strong>
                </span>
                <span className="rounded-full bg-[#430102] px-3 py-1 text-[#EBE0C2]">
                  {metrics.comparisons.toLocaleString()} comparisons
                </span>
              </>
            ) : null}
          </div>

          <span className="font-mono text-[11px] text-[#EBE0C2]/55">
            Klik kartu lagu untuk detail &amp; preview waveform
          </span>
        </div>
      </div>
    </section>
  );
}
