# Time Boxing for Kids

Jadwal keluarga sederhana dalam **satu garis waktu visual**. Semua anggota
keluarga berbagi satu kanvas waktu yang sama: kegiatan tampil sebagai blok
berwarna sesuai profil, dan kegiatan bersama hanya tampil satu kali.

Tanpa login. Data tersimpan di LocalStorage perangkat; ekspor/impor JSON untuk
cadangan, dan sinkron antarperangkat opsional lewat **Kode Sinkron** (10 karakter,
QR, atau link undangan) tanpa akun. Aplikasi juga bisa **dipasang (PWA)** dari
browser dan tetap berjalan offline setelah kunjungan pertama.

**Status saat ini: Fase 1–7 (termasuk PWA) selesai dan sudah live; pengujian
pada perangkat Android fisik belum dilakukan.**

**Coba sekarang:** <https://benbask.github.io/time-boxing-for-kids/>

---

## Menjalankan aplikasi

Aplikasi berupa file statis tanpa build dan tanpa dependency. Karena memakai ES
Modules, aplikasi **perlu disajikan lewat HTTP** (membuka `index.html` langsung
dari file manager akan diblokir kebijakan CORS browser).

Pilih salah satu:

```bash
# opsi 1: Node (npx)
npx serve time-boxing-for-kids

# opsi 2: Python
python -m http.server 4188 --directory time-boxing-for-kids
```

Lalu buka `http://localhost:3000` (serve) atau `http://localhost:4188`
(http.server). Ekstensi seperti Live Server di VS Code juga bisa digunakan.

Pada kunjungan pertama aplikasi membuat data contoh: 5 profil (Ayah, Ibu,
Anak 1–3) dan 7 kegiatan hari ini, termasuk satu kegiatan bersama.

## Fitur Fase 1

- **Shell aplikasi** dengan navigasi Hari, Minggu, Bulan, Profil, Pengaturan.
- **Profil keluarga**: tambah, ubah, hapus (dengan konfirmasi), sembunyikan /
  tampilkan per profil, tampilkan semua, sembunyikan semua.
- **Satu timeline bersama** untuk seluruh keluarga (bukan kolom per anggota),
  dengan warna profil, penanda peserta, dan kegiatan bersama yang hanya muncul
  sekali.
- **Indikator waktu sekarang** pada tampilan hari ini, diperbarui otomatis
  setiap detik dengan label jam-menit-detik (`HH:mm:ss`) di tampilan Hari dan
  garis bergerak di tampilan Minggu, tanpa reload.
- **Legenda ringkas**: tidak ada keterangan legenda untuk garis waktu sekarang,
  waktu shalat, maupun kegiatan bersama karena penanda di kanvas sudah
  menjelaskan sendiri. Legenda hanya menampilkan peringatan bentrok (saat ada),
  petunjuk gestur di layar lebar, tombol zoom, dan jumlah kegiatan.
- **Penyimpanan otomatis** ke LocalStorage setiap perubahan berhasil.
- **Empat tema**: Sky & Mint, Candy, Lavender, Nature.
- **Mode Fokus**: dari menu `⋯` di bar profil, satu ketukan menyembunyikan
  header, toolbar, dan pemilih profil sehingga timeline memenuhi layar. Tetap
  ada tombol tanggal, "Hari ini", dan "Keluar fokus" yang mengambang di bar
  atas. Tekan `Esc` untuk keluar. Mode ini sementara (tidak disimpan) dan
  otomatis batal saat berpindah ke halaman Profil/Pengaturan.
- **Peringatan penyimpanan lokal** dan informasi ukuran data.
- Tampilan **mobile-first** dengan target sentuh besar; pemilih profil tetap
  dapat diakses tanpa membuka halaman lain.

## Fitur Fase 2

- **Buat kegiatan**: ketuk area kosong di timeline → blok 30 menit langsung
  muncul (dengan snapping 5 menit).
- **Geser kegiatan**: tahan blok ±0,4 detik, lalu geser untuk memindah waktu
  (durasi tetap). Geser tanpa menahan akan menggulir timeline, bukan memindah.
- **Auto-scroll saat geser/resize**: saat blok di-drag ke atas atau ke bawah
  dan jari mendekati tepi atas/bawah frame timeline, frame bergulir pelan
  otomatis searah drag tanpa melepas blok; blok ikut mengikuti jarak gulir
  (berlaku untuk pindah blok maupun resize, dan berhenti saat jari keluar
  dari arah tepi atau gesture selesai).
- **Swipe kiri/kanan** di area kosong timeline: pindah hari (Hari) atau minggu
  (Minggu). Swipe di atas blok tidak menggeser tanggal agar tidak bentrok
  dengan geser kegiatan.
- **Resize kegiatan**: setiap blok punya strip kecil agak pudar di tengah tepi
  atas dan bawah yang selalu terlihat (20×2 px, opacity 0,3). Tahan (±0,4 detik)
  strip itu lalu geser untuk mengubah jam mulai/selesai; bagian blok lain dipakai
  untuk memindah. Hanya strip yang sedang di-resize yang membesar dan menguat
  (34×6 px, opacity 0,85); menahan blok di luar strip untuk memindah tidak
  mengubah strip.
- **Edit kegiatan**: ketuk blok atau tombol pensil → dialog ringan (nama, peserta,
  catatan). Waktu diubah di timeline, bukan di dialog.
- **Hapus kegiatan**: dari dialog edit, dengan konfirmasi.
- **Snapping 5 menit** untuk geser/resize dan **durasi minimum 10 menit**.
- **Durasi terlihat di dalam blok**: `30 mnt`, `1 j`, `1 j 30 mnt`.
- **Touchscreen**: Pointer Events API — mouse, sentuh, stylus, tablet. Swipe
  vertikal di mana saja (kanvas maupun blok) menggulir jadwal.
- **Visual feedback** saat drag/resize; scroll halaman tidak ikut terganggu.

## Fitur Fase 3

- **Lane otomatis**: kegiatan yang waktunya bertumpuk ditata berdampingan di
  dalam satu timeline bersama. Jumlah lane mengikuti kebutuhan (2, 3, 4, 5 …),
  dan lane hanyalah tata letak visual — bukan kolom per profil.
- **Lane minimal**: kelompok kegiatan yang saling bertumpuk memakai jumlah lane
  paling sedikit yang memungkinkan; satu kegiatan tetap satu blok.
- **Bentrok peserta**: blok bergaris putus-putus oranye + tanda ⚠ saat dua
  kegiatan bertumpuk dan berbagi minimal satu peserta.
- **Ringkasan bentrok** di atas timeline, misalnya "2 jadwal bentrok", beserta
  nama pesertanya. Peringatan bersifat visual dan tidak memblokir apa pun.
- **Hitung ulang otomatis** saat kegiatan dibuat, digeser, di-resize, dihapus,
  atau saat profil disembunyikan/ditampilkan.
- **Tetap terbaca di layar sempit**: blok 2 lane menyembunyikan avatar dan
  durasi inline di ponsel; 3 lane atau lebih memakai satu baris judul + durasi.

## Fitur Fase 4 (tampilan minggu)

- **Tujuh kolom hari** (Sen–Min) dengan satu gutter jam; blok kegiatan hanya
  tampil pada jamnya, bukan daftar ringkasan terpisah.
- **Label jam seragam**: 00:00–24:00 berada tepat di tengah garis jamnya,
  baik di tampilan hari maupun minggu. Bagian label yang menjorok di luar grid
  dipotong, sehingga tidak menambah area gulir dan tidak ada ruang kosong di
  bawah garis 24:00.
- **Garis jam dan blok satu titik nol**: garis grid digambar di area jam, bukan
  di area judul hari, jadi posisi blok selalu cocok dengan labelnya.
- **Pindah hari lewat gestur**: tahan blok ±0,4 detik lalu geser ke kiri/kanan
  untuk memindahkannya ke hari sebelumnya/berikutnya. Jam dan durasi tetap;
  kolom tujuan disorot dan muncul notifikasi "Dipindah ke …".
- **Swipe tetap menggulir**: geser sebelum tahan selesai tidak memindahkan blok.
- **Lane untuk kegiatan bersamaan**: kegiatan yang bertumpuk dalam satu kolom
  dibagi menjadi lajur-lajur seperti di tampilan hari, jadi tidak saling
  menutupi. Blok yang sangat sempit tetap bisa diketuk untuk melihat judul
  lengkap di editor.
- **Cubit untuk zoom** di Hari dan Minggu: dua jari mengubah skala jam (80%–
  400%) dengan titik di bawah jari tetap diam, sehingga arah panduan tidak
  hilang. Skala dipakai bersama oleh kedua tampilan; geser satu jari tetap
  menggulir dan tidak berubah menjadi geser blok.
- **Detail menyesuaikan ruang blok**: bukan sekadar angka zoom. Setiap blok
  diukur tinggi aslinya; kalau cukup, ia menampilkan informasi berikutnya
  secara berurutan — judul → jam → dua baris judul → peserta & catatan → tiga
  baris judul. Kalau belum cukup, hanya yang paling penting yang tampil.
  Blok minggu juga menampilkan rentang jam saat ada ruang.
- **Judul menyesuaikan kotak**: blok yang terlalu sempit membuat judul
  mengecil otomatis dan tidak tebal, sehingga teks tetap terbaca daripada
  dipotong dalam ukuran besar.
- **Label callout untuk blok mikro**: kalau blok lebih pendek dari ~24 px,
  judulnya dipindah ke label berukuran normal di sisi kanan kanvas, dengan
  garis putus-putus yang menunjuk ke bloknya. Beberapa label yang berdekatan
  ditumpuk agar tidak bertabrakan. Ketuk label = buka editor.
- **Trackpad**: pinch (ctrl + wheel) melakukan hal yang sama di desktop.
- **Tombol "Zoom …%"** muncul saat skala bukan 100% untuk kembali ke normal.
- **Grid bantu di tiap jam**: garis bantu halus (15 menit pada zoom 100%, 10
  menit saat zoom naik, 5 menit pada zoom tinggi, 30 menit pada zoom rendah)
  membantu menilai posisi antar garis jam saat geser.
- **Jendela waktu shalat**: di sekitar tiap waktu shalat, garis tambahan 5
  menit sebelum dan 20 menit setelah, dan tengahnya (antara dua garis itu)
  diberi sedikit warna berbeda (pita lembut).
- Ketuk blok → editor kegiatan; ketuk judul hari → tampilan hari.
- Membuka editor kegiatan tidak langsung memfokuskan kolom nama kegiatan:
  fokus awal ada pada dialog itu sendiri, jadi keyboard layar Android tidak
  langsung muncul. Kolom nama baru aktif saat diketuk (atau saat Simpan
  menolak nama kosong), dan judul tidak otomatis terseleksi.
- **Editor menghindari keyboard layar**: saat keyboard muncul (Android Chrome
  dengan `interactive-widget=resizes-content` maupun browser yang memakai
  visual viewport, termasuk saat halaman bergeser), dialog tetap di tengah
  area yang terlihat di atas keyboard dengan tinggi maksimum yang menyusut
  dan isi formulir dapat digulir di dalam dialog; kolom yang sedang aktif
  digulir otomatis agar terlihat. Setelah keyboard ditutup, dialog kembali
  ke tengah layar penuh.
- Kegiatan milik profil yang disembunyikan tetap mengikuti aturan visibilitas
  yang sama seperti tampilan hari.

## Fitur Fase 4 (tampilan bulan)

- **Grid 6 minggu × 7 hari** dengan judul bulan dan total kegiatan.
- **Jumlah kegiatan + titik warna profil** per tanggal (maksimal tiga warna),
  mengikuti aturan profil tersembunyi yang sama dengan tampilan hari.
- **Penanda visual**: hari ini, tanggal terpilih, akhir pekan, ikon hari penting,
  dan ⚠ bila ada jadwal bentrok.
- **Navigasi per bulan** lewat ‹/› dan tombol "Hari ini"; ketuk tanggal untuk
  membuka tampilan hari.

## Hari penting manual (0.9.0, pita melayang 0.9.1)

- **Hari penting** ditandai manual dari Pengaturan → kartu **Hari penting**
  (terletak setelah Jadwal shalat): ketuk **+ Tambah**, isi nama, pilih
  kategori, tanggal mulai, tanggal selesai (opsional), dan catatan (opsional).
  Belum ada template libur nasional/hari besar bawaan.
- **Enam kategori** dengan ikon masing-masing: Libur nasional 🎉, Cuti bersama
  🧳, Hari keagamaan 🕌, Libur sekolah 🎒, Ulang tahun 🎂, dan Lainnya ⭐.
  Kategori hanya penanda visual; tidak mengubah kegiatan atau warna kanvas.
- **Satu hari atau rentang**: kosongkan tanggal selesai untuk satu hari; isi
  tanggal selesai untuk rentang inklusif seperti libur sekolah atau Ramadan
  (maksimal 366 hari). Tanggal selesai sebelum tanggal mulai ditolak dengan
  pesan di dalam dialog. Nama dibatasi 60 karakter, catatan 200 karakter.
