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
      className={`grid grid-cols-2 grid-rows-2 overflow-hidden bg-[#000000] shadow-md ${
        size === "hero"
          ? "h-32 w-32 sm:h-40 sm:w-40 rounded-2xl"
          : "aspect-square w-full rounded-2xl"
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
            className="flex h-full w-full items-center justify-center bg-[#220C12]"
          >
            <Music2 className="h-5 w-5 text-[#EBE0C2]/40" />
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
    <section id="recommended-playlists" className="scroll-mt-24 space-y-6">
      {/* Section Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#430102] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#EBE0C2]">
            <Sparkles className="h-3 w-3" />
            Made For You • Graph Engine
          </span>
          <h2 className="mt-2.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#EBE0C2]">
            Rekomendasi Playlist Untukmu
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-[#EBE0C2]/65">
            Playlist otomatis ala Spotify yang dirangkai berdasarkan kemiripan
            fitur audio menggunakan{" "}
            <strong className="text-[#EBE0C2]">Weighted Graph Traversal</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {favorites.length > 0 && (
            <button
              type="button"
              disabled={isUpdating}
              onClick={() => onBuildFromFavorite(favorites[0])}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#EBE0C2] px-4 py-2 text-xs font-extrabold text-[#000000] transition-transform hover:scale-[1.03] disabled:opacity-60"
            >
              <Heart className="h-3.5 w-3.5 fill-[#430102] text-[#430102]" />
              Mix dari Favoritmu
            </button>
          )}

          <button
            type="button"
            disabled={isUpdating}
            onClick={onShuffleMixes}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#220C12] px-4 py-2 text-xs font-bold text-[#EBE0C2] transition-all hover:bg-[#430102] disabled:opacity-60"
          >
            {isUpdating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            Acak Rekomendasi
          </button>
        </div>
      </div>

      {/* 4 Borderless Pop-Up Spotify-Style Daily Mix Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {playlists.map((item) => {
          const isSelected = activePlaylist?.id === item.id;
          const isPlaylistPlaying =
            isPlaying &&
            currentSong !== null &&
            item.graph.playlist.some((s) => s.idx === currentSong.idx);

          return (
            <div
              key={item.id}
              onClick={() => onSelectPlaylist(item.id)}
              className={`group relative cursor-pointer rounded-[24px] p-4 transition-all duration-300 ${
                isSelected
                  ? "bg-[#430102] -translate-y-2 scale-[1.01] shadow-popup-hover ring-1 ring-[#EBE0C2]/55"
                  : "bg-[#220C12] shadow-popup hover:-translate-y-2.5 hover:scale-[1.01] hover:bg-[#430102] hover:shadow-popup-hover hover:ring-1 hover:ring-[#EBE0C2]/50"
              }`}
            >
              {/* 2x2 Spotify-style Mosaic Artwork */}
              <div className="relative">
                <PlaylistMosaicCover songs={item.graph.playlist} size="card" />

                <span className="absolute top-2.5 left-2.5 rounded-full bg-[#000000]/85 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#EBE0C2]">
                  {item.badge}
                </span>

                <span className="absolute top-2.5 right-2.5 rounded-full bg-[#EBE0C2] px-2 py-0.5 font-mono text-[10px] font-extrabold text-[#000000]">
                  {item.graph.smoothnessScore}%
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
                  className={`absolute bottom-3 right-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#EBE0C2] text-[#000000] shadow-lg transition-all duration-200 hover:scale-110 ${
                    isSelected || isPlaylistPlaying
                      ? "opacity-100 translate-y-0"
                      : "opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0"
                  }`}
                >
                  {isPlaylistPlaying ? (
                    <Pause className="h-5 w-5 fill-[#000000]" />
                  ) : (
                    <Play className="h-5 w-5 translate-x-[1px] fill-[#000000]" />
                  )}
                </button>
              </div>

              {/* Card Text */}
              <div className="mt-4">
                <h3 className="truncate text-base font-extrabold text-[#EBE0C2]">
                  {item.title}
                </h3>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#EBE0C2]/65">
                  {item.subtitle}
                </p>
                <div className="mt-3.5 flex items-center justify-between text-[11px] font-mono text-[#EBE0C2]/60">
                  <span>{item.graph.playlist.length} lagu</span>
                  <span className="font-bold text-[#EBE0C2]">
                    {isSelected ? "Sedang dibuka" : "Lihat daftar →"}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Expanded Spotify-style Active Playlist Detail Panel (Flat Damask + Rose) */}
      {activePlaylist && (
        <div className="overflow-hidden rounded-[28px] bg-[#220C12] shadow-panel">
          {/* Flat Solid Rose (#430102) Playlist Hero Banner */}
          <div className="flex flex-col gap-5 bg-[#430102] p-5 sm:flex-row sm:items-end sm:justify-between sm:p-7">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center min-w-0">
              <PlaylistMosaicCover
                songs={activePlaylist.graph.playlist}
                size="hero"
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#EBE0C2] px-2.5 py-0.5 font-mono text-[10px] font-extrabold uppercase tracking-wider text-[#000000]">
                    {activePlaylist.badge}
                  </span>
                  <span className="rounded-full bg-[#220C12] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#EBE0C2]">
                    {activePlaylist.graph.smoothnessScore}% Vibe Smoothness
                  </span>
                  <span className="font-mono text-[10px] text-[#EBE0C2]/70">
                    {activePlaylist.graph.algorithm.toUpperCase()} •{" "}
                    {activePlaylist.graph.executionTimeMs.toFixed(1)} ms
                  </span>
                </div>

                <h3 className="mt-2 truncate text-2xl sm:text-3xl font-extrabold tracking-tight text-[#EBE0C2]">
                  {activePlaylist.title}
                </h3>
                <p className="mt-1 text-xs sm:text-sm text-[#EBE0C2]/75 max-w-2xl">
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
                    className="inline-flex items-center gap-2 rounded-full bg-[#EBE0C2] px-5 py-2.5 text-xs font-extrabold text-[#000000] transition-transform hover:scale-[1.03]"
                  >
                    <Play className="h-4 w-4 fill-[#000000]" />
                    Putar Playlist ({activePlaylist.graph.playlist.length})
                  </button>

                  <a
                    href={getSpotifyTrackUrl(activePlaylist.graph.seedSong)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-[#220C12] px-4 py-2.5 text-xs font-bold text-[#EBE0C2] transition-colors hover:bg-[#000000]"
                  >
                    <SpotifyIcon className="h-4 w-4" />
                    Buka di Spotify Web
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>

                  {activePlaylist.graph.seedSong.spotify_id && (
                    <a
                      href={getSpotifyTrackUri(
                        activePlaylist.graph.seedSong.spotify_id
                      )}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#000000]/65 px-3.5 py-2.5 text-xs font-bold text-[#EBE0C2] transition-colors hover:bg-[#000000]"
                      title="Buka langsung di aplikasi Spotify Desktop/Mobile"
                    >
                      <SpotifyIcon className="h-3.5 w-3.5" />
                      App Spotify
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Clean Borderless Spotify-style Track Rows */}
          <div className="p-3 sm:p-5 space-y-1.5">
            <div className="hidden sm:grid grid-cols-12 items-center px-3 pb-2 text-[11px] font-bold uppercase tracking-wider text-[#EBE0C2]/50">
              <span className="col-span-1">#</span>
              <span className="col-span-5">Judul &amp; Artis</span>
              <span className="col-span-3">Kemiripan Audio</span>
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
                      ? "bg-[#430102]"
                      : "hover:bg-[#000000]/50"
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
                          ? "bg-[#EBE0C2] text-[#000000]"
                          : "bg-[#000000]/60 text-[#EBE0C2]/75 group-hover:bg-[#EBE0C2] group-hover:text-[#000000]"
                      }`}
                    >
                      {isNowPlaying && isPlaying ? (
                        <Pause className="h-3.5 w-3.5 fill-[#000000]" />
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
                      src={song.img || "/images/vinyl-logo.png"}
                      alt={song.name}
                      loading="lazy"
                      className="h-11 w-11 shrink-0 rounded-xl object-cover bg-[#000000]"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#EBE0C2]">
                        {song.name}
                      </p>
                      <p className="truncate text-xs text-[#EBE0C2]/65">
                        {song.artist || "Unknown Artist"}
                        {song.year ? ` • ${song.year}` : ""}
                      </p>
                    </div>
                  </div>

                  {/* Graph Vibe Match Score + Popularity */}
                  <div className="hidden sm:flex col-span-3 items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold ${
                        node.step === 0
                          ? "bg-[#EBE0C2] text-[#000000]"
                          : "bg-[#430102] text-[#EBE0C2]"
                      }`}
                    >
                      {node.step === 0
                        ? "SEED TRACK"
                        : `${node.transitionSimilarity}% Match`}
                    </span>
                    <span className="hidden md:inline font-mono text-[10px] text-[#EBE0C2]/60">
                      {song.popularity !== null ? `Pop ${song.popularity}` : ""}
                      {song.energy !== null
                        ? ` • E ${song.energy.toFixed(2)}`
                        : ""}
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
                      className={`flex h-8 w-8 items-center justify-center rounded-full transition-all ${
                        fav
                          ? "bg-[#EBE0C2] text-[#430102]"
                          : "bg-[#000000]/55 text-[#EBE0C2]/70 hover:bg-[#EBE0C2] hover:text-[#000000]"
                      }`}
                    >
                      <Heart
                        className={`h-3.5 w-3.5 ${
                          fav ? "fill-[#430102]" : ""
                        }`}
                      />
                    </button>

                    <a
                      href={getSpotifyTrackUrl(song)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      title={`Buka "${song.name}" di Spotify`}
                      className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#000000]/65 px-2.5 text-[11px] font-bold text-[#EBE0C2] transition-all hover:bg-[#EBE0C2] hover:text-[#000000]"
                    >
                      <SpotifyIcon className="h-3.5 w-3.5" />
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
