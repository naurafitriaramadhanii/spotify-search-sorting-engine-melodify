import type {
  GraphEdgeData,
  GraphNodeData,
  GraphPlaylistResult,
  SimilarityMetricType,
  Song,
} from "@/types/music";
import { mergeSortGeneric } from "./sort";

/**
 * ============================================================================
 * ALGORITMA GRAPH PLAYLIST GENERATOR — GREEDY NEAREST NEIGHBOR
 * ============================================================================
 * Representasi : Weighted Similarity Graph berbasis Adjacency List
 * Vektor Lagu  : [danceability, energy, valence, acousticness, loudness_norm]
 * Bobot Edge   : Euclidean Distance atau Cosine Distance (makin kecil = makin mirip)
 * Traversal    : Greedy Nearest Neighbor — selalu memilih tetangga terdekat yang
 *                belum dikunjungi dari lagu saat ini agar transisi playlist mulus.
 *
 * Kompleksitas Waktu :
 *   - Seleksi Kandidat : O(N * P) untuk mengambil P kandidat terdekat dari N lagu
 *   - Bangun Graph     : O(V^2 log V) untuk menghubungkan setiap vertex ke K tetangga
 *   - Greedy Traversal : O(L * deg) pada Adjacency List (worst-case O(L * V) saat fallback)
 * Kompleksitas Ruang   : O(V + E)
 */

const SQRT_5 = Math.sqrt(5);

export type AudioVector5D = [number, number, number, number, number];

export function hasCompleteAudioFeatures(song: Song): boolean {
  return (
    song.danceability !== null &&
    song.energy !== null &&
    song.valence !== null &&
    song.acousticness !== null &&
    song.loudness !== null
  );
}

// Ubah fitur audio lagu menjadi vektor 5 angka bernilai 0..1
export function extractFeatureVector(song: Song): AudioVector5D {
  const loudness = song.loudness ?? -10;
  const loudnessNorm = Math.min(1, Math.max(0, (loudness + 60) / 60));
  return [
    song.danceability ?? 0.5,
    song.energy ?? 0.5,
    song.valence ?? 0.5,
    song.acousticness ?? 0.5,
    loudnessNorm,
  ];
}

// Hitung bobot jarak (makin kecil = makin mirip) & persentase kemiripan (0..100%)
export function computeAudioDistance(
  a: AudioVector5D,
  b: AudioVector5D,
  metric: SimilarityMetricType
): { weight: number; similarity: number } {
  if (metric === "cosine") {
    let dot = 0;
    let magA = 0;
    let magB = 0;
    for (let i = 0; i < 5; i++) {
      dot += a[i] * b[i];
      magA += a[i] * a[i];
      magB += b[i] * b[i];
    }
    const denom = Math.sqrt(magA) * Math.sqrt(magB);
    const cosSim = denom > 0 ? Math.min(1, Math.max(0, dot / denom)) : 0;
    return {
      weight: 1 - cosSim,
      similarity: Math.round(cosSim * 1000) / 10,
    };
  }

  // Euclidean Distance: akar dari jumlah kuadrat selisih tiap dimensi
  let sumSq = 0;
  for (let i = 0; i < 5; i++) {
    const diff = a[i] - b[i];
    sumSq += diff * diff;
  }
  const dist = Math.sqrt(sumSq);
  const similarity = Math.max(0, 1 - dist / SQRT_5) * 100;
  return {
    weight: dist,
    similarity: Math.round(similarity * 10) / 10,
  };
}

/**
 * Ambil `limit` lagu kandidat terdekat dari seedSong dalam 1 kali pemindaian O(N * limit).
 */
function pickClosestCandidates(
  songs: readonly Song[],
  seedSong: Song,
  seedVec: AudioVector5D,
  metric: SimilarityMetricType,
  limit: number
): Song[] {
  const top: Array<{ song: Song; dist: number }> = [];
  let maxDistInTop = -1;
  let maxPos = 0;

  for (let i = 0; i < songs.length; i++) {
    const candidate = songs[i];
    if (candidate.idx === seedSong.idx) continue;
    if (!hasCompleteAudioFeatures(candidate)) continue;

    const { weight } = computeAudioDistance(
      seedVec,
      extractFeatureVector(candidate),
      metric
    );

    if (top.length < limit) {
      top.push({ song: candidate, dist: weight });
      if (weight > maxDistInTop) {
        maxDistInTop = weight;
        maxPos = top.length - 1;
      }
    } else if (weight < maxDistInTop) {
      top[maxPos] = { song: candidate, dist: weight };

      maxDistInTop = top[0].dist;
      maxPos = 0;
      for (let j = 1; j < top.length; j++) {
        if (top[j].dist > maxDistInTop) {
          maxDistInTop = top[j].dist;
          maxPos = j;
        }
      }
    }
  }

  // Urutkan kandidat terpilih dari jarak terdekat ke terjauh dengan Merge Sort manual
  const sorted = mergeSortGeneric(top, (a, b) => a.dist - b.dist);
  const result: Song[] = [];
  for (let i = 0; i < sorted.length; i++) {
    result.push(sorted[i].song);
  }
  return result;
}

