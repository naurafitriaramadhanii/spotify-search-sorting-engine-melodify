/**
 * Melodify Enriched + Genre Dataset Preprocessing Script
 * ------------------------------------------------------
 * Reads ALL 65,795 rows of `Music_enriched_genre (3).csv` (28 columns)
 * without dropping rows arbitrarily or fabricating missing values:
 *   - Preserves all audio features, popularity, duration_ms, album, year, release_date
 *   - Parses `genre` and `genre_detail`
 *   - Normalizes both `M/D/YYYY` and `YYYY-MM-DD` release dates cleanly to `YYYY-MM-DD`
 *   - Encodes artists, albums, genres, and sub-genres in compact dictionaries
 *
 * Output: `public/data/tracks.genre.json`
 */

import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const GENRE_CSV_PATH = path.join(ROOT, "Music_enriched_genre (3).csv");
const OUT_DIR = path.join(ROOT, "public", "data");
const OUT_FILE = path.join(OUT_DIR, "tracks.genre.json");

const IMG_PREFIX = "https://i.scdn.co/image/";
const PREVIEW_PREFIX = "https://p.scdn.co/mp3-preview/";
const PREVIEW_SUFFIX = "?cid=50179b9e0a064ad09ffb159682151c22";

function parseCsvLine(line) {
  const fields = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (i + 1 < line.length && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        fields.push(current);
        current = "";
      } else {
        current += ch;
      }
    }
  }
  fields.push(current);
  return fields;
}

function round3(num) {
  return Math.round(num * 1000) / 1000;
}

function parseUnitAudioFeature(raw) {
  const s = (raw || "").trim();
  if (!s) return null;
  const val = parseFloat(s);
  if (!Number.isFinite(val) || val < 0 || val > 1) return null;
  return round3(val);
}

function parseLoudnessFeature(raw, hasInvalidSentinel) {
  if (hasInvalidSentinel) return null;
  const s = (raw || "").trim();
  if (!s) return null;
  const val = parseFloat(s);
  if (!Number.isFinite(val) || val < -65 || val > 10) return null;
  return round3(val);
}

function parsePopularity(raw) {
  const s = (raw || "").trim();
  if (!s) return null;
  const val = parseFloat(s);
  if (!Number.isFinite(val) || val < 0 || val > 100) return null;
  return Math.round(val);
}

function parseDurationMs(raw) {
  const s = (raw || "").trim();
  if (!s) return null;
  const val = parseInt(s, 10);
  if (!Number.isFinite(val) || val <= 0) return null;
  return val;
}

/**
 * Normalizes both `M/D/YYYY` (e.g. "9/4/2020") and `YYYY-MM-DD` (e.g. "2020-09-04")
 * into consistent ISO `YYYY-MM-DD` strings.
 */
function normalizeReleaseDate(rawDate) {
  const s = (rawDate || "").trim();
  if (!s) return "";

  if (s.includes("/")) {
    const parts = s.split("/");
    if (parts.length === 3) {
      const m = parseInt(parts[0], 10);
      const d = parseInt(parts[1], 10);
      const y = parseInt(parts[2], 10);
      if (
        Number.isFinite(y) &&
        y >= 1800 &&
        y <= 2035 &&
        Number.isFinite(m) &&
        m >= 1 &&
        m <= 12 &&
        Number.isFinite(d) &&
        d >= 1 &&
        d <= 31
      ) {
        const mm = m < 10 ? `0${m}` : `${m}`;
        const dd = d < 10 ? `0${d}` : `${d}`;
        return `${y}-${mm}-${dd}`;
      }
    }
  }

  if (s.includes("-")) {
    const parts = s.split("-");
    const y = parseInt(parts[0], 10);
    if (Number.isFinite(y) && y >= 1800 && y <= 2035) {
      const m = parts[1] ? parseInt(parts[1], 10) : 1;
      const d = parts[2] ? parseInt(parts[2], 10) : 1;
      const mm = Number.isFinite(m) && m >= 1 && m <= 12 ? (m < 10 ? `0${m}` : `${m}`) : "01";
      const dd = Number.isFinite(d) && d >= 1 && d <= 31 ? (d < 10 ? `0${d}` : `${d}`) : "01";
      return `${y}-${mm}-${dd}`;
    }
  }

  return s;
}

