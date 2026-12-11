import type {
  AlbumSortKey,
  AlbumSummary,
  PopularityBucket,
  PopularityInsights,
  Song,
} from "@/types/music";
import { mergeSortGeneric } from "./sort";

/**
 * ============================================================================
 * MELODIFY ENRICHED DATASET ANALYTICS (POPULARITY & ALBUM COLLECTION)
 * ============================================================================
 * Computes exact statistics across all 65,795 tracks of Music_enriched.csv
 * using single-pass O(N) aggregation and manual Merge Sort.
 */

/**
 * Computes exact popularity distribution (10 score buckets), summary metrics
 * (average, highest, lowest, median), 3-tier counts, and ranked Top Popular Songs.
 *
 * Time Complexity : O(N + K log K) where N = 65,795, K = top songs
 * Space Complexity: O(1) histogram + O(K) top songs
 */
export function computePopularityInsights(
  songs: readonly Song[],
  topCount = 25
): PopularityInsights {
  // Exact frequency array for integer popularity 0..100 -> O(1) median & buckets!
  const scoreFreq = new Uint32Array(101);
  let totalWithScore = 0;
  let scoreSum = 0;
  let highestPopularity = 0;
  let lowestPopularity = 100;

  let highTier = 0; // 70..100
  let mediumTier = 0; // 40..69
  let lowTier = 0; // 0..39

  // Collect high-popularity candidates (>= 85 first; fallback to all if needed)
  const topCandidates: Song[] = [];

  for (let i = 0; i < songs.length; i++) {
    const s = songs[i];
    const pop = s.popularity;
    if (pop === null || !Number.isFinite(pop)) continue;
    const clamped = Math.max(0, Math.min(100, Math.round(pop)));

    scoreFreq[clamped]++;
    totalWithScore++;
    scoreSum += clamped;
    if (clamped > highestPopularity) highestPopularity = clamped;
    if (clamped < lowestPopularity) lowestPopularity = clamped;

    if (clamped >= 70) highTier++;
    else if (clamped >= 40) mediumTier++;
    else lowTier++;

    if (clamped >= 88) {
      topCandidates.push(s);
    }
  }

  // Fallback in case a smaller subset has fewer tracks >= 88
  const pool =
    topCandidates.length >= topCount
      ? topCandidates
      : songs.slice(0, songs.length);

  // Sort top candidates by popularity desc, preferring tracks with cover art & newer release on ties
  const sortedTop = mergeSortGeneric(pool, (a, b) => {
    const pa = a.popularity ?? -1;
    const pb = b.popularity ?? -1;
    if (pb !== pa) return pb - pa;
    const ia = a.img ? 1 : 0;
    const ib = b.img ? 1 : 0;
    if (ib !== ia) return ib - ia;
    return (b.releaseDateNum ?? 0) - (a.releaseDateNum ?? 0);
  });

  // Deduplicate exact name+artist in Top Popular display list
  const topSongs: Song[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < sortedTop.length && topSongs.length < topCount; i++) {
    const s = sortedTop[i];
    const key = `${s.name.toLowerCase()}||${s.artist.toLowerCase()}`;
    if (!seen.has(key)) {
      seen.add(key);
      topSongs.push(s);
    }
  }

  // Exact median from frequency array in O(101)
  let medianPopularity = 0;
  if (totalWithScore > 0) {
    const midTarget = Math.floor(totalWithScore / 2);
    let running = 0;
    for (let score = 0; score <= 100; score++) {
      running += scoreFreq[score];
      if (running > midTarget) {
        medianPopularity = score;
        break;
      }
    }
  }

  // Build 10 clean score distribution buckets: 0-9, 10-19, ..., 90-100
  const buckets: PopularityBucket[] = [];
  for (let b = 0; b < 10; b++) {
    const min = b * 10;
    const max = b === 9 ? 100 : min + 9;
    let count = 0;
    for (let s = min; s <= max; s++) {
      count += scoreFreq[s];
    }
    const percentage =
      totalWithScore > 0
        ? Math.round((count / totalWithScore) * 1000) / 10
        : 0;
    buckets.push({
      label: `${min}–${max}`,
      min,
      max,
      count,
      percentage,
    });
  }

  return {
    totalWithScore,
    averagePopularity:
      totalWithScore > 0
        ? Math.round((scoreSum / totalWithScore) * 10) / 10
        : 0,
    highestPopularity: totalWithScore > 0 ? highestPopularity : 0,
    lowestPopularity: totalWithScore > 0 ? lowestPopularity : 0,
    medianPopularity,
    buckets,
    tierCounts: {
      high: highTier,
      medium: mediumTier,
      low: lowTier,
    },
    topSongs,
  };
}

