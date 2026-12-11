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
  idx: number;
  spotify_id: string;
  name: string;
  artist: string;
  album: string;
  /** Top-level genre from Music_enriched_genre (3).csv (e.g. "Rock", "Pop", "Asian Pop") */
  genre: string;
  /** Sub-genre detail from Music_enriched_genre (3).csv (e.g. "k-pop", "cali rap") */
  genre_detail: string;
  img: string;
  preview: string;
  popularity: number | null;
  duration_ms: number | null;
  year: number | null;
  /** Normalized ISO release_date string ("YYYY-MM-DD") or empty string */
  release_date: string;
  /** Numeric YYYYMMDD key for exact chronological sorting */
  releaseDateNum: number | null;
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
 * Compact dictionary-encoded tuple stored in public/data/tracks.genre.json:
 * [
 *   0: spotify_id,
 *   1: name,
 *   2: artistIdx,        // index in payload.artists (-1 if missing)
 *   3: albumIdx,         // index in payload.albums (-1 if missing, -2 if equal to name)
 *   4: imgHash,
 *   5: previewHash,
 *   6: danceability,
 *   7: energy,
 *   8: loudness,
 *   9: speechiness,
 *   10: acousticness,
 *   11: instrumentalness,
 *   12: liveness,
 *   13: valence,
 *   14: popularity,
 *   15: duration_ms,
 *   16: year,
 *   17: release_date,
 *   18: genreIdx,        // index in payload.genres (-1 if missing)
 *   19: genreDetailIdx   // index in payload.genreDetails (-1 if missing)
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
  string,
  number,
  number
];

export interface DatasetMeta {
  sourceFile: string;
  sourceRows: number;
  exportedCount: number;
  uniqueArtists: number;
  uniqueAlbums: number;
  multiTrackAlbums: number;
  uniqueGenres: number;
  withGenreCount: number;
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
  genres: string[];
  genreDetails: string[];
  tracks: CompactTrackTuple[];
}

export interface GenreStat {
  genre: string;
  count: number;
  percentage: number;
  avgPopularity: number | null;
}

export interface GenreInsights {
  totalCategorized: number;
  totalUncategorized: number;
  uniqueGenres: number;
  stats: GenreStat[];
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
    high: number;
    medium: number;
    low: number;
  };
  topSongs: Song[];
}

export type AlbumSortKey = "tracks" | "popularity" | "newest" | "oldest";

