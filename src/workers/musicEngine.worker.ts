import {
  executeSearchWithBaseline,
  generateSmartPlaylistGraph,
  mergeSortSongs,
  MusicBinarySearchIndex,
  MusicTrie,
  quickSortSongs,
  runFullAlgorithmBenchmark,
} from "@/algorithms";
import { hydrateCompactDataset } from "@/lib/dataset";
import type {
  AudioFeatureKey,
  BenchmarkReport,
  CompactDatasetPayload,
  DatasetMeta,
  GraphAlgorithmType,
  GraphPlaylistResult,
  SearchAlgorithmType,
  SearchResult,
  SimilarityMetricType,
  Song,
  SortAlgorithmType,
  SortDirection,
  SortMetrics,
} from "@/types/music";

/**
 * Dedicated Client-Side Web Worker for Melodify
 * ---------------------------------------------
 * Runs all heavy data operations off the main UI thread:
 *   - Fetching & hydrating 24,000+ Spotify tracks from /data/tracks.min.json
 *   - Indexing Trie (Prefix Tree) + Merge-Sorted Binary Search Tables
 *   - Running manual Merge Sort & 3-Way Quick Sort over the full dataset
 *   - Running Weighted Similarity Graph (Adjacency List) + Dijkstra / BFS
 *   - Executing live head-to-head Algorithm Benchmarks
 */

export type WorkerRequest =
  | { id: number; type: "INIT"; dataUrl: string; pageSize: number }
  | {
      id: number;
      type: "SORT";
      feature: AudioFeatureKey;
      direction: SortDirection;
      algorithm: SortAlgorithmType;
      page: number;
      pageSize: number;
      onlyWithPreview: boolean;
    }
  | {
      id: number;
      type: "GET_PAGE";
      page: number;
      pageSize: number;
      onlyWithPreview: boolean;
    }
  | {
      id: number;
      type: "SEARCH";
      query: string;
      algorithm: SearchAlgorithmType;
      limit: number;
    }
  | {
      id: number;
      type: "BUILD_GRAPH";
      seedIdx: number;
      playlistLength: number;
      algorithm: GraphAlgorithmType;
      metric: SimilarityMetricType;
    }
  | {
      id: number;
      type: "RUN_BENCHMARK";
      searchQuery: string;
      sortFeature: AudioFeatureKey;
      seedIdx: number;
      playlistLength: number;
    };

export type WorkerResponse =
  | {
      id: number;
      type: "READY";
      meta: DatasetMeta;
      songs: Song[];
      totalItems: number;
      sortMetrics: SortMetrics;
      trieNodeCount: number;
      indexBuildMs: number;
      defaultGraph: GraphPlaylistResult;
    }
  | {
      id: number;
      type: "SORT_RESULT";
      songs: Song[];
      totalItems: number;
      metrics: SortMetrics;
    }
  | {
      id: number;
      type: "PAGE_RESULT";
      songs: Song[];
      totalItems: number;
    }
  | {
      id: number;
      type: "SEARCH_RESULT";
      result: SearchResult;
    }
  | {
      id: number;
      type: "GRAPH_RESULT";
      result: GraphPlaylistResult;
    }
  | {
      id: number;
      type: "BENCHMARK_RESULT";
      report: BenchmarkReport;
    }
  | {
      id: number;
      type: "ERROR";
      message: string;
    };

let allSongs: Song[] = [];
let activeSortedSongs: Song[] = [];
let trieIndex: MusicTrie | null = null;
let binaryIndex: MusicBinarySearchIndex | null = null;

