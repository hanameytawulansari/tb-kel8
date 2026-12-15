# Pengujian Tugas Besar: tb-kel8

| | |
|---|---|
| Kelompok | 8 |
| Kelas | 5A |
| Studi kasus | Sistem Penjualan Tiket Konser Lokal |
| Repo | https://github.com/hanameytawulansari/tb-kel8 |
| URL Render | TODO (isi dari peran 2) |
| Penguji fungsional dan reliability | maharani-c (peran 3) |

> Kolom bertanda `TODO` diisi dari hasil kerja peran lain atau setelah Render dan uptime monitor selesai.
> Jam pada log uji pulih memakai UTC; WIB = UTC + 7 jam (12:25 UTC = 19:25 WIB).

---

## Tabel 1. Kebutuhan → kriteria lulus

Sumber: `docs/kebutuhan.md` (P9). Aplikasi yang di-deploy di P10 adalah aplikasi dasar buku tamu (halaman utama, `/tamu`, `/health`) sebagai padanan sistem tiket konser. Pemesanan tiket diuji lewat padanannya, yaitu menyimpan data ke database lewat `POST /tamu`.

| Kebutuhan (kebutuhan.md) | Skenario uji | Kriteria lulus |
|---|---|---|
| 5.1–5.2 Pengguna melihat daftar dan informasi konser (halaman utama) | F-01: `GET /` | 200, halaman tampil |
| 5.4 Pengguna memesan tiket (padanan: simpan data) | F-02: `POST /tamu` dengan data valid | 302, data muncul di daftar |
| 5.4 Pemesanan dengan input tidak valid ditolak | F-03: input kosong; F-04: `nama[]=x` | 400 (bukan 500) |
| Halaman yang tidak ada | F-05: `GET /tidak-ada` | 404 |
| Sistem sehat dan terhubung ke database | F-06: `/health` normal; F-07: DB dimatikan (lokal) | 200, `db: ok`; 503 tanpa detail rahasia |
| Latency halaman utama (bagian 4) | k6: `GET /` pada 25 → 50 → 100 VU, masing-masing 1 menit (compose lokal) | p95 < 3 detik pada 100 VU |
| Latency proses pemesanan (bagian 4) | k6: `POST /tamu` pada 100 VU, 1 menit (bila skrip ditambah) | p95 < 5 detik pada 100 VU |
| Jarang gagal (turunan, tidak tertulis di bagian 4) | `http_req_failed` saat load test | Error rate < 1% |
| Uptime 99,5% per bulan (bagian 4) | Uptime monitor ke `/health` tiap 5 menit, ≥ 24 jam | Uptime ≥ 99,5% (jendela 24 jam = 288 cek, maksimal 1 cek gagal) |
| Pulih bila ada gangguan (turunan, tidak tertulis di bagian 4) | Hentikan DB lokal ±20 detik, catat jam (F.3) | Pulih < 5 menit |

Catatan:
- Kebutuhan 5.3 (registrasi dan login) dan 5.5 (admin mengelola konser) tidak diuji di P10 karena aplikasi uji belum memiliki fitur tersebut.
- 100 VU diambil dari "pengguna bersamaan" skenario 1.000 pengguna. Skenario 10.000 pengguna (1.000 bersamaan) melebihi batas 100 VU di modul, jadi tidak diuji.

---

## Tabel 2. Hasil uji fungsional (D.2)

Diuji pada compose lokal (`http://localhost:8080`), 15 Desember 2026. Uji ulang ke URL Render: TODO setelah Render Live.

| ID | Langkah | Diharapkan | Aktual | Status |
|---|---|---|---|---|
| F-01 | Buka halaman utama | 200, judul tampil | 200 | Lulus |
| F-02 | Simpan nama "Ani" | 302, Ani muncul di daftar | 302 | Lulus |
| F-03 | Simpan nama kosong (curl) | Ditolak, 400 | 400 | Lulus |
| F-04 | Kirim `nama[]=x` (curl) | Ditolak, 400 | 500 sebelum perbaikan; 400 sesudah | Gagal; lulus setelah PR #6 |
| F-05 | Buka `/tidak-ada` | 404 | 404 | Lulus |
| F-06 | `/health` saat DB normal | 200, `db: ok` | 200, `{"status":"ok","db":"ok"}` | Lulus |
| F-07 | `/health` saat DB mati (lokal) | 503, tanpa detail rahasia | 503, `{"status":"error","db":"gagal"}` | Lulus |

Kasus negatif: F-03, F-04, F-05, F-07. Fitur kasus kelompok (F-08) tidak dipakai karena aplikasi uji belum memiliki fitur tiket sungguhan.

**Ringkasan:** 6 dari 7 test case lulus pada uji pertama (gagal: F-04). Setelah PR #6, 7 dari 7 lulus pada compose lokal.

Perintah yang dipakai:

```bash
URL=http://localhost:8080
curl -i $URL/health                                              # F-06
curl -s -o /dev/null -w "%{http_code}\n" $URL/                   # F-01
curl -s -o /dev/null -w "%{http_code}\n" -d "nama=Ani" $URL/tamu # F-02
curl -s -o /dev/null -w "%{http_code}\n" -d "nama=" $URL/tamu    # F-03
curl -s -o /dev/null -w "%{http_code}\n" -d "nama[]=x" $URL/tamu # F-04
curl -s -o /dev/null -w "%{http_code}\n" $URL/tidak-ada          # F-05

docker compose stop db                                           # F-07
curl -i localhost:8080/health
docker compose start db
```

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

| Input | Diharapkan | Aktual (lokal) | Aktual (Render) |
|---|---|---|---|
| `nama[]=x` | 400 | 400 | TODO |
| `nama=` | 400 | 400 | TODO |
| `nama=Budi` | 302 | 302 | TODO |

**Catatan proses.** Percobaan pertama perbaikan sempat menghapus baris `if ($nama === "")`, sehingga ketiga uji menghasilkan 302 (nama kosong dan array ikut lolos). Hal ini ketahuan dari uji ulang dan dari `git diff`, lalu diperbaiki sebelum di-merge. Pelajarannya: setiap perbaikan perlu diuji ulang pada kasus yang sebelumnya lulus (F-03), bukan hanya kasus yang diperbaiki.

---

## Tabel 3. Hasil load test k6 (E.3)

Load test hanya ke compose lokal (codespace), skrip `tests/k6/uji.js` (`GET /`, `sleep(1)`), 1 menit per tingkat (smoke 30 detik). Tidak ada uji ke URL Render.

| VU | Rata-rata (ms) | p95 (ms) | Throughput (req/s) | Error rate (%) | THRESHOLDS |
|---|---|---|---|---|---|
| 1 (smoke) | 13,87 | 19,78 | 14,87 * | 0,00 | ✓ p(95)<1000; ✓ rate<0,01 |
| 25 | 51,16 | 57,66 | 52,16 * | 0,00 | ✓ p(95)<1000; ✓ rate<0,01 |
| 50 | 92,63 | 102,67 | 93,63 * | 0,00 | ✓ p(95)<1000; ✓ rate<0,01 |
| 100 | 305,17 | 492,48 | 306,17 * | 0,00 | ✓ p(95)<1000; ✓ rate<0,01 |

\* Throughput belum diverifikasi: dengan `sleep(1)`, 1 VU tidak mungkin melebihi ±1 req/s (perkiraan VU ÷ (1 + rata-rata dalam detik): 1,0 / 23,8 / 45,8 / 76,6 req/s). TODO: ambil ulang dari baris `http_reqs` pada ringkasan k6 atau jelaskan bila skrip diubah.

Grafik p95 terhadap VU: TODO tempel gambar (data ada di `Tabel3_Load_Test_k6.xlsx`).

**Pembacaan.**
- Semua tingkat memenuhi threshold skrip (p95 < 1 detik, error < 1%) dan target Tabel 1 (p95 < 3 detik).
- p95 pada 100 VU adalah 492,48 ms; error rate 0,00% di semua tingkat.
- Titik lutut mulai terlihat: dari 50 ke 100 VU, VU naik 2× tetapi p95 naik ±4,8× (102,67 → 492,48 ms) dan rata-rata ±3,3×, sedangkan dari 25 ke 50 VU p95 hanya naik ±1,8×. Kenaikan throughput belum bisa dinilai sampai angkanya diverifikasi.
- Nilai `max` per tingkat belum dicatat: TODO (bahan pertanyaan P11 tentang permintaan yang menunggu lama).

---

## Tabel 4. Availability dan reliability

| Pengukuran | Hasil | Bukti |
|---|---|---|
| Lama monitor (jam) dan total cek | TODO | screenshot monitor |
| Cek berhasil / gagal → uptime (%) | TODO | hitungan F.2 |
| Waktu pulih uji 1 / 2 / 3 (detik) | 21 / 21 / 22 | jam gangguan + jam 200 pertama |
| MTTR (detik) | 21,3 | hitungan |
| Deploy Render: kode selain 200 (jumlah, jam) | TODO | screenshot `pantau.sh` |

### Uji pulih 3 kali (F.3, compose lokal)

Gangguan dibuat dengan `docker compose stop db` selama 20 detik, lalu `docker compose start db`. Waktu pulih dihitung dari jam db dihentikan sampai `/health` kembali 200. Jam dicatat otomatis oleh skrip, bukan dicatat manual.

| Uji | Jam db dihentikan (UTC / WIB) | Jam 200 pertama (UTC / WIB) | Waktu pulih |
|---|---|---|---|
| 1 | 12:25:38 / 19:25:38 | 12:25:59 / 19:25:59 | 21 detik |
| 2 | 12:26:30 / 19:26:30 | 12:26:51 / 19:26:51 | 21 detik |
| 3 | 12:27:21 / 19:27:21 | 12:27:43 / 19:27:43 | 22 detik |

**MTTR** = (21 + 22 + 21) ÷ 3 ≈ **21,3 detik**.

