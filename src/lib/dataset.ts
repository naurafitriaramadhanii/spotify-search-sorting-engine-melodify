import type { CompactDatasetPayload, DatasetMeta, Song } from "@/types/music";

/**
 * Parses an ISO release_date string ("YYYY-MM-DD", "YYYY-MM", or "YYYY")
 * plus optional numeric year into a comparable YYYYMMDD integer for strict
 * chronological sorting (never string-alphabetical sorting).
 */
export function parseReleaseDateNumeric(
  releaseDate: string,
  year: number | null
): number | null {
  if (releaseDate) {
    const parts = releaseDate.split("-");
    const y = parseInt(parts[0] || "", 10);
    if (Number.isFinite(y) && y >= 1800 && y <= 2035) {
      const m = parts[1] ? parseInt(parts[1], 10) : 1;
      const d = parts[2] ? parseInt(parts[2], 10) : 1;
      const safeM = Number.isFinite(m) && m >= 1 && m <= 12 ? m : 1;
      const safeD = Number.isFinite(d) && d >= 1 && d <= 31 ? d : 1;
      return y * 10000 + safeM * 100 + safeD;
    }
  }
  if (year !== null && Number.isFinite(year)) {
    return year * 10000 + 101;
  }
  return null;
}

/**
 * Hydrates the compact dictionary-encoded payload (`public/data/tracks.min.json`)
 * back into 65,795 typed `Song` objects safely preserving null values.
 *
 * Time Complexity : O(N)
 * Space Complexity: O(N)
 */
export function hydrateCompactDataset(payload: CompactDatasetPayload): {
  meta: DatasetMeta;
  songs: Song[];
} {
  const { meta, artists, albums, tracks } = payload;
  const imgPrefix = meta.imgPrefix;
  const previewPrefix = meta.previewPrefix;
  const previewSuffix = meta.previewSuffix;

  const songs: Song[] = new Array(tracks.length);
  for (let i = 0; i < tracks.length; i++) {
    const t = tracks[i];
    const name = t[1];
    const artistIdx = t[2];
    const albumIdx = t[3];
    const imgHash = t[4];
    const prevHash = t[5];
    const year = t[16];
    const releaseDate = t[17];

    const artist = artistIdx >= 0 ? artists[artistIdx] ?? "" : "";
    const album =
      albumIdx === -2
        ? name
        : albumIdx >= 0
        ? albums[albumIdx] ?? ""
        : "";

    songs[i] = {
      idx: i,
      spotify_id: t[0],
      name,
      artist,
      album,
      img: imgHash
        ? imgHash.startsWith("http")
          ? imgHash
          : `${imgPrefix}${imgHash}`
        : "",
      preview: prevHash
        ? prevHash.startsWith("http")
          ? prevHash
          : prevHash.includes("?")
          ? `${previewPrefix}${prevHash}`
          : `${previewPrefix}${prevHash}${previewSuffix}`
        : "",
      danceability: t[6],
      energy: t[7],
      loudness: t[8],
      speechiness: t[9],
      acousticness: t[10],
      instrumentalness: t[11],
      liveness: t[12],
      valence: t[13],
      popularity: t[14],
      duration_ms: t[15],
      year,
      release_date: releaseDate,
      releaseDateNum: parseReleaseDateNumeric(releaseDate, year),
    };
  }

  return { meta, songs };
}
