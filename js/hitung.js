/* Disalin otomatis dari backend/Hitung.gs — JANGAN diubah terpisah. */
/**
 * Hitung.gs — Mesin hitung murni (tanpa Sheets/Drive) untuk dashboard & laporan.
 * Berkas yang SAMA juga dipakai frontend (js/hitung.js) untuk Mode Demo,
 * sehingga angka dashboard = angka laporan = angka demo (UAT-04 & UAT-06).
 *
 * Format absensi ringkas (tuple): [sesi_id, kelas_id, nim, status]  status ∈ H|I|S|A
 * Hanya pertemuan berstatus TERVERIFIKASI yang dihitung dalam rekap.
 */
var H_STATUS = ['H', 'I', 'S', 'A'];
var H_HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

function H_pct(h, tot) { return tot ? Math.round(h / tot * 1000) / 10 : 0; }

function H_tglISO(d) {
  d = d instanceof Date ? d : new Date(d);
  if (isNaN(d)) return '';
  var m = d.getMonth() + 1, g = d.getDate();
  return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (g < 10 ? '0' : '') + g;
}

/** Index pertemuan terverifikasi + filter tanggal. */
function H_sesiValid(pertemuan, f) {
  f = f || {};
  var out = {};
  (pertemuan || []).forEach(function (p) {
    if (p.status !== 'TERVERIFIKASI') return;
    if (f.kelasSet && !f.kelasSet[p.kelas_id]) return;
    var t = String(p.tanggal || '').slice(0, 10);
    if (f.dari && t && t < f.dari) return;
    if (f.sampai && t && t > f.sampai) return;
    out[p.sesi_id] = p;
  });
  return out;
}

/**
 * Rekap Kehadiran P1–P14 (REQ-LAP-01).
 * @param {Object} d { kelas[], peserta[], mhs{nim:obj}, pertemuan[], absensi[[...]], maks }
 * @param {Object} f { prodi, kelas_id, dari, sampai }
 */
function H_rekapKehadiran(d, f) {
  f = f || {};
  var maks = Number(d.maks) || 14;
  var kelasMap = {}, kelasSet = {};
  (d.kelas || []).forEach(function (k) {
    if (f.prodi && k.prodi !== f.prodi) return;
    if (f.kelas_id && k.kelas_id !== f.kelas_id) return;
    kelasMap[k.kelas_id] = k; kelasSet[k.kelas_id] = true;
  });
  var sesi = H_sesiValid(d.pertemuan, { kelasSet: kelasSet, dari: f.dari, sampai: f.sampai });
  var baris = {}, urut = [];
  (d.peserta || []).forEach(function (p) {
    if (!kelasSet[p.kelas_id]) return;
    var key = p.kelas_id + '|' + p.nim;
    if (baris[key]) return;
    var k = kelasMap[p.kelas_id], m = (d.mhs || {})[p.nim] || {};
    var p14 = []; for (var i = 0; i < maks; i++) p14.push('');
    baris[key] = { kelas_id: k.kelas_id, prodi: k.prodi, kode_mk: k.kode_mk, nama_mk: k.nama_mk, nama_kelas: k.nama_kelas,
      nim: p.nim, nama: m.nama || '(belum terdaftar)', p: p14, H: 0, I: 0, S: 0, A: 0, total: 0, persen: 0 };
    urut.push(key);
  });
  (d.absensi || []).forEach(function (a) {
    var s = sesi[a[0]]; if (!s) return;
    var r = baris[a[1] + '|' + a[2]]; if (!r) return;
    var st = a[3]; if (H_STATUS.indexOf(st) < 0) return;
    var idx = Number(s.pertemuan_ke) - 1;
    if (idx >= 0 && idx < maks) {
      if (r.p[idx]) r[r.p[idx]]--; else r.total++;
      r.p[idx] = st; r[st]++;
    }
  });
  var rows = urut.map(function (k) { var r = baris[k]; r.persen = H_pct(r.H, r.total); return r; });
  rows.sort(function (a, b) { return (a.prodi + a.nama_mk + a.nama_kelas + a.nim).localeCompare(b.prodi + b.nama_mk + b.nama_kelas + b.nim); });
  return rows;
}

