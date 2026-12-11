"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  AudioFeatureKey,
  BenchmarkReport,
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
import type { WorkerRequest, WorkerResponse } from "@/workers/musicEngine.worker";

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
  isBuildingGraph: boolean;
  isBenchmarking: boolean;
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

  // Graph Playlist state
  graphResult: GraphPlaylistResult | null;
  graphAlgorithm: GraphAlgorithmType;
  similarityMetric: SimilarityMetricType;
  playlistLength: number;

  // Benchmark state
  benchmarkReport: BenchmarkReport | null;
}

export function useMusicEngine() {
  const workerRef = useRef<Worker | null>(null);
  const reqIdRef = useRef(0);

  const [state, setState] = useState<MusicEngineState>({
    isReady: false,
    isSorting: false,
    isSearching: false,
    isBuildingGraph: false,
    isBenchmarking: false,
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
    graphResult: null,
    graphAlgorithm: "dijkstra",
    similarityMetric: "euclidean",
    playlistLength: 10,
    benchmarkReport: null,
  });

  // Track latest params in a ref for clean async dispatch without stale closures
  const paramsRef = useRef({
    sortFeature: state.sortFeature,
    sortDirection: state.sortDirection,
    sortAlgorithm: state.sortAlgorithm,
    onlyWithPreview: state.onlyWithPreview,
    graphAlgorithm: state.graphAlgorithm,
    similarityMetric: state.similarityMetric,
    playlistLength: state.playlistLength,
  });

  useEffect(() => {
    paramsRef.current = {
      sortFeature: state.sortFeature,
      sortDirection: state.sortDirection,
      sortAlgorithm: state.sortAlgorithm,
      onlyWithPreview: state.onlyWithPreview,
      graphAlgorithm: state.graphAlgorithm,
      similarityMetric: state.similarityMetric,
      playlistLength: state.playlistLength,
    };
  }, [
    state.sortFeature,
    state.sortDirection,
    state.sortAlgorithm,
    state.onlyWithPreview,
    state.graphAlgorithm,
    state.similarityMetric,
    state.playlistLength,
  ]);

  const latestSearchReqId = useRef(0);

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
          graphResult: msg.defaultGraph,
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
        // Drop stale out-of-order search responses
        if (msg.id < latestSearchReqId.current) return;
        setState((prev) => ({
          ...prev,
          isSearching: false,
          searchResult: msg.result,
        }));
        return;
      }

      if (msg.type === "GRAPH_RESULT") {
        setState((prev) => ({
          ...prev,
          isBuildingGraph: false,
          graphResult: msg.result,
        }));
        return;
      }

      if (msg.type === "BENCHMARK_RESULT") {
        setState((prev) => ({
          ...prev,
          isBenchmarking: false,
          benchmarkReport: msg.report,
        }));
        return;
      }

      if (msg.type === "ERROR") {
        setState((prev) => ({
          ...prev,
          isSorting: false,
          isSearching: false,
          isBuildingGraph: false,
          isBenchmarking: false,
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

  const buildGraphPlaylist = useCallback(
    (
      seedSong: Song,
      opts?: {
        playlistLength?: number;
        algorithm?: GraphAlgorithmType;
        metric?: SimilarityMetricType;
      }
    ) => {
      const nextLength = opts?.playlistLength ?? paramsRef.current.playlistLength;
      const nextAlgo = opts?.algorithm ?? paramsRef.current.graphAlgorithm;
      const nextMetric = opts?.metric ?? paramsRef.current.similarityMetric;

      setState((prev) => ({
        ...prev,
        isBuildingGraph: true,
        playlistLength: nextLength,
        graphAlgorithm: nextAlgo,
        similarityMetric: nextMetric,
      }));

      postToWorker({
        type: "BUILD_GRAPH",
        seedIdx: seedSong.idx,
        playlistLength: nextLength,
        algorithm: nextAlgo,
        metric: nextMetric,
      });
    },
    [postToWorker]
  );

  const runBenchmark = useCallback(
    (opts: {
      searchQuery: string;
      sortFeature: AudioFeatureKey;
      seedSong?: Song;
      playlistLength?: number;
    }) => {
      setState((prev) => ({ ...prev, isBenchmarking: true }));
      postToWorker({
        type: "RUN_BENCHMARK",
        searchQuery: opts.searchQuery,
        sortFeature: opts.sortFeature,
        seedIdx: opts.seedSong?.idx ?? 0,
        playlistLength: opts.playlistLength ?? 10,
      });
    },
    [postToWorker]
  );

  return {
    ...state,
    applySort,
    goToPage,
    runSearch,
    buildGraphPlaylist,
    runBenchmark,
  };
}
