import type { AudioFeatureKey, BenchmarkReport, Song } from "@/types/music";
import { generateSmartPlaylistGraph } from "./graph";
import {
  executeSearchWithBaseline,
  linearSearchSongs,
  MusicBinarySearchIndex,
  MusicTrie,
} from "./search";
import { mergeSortByStringKey, mergeSortSongs, quickSortSongs } from "./sort";

export {
  MusicTrie,
  MusicBinarySearchIndex,
  linearSearchSongs,
  executeSearchWithBaseline,
  mergeSortSongs,
  quickSortSongs,
  mergeSortByStringKey,
  generateSmartPlaylistGraph,
};

/**
 * Runs a full live algorithmic benchmark across the entire loaded dataset
 * (Search: Trie vs Binary vs Linear, Sort: Merge vs Quick, Graph: Dijkstra vs BFS).
 */
export function runFullAlgorithmBenchmark(
  songs: readonly Song[],
  trie: MusicTrie,
  binaryIndex: MusicBinarySearchIndex,
  options: {
    searchQuery?: string;
    sortFeature?: AudioFeatureKey;
    seedSong?: Song;
    playlistLength?: number;
  } = {}
): BenchmarkReport {
  const searchQuery = options.searchQuery?.trim() || "love";
  const sortFeature: AudioFeatureKey = options.sortFeature || "danceability";
  const seedSong = options.seedSong || songs[0];
  const playlistLength = options.playlistLength ?? 10;

  // 1. Search Benchmark (averaged over 5 warm iterations for stable sub-ms precision)
  const ITER = 5;
  let trieTotalMs = 0;
  let binTotalMs = 0;
  let linTotalMs = 0;
  let trieLast = trie.search(searchQuery, 24);
  let binLast = binaryIndex.search(searchQuery, 24);
  let linLast = linearSearchSongs(songs, searchQuery, 24);

  for (let i = 0; i < ITER; i++) {
    trieLast = trie.search(searchQuery, 24);
    trieTotalMs += trieLast.executionTimeMs;
    binLast = binaryIndex.search(searchQuery, 24);
    binTotalMs += binLast.executionTimeMs;
    linLast = linearSearchSongs(songs, searchQuery, 24);
    linTotalMs += linLast.executionTimeMs;
  }

  // 2. Sort Benchmark (Merge Sort vs 3-Way Quick Sort over all N tracks)
  const mergeRes = mergeSortSongs(songs, sortFeature, "desc");
  const quickRes = quickSortSongs(songs, sortFeature, "desc");

  // 3. Graph Benchmark (Dijkstra+Greedy vs BFS over the weighted Adjacency List)
  const dijkstraRes = generateSmartPlaylistGraph(songs, seedSong, {
    playlistLength,
    algorithm: "dijkstra",
    metric: "euclidean",
  });
  const bfsRes = generateSmartPlaylistGraph(songs, seedSong, {
    playlistLength,
    algorithm: "bfs",
    metric: "euclidean",
  });

  return {
    datasetSize: songs.length,
    searchQuery,
    search: {
      trieMs: Number((trieTotalMs / ITER).toFixed(3)),
      binaryMs: Number((binTotalMs / ITER).toFixed(3)),
      linearMs: Number((linTotalMs / ITER).toFixed(3)),
      trieMatches: trieLast.totalMatches,
      binaryMatches: binLast.totalMatches,
      linearMatches: linLast.totalMatches,
      trieNodesVisited: trieLast.nodesVisited,
      binaryComparisons: binLast.comparisons,
      linearComparisons: linLast.comparisons,
    },
    sort: {
      feature: sortFeature,
      mergeMs: Number(mergeRes.metrics.executionTimeMs.toFixed(2)),
      mergeComparisons: mergeRes.metrics.comparisons,
      quickMs: Number(quickRes.metrics.executionTimeMs.toFixed(2)),
      quickComparisons: quickRes.metrics.comparisons,
    },
    graph: {
      seedName: `${seedSong.name} — ${seedSong.artist}`,
      dijkstraMs: Number(dijkstraRes.executionTimeMs.toFixed(2)),
      dijkstraSmoothness: dijkstraRes.smoothnessScore,
      bfsMs: Number(bfsRes.executionTimeMs.toFixed(2)),
      bfsSmoothness: bfsRes.smoothnessScore,
      verticesExamined: dijkstraRes.verticesExamined,
      edgesEvaluated: dijkstraRes.edgesEvaluated,
    },
  };
}
