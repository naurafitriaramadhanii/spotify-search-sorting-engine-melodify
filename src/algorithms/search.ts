import type { SearchAlgorithmType, SearchResult, Song } from "@/types/music";
import { mergeSortByStringKey } from "./sort";

/**
 * ============================================================================
 * ALGORITMA SEARCHING MANUAL (SIMPLE & BASIC — TANPA Array.prototype.filter)
 * ============================================================================
 * 1. Trie (Prefix Tree) : Pencarian awalan cepat O(P + K)
 * 2. Binary Search      : Pencarian bagi dua pada array terurut O(log N + K)
 * 3. Linear Search      : Pemindaian berurutan O(N) sebagai pembanding
 */

// Ubah teks menjadi huruf kecil dan bersihkan simbol agar pencarian lebih akurat
function cleanText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * ----------------------------------------------------------------------------
 * 1. TRIE (PREFIX TREE) SEDERHANA
 * ----------------------------------------------------------------------------
 * Kompleksitas Waktu :
 *   - Build  : O(N * L) — N = jumlah lagu, L = panjang kata
 *   - Search : O(P + K) — P = panjang query, K = jumlah hasil yang dikumpulkan
 * Kompleksitas Ruang : O(M) — M = total node huruf pada Trie
 */
class TrieNode {
  children: Map<string, TrieNode> = new Map();
  songIndices: number[] = [];
}

export class MusicTrie {
  private root: TrieNode = new TrieNode();
  private songs: readonly Song[];
  private totalNodes = 1;

  constructor(songs: readonly Song[]) {
    this.songs = songs;
    this.buildIndex();
  }

  public get nodeCount(): number {
    return this.totalNodes;
  }

  // Masukkan satu kata/frasa ke dalam Trie
  private insert(word: string, songIdx: number): void {
    if (!word) return;
    let current = this.root;
    const text = word.slice(0, 28); // Batasi panjang agar hemat memori

    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      if (!current.children.has(char)) {
        current.children.set(char, new TrieNode());
        this.totalNodes++;
      }
      current = current.children.get(char)!;
    }

    const list = current.songIndices;
    if (list.length === 0 || list[list.length - 1] !== songIdx) {
      list.push(songIdx);
    }
  }

  // Bangun Trie dari judul lagu, nama artis, genre, dan kata-kata di dalamnya
  private buildIndex(): void {
    for (let i = 0; i < this.songs.length; i++) {
      const name = cleanText(this.songs[i].name);
      const artist = cleanText(this.songs[i].artist);
      const genre = cleanText(this.songs[i].genre);
      const subGenre = cleanText(this.songs[i].genre_detail);

      this.insert(name, i);
      this.insert(artist, i);
      if (genre) this.insert(genre, i);
      if (subGenre) this.insert(subGenre, i);

      const words = `${name} ${artist} ${genre}`.split(" ");
      for (let w = 0; w < words.length; w++) {
        if (words[w].length >= 2) {
          this.insert(words[w], i);
        }
      }
    }
  }

  // Cari semua lagu yang cocok dengan awalan (prefix) query
  public search(
    rawQuery: string,
    limit = 24
  ): {
    matches: Song[];
    totalMatches: number;
    executionTimeMs: number;
    nodesVisited: number;
  } {
    const start = performance.now();
    const query = cleanText(rawQuery);
    if (!query) {
      return { matches: [], totalMatches: 0, executionTimeMs: 0, nodesVisited: 0 };
    }

    // Langkah 1: Telusuri huruf query satu per satu dari root
    let current: TrieNode | undefined = this.root;
    let nodesVisited = 1;

    for (let i = 0; i < query.length; i++) {
      current = current.children.get(query[i]);
      nodesVisited++;
      if (!current) {
        return {
          matches: [],
          totalMatches: 0,
          executionTimeMs: performance.now() - start,
          nodesVisited,
        };
      }
    }

    // Langkah 2: Kumpulkan lagu dari subtree menggunakan DFS sederhana
    const visitedSong = new Set<number>();
    const matches: Song[] = [];
    const stack: TrieNode[] = [current];

    while (stack.length > 0 && matches.length < limit) {
      const node = stack.pop()!;
      nodesVisited++;

      for (let i = 0; i < node.songIndices.length; i++) {
        const idx = node.songIndices[i];
        if (!visitedSong.has(idx)) {
          visitedSong.add(idx);
          matches.push(this.songs[idx]);
          if (matches.length >= limit) break;
        }
      }

      if (matches.length < limit) {
        node.children.forEach((child) => stack.push(child));
      }
    }

    return {
      matches,
      totalMatches: matches.length,
      executionTimeMs: performance.now() - start,
      nodesVisited,
    };
  }
}

/**
 * ----------------------------------------------------------------------------
 * 2. BINARY SEARCH INDEX SEDERHANA
 * ----------------------------------------------------------------------------
 * Kompleksitas Waktu :
 *   - Build  : O(N log N) menggunakan Merge Sort manual
 *   - Search : O(log N + K)
 * Kompleksitas Ruang : O(N)
 */