function parseYear(rawYear, isoReleaseDate) {
  const ys = (rawYear || "").trim();
  if (ys) {
    const y = parseInt(ys, 10);
    if (Number.isFinite(y) && y >= 1800 && y <= 2035) return y;
  }
  if (isoReleaseDate.length >= 4) {
    const y = parseInt(isoReleaseDate.slice(0, 4), 10);
    if (Number.isFinite(y) && y >= 1800 && y <= 2035) return y;
  }
  return null;
}

function main() {
  const startTime = performance.now();
  if (!fs.existsSync(GENRE_CSV_PATH)) {
    throw new Error(`Missing dataset file: ${GENRE_CSV_PATH}`);
  }

  console.log(`[preprocess] Reading ${GENRE_CSV_PATH}...`);
  const raw = fs.readFileSync(GENRE_CSV_PATH, "utf8");
  const lines = raw.split(/\r?\n/);

  if (lines.length < 2) {
    throw new Error("CSV file appears empty.");
  }

  const header = parseCsvLine(lines[0]).map((h) => h.trim());
  const colIdx = Object.fromEntries(header.map((h, i) => [h, i]));

  const requiredCols = [
    "name",
    "artist",
    "spotify_id",
    "preview",
    "img",
    "danceability",
    "energy",
    "loudness",
    "speechiness",
    "acousticness",
    "instrumentalness",
    "liveness",
    "valence",
    "popularity",
    "duration_ms",
    "album",
    "year",
    "release_date",
    "genre",
    "genre_detail",
  ];
  for (const col of requiredCols) {
    if (colIdx[col] === undefined) {
      throw new Error(`Missing required column: ${col}`);
    }
  }

  const artists = [];
  const artistToIdx = new Map();
  const albums = [];
  const albumToIdx = new Map();
  const genres = [];
  const genreToIdx = new Map();
  const genreDetails = [];
  const genreDetailToIdx = new Map();
  const albumArtistCounts = new Map();

  function intern(list, map, val) {
    if (!val) return -1;
    let id = map.get(val);
    if (id === undefined) {
      id = list.length;
      list.push(val);
      map.set(val, id);
    }
    return id;
  }

  function internAlbum(albumName, songName) {
    if (!albumName) return -1;
    if (albumName === songName) return -2;
    return intern(albums, albumToIdx, albumName);
  }

  const tracks = [];
  let sourceRows = 0;
  let withPreviewCount = 0;
  let withCoverCount = 0;
  let withPopularityCount = 0;
  let withGenreCount = 0;
  let minYear = Infinity;
  let maxYear = -Infinity;

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line || !line.trim()) continue;
    sourceRows++;

    const cols = parseCsvLine(line);
    const name = (cols[colIdx.name] || "").trim();
    const artist = (cols[colIdx.artist] || "").trim();
    const spotifyId = (cols[colIdx.spotify_id] || "").trim();
    const rawPreview = (cols[colIdx.preview] || "").trim();
    const rawImg = (cols[colIdx.img] || "").trim();
    const album = (cols[colIdx.album] || "").trim();
    const releaseDate = normalizeReleaseDate(cols[colIdx.release_date]);
    const genre = (cols[colIdx.genre] || "").trim();
    const genreDetail = (cols[colIdx.genre_detail] || "").trim();

    const danceability = parseUnitAudioFeature(cols[colIdx.danceability]);
    const energy = parseUnitAudioFeature(cols[colIdx.energy]);
    const speechiness = parseUnitAudioFeature(cols[colIdx.speechiness]);
    const acousticness = parseUnitAudioFeature(cols[colIdx.acousticness]);
    const instrumentalness = parseUnitAudioFeature(cols[colIdx.instrumentalness]);
    const liveness = parseUnitAudioFeature(cols[colIdx.liveness]);
    const valence = parseUnitAudioFeature(cols[colIdx.valence]);
    const allAudioMissing =
      danceability === null && energy === null && valence === null;
    const loudness = parseLoudnessFeature(cols[colIdx.loudness], allAudioMissing);

    const popularity = parsePopularity(cols[colIdx.popularity]);
    const durationMs = parseDurationMs(cols[colIdx.duration_ms]);
    const year = parseYear(cols[colIdx.year], releaseDate);

    if (popularity !== null) withPopularityCount++;
    if (genre) withGenreCount++;
    if (year !== null) {
      if (year < minYear) minYear = year;
      if (year > maxYear) maxYear = year;
    }

    let imgHash = "";
    if (rawImg.startsWith(IMG_PREFIX)) {
      imgHash = rawImg.slice(IMG_PREFIX.length);
      withCoverCount++;
    } else if (rawImg.startsWith("http://") || rawImg.startsWith("https://")) {
      imgHash = rawImg;
      withCoverCount++;
    }

    let previewHash = "";
    if (rawPreview.startsWith(PREVIEW_PREFIX)) {
      const stripped = rawPreview.slice(PREVIEW_PREFIX.length);
      previewHash = stripped.endsWith(PREVIEW_SUFFIX)
        ? stripped.slice(0, stripped.length - PREVIEW_SUFFIX.length)
        : stripped;
      withPreviewCount++;
    } else if (
      rawPreview.startsWith("http://") ||
      rawPreview.startsWith("https://")
    ) {
      previewHash = rawPreview;
      withPreviewCount++;
    }

    if (album && artist) {
      const key = `${album.toLowerCase()}||${artist.toLowerCase()}`;
      albumArtistCounts.set(key, (albumArtistCounts.get(key) || 0) + 1);
    }

    const artistIdx = intern(artists, artistToIdx, artist);
    const albumIdx = internAlbum(album, name);
    const genreIdx = intern(genres, genreToIdx, genre);
    const genreDetailIdx = intern(genreDetails, genreDetailToIdx, genreDetail);

    tracks.push([
      spotifyId,
      name,
      artistIdx,
      albumIdx,
      imgHash,
      previewHash,
      danceability,
      energy,
      loudness,
      speechiness,
      acousticness,
      instrumentalness,
      liveness,
      valence,
      popularity,
      durationMs,
      year,
      releaseDate,
      genreIdx,
      genreDetailIdx,
    ]);
  }

  let multiTrackAlbums = 0;
  for (const count of albumArtistCounts.values()) {
    if (count >= 2) multiTrackAlbums++;
  }

  const payload = {
    meta: {
      sourceFile: "Music_enriched_genre (3).csv",
      sourceRows,
      exportedCount: tracks.length,
      uniqueArtists: artists.length,
      uniqueAlbums: albumArtistCounts.size,
      multiTrackAlbums,
      uniqueGenres: genres.length,
      withGenreCount,
      withPreviewCount,
      withCoverCount,
      withPopularityCount,
      minYear: Number.isFinite(minYear) ? minYear : null,
      maxYear: Number.isFinite(maxYear) ? maxYear : null,
      imgPrefix: IMG_PREFIX,
      previewPrefix: PREVIEW_PREFIX,
      previewSuffix: PREVIEW_SUFFIX,
      features: [
        "danceability",
        "energy",
        "loudness",
        "speechiness",
        "acousticness",
        "instrumentalness",
        "liveness",
        "valence",
      ],
      generatedAt: new Date().toISOString(),
    },
    artists,
    albums,
    genres,
    genreDetails,
    tracks,
  };

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const jsonStr = JSON.stringify(payload);
  fs.writeFileSync(OUT_FILE, jsonStr, "utf8");

  const sizeMB = (Buffer.byteLength(jsonStr, "utf8") / (1024 * 1024)).toFixed(2);
  const elapsedMs = (performance.now() - startTime).toFixed(0);
  console.log(
    `[preprocess] Done in ${elapsedMs}ms!\n` +
      `  Source rows         : ${sourceRows.toLocaleString()}\n` +
      `  Exported rows       : ${tracks.length.toLocaleString()} (100% preserved)\n` +
      `  Unique genres       : ${genres.length} (${withGenreCount.toLocaleString()} tracks categorized)\n` +
      `  Unique sub-genres   : ${genreDetails.length.toLocaleString()}\n` +
      `  Unique artists      : ${artists.length.toLocaleString()}\n` +
      `  Unique albums (A+A) : ${albumArtistCounts.size.toLocaleString()} (${multiTrackAlbums.toLocaleString()} multi-track)\n` +
      `  Year range          : ${payload.meta.minYear} - ${payload.meta.maxYear}\n` +
      `  Output file         : ${OUT_FILE} (${sizeMB} MB raw, ~${(parseFloat(sizeMB) * 0.28).toFixed(2)} MB gzipped)`
  );
}

main();
