import type { Song, SortDirection, SortFieldKey, SortResult } from "@/types/music";

/**
 * ============================================================================
 * MELODIFY SORTING ENGINE — MANUAL IMPLEMENTATIONS (NO Array.prototype.sort)
 * ============================================================================
 *
 * Implements two classic comparison-based O(N log N) sorting algorithms from scratch:
 *   1. Merge Sort  — Top-down divide-and-conquer, guaranteed stable O(N log N) worst-case.
 *   2. Quick Sort  — Iterative 3-way Dutch National Flag partitioning with median-of-three
 *                    pivot selection, resilient to duplicate values.
 *
 * Supports:
 *   - `popularity` (numeric 0..100 score from Music_enriched.csv)
 *   - `year`       (numeric YYYYMMDD parsed from release_date / year — never alphabetical)
 *   - All 8 numeric Spotify audio features
 *
 * Missing/null values are handled safely and always placed at the end regardless
 * of ascending/descending order.
 */

function extractNumericSortValue(song: Song, field: SortFieldKey): number | null {
  if (field === "popularity") return song.popularity;
  if (field === "year") return song.releaseDateNum;
  return song[field];
}

function compareNullableNumeric(
  a: number | null,
  b: number | null,
  direction: SortDirection
): number {
  if (a === null && b === null) return 0;
  if (a === null) return 1; // Always place missing values at the end
  if (b === null) return -1;
  return direction === "asc" ? a - b : b - a;
}

/**
 * ----------------------------------------------------------------------------
 * 1. MERGE SORT (Top-Down with Pre-Allocated Auxiliary Buffer)
 * ----------------------------------------------------------------------------
 * Time Complexity : O(N log N) Best / Average / Worst
 * Space Complexity: O(N) auxiliary buffer + O(log N) call stack
 * Stability       : Stable
 */
export function mergeSortSongs(
  songs: readonly Song[],
  feature: SortFieldKey,
  direction: SortDirection = "desc"
): SortResult {
  const start = performance.now();
  const n = songs.length;

  const arr: Song[] = new Array(n);
  const vals: Array<number | null> = new Array(n);
  for (let i = 0; i < n; i++) {
    arr[i] = songs[i];
    vals[i] = extractNumericSortValue(songs[i], feature);
  }

  const bufSongs: Song[] = new Array(n);
  const bufVals: Array<number | null> = new Array(n);
  let comparisons = 0;
  let merges = 0;

  function merge(left: number, mid: number, right: number): void {
    let i = left;
    let j = mid + 1;
    let k = left;

    while (i <= mid && j <= right) {
      comparisons++;
      const cmp = compareNullableNumeric(vals[i], vals[j], direction);
      if (cmp <= 0) {
        bufSongs[k] = arr[i];
        bufVals[k] = vals[i];
        i++;
      } else {
        bufSongs[k] = arr[j];
        bufVals[k] = vals[j];
        j++;
      }
      k++;
      merges++;
    }

    while (i <= mid) {
      bufSongs[k] = arr[i];
      bufVals[k] = vals[i];
      i++;
      k++;
      merges++;
    }

    while (j <= right) {
      bufSongs[k] = arr[j];
      bufVals[k] = vals[j];
      j++;
      k++;
      merges++;
    }

    for (let idx = left; idx <= right; idx++) {
      arr[idx] = bufSongs[idx];
      vals[idx] = bufVals[idx];
    }
  }

  function sortRange(left: number, right: number): void {
    if (left >= right) return;
    const mid = left + ((right - left) >> 1);
    sortRange(left, mid);
    sortRange(mid + 1, right);

    comparisons++;
    if (compareNullableNumeric(vals[mid], vals[mid + 1], direction) <= 0) {
      return;
    }

    merge(left, mid, right);
  }

  if (n > 1) {
    sortRange(0, n - 1);
  }

  const executionTimeMs = performance.now() - start;

  return {
    songs: arr,
    metrics: {
      algorithm: "merge",
      feature,
      direction,
      itemCount: n,
      comparisons,
      swapsOrMerges: merges,
      executionTimeMs,
    },
  };
}

/**
 * ----------------------------------------------------------------------------
 * 2. QUICK SORT (Iterative 3-Way Partitioning + Median-of-Three Pivot)
 * ----------------------------------------------------------------------------
 * Time Complexity : O(N log N) avg, O(N) on heavy duplicates (popularity/year!)
 * Space Complexity: O(log N) explicit stack frames
 */
