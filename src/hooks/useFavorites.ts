"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { Song } from "@/types/music";

const STORAGE_KEY = "melodify_favorites_v1";

export function useFavorites() {
  const [favorites, setFavorites] = useState<Song[]>([]);
  const [hydrated, setHydrated] = useState(false);

  // Load persisted favorites from localStorage on client mount
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Song[];
        if (Array.isArray(parsed)) {
          setFavorites(parsed);
        }
      }
    } catch {
      // Ignore corrupt storage
    } finally {
      setHydrated(true);
    }
  }, []);

  // Persist changes to localStorage
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(favorites));
    } catch {
      // Ignore storage quota errors
    }
  }, [favorites, hydrated]);

  const favoriteIdSet = useMemo(() => {
    const set = new Set<string>();
    for (let i = 0; i < favorites.length; i++) {
      set.add(favorites[i].spotify_id);
    }
    return set;
  }, [favorites]);

  const isFavorite = useCallback(
    (song: Pick<Song, "spotify_id">): boolean =>
      favoriteIdSet.has(song.spotify_id),
    [favoriteIdSet]
  );

  const toggleFavorite = useCallback((song: Song): boolean => {
    let added = false;
    setFavorites((prev) => {
      const exists = prev.some((item) => item.spotify_id === song.spotify_id);
      if (exists) {
        added = false;
        return prev.filter((item) => item.spotify_id !== song.spotify_id);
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