/** Mahasiswa berisiko (REQ-LAP-03). Hanya yang sudah punya minimal 1 pertemuan tercatat. */
function H_risiko(rekapRows, ambang) {
  ambang = Number(ambang) || 75;
  return rekapRows.filter(function (r) { return r.total > 0 && r.persen < ambang; })
    .sort(function (a, b) { return a.persen - b.persen; });
}

/** Rekap Pertemuan / BAP (REQ-LAP-02). */
function H_rekapBap(d, f) {
  f = f || {};
  var kelasMap = {};
  (d.kelas || []).forEach(function (k) { kelasMap[k.kelas_id] = k; });
  var hit = {};
  (d.absensi || []).forEach(function (a) {
    var c = hit[a[0]] || (hit[a[0]] = { H: 0, I: 0, S: 0, A: 0 });
    if (c[a[3]] !== undefined) c[a[3]]++;
  });
  var rows = [];
  (d.pertemuan || []).forEach(function (p) {
    var k = kelasMap[p.kelas_id]; if (!k) return;
    if (f.prodi && k.prodi !== f.prodi) return;
    if (f.kelas_id && k.kelas_id !== f.kelas_id) return;
    if (f.status && p.status !== f.status) return;
    if (f.dosen && String(k.dosen_ids || '').split(',').map(function (x) { return x.trim(); }).indexOf(f.dosen) < 0) return;
    var t = String(p.tanggal || '').slice(0, 10);
    if (f.dari && t && t < f.dari) return;
    if (f.sampai && t && t > f.sampai) return;
    var c = hit[p.sesi_id] || { H: 0, I: 0, S: 0, A: 0 }, tot = c.H + c.I + c.S + c.A;
    rows.push({ sesi_id: p.sesi_id, kelas_id: k.kelas_id, prodi: k.prodi, kode_mk: k.kode_mk, nama_mk: k.nama_mk, nama_kelas: k.nama_kelas,
      dosen_nama: k.dosen_nama, pertemuan_ke: Number(p.pertemuan_ke), tanggal: t, topik: p.topik, metode: p.metode,
      diisi_oleh: p.diisi_oleh, peran_pengisi: p.peran_pengisi, status: p.status, diverifikasi_oleh: p.diverifikasi_oleh,
      H: c.H, I: c.I, S: c.S, A: c.A, total: tot, persen: H_pct(c.H, tot) });
  });
  rows.sort(function (a, b) { return (a.prodi + a.nama_mk + a.nama_kelas).localeCompare(b.prodi + b.nama_mk + b.nama_kelas) || a.pertemuan_ke - b.pertemuan_ke; });
  return rows;
}

/** Statistik grafik (REQ-LAP-04): donat, tren P1–P14, % per prodi, % per kelas. */
function H_statistik(rekapRows, maks) {
  maks = Number(maks) || 14;
  var tot = { H: 0, I: 0, S: 0, A: 0 }, tren = [], prodi = {}, kelas = {};
  for (var i = 0; i < maks; i++) tren.push({ H: 0, n: 0 });
  rekapRows.forEach(function (r) {
    H_STATUS.forEach(function (s) { tot[s] += r[s]; });
    r.p.forEach(function (st, i) { if (st) { tren[i].n++; if (st === 'H') tren[i].H++; } });
    var pr = prodi[r.prodi] || (prodi[r.prodi] = { H: 0, n: 0, mhs: {} });
    pr.H += r.H; pr.n += r.total; pr.mhs[r.nim] = 1;
    var kk = kelas[r.kelas_id] || (kelas[r.kelas_id] = { label: r.nama_kelas + ' · ' + r.nama_mk, prodi: r.prodi, H: 0, n: 0 });
    kk.H += r.H; kk.n += r.total;
  });
  var semua = tot.H + tot.I + tot.S + tot.A;
  return {
    komposisi: tot, totalCatat: semua, persenHadir: H_pct(tot.H, semua),
    tren: tren.map(function (t, i) { return { label: 'P' + (i + 1), persen: t.n ? H_pct(t.H, t.n) : null }; }),
    perProdi: Object.keys(prodi).sort().map(function (k) { return { label: k, persen: H_pct(prodi[k].H, prodi[k].n), mhs: Object.keys(prodi[k].mhs).length }; }),
    perKelas: Object.keys(kelas).map(function (k) { return { kelas_id: k, label: kelas[k].label, prodi: kelas[k].prodi, persen: H_pct(kelas[k].H, kelas[k].n) }; })
      .sort(function (a, b) { return b.persen - a.persen; })
  };
}

