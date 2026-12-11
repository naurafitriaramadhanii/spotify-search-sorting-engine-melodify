import {
  buildAlbumCollection,
  computePopularityInsights,
  executeSearchWithBaseline,
  generateSmartPlaylistGraph,
  mergeSortGeneric,
  mergeSortSongs,
  MusicBinarySearchIndex,
  MusicTrie,
  quickSortSongs,
  sortAlbums,
} from "@/algorithms";
import type { AlbumIndexStore } from "@/algorithms/analytics";
import { hydrateCompactDataset } from "@/lib/dataset";
import type {
  AlbumDetailData,
  AlbumSortKey,
  AlbumSummary,
  CompactDatasetPayload,
  DatasetMeta,
  GraphAlgorithmType,
  PopularityInsights,
  RecommendedPlaylist,
  SearchAlgorithmType,
  SearchResult,
  SimilarityMetricType,
  Song,
  SortAlgorithmType,
  SortDirection,
  SortFieldKey,
  SortMetrics,
} from "@/types/music";

/**
 * Dedicated Client-Side Web Worker for Melodify (65,795 Enriched Tracks)
 * ----------------------------------------------------------------------
 * Executes all heavy operations off the main thread:
 *   - Hydrating all 65,795 tracks from /data/tracks.min.json
 *   - Indexing Trie + Merge-Sorted Binary Search Tables
 *   - Computing Popularity Insights (distribution, tiers, top songs)
 *   - Grouping Albums strictly by (album, artist) + paginated search/sort
 *   - Sorting by Popularity, Release Year (numeric YYYYMMDD), or 8 Audio Features
 *   - Filtering by Release Year range & MP3 preview availability
 *   - Generating Spotify-style Auto Graph Playlists
 */

