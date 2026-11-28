# Runbook Deployment PaaS — Citumang Cloud

Menutup bagian PaaS yang per 29 November 2026 belum ada eksekusi sama sekali
(§11.1 Dokumen Rancangan). Dikerjakan mengikuti urutan non-destruktif §7:
periksa dulu sebelum mengubah, satu langkah pada satu waktu, verifikasi
sebelum lanjut ke langkah berikutnya.

---

## STATUS EKSEKUSI (29 November 2026, 03:50 WIB)

Dikerjakan langsung oleh Faisal (PIC IaaS) karena bagian PaaS belum dimulai
PIC-nya dan tenggat tinggal 8 hari.

**Sudah jalan dan terverifikasi:**

| Komponen | Bukti |
|---|---|
| PostgreSQL + MinIO + node_exporter di CT 102 | `docker compose ps` → `healthy` |
| Skema database 8 tabel + 2 enum + index GIN | `\dt` → 8 relasi; `\d reservations` → enum + `kode_reservasi` |
| Image aplikasi (multi-stage, standalone, non-root) | build 357 detik di laptop, 81 MB, di-`docker load` ke CT 101 |
| Nginx reverse proxy terkontainerisasi di port 80 | `ss -tlnp` → `docker-proxy`, Nginx native sudah disable |
| Akses publik HTTPS | `curl -L https://jmlabdlnsr.my.id/id` → 200 |
| Login dashboard admin | terverifikasi lewat browser |
| node_exporter CT 101 + CT 102 | container jalan |

**Belum dikerjakan:**

- Pipeline GitHub Actions belum pernah benar-benar jalan (image saat ini
  di-build manual di laptop, bukan hasil CI) — jalankan setelah file ini
  masuk ke `main`
- Grafana di CT 103 + update scrape config Prometheus (node_exporter belum
  ikut di-scrape)
- Pembersihan container `web-docker` dan route `docker.jmlabdlnsr.my.id`
- Uji unggah gambar ke MinIO lewat dashboard admin

**Catatan penting soal MinIO:** image resmi `minio/minio` DIHAPUS dari Docker
Hub oleh MinIO Inc. pada September 2026, dan `quay.io/minio/minio` menolak
pull anonim sejak 24 September 2026. `docker login` tidak membantu — repo-nya
memang sudah tidak ada. Stack ini memakai `bitnamilegacy/minio` yang dipin ke
digest, sebagai pengganti. Ini perlu dijelaskan di bab keterbatasan laporan.

---

**Ambil snapshot CT 101 sebelum memulai** (§10 Dokumen Rancangan — migrasi
Nginx menyentuh origin publik yang sedang melayani trafik):

```bash
# dijalankan di Proxmox Host
pct snapshot 101 sebelum_paas_$(date +%Y%m%d)
```

---

## 0. Yang perlu disiapkan dulu

**a) File-file di folder `deploy/` dan di root repo ini (`Dockerfile`,
`.github/workflows/deploy.yml`, `.env.example`) perlu di-commit dan di-push
dulu ke `main`** — belum tersimpan di repo karena sesi ini hanya punya akses
baca ke `jmlabdlnsr/citumang`. Jalankan dari komputer yang punya akses tulis
(punya Farid/Jamal, atau siapa pun yang sudah terhubung `git push`):

```bash
git checkout -b feat/paas-pipeline
git add Dockerfile .dockerignore .github/workflows/deploy.yml .env.example deploy/
git commit -m "feat: tambah Dockerfile, pipeline GHCR, dan stack deploy per node"
git push -u origin feat/paas-pipeline
# lalu buka PR ke main dan merge, atau push langsung ke main jika kelompok sepakat
```

Begitu masuk ke `main`, GitHub Actions langsung jalan otomatis (lihat tab
**Actions** di repo) dan mem-build+push image ke
`ghcr.io/jmlabdlnsr/citumang`.

**b) Package GHCR harus bisa ditarik dari CT 101.** Defaultnya package GHCR
privat. Pilih salah satu:

- **Termudah:** di GitHub, buka tab **Packages** repo → `citumang` →
  **Package settings** → **Change visibility** → **Public**. Tidak perlu
  autentikasi apa pun di CT 101 untuk `docker pull`.
- **Jika ingin tetap privat:** buat Personal Access Token (scope
  `read:packages`) lalu di CT 101: `docker login ghcr.io -u <username> -p <token>`.

**c) Siapkan nilai rahasia produksi** (jangan dipakai nilai contoh di
`.env.example`):

