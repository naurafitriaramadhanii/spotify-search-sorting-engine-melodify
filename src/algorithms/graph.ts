import type {
  GraphAlgorithmType,
  GraphEdgeData,
  GraphNodeData,
  GraphPlaylistResult,
  SimilarityMetricType,
  Song,
} from "@/types/music";

/**
 * ============================================================================
 * MELODIFY SMART PLAYLIST GRAPH ENGINE (ADJACENCY LIST + DIJKSTRA + BFS)
 * ============================================================================
 *
 * Represents songs as vertices in an undirected weighted Graph (Adjacency List)
 * where edge weights measure sonic dissimilarity across the 5D normalized audio vector:
 *
 *   v(song) = [danceability, energy, valence, acousticness, loudness_norm]
 *
 * where loudness_norm = clamp((loudness + 60) / 60, 0, 1).
 *
 * Supported Similarity Metrics:
 *   - Euclidean Distance : sqrt(sum((a_i - b_i)^2)) in [0, sqrt(5)]
 *   - Cosine Distance    : 1 - (a · b) / (||a|| * ||b||) in [0, 1]
 *
 * Supported Graph Traversal / Pathfinding Algorithms:
 *   1. Dijkstra + Smooth Vibe Walk (`dijkstra`) — Uses a custom Binary Min-Heap
 *      Priority Queue to compute shortest cumulative vibe distances from the seed
 *      song, then walks minimum-weight transitions for seamless mood continuity.
 *   2. Breadth-First Search (`bfs`) — Uses a custom O(1) FIFO Queue to explore
 *      the Adjacency List level-by-level radially outward from the seed track.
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

/**
 * Computes edge weight (distance; lower = closer vibe) and human-readable
 * similarity percentage (0..100%) between two 5D audio vectors.
 *
 * Time Complexity: O(D) where D = 5 (constant O(1))
 */
export function computeAudioDistance(
  a: AudioVector5D,
  b: AudioVector5D,
  metric: SimilarityMetricType
): { weight: number; similarity: number } {
  if (metric === "cosine") {
    let dot = 0;
    let normA = 0;
    let normB = 0;
    for (let i = 0; i < 5; i++) {
      dot += a[i] * b[i];
      normA += a[i] * a[i];
      normB += b[i] * b[i];
    }
    const denom = Math.sqrt(normA) * Math.sqrt(normB);
    const cosSim = denom > 1e-9 ? Math.min(1, Math.max(0, dot / denom)) : 0;
    const weight = 1 - cosSim;
    return {
      weight,
      similarity: Math.round(cosSim * 1000) / 10,
    };
  }

  // Euclidean Distance across normalized 5D vector
  let sumSq = 0;
  for (let i = 0; i < 5; i++) {
    const diff = a[i] - b[i];
    sumSq += diff * diff;
  }
  const dist = Math.sqrt(sumSq);
  const sim = Math.max(0, 1 - dist / SQRT_5) * 100;
  return {
    weight: dist,
    similarity: Math.round(sim * 10) / 10,
  };
}

/**
 * ----------------------------------------------------------------------------
 * MANUAL BINARY MIN-HEAP PRIORITY QUEUE (Used by Dijkstra & K-NN Selection)
 * ----------------------------------------------------------------------------
 * Time Complexity:
 *   - push()   : O(log H)
 *   - pop()    : O(log H)
 *   - peek()   : O(1)
 * Space Complexity: O(H)
 */
interface HeapItem {
  id: number;
  priority: number;
}

class BinaryMinHeap {
  private readonly heap: HeapItem[] = [];

  public get size(): number {
    return this.heap.length;
  }

  public push(id: number, priority: number): void {
    const h = this.heap;
    h.push({ id, priority });
    let idx = h.length - 1;
    while (idx > 0) {
      const parent = (idx - 1) >> 1;
      if (h[parent].priority <= h[idx].priority) break;
      const tmp = h[parent];
      h[parent] = h[idx];
      h[idx] = tmp;
      idx = parent;
    }
  }