- **Daftar di Pengaturan**: urut tanggal mulai, menampilkan ikon kategori,
  judul, `Kategori · rentang tanggal · jumlah hari` (mis. "Libur sekolah ·
  20 Des – 5 Jan 2027 · 17 hari" atau "Libur sekolah · 25 Des 2026"), dan
  catatan. Ketuk baris untuk mengubah; tombol hapus meminta konfirmasi lalu
  menawarkan **Urungkan** (toast 6 detik).
- **Tampilan Hari (pita melayang, 0.9.1)**: pita plastik kecil transparan-blur
  (tinggi terlihat 28 px di dalam area sentuh 44 px) melayang di tepi atas
  kartu timeline untuk setiap hari penting yang aktif pada tanggal terpilih.
  Pita berada di dalam kotak timeline dan tidak mengambil tinggi layout, jadi
  timeline tidak terdorong turun. Ketuk pita untuk mengubah; pita dapat digeser
  ke samping bila lebih dari satu dan tetap menyisakan footer terlihat.
- **Tampilan Minggu dan Bulan**: di Minggu, setiap rentang digambar sebagai
  satu pita plastik melayang dari hari pertama sampai hari terakhir yang
  terlihat pada minggu itu (terpotong rapi di batas minggu), menempel tepat di
  bawah kepala hari yang sticky dan tetap di tempat saat grid digulir. Ketuk
  pita untuk mengubah; label aksesibilitas kepala hari tetap menyebut nama hari
  penting. Di Bulan, ikon kategori muncul di kanan atas sel tanggal yang
  tercakup rentang (sebelah penanda bentrok), dan label aksesibilitas tanggal
  menyebut nama hari penting beserta kategorinya.
- **Kompatibel dengan data lama**: entri `{ id, date, title, type }` dari versi
  sebelumnya tetap dibaca dan ditampilkan; saat dinormalisasi, `type: holiday`
  menjadi kategori Libur nasional, `birthday` menjadi Ulang tahun, dan `special`
  menjadi Lainnya, dengan rentang satu hari. Saat disimpan, entri memakai bentuk
  baru `{ id, title, category, startDate, endDate, note, updatedAt }` di
  `specialDays` yang sama (skema tetap versi 1).
- **Ikut sinkron & cadangan**: karena tetap berada di `specialDays`, entri hari
  penting otomatis ikut gabung sinkron real-time (termasuk tombstone), ekspor,
  dan impor JSON. Pengurutan dokumen sinkron memakai `startDate`.

## Fitur Fase 6 (data & cadangan)

- **Ekspor JSON**: mengunduh seluruh profil, kegiatan, hari penting, dan pengaturan
  sebagai berkas `timeboxing-kids-YYYY-MM-DD.json` (tanpa cadangan internal).
- **Impor JSON**: memilih berkas (maks. 2 MB), memvalidasi skema tanpa menyentuh
  data aktif, lalu menampilkan ringkasan jumlah data. Berkas rusak, skema asing,
  atau JSON tanpa `profiles`/`events`/`specialDays` ditolak dengan pesan jelas.
- **Gabungkan**: entri digabung berdasarkan `id`; data dengan `updatedAt` lebih
  baru menang, sedangkan pengaturan perangkat ini tidak diubah. Aman diulang
  (idempoten).
- **Ganti semua data**: selalu lewat dialog konfirmasi. Data lama disimpan lebih
  dulu sebagai cadangan sebelum impor; bila perlu, cadangan itu dapat dipulihkan
  dari kartu Penyimpanan data. Baris data yang tidak valid dari file dilaporkan,
  bukan diimpor diam-diam.
- **Peringatan penyimpanan**: kartu Penyimpanan data menampilkan jumlah profil,
  kegiatan, hari penting, ukuran data, dan status penyimpanan browser.

### Sinkron antarperangkat: Kode Sinkron, QR, dan link undangan

Sinkron bersifat **opsional**; tanpa kode, aplikasi tetap 100% lokal. Tidak ada
akun, tidak ada login Google, dan tidak perlu kartu kredit.

- **Buat kode sinkron** (perangkat pertama): server membuat kode 10 karakter acak
  (±50 bit) dari alfabet tanpa huruf ambigu (`0-9`, huruf tanpa `I/L/O/U`),
  ditampilkan `XXXXX-XXXXX`. Data perangkat langsung diunggah ke ruang sinkron
  baru. Server hanya menyimpan **hash SHA-256** kode, bukan kode aslinya.
- **Dialog berbagi**: menampilkan QR (dibuat lokal di browser dengan
  `qrcode-generator`, tanpa CDN), kode, dan link undangan
  `https://<host>/<repo>/?join=KODE`. Tersedia tombol **Bagikan link**
  (`navigator.share` → share sheet Android/WhatsApp; fallback menyalin pesan),
  **WhatsApp** (`https://wa.me/?text=…`), **Salin link**, dan **Salin kode**.
- **Gabung dari perangkat kedua** (pilih salah satu):
  - **Scan QR** dari dalam aplikasi: kamera belakang + bingkai bidik; decode oleh
    `qr-scanner` (BarcodeDetector bila didukung, worker lokal sebagai fallback).
    QR yang bukan kode sinkron aplikasi ditolak dengan pesan dan pemindai tetap
    berjalan. Stream kamera tidak dikirim ke mana pun dan langsung dihentikan
    saat dialog ditutup.
  - **Link undangan** `?join=KODE`: parameter `join` langsung dihapus dari address
    bar setelah dibaca.
  - **Kode manual**: tempel kode atau link; huruf besar/kecil, spasi, tanda
    hubung, serta huruf mirip (`O→0`, `I/L→1`) dinormalisasi.
- **Konfirmasi, bukan otomatis**: data contoh bawaan (5 profil dan 7 kegiatan
  contoh) yang belum pernah diubah **tidak dihitung** sebagai data lokal.
  Perangkat baru yang hanya berisi data contoh langsung mengambil data dari kode
  sinkron tanpa dialog dan tidak mengirim contohnya, sehingga profil, kegiatan,
  maupun tombstone di perangkat lain tidak tertimpa atau kemasukan contoh.
  Pembuat kode tetap mengunggah data awal perangkatnya sebagai isi awal ruang
  sinkron. Bila perangkat sudah punya data lokal nyata (kegiatan/profil baru atau
  hasil ubahan), muncul dialog ringkasan jumlah data nyata dengan pilihan
  **Gabungkan** (per entitas, `updatedAt` terbaru menang; pengaturan bersama
  memakai stempel waktu terbaru), **Ganti dengan data kode**, atau **Batal**.
  Saat **Gabungkan**, sisa data contoh yang belum diubah tetap tidak ikut
  digabung. Perangkat yang sudah tersambung ke kode lain diminta **Putuskan**
  dulu.
- **Sinkron berjalan di latar**: setiap perubahan lokal dikirim otomatis (jeda
  ±1 detik), saat fokus/kembali online, dan polling tiap 30 detik. Penghapusan
  memakai tombstone agar tidak muncul lagi dari perangkat lain. Tampilan aktif,
  tanggal terpilih, dan pengaturan khusus perangkat tidak disinkronkan.
- **Pembaruan real-time**: perangkat yang tergabung membuka WebSocket Supabase
  Realtime ke kanal broadcast acak milik ruang sinkron (token 128-bit, bukan
  kode). Server hanya menyiarkan nomor revisi; perangkat lain langsung menarik
  dokumen terbaru lewat RPC sehingga perubahan tampil dalam hitungan detik tanpa
  membuka Pengaturan. Bila WebSocket terputus, klien menyambung ulang otomatis
  dan polling 30 detik tetap menjadi cadangan.
- **Putuskan**: memutus kode di perangkat ini (dengan konfirmasi); data lokal tetap
  tersimpan dan kode masih bisa dipakai lagi.
- **Batas laju**: 10 percobaan kode salah per IP per 10 menit dan 10 pembuatan
  kode per IP per 10 menit; pelanggaran mengembalikan pesan "Terlalu banyak
  percobaan…" yang juga tampil di UI. Tabel ruang sinkron & percobaan tertutup
  dari klien; akses hanya lewat tiga RPC (`tbk_sync_create`, `tbk_sync_pull`,
  `tbk_sync_push`) memakai publishable key. Notifikasi real-time memakai kanal
  broadcast Supabase Realtime yang hanya membawa nomor revisi.
- **Keamanan & batas**: dokumen sinkron maks. 512 KB. Siapa pun yang punya kode
  dapat melihat dan mengubah jadwal ruang itu — bagikan hanya ke keluarga/orang
  terpercaya; jika kode bocor, **Putuskan** lalu **Buat kode sinkron** baru.
- **Backend**: project Supabase yang sama dengan proyek `quran-poems`
  (`cztxiwuhrmjmisqfshwl`); migrasi `0006_tbk_sync_codes.sql` dan
  `0007_tbk_sync_realtime.sql` ada di `quran-poems/supabase/migrations/`.
  Frontend hanya memuat URL project dan publishable key di `js/sync-config.js`
  (tanpa secret).

## Fitur PWA (pasang aplikasi & offline)

Aplikasi bisa dipasang sebagai PWA di Chrome Android, Chrome/Edge desktop, dan
ditambahkan ke Layar Utama di Safari iOS. Setelah kunjungan pertama berhasil,
app shell tersimpan di cache perangkat sehingga aplikasi tetap bisa dibuka dan
dipakai saat tidak ada internet.

- **Manifest** (`manifest.webmanifest`, path relatif terhadap root aplikasi):
  nama, `start_url`/`scope` `./` (di produksi mengarah ke
  `/time-boxing-for-kids/`), `display: standalone`, warna tema `#1f9d8f`, serta
  ikon PNG 192×192 dan 512×512 untuk `any` dan `maskable` di `assets/icons/`.
  Ikon `apple-touch-icon.png` 180×180 dipakai iOS.
- **Service worker** (`sw.js`, scope root aplikasi): saat install, seluruh app
  shell (HTML, CSS, modul JS, vendor QR, manifest, ikon, `data/cities.json`)
  di-precache dalam cache `tbk-shell-<versi>`; cache versi lama dihapus saat
  aktivasi. Semua request `GET` same-origin memakai strategi **network-first**:
  saat online browser selalu mengambil berkas terbaru, saat offline otomatis
  memakai cache. URL ber-`?v=` disimpan dengan kunci tanpa query agar tidak
  menggandakan entri; navigasi offline ke `./`, `./?v=…`, atau `./?join=…`
  semuanya dilayani `index.html` dari cache.
- **Tidak menyentuh backend**: request lintas-origin (mis. REST/RPC Supabase),
  non-`GET`, dan request ber-`Range` tidak diintersep; respons API tidak pernah
  masuk cache. Sinkron tetap butuh internet dan datanya tetap di LocalStorage.
- **Kartu "Pasang aplikasi"** di Pengaturan: menangkap `beforeinstallprompt`
  (Chromium) dan menampilkan tombol **Pasang aplikasi** (target sentuh 44 px)
  yang memanggil prompt asli browser. Bila browser tidak menyediakan prompt
  (mis. Safari iOS), kartu menampilkan petunjuk manual (Bagikan → Tambahkan ke
  Layar Utama). Dalam mode `standalone` kartu menyatakan aplikasi sudah
  terpasang tanpa menampilkan tombol pemasangan.
- **Pembaruan otomatis**: service worker baru mengambil alih (`skipWaiting` +
  `clients.claim`), menghapus cache lama, lalu memuat ulang semua jendela
  aplikasi yang terbuka. Halaman juga memuat ulang sendiri saat
  `controllerchange` dan mencocokkan `<meta name="app-version">` dengan
  `index.html` terbaru di server saat dibuka, kembali difokuskan, online, dan
  tiap 5 menit; bila versi tidak cocok, halaman langsung diarahkan ke
  `?v=<versi terbaru>` tanpa perlu mengetuk tombol. Pengaman 6 detik mencegah
  reload beruntun; bila terpicu, baru tombol **Muat ulang** cadangan tampil.
- **Batas**: kunjungan pertama tetap butuh internet; mode offline hanya untuk
  app shell + data lokal (daftar kota ikut di-cache; kamera QR memakai perangkat).
  Di Safari iOS, PWA berjalan sebagai tab/Layar Utama dengan batasan WebKit.
- **Versi cache**: naikkan `CACHE_VERSION` di `sw.js` dan `app-version` di
  `index.html` bila daftar app shell berubah; halaman memakai versi 0.9.6.

## Panel atas yang ringkas

Panel di atas kanvas dibuat seringkas mungkin agar timeline dapat ruang:

- **Header** satu baris (subjudul hanya di layar lebar).
- **Toolbar satu baris**: `‹` tanggal `›` + **ikon kalender bertanggal hari
  ini** (ketuk untuk kembali ke hari ini) + pemilih tampilan ringkas
  (`Hari ▾`). Di layar lebar pemilih tampil sebagai segmented Hari/Minggu/Bulan.
  Angka di tengah ikon selalu tanggal hari ini, bukan tanggal yang sedang
  dibuka, dan diperbarui otomatis saat lewat tengah malam.
- **Bar profil satu baris**: chip profil digeser ke samping, sedangkan
  "Tampilkan semua", "Sembunyikan semua", "Hari ini", dan "Mode fokus" ada di
  menu `⋯`.
- **Ringkasan bentrok satu baris**: `⚠ 2 jadwal bentrok · Anak 1, Anak 2 ›`.
  Ketuk untuk melihat rincian setiap pasangan.
- Di layar sangat sempit (≤300 px) ikon hari ini disembunyikan agar tanggal
  tetap terbaca; "Hari ini" tetap tersedia di menu `⋯`. Di bawah 300 px tanggal
  memakai bentuk pendek (`18 Nov`), dan di bawah 250 px pemilih tampilan turun
  ke baris sendiri.

Catatan ikon: tidak ada library ikon yang menyediakan angka tanggal hidup
(Material Symbols `event` memakai angka tetap 17). Bingkai kalender dibuat
mengikuti pola Lucide/Tabler (lisensi MIT) dan angkanya dirender sebagai teks
SVG, sehingga tanpa dependency tambahan dan ikut warna tema.

Hasil terukur pada 390×844: tinggi panel turun dari ±360 px menjadi ±231 px,
sehingga kanvas bertambah dari 387 px menjadi ±539 px (±+39%).

### Belum termasuk (sesuai fase)

| Fase | Fitur | Status |
| --- | --- | --- |
| 2 | Buat/geser/resize/edit/hapus kegiatan, snapping 5 menit, durasi minimum 10 menit, touch gesture | **Selesai** |
| 3 | Lane otomatis untuk kegiatan bertumpuk, peringatan konflik | **Selesai** |
| 4 | Tampilan minggu & bulan, special day, zoom dan rentang waktu | Minggu, bulan, pinch zoom & hari penting (0.9.2) selesai; preset rentang waktu menyusul |
| 5 | Waktu salat lokal dengan parameter Kemenag/SIHAT | **Selesai** (514 kab/kota, GPS, penanda di Hari & Minggu) |
| 6 | Ekspor/impor JSON, validasi, cadangan, pengaturan; sinkron Kode Sinkron + QR + link | **Selesai** |
| 7 | PWA (manifest, service worker offline, kartu pasang aplikasi); uji perangkat Android fisik, performance | PWA **selesai**; uji Android fisik belum |
| 8 | Sinkron real-time antarperangkat (Supabase Realtime broadcast + fallback polling) | **Selesai** |

Tampilan Bulan menampilkan grid 6 minggu (Sen–Min) dengan jumlah kegiatan,
titik warna profil, penanda hari ini/terpilih, dan ikon hari penting. Ketuk
sebuah tanggal untuk membuka tampilan hari; tombol ‹/› melompat per bulan.

## Data dan privasi

> Data tersimpan di browser perangkat ini. Untuk memindahkan data ke perangkat
> lain, gunakan Ekspor dan Impor JSON.

- Kunci LocalStorage: `timeboxing-kids:data`
- Versi skema: `1`
- Data contoh hanya dibuat bila kunci belum ada. Profil/kegiatan contoh yang
  masih utuh (id, isi, dan `updatedAt` sama dengan `createdAt`) dikenali dan
  tidak ikut digabung saat perangkat bergabung ke Kode Sinkron.
- Jika data tersimpan rusak, salinan mentahnya disimpan di
  `timeboxing-kids:data:corrupt-backup` sebelum data baru dibuat.
- Waktu kegiatan disimpan sebagai string waktu lokal tanpa zona waktu
  (`YYYY-MM-DDTHH:mm`) sehingga backup tidak bergeser saat berpindah zona waktu.
- Ekspor/impor JSON tersedia di Pengaturan → Penyimpanan data; mengganti seluruh
  data selalu meminta konfirmasi dan menyimpan cadangan sebelum impor
  (`timeboxing-kids:data:pre-import-backup`). Menghapus data situs di browser akan
  menghapus data aplikasi.
- Bila sinkron dipakai, metadata kode tersimpan di perangkat pada kunci
  `timeboxing-kids:supabase-sync` (kode, revisi, tombstone, bayangan sinkron
  terakhir, token topik realtime acak). Dokumen keluarga (profil, kegiatan, hari
  khusus, pengaturan bersama, tombstone) dikirim ke Supabase project
  `quran-poems` lewat HTTPS; server hanya menyimpan hash SHA-256 kode, bukan
  kodenya. Kanal realtime hanya membawa nomor revisi, bukan isi data. Tanpa kode
  sinkron, tidak ada data yang dikirim ke server.
- **Cache PWA** hanya berisi berkas app shell (HTML/CSS/JS/ikon/`cities.json`) di
  Cache Storage `tbk-shell-*`; data keluarga tetap di LocalStorage dan tidak
  disalin ke cache service worker. Menghapus data situs di browser juga
  menghapus cache offline tersebut.

## Struktur proyek

```
time-boxing-for-kids/
  index.html              # shell + meta PWA + link manifest
  manifest.webmanifest    # manifest PWA (start_url/scope relatif, ikon)
  sw.js                   # service worker: precache app shell + network-first
  README.md
  SPEC.md                 # spesifikasi lengkap + catatan implementasi
  css/
    themes.css            # variabel warna 4 tema
    main.css              # shell, navigasi, profil, dialog, pengaturan
    calendar.css          # timeline bersama dan blok kegiatan
    responsive.css        # penyesuaian ponsel/tablet/desktop
  js/
    app.js                # bootstrap + event delegation
    state.js              # store tunggal, simpan setelah mutasi
    storage.js            # LocalStorage, seed, sanitasi skema
    profiles.js           # chip profil + halaman profil
    calendar.js           # render tampilan hari
    layout-engine.js      # model blok & lane otomatis
    conflicts.js          # deteksi bentrok peserta
    navigation.js         # tanggal dan pemilihan tampilan
    periods.js            # preset rentang waktu & pengaturan jadwal shalat
    special-days.js       # hari penting: model rentang, kategori, kartu & dialog (0.9.0)
    prayer-times.js       # hitung jadwal shalat offline (kriteria Kemenag)
    city-data.js          # muat/cari daftar kabupaten+kota secara lazily
    themes.js             # registry tema
    ui.js                 # toast + dialog konfirmasi
    utils.js              # tanggal/waktu/warna (tanpa konversi zona waktu)
    pwa.js                # registrasi service worker + kartu "Pasang aplikasi"
    event-editor.js       # dialog ringan edit kegiatan (Fase 2)
    event-interactions.js # gesture create/move/resize (Fase 2)
    swipe-navigation.js   # swipe pindah hari/minggu + preview (Fase 4)
    week-drag.js          # pindah kegiatan antarhari di tampilan minggu
    zoom-gesture.js       # cubit/zoom + penempatan label shalat
    data-transfer.js      # ekspor/impor JSON, validasi, cadangan (Fase 6)
    supabase-sync.js      # Kode Sinkron: buat/gabung/gabung data/push, QR, share, scan
    sync-config.js        # URL project Supabase + publishable key (tanpa secret)
    sync-realtime.js      # Klien WebSocket Realtime: notifikasi revisi, heartbeat, sambung ulang
    vendor/
      qrcode-generator/   # qrcode-generator 2.0.4 (MIT) — pembuat QR lokal
      qr-scanner/         # qr-scanner 1.4.2 (MIT) — pemindai QR + worker
  data/
    cities.json           # 514 kab/kota + koordinat (≈35 KB, dimuat saat picker dibuka)
  lib/
    prayer-calculation/   # disiapkan untuk ekspansi Fase 5
  assets/
    favicon.svg
    icons/
      icon.svg, icon-maskable.svg            # sumber vektor ikon
      icon-192.png, icon-512.png             # ikon PWA "any"
      icon-maskable-192.png, icon-maskable-512.png  # ikon PWA "maskable" (full-bleed)
      apple-touch-icon.png                   # ikon 180×180 untuk iOS
```

## Laporan pengujian Fase 1

Diuji pada Chrome desktop (viewport 1585×773) dan emulasi Chrome mobile
390×844 dengan touch aktif, memakai otomasi browser. **Belum diuji pada
perangkat Android fisik** — itu bagian dari Fase 7 (dan gesture Fase 2).

| # | Pengujian | Hasil |
| --- | --- | --- |
| 1 | Seed pertama: 5 profil, 7 kegiatan, 1 kegiatan bersama | Lulus |
| 2 | Tambah profil ke-6 (dialog, pilih emoji/warna) | Lulus; tersimpan |
| 3 | Ubah nama/warna profil | Lulus; tersimpan |
| 4 | Hapus profil: dialog konfirmasi, batal, lalu konfirmasi | Lulus |
| 5 | Hapus profil yang punya kegiatan; kegiatan tetap tersimpan (peserta lain tetap, kegiatan tunggal jadi netral) | Lulus |
| 6 | Sembunyikan satu profil: kegiatannya hilang, data tetap; muncul notifikasi jumlah kegiatan tersembunyi | Lulus |
| 7 | Sembunyikan semua / tampilkan semua | Lulus; semua chip sinkron |
| 8 | Visibilitas profil bertahan setelah refresh | Lulus |
| 9 | Satu timeline bersama; kegiatan bersama hanya satu blok | Lulus |
| 10 | Ganti tema dan tema bertahan setelah refresh | Lulus |
| 11 | Navigasi tanggal ‹ ›, tombol Hari ini, label relatif | Lulus |
| 12 | Tanggal dan tampilan bertahan setelah refresh | Lulus |
| 13 | Scroll timeline tidak hilang saat berpindah halaman Profil/Pengaturan | Lulus |
| 14 | Data rusak di LocalStorage: dicadangkan, aplikasi pulih dengan data baru | Lulus |
| 15 | Data bertahan setelah refresh | Lulus |
| 16 | Tidak ada error console saat pemakaian normal | Lulus |
| 17 | Tidak ada overflow horizontal pada 390 px | Lulus (setelah perbaikan) |
| 18 | Tampilan Minggu terbuka dengan 7 kolom; tampilan Bulan terbuka dengan grid tanggal dan kembali ke Hari | Lulus |
| 19 | Dialog profil menolak nama kosong | Lulus |
| 20 | Kondisi 0 profil tidak membuat aplikasi error | Lulus |
| 21 | Deploy GitHub Pages dan aplikasi berjalan dari subpath repositori | Lulus (5 profil, 7 kegiatan, tanpa error console) |
| 22 | Mode Fokus di desktop 1440×900: header/toolbar/profil/legend tersembunyi, timeline mengisi tinggi layar, tanpa scroll halaman | Lulus |
| 23 | Mode Fokus di 390×844: bar fokus muat tanpa overflow horizontal, tanggal ‹ › dan "Hari ini" berfungsi | Lulus |
| 24 | Keluar mode fokus lewat tombol dan `Esc`; layout serta posisi scroll timeline kembali normal | Lulus |
| 25 | Reload saat mode fokus aktif: aplikasi kembali ke tampilan normal (mode tidak disimpan) | Lulus |

## Laporan pengujian Fase 2

| # | Pengujian | Hasil |
| --- | --- | --- |
| 26 | Ketuk area kosong di timeline membuat blok 30 menit dengan snapping 5 menit | Lulus |
| 27 | Seret tengah blok memindah kegiatan (durasi tetap, snapping 5 menit, minimum 10 menit) | Lulus |
| 28 | Seret pegangan atas mengubah jam mulai (durasi minimum 10 menit) | Lulus |
| 29 | Seret pegangan bawah mengubah jam selesai (durasi minimum 10 menit) | Lulus |
| 30 | Ketuk blok / tombol pensil membuka dialog edit (nama, peserta, catatan) | Lulus |
| 31 | Simpan di dialog edit memperbarui data & menutup dialog; toast "Kegiatan disimpan" | Lulus |
| 32 | Hapus di dialog edit: konfirmasi → kegiatan hilang dari timeline & storage | Lulus |
| 33 | Validasi nama kosong di dialog edit menolak simpan & menampilkan error | Lulus |
| 34 | Pointer Events: mouse, touch (emulasi), stylus jalan di desktop & mobile | Lulus |
| 35 | Saat drag/resize: visual feedback (shadow, z-index, handle), tidak memicu edit | Lulus |
| 36 | Scroll halaman tidak terganggu di luar area timeline saat gesture aktif | Lulus |
| 37 | Kegiatan bersama tetap satu blok; edit peserta di dialog menyinkronkan warna | Lulus |
| 38 | Refresh halaman: semua perubahan Fase 2 (buat/geser/resize/edit/hapus) bertahan | Lulus |
| 39 | Tidak ada error console saat interaksi Fase 2 | Lulus |
| 40 | Tidak ada overflow horizontal pada 390 px dengan Fase 2 aktif | Lulus |

### Perbaikan tata letak (footer & tinggi dinamis)

| # | Pengujian | Hasil |
| --- | --- | --- |
| 41 | Halaman tidak bisa di-scroll; hanya kartu timeline yang scroll (body `overflow: hidden`) | Lulus |
| 42 | Footer selalu terlihat penuh di 390×844, 844×390 (landscape), dan 1440×900 | Lulus |
| 43 | Timeline mengisi sisa tinggi layar (tidak ada `max-height` piksel); jam 23:00 tetap tercapai | Lulus |
| 44 | Emulasi zoom 1,5× (viewport 260×563): footer terlihat, timeline 235 px, tanpa scroll halaman | Lulus |
| 45 | Emulasi zoom 2× (viewport 195×422): footer terlihat, area utama scroll, kartu timeline minimal 190 px | Lulus |
| 46 | Klik mouse pada blok kegiatan membuka dialog edit; drag tetap tidak membuka dialog | Lulus |
| 47 | Label jam duduk tepat di garis jamnya dan ikut tergulir (tidak bertumpuk lagi) | Lulus |
| 48 | Blok kegiatan, garis jam, dan label jam memakai geometri 24 jam yang sama (selisih ≤1 px) | Lulus |
| 49 | Kanvas tidak punya padding bawah; 23:00 tetap terjangkau dan tidak ada ruang kosong di bawah kanvas | Lulus |
| 50 | Ketuk area kosong memakai tinggi kanvas yang tepat (24 jam) sehingga waktu yang dibuat sesuai posisi ketukan | Lulus |

### Perbaikan gestur & keterbacaan

| # | Pengujian | Hasil |
| --- | --- | --- |
| 51 | Swipe vertikal di atas blok kegiatan menggulir timeline (tidak memindah blok) | Perlu uji HP |
| 52 | Tahan ±0,4 detik tanpa bergeser lalu geser: blok ikut jari, snapping 5 menit tetap | Lulus (emulasi) |
| 53 | Geser sedikit sebelum tahan berakhir (≤10 px) tetap dianggap swipe, bukan drag | Lulus (emulasi) |
| 54 | Saat drag aktif halaman tidak ikut tergulir (touchmove non-pasif ditahan) | Perlu uji HP |
| 55 | Durasi tampil di dalam blok compact (`30 mnt`) dan blok tinggi (`1 j 30 mnt`) | Lulus |
| 56 | Selama drag, label waktu dan durasi ikut diperbarui | Lulus (emulasi) |

### Fase 3: lane otomatis & bentrok

| # | Pengujian | Hasil |
| --- | --- | --- |
| 57 | Dua kegiatan bertumpuk tampil berdampingan (2 lane), tidak saling menimpa | Lulus |
| 58 | Tiga–lima kegiatan bertumpuk memakai lane seminimal mungkin; blok 5 lane tetap ≥44 px dan bisa diketuk | Lulus |
| 59 | Lane bukan kolom profil: kegiatan bersama tetap satu blok dan hanya muncul sekali | Lulus |
| 60 | Bentrok hanya muncul bila peserta beririsan; kegiatan bersamaan dengan peserta berbeda tidak ditandai | Lulus |
| 61 | Blok bentrok bergaris putus-putus + ⚠, dan `aria-label`/tooltip menyebut lawan bentrok serta pesertanya | Lulus |
| 62 | Ringkasan "N jadwal bentrok" muncul/hilang sesuai data dan menyebut peserta | Lulus |
| 63 | Sembunyikan profil: kegiatan hilang, lane dan bentrok dihitung ulang | Lulus |
| 64 | Tambah/geser/resize/hapus kegiatan: lane dan bentrok dihitung ulang setelah render | Lulus |
| 65 | Lebar 360–390 px: 2 lane tetap terbaca (judul + jam), tanpa overflow horizontal | Lulus |
| 66 | Toolbar satu baris di 390/360 px: tanggal, ikon hari ini, dan pemilih tampilan tidak terpotong | Lulus |
| 67 | Menu `⋯`: Hari ini, tampilkan/sembunyikan semua, mode fokus; menutup setelah aksi dan saat diketuk di luar | Lulus |
| 68 | Ringkasan bentrok satu baris; ketuk membuka rincian semua pasangan, ketuk lagi menutup | Lulus |
| 69 | 195×422 dan 260×563: footer terlihat penuh, tanggal tetap terbaca, tanpa overflow horizontal | Lulus |
| 70 | Desktop 1440×900: segmented Hari/Minggu/Bulan tampil, toolbar dan bar profil tetap satu baris | Lulus |
| 71 | Ikon kalender di toolbar menampilkan tanggal hari ini (1–31) dan tetap sama saat membuka tanggal lain | Lulus |
| 72 | Ketuk ikon kalender kembali ke hari ini; `aria-label` menyebut tanggal lengkap | Lulus |
| 73 | Angka di ikon diperbarui otomatis saat lewat tengah malam tanpa reload | Lulus (logika 30 detik) |
| 74 | Minggu: 7 kolom, gutter 00:00–23:00 dengan jarak label sama, garis jam dan blok segaris | Lulus |
| 75 | Tahan blok di minggu lalu geser kanan: pindah ke hari berikutnya, jam dan durasi tetap, muncul notifikasi | Lulus |
| 76 | Geser kiri: pindah ke hari sebelumnya; geser ke hari yang sama tidak mengubah data | Lulus |
| 77 | Geser cepat sebelum tahan selesai: blok tidak berpindah dan tidak ada sisa status gestur | Lulus |
| 78 | Ketuk blok minggu membuka editor; ketuk judul hari membuka tampilan hari | Lulus |
| 79 | Blok harian mentok ke tepi kanan timeline (termasuk area scroll); ketuk blok/area kosong tetap berfungsi | Lulus |
| 80 | Hari & minggu: label 00:00 dan 24:00 tepat di garisnya; 24 terpotong setengah tanpa menambah area gulir | Lulus |
| 81 | Judul kegiatan selalu tampil dan berada di urutan teratas, juga pada blok 60 menit di layar 390 px | Lulus |
| 82 | Pemilih Hari/Minggu/Bulan di HP memakai menu HTML aplikasi, bukan dialog sistem Android; pilihan, klik di luar, Esc, dan panah keyboard berfungsi | Lulus |
| 83 | Minggu: kegiatan bersamaan dalam satu kolom dibagi ke lane terpisah, tidak saling menimpa; ketuk & geser tetap berfungsi | Lulus |
| 84 | Cubit di Hari/Minggu mengubah skala jam 80–400%; titik di bawah jari tetap di tempat yang sama, label jam tetap segaris | Lulus |
| 85 | Pinch membatalkan geser/resize yang sedang berjalan, tidak membuka editor, dan tombol Zoom 100% mengembalikan skala | Lulus |
| 86 | Detail blok berdasar tinggi nyata: jam → 2 baris judul → peserta/catatan → 3 baris judul; blok minggu menampilkan jam saat cukup tinggi | Lulus |
| 87 | Zoom maksimum 400%; geser/resize snapping 5 menit pada data lama maupun baru; durasi minimum tetap 10 menit | Lulus |
| 88 | Judul blok sempit mengecil otomatis & tidak tebal, tetap terbaca di Hari/minggu tanpa overflow | Lulus |
| 89 | Zoom 80%: blok 10 menit memakai seluruh slot tanpa padding, blok berurutan tidak saling menimpa | Lulus |
| 90 | Blok mikro memakai label callout berukuran normal di kanan kanvas + garis penunjuk; label bertumpuk rapi dan ketuk label membuka editor | Lulus |
| 91 | Blok aslinya dipersempit, judul redup tetap ada; callout transparan dengan dot di dalam kedua kotak | Lulus |
| 92 | Jarak kotak callout mengikuti jarak asli timebox: 0 saat blok nempel, ≈5,7 px untuk jeda 5 menit; kurva tidak saling menyentuh | Lulus |
| 93 | Warna background & border callout sama dengan blok aslinya, tetap transparan | Lulus |
| 94 | Bulan: grid 6×7, 42 tanggal, jumlah kegiatan & titik warna profil, penanda hari ini/terpilih | Lulus |
| 95 | Bulan: ‹/› pindah per bulan, "Hari ini" kembali ke bulan berjalan, ketuk tanggal membuka Hari | Lulus |
| 96 | Bulan di 390/360 px: sel ≥44 px, footer terlihat, tanpa overflow horizontal | Lulus |
| 97 | Swipe kiri/kanan di area kosong: timeline mengikuti jari, lalu pindah ±1 hari/minggu atau kembali jika kurang jauh | Lulus |
| 98 | Swipe horizontal juga bekerja di atas blok; tahan lama tetap menggeser kegiatan, ketuk blok tetap membuka editor | Lulus |
| 99 | Swipe horizontal aktif di seluruh area blok termasuk pegangan resize; blok 30 menit bisa diswipe, tahan-lama tetap resize/move | Lulus |
| 100 | Swipe kiri/kanan juga bekerja di atas floating callout; ketuk callout tetap membuka editor | Lulus |
| 101 | Floating callout punya fallback gesture sentuh langsung; jika pointer & touch keduanya terpicu, tanggal hanya bergeser sekali | Lulus |
| 102 | Saat swipe, sebagian isi hari/minggu berikutnya ikut masuk sebagai panel preview dengan gutter jam sejajar, lalu diganti setelah pindah | Lulus |
| 103 | Posisi vertikal saat swipe dibaca dan dipakai sebagai posisi awal halaman berikutnya (Hari & Minggu) | Lulus |
| 104 | Pesan "Belum ada kegiatan" tampil melayang di atas kanvas dengan latar kaca blur, tidak memakan tinggi timeline, dan bisa ditutup | Lulus |
| 105 | Menutup pemberitahuan menyembunyikannya untuk tanggal itu (muncul lagi di tanggal lain), dan ketukan di area kosong tetap membuat kegiatan | Lulus |
| 106 | Pengaturan → Jadwal shalat: pilih kota dari daftar dalam aplikasi (bukan dialog sistem Android), lokasi & jadwal tersimpan | Lulus |
| 107 | Jadwal Bandar Lampung 23 Nov 2026: Subuh 04:13 · Dzuhur 11:48 · Ashar 15:12 · Maghrib 17:59 · Isya 19:14 (selisih ≤1 menit dari jadwal acuan) | Lulus |
| 108 | Garis putus-putus 2 px agak transparan melayang di atas blok; balon nama+jam shalat berada tepat di tengah garis dan transparan, sehingga tulisan blok tertutup hanya sedikit | Lulus |
| 109 | Tombol "Garis shalat tampil/disembunyikan" menyembunyikan atau menampilkan kembali garis & legenda; perubahan mengikuti tanggal | Lulus |
| 110 | Balon shalat bergeser dinamis menjauh dari teks kegiatan (diukur dari teks aslinya, bukan lebar blok), memilih ruang kosong terdekat di kanan/kiri; jika terpaksa, tumpang tindih seminimal mungkin | Lulus |
| 111 | Tampilan 500 px: garis & label shalat terbaca, blok tidak tertutup judulnya, tanpa overflow horizontal | Lulus |
| 112 | Daftar 514 kabupaten/kota dimuat dari `data/cities.json` hanya saat picker dibuka (≈35 KB, tidak masuk bundle awal) | Lulus |
| 113 | Kolom cari filter nama kab/kota + provinsi, hasil dibatasi 30; tanpa query tampil 15 kota populer + 24 pertama | Lulus |
| 114 | Pilih kota dari hasil cari menyimpan id, nama, koordinat, dan zona waktu; jadwal diperbarui sesuai kota | Lulus |
| 115 | Tombol "Gunakan lokasi saya" memakai GPS, mencari kota terdekat untuk zona waktu, dan fallback ke toast bila izin ditolak | Lulus |
| 116 | Minggu: garis shalat melintang ke tujuh kolom, sejajar dengan garis jam, balon nama shalat dinamis menghindari teks blok | Lulus |
| 117 | Minggu/500 px: garis & balon terbaca, tanpa overflow horizontal; toggle sembunyikan garis juga berlaku di Minggu | Lulus |

## Laporan pengujian Fase 6 & sinkron Kode Sinkron

Diuji otomatis pada Chrome headless (viewport 500×900 @2, emulasi mobile) dengan
server statis lokal dan dua profil browser terpisah (perangkat A & B); backend
diuji pada project Supabase hosted. Berkas uji tidak di-commit.

| # | Pengujian | Hasil |
| --- | --- | --- |
| 118 | Ekspor JSON berisi profil, kegiatan, hari khusus, pengaturan; impor valid menampilkan ringkasan dan pilihan Gabungkan / Ganti | Lulus |
| 119 | Gabung impor berdasarkan `id` (data lebih baru menang), idempoten, pengaturan perangkat tidak berubah | Lulus |
| 120 | Validasi impor: JSON rusak, skema asing, berkas >2 MB ditolak; baris invalid dilaporkan dan dilewati | Lulus |
| 121 | Ganti semua data lewat konfirmasi + cadangan otomatis; tombol Pulihkan cadangan mengembalikan data sebelumnya | Lulus |
| 122 | Kartu sinkron bebas overflow horizontal di lebar 500 px; tombol & input ≥44 px | Lulus |
| 123 | RPC: create → pull → push; kode salah `found:false`; push revisi basi → `conflict` + dokumen terbaru; akses langsung tabel/RPC helper ditolak (401) | Lulus |
| 124 | Buat kode dari UI: format `XXXXX-XXXXX`, data awal terunggah, dialog QR tampil, SVG QR didekode ulang = link undangan, link WhatsApp memuat link | Lulus |
| 125 | Buka `?join=KODE` di perangkat B berisi data: `join` dihapus dari address bar, dialog membandingkan jumlah data; Batal tidak mengubah apa pun; Gabungkan menyatukan data dan mendorong ke server | Lulus |
| 126 | Normalisasi kode (huruf kecil, spasi, tanpa tanda hubung, O→0, I/L→1); kode tidak ditemukan berpesan jelas; perangkat yang sudah tersambung menolak pindah kode diam-diam | Lulus |
| 127 | Edit dari B terbawa ke A; A offline lalu konflik saat online → editan lebih baru menang dan B menyusul; hapus kegiatan menjadi tombstone dan hilang di perangkat lain | Lulus |
| 128 | Sinkron tidak mengubah tampilan aktif perangkat; Putuskan menyimpan data lokal dan menghapus metadata kode | Lulus |
| 129 | Gabung ulang manual lalu pilih Ganti dengan data kode: data lokal-only tidak terunggah ke server, data perangkat kembali mengikuti kode | Lulus |
| 130 | Scan QR (kamera palsu Chrome berupa berkas video QR): QR tidak valid menampilkan pesan dan pemindai tetap terbuka; tombol Ketik kode manual menutup dialog, menghentikan stream, dan memfokuskan input; QR valid menutup pemindai, mengisi kode, membuka dialog gabung, lalu Gabungkan mendorong data | Lulus |
| 131 | Izin kamera ditolak (disimulasikan): pesan izin ditampilkan, pemindai tetap menyediakan input manual | Lulus |
| 132 | Salin link & fallback Bagikan link (klik nyata + Clipboard API); `navigator.share` menerima title/text/link yang benar | Lulus |
| 133 | Batas laju: 10 kode salah diblokir di percobaan ke-11 (termasuk kode benar); 10 pembuatan kode diblokir di percobaan ke-11; pesan tampil di UI; pembersihan bucket memulihkan akses | Lulus |
| 134 | Live produksi (`https://benbask.github.io/time-boxing-for-kids/?v=35066f1`, HTTPS): `Buat kode sinkron` menyimpan ruang di Supabase, QR SVG didekode ulang = link undangan produksi, link WhatsApp & `navigator.share` membawa link yang sama, dialog berbagi tanpa overflow di 500 px | Lulus |
| 135 | Live produksi: `Salin link` menulis link undangan ke clipboard sistem; tanpa `navigator.share`, `Bagikan link` menyalin pesan undangan + link | Lulus |
| 136 | Live produksi: Scan QR dari kamera (video QR berisi link produksi) → dialog gabung membandingkan 6 vs 5 profil → `Gabungkan` menaikkan revisi cloud (2), profil perangkat B masuk cloud, perangkat A menariknya; stream kamera berhenti; pustaka & worker QR dimuat dari produksi dengan `?v=` | Lulus |
| 137 | Live produksi: buka `?join=KODE` di perangkat baru → parameter `join` dihapus dari address bar (parameter lain tetap), dialog tidak otomatis menggabungkan, `Gabungkan` menyambungkan perangkat dan merevisi cloud (3) | Lulus |

**Belum diuji:** kamera & share sheet pada perangkat Android fisik (di emulasi
Chrome headless kamera memakai video QR palsu dan share sheet distub).

**Batasan yang belum diverifikasi:**

- Konfirmasi long-press di perangkat Android asli masih perlu dicoba pengguna;
  emulasi browser tidak bisa mereproduksi tahan-jari sungguhan.
- Pada 5 lane di ponsel (lebar ±47 px) judul terpotong menjadi beberapa huruf;
  detail lengkap tetap tersedia lewat ketuk (dialog) dan `aria-label`.
- Lane otomatis/konflik (Fase 3) sudah ada; kegiatan yang bertumpuk tidak lagi
  saling menimpa, tetapi lane tidak bisa digeser horizontal.
- Waktu salat dihitung offline dengan kriteria Kemenag (Subuh −20°, Isya −18°,
  bayangan Ashar 1, ihtiyati 2 menit) untuk lokasi yang dipilih di Pengaturan.
  Pilihannya mencakup **514 kabupaten/kota** (pencarian nama + provinsi) atau GPS.
  Garis penanda tampil di tampilan Hari dan Minggu (Bulan tidak). Di Minggu, garis
  dihitung untuk tanggal terpilih dan balon hanya memuat nama shalat; jam lengkap
  ada di tooltip. Akurasi sudah dibandingkan
  dengan jadwal acuan Bandar Lampung untuk 1, 23, dan 30 November 2026 (selisih
  maksimal 1 menit). Koordinat adalah pusat kabupaten/kota, jadi untuk kabupaten
  luas jadwal bisa selisih beberapa menit dari jadwal Kemenag setempat.
- Sumber koordinat: [emsifa/api-wilayah-indonesia](https://github.com/emsifa/api-wilayah-indonesia)
  (MIT, turunan data Kepmendagri/BIG), disimpan statis di `data/cities.json`.
- Pengujian pada Android Chrome fisik, tablet, dan stylus belum dilakukan.

## Laporan pengujian PWA (pasang aplikasi & offline)

Diuji otomatis pada Chrome headless (viewport 500×900 @2, emulasi mobile) dengan
server statis lokal `127.0.0.1:4201` (dan salinan repo terpisah di port lain
untuk skenario pembaruan). Offline diuji dengan **mematikan server statis**,
bukan sekadar throttle jaringan.

| # | Pengujian | Hasil |
| --- | --- | --- |
| 138 | Manifest via CDP: termuat tanpa error, `start_url`/`scope` `./`, `display: standalone`, 4 ikon PNG (192/512 `any` + `maskable`); `Page.getInstallabilityErrors` kosong; ikon `apple-touch-icon` 180×180 & seluruh ikon 200 | Lulus |
| 139 | Service worker aktif di scope root dan mengontrol halaman; cache `tbk-shell-v0.7.0-1` berisi 39 entri app shell same-origin (index, manifest, CSS, modul JS, vendor QR, `cities.json`, ikon); tidak ada URL Supabase/API di cache | Lulus |
| 140 | Semua request JS/CSS/JSON halaman memakai `?v=` dari URL halaman (import map 26 modul, termasuk `pwa.js`, `city-data.js`, `prayer-times.js`, `swipe-navigation.js`, dan vendor); link manifest & apple-touch benar | Lulus |
| 141 | `beforeinstallprompt` alami muncul (installability lolos); kartu Pengaturan menampilkan tombol "Pasang aplikasi" 44 px; klik nyata memanggil `prompt()`, pilihan accepted → tombol hilang, status terpasang, toast "Aplikasi dipasang…" | Lulus |
| 142 | Offline nyata (server dimatikan): navigasi ke `start_url` `./` tetap memuat aplikasi dari cache SW; 5 profil/7 kegiatan LocalStorage utuh; pindah ke kalender offline merender 7 blok; footer terlihat; tanpa overflow 500 px | Lulus |
| 143 | Offline: navigasi ke `./?v=testpwa` tetap dilayani app shell; request same-origin yang tidak tersimpan mendapat 504 dari SW; fetch lintas-origin gagal sebagai error jaringan biasa (tidak dilayani cache SW) | Lulus |
| 144 | Server dinyalakan lagi → reload online memuat halaman segar, data utuh, cache `tbk-shell-v0.7.0-1`, tanpa exception console | Lulus |
| 145 | Pembaruan (salinan repo, `CACHE_VERSION` → `v0.7.0-2` + penanda di index): `registration.update()` memicu status "Versi baru tersedia", tombol "Muat ulang" 44 px (tombol pasang disembunyikan), toast; cache baru terpasang | Lulus |
| 146 | Klik "Muat ulang": halaman memuat index v2 (penanda ada), cache lama dihapus (hanya `v0.7.0-2`), status pembaruan hilang | Lulus |
| 147 | Mode `standalone` (stub `matchMedia`): kartu melaporkan sudah terpasang, tanpa tombol pasang; UA iPhone tanpa `beforeinstallprompt` menampilkan petunjuk "Tambahkan ke Layar Utama"; tanpa overflow 500 px | Lulus |
| 148 | Live produksi: manifest HTTP 200 `application/manifest+json`, CDP tanpa error, `Page.getInstallabilityErrors` kosong; `start_url`/`scope`/`id` resolve ke `https://benbask.github.io/time-boxing-for-kids/`; 4 ikon PNG 192/512 (`any` + `maskable`) 200 `image/png` dengan dimensi sesuai; `apple-touch-icon` 180×180 | Lulus |
| 149 | Live produksi (`?v=0210da1`, HTTPS): service worker aktif & mengontrol halaman di scope `/time-boxing-for-kids/`; cache `tbk-shell-v0.7.0-1` berisi 39 entri semuanya di subpath dan tanpa URL Supabase; import map 26 modul (termasuk `pwa.js`, `city-data.js`, vendor QR) ber-`?v=`, semua request JS/CSS/data halaman ber-`?v=`; kartu PWA "offline ready", tombol Pasang 44 px muncul alami, klik sintetis accepted → status terpasang + toast; tanpa overflow 500 px; reload kedua tetap dikontrol SW dengan data 5 profil/7 kegiatan | Lulus |

**Belum diuji:** pemasangan PWA nyata (iklan install Android Chrome, ikon di
layar utama, mode standalone) pada perangkat Android/iOS fisik — verifikasi saat
ini memakai Chrome headless dan emulasi.

## Laporan pengujian sinkron real-time

Diuji pada Chrome headless (viewport 500×900 @2, emulasi mobile) dengan dua
profil browser terpisah (perangkat A & B), server statis lokal, dan Supabase
hosted project `quran-poems` (migrasi `0007_tbk_sync_realtime.sql`). Ruang uji
sudah dihapus lagi dari database.

| # | Pengujian | Hasil |
| --- | --- | --- |
| 150 | Migrasi `0007`: `tbk_sync_create`/`tbk_sync_pull` mengembalikan token topik 32 hex; trigger menyiarkan event `broadcast`→`change` berisi nomor revisi saja setiap `revision` bertambah; probe WebSocket menerima broadcast setelah push | Lulus |
| 151 | Dua perangkat: A membuat kode → WebSocket tersambung, status "Tersinkron real-time"; B bergabung (Gabungkan) → topik sama & tersambung; A menambah kegiatan → tampilan kalender B berubah otomatis ±1,3 detik tanpa membuka Pengaturan/fokus/polling; B mengubah judul → A menerima ±1,3 detik; revisi keduanya konvergen; tanpa exception console | Lulus |
| 152 | B diemulasikan offline → status realtime `offline`; kembali online → tersambung ulang otomatis; perubahan berikutnya dari A tiba ±1,0 detik | Lulus |
| 153 | Metadata lama tanpa `realtimeTopic`: reload memicu pull awal, mengambil topik dari server, dan tersambung real-time ±1,9 detik; push dari luar (RPC) tercermin di halaman ±0,4 detik lewat broadcast | Lulus |
| 154 | Cache PWA `tbk-shell-v0.8.0-1` berisi 40 entri (termasuk `js/sync-realtime.js`), semuanya same-origin dan tanpa URL Supabase/Realtime; halaman tetap dimuat dari cache SW saat server statis dimatikan dengan data utuh; tanpa overflow horizontal di 500 px | Lulus |
| 155 | Live produksi (`?v=c025796`, HTTPS, dua profil Chrome headless): SW mengontrol di scope `/time-boxing-for-kids/` dengan cache `tbk-shell-v0.8.0-1` 40 entri (termasuk `sync-realtime.js`), import map 27 modul, semua request ber-`?v=c025796`; A membuat kode & B bergabung → keduanya "Tersinkron real-time"; A menambah kegiatan → kalender B berubah otomatis ±0,8 detik; B mengubah judul → A menerima ±1,0 detik; revisi konvergen, footer terlihat, tanpa overflow, tanpa exception | Lulus |

**Belum diuji:** sinkron real-time pada dua perangkat Android/iOS fisik
(termasuk saat layar mati/background); verifikasi saat ini memakai dua profil
Chrome headless dan emulasi offline/online.

### Perbaikan indikator waktu sekarang

| # | Pengujian | Hasil |
| --- | --- | --- |
| 156 | Garis waktu sekarang tampil di `.event-layer`; jam palsu 15:42:30 menggeser `top` ke 65,4514% dan label ke 15:42 pada elemen yang sama tanpa duplikat; penanda Minggu pukul 16:05 bergeser ke 67,0139%; garis hilang di tanggal lain dan kembali saat hari ini dipilih; tick otomatis 10 detik menggeser posisi garis (33,4942% → 33,5035%) tanpa reload; label mengikuti jam lokal; tanpa overflow 500 px dan tanpa exception | Lulus |
| 157 | Live produksi (`?v=763ed4a`, HTTPS): cache SW `tbk-shell-v0.8.1-1` 40 entri same-origin tanpa URL Supabase, import map 27 modul ber-`?v=`; garis waktu sekarang tampil, lompatan jam palsu ke 18:30:15 menggeser ke 77,1007% dengan label 18:30, dan tick otomatis 10 detik menggeser posisi ke 33,6655% dengan label 08:04; tanpa overflow 500 px dan tanpa exception | Lulus |
| 158 | Lokal: label garis waktu sekarang berformat `HH:mm:ss` dan cocok dengan jam lokal; legenda tidak lagi memuat "Waktu sekarang" maupun titik merahnya; jam palsu 15:42:30.250 menggeser `top` ke 65,4517% dengan label 15:42:30 pada elemen yang sama tanpa duplikat; penanda Minggu pukul 16:05 bergeser ke 67,0139%; garis hilang di tanggal lain dan kembali saat hari ini dipilih; tick otomatis 1 detik menggeser posisi (33,9198% → 33,9213%) dan memajukan label (08:08:26 → 08:08:28) tanpa reload; tanpa overflow 500 px dan tanpa exception | Lulus |
| 159 | Live produksi (`?v=6576ca4`, HTTPS): cache SW `tbk-shell-v0.8.2-1` 40 entri same-origin tanpa URL Supabase, import map 27 modul ber-`?v=`, halaman versi 0.8.2; label `HH:mm:ss` (08:12:01) cocok dengan jam lokal, legenda tanpa "Waktu sekarang" dan tanpa titik merah; lompatan jam palsu ke 18:30:15.250 menggeser ke 77,101% dengan label 18:30:15 lalu kembali ke jam nyata; tick otomatis 1 detik memajukan label (08:12:02 → 08:12:04) dan menggeser posisi (34,169% → 34,1713%); tanpa overflow 500 px dan tanpa exception | Lulus |
| 160 | Lokal: legenda Hari tidak lagi memuat "Waktu shalat", "Kegiatan bersama", maupun "Waktu sekarang" dan penanda legendanya hilang dari DOM; garis shalat (5) dan labelnya tetap tampil; blok kegiatan bersama tetap menampilkan beberapa peserta; penghitung "7 kegiatan" tetap terlihat di ponsel dengan tinggi legenda 25 px; saat dua kegiatan bentrok ditambahkan, peringatan "⚠ Bentrok" + "9 kegiatan" tetap tampil tanpa teks terlarang; Minggu tetap menampilkan 5 garis shalat tanpa teks "Garis putus-putus = waktu shalat"; tanpa overflow 500 px dan tanpa exception | Lulus |
| 161 | Live produksi (`?v=b72487d`, HTTPS): cache SW `tbk-shell-v0.8.3-1` 40 entri same-origin tanpa URL Supabase, import map 27 modul ber-`?v=`, halaman versi 0.8.3; legenda Hari hanya "7 kegiatan" (25 px) tanpa keterangan waktu shalat/kegiatan bersama/waktu sekarang; 5 garis shalat tetap tampil dan blok bersama tetap menampilkan beberapa peserta; Minggu tetap menampilkan 5 garis shalat tanpa teks penjelas; tanpa overflow 500 px dan tanpa exception | Lulus |
| 162 | Lokal (salinan repo, Chrome headless): pemasangan pertama tidak memuat ulang halaman dan cache `tbk-shell-v0.8.4-1` siap; saat `CACHE_VERSION` naik ke `v0.8.4-2` + penanda index, `registration.update()` memicu muat ulang otomatis tepat sekali (tanpa klik "Muat ulang"), cache lama terhapus, kartu kembali normal, tanpa loop; saat `app-version` di server berbeda (`0.8.4-b`) tanpa perubahan SW, halaman langsung pindah ke `?v=0.8.4-b` tepat sekali; klien lama yang `pwa.js`-nya tidak punya logika reload tetap dimuat ulang oleh `client.navigate()` milik SW baru; tanpa overflow 500 px dan tanpa exception | Lulus |
| 163 | Live produksi (`?v=243ad0c`, HTTPS): cache SW `tbk-shell-v0.8.4-1` 40 entri same-origin tanpa URL Supabase, import map 27 modul ber-`?v=243ad0c`, halaman versi 0.8.4 dan `app-version` 0.8.4; kartu PWA siap tanpa tombol "Muat ulang" dan tanpa reload saat pembukaan pertama maupun pemeriksaan versi otomatis; footer terlihat; tanpa overflow 500 px dan tanpa exception | Lulus |
| 164 | Lokal (unit `t28` + Chrome headless `t29` dengan backend RPC palsu): seed utuh (5 profil, 7 kegiatan, termasuk data lama tanpa `updatedAt`) dikenali dan dibuang; profil/kegiatan yang diubah atau pernah disentuh tetap data nyata. Perangkat baru berisi seed utuh + link `?join=` maupun Gabung manual langsung mengambil data remote tanpa dialog, tidak mengirim apa pun, dokumen remote tetap identik (profil Papa/Mama/Kakak/Adik/Bayi, kegiatan keluarga, tombstone, tema nature). Perangkat berisi seed + 1 kegiatan nyata melihat dialog dengan ringkasan "0 profil dan 1 kegiatan" + keterangan contoh tidak dihitung; Gabungkan hanya menambah kegiatan nyata, tidak mengembalikan contoh yang dihapus dan tidak menimpa profil/kegiatan remote. Pembuat kode dari perangkat baru tetap mengunggah 5 profil + 7 kegiatan awal; tanpa overflow 500 px dan tanpa exception | Lulus |
| 165 | Live produksi (`?v=09f1b9b`, HTTPS): ruang sinkron nyata di Supabase diisi dokumen keluarga (profil diubah, sebagian kegiatan contoh dihapus dengan tombstone, tema nature) pada revisi 1; perangkat baru dengan seed utuh membuka `?join=KODE` lalu otomatis mengambil data remote tanpa dialog dan tanpa push (revisi tetap 1, dokumen identik, tidak ada judul contoh); `join` hilang dari address bar; cache SW `tbk-shell-v0.8.5-1` 40 entri same-origin tanpa URL Supabase, import map 27 modul ber-`?v=09f1b9b`, halaman versi 0.8.5; tanpa overflow 500 px, footer terlihat, tanpa exception; ruang uji dihapus kembali (tersisa 2 ruang lama yang tidak disentuh) | Lulus |
| 166 | Lokal (Chrome headless, viewport 500 px, hari ini): membuka editor lewat tombol pensil maupun ketuk blok membuat `document.activeElement` = `dialog#eventDialog` (bukan input/textarea); tidak ada `focusin` pada input selama editor dibuka sehingga permintaan keyboard layar tidak terjadi; mengetuk kolom nama tetap memfokuskannya, judul baru tersimpan setelah diubah; Simpan dengan nama kosong tetap memfokuskan kolom nama dan menampilkan pesan; tanpa overflow horizontal dan tanpa exception | Lulus |
| 167 | Live produksi (`?v=7cf2cce`, HTTPS): cache SW `tbk-shell-v0.8.6-1` 40 entri same-origin tanpa URL Supabase, import map 27 modul ber-`?v=7cf2cce`, halaman versi 0.8.6; membuka editor lewat tombol pensil maupun ketuk blok memfokuskan dialog (bukan input), tanpa `focusin` pada input; mengetuk kolom nama memfokuskannya dan menyimpan judul baru; nama kosong memfokuskan kolom nama dengan pesan; URL tetap `?v=7cf2cce`, footer terlihat, tanpa overflow 500 px, tanpa exception | Lulus |
| 168 | Lokal (Chrome headless, viewport 500 px, `t33`): meta viewport memuat `interactive-widget=resizes-content`; dialog editor awalnya di tengah layar penuh; saat viewport menyusut ke tinggi 520 px (keyboard `resizes-content`) sambil kolom nama fokus, dialog tetap di dalam area terlihat (atas 16 px, bawah 503 px, pusat 260 px), variabel CSS `--event-dialog-height`/`--event-dialog-center` mengikuti 520 px/260 px, kolom nama dan catatan terlihat, tombol Simpan terjangkau tanpa keluar dari dialog; emulasi keyboard overlay (`visualViewport.height` 520 px lalu 460 px dengan `offsetTop` 40 px saat lebar layout tetap 900 px) memusatkan dialog di pita terlihat (260 px lalu 270 px, atas 56 px, bawah 484 px); perubahan tinggi+offset tanpa event `resize` tetap tersinkron lewat `focusin`/timer 350 ms, catatan yang difokuskan digulir ke dalam dialog; pelacakan berhenti saat dialog ditutup dan bekerja lagi saat dibuka ulang; tanpa overflow 500 px dan tanpa exception | Lulus |
| 169 | Live produksi (`?v=9052662`, HTTPS): cache SW `tbk-shell-v0.8.7-1` 40 entri same-origin tanpa URL Supabase, import map 27 modul ber-`?v=9052662`, halaman versi 0.8.7, meta viewport ber-`interactive-widget=resizes-content`; membuka editor memusatkan dialog (pusat 450 px); mengetuk kolom nama lalu viewport menyusut ke 500 px membuat dialog berada di 16–484 px (pusat 250 px), kolom nama/notes dan tombol Simpan terlihat di dalam dialog; emulasi overlay (`visualViewport` 500 px, lalu 460 px dengan `offsetTop` 40 px) menempatkan dialog di pita 56–484 px (pusat 270 px) tanpa keluar layar dan catatan tetap terlihat; URL tetap `?v=9052662`, cache tetap `tbk-shell-v0.8.7-1`, footer terlihat, tanpa overflow 500 px, tanpa exception | Lulus |
| 170 | Lokal (Chrome headless, sentuhan CDP, viewport 500 px, `t35`): strip durasi selalu tampak tanpa hover/gestur (34×4 px, opacity 0,35) di tepi atas dan bawah blok 90 menit maupun blok padat 30 menit, area sentuh 48×12 px di tengah (bukan selebar blok); sentuhan <380 ms lalu bergeser tidak mengubah apa pun; tahan ±0,4 dtk di strip bawah lalu seret ke atas mengubah selesai 12:30→12:10 (mulai tetap 11:00), tahan strip atas lalu seret ke bawah mengubah mulai 11:00→11:20 (selesai tetap 12:10); menahan di tepi atas di luar strip memindah seluruh blok (+20 menit, durasi tetap 50 menit) bukan resize; strip menebal ke 6 px dan opacity 0,8 saat resize maupun saat pindah, lalu kembali 4 px/0,35 setelah dilepas; blok padat 30 menit bisa diperpanjang lewat strip bawah (10:00–10:40) dan dipindah dari sudut kiri atas di luar strip (10:20–11:00); dialog editor tidak terbuka selama gestur, tanpa overflow 500 px dan tanpa exception | Lulus |
| 171 | Live produksi (`?v=2972b53`, HTTPS): cache SW `tbk-shell-v0.8.8-1` 40 entri same-origin tanpa URL Supabase, import map 27 modul ber-`?v=2972b53`, halaman versi 0.8.8, petunjuk gestur berbunyi "Tahan strip kecil di atas/bawah"; skenario strip yang sama lulus di produksi (strip pudar selalu terlihat, resize hanya dari strip, pindah dari luar strip, strip menebal saat resize/pindah lalu kembali pudar); URL tetap `?v=2972b53`, cache tetap `tbk-shell-v0.8.8-1`, footer terlihat, tanpa overflow 500 px, tanpa exception | Lulus |
| 172 | Lokal (Chrome headless, sentuhan CDP, viewport 500 px, `t37`): strip durasi idle 20×2 px opacity 0,3 di blok 90 menit (Hari); menahan bagian blok di luar strip 460 ms lalu menggeser 12 px memindah blok tanpa mengubah strip (tetap 20×2 px/0,3); menahan strip bawah menumbuhkan hanya strip itu ke 34×6 px opacity 0,85, strip atas tetap 20×2 px/0,3; seret ke bawah 60 px memperpanjang blok ke 10:00–12:25 (mulai tetap 10:00) dan strip kembali 20×2 px/0,3 setelah dilepas; grid minor Hari mengikuti zoom: 15 menit (1x), 10 menit (2,1x), 5 menit (4x), 15 menit (0,8x); grid Minggu: 30 menit (1x), 10 menit (2,1x), 5 menit (4x); dengan lokasi Bandar Lampung tiap 5 waktu shalat punya pita 25 menit (5 menit sebelum–20 menit sesudah) bertint beserta dua garis batas di Hari dan Minggu; tanpa overflow 500 px dan tanpa exception | Lulus |
| 173 | Live produksi (`?v=17be38b`, HTTPS): cache SW `tbk-shell-v0.8.9-1` 40 entri same-origin tanpa URL Supabase, import map 27 modul ber-`?v=17be38b`, halaman versi 0.8.9 dan `app-version` 0.8.9, petunjuk gestur berbunyi "Tahan strip kecil di atas/bawah"; perangkat baru tanpa kota terpilih tidak menggambar lapisan shalat; setelah memilih Bandar Lampung skenario 0.8.9 yang sama lulus di produksi (strip idle 20×2 px/0,3 tidak berubah saat pindah, hanya strip yang di-resize membesar ke 34×6 px/0,85 lalu kembali setelah menyimpan selesai 12:25; grid minor Hari 15/10/5/15 menit pada zoom 1x/2,1x/4x/0,8x dan Minggu 30/10/5 menit pada 1x/2,1x/4x; pita shalat 5 menit sebelum–20 menit sesudah dengan dua garis batas di Hari dan Minggu); URL tetap `?v=17be38b`, cache tetap `tbk-shell-v0.8.9-1`, footer terlihat, tanpa overflow 500 px, tanpa exception | Lulus |
| 174 | Lokal (Chrome headless, sentuhan CDP, viewport 500 px, `t39`): frame timeline Hari punya overflow dan footer terlihat; menahan blok lalu menggeser di tengah frame tidak memicu auto-scroll; `pointercancel` mengakhiri gestur dan mengembalikan pratinjau; menyeret blok ke tepi bawah lalu menahan jari diam membuat `scrollTop` bertambah pelan (278 → 311 → 486 px) sementara blok tetap `is-moving`, label waktu maju, dan saat jari dibalik 4 px auto-scroll berhenti; pratinjau mengikuti jarak jari + gulir (20:20–21:50, jari saja 15:20) dan tersimpan sama dengan durasi 90 menit tetap; ke tepi atas `scrollTop` berkurang (502 → 469 → 314 px) dan tersimpan 05:10–06:40; resize strip bawah ke tepi bawah menumbuhkan hanya selesai (pratinjau 10:00–19:35, `scrollTop` 463 px, tersimpan 10:00–19:40) dan resize strip atas ke tepi atas hanya mengubah mulai (pratinjau 05:00–15:00, `scrollTop` 267 px, tersimpan 04:30–15:00); menyeret ke bawah di dalam zona panas atas tidak menggulir ke atas (`scrollTop` tetap 556 px); tanpa overflow 500 px dan tanpa exception | Lulus |
| 175 | Live produksi (`?v=cfdd20d`, HTTPS): cache SW `tbk-shell-v0.8.10-1` 40 entri same-origin tanpa URL Supabase, import map 27 modul ber-`?v=cfdd20d`, halaman versi 0.8.10 dan `app-version` 0.8.10; skenario auto-scroll yang sama lulus di produksi: diam di tengah frame tanpa gulir, tepi bawah/atas frame menggulir pelan searah drag untuk pindah blok (20:20–21:50 dan 05:15–06:45) maupun resize strip bawah/atas (10:00–19:55 dan 04:50–15:00), jari dibalik 4 px menghentikan gulir, drag berlawanan arah di zona panas atas tidak menggulir; URL tetap `?v=cfdd20d`, cache tetap `tbk-shell-v0.8.10-1`, footer terlihat, tanpa overflow 500 px, tanpa exception | Lulus |

**Belum diuji:** perilaku keyboard layar Android/iOS pada perangkat fisik;
rasa tekan lama strip durasi pada layar sentuh fisik (diuji dengan event
sentuhan CDP di Chrome headless). Verifikasi di atas memastikan tidak ada input yang menerima fokus saat editor
dibuka, dan saat tinggi viewport menyusut atau visual viewport menyempit
(termasuk bergeser), dialog tetap berada di area yang terlihat di atas keyboard.

### Penyempurnaan UX sentuh 0.8.11

Rangkaian penyempurnaan UX sentuh yang disetujui:

- **Judul → beranda**: judul aplikasi adalah tombol sungguhan (`aria-label`
  "Kembali ke hari ini", tinggi ≥44 px). Mengetuknya dari tampilan/tanggal lain
  membuka Hari untuk tanggal hari ini, menutup menu dan dialog, mengembalikan
  zoom ke 100% tanpa toast, lalu menggulir ke garis waktu sekarang. Di beranda,
  ketukan tidak merender ulang dan tidak menulis data; hanya reset zoom dan
  gulir ke sekarang.
- **Undo**: toast **Urungkan** (±6 dtk) setelah pindah, ubah durasi, buat, dan
  hapus kegiatan; undo memulihkan data dan memperbarui `updatedAt`.
- **Ke sekarang**: tombol mengapung di dalam bingkai timeline saat garis
  sekarang jauh dari layar; mengetuknya menggulir ke garis sekarang dan
  memindahkan fokus ke region timeline.
- **Status simpan/sinkron**: footer menampilkan "Tersimpan di perangkat",
  "Menyinkronkan…", "Offline — perubahan akan disinkronkan", atau
  "Gagal sinkron — coba lagi" sesuai status online dan event
  `tbk:sync-status` dari `supabase-sync.js`.
- **Status sinkron tidak berkedip (0.9.2)**: sinkron latar (poll 30 dtk, fokus,
  kembali online, siaran realtime, dorongan setelah menyunting) berjalan
  senyap sehingga footer tetap "Tersimpan di perangkat" dan kartu Sinkron tetap
  "Tersinkron real-time · …". Teks "Menyinkronkan…" hanya tampil saat mengetuk
  **Sinkronkan sekarang** (tombol, footer, dan baris status sekaligus, lalu
  kembali setelah selesai). Berpindah tampilan Hari/Minggu/Bulan atau tanggal
  tidak lagi memicu sinkron; `tbk:sync-status` hanya dikirim bila teks/status
  benar-benar berubah.
- **Petunjuk gestur kontekstual**: geser cepat di blok sebelum tahan → "Tahan
  dulu untuk memindah"; tahan badan blok → "Tahan strip kecil untuk mengubah
  durasi". Masing-masing maksimal 2× (`timeboxing-kids:gesture-hint-counts`).
- **Cue batas**: saat pindah/ubah durasi mentok di 00:00, 23:59, atau durasi
  minimum 10 menit, blok bergetar singkat (`navigator.vibrate(12)`) dan
  menampilkan cincin halus 340 ms; tetap di batas tidak mengulang cue.
  Mengetuk area kosong membuat blok lalu menampilkan pilihan durasi cepat
  15/30/60 mnt.
- **Editor**: menutup editor dengan perubahan belum disimpan (Batal, Escape,
  klik latar) memunculkan konfirmasi "Buang perubahan?"; menghapus kegiatan
  memakai konfirmasi eksplisit dan bisa diurungkan.
- **Aksesibilitas**: cincin fokus keyboard 3 px di tombol, strip durasi menjadi
  `<button>` dengan label "Majukan mulai"/"Perpanjang selesai", dan
  `prefers-reduced-motion` mematikan animasi cue dan toast.

| # | Pengujian | Hasil |
| --- | --- | --- |
| 176 | Lokal (Chrome headless, sentuhan CDP, viewport 500 px, `t41`, 158 asersi): halaman versi 0.8.11, cache SW `tbk-shell-v0.8.11-1` 40 entri same-origin tanpa URL Supabase, import map 27 modul; judul `<button>` `aria-label="Kembali ke hari ini"` 214×44 px dengan `role="heading"` level 1, strip `<button tabindex="-1">` "Majukan mulai"/"Perpanjang selesai"; cincin fokus keyboard 3 px pada judul, tombol edit, dan aksi Urungkan; `prefers-reduced-motion` mematikan animasi cue batas (cincin tetap statis), toast, dan pulse dot; status footer berpindah "Tersimpan di perangkat" → "Menyinkronkan…" → "Gagal sinkron — coba lagi" → "Tersimpan di perangkat", offline via emulasi jaringan → "Offline — perubahan akan disinkronkan" dan edit lokal tetap tersimpan lalu kembali "Tersimpan di perangkat"; ketuk area kosong membuat blok 30 mnt jam 15:00 dan 17:00, pill durasi 15/30/60 mnt + tombol tutup 44 px tampil di atas footer dan di atas toast undo tanpa tumpang tindih, tekanan di luar pill menutupnya tanpa menghapus blok; pilih 60 mnt → "Durasi diubah menjadi 60 menit." + Urungkan mengembalikan 15:30; Urungkan pembuatan menghapus blok; petunjuk "Tahan dulu untuk memindah" dan "Tahan strip kecil untuk mengubah durasi" masing-masing tampil 2× lalu tidak lagi, tanpa mengubah waktu blok; pindah +30 mnt (10:30–12:00) + Urungkan kembali 10:00–11:30, resize selesai +20 mnt (10:00–11:50) + Urungkan kembali 11:30 dengan `updatedAt` baru; strip idle 20×2 px opacity 0,3 dan hanya strip yang di-resize membesar ke 34×6 px/0,85; batas 00:00, 23:59, dan durasi minimum 10 mnt masing-masing memicu satu `vibrate(12)` + kelas `is-limit-hit` yang hilang ±340 ms dan tidak berulang saat tetap di batas, batal tidak mengubah blok; editor kotor lalu Batal/Escape/klik latar memunculkan "Buang perubahan?" ("Lanjut mengedit" mempertahankan isian, "Buang perubahan" menutup tanpa menyimpan), editor bersih menutup tanpa tanya, Simpan normal, Hapus dengan konfirmasi eksplisit + Urungkan memulihkan kegiatan; dari tampilan Minggu/tanggal kemarin/zoom 200%/menu terbuka, ketuk judul → Hari tanggal hari ini, zoom 100% (tombol reset tersembunyi), menu tertutup, tanpa reload, `scrollTop` 446 ≈ target 446,8 dan garis sekarang terlihat; di beranda ketukan judul tidak merender ulang kartu, tidak menulis data, dan menggulir lagi ke sekarang tanpa toast; "Ke sekarang" tampil saat jauh (44×44 px, label, di dalam bingkai) lalu klik melompat 712 → 446 px, memfokuskan `#timelineScroll`, dan tombol menghilang; label sekarang `HH:mm:ss` berdetak tiap detik (09:43:46 → 09:43:47); regresi: grid minor Hari 15 mnt, 5 pita shalat 25 mnt (Bandar Lampung), footer terlihat dan tanpa overflow horizontal di 500 px maupun 360 px (judul 163×44 px); `t39` auto-scroll tetap lulus; tanpa exception | Lulus |
| 177 | Live produksi (`?v=12f6e3f`, HTTPS, `t42`, 165 asersi): hanya cache SW `tbk-shell-v0.8.11-1` (40 entri same-origin tanpa URL Supabase), import map 27 modul dan 24 sumber JS termuat semuanya ber-`?v=12f6e3f`, halaman versi 0.8.11 dan `app-version` 0.8.11; skenario 0.8.11 yang sama lulus di produksi: cincin fokus 3 px, reduced-motion, status simpan/sinkron/offline, pembuatan blok 15:00 & 17:00 dengan pill durasi 15/30/60 mnt + Urungkan (ubah 60 mnt lalu kembali 15:30, buat lalu hapus), petunjuk gestur masing-masing 2×, pindah 10:30–12:00 dan resize 10:00–11:50 + Urungkan kembali 10:00–11:30, strip idle 20×2 px/0,3 dan aktif 34×6 px/0,85, cue batas 00:00/23:59/10 mnt satu getaran + `is-limit-hit` tanpa berulang, dialog "Buang perubahan?" (Batal/Escape/latar) serta Hapus + Urungkan, ketuk judul dari Minggu kemarin/zoom 200%/menu terbuka kembali ke Hari hari ini tanpa reload, ketukan di beranda tanpa render ulang, "Ke sekarang" melompat ke target 451,6 → `scrollTop` 451 dan memfokuskan timeline, label sekarang berdetak (09:48:53 → 09:48:54), grid minor 15 mnt, 5 pita shalat, layout 500 px & 360 px tanpa overflow dengan footer terlihat; URL tetap `?v=12f6e3f`, tanpa exception | Lulus |

**Belum diuji:** getaran (`navigator.vibrate(12)`) dan rasa tekan lama pada
perangkat Android fisik; di Chrome headless getaran diverifikasi lewat stub
`navigator.vibrate`.

### Pil durasi cepat tetap terbuka (0.8.12)

Perbaikan bug: setelah membuat blok, pil pilihan durasi (15/30/60 mnt) bisa
hilang dalam ±1 detik sebelum sempat disentuh. Penyebabnya ada dua jalur:

- **Sinkron ulang**: dokumen hasil gabungan sinkron diurutkan menurut waktu,
  sedangkan data lokal menyimpan blok baru di akhir array. Perbandingan
  `sameLocalData` menganggap urutan yang berbeda sebagai perubahan data,
  sehingga setiap gema sinkron memicu render ulang kalender dan mengganti DOM
  pill. Kini perbandingan dilakukan per `id` (urutan tidak dianggap perubahan),
  dan status pill disimpan di modul kalender sehingga tetap terbuka melewati
  render ulang kalender (mis. perubahan remote).
- **Muat ulang PWA**: pembaruan service worker memuat ulang halaman otomatis.
  Event id pill disimpan sementara di `sessionStorage`
  (`timeboxing-kids:duration-pill`, berlaku 5 menit) dan dipulihkan setelah
  render Hari bila bloknya masih ada di tanggal terpilih; menekan di luar pill,
  memilih durasi, tombol tutup, atau berpindah tampilan tetap menutupnya dan
  membersihkan simpanan. Pil tidak memiliki hitung mundur.

| # | Pengujian | Hasil |
| --- | --- | --- |
| 178 | Lokal (Chrome headless, CDP sentuh + mouse, 500 px): `t44` 7 asersi khusus — blok baru 10:05 ditambahkan di akhir array lokal sementara dokumen gabungan terurut [10:05, 12:00, 18:00]; `sameLocalData` kini `true` untuk beda urutan saja; `replaceData` paksa (setara perubahan remote) mempertahankan pill dan toast "Kegiatan 30 menit dibuat."; muat ulang halaman memulihkan pill dengan event id sama; ketukan di luar pill menutupnya dan menghapus `sessionStorage`; muat ulang setelah ditutup tidak memunculkan pill lagi. `t45` 161 asersi (regresi UX 0.8.12 + 3 asersi baru): halaman versi 0.8.12, cache SW `tbk-shell-v0.8.12-1` 40 entri, pill 15/30/60 mnt dan tombol tutup 44 px, pilihan 60 mnt + Urungkan, petunjuk gestur 2×, pindah/resize + Urungkan, cue batas, dialog "Buang perubahan?", Hapus + Urungkan, judul → beranda, "Ke sekarang", status simpan/sinkron/offline, label detik, reduced-motion, fokus keyboard, layout 500/360 px tanpa overflow; regresi `t39` auto-scroll lulus; tanpa exception | Lulus |
| 179 | Live produksi (`?v=f121fcc`, HTTPS, `t46`, 168 asersi): hanya cache SW `tbk-shell-v0.8.12-1` (40 entri same-origin tanpa URL Supabase), import map 27 modul dan 24 sumber JS ber-`?v=f121fcc`, halaman versi 0.8.12 (`app-version` 0.8.12); semua skenario UX 0.8.11 + 3 asersi baru lulus di produksi: gema sinkron beda urutan dianggap sama, `replaceData` penuh mempertahankan pill durasi dan toast undo, lalu pilihan 60 mnt + Urungkan, pindah/resize, batas, editor, beranda, "Ke sekarang", status, layout 500/360 px; URL tetap `?v=f121fcc`, tanpa exception | Lulus |

**Belum diuji:** perangkat Android fisik; bug dilaporkan dari penggunaan nyata
di perangkat, tetapi verifikasi perbaikan dilakukan di Chrome headless dengan
sentuhan CDP dan simulasi render ulang sinkron/muat ulang PWA.

### Hari penting manual dengan rentang tanggal (0.9.0)

Fitur baru: hari penting manual (libur nasional, cuti bersama, hari keagamaan,
libur sekolah, ulang tahun, lainnya) dengan rentang tanggal inklusif, tetap di
`specialDays` pada skema 1. Data lama `{ id, date, title, type }` tetap dibaca
dan dimigrasikan saat normalisasi. Detail ada di SPEC §22.21.

| # | Pengujian | Hasil |
| --- | --- | --- |
| 180 | Lokal (Chrome headless, CDP mouse + sentuhan, 500 px lalu 360 px): `t47` 72 asersi fitur — halaman versi 0.9.0; kartu "Hari penting" kosong + tombol Tambah 44 px; dialog baru memfokuskan nama, 6 kategori masing-masing 44 px (`national, collective, religious, school, birthday, other`, default Lainnya), tanggal mulai default tanggal terpilih, tombol Hapus tidak dirender; validasi judul kosong, tanggal selesai < mulai, dan rentang > 366 hari ditolak inline tanpa menutup dialog dan tanpa menyimpan; simpan rentang libur sekolah 5 hari (mulai–selesai inklusif) + catatan → toast "Hari penting ditambahkan.", id `special_...`, baris kartu menampilkan ikon 🎒, `Libur sekolah · 25 Des – 29 Des 2026 · 5 hari`, catatan, tombol ubah/hapus ≥44 px, statistik "Hari penting 1"; entri satu hari (ulang tahun, tanggal selesai kosong) menyimpan `endDate = startDate` dan daftar terurut tanggal; edit mempertahankan id, memperbarui judul/rentang/catatan dan `updatedAt` + toast "Hari penting diperbarui."; tampilan Hari menampilkan banner "Hari penting" berisi chip 44 px (judul + rentang) di atas kartu timeline tanpa menggeser footer, ketuk chip membuka editor, rentang mencakup hari tengah dan terakhir, di luar rentang tidak tampil; Minggu menandai 3 kolom dalam rentang dengan ikon 🎒 + kelas `has-special` + label "hari penting: …", Bulan menandai 6 hari rentang dengan 🎒 dan ulang tahun dengan 🎂, hari lain tanpa ikon; normalisasi: entri lama `holiday→national`, `birthday→birthday`, `special→other`, tanggal rusak dibuang; entri rentang baru bertahan, rentang terbalik dijepit jadi satu hari, kategori/end/note kosong mendapat default aman; `sameLocalData` true untuk urutan `specialDays` berbeda, `mergeDocs` mempertahankan field rentang hasil edit dan membuang entri yang dihapus, snapshot ekspor memuat `category, endDate, id, note, startDate, title, updatedAt`; hapus dari daftar meminta konfirmasi "Hapus hari penting", lalu toast "Hari penting dihapus." + Urungkan 44 px memulihkan entri, hapus dari dialog edit menutup dua dialog dan Urungkan memulihkan dengan `updatedAt` lebih baru; pada 360 px kartu dan dialog (mulai/selesai ≥100 px, opsi kategori 44 px) muat tanpa overflow horizontal, footer terlihat, tanpa exception. `t49` 161 asersi regresi UX 0.9.0 lulus (versi 0.9.0, cache SW `tbk-shell-v0.9.0-1` 41 entri, pil durasi 15/30/60 mnt + tutup 44 px, pilihan 60 mnt + Urungkan, petunjuk gestur 2×, pindah/resize + Urungkan, cue batas, "Buang perubahan?", Hapus + Urungkan, judul → beranda, "Ke sekarang", status simpan/sinkron/offline, label detik, reduced-motion, fokus keyboard, layout 500/360 px); `t44` 7 asersi pil durasi lintas sinkron/reload dan `t39` 39 asersi auto-scroll tetap lulus; tanpa exception | Lulus |
| 181 | Live produksi (`?v=169d298`, HTTPS, `t50`, 176 asersi): hanya cache SW `tbk-shell-v0.9.0-1` (41 entri same-origin tanpa URL Supabase), import map 28 modul dan 25 sumber JS ber-`?v=169d298`, halaman versi 0.9.0 (`app-version` 0.9.0); seluruh skenario UX 0.9.0 lulus di produksi (status simpan/sinkron/offline, pil durasi + gema sinkron, pindah/resize, batas, editor, beranda, "Ke sekarang", layout 500/360 px tanpa overflow dengan footer terlihat); fitur hari penting juga diverifikasi live: hari penting rentang 3 hari disisipkan → banner Hari menampilkan chip 44 px 🎒 "Libur sekolah live 25 Des – 27 Des 2026" di atas kartu timeline tanpa overflow dengan footer terlihat, ketuk chip membuka editor terisi (judul, mulai, selesai, kategori `school`, tombol Hapus 44 px), Minggu menandai 3/3 kolom rentang dengan ikon 🎒 + `has-special` + label "hari penting", Bulan menandai 3/3 hari dengan ikon 🎒 + label kategori, kartu Pengaturan menampilkan baris `Libur sekolah · 25 Des – 27 Des 2026 · 3 hari` + catatan dengan tombol ≥44 px, dan banner hilang setelah entri dihapus; URL tetap `?v=169d298`, tanpa exception | Lulus |

**Belum diuji:** interaksi dialog hari penting pada perangkat Android fisik
(termasuk pemilih tanggal dan keyboard) serta sinkron dua perangkat nyata untuk
entri rentang; verifikasi dilakukan di Chrome headless dengan CDP dan
normalisasi/merge `supabase-sync.js` diuji langsung di halaman.

### Pita plastik melayang untuk hari penting (0.9.1)

Tampilan hari penting diubah mengikuti masukan: tidak lagi menjadi banner di
luar kartu timeline. Di Hari, pita kecil transparan-blur (28 px terlihat di
dalam area sentuh 44 px, `backdrop-filter: blur(9px)`, gradasi kaca dan kilau
diagonal) melayang absolut di tepi atas kartu timeline (`z-index: 35`) tanpa
mengambil tinggi layout. Di Minggu, satu pita per rentang membentang dari
kolom hari pertama sampai terakhir yang terlihat, menempel di bawah kepala hari
yang sticky dan tetap di tempat saat grid digulir; ikon per hari di kepala
kolom diganti pita. Di Bulan, ikon kategori per hari tetap dipakai. Versi
0.9.1, cache `tbk-shell-v0.9.1-1` (41 entri), modul tetap 28. Detail ada di
SPEC §22.21.

| # | Pengujian | Hasil |
| --- | --- | --- |
| 182 | Lokal (Chrome headless, CDP mouse + sentuhan, 500 px lalu 360 px): `t47` 83 asersi fitur — halaman versi 0.9.1; pita Hari berposisi absolut `z-index` 35, puncak kartu timeline sama dengan puncak area (tidak terdorong), pita terlihat 28 px berada di dalam 50 px teratas kartu, memakai gradasi + `backdrop-filter: blur(9px)` + kilau `::after`, target sentuh 44 px; Minggu menggambar satu pita 🎒 untuk rentang (bukan ikon per hari) selebar kolom hari pertama sampai terakhir yang terlihat, pita 24 px dalam target 44 px, layer pita berada di luar scroller, menempel tepat di bawah kepala sticky (44 px) dan setelah gutter, tetap di posisi yang sama saat grid digulir 210 px, ketuk pita membuka editor berisi rentang; Bulan tetap menandai 6 hari rentang dengan 🎒 dan ulang tahun 🎂, label aksesibilitas memuat nama + kategori; normalisasi data lama, merge/sinkron, ekspor, hapus + Urungkan lulus; pada 360 px pita Hari (28 px) berada di dalam viewport tanpa overflow dan footer terlihat, kartu/dialog Pengaturan tetap muat; `t49` 161 asersi regresi UX 0.9.1 lulus (versi 0.9.1, cache SW `tbk-shell-v0.9.1-1` 41 entri, seluruh skenario UX), `t44` 7 asersi dan `t39` 39 asersi tetap lulus; tanpa exception | Lulus |
| 183 | Live produksi (`?v=ac13e8a`, HTTPS, `t50`, 180 asersi): hanya cache SW `tbk-shell-v0.9.1-1` (41 entri same-origin tanpa URL Supabase), import map 28 modul dan 25 sumber JS ber-`?v=ac13e8a`, halaman versi 0.9.1 (`app-version` 0.9.1); seluruh skenario UX lulus di produksi; verifikasi live fitur hari penting: pita Hari 44 px (ikon 🎒, judul + rentang) berposisi absolut `z-index` 35, puncak kartu timeline = puncak area = 181 px, pita 28 px di 195–223 px dengan `blur(9px) saturate(1.5)`, tanpa overflow dan footer terlihat; ketuk pita membuka editor terisi (mulai, selesai, kategori `school`, tombol Hapus 44 px); Minggu menggambar satu pita 🎒 44 px (pita 24 px) dari kolom 25–27 Des, layer pita di luar scroller dengan puncak tepat di bawah kepala sticky, kiri setelah gutter, kanan sejajar tepi grid, tetap menempel saat digulir 180 px, label aksesibilitas 3 kepala hari memuat nama hari penting; Bulan menandai 3/3 hari dengan 🎒 + label kategori; kartu Pengaturan menampilkan baris + catatan dengan tombol ≥44 px; pita hilang setelah entri dihapus; URL tetap `?v=ac13e8a`, tanpa exception | Lulus |

**Belum diuji (0.9.1):** geser pita dan gulir grid Minggu pada perangkat Android
fisik; verifikasi dilakukan di Chrome headless dengan CDP.

### Status sinkron tidak berkedip (0.9.2)

Penyebab teks berkedip: setiap sinkron latar (poll 30 detik, fokus, kembali
online, siaran realtime, dorongan setelah menyunting) menyalakan status
"Menyinkronkan…" lalu mengembalikannya ke "Tersimpan di perangkat" beberapa
ratus milidetik kemudian. Berpindah tampilan atau tanggal juga memicu sinkron
karena semua perubahan store diberitahukan ke modul sinkron. Sejak 0.9.2
sinkron latar berjalan senyap: footer tetap "Tersimpan di perangkat" dan kartu
Pengaturan tetap "Tersinkron real-time · …". Teks "Menyinkronkan…" hanya
tampil saat mengetuk **Sinkronkan sekarang** (footer, kartu, dan tombol
sekaligus), lalu kembali setelah selesai. Perpindahan Hari/Minggu/Bulan atau
tanggal tidak lagi memicu sinkron, dan event `tbk:sync-status` hanya dikirim
bila teks atau status benar-benar berubah. Versi 0.9.2, cache
`tbk-shell-v0.9.2-1` (41 entri), modul tetap 28. Detail ada di SPEC §22.22.

| # | Pengujian | Hasil |
| --- | --- | --- |
| 184 | Lokal (Chrome headless, CDP, 500 px; backend Supabase produksi): `t53` 32 asersi — halaman versi 0.9.2, hanya cache SW `tbk-shell-v0.9.2-1` (41 entri); setelah kode sinkron dibuat dan realtime tersambung, footer "Tersimpan di perangkat" dan kartu "Tersinkron real-time · baru saja"; **dua poll latar 30 detik** berjalan dalam ±55,5 dtk (2 `tbk_sync_pull`, tanpa push) dengan **0 perubahan teks/state** pada footer/kartu/tombol dan **0 event** `tbk:sync-status`; pindah tampilan Hari → Minggu → Bulan → Hari lalu tanggal berikutnya/sebelumnya tidak memicu RPC sinkron sama sekali (0 fetch, 0 perubahan teks); suntingan lokal (tambah kegiatan lewat store) memicu pull + push dan revisi naik 1 → 2 **tanpa** kilatan "Menyinkronkan…" (0 perubahan teks, 0 event); dorongan perangkat lain (revisi 2 → 3) diterima lewat realtime dan tampil di perangkat ini tanpa kilatan; ketuk **Sinkronkan sekarang** langsung menampilkan "Menyinkronkan…" di tombol (nonaktif), footer, dan baris status lalu kembali ke "Tersimpan di perangkat" dengan tepat dua event (syncing → ok); ketuk manual saat sinkron latar sedang berjalan langsung menampilkan progres, menjalankan pull kedua setelahnya (revisi 4) lalu kembali normal; `t47` 83 asersi, `t49` 161 asersi regresi UX 0.9.2 (versi 0.9.2, cache `tbk-shell-v0.9.2-1`), `t44` 7 asersi, dan `t39` 39 asersi tetap lulus; tanpa exception | Lulus |
| 185 | Live produksi (`?v=04c9b3a`, HTTPS, `t50`, 180 asersi): hanya cache SW `tbk-shell-v0.9.2-1` (41 entri same-origin tanpa URL Supabase), import map 28 modul dan 25 sumber JS ber-`?v=04c9b3a`, halaman versi 0.9.2 (`app-version` 0.9.2); seluruh skenario UX, hari penting (pita Hari, pita Minggu, Bulan), status simpan/sinkron sintetis, dan pemeriksaan live lain lulus di produksi; URL tetap `?v=04c9b3a`, tanpa exception | Lulus |

**Belum diuji (0.9.2):** perilaku status sinkron di perangkat Android fisik
dengan koneksi tidak stabil (putus-sambung); verifikasi dilakukan di Chrome
headless dengan CDP dan backend Supabase produksi.

### Deslop UI: ikon SVG dan teks ringkas (0.9.3)

Perapian UI mengikuti aturan deslop-ui tanpa fitur baru: ikon UI berupa SVG
inline lewat helper `icon(name)` di `js/utils.js`, teks dipangkas, dan sisa
gaya yang tidak terpakai dibuang. Skema data tetap v1, tidak ada berkas baru,
`APP_SHELL` tetap 41 entri dan import map tetap 28 modul.

- **Ikon**: tanda merek dan tiga tombol navigasi memakai SVG (tanda merek
  berlatar primer datar, bukan gradien); emoji UI diganti ikon SVG untuk ubah
  dan hapus profil, edit kegiatan, catatan, penanda bentrok, tombol tutup
  notifikasi/pil durasi/petunjuk gestur/mode fokus, ikon peringatan notice,
  centang tema, pin lokasi, serta enam kategori hari penting (pita Hari, pita
  Minggu, sel Bulan, daftar, dan pemilih kategori). Emoji avatar profil tetap
  data pilihan pengguna. Indikator menu tampilan terpilih memakai mask SVG.
- **Teks**: subjudul halaman Profil/Pengaturan, subjudul kartu Tema dan Hari
  penting, catatan footer, badge "Opsional" dan "PWA", serta kalimat berulang
  di Sinkron, PWA, dan Tentang dihapus. Hint legend timeline menjadi "Ketuk
  area kosong untuk menambah kegiatan" (tanpa hitungan kegiatan), hint Minggu
  dipendekkan, pemisah `·` pada ringkasan/daftar/judul kegiatan diganti koma,
  meta profil menjadi "N kegiatan" (visibilitas tetap lewat sakelar), dan
  ringkasan bentrok memakai koma.
- **Tombol & layout**: tombol "Hari ini"/"Minggu ini" di kepala tampilan
  Minggu/Bulan dihapus karena ikon kalender bertanggal di toolbar, judul
  merek, dan item menu `⋯` tetap menjadi pintasan hari ini (di ≤300 px ikon
  disembunyikan dan item menu tetap ada). Tetap satu tombol primer per
  tampilan (Tambah profil di Profil, Buat kode sinkron di Pengaturan, + Tambah
  hari penting dan Ekspor kini `btn-ghost`).
- **Gaya**: titik status sinkron tidak berdenyut lagi (keyframes pulse
  dihapus); label statistik dan jadwal shalat tidak lagi dipaksa huruf kapital;
  sakelar dan tombol baris profil tanpa bingkai bersarang (target sentuh tetap
  ≥44 px); kotak peringatan Penyimpanan berbingkai kiri berwarna diganti teks
  kartu biasa; aturan `.brand-sub`, `.page-sub`, `.card-warning`,
  `.optional-tag`, `.footer-note`, `.nav-btn`, dan `.phase-tag` dibersihkan.
- **Tetap**: pita plastik melayang hari penting di Hari, pita Minggu, ikon
  kategori di Bulan, teks status "Tersinkron real-time · …", pil durasi, dan
  seluruh perilaku 0.8.9–0.9.2. Detail ada di SPEC §22.23.

| # | Pengujian | Hasil |
| --- | --- | --- |
| 186 | Lokal (Chrome headless, CDP, 500 px dan 360 px): `t55` 51 asersi deslop - halaman versi 0.9.3, hanya cache SW `tbk-shell-v0.9.3-1` (41 entri same-origin); tanda merek SVG latar datar (`background-image: none`), 3 tombol navigasi SVG tanpa emoji, ikon SVG untuk edit, catatan, penanda bentrok, notice + chevron + tutup, tutup pil durasi, keluar mode fokus, dan chip kategori `school`; titik status sinkron tidak beranimasi; footer hanya "Tersimpan di perangkat" tanpa catatan duplikat; hint legend pendek tanpa `·` dan tanpa hitungan kegiatan; tombol hari ini tetap ada di toolbar dan menu `⋯` (item menu) sementara kepala Minggu/Bulan tanpa tombol duplikat; Minggu dan Bulan memakai ringkasan berkoma "2 kegiatan, 1 bentrok", ikon pita Minggu `school` + penanda bentrok `alert`, 3 sel `school` + bentrok di Bulan; Profil tetap satu tombol primer, meta "2 kegiatan", ikon `pencil`/`trash`, sakelar dan tombol baris berlatar transparan tanpa border (44 px); Pengaturan satu tombol primer `syncCreate`, baris hari penting "Libur sekolah, … , 3 hari" + ikon `school`/`trash`, statistik tetap menghitung "Hari penting 1" dan "Kegiatan 2", label statistik/kota tidak uppercase, tanpa border kiri berwarna, tanpa sisa `.card-warning`/`.optional-tag`/`.page-sub`/`.footer-note`, kartu Tentang ringkas dan footer terlihat; empty state "Belum ada hari penting."; di 360 px Pengaturan, Profil (kontrol 44 px di dalam layar), dan Hari (pita melayang di dalam layar) tanpa overflow horizontal dan footer terlihat; tanpa exception. Regresi: `t47` 83 asersi, `t49` 161 asersi, `t53` 32 asersi (backend Supabase produksi), `t44` 7 asersi, `t39` 39 asersi tetap lulus | Lulus |
| 187 | Live produksi (`?v=bc37596`, HTTPS, `t50`, 180 asersi): hanya cache SW `tbk-shell-v0.9.3-1` (41 entri same-origin tanpa URL Supabase), import map 28 modul dan 25 sumber JS ber-`?v=bc37596`, halaman versi 0.9.3 (`app-version` 0.9.3); seluruh skenario UX, hari penting (pita Hari, pita Minggu, Bulan, editor), sinkron, dan pemeriksaan live lulus di produksi dengan ikon SVG; URL tetap `?v=bc37596`, tanpa exception | Lulus |

**Belum diuji (0.9.3):** tampilan ikon SVG dan teks ringkas pada perangkat
Android fisik (termasuk pembaca layar); verifikasi dilakukan di Chrome headless
dengan CDP.

### Toast kaca buram dengan animasi halus (0.9.4)

Notifikasi aksi (toast, termasuk toast **Urungkan**) dirapikan agar menyatu
dengan UI kaca buram: bukan kapsul gelap oval lagi, melainkan kotak
rounded-rect transparan ber-blur dengan teks lebih kecil dan animasi masuk yang
halus. Markup, durasi, dan perilaku toast tidak berubah.

- **Bentuk & bahan**: `width: max-content` (pesan pendek tetap satu baris),
  `max-width: min(430px, calc(100vw - 24px))`, radius 14 px (rounded rectangle,
  bukan oval), berjarak 58 px dari bawah + safe area. Latar gradasi putih
  transparan 82%→66% dengan `backdrop-filter: blur(16px) saturate(170%)` (plus
  `-webkit-`), garis tepi tipis `--border-strong` 70%, bayangan berlapis dan
  kilau atas; tanpa dukungan backdrop-filter latar menjadi 96% opasitas. Teks
  memakai `--text` gelap, bukan putih di atas hitam.
- **Teks & tombol**: teks toast 0,8 rem (12,8 px) weight 500, rata kiri,
  line-height 1,4; padding `8px 10px 8px 14px`. Tombol **Urungkan** tetap
  target sentuh 44 px, radius 10 px, latar primer, teks 0,78 rem tebal, dan
  cincin fokus 3 px `--focus-ring` (bukan cincin putih di atas permukaan
  terang).
- **Animasi**: `.toast.is-showing` memutar `toast-in 0,28 dtk
  cubic-bezier(0.22, 1, 0.36, 1)` - opacity 0→1, naik `translateY` 10 px→0,
  dan `filter: blur(4px)`→`blur(0)` seperti kaca mengembang. Tanpa animasi
  skala agar area sentuh 44 px tidak mengecil di frame awal. Reduced-motion
  mematikan animasi (`animation: none !important`).
- **Tetap**: `showToast`/`showUndoToast`/`hideToast`, durasi 2,8 dtk (undo 6
  dtk), pause saat hover/fokus, posisi di atas footer dan pil durasi. Versi
  0.9.4, cache `tbk-shell-v0.9.4-1` (41 entri), modul tetap 28. Detail ada di
  SPEC §22.24.

| # | Pengujian | Hasil |
| --- | --- | --- |
| 188 | Lokal (Chrome headless, CDP, 500 px lalu 360 px): `t56` 21 asersi toast - halaman versi 0.9.4, hanya cache SW `tbk-shell-v0.9.4-1` (41 entri); toast memutar animasi `toast-in` 280 ms dengan kurva `cubic-bezier(0.22, 1, 0.36, 1)` dan keyframes opacity 0→1, blur(4px)→blur(0), geser 10 px→0 tanpa skala; radius 14 px di keempat sudut (< setengah tinggi, rounded rectangle); `backdrop-filter` blur(16px) saturate(170%); gradasi transparan dengan warna latar transparan; border 1 px + shadow; teks 12,8 px weight 500 berwarna `--text` gelap; pesan pendek + tombol Urungkan satu baris; Urungkan 44 px radius 10 px; toast utuh di atas footer yang terlihat pada 500 px tanpa overflow; toast polos (tanpa aksi) bergaya kaca yang sama; reduced-motion: `animationName: none`, 0 animasi aktif, opacity 1; teks panjang + aksi di 360 px tetap di dalam layar tanpa overflow dan footer terlihat; screenshot `t56-toast-500.png` & `t56-toast-360.png`; tanpa exception. Regresi: `t47` 83, `t49` 161, `t53` 32 (backend Supabase produksi), `t55` 51, `t44` 7, `t39` 39 asersi tetap lulus | Lulus |
| 189 | Live produksi (`?v=227843e`, HTTPS, `t50`, 180 asersi): hanya cache SW `tbk-shell-v0.9.4-1` (41 entri same-origin tanpa URL Supabase), import map 28 modul dan 25 sumber JS ber-`?v=227843e`, halaman versi 0.9.4 (`app-version` 0.9.4); seluruh skenario UX, hari penting, sinkron, dan pemeriksaan live lulus di produksi; URL tetap `?v=227843e`, tanpa exception | Lulus |

**Belum diuji (0.9.4):** efek blur kaca dan animasi masuk toast pada perangkat
Android fisik (termasuk performa `backdrop-filter`); verifikasi dilakukan di
Chrome headless dengan CDP.

### Toast lebih bening (0.9.5)

Latar toast dibuat lebih transparan lagi mengikuti permintaan: gradasi putih
turun dari 82%→66% menjadi **56%→38%** (transparan 44%–62%, rata-rata ~53%),
blur kaca naik dari 16 px ke **18 px** (`saturate(170%)` tetap), garis tepi
`--border-strong` naik ke 80% agar bentuknya tetap terbaca, bayangan dan
kilau atas sedikit dilembutkan, dan fallback tanpa `backdrop-filter` menjadi
92% opasitas. Bentuk, ukuran teks, tombol Urungkan 44 px, animasi, markup, dan
perilaku toast tidak berubah. Versi 0.9.5, cache `tbk-shell-v0.9.5-1`
(41 entri), modul tetap 28. Detail ada di SPEC §22.25.

| # | Pengujian | Hasil |
| --- | --- | --- |
| 190 | Verifikasi rilis live (`?v=b886bc3`, HTTPS): `index.html` memuat `app-version` 0.9.5, `sw.js` memuat `v0.9.5-1`, `css/main.css` memuat gradasi `--surface` 56% → 38% dan `blur(18px) saturate(170%)`; sesuai permintaan, suite lokal tidak dijalankan ulang untuk perubahan CSS ini (perubahan hanya nilai warna/blur pada `.toast`). Regresi terakhir 0.9.4: `t56` 21, `t47` 83, `t49` 161, `t53` 32 (backend Supabase produksi), `t55` 51, `t44` 7, `t39` 39 asersi; live `t50` 180 asersi lulus di `?v=227843e` | Lulus |

### Toast mengikuti resep Animate UI (0.9.6)

Animasi toast kini mengikuti resep **Toast** dari skill `animate-ui`
(`references/recipes/toast.md`, `tokens.md`, `rules.md`), diterjemahkan ke CSS
murni karena aplikasinya statis tanpa framework atau CDN:

- **Masuk (`spring.toast`)**: stiffness 280, damping 24, massa 1 — tiba
  ~165 ms, melewati ~4% di ~270 ms, tenang ~525 ms. Dipetakan ke
  `animation-timing-function: linear(...)` 36 sampel (15 ms) kurva pegas
  tersebut, durasi 525 ms, dengan fallback `ease.out`
  (`cubic-bezier(0.23, 1, 0.32, 1)`, 500 ms) bila `linear()` tak didukung.
  Toast naik dari tepi bawah sejauh tinggi sendiri (`translate(-50%, 100%)`
  → `translate(-50%, 0)`), tumbuh dari `scale.toast` 0.96 → 1 dengan
  `transform-origin: 50% 100%` (tepi bawah), dan keluar dari `blur.surface`
  `blur(4px)` → `blur(0)`, opacity 0 → 1. Overshoot pegas memberi hentakan
  "mendarat" beberapa piksel di atas posisi akhir.
- **Keluar (`transition.dismiss`)**: saat waktu habis, toast tidak lagi
  langsung hilang; ia memudar dan menyusut kembali ke blur di tempat
  (`translate(-50%, 0)` tetap, `scale` 1 → 0.96, `blur(0)` → `blur(4px)`,
  opacity 1 → 0) selama 200 ms dengan `ease.away`
  (`cubic-bezier(0.33, 0.17, 0.67, 0.5)`), `pointer-events: none`, lalu
  direset dan `hidden` setelah animasi selesai. Toast baru saat toast lama
  sedang keluar membatalkan timer keluar dan memutar ulang masuknya.
- **Retarget di tempat**: toast baru saat toast sebelumnya masih diam tidak
  memutar ulang animasi masuk atau menggeser kotak; teksnya diganti dengan
  swap halus `opacity` + `blur.icon` `blur(2px)` → 0 selama 150 ms
  (`ease.out`), tanpa skala (aturan B9: teks yang berubah tidak di-scale).
  Tombol **Urungkan** tetap menutup toast saat itu juga lalu menjalankan
  aksinya (yang biasanya memunculkan toast konfirmasi baru).
- **Reduced motion** (aturan proyek): seluruh animasi toast (`toast-in`,
  `toast-out`, swap teks) dimatikan `animation: none !important` dan toast
  yang waktunya habis langsung disembunyikan tanpa fase keluar. (Skill
  Animate UI menyisakan fade+blur tanpa gerakan saat reduced motion; aturan
  proyek yang ada tetap diutamakan.)
- **Tetap**: `showToast`/`showUndoToast`/`hideToast` (hide instan untuk
  reset), durasi 2,8 dtk / 6 dtk undo, jeda saat hover/fokus, gaya kaca
  bening 56%→38% + `blur(18px)` (0.9.5), radius 14 px, teks 0,8 rem, tombol
  Urungkan 44 px, posisi 58 px di atas tepi bawah + safe area, markup dan
  `role="status"`. Versi 0.9.6, cache `tbk-shell-v0.9.6-1` (41 entri), 28
  modul. Detail ada di SPEC §22.26.

| # | Pengujian | Hasil |
| --- | --- | --- |
| 191 | Lokal (Chrome headless, CDP, 500 px lalu 360 px): `t56` 36 asersi - halaman versi 0.9.6, hanya cache SW `tbk-shell-v0.9.6-1` (41 entri); masuk `toast-in` 525 ms dengan easing `linear(...)` pegas `spring.toast` (puncak 1.0394), keyframes `translate(-50%, 100%) scale(0.96)` opacity 0 `blur(4px)` → `scale(1)` opacity 1 `blur(0)`, `transform-origin` di tepi bawah (sama dengan tinggi layout), frame tengah opacity antara 0 dan 1; saat diam: radius 14 px, `backdrop-filter` blur(18px) saturate(1.7), gradasi 56%→38% transparan, border 1 px + shadow, teks ≤13 px weight 500 warna `--text`, satu baris, Urungkan ≥44 px radius 10 px, toast di atas footer terlihat pada 500 px tanpa overflow; retarget: pesan baru memutar `toast-swap` 150 ms `cubic-bezier(0.23, 1, 0.32, 1)` keyframes opacity 0 `blur(2px)` → opacity 1 tanpa scale, animasi `toast-in` yang selesai tidak diputar ulang, permukaan tetap diam; keluar saat timeout 800 ms: kelas `is-leaving`, `pointer-events: none`, `toast-out` 200 ms `cubic-bezier(0.33, 0.17, 0.67, 0.5)`, keyframes scale 1 → 0.96, opacity 1 → 0, `blur(4px)`, tanpa translasi, lalu hidden + reset; toast baru di tengah fase keluar membatalkan timer dan memutar `toast-in` lagi; reduced motion: `animationName: none`, 0 animasi, opacity 1, timeout langsung hidden tanpa `is-leaving`; 360 px dengan teks panjang + Urungkan tetap di dalam layar tanpa overflow dan footer terlihat; tanpa exception. Regresi: `t47` 83, `t49` 161, `t53` 32 (backend Supabase produksi), `t55` 51, `t44` 7, `t39` 39 asersi lulus | Lulus |
| 192 | Live produksi (`?v=044de4b`, HTTPS, `t50`, 180 asersi): hanya cache SW `tbk-shell-v0.9.6-1` (41 entri same-origin), import map 28 modul, halaman versi 0.9.6; verifikasi live memastikan `index.html` `app-version` 0.9.6, `sw.js` `v0.9.6-1`, `css/main.css` memuat kurva linear puncak 1.0394, `toast-out` ease.away, keyframes naik dari 100% + scale 0.96, dan `js/ui.js` memuat `leaveToast`; seluruh skenario UX, hari penting, sinkron, dan pemeriksaan live lulus; tanpa exception | Lulus |

**Belum diuji (0.9.6):** rasa gerak pegas masuk, fase keluar, dan swap teks
pada perangkat Android fisik (termasuk performa `filter` + `backdrop-filter`
bersamaan); verifikasi dilakukan di Chrome headless dengan CDP.

## Deployment GitHub Pages

Repositori: `time-boxing-for-kids`, URL target:
`https://<username>.github.io/time-boxing-for-kids/`.

Status deploy: **aktif** di <https://benbask.github.io/time-boxing-for-kids/>
(branch `main`, folder root). Langkah berikut dapat dipakai untuk deploy ulang
atau memindahkan repositori.

1. Buat repositori GitHub baru bernama `time-boxing-for-kids` (kosong, tanpa
   README).
2. Dari folder proyek:

   ```bash
   git init -b main
   git add .
   git commit -m "Fase 1: fondasi timeline keluarga"
   git remote add origin https://github.com/<username>/time-boxing-for-kids.git
   git push -u origin main
   ```

3. Buka **Settings → Pages**.
4. Pada **Build and deployment**, pilih **Deploy from a branch**.
5. Pilih branch `main` dan folder `/ (root)`, lalu **Save**.
6. Tunggu beberapa menit, buka
   `https://<username>.github.io/time-boxing-for-kids/`.

Semua path aset dan modul memakai path relatif (`css/…`, `js/…`, `./…`),
sehingga aplikasi tetap berjalan di subpath repositori, bukan hanya di root
domain.

GitHub Pages meng-cache aset selama 10 menit. Untuk memaksa versi baru tanpa
mengganti nama file, buka URL dengan parameter `?v=` unik, misalnya
`https://benbask.github.io/time-boxing-for-kids/?v=04daab4`. Nilai `v` tersebut
disalin ke semua URL CSS, entry `app.js`, dan seluruh modul lewat import map,
jadi halaman dan asetnya benar-benar dimuat ulang. Tanpa `?v=`, aplikasi memakai
path aset biasa seperti sebelumnya.

PWA dilayani dari root repo yang sama (`manifest.webmanifest`, `sw.js`,
`assets/icons/`) sehingga di GitHub Pages `start_url`/`scope` `./` otomatis
menjadi `/time-boxing-for-kids/`. Service worker memakai network-first untuk
same-origin, jadi perubahan di branch `main` langsung terpakai saat perangkat
online. Bila daftar `APP_SHELL` di `sw.js` berubah, naikkan `CACHE_VERSION` di
`sw.js` dan `app-version` di `index.html`; service worker baru akan menghapus
cache lama dan memuat ulang semua jendela aplikasi yang terbuka secara otomatis.

## Catatan pengembangan

- Tanpa dependency build; tanpa backend untuk fungsi inti (data, jadwal shalat,
  ekspor/impor). Hanya sinkron Kode Sinkron yang memakai Supabase (opsional).
- Library pihak ketiga yang di-vendor: qrcode-generator 2.0.4 (MIT) dan
  qr-scanner 1.4.2 (MIT), beserta berkas LICENSE masing-masing di
  `js/vendor/`; tidak ada CDN.
- Satu sumber kebenaran data di `state.js`; setiap mutasi disimpan langsung.
- Tanggal dan waktu tidak pernah di-parse dengan `Date.parse`, untuk menghindari
  pergeseran zona waktu.
- Spesifikasi lengkap, skema JSON, dan keputusan teknis ada di
  [SPEC.md](SPEC.md).
