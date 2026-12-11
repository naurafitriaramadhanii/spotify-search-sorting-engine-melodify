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
 * ANALITIK POPULARITAS & PENGELOMPOKAN ALBUM (SIMPLE & BASIC)
 * ============================================================================
 * 1. computePopularityInsights : Hitung rata-rata, tertinggi, median, distribusi
 *                                10 rentang skor, dan Top Popular Songs — O(N)
 * 2. buildAlbumCollection      : Kelompokkan lagu berdasarkan (album + artist)
 *                                menggunakan Map sederhana — O(N)
 * 3. sortAlbums                : Urutkan album dengan Merge Sort manual — O(M log M)
 */

export function computePopularityInsights(
  songs: readonly Song[],
  topCount = 25
): PopularityInsights {
  // Hitung frekuensi tiap skor popularitas 0..100
  const freq: number[] = new Array(101).fill(0);
  let totalWithScore = 0;
  let sum = 0;
  let highest = 0;
  let lowest = 100;

  let highTier = 0; // 70 - 100
  let mediumTier = 0; // 40 - 69
  let lowTier = 0; // 0 - 39

  const highCandidates: Song[] = [];

  for (let i = 0; i < songs.length; i++) {
    const pop = songs[i].popularity;
    if (pop === null) continue;

    const score = Math.max(0, Math.min(100, Math.round(pop)));
    freq[score]++;
    totalWithScore++;
    sum += score;

    if (score > highest) highest = score;
    if (score < lowest) lowest = score;

    if (score >= 70) highTier++;
    else if (score >= 40) mediumTier++;
    else lowTier++;

    if (score >= 88) {
      highCandidates.push(songs[i]);
    }
  }

  // Ambil Top Popular Songs memakai Merge Sort manual
  const pool =
    highCandidates.length >= topCount ? highCandidates : songs.slice();
  const sortedTop = mergeSortGeneric(pool, (a, b) => {
    const diff = (b.popularity ?? -1) - (a.popularity ?? -1);
    if (diff !== 0) return diff;
    const coverDiff = (b.img ? 1 : 0) - (a.img ? 1 : 0);
    if (coverDiff !== 0) return coverDiff;
    return (b.releaseDateNum ?? 0) - (a.releaseDateNum ?? 0);
  });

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

  // Hitung median dari tabel frekuensi skor 0..100
  let median = 0;
  if (totalWithScore > 0) {
    const half = Math.floor(totalWithScore / 2);
    let countSoFar = 0;
    for (let score = 0; score <= 100; score++) {
      countSoFar += freq[score];
      if (countSoFar > half) {
        median = score;
        break;
      }
    }
  }

  // Bentuk 10 bucket distribusi: 0-9, 10-19, ..., 90-100
  const buckets: PopularityBucket[] = [];
  for (let b = 0; b < 10; b++) {
    const min = b * 10;
    const max = b === 9 ? 100 : min + 9;
    let count = 0;
    for (let s = min; s <= max; s++) {
      count += freq[s];
    }
    const percentage =
      totalWithScore > 0
        ? Math.round((count / totalWithScore) * 1000) / 10
        : 0;
    buckets.push({ label: `${min}–${max}`, min, max, count, percentage });
  }

  return {
    totalWithScore,
    averagePopularity:
      totalWithScore > 0 ? Math.round((sum / totalWithScore) * 10) / 10 : 0,
    highestPopularity: totalWithScore > 0 ? highest : 0,
    lowestPopularity: totalWithScore > 0 ? lowest : 0,
    medianPopularity: median,
    buckets,
    tierCounts: { high: highTier, medium: mediumTier, low: lowTier },
    topSongs,
  };
}

export interface AlbumIndexStore {
  albums: AlbumSummary[];
  trackIndicesByAlbumId: Map<string, number[]>;
  albumById: Map<string, AlbumSummary>;
}

/**
 * Kelompokkan lagu berdasarkan gabungan (album + artist) agar album dengan judul
 * sama dari artis berbeda tidak pernah tergabung.
 */
export function buildAlbumCollection(songs: readonly Song[]): AlbumIndexStore {
  interface AlbumGroup {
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

  const groups = new Map<string, AlbumGroup>();

  for (let i = 0; i < songs.length; i++) {
    const song = songs[i];
    const albumName = song.album.trim();
    if (!albumName) continue;

    const artistName = song.artist.trim() || "Unknown Artist";
    const id = `${albumName.toLowerCase()}||${artistName.toLowerCase()}`;

    let group = groups.get(id);
    if (!group) {
      group = {
        id,
        album: albumName,
        artist: artistName,
        img: song.img || "",
        trackIndices: [i],
        year: song.year,
        releaseDate: song.release_date,
        releaseDateNum: song.releaseDateNum ?? 0,
        popSum: song.popularity ?? 0,
        popCount: song.popularity !== null ? 1 : 0,
        maxPop: song.popularity,
      };
      groups.set(id, group);
    } else {
      group.trackIndices.push(i);
      if (!group.img && song.img) group.img = song.img;

      if (song.releaseDateNum !== null && song.releaseDateNum > group.releaseDateNum) {
        group.releaseDateNum = song.releaseDateNum;
        group.year = song.year;
        group.releaseDate = song.release_date;
      }

      if (song.popularity !== null) {
        group.popSum += song.popularity;
        group.popCount++;
        if (group.maxPop === null || song.popularity > group.maxPop) {
          group.maxPop = song.popularity;
        }
      }
    }
  }

  const albums: AlbumSummary[] = [];
  const trackIndicesByAlbumId = new Map<string, number[]>();
  const albumById = new Map<string, AlbumSummary>();

  groups.forEach((g) => {
    const summary: AlbumSummary = {
      id: g.id,
      album: g.album,
      artist: g.artist,
      img: g.img,
      trackCount: g.trackIndices.length,
      year: g.year,
      releaseDate: g.releaseDate,
      avgPopularity:
        g.popCount > 0 ? Math.round((g.popSum / g.popCount) * 10) / 10 : null,
      maxPopularity: g.maxPop,
    };
    albums.push(summary);
    trackIndicesByAlbumId.set(g.id, g.trackIndices);
    albumById.set(g.id, summary);
  });

  return { albums, trackIndicesByAlbumId, albumById };
}

/**
 * Urutkan daftar album menggunakan Merge Sort manual.
 */
export function sortAlbums(
  albums: readonly AlbumSummary[],
  sortKey: AlbumSortKey
): AlbumSummary[] {
  return mergeSortGeneric(albums, (a, b) => {
    if (sortKey === "tracks") {
      if (b.trackCount !== a.trackCount) return b.trackCount - a.trackCount;
      return (b.avgPopularity ?? -1) - (a.avgPopularity ?? -1);
    }
    if (sortKey === "popularity") {
      return (b.avgPopularity ?? -1) - (a.avgPopularity ?? -1);
    }
    if (sortKey === "newest") {
      return (b.year ?? -1) - (a.year ?? -1);
    }
    return (a.year ?? 9999) - (b.year ?? 9999);
  });
}
