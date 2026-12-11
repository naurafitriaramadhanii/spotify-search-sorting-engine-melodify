export type AudioFeatureKey =
  | "danceability"
  | "energy"
  | "valence"
  | "loudness"
  | "acousticness"
  | "speechiness"
  | "instrumentalness"
  | "liveness";

export type SortFieldKey = "popularity" | "year" | AudioFeatureKey;

export type SortDirection = "asc" | "desc";
export type SortAlgorithmType = "merge" | "quick";
export type SearchAlgorithmType = "trie" | "binary" | "linear";
export type GraphAlgorithmType = "dijkstra" | "bfs";
export type SimilarityMetricType = "euclidean" | "cosine";

export interface Song {
  /** Compact integer index in the loaded dataset (0..N-1) */
  idx: number;
  /** Spotify track ID (22-char base62) */
  spotify_id: string;
  /** Track title */
  name: string;
  /** Primary artist name (empty string if missing in CSV) */
  artist: string;
  /** Album name (empty string if missing in CSV) */
  album: string;
  /** Full Spotify album art URL (https://i.scdn.co/image/...) or empty string */
  img: string;
  /** Full Spotify 30s MP3 preview URL (https://p.scdn.co/mp3-preview/...) or empty string */
  preview: string;
  /** Spotify dataset popularity score (0..100) or null if missing */
  popularity: number | null;
  /** Track duration in milliseconds or null if missing */
  duration_ms: number | null;
  /** Numeric release year (e.g. 2020) or null if missing */
  year: number | null;
  /** Raw ISO release_date string (e.g. "2020-09-04") or empty string */
  release_date: string;
  /** Parsed numeric YYYYMMDD key for accurate chronological sorting (null if missing) */
  releaseDateNum: number | null;
  /** Numeric Spotify audio features (null if missing / sentinel -1.0 in raw CSV) */
  danceability: number | null;
  energy: number | null;
  loudness: number | null;
  speechiness: number | null;
  acousticness: number | null;
  instrumentalness: number | null;
  liveness: number | null;
  valence: number | null;
}

/**
 * Compact tuple representation stored in public/data/tracks.min.json
 * with dictionary-indexed artist & album tables to keep all 65,795 tracks
 * fast and lightweight for Vercel CDN + client-side Web Worker loading.
 *
 * [
 *   spotify_id,
 *   name,
 *   artistIdx,        // index in payload.artists (-1 if missing)
 *   albumIdx,         // index in payload.albums (-1 if missing, -2 if identical to name)
 *   imgHash,          // stripped https://i.scdn.co/image/ prefix ("" if missing)
 *   previewHash,      // stripped preview prefix/suffix ("" if missing)
 *   danceability,     // number | null
 *   energy,           // number | null
 *   loudness,         // number | null
 *   speechiness,      // number | null
 *   acousticness,     // number | null
 *   instrumentalness, // number | null
 *   liveness,         // number | null
 *   valence,          // number | null
 *   popularity,       // number | null
 *   duration_ms,      // number | null
 *   year,             // number | null
 *   release_date      // "YYYY-MM-DD" or ""
 * ]
 */
export type CompactTrackTuple = [
  string,
  string,
  number,
  number,
  string,
  string,
  number | null,
  number | null,
  number | null,
  number | null,
  number | null,
  number | null,
  number | null,
  number | null,
  number | null,
  number | null,
  number | null,
  string
];

export interface DatasetMeta {
  sourceFile: string;
  sourceRows: number;
  exportedCount: number;
  uniqueArtists: number;
  uniqueAlbums: number;
  multiTrackAlbums: number;
  withPreviewCount: number;
  withCoverCount: number;
  withPopularityCount: number;
  minYear: number | null;
  maxYear: number | null;
  imgPrefix: string;
  previewPrefix: string;
  previewSuffix: string;
  features: AudioFeatureKey[];
  generatedAt: string;
}

export interface CompactDatasetPayload {
  meta: DatasetMeta;
  artists: string[];
  albums: string[];
  tracks: CompactTrackTuple[];
}

export interface YearFilterRange {
  minYear: number | null;
  maxYear: number | null;
  label: string;
}

export interface PopularityBucket {
  label: string;
  min: number;
  max: number;
  count: number;
  percentage: number;
}

export interface PopularityInsights {
  totalWithScore: number;
  averagePopularity: number;
  highestPopularity: number;
  lowestPopularity: number;
  medianPopularity: number;
  buckets: PopularityBucket[];
  tierCounts: {
    high: number; // 70 - 100
    medium: number; // 40 - 69
    low: number; // 0 - 39
  };
  topSongs: Song[];
}

export type AlbumSortKey = "tracks" | "popularity" | "newest" | "oldest";

export interface AlbumSummary {
  id: string;
  album: string;
  artist: string;
  img: string;
  trackCount: number;
  year: number | null;
  releaseDate: string;
  avgPopularity: number | null;
  maxPopularity: number | null;
}

export interface AlbumDetailData extends AlbumSummary {
  tracks: Song[];
}

