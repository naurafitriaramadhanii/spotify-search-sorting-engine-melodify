import type { Song, SortDirection, SortFieldKey, SortResult } from "@/types/music";

/**
 * ============================================================================
 * ALGORITMA SORTING MANUAL (SIMPLE & BASIC — TANPA Array.prototype.sort)
 * ============================================================================
 * 1. Merge Sort : Divide & Conquer klasik — O(N log N)
 * 2. Quick Sort : Partition klasik (less / equal / greater) — O(N log N) rata-rata
 */

// Ambil nilai angka yang akan diurutkan (popularity, releaseDateNum, atau fitur audio)
function getSortValue(song: Song, field: SortFieldKey): number | null {
  if (field === "popularity") return song.popularity;
  if (field === "year") return song.releaseDateNum;
  return song[field];
}

// Bandingkan dua nilai angka secara aman (nilai kosong/null selalu diletakkan di akhir)
function compareValues(
  a: number | null,
  b: number | null,
  direction: SortDirection
): number {
  if (a === null && b === null) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return direction === "asc" ? a - b : b - a;
}

/**
 * ----------------------------------------------------------------------------
 * 1. MERGE SORT (Rekursif Divide & Conquer Klasik)
 * ----------------------------------------------------------------------------
 * Kompleksitas Waktu : O(N log N)
 * Kompleksitas Ruang : O(N)
 */
export function mergeSortSongs(
  songs: readonly Song[],
  feature: SortFieldKey,
  direction: SortDirection = "desc"
): SortResult {
  const start = performance.now();
  let comparisons = 0;
  let merges = 0;

  function merge(left: Song[], right: Song[]): Song[] {
    const result: Song[] = [];
    let i = 0;
    let j = 0;

    while (i < left.length && j < right.length) {
      comparisons++;
      const cmp = compareValues(
        getSortValue(left[i], feature),
        getSortValue(right[j], feature),
        direction
      );

      if (cmp <= 0) {
        result.push(left[i]);
        i++;
      } else {
        result.push(right[j]);
        j++;
      }
      merges++;
    }

    while (i < left.length) {
      result.push(left[i]);
      i++;
      merges++;
    }

    while (j < right.length) {
      result.push(right[j]);
      j++;
      merges++;
    }

    return result;
  }

  function sort(list: Song[]): Song[] {
    if (list.length <= 1) return list;

    const mid = Math.floor(list.length / 2);
    const left = sort(list.slice(0, mid));
    const right = sort(list.slice(mid));

    return merge(left, right);
  }

  const sorted = sort(songs.slice());
  const executionTimeMs = performance.now() - start;

  return {
    songs: sorted,
    metrics: {
      algorithm: "merge",
      feature,
      direction,
      itemCount: songs.length,
      comparisons,
      swapsOrMerges: merges,
      executionTimeMs,
    },
  };
}

/**
 * ----------------------------------------------------------------------------
 * 2. QUICK SORT (Partition Klasik: less / equal / greater)
 * ----------------------------------------------------------------------------
 * Kompleksitas Waktu : O(N log N) rata-rata, O(N) jika banyak nilai sama
 * Kompleksitas Ruang : O(N)
 */
export function quickSortSongs(
  songs: readonly Song[],
  feature: SortFieldKey,
  direction: SortDirection = "desc"
): SortResult {
  const start = performance.now();
  let comparisons = 0;
  let moves = 0;

  function sort(list: Song[]): Song[] {
    if (list.length <= 1) return list;

    // Pilih elemen tengah sebagai pivot
    const mid = Math.floor(list.length / 2);
    const pivotValue = getSortValue(list[mid], feature);

    const less: Song[] = [];
    const equal: Song[] = [];
    const greater: Song[] = [];

    for (let i = 0; i < list.length; i++) {
      comparisons++;
      const cmp = compareValues(
        getSortValue(list[i], feature),
        pivotValue,
        direction
      );

      if (cmp < 0) {
        less.push(list[i]);
      } else if (cmp > 0) {
        greater.push(list[i]);
      } else {
        equal.push(list[i]);
      }
      moves++;
    }

    return [...sort(less), ...equal, ...sort(greater)];
  }

  const sorted = sort(songs.slice());
  const executionTimeMs = performance.now() - start;

  return {
    songs: sorted,
    metrics: {
      algorithm: "quick",
      feature,
      direction,
      itemCount: songs.length,
      comparisons,
      swapsOrMerges: moves,
      executionTimeMs,
    },
  };
}

/**
 * Helper Merge Sort sederhana untuk tipe data umum (dipakai untuk Album & Top Songs).
 * Kompleksitas Waktu : O(N log N)
 * Kompleksitas Ruang : O(N)
 */
export function mergeSortGeneric<T>(
  items: readonly T[],
  compareFn: (a: T, b: T) => number
): T[] {
  function merge(left: T[], right: T[]): T[] {
    const result: T[] = [];
    let i = 0;
    let j = 0;

    while (i < left.length && j < right.length) {
      if (compareFn(left[i], right[j]) <= 0) {
        result.push(left[i]);
        i++;
      } else {
        result.push(right[j]);
        j++;
      }
    }

    while (i < left.length) {
      result.push(left[i]);
      i++;
    }

    while (j < right.length) {
      result.push(right[j]);
      j++;
    }

    return result;
  }

  function sort(list: T[]): T[] {
    if (list.length <= 1) return list;
    const mid = Math.floor(list.length / 2);
    return merge(sort(list.slice(0, mid)), sort(list.slice(mid)));
  }

  return sort(items.slice());
}

/**
 * Helper Merge Sort sederhana berdasarkan key string (untuk indeks Binary Search).
 * Kompleksitas Waktu : O(N log N)
 */
export function mergeSortByStringKey<T>(
  items: readonly T[],
  getKey: (item: T) => string
): T[] {
  return mergeSortGeneric(items, (a, b) => {
    const ka = getKey(a);
    const kb = getKey(b);
    if (ka < kb) return -1;
    if (ka > kb) return 1;
    return 0;
  });
}
