"use client";

import React from "react";
import { Compass, Heart, Play, Sparkles, Trash2 } from "lucide-react";
import type { Song, SortFieldKey } from "@/types/music";
import { SongCard } from "./SongCard";

interface FavoritesViewProps {
  favorites: Song[];
  activeFeature: SortFieldKey;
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
      {/* Flat Solid Rose (#430102) Hero Banner for Favorites */}
      <div className="rounded-[2rem] bg-[#430102] p-6 sm:p-8 shadow-panel">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-[#220C12] shadow-popup">
              <Heart className="h-9 w-9 fill-[#EBE0C2] text-[#EBE0C2]" />
            </div>
            <div>
              <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#EBE0C2]/70">
                Koleksi Pribadi
              </span>
              <h1 className="mt-1 font-brand text-3xl sm:text-4xl font-extrabold tracking-tight text-[#EBE0C2]">
                Lagu Favorit
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-[#EBE0C2]/75">
                {favorites.length > 0
                  ? `${favorites.length} lagu tersimpan di daftar favoritmu — putar langsung atau buka di Spotify.`
                  : "Belum ada lagu favorit. Klik ikon hati pada kartu lagu di halaman Discover untuk menyimpan."}
              </p>
            </div>
          </div>

          {favorites.length > 0 && (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onPlaySong(favorites[0], favorites)}
                className="inline-flex items-center gap-2 rounded-full bg-[#EBE0C2] px-5 py-2.5 text-xs font-extrabold text-[#000000] transition-transform hover:scale-[1.03]"
              >
                <Play className="h-4 w-4 fill-[#000000]" />
                Putar Semua ({favorites.length})
              </button>

              <button
                type="button"
                onClick={() => onBuildMixFromFavorite(favorites[0])}
                className="inline-flex items-center gap-2 rounded-full bg-[#220C12] px-4 py-2.5 text-xs font-bold text-[#EBE0C2] transition-colors hover:bg-[#000000]"
              >
                <Sparkles className="h-4 w-4" />
                Buat Playlist Serupa
              </button>

              <button
                type="button"
                onClick={onClearFavorites}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#000000]/55 px-3.5 py-2.5 text-xs font-bold text-[#EBE0C2]/75 transition-colors hover:bg-[#000000] hover:text-[#EBE0C2]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Bersihkan
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Empty State or Borderless Pop-Up Favorite Cards Grid */}
      {favorites.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-[2rem] bg-[#220C12] px-6 py-20 text-center shadow-panel">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#430102]">
            <Heart className="h-7 w-7 text-[#EBE0C2]" />
          </div>
          <h2 className="mt-4 text-lg font-extrabold text-[#EBE0C2]">
            Daftar Favorit Masih Kosong
          </h2>
          <p className="mt-1.5 max-w-md text-xs sm:text-sm text-[#EBE0C2]/65">
            Jelajahi ribuan lagu Spotify di halaman Discover, lalu klik tombol{" "}
            <span className="font-bold text-[#EBE0C2]">ikon hati</span> pada kartu
            lagu untuk menyimpannya di sini.
          </p>
          <button
            type="button"
            onClick={onGoDiscover}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#EBE0C2] px-5 py-2.5 text-xs font-extrabold text-[#000000] transition-transform hover:scale-[1.03]"
          >
            <Compass className="h-4 w-4" />
            Jelajahi Discover Music
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {favorites.map((song, i) => (
            <SongCard
              key={song.spotify_id || `fav-${song.idx}-${i}`}
              song={song}
              activeFeature={activeFeature}
              isCurrentTrack={currentSong?.idx === song.idx}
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
