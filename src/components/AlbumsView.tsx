"use client";

import React from "react";
import {
  ChevronLeft,
  ChevronRight,
  Disc3,
  Loader2,
  Search,
  X,
} from "lucide-react";
import { ALBUM_PAGE_SIZE } from "@/hooks/useMusicEngine";
import type {
  AlbumSortKey,
  AlbumSummary,
  DatasetMeta,
  GenreStat,
} from "@/types/music";

interface AlbumsViewProps {
  albums: AlbumSummary[];
  totalAlbums: number;
  page: number;
  sortBy: AlbumSortKey;
  onlyMultiTrack: boolean;
  searchQuery: string;
  selectedGenre: string | null;
  genreStats: GenreStat[];
  isLoading: boolean;
  meta: DatasetMeta | null;
  onQueryChange: (opts: {
    page?: number;
    sortBy?: AlbumSortKey;
    onlyMultiTrack?: boolean;
    query?: string;
    genre?: string | null;
  }) => void;
  onSelectAlbum: (album: AlbumSummary) => void;
}

export function AlbumsView({
  albums,
  totalAlbums,
  page,
  sortBy,
  onlyMultiTrack,
  searchQuery,
  selectedGenre,
  genreStats,
  isLoading,
  meta,
  onQueryChange,
  onSelectAlbum,
}: AlbumsViewProps) {
  const totalPages = Math.max(1, Math.ceil(totalAlbums / ALBUM_PAGE_SIZE));

  return (
    <section className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-[2rem] bg-[#430102] p-6 sm:p-8 shadow-panel">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#220C12] px-3 py-1 text-xs font-bold text-[#EBE0C2]">
              <Disc3 className="h-3.5 w-3.5" />
              Katalog Album
            </span>
            <h1 className="mt-2.5 font-brand text-3xl sm:text-4xl font-extrabold tracking-tight text-[#EBE0C2]">
              Koleksi Album
            </h1>
            <p className="mt-1.5 text-xs sm:text-sm text-[#EBE0C2]/75">
              {meta
                ? `Jelajahi ${meta.uniqueAlbums.toLocaleString()} album pilihan berdasarkan artis, genre, dan tahun rilis.`
                : "Jelajahi koleksi album pilihan berdasarkan artis, genre, dan tahun rilis."}
            </p>
          </div>

          <span className="rounded-full bg-[#220C12] px-4 py-2 font-mono text-xs font-bold text-[#EBE0C2]">
            {totalAlbums.toLocaleString()} album
          </span>
        </div>
      </div>

      {/* Filter, Search & Sort Controls Bar */}
      <div className="flex flex-col gap-3 rounded-3xl bg-[#220C12] p-4 shadow-panel lg:flex-row lg:items-center lg:justify-between">
        {/* Album Search Box */}
        <div className="flex flex-1 max-w-md items-center rounded-full bg-[#EBE0C2] px-4 py-2">
          <Search className="h-4 w-4 shrink-0 text-[#430102]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) =>
              onQueryChange({ query: e.target.value, page: 1 })
            }
            placeholder="Cari nama album atau artis..."
            aria-label="Search albums by name or artist"
            className="mx-2.5 w-full bg-transparent text-sm font-semibold text-[#000000] placeholder-[#220C12]/60 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onQueryChange({ query: "", page: 1 })}
              aria-label="Clear album search"
              className="rounded-full p-0.5 text-[#430102] hover:bg-[#000000]/10"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Genre Filter + Multi-Track Filter + Sort Options */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedGenre ?? ""}
            onChange={(e) =>
              onQueryChange({
                genre: e.target.value || null,
                page: 1,
              })
            }
            aria-label="Filter album berdasarkan genre"
            className="rounded-full bg-[#000000] px-4 py-2 text-xs font-bold text-[#EBE0C2] focus:outline-none cursor-pointer"
          >
            <option value="" className="bg-[#220C12]">
              Semua Genre
            </option>
            {genreStats.map((g) => (
              <option key={g.genre} value={g.genre} className="bg-[#220C12]">
                {g.genre}
              </option>
            ))}
          </select>

          <div className="inline-flex rounded-full bg-[#000000] p-1">
            <button
              type="button"
              onClick={() =>
                onQueryChange({ onlyMultiTrack: true, page: 1 })
              }
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-all ${
                onlyMultiTrack
                  ? "bg-[#EBE0C2] text-[#000000]"
                  : "text-[#EBE0C2]/70 hover:text-[#EBE0C2]"
              }`}
            >
              Multi-Track (2+)
            </button>
            <button
              type="button"
              onClick={() =>
                onQueryChange({ onlyMultiTrack: false, page: 1 })
              }
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-all ${
                !onlyMultiTrack
                  ? "bg-[#EBE0C2] text-[#000000]"
                  : "text-[#EBE0C2]/70 hover:text-[#EBE0C2]"
              }`}
            >
              Semua Album
            </button>
          </div>

          <select
            value={sortBy}
            onChange={(e) =>
              onQueryChange({
                sortBy: e.target.value as AlbumSortKey,
                page: 1,
              })
            }
            aria-label="Sort albums"
            className="rounded-full bg-[#430102] px-4 py-2 text-xs font-bold text-[#EBE0C2] focus:outline-none cursor-pointer"
          >
            <option value="tracks" className="bg-[#220C12]">
              Urutkan: Lagu Terbanyak
            </option>
            <option value="popularity" className="bg-[#220C12]">
              Urutkan: Popularitas Tertinggi
            </option>
            <option value="newest" className="bg-[#220C12]">
              Urutkan: Terbaru → Terlama
            </option>
            <option value="oldest" className="bg-[#220C12]">
              Urutkan: Terlama → Terbaru
            </option>
          </select>
        </div>
      </div>

      {/* Responsive Borderless Pop-Up Album Grid */}
      {isLoading ? (
        <div className="flex items-center justify-center gap-2 py-20 text-sm text-[#EBE0C2]/70">
          <Loader2 className="h-5 w-5 animate-spin text-[#EBE0C2]" />
          Memuat koleksi album...
        </div>
      ) : albums.length === 0 ? (
        <div className="rounded-[2rem] bg-[#220C12] py-16 text-center shadow-panel">
          <p className="text-base font-bold text-[#EBE0C2]">
            Tidak ada album yang cocok dengan filter saat ini.
          </p>
          <p className="mt-1 text-xs text-[#EBE0C2]/65">
            Coba ubah kata kunci pencarian, genre, atau aktifkan &ldquo;Semua Album&rdquo;.
          </p>
          {(searchQuery || selectedGenre || onlyMultiTrack) && (
            <button
              type="button"
              onClick={() =>
                onQueryChange({
                  query: "",
                  genre: null,
                  onlyMultiTrack: false,
                  page: 1,
                })
              }
              className="mt-4 rounded-full bg-[#EBE0C2] px-5 py-2 text-xs font-extrabold text-[#000000]"
            >
              Reset Filter Album
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {albums.map((alb) => (
              <article
                key={alb.id}
                onClick={() => onSelectAlbum(alb)}
                className="group flex cursor-pointer flex-col rounded-[24px] bg-[#220C12] p-3.5 shadow-popup transition-all duration-300 ease-out hover:-translate-y-2.5 hover:scale-[1.02] hover:bg-[#430102] hover:shadow-popup-hover hover:ring-1 hover:ring-[#EBE0C2]/50"
              >
                {/* Album Artwork with Vinyl Fallback */}
                <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-[#000000] shadow-md">
                  <img
                    src={alb.img || "/images/vinyl-logo.png"}
                    alt={`${alb.album} by ${alb.artist}`}
                    loading="lazy"
                    className="h-full w-full object-cover transition-all duration-300 group-hover:scale-105 group-hover:brightness-110"
                  />
                  <span className="absolute bottom-2.5 left-2.5 rounded-full bg-[#000000]/85 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#EBE0C2]">
                    {alb.trackCount} {alb.trackCount === 1 ? "lagu" : "lagu"}
                  </span>
                </div>

                {/* Album Name & Artist */}
                <div className="mt-3.5 px-0.5">
                  <h3
                    title={alb.album}
                    className="truncate text-[15px] font-bold leading-snug text-[#EBE0C2] transition-colors group-hover:text-white"
                  >
                    {alb.album}
                  </h3>
                  <p
                    title={alb.artist}
                    className="mt-0.5 truncate text-xs font-medium text-[#EBE0C2]/65"
                  >
                    {alb.artist}
                  </p>
                  {alb.genre && (
                    <p className="mt-1 truncate text-[10px] font-semibold text-[#EBE0C2]/55">
                      {alb.genre}
                    </p>
                  )}
                </div>

                {/* Release Year & Avg Popularity Footer */}
                <div className="mt-2.5 flex items-center justify-between px-0.5 font-mono text-[11px] text-[#EBE0C2]/60">
                  <span>{alb.year ?? "—"}</span>
                  {alb.avgPopularity !== null && (
                    <span className="rounded-full bg-[#000000]/55 px-2 py-0.5 text-[10px] font-bold text-[#EBE0C2]">
                      Pop {alb.avgPopularity}
                    </span>
                  )}
                </div>
              </article>
            ))}
          </div>

          {/* Pagination */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#220C12] px-5 py-3.5 text-xs shadow-panel">
            <span className="font-mono text-[#EBE0C2]/65">
              Halaman <strong className="text-[#EBE0C2]">{page}</strong> dari{" "}
              <strong className="text-[#EBE0C2]">
                {totalPages.toLocaleString()}
              </strong>{" "}
              • {totalAlbums.toLocaleString()} album
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => {
                  onQueryChange({ page: page - 1 });
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="inline-flex items-center gap-1 rounded-full bg-[#000000] px-4 py-2 font-bold text-[#EBE0C2] transition-colors hover:bg-[#430102] disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </button>

              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => {
                  onQueryChange({ page: page + 1 });
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="inline-flex items-center gap-1 rounded-full bg-[#EBE0C2] px-4 py-2 font-extrabold text-[#000000] transition-transform hover:scale-[1.03] disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
