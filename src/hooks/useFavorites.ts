"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { Song } from "@/types/music";

const STORAGE_KEY = "melodify_favorites_v1";

function getTrackKey(song: Pick<Song, "spotify_id" | "idx" | "name" | "artist">): string {
  if (song.spotify_id && song.spotify_id.trim().length > 0) {
    return song.spotify_id.trim();
  }
  return `track:${song.idx}:${song.name.toLowerCase()}:${song.artist.toLowerCase()}`;
}

export function useFavorites() {
  const [favorites, setFavorites] = useState<Song[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Song[];
        if (Array.isArray(parsed)) {
          // Ensure legacy saved favorites safely have newly added enriched fields defaulted
          const normalized = parsed.map((item) => ({
            ...item,
            album: item.album ?? "",
            genre: item.genre ?? "",
            genre_detail: item.genre_detail ?? "",
            popularity: item.popularity ?? null,
            duration_ms: item.duration_ms ?? null,
            year: item.year ?? null,
            release_date: item.release_date ?? "",
            releaseDateNum: item.releaseDateNum ?? null,
          }));
          setFavorites(normalized);
        }
      }
    } catch {
      // Ignore corrupt storage
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(favorites));
    } catch {
      // Ignore storage quota errors
    }
  }, [favorites, hydrated]);

  const favoriteKeySet = useMemo(() => {
    const set = new Set<string>();
    for (let i = 0; i < favorites.length; i++) {
      set.add(getTrackKey(favorites[i]));
    }
    return set;
  }, [favorites]);

  const isFavorite = useCallback(
    (song: Pick<Song, "spotify_id" | "idx" | "name" | "artist">): boolean =>
      favoriteKeySet.has(getTrackKey(song)),
    [favoriteKeySet]
  );

  const toggleFavorite = useCallback((song: Song): boolean => {
    const targetKey = getTrackKey(song);
    let added = false;
    setFavorites((prev) => {
      const exists = prev.some((item) => getTrackKey(item) === targetKey);
      if (exists) {
        added = false;
        return prev.filter((item) => getTrackKey(item) !== targetKey);
      }
      added = true;
      return [song, ...prev];
    });
    return added;
  }, []);

  const clearFavorites = useCallback(() => {
    setFavorites([]);
  }, []);

  return {
    favorites,
    favoriteCount: favorites.length,
    isFavorite,
    toggleFavorite,
    clearFavorites,
  };
}
