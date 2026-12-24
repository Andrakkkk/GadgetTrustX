# Unit testing GadgetTrustX, Modul 4

Branch `codex/modul-4-8-fitur` melanjutkan `af81056` untuk Issue #2. Jalankan dari akar proyek setelah `npm ci` dengan Node.js 24.19.0. Tidak perlu server, akun, email, koneksi Supabase, atau kunci layanan untuk pengujian.

```powershell
node --experimental-test-module-mocks --test "tests/unit/*.test.mjs"
npx --yes c8@12.0.0 node --experimental-test-module-mocks --test --test-reporter=tap "tests/unit/*.test.mjs"
```

Perintah kedua menggunakan konfigurasi `.c8rc.json` untuk sembilan berkas sumber dan menghasilkan `coverage/modul4/index.html` serta `coverage/modul4/coverage-summary.json`. Untuk komputer tanpa internet, gunakan c8 lokal yang sudah terpasang. Perintah `npm run test:unit:coverage` memakai pelapor bawaan Node yang menghitung cakupan secara berbeda dari c8.

| Fitur | ID tes | Jumlah | Hal yang diperiksa |
|---|---|---:|---|
| F01 Login | F01-01–07 | 7 | Normalisasi email, input kosong, sandi singkat, CAPTCHA, penolakan, profil dan batas API |
| F02 Registrasi | TC-01–13, TC-R01–03, F02-01–04 | 20 | Validasi sandi bersama, pendaftaran dan batas nama |
| F03 Lupa kata sandi | F03-01–07 | 7 | Alamat tujuan, CAPTCHA, respons generik dan validator email |
| F04 Pencarian | F04-01–04 | 4 | Kata kosong, kapitalisasi, produk tak ditemukan dan cuplikan nama |
| F05 Filter | F05-01–06 | 6 | Batas inklusif, RAM, penyimpanan, merek, satu sisi dan nol |
| F08 Scanner | F08-01–05 | 5 | Format, Luhn, TAC lokal serta data simulasi |
| F09 Price Checker | F09-01–06 | 6 | Nama model kosong, 1, 2, 80, 81 karakter dan model biasa |
| F10 Smart Matching | F10-01–05 | 5 | Daftar kosong, skor per ID, cadangan, merek dan perangkat gaming |

Setiap tes menyiapkan data (Arrange), menjalankan fungsi atau handler asli (Act), dan membandingkan nilai yang dapat diamati (Assert). Stub mengendalikan respons Turnstile, Supabase, layanan IMEI dan AI. Spy mengamati jumlah panggilan serta argumen. Tes memakai proses terpisah agar pengganti modul tidak bocor antarberkas.

Logika pencarian dan filter dipindahkan dari useMemo ke filterAndSortDevices tanpa mengganti aturannya. F01-07 menguji batas enam karakter di API login. Form login memiliki aturan tersendiri. F03-05–07 memeriksa validator email secara terpisah. F09-03 mengirim model 81 karakter langsung ke API, sedangkan UI membatasi masukan menjadi 80 karakter.

F10-03 memeriksa urutan dan skor cadangan. Diagnostik menampilkan jumlah produk yang melampaui anggaran. Memprioritaskan barang yang sesuai dan membuang barang yang melebihi batas adalah dua syarat berbeda. Tes ini tidak menutup INC-APP-004 atau menggantikan uji melalui antarmuka.
