import React from "react";
import type { Song } from "@/types/music";

/**
 * Builds the direct Spotify Web Player URL using the track's `spotify_id`.
 * Falls back to a Spotify search URL if `spotify_id` is absent.
 */
export function getSpotifyTrackUrl(song: Pick<Song, "spotify_id" | "name" | "artist">): string {
  if (song.spotify_id && song.spotify_id.trim().length > 0) {
    return `https://open.spotify.com/track/${encodeURIComponent(song.spotify_id.trim())}`;
  }
  const query = encodeURIComponent(`${song.name} ${song.artist}`);
  return `https://open.spotify.com/search/${query}`;
}

/**
 * Builds the native Spotify Desktop/Mobile deep-link URI (`spotify:track:<id>`).
 */
export function getSpotifyTrackUri(spotifyId: string): string {
  return `spotify:track:${encodeURIComponent(spotifyId.trim())}`;
}

/**
 * Clean Spotify brand mark SVG for track & playlist integration buttons.
 */
export function SpotifyIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2zm4.586 14.424a.623.623 0 0 1-.857.207c-2.348-1.435-5.304-1.76-8.785-.964a.623.623 0 1 1-.277-1.215c3.809-.87 7.076-.496 9.713 1.115a.623.623 0 0 1 .206.857zm1.224-2.722a.78.78 0 0 1-1.072.257c-2.687-1.652-6.785-2.131-9.965-1.166a.78.78 0 0 1-.452-1.493c3.632-1.102 8.147-.568 11.233 1.329a.78.78 0 0 1 .256 1.073zm.105-2.835C14.692 8.95 9.375 8.775 6.297 9.71a.935.935 0 1 1-.543-1.79c3.532-1.072 9.404-.865 13.115 1.338a.936.936 0 0 1-.954 1.609z" />
    </svg>
  );
}
