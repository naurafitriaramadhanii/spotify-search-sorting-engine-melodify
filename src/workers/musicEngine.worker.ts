import {
  executeSearchWithBaseline,
  generateSmartPlaylistGraph,
  mergeSortSongs,
  MusicBinarySearchIndex,
  MusicTrie,
  quickSortSongs,
} from "@/algorithms";
import { hydrateCompactDataset } from "@/lib/dataset";
import type {
  AudioFeatureKey,
  CompactDatasetPayload,
  DatasetMeta,
  GraphAlgorithmType,
  RecommendedPlaylist,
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
 * Runs all heavy data structures & algorithms off the main UI thread:
 *   - Fetching & hydrating 24,000+ Spotify tracks from /data/tracks.min.json
 *   - Indexing Trie (Prefix Tree) + Merge-Sorted Binary Search Tables
 *   - Running manual Merge Sort & 3-Way Quick Sort over the full dataset
 *   - Automatically generating Spotify-style Recommended Playlists via Weighted
 *     Similarity Graph (Adjacency List + Dijkstra / BFS)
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
      type: "BUILD_CUSTOM_PLAYLIST";
      seedIdx?: number;
      seedSpotifyId?: string;
      playlistId: string;
      title: string;
      badge: string;
      playlistLength: number;
      algorithm: GraphAlgorithmType;
      metric: SimilarityMetricType;
    }
  | {
      id: number;
      type: "SHUFFLE_RECOMMENDATIONS";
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
      recommendedPlaylists: RecommendedPlaylist[];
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
      type: "PLAYLIST_UPDATED";
      playlist: RecommendedPlaylist;
    }
  | {
      id: number;
      type: "RECOMMENDATIONS_SHUFFLED";
      recommendedPlaylists: RecommendedPlaylist[];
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

/**
 * Picks a distinct seed track matching a given audio vibe predicate.
 * Scans manually (no Array.prototype.filter) with an optional random offset
 * for refreshing mixes.
 */
function pickVibeSeed(
  songs: readonly Song[],
  usedIds: Set<number>,
  predicate: (s: Song) => boolean,
  offset = 0
): Song {
  const candidates: Song[] = [];
  for (let i = 0; i < songs.length && candidates.length < 40; i++) {
    const s = songs[i];
    if (usedIds.has(s.idx)) continue;
    if (s.preview && s.img && predicate(s)) {
      candidates.push(s);
    }
  }
  if (candidates.length > 0) {
    const picked = candidates[offset % candidates.length];
    usedIds.add(picked.idx);
    return picked;
  }
  const fallback = songs[offset % songs.length];
  usedIds.add(fallback.idx);
  return fallback;
}

function buildCuratedGraphPlaylists(
  songs: readonly Song[],
  playlistLength = 10,
  seedOffset = 0
): RecommendedPlaylist[] {
  const used = new Set<number>();

  // 1. High Energy Pulse (Dijkstra + Euclidean)
  const energySeed = pickVibeSeed(
    songs,
    used,
    (s) => s.energy >= 0.78 && s.danceability >= 0.62 && s.loudness > -7,
    seedOffset
  );
  const energyGraph = generateSmartPlaylistGraph(songs, energySeed, {
    playlistLength,
    algorithm: "dijkstra",
    metric: "euclidean",
  });

  // 2. Feel-Good Groove (Dijkstra + Euclidean)
  const grooveSeed = pickVibeSeed(
    songs,
    used,
    (s) => s.valence >= 0.72 && s.danceability >= 0.74,
    seedOffset + 3
  );
  const grooveGraph = generateSmartPlaylistGraph(songs, grooveSeed, {
    playlistLength,
    algorithm: "dijkstra",
    metric: "euclidean",
  });

  // 3. Midnight Acoustic & Chill (Dijkstra + Cosine)
  const chillSeed = pickVibeSeed(
    songs,
    used,
    (s) => s.acousticness >= 0.65 && s.energy <= 0.48 && s.valence <= 0.55,
    seedOffset + 5
  );
  const chillGraph = generateSmartPlaylistGraph(songs, chillSeed, {
    playlistLength,
    algorithm: "dijkstra",
    metric: "cosine",
  });

  // 4. Late Night Electronic / Dark Vibe (BFS Wave + Euclidean)
  const lateNightSeed = pickVibeSeed(
    songs,
    used,
    (s) => s.energy >= 0.55 && s.energy <= 0.8 && s.valence <= 0.42 && s.danceability >= 0.58,
    seedOffset + 7
  );
  const lateNightGraph = generateSmartPlaylistGraph(songs, lateNightSeed, {
    playlistLength,
    algorithm: "bfs",
    metric: "euclidean",
  });

  return [
    {
      id: "mix-energy",
      badge: "DAILY MIX 01",
      title: "High Energy Pulse",
      subtitle: `Berawal dari "${energySeed.name}" (${energySeed.artist}) • Transisi beat energik otomatis via Graph Dijkstra.`,
      theme: "strawberry",
      graph: energyGraph,
    },
    {
      id: "mix-groove",
      badge: "DAILY MIX 02",
      title: "Feel-Good Dance Mix",
      subtitle: `Berawal dari "${grooveSeed.name}" (${grooveSeed.artist}) • Mood ceria & danceability seirama.`,
      theme: "eggplant",
      graph: grooveGraph,
    },
    {
      id: "mix-chill",
      badge: "DAILY MIX 03",
      title: "Midnight Acoustic Chill",
      subtitle: `Berawal dari "${chillSeed.name}" (${chillSeed.artist}) • Nuansa akustik lembut via Cosine Graph.`,
      theme: "whale",
      graph: chillGraph,
    },
    {
      id: "mix-moody",
      badge: "DISCOVER RADIO",
      title: "After Hours Mood",
      subtitle: `Berawal dari "${lateNightSeed.name}" (${lateNightSeed.artist}) • Eksplorasi kemiripan audio via Graph BFS.`,
      theme: "siesta",
      graph: lateNightGraph,
    },
  ];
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

      // Initial default sort by danceability descending using manual Merge Sort
      const initialSort = mergeSortSongs(allSongs, "danceability", "desc");
      activeSortedSongs = initialSort.songs;

      // Auto-generate 4 Spotify-style playlists using our Weighted Graph Engine
      const recommendedPlaylists = buildCuratedGraphPlaylists(allSongs, 10, 0);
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
        recommendedPlaylists,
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

    if (msg.type === "BUILD_CUSTOM_PLAYLIST") {
      let seedSong: Song | undefined;
      if (msg.seedIdx !== undefined && allSongs[msg.seedIdx]) {
        seedSong = allSongs[msg.seedIdx];
      } else if (msg.seedSpotifyId) {
        for (let i = 0; i < allSongs.length; i++) {
          if (allSongs[i].spotify_id === msg.seedSpotifyId) {
            seedSong = allSongs[i];
            break;
          }
        }
      }
      const finalSeed = seedSong ?? allSongs[0];
      const graph = generateSmartPlaylistGraph(allSongs, finalSeed, {
        playlistLength: msg.playlistLength,
        algorithm: msg.algorithm,
        metric: msg.metric,
      });

      const playlist: RecommendedPlaylist = {
        id: msg.playlistId,
        badge: msg.badge,
        title: msg.title,
        subtitle: `Disusun otomatis dari "${finalSeed.name}" (${finalSeed.artist}) • ${graph.smoothnessScore}% kemiripan fitur audio.`,
        theme: "strawberry",
        graph,
      };

      const out: WorkerResponse = {
        id: msg.id,
        type: "PLAYLIST_UPDATED",
        playlist,
      };
      self.postMessage(out);
      return;
    }

    if (msg.type === "SHUFFLE_RECOMMENDATIONS") {
      const offset = Math.floor(Math.random() * 25) + 1;
      const recommendedPlaylists = buildCuratedGraphPlaylists(
        allSongs,
        msg.playlistLength,
        offset
      );
      const out: WorkerResponse = {
        id: msg.id,
        type: "RECOMMENDATIONS_SHUFFLED",
        recommendedPlaylists,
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
