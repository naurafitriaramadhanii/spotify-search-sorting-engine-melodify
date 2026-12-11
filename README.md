# MELODIFY — Spotify Music Explorer & Smart Graph Playlist Engine

Aplikasi web **Music Explorer & Smart Playlist Generator** modern berbasis **Next.js (App Router) + TypeScript + Tailwind CSS** yang mengolah dataset Spotify **`Music.csv` (65.795 lagu)** dengan implementasi **algoritma & struktur data manual (from scratch)** tanpa bergantung pada `.sort()` maupun `.filter()` bawaan JavaScript untuk fitur utamanya.

Mengusung tata letak minimalis ala **NCS (ncs.io)** dipadukan dengan skema warna editorial **MP088** (**Hēi Sè Black** `#142030`, **Blue Whale** `#1E3442`, **Pico Eggplant** `#732553`, **Stellar Strawberry** `#FF5C8D`, **Siesta Tan** `#E9D8C8`, dan **Grauzone** `#85A3B2`), lengkap dengan fitur **Favorites**, **Rekomendasi Playlist Otomatis ala Spotify berbasis Graph**, dan **Integrasi langsung ke Spotify (`spotify_id`)**.

---

## Fitur Utama

1. **High-Contrast Instant Search (`Trie` + `Binary Search` vs `Linear Search`)**
   - Kolom pencarian pill berkontras tinggi (**Siesta Tan `#E9D8C8`** dengan teks `#142030`, rasio kontras 15.12:1) dan shortcut keyboard `/`.
   - Beralih secara live antara **Trie (Prefix Tree)**, **Lower/Upper-Bound Binary Search**, dan **Linear Search Baseline** dengan tampilan waktu eksekusi (`ms`) & rasio percepatan (*speedup*).
   - Hasil pencarian dilengkapi tombol **Play**, **Favorite (Hati)**, dan **Buka di Spotify**.

2. **Manual Audio Feature Sorting (`Merge Sort` & `3-Way Quick Sort`)**
   - Mengurutkan 24.000+ lagu berdasarkan 8 fitur audio riil Spotify (`Danceability`, `Energy`, `Valence`, `Loudness`, `Acousticness`, `Speechiness`, `Instrumentalness`, `Liveness`) secara **High → Low (Desc)** maupun **Low → High (Asc)**.
   - Menampilkan metrik real-time jumlah perbandingan (*comparisons*) dan durasi sorting (`ms`).

3. **Rekomendasi Playlist Otomatis ala Spotify (Weighted Graph Engine)**
   - Bagian **"Made For You — Rekomendasi Playlist Untukmu"** langsung di halaman Beranda (**Discover**) menyajikan 4 mix otomatis (*High Energy Pulse*, *Feel-Good Dance Mix*, *Midnight Acoustic Chill*, *After Hours Mood*) dengan sampul mozaik 2×2 ala Spotify.
   - Setiap playlist dirangkai otomatis oleh algoritma **Weighted Similarity Graph (Adjacency List)** menggunakan **Dijkstra (Min-Heap)** dan **BFS (FIFO Queue)** berdasarkan jarak **Euclidean / Cosine** dari vektor 5D `[danceability, energy, valence, acousticness, loudness_norm]`.
   - Mendukung tombol **Acak Rekomendasi** serta **Mix dari Favoritmu** yang otomatis membangun *Song Radio* dari lagu favorit Anda.

4. **Fitur Favorite & Integrasi Langsung Spotify (`spotify_id`)**
   - Setiap kartu lagu di beranda memiliki tombol **Favorite (ikon hati)** yang tersimpan persisten di browser (`localStorage`), plus halaman khusus **Favorites** di navigasi utama.
   - Setiap lagu, hasil pencarian, baris playlist, dan Sticky Bottom Player terhubung langsung ke **Spotify Web (`https://open.spotify.com/track/<spotify_id>`)** serta *deep-link* **Aplikasi Spotify (`spotify:track:<spotify_id>`)**.

---

## Struktur Direktori Proyek

