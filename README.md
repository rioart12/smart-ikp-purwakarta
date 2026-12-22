# SmartIKP v2.0 — Sistem Monitoring Indeks Kualitas Komunikasi Publik

> Sistem monitoring **IKP (Indeks Kualitas Komunikasi Publik)** berbasis AI untuk **Dinas Komunikasi dan Informatika Kabupaten Purwakarta**. Menganalisis sentimen publik dari media sosial secara otomatis, mendeteksi isu publik, dan menyajikannya dalam dashboard interaktif real-time.

---

## Gambaran Umum

SmartIKP mengumpulkan data dari Twitter/X dan Instagram, menganalisis sentimen publik menggunakan lexicon berbasis AI (dengan opsi migration ke IndoBERT), mendeteksi topik dan isu secara otomatis, lalu memvisualisasikannya dalam dashboard interaktif agar pemerintah daerah dapat membuat keputusan berbasis data.

### Fitur Utama v2.0
- 🔍 **Issue Detection System** — Peringatan otomatis saat sentimen negatif melonjak
- 📊 **Evaluasi & Metodologi** — Halaman dedikasi untuk transparansi akurasi sistem
- 📥 **Export CSV** — Download laporan IKP dalam format CSV
- 🤖 **IndoBERT Ready** — Script BERT sentiment analysis siap digunakan
- 📈 **Topic Modeling** — Deteksi topik otomatis dengan LDA
- 🏗️ **System Architecture** — Visualisasi arsitektur lengkap di halaman Tentang

---

## Teknologi

**Frontend:**
- React 19 + Vite
- Tailwind CSS 3
- Chart.js + react-chartjs-2 (Doughnut, Line, Bar, Radar)
- Framer Motion
- React Router DOM 7

**Backend:**
- Python + Playwright (web scraping)
- Flask + Flask-CORS (API server)
- Sentiment Lexicon berbasis kamus kata Indonesia + Sunda

---

## Struktur Proyek

```
Project web ikp/
├── public/                              # Data CSV siap pakai (untuk frontend)
│   ├── data_purwakarta.csv              # Data YouTube
│   ├── data_twitter.csv                 # Data Twitter/X
│   └── data_instagram.csv              # Data Instagram
│
├── src/
│   ├── App.jsx                          # Routing utama
│   ├── main.jsx                         # Entry point React
│   ├── index.css                        # Global styles + Tailwind
│   │
│   ├── components/
│   │   ├── Layout.jsx                   # Layout dashboard (sidebar + content)
│   │   ├── Sidebar.jsx                  # Navigasi sidebar
│   │   ├── Logo.jsx                     # Logo SmartIKP
│   │   ├── Footer.jsx                   # Footer
│   │   ├── StatCard.jsx                 # Kartu statistik
│   │   ├── ChartCard.jsx                # Wrapper chart
│   │   ├── IKPGauge.jsx                 # Gauge meter skor IKP
│   │   ├── SentimentBadge.jsx           # Badge sentimen
│   │   ├── PlatformTabs.jsx             # Tab pemilih platform
│   │   └── AnimatedCounter.jsx          # Counter animasi
│   │
│   ├── context/
│   │   └── DataContext.jsx              # State management global (load & parse CSV)
│   │
│   ├── pages/
│   │   ├── LandingPage.jsx              # Landing page publik
│   │   ├── TentangPage.jsx              # Tentang SmartIKP + Arsitektur + Keyword Strategy + Limitasi + Future Work
│   │   ├── Dashboard.jsx                # Dashboard utama + Issue Detection Alerts
│   │   ├── SentimenPage.jsx             # Analisis sentimen detail
│   │   ├── TopikPage.jsx                # Topik publik & word cloud
│   │   ├── LaporanPage.jsx              # Laporan IKP lengkap + Export CSV
│   │   ├── EvaluasiPage.jsx             # Evaluasi & Metodologi (arsitektur, pipeline, akurasi, limitasi)
│   │   └── ScraperPage.jsx              # Kontrol scraper dari dashboard
│   │
│   └── utils/
│       ├── csvParser.js                 # Parser & transformasi data CSV
│       └── analytics.js                 # Fungsi skor, warna, format angka
│
├── scraper/
│   ├── twitter_scraper.py               # Scraper Twitter/X (Playwright)
│   ├── instagram_scraper.py             # Scraper Instagram (Playwright)
│   ├── clean_data.py                    # Pembersihan data Twitter
│   ├── clean_data_ig.py                 # Pembersihan data Instagram
│   ├── sentiment_lexicon.py             # Modul analisis sentimen
│   ├── bert_sentiment.py               # 🆕 BERT sentiment analysis (IndoBERT)
│   ├── topic_modeling.py               # 🆕 Topic modeling (LDA)
│   ├── api_server.py                    # Flask API server
│   ├── auto_update.py                   # Script otomasi harian
│   ├── auto_update.bat                  # Batch file Windows Task Scheduler
│   ├── reprocess_all.py                 # Re-clean & re-deploy semua data
│   ├── save_login.py                    # Simpan cookies login Twitter
│   └── save_login_ig.py                 # Simpan cookies login Instagram
│
├── positive.tsv                         # Kamus kata positif (lexicon)
├── negative.tsv                         # Kamus kata negatif (lexicon)
├── data_twitter_purwakarta.csv          # Data mentah Twitter
├── data_twitter_purwakarta_clean.csv    # Data bersih Twitter
├── data_instagram_purwakarta.csv        # Data mentah Instagram
├── data_instagram_purwakarta_clean.csv  # Data bersih Instagram
├── data_purwakarta_with_sentiment.csv   # Data YouTube + sentimen
│
├── index.html
├── package.json
├── vite.config.js
├── tailwind.config.js
└── postcss.config.js
```

