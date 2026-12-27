# Alokasi Modal Saham dengan 0/1 Knapsack: Iteratif vs Rekursif

Tugas Besar Analisis Kompleksitas Algoritma, Semester Ganjil 2026/2027, S1 Informatika, Universitas Telkom.

**Anggota kelompok**
- Diandra Rafi Ramadhan (103012500400)
- Muhammad Fadlurrahman Safar
- Mehtar Nafisa Krisnu

Aplikasi web (HTML, CSS, JavaScript) yang menyelesaikan persoalan **alokasi modal ke saham** dengan algoritma 0/1 Knapsack, lalu membandingkan running time versi **iteratif** dan **rekursif**. Kompleksitas teoretis kedua algoritma: **O(n·W)**.

---

## 1. Cara Menjalankan (localhost)

**Prasyarat:** Node.js versi 18 atau lebih baru (cek dengan `node -v`). Tidak ada paket tambahan yang perlu diinstal.

```bash
cd knapsack-saham
npm start
```

Lalu buka **http://localhost:3000** di browser. Hentikan server dengan `Ctrl + C`.

Tanpa npm, bisa juga dengan `node server.js`. Port dan alamat dapat diubah lewat variabel lingkungan:

```bash
PORT=8080 node server.js                 # Linux / macOS
$env:PORT=8080; node server.js           # Windows PowerShell
```

Seluruh berkas (termasuk Chart.js di `public/vendor/`) disimpan lokal, sehingga aplikasi bisa berjalan tanpa internet.

---

## 2. Fitur (sesuai Application Requirement)

| No | Fitur | Lokasi di aplikasi |
|---|---|---|
| 1 | Antarmuka utama | Seluruh halaman |
| 2 | Pilihan algoritma: iteratif, rekursif, atau keduanya | Bagian 1, dropdown Algoritma |
| 3 | Input size dapat ditentukan (n dan W) | Bagian 1 dan Bagian 3 |
| 4 | Tabel perbandingan running time iteratif vs rekursif | Bagian 3 |
| 5 | Grafik running time | Bagian 4 |

---

## 3. Alur Penggunaan

### A. Hitung alokasi (Bagian 1 dan 2)
1. Data saham asli dimuat otomatis dari folder `data/`. (Opsional) Unggah CSV lain lewat **Unggah CSV lain** untuk menggantikan data server.
2. Atur parameter:

| Parameter | Arti | Batas |
|---|---|---|
| Algoritma | Iteratif, Rekursif (memoization), atau Keduanya | - |
| Jumlah saham (n) | Banyak saham yang dipertimbangkan | 1 sampai 3000 |
| Modal / kapasitas W (USD) | Modal yang tersedia | 10 sampai 50000 |
| Saham per lot | Satu lot terdiri dari berapa saham | 1 sampai 1000 |
| Jendela data (tahun terakhir) | Panjang riwayat harga untuk menghitung return | 1 sampai 30 |

3. Klik **Hitung alokasi**. Bagian 2 menampilkan modal terpakai, expected return, return terhadap modal, daftar saham terpilih, dan waktu eksekusi. Bila memilih "Keduanya", aplikasi juga memeriksa apakah nilai optimal kedua algoritma sama.

### B. Uji running time (Bagian 3 dan 4)
1. Pilih variabel yang diubah:
   - **n** (W tetap diambil dari kolom W di Bagian 1), atau
   - **W** (n tetap diambil dari kolom n di Bagian 1).
2. Isi **Daftar ukuran input**, dipisah koma, misalnya `10,50,100,200,300,500,750,1000`.
3. Atur **Pengulangan (median)**, 1 sampai 9. Setiap ukuran diukur beberapa kali dan diambil nilai tengahnya untuk mengurangi derau.
4. (Opsional) Centang **rekursif murni** untuk menyertakan pembanding O(2ⁿ). Hanya dijalankan pada n ≤ 22.
5. (Opsional) Centang **Skala log** agar kurva yang jauh berbeda tetap terbaca.
6. Klik **Jalankan benchmark**. Tabel terisi per ukuran dan grafik digambar setelah selesai.

Kolom tabel: ukuran, n, W, waktu iteratif (ms), waktu rekursif memo (ms), waktu rekursif murni (bila dicentang), rasio rekursif/iteratif, dan penanda apakah nilai optimalnya sama.

---

## 4. Pemodelan Masalah

