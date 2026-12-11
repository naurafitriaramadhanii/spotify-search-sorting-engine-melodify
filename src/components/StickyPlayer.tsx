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
import type { AudioSourceMode } from "@/hooks/useAudioPlayer";
import { getSpotifyTrackUrl, SpotifyIcon } from "@/lib/spotify";
import type { Song } from "@/types/music";

interface StickyPlayerProps {
  currentSong: Song | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  sourceMode: AudioSourceMode;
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
  currentTime,
  duration,
  volume,
  isMuted,
  sourceMode,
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
  const progressPct =
    duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;

  return (
    <footer className="fixed bottom-0 inset-x-0 z-40 border-t border-[#85A3B2]/20 bg-[#142030]/94 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
        {/* Left: Track Info (clickable to open Song Detail) + Favorite & Spotify Direct Link */}
        <div className="flex min-w-0 w-[38%] sm:w-[30%] items-center gap-3">
          <button
            type="button"
            disabled={!currentSong}
            onClick={onOpenCurrentDetail}
            title={currentSong ? `Lihat detail ${currentSong.name}` : undefined}
            className="flex min-w-0 flex-1 items-center gap-3 text-left focus:outline-none disabled:cursor-default group"
          >
            <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-[#85A3B2]/25 bg-[#1E3442]">
              {currentSong?.img ? (
                <img
                  src={currentSong.img}
                  alt={currentSong.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center">
                  <Music2 className="h-5 w-5 text-[#85A3B2]/60" />
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-xs sm:text-sm font-bold text-[#E9D8C8] group-hover:text-[#FF5C8D] transition-colors">
                {currentSong ? currentSong.name : "Pilih lagu untuk diputar"}
              </p>
              <div className="flex items-center gap-1.5">
                <p className="truncate text-[11px] text-[#85A3B2]">
                  {currentSong ? currentSong.artist : "Melodify Audio Preview"}
                </p>
                {currentSong && sourceMode !== "idle" && (
                  <span
                    className={`hidden xl:inline-flex shrink-0 rounded-full px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                      sourceMode === "spotify_mp3"
                        ? "bg-[#732553] text-[#E9D8C8]"
                        : "bg-[#1E3442] text-[#85A3B2]"
                    }`}
                  >
                    {sourceMode === "spotify_mp3" ? "Spotify 30s" : "Vibe Synth"}
                  </span>
                )}
              </div>
            </div>
          </button>

          {currentSong && (
            <div className="hidden sm:flex items-center gap-1">
              <button
                type="button"
                onClick={onToggleFavoriteCurrent}
                title={
                  isCurrentFavorite ? "Hapus dari Favorit" : "Simpan ke Favorit"
                }
                className={`flex h-8 w-8 items-center justify-center rounded-full border transition-all ${
                  isCurrentFavorite
                    ? "border-[#FF5C8D] bg-[#FF5C8D] text-[#142030]"
                    : "border-[#85A3B2]/25 bg-[#1E3442] text-[#85A3B2] hover:border-[#FF5C8D] hover:text-[#FF5C8D]"
                }`}
              >
                <Heart
                  className={`h-3.5 w-3.5 ${
                    isCurrentFavorite ? "fill-[#142030]" : ""
                  }`}
                />
              </button>

              <a
                href={getSpotifyTrackUrl(currentSong)}
                target="_blank"
                rel="noopener noreferrer"
                title="Buka lagu ini di Spotify"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#85A3B2]/25 bg-[#1E3442] text-[#E9D8C8] transition-all hover:border-[#FF5C8D] hover:bg-[#732553]"
              >
                <SpotifyIcon className="h-3.5 w-3.5" />
              </a>
            </div>
          )}
        </div>

        {/* Center: Playback Controls + MP088 Plum-Strawberry-Siesta Seekbar */}
        <div className="flex flex-1 max-w-xl flex-col items-center gap-1.5">
          <div className="flex items-center gap-3.5">
            <button
              type="button"
              onClick={onPrev}
              disabled={!currentSong}
              aria-label="Previous track"
              className="rounded-full p-1.5 text-[#85A3B2] transition-colors hover:text-[#E9D8C8] disabled:opacity-35"
            >
              <SkipBack className="h-4 w-4 fill-current" />
            </button>

            <button
              type="button"
              onClick={onTogglePlay}
              disabled={!currentSong}
              aria-label={isPlaying ? "Pause" : "Play"}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FF5C8D] text-[#142030] shadow-strawberry-glow transition-transform hover:scale-105 active:scale-95 disabled:opacity-40"
            >
              {isPlaying ? (
                <Pause className="h-4 w-4 fill-[#142030]" />
              ) : (
                <Play className="h-4 w-4 translate-x-[1px] fill-[#142030]" />
              )}
            </button>

            <button
              type="button"
              onClick={onNext}
              disabled={!currentSong}
              aria-label="Next track"
              className="rounded-full p-1.5 text-[#85A3B2] transition-colors hover:text-[#E9D8C8] disabled:opacity-35"
            >
              <SkipForward className="h-4 w-4 fill-current" />
            </button>
          </div>

          {/* Seekbar in MP088 gradient (#732553 -> #FF5C8D -> #E9D8C8) */}
          <div className="flex w-full items-center gap-2">
            <span className="w-8 text-right font-mono text-[10px] text-[#85A3B2]">
              {formatTime(currentTime)}
            </span>
            <div className="relative flex flex-1 items-center">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1E3442]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#732553] via-[#FF5C8D] to-[#E9D8C8] transition-[width] duration-100"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <input
                type="range"
                min={0}
                max={duration || 30}
                step={0.1}
                value={currentTime}
                disabled={!currentSong}
                onChange={(e) => onSeek(Number(e.target.value))}
                aria-label="Audio playback progress"
                className="melodify-range absolute inset-0 h-full w-full opacity-0 hover:opacity-100 focus:opacity-100"
              />
            </div>
            <span className="w-8 font-mono text-[10px] text-[#85A3B2]">
              {formatTime(duration)}
            </span>
          </div>
        </div>

        {/* Right: Volume + Playlist Queue Button */}
        <div className="flex items-center justify-end gap-2.5 sm:w-[28%]">
          <div className="hidden lg:flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={isMuted ? "Unmute" : "Mute"}
              className="rounded-full p-1 text-[#85A3B2] hover:text-[#E9D8C8]"
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="h-4 w-4 text-[#FF5C8D]" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
            </button>
            <div className="relative flex w-20 items-center">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1E3442]">
                <div
                  className="h-full rounded-full bg-[#E9D8C8]"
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
            className="inline-flex items-center gap-2 rounded-full border border-[#FF5C8D]/45 bg-[#732553]/80 px-3.5 py-2 text-xs font-bold text-[#E9D8C8] transition-all hover:bg-[#FF5C8D] hover:text-[#142030] shadow-eggplant-glow"
          >
            <ListMusic className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Playlist Queue</span>
            <span className="sm:hidden">Queue</span>
            {queueCount > 0 && (
              <span className="rounded-full bg-[#142030]/40 px-1.5 py-0.5 font-mono text-[10px]">
                {queueCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </footer>
  );
}
