"use client";

import React from "react";
import {
  Heart,
  ListMusic,
  Music2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react";
import { getSpotifyTrackUrl, SpotifyIcon } from "@/lib/spotify";
import type { Song } from "@/types/music";

interface StickyPlayerProps {
  currentSong: Song | null;
  isPlaying: boolean;
  isPreviewUnavailable: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  queueCount: number;
  isCurrentFavorite: boolean;
  onToggleFavoriteCurrent: () => void;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (time: number) => void;
  onVolumeChange: (vol: number) => void;
  onToggleMute: () => void;
  onOpenQueueDrawer: () => void;
  onOpenCurrentDetail: () => void;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

export function StickyPlayer({
  currentSong,
  isPlaying,
  isPreviewUnavailable,
  currentTime,
  duration,
  volume,
  isMuted,
  queueCount,
  isCurrentFavorite,
  onToggleFavoriteCurrent,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onVolumeChange,
  onToggleMute,
  onOpenQueueDrawer,
  onOpenCurrentDetail,
}: StickyPlayerProps) {
  const hasPreview = Boolean(
    currentSong?.preview &&
      currentSong.preview.trim() &&
      currentSong.preview.trim().toLowerCase() !== "null" &&
      !isPreviewUnavailable
  );
  const progressPct =
    hasPreview && duration > 0
      ? Math.min(100, Math.max(0, (currentTime / duration) * 100))
      : 0;

  return (
    <footer className="fixed bottom-0 inset-x-0 z-40 bg-[#220C12] shadow-[0_-10px_34px_rgba(0,0,0,0.9)]">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
        {/* Left: Track Info + Favorite & Spotify Link */}
        <div className="flex min-w-0 w-[38%] sm:w-[30%] items-center gap-3">
          <button
            type="button"
            disabled={!currentSong}
            onClick={onOpenCurrentDetail}
            title={currentSong ? `Lihat detail ${currentSong.name}` : undefined}
            className="flex min-w-0 flex-1 items-center gap-3 text-left focus:outline-none disabled:cursor-default group"
          >
            <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-[#000000]">
              {currentSong ? (
                <img
                  src={currentSong.img || "/images/vinyl-logo.png"}
                  alt={currentSong.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center">
                  <Music2 className="h-5 w-5 text-[#EBE0C2]/40" />
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-xs sm:text-sm font-bold text-[#EBE0C2] group-hover:underline">
                {currentSong ? currentSong.name : "Pilih lagu untuk diputar"}
              </p>
              <div className="flex items-center gap-1.5">
                <p className="truncate text-[11px] text-[#EBE0C2]/65">
                  {currentSong
                    ? `${currentSong.artist || "Unknown Artist"}${
                        currentSong.genre ? ` • ${currentSong.genre}` : ""
                      }${
                        currentSong.popularity !== null
                          ? ` • Pop ${currentSong.popularity}`
                          : ""
                      }`
                    : "Melodify Audio Preview"}
                </p>
                {currentSong && !hasPreview && (
                  <span className="hidden xl:inline-flex shrink-0 rounded-full bg-[#430102] px-2 py-0.5 text-[10px] font-bold text-[#EBE0C2]">
                    Preview tidak tersedia
                  </span>
                )}
              </div>
            </div>
          </button>

          {currentSong && (
            <div className="hidden sm:flex items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleFavoriteCurrent}
                title={
                  isCurrentFavorite ? "Hapus dari Favorit" : "Simpan ke Favorit"
                }
                className={`flex h-8 w-8 items-center justify-center rounded-full transition-all ${
                  isCurrentFavorite
                    ? "bg-[#EBE0C2] text-[#430102]"
                    : "bg-[#000000]/60 text-[#EBE0C2]/75 hover:bg-[#430102] hover:text-[#EBE0C2]"
                }`}
              >
                <Heart
                  className={`h-3.5 w-3.5 ${
                    isCurrentFavorite ? "fill-[#430102]" : ""
                  }`}
                />
              </button>

              <a
                href={getSpotifyTrackUrl(currentSong)}
                target="_blank"
                rel="noopener noreferrer"
                title="Buka lagu ini di Spotify"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#000000]/60 text-[#EBE0C2] transition-all hover:bg-[#EBE0C2] hover:text-[#000000]"
              >
                <SpotifyIcon className="h-3.5 w-3.5" />
              </a>
            </div>
          )}
        </div>

        {/* Center: Playback Controls + Flat Rosary (#EBE0C2) Seekbar */}
        <div className="flex flex-1 max-w-xl flex-col items-center gap-1.5">
          <div className="flex items-center gap-3.5">
            <button
              type="button"
              onClick={onPrev}
              disabled={!currentSong}
              aria-label="Previous track"
              className="rounded-full p-1.5 text-[#EBE0C2]/65 transition-colors hover:text-[#EBE0C2] disabled:opacity-35"
            >
              <SkipBack className="h-4 w-4 fill-current" />
            </button>

            <button
              type="button"
              onClick={onTogglePlay}
              disabled={!currentSong || !hasPreview}
              title={
                currentSong && !hasPreview
                  ? "Preview tidak tersedia"
                  : isPlaying
                  ? "Pause"
                  : "Play"
              }
              aria-label={
                currentSong && !hasPreview
                  ? "Preview tidak tersedia"
                  : isPlaying
                  ? "Pause"
                  : "Play"
              }
              className="flex h-10 w-10 items-center justify-center rounded-full bg-[#EBE0C2] text-[#000000] shadow-md transition-transform hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isPlaying && hasPreview ? (
                <Pause className="h-4 w-4 fill-[#000000]" />
              ) : (
                <Play className="h-4 w-4 translate-x-[1px] fill-[#000000]" />
              )}
            </button>

            <button
              type="button"
              onClick={onNext}
              disabled={!currentSong}
              aria-label="Next track"
              className="rounded-full p-1.5 text-[#EBE0C2]/65 transition-colors hover:text-[#EBE0C2] disabled:opacity-35"
            >
              <SkipForward className="h-4 w-4 fill-current" />
            </button>
          </div>

          {/* Flat Solid Seekbar (#000000 track + #EBE0C2 solid fill, ZERO gradients) */}
          {currentSong && !hasPreview ? (
            <p className="text-[11px] font-semibold text-[#EBE0C2]/65">
              Preview tidak tersedia untuk lagu ini
            </p>
          ) : (
            <div className="flex w-full items-center gap-2">
              <span className="w-8 text-right font-mono text-[10px] text-[#EBE0C2]/60">
                {formatTime(currentTime)}
              </span>
              <div className="relative flex flex-1 items-center">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#000000]">
                  <div
                    className="h-full rounded-full bg-[#EBE0C2] transition-[width] duration-100"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <input
                  type="range"
                  min={0}
                  max={duration || 30}
                  step={0.1}
                  value={currentTime}
                  disabled={!currentSong || !hasPreview}
                  onChange={(e) => onSeek(Number(e.target.value))}
                  aria-label="Audio playback progress"
                  className="melodify-range absolute inset-0 h-full w-full opacity-0 hover:opacity-100 focus:opacity-100"
                />
              </div>
              <span className="w-8 font-mono text-[10px] text-[#EBE0C2]/60">
                {formatTime(duration)}
              </span>
            </div>
          )}
        </div>

        {/* Right: Volume + Playlist Queue Button */}
        <div className="flex items-center justify-end gap-2.5 sm:w-[28%]">
          <div className="hidden lg:flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={isMuted ? "Unmute" : "Mute"}
              className="rounded-full p-1 text-[#EBE0C2]/70 hover:text-[#EBE0C2]"
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="h-4 w-4 text-[#EBE0C2]" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
            </button>
            <div className="relative flex w-20 items-center">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#000000]">
                <div
                  className="h-full rounded-full bg-[#EBE0C2]"
                  style={{
                    width: `${Math.round((isMuted ? 0 : volume) * 100)}%`,
                  }}
                />
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={isMuted ? 0 : volume}
                onChange={(e) => onVolumeChange(Number(e.target.value))}
                aria-label="Volume control"
                className="melodify-range absolute inset-0 h-full w-full opacity-0 hover:opacity-100"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenQueueDrawer}
            className="inline-flex items-center gap-2 rounded-full bg-[#430102] px-4 py-2 text-xs font-bold text-[#EBE0C2] transition-all hover:bg-[#EBE0C2] hover:text-[#000000]"
          >
            <ListMusic className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Playlist Queue</span>
            <span className="sm:hidden">Queue</span>
            {queueCount > 0 && (
              <span className="rounded-full bg-[#000000]/35 px-1.5 py-0.5 font-mono text-[10px]">
                {queueCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </footer>
  );
}
