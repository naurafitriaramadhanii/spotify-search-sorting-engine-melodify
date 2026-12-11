import type { CompactDatasetPayload, DatasetMeta, Song } from "@/types/music";

/**
 * Parses release_date ("YYYY-MM-DD" or "M/D/YYYY") + optional numeric year
 * into a YYYYMMDD integer for accurate chronological sorting.
 */
export function parseReleaseDateNumeric(
  releaseDate: string,
  year: number | null
): number | null {
  if (typeof releaseDate === "string" && releaseDate.length >= 4) {
    if (releaseDate.includes("/")) {
      const parts = releaseDate.split("/");
      if (parts.length === 3) {
        const m = parseInt(parts[0], 10);
        const d = parseInt(parts[1], 10);
        const y = parseInt(parts[2], 10);
        if (Number.isFinite(y) && y >= 1800 && y <= 2035) {
          const safeM = Number.isFinite(m) && m >= 1 && m <= 12 ? m : 1;
          const safeD = Number.isFinite(d) && d >= 1 && d <= 31 ? d : 1;
          return y * 10000 + safeM * 100 + safeD;
        }
      }
    }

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

  if (typeof year === "number" && Number.isFinite(year)) {
    return year * 10000 + 101;
  }
  return null;
}

function resolveImgUrl(raw: unknown, prefix: string): string {
  if (typeof raw !== "string" || !raw) return "";
  return raw.startsWith("http") ? raw : `${prefix}${raw}`;
}

function resolvePreviewUrl(
  raw: unknown,
  prefix: string,
  suffix: string
): string {
  if (typeof raw !== "string" || !raw) return "";
  if (raw.startsWith("http")) return raw;
  return raw.includes("?") ? `${prefix}${raw}` : `${prefix}${raw}${suffix}`;
}

function safeNum(val: unknown): number | null {
  return typeof val === "number" && Number.isFinite(val) ? val : null;
}

/**
 * Hydrates `public/data/tracks.genre.json` into 65,795 typed `Song` objects
 * with full genre, sub-genre, album, popularity, year, and audio metadata.
 */
export function hydrateCompactDataset(payload: CompactDatasetPayload): {
  meta: DatasetMeta;
  songs: Song[];
} {
  const { meta, tracks } = payload;
  const artists = Array.isArray(payload.artists) ? payload.artists : [];
  const albums = Array.isArray(payload.albums) ? payload.albums : [];
  const genres = Array.isArray(payload.genres) ? payload.genres : [];
  const genreDetails = Array.isArray(payload.genreDetails)
    ? payload.genreDetails
    : [];
  const imgPrefix = meta?.imgPrefix || "https://i.scdn.co/image/";
  const previewPrefix = meta?.previewPrefix || "https://p.scdn.co/mp3-preview/";
  const previewSuffix = meta?.previewSuffix || "";

  const songs: Song[] = new Array(tracks.length);
  for (let i = 0; i < tracks.length; i++) {
    const t = tracks[i] as unknown[];
    const spotifyId = typeof t[0] === "string" ? t[0] : "";
    const name = typeof t[1] === "string" ? t[1] : "";

    const artistIdx = typeof t[2] === "number" ? t[2] : -1;
    const albumIdx = typeof t[3] === "number" ? t[3] : -1;
    const genreIdx = typeof t[18] === "number" ? t[18] : -1;
    const genreDetailIdx = typeof t[19] === "number" ? t[19] : -1;

    const artist =
      artistIdx >= 0
        ? artists[artistIdx] ?? ""
        : typeof t[2] === "string"
        ? t[2]
        : "";
    const album =
      albumIdx === -2
        ? name
        : albumIdx >= 0
        ? albums[albumIdx] ?? ""
        : "";
    const genre = genreIdx >= 0 ? genres[genreIdx] ?? "" : "";
    const genreDetail =
      genreDetailIdx >= 0 ? genreDetails[genreDetailIdx] ?? "" : "";

    const year = safeNum(t[16]);
    const releaseDate = typeof t[17] === "string" ? t[17] : "";

    songs[i] = {
      idx: i,
      spotify_id: spotifyId,
      name,
      artist,
      album,
      genre,
      genre_detail: genreDetail,
      img: resolveImgUrl(t[4], imgPrefix),
      preview: resolvePreviewUrl(t[5], previewPrefix, previewSuffix),
      danceability: safeNum(t[6]),
      energy: safeNum(t[7]),
      loudness: safeNum(t[8]),
      speechiness: safeNum(t[9]),
      acousticness: safeNum(t[10]),
      instrumentalness: safeNum(t[11]),
      liveness: safeNum(t[12]),
      valence: safeNum(t[13]),
      popularity: safeNum(t[14]),
      duration_ms: safeNum(t[15]),
      year,
      release_date: releaseDate,
      releaseDateNum: parseReleaseDateNumeric(releaseDate, year),
    };
  }

  return { meta, songs };
}
