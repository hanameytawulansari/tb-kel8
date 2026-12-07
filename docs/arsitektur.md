# Arsitektur Sistem Penjualan Tiket Konser Lokal

## 1. Gambaran Umum

Sistem Penjualan Tiket Konser Lokal merupakan aplikasi berbasis web yang digunakan untuk mempermudah promotor dalam mengelola acara konser dan festival serta melayani pembelian tiket secara online. Sistem ini memungkinkan pembeli melihat informasi acara, memilih tiket, mengisi data diri, melakukan pembayaran, dan memperoleh tiket elektronik setelah pembayaran berhasil. Admin atau promotor dapat mengelola informasi acara, jumlah tiket, data transaksi, serta memantau penjualan tiket. Arsitektur sistem dirancang agar mampu menangani lonjakan pengunjung ketika penjualan tiket dibuka, menjaga keamanan data pribadi pembeli, dan mendukung integrasi dengan layanan pembayaran eksternal.

Dokumen pendukung:
- [Dokumen Analisis Kebutuhan](kebutuhan.md)
- [Dokumen Keputusan Solusi Cloud](keputusan.md)
- [Dokumen Architecture Decision Records](adr/)

## 2. Diagram Konteks (C4 Level 1)

Diagram konteks menggambarkan hubungan antara sistem penjualan tiket konser lokal dengan pengguna dan sistem eksternal yang berinteraksi dengannya.

```mermaid
flowchart LR
    pembeli["PEMBELI TIKET<br/>Melihat konser, membeli tiket,<br/>dan melakukan pembayaran"]

    admin["ADMIN / PROMOTOR<br/>Mengelola acara, tiket,<br/>dan memantau transaksi"]

    sistem["SISTEM PENJUALAN TIKET KONSER LOKAL<br/>Aplikasi untuk mengelola acara,<br/>pemesanan, pembayaran,<br/>dan penerbitan tiket elektronik"]

    gateway["PAYMENT GATEWAY<br/>Memproses pembayaran<br/>dan mengirim status transaksi"]

    pembeli -- "HTTPS: melihat acara, memesan tiket, dan menerima e-tiket" --> sistem

    admin -- "HTTPS: mengelola acara, kuota, dan laporan penjualan" --> sistem

    sistem -- "HTTPS API: membuat permintaan pembayaran" --> gateway

    gateway -- "HTTPS Webhook: mengirim status pembayaran" --> sistem

    classDef kita fill:#0B1250,stroke:#0B1250,color:#fff
    classDef luar fill:#EEF0F8,stroke:#8A8FA0,stroke-dasharray: 5 5

    class sistem kita
    class gateway luar
```

### Penjelasan Diagram Konteks

Terdapat tiga pihak utama yang berinteraksi dengan sistem, yaitu:

1. **Pembeli Tiket**  
   Pembeli menggunakan aplikasi untuk melihat daftar konser, memilih tiket, mengisi identitas berupa nama dan NIK, melakukan pemesanan, serta memperoleh tiket elektronik setelah pembayaran berhasil.

2. **Admin / Promotor**  
   Admin bertugas mengelola informasi konser, menentukan harga dan jumlah tiket, memantau transaksi pembelian, serta melihat laporan penjualan.

3. **Payment Gateway**  
   Payment gateway merupakan sistem eksternal yang bertugas memproses pembayaran pembeli. Sistem mengirimkan permintaan pembayaran melalui API dan menerima informasi status pembayaran melalui webhook.

Sistem penjualan tiket menjadi pusat pengelolaan seluruh proses pembelian tiket, mulai dari pemilihan acara hingga penerbitan tiket elektronik.

## 3. Diagram Container (C4 Level 2)

Diagram container menggambarkan bagian-bagian utama yang membentuk sistem, teknologi yang digunakan, serta hubungan komunikasi antara setiap komponen.

```mermaid
flowchart TB

    pembeli["PEMBELI TIKET<br/>Browser"]
    admin["ADMIN / PROMOTOR<br/>Browser"]

    subgraph cloud["CLOUD PROVIDER: SESUAI keputusan.md · REGION: SESUAI keputusan.md"]
        web["Aplikasi Web<br/>PHP · Container<br/>Antarmuka dan logika pemesanan tiket"]

        worker["Background Worker<br/>PHP · Container<br/>Pemrosesan tugas penerbitan e-tiket"]

        db[("Database<br/>PostgreSQL Terkelola<br/>Data pengguna, acara, tiket, dan transaksi")]

        storage[("Object Storage<br/>Penyimpanan file<br/>Poster acara dan file e-tiket")]

        queue[["Message Queue<br/>Layanan antrean terkelola<br/>Antrean pemrosesan tugas"]]
    end

    gateway["PAYMENT GATEWAY<br/>Sistem pembayaran eksternal"]

    pembeli -- "HTTPS: akses aplikasi dan pembelian tiket" --> web

    admin -- "HTTPS: pengelolaan acara dan laporan" --> web

    web -- "SQL, TLS: menyimpan dan membaca data" --> db

    web -- "HTTPS API: menyimpan dan mengambil file" --> storage

    web -- "AMQP, TLS: mengirim tugas pemrosesan" --> queue

    queue -- "AMQP, TLS: mengirim tugas kepada worker" --> worker

    worker -- "SQL, TLS: membaca dan memperbarui status tiket" --> db

    worker -- "HTTPS API: menyimpan file e-tiket" --> storage

    web -- "HTTPS API: membuat pembayaran" --> gateway

    gateway -- "HTTPS Webhook: mengirim status pembayaran" --> web

    classDef luar fill:#EEF0F8,stroke:#8A8FA0,stroke-dasharray: 5 5
    class gateway luar
```

