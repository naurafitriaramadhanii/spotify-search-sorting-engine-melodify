"use client";

import React from "react";
import {
  GitBranch,
  Music2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { AudioSourceMode } from "@/hooks/useAudioPlayer";
import type { Song } from "@/types/music";

interface StickyPlayerProps {
  currentSong: Song | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  sourceMode: AudioSourceMode;
  graphPlaylistCount: number;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (time: number) => void;
  onVolumeChange: (vol: number) => void;
  onToggleMute: () => void;
  onOpenGraphDrawer: () => void;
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
  graphPlaylistCount,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onVolumeChange,
  onToggleMute,
  onOpenGraphDrawer,
}: StickyPlayerProps) {
  const progressPct =
    duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;

  return (
    <footer className="fixed bottom-0 inset-x-0 z-40 border-t border-white/10 bg-[#142030]/92 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
        {/* Left: Track Info */}
        <div className="flex min-w-0 w-[34%] sm:w-[28%] items-center gap-3">
          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-white/15 bg-[#241C40]">
            {currentSong?.img ? (
              <img
                src={currentSong.img}
                alt={currentSong.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <Music2 className="h-5 w-5 text-[#A38DF2]/60" />
              </div>
            )}
          </div>

          <div className="min-w-0">
            <p className="truncate text-xs sm:text-sm font-bold text-[#E9D8C8]">
              {currentSong ? currentSong.name : "Select a track to play"}
            </p>
            <div className="flex items-center gap-1.5">
              <p className="truncate text-[11px] text-[#85A3B2]">
                {currentSong ? currentSong.artist : "Melodify Audio Preview Engine"}
              </p>
              {currentSong && sourceMode !== "idle" && (
                <span
                  title={
                    sourceMode === "spotify_mp3"
                      ? "Streaming 30s Spotify MP3 Preview"
                      : "Synthesizing live audio vibe from real Spotify audio features"
                  }
                  className={`hidden md:inline-flex shrink-0 rounded-full px-1.5 py-0.5 font-mono text-[9px] font-semibold ${
                    sourceMode === "spotify_mp3"
                      ? "bg-[#CDF27E]/15 text-[#CDF27E]"
                      : "bg-[#6F4BF2]/25 text-[#A38DF2]"
                  }`}
                >
                  {sourceMode === "spotify_mp3" ? "Spotify MP3" : "Vibe Synth"}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Center: Playback Controls + Purple-to-Pink Gradient Seekbar */}
        <div className="flex flex-1 max-w-xl flex-col items-center gap-1.5">
          <div className="flex items-center gap-3.5">
            <button
              type="button"
              onClick={onPrev}
              disabled={!currentSong}
              aria-label="Previous track"
              className="rounded-full p-1.5 text-[#85A3B2] transition-colors hover:text-white disabled:opacity-35"
            >
              <SkipBack className="h-4 w-4 fill-current" />
            </button>

            <button
              type="button"
              onClick={onTogglePlay}
              disabled={!currentSong}
              aria-label={isPlaying ? "Pause" : "Play"}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-[#CDF27E] text-[#142030] shadow-lime-glow transition-transform hover:scale-105 active:scale-95 disabled:opacity-40"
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
              className="rounded-full p-1.5 text-[#85A3B2] transition-colors hover:text-white disabled:opacity-35"
            >
              <SkipForward className="h-4 w-4 fill-current" />
            </button>
          </div>

          {/* Seekbar with #6F4BF2 -> #FF5C8D Gradient Fill */}
          <div className="flex w-full items-center gap-2">
            <span className="w-8 text-right font-mono text-[10px] text-[#85A3B2]">
              {formatTime(currentTime)}
            </span>
            <div className="relative flex flex-1 items-center">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#241C40]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#6F4BF2] via-[#A38DF2] to-[#FF5C8D] transition-[width] duration-100"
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

        {/* Right: Volume + "View Graph Playlist" Button */}
        <div className="flex items-center justify-end gap-2.5 sm:w-[28%]">
          <div className="hidden lg:flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={isMuted ? "Unmute" : "Mute"}
              className="rounded-full p-1 text-[#85A3B2] hover:text-white"
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="h-4 w-4 text-[#FF5C8D]" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
            </button>
            <div className="relative flex w-20 items-center">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#241C40]">
                <div
                  className="h-full rounded-full bg-[#A38DF2]"
                  style={{ width: `${Math.round((isMuted ? 0 : volume) * 100)}%` }}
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
            onClick={onOpenGraphDrawer}
            className="inline-flex items-center gap-2 rounded-full border border-[#6F4BF2]/55 bg-[#241C40] px-3.5 py-2 text-xs font-bold text-[#E9D8C8] transition-all hover:border-[#CDF27E] hover:bg-[#CDF27E] hover:text-[#142030] shadow-purple-glow"
          >
            <GitBranch className="h-3.5 w-3.5 text-[#FF5C8D] group-hover:text-[#142030]" />
            <span className="hidden sm:inline">View Graph Playlist</span>
            <span className="sm:hidden">Graph</span>
            {graphPlaylistCount > 0 && (
              <span className="rounded-full bg-[#FF5C8D]/25 px-1.5 py-0.5 font-mono text-[10px] text-[#FF9BB8]">
                {graphPlaylistCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </footer>
  );
}
