/**
 * Melodify Dataset Preprocessing & Optimization Script
 * ----------------------------------------------------
 * Reads the raw 20 MB Spotify dataset (Music.csv or Music.csv.zip containing 65,000+ rows),
 * performs strict data cleaning, deduplication, URL prefix factoring, and numeric rounding,
 * then writes a compact JSON payload into `public/data/tracks.min.json` suitable for
 * zero-config Vercel CDN static delivery & fast client-side Web Worker loading.
 *
 * Usage:
 *   npm run preprocess
 *   node scripts/preprocess-music.mjs --limit=20000
 */

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = process.cwd();
const CSV_PATH = path.join(ROOT, "Music.csv");
const ZIP_PATH = path.join(ROOT, "Music.csv.zip");
const OUT_DIR = path.join(ROOT, "public", "data");
const OUT_FILE = path.join(OUT_DIR, "tracks.min.json");

const IMG_PREFIX = "https://i.scdn.co/image/";
const PREVIEW_PREFIX = "https://p.scdn.co/mp3-preview/";
const PREVIEW_SUFFIX = "?cid=50179b9e0a064ad09ffb159682151c22";

// Parse optional CLI flag --limit=N (default: 24000 clean tracks for sub-1MB gzipped Vercel load)
const limitArg = process.argv.find((arg) => arg.startsWith("--limit="));
const MAX_TRACKS = limitArg ? parseInt(limitArg.split("=")[1], 10) : 24000;

/**
 * RFC-4180 compliant streaming CSV line parser handling quoted commas and escaped quotes.
 */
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

function loadRawCsvText() {
  if (fs.existsSync(CSV_PATH)) {
    console.log(`[preprocess] Reading raw CSV from ${CSV_PATH}`);
    return fs.readFileSync(CSV_PATH, "utf8");
  }

  if (fs.existsSync(ZIP_PATH)) {
    console.log(`[preprocess] Extracting Music.csv stream from ${ZIP_PATH}...`);
    const tempCsv = path.join(ROOT, ".tmp-music-extract.csv");
    try {
      if (process.platform === "win32") {
        const psScript = `
          Add-Type -AssemblyName System.IO.Compression.FileSystem;
          $z = [System.IO.Compression.ZipFile]::OpenRead('${ZIP_PATH.replace(/'/g, "''")}');
          $e = $z.Entries | Where-Object { $_.FullName -like '*.csv' } | Select-Object -First 1;
          [System.IO.Compression.ZipFileExtensions]::ExtractToFile($e, '${tempCsv.replace(/'/g, "''")}', $true);
          $z.Dispose();
        `;
        execFileSync("powershell", ["-NoProfile", "-Command", psScript], {
          stdio: "inherit",
        });
      } else {
        execFileSync("unzip", ["-p", ZIP_PATH, "Music.csv"], {
          maxBuffer: 64 * 1024 * 1024,
        });
      }
      const text = fs.readFileSync(tempCsv, "utf8");
      fs.unlinkSync(tempCsv);
      return text;
    } catch (err) {
      if (fs.existsSync(tempCsv)) fs.unlinkSync(tempCsv);
      throw err;
    }
  }

  throw new Error(
    "Neither Music.csv nor Music.csv.zip found in workspace root."
  );
}