/**
 * ----------------------------------------------------------------------------
 * STRUKTUR DATA WEIGHTED SIMILARITY GRAPH (ADJACENCY LIST)
 * ----------------------------------------------------------------------------
 */
export interface AdjacencyEdge {
  to: number;
  weight: number;
  similarity: number;
}

export class MusicSimilarityGraph {
  public adjacencyList: AdjacencyEdge[][] = [];
  public vertices: Song[];
  public vectors: AudioVector5D[];
  public metric: SimilarityMetricType;
  public edgesEvaluated = 0;

  constructor(
    vertices: Song[],
    vectors: AudioVector5D[],
    metric: SimilarityMetricType,
    kNeighbors = 8
  ) {
    this.vertices = vertices;
    this.vectors = vectors;
    this.metric = metric;

    const vCount = vertices.length;
    for (let i = 0; i < vCount; i++) {
      this.adjacencyList.push([]);
    }

    // Hubungkan tiap lagu (vertex u) ke K tetangga paling mirip
    for (let u = 0; u < vCount; u++) {
      const neighbors: AdjacencyEdge[] = [];

      for (let v = 0; v < vCount; v++) {
        if (u === v) continue;
        const { weight, similarity } = computeAudioDistance(
          vectors[u],
          vectors[v],
          metric
        );
        this.edgesEvaluated++;
        neighbors.push({ to: v, weight, similarity });
      }

      const sortedNeighbors = mergeSortGeneric(
        neighbors,
        (a, b) => a.weight - b.weight
      );

      const limit = Math.min(kNeighbors, sortedNeighbors.length);
      for (let k = 0; k < limit; k++) {
        const edge = sortedNeighbors[k];
        this.addEdge(u, edge.to, edge.weight, edge.similarity);
      }
    }
  }

  private addEdge(
    u: number,
    v: number,
    weight: number,
    similarity: number
  ): void {
    const existsU = this.adjacencyList[u].some((e) => e.to === v);
    if (!existsU) {
      this.adjacencyList[u].push({ to: v, weight, similarity });
    }
    const existsV = this.adjacencyList[v].some((e) => e.to === u);
    if (!existsV) {
      this.adjacencyList[v].push({ to: u, weight, similarity });
    }
  }

  /**
   * GREEDY NEAREST NEIGHBOR TRAVERSAL
   * --------------------------------------------------------------------------
   * Mulai dari seed song (vertex 0), pada setiap langkah selalu pilih tetangga
   * belum dikunjungi dengan bobot jarak terkecil (paling mirip) dari lagu aktif.
   */
  public traverseGreedyNearestNeighbor(playlistLength: number): {
    orderedVertexIds: number[];
    stepWeights: number[];
    stepSimilarities: number[];
    cumulativeDistances: number[];
  } {
    const n = this.vertices.length;
    const target = Math.min(playlistLength, n);

    const visited: boolean[] = new Array(n).fill(false);
    const artistCount = new Map<string, number>();

    const orderedVertexIds: number[] = [0];
    const stepWeights: number[] = [0];
    const stepSimilarities: number[] = [100];
    const cumulativeDistances: number[] = [0];

    visited[0] = true;
    artistCount.set(this.vertices[0].artist.toLowerCase(), 1);

    let curr = 0;
    let totalDist = 0;

    while (orderedVertexIds.length < target) {
      let bestVertex = -1;
      let bestScore = Infinity;
      let bestWeight = 0;
      let bestSim = 0;

      // Langkah Greedy: pilih tetangga terdekat dari vertex aktif pada Adjacency List
      const neighbors = this.adjacencyList[curr];
      for (let i = 0; i < neighbors.length; i++) {
        const edge = neighbors[i];
        if (visited[edge.to]) continue;

        const artistKey = this.vertices[edge.to].artist.toLowerCase();
        const repeatPenalty = (artistCount.get(artistKey) ?? 0) * 0.06;
        const score = edge.weight + repeatPenalty;

        if (score < bestScore) {
          bestScore = score;
          bestVertex = edge.to;
          bestWeight = edge.weight;
          bestSim = edge.similarity;
        }
      }

      // Fallback jika seluruh tetangga langsung pada Adjacency List sudah dikunjungi
      if (bestVertex === -1) {
        for (let v = 0; v < n; v++) {
          if (visited[v]) continue;
          const { weight, similarity } = computeAudioDistance(
            this.vectors[curr],
            this.vectors[v],
            this.metric
          );
          const artistKey = this.vertices[v].artist.toLowerCase();
          const repeatPenalty = (artistCount.get(artistKey) ?? 0) * 0.06;
          const score = weight + repeatPenalty;

          if (score < bestScore) {
            bestScore = score;
            bestVertex = v;
            bestWeight = weight;
            bestSim = similarity;
          }
        }
      }

      if (bestVertex === -1) break;

      visited[bestVertex] = true;
      totalDist += bestWeight;
      const artistKey = this.vertices[bestVertex].artist.toLowerCase();
      artistCount.set(artistKey, (artistCount.get(artistKey) ?? 0) + 1);

      orderedVertexIds.push(bestVertex);
      stepWeights.push(bestWeight);
      stepSimilarities.push(bestSim);
      cumulativeDistances.push(totalDist);
      curr = bestVertex;
    }

    return {
      orderedVertexIds,
      stepWeights,
      stepSimilarities,
      cumulativeDistances,
    };
  }
}

