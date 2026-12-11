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
      : activePlaylist?.title ?? "Rekomendasi Graph Playlist";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#142030]/80 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Playlist Queue Drawer"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[82vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-[2rem] border border-[#85A3B2]/25 bg-[#1E3442] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#85A3B2]/20 bg-gradient-to-r from-[#732553]/85 via-[#1E3442] to-[#142030] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FF5C8D] text-[#142030] shadow-strawberry-glow">
              <ListMusic className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-[#E9D8C8]">
                {drawerTitle}
              </h2>
              <p className="text-xs text-[#85A3B2]">
                {displaySongs.length} lagu siap diputar • Klik ikon Spotify untuk membuka full track
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup antrean playlist"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#85A3B2]/30 bg-[#142030] text-[#E9D8C8] transition-colors hover:border-[#FF5C8D] hover:text-[#FF5C8D]"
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
                className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-2.5 transition-all ${
                  isNow
                    ? "border-[#FF5C8D] bg-[#732553]/45"
                    : "border-[#85A3B2]/12 bg-[#142030]/65 hover:border-[#FF5C8D]/40"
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
                      ? "bg-[#FF5C8D] text-[#142030]"
                      : "bg-[#1E3442] text-[#E9D8C8] hover:bg-[#FF5C8D] hover:text-[#142030]"
                  }`}
                >
                  {isNow && isPlaying ? (
                    <Pause className="h-3.5 w-3.5 fill-[#142030]" />
                  ) : (
                    <Play className="h-3.5 w-3.5 translate-x-[0.5px] fill-current" />
                  )}
                </button>

                <img
                  src={song.img}
                  alt={song.name}
                  className="h-10 w-10 shrink-0 rounded-xl object-cover bg-[#1E3442]"
                />

                <div className="min-w-0 flex-1">
                  <p
                    className={`truncate text-sm font-bold ${
                      isNow ? "text-[#FF5C8D]" : "text-[#E9D8C8]"
                    }`}
                  >
                    {song.name}
                  </p>
                  <p className="truncate text-xs text-[#85A3B2]">
                    {song.artist}
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFavorite(song);
                    }}
                    className={`flex h-8 w-8 items-center justify-center rounded-full border transition-all ${
                      fav
                        ? "border-[#FF5C8D] bg-[#FF5C8D] text-[#142030]"
                        : "border-[#85A3B2]/25 bg-[#1E3442] text-[#85A3B2] hover:border-[#FF5C8D] hover:text-[#FF5C8D]"
                    }`}
                  >
                    <Heart
                      className={`h-3.5 w-3.5 ${fav ? "fill-[#142030]" : ""}`}
                    />
                  </button>

                  <a
                    href={getSpotifyTrackUrl(song)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    title="Buka di Spotify"
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-[#85A3B2]/25 bg-[#1E3442] text-[#E9D8C8] hover:border-[#FF5C8D] hover:bg-[#732553]"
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