Setiap saham adalah satu **item** Knapsack:

| Simbol | Arti | Cara menghitung |
|---|---|---|
| w_i | Biaya (bobot) | Harga Adj Close terakhir × saham per lot, dibulatkan ke bilangan bulat USD (minimal 1) |
| r_i | Return tahunan | Rata-rata return harian × 252, dari Adj Close pada jendela data, dibatasi −50% sampai +150% |
| v_i | Nilai | w_i × r_i (expected return dalam USD) |
| W | Kapasitas | Modal yang diisi pengguna |

Tujuan: memaksimalkan Σ v_i·x_i dengan syarat Σ w_i·x_i ≤ W dan x_i ∈ {0, 1}.

Saham dengan v_i ≤ 0 tidak pernah dipilih karena melewatinya selalu lebih baik.

---

## 5. Sumber Data

### Data asli (CSV Kaggle)
Letakkan berkas CSV di folder `data/` (proyek ini sudah menyertakan 33 berkas), lalu muat ulang halaman. Server membacanya melalui endpoint `GET /api/stocks?years=N`. Berkas CSV juga dapat diunggah langsung dari browser. Sumber dataset: [Stock Market Dataset](https://www.kaggle.com/datasets/jacksoncrow/stock-market-dataset) (folder `stocks/`). Format yang dibaca: satu berkas per ticker dengan kolom `Date, Open, High, Low, Close, Adj Close, Volume`. Ticker diambil dari nama berkas.

Proses saat berkas diunggah:
1. Aplikasi membaca kolom `Adj Close` (bila tidak ada, memakai `Close`) dan membuang baris dengan harga ≤ 0.
2. Batas jendela dihitung dari tanggal data terakhir dikurangi N tahun.
3. Saham **dilewati** bila riwayatnya mulai setelah batas jendela (lebih dari 10 hari) atau datanya kurang dari 30 hari. Jumlah saham yang dipakai dan dilewati ditampilkan di layar.
4. Return tahunan dihitung dari harga di dalam jendela.

### Data simulasi
Bila saham asli kurang dari n (misalnya n = 1000 untuk uji skala), sisanya dilengkapi saham simulasi bernama `SIM0001`, `SIM0002`, dan seterusnya:
- harga acak 10 sampai 400 USD, return tahunan acak −10% sampai +45%,
- dibangkitkan dengan seed tetap, sehingga saham ke-i selalu sama pada setiap n dan hasil benchmark dapat diulang,
- ditandai "(sim)" pada tabel hasil.

Saham asli selalu dipakai lebih dulu. Tanpa CSV, seluruh data adalah simulasi.

---

## 6. Algoritma

Ketiganya memakai relasi yang sama. f(i, c) adalah nilai maksimum dari saham ke-i sampai terakhir dengan sisa modal c:

- f(n, c) = 0
- f(i, c) = f(i+1, c) bila w_i > c
- f(i, c) = max( f(i+1, c), v_i + f(i+1, c − w_i) ) bila w_i ≤ c

| Algoritma | Fungsi di kode | Cara kerja | Waktu | Ruang |
|---|---|---|---|---|
| Iteratif (bottom-up) | `knapIter` | Dua perulangan bersarang: saham 0..n−1, lalu kapasitas W turun ke w_i. Memakai `dp` 1 dimensi dan matriks `keep` untuk rekonstruksi | O(n·W) | O(n·W) |
| Rekursif + memoization | `knapRec` | Fungsi `f(i, c)` memanggil dirinya, hasil disimpan di tabel `memo` agar tiap keadaan dihitung sekali | O(n·W) | O(n·W) + stack O(n) |
| Rekursif murni | `knapNaive` | Seperti di atas tanpa `memo`, subpersoalan dihitung berulang | O(2ⁿ) | stack O(n) |

Rekonstruksi daftar saham terpilih:
- Iteratif: menelusuri `keep` dari saham terakhir ke pertama.
- Rekursif: menelusuri dari saham pertama; saham dipilih bila `f(i, c) ≠ f(i+1, c)`.

---

## 7. Cara Pengukuran Waktu

- Fungsi `timeIt` memakai `performance.now()`.
- Setiap ukuran diulang sebanyak nilai Pengulangan, lalu diambil **median**.
- Waktu mencakup alokasi tabel (`dp`/`keep` atau `memo`) dan rekonstruksi, karena keduanya bagian dari algoritma.
- Pembuatan data saham tidak dihitung.
- Rekursif murni hanya dijalankan satu kali per ukuran.
- Hasil dibulatkan: di bawah 1 ms ditampilkan 3 desimal, selebihnya 2 desimal.
- Nilai optimal iteratif dan rekursif dibandingkan; selisih lebih dari 10⁻⁶ ditandai "Tidak".

---

## 8. Batasan dan Penanganan Error

| Kondisi | Perilaku |
|---|---|
| n × W > 60 juta | Hitung alokasi: ditolak dengan peringatan. Benchmark: ukuran itu dilewati |
| n > 3000 pada benchmark | Ukuran dilewati |
| Rekursif kehabisan stack atau memori | Waktu ditampilkan "gagal" |
| Rekursif murni, n > 22 | Kolom diisi "-" |
| Halaman tidak terbuka | Pastikan `npm start` berjalan dan port 3000 tidak dipakai program lain |
| Data saham asli tidak muncul | Pastikan ada berkas `.csv` di folder `data/`; bila tidak, aplikasi memakai data simulasi |

Catatan:
- O(n·W) bersifat **pseudo-polinomial**: W adalah nilai numerik modal, bukan panjang masukan dalam bit.
- Rekursif memo memakai tabel `Float64Array` berukuran (n+1)(W+1), jadi memori besar pada n × W mendekati batas.
- Model tidak memperhitungkan risiko, korelasi antar saham, maupun biaya transaksi. Hasil alokasi adalah latihan algoritma, bukan rekomendasi investasi.

---

## 9. Reproduksi Contoh Hasil

Dengan 33 CSV (13 berkas berawalan CF/CM dan 20 berawalan AC) yang dipakai kelompok, data berakhir 1 April 2020:

| Parameter | Nilai |
|---|---|
| n | 24 (otomatis, saham dengan riwayat penuh 5 tahun) |
| W | 1500 |
| Saham per lot | 10 |
| Jendela data | 5 |

Hasil yang diharapkan: saham terpilih ACLS, ACNB, ACRE, CFBK, CFFI, CMS; biaya 1.498 USD; expected return **204,33 USD** per tahun. Hasil ini juga dicocokkan dengan perhitungan independen di Python.

---

## 10. Struktur Berkas dan Kode

```
knapsack-saham/
├── package.json        # perintah npm start
├── server.js           # server lokal + API data saham
├── data/               # berkas CSV saham (Kaggle)
├── public/
│   ├── index.html      # struktur halaman
│   ├── style.css       # tampilan (mode terang dan gelap)
│   ├── app.js          # seluruh logika aplikasi di browser
│   └── vendor/chart.umd.js   # Chart.js 4.4.1 (lokal)
└── README.md
```

**Pembagian tugas:**
- `server.js` menyajikan berkas statis dan menyediakan `GET /api/stocks?years=N`. Endpoint ini membaca CSV di `data/`, menerapkan jendela data, lalu mengembalikan harga terakhir dan return tahunan tiap saham dalam JSON.
- `public/app.js` menjalankan ketiga algoritma dan pengukuran waktu **di browser**. Seluruh benchmark diukur di lingkungan yang sama.

Isi `public/app.js`:

| Bagian | Isi |
|---|---|
| `rng`, `makeStocks` | Pembangkit angka acak dan pembentuk daftar saham (asli + simulasi) |
| `toItems` | Mengubah saham menjadi larik bobot `w` dan nilai `v` |
| `rebuild` dan handler CSV | Membaca CSV, menerapkan jendela data, menghitung return |
| `knapIter`, `knapRec`, `knapNaive` | Tiga algoritma |
| `timeIt` | Pengukuran waktu dengan median |
| `#run` handler | Hitung alokasi tunggal |
| `#bench` handler dan `draw` | Benchmark, tabel, dan grafik Chart.js |

Teknologi: Node.js (modul bawaan `http`, `fs`, `path`), HTML, CSS, JavaScript murni, dan Chart.js 4.4.1.

---

## 11. Referensi

- Kaggle. Stock Market Dataset (Jackson Crow). https://www.kaggle.com/datasets/jacksoncrow/stock-market-dataset
- Cormen, T. H., dkk. Introduction to Algorithms, 4th ed. MIT Press, 2022.
- Levitin, A. Introduction to the Design and Analysis of Algorithms, 3rd ed. Pearson, 2012.
