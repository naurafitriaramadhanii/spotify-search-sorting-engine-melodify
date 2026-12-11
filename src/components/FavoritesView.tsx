"use client";

import React from "react";
import {
  Compass,
  Heart,
  Play,
  Sparkles,
  Trash2,
} from "lucide-react";
import type { AudioFeatureKey, Song } from "@/types/music";
import { SongCard } from "./SongCard";

interface FavoritesViewProps {
  favorites: Song[];
  activeFeature: AudioFeatureKey;
  currentSong: Song | null;
  isPlaying: boolean;
  onPlaySong: (song: Song, queue: Song[]) => void;
  onToggleFavorite: (song: Song) => void;
  onOpenDetail: (song: Song) => void;
  onClearFavorites: () => void;
  onGoDiscover: () => void;
  onBuildMixFromFavorite: (seed: Song) => void;
}

export function FavoritesView({
  favorites,
  activeFeature,
  currentSong,
  isPlaying,
  onPlaySong,
  onToggleFavorite,
  onOpenDetail,
  onClearFavorites,
  onGoDiscover,
  onBuildMixFromFavorite,
}: FavoritesViewProps) {
  return (
    <section className="space-y-6">
      {/* MP088 Editorial Hero Header for Favorites */}
      <div className="relative overflow-hidden rounded-3xl border border-[#FF5C8D]/35 bg-gradient-to-r from-[#732553] via-[#1E3442] to-[#142030] p-6 sm:p-8 shadow-eggplant-glow">
        <div
          className="pointer-events-none absolute -right-16 -top-16 h-60 w-60 rounded-full opacity-45 blur-3xl"
          style={{ background: "#FF5C8D" }}
        />

        <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-gradient-to-br from-[#FF5C8D] via-[#732553] to-[#142030] border border-[#E9D8C8]/25 shadow-strawberry-glow">
              <Heart className="h-9 w-9 fill-[#E9D8C8] text-[#E9D8C8]" />
            </div>
            <div>
              <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#FF5C8D]">
                Koleksi Pribadi
              </span>
              <h1 className="mt-1 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#E9D8C8]">
                Lagu Favorit
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-[#E9D8C8]/80">
                {favorites.length > 0
                  ? `${favorites.length} lagu tersimpan di browser Anda — putar langsung atau buka di Spotify.`
                  : "Belum ada lagu favorit. Klik ikon hati pada kartu lagu di halaman Discover untuk menyimpan."}
              </p>
            </div>
          </div>

          {favorites.length > 0 && (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onPlaySong(favorites[0], favorites)}
                className="inline-flex items-center gap-2 rounded-full bg-[#FF5C8D] px-5 py-2.5 text-xs font-extrabold text-[#142030] shadow-strawberry-glow transition-transform hover:scale-[1.03]"
              >
                <Play className="h-4 w-4 fill-[#142030]" />
                Putar Semua ({favorites.length})
              </button>

              <button
                type="button"
                onClick={() => onBuildMixFromFavorite(favorites[0])}
                className="inline-flex items-center gap-2 rounded-full bg-[#E9D8C8] px-4 py-2.5 text-xs font-extrabold text-[#142030] transition-transform hover:scale-[1.03]"
              >
                <Sparkles className="h-4 w-4 text-[#732553]" />
                Buat Rekomendasi Graph
              </button>

              <button
                type="button"
                onClick={onClearFavorites}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#85A3B2]/35 bg-[#142030]/75 px-3.5 py-2.5 text-xs font-bold text-[#85A3B2] transition-colors hover:border-[#FF5C8D] hover:text-[#FF5C8D]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Bersihkan
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Empty State or Favorite Cards Grid */}
      {favorites.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-[#85A3B2]/20 bg-[#1E3442]/60 px-6 py-20 text-center shadow-card">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#732553]/60 border border-[#FF5C8D]/35">
            <Heart className="h-7 w-7 text-[#FF5C8D]" />
          </div>
          <h2 className="mt-4 text-lg font-extrabold text-[#E9D8C8]">
            Daftar Favorit Masih Kosong
          </h2>
          <p className="mt-1.5 max-w-md text-xs sm:text-sm text-[#85A3B2]">
            Jelajahi ribuan lagu Spotify di halaman Discover, lalu klik tombol{" "}
            <span className="font-bold text-[#FF5C8D]">ikon hati</span> pada kartu
            lagu untuk menyimpannya di sini.
          </p>
          <button
            type="button"
            onClick={onGoDiscover}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#FF5C8D] px-5 py-2.5 text-xs font-extrabold text-[#142030] shadow-strawberry-glow transition-transform hover:scale-[1.03]"
          >
            <Compass className="h-4 w-4" />
            Jelajahi Discover Music
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {favorites.map((song) => (
            <SongCard
              key={song.spotify_id}
              song={song}
              activeFeature={activeFeature}
              isCurrentTrack={currentSong?.spotify_id === song.spotify_id}
              isPlaying={isPlaying}
              isFavorite={true}
              onPlay={(clicked) => onPlaySong(clicked, favorites)}
              onToggleFavorite={onToggleFavorite}
              onOpenDetail={onOpenDetail}
            />
          ))}
        </div>
      )}
    </section>
  );
}
