/* =====================================================================
 * hal-bantuan.js — v2.5.0: menu Bantuan untuk staf.
 * Panduan singkat per pekerjaan, disaring menurut peran, bisa dicari.
 * Panitia membukanya dari Meja Resepsionis (jendela), karena tidak punya menu.
 * Label tombol ditulis persis seperti di layar. Bila label di halaman berubah, ubah juga di sini.
 * Penulisan: **tebal** untuk tombol/menu.
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var U = W.UIX, e = U.e;
  var OP = ['OPERATIONAL'], RM = ['RM'], DIR = ['DIREKTUR'], PAN = ['PANITIA'], OPRM = OP.concat(RM), OPDIR = OP.concat(DIR), OPPAN = OP.concat(PAN), STAF = OP.concat(RM, DIR), SEMUA = STAF.concat(PAN);
  /* id, kelompok, judul, ikon, peran, ringkas, langkah[], tips[], buka: [alamat, label], kata: kata cari tambahan */
  var TOPIK = [
    /* ---------- mulai ---------- */
    { id: 'mulai', kel: 'Mulai', judul: 'Mengenal aplikasi', ikon: 'house', peran: STAF, ringkas: 'Cara berpindah menu, mencari orang, dan mengatur tampilan.',
      langkah: ['Menu ada di sebelah kiri. Di HP, tekan **Lainnya** di bagian bawah untuk melihat semua menu.', 'Cari jamaah, grup, atau menu dengan ikon kaca pembesar di atas (di laptop: **Ctrl + K**), lalu ketik minimal 2 huruf.', 'Tekan inisial nama Anda di kanan atas untuk mengganti tema terang atau gelap, mengganti password, dan keluar.', 'Data diperbarui otomatis setiap ±20 detik. Untuk memuat ulang semuanya, pilih **Muat ulang semua data** di menu akun yang sama.'],
      tips: ['Menu yang tampil berbeda untuk setiap peran. Bila sebuah menu tidak terlihat, peran Anda memang tidak memakainya.'], buka: ['#/beranda', 'Buka Beranda'], kata: 'navigasi cari tema gelap terang menu' },
    { id: 'masuk', kel: 'Mulai', judul: 'Masuk, password, dan keluar otomatis', ikon: 'log-in', peran: SEMUA, ringkas: 'Masuk dengan username atau akun Google, dan kenapa aplikasi bisa keluar sendiri.',
      langkah: ['Isi **Username** dan **Password** dari admin. Password sementara wajib diganti saat pertama kali masuk.', 'Bila ada tombol Google di halaman masuk, pilih akun Google yang emailnya sudah didaftarkan admin.', 'Password salah 5 kali: akun terkunci 15 menit. Lupa password: minta admin menekan **Reset password**.', 'Aplikasi keluar sendiri bila lama tidak dipakai. Satu menit sebelumnya muncul pertanyaan **Masih di sini?**; tekan **Tetap masuk** untuk melanjutkan.'],
      tips: ['Setiap kali keluar, salinan data jamaah di perangkat itu dihapus. Ini melindungi data bila laptop atau HP dipinjam orang lain.', 'Jangan memakai satu akun untuk beberapa orang, supaya catatan di Log Aktivitas jelas.'], kata: 'login google email password lupa kunci sesi berakhir logout' },
    { id: 'pasang', kel: 'Mulai', judul: 'Memasang aplikasi di HP atau laptop', ikon: 'smartphone', peran: SEMUA, ringkas: 'Supaya terbuka dari ikon seperti aplikasi biasa, tanpa Play Store.',
      langkah: ['Android: buka alamat aplikasi di **Chrome** → menu titik tiga → **Instal aplikasi** atau **Tambahkan ke layar utama**.', 'iPhone: buka di **Safari** → tombol Bagikan → **Tambahkan ke Layar Utama**.', 'Laptop: tekan inisial nama di kanan atas → **Pasang aplikasi di perangkat**.'], kata: 'install pwa layar utama ikon' },

    /* ---------- jamaah ---------- */
    { id: 'jamaah', kel: 'Jamaah & grup', judul: 'Menambah dan mengubah data jamaah', ikon: 'user-plus', peran: OP, ringkas: 'Satu orang cukup satu profil, walau berangkat berkali-kali.',
      langkah: ['Buka **Data Jamaah** → **Tambah jamaah**. Isi nama dan data yang ada, sisanya bisa menyusul.', 'Untuk mengubah, pilih orangnya lalu tekan **Ubah data**.', 'Hubungkan suami, istri, atau anak di tab **Keluarga** → **Tautkan keluarga**.', 'Bila satu orang tercatat dua kali, buka profil yang benar → **Tindakan lain** → **Gabungkan profil ganda**.'],
      tips: ['NIK dan nomor paspor tidak boleh sama dengan orang lain. Aplikasi menolak bila sudah dipakai.', 'Label Taburah, DP, Alumni, Taklim, dan Agen dipakai untuk menyaring di submenu Data Jamaah.'], buka: ['#/jamaah', 'Buka Data Jamaah'], kata: 'profil tambah ubah ganda gabung keluarga' },
    { id: 'lihat-jamaah', kel: 'Jamaah & grup', judul: 'Mencari dan membaca data jamaah', ikon: 'users', peran: RM.concat(DIR), ringkas: 'Menemukan orang dengan cepat dan membaca rinciannya.',
      langkah: ['Buka **Data Jamaah**, lalu ketik nama, nomor HP, atau ID di kolom cari.', 'Pakai **Saring** untuk menampilkan kelompok tertentu, misalnya yang datanya belum lengkap.', 'Pilih satu nama untuk melihat kontak, keluarga, riwayat keberangkatan, dan catatannya.', 'Tekan **WhatsApp** untuk membuka percakapan dengan sapaan yang sudah disiapkan.'], buka: ['#/jamaah', 'Buka Data Jamaah'], kata: 'cari saring filter whatsapp' },
    { id: 'berkas', kel: 'Jamaah & grup', judul: 'Mengunggah KTP, KK, dan paspor', ikon: 'folder', peran: OP, ringkas: 'Berkas tersimpan di Google Drive kantor dan hanya bisa dibuka lewat akun staf.',
      langkah: ['Buka profil jamaah → tab **Berkas**.', 'Tekan **Unggah**, atau ikon kamera untuk memotret langsung dari HP. Ukuran paling besar 10 MB.', 'Mengganti berkas tidak menghapus yang lama. Versi sebelumnya pindah ke bagian **Versi lama**.', 'Bila berkas orang lain salah terunggah: ganti dengan yang benar, lalu di **Versi lama** tekan ikon tempat sampah untuk menghapusnya permanen.'],
      tips: ['Centang **Ada tanpa berkas** bila dokumen aslinya sudah di kantor tetapi belum difoto.'], kata: 'ktp kk paspor foto unggah upload drive versi lama hapus' },
    { id: 'kontak', kel: 'Jamaah & grup', judul: 'Melengkapi nomor HP dan foto dari Google Kontak', ikon: 'contact-round', peran: OPRM, ringkas: 'Mencocokkan nama jamaah dengan Google Kontak kantor, termasuk kontak yang hanya punya foto.',
      langkah: ['Di Google Kontak, pastikan kontaknya berlabel **Alumni Jamaah Umrah** atau label keberangkatan, misalnya 2024-SEP. Kontak tanpa label tidak terbaca.', 'Buka **Cocokkan Kontak** → **Ambil dari Google Kontak**.', 'Tab **Cocok** berisi nama yang sama persis. Tanda **Nomor HP** dan **Foto** menunjukkan apa yang akan diisi. Hapus centang yang keliru, lalu tekan **Setujui**.', 'Tab **Mirip** berisi nama yang hampir sama. Bandingkan fotonya, pilih kandidat yang benar, lalu setujui.', 'Di tab **Tidak ditemukan**, tekan **Cari di kontak** untuk mencari dengan nama panggilan.'],
      tips: ['Nomor dan foto yang sudah ada tidak ditimpa. Google Kontak hanya dibaca, tidak pernah diubah.', 'Foto di Google Kontak baru saja diganti? Admin menekan **Sinkron foto**. Foto yang diunggah manual tetap dipakai.', 'Relationship Manager hanya melengkapi nomor HP. Foto dilengkapi oleh Operational.'], buka: ['#/kontak', 'Buka Cocokkan Kontak'], kata: 'google contact foto nomor hp tanpa nomor sinkron' },
    { id: 'impor', kel: 'Jamaah & grup', judul: 'Memasukkan data dari Excel', ikon: 'file-up', peran: OP, ringkas: 'Aplikasi memilah dulu, baru menyimpan setelah Anda setuju.',
      langkah: ['Buka **Impor Data** → **Pilih berkas**.', 'Periksa pasangan kolomnya, lalu pilih grup tujuannya.', 'Lihat hasil pemilahan: **Baru**, **Sudah ada**, **Berbeda**, dan **Perlu dicek**. Untuk yang berbeda, pilih nilai yang benar.', 'Setujui untuk menyimpan. Baris yang meragukan ditahan di **Perlu Dicek**, bukan dibuang.'],
      tips: ['Salah impor? Buka **Riwayat impor** lalu tekan **Batalkan impor**. Data yang sudah diubah sesudahnya tidak ikut dibatalkan.'], buka: ['#/impor', 'Buka Impor Data'], kata: 'excel xlsx unggah manifest batalkan' },
    { id: 'cek', kel: 'Jamaah & grup', judul: 'Menyelesaikan temuan di Perlu Dicek', ikon: 'list-checks', peran: OPDIR, ringkas: 'Daftar data yang salah atau belum lengkap, diurutkan dari yang paling penting.',
      langkah: ['Buka **Perlu Dicek** dan mulai dari pil **Penting**.', 'Baca **Cara memeriksa**, lalu bandingkan dengan dokumen aslinya.', 'Operational memperbaiki isian lalu menekan **Simpan & tandai selesai**.', 'Bila datanya ternyata sudah benar, tekan **Tandai selesai**.'], buka: ['#/cek', 'Buka Perlu Dicek'], kata: 'temuan nik paspor salah' },
    { id: 'grup', kel: 'Jamaah & grup', judul: 'Mengelola grup keberangkatan', ikon: 'plane-takeoff', peran: OPDIR, ringkas: 'Peserta, kamar, dokumen perjalanan, dan manifest dalam satu tempat.',
      langkah: ['Buka **Grup Keberangkatan** → **Grup baru**, isi tanggal, paket, maskapai, dan hotel.', 'Di dalam grup, tekan **Tambah peserta**. Bisa memilih beberapa orang sekaligus.', 'Tab **Manifest** menyediakan manifest umum, visa, dan maskapai. Kolom yang belum lengkap disebutkan sebelum diunduh.', 'Simpan tiket, visa, dan dokumen lain di tab **Arsip dokumen**.'],
      tips: ['Direktur bisa melihat dan mengunduh, tetapi tidak mengubah.', 'Mengeluarkan peserta dari grup tidak menghapus profilnya.'], buka: ['#/grup', 'Buka Grup Keberangkatan'], kata: 'manifest visa siskopatuh maskapai kamar peserta' },
    { id: 'hapus', kel: 'Jamaah & grup', judul: 'Mengarsipkan atau menghapus permanen', ikon: 'archive', peran: OP, ringkas: 'Arsip hanya menyembunyikan. Hapus permanen tidak bisa dikembalikan.',
      langkah: ['Untuk menyembunyikan seseorang, tekan **Arsipkan** di profilnya. Bisa dipulihkan kapan saja.', 'Untuk data yang salah input atau diminta dihapus oleh jamaahnya, pilih **Tindakan lain** → **Hapus profil permanen**.', 'Hapus permanen membersihkan profil, berkas di Google Drive beserta versi lamanya, dan isi datanya di Log Aktivitas.', 'Yang tersisa hanya catatan siapa yang menghapus, kapan, dan ID-nya.'],
      tips: ['Cadangan harian menyimpan 14 salinan. Data yang dihapus hilang dari cadangan setelah ±14 hari.', 'Penghapusan sebelum versi 2.5.0 bisa dibersihkan di **Pengaturan** → **Login & keamanan** → **Periksa penghapusan lama**.'], kata: 'delete hapus data pribadi uu pdp arsip' },

    /* ---------- follow up ---------- */
    { id: 'followup', kel: 'Follow up & ucapan', judul: 'Mencatat follow up', ikon: 'phone-call', peran: OPRM, ringkas: 'Catat setiap kali menghubungi, supaya tidak ada yang terlewat atau dihubungi dua kali.',
      langkah: ['Buka **Follow Up** → tab **Agenda** untuk melihat siapa yang perlu dihubungi hari ini.', 'Tekan **WhatsApp**, pilih template pesan, lalu kirim dari WhatsApp Anda.', 'Kembali ke aplikasi, catat hasilnya: **Sudah dihubungi**, **Bersedia**, atau **Menolak / menunda**. Isi **Jadwal berikutnya** bila perlu dihubungi lagi.', 'Bila bersedia menjadi anggota, tekan **Ajukan aktivasi**. Operational yang memverifikasi.'],
      tips: ['Tab **Tahapan** menunjukkan posisi setiap orang, dan tab **Laporan** menghitung pencapaian bulan ini.'], buka: ['#/followup', 'Buka Follow Up'], kata: 'crm rm hubungi whatsapp jadwal target' },
    { id: 'prospek', kel: 'Follow up & ucapan', judul: 'Cold Prospek', ikon: 'user-search', peran: OPRM, ringkas: 'Calon yang belum menjadi jamaah, terpisah dari Data Jamaah.',
      langkah: ['Buka **Cold Prospek** → **Prospek** untuk menambah satu orang, atau **Impor Excel** untuk banyak orang.', 'Hubungi dan catat hasilnya seperti follow up biasa.', 'Setelah sepakat, tekan **Jadikan jamaah**. Datanya pindah ke Data Jamaah tanpa diketik ulang.'], buka: ['#/prospek', 'Buka Cold Prospek'], kata: 'calon leads database mentah' },
    { id: 'ultah', kel: 'Follow up & ucapan', judul: 'Ucapan ulang tahun', ikon: 'cake', peran: STAF, ringkas: 'Melihat yang berulang tahun dan mengirim ucapan.',
      langkah: ['Buka **Ulang Tahun**. Hari yang berisi ulang tahun ditandai di kalender.', 'Tekan **WhatsApp** pada orangnya. Pesan ucapan sudah terisi dan bisa diubah sebelum dikirim.', 'Supaya terkirim otomatis setiap hari, admin menyalakannya di **Pengaturan** → **Ulang Tahun otomatis**. Ini membutuhkan token Fonnte.'], buka: ['#/ultah', 'Buka Ulang Tahun'], kata: 'milad ucapan otomatis fonnte' },

    /* ---------- keanggotaan ---------- */
    { id: 'anggota', kel: 'Keanggotaan & kartu', judul: 'Mengaktifkan Shahib Membership dan Travelpreneur', ikon: 'id-card', peran: OP, ringkas: 'Nomor anggota dibuat otomatis dan berurutan.',
      langkah: ['Pengajuan dari Relationship Manager atau formulir muncul di **Verifikasi**. Periksa datanya, lalu tekan **Setujui & aktifkan**.', 'Untuk mengaktifkan langsung, buka **Shahib Membership** atau **Shahib Travelpreneur** → **Aktifkan**, lalu pilih orangnya.', 'Anggota Membership yang naik jenjang: buka orangnya → **Ubah ke Travelpreneur**.', 'Akun portal dibuat dengan **Buat akun portal**. Password sementaranya dikirim lewat WhatsApp.'],
      tips: ['Anggota lama yang banyak bisa dimasukkan lewat ikon titik tiga → **Aktivasi massal dari Excel**.'], buka: ['#/anggota/membership', 'Buka Shahib Membership'], kata: 'member aktivasi verifikasi portal password' },
    { id: 'desain-kartu', kel: 'Keanggotaan & kartu', judul: 'Dua desain kartu dan mencetaknya', ikon: 'images', peran: OP, ringkas: 'Shahib Membership dan Shahib Travelpreneur punya desain masing-masing.',
      langkah: ['Buka **Pengaturan** → **Kartu Anggota**, lalu pilih **Shahib Membership** atau **Shahib Travelpreneur**.', 'Siapkan gambar depan dan belakang ukuran 85×54 mm, minimal 300 dpi (1004×638 piksel), tanpa garis potong.', 'Unggah **Versi bertanda**, yaitu desain dengan kotak magenta #FF00FF untuk nomor dan cyan #00FFFF untuk QR. Aplikasi membaca posisinya.', 'Unggah **Versi bersih** tanpa kotak itu, atur hurufnya, lalu tekan **Simpan posisi & huruf**.', 'Mencetak satu kartu: buka anggotanya → **Unduh ID Card** atau **Cetak**. Mencetak banyak: ikon titik tiga → **Cetak kartu massal (A4)**.'],
      tips: ['Selama desain Travelpreneur belum lengkap, kartunya memakai desain Membership.', 'Kartu dicetak dari menu Shahib Membership dan Shahib Travelpreneur secara terpisah, jadi desainnya tidak tercampur.'], buka: ['#/pengaturan/kartu', 'Buka Kartu Anggota'], kata: 'template id card cetak membership travelpreneur qr' },
    { id: 'magic-link', kel: 'Keanggotaan & kartu', judul: 'Magic link untuk membuka portal', ikon: 'link', peran: OP, ringkas: 'Tautan pribadi supaya anggota masuk portal tanpa mengetik password.',
      langkah: ['Buka anggotanya → panel **Magic link & kartu NFC** → **Buat magic link**.', 'Tekan **Kirim WhatsApp**, atau **Salin tautan** untuk mengirimnya sendiri.', 'Untuk semua anggota sekaligus: ikon titik tiga di atas daftar → **Buat magic link untuk semua**.', 'Bila tautan bocor atau kartu hilang, buka titik tiga di panel itu → **Ganti tautan** atau **Cabut tautan & kartu**. Yang lama langsung tidak berlaku.'],
      tips: ['Lewat tautan, anggota bisa melihat kartu, poin, dan tugas. Data pribadi dan ganti password tetap meminta password.', 'Tautan ini milik satu orang. Jangan dikirim ke grup.'], kata: 'tautan link portal tanpa password bocor hilang ganti cabut' },
    { id: 'kartu-nfc', kel: 'Keanggotaan & kartu', judul: 'Mengisi kartu NFC dengan NFC Tools', ikon: 'nfc', peran: OP, ringkas: 'Satu kartu untuk dua kegunaan: membuka portal di HP anggota, dan absen majelis di HP panitia.',
      langkah: ['Pasang **NFC Tools** (pembuat: wakdev) dari Play Store di HP Android yang punya NFC, lalu nyalakan NFC di HP itu.', 'Di HP yang sama, buka anggotanya → panel **Magic link & kartu NFC** → **Isi kartu NFC** → **Salin tautan kartu**. Tombol ini berbeda dari **Salin tautan**: yang ini khusus untuk kartu.', 'Di NFC Tools buka tab **TULIS**. Hapus rekaman yang masih ada di daftar, tambahkan rekaman baru **URL / URI**, lalu tempel tautannya.', 'Tekan **Tulis**, tempelkan kartu ke belakang HP, tahan sampai muncul tanda berhasil.', 'Tutup NFC Tools, lalu tempelkan kartunya sekali lagi. Portal orang yang benar harus terbuka. Status kartunya berubah menjadi **Aktif** dengan sendirinya.', 'Untuk banyak kartu: ikon titik tiga di atas daftar anggota → **Isi kartu NFC berurutan**. Aplikasi menampilkan anggota satu per satu.'],
      tips: ['**Pastikan hanya ada satu rekaman.** Bila rekaman orang sebelumnya tertinggal, kartu akan membuka portal orang lain.', '**Jangan mengunci kartu** (hanya-baca), supaya bisa ditulis ulang.', 'Jenis kartu bisa dilihat di tab BACA. **NTAG213/215/216** terbaca di hampir semua HP ber-NFC. **Mifare Classic 1K** muat dan bisa dipakai, tetapi hanya terbaca di sebagian HP Android dan belum tentu di iPhone. Coba di beberapa HP dulu sebelum memesan banyak.'], buka: ['#/pengaturan/magiclink', 'Buka Magic Link & NFC'], kata: 'nfc tools wakdev ntag mifare tap tempel tulis kartu' },
    { id: 'setoran', kel: 'Keanggotaan & kartu', judul: 'Mencatat setoran tabungan dan DP', ikon: 'wallet', peran: OP, ringkas: 'Catatan setoran jamaah Taburah dan DP, lengkap dengan bukti.',
      langkah: ['Buka **Setoran** → **Catat**, pilih orangnya, isi tanggal dan nominal, lalu lampirkan bukti bila ada.', 'Salah catat: buka setorannya → **Tindakan** → **Batalkan**, lalu tulis alasannya. Catatan yang dibatalkan tetap terlihat.', 'Setoran lama bisa dimasukkan lewat **Impor Excel**.'], buka: ['#/setoran', 'Buka Setoran'], kata: 'tabungan taburah dp uang bukti' },

    /* ---------- majelis ---------- */
    { id: 'agenda', kel: 'Majelis Taklim', judul: 'Membuat agenda majelis', ikon: 'calendar-days', peran: OP, ringkas: 'Agenda tampil di beranda semua staf dan di portal anggota.',
      langkah: ['Buka **Agenda** → **Tambah Agenda**. Isi judul, tanggal, jam, lokasi, dan narasumber.', 'Tambahkan **Poster** dan **Materi** bila ada.', 'Untuk kajian pekanan, isi **Berulang** sekali saja. Agenda berikutnya dibuat otomatis.', 'Bila jamaah boleh absen sendiri, cetak **QR absensi** dan pasang di lokasi.'],
      tips: ['Poin hadir bisa dibedakan per event di isian **Poin hadir khusus** atau di menu **Poin per Event**.'], buka: ['#/majelis', 'Buka Agenda'], kata: 'kajian jadwal poster berulang qr' },
    { id: 'resepsi', kel: 'Majelis Taklim', judul: 'Bertugas di Meja Resepsionis', ikon: 'scan-line', peran: OPPAN, ringkas: 'Mencatat kehadiran dengan QR, kartu NFC, atau nama.',
      langkah: ['Buka **Meja Resepsionis**, lalu pilih agenda hari ini. Izinkan kamera bila diminta.', 'Arahkan kamera ke **QR di kartu** anggota. Hijau berarti tercatat, kuning berarti sudah absen, merah berarti tidak dikenal.', 'Kartu NFC: lihat panduan **Absen dengan tap kartu NFC**.', 'Lupa membawa kartu: tekan **Absen manual**, ketik minimal 3 huruf nama, nomor HP, atau kode, lalu ketuk orangnya.', 'Baru pertama kali datang: tekan **Peserta baru**, isi nama dan domisili. Nomor HP boleh dikosongkan.'],
      tips: ['Bila muncul "nama ini mirip dengan data yang sudah ada", pilih orangnya dari daftar supaya tidak tercatat dua kali.', 'Sinyal putus tetap bisa mencatat. Catatan tersimpan di HP dan terkirim sendiri saat sinyal kembali. Jangan menghapus data browser sebelum tulisan "menunggu dikirim" hilang.', 'Beberapa HP boleh bertugas bersamaan di agenda yang sama.'], buka: ['#/resepsi', 'Buka Meja Resepsionis'], kata: 'absen panitia scan kamera manual peserta baru sinyal offline' },
    { id: 'tap-kartu', kel: 'Majelis Taklim', judul: 'Absen dengan tap kartu NFC', ikon: 'nfc', peran: OPPAN, ringkas: 'Kartu yang sama membuka portal di HP anggota, dan mencatat hadir di HP panitia.',
      langkah: ['Pakai HP Android yang punya NFC. Nyalakan NFC di pengaturan HP, dan jadikan **Chrome** sebagai browser utama.', 'Masuk ke aplikasi di Chrome, lalu buka **Meja Resepsionis** dan pilih agendanya.', 'Tekan **Tap kartu NFC** sekali dan izinkan. Berikutnya pembaca menyala sendiri di HP itu.', 'Tempelkan kartu ke belakang HP. Nama yang hadir langsung tampil di layar.'],
      tips: ['Tombol **Tap kartu NFC** tidak muncul? Tetap bisa: selama Meja Resepsionis terbuka, tempelkan kartu. HP membuka halaman baru yang langsung mencatat hadir dan menampilkan namanya.', 'Kalau yang terbuka malah portal anggota, berarti Meja Resepsionis belum dibuka di browser itu, atau browser utamanya bukan Chrome.', 'Kartu tidak terbaca di HP itu: pindai **QR** di kartunya, atau pakai **Absen manual**.', 'Di HP anggota sendiri, kartu selalu membuka portal dan tidak mencatat hadir. Jadi tidak bisa absen dari rumah.'], buka: ['#/resepsi', 'Buka Meja Resepsionis'], kata: 'nfc tap tempel kartu hadir chrome' },
    { id: 'riwayat', kel: 'Majelis Taklim', judul: 'Riwayat, koreksi, dan laporan kehadiran', ikon: 'calendar-check', peran: OPDIR, ringkas: 'Memeriksa siapa yang hadir dan membuat laporannya.',
      langkah: ['Buka **Riwayat Agenda** dan pilih agendanya. Ada daftar **Hadir**, **Tidak hadir**, dan **Dibatalkan**.', 'Operational bisa menambah lewat **Absen manual** atau menekan **Batalkan kehadiran** bila salah catat.', 'Buka **Laporan Kehadiran** untuk rekap per periode, per agenda, atau per orang, lalu unduh **PDF ber-QR** atau **Unduh Excel**.'], buka: ['#/majelis/riwayat', 'Buka Riwayat Agenda'], kata: 'laporan rekap hadir tidak hadir pdf koreksi' },
    { id: 'impor-hadir', kel: 'Majelis Taklim', judul: 'Memasukkan absen lama dari Excel', ikon: 'file-up', peran: OP, ringkas: 'Untuk event sebelum aplikasi dipakai.',
      langkah: ['Buka **Impor Kehadiran Lama** → **Pilih berkas**. Boleh beberapa berkas sekaligus, satu sheet untuk satu event.', 'Periksa tanggal dan nama event yang terbaca.', 'Cocokkan nama yang mirip. Yang belum ada menjadi peserta Taklim baru.', 'Tentukan apakah hadirnya diberi poin, lalu simpan.'],
      tips: ['Boleh diulang. Kehadiran yang sudah tercatat tidak dobel.'], buka: ['#/majelis/impor', 'Buka Impor Kehadiran Lama'], kata: 'absen lama excel histori' },

    /* ---------- poin ---------- */
    { id: 'poin', kel: 'Poin & klaim', judul: 'Poin, tugas, dan klaim hadiah', ikon: 'award', peran: OP, ringkas: 'Dari mana poin berasal dan cara menyerahkan hadiahnya.',
      langkah: ['Poin hadir, setoran, dan mengajak orang masuk otomatis. Nilainya diatur di **Aturan & Periode Poin**.', 'Tugas dibuat di **Tugas Poin** → **Tambah tugas**. Kiriman anggota diperiksa di **Verifikasi Poin**.', 'Hadiah dibuat di **Katalog Klaim** → **Tambah hadiah**.', 'Klaim anggota masuk ke **Klaim Masuk**. Tekan **Setujui**, lalu ubah statusnya sampai **Selesai**. Bila ditolak, poinnya kembali.'],
      tips: ['Koreksi poin dilakukan di **Riwayat & Penyesuaian** → **Penyesuaian**, dengan alasan yang tercatat.'], buka: ['#/poin', 'Buka Ringkasan Poin'], kata: 'reward hadiah voucher leaderboard tugas' },

    /* ---------- laporan ---------- */
    { id: 'direktur', kel: 'Laporan', judul: 'Memantau untuk Direktur', ikon: 'layout-grid', peran: DIR, ringkas: 'Melihat semua data dan laporan tanpa bisa mengubahnya.',
      langkah: ['**Ringkasan** menampilkan keberangkatan terdekat, jumlah jamaah, dan kelengkapan data. Bisa dicetak atau diunduh.', '**Kinerja Tim** membandingkan pencapaian Relationship Manager dan Operational per periode.', '**Laporan Kehadiran** dan **Analitik** menunjukkan perkembangan majelis.', '**Log Aktivitas** mencatat siapa mengubah apa dan kapan.'], buka: ['#/ringkasan', 'Buka Ringkasan'], kata: 'dashboard statistik kinerja' },
    { id: 'monitoring', kel: 'Laporan', judul: 'Monitoring dan Log Aktivitas', ikon: 'gauge', peran: OPDIR, ringkas: 'Memastikan sistem sehat dan menelusuri perubahan data.',
      langkah: ['Buka **Monitoring** untuk melihat kecepatan, galat, sisa kuota Google, dan status cadangan harian.', 'Buka **Log Aktivitas** untuk mencari siapa yang mengubah sebuah data. Bisa disaring menurut pengguna atau tindakan.', 'Riwayat satu orang juga ada di profilnya, tab **Perubahan**.'], buka: ['#/monitoring', 'Buka Monitoring'], kata: 'galat error kuota backup cadangan log' },

    /* ---------- pengaturan ---------- */
    { id: 'pengguna', kel: 'Pengaturan', judul: 'Akun staf dan peran', ikon: 'users', peran: OP, ringkas: 'Setiap staf memakai akunnya sendiri sesuai tugasnya.',
      langkah: ['Buka **Pengaturan** → **Pengguna & peran** → **Tambah pengguna**. Password sementaranya tampil sekali, jadi langsung salin.', 'Pilih perannya: **Operational** mengelola semua data, **Relationship Manager** melayani Alumni dan Taklim, **Direktur** hanya melihat, dan **Panitia** hanya membuka Meja Resepsionis.', 'Staf berhenti atau tugas panitia selesai: tekan titik tiga → **Nonaktifkan**. Sesinya langsung berakhir.'], buka: ['#/pengaturan/pengguna', 'Buka Pengguna & peran'], kata: 'user akun reset password nonaktif panitia' },
    { id: 'login-google', kel: 'Pengaturan', judul: 'Menyalakan login Google untuk staf', ikon: 'lock', peran: OP, ringkas: 'Opsional. Staf masuk dengan akun Google, tanpa mengingat password aplikasi.',
      langkah: ['Buka **Pengaturan** → **Login & keamanan**, lalu ikuti **Cara mendapatkan Client ID**. Ini dikerjakan sekali saja.', 'Isi email Google setiap staf di **Pengguna & peran** → **Ubah nama, email & peran**.', 'Pilih **Username atau Google**, simpan, lalu coba masuk dengan akun Google Anda.', 'Setelah berhasil dan semua staf punya email, boleh diganti ke **Google saja**.'],
      tips: ['Akun Panitia dan akses darurat tetap memakai username, supaya kantor tidak terkunci di luar.', 'Batas waktu keluar otomatis diatur di halaman yang sama.'], buka: ['#/pengaturan/keamanan', 'Buka Login & keamanan'], kata: 'oauth client id email gmail workspace keluar otomatis idle' },

    /* ---------- kendala ---------- */
    { id: 'kendala', kel: 'Bila ada kendala', judul: 'Masalah yang sering terjadi', ikon: 'circle-help', peran: SEMUA, ringkas: 'Coba ini dulu sebelum menghubungi admin.',
      langkah: ['**Data terasa belum berubah.** Tunggu ±20 detik. Bila masih sama, muat ulang halamannya.', '**Tampilan masih versi lama.** Tutup aplikasi sepenuhnya lalu buka lagi. Di laptop tekan **Ctrl + Shift + R**.', '**"Server sedang memproses data lain".** Ada staf lain yang sedang menyimpan. Coba lagi beberapa detik kemudian.', '**Kamera tidak menyala.** Izinkan kamera untuk alamat aplikasi ini di pengaturan browser, lalu buka ulang halamannya.', '**Tiba-tiba diminta masuk lagi.** Sesi berakhir setelah 12 jam, atau aplikasi lama tidak dipakai. Data yang sudah tersimpan tetap aman.'],
      tips: ['Saat melapor ke admin, sebutkan halaman yang dibuka, tombol yang ditekan, dan pesan yang muncul. Tangkapan layar sangat membantu.'], kata: 'error gagal lambat kamera macet tidak bisa sesi' }
  ];
  var KEL = []; TOPIK.forEach(function (t) { if (KEL.indexOf(t.kel) < 0) KEL.push(t.kel); });

  function untuk(peran) { return TOPIK.filter(function (t) { return t.peran.indexOf(peran) > -1; }); }
  function tebal(s) { return e(s).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>'); }
  function cocok(t, q) { return !q || q.split(' ').every(function (k) { return W.Bersama.normTeks([t.judul, t.ringkas, t.kata, t.kel, t.langkah.join(' '), (t.tips || []).join(' ')].join(' ')).indexOf(k) > -1; }); }
  function isiTopik(t, tombol) {
    return '<p class="redup bt-ringkas">' + tebal(t.ringkas) + '</p><ol class="langkah-angka bt-langkah">' + t.langkah.map(function (x) { return '<li>' + tebal(x) + '</li>'; }).join('') + '</ol>' +
      (t.tips && t.tips.length ? '<div class="bt-tips"><h3>' + ikon('info', 'kecil') + 'Perlu diketahui</h3><ul>' + t.tips.map(function (x) { return '<li>' + tebal(x) + '</li>'; }).join('') + '</ul></div>' : '') +
      (tombol && t.buka ? '<a class="btn primer bt-buka" href="' + e(t.buka[0]) + '">' + e(t.buka[1]) + ikon('arrow-up-right', 'kecil') + '</a>' : '');
  }
  function hubungi() {
    return '<div class="bt-admin"><span>' + ikon('phone') + '</span><p>Masih bingung? Hubungi admin: <a class="tautan" href="https://wa.me/62811355567" target="_blank" rel="noopener">0811 355 567 (Admin 1)</a> atau <a class="tautan" href="https://wa.me/62811315446" target="_blank" rel="noopener">0811 315 446 (Admin 2)</a></p></div>';
  }
  function bolehBuka(t) { return !t.buka || !W.App || !App.izinHalaman[t.buka[0].slice(2).split('/')[0]] || App.izinHalaman[t.buka[0].slice(2).split('/')[0]].indexOf(Sesi.peran()) > -1; }

  MR.Router.daftar('bantuan', {
    judul: 'Bantuan',
    render: function (ctx) {
      var semua = untuk(Sesi.peran()), st = ctx.st, lebar = W.innerWidth > 840, id = ctx.arg[0] || '';
      if (id && !semua.some(function (t) { return t.id === id; })) id = '';
      ctx.el.innerHTML = '<div class="ruang' + (id ? ' ada-rincian' : '') + '" style="--lebar-daftar:340px"><section class="panel panel-daftar"><div class="panel-kepala"><h2>Bantuan</h2></div><div class="bt-cari"><div class="cari">' + ikon('search') + '<input type="search" data-f="q" placeholder="Cari: kartu, foto, absen…" aria-label="Cari panduan" value="' + e(st.q || '') + '" autocomplete="off"></div></div><div class="gulir" data-daftar></div></section><section class="panel panel-rincian" data-isi></section></div>';
      var wd = ctx.el.querySelector('[data-daftar]'), wi = ctx.el.querySelector('[data-isi]');
      function daftar() {
        var q = W.Bersama.normTeks(st.q || '').trim(), l = semua.filter(function (t) { return cocok(t, q); });
        wd.innerHTML = l.length ? KEL.map(function (k) { var x = l.filter(function (t) { return t.kel === k; }); return x.length ? '<h3 class="bt-kel">' + e(k) + '</h3>' + x.map(function (t) { return '<a class="mn bt-item" href="#/bantuan/' + t.id + '" data-topik="' + t.id + '">' + ikon(t.ikon) + '<span class="lbl">' + e(t.judul) + '</span>' + ikon('chevron-right', 'kecil') + '</a>'; }).join('') : ''; }).join('') : U.kosong('search', 'Tidak ditemukan', 'Coba kata lain, atau hubungi admin di bawah.') + hubungi();
        tandai();
      }
      function tandai() { wd.querySelectorAll('[data-topik]').forEach(function (a) { var on = a.getAttribute('data-topik') === ctx._id; a.classList.toggle('aktif', on); if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); }
      ctx._buka = function (x) {
        var t = semua.filter(function (y) { return y.id === x; })[0] || (W.innerWidth > 840 ? semua[0] : null); ctx._id = t ? t.id : ''; tandai();
        wi.innerHTML = t ? '<a class="btn kecil kembali-hp" href="#/bantuan" style="margin-bottom:12px">' + ikon('arrow-left') + 'Semua panduan</a><h1>' + e(t.judul) + '</h1>' + isiTopik(t, bolehBuka(t)) + hubungi() : '';
      };
      ctx._id = id || (lebar && semua[0] ? semua[0].id : ''); daftar(); ctx._buka(id);
      ctx.on('input', '[data-f=q]', function (el) { st.q = el.value; daftar(); });
    },
    perbarui: function (ctx) { var id = ctx.arg[0] || ''; ctx.el.querySelector('.ruang').classList.toggle('ada-rincian', !!id); ctx._buka(id); }
  });

  /* jendela bantuan (Meja Resepsionis): topik yang dibuka lebih dulu, sisanya terlipat */
  function modal(buka) {
    var l = untuk('PANITIA').slice().sort(function (a, b) { return (a.kel === 'Majelis Taklim' ? 0 : 1) - (b.kel === 'Majelis Taklim' ? 0 : 1); });
    MR.UI.modal({ judul: 'Bantuan', sub: 'Panduan bertugas di Meja Resepsionis', isi: '<div class="bt-lipat">' + l.map(function (t) { return '<details' + (t.id === buka ? ' open' : '') + '><summary>' + ikon(t.ikon) + '<span>' + e(t.judul) + '</span>' + ikon('chevron-down', 'kecil') + '</summary><div>' + isiTopik(t, false) + '</div></details>'; }).join('') + '</div>' + hubungi() });
  }
  W.Bantuan = { modal: modal, untuk: untuk, TOPIK: TOPIK };
})(window, document);
