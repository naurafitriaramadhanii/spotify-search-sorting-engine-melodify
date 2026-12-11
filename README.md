# MELODIFY — Spotify Music Explorer & Smart Graph Playlist Engine

Aplikasi web **Music Explorer & Smart Playlist Generator** modern berbasis **Next.js (App Router) + TypeScript + Tailwind CSS** yang mengolah seluruh **65.795 lagu (25 kolom)** dari dataset Spotify **`Music_enriched.csv`** dengan implementasi **algoritma & struktur data manual (from scratch)** tanpa bergantung pada `.sort()` maupun `.filter()` bawaan JavaScript untuk fitur utamanya.

Mengusung tampilan modern bergaya **Spotify Web** dengan kartu lagu *borderless pop-up* bercahaya glow dan skema warna **solid tanpa gradasi** (**Corset** `#000000`, **Damask** `#220C12`, **Rose** `#430102`, dan **Rosary** `#EBE0C2`), logo piringan **Vinyl** dengan tipografi **Montserrat**, fitur **Song Popularity Insights & Charts**, **Album Collection** (dikelompokkan berdasarkan `album + artist`), **Release Year Sorting & Filtering**, **Favorites**, **Rekomendasi Playlist Otomatis berbasis Graph**, serta **Integrasi langsung ke Spotify (`spotify_id`)**.

---

## Fitur Utama

1. **Hero Section, Logo Vinyl + Montserrat & Solid Instant Search (`Trie`)**
   - Bagian pembuka bergaya *front-page hero* dengan judul sambutan, CTA cepat (*Explore Tracks* & *Auto Graph Playlist*), spotlight track, serta ringkasan statistik (`65,000+ Tracks • 13,000+ Artists • O(log n) Search • O(V+E) Graph`).
   - Logo kiri atas menggunakan ikon foto piringan **Vinyl** (`public/images/vinyl-logo.png`) dengan judul **Melodify** berfont **Montserrat**.
   - Kolom pencarian pill berkontras tinggi (**Rosary `#EBE0C2`** dengan teks `#000000`) dan dropdown hasil pencarian berlatar **solid** (`#220C12`, `z-index` tinggi) tanpa tembus elemen di belakangnya.

2. **Tampilan Detail Lagu Interaktif**
   - Mengklik lagu dari kartu beranda, hasil pencarian, playlist rekomendasi, favorit, atau sticky player akan membuka halaman detail lagu dengan breadcrumb, cover artwork besar, tombol aksi (Play/Pause, Buka di Spotify, Copy Credit, Favorite), **waveform preview interaktif**, panel **LISTEN ON** (Spotify Web, Spotify App, Apple Music, YouTube, TikTok), rincian 8 fitur audio Spotify, dan blok **Credit** siap salin.

3. **Manual Audio Feature Sorting (`Merge Sort`)**
   - Mengurutkan 24.000+ lagu berdasarkan 8 fitur audio riil Spotify (`Danceability`, `Energy`, `Valence`, `Loudness`, `Acousticness`, `Speechiness`, `Instrumentalness`, `Liveness`) secara **High → Low** maupun **Low → High** menggunakan **Merge Sort** manual secara default.

4. **Rekomendasi Playlist Otomatis ala Spotify (Weighted Graph Engine)**
   - Bagian **"Made For You — Rekomendasi Playlist Untukmu"** langsung di halaman Beranda (**Discover**) menyajikan 4 mix otomatis (*High Energy Pulse*, *Feel-Good Dance Mix*, *Midnight Acoustic Chill*, *After Hours Mood*) dengan sampul mozaik 2×2 ala Spotify.
   - Setiap playlist dirangkai otomatis oleh algoritma **Weighted Similarity Graph (Adjacency List)** menggunakan **Dijkstra (Min-Heap)** dan **BFS (FIFO Queue)** berdasarkan jarak **Euclidean / Cosine** dari vektor 5D `[danceability, energy, valence, acousticness, loudness_norm]`.

5. **Fitur Favorite & Integrasi Langsung Spotify (`spotify_id`)**
   - Setiap kartu lagu memiliki tombol **Favorite (ikon hati)** yang tersimpan persisten (`localStorage`), plus halaman khusus **Favorites** di navigasi utama.
   - Setiap lagu terhubung langsung ke **Spotify Web (`https://open.spotify.com/track/<spotify_id>`)** serta *deep-link* **Aplikasi Spotify (`spotify:track:<spotify_id>`)**.

---

## Struktur Direktori Proyek

```text
.
├── public/data/tracks.enriched.json               # Dataset terkompresi (24.000 track, ~1.2 MB gzip)
├── scripts/
│   ├── preprocess-music.mjs                  # Pipeline Music.csv(.zip) -> tracks.enriched.json
│   └── verify-algorithms.ts                  # Automated algorithm test & benchmark suite
├── src/
│   ├── algorithms/
│   │   ├── search.ts                         # Manual Trie, Binary Search, Linear Baseline
│   │   ├── sort.ts                           # Manual Merge Sort & Iterative 3-Way Quick Sort
│   │   ├── graph.ts                          # Weighted Adjacency List + Min-Heap Dijkstra + BFS
│   │   └── index.ts                          # Barrel exports & benchmark runner
│   ├── app/                                  # Next.js App Router (layout, globals, page)
│   ├── components/
│   │   ├── MelodifyApp.tsx                   # Orchestrator utama (Discover, Favorites, Detail)
│   │   ├── Navbar.tsx                        # Logo Retro Serif + Discover/Favorites + Solid Search
│   │   ├── HeroSection.tsx                   # Front-page Hero ala NCS + statistik dataset
│   │   ├── SortPillBar.tsx                   # Sort Pills fitur audio (default Merge Sort)
│   │   ├── SongCard.tsx                      # Kartu lagu + tombol Favorite & Spotify
│   │   ├── SongDetailView.tsx                # Halaman detail lagu + waveform + LISTEN ON + Credit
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