export function quickSortSongs(
  songs: readonly Song[],
  feature: SortFieldKey,
  direction: SortDirection = "desc"
): SortResult {
  const start = performance.now();
  const n = songs.length;

  const arr: Song[] = new Array(n);
  const vals: Array<number | null> = new Array(n);
  for (let i = 0; i < n; i++) {
    arr[i] = songs[i];
    vals[i] = extractNumericSortValue(songs[i], feature);
  }

  let comparisons = 0;
  let swaps = 0;

  function swap(i: number, j: number): void {
    if (i === j) return;
    const tmpS = arr[i];
    arr[i] = arr[j];
    arr[j] = tmpS;
    const tmpV = vals[i];
    vals[i] = vals[j];
    vals[j] = tmpV;
    swaps++;
  }

  function insertionSortSubrange(low: number, high: number): void {
    for (let i = low + 1; i <= high; i++) {
      const keySong = arr[i];
      const keyVal = vals[i];
      let j = i - 1;
      while (j >= low) {
        comparisons++;
        if (compareNullableNumeric(vals[j], keyVal, direction) > 0) {
          arr[j + 1] = arr[j];
          vals[j + 1] = vals[j];
          swaps++;
          j--;
        } else {
          break;
        }
      }
      arr[j + 1] = keySong;
      vals[j + 1] = keyVal;
    }
  }

  function medianOfThreeIndex(low: number, mid: number, high: number): number {
    const a = vals[low];
    const b = vals[mid];
    const c = vals[high];
    comparisons += 2;
    const ab = compareNullableNumeric(a, b, direction);
    const bc = compareNullableNumeric(b, c, direction);
    const ac = compareNullableNumeric(a, c, direction);
    if ((ab <= 0 && bc <= 0) || (bc >= 0 && ab >= 0)) return mid;
    if ((ab >= 0 && ac <= 0) || (ac >= 0 && ab <= 0)) return low;
    return high;
  }

  if (n > 1) {
    const stackLow: number[] = [0];
    const stackHigh: number[] = [n - 1];

    while (stackLow.length > 0) {
      const low = stackLow.pop()!;
      const high = stackHigh.pop()!;

      if (high - low <= 16) {
        insertionSortSubrange(low, high);
        continue;
      }

      const mid = low + ((high - low) >> 1);
      const pivotIdx = medianOfThreeIndex(low, mid, high);
      swap(low, pivotIdx);

      const pivotVal = vals[low];
      let lt = low;
      let i = low + 1;
      let gt = high;

      while (i <= gt) {
        comparisons++;
        const cmp = compareNullableNumeric(vals[i], pivotVal, direction);
        if (cmp < 0) {
          swap(lt, i);
          lt++;
          i++;
        } else if (cmp > 0) {
          swap(i, gt);
          gt--;
        } else {
          i++;
        }
      }

      const leftSize = lt - 1 - low;
      const rightSize = high - (gt + 1);
      if (leftSize > rightSize) {
        if (low < lt - 1) {
          stackLow.push(low);
          stackHigh.push(lt - 1);
        }
        if (gt + 1 < high) {
          stackLow.push(gt + 1);
          stackHigh.push(high);
        }
      } else {
        if (gt + 1 < high) {
          stackLow.push(gt + 1);
          stackHigh.push(high);
        }
        if (low < lt - 1) {
          stackLow.push(low);
          stackHigh.push(lt - 1);
        }
      }
    }
  }

  const executionTimeMs = performance.now() - start;

  return {
    songs: arr,
    metrics: {
      algorithm: "quick",
      feature,
      direction,
      itemCount: n,
      comparisons,
      swapsOrMerges: swaps,
      executionTimeMs,
    },
  };
}

/**
 * Generic Stable Merge Sort helper for string keys (Binary Search index).
 * Time Complexity: O(N log N), Space Complexity: O(N)
 */
export function mergeSortByStringKey<T>(
  items: readonly T[],
  getKey: (item: T) => string
): T[] {
  const n = items.length;
  const arr: T[] = new Array(n);
  const keys: string[] = new Array(n);
  for (let i = 0; i < n; i++) {
    arr[i] = items[i];
    keys[i] = getKey(items[i]);
  }

  const bufArr: T[] = new Array(n);
  const bufKeys: string[] = new Array(n);

  function sort(left: number, right: number): void {
    if (left >= right) return;
    const mid = left + ((right - left) >> 1);
    sort(left, mid);
    sort(mid + 1, right);

    let i = left;
    let j = mid + 1;
    let k = left;

    while (i <= mid && j <= right) {
      if (keys[i] <= keys[j]) {
        bufArr[k] = arr[i];
        bufKeys[k] = keys[i];
        i++;
      } else {
        bufArr[k] = arr[j];
        bufKeys[k] = keys[j];
        j++;
      }
      k++;
    }

    while (i <= mid) {
      bufArr[k] = arr[i];
      bufKeys[k] = keys[i];
      i++;
      k++;
    }

    while (j <= right) {
      bufArr[k] = arr[j];
      bufKeys[k] = keys[j];
      j++;
      k++;
    }

    for (let idx = left; idx <= right; idx++) {
      arr[idx] = bufArr[idx];
      keys[idx] = bufKeys[idx];
    }
  }

  if (n > 1) {
    sort(0, n - 1);
  }
  return arr;
}

/**
 * Generic Stable Merge Sort with custom comparator (used for Album sorting & Top Songs).
 * Time Complexity: O(N log N), Space Complexity: O(N)
 */
export function mergeSortGeneric<T>(
  items: readonly T[],
  compareFn: (a: T, b: T) => number
): T[] {
  const n = items.length;
  const arr: T[] = new Array(n);
  for (let i = 0; i < n; i++) arr[i] = items[i];
  const buf: T[] = new Array(n);

  function sort(left: number, right: number): void {
    if (left >= right) return;
    const mid = left + ((right - left) >> 1);
    sort(left, mid);
    sort(mid + 1, right);

    if (compareFn(arr[mid], arr[mid + 1]) <= 0) return;

    let i = left;
    let j = mid + 1;
    let k = left;

    while (i <= mid && j <= right) {
      if (compareFn(arr[i], arr[j]) <= 0) {
        buf[k++] = arr[i++];
      } else {
        buf[k++] = arr[j++];
      }
    }
    while (i <= mid) buf[k++] = arr[i++];
    while (j <= right) buf[k++] = arr[j++];
    for (let idx = left; idx <= right; idx++) arr[idx] = buf[idx];
  }

  if (n > 1) sort(0, n - 1);
  return arr;
}