  public pop(): HeapItem | undefined {
    const h = this.heap;
    if (h.length === 0) return undefined;
    const top = h[0];
    const last = h.pop()!;
    if (h.length > 0) {
      h[0] = last;
      let idx = 0;
      const len = h.length;
      while (true) {
        const left = (idx << 1) + 1;
        const right = left + 1;
        let smallest = idx;
        if (left < len && h[left].priority < h[smallest].priority) {
          smallest = left;
        }
        if (right < len && h[right].priority < h[smallest].priority) {
          smallest = right;
        }
        if (smallest === idx) break;
        const tmp = h[idx];
        h[idx] = h[smallest];
        h[smallest] = tmp;
        idx = smallest;
      }
    }
    return top;
  }
}

/**
 * Manual Fixed-Size Max-Heap to select the K smallest-distance candidate songs
 * in O(N log K) time without sorting the entire 24,000-song dataset.
 */
class BoundedMaxHeap {
  private readonly heap: HeapItem[] = [];
  private readonly capacity: number;

  constructor(capacity: number) {
    this.capacity = capacity;
  }

  public offer(id: number, distance: number): void {
    const h = this.heap;
    if (h.length < this.capacity) {
      h.push({ id, priority: distance });
      this.siftUp(h.length - 1);
    } else if (distance < h[0].priority) {
      h[0] = { id, priority: distance };
      this.siftDown(0);
    }
  }

  public toAscendingArray(): HeapItem[] {
    // Extract via repeated max-pop (heapsort) — O(K log K), no Array.prototype.sort
    const copy = this.heap.slice();
    const out: HeapItem[] = new Array(copy.length);
    let len = copy.length;

    const siftDownLocal = (idx: number, size: number) => {
      while (true) {
        const left = (idx << 1) + 1;
        const right = left + 1;
        let largest = idx;
        if (left < size && copy[left].priority > copy[largest].priority) {
          largest = left;
        }
        if (right < size && copy[right].priority > copy[largest].priority) {
          largest = right;
        }
        if (largest === idx) break;
        const tmp = copy[idx];
        copy[idx] = copy[largest];
        copy[largest] = tmp;
        idx = largest;
      }
    };

    for (let i = len - 1; i >= 0; i--) {
      out[i] = copy[0];
      copy[0] = copy[i];
      len--;
      if (len > 0) siftDownLocal(0, len);
    }
    return out;
  }

  private siftUp(idx: number): void {
    const h = this.heap;
    while (idx > 0) {
      const parent = (idx - 1) >> 1;
      if (h[parent].priority >= h[idx].priority) break;
      const tmp = h[parent];
      h[parent] = h[idx];
      h[idx] = tmp;
      idx = parent;
    }
  }

  private siftDown(idx: number): void {
    const h = this.heap;
    const len = h.length;
    while (true) {
      const left = (idx << 1) + 1;
      const right = left + 1;
      let largest = idx;
      if (left < len && h[left].priority > h[largest].priority) {
        largest = left;
      }
      if (right < len && h[right].priority > h[largest].priority) {
        largest = right;
      }
      if (largest === idx) break;
      const tmp = h[idx];
      h[idx] = h[largest];
      h[largest] = tmp;
      idx = largest;
    }
  }
}

/**
 * Manual O(1) FIFO Queue for Breadth-First Search (BFS) traversal.
 */
class FIFOQueue<T> {
  private readonly items: T[] = [];
  private head = 0;

  public enqueue(item: T): void {
    this.items.push(item);
  }

  public dequeue(): T | undefined {
    if (this.head >= this.items.length) return undefined;
    const val = this.items[this.head];
    this.head++;
    return val;
  }

  public get isEmpty(): boolean {
    return this.head >= this.items.length;
  }
}

/**
 * ----------------------------------------------------------------------------
 * EXPLICIT WEIGHTED GRAPH (ADJACENCY LIST REPRESENTATION)
 * ----------------------------------------------------------------------------
 */
export interface AdjacencyEdge {
  to: number; // local vertex id (0..V-1)
  weight: number;
  similarity: number;
}

