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
  Music2,
  Pause,
  Play,
  Sparkles,
  Tv,
} from "lucide-react";
import {
  getSpotifyTrackUri,
  getSpotifyTrackUrl,
  SpotifyIcon,
} from "@/lib/spotify";
import {
  AUDIO_FEATURE_META,
  SORT_FEATURES,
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
}

/**
 * Classifies a track into a human-friendly genre/mood label directly from its
 * real Spotify audio features.
 */
function classifySongMood(song: Song): {
  primaryGenre: string;
  tags: string[];
} {
  let primaryGenre = "Pop & Contemporary";
  if (song.speechiness >= 0.25) {
    primaryGenre = "Hip-Hop & Rap";
  } else if (song.instrumentalness >= 0.5) {
    primaryGenre = "Instrumental & Score";
  } else if (song.acousticness >= 0.65 && song.energy < 0.55) {
    primaryGenre = "Acoustic & Chill";
  } else if (song.energy >= 0.78 && song.danceability >= 0.68) {
    primaryGenre = "Electronic Dance";
  } else if (song.energy >= 0.78 && song.valence < 0.45) {
    primaryGenre = "Dark Alt / Rock";
  } else if (song.valence >= 0.72 && song.danceability >= 0.65) {
    primaryGenre = "Upbeat Groove";
  } else if (song.valence <= 0.35 && song.energy <= 0.55) {
    primaryGenre = "Melancholic Indie";
  }

  const tags: string[] = [];
  if (song.energy >= 0.72) tags.push("High Energy");
  else if (song.energy <= 0.4) tags.push("Mellow");

  if (song.danceability >= 0.7) tags.push("Danceable");
  if (song.valence >= 0.68) tags.push("Feel-Good");
  else if (song.valence <= 0.35) tags.push("Moody");

  if (song.acousticness >= 0.55) tags.push("Acoustic");
  if (song.liveness >= 0.4) tags.push("Live Feel");
  if (tags.length === 0) tags.push("Balanced Vibe");

  return { primaryGenre, tags: tags.slice(0, 3) };
}

/**
 * Generates deterministic 64-bar waveform amplitudes sculpted from the song's
 * real audio features (`energy`, `danceability`, `loudness`) and `spotify_id`.
 */
