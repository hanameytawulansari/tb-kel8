# Runbook · Alert: error rate 5xx > 5% (pending 30 s)

Pemilik: Kelompok 8 · Diperbarui: 2026-12-18

Grafana: Alerting › Alert rules › tb-kel8 › error rate 5xx > 5%

## 1. Gejala dan dasbor
- Alert berstatus Pending lalu Firing
- /health menjawab 503; halaman / menjawab 500
- Uji kelompok (D.2): db mati 11:26:42 -> Pending +28 s -> Firing +58 s

## 2. Cek cepat (<= 5 menit)
```bash
curl -s -o /dev/null -w "%{http_code}\n" http://localhost: 8080 /health
docker compose ps                  # lab: db Up (healthy)?
docker compose logs app --tail 20  # lab: PHP Fatal error / SQLSTATE?
```
- Production: buka tab Logs di Render; adakah deploy dalam 1 jam terakhir? (tab Actions di GitHub)

## 3. Mitigasi (jika ... maka ...)
- Jika db mati (compose ps: db Exited) -> nyalakan db: `docker compose start db`, tunggu /health menjawab 200
- Jika log app menunjukkan SQLSTATE connection refused tetapi db Up -> `docker compose restart app`
- Jika ada deploy < 1 jam lalu -> rollback (langkah 5)

## 4. Eskalasi
- 15 menit belum pulih -> panggil IC (Hana) lewat grup WA kelompok
- Data pribadi terdampak? -> Hana memutuskan, Tari menulis pemberitahuan

## 5. Rollback
- Render: deploy ulang tag image sebelumnya (fitur Rollback di Render)
- Pulih bila /health menjawab 200 dan alert kembali Normal