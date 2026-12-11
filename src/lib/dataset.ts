import type { CompactDatasetPayload, DatasetMeta, Song } from "@/types/music";

/**
 * Hydrates the compact tuple array payload (`public/data/tracks.min.json`)
 * back into full typed `Song` objects with reconstructed Spotify CDN URLs.
 *
 * Time Complexity : O(N)
 * Space Complexity: O(N)
 */
export function hydrateCompactDataset(payload: CompactDatasetPayload): {
  meta: DatasetMeta;
  songs: Song[];
} {
  const { meta, tracks } = payload;
  const imgPrefix = meta.imgPrefix;
  const previewPrefix = meta.previewPrefix;
  const previewSuffix = meta.previewSuffix;

  const songs: Song[] = new Array(tracks.length);
  for (let i = 0; i < tracks.length; i++) {
    const t = tracks[i];
    const imgHash = t[3];
    const prevHash = t[4];

    songs[i] = {
      idx: i,
      spotify_id: t[0],
      name: t[1],
      artist: t[2],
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
      danceability: t[5],
      energy: t[6],
      loudness: t[7],
      speechiness: t[8],
      acousticness: t[9],
      instrumentalness: t[10],
      liveness: t[11],
      valence: t[12],
    };
  }

  return { meta, songs };
}