function main() {
  const startTime = performance.now();
  const raw = loadRawCsvText();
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
  ];
  for (const col of requiredCols) {
    if (colIdx[col] === undefined) {
      throw new Error(`Missing required CSV column: ${col}`);
    }
  }

  const seenIds = new Set();
  const seenNameArtist = new Set();
  const withBoth = [];
  const withCoverOnly = [];

  let sourceRows = 0;
  let validRows = 0;

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line || !line.trim()) continue;
    sourceRows++;

    const cols = parseCsvLine(line);
    if (cols.length < requiredCols.length) continue;

    const name = (cols[colIdx.name] || "").trim();
    const artist = (cols[colIdx.artist] || "").trim();
    const spotifyId = (cols[colIdx.spotify_id] || "").trim();
    const rawPreview = (cols[colIdx.preview] || "").trim();
    const rawImg = (cols[colIdx.img] || "").trim();

    if (!name || !artist || !spotifyId) continue;

    const danceability = parseFloat(cols[colIdx.danceability]);
    const energy = parseFloat(cols[colIdx.energy]);
    const loudness = parseFloat(cols[colIdx.loudness]);
    const speechiness = parseFloat(cols[colIdx.speechiness]);
    const acousticness = parseFloat(cols[colIdx.acousticness]);
    const instrumentalness = parseFloat(cols[colIdx.instrumentalness]);
    const liveness = parseFloat(cols[colIdx.liveness]);
    const valence = parseFloat(cols[colIdx.valence]);

    // Filter out sentinel -1.0 / NaN invalid audio features
    if (
      !Number.isFinite(danceability) ||
      !Number.isFinite(energy) ||
      !Number.isFinite(loudness) ||
      !Number.isFinite(speechiness) ||
      !Number.isFinite(acousticness) ||
      !Number.isFinite(instrumentalness) ||
      !Number.isFinite(liveness) ||
      !Number.isFinite(valence) ||
      danceability < 0 ||
      danceability > 1 ||
      energy < 0 ||
      energy > 1 ||
      valence < 0 ||
      valence > 1 ||
      acousticness < 0 ||
      acousticness > 1 ||
      speechiness < 0 ||
      speechiness > 1 ||
      instrumentalness < 0 ||
      instrumentalness > 1 ||
      liveness < 0 ||
      liveness > 1 ||
      loudness < -60 ||
      loudness > 5
    ) {
      continue;
    }

    validRows++;

    const hasValidImg = rawImg.startsWith(IMG_PREFIX);
    if (!hasValidImg) continue; // Ensure crisp Spotify album artwork on all cards

    const dedupeKey = `${name.toLowerCase()}||${artist.toLowerCase()}`;
    if (seenIds.has(spotifyId) || seenNameArtist.has(dedupeKey)) {
      continue;
    }
    seenIds.add(spotifyId);
    seenNameArtist.add(dedupeKey);

    const imgHash = rawImg.slice(IMG_PREFIX.length);
    let previewHash = "";
    if (rawPreview.startsWith(PREVIEW_PREFIX)) {
      const stripped = rawPreview.slice(PREVIEW_PREFIX.length);
      previewHash = stripped.endsWith(PREVIEW_SUFFIX)
        ? stripped.slice(0, stripped.length - PREVIEW_SUFFIX.length)
        : stripped;
    }

    const tuple = [
      spotifyId,
      name,
      artist,
      imgHash,
      previewHash,
      round3(danceability),
      round3(energy),
      round3(loudness),
      round3(speechiness),
      round3(acousticness),
      round3(instrumentalness),
      round3(liveness),
      round3(valence),
    ];

    if (previewHash) {
      withBoth.push(tuple);
    } else {
      withCoverOnly.push(tuple);
    }
  }

  // Prioritize tracks with both Spotify album artwork AND 30s MP3 preview URL first
  const combined = [...withBoth, ...withCoverOnly].slice(0, MAX_TRACKS);
  const withPreviewCount = combined.filter((t) => Boolean(t[4])).length;

  const payload = {
    meta: {
      sourceFile: "Music.csv",
      sourceRows,
      validRows,
      exportedCount: combined.length,
      withPreviewCount,
      withCoverCount: combined.length,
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
    tracks: combined,
  };

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const jsonStr = JSON.stringify(payload);
  fs.writeFileSync(OUT_FILE, jsonStr, "utf8");

  const sizeMB = (Buffer.byteLength(jsonStr, "utf8") / (1024 * 1024)).toFixed(2);
  const elapsedMs = (performance.now() - startTime).toFixed(0);
  console.log(
    `[preprocess] Done in ${elapsedMs}ms!\n` +
      `  Source rows      : ${sourceRows.toLocaleString()}\n` +
      `  Valid rows       : ${validRows.toLocaleString()}\n` +
      `  Exported tracks  : ${combined.length.toLocaleString()} (with MP3 preview: ${withPreviewCount.toLocaleString()})\n` +
      `  Output file      : ${OUT_FILE} (${sizeMB} MB raw, ~${(parseFloat(sizeMB) * 0.3).toFixed(2)} MB gzipped)`
  );
}

main();