export class MusicSimilarityGraph {
  /** Adjacency List: local vertex id -> sorted list of weighted neighbor edges */
  public readonly adjacencyList: AdjacencyEdge[][];
  public readonly vertices: Song[];
  public readonly vectors: AudioVector5D[];
  public readonly metric: SimilarityMetricType;
  public readonly edgesEvaluated: number;

  constructor(
    vertices: Song[],
    vectors: AudioVector5D[],
    metric: SimilarityMetricType,
    kNeighbors = 10
  ) {
    this.vertices = vertices;
    this.vectors = vectors;
    this.metric = metric;

    const vCount = vertices.length;
    this.adjacencyList = new Array(vCount);
    for (let i = 0; i < vCount; i++) {
      this.adjacencyList[i] = [];
    }

    let evaluated = 0;
    const k = Math.min(kNeighbors, Math.max(1, vCount - 1));

    // Build K-Nearest Neighbor Weighted Adjacency List: O(V^2 log K)
    for (let u = 0; u < vCount; u++) {
      const topK = new BoundedMaxHeap(k);
      const vecU = vectors[u];

      for (let v = 0; v < vCount; v++) {
        if (u === v) continue;
        const { weight } = computeAudioDistance(vecU, vectors[v], metric);
        evaluated++;
        topK.offer(v, weight);
      }

      const nearest = topK.toAscendingArray();
      for (let i = 0; i < nearest.length; i++) {
        const neighbor = nearest[i];
        const { weight, similarity } = computeAudioDistance(
          vecU,
          vectors[neighbor.id],
          metric
        );
        this.addUndirectedEdge(u, neighbor.id, weight, similarity);
      }
    }

    this.edgesEvaluated = evaluated;
  }

  private addUndirectedEdge(
    u: number,
    v: number,
    weight: number,
    similarity: number
  ): void {
    const listU = this.adjacencyList[u];
    let existsU = false;
    for (let i = 0; i < listU.length; i++) {
      if (listU[i].to === v) {
        existsU = true;
        break;
      }
    }
    if (!existsU) {
      listU.push({ to: v, weight, similarity });
    }

    const listV = this.adjacencyList[v];
    let existsV = false;
    for (let i = 0; i < listV.length; i++) {
      if (listV[i].to === u) {
        existsV = true;
        break;
      }
    }
    if (!existsV) {
      listV.push({ to: u, weight, similarity });
    }
  }

  /**
   * Runs Dijkstra's Single-Source Shortest Path algorithm from vertex `source` (0)
   * using our manual BinaryMinHeap.
   *
   * Time Complexity : O((V + E) log V)
   * Space Complexity: O(V)
   */
  public runDijkstra(source = 0): {
    distances: Float64Array;
    predecessors: Int32Array;
  } {
    const vCount = this.vertices.length;
    const distances = new Float64Array(vCount);
    const predecessors = new Int32Array(vCount);
    const settled = new Uint8Array(vCount);

    for (let i = 0; i < vCount; i++) {
      distances[i] = Number.POSITIVE_INFINITY;
      predecessors[i] = -1;
    }

    distances[source] = 0;
    const pq = new BinaryMinHeap();
    pq.push(source, 0);

    while (pq.size > 0) {
      const current = pq.pop()!;
      const u = current.id;
      if (settled[u]) continue;
      settled[u] = 1;

      const neighbors = this.adjacencyList[u];
      for (let i = 0; i < neighbors.length; i++) {
        const edge = neighbors[i];
        const v = edge.to;
        if (settled[v]) continue;
        const candidateDist = distances[u] + edge.weight;
        if (candidateDist < distances[v]) {
          distances[v] = candidateDist;
          predecessors[v] = u;
          pq.push(v, candidateDist);
        }
      }
    }

    return { distances, predecessors };
  }

