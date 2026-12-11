"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  AudioFeatureKey,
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
import type {
  WorkerRequest,
  WorkerResponse,
} from "@/workers/musicEngine.worker";

type WorkerPayload = WorkerRequest extends infer U
  ? U extends WorkerRequest
    ? Omit<U, "id">
    : never
  : never;

export const PAGE_SIZE = 30;

export interface MusicEngineState {
  isReady: boolean;
  isSorting: boolean;
  isSearching: boolean;
  isUpdatingPlaylists: boolean;
  error: string | null;
  meta: DatasetMeta | null;
  trieNodeCount: number;
  indexBuildMs: number;

  // Grid & Sorting state
  songs: Song[];
  totalItems: number;
  page: number;
  sortFeature: AudioFeatureKey;
  sortDirection: SortDirection;
  sortAlgorithm: SortAlgorithmType;
  sortMetrics: SortMetrics | null;
  onlyWithPreview: boolean;

  // Search state
  searchQuery: string;
  searchAlgorithm: SearchAlgorithmType;
  searchResult: SearchResult | null;

  // Spotify-style Auto Graph Playlists
  recommendedPlaylists: RecommendedPlaylist[];
  activePlaylistId: string;
}

export function useMusicEngine() {
  const workerRef = useRef<Worker | null>(null);
  const reqIdRef = useRef(0);
  const latestSearchReqId = useRef(0);

  const [state, setState] = useState<MusicEngineState>({
    isReady: false,
    isSorting: false,
    isSearching: false,
    isUpdatingPlaylists: false,
    error: null,
    meta: null,
    trieNodeCount: 0,
    indexBuildMs: 0,
    songs: [],
    totalItems: 0,
    page: 1,
    sortFeature: "danceability",
    sortDirection: "desc",
    sortAlgorithm: "merge",
    sortMetrics: null,
    onlyWithPreview: false,
    searchQuery: "",
    searchAlgorithm: "trie",
    searchResult: null,
    recommendedPlaylists: [],
    activePlaylistId: "mix-energy",
  });

  const paramsRef = useRef({
    sortFeature: state.sortFeature,
    sortDirection: state.sortDirection,
    sortAlgorithm: state.sortAlgorithm,
    onlyWithPreview: state.onlyWithPreview,
  });

  useEffect(() => {
    paramsRef.current = {
      sortFeature: state.sortFeature,
      sortDirection: state.sortDirection,
      sortAlgorithm: state.sortAlgorithm,
      onlyWithPreview: state.onlyWithPreview,
    };
  }, [
    state.sortFeature,
    state.sortDirection,
    state.sortAlgorithm,
    state.onlyWithPreview,
  ]);

  const postToWorker = useCallback((req: WorkerPayload): number => {
    const worker = workerRef.current;
    if (!worker) return -1;
    const id = ++reqIdRef.current;
    worker.postMessage({ ...req, id } as WorkerRequest);
    return id;
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const worker = new Worker(
      new URL("../workers/musicEngine.worker.ts", import.meta.url),
      { type: "module" }
    );
    workerRef.current = worker;

    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const msg = event.data;

      if (msg.type === "READY") {
        setState((prev) => ({
          ...prev,
          isReady: true,
          error: null,
          meta: msg.meta,
          songs: msg.songs,
          totalItems: msg.totalItems,
          sortMetrics: msg.sortMetrics,
          trieNodeCount: msg.trieNodeCount,
          indexBuildMs: msg.indexBuildMs,
          recommendedPlaylists: msg.recommendedPlaylists,
          activePlaylistId: msg.recommendedPlaylists[0]?.id ?? "mix-energy",
        }));
        return;
      }

      if (msg.type === "SORT_RESULT") {
        setState((prev) => ({
          ...prev,
          isSorting: false,
          songs: msg.songs,
          totalItems: msg.totalItems,
          sortMetrics: msg.metrics,
        }));
        return;
      }

      if (msg.type === "PAGE_RESULT") {
        setState((prev) => ({
          ...prev,
          songs: msg.songs,
          totalItems: msg.totalItems,
        }));
        return;
      }

      if (msg.type === "SEARCH_RESULT") {
        if (msg.id < latestSearchReqId.current) return;
        setState((prev) => ({
          ...prev,
          isSearching: false,
          searchResult: msg.result,
        }));
        return;
      }

      if (msg.type === "PLAYLIST_UPDATED") {
        setState((prev) => {
          const exists = prev.recommendedPlaylists.some(
            (p) => p.id === msg.playlist.id
          );
          const nextList = exists
            ? prev.recommendedPlaylists.map((p) =>
                p.id === msg.playlist.id ? msg.playlist : p
              )
            : [msg.playlist, ...prev.recommendedPlaylists.slice(0, 3)];
          return {
            ...prev,
            isUpdatingPlaylists: false,
            recommendedPlaylists: nextList,
            activePlaylistId: msg.playlist.id,
          };
        });
        return;
      }

      if (msg.type === "RECOMMENDATIONS_SHUFFLED") {
        setState((prev) => ({
          ...prev,
          isUpdatingPlaylists: false,
          recommendedPlaylists: msg.recommendedPlaylists,
          activePlaylistId:
            msg.recommendedPlaylists[0]?.id ?? prev.activePlaylistId,
        }));
        return;
      }

      if (msg.type === "ERROR") {
        setState((prev) => ({
          ...prev,
          isSorting: false,
          isSearching: false,
          isUpdatingPlaylists: false,
          error: msg.message,
        }));
      }
    };

    worker.onerror = (err) => {
      setState((prev) => ({
        ...prev,
        error: err.message || "Web Worker encountered an unexpected error.",
      }));
    };

    const dataUrl = `${window.location.origin}/data/tracks.min.json`;
    const id = ++reqIdRef.current;
    worker.postMessage({
      id,
      type: "INIT",
      dataUrl,
      pageSize: PAGE_SIZE,
    } satisfies WorkerRequest);

    return () => {
      worker.terminate();
      workerRef.current = null;
    };
  }, []);

  const applySort = useCallback(
    (opts: {
      feature?: AudioFeatureKey;
      direction?: SortDirection;
      algorithm?: SortAlgorithmType;
      onlyWithPreview?: boolean;
    }) => {
      const nextFeature = opts.feature ?? paramsRef.current.sortFeature;
      const nextDirection = opts.direction ?? paramsRef.current.sortDirection;
      const nextAlgorithm = opts.algorithm ?? paramsRef.current.sortAlgorithm;
      const nextOnlyPreview =
        opts.onlyWithPreview ?? paramsRef.current.onlyWithPreview;

      setState((prev) => ({
        ...prev,
        isSorting: true,
        page: 1,
        sortFeature: nextFeature,
        sortDirection: nextDirection,
        sortAlgorithm: nextAlgorithm,
        onlyWithPreview: nextOnlyPreview,
      }));

      postToWorker({
        type: "SORT",
        feature: nextFeature,
        direction: nextDirection,
        algorithm: nextAlgorithm,
        page: 1,
        pageSize: PAGE_SIZE,
        onlyWithPreview: nextOnlyPreview,
      });
    },
    [postToWorker]
  );

  const goToPage = useCallback(
    (nextPage: number) => {
      const safePage = Math.max(1, nextPage);
      setState((prev) => ({ ...prev, page: safePage }));
      postToWorker({
        type: "GET_PAGE",
        page: safePage,
        pageSize: PAGE_SIZE,
        onlyWithPreview: paramsRef.current.onlyWithPreview,
      });
    },
    [postToWorker]
  );

  const runSearch = useCallback(
    (query: string, algorithm?: SearchAlgorithmType) => {
      const algo = algorithm ?? state.searchAlgorithm;
      setState((prev) => ({
        ...prev,
        searchQuery: query,
        searchAlgorithm: algo,
        isSearching: query.trim().length > 0,
        searchResult: query.trim().length === 0 ? null : prev.searchResult,
      }));

      if (!query.trim()) {
        latestSearchReqId.current = ++reqIdRef.current;
        return;
      }

      const id = postToWorker({
        type: "SEARCH",
        query,
        algorithm: algo,
        limit: 20,
      });
      latestSearchReqId.current = id;
    },
    [postToWorker, state.searchAlgorithm]
  );

  const selectPlaylist = useCallback((id: string) => {
    setState((prev) => ({ ...prev, activePlaylistId: id }));
  }, []);

  const buildPersonalizedPlaylist = useCallback(
    (
      seedSong: Song,
      opts?: {
        playlistId?: string;
        title?: string;
        badge?: string;
        playlistLength?: number;
        algorithm?: GraphAlgorithmType;
        metric?: SimilarityMetricType;
      }
    ) => {
      setState((prev) => ({ ...prev, isUpdatingPlaylists: true }));
      postToWorker({
        type: "BUILD_CUSTOM_PLAYLIST",
        seedIdx: seedSong.idx,
        seedSpotifyId: seedSong.spotify_id,
        playlistId: opts?.playlistId ?? "mix-favorites-radio",
        title: opts?.title ?? `${seedSong.name} Radio`,
        badge: opts?.badge ?? "FOR YOU RADIO",
        playlistLength: opts?.playlistLength ?? 10,
        algorithm: opts?.algorithm ?? "dijkstra",
        metric: opts?.metric ?? "euclidean",
      });
    },
    [postToWorker]
  );

  const shuffleRecommendedPlaylists = useCallback(
    (playlistLength = 10) => {
      setState((prev) => ({ ...prev, isUpdatingPlaylists: true }));
      postToWorker({
        type: "SHUFFLE_RECOMMENDATIONS",
        playlistLength,
      });
    },
    [postToWorker]
  );

  const activePlaylist =
    state.recommendedPlaylists.find((p) => p.id === state.activePlaylistId) ??
    state.recommendedPlaylists[0] ??
    null;

  return {
    ...state,
    activePlaylist,
    applySort,
    goToPage,
    runSearch,
    selectPlaylist,
    buildPersonalizedPlaylist,
    shuffleRecommendedPlaylists,
  };
}
