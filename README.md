# MELODIFY — Spotify Music Explorer & Smart Graph Playlist Engine

Aplikasi web **Music Explorer & Smart Playlist Generator** modern berbasis **Next.js (App Router) + TypeScript + Tailwind CSS** yang mengolah dataset Spotify **`Music.csv` (65.795 lagu)** menggunakan implementasi **algoritma & struktur data manual (from scratch)** tanpa bergantung pada `.sort()` maupun `.filter()` bawaan JavaScript untuk fitur utamanya.

Dirancang dengan tata letak minimalis fungsional terinspirasi dari **NCS (ncs.io)** yang dipadukan dengan skema **Dark Neon UI** (`#142030` Deep Navy, `#241C40` Dark Violet-Slate, `#CDF27E` Acid Neon Lime, `#6F4BF2` Electric Purple, dan `#FF5C8D` Stellar Strawberry), serta siap **zero-config deployment di Vercel**.

---

## Fitur Utama

1. **Instant Autocomplete Search Engine (`Trie` + `Binary Search` vs `Linear Search`)**
   - Shortcut keyboard `/` langsung memfokuskan search bar pill di navbar.
   - Beralih secara live antara **Trie (Prefix Tree)**, **Lower/Upper-Bound Binary Search**, dan **Linear Search Baseline**.
   - Menampilkan waktu eksekusi pencarian dalam milidetik (`ms`), jumlah operasi/node yang dikunjungi, serta rasio percepatan (*speedup factor*) dibanding Linear Search.

2. **Manual Audio Feature Sorting (`Merge Sort` & `3-Way Quick Sort`)**
   - Mengurutkan 24.000+ lagu berdasarkan 8 fitur audio riil Spotify (`Danceability`, `Energy`, `Valence`, `Loudness`, `Acousticness`, `Speechiness`, `Instrumentalness`, `Liveness`) secara **Ascending** maupun **Descending**.
   - Dilengkapi indikator real-time jumlah perbandingan (*comparisons*), jumlah merge/swap, dan durasi eksekusi (`ms`).

3. **Smart Playlist Generator via Weighted Similarity Graph (`Adjacency List` + `Dijkstra` / `BFS`)**
   - Memetakan setiap lagu menjadi vertex dengan vektor 5 dimensi ternormalisasi `[danceability, energy, valence, acousticness, loudness_norm]`.
   - Menghitung bobot edge menggunakan **Euclidean Distance** atau **Cosine Similarity**.
   - Menelusuri graph menggunakan **Dijkstra + Greedy Nearest-Neighbor Walk (Binary Min-Heap)** atau **BFS Level-Order Traversal (FIFO Queue)** untuk membentuk playlist bertransisi *vibe* mulus.
   - Dilengkapi **Interactive SVG Graph Visualizer** (baik di tab penuh maupun pada slide-up **Graph Playlist Drawer** dari Sticky Bottom Player) dengan inspektor vektor 5D tiap node dan fitur *Re-seed Here*.

4. **Live Algorithm Benchmark Lab & Client-Side Web Worker**
   - Seluruh pengindeksan Trie, Binary Search table, sorting 24.000 lagu, dan pembangunan Graph berjalan di **Dedicated Web Worker** (`src/workers/musicEngine.worker.ts`) agar UI tetap 60 FPS tanpa *main-thread blocking*.
   - Sticky Audio Player memutar **Spotify 30s MP3 Preview** secara langsung, dengan *graceful fallback* ke **Feature-Driven Web Audio Vibe Synthesizer** apabila link preview Spotify tidak tersedia.

---

## Manajemen & Optimasi Dataset untuk Vercel

File mentah `Music.csv` berukuran **~20,4 MB (65.795 baris)**. Mengirim atau membundel file CSV mentah ke Serverless Function berisiko terkena batas ukuran bundle dan waktu muat lambat.

Solusi optimasi di Melodify (`scripts/preprocess-music.mjs`):
- **Data Cleaning & Deduplication:** Membuang baris dengan nilai sentinel `-1.0`/NaN, menormalkan kolom `preview`/`img`, serta deduplikasi berdasarkan `spotify_id` dan pasangan `name + artist`.
- **Prioritas Kualitas:** Memprioritaskan 18.986 lagu yang memiliki *cover art* Spotify (`i.scdn.co`) **sekaligus** URL MP3 preview (`p.scdn.co`), dilengkapi hingga **24.000 track bersih** dengan album art lengkap.
- **Compact Tuple Encoding & URL Factoring:** Memfaktorkan prefix berulang `https://i.scdn.co/image/` dan `https://p.scdn.co/mp3-preview/...?cid=...` serta membulatkan float ke 3 angka desimal.
- **Hasil:** File `public/data/tracks.min.json` hanya **4,24 MB mentah (~1,2 MB Gzip/Brotli di Vercel Edge CDN)** dan tidak membebani bundle serverless Next.js sama sekali.

