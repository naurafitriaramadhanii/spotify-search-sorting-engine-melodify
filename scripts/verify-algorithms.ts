/**
 * Automated Verification Suite for Melodify Custom Algorithms & Genre Features
 * ----------------------------------------------------------------------------
 * Verifies correctness & performance across ALL 65,795 tracks of Music_enriched_genre (3).csv:
 *   - Merge Sort & Quick Sort (Popularity, Release Year numeric, Audio Features, null-safe)
 *   - Binary Search Prefix Index across Name, Artist, Genre, and Subgenre (deduplicated)
 *   - Weighted Similarity Graph + Greedy Nearest Neighbor Smart Playlist
 *   - Genre Insights (19 top-level genres for Pie Chart Dashboard)
 *   - Popularity Insights (distribution buckets, overview metrics, top songs)
 *   - Album Collection grouping by (album + artist) with dominant genre
 *
 * Run via: npm run test:algo
 */

import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import {
  buildAlbumCollection,
  computeGenreInsights,
  computePopularityInsights,
  generateSmartPlaylistGraph,
  mergeSortSongs,
  MusicBinarySearchIndex,
  quickSortSongs,
  sortAlbums,
} from "../src/algorithms";
import { hydrateCompactDataset } from "../src/lib/dataset";
import type { CompactDatasetPayload } from "../src/types/music";

