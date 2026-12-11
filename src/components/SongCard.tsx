"use client";

import React, { useState } from "react";
import { Heart, Music2, Pause, Play, Sparkles } from "lucide-react";
import { getSpotifyTrackUrl, SpotifyIcon } from "@/lib/spotify";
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
  isFavorite: boolean;
  onPlay: (song: Song) => void;
  onToggleFavorite: (song: Song) => void;
  onOpenDetail: (song: Song) => void;
}

export function SongCard({
  song,
  activeFeature,
  isCurrentTrack,
  isPlaying,
  isFavorite,
  onPlay,
  onToggleFavorite,
  onOpenDetail,
}: SongCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const featureInfo = AUDIO_FEATURE_META[activeFeature];
  const featureValue = featureInfo.formatValue(song[activeFeature]);
  const spotifyUrl = getSpotifyTrackUrl(song);

  return (
    <article
      onClick={() => onOpenDetail(song)}
      className={`group flex cursor-pointer flex-col rounded-2xl border p-2.5 transition-all duration-200 ${
        isCurrentTrack
          ? "border-[#FF5C8D] bg-[#732553]/40 shadow-strawberry-glow"
          : "border-[#85A3B2]/18 bg-[#1E3442]/82 hover:border-[#FF5C8D]/65 hover:bg-[#1E3442] hover:-translate-y-1 shadow-card"
      }`}
    >
      {/* Square Rounded-2xl Album Cover */}
      <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-gradient-to-br from-[#142030] via-[#1E3442] to-[#732553]">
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
            <Music2 className="h-10 w-10 text-[#85A3B2]/50" />
          </div>
        )}

        {/* Top badges */}
        <div className="pointer-events-none absolute top-2 left-2 right-2 flex items-center justify-between gap-1">
          {song.preview ? (
            <span className="rounded-full bg-[#142030]/85 border border-[#E9D8C8]/25 px-2 py-0.5 font-mono text-[9px] font-bold text-[#E9D8C8]">
              PREVIEW
            </span>
          ) : (
            <span />
          )}

          {isCurrentTrack && isPlaying ? (
            <span className="flex h-5 items-end gap-[2px] rounded-full bg-[#142030]/90 px-2 py-1">
              <span className="w-[2.5px] h-full rounded-full bg-[#FF5C8D] animate-eq-1 origin-bottom" />
              <span className="w-[2.5px] h-full rounded-full bg-[#E9D8C8] animate-eq-2 origin-bottom" />
              <span className="w-[2.5px] h-full rounded-full bg-[#FF5C8D] animate-eq-3 origin-bottom" />
            </span>
          ) : isFavorite ? (
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#142030]/85">
              <Heart className="h-3.5 w-3.5 fill-[#FF5C8D] text-[#FF5C8D]" />
            </span>
          ) : null}
        </div>

        {/* Hover Overlay: Play (Stellar Strawberry) + Open in Spotify */}
        <div
          className={`absolute inset-0 flex items-center justify-center gap-2 bg-gradient-to-t from-[#142030]/92 via-[#732553]/35 to-transparent transition-opacity duration-200 ${
            isCurrentTrack
              ? "opacity-100"
              : "opacity-0 group-hover:opacity-100 focus-within:opacity-100"
          }`}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onPlay(song);
            }}
            aria-label={
              isCurrentTrack && isPlaying
                ? `Pause ${song.name}`
                : `Play ${song.name}`
            }
            className="flex h-11 w-11 items-center justify-center rounded-full bg-[#FF5C8D] text-[#142030] shadow-strawberry-glow transition-transform hover:scale-110 active:scale-95"
          >
            {isCurrentTrack && isPlaying ? (
              <Pause className="h-5 w-5 fill-[#142030]" />
            ) : (
              <Play className="h-5 w-5 translate-x-[1px] fill-[#142030]" />
            )}
          </button>

          <a
            href={spotifyUrl}
            target="_blank"
            rel="noopener noreferrer"
            title={`Buka "${song.name}" di Spotify`}
            aria-label={`Buka ${song.name} di Spotify`}
            onClick={(e) => e.stopPropagation()}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E9D8C8]/30 bg-[#142030]/90 text-[#E9D8C8] transition-all hover:scale-110 hover:border-[#FF5C8D] hover:bg-[#732553] hover:text-white"
          >
            <SpotifyIcon className="h-4 w-4" />
          </a>
        </div>
      </div>

      {/* Track Title & Artist (clicking opens Song Detail) */}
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

      {/* Bottom Row: Audio Feature Pill + Favorite Heart Button + Spotify Link */}
      <div className="mt-3 flex items-center justify-between gap-1.5 px-0.5">
        <span className="inline-flex items-center gap-1 rounded-full bg-[#732553]/70 border border-[#FF5C8D]/30 px-2 py-1 font-mono text-[10px] font-semibold text-[#E9D8C8] truncate">
          <Sparkles className="h-2.5 w-2.5 shrink-0 text-[#FF5C8D]" />
          <span className="truncate">
            {featureValue} {featureInfo.shortLabel}
          </span>
        </span>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(song);
            }}
            title={isFavorite ? "Hapus dari Favorite" : "Simpan ke Favorite"}
            aria-label={
              isFavorite
                ? `Hapus ${song.name} dari Favorite`
                : `Simpan ${song.name} ke Favorite`
            }
            className={`inline-flex h-7 items-center gap-1 rounded-full border px-2 text-[10px] font-bold transition-all ${
              isFavorite
                ? "border-[#FF5C8D] bg-[#FF5C8D] text-[#142030] shadow-strawberry-glow"
                : "border-[#85A3B2]/30 bg-[#142030] text-[#E9D8C8] hover:border-[#FF5C8D] hover:text-[#FF5C8D]"
            }`}
          >
            <Heart
              className={`h-3 w-3 ${
                isFavorite ? "fill-[#142030] text-[#142030]" : ""
              }`}
            />
          </button>

          <a
            href={spotifyUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            title="Buka di Spotify"
            aria-label={`Open ${song.name} on Spotify`}
            className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#85A3B2]/25 bg-[#142030] text-[#85A3B2] transition-all hover:border-[#E9D8C8] hover:bg-[#732553] hover:text-[#E9D8C8]"
          >
            <SpotifyIcon className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </article>
  );
}