export type WorkerRequest =
  | { id: number; type: "INIT"; dataUrl: string; pageSize: number; albumPageSize: number }
  | {
      id: number;
      type: "SORT";
      feature: SortFieldKey;
      direction: SortDirection;
      algorithm: SortAlgorithmType;
      page: number;
      pageSize: number;
      onlyWithPreview: boolean;
      minYear: number | null;
      maxYear: number | null;
    }
  | {
      id: number;
      type: "GET_PAGE";
      page: number;
      pageSize: number;
      onlyWithPreview: boolean;
      minYear: number | null;
      maxYear: number | null;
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
      type: "GET_ALBUMS";
      page: number;
      pageSize: number;
      sortBy: AlbumSortKey;
      onlyMultiTrack: boolean;
      query: string;
    }
  | {
      id: number;
      type: "GET_ALBUM_DETAIL";
      albumId: string;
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
      popularityInsights: PopularityInsights;
      albums: AlbumSummary[];
      totalAlbums: number;
      availableYears: number[];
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
      type: "ALBUMS_RESULT";
      albums: AlbumSummary[];
      totalAlbums: number;
    }
  | {
      id: number;
      type: "ALBUM_DETAIL_RESULT";
      detail: AlbumDetailData | null;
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
let albumStore: AlbumIndexStore | null = null;

// Cache sorted album lists by sort key so pagination & filtering remain instant
const sortedAlbumCache = new Map<AlbumSortKey, AlbumSummary[]>();

function getSortedAlbums(sortBy: AlbumSortKey): AlbumSummary[] {
  if (!albumStore) return [];
  let cached = sortedAlbumCache.get(sortBy);
  if (!cached) {
    cached = sortAlbums(albumStore.albums, sortBy);
    sortedAlbumCache.set(sortBy, cached);
  }
  return cached;
}

function queryAlbumsPage(
  page: number,
  pageSize: number,
  sortBy: AlbumSortKey,
  onlyMultiTrack: boolean,
  rawQuery: string
): { albums: AlbumSummary[]; totalAlbums: number } {
  const source = getSortedAlbums(sortBy);
  const q = rawQuery.trim().toLowerCase();
  const start = (page - 1) * pageSize;
  const end = start + pageSize;

  if (!onlyMultiTrack && !q) {
    return {
      albums: source.slice(start, end),
      totalAlbums: source.length,
    };
  }

  const pageItems: AlbumSummary[] = [];
  let matched = 0;

  for (let i = 0; i < source.length; i++) {
    const alb = source[i];
    if (onlyMultiTrack && alb.trackCount < 2) continue;
    if (
      q &&
      !alb.album.toLowerCase().includes(q) &&
      !alb.artist.toLowerCase().includes(q)
    ) {
      continue;
    }
    if (matched >= start && matched < end) {
      pageItems.push(alb);
    }
    matched++;
  }

  return { albums: pageItems, totalAlbums: matched };
}

function sliceFilteredPage(
  source: readonly Song[],
  page: number,
  pageSize: number,
  onlyWithPreview: boolean,
  minYear: number | null,
  maxYear: number | null
): { songs: Song[]; totalItems: number } {
  const hasYearFilter = minYear !== null || maxYear !== null;

  if (!onlyWithPreview && !hasYearFilter) {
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
    const s = source[i];
    if (onlyWithPreview && !s.preview) continue;
    if (hasYearFilter) {
      if (s.year === null) continue;
      if (minYear !== null && s.year < minYear) continue;
      if (maxYear !== null && s.year > maxYear) continue;
    }
    if (matched >= start && matched < end) {
      pageItems.push(s);
    }
    matched++;
  }

  return { songs: pageItems, totalItems: matched };
}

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
    if (
      s.preview &&
      s.img &&
      s.danceability !== null &&
      s.energy !== null &&
      s.valence !== null &&
      s.acousticness !== null &&
      s.loudness !== null &&
      predicate(s)
    ) {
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

  const energySeed = pickVibeSeed(
    songs,
    used,
    (s) =>
      (s.energy ?? 0) >= 0.78 &&
      (s.danceability ?? 0) >= 0.62 &&
      (s.loudness ?? -60) > -7,
    seedOffset
  );
  const energyGraph = generateSmartPlaylistGraph(songs, energySeed, {
    playlistLength,
    algorithm: "dijkstra",
    metric: "euclidean",
  });

  const grooveSeed = pickVibeSeed(
    songs,
    used,
    (s) => (s.valence ?? 0) >= 0.72 && (s.danceability ?? 0) >= 0.74,
    seedOffset + 3
  );
  const grooveGraph = generateSmartPlaylistGraph(songs, grooveSeed, {
    playlistLength,
    algorithm: "dijkstra",
    metric: "euclidean",
  });

  const chillSeed = pickVibeSeed(
    songs,
    used,
    (s) =>
      (s.acousticness ?? 0) >= 0.65 &&
      (s.energy ?? 1) <= 0.48 &&
      (s.valence ?? 1) <= 0.55,
    seedOffset + 5
  );
  const chillGraph = generateSmartPlaylistGraph(songs, chillSeed, {
    playlistLength,
    algorithm: "dijkstra",
    metric: "cosine",
  });

  const lateNightSeed = pickVibeSeed(
    songs,
    used,
    (s) =>
      (s.energy ?? 0) >= 0.55 &&
      (s.energy ?? 1) <= 0.8 &&
      (s.valence ?? 1) <= 0.42 &&
      (s.danceability ?? 0) >= 0.58,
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

      // Build Trie & Merge-Sorted Binary Search Index over all 65,795 rows
      trieIndex = new MusicTrie(allSongs);
      binaryIndex = new MusicBinarySearchIndex(allSongs);

      // Compute exact Popularity Insights across all 65,795 rows
      const popularityInsights = computePopularityInsights(allSongs, 25);

      // Build Album Collection grouped strictly by (album, artist)
      sortedAlbumCache.clear();
      albumStore = buildAlbumCollection(allSongs);
      const initialAlbumsPage = queryAlbumsPage(
        1,
        msg.albumPageSize,
        "tracks",
        true,
        ""
      );

      // Extract unique sorted release years descending for the Year filter dropdown
      const yearSet = new Set<number>();
      for (let i = 0; i < allSongs.length; i++) {
        const y = allSongs[i].year;
        if (y !== null) yearSet.add(y);
      }
      const availableYears = mergeSortGeneric(
        Array.from(yearSet),
        (a, b) => b - a
      );

      // Default sort: Popularity Highest -> Lowest using manual Merge Sort
      const initialSort = mergeSortSongs(allSongs, "popularity", "desc");
      activeSortedSongs = initialSort.songs;

      const recommendedPlaylists = buildCuratedGraphPlaylists(allSongs, 10, 0);
      const pageData = sliceFilteredPage(
        activeSortedSongs,
        1,
        msg.pageSize,
        false,
        null,
        null
      );

      const indexBuildMs = Number((performance.now() - t0).toFixed(1));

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
        popularityInsights,
        albums: initialAlbumsPage.albums,
        totalAlbums: initialAlbumsPage.totalAlbums,
        availableYears,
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
      const pageData = sliceFilteredPage(
        activeSortedSongs,
        msg.page,
        msg.pageSize,
        msg.onlyWithPreview,
        msg.minYear,
        msg.maxYear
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
      const pageData = sliceFilteredPage(
        activeSortedSongs,
        msg.page,
        msg.pageSize,
        msg.onlyWithPreview,
        msg.minYear,
        msg.maxYear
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

    if (msg.type === "GET_ALBUMS") {
      const res = queryAlbumsPage(
        msg.page,
        msg.pageSize,
        msg.sortBy,
        msg.onlyMultiTrack,
        msg.query
      );
      const out: WorkerResponse = {
        id: msg.id,
        type: "ALBUMS_RESULT",
        albums: res.albums,
        totalAlbums: res.totalAlbums,
      };
      self.postMessage(out);
      return;
    }

    if (msg.type === "GET_ALBUM_DETAIL") {
      if (!albumStore) {
        self.postMessage({
          id: msg.id,
          type: "ALBUM_DETAIL_RESULT",
          detail: null,
        } satisfies WorkerResponse);
        return;
      }
      const summary = albumStore.albumById.get(msg.albumId);
      const indices = albumStore.trackIndicesByAlbumId.get(msg.albumId);
      if (!summary || !indices) {
        self.postMessage({
          id: msg.id,
          type: "ALBUM_DETAIL_RESULT",
          detail: null,
        } satisfies WorkerResponse);
        return;
      }

      const rawTracks: Song[] = new Array(indices.length);
      for (let i = 0; i < indices.length; i++) {
        rawTracks[i] = allSongs[indices[i]];
      }
      // Order album tracklist by popularity descending so standout tracks surface clearly
      const tracks = mergeSortGeneric(
        rawTracks,
        (a, b) => (b.popularity ?? -1) - (a.popularity ?? -1)
      );

      const detail: AlbumDetailData = {
        ...summary,
        tracks,
      };
      const out: WorkerResponse = {
        id: msg.id,
        type: "ALBUM_DETAIL_RESULT",
        detail,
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
        subtitle: `Disusun otomatis dari "${finalSeed.name}" (${finalSeed.artist || "Unknown Artist"}) • ${graph.smoothnessScore}% kemiripan fitur audio.`,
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