function main() {
  const dataPath = path.join(process.cwd(), "public", "data", "tracks.genre.json");
  const raw = JSON.parse(fs.readFileSync(dataPath, "utf8")) as CompactDatasetPayload;
  const { meta, songs } = hydrateCompactDataset(raw);

  console.log(`\n=== MELODIFY GENRE DATASET VERIFICATION (${songs.length.toLocaleString()} tracks) ===\n`);
  assert.equal(songs.length, 65795, "All 65,795 rows from Music_enriched_genre (3).csv must be preserved");

  // 1. Popularity Sorting (Highest -> Lowest & Lowest -> Highest)
  const popDesc = mergeSortSongs(songs, "popularity", "desc");
  for (let i = 1; i < popDesc.songs.length; i++) {
    const prev = popDesc.songs[i - 1].popularity;
    const curr = popDesc.songs[i].popularity;
    if (prev !== null && curr !== null) {
      assert.ok(prev >= curr, `Popularity desc violation at ${i}: ${prev} < ${curr}`);
    }
  }
  const popAsc = mergeSortSongs(songs, "popularity", "asc");
  for (let i = 1; i < popAsc.songs.length; i++) {
    const prev = popAsc.songs[i - 1].popularity;
    const curr = popAsc.songs[i].popularity;
    if (prev !== null && curr !== null) {
      assert.ok(prev <= curr, `Popularity asc violation at ${i}: ${prev} > ${curr}`);
    }
  }
  console.log(
    `[PASS] Popularity Sort (desc/asc): ${popDesc.metrics.executionTimeMs.toFixed(2)} ms | ` +
      `Top=${popDesc.songs[0].popularity} ("${popDesc.songs[0].name}")`
  );

  // 2. Release Year Numeric Sorting (Newest -> Oldest & Oldest -> Newest)
  const yearDesc = mergeSortSongs(songs, "year", "desc");
  for (let i = 1; i < yearDesc.songs.length; i++) {
    const prev = yearDesc.songs[i - 1].releaseDateNum;
    const curr = yearDesc.songs[i].releaseDateNum;
    if (prev !== null && curr !== null) {
      assert.ok(prev >= curr, `Release Date desc violation at ${i}: ${prev} < ${curr}`);
    }
  }
  const yearAsc = mergeSortSongs(songs, "year", "asc");
  for (let i = 1; i < yearAsc.songs.length; i++) {
    const prev = yearAsc.songs[i - 1].releaseDateNum;
    const curr = yearAsc.songs[i].releaseDateNum;
    if (prev !== null && curr !== null) {
      assert.ok(prev <= curr, `Release Date asc violation at ${i}: ${prev} > ${curr}`);
    }
  }
  console.log(
    `[PASS] Release Year Numeric Sort: ${yearDesc.metrics.executionTimeMs.toFixed(2)} ms | ` +
      `Newest=${yearDesc.songs[0].release_date} | Oldest=${yearAsc.songs[0].release_date}`
  );

  // 3. Audio Feature Sorting (nullable-safe Merge & 3-Way Quick Sort)
  const energyDesc = mergeSortSongs(songs, "energy", "desc");
  assert.ok(energyDesc.songs[energyDesc.songs.length - 1].energy === null, "Null sentinel audio rows must sort to end");
  const quickInstr = quickSortSongs(songs, "instrumentalness", "desc");
  for (let i = 1; i < quickInstr.songs.length; i++) {
    const prev = quickInstr.songs[i - 1].instrumentalness;
    const curr = quickInstr.songs[i].instrumentalness;
    if (prev !== null && curr !== null) {
      assert.ok(prev >= curr, `Quick Sort desc violation at ${i}`);
    }
  }
  console.log(
    `[PASS] Audio Feature Sort (Merge & Quick null-safe): ${energyDesc.metrics.executionTimeMs.toFixed(2)} ms / ${quickInstr.metrics.executionTimeMs.toFixed(2)} ms`
  );

  // 4. Genre Insights Verification (Pie Chart Dashboard)
  const genreInsights = computeGenreInsights(songs);
  assert.equal(genreInsights.uniqueGenres, 19, "Expected 19 distinct top-level genres");
  const genreSum = genreInsights.stats.reduce((acc, g) => acc + g.count, 0);
  assert.equal(
    genreSum,
    genreInsights.totalCategorized,
    "Sum of genre counts must equal totalCategorized"
  );
  assert.equal(
    genreInsights.totalCategorized + genreInsights.totalUncategorized,
    songs.length,
    "Categorized + uncategorized must equal total songs"
  );
  console.log(
    `[PASS] Genre Insights: ${genreInsights.uniqueGenres} genres, ` +
      `${genreInsights.totalCategorized.toLocaleString()} categorized | ` +
      `Top=${genreInsights.stats[0].genre} (${genreInsights.stats[0].count.toLocaleString()} tracks, ${genreInsights.stats[0].percentage}%)`
  );

  // 5. Popularity Insights Verification
  const insights = computePopularityInsights(songs, 25);
  const bucketSum = insights.buckets.reduce((acc, b) => acc + b.count, 0);
  assert.equal(bucketSum, insights.totalWithScore, "Sum of 10 popularity buckets must equal totalWithScore");
  assert.equal(
    insights.tierCounts.high + insights.tierCounts.medium + insights.tierCounts.low,
    insights.totalWithScore,
    "Sum of popularity tiers must equal totalWithScore"
  );
  assert.equal(insights.topSongs.length, 25, "Top Popular Songs must return 25 ranked tracks");
  console.log(
    `[PASS] Popularity Insights: avg=${insights.averagePopularity}, max=${insights.highestPopularity}, ` +
      `high=${insights.tierCounts.high}, med=${insights.tierCounts.medium}, low=${insights.tierCounts.low}`
  );

  // 6. Album Collection Grouping (Album + Artist strict identity + Dominant Genre)
  const albumStore = buildAlbumCollection(songs);
  assert.ok(albumStore.albums.length > 40000, "Should group into 40,000+ unique (album, artist) entries");
  const albumsWithGenre = albumStore.albums.filter((a) => Boolean(a.genre)).length;
  assert.ok(albumsWithGenre > 35000, "Most albums should resolve a dominant genre");
  // Verify same album name by different artists are NOT merged
  const byAlbumTitle = new Map<string, Set<string>>();
  for (const a of albumStore.albums) {
    const titleKey = a.album.toLowerCase();
    let set = byAlbumTitle.get(titleKey);
    if (!set) {
      set = new Set();
      byAlbumTitle.set(titleKey, set);
    }
    set.add(a.artist.toLowerCase());
  }
  let sharedNameDiffArtistCount = 0;
  for (const artists of byAlbumTitle.values()) {
    if (artists.size >= 2) sharedNameDiffArtistCount++;
  }
  assert.ok(
    sharedNameDiffArtistCount > 100,
    "Identical album titles by different artists must remain distinct"
  );
  const topAlbums = sortAlbums(albumStore.albums, "tracks");
  console.log(
    `[PASS] Album Collection: ${albumStore.albums.length.toLocaleString()} unique (album+artist), ` +
      `${albumsWithGenre.toLocaleString()} with genre | ` +
      `Top album: "${topAlbums[0].album}" by ${topAlbums[0].artist} (${topAlbums[0].trackCount} tracks, ${topAlbums[0].genre})`
  );

  // 7. Binary Search Prefix Index across Name, Artist, Genre, and Subgenre
  const binary = new MusicBinarySearchIndex(songs);

  const nameRes = binary.search("blinding", 20);
  assert.equal(nameRes.algorithm, "binary");
  assert.ok(nameRes.matches.length > 0, "Binary Search must match song title prefix");

  const artistRes = binary.search("the weeknd", 20);
  assert.ok(artistRes.matches.length > 0, "Binary Search must match artist prefix");

  const genreRes = binary.search("jazz", 20);
  assert.ok(genreRes.matches.length > 0, "Binary Search must match genre prefix");

  const subGenreRes = binary.search("k-pop", 20);
  assert.ok(subGenreRes.matches.length > 0, "Binary Search must match subgenre prefix");

  // Verify deduplication across all 4 fields
  const uniqueIds = new Set(genreRes.matches.map((s) => s.idx));
  assert.equal(
    uniqueIds.size,
    genreRes.matches.length,
    "Binary Search results must not contain duplicate songs across fields"
  );

  // Verify empty and non-matching queries
  assert.equal(binary.search("   ", 20).totalMatches, 0);
  assert.equal(binary.search("zzzznotfoundprefix", 20).totalMatches, 0);

  console.log(
    `[PASS] Binary Search (Name/Artist/Genre/Subgenre) across 65,795 tracks: ` +
      `title=${nameRes.totalMatches} (${nameRes.executionTimeMs.toFixed(3)}ms), ` +
      `artist=${artistRes.totalMatches}, genre=${genreRes.totalMatches}, subgenre=${subGenreRes.totalMatches}`
  );

  // 8. Graph Playlist Generation (Weighted Adjacency List + Greedy Nearest Neighbor)
  const greedyGraph = generateSmartPlaylistGraph(songs, songs[0], {
    playlistLength: 10,
    metric: "euclidean",
  });
  assert.equal(greedyGraph.algorithm, "greedy-nearest-neighbor");
  assert.equal(greedyGraph.playlist.length, 10);
  assert.equal(greedyGraph.playlist[0].idx, songs[0].idx, "Seed song must be first in playlist");
  assert.equal(greedyGraph.nodes.length, 10);
  assert.equal(greedyGraph.edges.length, 9);
  assert.equal(
    new Set(greedyGraph.playlist.map((s) => s.idx)).size,
    10,
    "Smart Playlist must contain 10 distinct tracks"
  );
  console.log(
    `[PASS] Graph Greedy Nearest Neighbor across 65,795 tracks: ${greedyGraph.executionTimeMs.toFixed(2)} ms | ` +
      `Smoothness=${greedyGraph.smoothnessScore}%`
  );

  console.log(
    `\n[ALL GENRE DATASET TESTS PASSED] ${meta.sourceFile}: ${meta.exportedCount.toLocaleString()} rows, ` +
      `${meta.uniqueArtists.toLocaleString()} artists, ${meta.uniqueAlbums.toLocaleString()} albums, ` +
      `${meta.uniqueGenres} genres (${meta.minYear}–${meta.maxYear}).\n`
  );
}

main();