/** Rekap pengumpulan tugas (REQ-LAP-05). Versi terakhir per mahasiswa. */
function H_rekapTugas(d, f) {
  f = f || {};
  var rows = [];
  (d.tugas || []).forEach(function (t) {
    if (f.kelas_id && t.kelas_id !== f.kelas_id) return;
    if (f.tugas_id && t.tugas_id !== f.tugas_id) return;
    var akhir = {};
    (d.pengumpulan || []).forEach(function (p) {
      if (p.tugas_id !== t.tugas_id) return;
      var c = akhir[p.nim];
      if (!c || Number(p.versi) > Number(c.versi) || (Number(p.versi) === Number(c.versi) && String(p.waktu) > String(c.waktu))) akhir[p.nim] = p;
    });
    var peserta = (d.peserta || []).filter(function (p) { return p.kelas_id === t.kelas_id; });
    peserta.forEach(function (p) {
      var a = akhir[p.nim], m = (d.mhs || {})[p.nim] || {};
      var berkas = a ? (d.pengumpulan || []).filter(function (x) { return x.tugas_id === t.tugas_id && x.nim === p.nim && String(x.versi) === String(a.versi); }) : [];
      rows.push({ tugas_id: t.tugas_id, judul: t.judul, kelas_id: t.kelas_id, nim: p.nim, nama: m.nama || a && a.nama || '',
        status: !a ? 'BELUM' : a.terlambat === 'YA' ? 'TERLAMBAT' : 'TEPAT',
        versi: a ? Number(a.versi) : 0, waktu: a ? a.waktu : '', berkas: berkas.map(function (b) { return { nama: b.nama_file, url: b.file_url, id: b.file_id }; }) });
    });
  });
  return rows;
}

/** Ringkasan untuk kartu dashboard admin/prodi (REQ-DASH-01/02). */
function H_dashboardAdmin(d, f, hariIni) {
  var rekap = H_rekapKehadiran(d, f);
  var stat = H_statistik(rekap, d.maks);
  var risiko = H_risiko(rekap, d.ambang);
  var nimAktif = {}, nimRisiko = {};
  rekap.forEach(function (r) { nimAktif[r.nim] = 1; });
  risiko.forEach(function (r) { nimRisiko[r.nim] = 1; });
  var kelasSet = {};
  (d.kelas || []).forEach(function (k) { if (!f.prodi || k.prodi === f.prodi) kelasSet[k.kelas_id] = k; });
  var hari = H_HARI[new Date(hariIni).getDay()], tgl = H_tglISO(hariIni);
  var jadwalHariIni = Object.keys(kelasSet).filter(function (id) { return String(kelasSet[id].jadwal || '').indexOf(hari) === 0; }).length;
  var sesiHariIni = (d.pertemuan || []).filter(function (p) { return kelasSet[p.kelas_id] && String(p.tanggal).slice(0, 10) === tgl; }).length;
  var menunggu = (d.pertemuan || []).filter(function (p) { return kelasSet[p.kelas_id] && p.status === 'MENUNGGU_VERIFIKASI'; }).length;
  var terverif = (d.pertemuan || []).filter(function (p) { return kelasSet[p.kelas_id] && p.status === 'TERVERIFIKASI'; }).length;
  return {
    kartu: { mahasiswa: Object.keys(nimAktif).length, pertemuanHariIni: Math.max(jadwalHariIni, sesiHariIni), sesiHariIni: sesiHariIni,
      persenHadir: stat.persenHadir, risiko: Object.keys(nimRisiko).length, bapTerverifikasi: terverif, bapMenunggu: menunggu },
    stat: stat, risiko: risiko.slice(0, 50)
  };
}
