"use client";

import React, { useEffect } from "react";
import { Heart, ListMusic, Pause, Play, X } from "lucide-react";
import { getSpotifyTrackUrl, SpotifyIcon } from "@/lib/spotify";
import type { RecommendedPlaylist, Song } from "@/types/music";

interface PlaylistQueueDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activePlaylist: RecommendedPlaylist | null;
  queue: Song[];
  currentSong: Song | null;
  isPlaying: boolean;
  isFavorite: (song: Song) => boolean;
  onToggleFavorite: (song: Song) => void;
  onPlaySong: (song: Song, queue: Song[]) => void;
  onOpenDetail: (song: Song) => void;
}

export function PlaylistQueueDrawer({
  isOpen,
  onClose,
  activePlaylist,
  queue,
  currentSong,
  isPlaying,
  isFavorite,
  onToggleFavorite,
  onPlaySong,
  onOpenDetail,
}: PlaylistQueueDrawerProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const displaySongs =
    queue.length > 0 ? queue : activePlaylist?.graph.playlist ?? [];
  const drawerTitle =
    queue.length > 0
      ? "Antrean Pemutar Aktif"
      : activePlaylist?.title ?? "Playlist Rekomendasi";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#000000]/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Playlist Queue Drawer"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[82vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-[2rem] bg-[#220C12] shadow-[0_-16px_50px_rgba(0,0,0,0.95)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Solid Rose Header */}
        <div className="flex items-center justify-between bg-[#430102] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EBE0C2] text-[#000000]">
              <ListMusic className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-[#EBE0C2]">
                {drawerTitle}
              </h2>
              <p className="text-xs text-[#EBE0C2]/70">
                {displaySongs.length} lagu siap diputar • Klik ikon Spotify untuk membuka full track
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup antrean playlist"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#220C12] text-[#EBE0C2] transition-colors hover:bg-[#EBE0C2] hover:text-[#000000]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Queue Tracks */}
        <div className="overflow-y-auto p-3 sm:p-4 pb-24 space-y-1.5">
          {displaySongs.map((song, idx) => {
            const isNow = currentSong?.spotify_id === song.spotify_id;
            const fav = isFavorite(song);
            return (
              <div
                key={`${song.spotify_id}-${idx}`}
                onClick={() => {
                  onOpenDetail(song);
                  onClose();
                }}
                className={`flex cursor-pointer items-center gap-3 rounded-2xl p-2.5 transition-colors ${
                  isNow
                    ? "bg-[#430102]"
                    : "bg-[#000000]/55 hover:bg-[#430102]/80"
                }`}
              >
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onPlaySong(song, displaySongs);
                  }}
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold ${
                    isNow
                      ? "bg-[#EBE0C2] text-[#000000]"
                      : "bg-[#220C12] text-[#EBE0C2] hover:bg-[#EBE0C2] hover:text-[#000000]"
                  }`}
                >
                  {isNow && isPlaying ? (
                    <Pause className="h-3.5 w-3.5 fill-[#000000]" />
                  ) : (
                    <Play className="h-3.5 w-3.5 translate-x-[0.5px] fill-current" />
                  )}
                </button>

                <img
                  src={song.img || "/images/vinyl-logo.png"}
                  alt={song.name}
                  className="h-10 w-10 shrink-0 rounded-xl object-cover bg-[#000000]"
                />

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-[#EBE0C2]">
                    {song.name}
                  </p>
                  <p className="truncate text-xs text-[#EBE0C2]/65">
                    {song.artist || "Unknown Artist"}
                    {song.genre ? ` • ${song.genre}` : ""}
                    {song.popularity !== null ? ` • Pop ${song.popularity}` : ""}
                    {!song.preview ? " • Preview tidak tersedia" : ""}
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFavorite(song);
                    }}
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
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-[#220C12] text-[#EBE0C2] hover:bg-[#EBE0C2] hover:text-[#000000]"
                  >
                    <SpotifyIcon className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
