# Setempat

Alat fail yang berjalan dalam pelayar. Fail anda tidak dimuat naik ke mana-mana pelayan, kecuali audio dalam alat **Buang Noise** yang dihantar ke Auphonic, dan skrip yang anda sendiri simpan ke Telegram.

![Tiga skrin Setempat: petak alat, buang latar, tag YouTube](docs/skrin.png)

## Apa yang boleh dibuat

- **Buang latar** daripada gambar, atau video hingga 20 saat. Latar boleh jadi lutsinar atau satu warna.
- **Video ke gambar.** Ambil gambar setiap 0,5, 1 atau 2 saat daripada video hingga 20 saat, dalam JPG, PNG atau WebP.
- **Teks ke .txt.** Tampal teks, beri nama dan simpan.
- **Thumbnail YouTube.** Latar kabur, teks Luckiest Guy dengan outline, shadow dan glow, dan screenshot app dalam tangan kiri, tangan kanan atau bingkai telefon. Kedudukan siap ada dalam `js/templat.js`. Setiap langkah boleh disimpan sebagai default.
- **Auto Sensor.** Crop screenshot, kemudian app membaca teksnya dalam pelayar dan mengaburkan atau membuang nama, no. IC, telefon, emel, alamat, no. akaun dan jumlah RM. Sentiasa semak hasilnya.
  Untuk video sehingga 3 minit, maklumat yang dijumpai dijejak pada setiap bingkai, jadi ia terus ditutup walaupun skrin diskrol.
