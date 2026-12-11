"use client";

import React from "react";
import {
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  Calendar,
  Headphones,
  Loader2,
  Sparkles,
  X,
} from "lucide-react";
import {
  SORT_FIELD_META,
  SORT_FIELDS,
  type DatasetMeta,
  type SortDirection,
  type SortFieldKey,
  type SortMetrics,
} from "@/types/music";

interface SortPillBarProps {
  activeFeature: SortFieldKey;
  direction: SortDirection;
  onlyWithPreview: boolean;
  minYear: number | null;
  maxYear: number | null;
  availableYears: number[];
  isSorting: boolean;
  metrics: SortMetrics | null;
  meta: DatasetMeta | null;
  totalItems: number;
  onChangeFeature: (feature: SortFieldKey) => void;
  onToggleDirection: () => void;
  onToggleOnlyPreview: () => void;
  onChangeYearRange: (minYear: number | null, maxYear: number | null) => void;
}

const DECADE_PRESETS: Array<{
  value: string;
  label: string;
  min: number;
  max: number;
}> = [
  { value: "range:2020-2021", label: "2020 – 2021 (Latest)", min: 2020, max: 2021 },
  { value: "range:2015-2019", label: "2015 – 2019", min: 2015, max: 2019 },
  { value: "range:2010-2014", label: "2010 – 2014", min: 2010, max: 2014 },
  { value: "range:2000-2009", label: "2000s (2000 – 2009)", min: 2000, max: 2009 },
  { value: "range:1990-1999", label: "1990s (1990 – 1999)", min: 1990, max: 1999 },
  { value: "range:1980-1989", label: "1980s (1980 – 1989)", min: 1980, max: 1989 },
  { value: "range:1958-1979", label: "Classic (1958 – 1979)", min: 1958, max: 1979 },
];

export function SortPillBar({
  activeFeature,
  direction,
  onlyWithPreview,
  minYear,
  maxYear,
  availableYears,
  isSorting,
  metrics,
  meta,
  totalItems,
  onChangeFeature,
  onToggleDirection,
  onToggleOnlyPreview,
  onChangeYearRange,
}: SortPillBarProps) {
  const activeMeta = SORT_FIELD_META[activeFeature];
  const hasYearFilter = minYear !== null || maxYear !== null;

  // Encode current year selection for the <select> value
  const selectedYearValue = (() => {
    if (minYear === null && maxYear === null) return "all";
    if (minYear !== null && minYear === maxYear) return `year:${minYear}`;
    const preset = DECADE_PRESETS.find(
      (p) => p.min === minYear && p.max === maxYear
    );
    return preset ? preset.value : "all";
  })();

  const handleYearSelectChange = (val: string) => {
    if (val === "all") {
      onChangeYearRange(null, null);
      return;
    }
    if (val.startsWith("year:")) {
      const y = parseInt(val.slice(5), 10);
      if (Number.isFinite(y)) {
        onChangeYearRange(y, y);
      }
      return;
    }
    const preset = DECADE_PRESETS.find((p) => p.value === val);
    if (preset) {
      onChangeYearRange(preset.min, preset.max);
    }
  };

  return (
    <section id="discover-section" className="scroll-mt-24 space-y-4">
      {/* Header Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#EBE0C2]">
              Discover music
            </h2>
            <span className="rounded-full bg-[#430102] px-3 py-0.5 font-mono text-[11px] font-bold text-[#EBE0C2]">
              {totalItems.toLocaleString()} tracks
            </span>
            {hasYearFilter && (
              <button
                type="button"
                onClick={() => onChangeYearRange(null, null)}
                className="inline-flex items-center gap-1 rounded-full bg-[#EBE0C2] px-2.5 py-0.5 font-mono text-[11px] font-extrabold text-[#000000] transition-transform hover:scale-105"
              >
                <Calendar className="h-3 w-3" />
                {minYear === maxYear
                  ? `${minYear}`
                  : `${minYear ?? ""}–${maxYear ?? ""}`}
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
          <p className="mt-1 text-xs sm:text-sm text-[#EBE0C2]/65">
            {activeMeta.description}
            {meta && (
              <span className="hidden md:inline text-[#EBE0C2]/50">
                {" "}
                — Dari {meta.sourceRows.toLocaleString()} katalog{" "}
                <code className="font-mono text-[#EBE0C2]/70">
                  {meta.sourceFile}
                </code>
                .
              </span>
            )}
          </p>
        </div>

        {/* Integrated Filter Controls: Release Year Filter + MP3 Previews Only */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#220C12] px-3.5 py-1.5">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-[#EBE0C2]/75" />
            <select
              value={selectedYearValue}
              onChange={(e) => handleYearSelectChange(e.target.value)}
              aria-label="Filter songs by release year"
              className="bg-transparent text-xs font-bold text-[#EBE0C2] focus:outline-none cursor-pointer"
            >
              <option value="all" className="bg-[#220C12] text-[#EBE0C2]">
                All Years ({meta?.minYear ?? 1958}–{meta?.maxYear ?? 2021})
              </option>
              <optgroup label="Rentang Tahun / Era" className="bg-[#220C12]">
                {DECADE_PRESETS.map((p) => (
                  <option
                    key={p.value}
                    value={p.value}
                    className="bg-[#220C12] text-[#EBE0C2]"
                  >
                    {p.label}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Tahun Spesifik" className="bg-[#220C12]">
                {availableYears.map((y) => (
                  <option
                    key={y}
                    value={`year:${y}`}
                    className="bg-[#220C12] text-[#EBE0C2]"
                  >
                    Tahun {y}
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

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

      {/* Spotify-style Flat Rounded Pill Container (Popularity + Release Year + 8 Audio Features) */}
      <div className="rounded-3xl bg-[#220C12] p-3.5 sm:p-4 shadow-panel">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {/* Sort Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {SORT_FIELDS.map((fieldKey) => {
              const isActive = activeFeature === fieldKey;
              const info = SORT_FIELD_META[fieldKey];
              return (
                <button
                  key={fieldKey}
                  type="button"
                  onClick={() => onChangeFeature(fieldKey)}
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

          {/* Context-Aware Direction Toggle (Highest->Lowest / Newest->Oldest / High->Low) */}
          <button
            type="button"
            onClick={onToggleDirection}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#430102] px-4 py-2 text-xs font-bold text-[#EBE0C2] transition-all hover:bg-[#EBE0C2] hover:text-[#000000]"
            title="Toggle Ascending / Descending Sort Order"
          >
            {direction === "desc" ? (
              <>
                <ArrowDownWideNarrow className="h-4 w-4" />
                <span>{activeMeta.descLabel}</span>
              </>
            ) : (
              <>
                <ArrowUpNarrowWide className="h-4 w-4" />
                <span>{activeMeta.ascLabel}</span>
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
                Mengurutkan 65.795 lagu...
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
            Klik kartu lagu untuk detail, album &amp; preview waveform
          </span>
        </div>
      </div>
    </section>
  );
}