export interface AlbumIndexStore {
  albums: AlbumSummary[];
  trackIndicesByAlbumId: Map<string, number[]>;
  albumById: Map<string, AlbumSummary>;
}

/**
 * Groups tracks strictly by composite key `(album, artist)` so albums sharing
 * the same title by different artists are NEVER merged.
 *
 * Time Complexity : O(N)
 * Space Complexity: O(N)
 */
export function buildAlbumCollection(songs: readonly Song[]): AlbumIndexStore {
  interface MutableAlbumAcc {
    id: string;
    album: string;
    artist: string;
    img: string;
    trackIndices: number[];
    year: number | null;
    releaseDate: string;
    releaseDateNum: number;
    popSum: number;
    popCount: number;
    maxPop: number | null;
  }

  const accMap = new Map<string, MutableAlbumAcc>();

  for (let i = 0; i < songs.length; i++) {
    const s = songs[i];
    const albumName = s.album.trim();
    if (!albumName) continue;

    // Respect artist identity: use empty artist fallback token only when artist is truly missing
    const artistDisplay = s.artist.trim() || "Unknown Artist";
    const id = `${albumName.toLowerCase()}||${artistDisplay.toLowerCase()}`;

    let acc = accMap.get(id);
    if (!acc) {
      acc = {
        id,
        album: albumName,
        artist: artistDisplay,
        img: s.img || "",
        trackIndices: [i],
        year: s.year,
        releaseDate: s.release_date,
        releaseDateNum: s.releaseDateNum ?? 0,
        popSum: s.popularity !== null ? s.popularity : 0,
        popCount: s.popularity !== null ? 1 : 0,
        maxPop: s.popularity,
      };
      accMap.set(id, acc);
    } else {
      acc.trackIndices.push(i);
      if (!acc.img && s.img) {
        acc.img = s.img;
      }
      if (s.releaseDateNum !== null && s.releaseDateNum > acc.releaseDateNum) {
        acc.releaseDateNum = s.releaseDateNum;
        acc.year = s.year;
        acc.releaseDate = s.release_date;
      } else if (acc.year === null && s.year !== null) {
        acc.year = s.year;
        acc.releaseDate = s.release_date;
      }
      if (s.popularity !== null) {
        acc.popSum += s.popularity;
        acc.popCount++;
        if (acc.maxPop === null || s.popularity > acc.maxPop) {
          acc.maxPop = s.popularity;
        }
      }
    }
  }

  const albums: AlbumSummary[] = [];
  const trackIndicesByAlbumId = new Map<string, number[]>();
  const albumById = new Map<string, AlbumSummary>();

  accMap.forEach((acc) => {
    const summary: AlbumSummary = {
      id: acc.id,
      album: acc.album,
      artist: acc.artist,
      img: acc.img,
      trackCount: acc.trackIndices.length,
      year: acc.year,
      releaseDate: acc.releaseDate,
      avgPopularity:
        acc.popCount > 0
          ? Math.round((acc.popSum / acc.popCount) * 10) / 10
          : null,
      maxPopularity: acc.maxPop,
    };
    albums.push(summary);
    trackIndicesByAlbumId.set(acc.id, acc.trackIndices);
    albumById.set(acc.id, summary);
  });

  return {
    albums,
    trackIndicesByAlbumId,
    albumById,
  };
}

/**
 * Sorts albums cleanly using our manual Merge Sort according to `AlbumSortKey`.
 */
export function sortAlbums(
  albums: readonly AlbumSummary[],
  sortKey: AlbumSortKey
): AlbumSummary[] {
  return mergeSortGeneric(albums, (a, b) => {
    if (sortKey === "tracks") {
      if (b.trackCount !== a.trackCount) return b.trackCount - a.trackCount;
      const imgDiff = (b.img ? 1 : 0) - (a.img ? 1 : 0);
      if (imgDiff !== 0) return imgDiff;
      return (b.avgPopularity ?? -1) - (a.avgPopularity ?? -1);
    }

    if (sortKey === "popularity") {
      const pa = a.avgPopularity ?? -1;
      const pb = b.avgPopularity ?? -1;
      if (pb !== pa) return pb - pa;
      return b.trackCount - a.trackCount;
    }

    if (sortKey === "newest") {
      const ya = a.year ?? -1;
      const yb = b.year ?? -1;
      if (yb !== ya) return yb - ya;
      return b.trackCount - a.trackCount;
    }

    // oldest
    const ya = a.year ?? Number.MAX_SAFE_INTEGER;
    const yb = b.year ?? Number.MAX_SAFE_INTEGER;
    if (ya !== yb) return ya - yb;
    return b.trackCount - a.trackCount;
  });
}