### Penjelasan Komponen Diagram Container

**1. Aplikasi Web (PHP Container)**

Aplikasi web merupakan komponen utama yang digunakan pembeli dan admin. Komponen ini menangani:
- Menampilkan informasi konser dan festival.
- Mengelola pemesanan tiket.
- Memeriksa ketersediaan tiket.
- Mengelola data pembeli.
- Mengirim permintaan pembayaran ke payment gateway.
- Menerima notifikasi status pembayaran melalui webhook.

**2. Background Worker (PHP Container)**

Background worker digunakan untuk menjalankan proses yang tidak harus diselesaikan langsung ketika pengguna melakukan permintaan. Tugasnya meliputi:
- Memproses penerbitan tiket elektronik.
- Membuat file e-tiket setelah pembayaran berhasil.
- Memperbarui status pemrosesan tiket.
- Menyimpan hasil pemrosesan ke object storage.

**3. Database (PostgreSQL Terkelola)**

Database digunakan untuk menyimpan data utama sistem, meliputi:
- Data akun pengguna.
- Data acara konser dan festival.
- Informasi harga dan kuota tiket.
- Data pemesanan tiket.
- Data transaksi pembayaran.
- Data identitas pembeli yang diperlukan untuk penerbitan tiket.

Data pribadi seperti NIK harus dilindungi dengan mekanisme keamanan yang sesuai.

**4. Object Storage**

Object storage digunakan untuk menyimpan file yang berkaitan dengan penyelenggaraan acara, seperti:
- Poster konser dan festival.
- File tiket elektronik.
- Dokumen pendukung lainnya jika diperlukan.

Penyimpanan file dipisahkan dari database agar pengelolaan file lebih mudah dan tidak membebani penyimpanan data transaksi.

**5. Message Queue**

Message queue digunakan sebagai antrean tugas untuk membantu menangani proses yang tidak perlu dilakukan secara langsung oleh aplikasi web. Contohnya adalah proses penerbitan e-tiket setelah pembayaran berhasil.

Dengan adanya antrean, aplikasi web dapat menyerahkan tugas kepada background worker sehingga proses pemesanan tidak harus menunggu seluruh proses pembuatan file tiket selesai.

**6. Payment Gateway**

Payment gateway merupakan layanan eksternal yang menangani proses pembayaran. Aplikasi web mengirimkan permintaan pembayaran dan menerima status transaksi melalui webhook. Status pembayaran harus diverifikasi sebelum sistem menerbitkan tiket elektronik.

## 4. Alur Kerja Sistem

Berikut merupakan alur utama proses pembelian tiket:

1. Pembeli membuka aplikasi penjualan tiket melalui browser.
2. Sistem menampilkan daftar konser dan festival yang tersedia.
3. Pembeli memilih acara dan jenis tiket yang ingin dibeli.
4. Pembeli mengisi data diri berupa nama dan NIK sesuai kebutuhan penerbitan tiket.
5. Sistem memeriksa ketersediaan kuota tiket dan membuat data pemesanan.
6. Sistem mengirimkan permintaan pembayaran ke payment gateway.
7. Pembeli menyelesaikan pembayaran melalui layanan payment gateway.
8. Payment gateway mengirimkan status pembayaran kepada aplikasi melalui webhook.
9. Sistem memverifikasi status pembayaran dan memperbarui data transaksi.
10. Jika pembayaran berhasil, sistem memasukkan tugas penerbitan tiket ke message queue.
11. Background worker memproses tugas dan membuat tiket elektronik.
12. File tiket elektronik disimpan di object storage dan informasi tiket dicatat dalam database.
13. Pembeli dapat mengakses dan memperoleh tiket elektronik melalui aplikasi.

## 5. Pertimbangan Arsitektur

Arsitektur sistem ini dirancang dengan mempertimbangkan karakteristik penjualan tiket konser lokal yang memiliki lonjakan pengunjung pada saat penjualan tiket dibuka.

Beberapa pertimbangan yang digunakan adalah:

- **Skalabilitas:** Aplikasi web dapat dirancang untuk mendukung penambahan kapasitas ketika jumlah pengunjung meningkat.
- **Pengelolaan beban:** Message queue membantu mengatur pekerjaan yang dapat diproses secara bertahap.
- **Keamanan:** Komunikasi antarkomponen menggunakan protokol TLS. Data pribadi pembeli, khususnya NIK, harus dilindungi dan hanya dapat diakses oleh pihak yang berwenang.
- **Ketersediaan data:** Database terkelola dan object storage digunakan untuk mendukung penyimpanan serta pengelolaan data sistem.
- **Integrasi:** Payment gateway dihubungkan melalui API dan webhook untuk mendukung proses pembayaran secara online.

## 6. Kesimpulan

Berdasarkan kebutuhan sistem penjualan tiket konser lokal, arsitektur menggunakan pendekatan aplikasi berbasis web dengan komponen aplikasi PHP, background worker, database PostgreSQL, object storage, dan message queue. Integrasi dengan payment gateway memungkinkan proses pembayaran dilakukan secara online. Pemisahan aplikasi web dan background worker membantu pengelolaan proses penerbitan tiket ketika terjadi peningkatan aktivitas pengguna. Dengan rancangan tersebut, sistem diharapkan mampu mendukung penjualan tiket secara lebih terstruktur, aman, dan dapat dikembangkan sesuai kebutuhan.# Arsitektur
