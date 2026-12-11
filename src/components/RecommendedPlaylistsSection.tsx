"use client";

import React from "react";
import {
  ExternalLink,
  Heart,
  Loader2,
  Music2,
  Pause,
  Play,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import {
  getSpotifyTrackUri,
  getSpotifyTrackUrl,
  SpotifyIcon,
} from "@/lib/spotify";
import type { RecommendedPlaylist, Song } from "@/types/music";

interface RecommendedPlaylistsSectionProps {
  playlists: RecommendedPlaylist[];
  activePlaylist: RecommendedPlaylist | null;
  isUpdating: boolean;
  currentSong: Song | null;
  isPlaying: boolean;
  favorites: Song[];
  isFavorite: (song: Song) => boolean;
  onToggleFavorite: (song: Song) => void;
  onSelectPlaylist: (id: string) => void;
  onPlayPlaylist: (song: Song, queue: Song[]) => void;
  onOpenSongDetail: (song: Song) => void;
  onShuffleMixes: () => void;
  onBuildFromFavorite: (seed: Song) => void;
}

const THEME_STYLES: Record<
  RecommendedPlaylist["theme"],
  { border: string; badgeBg: string; gradient: string }
> = {
  strawberry: {
    border: "border-[#FF5C8D]/65",
    badgeBg: "bg-[#FF5C8D] text-[#142030]",
    gradient: "from-[#732553]/90 via-[#1E3442]/90 to-[#142030]",
  },
  eggplant: {
    border: "border-[#732553]",
    badgeBg: "bg-[#732553] text-[#E9D8C8]",
    gradient: "from-[#732553]/80 via-[#142030] to-[#1E3442]",
  },
  whale: {
    border: "border-[#85A3B2]/50",
    badgeBg: "bg-[#1E3442] text-[#E9D8C8] border border-[#85A3B2]/35",
    gradient: "from-[#1E3442] via-[#142030] to-[#732553]/60",
  },
  siesta: {
    border: "border-[#E9D8C8]/50",
    badgeBg: "bg-[#E9D8C8] text-[#142030]",
    gradient: "from-[#732553]/65 via-[#1E3442] to-[#142030]",
  },
};

function PlaylistMosaicCover({
  songs,
  size = "card",
}: {
  songs: Song[];
  size?: "card" | "hero";
}) {
  const covers = songs.slice(0, 4);
  return (
    <div
      className={`grid grid-cols-2 grid-rows-2 overflow-hidden bg-[#142030] ${
        size === "hero"
          ? "h-32 w-32 sm:h-40 sm:w-40 rounded-2xl shadow-eggplant-glow border border-[#E9D8C8]/20"
          : "aspect-square w-full rounded-2xl border border-[#85A3B2]/20"
      }`}
    >
      {[0, 1, 2, 3].map((i) => {
        const track = covers[i] ?? covers[0];
        return track?.img ? (
          <img
            key={i}
            src={track.img}
            alt={track.name}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <div
            key={i}
            className="flex h-full w-full items-center justify-center bg-[#1E3442]"
          >
            <Music2 className="h-5 w-5 text-[#85A3B2]/50" />
          </div>
        );
      })}
    </div>
  );
}

export function RecommendedPlaylistsSection({
  playlists,
  activePlaylist,
  isUpdating,
  currentSong,
  isPlaying,
  favorites,
  isFavorite,
  onToggleFavorite,
  onSelectPlaylist,
  onPlayPlaylist,
  onOpenSongDetail,
  onShuffleMixes,
  onBuildFromFavorite,
}: RecommendedPlaylistsSectionProps) {
  if (playlists.length === 0) {
    return null;
  }

  return (
    <section id="recommended-playlists" className="space-y-5">
      {/* Section Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#732553] border border-[#FF5C8D]/40 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#E9D8C8]">
              <Sparkles className="h-3 w-3 text-[#FF5C8D]" />
              Made For You • Graph Engine
            </span>
          </div>
          <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#E9D8C8]">
            Rekomendasi Playlist Untukmu
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-[#85A3B2]">
            Playlist otomatis ala Spotify yang dirangkai berdasarkan kemiripan fitur
            audio menggunakan <strong className="text-[#E9D8C8]">Weighted Graph Traversal</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {favorites.length > 0 && (
            <button
              type="button"
              disabled={isUpdating}
              onClick={() => onBuildFromFavorite(favorites[0])}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#FF5C8D] px-4 py-2 text-xs font-extrabold text-[#142030] shadow-strawberry-glow transition-transform hover:scale-[1.03] disabled:opacity-60"
            >
              <Heart className="h-3.5 w-3.5 fill-[#142030]" />
              Mix dari Favoritmu
            </button>
          )}

          <button
            type="button"
            disabled={isUpdating}
            onClick={onShuffleMixes}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#85A3B2]/30 bg-[#1E3442] px-4 py-2 text-xs font-bold text-[#E9D8C8] transition-all hover:border-[#FF5C8D] hover:bg-[#732553] disabled:opacity-60"
          >
            {isUpdating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#FF5C8D]" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5 text-[#FF5C8D]" />
            )}
            Acak Rekomendasi
          </button>
        </div>
      </div>

      {/* 4 Spotify-style Daily Mix / Radio Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {playlists.map((item) => {
          const isSelected = activePlaylist?.id === item.id;
          const theme = THEME_STYLES[item.theme];
          const isPlaylistPlaying =
            isPlaying &&
            currentSong !== null &&
            item.graph.playlist.some((s) => s.idx === currentSong.idx);

          return (
            <div
              key={item.id}
              onClick={() => onSelectPlaylist(item.id)}
              className={`group relative cursor-pointer rounded-3xl border p-3.5 transition-all duration-200 bg-gradient-to-b ${theme.gradient} ${
                isSelected
                  ? `${theme.border} ring-2 ring-[#FF5C8D]/65 shadow-strawberry-glow -translate-y-0.5`
                  : "border-[#85A3B2]/20 hover:border-[#FF5C8D]/55 hover:-translate-y-1 shadow-card"
              }`}
            >
              {/* 2x2 Spotify-style Mosaic Artwork */}
              <div className="relative">
                <PlaylistMosaicCover songs={item.graph.playlist} size="card" />

                {/* Top Corner Mix Badge */}
                <span
                  className={`absolute top-2.5 left-2.5 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-extrabold uppercase tracking-wider shadow ${theme.badgeBg}`}
                >
                  {item.badge}
                </span>

                {/* Smoothness Match Pill */}
                <span className="absolute top-2.5 right-2.5 rounded-full bg-[#142030]/85 border border-[#E9D8C8]/20 px-2 py-0.5 font-mono text-[10px] font-bold text-[#E9D8C8] backdrop-blur-md">
                  {item.graph.smoothnessScore}% match
                </span>

                {/* Floating Spotify-style Circular Play Button */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectPlaylist(item.id);
                    onPlayPlaylist(item.graph.playlist[0], item.graph.playlist);
                  }}
                  aria-label={`Play ${item.title}`}
                  className={`absolute bottom-3 right-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#FF5C8D] text-[#142030] shadow-strawberry-glow transition-all duration-200 hover:scale-110 ${
                    isSelected || isPlaylistPlaying
                      ? "opacity-100 translate-y-0"
                      : "opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0"
                  }`}
                >
                  {isPlaylistPlaying ? (
                    <Pause className="h-5 w-5 fill-[#142030]" />
                  ) : (
                    <Play className="h-5 w-5 translate-x-[1px] fill-[#142030]" />
                  )}
                </button>
              </div>

              {/* Card Text */}
              <div className="mt-3.5">
                <h3 className="truncate text-base font-extrabold text-[#E9D8C8] group-hover:text-white">
                  {item.title}
                </h3>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#85A3B2]">
                  {item.subtitle}
                </p>
                <div className="mt-3 flex items-center justify-between border-t border-[#85A3B2]/15 pt-2.5 text-[11px] font-mono text-[#85A3B2]">
                  <span>{item.graph.playlist.length} lagu</span>
                  <span className="text-[#FF5C8D] font-semibold">
                    {isSelected ? "Sedang dibuka" : "Lihat daftar →"}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Expanded Spotify-style Active Playlist Detail Panel */}
      {activePlaylist && (
        <div className="overflow-hidden rounded-3xl border border-[#85A3B2]/25 bg-[#1E3442]/78 shadow-card backdrop-blur-md">
          {/* Playlist Hero Banner in MP088 Mesh Gradient */}
          <div className="relative flex flex-col gap-5 border-b border-[#85A3B2]/20 bg-gradient-to-r from-[#732553]/85 via-[#1E3442] to-[#142030] p-5 sm:flex-row sm:items-end sm:justify-between sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center min-w-0">
              <PlaylistMosaicCover
                songs={activePlaylist.graph.playlist}
                size="hero"
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#FF5C8D] px-2.5 py-0.5 font-mono text-[10px] font-extrabold uppercase tracking-wider text-[#142030]">
                    {activePlaylist.badge}
                  </span>
                  <span className="rounded-full bg-[#142030]/75 border border-[#E9D8C8]/20 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#E9D8C8]">
                    {activePlaylist.graph.smoothnessScore}% Vibe Smoothness
                  </span>
                  <span className="font-mono text-[10px] text-[#85A3B2]">
                    {activePlaylist.graph.algorithm.toUpperCase()} •{" "}
                    {activePlaylist.graph.executionTimeMs.toFixed(1)} ms
                  </span>
                </div>

                <h3 className="mt-2 truncate text-2xl sm:text-3xl font-extrabold tracking-tight text-[#E9D8C8]">
                  {activePlaylist.title}
                </h3>
                <p className="mt-1 text-xs sm:text-sm text-[#E9D8C8]/80 max-w-2xl">
                  {activePlaylist.subtitle}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      onPlayPlaylist(
                        activePlaylist.graph.playlist[0],
                        activePlaylist.graph.playlist
                      )
                    }
                    className="inline-flex items-center gap-2 rounded-full bg-[#FF5C8D] px-5 py-2.5 text-xs font-extrabold text-[#142030] shadow-strawberry-glow transition-transform hover:scale-[1.03]"
                  >
                    <Play className="h-4 w-4 fill-[#142030]" />
                    Putar Playlist ({activePlaylist.graph.playlist.length})
                  </button>

                  <a
                    href={getSpotifyTrackUrl(activePlaylist.graph.seedSong)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-[#E9D8C8] px-4 py-2.5 text-xs font-extrabold text-[#142030] transition-transform hover:scale-[1.03]"
                  >
                    <SpotifyIcon className="h-4 w-4 text-[#142030]" />
                    Buka di Spotify Web
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>

                  {activePlaylist.graph.seedSong.spotify_id && (
                    <a
                      href={getSpotifyTrackUri(
                        activePlaylist.graph.seedSong.spotify_id
                      )}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#E9D8C8]/30 bg-[#142030]/75 px-3.5 py-2.5 text-xs font-bold text-[#E9D8C8] transition-colors hover:border-[#FF5C8D] hover:bg-[#732553]"
                      title="Buka langsung di aplikasi Spotify Desktop/Mobile"
                    >
                      <SpotifyIcon className="h-3.5 w-3.5 text-[#FF5C8D]" />
                      App Spotify
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Spotify-style Playlist Tracklist Rows */}
          <div className="divide-y divide-[#85A3B2]/12 p-2 sm:p-4">
            <div className="hidden sm:grid grid-cols-12 items-center px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-[#85A3B2]">
              <span className="col-span-1">#</span>
              <span className="col-span-5">Judul &amp; Artis</span>
              <span className="col-span-3">Kemiripan Audio (Graph)</span>
              <span className="col-span-3 text-right">Aksi &amp; Spotify</span>
            </div>

            {activePlaylist.graph.nodes.map((node) => {
              const song = node.song;
              const isNowPlaying = currentSong?.idx === song.idx;
              const fav = isFavorite(song);

              return (
                <div
                  key={song.idx}
                  onClick={() => onOpenSongDetail(song)}
                  className={`group grid cursor-pointer grid-cols-12 items-center gap-2 rounded-2xl px-2.5 py-2.5 transition-colors sm:px-3 ${
                    isNowPlaying
                      ? "bg-[#732553]/45"
                      : "hover:bg-[#142030]/60"
                  }`}
                >
                  {/* Step / Play Button */}
                  <div className="col-span-2 sm:col-span-1 flex items-center">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onPlayPlaylist(song, activePlaylist.graph.playlist);
                      }}
                      aria-label={`Play ${song.name}`}
                      className={`flex h-8 w-8 items-center justify-center rounded-full font-mono text-xs font-bold transition-all ${
                        isNowPlaying
                          ? "bg-[#FF5C8D] text-[#142030] shadow-strawberry-glow"
                          : "bg-[#142030] text-[#85A3B2] group-hover:bg-[#FF5C8D] group-hover:text-[#142030]"
                      }`}
                    >
                      {isNowPlaying && isPlaying ? (
                        <Pause className="h-3.5 w-3.5 fill-[#142030]" />
                      ) : (
                        <>
                          <span className="group-hover:hidden">
                            {node.step + 1}
                          </span>
                          <Play className="hidden h-3.5 w-3.5 translate-x-[0.5px] fill-current group-hover:block" />
                        </>
                      )}
                    </button>
                  </div>

                  {/* Cover + Track Title + Artist */}
                  <div className="col-span-7 sm:col-span-5 flex items-center gap-3 min-w-0">
                    <img
                      src={song.img}
                      alt={song.name}
                      loading="lazy"
                      className="h-11 w-11 shrink-0 rounded-xl border border-[#85A3B2]/20 object-cover bg-[#142030]"
                    />
                    <div className="min-w-0">
                      <p
                        className={`truncate text-sm font-bold ${
                          isNowPlaying ? "text-[#FF5C8D]" : "text-[#E9D8C8]"
                        }`}
                      >
                        {song.name}
                      </p>
                      <p className="truncate text-xs text-[#85A3B2]">
                        {song.artist}
                      </p>
                    </div>
                  </div>

                  {/* Graph Vibe Match Score */}
                  <div className="hidden sm:flex col-span-3 items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold ${
                        node.step === 0
                          ? "bg-[#E9D8C8] text-[#142030]"
                          : "bg-[#732553]/70 text-[#E9D8C8] border border-[#FF5C8D]/30"
                      }`}
                    >
                      {node.step === 0
                        ? "SEED TRACK"
                        : `${node.transitionSimilarity}% Match`}
                    </span>
                    <span className="hidden md:inline font-mono text-[10px] text-[#85A3B2]">
                      E {song.energy.toFixed(2)} • D {song.danceability.toFixed(2)}
                    </span>
                  </div>

                  {/* Right Actions: Favorite Heart + Open in Spotify */}
                  <div className="col-span-3 flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleFavorite(song);
                      }}
                      title={fav ? "Hapus dari Favorit" : "Simpan ke Favorit"}
                      aria-label={
                        fav
                          ? `Hapus ${song.name} dari favorit`
                          : `Simpan ${song.name} ke favorit`
                      }
                      className={`flex h-8 w-8 items-center justify-center rounded-full border transition-all ${
                        fav
                          ? "border-[#FF5C8D] bg-[#FF5C8D] text-[#142030]"
                          : "border-[#85A3B2]/25 bg-[#142030]/80 text-[#85A3B2] hover:border-[#FF5C8D] hover:text-[#FF5C8D]"
                      }`}
                    >
                      <Heart
                        className={`h-3.5 w-3.5 ${
                          fav ? "fill-[#142030]" : ""
                        }`}
                      />
                    </button>

                    <a
                      href={getSpotifyTrackUrl(song)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      title={`Buka "${song.name}" di Spotify`}
                      className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#85A3B2]/25 bg-[#142030]/85 px-2.5 text-[11px] font-bold text-[#E9D8C8] transition-all hover:border-[#FF5C8D] hover:bg-[#732553] hover:text-white"
                    >
                      <SpotifyIcon className="h-3.5 w-3.5 text-[#FF5C8D]" />
                      <span className="hidden lg:inline">Spotify</span>
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
