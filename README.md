# Sistem Tiket Konser Lokal · Kelompok 8 (Kasus No. 8)

Sistem ini dirancang untuk membantu penyelenggaraan penjualan tiket konser lokal secara online, mulai dari informasi konser hingga pemesanan tiket.

## Anggota

| NIM | Nama | Peran |
|---|---|---|
| 24161562008 | Hana Meyta Wulansari | Penulis ADR / Koordinator |
| 24161562014 | Maharani Palupi | Analis kebutuhan |
| 24161562018 | Dian Adellya Lestari | Analis solusi & biaya |
| 24161562033 | Rara Restu Ritvantowi | Perancang diagram |

## Aplikasi dasar

Buku tamu dari repository `cc-24161562008-app` milik Hana Meyta Wulansari dipilih sebagai aplikasi dasar karena sudah memiliki konfigurasi Docker Compose dan manifest Kubernetes dari praktikum sebelumnya.

## Cara menjalankan

- Docker Compose (P7): `docker compose up -d --build`, buka `localhost:8080`
- Kubernetes (P8): manifest di `k8s/app.yaml`

## Dokumen desain

- [Kebutuhan](docs/kebutuhan.md) · [Keputusan](docs/keputusan.md)
- [Arsitektur](docs/arsitektur.md) · [ADR](docs/adr/)

Uji C.6: data tetap setelah deploy