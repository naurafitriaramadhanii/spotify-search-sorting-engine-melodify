"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  AlbumDetailData,
  AlbumSortKey,
  AlbumSummary,
  DatasetMeta,
  GenreInsights,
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
export const ALBUM_PAGE_SIZE = 24;

export interface MusicEngineState {
  isReady: boolean;
  isSorting: boolean;
  isSearching: boolean;
  isUpdatingPlaylists: boolean;
  isLoadingAlbums: boolean;
  isLoadingAlbumDetail: boolean;
  error: string | null;
  meta: DatasetMeta | null;
  trieNodeCount: number;
  indexBuildMs: number;

  // Grid, Sorting, Genre & Release Year Filter state
  songs: Song[];
  totalItems: number;
  page: number;
  sortFeature: SortFieldKey;
  sortDirection: SortDirection;
  sortAlgorithm: SortAlgorithmType;
  sortMetrics: SortMetrics | null;
  onlyWithPreview: boolean;
  minYear: number | null;
  maxYear: number | null;
  selectedGenre: string | null;
  availableYears: number[];

  // Search state
  searchQuery: string;
  searchAlgorithm: SearchAlgorithmType;
  searchResult: SearchResult | null;

  // Dashboard Insights (Genre Pie Chart + Popularity Charts)
  popularityInsights: PopularityInsights | null;
  genreInsights: GenreInsights | null;

  // Album Collection state
  albums: AlbumSummary[];
  totalAlbums: number;
  albumPage: number;
  albumSortBy: AlbumSortKey;
  albumOnlyMultiTrack: boolean;
  albumSearchQuery: string;
  albumGenre: string | null;
  selectedAlbumDetail: AlbumDetailData | null;

  // Spotify-style Auto Playlists
  recommendedPlaylists: RecommendedPlaylist[];
  activePlaylistId: string;
}

