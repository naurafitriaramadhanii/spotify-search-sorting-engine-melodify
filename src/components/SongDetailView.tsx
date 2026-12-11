"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Copy,
  Disc3,
  ExternalLink,
  Heart,
  Music,
  Pause,
  Play,
  Sparkles,
  Tv,
  VolumeX,
} from "lucide-react";
import {
  getSpotifyTrackUri,
  getSpotifyTrackUrl,
  SpotifyIcon,
} from "@/lib/spotify";
import {
  AUDIO_FEATURE_META,
  AUDIO_FEATURES,
  type AudioFeatureKey,
  type Song,
} from "@/types/music";

interface SongDetailViewProps {
  song: Song;
  isCurrentTrack: boolean;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  isFavorite: boolean;
  onBack: () => void;
  onPlayToggle: (song: Song) => void;
  onSeek: (seconds: number) => void;
  onToggleFavorite: (song: Song) => void;
  onBuildPlaylistFromSong: (song: Song) => void;
  onOpenAlbum?: (albumId: string) => void;
  onSelectGenre?: (genre: string) => void;
}

function formatSubGenreLabel(raw: string): string {
  if (!raw) return "";
  return raw
    .split(" ")
    .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1) : ""))
    .join(" ");
}

function getSongMoodTags(song: Song): string[] {
  const en = song.energy ?? 0.5;
  const da = song.danceability ?? 0.5;
  const va = song.valence ?? 0.5;
  const ac = song.acousticness ?? 0;

  const tags: string[] = [];
  if (en >= 0.72) tags.push("Energetik");
  else if (en <= 0.4) tags.push("Santai");

  if (da >= 0.7) tags.push("Groovy");
  if (va >= 0.68) tags.push("Ceria");
  else if (va <= 0.35) tags.push("Melankolis");

  if (ac >= 0.55) tags.push("Akustik");
  return tags.slice(0, 2);
}

function generateWaveformBars(song: Song): number[] {
  const count = 64;
  const bars: number[] = new Array(count);
  const seedStr = song.spotify_id || song.name;
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) % 9973;
  }

  const energyFloor = 0.22 + (song.energy ?? 0.5) * 0.25;
  const peakScale = 0.45 + (song.danceability ?? 0.5) * 0.35;

  for (let i = 0; i < count; i++) {
    seed = (seed * 16807) % 2147483647;
    const rand = (seed % 1000) / 1000;
    const t = i / (count - 1);
    const envelope =
      0.55 +
      0.45 * Math.sin(t * Math.PI) * (0.8 + 0.2 * Math.cos(t * Math.PI * 4));
    bars[i] = Math.min(
      1,
      Math.max(0.14, energyFloor + rand * peakScale * envelope)
    );
  }
  return bars;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

