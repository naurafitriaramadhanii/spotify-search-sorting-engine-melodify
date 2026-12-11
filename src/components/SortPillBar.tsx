"use client";

import React from "react";
import {
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  Calendar,
  Headphones,
  Loader2,
  X,
} from "lucide-react";
import {
  PRIMARY_SORT_FIELDS,
  SORT_FIELD_META,
  type DatasetMeta,
  type GenreStat,
  type SortDirection,
  type SortFieldKey,
} from "@/types/music";

interface SortPillBarProps {
  activeFeature: SortFieldKey;
  direction: SortDirection;
  onlyWithPreview: boolean;
  minYear: number | null;
  maxYear: number | null;
  selectedGenre: string | null;
  genreStats: GenreStat[];
  availableYears: number[];
  isSorting: boolean;
  meta: DatasetMeta | null;
  totalItems: number;
  onChangeFeature: (feature: SortFieldKey) => void;
  onToggleDirection: () => void;
  onToggleOnlyPreview: () => void;
  onChangeYearRange: (minYear: number | null, maxYear: number | null) => void;
  onChangeGenre: (genre: string | null) => void;
}

const DECADE_PRESETS: Array<{
  value: string;
  label: string;
  min: number;
  max: number;
}> = [
  { value: "range:2020-2021", label: "2020 – 2021", min: 2020, max: 2021 },
  { value: "range:2015-2019", label: "2015 – 2019", min: 2015, max: 2019 },
  { value: "range:2010-2014", label: "2010 – 2014", min: 2010, max: 2014 },
  { value: "range:2000-2009", label: "2000 – 2009", min: 2000, max: 2009 },
  { value: "range:1990-1999", label: "1990 – 1999", min: 1990, max: 1999 },
  { value: "range:1980-1989", label: "1980 – 1989", min: 1980, max: 1989 },
  { value: "range:1970-1979", label: "1970 – 1979", min: 1970, max: 1979 },
  { value: "range:1923-1969", label: "1923 – 1969", min: 1923, max: 1969 },
];

export function SortPillBar({
  activeFeature,
  direction,
  onlyWithPreview,
  minYear,
  maxYear,
  selectedGenre,
  genreStats,
  availableYears,
  isSorting,
  meta,
  totalItems,
  onChangeFeature,
  onToggleDirection,
  onToggleOnlyPreview,
  onChangeYearRange,
  onChangeGenre,
}: SortPillBarProps) {
  const activeMeta = SORT_FIELD_META[activeFeature];
  const hasYearFilter = minYear !== null || maxYear !== null;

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
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#EBE0C2]">
              Discover Music
            </h2>
            <span className="rounded-full bg-[#430102] px-3 py-0.5 font-mono text-[11px] font-bold text-[#EBE0C2]">
              {totalItems.toLocaleString()} lagu
            </span>

            {selectedGenre && (
              <button
                type="button"
                onClick={() => onChangeGenre(null)}
                className="inline-flex items-center gap-1 rounded-full bg-[#EBE0C2] px-2.5 py-0.5 text-[11px] font-extrabold text-[#000000] transition-transform hover:scale-105"
              >
                {selectedGenre}
                <X className="h-3 w-3" />
              </button>
            )}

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

            {isSorting && (
              <Loader2 className="h-4 w-4 animate-spin text-[#EBE0C2]" />
            )}
          </div>
          <p className="mt-1 text-xs sm:text-sm text-[#EBE0C2]/65">
            Pilih genre favoritmu, lalu urutkan berdasarkan popularitas atau tahun rilis.
          </p>
        </div>

        {/* Integrated Sort Controls (Popularity & Release Year) + Year Filter + Preview Filter */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Popularity & Release Year Sort Selector */}
          <div className="inline-flex items-center rounded-full bg-[#220C12] p-1">
            {PRIMARY_SORT_FIELDS.map((fieldKey) => {
              const isActive = activeFeature === fieldKey;
              return (
                <button
                  key={fieldKey}
                  type="button"
                  onClick={() => onChangeFeature(fieldKey)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-all ${
                    isActive
                      ? "bg-[#EBE0C2] text-[#000000]"
                      : "text-[#EBE0C2]/80 hover:text-[#EBE0C2]"
                  }`}
                >
                  {SORT_FIELD_META[fieldKey].label}
                </button>
              );
            })}
          </div>

          {/* Sort Direction Toggle */}
          <button
            type="button"
            onClick={onToggleDirection}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#430102] px-3.5 py-2 text-xs font-bold text-[#EBE0C2] transition-all hover:bg-[#EBE0C2] hover:text-[#000000]"
          >
            {direction === "desc" ? (
              <>
                <ArrowDownWideNarrow className="h-3.5 w-3.5" />
                <span>{activeMeta.descLabel}</span>
              </>
            ) : (
              <>
                <ArrowUpNarrowWide className="h-3.5 w-3.5" />
                <span>{activeMeta.ascLabel}</span>
              </>
            )}
          </button>

          {/* Release Year Filter */}
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#220C12] px-3.5 py-2">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-[#EBE0C2]/75" />
            <select
              value={selectedYearValue}
              onChange={(e) => handleYearSelectChange(e.target.value)}
              aria-label="Filter lagu berdasarkan tahun rilis"
              className="bg-transparent text-xs font-bold text-[#EBE0C2] focus:outline-none cursor-pointer"
            >
              <option value="all" className="bg-[#220C12] text-[#EBE0C2]">
                Semua Tahun ({meta?.minYear ?? 1923}–{meta?.maxYear ?? 2021})
              </option>
              <optgroup label="Rentang Tahun" className="bg-[#220C12]">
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

          {/* Audio Preview Toggle */}
          <button
            type="button"
            onClick={onToggleOnlyPreview}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition-all ${
              onlyWithPreview
                ? "bg-[#EBE0C2] text-[#000000]"
                : "bg-[#220C12] text-[#EBE0C2]/80 hover:bg-[#430102] hover:text-[#EBE0C2]"
            }`}
          >
            <Headphones className="h-3.5 w-3.5" />
            <span>Preview Tersedia</span>
          </button>
        </div>
      </div>

      {/* Genre Pill Bar (Replacing loudness, acousticness, etc. with real Genre buttons!) */}
      <div className="rounded-3xl bg-[#220C12] p-3.5 sm:p-4 shadow-panel">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onChangeGenre(null)}
            className={`rounded-full px-4 py-2 text-xs sm:text-sm transition-all duration-150 ${
              selectedGenre === null
                ? "bg-[#EBE0C2] text-[#000000] font-extrabold scale-[1.02]"
                : "bg-[#000000]/65 text-[#EBE0C2]/85 font-semibold hover:bg-[#430102] hover:text-[#EBE0C2]"
            }`}
          >
            Semua Genre
          </button>

          {genreStats.map((g) => {
            const isActive = selectedGenre === g.genre;
            return (
              <button
                key={g.genre}
                type="button"
                onClick={() =>
                  onChangeGenre(isActive ? null : g.genre)
                }
                className={`rounded-full px-4 py-2 text-xs sm:text-sm transition-all duration-150 ${
                  isActive
                    ? "bg-[#EBE0C2] text-[#000000] font-extrabold scale-[1.02]"
                    : "bg-[#000000]/65 text-[#EBE0C2]/85 font-semibold hover:bg-[#430102] hover:text-[#EBE0C2]"
                }`}
              >
                {g.genre}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
