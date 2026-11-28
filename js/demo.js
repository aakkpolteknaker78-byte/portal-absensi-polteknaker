/* demo.js — Mode Demo terisolasi: meniru seluruh endpoint backend di browser dengan data samaran.
 * Tidak ada panggilan ke server. 7 peran: Pengguna Baru, Mahasiswa, PJ Kelas, Dosen, Admin Prodi, Admin Akademik, Super Admin.
 * Perhitungan memakai hitung.js (berkas yang sama dengan Hitung.gs di server).
 */
(function (W) {
  'use strict';
  const KEY = 'pa_demo_db_v3';
  const ROLES = {
    BARU: { email: 'tamu.baru@gmail.com', label: 'Pengguna Baru' },
    MHS: { email: 'dimas.pratama@gmail.com', label: 'Mahasiswa' },
    PJ: { email: 'bella.safitri@gmail.com', label: 'PJ Kelas' },
    DOSEN: { email: 'rina.astuti@gmail.com', label: 'Dosen Pengampu' },
    PRODI: { email: 'admin.k3@gmail.com', label: 'Admin Prodi (K3)' },
    AKADEMIK: { email: 'admin.akademik@gmail.com', label: 'Admin Akademik' },
    SUPER: { email: 'alman.faluti@gmail.com', label: 'Super Admin' }
  };
  let rng = 42;
  const rand = () => { rng = (rng * 1103515245 + 12345) & 0x7fffffff; return rng / 0x7fffffff; };
  const pick = (a) => a[Math.floor(rand() * a.length)];
  const pad = (n) => String(n).padStart(2, '0');
  const isoTgl = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const isoWaktu = (d) => `${isoTgl(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  const uid = (p) => p + Math.random().toString(36).slice(2, 10).toUpperCase();
  const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

  function seed() {
    rng = 42;
    const now = new Date(), hariIni = HARI[now.getDay()];
    const db = { Pengaturan: {}, Kelas: [], Dosen: [], Mahasiswa: [], Peserta: [], PJ_Kelas: [], Admin: [], Pertemuan: [], Absensi: [], Absensi_Masuk: [], Tugas: [], Pengumpulan: [], Log: [], qr: {} };
    db.Pengaturan = { ADMIN_EMAILS: ROLES.SUPER.email, UI_CLIENT_ID: '', MAX_UPLOAD_MB: '3', MAX_FILES: '5', MAX_TOTAL_MB: '10', ALLOWED_EXT: 'pdf,doc,docx,jpg,jpeg,png', QR_MENIT: '15', SCAN_AKTIF: 'YA', MAKS_PERTEMUAN: '14', AMBANG_HADIR: '75', PANDUAN_PDF: '', LOG_MAKS_BARIS: '10000', CACHE_MENIT: '10', SEMESTER: 'Ganjil 2026/2027' };
    const t0 = isoWaktu(new Date(now - 90 * 864e5));
    db.Dosen = [
      ['D0000001', 'Dr. Rina Astuti, M.Pd.', ROLES.DOSEN.email, 'AKTIF'], ['D0000002', 'Ir. Hendra Wijaya, M.T.', 'hendra.w@gmail.com', 'AKTIF'],
      ['D0000003', 'Siti Rahmawati, M.M.', 'siti.r@gmail.com', 'AKTIF'], ['D0000004', 'Bambang Susilo, M.KKK.', 'bambang.s@gmail.com', 'AKTIF'],
      ['D0000005', 'Ahmad Fauzi, S.H., M.H.', 'ahmad.f@gmail.com', 'AKTIF'], ['D0000006', 'Fajar Ardiansyah, M.Sc.', 'fajar.a@gmail.com', 'MENUNGGU'],
      ['D0000007', 'Dewi Lestari, M.Psi.', 'dewi.l@gmail.com', 'MENUNGGU']
    ].map((r) => ({ dosen_id: r[0], nama: r[1], email: r[2], status: r[3], didaftar: t0 }));
    db.Admin = [
      { admin_id: 'A0000001', nama: 'Alman Faluti, S.T., M.Si.', peran: 'SUPER', prodi: '', email: ROLES.SUPER.email, status: 'AKTIF', didaftar: t0, disetujui_oleh: '-' },
      { admin_id: 'A0000002', nama: 'Nurul Hidayah', peran: 'AKADEMIK', prodi: '', email: ROLES.AKADEMIK.email, status: 'AKTIF', didaftar: t0, disetujui_oleh: ROLES.SUPER.email },
      { admin_id: 'A0000003', nama: 'Rizky Maulana', peran: 'PRODI', prodi: 'K3', email: ROLES.PRODI.email, status: 'AKTIF', didaftar: t0, disetujui_oleh: ROLES.SUPER.email },
      { admin_id: 'A0000004', nama: 'Putri Anggraini', peran: 'PRODI', prodi: 'MSDM', email: 'putri.a@gmail.com', status: 'MENUNGGU', didaftar: t0, disetujui_oleh: '' }
    ];
    const K = [
      ['K3-3A', 'K3', 'K3301', 'Keselamatan dan Kesehatan Kerja', 3, 'D0000001', 'Lab Ergonomi R.204', hariIni + ' 08:00-10:30'],
      ['K3-2B', 'K3', 'K3205', 'Ergonomi Industri Lanjut', 2, 'D0000001,D0000002', 'Lab Higiene', hariIni + ' 13:00-14:40'],
      ['K3-4A', 'K3', 'K3402', 'Manajemen Risiko K3 Migas', 3, 'D0000004', 'R. Teori B', 'Kamis 10:00-12:30'],
      ['K3-1A', 'K3', 'K3101', 'Hukum Ketenagakerjaan', 2, 'D0000005', 'R. 101', 'Selasa 08:00-09:40'],
      ['RI-3A', 'RI', 'RI301', 'Hubungan Industrial', 3, 'D0000005', 'R. 204', 'Senin 10:00-12:30'],
      ['RI-2A', 'RI', 'RI205', 'Negosiasi & Perundingan', 2, 'D0000002', 'R. 202', 'Rabu 08:00-09:40'],
      ['RI-1B', 'RI', 'RI102', 'Pengantar Relasi Industri', 2, 'D0000001', 'R. 105', 'Jumat 08:00-09:40'],
      ['MSDM-1B', 'MSDM', 'MS305', 'Manajemen Kompensasi & Benefit', 3, 'D0000003', 'R. 102', 'Selasa 13:00-15:30'],
      ['MSDM-2A', 'MSDM', 'MS210', 'Perencanaan SDM', 2, 'D0000003', 'R. 103', 'Kamis 08:00-09:40'],
      ['MSDM-3A', 'MSDM', 'MS320', 'Psikologi Industri', 3, 'D0000002', 'R. 301', 'Rabu 10:00-12:30']
    ];
    const dn = {}; db.Dosen.forEach((d) => { dn[d.dosen_id] = d.nama; });
    db.Kelas = K.map((k, i) => ({ kelas_id: k[1] + '-DEMO' + (i + 1), prodi: k[1], kode_mk: k[2], nama_mk: k[3], nama_kelas: k[0], sks: String(k[4]), dosen_ids: k[5], dosen_nama: k[5].split(',').map((x) => dn[x]).join(', '), ruang: k[6], jadwal: k[7], folder_id: '' }));
    const depan = ['Aditia', 'Bella', 'Dimas', 'Eka', 'Farhan', 'Gita', 'Hendra', 'Indah', 'Joko', 'Kartika', 'Lukman', 'Maya', 'Nadia', 'Oki', 'Putri', 'Reza', 'Salsa', 'Taufik', 'Umi', 'Vina', 'Wahyu', 'Yoga', 'Zahra', 'Bagus', 'Citra', 'Dian', 'Fikri', 'Galih', 'Hana', 'Irfan'];
    const belakang = ['Pratama', 'Safitri', 'Kurniawan', 'Rahmawati', 'Nugraha', 'Permata', 'Kusuma', 'Lestari', 'Santoso', 'Sari', 'Hakim', 'Indah', 'Alawiyah', 'Setiawan', 'Anggraini', 'Wibowo', 'Putra', 'Hidayat'];
    const prodiList = ['K3', 'RI', 'MSDM'];
    for (let i = 0; i < 72; i++) {
      const prodi = prodiList[i % 3], nim = '20240' + (10000 + i + 1);
      db.Mahasiswa.push({ nim, nama: depan[i % depan.length] + ' ' + belakang[(i * 7) % belakang.length], prodi, email: i < 60 ? `mhs${i + 1}@gmail.com` : '', didaftar: i < 60 ? t0 : '' });
    }
    // pengguna demo
    const dimas = db.Mahasiswa.find((m) => m.prodi === 'K3'); dimas.nama = 'Dimas Pratama'; dimas.email = ROLES.MHS.email; dimas.nim = '2024010042';
    const bella = db.Mahasiswa.filter((m) => m.prodi === 'K3')[1]; bella.nama = 'Bella Safitri'; bella.email = ROLES.PJ.email;
    db.Kelas.forEach((k) => {
      db.Mahasiswa.filter((m) => m.prodi === k.prodi).forEach((m) => { if (rand() < 0.82 || m === dimas || m === bella) db.Peserta.push({ kelas_id: k.kelas_id, nim: m.nim }); });
    });
    const k3a = db.Kelas[0];
    db.PJ_Kelas.push({ kelas_id: k3a.kelas_id, nim: bella.nim, ditunjuk_oleh: ROLES.DOSEN.email, waktu: t0 });
    // pertemuan & absensi
    const ped = {}; db.Peserta.forEach((p) => { (ped[p.kelas_id] = ped[p.kelas_id] || []).push(p.nim); });
    const rajin = {}; db.Mahasiswa.forEach((m) => { rajin[m.nim] = rand() < 0.13 ? 0.6 : 0.93; });
    rajin[dimas.nim] = 0.9;
    db.Kelas.forEach((k, ki) => {
      const n = 6 + (ki % 3);
      for (let p = 1; p <= n; p++) {
        const d = new Date(now - (n - p + 1) * 7 * 864e5);
        const draf = p === n && (ki === 0 || ki === 4 || ki === 8);
        const sid = 'S' + k.kelas_id.replace(/\W/g, '') + 'P' + p;
        db.Pertemuan.push({ sesi_id: sid, kelas_id: k.kelas_id, pertemuan_ke: String(p), tanggal: isoTgl(d), topik: pick(['Pengantar & kontrak kuliah', 'Identifikasi bahaya (HIRADC)', 'Studi kasus industri manufaktur', 'Regulasi & standar nasional', 'Analisis risiko kuantitatif', 'Praktikum alat pelindung diri', 'Presentasi kelompok', 'Audit sistem manajemen']) + ' — P' + p,
          metode: pick(['Luring', 'Luring', 'Hybrid', 'Daring']), diisi_oleh: draf ? ROLES.PJ.email : db.Dosen.find((x) => x.dosen_id === k.dosen_ids.split(',')[0]).email, peran_pengisi: draf ? 'PJ' : 'DOSEN',
          status: draf ? 'MENUNGGU_VERIFIKASI' : 'TERVERIFIKASI', diverifikasi_oleh: draf ? '' : 'dosen', waktu_verifikasi: '', qr_secret: '', qr_sampai: '', dibuat: isoWaktu(d), diubah: isoWaktu(d) });
        (ped[k.kelas_id] || []).forEach((nim) => {
          let pr = rajin[nim]; if (nim === dimas.nim && ki === 1) pr = 0.55;
          const r = rand(), st = r < pr ? 'H' : r < pr + (1 - pr) * 0.3 ? 'I' : r < pr + (1 - pr) * 0.5 ? 'S' : 'A';
          db.Absensi.push({ sesi_id: sid, kelas_id: k.kelas_id, nim, status: st, keterangan: '', sumber: st === 'H' && rand() < 0.7 ? 'QR' : 'DOSEN', waktu: isoWaktu(new Date(d.getTime() + 8 * 36e5 + rand() * 9e5)) });
        });
      }
    });
    // tugas
    const T = [[0, 'Tugas 04: Analisis Bahaya Ergonomi & HIRADC', 0.6, 3], [1, 'Tugas 02: Studi Postur Kerja REBA/RULA', 2.5, 2], [4, 'Tugas 03: Studi Kasus Perselisihan Hubungan Industrial', 4, 1], [0, 'Tugas 03: Laporan Inspeksi APD', -5, 2], [7, 'Tugas 01: Struktur Upah Berbasis Kompetensi', 6, 2]];
    T.forEach((t, i) => {
      const k = db.Kelas[t[0]], tg = new Date(now.getTime() + t[2] * 864e5); tg.setHours(23, 59, 0, 0);
      const id = 'TDEMO' + (i + 1);
      db.Tugas.push({ tugas_id: id, kelas_id: k.kelas_id, judul: t[1], deskripsi: 'Kerjakan secara mandiri. Lampirkan laporan PDF dan dokumentasi pendukung (foto/gambar).', tenggat: isoWaktu(tg).slice(0, 16), dibuat_oleh: ROLES.DOSEN.email, folder_id: '', dibuat: t0, status: t[2] < 0 ? 'TUTUP' : 'BUKA', maks_file: String(t[3]) });
      (ped[k.kelas_id] || []).forEach((nim) => {
        if (nim === dimas.nim && i === 0) return;
        if (rand() < (t[2] < 0 ? 0.9 : 0.55)) {
          const tel = rand() < 0.15, w = new Date(tg.getTime() + (tel ? 3 : -30) * 36e5), m = db.Mahasiswa.find((x) => x.nim === nim);
          const v = rand() < 0.2 ? 2 : 1;
          for (let u = 1; u <= v; u++) db.Pengumpulan.push({ tugas_id: id, kelas_id: k.kelas_id, nim, nama: m.nama, nama_file: `${nim}_${m.nama.toUpperCase().replace(/\W+/g, '_')}_TUGAS${u > 1 ? '_v' + u : ''}.pdf`, file_url: '#', file_id: uid('F'), waktu: isoWaktu(w), terlambat: tel ? 'YA' : 'TIDAK', versi: String(u), urut: '1' });
        }
      });
    });
    return db;
  }

  let DB = null;
  const simpan = () => { try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) { } };
  function db() { if (DB) return DB; try { DB = JSON.parse(localStorage.getItem(KEY)); } catch (e) { DB = null; } if (!DB) { DB = seed(); simpan(); } return DB; }
  const err = (m, k) => { const e = new Error(m); e.kode = k || 400; throw e; };
  const nowIso = () => isoWaktu(new Date());

  /* ---------- indeks & identitas ---------- */
  function M() {
    const d = db(), m = { kelasById: {}, mhsByNim: {}, pesertaByKelas: {}, kelasByNim: {}, pjByKelas: {}, pjByNim: {} };
    d.Kelas.forEach((k) => { m.kelasById[k.kelas_id] = k; });
    d.Mahasiswa.forEach((x) => { m.mhsByNim[x.nim] = x; });
    d.Peserta.forEach((p) => { (m.pesertaByKelas[p.kelas_id] = m.pesertaByKelas[p.kelas_id] || []).push(p.nim); (m.kelasByNim[p.nim] = m.kelasByNim[p.nim] || []).push(p.kelas_id); });
    d.PJ_Kelas.forEach((p) => { (m.pjByKelas[p.kelas_id] = m.pjByKelas[p.kelas_id] || []).push(p.nim); (m.pjByNim[p.nim] = m.pjByNim[p.nim] || []).push(p.kelas_id); });
    return m;
  }
  function siapa(email) {
    const d = db(), m = M(), u = { email, nama: '', peran: 'BARU', prodi: '', status: 'AKTIF', pjKelas: [] };
    if (d.Pengaturan.ADMIN_EMAILS.split(/[\s,;]+/).includes(email)) { const a = d.Admin.find((x) => x.email === email); u.peran = 'SUPER'; u.nama = a ? a.nama : email; return u; }
    const a = d.Admin.find((x) => x.email === email);
    if (a) { u.nama = a.nama; if (a.status === 'AKTIF') { u.peran = a.peran; u.prodi = a.peran === 'PRODI' ? a.prodi : ''; } else { u.status = a.status; u.pengajuan = 'ADMIN'; } return u; }
    const ds = d.Dosen.find((x) => x.email === email);
    if (ds) { u.nama = ds.nama; u.dosen_id = ds.dosen_id; if (ds.status === 'AKTIF') u.peran = 'DOSEN'; else { u.status = ds.status; u.pengajuan = 'DOSEN'; } return u; }
    const mh = d.Mahasiswa.find((x) => x.email === email);
    if (mh) { u.peran = 'MHS'; u.nama = mh.nama; u.nim = mh.nim; u.prodi = mh.prodi; u.pjKelas = m.pjByNim[mh.nim] || []; }
    return u;
  }
  const profil = (u) => ({ email: u.email, nama: u.nama, foto: '', peran: u.peran, prodi: u.prodi || '', nim: u.nim || '', dosen_id: u.dosen_id || '', pjKelas: u.pjKelas || [], status: u.status, pengajuan: u.pengajuan || '', darurat: false });
  const isAdmin = (u) => ['SUPER', 'AKADEMIK', 'PRODI'].includes(u.peran);
  const bolehProdi = (u, p) => u.peran === 'SUPER' || u.peran === 'AKADEMIK' || (u.peran === 'PRODI' && u.prodi === p);
  const mengampu = (u, k) => u.peran === 'DOSEN' && k.dosen_ids.split(',').includes(u.dosen_id);
  function hak(u, k, m) {
    if (!k) return '';
    if (isAdmin(u)) return bolehProdi(u, k.prodi) ? 'kelola' : '';
    if (mengampu(u, k)) return 'kelola';
    if (u.peran === 'MHS') { if ((u.pjKelas || []).includes(k.kelas_id)) return 'pj'; if ((m.kelasByNim[u.nim] || []).includes(k.kelas_id)) return 'peserta'; }
    return '';
  }
  function wajibKelas(u, id, perlu) {
    const m = M(), k = m.kelasById[id]; if (!k) err('Kelas tidak ditemukan.', 404);
    const h = hak(u, k, m), urut = { '': 0, peserta: 1, pj: 2, kelola: 3 };
    if (urut[h] < urut[perlu || 'peserta']) err('Akses ditolak untuk kelas ini.', 403);
    return k;
  }
  function kelasTerlihat(u) {
    const d = db(), m = M();
    if (isAdmin(u)) return d.Kelas.filter((k) => bolehProdi(u, k.prodi));
    if (u.peran === 'DOSEN') return d.Kelas.filter((k) => mengampu(u, k));
    if (u.peran === 'MHS') { const s = new Set((m.kelasByNim[u.nim] || []).concat(u.pjKelas || [])); return d.Kelas.filter((k) => s.has(k.kelas_id)); }
    return [];
  }
  function ringkas(k) { const m = M(); return Object.assign({}, k, { peserta: (m.pesertaByKelas[k.kelas_id] || []).length, pj: m.pjByKelas[k.kelas_id] || [] }); }
  function paket(kelas) {
    const d = db(), m = M();
    return { kelas: kelas || d.Kelas, peserta: d.Peserta, mhs: m.mhsByNim, pertemuan: d.Pertemuan.map((p) => Object.assign({}, p)), absensi: d.Absensi.map((a) => [a.sesi_id, a.kelas_id, a.nim, a.status]), maks: +d.Pengaturan.MAKS_PERTEMUAN, ambang: +d.Pengaturan.AMBANG_HADIR };
  }
  function cakupan(u, q) {
    const d = db(), f = { prodi: q.prodi || '', kelas_id: q.kelas_id || '', dari: q.dari || '', sampai: q.sampai || '' };
    let kelas = d.Kelas;
    if (u.peran === 'PRODI') { if (q.prodi && q.prodi !== u.prodi) err('Akses ditolak: Admin Prodi ' + u.prodi + ' tidak boleh melihat prodi ' + q.prodi + '.', 403); f.prodi = u.prodi; kelas = d.Kelas.filter((k) => k.prodi === u.prodi); }
    else if (u.peran === 'DOSEN') { kelas = d.Kelas.filter((k) => mengampu(u, k)); if (f.kelas_id && !kelas.some((k) => k.kelas_id === f.kelas_id)) err('Akses ditolak: bukan kelas yang Anda ampu.', 403); }
    return { p: paket(kelas), f };
  }
  const QH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  function kodeQr(sid, sec, w) { let h = 2166136261; const s = sid + ':' + sec + ':' + w; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } let out = ''; for (let i = 0; i < 6; i++) { out += QH[h % QH.length]; h = Math.imul(h ^ (h >>> 13), 2654435761) >>> 0; } return out; }
  function qrAktif() { const d = db(), now = Date.now(); Object.keys(d.qr).forEach((id) => { if (d.qr[id].x < now - 120000) delete d.qr[id]; }); return d.qr; }
  function gabung() {
    const d = db(); let n = 0;
    d.Absensi_Masuk.filter((a) => a.diproses !== 'YA').forEach((a) => {
      const ada = d.Absensi.find((x) => x.sesi_id === a.sesi_id && x.nim === a.nim);
      if (ada) { if (ada.status !== 'H') Object.assign(ada, { status: 'H', sumber: 'QR', waktu: a.waktu }); } else d.Absensi.push({ sesi_id: a.sesi_id, kelas_id: a.kelas_id, nim: a.nim, status: 'H', keterangan: '', sumber: 'QR', waktu: a.waktu });
      a.diproses = 'YA'; n++;
    });
    return n;
  }
  function tugasPublik(t) { return { tugas_id: t.tugas_id, kelas_id: t.kelas_id, judul: t.judul, deskripsi: t.deskripsi, tenggat: t.tenggat, status: t.status, maks_file: +t.maks_file || 1, dibuat: t.dibuat, dibuat_oleh: t.dibuat_oleh }; }

  /* ---------- rute ---------- */
  const R = {
    ping: () => ({ app: 'Portal Absensi Polteknaker (Demo)', waktu: nowIso() }),
    config: () => Object.assign({ app: 'Portal Absensi Polteknaker', versi: '2.1.0-demo', prodi: ['RI', 'K3', 'MSDM'], prodiNama: { RI: 'Relasi Industri', K3: 'Keselamatan dan Kesehatan Kerja', MSDM: 'Manajemen Sumber Daya Manusia' }, siap: true }, db().Pengaturan),
    me(q, u) {
      const d = db(), kelas = kelasTerlihat(u), ids = new Set(kelas.map((k) => k.kelas_id)), badge = {};
      if (u.peran === 'DOSEN' || isAdmin(u)) badge.verifikasi = d.Pertemuan.filter((p) => ids.has(p.kelas_id) && p.status === 'MENUNGGU_VERIFIKASI').length;
      if (u.peran === 'SUPER' || u.peran === 'AKADEMIK') badge.akun = d.Dosen.filter((x) => x.status === 'MENUNGGU').length + (u.peran === 'SUPER' ? d.Admin.filter((x) => x.status === 'MENUNGGU').length : 0);
      return { me: profil(u), kelas: kelas.map(ringkas), badge, semester: d.Pengaturan.SEMESTER, config: R.config() };
    },
    daftar(q, u) {
      const d = db();
      if (u.peran !== 'BARU') err('Akun Gmail ini sudah memiliki peran ' + u.peran + '.');
      if (u.pengajuan) err('Pengajuan Anda sedang menunggu persetujuan.');
      const nama = String(q.nama || '').trim(); if (nama.length < 3) err('Nama lengkap wajib diisi.');
      if (q.jenis === 'MHS') {
        const nim = String(q.nim || '').replace(/\s/g, ''); if (!/^\d{6,15}$/.test(nim)) err('NIM harus 6–15 digit angka.');
        const ada = d.Mahasiswa.find((x) => x.nim === nim);
        if (ada && ada.email && ada.email !== u.email) err('NIM ' + nim + ' sudah terikat ke akun Gmail lain. Minta Admin Prodi melakukan Reset.');
        if (ada) Object.assign(ada, { email: u.email, nama: ada.nama || nama, didaftar: nowIso() }); else d.Mahasiswa.push({ nim, nama, prodi: q.prodi, email: u.email, didaftar: nowIso() });
      } else if (q.jenis === 'DOSEN') d.Dosen.push({ dosen_id: uid('D'), nama, email: u.email, status: 'MENUNGGU', didaftar: nowIso() });
      else d.Admin.push({ admin_id: uid('A'), nama, peran: q.peran === 'PRODI' ? 'PRODI' : 'AKADEMIK', prodi: q.prodi || '', email: u.email, status: 'MENUNGGU', didaftar: nowIso(), disetujui_oleh: '' });
      return { me: profil(siapa(u.email)) };
    },
    dashboard(q, u) {
      const d = db(), m = M(), now = new Date();
      if (isAdmin(u)) {
        const c = cakupan(u, q), dash = H_dashboardAdmin(c.p, c.f, now.getTime()), bap = H_rekapBap(c.p, c.f);
        dash.bapMenunggu = bap.filter((b) => b.status === 'MENUNGGU_VERIFIKASI').slice(0, 6);
        dash.bapTerbaru = bap.filter((b) => b.status === 'TERVERIFIKASI').sort((a, b) => String(b.tanggal).localeCompare(a.tanggal)).slice(0, 6);
        dash.dosenMenunggu = u.peran === 'PRODI' ? [] : d.Dosen.filter((x) => x.status === 'MENUNGGU');
        dash.adminMenunggu = u.peran === 'SUPER' ? d.Admin.filter((x) => x.status === 'MENUNGGU') : [];
        dash.rekapTerakhir = d.rekapTerakhir || ''; dash.cakupan = c.f.prodi || 'SEMUA';
        return dash;
      }
      if (u.peran === 'DOSEN') {
        const kelas = d.Kelas.filter((k) => mengampu(u, k)), ids = {}; kelas.forEach((k) => { ids[k.kelas_id] = k; });
        const p = paket(kelas), rekap = H_rekapKehadiran(p, {}), pert = d.Pertemuan.filter((x) => ids[x.kelas_id]);
        const hari = HARI[now.getDay()], tgl = isoTgl(now), aktif = qrAktif();
        return {
          kartu: { kelas: kelas.length, pertemuanTerisi: pert.filter((x) => x.status === 'TERVERIFIKASI').length, target: kelas.length * p.maks, drafMenunggu: pert.filter((x) => x.status === 'MENUNGGU_VERIFIKASI').length, tugasAktif: d.Tugas.filter((t) => ids[t.kelas_id] && t.status === 'BUKA').length, persenHadir: H_statistik(rekap, p.maks).persenHadir },
          jadwal: kelas.filter((k) => k.jadwal.indexOf(hari) === 0).map((k) => { const s = pert.find((x) => x.kelas_id === k.kelas_id && x.tanggal === tgl); return { kelas: ringkas(k), sesi_id: s ? s.sesi_id : '', pertemuan_ke: s ? +s.pertemuan_ke : pert.filter((x) => x.kelas_id === k.kelas_id).length + 1, status: !s ? 'BELUM' : aktif[s.sesi_id] && aktif[s.sesi_id].x > Date.now() ? 'BERJALAN' : s.status === 'TERVERIFIKASI' ? 'SELESAI' : 'DRAF' }; }),
          qrAktif: Object.keys(aktif).filter((id) => ids[aktif[id].k] && aktif[id].x > Date.now()).map((id) => ({ sesi_id: id, kelas: ringkas(ids[aktif[id].k]), sampai: aktif[id].x })),
          draf: pert.filter((x) => x.status === 'MENUNGGU_VERIFIKASI').map((x) => ({ sesi_id: x.sesi_id, kelas_id: x.kelas_id, kelas: ids[x.kelas_id].nama_mk + ' · ' + ids[x.kelas_id].nama_kelas, pertemuan_ke: +x.pertemuan_ke, tanggal: x.tanggal, diisi_oleh: x.diisi_oleh })),
          risiko: H_risiko(rekap, p.ambang).slice(0, 30), stat: H_statistik(rekap, p.maks)
        };
      }
      if (u.peran === 'MHS') {
        const ids = m.kelasByNim[u.nim] || [], p = paket(d.Kelas.filter((k) => ids.includes(k.kelas_id)));
        p.peserta = ids.map((id) => ({ kelas_id: id, nim: u.nim }));
        const aktif = qrAktif();
        return {
          kehadiran: H_rekapKehadiran(p, {}).map((r) => { const k = m.kelasById[r.kelas_id]; return Object.assign({ sks: k.sks, dosen_nama: k.dosen_nama, jadwal: k.jadwal }, r); }), ambang: p.ambang,
          sesiAktif: Object.keys(aktif).filter((id) => ids.includes(aktif[id].k) && aktif[id].x > Date.now()).map((id) => { const k = m.kelasById[aktif[id].k]; return { sesi_id: id, kelas: k.nama_mk + ' · ' + k.nama_kelas, ruang: k.ruang, sampai: aktif[id].x }; }),
          tugas: R.tugasList({}, u).filter((t) => t.status === 'BUKA').slice(0, 8),
          pj: (u.pjKelas || []).map((id) => { const pert = d.Pertemuan.filter((x) => x.kelas_id === id); return { kelas: ringkas(m.kelasById[id]), pertemuan: pert.length, menunggu: pert.filter((x) => x.status === 'MENUNGGU_VERIFIKASI').length, ditolak: pert.filter((x) => x.status === 'DITOLAK').length }; })
        };
      }
      return { baru: true };
    },
    cari(q, u) {
      const s = String(q.q || '').toLowerCase(); if (s.length < 2) return { mahasiswa: [], kelas: [], tugas: [] };
      const kelas = kelasTerlihat(u), ids = new Set(kelas.map((k) => k.kelas_id)), m = M();
      const nims = new Set(); kelas.forEach((k) => (m.pesertaByKelas[k.kelas_id] || []).forEach((n) => nims.add(n)));
      return { mahasiswa: u.peran === 'MHS' ? [] : db().Mahasiswa.filter((x) => nims.has(x.nim) && (x.nim + ' ' + x.nama).toLowerCase().includes(s)).slice(0, 8),
        kelas: kelas.filter((k) => (k.nama_mk + ' ' + k.nama_kelas + ' ' + k.kode_mk).toLowerCase().includes(s)).slice(0, 8).map(ringkas),
        tugas: db().Tugas.filter((t) => ids.has(t.kelas_id) && t.judul.toLowerCase().includes(s)).slice(0, 8) };
    },
    kelasList: (q, u) => kelasTerlihat(u).map(ringkas),
    kelasSave(q, u) {
      const d = db(); if (!['RI', 'K3', 'MSDM'].includes(q.prodi)) err('Prodi tidak valid.');
      if (!bolehProdi(u, q.prodi)) err('Akses ditolak: data prodi ' + q.prodi + ' di luar cakupan Anda.', 403);
      ['kode_mk', 'nama_mk', 'nama_kelas'].forEach((k) => { if (!String(q[k] || '').trim()) err('Kolom ' + k + ' wajib diisi.'); });
      const ids = String(q.dosen_ids || '').split(',').map((s) => s.trim()).filter(Boolean);
      const o = { prodi: q.prodi, kode_mk: q.kode_mk, nama_mk: q.nama_mk, nama_kelas: q.nama_kelas, sks: String(q.sks || ''), dosen_ids: ids.join(','), dosen_nama: ids.map((id) => (d.Dosen.find((x) => x.dosen_id === id) || {}).nama).join(', '), ruang: q.ruang || '', jadwal: q.jadwal || '' };
      if (q.kelas_id) Object.assign(d.Kelas.find((k) => k.kelas_id === q.kelas_id), o); else { o.kelas_id = q.prodi + '-' + uid(''); o.folder_id = ''; d.Kelas.push(o); q.kelas_id = o.kelas_id; }
      return { kelas_id: q.kelas_id };
    },
    kelasHapus(q) { const d = db(); if (d.Pertemuan.some((p) => p.kelas_id === q.kelas_id)) err('Kelas sudah memiliki pertemuan; tidak dapat dihapus (jejak audit).'); d.Kelas = d.Kelas.filter((k) => k.kelas_id !== q.kelas_id); d.Peserta = d.Peserta.filter((p) => p.kelas_id !== q.kelas_id); return {}; },
    pesertaList(q, u) {
      const k = wajibKelas(u, q.kelas_id, 'pj'), m = M(), pj = m.pjByKelas[k.kelas_id] || [];
      return { kelas: ringkas(k), peserta: (m.pesertaByKelas[k.kelas_id] || []).map((nim) => { const x = m.mhsByNim[nim] || {}; return { nim, nama: x.nama || '', prodi: x.prodi || '', terdaftar: !!x.email, pj: pj.includes(nim) }; }).sort((a, b) => a.nama.localeCompare(b.nama)) };
    },
    pesertaAdd(q, u) {
      const k = wajibKelas(u, q.kelas_id, 'kelola'), d = db(), nims = String(q.nims || '').split(/[\s,;]+/).filter((x) => /^\d{6,15}$/.test(x));
      if (!nims.length) err('Masukkan minimal satu NIM yang valid.');
      let n = 0, mb = 0; nims.forEach((nim) => { if (d.Peserta.some((p) => p.kelas_id === k.kelas_id && p.nim === nim)) return; d.Peserta.push({ kelas_id: k.kelas_id, nim }); n++; if (!d.Mahasiswa.some((x) => x.nim === nim)) { d.Mahasiswa.push({ nim, nama: '', prodi: k.prodi, email: '', didaftar: '' }); mb++; } });
      return { ditambah: n, mhsBaru: mb };
    },
    pesertaRemove(q, u) { const k = wajibKelas(u, q.kelas_id, 'kelola'), d = db(); d.Peserta = d.Peserta.filter((p) => !(p.kelas_id === k.kelas_id && p.nim === q.nim)); d.PJ_Kelas = d.PJ_Kelas.filter((p) => !(p.kelas_id === k.kelas_id && p.nim === q.nim)); return {}; },
    pjSet(q, u) { const k = wajibKelas(u, q.kelas_id, 'kelola'), d = db(); d.PJ_Kelas = d.PJ_Kelas.filter((p) => !(p.kelas_id === k.kelas_id && p.nim === q.nim)); if (q.aktif) d.PJ_Kelas.push({ kelas_id: k.kelas_id, nim: q.nim, ditunjuk_oleh: u.email, waktu: nowIso() }); return {}; },
    sesiList(q, u) {
      const k = wajibKelas(u, q.kelas_id, 'peserta'), d = db(), m = M(), hit = {};
      d.Absensi.forEach((a) => { if (a.kelas_id !== k.kelas_id) return; const c = hit[a.sesi_id] || (hit[a.sesi_id] = { H: 0, I: 0, S: 0, A: 0 }); c[a.status]++; });
      const aktif = qrAktif();
      return { kelas: ringkas(k), hak: hak(u, k, m), maks: +d.Pengaturan.MAKS_PERTEMUAN, peserta: (m.pesertaByKelas[k.kelas_id] || []).length,
        sesi: d.Pertemuan.filter((p) => p.kelas_id === k.kelas_id).map((p) => Object.assign({ sesi_id: p.sesi_id, pertemuan_ke: +p.pertemuan_ke, tanggal: p.tanggal, topik: p.topik, metode: p.metode, status: p.status, diisi_oleh: p.diisi_oleh, peran_pengisi: p.peran_pengisi, qr_aktif: !!(aktif[p.sesi_id] && aktif[p.sesi_id].x > Date.now()) }, hit[p.sesi_id] || { H: 0, I: 0, S: 0, A: 0 })).sort((a, b) => a.pertemuan_ke - b.pertemuan_ke) };
    },
    sesiGet(q, u) {
      const d = db(), p = q.sesi_id ? d.Pertemuan.find((x) => x.sesi_id === q.sesi_id) : d.Pertemuan.find((x) => x.kelas_id === q.kelas_id && +x.pertemuan_ke === +q.pertemuan_ke);
      const k = wajibKelas(u, p ? p.kelas_id : q.kelas_id, 'pj'), m = M(), pj = m.pjByKelas[k.kelas_id] || [], abs = {};
      if (p) { d.Absensi.filter((a) => a.sesi_id === p.sesi_id).forEach((a) => { abs[a.nim] = a; }); d.Absensi_Masuk.filter((a) => a.sesi_id === p.sesi_id && a.diproses !== 'YA').forEach((a) => { if (!abs[a.nim] || abs[a.nim].status !== 'H') abs[a.nim] = { status: 'H', sumber: 'QR', waktu: a.waktu, keterangan: '' }; }); }
      const aktif = qrAktif();
      return { kelas: ringkas(k), hak: hak(u, k, m), sesi: p ? Object.assign({}, p, { qr_secret: undefined, pertemuan_ke: +p.pertemuan_ke }) : null, maks: +d.Pengaturan.MAKS_PERTEMUAN,
        terpakai: d.Pertemuan.filter((x) => x.kelas_id === k.kelas_id).map((x) => +x.pertemuan_ke), qr_aktif: !!(p && aktif[p.sesi_id] && aktif[p.sesi_id].x > Date.now()),
        presensi: (m.pesertaByKelas[k.kelas_id] || []).map((nim) => { const x = m.mhsByNim[nim] || {}, a = abs[nim]; return { nim, nama: x.nama || '', pj: pj.includes(nim), status: a ? a.status : '', sumber: a ? a.sumber : '', waktu: a ? a.waktu : '', keterangan: a ? a.keterangan : '' }; }).sort((a, b) => a.nama.localeCompare(b.nama)) };
    },
    sesiSave(q, u) {
      const d = db(), k = wajibKelas(u, q.kelas_id, 'pj'), h = hak(u, k, M()), maks = +d.Pengaturan.MAKS_PERTEMUAN, ke = +q.pertemuan_ke;
      if (!(ke >= 1 && ke <= maks)) err('Nomor pertemuan harus 1–' + maks + '.');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(q.tanggal || '')) err('Tanggal pertemuan wajib diisi.');
      if (String(q.topik || '').trim().length < 3) err('Topik / capaian pembelajaran wajib diisi.');
      const isPJ = h === 'pj', status = isPJ ? 'MENUNGGU_VERIFIKASI' : 'TERVERIFIKASI', now = nowIso();
      let s = q.sesi_id ? d.Pertemuan.find((x) => x.sesi_id === q.sesi_id) : d.Pertemuan.find((x) => x.kelas_id === k.kelas_id && +x.pertemuan_ke === ke);
      if (s && +s.pertemuan_ke !== ke && d.Pertemuan.some((x) => x.kelas_id === k.kelas_id && +x.pertemuan_ke === ke)) err('Pertemuan ke-' + ke + ' sudah ada. Nomor pertemuan harus unik.');
      if (s && isPJ && s.status === 'TERVERIFIKASI') err('Presensi sudah diverifikasi dosen; PJ tidak dapat mengubahnya.', 403);
      const row = { kelas_id: k.kelas_id, pertemuan_ke: String(ke), tanggal: q.tanggal, topik: q.topik, metode: q.metode || 'Luring', diisi_oleh: u.email, peran_pengisi: isPJ ? 'PJ' : u.peran === 'DOSEN' ? 'DOSEN' : 'ADMIN', status, diverifikasi_oleh: isPJ ? '' : u.email, waktu_verifikasi: isPJ ? '' : now, diubah: now };
      if (s) Object.assign(s, row); else { if (d.Pertemuan.filter((x) => x.kelas_id === k.kelas_id).length >= maks) err('Kelas ini sudah mencapai ' + maks + ' pertemuan.'); s = Object.assign({ sesi_id: uid('S'), qr_secret: '', qr_sampai: '', dibuat: now }, row); d.Pertemuan.push(s); }
      const ps = new Set(M().pesertaByKelas[k.kelas_id] || []);
      (q.absensi || []).filter((a) => ps.has(a.nim) && 'HISA'.includes(a.status) && a.status).forEach((a) => {
        const ada = d.Absensi.find((x) => x.sesi_id === s.sesi_id && x.nim === a.nim);
        if (ada) { if (ada.status !== a.status || ada.keterangan !== (a.keterangan || '')) Object.assign(ada, { status: a.status, keterangan: a.keterangan || '', sumber: isPJ ? 'PJ' : row.peran_pengisi, waktu: now }); }
        else d.Absensi.push({ sesi_id: s.sesi_id, kelas_id: k.kelas_id, nim: a.nim, status: a.status, keterangan: a.keterangan || '', sumber: isPJ ? 'PJ' : row.peran_pengisi, waktu: now });
      });
      return { sesi_id: s.sesi_id, status };
    },
    sesiVerifikasi(q, u) { const d = db(), p = d.Pertemuan.find((x) => x.sesi_id === q.sesi_id); if (!p) err('Sesi tidak ditemukan.', 404); wajibKelas(u, p.kelas_id, 'kelola'); p.status = q.aksi === 'TOLAK' ? 'DITOLAK' : 'TERVERIFIKASI'; p.diverifikasi_oleh = u.email; return { status: p.status }; },
    qrBuka(q, u) {
      const d = db(), p = d.Pertemuan.find((x) => x.sesi_id === q.sesi_id); if (!p) err('Simpan sesi terlebih dahulu.', 404); wajibKelas(u, p.kelas_id, 'kelola');
      if (p.status !== 'TERVERIFIKASI') err('QR hanya dapat dibuka untuk sesi yang sudah disimpan dosen (terverifikasi).');
      p.qr_secret = p.qr_secret || uid(''); const x = Date.now() + (+d.Pengaturan.QR_MENIT) * 60000; p.qr_sampai = isoWaktu(new Date(x));
      d.qr[p.sesi_id] = { k: p.kelas_id, s: p.qr_secret, x }; return R.qrStatus(q, u);
    },
    qrStatus(q, u) {
      const d = db(), a = qrAktif()[q.sesi_id], p = d.Pertemuan.find((x) => x.sesi_id === q.sesi_id); if (!p) err('Sesi tidak ditemukan.', 404);
      const k = wajibKelas(u, p.kelas_id, 'kelola'), m = M(), now = Date.now(), w = Math.floor(now / 30000);
      if (a && a.x > now) { // simulasi mahasiswa lain memindai
        const sudah = new Set(d.Absensi_Masuk.filter((x) => x.sesi_id === q.sesi_id).map((x) => x.nim));
        const belum = (m.pesertaByKelas[k.kelas_id] || []).filter((n) => !sudah.has(n) && n !== '2024010042');
        const tambah = Math.min(belum.length, Math.ceil(Math.random() * 4)); for (let i = 0; i < tambah && sudah.size < belum.length * 0.85; i++) { const n = belum.splice(Math.floor(Math.random() * belum.length), 1)[0]; d.Absensi_Masuk.push({ sesi_id: q.sesi_id, kelas_id: k.kelas_id, nim: n, kode: '', waktu: nowIso(), perangkat: 'demo', diproses: '' }); }
      }
      const masuk = d.Absensi_Masuk.filter((x) => x.sesi_id === q.sesi_id), uniq = {}, rec = [];
      masuk.forEach((x) => { if (!uniq[x.nim]) { uniq[x.nim] = 1; rec.push(x); } });
      rec.sort((x, y) => String(y.waktu).localeCompare(x.waktu));
      return { sesi_id: q.sesi_id, kelas: ringkas(k), aktif: !!(a && a.x > now), sampai: a ? a.x : 0, server: now, jendela: 30000,
        codes: a && a.x > now ? [0, 1, 2].map((i) => ({ w: w + i, mulai: (w + i) * 30000, kode: kodeQr(q.sesi_id, a.s, w + i) })) : [],
        count: Object.keys(uniq).length, total: (m.pesertaByKelas[k.kelas_id] || []).length, recent: rec.slice(0, 8).map((x) => ({ nim: x.nim, nama: (m.mhsByNim[x.nim] || {}).nama || '', waktu: x.waktu })) };
    },
    qrTutup(q, u) { const d = db(), p = d.Pertemuan.find((x) => x.sesi_id === q.sesi_id); wajibKelas(u, p.kelas_id, 'kelola'); delete d.qr[q.sesi_id]; p.qr_sampai = nowIso(); return { digabung: gabung() }; },
    scan(q, u) {
      if (u.peran !== 'MHS') err('Akses ditolak untuk peran Anda.', 403);
      const d = db(), kode = String(q.kode || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (kode.length !== 6) err('Kode harus 6 karakter.');
      const aktif = qrAktif(), m = M(), mine = new Set(m.kelasByNim[u.nim] || []), now = Date.now(), w = Math.floor(now / 30000);
      let cocok = null; (q.sesi_id ? [q.sesi_id] : Object.keys(aktif)).forEach((id) => { const a = aktif[id]; if (!a || cocok || !mine.has(a.k) || a.x < now) return; for (let j = 0; j <= 3; j++) if (kodeQr(id, a.s, w - j) === kode) { cocok = { id, k: a.k }; break; } });
      if (!cocok && kode === 'DEMO42') { const id = Object.keys(aktif).find((i) => mine.has(aktif[i].k)); if (id) cocok = { id, k: aktif[id].k }; }
      if (!cocok) err(Object.keys(aktif).some((i) => mine.has(aktif[i].k)) ? 'Kode tidak valid atau sudah kedaluwarsa. Pindai ulang QR terbaru.' : 'Tidak ada sesi QR aktif untuk kelas Anda. (Demo: buka QR dari peran Dosen terlebih dahulu.)');
      const k = m.kelasById[cocok.k], info = { sesi_id: cocok.id, kelas: k.nama_mk + ' · ' + k.nama_kelas, nama: u.nama, nim: u.nim };
      const lalu = d.Absensi_Masuk.find((x) => x.sesi_id === cocok.id && x.nim === u.nim);
      if (lalu) return Object.assign(info, { status: 'SUDAH', waktu: lalu.waktu });
      const t = nowIso(); d.Absensi_Masuk.push({ sesi_id: cocok.id, kelas_id: cocok.k, nim: u.nim, kode, waktu: t, perangkat: 'demo', diproses: '' });
      return Object.assign(info, { status: 'TERCATAT', waktu: t });
    },
    tugasList(q, u) {
      const d = db(), m = M(), kelas = kelasTerlihat(u), ids = {}; kelas.forEach((k) => { ids[k.kelas_id] = k; });
      const list = d.Tugas.filter((t) => ids[t.kelas_id] && (!q.kelas_id || t.kelas_id === q.kelas_id)).map(tugasPublik);
      list.forEach((t) => {
        const k = ids[t.kelas_id]; t.kelas = k.nama_mk + ' · ' + k.nama_kelas; t.prodi = k.prodi;
        if (u.peran === 'MHS') { const mine = d.Pengumpulan.filter((p) => p.tugas_id === t.tugas_id && p.nim === u.nim); const v = Math.max(0, ...mine.map((p) => +p.versi)); const a = mine.find((p) => +p.versi === v); t.saya = a ? { versi: v, waktu: a.waktu, terlambat: a.terlambat === 'YA', berkas: mine.filter((p) => +p.versi === v).map((p) => ({ nama: p.nama_file, id: p.file_id })) } : null; }
        else { const ks = d.Pengumpulan.filter((p) => p.tugas_id === t.tugas_id); t.terkumpul = new Set(ks.map((p) => p.nim)).size; t.terlambat = new Set(ks.filter((p) => p.terlambat === 'YA').map((p) => p.nim)).size; t.peserta = (m.pesertaByKelas[t.kelas_id] || []).length; }
      });
      return list.sort((a, b) => String(a.tenggat).localeCompare(b.tenggat));
    },
    tugasSave(q, u) {
      const d = db(), k = wajibKelas(u, q.kelas_id, 'kelola'); if (String(q.judul || '').trim().length < 3) err('Judul tugas wajib diisi (maks. 120 karakter).'); if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(q.tenggat || '')) err('Tenggat wajib diisi.');
      const o = { kelas_id: k.kelas_id, judul: q.judul.slice(0, 120), deskripsi: q.deskripsi || '', tenggat: q.tenggat.slice(0, 16), status: q.status === 'TUTUP' ? 'TUTUP' : 'BUKA', maks_file: String(Math.max(1, Math.min(5, +q.maks_file || 1))) };
      if (q.tugas_id) Object.assign(d.Tugas.find((t) => t.tugas_id === q.tugas_id), o); else { o.tugas_id = uid('T'); o.dibuat = nowIso(); o.dibuat_oleh = u.email; o.folder_id = ''; d.Tugas.push(o); q.tugas_id = o.tugas_id; }
      return { tugas_id: q.tugas_id };
    },
    tugasStatus(q, u) { const t = db().Tugas.find((x) => x.tugas_id === q.tugas_id); wajibKelas(u, t.kelas_id, 'kelola'); t.status = q.status === 'TUTUP' ? 'TUTUP' : 'BUKA'; return {}; },
    pengumpulanList(q, u) {
      const d = db(), t = d.Tugas.find((x) => x.tugas_id === q.tugas_id); if (!t) err('Tugas tidak ditemukan.', 404);
      const k = wajibKelas(u, t.kelas_id, 'peserta'), m = M();
      if (hak(u, k, m) !== 'kelola') return { tugas: tugasPublik(t), riwayat: d.Pengumpulan.filter((p) => p.tugas_id === t.tugas_id && p.nim === u.nim) };
      return { tugas: tugasPublik(t), kelas: ringkas(k), rekap: H_rekapTugas({ tugas: [t], pengumpulan: d.Pengumpulan, peserta: d.Peserta, mhs: m.mhsByNim }, { tugas_id: t.tugas_id }), folder_url: '' };
    },
    berkasUnduh(q) { const p = db().Pengumpulan.find((x) => x.file_id === q.file_id); return { nama: (p ? p.nama_file.replace(/\.\w+$/, '') : 'berkas') + '.txt', mime: 'text/plain', b64: btoa('Berkas contoh Mode Demo — di aplikasi asli berkas diunduh dari Google Drive.') }; },
    unggah(q, u) {
      const d = db(), t = d.Tugas.find((x) => x.tugas_id === q.tugas_id); wajibKelas(u, t.kelas_id, 'peserta'); if (t.status !== 'BUKA') err('Tugas sudah DITUTUP oleh dosen.');
      const files = q.files || []; if (!files.length) err('Pilih minimal satu berkas.'); if (files.length > +t.maks_file) err('Maksimal ' + t.maks_file + ' berkas untuk tugas ini.');
      const v = Math.max(0, ...d.Pengumpulan.filter((p) => p.tugas_id === t.tugas_id && p.nim === u.nim).map((p) => +p.versi)) + 1, now = nowIso(), tel = now.slice(0, 16) > t.tenggat ? 'YA' : 'TIDAK';
      const dasar = u.nim + '_' + u.nama.toUpperCase().replace(/[^A-Z0-9]+/g, '_') + '_' + t.judul.toUpperCase().replace(/[^A-Z0-9]+/g, '_').slice(0, 40);
      const out = files.map((f, i) => { const ext = f.name.split('.').pop().toLowerCase(), nama = dasar + (files.length > 1 ? '_' + (i + 1) : '') + (v > 1 ? '_v' + v : '') + '.' + ext, id = uid('F'); d.Pengumpulan.push({ tugas_id: t.tugas_id, kelas_id: t.kelas_id, nim: u.nim, nama: u.nama, nama_file: nama, file_url: '#', file_id: id, waktu: now, terlambat: tel, versi: String(v), urut: String(i + 1) }); return { nama, id }; });
      return { versi: v, terlambat: tel === 'YA', waktu: now, berkas: out };
    },
    akunList(q, u) {
      const d = db(), m = M();
      const out = { dosen: d.Dosen.map((x) => Object.assign({}, x, { kelas: d.Kelas.filter((k) => k.dosen_ids.split(',').includes(x.dosen_id) && bolehProdi(u, k.prodi)).map((k) => k.nama_kelas) })),
        mahasiswa: d.Mahasiswa.filter((x) => bolehProdi(u, x.prodi)).map((x) => Object.assign({}, x, { kelas: (m.kelasByNim[x.nim] || []).length })) };
      if (u.peran === 'SUPER') out.admin = d.Admin.slice();
      return out;
    },
    dosenSet(q, u) {
      const d = db(); if (u.peran === 'PRODI') err('Admin Prodi tidak boleh menyetujui atau mengubah status akun dosen.', 403);
      if (q.aksi === 'TAMBAH') { if (!/@/.test(q.email || '') || String(q.nama || '').length < 3) err('Nama dan email dosen wajib valid.'); d.Dosen.push({ dosen_id: uid('D'), nama: q.nama, email: q.email.toLowerCase(), status: 'AKTIF', didaftar: nowIso() }); return {}; }
      const x = d.Dosen.find((y) => y.dosen_id === q.dosen_id); if (!x) err('Dosen tidak ditemukan.', 404);
      if (q.aksi === 'SETUJU' || q.aksi === 'AKTIF') x.status = 'AKTIF'; else if (q.aksi === 'NONAKTIF') x.status = 'NONAKTIF'; else if (q.aksi === 'RESET') x.email = q.email; else if (q.aksi === 'TOLAK' || q.aksi === 'HAPUS') d.Dosen = d.Dosen.filter((y) => y !== x);
      return {};
    },
    adminSet(q, u) {
      const d = db();
      if (q.aksi === 'TAMBAH') { d.Admin.push({ admin_id: uid('A'), nama: q.nama, peran: q.peran, prodi: q.peran === 'PRODI' ? q.prodi : '', email: q.email.toLowerCase(), status: 'AKTIF', didaftar: nowIso(), disetujui_oleh: u.email }); return {}; }
      const x = d.Admin.find((y) => y.admin_id === q.admin_id); if (!x) err('Admin tidak ditemukan.', 404);
      if (q.aksi === 'SETUJU' || q.aksi === 'AKTIF') { x.status = 'AKTIF'; x.disetujui_oleh = u.email; } else if (q.aksi === 'NONAKTIF') x.status = 'NONAKTIF'; else if (q.aksi === 'UBAH') { x.peran = q.peran || x.peran; x.prodi = q.prodi; } else if (q.aksi === 'RESET') x.email = q.email; else d.Admin = d.Admin.filter((y) => y !== x);
      return {};
    },
    mhsReset(q, u) { const x = db().Mahasiswa.find((y) => y.nim === q.nim); if (!x) err('NIM tidak ditemukan.', 404); if (!bolehProdi(u, x.prodi)) err('Akses ditolak: data prodi ' + x.prodi + ' di luar cakupan Anda.', 403); x.email = ''; return {}; },
    mhsImpor(q, u) {
      const d = db(); let baru = 0, ps = 0;
      (q.rows || []).forEach((r) => { const nim = String(r.nim || '').trim(), prodi = String(r.prodi || '').toUpperCase(); if (!/^\d{6,15}$/.test(nim) || !['RI', 'K3', 'MSDM'].includes(prodi) || !bolehProdi(u, prodi)) return; if (!d.Mahasiswa.some((x) => x.nim === nim)) { if (!q.dryRun) d.Mahasiswa.push({ nim, nama: r.nama || '', prodi, email: '', didaftar: '' }); baru++; } if (r.kelas_id && !d.Peserta.some((p) => p.kelas_id === r.kelas_id && p.nim === nim)) { if (!q.dryRun) d.Peserta.push({ kelas_id: r.kelas_id, nim }); ps++; } });
      return { baru, ubah: 0, peserta: ps };
    },
    laporan(q, u) {
      const c = cakupan(u, q), p = c.p, f = c.f, j = q.jenis || 'kehadiran';
      if (j === 'kehadiran') return { rows: H_rekapKehadiran(p, f), maks: p.maks };
      if (j === 'risiko') return { rows: H_risiko(H_rekapKehadiran(p, f), q.ambang || p.ambang), ambang: +q.ambang || p.ambang };
      if (j === 'bap') { f.status = q.status || ''; f.dosen = q.dosen || ''; return { rows: H_rekapBap(p, f) }; }
      if (j === 'statistik') return H_statistik(H_rekapKehadiran(p, f), p.maks);
      if (j === 'tugas') { const ids = new Set(p.kelas.filter((k) => !f.prodi || k.prodi === f.prodi).map((k) => k.kelas_id)), tg = db().Tugas.filter((t) => ids.has(t.kelas_id)); return { rows: H_rekapTugas({ tugas: tg, pengumpulan: db().Pengumpulan, peserta: p.peserta, mhs: p.mhs }, { kelas_id: f.kelas_id, tugas_id: q.tugas_id }), tugas: tg.map(tugasPublik) }; }
      err('Jenis laporan tidak dikenal.');
    },
    buatRekap(q, u) { const prodi = q.prodi || u.prodi; if (!prodi) err('Pilih prodi.'); db().rekapTerakhir = nowIso(); const c = cakupan(u, { prodi }); return { url: '', demo: true, nama: 'Rekap_' + prodi + '_demo', baris: H_rekapKehadiran(c.p, { prodi }).length, bap: H_rekapBap(c.p, { prodi }).length }; },
    eksporPDF() { return { demo: true }; },
    pengaturanGet(q, u) { const d = db(); return { pengaturan: Object.keys(d.Pengaturan).map((k) => ({ kunci: k, nilai: d.Pengaturan[k], keterangan: '', ubah: k !== 'ARSIP_LOG_ID' })), rahasia: { SESSION_SECRET: true, QR_HMAC_KEY: true, EMERGENCY_PASS_HASH: true }, spreadsheet: '', qrAktif: Object.keys(qrAktif()).length, versi: '2.1.0-demo' }; },
    pengaturanSave(q) { const d = db(); let n = 0; Object.keys(q.nilai || {}).forEach((k) => { if (k in d.Pengaturan && d.Pengaturan[k] !== String(q.nilai[k])) { d.Pengaturan[k] = String(q.nilai[k]); n++; } }); return { diubah: n }; },
    migrasiPindai() { err('Migrasi tidak tersedia di Mode Demo.'); }, migrasiJalankan() { err('Migrasi tidak tersedia di Mode Demo.'); }
  };
  const PERAN_AKSI = { kelasSave: 'A', kelasHapus: 'A', akunList: 'A', dosenSet: 'A', adminSet: 'S', mhsReset: 'A', mhsImpor: 'A', buatRekap: 'A', laporan: 'AD', eksporPDF: 'AD', pengaturanGet: 'A', pengaturanSave: 'S', tugasSave: 'AD', tugasStatus: 'AD', qrBuka: 'AD', qrTutup: 'AD', sesiVerifikasi: 'AD', pesertaAdd: 'AD', pesertaRemove: 'AD', pjSet: 'AD', unggah: 'M', scan: 'M' };

  const DemoServer = {
    ROLES,
    async handle(action, data, token) {
      await new Promise((r) => setTimeout(r, 60 + Math.random() * 120)); // latensi kecil agar realistis
      try {
        if (action === 'batch') { const out = []; for (const c of (data.calls || [])) out.push(await this.handle(c.action, c.data, token)); return { success: true, data: out.map((x) => x) }; }
        if (action === 'login' || action === 'loginDarurat') err('Login tidak dipakai di Mode Demo.');
        const fn = R[action]; if (!fn) err('Aksi tidak dikenal: ' + action, 404);
        let u = null;
        if (!['ping', 'config'].includes(action)) {
          const role = ROLES[token]; if (!role) err('Sesi demo berakhir.', 401);
          u = siapa(role.email);
          if (u.peran === 'BARU' && !['me', 'daftar'].includes(action)) err('Lengkapi pendaftaran akun terlebih dahulu.', 403);
          const syarat = PERAN_AKSI[action];
          if (syarat && u.peran !== 'SUPER') {
            const ok = (syarat.includes('A') && ['AKADEMIK', 'PRODI'].includes(u.peran) && !(syarat === 'S')) || (syarat.includes('D') && u.peran === 'DOSEN') || (syarat === 'M' && u.peran === 'MHS');
            if (!ok) err('Akses ditolak untuk peran Anda.', 403);
          }
        }
        const out = fn(data || {}, u);
        if (!['ping', 'config', 'me', 'dashboard', 'cari', 'kelasList', 'pesertaList', 'sesiList', 'sesiGet', 'qrStatus', 'tugasList', 'pengumpulanList', 'akunList', 'laporan', 'pengaturanGet', 'berkasUnduh'].includes(action) || action === 'qrStatus') simpan();
        return { success: true, data: JSON.parse(JSON.stringify(out === undefined ? null : out)) };
      } catch (e) { return { success: false, message: e.message, kode: e.kode || 500 }; }
    },
    reset() { localStorage.removeItem(KEY); DB = null; db(); },
    profilPeran(role) { return profil(siapa(ROLES[role].email)); }
  };
  W.DemoServer = DemoServer;
})(window);
