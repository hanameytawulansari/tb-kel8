# Kebutuhan Sistem Penjualan Tiket Konser Lokal
## 1. Workload

### 1.1 Jenis workload
Sistem Tiket Konser Lokal termasuk **web workload**, karena pengguna mengakses aplikasi melalui browser untuk melihat informasi konser dan melakukan pemesanan tiket. Sistem juga memiliki aktivitas transaksi yang melibatkan pemeriksaan ketersediaan tiket dan penyimpanan data pemesanan.

### 1.2 Pola beban
Pola beban diperkirakan **berfluktuasi dan mengalami lonjakan (spiky)**. Pada hari biasa, jumlah pengunjung diperkirakan relatif rendah. Namun, ketika penjualan tiket konser dibuka atau promosi berlangsung, jumlah pengunjung dapat meningkat dalam waktu singkat.

### 1.3 Waktu puncak dan rasio beban
Puncak beban diperkirakan terjadi ketika penjualan tiket mulai dibuka, terutama pada konser yang banyak diminati. Rasio beban puncak terhadap beban biasa **belum memiliki hasil pengukuran**, sehingga akan ditentukan sebagai asumsi awal dan dievaluasi berdasarkan hasil pengujian.

### 1.4 Sumber daya yang diperkirakan paling dulu habis
Sumber daya yang perlu diwaspadai adalah **CPU dan database**. Ketika banyak pengguna mengakses aplikasi secara bersamaan, server perlu memproses permintaan halaman dan transaksi, sedangkan database perlu menangani pemeriksaan ketersediaan serta penyimpanan pemesanan. Hal ini masih berupa perkiraan dan perlu divalidasi melalui pengujian beban.

### 1.5 Strategi kapasitas
Strategi yang direncanakan adalah **auto scaling pada layanan aplikasi** agar kapasitas dapat bertambah ketika jumlah permintaan meningkat. Untuk pekerjaan yang tidak harus selesai saat itu juga, seperti pengiriman notifikasi pemesanan, dapat digunakan antrean (queue) agar tidak membebani proses transaksi utama.

## 2. Asumsi dan Hasil Pengukuran P8

Pengukuran aplikasi dasar menggunakan aplikasi Buku Tamu berbasis PHP yang dijalankan melalui Docker. Pengukuran yang digunakan dalam perencanaan kapasitas meliputi penggunaan CPU, penggunaan RAM, dan jumlah request per detik (RPS).

| Parameter | Nilai | Sumber / Alasan |
|---|---:|---|
| Waktu CPU per request | 50 ms (0,05 detik) | Asumsi sementara karena angka pengukuran CPU% dan RPS P8 belum tersedia. |
| RAM aplikasi saat dibebani | Belum diukur | Perlu diambil dari `docker stats` saat aplikasi menerima beban. |
| CPU aplikasi saat dibebani | Belum tersedia | Perlu dicatat dari kolom CPU% pada `docker stats`. |
| Requests per second (RPS) | Belum tersedia | Perlu diambil dari hasil pengujian ApacheBench (`ab`) pada P8. |

**Dasar perhitungan:**

Sesuai ketentuan Modul P09, apabila hasil pengukuran P8 tidak lengkap, waktu CPU per request dapat menggunakan asumsi 50 ms atau 0,05 detik. Nilai ini digunakan sebagai dasar perhitungan kebutuhan vCPU pada bagian B.3 dan bukan merupakan hasil pengukuran langsung.

Rumus waktu CPU per request:

`Waktu CPU/request = (CPU% / 100) / RPS`

Karena data CPU% dan RPS P8 belum tersedia, perhitungan sementara menggunakan 0,05 detik per request. Nilai RAM tetap perlu diukur agar kebutuhan memori dapat dihitung berdasarkan kondisi aplikasi yang sebenarnya.


## 3. Tabel Kebutuhan

Perhitungan kebutuhan sistem dilakukan untuk dua skenario, yaitu 1.000 dan 10.000 pengguna. Perhitungan menggunakan asumsi 10% pengguna aktif secara bersamaan, jeda request 5 detik, waktu CPU 50 ms per request, dan headroom 30%.