  /**
   * Builds a smooth playlist of length `playlistLength` using Dijkstra's shortest-path
   * distances combined with Greedy Nearest-Neighbor edge selection along the Adjacency List
   * (applying a slight artist-diversity nudge so playlists feel fresh yet cohesive).
   *
   * Time Complexity: O((V + E) log V + L * deg(V))
   */
  public traverseDijkstraGreedy(playlistLength: number): {
    orderedVertexIds: number[];
    stepWeights: number[];
    stepSimilarities: number[];
    cumulativeDistances: number[];
  } {
    const { distances } = this.runDijkstra(0);
    const vCount = this.vertices.length;
    const targetLen = Math.min(playlistLength, vCount);

    const visited = new Uint8Array(vCount);
    const artistCount = new Map<string, number>();

    const orderedVertexIds: number[] = [0];
    const stepWeights: number[] = [0];
    const stepSimilarities: number[] = [100];
    const cumulativeDistances: number[] = [0];

    visited[0] = 1;
    artistCount.set(this.vertices[0].artist.toLowerCase(), 1);

    let curr = 0;
    let cumDist = 0;

    while (orderedVertexIds.length < targetLen) {
      const neighbors = this.adjacencyList[curr];
      let bestVertex = -1;
      let bestScore = Number.POSITIVE_INFINITY;
      let bestWeight = 0;
      let bestSim = 0;

      // Primary selection: examine incident weighted edges in Adjacency List
      for (let i = 0; i < neighbors.length; i++) {
        const edge = neighbors[i];
        if (visited[edge.to]) continue;
        const artistKey = this.vertices[edge.to].artist.toLowerCase();
        const repeated = artistCount.get(artistKey) ?? 0;
        // Combine immediate transition weight + Dijkstra global vibe anchor + mild artist diversity penalty
        const score =
          edge.weight * 0.78 +
          distances[edge.to] * 0.22 +
          (repeated > 0 ? 0.06 * repeated : 0);

        if (score < bestScore) {
          bestScore = score;
          bestVertex = edge.to;
          bestWeight = edge.weight;
          bestSim = edge.similarity;
        }
      }

      // Fallback if local neighborhood was exhausted: pick unvisited vertex with lowest Dijkstra distance
      if (bestVertex === -1) {
        for (let v = 0; v < vCount; v++) {
          if (visited[v]) continue;
          const { weight, similarity } = computeAudioDistance(
            this.vectors[curr],
            this.vectors[v],
            this.metric
          );
          const score = weight * 0.75 + distances[v] * 0.25;
          if (score < bestScore) {
            bestScore = score;
            bestVertex = v;
            bestWeight = weight;
            bestSim = similarity;
          }
        }
      }

      if (bestVertex === -1) break;

      visited[bestVertex] = 1;
      cumDist += bestWeight;
      const artistKey = this.vertices[bestVertex].artist.toLowerCase();
      artistCount.set(artistKey, (artistCount.get(artistKey) ?? 0) + 1);

      orderedVertexIds.push(bestVertex);
      stepWeights.push(bestWeight);
      stepSimilarities.push(bestSim);
      cumulativeDistances.push(cumDist);
      curr = bestVertex;
    }

    return {
      orderedVertexIds,
      stepWeights,
      stepSimilarities,
      cumulativeDistances,
    };
  }