export interface SearchResult {
  matches: Song[];
  totalMatches: number;
  algorithm: SearchAlgorithmType;
  executionTimeMs: number;
  linearBaselineMs: number;
  speedupFactor: number;
  nodesVisited: number;
  query: string;
}

export interface SortMetrics {
  algorithm: SortAlgorithmType;
  feature: SortFieldKey;
  direction: SortDirection;
  itemCount: number;
  comparisons: number;
  swapsOrMerges: number;
  executionTimeMs: number;
}

export interface SortResult {
  songs: Song[];
  metrics: SortMetrics;
}

export interface GraphNodeData {
  song: Song;
  step: number;
  cumulativeDistance: number;
  transitionSimilarity: number;
  x: number;
  y: number;
}

export interface GraphEdgeData {
  fromIdx: number;
  toIdx: number;
  weight: number;
  similarity: number;
  inPlaylistPath: boolean;
}

export interface GraphPlaylistResult {
  seedSong: Song;
  playlist: Song[];
  nodes: GraphNodeData[];
  edges: GraphEdgeData[];
  algorithm: GraphAlgorithmType;
  metric: SimilarityMetricType;
  executionTimeMs: number;
  graphBuildTimeMs: number;
  verticesExamined: number;
  edgesEvaluated: number;
  averageTransitionSimilarity: number;
  smoothnessScore: number;
}

export type PlaylistThemeKey = "strawberry" | "eggplant" | "whale" | "siesta";

export interface RecommendedPlaylist {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  theme: PlaylistThemeKey;
  graph: GraphPlaylistResult;
}

export interface BenchmarkReport {
  datasetSize: number;
  searchQuery: string;
  search: {
    trieMs: number;
    binaryMs: number;
    linearMs: number;
    trieMatches: number;
    binaryMatches: number;
    linearMatches: number;
    trieNodesVisited: number;
    binaryComparisons: number;
    linearComparisons: number;
  };
  sort: {
    feature: SortFieldKey;
    mergeMs: number;
    mergeComparisons: number;
    quickMs: number;
    quickComparisons: number;
  };
  graph: {
    seedName: string;
    dijkstraMs: number;
    dijkstraSmoothness: number;
    bfsMs: number;
    bfsSmoothness: number;
    verticesExamined: number;
    edgesEvaluated: number;
  };
}

export const AUDIO_FEATURE_META: Record<
  AudioFeatureKey,
  {
    label: string;
    shortLabel: string;
    description: string;
    min: number;
    max: number;
    unit: string;
    accentColor: string;
    formatValue: (v: number | null) => string;
  }
> = {
  danceability: {
    label: "Danceability",
    shortLabel: "Dance",
    description: "Seberapa cocok ritme dan beat lagu untuk menari (0.0 – 1.0)",
    min: 0,
    max: 1,
    unit: "",
    accentColor: "#EBE0C2",
    formatValue: (v) => (v === null ? "—" : v.toFixed(2)),
  },
  energy: {
    label: "Energy",
    shortLabel: "Energy",
    description: "Intensitas, kecepatan dinamika, dan aktivitas audio (0.0 – 1.0)",
    min: 0,
    max: 1,
    unit: "",
    accentColor: "#EBE0C2",
    formatValue: (v) => (v === null ? "—" : v.toFixed(2)),
  },
  valence: {
    label: "Valence",
    shortLabel: "Valence",
    description: "Positivitas musikal / mood ceria vs melankolis (0.0 – 1.0)",
    min: 0,
    max: 1,
    unit: "",
    accentColor: "#EBE0C2",
    formatValue: (v) => (v === null ? "—" : v.toFixed(2)),
  },
  loudness: {
    label: "Loudness",
    shortLabel: "Loud",
    description: "Tingkat kenyaringan keseluruhan dalam desibel (-60 dB – 0 dB)",
    min: -60,
    max: 0,
    unit: " dB",
    accentColor: "#430102",
    formatValue: (v) => (v === null ? "—" : `${v.toFixed(1)} dB`),
  },
  acousticness: {
    label: "Acousticness",
    shortLabel: "Acoustic",
    description: "Probabilitas lagu menggunakan instrumen akustik (0.0 – 1.0)",
    min: 0,
    max: 1,
    unit: "",
    accentColor: "#EBE0C2",
    formatValue: (v) => (v === null ? "—" : v.toFixed(2)),
  },
  speechiness: {
    label: "Speechiness",
    shortLabel: "Speech",
    description: "Keberadaan vokal spoken-word / rap pada track (0.0 – 1.0)",
    min: 0,
    max: 1,
    unit: "",
    accentColor: "#EBE0C2",
    formatValue: (v) => (v === null ? "—" : v.toFixed(2)),
  },
  instrumentalness: {
    label: "Instrumentalness",
    shortLabel: "Instrum",
    description: "Prediksi minimnya unsur vokal dalam komposisi (0.0 – 1.0)",
    min: 0,
    max: 1,
    unit: "",
    accentColor: "#EBE0C2",
    formatValue: (v) => (v === null ? "—" : v.toFixed(2)),
  },
  liveness: {
    label: "Liveness",
    shortLabel: "Live",
    description: "Deteksi kehadiran audiens / rekaman konser live (0.0 – 1.0)",
    min: 0,
    max: 1,
    unit: "",
    accentColor: "#EBE0C2",
    formatValue: (v) => (v === null ? "—" : v.toFixed(2)),
  },
};