function generateWaveformBars(song: Song): number[] {
  const count = 64;
  const bars: number[] = new Array(count);
  let seed = 0;
  for (let i = 0; i < song.spotify_id.length; i++) {
    seed = (seed * 31 + song.spotify_id.charCodeAt(i)) % 9973;
  }

  const energyFloor = 0.22 + song.energy * 0.25;
  const peakScale = 0.45 + song.danceability * 0.35;

  for (let i = 0; i < count; i++) {
    seed = (seed * 16807) % 2147483647;
    const rand = (seed % 1000) / 1000;
    // Smooth musical phrase envelope (intro -> chorus peak -> bridge -> outro)
    const t = i / (count - 1);
    const envelope =
      0.55 +
      0.45 * Math.sin(t * Math.PI) * (0.8 + 0.2 * Math.cos(t * Math.PI * 4));
    const height = Math.min(
      1,
      Math.max(0.14, energyFloor + rand * peakScale * envelope)
    );
    bars[i] = height;
  }
  return bars;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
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
}: SongDetailViewProps) {
  const [copied, setCopied] = useState(false);

  const mood = useMemo(() => classifySongMood(song), [song]);
  const waveformBars = useMemo(() => generateWaveformBars(song), [song]);

  const spotifyWebUrl = getSpotifyTrackUrl(song);
  const spotifyAppUri = song.spotify_id
    ? getSpotifyTrackUri(song.spotify_id)
    : null;
  const encodedQuery = encodeURIComponent(`${song.artist} ${song.name}`);
  const appleMusicUrl = `https://music.apple.com/us/search?term=${encodedQuery}`;
  const youtubeUrl = `https://www.youtube.com/results?search_query=${encodedQuery}`;
  const tiktokUrl = `https://www.tiktok.com/search?q=${encodedQuery}`;

  const creditText = `Song: ${song.artist} - ${song.name}\nListen on Spotify: ${spotifyWebUrl}\nDiscovered via Melodify Spotify Explorer`;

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
    const targetSec = ((barIndex + 0.5) / waveformBars.length) * (duration || 30);
    if (!isCurrentTrack) {
      onPlayToggle(song);
      setTimeout(() => onSeek(targetSec), 120);
    } else {
      onSeek(targetSec);
    }
  };

  const getNormalizedFeaturePercent = (
    key: AudioFeatureKey,
    val: number
  ): number => {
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
            className="inline-flex items-center gap-1.5 rounded-full border border-[#85A3B2]/30 bg-[#1E3442] px-3.5 py-1.5 font-bold text-[#E9D8C8] transition-all hover:border-[#FF5C8D] hover:bg-[#732553]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali
          </button>

          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-[#85A3B2]"
          >
            <button
              type="button"
              onClick={onBack}
              className="hover:text-[#E9D8C8] transition-colors"
            >
              Discover
            </button>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="text-[#FF5C8D] font-semibold">
              {mood.primaryGenre}
            </span>
            <ChevronRight className="h-3.5 w-3.5 hidden sm:inline" />
            <span className="hidden sm:inline truncate max-w-[240px] text-[#E9D8C8] font-medium">
              {song.name}
            </span>
          </nav>
        </div>

        <span className="font-mono text-[11px] text-[#85A3B2]">
          ID: <code className="text-[#E9D8C8]">{song.spotify_id}</code>
        </span>
      </div>

      {/* Main Dark Editorial Detail Hero (Reference Layout: Left Cover | Center Info + Waveform | Right LISTEN ON) */}
      <div className="relative overflow-hidden rounded-[2rem] border border-[#85A3B2]/25 bg-gradient-to-r from-[#142030] via-[#1E3442] to-[#732553]/75 p-6 sm:p-8 lg:p-10 shadow-card">
        {/* Ambient blurred glow behind hero */}
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full opacity-35 blur-3xl"
          style={{ background: "#FF5C8D" }}
        />

        <div className="relative z-10 grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
          {/* LEFT COLUMN: Large Square Album Cover */}
          <div className="lg:col-span-3 flex justify-center lg:justify-start">
            <div className="relative aspect-square w-56 sm:w-64 lg:w-full max-w-[270px] overflow-hidden rounded-2xl border-2 border-[#E9D8C8]/25 bg-[#142030] shadow-2xl">
              {song.img ? (
                <img
                  src={song.img}
                  alt={`${song.name} by ${song.artist}`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center">
                  <Music2 className="h-14 w-14 text-[#85A3B2]/50" />
                </div>
              )}
              <span className="absolute top-3 left-3 rounded-lg bg-[#142030]/90 border border-[#E9D8C8]/25 px-2.5 py-0.5 font-retro text-xs font-bold italic text-[#E9D8C8]">
                Melodify
              </span>
            </div>
          </div>

          {/* CENTER COLUMN: Metadata, Big Title, Artist, Primary Actions & Interactive Waveform */}
          <div className="lg:col-span-6 space-y-4">
            {/* Genre / Metadata Strip */}
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#85A3B2]">
              <span className="rounded-md border border-[#E9D8C8]/30 bg-[#142030] px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#E9D8C8]">
                SPOTIFY
              </span>
              <span className="font-semibold text-[#E9D8C8]">
                {mood.primaryGenre}
              </span>
              <span>•</span>
              <span>Loudness {song.loudness.toFixed(1)} dB</span>
              <span>•</span>
              <span>{song.preview ? "30s MP3 Preview" : "30s Vibe Preview"}</span>
            </div>

            {/* Bold Track Title */}
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-[1.08] tracking-tight text-[#E9D8C8]">
              {song.name}
            </h1>

            {/* Artist & Mood Chips */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#732553] border border-[#FF5C8D]/50 text-xs font-extrabold text-[#E9D8C8]">
                  {song.artist.charAt(0).toUpperCase()}
                </span>
                <span className="text-base font-bold text-[#E9D8C8]">
                  {song.artist}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {mood.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-[#142030]/85 border border-[#85A3B2]/25 px-2.5 py-0.5 text-[11px] font-semibold text-[#85A3B2]"
                  >
                    + {tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Primary Action Buttons Row (matching NCS detail bar) */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => onPlayToggle(song)}
                aria-label={
                  isCurrentTrack && isPlaying ? "Pause preview" : "Play preview"
                }
                className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FF5C8D] text-[#142030] shadow-strawberry-glow transition-transform hover:scale-105 active:scale-95"
              >
                {isCurrentTrack && isPlaying ? (
                  <Pause className="h-5 w-5 fill-[#142030]" />
                ) : (
                  <Play className="h-5 w-5 translate-x-[1px] fill-[#142030]" />
                )}
              </button>

              <a
                href={spotifyWebUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-[#E9D8C8] px-5 py-3 text-xs sm:text-sm font-extrabold text-[#142030] shadow-siesta-glow transition-transform hover:scale-[1.03]"
              >
                <SpotifyIcon className="h-4 w-4 text-[#142030]" />
                Buka di Spotify
              </a>

              <button
                type="button"
                onClick={handleCopyCredit}
                className="inline-flex items-center gap-2 rounded-full border border-[#85A3B2]/35 bg-[#142030]/85 px-4 py-3 text-xs sm:text-sm font-bold text-[#E9D8C8] transition-all hover:border-[#FF5C8D] hover:bg-[#732553]"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-[#FF5C8D]" />
                    Credit Disalin!
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 text-[#85A3B2]" />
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
                className={`flex h-11 w-11 items-center justify-center rounded-full border transition-all ${
                  isFavorite
                    ? "border-[#FF5C8D] bg-[#FF5C8D] text-[#142030] shadow-strawberry-glow"
                    : "border-[#85A3B2]/35 bg-[#142030]/85 text-[#E9D8C8] hover:border-[#FF5C8D] hover:text-[#FF5C8D]"
                }`}
              >
                <Heart
                  className={`h-5 w-5 ${
                    isFavorite ? "fill-[#142030]" : ""
                  }`}
                />
              </button>
            </div>

            {/* Interactive Audio Preview Waveform Bar (Inspired by reference screenshot) */}
            <div className="pt-2 space-y-2">
              <div
                className="flex h-16 w-full items-center gap-[3px] rounded-2xl border border-[#85A3B2]/20 bg-[#142030]/80 px-3 py-2 cursor-pointer"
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
                            ? "bg-gradient-to-t from-[#732553] via-[#FF5C8D] to-[#E9D8C8]"
                            : "bg-[#85A3B2]/35 group-hover:bg-[#FF5C8D]/80"
                        }`}
                        style={{ height: `${Math.round(amp * 100)}%` }}
                      />
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#85A3B2]">
                <span className="font-mono">
                  {isCurrentTrack ? formatTime(currentTime) : "0:00"} /{" "}
                  {formatTime(duration || 30)} • 30-second preview
                </span>
                <a
                  href={spotifyWebUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#E9D8C8] underline decoration-[#FF5C8D] underline-offset-4 hover:text-[#FF5C8D]"
                >
                  Listen to the full track on Spotify
                </a>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: "LISTEN ON" Platform List (Direct reference match!) */}
          <div className="lg:col-span-3 lg:border-l lg:border-[#85A3B2]/20 lg:pl-6 space-y-3">
            <h2 className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#85A3B2]">
              LISTEN ON
            </h2>

            <div className="space-y-2">
              <a
                href={spotifyWebUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center justify-between rounded-2xl border border-[#85A3B2]/20 bg-[#142030]/85 px-3.5 py-2.5 transition-all hover:border-[#FF5C8D] hover:bg-[#732553]/70"
              >
                <span className="flex items-center gap-2.5 text-sm font-bold text-[#E9D8C8]">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#1DB954]/20 text-[#1DB954]">
                    <SpotifyIcon className="h-4 w-4" />
                  </span>
                  Spotify Web
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#85A3B2] group-hover:text-[#E9D8C8]">
                  Play <ChevronRight className="h-3.5 w-3.5" />
                </span>
              </a>

              {spotifyAppUri && (
                <a
                  href={spotifyAppUri}
                  className="group flex items-center justify-between rounded-2xl border border-[#85A3B2]/20 bg-[#142030]/85 px-3.5 py-2.5 transition-all hover:border-[#FF5C8D] hover:bg-[#732553]/70"
                >
                  <span className="flex items-center gap-2.5 text-sm font-bold text-[#E9D8C8]">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FF5C8D]/20 text-[#FF5C8D]">
                      <SpotifyIcon className="h-4 w-4" />
                    </span>
                    Spotify App
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#85A3B2] group-hover:text-[#E9D8C8]">
                    Open <ChevronRight className="h-3.5 w-3.5" />
                  </span>
                </a>
              )}

              <a
                href={appleMusicUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center justify-between rounded-2xl border border-[#85A3B2]/20 bg-[#142030]/85 px-3.5 py-2.5 transition-all hover:border-[#FF5C8D] hover:bg-[#732553]/70"
              >
                <span className="flex items-center gap-2.5 text-sm font-bold text-[#E9D8C8]">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FF5C8D]/25 text-[#FF5C8D]">
                    <Music className="h-4 w-4" />
                  </span>
                  Apple Music
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#85A3B2] group-hover:text-[#E9D8C8]">
                  Play <ChevronRight className="h-3.5 w-3.5" />
                </span>
              </a>

              <a
                href={youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center justify-between rounded-2xl border border-[#85A3B2]/20 bg-[#142030]/85 px-3.5 py-2.5 transition-all hover:border-[#FF5C8D] hover:bg-[#732553]/70"
              >
                <span className="flex items-center gap-2.5 text-sm font-bold text-[#E9D8C8]">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#732553] text-[#E9D8C8]">
                    <Tv className="h-4 w-4" />
                  </span>
                  YouTube
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#85A3B2] group-hover:text-[#E9D8C8]">
                  Watch <ChevronRight className="h-3.5 w-3.5" />
                </span>
              </a>

              <a
                href={tiktokUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center justify-between rounded-2xl border border-[#85A3B2]/20 bg-[#142030]/85 px-3.5 py-2.5 transition-all hover:border-[#FF5C8D] hover:bg-[#732553]/70"
              >
                <span className="flex items-center gap-2.5 text-sm font-bold text-[#E9D8C8]">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#E9D8C8]/20 text-[#E9D8C8]">
                    <Disc3 className="h-4 w-4" />
                  </span>
                  TikTok Sound
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#85A3B2] group-hover:text-[#E9D8C8]">
                  Find <ChevronRight className="h-3.5 w-3.5" />
                </span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM SECTION: Left Audio Features Breakdown | Right Credit Block & Quick Graph Playlist CTA */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: 8 Real Spotify Audio Features Breakdown */}
        <div className="lg:col-span-7 rounded-3xl border border-[#85A3B2]/22 bg-[#1E3442]/82 p-5 sm:p-6 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#85A3B2]/15">
            <div>
              <h2 className="text-lg font-extrabold text-[#E9D8C8]">
                Rincian Fitur Audio Spotify
              </h2>
              <p className="text-xs text-[#85A3B2]">
                Profil akustik numerik yang digunakan untuk sorting &amp; kemiripan Graph playlist.
              </p>
            </div>

            <button
              type="button"
              onClick={() => onBuildPlaylistFromSong(song)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#FF5C8D] px-4 py-2 text-xs font-extrabold text-[#142030] shadow-strawberry-glow transition-transform hover:scale-[1.03]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Buat Auto Graph Playlist
            </button>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {SORT_FEATURES.map((key) => {
              const info = AUDIO_FEATURE_META[key];
              const rawVal = song[key];
              const pct = getNormalizedFeaturePercent(key, rawVal);

              return (
                <div
                  key={key}
                  className="rounded-2xl border border-[#85A3B2]/15 bg-[#142030]/80 p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#E9D8C8]">
                      {info.label}
                    </span>
                    <span className="font-mono font-bold text-[#FF5C8D]">
                      {info.formatValue(rawVal)}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#1E3442]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#732553] via-[#FF5C8D] to-[#E9D8C8]"
                      style={{ width: `${Math.max(4, pct)}%` }}
                    />
                  </div>
                  <p className="text-[11px] leading-snug text-[#85A3B2]">
                    {info.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Credit Block with Quick Copy + Track Details Card */}
        <div className="lg:col-span-5 space-y-5">
          {/* Credit Box (Reference bottom-right match) */}
          <div className="rounded-3xl border border-[#85A3B2]/22 bg-[#1E3442]/82 p-5 sm:p-6 shadow-card space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-[#E9D8C8]">Credit</h2>
              <button
                type="button"
                onClick={handleCopyCredit}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#E9D8C8] px-3.5 py-1.5 text-xs font-extrabold text-[#142030] transition-transform hover:scale-[1.03]"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#732553]" />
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

            <div className="rounded-2xl border border-[#85A3B2]/20 bg-[#142030] p-4 font-mono text-xs leading-relaxed text-[#E9D8C8] space-y-1.5 break-all">
              <p>
                <span className="text-[#85A3B2]">Song:</span> {song.artist} -{" "}
                {song.name}
              </p>
              <p>
                <span className="text-[#85A3B2]">Spotify:</span>{" "}
                <a
                  href={spotifyWebUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#FF5C8D] hover:underline"
                >
                  {spotifyWebUrl}
                </a>
              </p>
              <p className="text-[#85A3B2]">
                Discovered via Melodify Spotify Explorer
              </p>
            </div>
          </div>

          {/* Track Metadata Summary */}
          <div className="rounded-3xl border border-[#85A3B2]/22 bg-[#1E3442]/82 p-5 sm:p-6 shadow-card space-y-3">
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#85A3B2]">
              Info Track Spotify
            </h3>
            <dl className="divide-y divide-[#85A3B2]/15 text-xs">
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#85A3B2]">Spotify Track ID</dt>
                <dd className="font-mono font-bold text-[#E9D8C8]">
                  {song.spotify_id}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#85A3B2]">Kategori Vibe</dt>
                <dd className="font-bold text-[#FF5C8D]">
                  {mood.primaryGenre}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#85A3B2]">Audio Preview</dt>
                <dd className="font-semibold text-[#E9D8C8]">
                  {song.preview ? "Spotify MP3 30s" : "Vibe Synth 30s"}
                </dd>
              </div>
              <div className="flex items-center justify-between pt-2.5">
                <dt className="text-[#85A3B2]">Tautan Resmi</dt>
                <dd>
                  <a
                    href={spotifyWebUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-bold text-[#E9D8C8] hover:text-[#FF5C8D]"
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