| Kebutuhan | 1.000 Pengguna | 10.000 Pengguna |
|---|---:|---:|
| Pengguna bersamaan | 100 | 1.000 |
| Request per detik | 20 RPS | 200 RPS |
| vCPU (+ headroom) | 2 vCPU | 4 mesin × 4 vCPU |
| RAM | 2 GB | 4 mesin × 2 GB |
| Disk 1 tahun (+ backup) | 48 GB | 480 GB |
| Bandwidth puncak | 32 Mbps | 320 Mbps |

### Langkah Perhitungan

**Skenario 1.000 Pengguna**

1. Pengguna bersamaan = 1.000 × 10% = 100 pengguna.
2. RPS = 100 ÷ 5 = 20 RPS.
3. vCPU kerja = 20 × 0,05 = 1 vCPU.
4. vCPU dengan headroom = 1 × 1,3 = 1,3 vCPU, dibulatkan menjadi 2 vCPU.
5. RAM = (600 + 500) × 1,3 = 1.430 MB, dibulatkan menjadi 2 GB.
6. Disk = 1.000 × 2 MB × 12 = 24 GB. Dengan backup = 24 × 2 = 48 GB.
7. Bandwidth = 20 × 200 KB × 8 = 32 Mbps.

**Skenario 10.000 Pengguna**

1. Pengguna bersamaan = 10.000 × 10% = 1.000 pengguna.
2. RPS = 1.000 ÷ 5 = 200 RPS.
3. vCPU kerja = 200 × 0,05 = 10 vCPU.
4. vCPU dengan headroom = 10 × 1,3 = 13 vCPU. Kebutuhan dibagi menjadi 4 mesin dengan masing-masing 4 vCPU, sehingga total kapasitas 16 vCPU.
5. RAM = (600 + 500) × 1,3 = 1.430 MB, dibulatkan menjadi 2 GB per mesin. Total RAM untuk 4 mesin adalah 8 GB.
6. Disk = 10.000 × 2 MB × 12 = 240 GB. Dengan backup = 240 × 2 = 480 GB.
7. Bandwidth = 200 × 200 KB × 8 = 320 Mbps.

**Catatan:** Waktu CPU, RAM aplikasi, ukuran halaman, dan data per pengguna merupakan asumsi sementara yang perlu diverifikasi menggunakan hasil pengukuran P8.

## 4. Target Layanan

Target layanan ditentukan untuk menjaga agar sistem Tiket Konser Lokal dapat diakses dengan baik oleh pengguna, terutama ketika terjadi peningkatan pengunjung pada saat penjualan tiket konser.

- **Uptime:** 99,5% per bulan. Sistem ditargetkan tersedia selama 99,5% dari total waktu operasional setiap bulan.
- **Latency halaman utama:** p95 < 3 detik. Sebanyak 95% permintaan halaman utama ditargetkan selesai dalam waktu kurang dari 3 detik.
- **Latency halaman detail konser:** p95 < 3 detik. Pengguna dapat melihat informasi konser dalam waktu yang telah ditentukan.
- **Latency proses pemesanan:** p95 < 5 detik. Proses pemesanan tiket ditargetkan selesai dalam waktu kurang dari 5 detik untuk 95% permintaan.

Target tersebut merupakan rancangan awal yang akan digunakan sebagai acuan pengujian pada Praktikum 10 dan evaluasi SLO pada Praktikum 11.

## 5. Kebutuhan Fungsional

1. Sistem menyediakan daftar konser yang dapat dilihat oleh pengguna.
2. Sistem menyediakan informasi detail konser berupa nama konser, lokasi, tanggal, harga, dan kategori tiket.
3. Sistem menyediakan fitur registrasi dan login pengguna.
4. Sistem memungkinkan pengguna melakukan pemesanan tiket berdasarkan ketersediaan tiket.
5. Sistem memungkinkan admin mengelola informasi konser dan data pemesanan tiket.
