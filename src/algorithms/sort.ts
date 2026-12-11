import type { AudioFeatureKey, Song, SortDirection, SortResult } from "@/types/music";

/**
 * ============================================================================
 * MELODIFY SORTING ENGINE — MANUAL IMPLEMENTATIONS (NO Array.prototype.sort)
 * ============================================================================
 *
 * Implements two classic comparison-based O(N log N) sorting algorithms from scratch:
 *   1. Merge Sort  — Top-down divide-and-conquer, guaranteed stable O(N log N) worst-case.
 *   2. Quick Sort  — Iterative 3-way Dutch National Flag partitioning with median-of-three
 *                    pivot selection, resilient to duplicate audio feature values.
 *
 * Both algorithms instrument exact comparison counts, swap/merge operations, and
 * high-resolution millisecond latency for live UI display & Algo Benchmark comparisons.
 */

function compareValues(a: number, b: number, direction: SortDirection): number {
  return direction === "asc" ? a - b : b - a;
}

/**
 * ----------------------------------------------------------------------------
 * 1. MERGE SORT (Top-Down with Pre-Allocated Auxiliary Buffer)
 * ----------------------------------------------------------------------------
 * Time Complexity:
 *   - Best Case   : O(N log N)
 *   - Average Case: O(N log N)
 *   - Worst Case  : O(N log N)
 * Space Complexity:
 *   - O(N) auxiliary buffer (allocated once, reused across all recursion levels)
 *   - O(log N) recursion call stack
 * Stability:
 *   - Stable (preserves relative order of tracks with equal audio feature values)
 */
export function mergeSortSongs(
  songs: readonly Song[],
  feature: AudioFeatureKey,
  direction: SortDirection = "desc"
): SortResult {
  const start = performance.now();
  const n = songs.length;

  // Work on a shallow copy so the original dataset array remains immutable
  const arr: Song[] = new Array(n);
  for (let i = 0; i < n; i++) {
    arr[i] = songs[i];
  }

  const buffer: Song[] = new Array(n);
  let comparisons = 0;
  let merges = 0;

  function merge(left: number, mid: number, right: number): void {
    let i = left;
    let j = mid + 1;
    let k = left;

    while (i <= mid && j <= right) {
      comparisons++;
      const cmp = compareValues(arr[i][feature], arr[j][feature], direction);
      if (cmp <= 0) {
        buffer[k++] = arr[i++];
      } else {
        buffer[k++] = arr[j++];
      }
      merges++;
    }

    while (i <= mid) {
      buffer[k++] = arr[i++];
      merges++;
    }

    while (j <= right) {
      buffer[k++] = arr[j++];
      merges++;
    }

    for (let idx = left; idx <= right; idx++) {
      arr[idx] = buffer[idx];
    }
  }

  function sortRange(left: number, right: number): void {
    if (left >= right) return;
    const mid = left + ((right - left) >> 1);
    sortRange(left, mid);
    sortRange(mid + 1, right);

    // Optimization: skip merge if subarrays are already ordered
    comparisons++;
    if (compareValues(arr[mid][feature], arr[mid + 1][feature], direction) <= 0) {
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
 * Why 3-Way Partitioning?
 *   Spotify audio features (especially `instrumentalness = 0.0` or rounded 3-decimal
 *   values) contain heavy key duplication. Standard 2-way Quick Sort degrades toward
 *   O(N^2) on duplicate keys, whereas Bentley-McIlroy 3-way partitioning groups equal
 *   keys in a single pass and achieves O(N) on uniform keys.
 *
 * Time Complexity:
 *   - Best Case   : O(N) on many duplicate keys / O(N log N) distinct keys
 *   - Average Case: O(N log N)
 *   - Worst Case  : O(N^2) theoretical (mitigated in practice by median-of-three pivot)
 * Space Complexity:
 *   - O(log N) explicit stack frames (always pushes larger partition first)
 * Stability:
 *   - Unstable (in-place swaps)
 */
export function quickSortSongs(
  songs: readonly Song[],
  feature: AudioFeatureKey,
  direction: SortDirection = "desc"
): SortResult {
  const start = performance.now();
  const n = songs.length;

  const arr: Song[] = new Array(n);
  for (let i = 0; i < n; i++) {
    arr[i] = songs[i];
  }

  let comparisons = 0;
  let swaps = 0;

  function swap(i: number, j: number): void {
    if (i === j) return;
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
    swaps++;
  }

  // Insertion sort cutoff for tiny subarrays (size <= 16) reduces partition overhead
  function insertionSortSubrange(low: number, high: number): void {
    for (let i = low + 1; i <= high; i++) {
      const keySong = arr[i];
      const keyVal = keySong[feature];
      let j = i - 1;
      while (j >= low) {
        comparisons++;
        if (compareValues(arr[j][feature], keyVal, direction) > 0) {
          arr[j + 1] = arr[j];
          swaps++;
          j--;
        } else {
          break;
        }
      }
      arr[j + 1] = keySong;
    }
  }

  function medianOfThreeIndex(low: number, mid: number, high: number): number {
    const a = arr[low][feature];
    const b = arr[mid][feature];
    const c = arr[high][feature];
    comparisons += 2;
    if ((a <= b && b <= c) || (c <= b && b <= a)) return mid;
    if ((b <= a && a <= c) || (c <= a && a <= b)) return low;
    return high;
  }

  if (n > 1) {
    // Explicit stack storing [low, high] bounds to avoid call-stack overflow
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

      const pivotVal = arr[low][feature];
      let lt = low; // arr[low..lt-1] < pivot (in target order)
      let i = low + 1; // arr[lt..i-1] == pivot
      let gt = high; // arr[gt+1..high] > pivot

      while (i <= gt) {
        comparisons++;
        const cmp = compareValues(arr[i][feature], pivotVal, direction);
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

      // Push larger partition first so stack depth remains O(log N)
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
 * Generic Merge Sort helper for string-keyed index entries (used by Binary Search index
 * so even index construction avoids built-in Array.prototype.sort).
 *
 * Time Complexity : O(N log N)
 * Space Complexity: O(N)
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
