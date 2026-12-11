"use client";

import React from "react";
import {
  ArrowLeft,
  ChevronRight,
  Disc3,
  Heart,
  Loader2,
  Pause,
  Play,
} from "lucide-react";
import { getSpotifyTrackUrl, SpotifyIcon } from "@/lib/spotify";
import type { AlbumDetailData, Song } from "@/types/music";

interface AlbumDetailViewProps {
  album: AlbumDetailData | null;
  isLoading: boolean;
  currentSong: Song | null;
  isPlaying: boolean;
  isFavorite: (song: Song) => boolean;
  onBack: () => void;
  onPlaySong: (song: Song, queue: Song[]) => void;
  onToggleFavorite: (song: Song) => void;
  onOpenSongDetail: (song: Song) => void;
  onSelectGenre?: (genre: string) => void;
}

function formatDurationMs(ms: number | null): string {
  if (ms === null || !Number.isFinite(ms) || ms <= 0) return "—";
  const totalSec = Math.floor(ms / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

export function AlbumDetailView({
  album,
  isLoading,
  currentSong,
  isPlaying,
  isFavorite,
  onBack,
  onPlaySong,
  onToggleFavorite,
  onOpenSongDetail,
  onSelectGenre,
}: AlbumDetailViewProps) {
  if (isLoading || !album) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#220C12] px-4 py-1.5 text-xs font-bold text-[#EBE0C2] hover:bg-[#430102]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Kembali ke Albums
        </button>
        <div className="flex items-center justify-center gap-2 rounded-[2rem] bg-[#220C12] py-20 text-sm text-[#EBE0C2]/70 shadow-panel">
          <Loader2 className="h-5 w-5 animate-spin" />
          Memuat daftar lagu album...
        </div>
      </div>
    );
  }

  return (
    <article className="space-y-7">
      {/* Top Back Navigation & Breadcrumb */}
      <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#220C12] px-4 py-1.5 font-bold text-[#EBE0C2] transition-colors hover:bg-[#430102]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Kembali ke Albums
        </button>

        <nav className="flex items-center gap-1.5 text-[#EBE0C2]/60">
          <button
            type="button"
            onClick={onBack}
            className="hover:text-[#EBE0C2]"
          >
            Albums
          </button>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="font-semibold text-[#EBE0C2]">{album.artist}</span>
          <ChevronRight className="h-3.5 w-3.5 hidden sm:inline" />
          <span className="hidden sm:inline truncate max-w-[260px] text-[#EBE0C2]/80">
            {album.album}
          </span>
        </nav>
      </div>

      {/* Album Hero Banner (Solid Rose #430102) */}
      <div className="rounded-[2rem] bg-[#430102] p-6 sm:p-8 shadow-panel">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end">
          <div className="h-48 w-48 sm:h-56 sm:w-56 shrink-0 overflow-hidden rounded-2xl bg-[#000000] shadow-popup">
            <img
              src={album.img || "/images/vinyl-logo.png"}
              alt={`${album.album} by ${album.artist}`}
              className="h-full w-full object-cover"
            />
          </div>

          <div className="min-w-0 flex-1 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#220C12] px-3 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#EBE0C2]">
                <Disc3 className="h-3 w-3" />
                ALBUM
              </span>
              {album.genre && (
                onSelectGenre ? (
                  <button
                    type="button"
                    onClick={() => onSelectGenre(album.genre)}
                    className="rounded-full bg-[#EBE0C2] px-3 py-0.5 text-[10px] font-extrabold text-[#000000] transition-transform hover:scale-105"
                  >
                    {album.genre}
                  </button>
                ) : (
                  <span className="rounded-full bg-[#EBE0C2] px-3 py-0.5 text-[10px] font-extrabold text-[#000000]">
                    {album.genre}
                  </span>
                )
              )}
              {album.year !== null && (
                <span className="rounded-full bg-[#220C12] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#EBE0C2]">
                  {album.year}
                </span>
              )}
              {album.avgPopularity !== null && (
                <span className="rounded-full bg-[#220C12] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#EBE0C2]">
                  Rata-rata Pop {album.avgPopularity}
                </span>
              )}
            </div>

            <h1 className="font-brand text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-tight tracking-tight text-[#EBE0C2]">
              {album.album}
            </h1>

            <p className="text-sm sm:text-base font-bold text-[#EBE0C2]/85">
              {album.artist}
              <span className="mx-2 text-[#EBE0C2]/45">•</span>
              <span className="font-mono text-xs font-semibold text-[#EBE0C2]/70">
                {album.trackCount} {album.trackCount === 1 ? "track" : "tracks"}
                {album.releaseDate ? ` • Released ${album.releaseDate}` : ""}
              </span>
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={album.tracks.length === 0}
                onClick={() => onPlaySong(album.tracks[0], album.tracks)}
                className="inline-flex items-center gap-2 rounded-full bg-[#EBE0C2] px-6 py-3 text-xs sm:text-sm font-extrabold text-[#000000] shadow-play-glow transition-transform hover:scale-[1.03] disabled:opacity-50"
              >
                <Play className="h-4 w-4 fill-[#000000]" />
                Putar Album ({album.tracks.length})
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Album Track List */}
      <div className="rounded-[28px] bg-[#220C12] p-4 sm:p-6 shadow-panel space-y-2">
        <div className="hidden sm:grid grid-cols-12 items-center px-3 pb-2 text-[11px] font-bold uppercase tracking-wider text-[#EBE0C2]/50">
          <span className="col-span-1">#</span>
          <span className="col-span-5">Judul &amp; Artis</span>
          <span className="col-span-2">Popularity</span>
          <span className="col-span-2">Durasi / Rilis</span>
          <span className="col-span-2 text-right">Aksi</span>
        </div>

        {album.tracks.map((song, idx) => {
          const isNowPlaying = currentSong?.idx === song.idx;
          const fav = isFavorite(song);

          return (
            <div
              key={song.idx}
              onClick={() => onOpenSongDetail(song)}
              className={`group grid cursor-pointer grid-cols-12 items-center gap-2 rounded-2xl px-3 py-2.5 transition-all ${
                isNowPlaying
                  ? "bg-[#430102] ring-1 ring-[#EBE0C2]/45"
                  : "bg-[#000000]/45 hover:bg-[#430102]"
              }`}
            >
              {/* Track Index / Play Toggle */}
              <div className="col-span-2 sm:col-span-1 flex items-center">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onPlaySong(song, album.tracks);
                  }}
                  aria-label={`Play ${song.name}`}
                  className={`flex h-8 w-8 items-center justify-center rounded-full font-mono text-xs font-bold transition-all ${
                    isNowPlaying
                      ? "bg-[#EBE0C2] text-[#000000]"
                      : "bg-[#220C12] text-[#EBE0C2]/80 group-hover:bg-[#EBE0C2] group-hover:text-[#000000]"
                  }`}
                >
                  {isNowPlaying && isPlaying ? (
                    <Pause className="h-3.5 w-3.5 fill-[#000000]" />
                  ) : (
                    <>
                      <span className="group-hover:hidden">{idx + 1}</span>
                      <Play className="hidden h-3.5 w-3.5 translate-x-[0.5px] fill-current group-hover:block" />
                    </>
                  )}
                </button>
              </div>

              {/* Title + Artist */}
              <div className="col-span-7 sm:col-span-5 min-w-0">
                <p className="truncate text-sm font-bold text-[#EBE0C2]">
                  {song.name}
                </p>
                <p className="truncate text-xs text-[#EBE0C2]/65">
                  {song.artist || "Unknown Artist"}
                  {song.genre ? ` • ${song.genre}` : ""}
                  {!song.preview ? " • Preview tidak tersedia" : ""}
                </p>
              </div>

              {/* Popularity Score + Mini Bar */}
              <div className="hidden sm:flex col-span-2 items-center gap-2">
                <span className="rounded-full bg-[#430102] group-hover:bg-[#220C12] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#EBE0C2]">
                  {song.popularity !== null ? `Pop ${song.popularity}` : "—"}
                </span>
              </div>

              {/* Duration / Year */}
              <div className="hidden sm:block col-span-2 font-mono text-xs text-[#EBE0C2]/65">
                {formatDurationMs(song.duration_ms)}
                {song.year ? ` • ${song.year}` : ""}
              </div>

              {/* Actions: Favorite + Spotify */}
              <div className="col-span-3 sm:col-span-2 flex items-center justify-end gap-1.5">
                <span className="sm:hidden font-mono text-[10px] font-bold text-[#EBE0C2]/75">
                  {song.popularity !== null ? `Pop ${song.popularity}` : ""}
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
    </article>
  );
}
