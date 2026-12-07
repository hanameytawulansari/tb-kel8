# Keputusan Solusi · Sistem Tiket Konser Lokal

## 1. Cek Regulasi

| Pertanyaan | Kasus Kami | Regulasi → Perlakuan |
|---|---|---|
| Ada data pribadi? | Ya, nama dan NIK pembeli | UU PDP 27/2022 dan PP 33/2026 → kriteria kepatuhan |
| Instansi pemerintah? | Tidak, promotor lokal/swasta | PP 71/2019 → tidak wajib menggunakan region Indonesia, tetapi pengawasan data harus tetap efektif |
| Kesehatan atau bank? | Tidak | Permenkes dan POJK → tidak berlaku |
| Dibuka online? | Ya | Pendaftaran PSE → wajib sebelum layanan dibuka |

**Kesimpulan regulasi:**

Sistem Tiket Konser Lokal termasuk lingkup privat karena dikelola oleh promotor konser lokal. Sistem mengelola data pribadi berupa nama dan NIK pembeli sehingga wajib memperhatikan perlindungan data sesuai UU PDP 27/2022 dan PP 33/2026.

Penyimpanan data di luar Indonesia diperbolehkan untuk lingkup privat selama pengawasan tetap efektif. Namun, region Indonesia tetap diprioritaskan untuk mengurangi latensi dan memudahkan pengelolaan data.

Pendaftaran PSE wajib dilakukan sebelum layanan dibuka untuk umum.

Tidak ada alternatif yang gugur berdasarkan syarat wajib regulasi.

## 2. Alternatif Solusi

Empat alternatif yang dipertimbangkan:

| Alternatif | Layanan + Padanan (2 Provider) | Estimasi Biaya/Bulan | Lolos? |
|---|---|---:|---|
| ALT 1 – VM/IaaS | AWS EC2 dan Google Compute Engine | ± US$391 (komputasi Google, 4 VM) | Lolos |
| ALT 2 – PaaS | Azure App Service dan Google App Engine | ± US$2.480 (4 instance Azure P2v4) | Lolos |
| ALT 3 – Kubernetes | AWS EKS dan Google Kubernetes Engine | ± US$464 (komputasi dan biaya cluster GKE) | Lolos |
| ALT 4 – Serverless Container | AWS App Runner dan Google Cloud Run | ± US$105 biaya dasar Cloud Run, belum termasuk pemakaian tambahan | Lolos |

**Catatan estimasi biaya:**
- Perhitungan menggunakan skenario kapasitas 10.000 pengguna.
- ALT 1 menggunakan 4 VM Google Compute Engine tipe e2-standard-4.
- ALT 2 menggunakan 4 instance Azure App Service P2v4.
- ALT 3 menggunakan 4 VM e2-standard-4 dan biaya pengelolaan cluster GKE.
- ALT 4 menggunakan asumsi dasar Cloud Run 2 vCPU dan RAM 2 GiB selama 730 jam per bulan. Biaya akan bertambah sesuai penggunaan dan auto scaling.
- Biaya tersebut belum mencakup seluruh komponen produksi seperti database, disk 480 GB, backup, load balancer, transfer data, dan monitoring. Angka final perlu diperiksa kembali melalui kalkulator harga resmi kedua provider.

## 3. Kriteria dan Bobot

| Kriteria | Bobot | Alasan |
|---|---:|---|
| Skalabilitas | 30 | Sistem harus mampu menangani lonjakan pengunjung ketika penjualan tiket dibuka. |
| Biaya | 20 | Biaya perlu disesuaikan dengan kemampuan promotor lokal. |
| Keamanan dan kepatuhan | 15 | Sistem menyimpan data pribadi pembeli berupa nama dan NIK. |
| Kemudahan pengelolaan | 15 | Sistem harus mudah dikelola dan dipelihara. |
| Keandalan | 10 | Sistem harus tetap tersedia ketika transaksi berlangsung. |
| Kecepatan rilis | 10 | Sistem perlu dikembangkan dan diterapkan tanpa proses yang terlalu rumit. |
| **Total** | **100** | |