  /**
   * Runs Breadth-First Search (BFS) over the Adjacency List starting at vertex 0
   * to explore vibe neighbors wave-by-wave outward from the seed song.
   *
   * Time Complexity : O(V + E)
   * Space Complexity: O(V)
   */
  public traverseBFS(playlistLength: number): {
    orderedVertexIds: number[];
    stepWeights: number[];
    stepSimilarities: number[];
    cumulativeDistances: number[];
  } {
    const vCount = this.vertices.length;
    const targetLen = Math.min(playlistLength, vCount);

    const visited = new Uint8Array(vCount);
    const queue = new FIFOQueue<number>();

    visited[0] = 1;
    queue.enqueue(0);

    const orderedVertexIds: number[] = [];
    const stepWeights: number[] = [];
    const stepSimilarities: number[] = [];
    const cumulativeDistances: number[] = [];
    let cumDist = 0;

    while (!queue.isEmpty && orderedVertexIds.length < targetLen) {
      const u = queue.dequeue()!;

      if (orderedVertexIds.length === 0) {
        orderedVertexIds.push(u);
        stepWeights.push(0);
        stepSimilarities.push(100);
        cumulativeDistances.push(0);
      } else {
        const prev = orderedVertexIds[orderedVertexIds.length - 1];
        const { weight, similarity } = computeAudioDistance(
          this.vectors[prev],
          this.vectors[u],
          this.metric
        );
        cumDist += weight;
        orderedVertexIds.push(u);
        stepWeights.push(weight);
        stepSimilarities.push(similarity);
        cumulativeDistances.push(cumDist);
      }

      if (orderedVertexIds.length >= targetLen) break;

      // Enqueue unvisited neighbors in ascending weight order
      const neighbors = this.adjacencyList[u];
      for (let i = 0; i < neighbors.length; i++) {
        const v = neighbors[i].to;
        if (!visited[v]) {
          visited[v] = 1;
          queue.enqueue(v);
        }
      }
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
 * Generates clean non-overlapping 2D layout coordinates [0.08..0.92] for the
 * interactive SVG Graph Visualizer so the playlist reads cleanly left-to-right
 * in a gentle orbital wave with clear visual flow from Seed -> Step N.
 */
function computeGraphNodeLayout(count: number): Array<{ x: number; y: number }> {
  const coords: Array<{ x: number; y: number }> = new Array(count);
  if (count === 1) {
    coords[0] = { x: 0.5, y: 0.5 };
    return coords;
  }

  // Flowing S-curve / constellation wave layout optimized for widescreen SVG canvas
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const x = 0.08 + t * 0.84;
    // Alternating organic sine wave offset to separate nodes cleanly & expose cross-edges
    const waveA = Math.sin(t * Math.PI * 2.5) * 0.25;
    const waveB = (i % 2 === 0 ? -1 : 1) * 0.09;
    const y = Math.min(0.84, Math.max(0.16, 0.5 + waveA + waveB));
    coords[i] = { x, y };
  }

  return coords;
}

/**
 * ----------------------------------------------------------------------------
 * PUBLIC API: GENERATE SMART PLAYLIST VIA WEIGHTED SIMILARITY GRAPH
 * ----------------------------------------------------------------------------
 * Full pipeline:
 *   1. Scans all N tracks in O(N log V_pool) using BoundedMaxHeap to extract the
 *      closest V_pool sonic neighborhood around `seedSong`.
 *   2. Builds an explicit Weighted Adjacency List Graph over those V_pool vertices.
 *   3. Runs either Dijkstra+Greedy (`dijkstra`) or Breadth-First Search (`bfs`).
 *   4. Returns ordered playlist songs, SVG node layout, primary path edges,
 *      secondary cross-similarity edges, and exact performance telemetry.
 */
export function generateSmartPlaylistGraph(
  songs: readonly Song[],
  seedSong: Song,
  options: {
    playlistLength?: number;
    algorithm?: GraphAlgorithmType;
    metric?: SimilarityMetricType;
    poolSize?: number;
    kNeighbors?: number;
  } = {}
): GraphPlaylistResult {
  const totalStart = performance.now();

  const playlistLength = Math.max(3, Math.min(20, options.playlistLength ?? 10));
  const algorithm: GraphAlgorithmType = options.algorithm ?? "dijkstra";
  const metric: SimilarityMetricType = options.metric ?? "euclidean";
  const poolSize = Math.max(playlistLength * 4, options.poolSize ?? 72);
  const kNeighbors = options.kNeighbors ?? 10;

  const seedVec = extractFeatureVector(seedSong);

  // Step 1: Extract top `poolSize - 1` vibe candidates across the full dataset in O(N log poolSize)
  const candidateHeap = new BoundedMaxHeap(poolSize - 1);
  for (let i = 0; i < songs.length; i++) {
    const candidate = songs[i];
    if (candidate.idx === seedSong.idx) continue;
    if (!hasCompleteAudioFeatures(candidate)) continue;
    const vec = extractFeatureVector(candidate);
    const { weight } = computeAudioDistance(seedVec, vec, metric);
    candidateHeap.offer(i, weight);
  }

  const nearestItems = candidateHeap.toAscendingArray();
  const vertices: Song[] = [seedSong];
  const vectors: AudioVector5D[] = [seedVec];

  for (let i = 0; i < nearestItems.length; i++) {
    const s = songs[nearestItems[i].id];
    vertices.push(s);
    vectors.push(extractFeatureVector(s));
  }

  // Step 2: Construct explicit Weighted Adjacency List Graph
  const graph = new MusicSimilarityGraph(vertices, vectors, metric, kNeighbors);
  const graphBuildTimeMs = performance.now() - totalStart;

  // Step 3: Execute requested Graph Traversal algorithm
  const traversal =
    algorithm === "bfs"
      ? graph.traverseBFS(playlistLength)
      : graph.traverseDijkstraGreedy(playlistLength);

  const orderedIds = traversal.orderedVertexIds;
  const coords = computeGraphNodeLayout(orderedIds.length);

  // Build visualization nodes
  const nodes: GraphNodeData[] = new Array(orderedIds.length);
  const playlist: Song[] = new Array(orderedIds.length);
  const localToStep = new Map<number, number>();

  for (let step = 0; step < orderedIds.length; step++) {
    const localId = orderedIds[step];
    const song = vertices[localId];
    playlist[step] = song;
    localToStep.set(localId, step);

    nodes[step] = {
      song,
      step,
      cumulativeDistance:
        Math.round(traversal.cumulativeDistances[step] * 1000) / 1000,
      transitionSimilarity: traversal.stepSimilarities[step],
      x: coords[step].x,
      y: coords[step].y,
    };
  }

  // Build edges: primary playlist path edges + secondary Adjacency List cross-edges
  const edges: GraphEdgeData[] = [];
  const edgeKeys = new Set<string>();

  for (let step = 1; step < orderedIds.length; step++) {
    const fromSongIdx = nodes[step - 1].song.idx;
    const toSongIdx = nodes[step].song.idx;
    const key =
      fromSongIdx < toSongIdx
        ? `${fromSongIdx}-${toSongIdx}`
        : `${toSongIdx}-${fromSongIdx}`;
    edgeKeys.add(key);

    edges.push({
      fromIdx: fromSongIdx,
      toIdx: toSongIdx,
      weight: Math.round(traversal.stepWeights[step] * 1000) / 1000,
      similarity: traversal.stepSimilarities[step],
      inPlaylistPath: true,
    });
  }

  // Include secondary Adjacency List connections between playlist nodes to show true Graph topology
  for (let step = 0; step < orderedIds.length; step++) {
    const localU = orderedIds[step];
    const adj = graph.adjacencyList[localU];
    let addedSecondary = 0;
    for (let j = 0; j < adj.length && addedSecondary < 2; j++) {
      const edge = adj[j];
      if (!localToStep.has(edge.to)) continue;
      const fromSongIdx = vertices[localU].idx;
      const toSongIdx = vertices[edge.to].idx;
      const key =
        fromSongIdx < toSongIdx
          ? `${fromSongIdx}-${toSongIdx}`
          : `${toSongIdx}-${fromSongIdx}`;
      if (edgeKeys.has(key)) continue;
      edgeKeys.add(key);
      edges.push({
        fromIdx: fromSongIdx,
        toIdx: toSongIdx,
        weight: Math.round(edge.weight * 1000) / 1000,
        similarity: edge.similarity,
        inPlaylistPath: false,
      });
      addedSecondary++;
    }
  }

  let simSum = 0;
  let simCount = 0;
  for (let i = 1; i < traversal.stepSimilarities.length; i++) {
    simSum += traversal.stepSimilarities[i];
    simCount++;
  }
  const averageTransitionSimilarity =
    simCount > 0 ? Math.round((simSum / simCount) * 10) / 10 : 100;

  const executionTimeMs = performance.now() - totalStart;

  return {
    seedSong,
    playlist,
    nodes,
    edges,
    algorithm,
    metric,
    executionTimeMs,
    graphBuildTimeMs,
    verticesExamined: vertices.length,
    edgesEvaluated: graph.edgesEvaluated,
    averageTransitionSimilarity,
    smoothnessScore: averageTransitionSimilarity,
  };
}
