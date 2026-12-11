/**
 * Automated Verification Suite for Melodify Custom Algorithms
 * -----------------------------------------------------------
 * Verifies correctness & measures live benchmarks across the full
 * 24,000-track preprocessed Spotify dataset.
 *
 * Run via: npm run test:algo
 */

import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import {
  generateSmartPlaylistGraph,
  linearSearchSongs,
  mergeSortSongs,
  MusicBinarySearchIndex,
  MusicTrie,
  quickSortSongs,
} from "../src/algorithms";
import { hydrateCompactDataset } from "../src/lib/dataset";
import type { CompactDatasetPayload } from "../src/types/music";

function main() {
  const dataPath = path.join(process.cwd(), "public", "data", "tracks.min.json");
  const raw = JSON.parse(fs.readFileSync(dataPath, "utf8")) as CompactDatasetPayload;
  const { meta, songs } = hydrateCompactDataset(raw);

  console.log(`\n=== MELODIFY ALGORITHM VERIFICATION (${songs.length.toLocaleString()} tracks) ===\n`);
  assert.ok(songs.length >= 10000, "Dataset should contain at least 10,000 clean tracks");

  // 1. Verify Merge Sort (Ascending & Descending)
  const mergeDesc = mergeSortSongs(songs, "energy", "desc");
  for (let i = 1; i < mergeDesc.songs.length; i++) {
    assert.ok(
      mergeDesc.songs[i - 1].energy >= mergeDesc.songs[i].energy,
      `Merge Sort desc violation at index ${i}`
    );
  }
  const mergeAsc = mergeSortSongs(songs, "loudness", "asc");
  for (let i = 1; i < mergeAsc.songs.length; i++) {
    assert.ok(
      mergeAsc.songs[i - 1].loudness <= mergeAsc.songs[i].loudness,
      `Merge Sort asc violation at index ${i}`
    );
  }
  console.log(
    `[PASS] Merge Sort (energy desc): ${mergeDesc.metrics.executionTimeMs.toFixed(2)} ms | ` +
      `${mergeDesc.metrics.comparisons.toLocaleString()} comparisons`
  );

  // 2. Verify 3-Way Quick Sort (Ascending & Descending, including high-duplicate feature instrumentalness)
  const quickDesc = quickSortSongs(songs, "instrumentalness", "desc");
  for (let i = 1; i < quickDesc.songs.length; i++) {
    assert.ok(
      quickDesc.songs[i - 1].instrumentalness >= quickDesc.songs[i].instrumentalness,
      `Quick Sort desc violation at index ${i}`
    );
  }
  const quickAsc = quickSortSongs(songs, "valence", "asc");
  for (let i = 1; i < quickAsc.songs.length; i++) {
    assert.ok(
      quickAsc.songs[i - 1].valence <= quickAsc.songs[i].valence,
      `Quick Sort asc violation at index ${i}`
    );
  }
  console.log(
    `[PASS] Quick Sort (instrumentalness desc, high duplicates): ${quickDesc.metrics.executionTimeMs.toFixed(2)} ms | ` +
      `${quickDesc.metrics.comparisons.toLocaleString()} comparisons`
  );

  // 3. Verify Trie vs Binary Search vs Linear Search
  const trie = new MusicTrie(songs);
  const binary = new MusicBinarySearchIndex(songs);

  const query = "blinding";
  const trieRes = trie.search(query, 20);
  const binRes = binary.search(query, 20);
  const linRes = linearSearchSongs(songs, query, 20);

  assert.ok(trieRes.matches.length > 0, "Trie should match 'blinding'");
  assert.ok(binRes.matches.length > 0, "Binary Search should match 'blinding'");
  assert.ok(linRes.matches.length > 0, "Linear Search should match 'blinding'");

  console.log(
    `[PASS] Search ("${query}"): Trie=${trieRes.executionTimeMs.toFixed(3)}ms (${trieRes.matches.length} hits) | ` +
      `Binary=${binRes.executionTimeMs.toFixed(3)}ms (${binRes.matches.length} hits) | ` +
      `Linear=${linRes.executionTimeMs.toFixed(3)}ms (${linRes.matches.length} hits)`
  );

  // 4. Verify Weighted Similarity Graph (Dijkstra+Greedy & BFS, Euclidean & Cosine)
  const seed = songs[0];
  const dijkstraGraph = generateSmartPlaylistGraph(songs, seed, {
    playlistLength: 10,
    algorithm: "dijkstra",
    metric: "euclidean",
  });
  assert.equal(dijkstraGraph.playlist.length, 10, "Dijkstra graph should produce 10 songs");
  assert.equal(dijkstraGraph.playlist[0].idx, seed.idx, "First song must be seed song");
  assert.equal(
    new Set(dijkstraGraph.playlist.map((s) => s.idx)).size,
    10,
    "Playlist tracks must all be unique"
  );

  const bfsGraph = generateSmartPlaylistGraph(songs, seed, {
    playlistLength: 10,
    algorithm: "bfs",
    metric: "cosine",
  });
  assert.equal(bfsGraph.playlist.length, 10, "BFS graph should produce 10 songs");
  assert.equal(bfsGraph.playlist[0].idx, seed.idx, "First BFS song must be seed song");

  console.log(
    `[PASS] Graph Dijkstra (Euclidean): ${dijkstraGraph.executionTimeMs.toFixed(2)} ms | ` +
      `Smoothness=${dijkstraGraph.smoothnessScore}% | Edges=${dijkstraGraph.edges.length}`
  );
  console.log(
    `[PASS] Graph BFS (Cosine)       : ${bfsGraph.executionTimeMs.toFixed(2)} ms | ` +
      `Smoothness=${bfsGraph.smoothnessScore}% | Edges=${bfsGraph.edges.length}`
  );
  console.log(`\n[ALL TESTS PASSED] Source dataset: ${meta.sourceRows.toLocaleString()} raw rows -> ${meta.exportedCount.toLocaleString()} tracks.\n`);
}

main();
