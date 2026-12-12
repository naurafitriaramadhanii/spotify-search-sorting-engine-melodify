import type { SearchResult, Song } from "@/types/music";
import { mergeSortByStringKey } from "./sort";

/**
 * ============================================================================
 * ALGORITMA SEARCHING MANUAL — BINARY SEARCH PREFIX INDEX
 * ============================================================================
 * Pencarian lagu berbasis awalan (prefix search) menggunakan Binary Search
 * pada 4 indeks terurut terpisah (Name, Artist, Genre, Subgenre).
 *
 * Kompleksitas Waktu :
 *   - Build Index : O(N log N) menggunakan Merge Sort manual (mergeSortByStringKey)
 *   - Search      : O(log N + K) per indeks — N = jumlah lagu, K = kandidat cocok
 * Kompleksitas Ruang : O(N)
 */

// Normalisasi teks: lowercase, ganti simbol non-alfanumerik jadi spasi, rapikan spasi
function normalizeQuery(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

interface SearchEntry {
  key: string;
  songIdx: number;
}

export class MusicBinarySearchIndex {
  private songs: readonly Song[];
  private byName: SearchEntry[];
  private byArtist: SearchEntry[];
  private byGenre: SearchEntry[];
  private bySubGenre: SearchEntry[];

  constructor(songs: readonly Song[]) {
    this.songs = songs;

    const nameList: SearchEntry[] = [];
    const artistList: SearchEntry[] = [];
    const genreList: SearchEntry[] = [];
    const subGenreList: SearchEntry[] = [];

    for (let i = 0; i < songs.length; i++) {
      const nameKey = normalizeQuery(songs[i].name);
      if (nameKey) {
        nameList.push({ key: nameKey, songIdx: i });
      }

      const artistKey = normalizeQuery(songs[i].artist);
      if (artistKey) {
        artistList.push({ key: artistKey, songIdx: i });
      }

      const genreKey = normalizeQuery(songs[i].genre);
      if (genreKey) {
        genreList.push({ key: genreKey, songIdx: i });
      }

      const subGenreKey = normalizeQuery(songs[i].genre_detail);
      if (subGenreKey) {
        subGenreList.push({ key: subGenreKey, songIdx: i });
      }
    }

    // Urutkan setiap indeks secara alfabetis menggunakan Merge Sort manual
    this.byName = mergeSortByStringKey(nameList, (item) => item.key);
    this.byArtist = mergeSortByStringKey(artistList, (item) => item.key);
    this.byGenre = mergeSortByStringKey(genreList, (item) => item.key);
    this.bySubGenre = mergeSortByStringKey(subGenreList, (item) => item.key);
  }

  /**
   * Binary Search (Lower Bound) — O(log N)
   * Menemukan posisi awal kandidat pertama dengan `key >= prefix`.
   */
  private findStartIndex(
    list: SearchEntry[],
    prefix: string
  ): { index: number; comparisons: number } {
    let low = 0;
    let high = list.length - 1;
    let firstIndex = list.length;
    let comparisons = 0;

    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      comparisons++;

      if (list[mid].key >= prefix) {
        firstIndex = mid;
        high = mid - 1;
      } else {
        low = mid + 1;
      }
    }

    return { index: firstIndex, comparisons };
  }

  /**
   * Prefix Search menggunakan Binary Search pada indeks Name, Artist, Genre, dan Subgenre.
   * Hasil dari seluruh field digabung dan dideduplikasi per lagu.
   */
  public search(rawQuery: string, limit = 24): SearchResult {
    const start = performance.now();
    const prefix = normalizeQuery(rawQuery);

    if (!prefix) {
      return {
        matches: [],
        totalMatches: 0,
        algorithm: "binary",
        executionTimeMs: 0,
        comparisons: 0,
        query: rawQuery,
      };
    }

    const visited = new Set<number>();
    const matches: Song[] = [];
    let totalMatches = 0;
    let comparisons = 0;

    const indices = [
      this.byName,
      this.byArtist,
      this.byGenre,
      this.bySubGenre,
    ];

    for (let t = 0; t < indices.length; t++) {
      const table = indices[t];
      const found = this.findStartIndex(table, prefix);
      comparisons += found.comparisons;

      let i = found.index;
      while (i < table.length && table[i].key.startsWith(prefix)) {
        comparisons++;
        const songIdx = table[i].songIdx;
        if (!visited.has(songIdx)) {
          visited.add(songIdx);
          totalMatches++;
          if (matches.length < limit) {
            matches.push(this.songs[songIdx]);
          }
        }
        i++;
      }
    }

    return {
      matches,
      totalMatches,
      algorithm: "binary",
      executionTimeMs: performance.now() - start,
      comparisons,
      query: rawQuery,
    };
  }
}