Sekitar 20 detik dari waktu pulih adalah lama db sengaja dimatikan, sehingga waktu pulih setelah db dinyalakan hanya sekitar 1–2 detik. Aplikasi cepat tersambung kembali ke database. Hasil jauh di bawah kriteria Tabel 1 (< 5 menit).

### Availability (F.1–F.2)

| Pengukuran | Nilai |
|---|---|
| Monitor mulai | TODO |
| Lama monitor (jam) | TODO |
| Total cek | TODO |
| Cek berhasil / gagal | TODO / TODO |
| Uptime (%) | TODO |

Uptime = cek berhasil ÷ total cek. Jendela uji hanya 24–48 jam, bukan sebulan penuh.

---

## Tabel 5. Target vs hasil

| Kriteria | Target | Hasil | Status | Catatan |
|---|---|---|---|---|
| Fungsional | Semua test case lulus | Uji pertama: 6 dari 7; setelah PR #6: 7 dari 7 (lokal) | Lulus setelah perbaikan | F-04 gagal pada uji pertama; ulang di Render: TODO |
| p95 halaman utama pada 100 VU (Tabel 3) | < 3 detik | 492,48 ms | Lulus | Titik lutut mulai terlihat: p95 naik ±4,8× dari 50 ke 100 VU |
| Error rate saat load test | < 1% | 0,00% | Lulus | semua tingkat (1–100 VU) |
| Uptime | ≥ 99,5% | TODO | TODO | jendela TODO jam |
| Pulih (MTTR) | < 5 menit (300 detik) | 21,3 detik | Lulus | 3 uji, compose lokal |

Status: Lulus / Belum.

## Tabel 6. Usulan SLO awal (bahan P11)

| Yang diukur (SLI) | Hasil P10 | Usulan SLO awal |
|---|---|---|
| Uptime `/health` per bulan | TODO | TODO (target awal 99,5%) |
| p95 halaman utama pada 100 VU | 492,48 ms | TODO (target awal < 3 detik) |
| Error rate saat load test | 0,00% | TODO (target awal < 1%) |

---

## Tabel L

Tabel L (konfigurasi per lingkungan) diisi peran 2. TODO: gabungkan di sini setelah PR-nya di-merge.

---

## Draf jawaban diskusi G.2 (cocokkan dengan bukti kelompok)

**1. Test merah (B.6).** Langkah sesudah Test, yaitu Push ke GHCR dan Deploy, tidak dijalankan, dan tombol merge terkunci karena status check gagal. Versi rusak tidak pernah menjadi image di registry dan tidak sampai ke Render, sehingga pengguna tetap memakai versi lama yang sehat. Buktinya PR #3 "test: verify pipeline failure" yang berstatus merah dan ditutup tanpa merge.

**2. Tag hash commit + `imgURL`, bukan `latest`.** Tag hash menunjuk satu commit yang pasti, sehingga yang Live di Render sama dengan yang dites dan bisa dilacak. `latest` berubah-ubah dan sulit diketahui isinya. Rollback: di Render pilih deploy lama yang sehat, atau deploy ulang image dengan tag commit sebelumnya, atau `git revert` commit rusak lalu merge agar pipeline men-deploy versi baru.

**3. OIDC.** Yang disimpan di GitHub Secrets hanya identitas non-rahasia (mis. ID proyek atau peran), bukan access key jangka panjang. Kredensial sementara (±1 jam) ditukar saat pipeline berjalan. Klaim `sub` memuat repo dan branch, dan IAM provider hanya mempercayai `sub` yang cocok dengan aturan; repo atau branch lain mendapat `sub` berbeda sehingga ditolak.

**4. p95 vs rata-rata.** Pada 100 VU (Tabel 3), rata-rata 305,17 ms tampak lebih baik daripada kenyataan yang dialami sebagian pengguna: p95 adalah 492,48 ms, artinya 5% permintaan menunggu lebih lama dari itu, dan rata-rata tidak memperlihatkannya. Selisih keduanya melebar seiring VU (19,78 vs 13,87 ms pada 1 VU; 492,48 vs 305,17 ms pada 100 VU), tanda ekor yang memanjang saat beban naik. Karena itu p95 lebih tepat dijadikan target. TODO: tambahkan nilai `max` dari ringkasan k6.

**5. `/health` memeriksa Neon.** Bila Neon mati 2 menit, `/health` mengembalikan 503 (seperti F-07 pada database lokal), sehingga Render menganggap instance tidak sehat dan monitor mencatat downtime. Untung: masalah database terdeteksi. Rugi: gangguan database kecil bisa memicu restart yang tidak perlu. `/healthz` (hanya cek proses hidup) lebih stabil tetapi tidak menangkap kegagalan database.

**6. Kriteria yang belum lulus.** TODO: lengkapi setelah uptime dan uji ulang di Render selesai. Sejauh ini semua kriteria yang sudah terukur lulus; temuan yang ada adalah F-04 (gagal pada uji pertama) dan tanda awal titik lutut pada 100 VU (p95 naik ±4,8× dari 50 VU, masih jauh di bawah target 3 detik). Penyebab F-04 (TypeError `trim()` pada array) sudah dibuktikan lewat log dan diperbaiki lewat PR #6.