**Bobot tertinggi: Skalabilitas (30 poin)** karena sistem memiliki pola beban spiky, yaitu pengunjung dapat meningkat secara drastis ketika penjualan tiket konser dimulai sehingga kapasitas harus mampu menyesuaikan kebutuhan.

## 4. Matriks Keputusan (Skor 1–5)

Keterangan:
- 1 = Sangat buruk
- 2 = Buruk
- 3 = Cukup
- 4 = Baik
- 5 = Sangat baik

| Kriteria | Bobot | ALT 1 VM | ALT 2 PaaS | ALT 3 Kubernetes | ALT 4 Serverless |
|---|---:|---:|---:|---:|---:|
| Skalabilitas | 30 | 3 | 4 | 5 | 5 |
| Biaya | 20 | 4 | 3 | 2 | 4 |
| Keamanan dan kepatuhan | 15 | 3 | 4 | 4 | 4 |
| Kemudahan pengelolaan | 15 | 2 | 4 | 2 | 5 |
| Keandalan | 10 | 3 | 4 | 5 | 4 |
| Kecepatan rilis | 10 | 3 | 5 | 3 | 5 |
| **Nilai total** | **100** | **3,05** | **3,90** | **3,60** | **4,55** |

### Alasan Pemberian Skor

**ALT 1 – VM/IaaS**
- Skalabilitas: 3, karena penambahan kapasitas masih memerlukan pengaturan server.
- Biaya: 4, karena kapasitas dapat disesuaikan dengan kebutuhan.
- Keamanan dan kepatuhan: 3, karena sebagian besar pengamanan harus dikelola sendiri.
- Kemudahan pengelolaan: 2, karena membutuhkan pengelolaan OS dan server.
- Keandalan: 3, karena membutuhkan konfigurasi redundansi sendiri.
- Kecepatan rilis: 3, karena konfigurasi server membutuhkan waktu.

**ALT 2 – PaaS**
- Skalabilitas: 4, karena kapasitas aplikasi dapat ditingkatkan sesuai kebutuhan layanan.
- Biaya: 3, karena layanan terkelola dapat memiliki biaya lebih tinggi.
- Keamanan dan kepatuhan: 4, karena tersedia fitur keamanan dari provider.
- Kemudahan pengelolaan: 4, karena pengelolaan infrastruktur lebih sederhana.
- Keandalan: 4, karena provider menyediakan pengelolaan layanan.
- Kecepatan rilis: 5, karena aplikasi dapat diterapkan tanpa mengelola server secara langsung.

**ALT 3 – Kubernetes**
- Skalabilitas: 5, karena mendukung horizontal scaling dan auto scaling.
- Biaya: 2, karena membutuhkan cluster dan beberapa resource tambahan.
- Keamanan dan kepatuhan: 4, karena menyediakan kontrol konfigurasi keamanan yang baik.
- Kemudahan pengelolaan: 2, karena konfigurasi dan pemeliharaan cluster cukup kompleks.
- Keandalan: 5, karena mendukung replikasi dan distribusi aplikasi.
- Kecepatan rilis: 3, karena membutuhkan konfigurasi deployment yang lebih banyak.

**ALT 4 – Serverless Container**
- Skalabilitas: 5, karena kapasitas dapat bertambah dan berkurang mengikuti permintaan.
- Biaya: 4, karena pembayaran dapat mengikuti penggunaan resource.
- Keamanan dan kepatuhan: 4, karena tersedia fasilitas keamanan dari provider.
- Kemudahan pengelolaan: 5, karena sebagian besar infrastruktur dikelola provider.
- Keandalan: 4, karena mendukung pengelolaan layanan secara otomatis.
- Kecepatan rilis: 5, karena aplikasi dapat dijalankan melalui container tanpa mengelola server secara langsung.

