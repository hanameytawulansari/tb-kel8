# Pengujian Tugas Besar: tb-kel8

| | |
|---|---|
| Kelompok | 08 |
| Kelas | 5A |
| Studi kasus | Tiket Konser Lokal (Sistem Penjualan Tiket Konser Lokal) |
| Repo | https://github.com/hanameytawulansari/tb-kel8 |
| URL production | https://tb-kel8-production.up.railway.app |
| Penguji fungsional dan reliability | Maharani Palupi |


## Tabel 1. Kebutuhan → kriteria lulus

Sumber: `docs/kebutuhan.md` (P9). Aplikasi yang di-deploy di P10 adalah aplikasi dasar buku tamu (halaman utama, `/tamu`, `/health`) sebagai padanan sistem tiket konser. Pemesanan tiket diuji lewat padanannya, yaitu menyimpan data ke database lewat `POST /tamu`.

| Kebutuhan (kebutuhan.md) | Skenario uji | Kriteria lulus | Asal kriteria |
|---|---|---|---|
| 5.1–5.2 Pengguna melihat daftar dan informasi konser (halaman utama) | F-01: `GET /` | 200, halaman tampil | kebutuhan.md |
| 5.4 Pengguna memesan tiket (padanan: simpan data) | F-02: `POST /tamu` dengan data valid | 302, data muncul di daftar | kebutuhan.md |
| 5.4 Pemesanan dengan input tidak valid ditolak | F-03: input kosong; F-04: `nama[]=x` | 400 (bukan 500) | kebutuhan.md |
| Halaman yang tidak ada | F-05: `GET /tidak-ada` | 404 | modul P10 |
| Sistem sehat dan terhubung ke database | F-06: `/health` normal; F-07: DB dimatikan (lokal) | 200, `db: ok`; 503 tanpa detail rahasia | modul P10 |
| Latency halaman utama (bagian 4) | k6: `GET /` pada 25 → 50 → 100 VU, masing-masing 1 menit (compose lokal) | p95 < 3 detik pada 100 VU | kebutuhan.md |
| Latency proses pemesanan (bagian 4) | k6: `POST /tamu` pada 100 VU, 1 menit (bila skrip ditambah) | p95 < 5 detik pada 100 VU | kebutuhan.md |
| Uptime 99,5% per bulan (bagian 4) | Uptime monitor ke `/health` tiap 5 menit, ≥ 24 jam | Uptime ≥ 99,5% (24 jam = 288 cek, maksimal 1 cek gagal) | kebutuhan.md |

Catatan:
- Kebutuhan 5.3 (registrasi dan login) dan 5.5 (admin mengelola konser) tidak diuji di P10 karena aplikasi uji belum memiliki fitur tersebut.
- 100 VU diambil dari "pengguna bersamaan" skenario 1.000 pengguna. Skenario 10.000 pengguna (1.000 bersamaan) melebihi batas 100 VU di modul, jadi tidak diuji.
- Error rate (< 1%) dan waktu pulih (< 5 menit) tidak tercantum di Tabel 1, tetapi tetap diukur sesuai modul (Bagian E dan F.3) dan dicatat di Tabel 5 sebagai ukuran tambahan.

---

## Tabel 2. Hasil uji fungsional (D.2)

Diuji pada compose lokal (`http://localhost:8080`), 15 Desember 2026. Uji ulang ke URL production (Railway): lihat bagian D.3 (production belum memuat perbaikan F-04).

| ID | Langkah | Diharapkan | Aktual | Status |
|---|---|---|---|---|
| F-01 | Buka halaman utama (GET /) | 200, judul tampil | 200 | Lulus |
| F-02 | Simpan nama "Ani" (POST /tamu) | 302, Ani muncul di daftar | 302; entri "ani" tampil di daftar halaman utama (screenshot C.6) | Lulus |
| F-03 | Simpan nama kosong (curl) [kasus negatif] | Ditolak, 400 | 400 | Lulus |
| F-04 | Kirim `nama[]=x` (curl) [kasus negatif] | Ditolak, 400 | 500 (sebelum perbaikan); 400 (sesudah, lokal); 500 di production | Gagal; lulus setelah PR #6 (lokal); production belum ter-deploy |
| F-05 | Buka `/tidak-ada` [kasus negatif] | 404 | 404 | Lulus |
| F-06 | `/health` saat DB normal | 200, `db: ok` | 200, `{"status":"ok","db":"ok"}` | Lulus |
| F-07 | `/health` saat DB mati (lokal) [kasus negatif] | 503, tanpa detail rahasia | 503, `{"status":"error","db":"gagal"}` | Lulus |