/**
 * Fungsi utama pembuat Smart Playlist menggunakan Weighted Similarity Graph
 * dan algoritma Greedy Nearest Neighbor.
 */
export function generateSmartPlaylistGraph(
  songs: readonly Song[],
  seedSong: Song,
  options: {
    playlistLength?: number;
    metric?: SimilarityMetricType;
    poolSize?: number;
    kNeighbors?: number;
  } = {}
): GraphPlaylistResult {
  const start = performance.now();

  const playlistLength = Math.max(3, Math.min(20, options.playlistLength ?? 10));
  const metric: SimilarityMetricType = options.metric ?? "euclidean";
  const poolSize = Math.max(playlistLength * 4, options.poolSize ?? 55);
  const kNeighbors = options.kNeighbors ?? 8;

  // Langkah 1: Ambil kandidat lagu terdekat dari seedSong
  const seedVec = extractFeatureVector(seedSong);
  const candidates = pickClosestCandidates(
    songs,
    seedSong,
    seedVec,
    metric,
    poolSize - 1
  );

  const vertices: Song[] = [seedSong, ...candidates];
  const vectors: AudioVector5D[] = vertices.map(extractFeatureVector);

  // Langkah 2: Bangun Weighted Similarity Graph (Adjacency List)
  const graph = new MusicSimilarityGraph(vertices, vectors, metric, kNeighbors);
  const graphBuildTimeMs = performance.now() - start;

  // Langkah 3: Jalankan Greedy Nearest Neighbor Traversal
  const traversal = graph.traverseGreedyNearestNeighbor(playlistLength);

  // Langkah 4: Susun node, playlist, dan edge hasil traversal
  const orderedIds = traversal.orderedVertexIds;
  const playlist: Song[] = [];
  const nodes: GraphNodeData[] = [];
  const edges: GraphEdgeData[] = [];

  for (let step = 0; step < orderedIds.length; step++) {
    const song = vertices[orderedIds[step]];
    const t = orderedIds.length > 1 ? step / (orderedIds.length - 1) : 0.5;
    playlist.push(song);

    nodes.push({
      song,
      step,
      cumulativeDistance:
        Math.round(traversal.cumulativeDistances[step] * 1000) / 1000,
      transitionSimilarity: traversal.stepSimilarities[step],
      x: 0.08 + t * 0.84,
      y: 0.5 + Math.sin(t * Math.PI * 2) * 0.25,
    });

    if (step > 0) {
      edges.push({
        fromIdx: nodes[step - 1].song.idx,
        toIdx: song.idx,
        weight: Math.round(traversal.stepWeights[step] * 1000) / 1000,
        similarity: traversal.stepSimilarities[step],
        inPlaylistPath: true,
      });
    }
  }

  let simTotal = 0;
  for (let i = 1; i < traversal.stepSimilarities.length; i++) {
    simTotal += traversal.stepSimilarities[i];
  }
  const avgSim =
    traversal.stepSimilarities.length > 1
      ? Math.round((simTotal / (traversal.stepSimilarities.length - 1)) * 10) / 10
      : 100;

  return {
    seedSong,
    playlist,
    nodes,
    edges,
    algorithm: "greedy-nearest-neighbor",
    metric,
    executionTimeMs: performance.now() - start,
    graphBuildTimeMs,
    verticesExamined: vertices.length,
    edgesEvaluated: graph.edgesEvaluated,
    averageTransitionSimilarity: avgSim,
    smoothnessScore: avgSim,
  };
}
