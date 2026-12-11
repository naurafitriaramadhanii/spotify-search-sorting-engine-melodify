import type { SearchAlgorithmType, SearchResult, Song } from "@/types/music";
import { mergeSortByStringKey } from "./sort";

/**
 * ============================================================================
 * MELODIFY SEARCH ENGINE — TRIE (PREFIX TREE) + BINARY SEARCH + LINEAR BASELINE
 * ============================================================================
 *
 * Implements three search strategies explicitly from scratch (zero Array.filter /
 * built-in Array.sort usage in the core algorithms):
 *   1. MusicTrie              — O(P + K) instant prefix & multi-token autocomplete
 *   2. MusicBinarySearchIndex — O(log N + K) lower-bound / upper-bound binary search
 *   3. linearSearchSongs      — O(N * M) full-scan baseline for real-time speedup comparison
 */

function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(input: string): string[] {
  const norm = normalizeText(input);
  if (!norm) return [];
  const tokens: string[] = [];
  let start = 0;
  for (let i = 0; i <= norm.length; i++) {
    if (i === norm.length || norm.charCodeAt(i) === 32) {
      if (i > start) {
        tokens.push(norm.slice(start, i));
      }
      start = i + 1;
    }
  }
  return tokens;
}

/**
 * ----------------------------------------------------------------------------
 * 1. TRIE (PREFIX TREE) NODE & INDEX
 * ----------------------------------------------------------------------------
 * Each node stores child edges keyed by character code (Map<number, TrieNode>)
 * and a compact list of song indices whose indexed token ends at this node.
 *
 * Time Complexity:
 *   - Build (insert all songs) : O(N * L) where N = songs, L = avg indexed characters
 *   - Single-token Prefix Query: O(P + K) where P = query length, K = visited subtree nodes/matches
 *   - Multi-token Prefix Query : O(sum(P_i + K_i)) with O(1) bitmap intersection
 * Space Complexity:
 *   - O(M + T) where M = unique Trie prefix nodes, T = total indexed postings
 */
class TrieNode {
  children: Map<number, TrieNode> = new Map();
  /** Song indices matching exact phrase/token ending at this node */
  songIndices: number[] = [];
}

export class MusicTrie {
  private readonly root: TrieNode = new TrieNode();
  private readonly songs: readonly Song[];
  private readonly visitedStamp: Uint32Array;
  private currentStamp = 1;
  private totalNodes = 1;

  constructor(songs: readonly Song[]) {
    this.songs = songs;
    this.visitedStamp = new Uint32Array(songs.length);
    this.buildIndex();
  }

  public get nodeCount(): number {
    return this.totalNodes;
  }

  private insertTerm(term: string, songIdx: number): void {
    if (!term) return;
    let node = this.root;
    // Cap indexed prefix length to 28 chars to keep Trie memory lean on long titles
    const maxLen = term.length < 28 ? term.length : 28;
    for (let i = 0; i < maxLen; i++) {
      const code = term.charCodeAt(i);
      let next = node.children.get(code);
      if (!next) {
        next = new TrieNode();
        node.children.set(code, next);
        this.totalNodes++;
      }
      node = next;
    }
    const list = node.songIndices;
    if (list.length === 0 || list[list.length - 1] !== songIdx) {
      list.push(songIdx);
    }
  }

  private buildIndex(): void {
    for (let i = 0; i < this.songs.length; i++) {
      const song = this.songs[i];
      const normName = normalizeText(song.name);
      const normArtist = normalizeText(song.artist);

      // Index full normalized strings for exact prefix priority
      this.insertTerm(normName, i);
      this.insertTerm(normArtist, i);

      // Index individual word tokens so queries like "lights" match "Blinding Lights"
      const nameTokens = tokenize(normName);
      for (let t = 0; t < nameTokens.length; t++) {
        if (nameTokens[t].length >= 2) {
          this.insertTerm(nameTokens[t], i);
        }
      }

      const artistTokens = tokenize(normArtist);
      for (let t = 0; t < artistTokens.length; t++) {
        if (artistTokens[t].length >= 2) {
          this.insertTerm(artistTokens[t], i);
        }
      }
    }
  }

  private nextStamp(): number {
    this.currentStamp++;
    if (this.currentStamp >= 0xfffffff0) {
      this.visitedStamp.fill(0);
      this.currentStamp = 1;
    }
    return this.currentStamp;
  }

