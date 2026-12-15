# Pengujian Tugas Besar: tb-kel8

> Kelompok: **<8>** · Kelas: **<5A>** · Studi kasus: **<Tiket Konser Lokal>**
> URL Render: `https://tb-kel8.onrender.com`
>

---

## Tabel 1. Kebutuhan → kriteria lulus

Sumber: `docs/kebutuhan.md` (P9).

Aplikasi yang di-deploy di P10 adalah aplikasi dasar buku tamu (halaman utama, `/tamu`, `/health`) yang menjadi padanan sistem tiket konser. Pemesanan tiket diuji lewat padanannya, yaitu menyimpan data ke database lewat `POST /tamu`.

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
- Kebutuhan 5.3 (registrasi dan login) dan 5.5 (admin mengelola konser) tidak diuji di P10 karena aplikasi uji belum memiliki fitur tersebut. Bila kelompok menambahkannya, uji sebagai F-08 dan seterusnya.
- 100 VU diambil dari "pengguna bersamaan" skenario 1.000 pengguna. Skenario 10.000 pengguna (1.000 bersamaan) melebihi batas 100 VU di modul, jadi tidak diuji.

---

## Tabel 2. Hasil uji fungsional (D.2)

Cara uji (isi `URL` dengan alamat Render):

```bash
URL=https://tb-kelno.onrender.com
curl -i $URL/health                                              # F-06
curl -s -o /dev/null -w "%{http_code}\n" $URL/                   # F-01
curl -s -o /dev/null -w "%{http_code}\n" -d "nama=Ani" $URL/tamu # F-02
curl -s -o /dev/null -w "%{http_code}\n" -d "nama=" $URL/tamu    # F-03
curl -s -o /dev/null -w "%{http_code}\n" -d "nama[]=x" $URL/tamu # F-04
curl -s -o /dev/null -w "%{http_code}\n" $URL/tidak-ada          # F-05
```

F-07 (hanya di compose lokal):

```bash
docker compose up -d --wait
docker compose stop db
curl -i localhost:8080/health
docker compose start db
```

