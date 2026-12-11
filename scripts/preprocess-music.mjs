/**
 * Melodify Enriched Dataset Preprocessing & Optimization Script
 * -------------------------------------------------------------
 * Reads ALL 65,795 rows of `Music_enriched.csv` (25 columns) without dropping
 * rows arbitrarily or fabricating missing values:
 *   - Preserves existing audio features & track metadata
 *   - Parses `popularity`, `duration_ms`, `album`, `year`, and `release_date`
 *   - Safely encodes sentinel `-1.0` audio features and `"no"` URLs as null / ""
 *   - Uses artist & album string-table dictionary encoding + URL prefix factoring
 *     so ALL 65,795 tracks stay compact for fast Vercel CDN & Web Worker loading.
 *
 * Output: `public/data/tracks.min.json`
 *
 * Usage:
 *   npm run preprocess
 */

import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const ENRICHED_CSV_PATH = path.join(ROOT, "Music_enriched.csv");
const OUT_DIR = path.join(ROOT, "public", "data");
const OUT_FILE = path.join(OUT_DIR, "tracks.enriched.json");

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

function parseYear(rawYear, rawReleaseDate) {
  const ys = (rawYear || "").trim();
  if (ys) {
    const y = parseInt(ys, 10);
    if (Number.isFinite(y) && y >= 1800 && y <= 2035) return y;
  }
  const rs = (rawReleaseDate || "").trim();
  if (rs.length >= 4) {
    const y = parseInt(rs.slice(0, 4), 10);
    if (Number.isFinite(y) && y >= 1800 && y <= 2035) return y;
  }
  return null;
}

function main() {
  const startTime = performance.now();
  if (!fs.existsSync(ENRICHED_CSV_PATH)) {
    throw new Error(`Missing dataset file: ${ENRICHED_CSV_PATH}`);
  }

  console.log(`[preprocess] Reading ${ENRICHED_CSV_PATH}...`);
  const raw = fs.readFileSync(ENRICHED_CSV_PATH, "utf8");
  const lines = raw.split(/\r?\n/);

  if (lines.length < 2) {
    throw new Error("Music_enriched.csv appears empty.");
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
  ];
  for (const col of requiredCols) {
    if (colIdx[col] === undefined) {
      throw new Error(`Missing required column in Music_enriched.csv: ${col}`);
    }
  }

  const artists = [];
  const artistToIdx = new Map();
  const albums = [];
  const albumToIdx = new Map();
  const albumArtistCounts = new Map();

  function internArtist(val) {
    if (!val) return -1;
    let id = artistToIdx.get(val);
    if (id === undefined) {
      id = artists.length;
      artists.push(val);
      artistToIdx.set(val, id);
    }
    return id;
  }

  function internAlbum(albumName, songName) {
    if (!albumName) return -1;
    // Sentinel -2 saves dictionary space when album title equals single track title
    if (albumName === songName) return -2;
    let id = albumToIdx.get(albumName);
    if (id === undefined) {
      id = albums.length;
      albums.push(albumName);
      albumToIdx.set(albumName, id);
    }
    return id;
  }

  const tracks = [];
  let sourceRows = 0;
  let withPreviewCount = 0;
  let withCoverCount = 0;
  let withPopularityCount = 0;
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
    const releaseDate = (cols[colIdx.release_date] || "").trim();

    const danceability = parseUnitAudioFeature(cols[colIdx.danceability]);
    const energy = parseUnitAudioFeature(cols[colIdx.energy]);
    const speechiness = parseUnitAudioFeature(cols[colIdx.speechiness]);
    const acousticness = parseUnitAudioFeature(cols[colIdx.acousticness]);
    const instrumentalness = parseUnitAudioFeature(cols[colIdx.instrumentalness]);
    const liveness = parseUnitAudioFeature(cols[colIdx.liveness]);
    const valence = parseUnitAudioFeature(cols[colIdx.valence]);
    // Sentinel check: if danceability & energy & valence are all null (-1.0 row), loudness -1.0 is also sentinel
    const allAudioMissing =
      danceability === null && energy === null && valence === null;
    const loudness = parseLoudnessFeature(cols[colIdx.loudness], allAudioMissing);

    const popularity = parsePopularity(cols[colIdx.popularity]);
    const durationMs = parseDurationMs(cols[colIdx.duration_ms]);
    const year = parseYear(cols[colIdx.year], releaseDate);

    if (popularity !== null) withPopularityCount++;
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

    const artistIdx = internArtist(artist);
    const albumIdx = internAlbum(album, name);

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
    ]);
  }

  let multiTrackAlbums = 0;
  for (const count of albumArtistCounts.values()) {
    if (count >= 2) multiTrackAlbums++;
  }

  const payload = {
    meta: {
      sourceFile: "Music_enriched.csv",
      sourceRows,
      exportedCount: tracks.length,
      uniqueArtists: artists.length,
      uniqueAlbums: albumArtistCounts.size,
      multiTrackAlbums,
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
      `  Unique artists      : ${artists.length.toLocaleString()}\n` +
      `  Unique albums (A+A) : ${albumArtistCounts.size.toLocaleString()} (${multiTrackAlbums.toLocaleString()} multi-track)\n` +
      `  With cover / preview: ${withCoverCount.toLocaleString()} / ${withPreviewCount.toLocaleString()}\n` +
      `  Year range          : ${payload.meta.minYear} - ${payload.meta.maxYear}\n` +
      `  Output file         : ${OUT_FILE} (${sizeMB} MB raw, ~${(parseFloat(sizeMB) * 0.28).toFixed(2)} MB gzipped)`
  );
}

main();
