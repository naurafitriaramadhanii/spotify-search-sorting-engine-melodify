export type AudioFeatureKey =
  | "danceability"
  | "energy"
  | "valence"
  | "loudness"
  | "acousticness"
  | "speechiness"
  | "instrumentalness"
  | "liveness";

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
  /** Primary artist name */
  artist: string;
  /** Full Spotify album art URL (https://i.scdn.co/image/...) */
  img: string;
  /** Full Spotify 30s MP3 preview URL (https://p.scdn.co/mp3-preview/...) or empty string */
  preview: string;
  /** Numeric Spotify audio features */
  danceability: number;
  energy: number;
  loudness: number;
  speechiness: number;
  acousticness: number;
  instrumentalness: number;
  liveness: number;
  valence: number;
}

/**
 * Compact tuple representation stored in public/data/tracks.min.json
 * to minimize bundle & network payload for Vercel deployment.
 * [spotify_id, name, artist, imgHash, previewHash, danceability, energy, loudness, speechiness, acousticness, instrumentalness, liveness, valence]
 */
export type CompactTrackTuple = [
  string,
  string,
  string,
  string,
  string,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number
];

export interface DatasetMeta {
  sourceFile: string;
  sourceRows: number;
  validRows: number;
  exportedCount: number;
  withPreviewCount: number;
  withCoverCount: number;
  imgPrefix: string;
  previewPrefix: string;
  previewSuffix: string;
  features: AudioFeatureKey[];
  generatedAt: string;
}

export interface CompactDatasetPayload {
  meta: DatasetMeta;
  tracks: CompactTrackTuple[];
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
  feature: AudioFeatureKey;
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
  /** Cumulative distance from seed song */
  cumulativeDistance: number;
  /** Similarity score (0..100%) to the previous node in the playlist */
  transitionSimilarity: number;
  /** 2D layout position normalized [0..1] for interactive SVG visualization */
  x: number;
  y: number;
}

export interface GraphEdgeData {
  fromIdx: number;
  toIdx: number;
  /** Edge weight: Euclidean distance or Cosine distance (lower = more similar) */
  weight: number;
  /** Human-readable similarity percentage (0..100) */
  similarity: number;
  /** Whether this edge is part of the selected Smart Playlist path */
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
    feature: AudioFeatureKey;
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
    formatValue: (v: number) => string;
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
    formatValue: (v) => v.toFixed(2),
  },
  energy: {
    label: "Energy",
    shortLabel: "Energy",
    description: "Intensitas, kecepatan dinamika, dan aktivitas audio (0.0 – 1.0)",
    min: 0,
    max: 1,
    unit: "",
    accentColor: "#EBE0C2",
    formatValue: (v) => v.toFixed(2),
  },
  valence: {
    label: "Valence",
    shortLabel: "Valence",
    description: "Positivitas musikal / mood ceria vs melankolis (0.0 – 1.0)",
    min: 0,
    max: 1,
    unit: "",
    accentColor: "#EBE0C2",
    formatValue: (v) => v.toFixed(2),
  },
  loudness: {
    label: "Loudness",
    shortLabel: "Loud",
    description: "Tingkat kenyaringan keseluruhan dalam desibel (-60 dB – 0 dB)",
    min: -60,
    max: 0,
    unit: " dB",
    accentColor: "#430102",
    formatValue: (v) => `${v.toFixed(1)} dB`,
  },
  acousticness: {
    label: "Acousticness",
    shortLabel: "Acoustic",
    description: "Probabilitas lagu menggunakan instrumen akustik (0.0 – 1.0)",
    min: 0,
    max: 1,
    unit: "",
    accentColor: "#EBE0C2",
    formatValue: (v) => v.toFixed(2),
  },
  speechiness: {
    label: "Speechiness",
    shortLabel: "Speech",
    description: "Keberadaan vokal spoken-word / rap pada track (0.0 – 1.0)",
    min: 0,
    max: 1,
    unit: "",
    accentColor: "#EBE0C2",
    formatValue: (v) => v.toFixed(2),
  },
  instrumentalness: {
    label: "Instrumentalness",
    shortLabel: "Instrum",
    description: "Prediksi minimnya unsur vokal dalam komposisi (0.0 – 1.0)",
    min: 0,
    max: 1,
    unit: "",
    accentColor: "#EBE0C2",
    formatValue: (v) => v.toFixed(2),
  },
  liveness: {
    label: "Liveness",
    shortLabel: "Live",
    description: "Deteksi kehadiran audiens / rekaman konser live (0.0 – 1.0)",
    min: 0,
    max: 1,
    unit: "",
    accentColor: "#EBE0C2",
    formatValue: (v) => v.toFixed(2),
  },
};

export const SORT_FEATURES: AudioFeatureKey[] = [
  "danceability",
  "energy",
  "valence",
  "loudness",
  "acousticness",
  "speechiness",
  "instrumentalness",
  "liveness",
];