| Variabel | Dipakai di | Catatan |
|---|---|---|
| `POSTGRES_PASSWORD` | CT 102 | random panjang |
| `MINIO_ROOT_USER` / `MINIO_ROOT_PASSWORD` | CT 102 | random panjang |
| `GRAFANA_ADMIN_PASSWORD` | CT 103 | random panjang |
| `ADMIN_SESSION_SECRET` | CT 101 (app) | random panjang, beda dari dev |
| `DATABASE_URL` | CT 101 (app) | `postgresql://citumang:<POSTGRES_PASSWORD>@10.10.10.12:5432/citumang` — **URL-encode karakter khusus di password**: `/` jadi `%2F`, `+` jadi `%2B`, `@` jadi `%40`. Password dengan `/` mentah membuat parser salah membaca hostname |
| `MINIO_ENDPOINT` | CT 101 (app) | `10.10.10.12:9002` |
| `MINIO_ACCESS_KEY` / `MINIO_SECRET_KEY` | CT 101 (app) | sama dengan `MINIO_ROOT_USER`/`MINIO_ROOT_PASSWORD` |
| `MINIO_BUCKET` | CT 101 (app) | `citumang` |

---

## 1. CT 102 — database dan object storage (jalankan lebih dulu)

Aplikasi akan gagal start kalau database belum ada, jadi node ini duluan.

```bash
# di CT 102
mkdir -p /opt/citumang-ct102 && cd /opt/citumang-ct102
git clone --depth 1 https://github.com/jmlabdlnsr/citumang.git repo
cd repo/deploy/ct102

cat > .env <<'EOF'
POSTGRES_PASSWORD=<ganti>
MINIO_ROOT_USER=<ganti>
MINIO_ROOT_PASSWORD=<ganti>
EOF

docker compose up -d
docker compose ps        # pastikan ketiga service "healthy"/"running"
```

Bucket `citumang` dibuat **otomatis** oleh image Bitnami lewat variabel
`MINIO_DEFAULT_BUCKETS` — tidak perlu langkah `mc mb` manual. Konfirmasi di
log: `docker compose logs minio | grep Bucket`.

### 1b. Jalankan migrasi database (WAJIB, sering terlewat)

Database baru masih kosong — tanpa langkah ini aplikasi akan 500 dengan error
`relation "gallery_items" does not exist`.

Image produksi tidak memuat `drizzle-kit` (devDependency), jadi migrasi
dijalankan sebagai SQL langsung. Gabungkan ketiga file migrasi berurutan,
salin ke CT 102, lalu:

```bash
docker exec -i citumang-postgres psql -U citumang -d citumang \
  -v ON_ERROR_STOP=1 < /root/migrasi.sql
docker exec citumang-postgres psql -U citumang -d citumang -c '\dt'   # harus 8 tabel
```

**Buat akun admin pertama** (script `seed-admin.ts` butuh `tsx`, tidak ada di
image produksi — jadi hash dibuat lewat container sekali-pakai):

```bash
read -s -p "Password admin: " ADMINPASS; echo
docker run --rm -e PW="$ADMINPASS" -w /tmp node:24-alpine \
  sh -c "npm i bcryptjs@3 --silent --no-fund --no-audit; node -e \"console.log(require('bcryptjs').hashSync(process.env.PW,10))\""
unset ADMINPASS
```

Lalu masukkan hash-nya ke tabel `admin_users` lewat `psql` di CT 102.

---

## 2. CT 101 — migrasi Nginx (6 langkah §5.2, JANGAN dipotong)

```bash
# di CT 101
mkdir -p /opt/citumang-ct101 && cd /opt/citumang-ct101
git clone --depth 1 https://github.com/jmlabdlnsr/citumang.git repo
cd repo/deploy/ct101

cat > .env <<'EOF'
DATABASE_URL=postgresql://citumang:<POSTGRES_PASSWORD>@10.10.10.12:5432/citumang
ADMIN_SESSION_SECRET=<ganti>
MINIO_ENDPOINT=10.10.10.12:9002
MINIO_ACCESS_KEY=<MINIO_ROOT_USER>
MINIO_SECRET_KEY=<MINIO_ROOT_PASSWORD>
MINIO_BUCKET=citumang
MINIO_USE_SSL=false
EOF
```

**Langkah 1 — deploy apa adanya, nginx masih di port 8083 (belum sentuh port 80):**

```bash
docker compose up -d
docker compose logs app --tail=50   # pastikan tidak crash-loop
```

**Langkah 2 — verifikasi dari dalam CT 101 saja, belum publik:**

```bash
curl -I http://localhost:8083
curl -s http://localhost:8083/api/health
```

Kalau salah satu gagal, **berhenti di sini** — jangan lanjut ke langkah 3.
Periksa `docker compose logs nginx` dan `docker compose logs app`.

**Langkah 3 — baru setelah langkah 2 sukses, matikan Nginx native:**

```bash
systemctl disable --now nginx
```

**Langkah 4 — pindahkan nginx container ke port 80:**