**Ringkasan:** 6 dari 7 test case lulus pada uji pertama (gagal: F-04). Setelah PR #6, 7 dari 7 lulus pada compose lokal. Pada production (Railway), F-04 masih 500 karena versi PR #6 belum ter-deploy (lihat D.3). Fitur kasus kelompok (F-08) tidak dipakai karena aplikasi uji belum memiliki fitur tiket sungguhan.

Pada F-07, isi respons hanya status umum (`error`, `gagal`), tanpa password atau alamat database.

---

## Temuan F-04 dan perbaikannya (D.3)

**Gejala.** Permintaan `nama[]=x` ke `/tamu` menghasilkan HTTP 500, padahal seharusnya ditolak dengan 400.

**Bukti log** (`docker compose logs app`, 15 Desember 2026 pukul 10:05 UTC):

```
PHP Fatal error: Uncaught TypeError: trim(): Argument #1 ($string) must be of type string, array given in /var/www/html/index.php:38
```

**Penyebab.** Kode memanggil `trim()` langsung pada `$_POST["nama"]`. Dengan `nama[]=x`, PHP menerima array, bukan teks, sehingga `trim()` menghasilkan TypeError. Atribut `required` di form tidak membantu karena curl dan bot tidak memakai form; validasi harus ada di sisi server.