| ID | Langkah | Diharapkan | Aktual | Status |
|---|---|---|---|---|
| F-01 | Buka halaman utama | 200, judul tampil | TODO | TODO |
| F-02 | Simpan nama "Ani" | 302, Ani muncul di daftar | TODO | TODO |
| F-03 | Simpan nama kosong (curl) | Ditolak, 400 | TODO | TODO |
| F-04 | Kirim `nama[]=x` (curl) | Ditolak, 400 | TODO (sebelum perbaikan: 500) | TODO (tulis apa adanya: Gagal; lulus setelah PR #...) |
| F-05 | Buka `/tidak-ada` | 404 | TODO | TODO |
| F-06 | `/health` saat DB normal | 200, `db: ok` | TODO | TODO |
| F-07 | `/health` saat DB mati (lokal) | 503, tanpa detail rahasia | TODO | TODO |
| F-08 | Fitur kasus kelompok (bila ada) | TODO | TODO | TODO |

Kasus negatif: F-03, F-04, F-05, F-07.

---

## Temuan F-04 dan perbaikannya (D.3)

**Gejala.** `nama[]=x` membuat PHP menerima array, bukan teks. Respons 500, bukan 400.

**Bukti log** (lokal: `docker compose logs app`; Render: tab Logs). Tempel log sendiri:

```
TODO: tempel log, contoh:
PHP Fatal error: Uncaught TypeError: trim(): Argument #1 ($string) must be
of type string, array given in /var/www/html/index.php:42
```

**Penyebab.** `trim()` dipanggil pada nilai yang belum divalidasi tipenya. Atribut `required` di form tidak membantu karena curl dan bot tidak memakai form. Validasi harus ada di sisi server.

**Perbaikan** (PR `fix/f04-tipe-nama`), ganti baris pertama di cabang `/tamu`:

```php
$nama = $_POST["nama"] ?? "";
$nama = is_string($nama) ? trim($nama) : ""; // F-04: array ditolak
```

Baris `if ($nama === "")` sesudahnya tidak berubah.

**Uji ulang setelah deploy:**

| Input | Diharapkan | Aktual |
|---|---|---|
| `nama[]=x` | 400 | TODO |
| `nama=` | 400 | TODO |
| `nama=Budi` | 302 | TODO |

PR: `#TODO` · Commit/tag image yang ter-deploy: `TODO`

---

## Tabel 4. Availability dan reliability

| Pengukuran | Hasil | Bukti |
|---|---|---|
| Lama monitor (jam) dan total cek | TODO | screenshot monitor |
| Cek berhasil / gagal → uptime (%) | TODO / TODO → TODO% | hitungan F.2 |
| Waktu pulih uji 1 / 2 / 3 (detik) | TODO / TODO / TODO | jam gangguan + jam 200 pertama |
| MTTR (detik) | TODO | hitungan |
| Deploy Render: kode selain 200 (jumlah, jam) | TODO | screenshot `pantau.sh` |

**Rumus:**
- Uptime = cek berhasil ÷ total cek. Perkiraan downtime ≤ cek gagal × 5 menit.
- Waktu pulih = jam 200 pertama − jam `docker compose stop db`.
- MTTR = rata-rata tiga waktu pulih.

### Catatan uji pulih (F.3)

| Uji | Jam db dihentikan | Jam 200 pertama | Waktu pulih (detik) |
|---|---|---|---|
| 1 | TODO | TODO | TODO |
| 2 | TODO | TODO | TODO |
| 3 | TODO | TODO | TODO |

Sebagian besar waktu pulih adalah lama db sengaja dimatikan (±20 detik). Catat itu di analisis.

---

## Tabel 5. Target vs hasil

| Kriteria | Target | Hasil | Status | Catatan |
|---|---|---|---|---|
| Fungsional | Semua test case lulus | TODO dari TODO | TODO | TODO (mis. F-04 sebelum PR) |
| p95 pada TODO VU (Tabel 3) | < 1 detik | TODO | TODO | dari peran 4 |
| Error rate load test | < 1% | TODO | TODO | dari peran 4 |
| Uptime | ≥ 99% | TODO | TODO | jendela TODO jam |
| Pulih (MTTR) | < 5 menit | TODO | TODO | |

Status: Lulus / Belum. Tulis jujur.

## Tabel 6. Usulan SLO awal (bahan P11)

| Yang diukur (SLI) | Hasil P10 | Usulan SLO awal |
|---|---|---|
| Uptime `/health` per bulan | TODO | TODO (mis. 99%) |
| p95 halaman utama pada TODO VU | TODO | TODO |
| Error rate saat load test | TODO | TODO |

---

## Tabel 3 dan Tabel L

Tabel 3 (load test k6) diisi peran 4 di `tests/k6/uji.js`, Tabel L (konfigurasi per lingkungan) diisi peran 2. Gabungkan di sini setelah PR masing-masing di-merge.

---

## Draf jawaban diskusi G.2 (sesuaikan dengan bukti kelompok)

**1. Test merah (B.6).** Langkah sesudah Test, yaitu Push ke GHCR dan Deploy, tidak dijalankan. Tombol merge juga terkunci karena status check gagal. Versi rusak tidak pernah menjadi image di registry dan tidak sampai ke Render, jadi pengguna tetap memakai versi lama yang sehat.

**2. Tag hash commit + `imgURL`, bukan `latest`.** Tag hash menunjuk satu commit yang pasti, sehingga yang Live di Render sama dengan yang dites dan bisa dilacak. `latest` berubah-ubah dan sulit diketahui isinya. Rollback: di Render pilih deploy lama yang sehat (Manual Deploy / Rollback), atau deploy ulang image dengan tag commit sebelumnya, atau `git revert` commit rusak lalu merge agar pipeline men-deploy versi baru.

**3. OIDC.** Yang disimpan di GitHub Secrets hanya ID/identitas non-rahasia (mis. ID proyek atau peran), bukan access key jangka panjang. Kredensial sementara (±1 jam) ditukar saat pipeline berjalan. Klaim `sub` memuat repo dan branch, dan IAM provider hanya mempercayai `sub` yang cocok dengan aturan. Repo atau branch lain mendapat `sub` berbeda, sehingga ditolak.

**4. p95 vs rata-rata.** TODO: pakai angka Tabel 3 sendiri. Pola contohnya, rata-rata ±46 ms dan p95 ±45 ms tampak baik, tetapi `max` bisa 5–6 detik. Rata-rata menyembunyikan sebagian kecil permintaan yang sangat lambat, sedangkan p95 menunjukkan pengalaman 95% pengguna dan lebih jujur untuk target.

**5. `/health` memeriksa Neon.** Bila Neon mati 2 menit, `/health` mengembalikan 503. Render menganggap instance tidak sehat. Deploy baru tidak mendapat trafik, dan pada service berjalan Render bisa memulai ulang atau menandainya gagal, sehingga monitor mencatat downtime. Untung: masalah database terdeteksi. Rugi: gangguan database kecil bisa memicu restart yang tidak perlu. `/healthz` (hanya cek proses hidup) lebih stabil tetapi tidak menangkap kegagalan database.

**6. Kriteria yang belum lulus.** TODO: isi dari Tabel 5 dan duga penyebabnya (mis. 2-core Codespaces dipakai bersama k6, atau F-04 sebelum perbaikan).