---

## Halaman & Menu

### Halaman Publik

| Halaman | URL | Deskripsi |
|---------|-----|-----------|
| Landing Page | `/` | Intro, fitur, statistik, tombol masuk dashboard |
| Tentang | `/tentang` | Arsitektur sistem, metodologi, keyword strategy, keamanan/etika, limitasi, future work, tim |

### Dashboard (dengan Sidebar)

| Menu | URL | Deskripsi |
|------|-----|-----------|
| Dashboard | `/dashboard` | Overview: skor IKP gauge, **issue detection alerts**, distribusi sentimen, tren, stat card, rekomendasi AI |
| Analisis Sentimen | `/dashboard/sentimen` | Detail per platform: breakdown sentimen, bar chart kategori, tabel post dengan filter/search/sort/pagination |
| Topik Publik | `/dashboard/topik` | Word cloud kata populer, bar chart frekuensi topik, post per topik |
| Laporan IKP | `/dashboard/laporan` | Executive summary, radar chart 4 komponen IKP, tren skor, perbandingan platform, rekomendasi, **cetak/export CSV** |
| Evaluasi & Metode | `/dashboard/evaluasi` | 🆕 Arsitektur, pipeline sentimen, confusion matrix, akurasi, keyword strategy, limitasi, future roadmap |
| Scraper Control | `/dashboard/scraper` | Kontrol scraper, terminal real-time (SSE), status API, info file data |

---

## Alur Kerja Sistem

```
1. PENGUMPULAN DATA
   ├── twitter_scraper.py  → Login cookies → Search keywords → Tweets + Replies → CSV
   └── instagram_scraper.py → Login cookies → Hashtag & akun → Posts + Komentar → CSV

2. PEMBERSIHAN & ANALISIS
   ├── clean_data.py    → Bersihkan teks → Filter spam → Sentimen → data_twitter_clean.csv
   └── clean_data_ig.py → Bersihkan teks → Filter noise → Sentimen → data_instagram_clean.csv

3. DEPLOY KE FRONTEND
   └── Copy ke public/ → data_twitter.csv, data_instagram.csv, data_purwakarta.csv

4. FRONTEND MEMBACA DATA
   └── DataContext.jsx → Fetch CSV → Parse → Transform → Distribusi via React Context
```

---

## Komponen IKP (4 Indikator, Skala 0–100)

| Komponen | Deskripsi | Formula |
|----------|-----------|---------|
| Keterjangkauan Informasi | Seberapa luas informasi menjangkau masyarakat | `log10(total_engagement) × 15` |
| Respons Publik | Kualitas feedback dan partisipasi masyarakat | `rasio_positif × 1.3` |
| Kejelasan Informasi | Tingkat kejelasan dan pemahaman konten | `70 + (rasio_positif - 40) × 0.5` |
| Penanganan Isu Publik | Respon terhadap isu yang berkembang | `100 - (rasio_negatif × 2)` |

**Skala Penilaian:**
- 🟢 80–100 = Sangat Baik
- 🟡 60–79 = Baik
- 🟠 40–59 = Cukup
- 🔴 0–39 = Perlu Perbaikan