**Perbaikan** (PR #6 "fix: tolak nama bertipe array (F-04)", branch `fix/f04-tipe-nama`, sudah di-merge):

```diff
-$nama = trim($_POST["nama"] ?? "");
+$nama = $_POST["nama"] ?? "";
+$nama = is_string($nama) ? trim($nama) : ""; // F-04: array ditolak
 if ($nama === "") { http_response_code(400); echo "nama wajib diisi"; exit; }
```

Baris `if ($nama === "")` tidak berubah.

**Uji ulang setelah perbaikan:**

| Input | Diharapkan | Aktual (lokal) | Aktual (production, Railway) |
|---|---|---|---|
| `nama[]=x` | 400 | 400 | **500** |
| `nama=` | 400 | 400 | 400 |
| `nama=Budi` | 302 | 302 | 302 |

Halaman utama production menjawab 200. Uji ulang ke `https://tb-kel8-production.up.railway.app` menunjukkan `nama[]=x` masih menghasilkan 500, yaitu perilaku kode lama sebelum PR #6, sedangkan `nama=` sudah 400 sejak awal. Artinya **perbaikan F-04 belum berjalan di production**: PR #6 sudah di-merge ke `main` dan lolos di lokal, tetapi deploy ulang ke Railway belum berhasil dilakukan (kendala deploy: TODO penyebab dari peran 2). Teks server pada halaman production (`rep-5db00fe0-e99846213c0c-0-0`) juga tidak berubah dibanding sebelum PR #6, sejalan dengan itu. Setelah production ter-deploy ulang, uji ini diulang dan kolom production diperbarui.

**Catatan proses.** Percobaan pertama perbaikan sempat menghapus baris `if ($nama === "")`, sehingga ketiga uji menghasilkan 302 (nama kosong dan array ikut lolos). Hal ini ketahuan dari uji ulang dan dari `git diff`, lalu diperbaiki sebelum di-merge. Pelajarannya: setiap perbaikan perlu diuji ulang pada kasus yang sebelumnya lulus (F-03), bukan hanya kasus yang diperbaiki.

---

## Tabel 3. Hasil load test k6 (E.3)

Load test hanya ke compose lokal (codespace), skrip `tests/k6/uji.js` (`GET /`, `sleep(1)`), 1 menit per tingkat (smoke 30 detik). Tidak ada uji ke URL production. Semua angka diambil dari ringkasan k6.

| VU | Total permintaan | Rata-rata (ms) | p95 (ms) | max | Throughput (req/s) | Error rate (%) | THRESHOLDS |
|---|---|---|---|---|---|---|---|
| 1 (smoke) | 30 | 13,87 | 19,78 | 23,23 ms | 0,99 | 0,00 | ✓ p(95)=19,78ms; ✓ rate=0,00% |
| 25 | 1.437 | 51,16 | 57,66 | 4,16 s | 23,57 | 0,00 | ✓ p(95)=57,66ms; ✓ rate=0,00% |
| 50 | 2.767 | 92,63 | 102,67 | 6,17 s | 45,37 | 0,00 | ✓ p(95)=102,67ms; ✓ rate=0,00% |
| 100 | 4.637 | 305,17 | 492,48 | 8,2 s | 75,85 | 0,00 | ✓ p(95)=492,48ms; ✓ rate=0,00% |

**Cek kewajaran** (req/s ≈ VU ÷ (1 + rata-rata dalam detik)): 0,99 / 23,8 / 45,8 / 76,6 req/s; terukur 0,99 / 23,57 / 45,37 / 75,85 req/s, jadi wajar.

**Grafik p95 terhadap VU:** lihat laporan PDF (E.4); data pada tabel di atas.

**Pembacaan.**
- Semua tingkat memenuhi threshold skrip (p95 < 1 detik, error < 1%) dan target Tabel 1 (p95 < 3 detik). Error rate 0,00% di semua tingkat.
- Titik lutut mulai terlihat pada 100 VU: dari 50 ke 100 VU, VU naik 2× tetapi throughput hanya naik ±1,67× (dari 25 ke 50 VU: ±1,92×), sementara p95 naik ±4,8× (102,67 → 492,48 ms) dan rata-rata ±3,3×. Error belum muncul.
- Nilai `max` jauh di atas p95 (8,2 s vs 492,48 ms pada 100 VU; 4,16 s pada 25 VU, padahal p95 hanya 57,66 ms). Permintaan yang menunggu lama ini disimpan sebagai pertanyaan untuk P11.
- Pengujian dilakukan di Codespaces 2-core yang dipakai bersama k6 dan aplikasi, sehingga angka mutlak berbeda dari lingkungan production.

---

## Tabel 4. Availability dan reliability

| Pengukuran | Hasil | Bukti |
|---|---|---|
| Lama monitor (jam) dan total cek | ±24 jam; ±288 cek (perkiraan 24 jam × 60 ÷ 5; jumlah cek tepat TODO dari dashboard) | screenshot monitor |
| Cek berhasil / gagal → uptime (%) | semua berhasil / 0 gagal → 100% (0 insiden, 0 menit down) | hitungan F.2 |
| Waktu pulih uji 1 / 2 / 3 (detik) | 21 / 21 / 22 | jam gangguan + jam 200 pertama |
| MTTR (detik) | 21,3 | hitungan |
| Deploy production (Railway): kode selain 200 (jumlah, jam) | ... | screenshot `pantau.sh` |

### Uji pulih 3 kali (F.3, compose lokal)

Gangguan dibuat dengan `docker compose stop db` selama 20 detik, lalu `docker compose start db`. Waktu pulih dihitung dari jam db dihentikan sampai `/health` kembali 200. Jam dicatat otomatis oleh skrip, bukan dicatat manual.

| Uji | Jam db dihentikan (UTC / WIB) | Jam 200 pertama (UTC / WIB) | Waktu pulih |
|---|---|---|---|
| 1 | 12:25:38 / 19:25:38 | 12:25:59 / 19:25:59 | 21 detik |
| 2 | 12:26:30 / 19:26:30 | 12:26:51 / 19:26:51 | 21 detik |
| 3 | 12:27:21 / 19:27:21 | 12:27:43 / 19:27:43 | 22 detik |

**MTTR** = (21 + 21 + 22) ÷ 3 ≈ **21,3 detik**, jauh di bawah target 5 menit (300 detik). Sekitar 20 detik dari waktu pulih adalah lama db sengaja dimatikan, sehingga waktu pulih setelah db dinyalakan hanya sekitar 1–2 detik.

### Availability (F.1–F.2, UptimeRobot)

| Pengukuran | Nilai |
|---|---|
| Target monitor | `https://tb-kel8-production.up.railway.app/health`, interval 5 menit |
| Monitor mulai | ±19:40 WIB |
| Jendela pengukuran | ±24 jam, lalu monitor dijeda (Paused) |
| Hasil dashboard | 24 jam terakhir 100%, 7 hari 100%, 30 hari 100%; 0 insiden, 0 menit down |
| Uptime | 100% (≥ 99,5%: lulus) |

Uptime = cek berhasil ÷ total cek. Karena tidak ada cek gagal, uptime ditulis 100%. Jendela ukur hanya ±24 jam, bukan sebulan penuh, sehingga hasil ini belum membuktikan 99,5% per bulan.

---

## Tabel 5. Target vs hasil (G.1)

Setiap kriteria dipindahkan dari Tabel 1 dan modul; hasil diambil dari Tabel 2 sampai 4. Status: Lulus / Belum.

| Kriteria | Target | Hasil | Status | Catatan |
|---|---|---|---|---|
| Fungsional (F-01 sampai F-07) | Semua test case lulus | Uji pertama: 6 dari 7; setelah PR #6: 7 dari 7 (lokal); production: F-04 masih 500 | Lulus setelah perbaikan (lokal); Belum di production | F-04 gagal pada uji pertama (500, TypeError `trim()`); PR #6 belum ter-deploy ke Railway |
| p95 halaman utama pada 100 VU | < 3 detik | 492,48 ms | Lulus | Titik lutut mulai terlihat (p95 naik ±4,8× dari 50 ke 100 VU); compose lokal |
| p95 proses pemesanan pada 100 VU | < 5 detik | Belum diuji | Belum | k6 hanya menguji `GET /`; skrip `POST /tamu` belum dibuat |
| Error rate saat load test (ukuran tambahan) | < 1% | 0,00% | Lulus | Semua tingkat (1, 25, 50, 100 VU) |
| Uptime `/health` | ≥ 99,5% | 100% | Lulus | Jendela ±24 jam (0 insiden); belum mewakili satu bulan |
| Pulih saat gangguan, MTTR (ukuran tambahan) | < 5 menit (300 detik) | 21,3 detik | Lulus | 3 uji (21, 21, 22 detik) pada compose lokal |

**Ringkasan.** Dari 6 kriteria: 4 lulus (p95 halaman utama, error rate, uptime, MTTR), 1 lulus setelah perbaikan (fungsional), dan 1 belum diuji (p95 pemesanan). Pengukuran kinerja dan reliability dilakukan pada compose lokal; hanya uptime yang diukur pada layanan production.

## Tabel 6. Usulan SLO awal (bahan P11)

| Yang diukur (SLI) | Hasil P10 | Usulan SLO awal |
|---|---|---|
| Uptime `/health` per bulan | 100% (jendela ±24 jam) | 99,5% |
| p95 halaman utama pada 100 VU | 492,48 ms | < 1 detik |
| Error rate saat load test | 0,00% | < 1% |

SLO p95 < 1 detik lebih ketat dari target awal 3 detik, tetapi masih memberi ruang ±2× dari hasil, dan p95 mulai naik tajam pada 100 VU. Hasil p95 diukur pada compose lokal (Codespaces 2-core); untuk production perlu diukur ulang dengan izin dan batas beban yang aman.

---

## Tabel L. Konfigurasi per lingkungan (C.3)

| Aspek | Dev (codespace/laptop, compose) | Production (Railway) |
|---|---|---|
| Image | `tb-app:dev`, dari Dockerfile yang sama | Build Railway dari repo `hanameytawulansari/tb-kel8` (Dockerfile yang sama), bukan image GHCR yang dites |
| Database | `postgres:17-alpine`, host `db` | Neon, host `…-pooler…`, TLS |
| `DATABASE_URL` disimpan di | `docker-compose.yml` (password latihan) | Railway › Variables (rahasia) |
| Port | 8080 | Diisi Railway (`PORT`); target port domain 8080 |
| Data tersimpan di | Volume `dbdata` | Database Neon (di luar container) |

---

## Draf jawaban diskusi G.2

**1. Test merah (B.6).** Langkah sesudah Test, yaitu Push ke GHCR dan Deploy, tidak dijalankan (dilewati), dan tombol merge terkunci karena status check gagal. Versi rusak tidak pernah menjadi image di registry dan tidak sampai ke production, sehingga pengguna tetap memakai versi lama yang sehat. Buktinya PR #3 "test: verify pipeline failure" yang berstatus merah dan ditutup tanpa merge.

**2. Tag hash commit, bukan `latest`; rollback.** Tag hash commit (7 karakter) menunjuk satu commit yang pasti, sehingga versi yang dites, di-push, dan di-deploy bisa dilacak. `latest` berubah-ubah dan sulit diketahui isinya, sehingga rollback tidak jelas. Karena production memakai Railway yang membangun dari repo (bukan menarik image GHCR lewat `imgURL`), versi yang berjalan dilacak lewat commit yang sama. Rollback: di Railway buka Deployments lalu redeploy deploy lama yang sehat, atau `git revert` commit yang rusak lalu merge agar pipeline men-deploy versi perbaikan.

**3. OIDC.**
- Yang disimpan di GitHub Secrets: hanya parameter non-rahasia atau identitas target (mis. role ARN, client ID, tenant ID, project ID, region).
- Yang tidak lagi perlu disimpan: kredensial statis berumur panjang (access key, service account key JSON, password atau token cloud). Kredensial ditukar dinamis lewat token OIDC berumur pendek (±1 jam).
- Mengapa klaim `sub` membuat repo lain ditolak: `sub` memuat identitas asal workflow (pemilik, repo, branch). Trust policy di provider cloud hanya menerima `sub` yang cocok, sehingga repo atau branch lain ditolak.

**4. p95 vs rata-rata.** Rata-rata bisa terlihat baik walau ada sebagian permintaan sangat lambat, sedangkan p95 menunjukkan batas waktu bagi 95% permintaan. Pada 100 VU rata-rata 305,17 ms dan p95 492,48 ms, tetapi `max` mencapai 8,2 s; pada 25 VU rata-rata hanya 51,16 ms padahal `max` 4,16 s. Rata-rata hampir tidak terpengaruh oleh permintaan yang sangat lambat itu, jadi p95 lebih tepat sebagai target.

| VU | Rata-rata | p95 | max |
|---|---|---|---|
| 1 | 13,87 ms | 19,78 ms | 23,23 ms |
| 25 | 51,16 ms | 57,66 ms | 4,16 s |
| 50 | 92,63 ms | 102,67 ms | 6,17 s |
| 100 | 305,17 ms | 492,48 ms | 8,2 s |

**5. `/health` memeriksa Neon.** Bila Neon mati 2 menit, `/health` mengembalikan 503 (seperti F-07 pada database lokal). Bergantung pada konfigurasi health check platform, instance bisa dianggap tidak sehat, dikeluarkan dari routing, atau di-restart berulang sampai Neon pulih, dan monitor mencatat downtime. Untung: masalah database terdeteksi cepat. Rugi: bila health check memicu restart agresif, layanan bisa berulang-ulang restart padahal prosesnya sendiri sehat. `/healthz` (hanya cek proses hidup) lebih stabil dan tidak restart sia-sia, tetapi menampilkan OK walau fitur yang butuh database sebenarnya gagal.

**6. Kriteria yang belum lulus.** Satu kriteria belum lulus: p95 proses pemesanan pada 100 VU (target < 5 detik) karena belum diuji. Dugaan penyebab: skrip k6 `tests/k6/uji.js` hanya menguji `GET /`; skenario `POST /tamu` belum dibuat. Di P11 hal ini dibuktikan dengan trace permintaan ke endpoint pemesanan. Selain itu, titik lutut mulai terlihat pada 100 VU (p95 naik ±4,8× dari 50 VU, throughput hanya naik ±1,67×) dan `max` 8,2 s belum dijelaskan; keduanya menjadi bahan P11.