  /**
   * Traverses down the Trie for `prefix`, then runs iterative DFS over the subtree
   * to collect unique matching song indices.
   */
  private collectPrefixMatches(
    prefix: string,
    maxCollect: number
  ): { indices: number[]; nodesVisited: number } {
    let node: TrieNode | undefined = this.root;
    let nodesVisited = 1;

    for (let i = 0; i < prefix.length; i++) {
      node = node.children.get(prefix.charCodeAt(i));
      nodesVisited++;
      if (!node) {
        return { indices: [], nodesVisited };
      }
    }

    const stamp = this.nextStamp();
    const results: number[] = [];
    const stack: TrieNode[] = [node];

    while (stack.length > 0 && results.length < maxCollect) {
      const curr = stack.pop()!;
      nodesVisited++;

      const postings = curr.songIndices;
      for (let p = 0; p < postings.length; p++) {
        const idx = postings[p];
        if (this.visitedStamp[idx] !== stamp) {
          this.visitedStamp[idx] = stamp;
          results.push(idx);
          if (results.length >= maxCollect) break;
        }
      }

      if (results.length < maxCollect && curr.children.size > 0) {
        curr.children.forEach((child) => {
          stack.push(child);
        });
      }
    }

    return { indices: results, nodesVisited };
  }

  /**
   * Executes instant prefix search with O(P + K) Trie lookup.
   * For multi-word queries, collects candidate sets per token and intersects them.
   */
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
    const normQuery = normalizeText(rawQuery);
    if (!normQuery) {
      return {
        matches: [],
        totalMatches: 0,
        executionTimeMs: performance.now() - start,
        nodesVisited: 0,
      };
    }

    const tokens = tokenize(normQuery);
    let nodesVisited = 0;

    // First try full-phrase prefix match for crispest autocomplete relevance
    const phraseRes = this.collectPrefixMatches(normQuery, limit * 4);
    nodesVisited += phraseRes.nodesVisited;

    let candidateIndices = phraseRes.indices;

    // If multi-word query had fewer phrase matches, intersect per-token Trie postings
    if (tokens.length > 1 && candidateIndices.length < limit) {
      const tokenSets: number[][] = [];
      for (let t = 0; t < tokens.length; t++) {
        const res = this.collectPrefixMatches(tokens[t], 400);
        nodesVisited += res.nodesVisited;
        tokenSets.push(res.indices);
      }

      if (tokenSets.length > 0 && tokenSets[0].length > 0) {
        // Intersect token sets using stamp counter array (O(sum(|S_i|)))
        const baseStamp = this.nextStamp();
        const counts = new Map<number, number>();

        for (let t = 0; t < tokenSets.length; t++) {
          const set = tokenSets[t];
          for (let j = 0; j < set.length; j++) {
            const idx = set[j];
            counts.set(idx, (counts.get(idx) ?? 0) + 1);
          }
        }

        const merged: number[] = [];
        for (let i = 0; i < candidateIndices.length; i++) {
          const idx = candidateIndices[i];
          this.visitedStamp[idx] = baseStamp;
          merged.push(idx);
        }

        counts.forEach((count, idx) => {
          if (count === tokens.length && this.visitedStamp[idx] !== baseStamp) {
            this.visitedStamp[idx] = baseStamp;
            merged.push(idx);
          }
        });

        candidateIndices = merged;
      }
    }

    const totalMatches = candidateIndices.length;
    const outCount = totalMatches < limit ? totalMatches : limit;
    const matches: Song[] = new Array(outCount);
    for (let i = 0; i < outCount; i++) {
      matches[i] = this.songs[candidateIndices[i]];
    }

    return {
      matches,
      totalMatches,
      executionTimeMs: performance.now() - start,
      nodesVisited,
    };
  }
}

/**
 * ----------------------------------------------------------------------------
 * 2. BINARY SEARCH INDEX (Sorted Arrays + Manual Lower-Bound / Upper-Bound)
 * ----------------------------------------------------------------------------
 * Maintains two pre-sorted index tables (by normalized track name and by artist),
 * sorted manually via our Merge Sort (`mergeSortByStringKey`).
 *
 * Time Complexity:
 *   - Build : O(N log N) via manual Merge Sort
 *   - Query : O(log N + K) where N = dataset size, K = range of prefix matches
 * Space Complexity:
 *   - O(N)
 */
interface IndexedKey {
  key: string;
  songIdx: number;
}

export class MusicBinarySearchIndex {
  private readonly songs: readonly Song[];
  private readonly byName: IndexedKey[];
  private readonly byArtist: IndexedKey[];
  private readonly visitedStamp: Uint32Array;
  private stamp = 1;

  constructor(songs: readonly Song[]) {
    this.songs = songs;
    this.visitedStamp = new Uint32Array(songs.length);

    const nameEntries: IndexedKey[] = new Array(songs.length);
    const artistEntries: IndexedKey[] = new Array(songs.length);
    for (let i = 0; i < songs.length; i++) {
      nameEntries[i] = { key: normalizeText(songs[i].name), songIdx: i };
      artistEntries[i] = { key: normalizeText(songs[i].artist), songIdx: i };
    }

    this.byName = mergeSortByStringKey(nameEntries, (e) => e.key);
    this.byArtist = mergeSortByStringKey(artistEntries, (e) => e.key);
  }