---

## Analisis Sentimen (Lexicon-Based)

Sistem menggunakan **pendekatan lexicon** (kamus kata), bukan machine learning.

Kamus sentimen mencakup:
- **positive.tsv / negative.tsv** — Kamus utama berbobot
- **Slang Indonesia** — 150+ kata gaul (mantap, gokil, parah, dll.)
- **Bahasa Sunda** — Kata umum sosmed Purwakarta (alus, hade, sae, nuhun, dll.)
- **Negation handling** — `tidak bagus` → negatif, `gak enak` → negatif
- **Emoji detection** — Emoji positif/negatif ikut dihitung
- **Konteks pemerintahan** — Frasa spesifik: `pelayanan buruk`, `gotong royong`, dll.

Hasil: **Positif** | **Negatif** | **Netral**

---

## Fitur Scraper Control

Dari halaman `/dashboard/scraper`:

| Aksi | Deskripsi |
|------|-----------|
| Scrape Twitter/X | Ambil tweets & replies terbaru |
| Scrape Instagram | Ambil posts & komentar terbaru |
| Scrape Semua | Twitter + Instagram + Cleaning + Deploy |
| Reprocess Data | Cleaning + sentiment ulang (tanpa scraping) |

**API Endpoints (Flask — port 5000):**
```
POST /api/scrape          → Mulai scraping
GET  /api/scrape/status   → Cek status scraper
GET  /api/scrape/logs     → Stream log real-time (SSE)
POST /api/scrape/stop     → Hentikan scraper
GET  /api/data/info       → Info file data
```

---

## Data yang Dikumpulkan

| Platform | Target | Jumlah |
|----------|--------|--------|
| Twitter/X | 12 keywords (Purwakarta, Bupati, Wisata, dll.) | Max 30 tweet + 20 reply/keyword |
| Instagram | 10 hashtag + 4 akun resmi | Max 20 post/source |
| YouTube | Data Purwakarta (sudah tersedia di CSV) | Video + Komentar |

---

## Cara Menjalankan

### Frontend

```bash
# Install dependencies
npm install

# Development server (port 5173)
npm run dev

# Build production
npm run build

# Preview build
npm run preview
```

### Backend — Scraper API

```bash
# Jalankan Flask API server (port 5000)
cd scraper
python api_server.py
```

### Otomasi Data

```bash
# Login & simpan cookies dulu (sekali saja)
python scraper/save_login.py        # Login Twitter
python scraper/save_login_ig.py     # Login Instagram

# Jalankan scraper manual
python scraper/auto_update.py                   # Semua platform
python scraper/auto_update.py --twitter         # Hanya Twitter
python scraper/auto_update.py --instagram       # Hanya Instagram
python scraper/auto_update.py --loop            # Loop tiap 24 jam

# Re-proses data yang sudah ada (tanpa scraping ulang)
python scraper/reprocess_all.py
```

### Python Dependencies

```bash
# Core
pip install playwright flask flask-cors
playwright install chromium

# BERT Sentiment (opsional)
pip install transformers torch pandas

# Topic Modeling (opsional)
pip install scikit-learn pandas numpy
```

---

## Fitur Baru v2.0

### 🚨 Issue Detection System

Dashboard secara otomatis mendeteksi dan menampilkan peringatan ketika:
- **Sentimen negatif ≥ 40%** → Alert KRITIS (merah)
- **Sentimen negatif ≥ 25%** → Alert PERINGATAN (kuning)
- **Skor IKP < 40** → Alert KRITIS skor rendah
- **Skor IKP < 60** → Alert PERINGATAN skor rendah

Alert dapat di-dismiss oleh pengguna dan otomatis muncul kembali saat data berubah.

### 📊 Halaman Evaluasi & Metodologi

Halaman baru `/dashboard/evaluasi` dengan 5 tab:
1. **Arsitektur** — Diagram alur sistem, tech stack, opsi deployment
2. **Metodologi** — Pipeline sentimen 10 langkah, contoh scoring, komposisi lexicon
3. **Evaluasi** — Confusion matrix, precision/recall/F1, 20 sampel evaluasi
4. **Keyword** — Strategi keyword 12 kata kunci, etika data
5. **Limitasi** — 6 keterbatasan sistem, 10 item future roadmap, lisensi

### 📥 Export CSV

Halaman Laporan IKP sekarang memiliki tombol **Export CSV** yang menghasilkan file berisi:
- Skor IKP dan distribusi sentimen
- Detail per komponen IKP
- Kekuatan dan area perbaikan
- Rekomendasi lengkap dengan prioritas