Edit `deploy/ct101/docker-compose.yml`, ganti `"8083:8083"` menjadi
`"80:8083"`, lalu:

```bash
docker compose up -d
```

**Langkah 5 — verifikasi publik:**

```bash
curl -I https://jmlabdlnsr.my.id
```

**Langkah 6 — bereskan Nginx-container lama dan route tunnel lamanya:**

```bash
docker stop web-docker && docker rm web-docker
```

Lalu di dashboard Cloudflare Zero Trust, hapus atau arahkan ulang hostname
`docker.jmlabdlnsr.my.id` (sudah tidak dipakai).

---

## 3. CT 103 — Grafana (QA/Monitoring)

```bash
# di CT 103
mkdir -p /opt/citumang-ct103 && cd /opt/citumang-ct103
git clone --depth 1 https://github.com/jmlabdlnsr/citumang.git repo
cd repo/deploy/ct103

cat > .env <<'EOF'
GRAFANA_ADMIN_PASSWORD=<ganti>
EOF

docker compose up -d
```

Akses dari LAN: `http://10.10.10.13:3001` (user `admin`, password sesuai
`.env`). **Jangan** ditambahkan sebagai route Cloudflare Tunnel publik
(§5.4) — kalau perlu diakses saat presentasi dari luar, pasang Cloudflare
Access di depannya, bukan route polos.

Tambahkan datasource Prometheus di Grafana: URL `http://10.10.10.11:9090`.

---

## 4. Perbarui Prometheus (menutup temuan node_exporter nihil)

Prometheus di CT 101 sudah berjalan sebagai container `prometheus` dari
pekerjaan sebelumnya. Periksa dulu bagaimana config-nya dipasang sebelum
mengubah apa pun:

```bash
docker inspect prometheus --format '{{json .Mounts}}' | python3 -m json.tool
```

- **Jika ada mount config** (misal `/root/prometheus.yml:/etc/prometheus/prometheus.yml`):
  ganti isi file itu dengan `deploy/prometheus/prometheus.yml` dari repo ini,
  lalu reload tanpa restart container:
  ```bash
  curl -X POST http://localhost:9090/-/reload
  ```
- **Jika tidak ada mount** (config di-bake ke image saat `docker run`):
  container perlu dibuat ulang dengan config baru — koordinasikan dulu
  dengan PIC IaaS (Faisal) karena ini menyentuh container yang sudah lama
  stabil.

Verifikasi setelah reload — harus menunjukkan **5 target**, semuanya `"up"`:

```bash
curl -s http://localhost:9090/api/v1/targets | python3 -m json.tool | grep -E '"health"|"job"'
```

---

## 5. Verifikasi akhir (checklist untuk Soal 1 UAS)

- [ ] `curl -I https://jmlabdlnsr.my.id` → 200, disajikan oleh container `app`, bukan Nginx native
- [ ] Kirim satu reservasi lewat form publik → muncul di `/admin/reservations`
- [ ] Unggah satu foto lewat `/admin/gallery` → tersimpan di MinIO (cek `mc ls local/citumang`)
- [ ] Login SSH ke ketiga CT (akses administrator langsung — Soal 1 poin b)
- [ ] Login SSH/Cloudflare sebagai "cloud provider" ke seluruh server (Soal 1 poin a)
- [ ] 5 target Prometheus semuanya `"up"` (prometheus, cadvisor, 3× node_exporter)
- [ ] Grafana bisa diakses dari LAN dan menampilkan data dari Prometheus
- [ ] GitHub Actions run terakhir berwarna hijau di tab Actions

---

## Opsional — kelola sebagai Portainer Stack dari Git (lebih sesuai klaim PaaS)

Setelah ketiga node terbukti jalan dengan `docker compose` manual di atas,
pindahkan pengelolaannya ke Portainer supaya update berikutnya tinggal
"Pull and redeploy" dari UI, bukan SSH manual:

1. Portainer → **Stacks** → **Add stack** → **Repository**
2. URL: `https://github.com/jmlabdlnsr/citumang`, **Compose path**:
   `deploy/ct101/docker-compose.yml` (ulangi untuk ct102, ct103 di masing-masing Portainer/agent node)
3. Isi **Environment variables** di form Portainer dengan nilai-nilai dari §0c
   di atas — JANGAN commit file `.env` berisi secret ke repository
4. Centang **Enable automatic updates** → **Webhook**, salin URL webhook-nya
5. Simpan URL itu sebagai secret `PORTAINER_WEBHOOK_URL` di GitHub
   (Settings → Secrets and variables → Actions), lalu di repo variables
   (tab **Variables**) set `ENABLE_PORTAINER_WEBHOOK=true` — ini mengaktifkan
   langkah terakhir di `.github/workflows/deploy.yml` sehingga setiap push ke
   `main` otomatis memicu redeploy tanpa SSH sama sekali
