/**
 * ============================================================================
 * KODE SISTEM : SYS-MTsNY-2026-MOD01-DATA-V5
 * NAMA FILE   : data_portal.js
 * PERAN       : PUSAT KONTROL DATA & KONFIGURASI PORTAL UJIAN (EDITABLE)
 * INSTANSI    : MTs NURUL YAQIN TANJUNG ATAP
 * ============================================================================
 * PETUNJUK PENGGUNAAN:
 * 1. Letakkan file ini dalam SATU FOLDER yang sama dengan index.html dan
 *    backup_engine.js.
 * 2. Anda bebas mengubah nama guru, password, mapel, kelas, alamat kop surat,
 *    URL server, maupun pengaturan simulasi & backup di file ini.
 * ============================================================================
 */

window.PORTAL_CONFIG = {
  // Penanda Integritas Sistem (Jangan ubah kode ini agar sinkron dengan index.html & backup_engine.js)
  SYSTEM_SIGNATURE: "SYS-MTsNY-2026-V4-LOCKED",
  MODULE_CODE: "MOD01-DATA-CONFIG-V5",

  // 1. IDENTITAS MADRASAH & KOP SURAT RESMI
  madrasah: {
    kementerian: "KEMENTERIAN AGAMA",
    yayasan: "YAYASAN PENDIDIKAN NURUL YAQIN TANJUNG ATAP",
    pesantren: "PONDOK PESANTREN NURUL YAQIN TANJUNG ATAP",
    namaSekolah: "MTs Nurul Yaqin",
    namaResmiLengkap: "MADRASAH TSANAWIYAH (MTs)",
    akreditasi: "AKREDITASI B",
    alamatSingkat: "Jl. Merdeka Km. 55 Tanjung Batu Ogan Ilir Sumatera Selatan 30664",
    alamatLengkapKop: "Alamat : Jl Merdeka Km. 55 Kelurahan Tanjung Batu Timur Kecamatan Tanjung Batu<br>Kabupaten Ogan Ilir Kode Pos 30664 Telp. (0712) 360196",
    nsm: "121216100003",
    npsn: "10648763",
    kepalaMadrasah: "Dr. Istifada Rosyad, MM",
    kotaTtd: "Tanjung Batu",
    bulanTahunTtd: "November 2026",
    judulUjian: "UJIAN AKHIR SEMESTER (UAS) GAZAL",
    judulUjianSingkat: "UJIAN AKHIR SEMESTER GAZAL (UAS) MTs",
    tahunPelajaran: "2026 / 2027",
    tahunPelajaranStrip: "2026-2027"
  },

  // 2. LOGO MADRASAH & KEMENAG
  logo: {
    kemenag: "https://drive.google.com/thumbnail?id=1sQAvuz03dOFJuGfpvuFFj603EXp_v9zp&sz=w1000",
    sekolah: "https://drive.google.com/thumbnail?id=1-4GC_cF4mofh8pN_q-du-QRTuEBNZzHr&sz=w1000"
  },

  // 3. KONEKSI SERVER & JALUR 3-WAY BACKUP OTOMATIS (DRIVE, CLOUD, GITHUB)
  server: {
    // Jalur 1: URL Google Apps Script Utama (Bank Soal + Rekap Nilai Utama)
    primaryAppsScriptUrl: "https://script.google.com/macros/s/AKfycbxde6YSeHz66scWZ1oDMlILkFPedUAQcUktpR2f85X5cEkP2WD_lWlqVNXucpYLfYWK/exec",

    // Jalur 2: URL Google Drive Cadangan / Cloud Mirror (Opsional)
    secondaryDriveMirrorUrl: "",

    // Jalur 3: Endpoint Webhook / Apps Script Bridge ke GitHub (Opsional)
    githubBackupBridgeUrl: "",

    // Informasi Repositori GitHub
    githubRepoInfo: {
      owner: "darulmuttaqien28-commits",
      repo: "ujian_online_mts",
      branch: "main",
      backupFolder: "backup_ujian_2026"
    },

    // Password default yang tertanam di file HTML mandiri hasil generator
    generatorFilePass: "uas@2026"
  },

  // 4. PENGATURAN STANDAR UJIAN, MODE SIMULASI & KEAMANAN
  examDefaults: {
    kkm: 70,
    durasiMenit: 60,
    maxSoalTampil: 50,
    maxPelanggaranTab: 3,
    autoSyncIntervalDetik: 30,

    // Pengaturan Mode Simulasi Otomatis (Aktif selama jadwal resmi belum disusun Admin)
    simulasi: {
      aktifJikaBelumAdaJadwal: true,
      maxSoalSimulasi: 10,
      durasiSimulasiMenit: 20,
      simpanRekapSimulasiKeServer: false, // false = tidak mengotori rekap nilai UAS resmi
      judulBanner: "MODE SIMULASI & UJI COBA PERANGKAT (AKSES TERBATAS 10 SOAL)",
      keteranganBanner: "Jadwal ujian resmi untuk mata pelajaran dan kelas ini belum disusun oleh Panitia/Admin Ujian. Sistem otomatis mengunci akses ke <b>Mode Simulasi (maksimal 10 soal acak)</b> untuk latihan. Nilai simulasi tidak mengunci NIS Anda untuk ujian resmi nanti."
    }
  },

  // 5. DAFTAR ROMBEL KELAS SISWA & TINGKAT KELAS
  kelasSiswa: ["7.1", "7.2", "8.1", "8.2", "9"],
  tingkatKelas: ["7", "8", "9"],

  // 6. DAFTAR SELURUH MATA PELAJARAN MTs
  daftarMapel: [
    "Bahasa Indonesia",
    "Matematika",
    "Bahasa Inggris",
    "Bahasa Arab",
    "Al-Qur'an Hadits",
    "Fiqih",
    "SKI",
    "IPS",
    "IPA",
    "PPKn",
    "Akidah Akhlak",
    "Seni Budaya",
    "PJOK",
    "BTQ"
  ],

  // 7. DATA AKUN GURU, PASSWORD, & HAK AKSES MAPEL/KELAS
  daftarGuru: {
    "Admin / Proktor Ujian (Pengelola Portal)": {
      pass: "admin@2026",
      isAdmin: true,
      mapelMTs: [
        "Bahasa Indonesia", "Matematika", "Bahasa Inggris", "Bahasa Arab",
        "Al-Qur'an Hadits", "Fiqih", "SKI", "IPS", "IPA", "PPKn",
        "Akidah Akhlak", "Seni Budaya", "PJOK", "BTQ"
      ],
      kelasAllowed: ["7", "8", "9"]
    },
    "Herwanah, S.Pd": {
      pass: "indo@2026",
      mapelMTs: ["Bahasa Indonesia"],
      kelasAllowed: ["7", "8", "9"]
    },
    "Miftahul Jannah, S.Pd": {
      pass: "mtk@2026",
      mapelMTs: ["Matematika"],
      kelasAllowed: ["7", "8", "9"]
    },
    "Yuharman, S.Pd": {
      pass: "inggris@2026",
      mapelMTs: ["Bahasa Inggris"],
      kelasAllowed: ["7", "8", "9"]
    },
    "Muallimin, S.PdI": {
      pass: "arab@2026",
      mapelMTs: ["Bahasa Arab", "Al-Qur'an Hadits", "Fiqih"],
      kelasAllowed: ["7", "8", "9"]
    },
    "M. Rizal, S.Hum": {
      pass: "ski@2026",
      mapelMTs: ["SKI"],
      kelasAllowed: ["7", "8", "9"]
    },
    "Drs. Soryanto": {
      pass: "ips@2026",
      mapelMTs: ["IPS"],
      kelasAllowed: ["7", "8", "9"]
    },
    "Fathonah Izzatillah, S.Pd": {
      pass: "ipa@2026",
      mapelMTs: ["IPA"],
      kelasAllowed: ["7", "8", "9"]
    },
    "Stevi Dwi Anggraini, S.Pd": {
      pass: "ppkn@2026",
      mapelMTs: ["PPKn", "Akidah Akhlak"],
      kelasAllowed: ["7", "8", "9"]
    },
    "Suaibatul Aslamiah, S.Pd": {
      pass: "seni@2026",
      mapelMTs: ["Seni Budaya"],
      kelasAllowed: ["7", "8", "9"]
    },
    "Gunadi, S.Pd": {
      pass: "pjok@2026",
      mapelMTs: ["PJOK"],
      kelasAllowed: ["7", "8", "9"]
    },
    "Lisdaini": {
      pass: "btq89@2026",
      mapelMTs: ["BTQ"],
      kelasAllowed: ["8", "9"]
    },
    "Ardini": {
      pass: "btq7@2026",
      mapelMTs: ["BTQ"],
      kelasAllowed: ["7"]
    }
  },

  // 8. KUTIPAN HADITS & PESAN MOTIVASI DI HALAMAN DEPAN
  kutipanIslami: {
    siswa: {
      arti: "Barang siapa yang menipu (berbuat curang), maka ia tidak termasuk golongan kami.",
      perawi: "HR. Muslim No. 101",
      pesan: "Kerjakan ujian dengan jujur dan percaya diri. Hasil terbaik lahir dari usaha sendiri yang diberkahi Allah SWT."
    },
    guru: {
      arab: "&#1605;&#1614;&#1606;&#1618; &#1587;&#1614;&#1604;&#1614;&#1603;&#1614; &#1591;&#1614;&#1585;&#1616;&#1610;&#1602;&#1611;&#1575; &#1610;&#1614;&#1604;&#1618;&#1578;&#1614;&#1605;&#1616;&#1587;&#1615; &#1601;&#1616;&#1610;&#1607;&#1616; &#1593;&#1616;&#1604;&#1618;&#1605;&#1611;&#1575; &#1587;&#1614;&#1607;&#1617;&#1614;&#1604;&#1614; &#1575;&#1604;&#1604;&#1617;&#1607;&#1615; &#1604;&#1614;&#1607;&#1615; &#1576;&#1616;&#1607;&#1616; &#1591;&#1614;&#1585;&#1616;&#1610;&#1602;&#1611;&#1575; &#1573;&#1616;&#1604;&#1614;&#1609; &#1575;&#1604;&#1618;&#1580;&#1614;&#1606;&#1617;&#1614;&#1577;&#1616;",
      arti: "Barang siapa menempuh suatu jalan untuk menuntut ilmu, maka Allah akan memudahkan baginya jalan menuju surga.",
      perawi: "HR. Muslim No. 2699",
      hikmah: "Ilmu itu bukan yang dihafal, melainkan yang memberi manfaat. Mendidik satu generasi dengan kejujuran dan ilmu adalah amal jariyah yang tak pernah terputus.",
      tokoh: "Imam Asy-Syafi'i"
    }
  }
};
