# MELODIFY —- Spotify Music Explorer & Smart Playlist Generator

Aplikasi web **Music Explorer & Smart Playlist Generator** berbasis **Next.js (App Router) + TypeScript + Tailwind CSS** yang mengolah seluruh **65.795 lagu (28 kolom, 19 genre)** dari dataset **`Music_enriched_genre (3).csv`** dengan implementasi **algoritma & struktur data manual (from scratch)** di dalam `src/algorithms/` tanpa menggunakan `.sort()` maupun `.filter()` bawaan JavaScript untuk fitur utamanya.

---

## Fitur Utama

1. **Dashboard Statistik Genre (Pie Chart) & Popularitas**
   - Halaman **Dashboard** menampilkan **Pie / Donut Chart interaktif** untuk distribusi 19 genre lagu (`Rock`, `Pop`, `Hip Hop/Rap`, `Latin`, `Metal`, `Country`, `R&B/Soul`, `Electronic/Dance`, dll.) — mengklik irisan atau legenda genre langsung membuka daftar lagu genre tersebut di halaman Discover.
   - Dilengkapi ringkasan metrik popularitas, grafik batang distribusi skor popularitas (`0–100`), serta daftar peringkat **Lagu Terpopuler**.

2. **Beranda Discover dengan Filter Genre + Sorting Popularitas & Tahun Rilis**
   - Deretan tombol pill **Genre** (`Semua Genre` + 19 genre musik) menggantikan filter fitur audio mentah.
   - Tetap mempertahankan sorting manual (**Merge Sort**) berdasarkan **Popularity** (Tertinggi ↔ Terendah) dan **Release Year** (Terbaru ↔ Terlama), filter rentang/tahun rilis, serta toggle preview audio.

3. **Pemanfaatan Kolom `genre` & `genre_detail` di Seluruh Aplikasi**
   - Label genre tampil di setiap kartu lagu, halaman detail lagu (lengkap dengan sub-genre `genre_detail` dan tautan klik untuk menjelajahi genre terkait), hasil pencarian cepat (mendukung pencarian judul, artis, genre, dan sub-genre), antrean pemutar, serta pemutar audio bawah.
   - **Koleksi Album** mendukung filter berdasarkan genre serta menampilkan genre dominan tiap album.
   - **Rekomendasi Playlist Otomatis** merangkai 4 playlist tematik berbasis genre & kemiripan fitur audio menggunakan algoritma Graph.

4. **Koleksi Album, Favorit & Integrasi Langsung Spotify**
   - Pengelompokan album ketat berdasarkan pasangan `album + artist` sehingga album berjudul sama dari artis berbeda tidak tercampur.
   - Simpan lagu favorit secara persisten (`localStorage`) dan buka langsung lagu ke **Spotify Web / Spotify App** melalui `spotify_id`.

---

## Struktur Direktori Proyek

```text
.
├── public/data/tracks.genre.json             # Dataset terkompresi (65.795 lagu, 19 genre)
├── scripts/
│   ├── preprocess-music.mjs                  # Pipeline Music_enriched_genre (3).csv -> tracks.genre.json
│   └── verify-algorithms.ts                  # Automated verification suite untuk seluruh algoritma
├── src/
│   ├── algorithms/
│   │   ├── search.ts                         # Manual Trie, Binary Search, Linear Baseline
│   │   ├── sort.ts                           # Manual Merge Sort & Quick Sort
│   │   ├── graph.ts                          # Weighted Adjacency List + Dijkstra + BFS
│   │   ├── analytics.ts                      # Genre Insights, Popularity Insights & Album Grouping
│   │   └── index.ts                          # Barrel exports
│   ├── app/                                  # Next.js App Router (layout, globals, page)
│   ├── components/
│   │   ├── MelodifyApp.tsx                   # Orchestrator utama (Discover, Albums, Dashboard, Favorites)
│   │   ├── Navbar.tsx                        # Logo Vinyl + Montserrat + Navigasi + Search Bar
│   │   ├── HeroSection.tsx                   # Hero header + Spotlight Track
│   │   ├── SortPillBar.tsx                   # Genre Pills + Sorting Popularity & Release Year
│   │   ├── DashboardView.tsx                 # Pie Chart Genre + Grafik & Peringkat Popularitas
│   │   ├── AlbumsView.tsx                    # Koleksi Album + Filter Genre & Pencarian
│   │   ├── AlbumDetailView.tsx               # Detail Album & Daftar Lagu
│   │   ├── SongCard.tsx                      # Kartu lagu borderless pop-up dengan badge genre
│   │   ├── SongDetailView.tsx                # Detail lagu, genre/sub-genre, waveform & LISTEN ON
│   │   ├── RecommendedPlaylistsSection.tsx   # Rekomendasi Playlist otomatis berbasis genre & Graph
│   │   ├── FavoritesView.tsx                 # Halaman khusus daftar lagu favorit
│   │   ├── PlaylistQueueDrawer.tsx           # Drawer antrean playlist
│   │   └── StickyPlayer.tsx                  # Fixed bottom audio player
│   ├── hooks/                                # useMusicEngine, useAudioPlayer, useFavorites
│   ├── lib/                                  # dataset.ts, audioEngine.ts, spotify.tsx
│   ├── types/music.ts                        # TypeScript interfaces
│   └── workers/musicEngine.worker.ts         # Dedicated client-side Web Worker
├── next.config.mjs                           # Konfigurasi Next.js (i.scdn.co + cache header)
└── tailwind.config.ts                        # Palet warna Melodify
```

---

## Analisis Kompleksitas Algoritma (Big-O)

| Kategori | File | Algoritma / Struktur Data | Time Complexity | Space Complexity |
| :--- | :--- | :--- | :--- | :--- |
| **Search** | `src/algorithms/search.ts` | **Trie (Prefix Tree)** | Build: $O(N \cdot L)$, Query: $O(P + K)$ | $O(M + T)$ |
| **Search** | `src/algorithms/search.ts` | **Binary Search (Lower/Upper Bound)** | Build: $O(N \log N)$, Query: $O(\log N + K)$ | $O(N)$ |
| **Search** | `src/algorithms/search.ts` | **Linear Search (Baseline)** | $O(N \cdot M)$ | $O(K)$ |
| **Sort** | `src/algorithms/sort.ts` | **Top-Down Merge Sort** | Best/Avg/Worst: $O(N \log N)$ | $O(N)$ |
| **Sort** | `src/algorithms/sort.ts` | **Quick Sort** | Avg: $O(N \log N)$ | $O(\log N)$ |
| **Graph** | `src/algorithms/graph.ts` | **Weighted Adjacency List + Dijkstra** | $O((V + E) \log V)$ | $O(V + E)$ |
| **Graph** | `src/algorithms/graph.ts` | **BFS Level-Order Traversal** | $O(V + E)$ | $O(V)$ |
| **Analytics** | `src/algorithms/analytics.ts` | **Genre Aggregation, Popularity & Album Grouping** | $O(N + A \log A)$ | $O(A)$ |

---

## Cara Menjalankan & Deploy ke Vercel

```bash
npm install
npm run test:algo   # Verifikasi algoritma pada 65.795 lagu
npm run dev         # Jalankan lokal di http://localhost:3000
npm run build       # Verifikasi production build
```

Impor repositori **`naurafitriaramadhanii/spotify-search-sorting-engine-melodify`** di [vercel.com/new](https://vercel.com/new) dan klik **Deploy** (*zero-config*).
