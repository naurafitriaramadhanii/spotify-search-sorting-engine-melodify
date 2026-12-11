"use client";

import React, { useState } from "react";
import { Heart, Music2, Pause, Play } from "lucide-react";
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

/**
 * Borderless Pop-Up Song Card (zero white border lines, flat 4-color Spotify theme)
 */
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
      className={`group flex cursor-pointer flex-col rounded-[24px] p-3.5 transition-all duration-300 ease-out ${
        isCurrentTrack
          ? "bg-[#430102] -translate-y-2 scale-[1.02] shadow-popup-hover ring-1 ring-[#EBE0C2]/55"
          : "bg-[#220C12] shadow-popup hover:-translate-y-2.5 hover:scale-[1.02] hover:bg-[#430102] hover:shadow-popup-hover hover:ring-1 hover:ring-[#EBE0C2]/50"
      }`}
    >
      {/* Clean Borderless Square Album Artwork */}
      <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-[#000000] shadow-md">
        {song.img && !imgFailed ? (
          <img
            src={song.img}
            alt={`${song.name} by ${song.artist}`}
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-all duration-300 group-hover:scale-105 group-hover:brightness-110"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[#000000]">
            <Music2 className="h-10 w-10 text-[#EBE0C2]/30" />
          </div>
        )}

        {/* Active Playing Equalizer Dot (no cluttered text badges) */}
        {isCurrentTrack && isPlaying && (
          <span className="absolute bottom-2.5 right-2.5 flex h-6 items-end gap-[2.5px] rounded-full bg-[#000000]/85 px-2 py-1.5">
            <span className="w-[2.5px] h-full rounded-full bg-[#EBE0C2] animate-eq-1 origin-bottom" />
            <span className="w-[2.5px] h-full rounded-full bg-[#EBE0C2] animate-eq-2 origin-bottom" />
            <span className="w-[2.5px] h-full rounded-full bg-[#EBE0C2] animate-eq-3 origin-bottom" />
          </span>
        )}
      </div>

      {/* Fresh Uncluttered Title + Artist + Subtle Feature Metric */}
      <div className="mt-3.5 px-0.5">
        <h3
          title={song.name}
          className="truncate text-[15px] font-bold leading-snug text-[#EBE0C2] transition-colors group-hover:text-white"
        >
          {song.name}
        </h3>
        <div className="mt-0.5 flex items-center justify-between gap-2">
          <p
            title={song.artist}
            className="truncate text-xs font-medium text-[#EBE0C2]/65"
          >
            {song.artist}
          </p>
          <span className="shrink-0 font-mono text-[10px] font-semibold text-[#EBE0C2]/55">
            {featureValue}
          </span>
        </div>
      </div>

      {/* Bottom Pop-Up Tactile Controls Row (Favorite | Play | Spotify) */}
      <div className="mt-4 flex items-center justify-between px-1">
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
          className={`flex h-9 w-9 items-center justify-center rounded-full transition-all duration-200 ${
            isFavorite
              ? "bg-[#EBE0C2] text-[#430102] scale-105"
              : "bg-[#000000]/45 text-[#EBE0C2]/75 hover:bg-[#000000]/80 hover:text-[#EBE0C2]"
          }`}
        >
          <Heart
            className={`h-4 w-4 ${
              isFavorite ? "fill-[#430102] text-[#430102]" : ""
            }`}
          />
        </button>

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
          className="flex h-11 w-11 items-center justify-center rounded-full bg-[#EBE0C2] text-[#000000] shadow-md transition-all duration-200 group-hover:shadow-play-glow hover:scale-110 active:scale-95"
        >
          {isCurrentTrack && isPlaying ? (
            <Pause className="h-4 w-4 fill-[#000000]" />
          ) : (
            <Play className="h-4 w-4 translate-x-[1px] fill-[#000000]" />
          )}
        </button>

        <a
          href={spotifyUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          title={`Buka "${song.name}" di Spotify (${featureInfo.shortLabel} ${featureValue})`}
          aria-label={`Open ${song.name} on Spotify`}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-[#000000]/45 text-[#EBE0C2]/75 transition-all duration-200 hover:bg-[#EBE0C2] hover:text-[#000000]"
        >
          <SpotifyIcon className="h-4 w-4" />
        </a>
      </div>
    </article>
  );
}