```text
.
├── public/data/tracks.min.json               # Dataset terkompresi (24.000 track, ~1.2 MB gzip)
├── scripts/
│   ├── preprocess-music.mjs                  # Pipeline Music.csv(.zip) -> tracks.min.json
│   └── verify-algorithms.ts                  # Automated algorithm test & benchmark suite
├── src/
│   ├── algorithms/
│   │   ├── search.ts                         # Manual Trie, Binary Search, Linear Baseline
│   │   ├── sort.ts                           # Manual Merge Sort & Iterative 3-Way Quick Sort
│   │   ├── graph.ts                          # Weighted Adjacency List + Min-Heap Dijkstra + BFS
│   │   └── index.ts                          # Barrel exports & benchmark runner
│   ├── app/                                  # Next.js App Router (layout, globals, page)
│   ├── components/
│   │   ├── MelodifyApp.tsx                   # Orchestrator utama (Discover & Favorites)
│   │   ├── Navbar.tsx                        # Navigasi Discover & Favorites + Search Bar Kontras
│   │   ├── SortPillBar.tsx                   # Sort Pills fitur audio + Merge/Quick toggle
│   │   ├── SongCard.tsx                      # Kartu lagu + tombol Favorite & Spotify
│   │   ├── RecommendedPlaylistsSection.tsx   # Rekomendasi Playlist ala Spotify berbasis Graph
│   │   ├── FavoritesView.tsx                 # Halaman khusus daftar lagu favorit
│   │   ├── PlaylistQueueDrawer.tsx           # Drawer antrean playlist dari Sticky Player
│   │   └── StickyPlayer.tsx                  # Fixed bottom audio player + Spotify & Favorite
│   ├── hooks/
│   │   ├── useMusicEngine.ts                 # Hook komunikasi Web Worker
│   │   ├── useAudioPlayer.ts                 # Audio player + Spotify MP3 / Vibe Synth fallback
│   │   └── useFavorites.ts                   # State & persistensi localStorage Favorites
│   ├── lib/
│   │   ├── dataset.ts                        # Hydrator compact tuple JSON -> Song[]
│   │   ├── audioEngine.ts                    # Web Audio API Vibe Synthesizer fallback
│   │   └── spotify.tsx                       # Helper URL/URI Spotify & ikon Spotify
│   ├── types/music.ts                        # TypeScript interfaces & metadata fitur audio
│   └── workers/musicEngine.worker.ts         # Dedicated client-side Web Worker
├── next.config.mjs                           # Konfigurasi Next.js (i.scdn.co + cache header)
└── tailwind.config.ts                        # Palet warna MP088
```

---

## Analisis Kompleksitas Algoritma (Big-O)

| Kategori | File | Algoritma / Struktur Data | Time Complexity | Space Complexity |
| :--- | :--- | :--- | :--- | :--- |
| **Search** | `src/algorithms/search.ts` | **Trie (Prefix Tree)** | Build: $O(N \cdot L)$, Query: $O(P + K)$ | $O(M + T)$ |
| **Search** | `src/algorithms/search.ts` | **Binary Search (Lower/Upper Bound)** | Build: $O(N \log N)$, Query: $O(\log N + K)$ | $O(N)$ |
| **Search** | `src/algorithms/search.ts` | **Linear Search (Baseline)** | $O(N \cdot M)$ | $O(K)$ |
| **Sort** | `src/algorithms/sort.ts` | **Top-Down Merge Sort** | Best/Avg/Worst: $O(N \log N)$ | $O(N)$ |
| **Sort** | `src/algorithms/sort.ts` | **Iterative 3-Way Quick Sort** | Avg: $O(N \log N)$, Dup: $O(N)$ | $O(\log N)$ |
| **Graph** | `src/algorithms/graph.ts` | **Weighted Adjacency List + Dijkstra** | $O((V + E) \log V)$ | $O(V + E)$ |
| **Graph** | `src/algorithms/graph.ts` | **BFS Level-Order Traversal** | $O(V + E)$ | $O(V)$ |

---

## Cara Menjalankan & Deploy ke Vercel

```bash
npm install
npm run test:algo   # Verifikasi algoritma pada 24.000 lagu
npm run dev         # Jalankan lokal di http://localhost:3000
npm run build       # Verifikasi production build
```

Impor repositori **`naurafitriaramadhanii/spotify-search-sorting-engine-melodify`** di [vercel.com/new](https://vercel.com/new) dan klik **Deploy** (*zero-config*).
