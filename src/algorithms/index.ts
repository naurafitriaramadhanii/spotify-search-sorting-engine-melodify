import type { BenchmarkReport, Song, SortFieldKey } from "@/types/music";
import {
  buildAlbumCollection,
  computeGenreInsights,
  computePopularityInsights,
  sortAlbums,
} from "./analytics";
import { generateSmartPlaylistGraph, MusicSimilarityGraph } from "./graph";
import { MusicBinarySearchIndex } from "./search";
import {
  mergeSortByStringKey,
  mergeSortGeneric,
  mergeSortSongs,
  quickSortSongs,
} from "./sort";

export {
  MusicBinarySearchIndex,
  mergeSortSongs,
  quickSortSongs,
  mergeSortByStringKey,
  mergeSortGeneric,
  MusicSimilarityGraph,
  generateSmartPlaylistGraph,
  computeGenreInsights,
  computePopularityInsights,
  buildAlbumCollection,
  sortAlbums,
};

export function runFullAlgorithmBenchmark(
  songs: readonly Song[],
  binaryIndex: MusicBinarySearchIndex,
  options: {
    searchQuery?: string;
    sortFeature?: SortFieldKey;
    seedSong?: Song;
    playlistLength?: number;
  } = {}
): BenchmarkReport {
  const searchQuery = options.searchQuery?.trim() || "love";
  const sortFeature: SortFieldKey = options.sortFeature || "popularity";
  const seedSong = options.seedSong || songs[0];
  const playlistLength = options.playlistLength ?? 10;

  const ITER = 5;
  let binTotalMs = 0;
  let binLast = binaryIndex.search(searchQuery, 24);

  for (let i = 0; i < ITER; i++) {
    binLast = binaryIndex.search(searchQuery, 24);
    binTotalMs += binLast.executionTimeMs;
  }

  const mergeRes = mergeSortSongs(songs, sortFeature, "desc");
  const quickRes = quickSortSongs(songs, sortFeature, "desc");

  const greedyRes = generateSmartPlaylistGraph(songs, seedSong, {
    playlistLength,
    metric: "euclidean",
  });

  return {
    datasetSize: songs.length,
    searchQuery,
    search: {
      binaryMs: Number((binTotalMs / ITER).toFixed(3)),
      binaryMatches: binLast.totalMatches,
      binaryComparisons: binLast.comparisons,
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
      greedyMs: Number(greedyRes.executionTimeMs.toFixed(2)),
      greedySmoothness: greedyRes.smoothnessScore,
      verticesExamined: greedyRes.verticesExamined,
      edgesEvaluated: greedyRes.edgesEvaluated,
    },
  };
}