## 5. Uji Kepekaan

Uji kepekaan dilakukan dengan mengubah bobot kriteria tertinggi, yaitu skalabilitas sebesar ±10 poin.

**Pengujian pertama:**
Bobot skalabilitas dinaikkan dari 30 menjadi 40 poin. Bobot biaya dan kemudahan pengelolaan masing-masing dikurangi 5 poin.

| Alternatif | Nilai Awal | Nilai Setelah Perubahan |
|---|---:|---:|
| VM/IaaS | 3,05 | 3,05 |
| PaaS | 3,90 | 3,95 |
| Kubernetes | 3,60 | 3,90 |
| Serverless | 4,55 | 4,60 |

Pemenang tetap Serverless dengan nilai 4,60.

**Pengujian kedua:**
Bobot skalabilitas diturunkan dari 30 menjadi 20 poin. Bobot biaya dan kemudahan pengelolaan masing-masing dinaikkan 5 poin.

| Alternatif | Nilai Awal | Nilai Setelah Perubahan |
|---|---:|---:|
| VM/IaaS | 3,05 | 3,05 |
| PaaS | 3,90 | 3,85 |
| Kubernetes | 3,60 | 3,30 |
| Serverless | 4,55 | 4,50 |

Pemenang tetap Serverless dengan nilai 4,50.

**Kesimpulan uji kepekaan:**

Perubahan bobot sebesar ±10 poin tidak mengubah alternatif yang menjadi pemenang. Serverless tetap memperoleh nilai tertinggi sehingga keputusan cukup stabil terhadap perubahan bobot tersebut.

## 6. Keputusan

- **Alternatif:** Serverless Container menggunakan Google Cloud Run.

  Alasan:
  1. Mampu menyesuaikan kapasitas secara otomatis ketika terjadi lonjakan pengunjung.
  2. Biaya komputasi mengikuti penggunaan sehingga lebih sesuai dengan pola penjualan tiket yang tidak berlangsung setiap hari.
  3. Pengelolaan infrastruktur lebih sederhana karena sebagian besar dikelola oleh provider.

- **Model deployment:** Public Cloud, karena sistem dikelola oleh promotor swasta dan membutuhkan layanan yang fleksibel serta mudah dikembangkan.

- **Provider dan region:** Google Cloud Platform dengan layanan Cloud Run dan region Jakarta (`asia-southeast2`). Pemilihan region Indonesia bertujuan mengurangi latensi dan mempermudah pengelolaan data pembeli.

- **Risiko vendor lock-in dan exit plan:** Ketergantungan terhadap layanan Google Cloud dapat menyulitkan pemindahan aplikasi ke provider lain. Exit plan dilakukan dengan menggunakan container image standar OCI, database PostgreSQL, menyimpan backup secara berkala, dan mendokumentasikan konfigurasi infrastruktur agar aplikasi dapat dipindahkan ke provider lain.

- **Keputusan ditinjau ulang bila:**
  1. Jumlah pengguna meningkat hingga 10 kali lipat.
  2. Biaya operasional cloud mengalami peningkatan signifikan.
  3. Terjadi perubahan regulasi terkait penyimpanan dan pengelolaan data pribadi.
  4. Performa aplikasi tidak lagi memenuhi target layanan yang telah ditentukan.

---

## Sumber Referensi Harga

1. Google Cloud Compute Engine: https://cloud.google.com/products/compute/pricing
2. Google Cloud Run: https://cloud.google.com/run/pricing
3. Google Kubernetes Engine: https://cloud.google.com/kubernetes-engine/pricing
4. AWS EKS: https://aws.amazon.com/eks/pricing/
5. AWS App Runner: https://aws.amazon.com/apprunner/pricing/
6. Azure App Service: https://azure.microsoft.com/en-us/pricing/details/app-service/linux/