  /**
   * Manual Lower-Bound Binary Search: finds the first index `i` such that
   * `entries[i].key >= prefix`.
   * Complexity: O(log N)
   */
  private lowerBound(
    entries: readonly IndexedKey[],
    prefix: string
  ): { index: number; comparisons: number } {
    let low = 0;
    let high = entries.length;
    let comparisons = 0;

    while (low < high) {
      const mid = low + ((high - low) >> 1);
      comparisons++;
      if (entries[mid].key < prefix) {
        low = mid + 1;
      } else {
        high = mid;
      }
    }

    return { index: low, comparisons };
  }

  /**
   * Manual Upper-Bound Binary Search for prefix range:
   * creates sentinel `upperPrefix` by incrementing the last char code,
   * finding the exclusive end index of all keys starting with `prefix`.
   * Complexity: O(log N)
   */
  private upperBoundPrefix(
    entries: readonly IndexedKey[],
    prefix: string
  ): { index: number; comparisons: number } {
    const upperPrefix =
      prefix.slice(0, -1) +
      String.fromCharCode(prefix.charCodeAt(prefix.length - 1) + 1);
    return this.lowerBound(entries, upperPrefix);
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
    const prefix = normalizeText(rawQuery);
    if (!prefix) {
      return {
        matches: [],
        totalMatches: 0,
        executionTimeMs: performance.now() - start,
        comparisons: 0,
      };
    }

    this.stamp++;
    if (this.stamp >= 0xfffffff0) {
      this.visitedStamp.fill(0);
      this.stamp = 1;
    }

    const nameLo = this.lowerBound(this.byName, prefix);
    const nameHi = this.upperBoundPrefix(this.byName, prefix);

    const artistLo = this.lowerBound(this.byArtist, prefix);
    const artistHi = this.upperBoundPrefix(this.byArtist, prefix);

    let comparisons =
      nameLo.comparisons +
      nameHi.comparisons +
      artistLo.comparisons +
      artistHi.comparisons;

    const matches: Song[] = [];
    let totalMatches = 0;

    for (let i = nameLo.index; i < nameHi.index; i++) {
      const idx = this.byName[i].songIdx;
      if (this.visitedStamp[idx] !== this.stamp) {
        this.visitedStamp[idx] = this.stamp;
        totalMatches++;
        if (matches.length < limit) {
          matches.push(this.songs[idx]);
        }
      }
      comparisons++;
    }

    for (let i = artistLo.index; i < artistHi.index; i++) {
      const idx = this.byArtist[i].songIdx;
      if (this.visitedStamp[idx] !== this.stamp) {
        this.visitedStamp[idx] = this.stamp;
        totalMatches++;
        if (matches.length < limit) {
          matches.push(this.songs[idx]);
        }
      }
      comparisons++;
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
 * 3. LINEAR SEARCH BASELINE (Manual O(N) Sequential Scan)
 * ----------------------------------------------------------------------------
 * Used strictly as a performance baseline so the UI can display real millisecond
 * comparisons between Trie / Binary Search and brute-force Linear Search.
 *
 * Time Complexity : O(N * M) where N = total songs, M = avg title/artist length
 * Space Complexity: O(K) where K = limit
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
  const query = normalizeText(rawQuery);
  if (!query) {
    return {
      matches: [],
      totalMatches: 0,
      executionTimeMs: performance.now() - start,
      comparisons: 0,
    };
  }

  const matches: Song[] = [];
  let totalMatches = 0;
  let comparisons = 0;

  for (let i = 0; i < songs.length; i++) {
    const song = songs[i];
    comparisons += 2;
    const nameHit = song.name.toLowerCase().includes(query);
    const artistHit = !nameHit && song.artist.toLowerCase().includes(query);
    if (nameHit || artistHit) {
      totalMatches++;
      if (matches.length < limit) {
        matches.push(song);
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
 * Unified Search Facade that runs the requested algorithm alongside the Linear Search
 * baseline to compute real-time speedup metrics.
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
    const safeAlgoMs = Math.max(binRes.executionTimeMs, 0.005);
    return {
      matches: binRes.matches,
      totalMatches: binRes.totalMatches,
      algorithm: "binary",
      executionTimeMs: binRes.executionTimeMs,
      linearBaselineMs: linearRes.executionTimeMs,
      speedupFactor: Number((linearRes.executionTimeMs / safeAlgoMs).toFixed(1)),
      nodesVisited: binRes.comparisons,
      query,
    };
  }

  const trieRes = trie.search(query, limit);
  const safeAlgoMs = Math.max(trieRes.executionTimeMs, 0.005);
  return {
    matches: trieRes.matches,
    totalMatches: trieRes.totalMatches,
    algorithm: "trie",
    executionTimeMs: trieRes.executionTimeMs,
    linearBaselineMs: linearRes.executionTimeMs,
    speedupFactor: Number((linearRes.executionTimeMs / safeAlgoMs).toFixed(1)),
    nodesVisited: trieRes.nodesVisited,
    query,
  };
}