- **Draf.** Thumbnail dan poster yang belum siap disimpan sendiri dalam pelayar, dan boleh disambung kemudian.
- **Jana Gambar.** Teks kepada gambar melalui Cloudflare Workers AI dalam akaun anda sendiri. Hanya arahan dan gambar rujukan (jika dipilih) dihantar. Kod penghubung ada dalam `pekerja-ai/`.
- **Rakam Suara.** Rakam voice over sambil membaca skrip yang bergerak, simpan sebagai WAV atau hantar ke Buang Noise. Skrip boleh disimpan dalam channel Telegram anda melalui penghubung Cloudflare (token bot sebagai rahsia `TELEGRAM_BOT`) dan diimport dalam Teks ke .txt.
- **Suara AI.** Teks kepada audio dengan [ElevenLabs](https://elevenlabs.io) melalui penghubung Cloudflare anda sendiri (rahsia `ELEVENLABS`). Intonasi boleh ditambah sebagai tag nada. Hasil disimpan sebagai WAV dalam pelayar.
- **Urus Konten.** Idea video dari Idea ke Rakam, Edit dan Siap, dengan tarikh siar, dalam paparan Minggu atau Papan. Setiap video boleh dituju ke YouTube, TikTok akaun 1 dan TikTok akaun 2, dan ikon pada kad ditekan untuk menanda yang sudah dipost. Tab Pendapatan merekod paid video dan referral, dengan jumlah mengikut bulan, tahun dan syarikat. Paparan Trend mengira link video YouTube mengikut kategori dan app. Dengan API key YouTube Data API v3 milik sendiri, views turut dijumlahkan; hanya ID video dihantar ke Google. Peringatan post menghantar notifikasi telefon melalui penghubung Cloudflare bila video terlewat dipost; penghubung hanya menyimpan alamat notifikasi device dan masanya. Bahagian Referral menyusun app mengikut referral reward. Diselaraskan satu demi satu video. Idea dari komen mengumpul soalan penonton daripada komen YouTube di Papan dan mencadangkan jawapan daripada balasan lama. Betulkan video di Trend mencari video yang masih guna info atau link lama dalam tajuk, description dan skrip; app tak mengubah apa-apa di YouTube.
- **Tetapan.** Status sambungan GitHub, Cloudflare dan Auphonic, serta versi app, di satu tempat.
- **Ikon 3D.** Ikon atau logo rata ditukar kepada objek 3D dalam pelayar dengan WebGL2, tanpa AI dan tanpa dihantar ke mana-mana. Bentuk (petak atau bulat), bucu, tebal, kilau dan sudut boleh dilaras. Versi AI ialah pilihan.
- **Invoice.** Buat, simpan dan muat turun invoice A4 dalam PDF. Maklumat perniagaan, pelanggan dan rekod disimpan dalam pelayar sahaja, dan boleh disandarkan ke fail. Invoice, templat, ikon dan tetapan juga boleh diselaraskan antara peranti melalui repo GitHub private anda sendiri.
- **Buang Noise.** Bersihkan voice over melalui [Auphonic](https://auphonic.com) dengan API key anda sendiri. Key disimpan dalam pelayar. Jika anda hidupkan Selaraskan sambungan, ia turut disimpan dalam repo private anda, dikunci dengan kata laluan selaras.
- **Description YouTube.** Susun tajuk, aplikasi, video berkaitan, link Shopee, link penutup dan hashtag menjadi description sedia tampal.
- **Tag YouTube.** Jana tag tutorial dan kewangan daripada tajuk video, kemudian salin satu tag atau semuanya. Tag boleh dibuang atau ditambah, dan tag saluran disimpan untuk setiap video. Jika Cloudflare disambung, kata kunci daripada tajuk dihantar untuk mengambil cadangan carian YouTube Malaysia semasa; jika tidak, tag dibina daripada tajuk sahaja.

Di Android, pasang app ini (**Install app**), kemudian kongsi gambar atau video dari galeri terus kepada Setempat.

## Had yang perlu tahu

- Kali pertama buang latar, pelayar memuat turun enjin dan model. Selepas itu alat ini boleh digunakan tanpa internet.
- Gambar guna model ISNet (47 MB, dimuat turun sekali). Video guna U²-Netp yang lebih kecil dan pantas. Latar satu warna, seperti skrin hijau, dibuang ikut warna tanpa model.
- Rambut halus mungkin tak terpotong kemas. Guna "Kemaskan dengan jari" untuk padam atau pulihkan bahagian gambar.
- Video lutsinar disimpan sebagai WebM dan tak disokong di Safari. Pilih warna latar untuk video yang nak dikongsi.
- Video diproses satu bingkai demi satu bingkai, kemudian disimpan pada kelajuan main biasa. Biarkan halaman terbuka.

## Privasi

Setempat tiada pelayan, akaun atau penjejak sendiri. Content Security Policy dalam `index.html` hanya membenarkan sambungan ke laman ini sendiri, ke jsDelivr (tempat enjin ONNX Runtime Web dimuat turun) dan ke Auphonic, yang menyimpan hasil audio di Amazon S3. Auphonic hanya dihubungi dalam alat Buang Noise selepas anda memasukkan API key. GitHub hanya dihubungi jika anda menyambungkan selaras; data dimampatkan dan dikunci (AES-GCM) dalam pelayar sebelum dihantar.

## Jalankan sendiri

Tiada langkah binaan. Hidangkan folder ini dengan mana-mana pelayan fail statik:

```
python3 -m http.server 8000
```

Untuk GitHub Pages: **Settings > Pages > Deploy from a branch > main > / (root)**.

Setiap kali mengemas kini app, tukar nilai dalam `versi.json`. App yang sedang terbuka akan memuat semula sendiri, atau menawarkan butang "Kemas kini" jika pengguna sedang membuat kerja. Jika menambah fail baharu, masukkan juga dalam senarai `FAIL` di `sw.js` dan naikkan `APP`.

---

## English

Setempat ("local" in Malay) is a set of file tools that run in your browser. Files are never uploaded, except audio in the Remove noise tool, which is sent to Auphonic with your own API key. Invoices, templates and settings can optionally be synced between devices through your own private GitHub repository; they are encrypted in the browser first.

- **Remove backgrounds** from images, or videos up to 20 seconds.
- **Turn video into images**, one every 0.5, 1 or 2 seconds.
- **Save pasted text** as a `.txt` file.
- **Generate YouTube tags** from a video title, and copy one or all of them.

There is no build step: serve the folder with any static file server. The first background removal downloads the engine and model; after that it works offline. Transparent video is saved as WebM and is not supported in Safari.

## Lesen / Licences

Kod app: [MIT](LICENSE).

| Bahagian | Lesen |
|---|---|
| Model [ISNet](https://github.com/xuebinqin/DIS) (`isnet-general-use`), format ONNX daripada rembg; berat ditukar kepada int8 untuk repo ini | Apache 2.0 (`model/LICENSE`) |
| Model [U²-Netp](https://github.com/xuebinqin/U-2-Net), format ONNX daripada [rembg](https://github.com/danielgatis/rembg) | Apache 2.0 (`model/LICENSE`) |
| [ONNX Runtime Web](https://github.com/microsoft/onnxruntime), dimuat dari jsDelivr | MIT |
| Fon [Schibsted Grotesk](https://github.com/schibsted/schibsted-grotesk) | SIL OFL 1.1 (`font/OFL.txt`) |
| Pembaca teks [Tesseract](https://github.com/tesseract-ocr/tesseract) melalui [tesseract.js-core](https://github.com/naptha/tesseract.js-core) 7.0.0 dan data bahasa `eng` (tessdata_fast) | Apache 2.0 (`ocr/LICENSE`) |
| Fon [Luckiest Guy](https://fonts.google.com/specimen/Luckiest+Guy) | Apache 2.0 (`font/LICENSE-LuckiestGuy.txt`) |
| Foto tangan (`gambar/tangan.webp`) | Dibekalkan oleh pemilik repo. Tidak termasuk dalam lesen MIT |