interface SearchEntry {
  key: string;
  songIdx: number;
}

export class MusicBinarySearchIndex {
  private songs: readonly Song[];
  private byName: SearchEntry[];
  private byArtist: SearchEntry[];

  constructor(songs: readonly Song[]) {
    this.songs = songs;
    const nameList: SearchEntry[] = [];
    const artistList: SearchEntry[] = [];

    for (let i = 0; i < songs.length; i++) {
      nameList.push({ key: cleanText(songs[i].name), songIdx: i });
      artistList.push({ key: cleanText(songs[i].artist), songIdx: i });
    }

    // Urutkan array menggunakan Merge Sort manual
    this.byName = mergeSortByStringKey(nameList, (item) => item.key);
    this.byArtist = mergeSortByStringKey(artistList, (item) => item.key);
  }

  // Binary Search dasar: cari posisi pertama dengan key >= prefix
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

  public search(
    rawQuery: string,
    limit = 24
  ): {
    matches: Song[];
    totalMatches: number;
    executionTimeMs: number;
    comparisons: number;
  } {
    const start = performance.now();
    const prefix = cleanText(rawQuery);
    if (!prefix) {
      return { matches: [], totalMatches: 0, executionTimeMs: 0, comparisons: 0 };
    }

    const visited = new Set<number>();
    const matches: Song[] = [];
    let totalMatches = 0;
    let comparisons = 0;

    // Cari pada daftar judul lagu dan daftar artis
    const tables = [this.byName, this.byArtist];
    for (let t = 0; t < tables.length; t++) {
      const table = tables[t];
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
      executionTimeMs: performance.now() - start,
      comparisons,
    };
  }
}

/**
 * ----------------------------------------------------------------------------
 * 3. LINEAR SEARCH BASELINE (Pemindaian Berurutan O(N))
 * ----------------------------------------------------------------------------
 */
export function linearSearchSongs(
  songs: readonly Song[],
  rawQuery: string,
  limit = 24
): {
  matches: Song[];
  totalMatches: number;
  executionTimeMs: number;
  comparisons: number;
} {
  const start = performance.now();
  const query = cleanText(rawQuery);
  if (!query) {
    return { matches: [], totalMatches: 0, executionTimeMs: 0, comparisons: 0 };
  }

  const matches: Song[] = [];
  let totalMatches = 0;
  let comparisons = 0;

  for (let i = 0; i < songs.length; i++) {
    comparisons += 2;
    const nameMatch = songs[i].name.toLowerCase().includes(query);
    const artistMatch = songs[i].artist.toLowerCase().includes(query);

    if (nameMatch || artistMatch) {
      totalMatches++;
      if (matches.length < limit) {
        matches.push(songs[i]);
      }
    }
  }

  return {
    matches,
    totalMatches,
    executionTimeMs: performance.now() - start,
    comparisons,
  };
}

/**
 * Fungsi utama pencarian yang membandingkan algoritma terpilih dengan Linear Search.
 */
export function executeSearchWithBaseline(
  algorithm: SearchAlgorithmType,
  query: string,
  songs: readonly Song[],
  trie: MusicTrie,
  binaryIndex: MusicBinarySearchIndex,
  limit = 24
): SearchResult {
  const linearRes = linearSearchSongs(songs, query, limit);

  if (algorithm === "linear") {
    return {
      matches: linearRes.matches,
      totalMatches: linearRes.totalMatches,
      algorithm: "linear",
      executionTimeMs: linearRes.executionTimeMs,
      linearBaselineMs: linearRes.executionTimeMs,
      speedupFactor: 1,
      nodesVisited: linearRes.comparisons,
      query,
    };
  }

  if (algorithm === "binary") {
    const binRes = binaryIndex.search(query, limit);
    const safeMs = Math.max(binRes.executionTimeMs, 0.005);
    return {
      matches: binRes.matches,
      totalMatches: binRes.totalMatches,
      algorithm: "binary",
      executionTimeMs: binRes.executionTimeMs,
      linearBaselineMs: linearRes.executionTimeMs,
      speedupFactor: Number((linearRes.executionTimeMs / safeMs).toFixed(1)),
      nodesVisited: binRes.comparisons,
      query,
    };
  }

  const trieRes = trie.search(query, limit);
  const safeMs = Math.max(trieRes.executionTimeMs, 0.005);
  return {
    matches: trieRes.matches,
    totalMatches: trieRes.totalMatches,
    algorithm: "trie",
    executionTimeMs: trieRes.executionTimeMs,
    linearBaselineMs: linearRes.executionTimeMs,
    speedupFactor: Number((linearRes.executionTimeMs / safeMs).toFixed(1)),
    nodesVisited: trieRes.nodesVisited,
    query,
  };
}
