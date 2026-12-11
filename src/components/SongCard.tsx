"use client";

import React, { useState } from "react";
import { GitBranch, Music2, Pause, Play, Zap } from "lucide-react";
import {
  AUDIO_FEATURE_META,
  type AudioFeatureKey,
  type Song,
} from "@/types/music";

interface SongCardProps {
  song: Song;
  activeFeature: AudioFeatureKey;
  isCurrentTrack: boolean;
  isPlaying: boolean;
  isSeedTrack: boolean;
  onPlay: (song: Song) => void;
  onBuildGraph: (song: Song) => void;
}

export function SongCard({
  song,
  activeFeature,
  isCurrentTrack,
  isPlaying,
  isSeedTrack,
  onPlay,
  onBuildGraph,
}: SongCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const featureInfo = AUDIO_FEATURE_META[activeFeature];
  const featureValue = featureInfo.formatValue(song[activeFeature]);

  // Pick a vibrant badge style depending on the active feature
  const isPinkBadge =
    activeFeature === "energy" ||
    activeFeature === "liveness" ||
    activeFeature === "loudness";

  return (
    <article
      className={`group flex flex-col rounded-2xl border p-2.5 transition-all duration-200 ${
        isCurrentTrack
          ? "border-[#CDF27E]/70 bg-[#241C40] shadow-lime-glow"
          : isSeedTrack
          ? "border-[#FF5C8D]/60 bg-[#241C40]/90 shadow-pink-glow"
          : "border-white/8 bg-[#1E3442]/45 hover:border-[#6F4BF2]/50 hover:bg-[#241C40]/85 hover:-translate-y-1 shadow-card"
      }`}
    >
      {/* Square Rounded-2xl Album Cover (NCS layout signature) */}
      <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-gradient-to-br from-[#241C40] via-[#1E3442] to-[#732553]/60">
        {song.img && !imgFailed ? (
          <img
            src={song.img}
            alt={`${song.name} by ${song.artist}`}
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <Music2 className="h-10 w-10 text-[#A38DF2]/50" />
          </div>
        )}

        {/* Top subtle badges */}
        <div className="pointer-events-none absolute top-2 left-2 right-2 flex items-center justify-between gap-1">
          {isSeedTrack ? (
            <span className="rounded-full bg-[#FF5C8D] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white shadow">
              Graph Seed
            </span>
          ) : song.preview ? (
            <span className="rounded-full bg-[#142030]/75 px-2 py-0.5 font-mono text-[9px] font-semibold text-[#CDF27E] backdrop-blur-md">
              MP3
            </span>
          ) : (
            <span />
          )}

          {isCurrentTrack && isPlaying && (
            <span className="flex h-5 items-end gap-[2px] rounded-full bg-[#142030]/80 px-2 py-1 backdrop-blur-md">
              <span className="w-[2.5px] h-full rounded-full bg-[#CDF27E] animate-eq-1 origin-bottom" />
              <span className="w-[2.5px] h-full rounded-full bg-[#CDF27E] animate-eq-2 origin-bottom" />
              <span className="w-[2.5px] h-full rounded-full bg-[#CDF27E] animate-eq-3 origin-bottom" />
            </span>
          )}
        </div>

        {/* Hover Overlay with Acid Neon Lime Play Button & Graph Trigger */}
        <div
          className={`absolute inset-0 flex items-center justify-center gap-2.5 bg-gradient-to-t from-[#142030]/88 via-[#142030]/35 to-transparent transition-opacity duration-200 ${
            isCurrentTrack
              ? "opacity-100"
              : "opacity-0 group-hover:opacity-100 focus-within:opacity-100"
          }`}
        >
          <button
            type="button"
            onClick={() => onPlay(song)}
            aria-label={isCurrentTrack && isPlaying ? `Pause ${song.name}` : `Play ${song.name}`}
            className="flex h-12 w-12 items-center justify-center rounded-full bg-[#CDF27E] text-[#142030] shadow-lime-glow transition-transform hover:scale-110 active:scale-95"
          >
            {isCurrentTrack && isPlaying ? (
              <Pause className="h-5 w-5 fill-[#142030]" />
            ) : (
              <Play className="h-5 w-5 translate-x-[1px] fill-[#142030]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onBuildGraph(song)}
            title="Build Smart Graph Playlist from this song"
            aria-label={`Build Smart Graph Playlist from ${song.name}`}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-[#241C40]/90 text-[#E9D8C8] backdrop-blur-md transition-all hover:scale-110 hover:border-[#FF5C8D] hover:bg-[#FF5C8D] hover:text-white"
          >
            <GitBranch className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Track Title & Artist (1-line truncate, NCS clean typography) */}
      <div className="mt-3 px-0.5">
        <h3
          title={song.name}
          className="truncate text-sm font-bold leading-snug text-[#E9D8C8] group-hover:text-white"
        >
          {song.name}
        </h3>
        <p
          title={song.artist}
          className="mt-0.5 truncate text-xs font-medium text-[#85A3B2]"
        >
          {song.artist}
        </p>
      </div>

      {/* Bottom Pill Feature Badge + Quick "+ Graph" button */}
      <div className="mt-3 flex items-center justify-between gap-1.5 px-0.5">
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[10px] font-semibold ${
            isPinkBadge
              ? "bg-[#FF5C8D]/20 text-[#FF9BB8] border border-[#FF5C8D]/25"
              : "bg-[#6F4BF2]/22 text-[#C4B5FD] border border-[#6F4BF2]/30"
          }`}
        >
          <Zap className="h-2.5 w-2.5 text-[#CDF27E]" />
          {featureValue} {featureInfo.shortLabel}
        </span>

        <button
          type="button"
          onClick={() => onBuildGraph(song)}
          className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-[#142030]/80 px-2 py-1 text-[10px] font-bold text-[#E9D8C8] transition-all hover:border-[#CDF27E] hover:bg-[#CDF27E] hover:text-[#142030]"
        >
          + Graph
        </button>
      </div>
    </article>
  );
}
