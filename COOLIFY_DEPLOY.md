# Panduan Deploy Multi-Server di Coolify (Docker Compose)

Panduan ringkas agar aplikasi **PatraBooking / PJBOOK** berjalan mulus di Coolify tanpa error **503**.

## 1. Pengaturan Wajib di Coolify

### A. Domain Service `app` (Wajib Sertakan Port `:5050`)
Di menu **Configuration → General → Services → `app` → Domains**, masukkan domain **dengan akhiran `:5050`**:
```text
https://domain-anda.com:5050
```
> Jika `:5050` tidak ditulis, Coolify/Traefik meneruskan trafik ke port `80` dan browser akan menampilkan **503 — This site is not available at the moment (Served by Coolify)**.

### B. Environment Variables Minimal
Di menu **Environment Variables** Coolify, isi minimal variabel berikut:

| Variabel | Wajib | Contoh / Keterangan |
|---|---|---|
| `JWT_SECRET` | **Ya** | String acak minimal 32 karakter (`openssl rand -hex 32`) |
| `DB_PASSWORD` | **Ya** | Password MySQL yang kuat & konsisten |
| `PUBLIC_BASE_URL` | Disarankan | `https://domain-anda.com` (tanpa `:5050`) |
| `DUITKU_ENV` | Opsional | `sandbox` atau `production` (bisa juga diatur lewat `/superadmin` → Pengaturan) |
| `SMTP_USER` / `SMTP_PASS` | Opsional | Untuk alarm email 15 menit sebelum sesi selesai |

## 2. Troubleshooting Error 503 di Coolify

Jalankan 2 perintah berikut di SSH/Terminal server Coolify (ganti `<UUID>` dengan Resource UUID di Coolify):

```bash
sudo docker ps -a --filter "name=<UUID>" --format "{{.Names}} | {{.Status}}"
sudo docker logs --tail 50 $(sudo docker ps -a --filter "name=app-<UUID>" -q | head -1)
```

| Status Container `app` | Penyebab Umum | Solusi |
|---|---|---|
| `Up (healthy)` | Domain di Coolify tidak memakai `:5050` | Ubah Domain `app` menjadi `https://domain-anda.com:5050` lalu **Redeploy** |
| `Restarting` + `[FATAL][AUTH] JWT_SECRET` | `JWT_SECRET` kosong / < 32 karakter | Isi `JWT_SECRET` (≥ 32 karakter) di Environment Variables lalu **Redeploy** |
| `Restarting` + `Access denied for user 'root'` | `DB_PASSWORD` berubah setelah volume `db_data` dibuat | Stop resource, hapus volume `db_data` lama, pastikan `DB_PASSWORD` terisi, lalu **Deploy** ulang |
| Browser tampil `Not Secure` | Sertifikat Let's Encrypt belum terbit | Pastikan DNS A record mengarah ke IP server, port `80` & `443` terbuka, dan jika pakai Cloudflare set sementara ke *DNS Only* sampai SSL terbit |