### 🤖 BERT Sentiment Analysis

Script `scraper/bert_sentiment.py` untuk analisis sentimen berbasis IndoBERT:
```bash
python scraper/bert_sentiment.py --input data_twitter_purwakarta_clean.csv --output data_twitter_bert.csv
```
- Menggunakan model `mdhugol/indonesia-bert-sentiment-classification`
- Batch processing dengan GPU support
- Perbandingan otomatis dengan hasil lexicon
- Output: label, confidence, probabilitas per kelas

### 📈 Topic Modeling (LDA)

Script `scraper/topic_modeling.py` untuk deteksi topik otomatis:
```bash
python scraper/topic_modeling.py --input data_twitter_purwakarta_clean.csv --n-topics 8
```
- Latent Dirichlet Allocation dengan TF-IDF
- Extended Indonesian stopwords (150+ kata)
- Cross-analysis sentimen per topik
- Output: CSV dengan label topik dan ringkasan

### 🏗️ Upgrade Halaman Tentang

Halaman `/tentang` sekarang mencakup:
- **Arsitektur Sistem** — Flow diagram visual 6 langkah
- **Tech Stack** — Grid 4 kategori teknologi
- **Strategi Keyword** — Tabel 12 keyword dengan platform & tujuan
- **Keamanan & Etika Data** — 6 prinsip keamanan
- **Keterbatasan Sistem** — 6 limitasi yang diakui
- **Pengembangan Masa Depan** — 10 item roadmap dengan prioritas
- **Lisensi** — Informasi penggunaan dan hak cipta

---

## Arsitektur Sistem

```
┌─────────────┐    ┌──────────────┐    ┌──────────────┐    ┌──────────────┐    ┌──────────────┐    ┌──────────────┐
│ Data Sources │ →  │   Scraping   │ →  │  Processing  │ →  │ Sentiment    │ →  │  Data Store  │ →  │  Frontend    │
│              │    │   Layer      │    │              │    │  NLP         │    │              │    │              │
│ • Twitter/X  │    │ • Playwright │    │ • Clean text │    │ • Lexicon    │    │ • CSV files  │    │ • React 19   │
│ • Instagram  │    │ • Cookie     │    │ • Normalize  │    │ • Slang dict │    │ • Auto       │    │ • Chart.js   │
│              │    │   Auth       │    │ • Dedup      │    │ • BERT (opt) │    │   deploy     │    │ • IKP Gauge  │
└─────────────┘    └──────────────┘    └──────────────┘    └──────────────┘    └──────────────┘    └──────────────┘
```

---

## Keterbatasan Sistem

1. **Lexicon-based**: Tidak dapat menangani sarkasme, ironi, atau konteks implisit
2. **Rate Limiting**: Twitter/X dan Instagram menerapkan rate limit
3. **Bias Data**: Hanya dari 2 platform (Twitter & Instagram)
4. **Bahasa Campuran**: Normalisasi bahasa campuran belum 100% sempurna
5. **Tanpa Ground Truth**: Belum ada dataset berlabel manual dari annotator ahli
6. **Cookie Dependency**: Scraper bergantung pada session cookie yang bisa expire

---

## Pengembangan Masa Depan

| Fitur | Prioritas | Status |
|-------|-----------|--------|
| IndoBERT Sentiment | Tinggi | 🟡 Script ready |
| Topic Modeling (LDA) | Tinggi | 🟡 Script ready |
| Issue Detection Alert | Tinggi | ✅ Implemented |
| Export CSV | Tinggi | ✅ Implemented |
| Evaluasi & Metodologi Page | Tinggi | ✅ Implemented |
| Real-Time WebSocket | Sedang | 🔴 Planned |
| Network Analysis | Sedang | 🔴 Planned |
| Platform Expansion (TikTok/FB) | Sedang | 🔴 Planned |
| Database Migration | Sedang | 🔴 Planned |
| User Management & Auth | Rendah | 🔴 Planned |

---

## Pengembang

| Nama | Peran |
|------|-------|
| Tim SmartIKP | Pengembang Sistem |
| Diskominfo Kab. Purwakarta | Pembina & Stakeholder |

---

*SmartIKP v2.0 — AI-Powered Public Communication Monitoring untuk Kabupaten Purwakarta*
*© 2024-2025 Tim SmartIKP & Diskominfo Purwakarta*