function slicePage(
  source: readonly Song[],
  page: number,
  pageSize: number,
  onlyWithPreview: boolean
): { songs: Song[]; totalItems: number } {
  if (!onlyWithPreview) {
    const start = (page - 1) * pageSize;
    return {
      songs: source.slice(start, start + pageSize),
      totalItems: source.length,
    };
  }

  // Manual single-pass filter + slice (no Array.prototype.filter)
  const start = (page - 1) * pageSize;
  const end = start + pageSize;
  const pageItems: Song[] = [];
  let matched = 0;

  for (let i = 0; i < source.length; i++) {
    if (source[i].preview) {
      if (matched >= start && matched < end) {
        pageItems.push(source[i]);
      }
      matched++;
    }
  }

  return { songs: pageItems, totalItems: matched };
}

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const msg = event.data;

  try {
    if (msg.type === "INIT") {
      const t0 = performance.now();
      const response = await fetch(msg.dataUrl);
      if (!response.ok) {
        throw new Error(`Failed to fetch dataset (${response.status})`);
      }
      const payload = (await response.json()) as CompactDatasetPayload;
      const hydrated = hydrateCompactDataset(payload);
      allSongs = hydrated.songs;

      // Build Trie & Merge-Sorted Binary Search Index off main thread
      trieIndex = new MusicTrie(allSongs);
      binaryIndex = new MusicBinarySearchIndex(allSongs);
      const indexBuildMs = Number((performance.now() - t0).toFixed(1));

      // Initial default sort by danceability descending using our manual Merge Sort
      const initialSort = mergeSortSongs(allSongs, "danceability", "desc");
      activeSortedSongs = initialSort.songs;

      // Generate an initial Smart Graph Playlist seeded from the #1 song in Music.csv (playable preview)
      const seedSong = allSongs[0];
      const defaultGraph = generateSmartPlaylistGraph(allSongs, seedSong, {
        playlistLength: 10,
        algorithm: "dijkstra",
        metric: "euclidean",
      });

      const pageData = slicePage(activeSortedSongs, 1, msg.pageSize, false);

      const out: WorkerResponse = {
        id: msg.id,
        type: "READY",
        meta: hydrated.meta,
        songs: pageData.songs,
        totalItems: pageData.totalItems,
        sortMetrics: initialSort.metrics,
        trieNodeCount: trieIndex.nodeCount,
        indexBuildMs,
        defaultGraph,
      };
      self.postMessage(out);
      return;
    }

    if (msg.type === "SORT") {
      const sortRes =
        msg.algorithm === "quick"
          ? quickSortSongs(allSongs, msg.feature, msg.direction)
          : mergeSortSongs(allSongs, msg.feature, msg.direction);

      activeSortedSongs = sortRes.songs;
      const pageData = slicePage(
        activeSortedSongs,
        msg.page,
        msg.pageSize,
        msg.onlyWithPreview
      );

      const out: WorkerResponse = {
        id: msg.id,
        type: "SORT_RESULT",
        songs: pageData.songs,
        totalItems: pageData.totalItems,
        metrics: sortRes.metrics,
      };
      self.postMessage(out);
      return;
    }

    if (msg.type === "GET_PAGE") {
      const pageData = slicePage(
        activeSortedSongs,
        msg.page,
        msg.pageSize,
        msg.onlyWithPreview
      );
      const out: WorkerResponse = {
        id: msg.id,
        type: "PAGE_RESULT",
        songs: pageData.songs,
        totalItems: pageData.totalItems,
      };
      self.postMessage(out);
      return;
    }

    if (msg.type === "SEARCH") {
      if (!trieIndex || !binaryIndex) {
        throw new Error("Search index is still initializing.");
      }
      const result = executeSearchWithBaseline(
        msg.algorithm,
        msg.query,
        allSongs,
        trieIndex,
        binaryIndex,
        msg.limit
      );
      const out: WorkerResponse = {
        id: msg.id,
        type: "SEARCH_RESULT",
        result,
      };
      self.postMessage(out);
      return;
    }

    if (msg.type === "BUILD_GRAPH") {
      const seedSong = allSongs[msg.seedIdx] ?? allSongs[0];
      const result = generateSmartPlaylistGraph(allSongs, seedSong, {
        playlistLength: msg.playlistLength,
        algorithm: msg.algorithm,
        metric: msg.metric,
      });
      const out: WorkerResponse = {
        id: msg.id,
        type: "GRAPH_RESULT",
        result,
      };
      self.postMessage(out);
      return;
    }

    if (msg.type === "RUN_BENCHMARK") {
      if (!trieIndex || !binaryIndex) {
        throw new Error("Benchmark indices are not ready yet.");
      }
      const seedSong = allSongs[msg.seedIdx] ?? allSongs[0];
      const report = runFullAlgorithmBenchmark(allSongs, trieIndex, binaryIndex, {
        searchQuery: msg.searchQuery,
        sortFeature: msg.sortFeature,
        seedSong,
        playlistLength: msg.playlistLength,
      });
      const out: WorkerResponse = {
        id: msg.id,
        type: "BENCHMARK_RESULT",
        report,
      };
      self.postMessage(out);
      return;
    }
  } catch (err) {
    const out: WorkerResponse = {
      id: msg.id,
      type: "ERROR",
      message: err instanceof Error ? err.message : "Unknown worker error",
    };
    self.postMessage(out);
  }
};