export function useMusicEngine() {
  const workerRef = useRef<Worker | null>(null);
  const reqIdRef = useRef(0);
  const latestSearchReqId = useRef(0);
  const latestAlbumReqId = useRef(0);

  const [state, setState] = useState<MusicEngineState>({
    isReady: false,
    isSorting: false,
    isSearching: false,
    isUpdatingPlaylists: false,
    isLoadingAlbums: false,
    isLoadingAlbumDetail: false,
    error: null,
    meta: null,
    trieNodeCount: 0,
    indexBuildMs: 0,
    songs: [],
    totalItems: 0,
    page: 1,
    sortFeature: "popularity",
    sortDirection: "desc",
    sortAlgorithm: "merge",
    sortMetrics: null,
    onlyWithPreview: false,
    minYear: null,
    maxYear: null,
    selectedGenre: null,
    availableYears: [],
    searchQuery: "",
    searchAlgorithm: "trie",
    searchResult: null,
    popularityInsights: null,
    genreInsights: null,
    albums: [],
    totalAlbums: 0,
    albumPage: 1,
    albumSortBy: "tracks",
    albumOnlyMultiTrack: true,
    albumSearchQuery: "",
    albumGenre: null,
    selectedAlbumDetail: null,
    recommendedPlaylists: [],
    activePlaylistId: "mix-pop-rock",
  });

  const paramsRef = useRef({
    sortFeature: state.sortFeature,
    sortDirection: state.sortDirection,
    sortAlgorithm: state.sortAlgorithm,
    onlyWithPreview: state.onlyWithPreview,
    minYear: state.minYear,
    maxYear: state.maxYear,
    selectedGenre: state.selectedGenre,
    albumSortBy: state.albumSortBy,
    albumOnlyMultiTrack: state.albumOnlyMultiTrack,
    albumSearchQuery: state.albumSearchQuery,
    albumGenre: state.albumGenre,
  });

  useEffect(() => {
    paramsRef.current = {
      sortFeature: state.sortFeature,
      sortDirection: state.sortDirection,
      sortAlgorithm: state.sortAlgorithm,
      onlyWithPreview: state.onlyWithPreview,
      minYear: state.minYear,
      maxYear: state.maxYear,
      selectedGenre: state.selectedGenre,
      albumSortBy: state.albumSortBy,
      albumOnlyMultiTrack: state.albumOnlyMultiTrack,
      albumSearchQuery: state.albumSearchQuery,
      albumGenre: state.albumGenre,
    };
  }, [
    state.sortFeature,
    state.sortDirection,
    state.sortAlgorithm,
    state.onlyWithPreview,
    state.minYear,
    state.maxYear,
    state.selectedGenre,
    state.albumSortBy,
    state.albumOnlyMultiTrack,
    state.albumSearchQuery,
    state.albumGenre,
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
          activePlaylistId: msg.recommendedPlaylists[0]?.id ?? "mix-pop-rock",
          popularityInsights: msg.popularityInsights,
          genreInsights: msg.genreInsights,
          albums: msg.albums,
          totalAlbums: msg.totalAlbums,
          availableYears: msg.availableYears,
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

      if (msg.type === "ALBUMS_RESULT") {
        if (msg.id < latestAlbumReqId.current) return;
        setState((prev) => ({
          ...prev,
          isLoadingAlbums: false,
          albums: msg.albums,
          totalAlbums: msg.totalAlbums,
        }));
        return;
      }

      if (msg.type === "ALBUM_DETAIL_RESULT") {
        setState((prev) => ({
          ...prev,
          isLoadingAlbumDetail: false,
          selectedAlbumDetail: msg.detail,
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
          isLoadingAlbums: false,
          isLoadingAlbumDetail: false,
          error: msg.message,
        }));
      }
    };

    worker.onerror = (err) => {
      setState((prev) => ({
        ...prev,
        error: err.message || "Gagal memuat data musik.",
      }));
    };

    const dataUrl = `${window.location.origin}/data/tracks.genre.json?v=20261211b`;
    const id = ++reqIdRef.current;
    worker.postMessage({
      id,
      type: "INIT",
      dataUrl,
      pageSize: PAGE_SIZE,
      albumPageSize: ALBUM_PAGE_SIZE,
    } satisfies WorkerRequest);

    return () => {
      worker.terminate();
      workerRef.current = null;
    };
  }, []);

  const applySort = useCallback(
    (opts: {
      feature?: SortFieldKey;
      direction?: SortDirection;
      algorithm?: SortAlgorithmType;
      onlyWithPreview?: boolean;
      minYear?: number | null;
      maxYear?: number | null;
      genre?: string | null;
    }) => {
      const nextFeature = opts.feature ?? paramsRef.current.sortFeature;
      const nextDirection = opts.direction ?? paramsRef.current.sortDirection;
      const nextAlgorithm = opts.algorithm ?? paramsRef.current.sortAlgorithm;
      const nextOnlyPreview =
        opts.onlyWithPreview ?? paramsRef.current.onlyWithPreview;
      const nextMinYear =
        opts.minYear !== undefined ? opts.minYear : paramsRef.current.minYear;
      const nextMaxYear =
        opts.maxYear !== undefined ? opts.maxYear : paramsRef.current.maxYear;
      const nextGenre =
        opts.genre !== undefined ? opts.genre : paramsRef.current.selectedGenre;

      const needsResort =
        nextFeature !== paramsRef.current.sortFeature ||
        nextDirection !== paramsRef.current.sortDirection ||
        nextAlgorithm !== paramsRef.current.sortAlgorithm;

      setState((prev) => ({
        ...prev,
        isSorting: needsResort,
        page: 1,
        sortFeature: nextFeature,
        sortDirection: nextDirection,
        sortAlgorithm: nextAlgorithm,
        onlyWithPreview: nextOnlyPreview,
        minYear: nextMinYear,
        maxYear: nextMaxYear,
        selectedGenre: nextGenre,
      }));

      if (needsResort) {
        postToWorker({
          type: "SORT",
          feature: nextFeature,
          direction: nextDirection,
          algorithm: nextAlgorithm,
          page: 1,
          pageSize: PAGE_SIZE,
          onlyWithPreview: nextOnlyPreview,
          minYear: nextMinYear,
          maxYear: nextMaxYear,
          genre: nextGenre,
        });
      } else {
        postToWorker({
          type: "GET_PAGE",
          page: 1,
          pageSize: PAGE_SIZE,
          onlyWithPreview: nextOnlyPreview,
          minYear: nextMinYear,
          maxYear: nextMaxYear,
          genre: nextGenre,
        });
      }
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
        minYear: paramsRef.current.minYear,
        maxYear: paramsRef.current.maxYear,
        genre: paramsRef.current.selectedGenre,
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

  const queryAlbums = useCallback(
    (opts: {
      page?: number;
      sortBy?: AlbumSortKey;
      onlyMultiTrack?: boolean;
      query?: string;
      genre?: string | null;
    }) => {
      const nextSortBy = opts.sortBy ?? paramsRef.current.albumSortBy;
      const nextOnlyMulti =
        opts.onlyMultiTrack ?? paramsRef.current.albumOnlyMultiTrack;
      const nextQuery =
        opts.query !== undefined
          ? opts.query
          : paramsRef.current.albumSearchQuery;
      const nextGenre =
        opts.genre !== undefined ? opts.genre : paramsRef.current.albumGenre;
      const nextPage = Math.max(1, opts.page ?? 1);

      setState((prev) => ({
        ...prev,
        isLoadingAlbums: true,
        albumPage: nextPage,
        albumSortBy: nextSortBy,
        albumOnlyMultiTrack: nextOnlyMulti,
        albumSearchQuery: nextQuery,
        albumGenre: nextGenre,
      }));

      const id = postToWorker({
        type: "GET_ALBUMS",
        page: nextPage,
        pageSize: ALBUM_PAGE_SIZE,
        sortBy: nextSortBy,
        onlyMultiTrack: nextOnlyMulti,
        query: nextQuery,
        genre: nextGenre,
      });
      latestAlbumReqId.current = id;
    },
    [postToWorker]
  );

  const openAlbumById = useCallback(
    (albumId: string) => {
      setState((prev) => ({ ...prev, isLoadingAlbumDetail: true }));
      postToWorker({
        type: "GET_ALBUM_DETAIL",
        albumId,
      });
    },
    [postToWorker]
  );

  const closeAlbumDetail = useCallback(() => {
    setState((prev) => ({ ...prev, selectedAlbumDetail: null }));
  }, []);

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
    queryAlbums,
    openAlbumById,
    closeAlbumDetail,
    selectPlaylist,
    buildPersonalizedPlaylist,
    shuffleRecommendedPlaylists,
  };
}