> **Catatan Skema Dataset `Music.csv`:** Kolom numerik aktual pada `Music.csv` terdiri dari 8 fitur audio riil (`danceability`, `energy`, `loudness`, `speechiness`, `acousticness`, `instrumentalness`, `liveness`, `valence`) tanpa kolom `tempo`/`duration_ms`. Oleh karena itu, fitur Sorting mencakup seluruh 8 atribut riil tersebut, dan vektor kemiripan Graph menggunakan 5 dimensi riil ternormalisasi `[danceability, energy, valence, acousticness, loudness_norm]`.

---

## Struktur Direktori Proyek

```text
.
├── public/
│   └── data/
│       └── tracks.min.json            # Dataset hasil optimasi (24.000 track, ~1.2 MB gzip)
├── scripts/
│   ├── preprocess-music.mjs           # Pipeline konversi Music.csv(.zip) -> tracks.min.json
│   └── verify-algorithms.ts           # Automated verification & benchmark suite
├── src/
│   ├── algorithms/
│   │   ├── search.ts                  # Manual Trie, Binary Search (Lower/Upper Bound), Linear Search
│   │   ├── sort.ts                    # Manual Merge Sort & Iterative 3-Way Quick Sort
│   │   ├── graph.ts                   # Weighted Adjacency List, Min-Heap Dijkstra, FIFO BFS
│   │   └── index.ts                   # Barrel exports & Full Benchmark Runner
│   ├── app/
│   │   ├── globals.css                # Dark Neon mesh theme & custom audio range styles
│   │   ├── layout.tsx                 # Plus Jakarta Sans + JetBrains Mono font setup
│   │   └── page.tsx                   # App Router entry point
│   ├── components/
│   │   ├── MelodifyApp.tsx            # Orchestrator utama (Discover, Graph, Benchmark tabs)
│   │   ├── Navbar.tsx                 # Top Navbar NCS-style + Pill Search ('/') + Telemetry
│   │   ├── SortPillBar.tsx            # Sort Pills + Merge/Quick toggle + Asc/Desc + ms badge
│   │   ├── SongCard.tsx               # Kartu lagu persegi rounded-2xl + overlay Neon Lime
│   │   ├── GraphVisualizer.tsx        # Canvas SVG interaktif + 5D Node Inspector + Queue
│   │   ├── GraphDrawer.tsx            # Slide-up modal visualizer dari Sticky Bottom Player
│   │   ├── AlgoBenchmarkView.tsx      # Lab benchmark live & tabel analisis Big-O
│   │   └── StickyPlayer.tsx           # Fixed bottom player + gradient seekbar + View Graph CTA
│   ├── hooks/
│   │   ├── useMusicEngine.ts          # React hook komunikasi dengan Web Worker
│   │   └── useAudioPlayer.ts          # Audio player state + Spotify MP3 / Vibe Synth fallback
│   ├── lib/
│   │   ├── dataset.ts                 # Hydrator compact tuple JSON -> Song[]
│   │   └── audioEngine.ts             # Web Audio API Vibe Synthesizer fallback
│   ├── types/
│   │   └── music.ts                   # TypeScript interfaces & metadata fitur audio
│   └── workers/
│       └── musicEngine.worker.ts      # Dedicated client-side Web Worker
├── next.config.mjs                    # Konfigurasi Next.js (i.scdn.co / unoptimized images)
├── tailwind.config.ts                 # Palet warna custom Dark Navy + Neon Lime + Purple/Pink
└── package.json
```

---

## Analisis Algoritma & Kompleksitas (Big-O)

Seluruh algoritma inti ditulis secara manual di direktori `src/algorithms/`:

| Kategori | File | Algoritma / Struktur Data | Time Complexity | Space Complexity | Catatan Implementasi |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Search** | `src/algorithms/search.ts` | **Trie (Prefix Tree)** | Build: $O(N \cdot L)$<br>Query: $O(P + K)$ | $O(M + T)$ | Mengindeks judul, artis, dan token kata; deduplikasi hasil dengan `Uint32Array` stamp bitmap ($O(1)$). |
| **Search** | `src/algorithms/search.ts` | **Binary Search Index** | Build: $O(N \log N)$<br>Query: $O(\log N + K)$ | $O(N)$ | Array diurutkan manual dengan `mergeSortByStringKey`, lalu dicari via `lowerBound` & `upperBoundPrefix`. |
| **Search** | `src/algorithms/search.ts` | **Linear Search (Baseline)** | $O(N \cdot M)$ | $O(K)$ | Pemindaian sekuensial manual sebagai pembanding performa real-time di UI. |
| **Sort** | `src/algorithms/sort.ts` | **Top-Down Merge Sort** | Best/Avg/Worst:<br>$O(N \log N)$ | $O(N)$ | **Stable sort**, buffer bantu dialokasikan sekali (reused) + skip merge jika subarray sudah terurut. |
| **Sort** | `src/algorithms/sort.ts` | **Iterative 3-Way Quick Sort** | Avg: $O(N \log N)$<br>Dup: $O(N)$<br>Worst: $O(N^2)$ | $O(\log N)$ | Partisi 3-arah (*Dutch National Flag*) + *Median-of-Three pivot* + *Insertion Sort cutoff* ($\le 16$), anti-degradasi pada fitur audio bernilai duplikat. |
| **Graph** | `src/algorithms/graph.ts` | **Weighted Adjacency List + Dijkstra (Min-Heap)** | Subgraph: $O(N \log V + V^2 \log K)$<br>Dijkstra: $O((V + E) \log V)$ | $O(V + E)$ | Menggunakan `BoundedMaxHeap` (seleksi kandidat) dan `BinaryMinHeap` manual untuk shortest vibe-transition path. |
| **Graph** | `src/algorithms/graph.ts` | **BFS Level-Order Traversal** | $O(V + E)$ | $O(V)$ | Menggunakan manual $O(1)$ `FIFOQueue` untuk eksplorasi tetangga *vibe* lapis demi lapis. |

### Hasil Verifikasi Aktual (`npm run test:algo` pada 24.000 Lagu)

- **Search `"blinding"`**: Trie `0.51 ms` | Binary Search `0.20 ms` vs Linear Search `15.31 ms` (**30x – 75x lebih cepat**)
- **Merge Sort (`energy desc`)**: `~55 ms` | `333.310` comparisons (24.000 lagu)
- **3-Way Quick Sort (`instrumentalness desc`)**: `~51 ms` | `82.227` comparisons (sangat efisien pada banyak nilai `0.0`)
- **Graph Dijkstra (Euclidean, 10 lagu)**: `~29 ms` | Smoothness **98,3%**
- **Graph BFS (Cosine, 10 lagu)**: `~17 ms` | Smoothness **99,9%**

---

## Cara Menjalankan Secara Lokal

### Prasyarat
- Node.js `>= 18.18.0`
- npm `>= 9.0.0`

### Langkah Instalasi

```bash
# 1. Clone repositori
git clone https://github.com/naurafitriaramadhanii/spotify-search-sorting-engine-melodify.git
cd spotify-search-sorting-engine-melodify

# 2. Install dependencies
npm install

# 3. (Opsional) Regenerasi dataset terkompresi jika mengganti Music.csv / Music.csv.zip
npm run preprocess

# 4. Jalankan unit test & verifikasi algoritma pada 24.000 lagu
npm run test:algo

# 5. Jalankan development server
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000) di browser.

---

## Push ke GitHub & Deployment ke Vercel (Zero-Config)

### 1. Push ke GitHub

```bash
git init
git add .
git commit -m "feat: initial Melodify Next.js music explorer with custom Search, Sort, and Graph engines"
git branch -M main
git remote add origin https://github.com/naurafitriaramadhanii/spotify-search-sorting-engine-melodify.git
git push -u origin main
```

### 2. Deploy ke Vercel

1. Masuk ke [vercel.com/new](https://vercel.com/new) dan login menggunakan akun GitHub.
2. Pilih repositori **`naurafitriaramadhanii/spotify-search-sorting-engine-melodify`**.
3. Vercel akan otomatis mendeteksi framework **Next.js** dengan konfigurasi default:
   - **Build Command:** `npm run build`
   - **Output Directory:** `.next`
   - **Environment Variables:** Tidak diperlukan (*zero-config*).
4. Klik **Deploy** — dalam ~1 menit aplikasi siap diakses secara publik dengan asset `public/data/tracks.min.json` terkompresi Brotli otomatis oleh Vercel Edge CDN dan gambar album `i.scdn.co` sudah dikonfigurasi di `next.config.mjs`.