export const SORT_FIELD_META: Record<
  SortFieldKey,
  {
    label: string;
    shortLabel: string;
    description: string;
    descLabel: string;
    ascLabel: string;
    formatSongValue: (song: Song) => string;
  }
> = {
  popularity: {
    label: "Popularity",
    shortLabel: "Pop",
    description: "Skor popularitas lagu dari dataset Music_enriched.csv (0 – 100)",
    descLabel: "Highest → Lowest",
    ascLabel: "Lowest → Highest",
    formatSongValue: (s) => (s.popularity === null ? "—" : `Pop ${s.popularity}`),
  },
  year: {
    label: "Release Year",
    shortLabel: "Year",
    description: "Urutan kronologis berdasarkan tanggal rilis & tahun rilis lagu",
    descLabel: "Newest → Oldest",
    ascLabel: "Oldest → Newest",
    formatSongValue: (s) => (s.year === null ? "—" : String(s.year)),
  },
  danceability: {
    label: AUDIO_FEATURE_META.danceability.label,
    shortLabel: AUDIO_FEATURE_META.danceability.shortLabel,
    description: AUDIO_FEATURE_META.danceability.description,
    descLabel: "High → Low",
    ascLabel: "Low → High",
    formatSongValue: (s) => AUDIO_FEATURE_META.danceability.formatValue(s.danceability),
  },
  energy: {
    label: AUDIO_FEATURE_META.energy.label,
    shortLabel: AUDIO_FEATURE_META.energy.shortLabel,
    description: AUDIO_FEATURE_META.energy.description,
    descLabel: "High → Low",
    ascLabel: "Low → High",
    formatSongValue: (s) => AUDIO_FEATURE_META.energy.formatValue(s.energy),
  },
  valence: {
    label: AUDIO_FEATURE_META.valence.label,
    shortLabel: AUDIO_FEATURE_META.valence.shortLabel,
    description: AUDIO_FEATURE_META.valence.description,
    descLabel: "High → Low",
    ascLabel: "Low → High",
    formatSongValue: (s) => AUDIO_FEATURE_META.valence.formatValue(s.valence),
  },
  loudness: {
    label: AUDIO_FEATURE_META.loudness.label,
    shortLabel: AUDIO_FEATURE_META.loudness.shortLabel,
    description: AUDIO_FEATURE_META.loudness.description,
    descLabel: "High → Low",
    ascLabel: "Low → High",
    formatSongValue: (s) => AUDIO_FEATURE_META.loudness.formatValue(s.loudness),
  },
  acousticness: {
    label: AUDIO_FEATURE_META.acousticness.label,
    shortLabel: AUDIO_FEATURE_META.acousticness.shortLabel,
    description: AUDIO_FEATURE_META.acousticness.description,
    descLabel: "High → Low",
    ascLabel: "Low → High",
    formatSongValue: (s) => AUDIO_FEATURE_META.acousticness.formatValue(s.acousticness),
  },
  speechiness: {
    label: AUDIO_FEATURE_META.speechiness.label,
    shortLabel: AUDIO_FEATURE_META.speechiness.shortLabel,
    description: AUDIO_FEATURE_META.speechiness.description,
    descLabel: "High → Low",
    ascLabel: "Low → High",
    formatSongValue: (s) => AUDIO_FEATURE_META.speechiness.formatValue(s.speechiness),
  },
  instrumentalness: {
    label: AUDIO_FEATURE_META.instrumentalness.label,
    shortLabel: AUDIO_FEATURE_META.instrumentalness.shortLabel,
    description: AUDIO_FEATURE_META.instrumentalness.description,
    descLabel: "High → Low",
    ascLabel: "Low → High",
    formatSongValue: (s) => AUDIO_FEATURE_META.instrumentalness.formatValue(s.instrumentalness),
  },
  liveness: {
    label: AUDIO_FEATURE_META.liveness.label,
    shortLabel: AUDIO_FEATURE_META.liveness.shortLabel,
    description: AUDIO_FEATURE_META.liveness.description,
    descLabel: "High → Low",
    ascLabel: "Low → High",
    formatSongValue: (s) => AUDIO_FEATURE_META.liveness.formatValue(s.liveness),
  },
};

export const AUDIO_FEATURES: AudioFeatureKey[] = [
  "danceability",
  "energy",
  "valence",
  "loudness",
  "acousticness",
  "speechiness",
  "instrumentalness",
  "liveness",
];

export const SORT_FIELDS: SortFieldKey[] = [
  "popularity",
  "year",
  ...AUDIO_FEATURES,
];