export interface AlbumSummary {
  id: string;
  album: string;
  artist: string;
  genre: string;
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
  genreTag: string;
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
    description: "Tingkat ritme dan beat lagu untuk menari",
    min: 0,
    max: 1,
    unit: "",
    accentColor: "#EBE0C2",
    formatValue: (v) => (v === null ? "—" : v.toFixed(2)),
  },
  energy: {
    label: "Energy",
    shortLabel: "Energy",
    description: "Intensitas, dinamika, dan tenaga musik",
    min: 0,
    max: 1,
    unit: "",
    accentColor: "#EBE0C2",
    formatValue: (v) => (v === null ? "—" : v.toFixed(2)),
  },
  valence: {
    label: "Valence",
    shortLabel: "Valence",
    description: "Nuansa mood ceria dibanding melankolis",
    min: 0,
    max: 1,
    unit: "",
    accentColor: "#EBE0C2",
    formatValue: (v) => (v === null ? "—" : v.toFixed(2)),
  },
  loudness: {
    label: "Loudness",
    shortLabel: "Loud",
    description: "Tingkat kenyaringan keseluruhan dalam desibel",
    min: -60,
    max: 0,
    unit: " dB",
    accentColor: "#430102",
    formatValue: (v) => (v === null ? "—" : `${v.toFixed(1)} dB`),
  },
  acousticness: {
    label: "Acousticness",
    shortLabel: "Acoustic",
    description: "Kadar instrumen akustik dalam lagu",
    min: 0,
    max: 1,
    unit: "",
    accentColor: "#EBE0C2",
    formatValue: (v) => (v === null ? "—" : v.toFixed(2)),
  },
  speechiness: {
    label: "Speechiness",
    shortLabel: "Speech",
    description: "Unsur vokal spoken-word atau rap",
    min: 0,
    max: 1,
    unit: "",
    accentColor: "#EBE0C2",
    formatValue: (v) => (v === null ? "—" : v.toFixed(2)),
  },
  instrumentalness: {
    label: "Instrumentalness",
    shortLabel: "Instrum",
    description: "Dominasi instrumen musik tanpa vokal",
    min: 0,
    max: 1,
    unit: "",
    accentColor: "#EBE0C2",
    formatValue: (v) => (v === null ? "—" : v.toFixed(2)),
  },
  liveness: {
    label: "Liveness",
    shortLabel: "Live",
    description: "Nuansa rekaman konser atau audiens langsung",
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
    description: "Urutkan lagu berdasarkan tingkat popularitas",
    descLabel: "Tertinggi → Terendah",
    ascLabel: "Terendah → Tertinggi",
    formatSongValue: (s) => (s.popularity === null ? "—" : `Pop ${s.popularity}`),
  },
  year: {
    label: "Release Year",
    shortLabel: "Year",
    description: "Urutkan lagu berdasarkan tahun rilis",
    descLabel: "Terbaru → Terlama",
    ascLabel: "Terlama → Terbaru",
    formatSongValue: (s) => (s.year === null ? "—" : String(s.year)),
  },
  danceability: {
    label: AUDIO_FEATURE_META.danceability.label,
    shortLabel: AUDIO_FEATURE_META.danceability.shortLabel,
    description: AUDIO_FEATURE_META.danceability.description,
    descLabel: "Tinggi → Rendah",
    ascLabel: "Rendah → Tinggi",
    formatSongValue: (s) => AUDIO_FEATURE_META.danceability.formatValue(s.danceability),
  },
  energy: {
    label: AUDIO_FEATURE_META.energy.label,
    shortLabel: AUDIO_FEATURE_META.energy.shortLabel,
    description: AUDIO_FEATURE_META.energy.description,
    descLabel: "Tinggi → Rendah",
    ascLabel: "Rendah → Tinggi",
    formatSongValue: (s) => AUDIO_FEATURE_META.energy.formatValue(s.energy),
  },
  valence: {
    label: AUDIO_FEATURE_META.valence.label,
    shortLabel: AUDIO_FEATURE_META.valence.shortLabel,
    description: AUDIO_FEATURE_META.valence.description,
    descLabel: "Tinggi → Rendah",
    ascLabel: "Rendah → Tinggi",
    formatSongValue: (s) => AUDIO_FEATURE_META.valence.formatValue(s.valence),
  },
  loudness: {
    label: AUDIO_FEATURE_META.loudness.label,
    shortLabel: AUDIO_FEATURE_META.loudness.shortLabel,
    description: AUDIO_FEATURE_META.loudness.description,
    descLabel: "Tinggi → Rendah",
    ascLabel: "Rendah → Tinggi",
    formatSongValue: (s) => AUDIO_FEATURE_META.loudness.formatValue(s.loudness),
  },
  acousticness: {
    label: AUDIO_FEATURE_META.acousticness.label,
    shortLabel: AUDIO_FEATURE_META.acousticness.shortLabel,
    description: AUDIO_FEATURE_META.acousticness.description,
    descLabel: "Tinggi → Rendah",
    ascLabel: "Rendah → Tinggi",
    formatSongValue: (s) => AUDIO_FEATURE_META.acousticness.formatValue(s.acousticness),
  },
  speechiness: {
    label: AUDIO_FEATURE_META.speechiness.label,
    shortLabel: AUDIO_FEATURE_META.speechiness.shortLabel,
    description: AUDIO_FEATURE_META.speechiness.description,
    descLabel: "Tinggi → Rendah",
    ascLabel: "Rendah → Tinggi",
    formatSongValue: (s) => AUDIO_FEATURE_META.speechiness.formatValue(s.speechiness),
  },
  instrumentalness: {
    label: AUDIO_FEATURE_META.instrumentalness.label,
    shortLabel: AUDIO_FEATURE_META.instrumentalness.shortLabel,
    description: AUDIO_FEATURE_META.instrumentalness.description,
    descLabel: "Tinggi → Rendah",
    ascLabel: "Rendah → Tinggi",
    formatSongValue: (s) => AUDIO_FEATURE_META.instrumentalness.formatValue(s.instrumentalness),
  },
  liveness: {
    label: AUDIO_FEATURE_META.liveness.label,
    shortLabel: AUDIO_FEATURE_META.liveness.shortLabel,
    description: AUDIO_FEATURE_META.liveness.description,
    descLabel: "Tinggi → Rendah",
    ascLabel: "Rendah → Tinggi",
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

export const PRIMARY_SORT_FIELDS: Array<"popularity" | "year"> = [
  "popularity",
  "year",
];