function formatDurationMs(ms: number | null): string {
  if (ms === null || !Number.isFinite(ms) || ms <= 0) return "—";
  const totalSec = Math.floor(ms / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

export function SongDetailView({
  song,
  isCurrentTrack,
  isPlaying,
  currentTime,
  duration,
  isFavorite,
  onBack,
  onPlayToggle,
  onSeek,
  onToggleFavorite,
  onBuildPlaylistFromSong,
  onOpenAlbum,
  onSelectGenre,
}: SongDetailViewProps) {
  const [copied, setCopied] = useState(false);

  const hasPreview = Boolean(
    song.preview &&
      song.preview.trim() &&
      song.preview.trim().toLowerCase() !== "null"
  );
  const primaryGenre = song.genre || "Umum";
  const subGenre = formatSubGenreLabel(song.genre_detail);
  const moodTags = useMemo(() => getSongMoodTags(song), [song]);
  const waveformBars = useMemo(() => generateWaveformBars(song), [song]);

  const artistDisplay = song.artist || "Unknown Artist";
  const albumId =
    song.album.trim()
      ? `${song.album.trim().toLowerCase()}||${artistDisplay.toLowerCase()}`
      : null;

  const spotifyWebUrl = getSpotifyTrackUrl(song);
  const spotifyAppUri = song.spotify_id
    ? getSpotifyTrackUri(song.spotify_id)
    : null;
  const encodedQuery = encodeURIComponent(`${artistDisplay} ${song.name}`);
  const appleMusicUrl = `https://music.apple.com/us/search?term=${encodedQuery}`;
  const youtubeUrl = `https://www.youtube.com/results?search_query=${encodedQuery}`;
  const tiktokUrl = `https://www.tiktok.com/search?q=${encodedQuery}`;

  const creditText = `Song: ${artistDisplay} - ${song.name}\nListen on Spotify: ${spotifyWebUrl}\nDitemukan melalui Melodify`;

  const handleCopyCredit = async () => {
    try {
      await navigator.clipboard.writeText(creditText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  const trackProgress =
    isCurrentTrack && duration > 0
      ? Math.min(1, Math.max(0, currentTime / duration))
      : 0;

  const handleWaveformClick = (barIndex: number) => {
    const targetSec =
      ((barIndex + 0.5) / waveformBars.length) * (duration || 30);
    if (!isCurrentTrack) {
      onPlayToggle(song);
      setTimeout(() => onSeek(targetSec), 120);
    } else {
      onSeek(targetSec);
    }
  };

  const getNormalizedFeaturePercent = (
    key: AudioFeatureKey,
    val: number | null
  ): number => {
    if (val === null) return 0;
    if (key === "loudness") {
      return Math.round(Math.min(100, Math.max(0, ((val + 60) / 60) * 100)));
    }
    return Math.round(Math.min(100, Math.max(0, val * 100)));
  };

  return (
    <article className="space-y-7">
      {/* Top Breadcrumb & Back Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#220C12] px-4 py-1.5 font-bold text-[#EBE0C2] transition-colors hover:bg-[#430102]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali
          </button>

          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-[#EBE0C2]/60"
          >
            <button
              type="button"
              onClick={onBack}
              className="hover:text-[#EBE0C2] transition-colors"
            >
              Discover
            </button>
            <ChevronRight className="h-3.5 w-3.5" />
            {song.genre && onSelectGenre ? (
              <button
                type="button"
                onClick={() => onSelectGenre(song.genre)}
                className="font-semibold text-[#EBE0C2] hover:underline"
              >
                {primaryGenre}
              </button>
            ) : (
              <span className="font-semibold text-[#EBE0C2]">
                {primaryGenre}
              </span>
            )}
            <ChevronRight className="h-3.5 w-3.5 hidden sm:inline" />
            <span className="hidden sm:inline truncate max-w-[240px] text-[#EBE0C2]/80">
              {song.name}
            </span>
          </nav>
        </div>
      </div>

      {/* Main Flat Solid Detail Hero */}
      <div className="rounded-[2rem] bg-[#220C12] p-6 sm:p-8 lg:p-10 shadow-panel">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
          {/* LEFT COLUMN: Large Square Album Cover */}
          <div className="lg:col-span-3 flex justify-center lg:justify-start">
            <div className="relative aspect-square w-56 sm:w-64 lg:w-full max-w-[270px] overflow-hidden rounded-2xl bg-[#000000] shadow-popup">
              <img
                src={song.img || "/images/vinyl-logo.png"}
                alt={`${song.name} by ${artistDisplay}`}
                className="h-full w-full object-cover"
              />
            </div>
          </div>

          {/* CENTER COLUMN: Metadata, Title, Artist, Action Row, Interactive Waveform */}
          <div className="lg:col-span-6 space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#EBE0C2]/65">
              {song.genre && onSelectGenre ? (
                <button
                  type="button"
                  onClick={() => onSelectGenre(song.genre)}
                  className="rounded-full bg-[#430102] px-3 py-0.5 text-[11px] font-bold text-[#EBE0C2] transition-colors hover:bg-[#EBE0C2] hover:text-[#000000]"
                >
                  {primaryGenre}
                </button>
              ) : (
                <span className="rounded-full bg-[#430102] px-3 py-0.5 text-[11px] font-bold text-[#EBE0C2]">
                  {primaryGenre}
                </span>
              )}
              {subGenre && (
                <span className="rounded-full bg-[#000000]/65 px-2.5 py-0.5 text-[11px] font-semibold text-[#EBE0C2]/85">
                  {subGenre}
                </span>
              )}
              {song.release_date && (
                <>
                  <span>•</span>
                  <span>{song.release_date}</span>
                </>
              )}
              {song.duration_ms && (
                <>
                  <span>•</span>
                  <span className="font-mono">
                    {formatDurationMs(song.duration_ms)}
                  </span>
                </>
              )}
              {song.popularity !== null && (
                <>
                  <span>•</span>
                  <span className="rounded-full bg-[#EBE0C2] px-2 py-0.5 font-mono text-[10px] font-extrabold text-[#000000]">
                    Popularitas {song.popularity}/100
                  </span>
                </>
              )}
            </div>

            <h1 className="font-brand text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-[1.08] tracking-tight text-[#EBE0C2]">
              {song.name}
            </h1>

            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#430102] text-xs font-extrabold text-[#EBE0C2]">
                  {artistDisplay.charAt(0).toUpperCase()}
                </span>
                <span className="text-base font-bold text-[#EBE0C2]">
                  {artistDisplay}
                </span>
              </div>

              {song.album && albumId && onOpenAlbum && (
                <button
                  type="button"
                  onClick={() => onOpenAlbum(albumId)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#430102] px-3 py-1 text-xs font-bold text-[#EBE0C2] transition-colors hover:bg-[#EBE0C2] hover:text-[#000000]"
                >
                  <Disc3 className="h-3.5 w-3.5" />
                  Album: {song.album}
                </button>
              )}

              <div className="flex flex-wrap items-center gap-1.5">
                {moodTags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-[#000000]/65 px-2.5 py-0.5 text-[11px] font-semibold text-[#EBE0C2]/80"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Action Buttons Row */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                disabled={!hasPreview}
                onClick={() => {
                  if (hasPreview) onPlayToggle(song);
                }}
                title={
                  hasPreview
                    ? isCurrentTrack && isPlaying
                      ? "Pause preview"
                      : "Putar preview 30 detik"
                    : "Preview tidak tersedia"
                }
                aria-label={
                  !hasPreview
                    ? "Preview tidak tersedia"
                    : isCurrentTrack && isPlaying
                    ? "Pause preview"
                    : "Play preview"
                }
                className={`flex h-12 w-12 items-center justify-center rounded-full transition-transform ${
                  hasPreview
                    ? "bg-[#EBE0C2] text-[#000000] shadow-play-glow hover:scale-105 active:scale-95"
                    : "cursor-not-allowed bg-[#000000]/55 text-[#EBE0C2]/35"
                }`}
              >
                {hasPreview ? (
                  isCurrentTrack && isPlaying ? (
                    <Pause className="h-5 w-5 fill-[#000000]" />
                  ) : (
                    <Play className="h-5 w-5 translate-x-[1px] fill-[#000000]" />
                  )
                ) : (
                  <VolumeX className="h-5 w-5" />
                )}
              </button>

              <a
                href={spotifyWebUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-[#EBE0C2] px-5 py-3 text-xs sm:text-sm font-extrabold text-[#000000] transition-transform hover:scale-[1.03]"
              >
                <SpotifyIcon className="h-4 w-4 text-[#000000]" />
                Buka di Spotify
              </a>

              <button
                type="button"
                onClick={handleCopyCredit}
                className="inline-flex items-center gap-2 rounded-full bg-[#430102] px-4 py-3 text-xs sm:text-sm font-bold text-[#EBE0C2] transition-colors hover:bg-[#000000]"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4" />
                    Credit Disalin!
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    Copy credit
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => onToggleFavorite(song)}
                title={isFavorite ? "Hapus dari Favorit" : "Simpan ke Favorit"}
                aria-label={
                  isFavorite ? "Hapus dari Favorit" : "Simpan ke Favorit"
                }
                className={`flex h-11 w-11 items-center justify-center rounded-full transition-all ${
                  isFavorite
                    ? "bg-[#EBE0C2] text-[#430102]"
                    : "bg-[#000000]/65 text-[#EBE0C2] hover:bg-[#430102]"
                }`}
              >
                <Heart
                  className={`h-5 w-5 ${isFavorite ? "fill-[#430102]" : ""}`}
                />
              </button>
            </div>

            {/* Interactive Audio Waveform Preview Bar OR Unavailable Notice */}
            {hasPreview ? (
              <div className="pt-2 space-y-2">
                <div
                  className="flex h-16 w-full items-center gap-[3px] rounded-2xl bg-[#000000]/75 px-3 py-2 cursor-pointer"
                  role="slider"
                  aria-label="Waveform audio preview seekbar"
                  aria-valuemin={0}
                  aria-valuemax={Math.round(duration || 30)}
                  aria-valuenow={Math.round(isCurrentTrack ? currentTime : 0)}
                  tabIndex={0}
                >
                  {waveformBars.map((amp, i) => {
                    const barPct = i / waveformBars.length;
                    const isFilled = isCurrentTrack && barPct <= trackProgress;
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => handleWaveformClick(i)}
                        aria-label={`Seek to ${Math.round(barPct * 30)}s`}
                        className="group relative flex h-full flex-1 items-center justify-center focus:outline-none"
                      >
                        <span
                          className={`w-full rounded-full transition-all duration-150 ${
                            isFilled
                              ? "bg-[#EBE0C2]"
                              : "bg-[#430102] group-hover:bg-[#EBE0C2]/75"
                          }`}
                          style={{ height: `${Math.round(amp * 100)}%` }}
                        />
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#EBE0C2]/65">
                  <span className="font-mono">
                    {isCurrentTrack ? formatTime(currentTime) : "0:00"} /{" "}
                    {formatTime(duration || 30)} • Preview 30 detik
                  </span>
                  <a
                    href={spotifyWebUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[#EBE0C2] underline underline-offset-4 hover:text-white"
                  >
                    Dengarkan lagu penuh di Spotify
                  </a>
                </div>
              </div>
            ) : (
              <div className="pt-2">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#000000]/70 px-4 py-3.5 ring-1 ring-[#430102]">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#430102] text-[#EBE0C2]">
                      <VolumeX className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#EBE0C2]">
                        Preview tidak tersedia
                      </p>
                      <p className="text-xs text-[#EBE0C2]/65">
                        Audio preview tidak tersedia untuk lagu ini. Dengarkan
                        versi lengkapnya di Spotify.
                      </p>
                    </div>
                  </div>

                  <a
                    href={spotifyWebUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 rounded-full bg-[#430102] px-3.5 py-1.5 text-xs font-bold text-[#EBE0C2] transition-colors hover:bg-[#EBE0C2] hover:text-[#000000]"
                  >
                    Buka di Spotify →
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: "LISTEN ON" Platform List */}
          <div className="lg:col-span-3 space-y-3">
            <h2 className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#EBE0C2]/60">
              LISTEN ON
            </h2>

            <div className="space-y-2">
              <a
                href={spotifyWebUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center justify-between rounded-2xl bg-[#000000]/65 px-3.5 py-2.5 transition-colors hover:bg-[#430102]"
              >
                <span className="flex items-center gap-2.5 text-sm font-bold text-[#EBE0C2]">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#EBE0C2] text-[#000000]">
                    <SpotifyIcon className="h-4 w-4" />
                  </span>
                  Spotify Web
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#EBE0C2]/65 group-hover:text-[#EBE0C2]">
                  Play <ChevronRight className="h-3.5 w-3.5" />
                </span>
              </a>

              {spotifyAppUri && (
                <a
                  href={spotifyAppUri}
                  className="group flex items-center justify-between rounded-2xl bg-[#000000]/65 px-3.5 py-2.5 transition-colors hover:bg-[#430102]"
                >
                  <span className="flex items-center gap-2.5 text-sm font-bold text-[#EBE0C2]">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#430102] text-[#EBE0C2]">
                      <SpotifyIcon className="h-4 w-4" />
                    </span>
                    Spotify App
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#EBE0C2]/65 group-hover:text-[#EBE0C2]">
                    Open <ChevronRight className="h-3.5 w-3.5" />
                  </span>
                </a>
              )}

              <a
                href={appleMusicUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center justify-between rounded-2xl bg-[#000000]/65 px-3.5 py-2.5 transition-colors hover:bg-[#430102]"
              >
                <span className="flex items-center gap-2.5 text-sm font-bold text-[#EBE0C2]">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#430102] text-[#EBE0C2]">
                    <Music className="h-4 w-4" />
                  </span>
                  Apple Music
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#EBE0C2]/65 group-hover:text-[#EBE0C2]">
                  Play <ChevronRight className="h-3.5 w-3.5" />
                </span>
              </a>

              <a
                href={youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center justify-between rounded-2xl bg-[#000000]/65 px-3.5 py-2.5 transition-colors hover:bg-[#430102]"
              >
                <span className="flex items-center gap-2.5 text-sm font-bold text-[#EBE0C2]">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#430102] text-[#EBE0C2]">
                    <Tv className="h-4 w-4" />
                  </span>
                  YouTube
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#EBE0C2]/65 group-hover:text-[#EBE0C2]">
                  Watch <ChevronRight className="h-3.5 w-3.5" />
                </span>
              </a>

              <a
                href={tiktokUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center justify-between rounded-2xl bg-[#000000]/65 px-3.5 py-2.5 transition-colors hover:bg-[#430102]"
              >
                <span className="flex items-center gap-2.5 text-sm font-bold text-[#EBE0C2]">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#430102] text-[#EBE0C2]">
                    <Disc3 className="h-4 w-4" />
                  </span>
                  TikTok Sound
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#EBE0C2]/65 group-hover:text-[#EBE0C2]">
                  Find <ChevronRight className="h-3.5 w-3.5" />
                </span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM SECTION: Left Audio Features Breakdown | Right Credit Block & Track Info */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-[28px] bg-[#220C12] p-5 sm:p-6 shadow-panel">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
            <div>
              <h2 className="text-lg font-extrabold text-[#EBE0C2]">
                Karakteristik Audio
              </h2>
              <p className="text-xs text-[#EBE0C2]/65">
                Profil musikalitas dari lagu ini.
              </p>
            </div>

            <button
              type="button"
              onClick={() => onBuildPlaylistFromSong(song)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#EBE0C2] px-4 py-2 text-xs font-extrabold text-[#000000] transition-transform hover:scale-[1.03]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Buat Playlist Serupa
            </button>
          </div>

          <div className="mt-2 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {AUDIO_FEATURES.map((key) => {
              const info = AUDIO_FEATURE_META[key];
              const rawVal = song[key];
              const pct = getNormalizedFeaturePercent(key, rawVal);

              return (
                <div
                  key={key}
                  className="rounded-2xl bg-[#000000]/65 p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#EBE0C2]">
                      {info.label}
                    </span>
                    <span className="font-mono font-bold text-[#EBE0C2]">
                      {info.formatValue(rawVal)}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#220C12]">
                    <div
                      className="h-full rounded-full bg-[#EBE0C2]"
                      style={{ width: `${rawVal === null ? 0 : Math.max(4, pct)}%` }}
                    />
                  </div>
                  <p className="text-[11px] leading-snug text-[#EBE0C2]/60">
                    {info.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-[28px] bg-[#220C12] p-5 sm:p-6 shadow-panel space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-[#EBE0C2]">Credit</h2>
              <button
                type="button"
                onClick={handleCopyCredit}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#EBE0C2] px-3.5 py-1.5 text-xs font-extrabold text-[#000000] transition-transform hover:scale-[1.03]"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Tersalin
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Salin Credit
                  </>
                )}
              </button>
            </div>

            <div className="rounded-2xl bg-[#000000] p-4 font-mono text-xs leading-relaxed text-[#EBE0C2] space-y-1.5 break-all">
              <p>
                <span className="text-[#EBE0C2]/55">Song:</span> {artistDisplay}{" "}
                - {song.name}
              </p>
              <p>
                <span className="text-[#EBE0C2]/55">Spotify:</span>{" "}
                <a
                  href={spotifyWebUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#EBE0C2] underline underline-offset-2 hover:text-white"
                >
                  {spotifyWebUrl}
                </a>
              </p>
              <p className="text-[#EBE0C2]/55">
                Ditemukan melalui Melodify
              </p>
            </div>
          </div>

          <div className="rounded-[28px] bg-[#220C12] p-5 sm:p-6 shadow-panel space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#EBE0C2]/60">
              Info Lagu
            </h3>
            <dl className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between rounded-xl bg-[#000000]/55 px-3.5 py-2.5">
                <dt className="text-[#EBE0C2]/60">Genre</dt>
                <dd className="truncate max-w-[200px] font-bold text-[#EBE0C2]">
                  {primaryGenre}
                </dd>
              </div>
              {subGenre && (
                <div className="flex items-center justify-between rounded-xl bg-[#000000]/55 px-3.5 py-2.5">
                  <dt className="text-[#EBE0C2]/60">Sub-Genre</dt>
                  <dd className="truncate max-w-[200px] font-bold text-[#EBE0C2]">
                    {subGenre}
                  </dd>
                </div>
              )}
              <div className="flex items-center justify-between rounded-xl bg-[#000000]/55 px-3.5 py-2.5">
                <dt className="text-[#EBE0C2]/60">Album</dt>
                <dd className="truncate max-w-[200px] font-bold text-[#EBE0C2]">
                  {song.album || "—"}
                </dd>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-[#000000]/55 px-3.5 py-2.5">
                <dt className="text-[#EBE0C2]/60">Popularitas</dt>
                <dd className="font-mono font-bold text-[#EBE0C2]">
                  {song.popularity !== null ? `${song.popularity} / 100` : "—"}
                </dd>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-[#000000]/55 px-3.5 py-2.5">
                <dt className="text-[#EBE0C2]/60">Tanggal Rilis</dt>
                <dd className="font-mono font-bold text-[#EBE0C2]">
                  {song.release_date || song.year || "—"}
                </dd>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-[#000000]/55 px-3.5 py-2.5">
                <dt className="text-[#EBE0C2]/60">Audio Preview</dt>
                <dd
                  className={`font-bold ${
                    hasPreview ? "text-[#EBE0C2]" : "text-[#EBE0C2]/60"
                  }`}
                >
                  {hasPreview ? "Tersedia (30 detik)" : "Preview tidak tersedia"}
                </dd>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-[#000000]/55 px-3.5 py-2.5">
                <dt className="text-[#EBE0C2]/60">Tautan Resmi</dt>
                <dd>
                  <a
                    href={spotifyWebUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-bold text-[#EBE0C2] hover:underline"
                  >
                    open.spotify.com
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </article>
  );
}
