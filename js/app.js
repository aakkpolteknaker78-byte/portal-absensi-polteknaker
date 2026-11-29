/* app.js — SPA Portal Absensi Polteknaker v2.1
 * Router hash (#/…) tanpa reload · render dari cache dulu (SWR) · optimistic UI · prefetch saat hover/sentuh menu.
 */
(function () {
  'use strict';
  const { ic, esc, $, $$, fmt, av, pill, toast, modal, konfirmasi, Tabel } = UI;
  const S = { me: null, kelas: [], badge: {}, config: {}, semester: '', rt: 0, demoRole: null, poll: null, dash: null };
  const root = document.getElementById('app');
  const PRODI = ['RI', 'K3', 'MSDM'];
  const PRODI_NAMA = { RI: 'Relasi Industri', K3: 'Keselamatan dan Kesehatan Kerja', MSDM: 'Manajemen SDM' };
  const isAdmin = () => S.me && ['SUPER', 'AKADEMIK', 'PRODI'].includes(S.me.peran);
  const isDosen = () => S.me && S.me.peran === 'DOSEN';
  const isMhs = () => S.me && S.me.peran === 'MHS';
  const isPJ = () => isMhs() && (S.me.pjKelas || []).length > 0;
  const ambang = () => Number(S.config.AMBANG_HADIR) || 80;
  const maksP = () => Number(S.config.MAKS_PERTEMUAN) || 14;
  const go = (h) => { if (location.hash === h) route(); else location.hash = h; };
  const errMsg = (e) => (e && e.message) || String(e);

  /* ================= TEMA ================= */
  const tema = { get: () => localStorage.getItem('pa_tema') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'),
    set(t) { document.documentElement.dataset.theme = t; localStorage.setItem('pa_tema', t); $$('[data-act=tema]').forEach((b) => { b.innerHTML = ic(t === 'dark' ? 'sun' : 'moon'); }); } };
  tema.set(tema.get());

  /* ================= BOOT ================= */
  API.onAuthFail = (m) => { if (!API.demo) { API.keluar(); S.me = null; toast(m || 'Sesi berakhir, silakan masuk lagi.', 'warn'); viewLogin(); } };
  API.onRetry = (n) => { if (n === 1) toast('Sedang diproses, mencoba lagi…', 'warn', 2000); };

  async function boot() {
    const qs = new URLSearchParams(location.search);
    const demoRole = qs.get('demo') !== null ? (qs.get('demo') || 'MHS') : localStorage.getItem('pa_demo_role');
    if (window.DEMO_START || demoRole) return mulaiDemo((demoRole || 'MHS').toUpperCase());
    if (!API.urlSiap()) return viewLogin();
    if (!API.token) return viewLogin();
    // render instan dari cache, lalu segarkan
    let tampil = false;
    try {
      await API.read('me', {}, { swr: (d, dariCache) => { terimaMe(d); if (!tampil) { tampil = true; mulaiApp(); } else if (!dariCache) refreshShell(); } });
    } catch (e) { if (!tampil) viewLogin(errMsg(e)); }
  }
  function terimaMe(d) { S.me = d.me; S.kelas = d.kelas || []; S.badge = d.badge || {}; S.config = d.config || S.config; S.semester = d.semester || S.config.SEMESTER || ''; }
  async function muatUlangMe() { try { const d = await API.call('me', {}); terimaMe(d); API.patchCache('me', {}, () => d); refreshShell(); } catch (e) { } }

  function mulaiDemo(role) {
    if (!DemoServer.ROLES[role]) role = 'MHS';
    API.demo = true; API.setSesi(role, 'demo:' + role); S.demoRole = role;
    localStorage.setItem('pa_demo_role', role);
    document.body.classList.add('has-demo');
    API.call('me', {}).then((d) => { terimaMe(d); mulaiApp(); });
  }
  function keluarDemo() { localStorage.removeItem('pa_demo_role'); API.demo = false; API.keluar(); S.me = null; S.demoRole = null; document.body.classList.remove('has-demo'); history.replaceState(null, '', location.pathname); viewLogin(); }

  function mulaiApp() {
    if (S.me.peran === 'BARU') return viewDaftar();
    renderShell();
    if (!window.__hashOn) { window.addEventListener('hashchange', route); window.__hashOn = true; }
    route();
  }

  /* ================= LOGIN ================= */
  function viewLogin(pesan) {
    stopPoll();
    document.title = 'Masuk · Portal Absensi Polteknaker';
    const siap = API.urlSiap();
    root.innerHTML = `<div class="auth"><section class="auth-hero"><div class="brand">${UI.LOGO}<div><b>Portal Absensi</b><small>Politeknik Ketenagakerjaan</small></div></div>
      <div><span class="pill nodot" style="background:rgba(255,255,255,.18);color:#fff">Semester ${esc(S.config.SEMESTER || 'Ganjil 2026/2027')} · v2.1</span>
      <h1>Presensi, BAP & Tugas dalam satu portal.</h1><p>Sistem sementara Subbagian AAKK selama migrasi SIAKAD.</p>
      <div class="auth-feat"><div>${ic('qr')} Scan QR 15 menit, kode berganti tiap 30 detik</div><div>${ic('checkSq')} BAP P1–P14 & verifikasi draf PJ</div><div>${ic('chart')} Rekap kehadiran, mahasiswa &lt; ${Number(S.config.AMBANG_HADIR) || 80}%, ekspor Excel & PDF</div></div></div>
      <small style="opacity:.75">© Politeknik Ketenagakerjaan · Kemnaker RI</small></section>
      <main class="auth-main"><div class="auth-card">
        <div><h2>Masuk ke portal</h2><p class="muted" style="margin:6px 0 0">Gunakan akun Gmail Anda. Satu Gmail hanya untuk satu peran.</p></div>
        ${pesan ? `<div class="note bad">${ic('alert', 'sm')}<p>${esc(pesan)}</p></div>` : ''}
        ${!siap ? `<div class="note warn">${ic('alert', 'sm')}<p><b>Konfigurasi belum lengkap.</b> Isi <code>GAS_URL</code> di <code>js/config.js</code> dengan URL /exec Apps Script. Sementara itu, Anda bisa mencoba Mode Demo.</p></div>` : ''}
        ${siap ? `<div class="card card-p stack" style="gap:14px">
          <div class="gbtn-wrap" id="gbtn">${siap ? '<div class="sk" style="width:240px;height:44px"></div>' : ''}</div>
          <div class="divider">atau</div>
          <details id="drt"><summary class="btn blk ghost">${ic('lock', 'sm')} Akses darurat (Super Admin)</summary>
            <form id="fDarurat" class="stack" style="gap:10px;margin-top:12px">
              <div class="fld"><label for="dU">Nama pengguna</label><input class="inp" id="dU" autocomplete="username" value="darurat" required></div>
              <div class="fld"><label for="dP">Kata sandi</label><input class="inp" id="dP" type="password" autocomplete="current-password" required></div>
              <button class="btn pri blk" type="submit">Masuk</button>
              <small class="muted">Sandi tercetak sekali di Log eksekusi saat setupAppEnvironment(). 5× salah = terkunci 15 menit.</small>
            </form></details>
        </div>` : ''}
        <button class="btn soft lg blk" data-act="demo">${ic('zap')} Coba Mode Demo (7 peran, tanpa backend)</button>
        <p class="muted small" style="margin:0;text-align:center"><a href="privacy.html">Kebijakan Privasi</a> · Butuh bantuan? Hubungi Subbagian AAKK</p>
      </div></main></div>`;
    $('[data-act=demo]').onclick = () => pilihPeranDemo();
    $('#fDarurat') && ($('#fDarurat').onsubmit = async (e) => {
      e.preventDefault(); const b = e.submitter || $('#fDarurat button'); b.classList.add('busy');
      try { const r = await API.call('loginDarurat', { user: $('#dU').value.trim(), pass: $('#dP').value }); API.setSesi(r.token, r.me.email); location.hash = '#/'; boot(); }
      catch (er) { toast(errMsg(er), 'bad'); b.classList.remove('busy'); }
    });
    if (siap) pasangGoogle();
  }
  async function pasangGoogle() {
    try {
      const cfg = await API.read('config', {}, { maxAge: 3600e3 });
      S.config = Object.assign({}, S.config, cfg);
      const box = $('#gbtn'); if (!box) return;
      if (!cfg.UI_CLIENT_ID) { box.innerHTML = `<div class="note info">${ic('info', 'sm')}<p>Login Google belum diaktifkan. Super Admin: masuk lewat akses darurat, lalu isi <b>UI_CLIENT_ID</b> di Pengaturan.</p></div>`; $('#drt').open = true; return; }
      await UI.muatSkrip('https://accounts.google.com/gsi/client');
      google.accounts.id.initialize({ client_id: cfg.UI_CLIENT_ID, callback: async (r) => {
        box.innerHTML = '<div class="row"><span class="boot"><span class="spin" style="width:28px;height:28px"></span></span> Memverifikasi akun…</div>';
        try { const res = await API.call('login', { credential: r.credential }); API.setSesi(res.token, res.me.email); location.hash = '#/'; boot(); }
        catch (e) { toast(errMsg(e), 'bad'); viewLogin(errMsg(e)); }
      }, auto_select: false, ux_mode: 'popup' });
      box.innerHTML = '';
      google.accounts.id.renderButton(box, { theme: tema.get() === 'dark' ? 'filled_black' : 'outline', size: 'large', shape: 'pill', text: 'signin_with', width: 300, locale: 'id' });
    } catch (e) { const box = $('#gbtn'); if (box) box.innerHTML = `<div class="note bad">${ic('alert', 'sm')}<p>${esc(errMsg(e))}</p></div>`; }
  }
  function pilihPeranDemo() {
    const info = { BARU: ['userPlus', 'Belum terdaftar; coba alur pendaftaran mandiri.'], MHS: ['school', 'Dimas Pratama — rekap kehadiran, scan QR, unggah tugas.'], PJ: ['star', 'Bella Safitri — PJ Kelas K3-3A, isi draf presensi & BAP.'], DOSEN: ['user', 'Dr. Rina Astuti — BAP, QR proyektor, verifikasi, tugas.'], PRODI: ['folder', 'Admin Prodi K3 — statistik & rekap satu prodi.'], AKADEMIK: ['users', 'Admin Akademik — lintas prodi, setujui dosen.'], SUPER: ['shield', 'Super Admin — semua hak + kelola admin & pengaturan.'] };
    const m = modal({ title: 'Mode Demo — pilih peran', sub: 'Data samaran tersimpan di browser ini saja; tidak menyentuh database.', icon: 'zap', size: 'lg',
      body: `<div class="role-grid">${Object.keys(DemoServer.ROLES).map((r, i) => `<button class="card role-card" data-r="${r}"><span class="row"><span class="tile sm blue">${ic(info[r][0])}</span><b>${i + 1}. ${esc(DemoServer.ROLES[r].label)}</b></span><span class="muted small">${esc(info[r][1])}</span></button>`).join('')}</div>` });
    m.$$('[data-r]').forEach((b) => { b.onclick = () => { m.close(); location.hash = '#/'; mulaiDemo(b.dataset.r); }; });
  }

  /* ================= PENDAFTARAN (Pengguna Baru) ================= */
  function viewDaftar() {
    stopPoll();
    const me = S.me;
    const menunggu = me.pengajuan;
    root.innerHTML = `${demoBar()}<div class="auth" style="grid-template-columns:1fr"><main class="auth-main"><div class="auth-card" style="width:min(720px,100%)">
      <div class="brand">${UI.LOGO}<div><b>Portal Absensi</b><small>Politeknik Ketenagakerjaan</small></div></div>
      ${menunggu ? `<div class="card card-p hasil"><span class="tile orange">${ic('hourglass', 'xl')}</span><h3>Pengajuan sedang ditinjau</h3>
        <p class="muted" style="margin:0">Akun <b>${esc(me.email)}</b> mengajukan peran <b>${me.pengajuan === 'DOSEN' ? 'Dosen Pengampu' : 'Admin'}</b> dan berstatus ${pill(me.status)}. Anda akan bisa masuk setelah disetujui ${me.pengajuan === 'DOSEN' ? 'Admin Akademik' : 'Super Admin'}.</p>
        <div class="row"><button class="btn" data-act="cek">${ic('refresh', 'sm')} Periksa lagi</button><button class="btn ghost" data-act="keluar">${ic('logout', 'sm')} Keluar</button></div></div>`
      : `<div><h2>Selamat datang 👋</h2><p class="muted" style="margin:6px 0 0">Akun <b>${esc(me.email)}</b> belum terdaftar. Pilih peran Anda — satu Gmail hanya untuk satu peran, dan NIM akan terkunci ke Gmail ini.</p></div>
      <div class="seg blk" role="tablist"><button class="on" data-j="MHS">${ic('school', 'sm')} Mahasiswa</button><button data-j="DOSEN">${ic('user', 'sm')} Dosen</button><button data-j="ADMIN">${ic('shield', 'sm')} Admin</button></div>
      <form class="card card-p stack" id="fDaftar" style="gap:14px" novalidate></form>
      <button class="btn ghost" data-act="keluar">${ic('logout', 'sm')} Keluar / ganti akun</button>`}
      </div></main></div>`;
    pasangDemoBar();
    $$('[data-act=keluar]').forEach((b) => { b.onclick = logout; });
    const cek = $('[data-act=cek]'); if (cek) cek.onclick = async () => { cek.classList.add('busy'); const d = await API.call('me', {}); terimaMe(d); mulaiApp(); };
    if (menunggu) return;
    let jenis = 'MHS';
    const form = $('#fDaftar');
    const isi = () => {
      form.innerHTML = jenis === 'MHS' ? `
        <div class="grid g2"><div class="fld"><label for="rNim">NIM</label><input class="inp mono" id="rNim" inputmode="numeric" maxlength="15" placeholder="2024010042" required><small>Pastikan benar — NIM terkunci ke Gmail ini.</small></div>
        <div class="fld"><label for="rProdi">Program Studi</label><select class="inp" id="rProdi">${PRODI.map((p) => `<option value="${p}">${p} — ${PRODI_NAMA[p]}</option>`).join('')}</select></div></div>
        <div class="fld"><label for="rNama">Nama lengkap</label><input class="inp" id="rNama" value="${esc(me.nama)}" required></div>
        <div class="note info">${ic('info', 'sm')}<p>Salah memasukkan NIM atau Gmail? Pemulihan hanya lewat fitur <b>Reset</b> oleh Admin Akademik / Admin Prodi.</p></div>
        <button class="btn pri lg" type="submit">Daftar sebagai Mahasiswa</button>`
        : jenis === 'DOSEN' ? `<div class="fld"><label for="rNama">Nama lengkap & gelar</label><input class="inp" id="rNama" value="${esc(me.nama)}" placeholder="Dr. Nama Lengkap, M.Pd." required></div>
        <div class="note info">${ic('info', 'sm')}<p>Akun dosen berstatus <b>MENUNGGU</b> sampai disetujui Admin Akademik.</p></div><button class="btn pri lg" type="submit">Ajukan akun Dosen</button>`
        : `<div class="fld"><label for="rNama">Nama lengkap</label><input class="inp" id="rNama" value="${esc(me.nama)}" required></div>
        <div class="grid g2"><div class="fld"><label for="rPeran">Peran</label><select class="inp" id="rPeran"><option value="AKADEMIK">Admin Akademik</option><option value="PRODI">Admin Prodi</option></select></div>
        <div class="fld"><label for="rProdi">Prodi (untuk Admin Prodi)</label><select class="inp" id="rProdi">${PRODI.map((p) => `<option>${p}</option>`).join('')}</select></div></div>
        <button class="btn pri lg" type="submit">Ajukan akun Admin</button>`;
    };
    isi();
    $$('[data-j]').forEach((b) => { b.onclick = () => { $$('[data-j]').forEach((x) => x.classList.toggle('on', x === b)); jenis = b.dataset.j; isi(); }; });
    form.onsubmit = async (e) => {
      e.preventDefault(); const b = form.querySelector('button[type=submit]');
      const data = { jenis, nama: $('#rNama').value.trim(), nim: $('#rNim') ? $('#rNim').value.trim() : '', prodi: $('#rProdi') ? $('#rProdi').value : '', peran: $('#rPeran') ? $('#rPeran').value : '' };
      if (data.nama.length < 3) return toast('Nama lengkap wajib diisi.', 'bad');
      if (jenis === 'MHS' && !/^\d{6,15}$/.test(data.nim)) return toast('NIM harus 6–15 digit angka.', 'bad');
      if (jenis === 'MHS' && !(await konfirmasi({ title: 'Kunci NIM ke Gmail ini?', html: `NIM <b class="mono">${esc(data.nim)}</b> akan terikat permanen ke <b>${esc(me.email)}</b>.`, ok: 'Ya, daftar' }))) return;
      b.classList.add('busy');
      try { await API.call('daftar', data); const d = await API.call('me', {}); terimaMe(d); API.patchCache('me', {}, () => d); toast('Pendaftaran berhasil', 'ok'); mulaiApp(); }
      catch (er) { toast(errMsg(er), 'bad'); b.classList.remove('busy'); }
    };
  }

  /* ================= SHELL ================= */
  function navItems() {
    const b = S.badge || {};
    if (isMhs()) return [
      { h: '#/', t: 'Beranda', i: 'home', bn: 1 }, { h: '#/kehadiran', t: 'Kehadiran', i: 'calendar', bn: 1 },
      { h: '#/scan', t: 'Scan QR', i: 'qr', bn: 1, scan: 1 }, { h: '#/tugas', t: 'Tugas', i: 'file', bn: 1 },
      ...(isPJ() ? [{ h: '#/kelas', t: 'Kelas PJ', i: 'star' }] : []), { h: '#/profil', t: 'Profil', i: 'user', bn: 1 }];
    if (isDosen()) return [
      { h: '#/', t: 'Dashboard', i: 'grid', bn: 1 }, { h: '#/kelas', t: 'Jadwal & BAP', i: 'calendar', bn: 1 },
      { h: '#/verifikasi', t: 'Verifikasi Draf', i: 'checkSq', badge: b.verifikasi, bn: 1 }, { h: '#/tugas', t: 'Tugas Kuliah', i: 'file', bn: 1 },
      { h: '#/laporan', t: 'Laporan', i: 'chart', bn: 1 }];
    const L = [{ h: '#/', t: 'Dashboard', i: 'grid', bn: 1 }, { h: '#/kelas', t: 'Kelas', i: 'school', bn: 1 }, { h: '#/laporan', t: 'Laporan & Rekap', i: 'chart', bn: 1 },
      { h: '#/verifikasi', t: 'BAP Menunggu', i: 'checkSq', badge: b.verifikasi }, { h: '#/akun', t: 'Kelola Akun', i: 'userCog', badge: b.akun, bn: 1 }];
    if (S.me.peran !== 'PRODI') L.push({ h: '#/pengaturan', t: S.me.peran === 'SUPER' ? 'Pengaturan' : 'Pengaturan (lihat)', i: 'settings' });
    L.push({ h: '#/profil', t: 'Profil', i: 'user', bn: 1 });
    return L;
  }
  const peranLabel = () => isPJ() ? 'Mahasiswa · PJ Kelas' : UI.PERAN_LABEL[S.me.peran] + (S.me.peran === 'PRODI' ? ' ' + S.me.prodi : '');
  function demoBar() {
    if (!API.demo) return '';
    return `<div class="demo-bar no-print">${ic('zap', 'sm')} Mode Demo aktif — data samaran, tidak tersimpan ke database.<span class="sp"></span>
      <label class="row" style="gap:6px">Peran: <select data-act="demoRole">${Object.keys(DemoServer.ROLES).map((r) => `<option value="${r}" ${r === S.demoRole ? 'selected' : ''}>${esc(DemoServer.ROLES[r].label)}</option>`).join('')}</select></label>
      <button data-act="demoReset">Reset data</button><button data-act="demoOut">Keluar demo</button></div>`;
  }
  function pasangDemoBar() {
    const s = $('[data-act=demoRole]'); if (!s) return;
    s.onchange = () => { API.basi(['']); location.hash = '#/'; mulaiDemo(s.value); };
    $('[data-act=demoReset]').onclick = async () => { if (await konfirmasi({ title: 'Reset data demo?', msg: 'Semua perubahan di Mode Demo akan dikembalikan ke data awal.' })) { DemoServer.reset(); mulaiDemo(S.demoRole); toast('Data demo direset', 'ok'); } };
    $('[data-act=demoOut]').onclick = keluarDemo;
  }
  function renderShell() {
    const items = navItems(), me = S.me;
    const tombol = isDosen() ? `<button class="btn pri hide-m" data-act="pertemuanBaru">${ic('plus', 'sm')} Pertemuan Baru</button>`
      : isAdmin() ? `<button class="btn pri hide-m" data-act="buatRekap">${ic('sheet', 'sm')} Buat Rekap</button>`
      : `<a class="btn pri hide-m" href="#/scan">${ic('qr', 'sm')} Scan QR</a>`;
    root.innerHTML = `${demoBar()}<div class="layout">
      <aside class="side" aria-label="Menu utama"><div class="side-top"><div class="brand">${UI.LOGO}<div><b>Portal Absensi</b><small>Politeknik Ketenagakerjaan</small></div></div></div>
        <nav class="nav">${items.map((x) => `<a href="${x.h}" data-nav="${x.h}">${ic(x.i)}<span>${esc(x.t)}</span>${x.badge ? `<span class="badge">${x.badge}</span>` : ''}</a>`).join('')}</nav>
        <div class="side-foot"><div class="help-card"><span class="row nowrap">${ic('book', 'sm')}<b>Panduan Portal</b></span><span class="muted">Semester ${esc(S.semester)} · v2.1</span>
          <button class="btn sm blk" data-intro style="margin-bottom:6px">${ic('book', 'sm')} Panduan singkat</button>
          ${panduanInfo().url ? `<a class="btn sm blk" href="${esc(panduanInfo().url)}" target="_blank" rel="noopener">${ic('download', 'sm')} ${esc(panduanInfo().label)}</a>` : ''}</div>
          <button class="me-card" data-act="profil">${av(me.nama, me.foto)}<span class="t"><b>${esc(me.nama || me.email)}</b><small>${esc(peranLabel())}</small></span>${ic('chevR', 'sm')}</button></div></aside>
      <div class="main"><header class="head">
        <div class="greet"><h1>${sapa()}, ${esc(namaPendek(me.nama))} 👋</h1><p id="subGreet">${esc(ringkasSapa())}</p></div>
        <div class="search rel" id="gSearch"><span>${ic('search', 'sm')}</span><input type="search" placeholder="Cari mahasiswa, kelas, tugas…" aria-label="Pencarian global"></div>
        <span class="chip-date">${ic('calendar', 'sm')} ${fmt.tgl(new Date())}</span>
        <div class="rel"><button class="icon-btn" data-act="notif" aria-label="Notifikasi">${ic('bell')}${notifs().length ? '<span class="dot"></span>' : ''}</button></div>
        <button class="icon-btn" data-act="tema" aria-label="Ganti tema">${ic(tema.get() === 'dark' ? 'sun' : 'moon')}</button>
        ${tombol}</header>
        <main class="view" id="view" tabindex="-1"></main></div>
      <nav class="bnav" aria-label="Menu bawah">${items.filter((x) => x.bn).slice(0, 5).map((x) => x.scan ? `<a href="${x.h}" data-nav="${x.h}" class="scan-c"><span class="ico-c">${ic('qr', 'lg')}</span>${esc(x.t)}</a>` : `<a href="${x.h}" data-nav="${x.h}">${ic(x.i)}<span>${esc(x.t.split(' ')[0])}</span>${x.badge ? `<span class="badge">${x.badge}</span>` : ''}</a>`).join('')}</nav></div>`;
    pasangDemoBar();
    root.onclick = aksiGlobal;
    // prefetch saat hover/sentuh menu → pindah halaman terasa instan
    $$('[data-nav]').forEach((a) => { const f = () => prefetch(a.getAttribute('href')); a.addEventListener('pointerenter', f, { once: true }); a.addEventListener('touchstart', f, { once: true, passive: true }); });
    pasangCari();
  }
  /** Perbarui menu/lencana/header tanpa menyentuh isi halaman yang sedang tampil. */
  function refreshShell() {
    if (!$('.layout')) return;
    const lama = $('#view'), y = window.scrollY;
    renderShell();
    const baru = $('#view'); if (lama && baru) baru.replaceWith(lama);
    tandaiNav(location.hash); window.scrollTo(0, y);
  }
  const sapa = () => { const j = new Date().getHours(); return j < 11 ? 'Selamat pagi' : j < 15 ? 'Selamat siang' : j < 18 ? 'Selamat sore' : 'Selamat malam'; };
  const namaPendek = (n) => { n = String(n || '').replace(/,.*$/, ''); const p = n.split(' '); return /^(dr|ir|prof)\.?$/i.test(p[0]) ? p.slice(0, 2).join(' ') : p[0] || ''; };
  function ringkasSapa() {
    if (isMhs()) return `NIM ${S.me.nim} · ${S.me.prodi} · Semester ${S.semester}`;
    if (isDosen()) return `${S.kelas.length} kelas diampu · Semester ${S.semester}`;
    return `${peranLabel()} · ${S.me.peran === 'PRODI' ? PRODI_NAMA[S.me.prodi] : 'Semua prodi'} · ${S.semester}`;
  }
  function notifs() {
    const n = [], b = S.badge || {};
    if (b.verifikasi) n.push({ i: 'checkSq', t: `${b.verifikasi} BAP menunggu verifikasi`, h: '#/verifikasi' });
    if (b.akun) n.push({ i: 'userCog', t: `${b.akun} akun menunggu persetujuan`, h: '#/akun' });
    const d = S.dash;
    if (isMhs() && d) {
      (d.sesiAktif || []).forEach((s) => n.push({ i: 'qr', t: `Presensi dibuka: ${s.kelas}`, h: '#/scan' }));
      (d.kehadiran || []).filter((k) => k.total && k.persen < ambang()).forEach((k) => n.push({ i: 'alert', t: `Kehadiran ${k.nama_mk} ${fmt.pct(k.persen)} (< ${ambang()}%)`, h: '#/kehadiran' }));
      (d.tugas || []).filter((t) => !t.saya && new Date(t.tenggat) - Date.now() < 2 * 864e5 && new Date(t.tenggat) > Date.now()).forEach((t) => n.push({ i: 'clock', t: `Tenggat ${fmt.relatif(t.tenggat)}: ${t.judul}`, h: '#/tugas/' + t.tugas_id }));
    }
    return n;
  }
  function tandaiNav(h) {
    const p = (h || '#/').split('/')[1] || '';
    $$('[data-nav]').forEach((a) => { const q = a.getAttribute('href').split('/')[1] || ''; const on = q === p || (p === 'sesi' && q === 'kelas') || (p === 'qr' && q === 'kelas'); a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  }

  /* ---------- aksi global (delegasi) ---------- */
  async function aksiGlobal(e) {
    const el = e.target.closest('[data-act]'); if (!el) return;
    const a = el.dataset.act;
    if (a === 'tema') tema.set(tema.get() === 'dark' ? 'light' : 'dark');
    else if (a === 'profil') go('#/profil');
    else if (a === 'notif') { e.stopPropagation(); bukaNotif(el); }
    else if (a === 'pertemuanBaru') pertemuanBaru();
    else if (a === 'buatRekap') buatRekap();
  }
  function bukaNotif(btn) {
    const ada = btn.parentNode.querySelector('.drop'); if (ada) { ada.remove(); return; }
    const n = notifs(), d = document.createElement('div'); d.className = 'drop';
    d.innerHTML = n.length ? n.map((x) => `<a href="${x.h}"><span class="tile sm blue">${ic(x.i, 'sm')}</span><span>${esc(x.t)}</span></a>`).join('') : `<div class="it muted">${ic('checkC', 'sm')} Tidak ada notifikasi baru.</div>`;
    btn.parentNode.appendChild(d);
    setTimeout(() => document.addEventListener('click', function f() { d.remove(); document.removeEventListener('click', f); }), 0);
  }
  function pasangCari() {
    const box = $('#gSearch'); if (!box) return; const inp = box.querySelector('input');
    const tutup = () => { const r = box.querySelector('.search-res'); if (r) r.remove(); };
    inp.addEventListener('input', UI.debounce(async () => {
      const q = inp.value.trim(); if (q.length < 2) return tutup();
      try {
        const r = await API.read('cari', { q }, { persist: false });
        tutup(); const d = document.createElement('div'); d.className = 'search-res';
        const g = (judul, arr, f) => arr.length ? `<div class="grp">${judul}</div>` + arr.map(f).join('') : '';
        d.innerHTML = (g('Mahasiswa', r.mahasiswa, (m) => `<a href="#/laporan?q=${encodeURIComponent(m.nim)}">${esc(m.nama || '(belum terdaftar)')} <span class="muted mono small">${esc(m.nim)} · ${esc(m.prodi)}</span></a>`)
          + g('Kelas', r.kelas, (k) => `<a href="#/kelas/${esc(k.kelas_id)}">${esc(k.nama_mk)} <span class="muted small">· ${esc(k.nama_kelas)}</span></a>`)
          + g('Tugas', r.tugas, (t) => `<a href="#/tugas/${esc(t.tugas_id)}">${esc(t.judul)}</a>`)) || '<div class="kosong small">Tidak ditemukan.</div>';
        box.appendChild(d);
      } catch (e) { }
    }, 300));
    inp.addEventListener('blur', () => setTimeout(tutup, 200));
  }

  /* ================= ROUTER ================= */
  const RUTE = [
    [/^$/, () => isMhs() ? pgBerandaMhs : isDosen() ? pgDashDosen : pgDashAdmin],
    [/^kehadiran$/, () => pgKehadiran], [/^scan(?:\/([\w-]+)\/([A-Z0-9]+))?$/i, () => pgScan],
    [/^kelas$/, () => pgKelas], [/^kelas\/([\w-]+)$/, () => pgKelasDetail], [/^kelas\/([\w-]+)\/peserta$/, () => pgPeserta],
    [/^sesi\/([\w-]+)\/(\d+)$/, () => pgSesi], [/^qr\/([\w-]+)$/, () => pgQr], [/^verifikasi$/, () => pgVerifikasi],
    [/^tugas$/, () => pgTugas], [/^tugas\/([\w-]+)$/, () => pgTugasDetail], [/^laporan$/, () => pgLaporan],
    [/^akun$/, () => pgAkun], [/^pengaturan$/, () => pgPengaturan], [/^profil$/, () => pgProfil]
  ];
  function parseHash(h) { const [p, q] = String(h || '').replace(/^#\/?/, '').split('?'); return { path: p || '', q: new URLSearchParams(q || '') }; }
  function route() {
    if (!S.me) return;
    if (S.me.peran === 'BARU') return viewDaftar();
    if (!$('#view')) renderShell();
    if (!root._introOn) { root._introOn = true; root.addEventListener('click', (e) => { if (e.target.closest('[data-intro]')) { e.preventDefault(); tampilkanIntro(true); } }); }
    if (!S.introTampil) { S.introTampil = true; setTimeout(() => tampilkanIntro(false), 400); }
    stopPoll();
    const { path, q } = parseHash(location.hash);
    let fn = null, m = null;
    for (const [re, f] of RUTE) { m = path.match(re); if (m) { fn = f(); break; } }
    const view = $("#view"); view.onclick = null; S.rt++;
    tandaiNav(location.hash);
    if (!fn) { view.innerHTML = kosong('Halaman tidak ditemukan', 'alert', '<a class="btn" href="#/">Kembali ke beranda</a>'); return; }
    view.scrollTop = 0; window.scrollTo(0, 0);
    try { fn(view, m.slice(1), q); } catch (e) { console.error(e); view.innerHTML = kosong(errMsg(e), 'alert'); }
  }
  /** Ambil data dengan SWR; draw dipanggil dari cache lalu data segar, hanya bila rute belum berganti. */
  function pakai(view, action, data, draw, opt) {
    const tok = S.rt; let ada = false;
    return API.read(action, data, Object.assign({}, opt, { swr: (d, cached) => { if (tok !== S.rt) return; ada = true; try { draw(d, cached); } catch (e) { console.error(e); } } }))
      .catch((e) => { if (tok !== S.rt) return; if (!ada) view.innerHTML = kosong(errMsg(e), e.kode === 403 ? 'lock' : 'alert', `<button class="btn" onclick="location.reload()">${ic('refresh', 'sm')} Muat ulang</button>`); else toast(errMsg(e), 'bad'); });
  }
  function prefetch(h) {
    const { path } = parseHash(h);
    if (path === '' ) API.read('dashboard', {}).catch(() => { });
    else if (path === 'tugas') API.read('tugasList', {}).catch(() => { });
    else if (path === 'kelas') API.read('kelasList', {}).catch(() => { });
    else if (path === 'kehadiran') API.read('dashboard', {}).catch(() => { });
    else if (path === 'akun' && isAdmin()) API.read('akunList', {}).catch(() => { });
    else if (path === 'verifikasi') API.read('laporan', { jenis: 'bap', status: 'MENUNGGU_VERIFIKASI' }).catch(() => { });
  }
  function stopPoll() { if (S.poll) { clearInterval(S.poll); S.poll = null; } if (S.tick) { clearInterval(S.tick); S.tick = null; } if (S.cam) { S.cam(); S.cam = null; } }
  const kosong = (t, i, extra) => `<div class="card"><div class="kosong"><span class="tile blue">${ic(i || 'info')}</span><b>${esc(t)}</b>${extra || ''}</div></div>`;
  const skel = (n) => `<div class="grid g4 keep2">${'<div class="card card-p"><div class="sk h" style="width:60%"></div><div class="sk h" style="height:28px;width:40%"></div><div class="sk h"></div></div>'.repeat(4)}</div><div class="grid g-main" style="margin-top:20px"><div class="sk blk" style="height:${n || 320}px"></div><div class="sk blk" style="height:${n || 320}px"></div></div>`;
  const statCard = (lbl, val, sub, icon, warna, foot, bad) => `<div class="card"><div class="stat"><span class="lbl">${esc(lbl)}</span><span class="tile ${warna}">${ic(icon)}</span><span class="val ${bad ? 'bad' : ''}">${val}</span><span class="sub">${esc(sub)}</span></div>${foot ? `<div class="stat-foot">${foot}</div>` : '<div style="height:16px"></div>'}</div>`;
  const pageH = (judul, sub, kanan, crumb) => `<div class="page-h"><div>${crumb ? `<div class="crumb">${crumb}</div>` : ''}<h2>${esc(judul)}</h2>${sub ? `<p>${sub}</p>` : ''}</div>${kanan ? `<div class="row">${kanan}</div>` : ''}</div>`;
  const kelasLabel = (k) => `${esc(k.nama_mk)} <span class="muted">· ${esc(k.nama_kelas)}</span>`;

  /* ================= DASHBOARD ADMIN ================= */
  function pgDashAdmin(view, _m, q) {
    let prodi = S.me.peran === 'PRODI' ? S.me.prodi : (q.get('prodi') || '');
    view.innerHTML = skel();
    const muat = () => pakai(view, 'dashboard', prodi ? { prodi } : {}, (d) => gambar(d));
    function gambar(d) {
      S.dash = d; const k = d.kartu, st = d.stat;
      view.innerHTML = `
      <div class="card card-p row between" style="margin-bottom:20px">
        <div class="row"><span class="muted small" style="font-weight:700;letter-spacing:.06em">FILTER PRODI:</span>
        ${S.me.peran === 'PRODI' ? `<span class="pill info nodot">${esc(S.me.prodi)} — ${esc(PRODI_NAMA[S.me.prodi])}</span>` : `<div class="seg">${['', ...PRODI].map((p) => `<button data-prodi="${p}" class="${p === prodi ? 'on' : ''}">${p ? esc(p) : 'Semua Prodi'}</button>`).join('')}</div>`}</div>
        <div class="row"><span class="chip-date" style="display:inline-flex">${ic('calendar', 'sm')} Semester ${esc(S.semester)}</span><button class="btn pri" data-act="buatRekap">${ic('sheet', 'sm')} Buat Rekap & Audit</button></div></div>
      <div class="grid g4 keep2">
        ${statCard('Total Mahasiswa', fmt.angka(k.mahasiswa), 'Mahasiswa aktif terdaftar di kelas', 'users', 'blue', `${ic('calendar', 'sm')} ${k.pertemuanHariIni} pertemuan terjadwal hari ini`)}
        ${statCard('Kehadiran Semester', fmt.pct(st.persenHadir), 'Realisasi semester', 'trendUp', 'green', `${ic('checkC', 'sm')} Target ≥ ${ambang()}% · <b class="${st.persenHadir >= ambang() ? 'up' : 'down'}">${st.persenHadir >= ambang() ? 'tercapai' : 'di bawah target'}</b>`)}
        ${statCard('BAP Terverifikasi', fmt.angka(k.bapTerverifikasi), 'Berita acara sah', 'checkSq', 'violet', `${ic('clock', 'sm')} <b>${k.bapMenunggu}</b> draf menunggu verifikasi`)}
        ${statCard(`Kehadiran < ${ambang()}%`, fmt.angka(k.risiko), 'Mahasiswa perlu perhatian', 'alert', 'red', `<a href="#/laporan?tab=risiko">Lihat daftar & ekspor ${ic('chevR', 'sm')}</a>`, k.risiko > 0)}
      </div>
      <div class="grid g-main" style="margin-top:20px">
        <div class="stack">
          <div class="card"><div class="card-h"><div><h3>Tren Kehadiran per Pertemuan (P1–P${maksP()})</h3><p>Persentase hadir seluruh kelas terverifikasi terhadap ambang ${ambang()}%.</p></div><span class="pill ok">Real-time</span></div><div class="card-b">${UI.garis(st.tren, ambang())}</div></div>
          <div class="card"><div class="card-h"><div><h3>${prodi ? 'Kehadiran per Kelas' : 'Kehadiran per Program Studi'}</h3><p>Kedisiplinan kumulatif semester berjalan.</p></div><span class="muted small">Target ≥ ${ambang()}%</span></div>
            <div class="card-b">${prodi ? UI.batang(st.perKelas.filter((x) => x.prodi === prodi).slice(0, 10).map((x) => ({ label: x.label, persen: x.persen })), ambang()) : UI.batang(st.perProdi.map((p) => ({ label: PRODI_NAMA[p.label] || p.label, sub: p.mhs + ' mahasiswa', persen: p.persen })), ambang())}</div></div>
          <div class="card"><div class="card-h"><div><h3>Monitoring BAP Terbaru</h3><p>Berita acara perkuliahan yang terakhir diverifikasi.</p></div><a class="btn sm ghost" href="#/laporan?tab=bap">Lihat semua ${ic('chevR', 'sm')}</a></div>
            <div class="card-b" style="padding:12px 0 0"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Tanggal · P</th><th>Mata Kuliah & Kelas</th><th>Dosen</th><th class="r">Hadir / Total</th></tr></thead><tbody>
            ${d.bapTerbaru.length ? d.bapTerbaru.map((b) => `<tr><td><b>${fmt.tgl(b.tanggal)}</b><br><small class="muted">Pertemuan ${b.pertemuan_ke}</small></td><td><b>${esc(b.nama_mk)}</b><br><a class="small" href="#/kelas/${esc(b.kelas_id)}">${esc(b.nama_kelas)}</a></td><td><div class="who">${av(b.dosen_nama)}<span>${esc(b.dosen_nama)}</span></div></td><td class="r tnum"><b style="color:${b.persen >= ambang() ? 'var(--ok)' : 'var(--warn)'}">${b.H}</b> / ${b.total} <small class="muted">(${fmt.pct(b.persen, 0)})</small></td></tr>`).join('') : `<tr><td colspan="4">${kosongMini('Belum ada BAP terverifikasi')}</td></tr>`}
            </tbody></table></div></div></div>
        </div>
        <div class="stack">
          <div class="card"><div class="card-h"><div><h3>${ic('checkSq', 'sm')} BAP Menunggu Verifikasi</h3><p>Draf PJ yang perlu ditinjau dosen.</p></div><span class="pill warn">${d.bapMenunggu.length}</span></div>
            <div class="card-b list">${d.bapMenunggu.length ? d.bapMenunggu.map((b) => `<div class="li"><div class="t"><b>${esc(b.nama_kelas)} <span class="tag">P${b.pertemuan_ke}</span></b><small>${esc(b.nama_mk)} · ${esc(b.diisi_oleh)}</small></div><a class="btn xs pri" href="#/sesi/${esc(b.kelas_id)}/${b.pertemuan_ke}">Tinjau</a></div>`).join('') : kosongMini('Tidak ada draf menunggu')}</div></div>
          <div class="card"><div class="card-h"><div><h3>Komposisi Presensi</h3><p>${fmt.angka(st.totalCatat)} catatan presensi terverifikasi</p></div></div><div class="card-b">${UI.donut(st.komposisi)}</div></div>
          ${S.me.peran !== 'PRODI' ? `<div class="card"><div class="card-h"><div><h3>Akun Menunggu</h3><p>Permintaan akun baru perlu konfirmasi.</p></div><span class="badge blue">${d.dosenMenunggu.length + d.adminMenunggu.length}</span></div>
            <div class="card-b list" id="akunTunggu">${d.dosenMenunggu.concat(d.adminMenunggu).length ? d.dosenMenunggu.map((x) => `<div class="li" data-row="${esc(x.dosen_id)}">${av(x.nama)}<div class="t"><b>${esc(x.nama)}</b><small>${esc(x.email)} · Dosen</small></div><button class="btn xs ghost" data-tolak="${esc(x.dosen_id)}">Tolak</button><button class="btn xs ok" data-setuju="${esc(x.dosen_id)}">Setujui</button></div>`).join('')
              + d.adminMenunggu.map((x) => `<div class="li">${av(x.nama)}<div class="t"><b>${esc(x.nama)}</b><small>${esc(x.email)} · ${esc(UI.PERAN_LABEL[x.peran])} ${esc(x.prodi)}</small></div><a class="btn xs" href="#/akun?tab=admin">Tinjau</a></div>`).join('') : kosongMini('Semua akun sudah ditinjau')}</div></div>` : ''}
          <div class="card"><div class="card-h"><div><h3>${ic('alert', 'sm')} Perhatian Kehadiran</h3><p>Mahasiswa di bawah ambang ${ambang()}%.</p></div><span class="pill bad nodot">&lt; ${ambang()}%</span></div>
            <div class="card-b list">${d.risiko.slice(0, 5).map((r) => `<div class="li col"><div class="row between nowrap"><b style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(r.nama)}</b><b style="color:var(--bad)" class="tnum">${fmt.pct(r.persen, 0)} Hadir</b></div><div class="row between nowrap small muted"><span>${esc(r.nama_kelas)} · <span class="mono">${esc(r.nim)}</span></span><span style="color:var(--bad)">Alpa ${r.A}</span></div><div class="progress bad"><i style="width:${r.persen}%"></i></div></div>`).join('') || kosongMini('Tidak ada mahasiswa berisiko 🎉')}
            ${d.risiko.length ? `<a class="btn blk" href="#/laporan?tab=risiko">${ic('download', 'sm')} Lihat semua & ekspor</a>` : ''}</div></div>
        </div></div>
      <div class="card card-p row between" style="margin-top:20px"><span class="row muted">${ic('clock', 'sm')} Rekap terakhir dibuat: <b style="color:var(--ink)">${d.rekapTerakhir ? fmt.tglJam(d.rekapTerakhir) + ' WIB' : 'belum pernah'}</b></span><button class="btn pri" data-act="buatRekap">${ic('sheet', 'sm')} Buat Rekap</button></div>`;
      $$('[data-prodi]', view).forEach((b) => { b.onclick = () => { prodi = b.dataset.prodi; history.replaceState(null, '', '#/' + (prodi ? '?prodi=' + prodi : '')); $$('[data-prodi]', view).forEach((x) => x.classList.toggle('on', x === b)); muat(); }; });
      $$('[data-setuju],[data-tolak]', view).forEach((b) => { b.onclick = () => aksiDosen(b.dataset.setuju || b.dataset.tolak, b.dataset.setuju ? 'SETUJU' : 'TOLAK', b.closest('.li')); });
    }
    muat();
  }
  const kosongMini = (t) => `<div class="muted small" style="text-align:center;padding:14px">${esc(t)}</div>`;
  /** Optimistic: baris langsung hilang, sinkron di latar, dikembalikan bila gagal. */
  async function aksiDosen(id, aksi, rowEl) {
    if (aksi === 'TOLAK' && !(await konfirmasi({ title: 'Tolak pengajuan dosen?', msg: 'Pengajuan akan dihapus. Dosen dapat mendaftar ulang.', bahaya: true, ok: 'Tolak' }))) return;
    const parent = rowEl && rowEl.parentNode, next = rowEl && rowEl.nextSibling;
    if (rowEl) rowEl.remove();
    toast(aksi === 'SETUJU' ? 'Akun dosen disetujui' : 'Pengajuan ditolak', 'ok');
    try { await API.call('dosenSet', { dosen_id: id, aksi }); API.basi(['dashboard', 'akunList']); muatUlangMe(); }
    catch (e) { if (parent) parent.insertBefore(rowEl, next); toast(errMsg(e), 'bad'); }
  }

  /* ================= DASHBOARD DOSEN ================= */
  function pgDashDosen(view) {
    view.innerHTML = skel();
    pakai(view, 'dashboard', {}, (d) => {
      S.dash = d; const k = d.kartu;
      const aktif = {}; (d.qrAktif || []).forEach((q) => { aktif[q.sesi_id] = q; });
      view.innerHTML = `
      <div class="grid g4 keep2">
        ${statCard('Kelas Diampu', k.kelas, 'Kelas aktif semester ini', 'school', 'blue', `<a href="#/kelas">Kelola jadwal & BAP ${ic('chevR', 'sm')}</a>`)}
        ${statCard('Pertemuan Terisi', `${k.pertemuanTerisi}<small class="muted" style="font-size:15px"> / ${k.target}</small>`, 'BAP terverifikasi', 'checkSq', 'green', `<div class="progress ok" style="flex:1"><i style="width:${k.target ? k.pertemuanTerisi / k.target * 100 : 0}%"></i></div>`)}
        ${statCard('Draf PJ Menunggu', k.drafMenunggu, 'Perlu verifikasi Anda', 'clock', 'orange', `<a href="#/verifikasi">Tinjau draf ${ic('chevR', 'sm')}</a>`, false)}
        ${statCard('Tugas Aktif', k.tugasAktif, 'Status BUKA', 'file', 'violet', `<a href="#/tugas">Lihat pengumpulan ${ic('chevR', 'sm')}</a>`)}
      </div>
      <div class="grid g-main" style="margin-top:20px">
        <div class="stack">
          <div class="card"><div class="card-h"><div><h3>Jadwal Kelas Hari Ini</h3><p>${fmt.tglPanjang(new Date())}</p></div><button class="btn sm soft" data-act="pertemuanBaru">${ic('plus', 'sm')} Pertemuan Baru</button></div>
            <div class="card-b" style="padding:12px 0 0"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Waktu & Ruang</th><th>Mata Kuliah & Kelas</th><th>Status</th><th class="r">Aksi</th></tr></thead><tbody>
            ${d.jadwal.length ? d.jadwal.map((j) => `<tr><td><b>${esc(String(j.kelas.jadwal).replace(/^\S+\s/, ''))}</b><br><small class="muted">${esc(j.kelas.ruang)}</small></td><td><b>${esc(j.kelas.nama_mk)}</b><br><small class="muted">${esc(j.kelas.nama_kelas)} · P${j.pertemuan_ke} · ${j.kelas.peserta} mhs</small></td>
              <td>${pill(j.status === 'BELUM' ? 'BELUM ' : j.status)}</td><td class="r"><div class="row" style="justify-content:flex-end">
              ${j.status === 'BERJALAN' ? `<a class="btn sm pri" href="#/qr/${esc(j.sesi_id)}">${ic('monitor', 'sm')} Layar QR</a>` : j.sesi_id && j.status === 'SELESAI' ? `<button class="btn sm soft" data-qr="${esc(j.sesi_id)}">${ic('qr', 'sm')} Buka QR</button>` : ''}
              <a class="btn sm" href="#/sesi/${esc(j.kelas.kelas_id)}/${j.pertemuan_ke}">${ic('edit', 'sm')} ${j.sesi_id ? 'BAP' : 'Isi BAP'}</a></div></td></tr>`).join('') : `<tr><td colspan="4">${kosongMini('Tidak ada jadwal kelas hari ini.')}</td></tr>`}
            </tbody></table></div></div></div>
          <div class="grid g-half">
            <div class="card"><div class="card-h"><div><h3>Komposisi Presensi</h3><p>Seluruh kelas Anda</p></div></div><div class="card-b">${UI.donut(d.stat.komposisi)}</div></div>
            <div class="card"><div class="card-h"><div><h3>Kehadiran per Kelas</h3><p>Kumulatif semester</p></div></div><div class="card-b">${UI.batang(d.stat.perKelas.map((x) => ({ label: x.label, persen: x.persen })), ambang())}</div></div>
          </div>
          <div class="card"><div class="card-h"><div><h3>Tren Kehadiran P1–P${maksP()}</h3></div></div><div class="card-b">${UI.garis(d.stat.tren, ambang())}</div></div>
        </div>
        <div class="stack">
          <div class="card"><div class="card-h"><div><h3>${ic('qr', 'sm')} Status QR Aktif</h3><p>Sesi presensi yang sedang dibuka.</p></div>${d.qrAktif.length ? '<span class="pill info">Live</span>' : ''}</div>
            <div class="card-b list">${d.qrAktif.length ? d.qrAktif.map((q) => `<a class="li click" href="#/qr/${esc(q.sesi_id)}" style="text-decoration:none;color:inherit"><span class="tile sm blue">${ic('monitor', 'sm')}</span><div class="t"><b>${esc(q.kelas.nama_kelas)} · ${esc(q.kelas.nama_mk)}</b><small>Ditutup otomatis ${fmt.jam(q.sampai)} WIB</small></div>${ic('chevR', 'sm')}</a>`).join('') : kosongMini('Tidak ada QR aktif.')}</div></div>
          <div class="card"><div class="card-h"><div><h3>Draf PJ Menunggu</h3><p>Presensi & topik dari PJ Kelas.</p></div><span class="pill warn">${d.draf.length}</span></div>
            <div class="card-b list">${d.draf.length ? d.draf.map((x) => `<div class="li"><div class="t"><b>${esc(x.kelas)} <span class="tag">P${x.pertemuan_ke}</span></b><small>${fmt.tgl(x.tanggal)} · ${esc(x.diisi_oleh)}</small></div><a class="btn xs pri" href="#/sesi/${esc(x.kelas_id)}/${x.pertemuan_ke}">Tinjau</a></div>`).join('') : kosongMini('Tidak ada draf menunggu.')}</div></div>
          <div class="card"><div class="card-h"><div><h3>${ic('alert', 'sm')} Mahasiswa Berisiko</h3><p>Kehadiran di bawah ${ambang()}% per kelas.</p></div></div>
            <div class="card-b list">${d.risiko.slice(0, 6).map((r) => `<div class="li">${av(r.nama)}<div class="t"><b>${esc(r.nama)}</b><small>${esc(r.nama_kelas)} · H${r.H} I${r.I} S${r.S} A${r.A}</small></div><b style="color:var(--bad)" class="tnum">${fmt.pct(r.persen, 0)}</b></div>`).join('') || kosongMini('Tidak ada mahasiswa berisiko 🎉')}
            ${d.risiko.length ? '<a class="btn blk sm" href="#/laporan?tab=risiko">Lihat semua</a>' : ''}</div></div>
        </div></div>`;
      $$('[data-qr]', view).forEach((b) => { b.onclick = () => bukaQr(b.dataset.qr, b); });
    });
  }
  async function bukaQr(sesiId, btn) {
    if (btn) btn.classList.add('busy');
    try { await API.call('qrBuka', { sesi_id: sesiId }); API.basi(['dashboard', 'sesiList', 'sesiGet']); go('#/qr/' + sesiId); }
    catch (e) { toast(errMsg(e), 'bad'); if (btn) btn.classList.remove('busy'); }
  }
  function pertemuanBaru() {
    const kelas = S.kelas;
    if (!kelas.length) return toast('Belum ada kelas yang Anda ampu.', 'warn');
    const m = modal({ title: 'Pertemuan Baru', sub: 'Pilih kelas — nomor pertemuan berikutnya dipilih otomatis.', icon: 'plus', size: 'sm',
      body: `<div class="fld"><label for="pbK">Kelas</label><select class="inp" id="pbK">${kelas.map((k) => `<option value="${esc(k.kelas_id)}">${esc(k.nama_mk)} · ${esc(k.nama_kelas)}</option>`).join('')}</select></div>`,
      foot: '<button class="btn" data-x2>Batal</button><button class="btn pri" data-ok>Lanjut isi BAP</button>' });
    m.$('[data-x2]').onclick = m.close;
    m.$('[data-ok]').onclick = async () => {
      const id = m.$('#pbK').value, b = m.$('[data-ok]'); b.classList.add('busy');
      try { const d = await API.read('sesiList', { kelas_id: id }); const pakai2 = d.sesi.map((s) => s.pertemuan_ke); let ke = 1; while (pakai2.includes(ke) && ke <= d.maks) ke++; m.close(); if (ke > d.maks) return toast('Kelas sudah mencapai ' + d.maks + ' pertemuan.', 'warn'); go(`#/sesi/${id}/${ke}`); }
      catch (e) { toast(errMsg(e), 'bad'); b.classList.remove('busy'); }
    };
  }
  async function buatRekap() {
    const pilihan = S.me.peran === 'PRODI' ? [S.me.prodi] : PRODI;
    const m = modal({ title: 'Buat Rekap & Audit', sub: 'Rekap_Kehadiran P1–P14 + Rekap_Pertemuan (BAP) ditulis ke file Google Sheets baru di folder Laporan.', icon: 'sheet',
      body: `<div class="fld"><span class="lbl-s">Prodi</span><div class="row">${pilihan.map((p) => `<label class="row" style="gap:6px;border:1px solid var(--line);border-radius:10px;padding:8px 12px"><input type="checkbox" value="${p}" checked> ${p} — ${PRODI_NAMA[p]}</label>`).join('')}</div>
        <small>Rekap keseluruhan dibuat per prodi berurutan (aman terhadap batas 6 menit Apps Script).</small></div><div id="rkOut" class="list"></div>`,
      foot: '<button class="btn" data-x2>Tutup</button><button class="btn pri" data-ok>Buat rekap</button>' });
    m.$('[data-x2]').onclick = m.close;
    m.$('[data-ok]').onclick = async () => {
      const b = m.$('[data-ok]'), out = m.$('#rkOut'), list = m.$$('input:checked').map((x) => x.value);
      if (!list.length) return toast('Pilih minimal satu prodi', 'warn');
      b.classList.add('busy'); out.innerHTML = '';
      for (const p of list) {
        const row = document.createElement('div'); row.className = 'li'; row.innerHTML = `<span class="tile sm blue">${ic('sheet', 'sm')}</span><div class="t"><b>${p}</b><small>Sedang membuat…</small></div>`; out.appendChild(row);
        try { const r = await API.call('buatRekap', { prodi: p }); row.querySelector('small').textContent = `${r.baris} baris kehadiran · ${r.bap} BAP`; if (r.url) row.insertAdjacentHTML('beforeend', `<a class="btn xs pri" href="${esc(r.url)}" target="_blank" rel="noopener">Buka ${ic('link', 'sm')}</a>`); else row.insertAdjacentHTML('beforeend', '<span class="pill info nodot">Demo</span>'); }
        catch (e) { row.classList.add('bad'); row.querySelector('small').textContent = errMsg(e); }
      }
      b.classList.remove('busy'); API.basi(['dashboard']); toast('Rekap selesai dibuat', 'ok');
    };
  }

  /* ================= BERANDA MAHASISWA ================= */
  function pgBerandaMhs(view) {
    view.innerHTML = skel(260);
    const tok = S.rt;
    const muat = () => pakai(view, 'dashboard', {}, (d) => gambar(d));
    function gambar(d) {
      S.dash = d; const me = S.me, a = d.ambang;
      const sesi = d.sesiAktif[0];
      view.innerHTML = `<div class="grid g-main"><div class="stack">
        <div class="card card-p row between"><div><div class="row small muted">${ic('calendar', 'sm')} ${fmt.tglPanjang(new Date())}</div><h2 style="font-size:22px;margin:6px 0 2px">Halo, ${esc(namaPendek(me.nama))} 👋</h2><p class="muted" style="margin:0">NIM <span class="mono">${esc(me.nim)}</span> · ${esc(PRODI_NAMA[me.prodi] || me.prodi)} · T.A. ${esc(S.semester)}</p></div>${isPJ() ? '<span class="pill info">PJ Kelas</span>' : ''}</div>
        <div class="hero-scan">${sesi ? `<span class="live">Ada sesi berlangsung</span><h3>Presensi Perkuliahan Aktif</h3><p style="margin:0;opacity:.9">${esc(sesi.kelas)} · ${esc(sesi.ruang || '')} · ditutup ${fmt.jam(sesi.sampai)} WIB</p>`
          : `<span class="live" style="opacity:.85">Siap presensi</span><h3>Scan QR presensi</h3><p style="margin:0;opacity:.9">Pindai QR di layar proyektor dosen atau ketik kode 6 huruf.</p>`}
          <a class="btn blk" href="#/scan">${ic('scan')} Scan QR Sekarang</a></div>
        ${d.pj.map((p) => `<div class="card"><div class="card-h"><div><h3>${ic('star', 'sm')} Kelas yang Saya Bantu</h3><p>Peran Penanggung Jawab (PJ) Kelas</p></div><span class="pill ${p.menunggu ? 'warn' : 'ok'}">${p.menunggu ? p.menunggu + ' draf menunggu' : 'PJ Aktif'}</span></div>
          <div class="card-b stack" style="gap:10px"><div><span class="tag">${esc(p.kelas.nama_kelas)}</span><h4 style="font-size:16px;margin:6px 0 2px">${esc(p.kelas.nama_mk)}</h4><div class="meta"><span>${ic('calendar', 'sm')} ${p.pertemuan} pertemuan tercatat</span><span>${ic('user', 'sm')} ${esc(p.kelas.dosen_nama)}</span>${p.ditolak ? `<span style="color:var(--bad)">${ic('xC', 'sm')} ${p.ditolak} draf ditolak dosen</span>` : ''}</div></div>
          <a class="btn pri blk" href="#/kelas/${esc(p.kelas.kelas_id)}">${ic('edit', 'sm')} Isi Draf Presensi & BAP</a></div></div>`).join('')}
        <div><div class="row between" style="margin-bottom:12px"><div><h3 style="font-size:17px">Kehadiran Mata Kuliah</h3><span class="muted small">Semester ${esc(S.semester)}</span></div><a class="btn sm ghost" href="#/kehadiran">Detail P1–P${maksP()} ${ic('chevR', 'sm')}</a></div>
          <div class="grid g2">${d.kehadiran.length ? d.kehadiran.map((k) => kartuMK(k, a)).join('') : kosong('Anda belum terdaftar di kelas mana pun. Hubungi dosen/admin prodi.', 'school')}</div></div>
      </div><div class="stack">
        <div class="card"><div class="card-h"><div><h3>Tugas Mendekati Tenggat</h3><p>Kumpulkan sebelum batas waktu.</p></div><a class="btn sm ghost" href="#/tugas">Semua</a></div>
          <div class="card-b list">${d.tugas.length ? d.tugas.map((t) => `<a class="li click col" href="#/tugas/${esc(t.tugas_id)}" style="color:inherit;text-decoration:none"><div class="row between nowrap"><span class="tag gray" style="max-width:60%;overflow:hidden;text-overflow:ellipsis">${esc(t.kelas)}</span>${tenggatPill(t)}</div><b>${esc(t.judul)}</b><small class="muted">${ic('clock', 'sm')} ${fmt.tglJam(t.tenggat)} WIB ${t.saya ? '· terkirim v' + t.saya.versi : ''}</small></a>`).join('') : kosongMini('Tidak ada tugas aktif.')}</div></div>
        <div class="card card-p note info" style="display:flex">${ic('info')}<div><b>Tips Akademik</b><p>Kehadiran minimal ${a}% untuk mengikuti UAS. Pastikan presensi tercatat dalam ${S.config.QR_MENIT || 15} menit setelah sesi dibuka.</p></div></div>
      </div></div>`;
      refreshNotifDot();
    }
    muat();
    // segarkan saat kembali ke tab (mis. dosen baru membuka QR)
    const vis = () => { if (document.visibilityState === 'visible' && tok === S.rt) { API.basi(['dashboard']); muat(); } };
    document.addEventListener('visibilitychange', vis); S.cam = () => document.removeEventListener('visibilitychange', vis);
  }
  function refreshNotifDot() { const b = $('[data-act=notif]'); if (b) { const d = b.querySelector('.dot'); if (notifs().length && !d) b.insertAdjacentHTML('beforeend', '<span class="dot"></span>'); } }
  function kartuMK(k, a) {
    const risiko = k.total && k.persen < a, sisa = k.total ? Math.max(0, Math.floor(k.H / (a / 100) - k.total)) : 0;
    return `<div class="card mk"><div class="mk-top"><div class="t"><div class="row" style="gap:6px"><span class="tag">${esc(k.nama_kelas)}</span>${k.total ? (risiko ? '<span class="tag" style="background:var(--bad-bg);color:var(--bad)">Risiko cekal UAS</span>' : '<span class="tag" style="background:var(--ok-bg);color:var(--ok)">Aman UAS</span>') : '<span class="tag gray">Belum ada pertemuan</span>'}</div>
      <h4>${esc(k.nama_mk)}</h4><span class="muted small">${esc(k.sks)} SKS · ${esc(k.dosen_nama)}</span></div>${UI.cincin(k.total ? k.persen : null, a)}</div>
      ${risiko ? `<div class="note bad">${ic('alert', 'sm')}<p><b>Perhatian:</b> kehadiran di bawah ${a}%. Wajib hadir pada seluruh pertemuan berikutnya.</p></div>` : ''}
      <div class="hisa"><span>H: ${k.H}</span><span>I: ${k.I}</span><span>S: ${k.S}</span><span>A: ${k.A}</span><span>Total: ${k.total}</span></div>
      <div class="row between small muted"><span>${ic('calendar', 'sm')} ${esc(k.jadwal || '')}</span>${!risiko && k.total ? `<span style="color:var(--ok);font-weight:600">Toleransi aman ${sisa}×</span>` : ''}</div></div>`;
  }
  function tenggatPill(t) {
    const ms = new Date(t.tenggat) - Date.now();
    if (t.status === 'TUTUP') return pill('TUTUP', 'Ditutup');
    if (ms < 0) return '<span class="pill bad">Lewat tenggat</span>';
    return `<span class="pill ${ms < 864e5 ? 'warn' : 'info'}">${ic('clock', 'sm')} ${fmt.relatif(t.tenggat)}</span>`;
  }

  /* ================= KEHADIRAN (mahasiswa) ================= */
  function pgKehadiran(view) {
    view.innerHTML = pageH('Riwayat Kehadiran', `Rekap P1–P${maksP()} per mata kuliah · merah jika di bawah ${ambang()}%`) + skel(200);
    pakai(view, 'dashboard', {}, (d) => {
      S.dash = d;
      view.innerHTML = pageH('Riwayat Kehadiran', `Rekap P1–P${maksP()} per mata kuliah · merah jika di bawah ${d.ambang}%`, `<a class="btn pri" href="#/scan">${ic('qr', 'sm')} Scan QR</a>`) +
        `<div class="stack">${d.kehadiran.map((k) => `<div class="card"><div class="card-h"><div><h3>${esc(k.nama_mk)} <span class="tag">${esc(k.nama_kelas)}</span></h3><p>${esc(k.dosen_nama)} · ${esc(k.jadwal || '')}</p></div>${UI.cincin(k.total ? k.persen : null, d.ambang, 56)}</div>
          <div class="card-b"><div class="tbl-wrap" style="border:0"><table class="tbl compact"><thead><tr>${k.p.map((_, i) => `<th class="c">P${i + 1}</th>`).join('')}<th class="c">H</th><th class="c">I</th><th class="c">S</th><th class="c">A</th></tr></thead>
          <tbody><tr>${k.p.map((s) => `<td class="c">${UI.stCell(s)}</td>`).join('')}<td class="c"><b>${k.H}</b></td><td class="c">${k.I}</td><td class="c">${k.S}</td><td class="c" style="color:var(--bad)"><b>${k.A}</b></td></tr></tbody></table></div>
          <p class="muted small" style="margin:10px 0 0">${UI.stCell('H')} Hadir ${UI.stCell('I')} Izin ${UI.stCell('S')} Sakit ${UI.stCell('A')} Alpa ${UI.stCell('')} belum ada pertemuan terverifikasi</p></div></div>`).join('') || kosong('Belum ada kelas.', 'school')}</div>`;
    });
  }

  /* ================= SCAN QR (mahasiswa) ================= */
  function pgScan(view, m) {
    if (!isMhs()) { view.innerHTML = kosong('Scan QR hanya untuk mahasiswa.', 'lock'); return; }
    const sesiUrl = m[0], kodeUrl = (m[1] || '').toUpperCase();
    view.innerHTML = `<div class="scan-wrap">${pageH('Scan QR Presensi', 'Arahkan kamera ke QR di layar dosen, atau ketik kode 6 karakter.')}
      <div id="scanBody"></div></div>`;
    const body = $('#scanBody');
    let sibuk = false;
    const formUlang = () => {
      body.innerHTML = `<div class="card" style="overflow:hidden"><div class="cam" id="cam"><div class="stack" style="justify-items:center;text-align:center;padding:20px;gap:12px">${ic('camera', 'xl')}<b>Kamera belum aktif</b><button class="btn pri" data-cam>${ic('camera', 'sm')} Aktifkan kamera</button><small style="opacity:.7">Izinkan akses kamera bila diminta browser.</small></div></div></div>
        <div class="card card-p stack" style="gap:12px"><div class="row">${ic('keyboard')}<b>Masukkan kode manual</b></div>
        <form id="fKode" class="stack" style="gap:12px"><div class="kode-in">${[0, 1, 2, 3, 4, 5].map((i) => `<input inputmode="text" autocomplete="off" autocapitalize="characters" aria-label="Karakter ${i + 1}" data-i="${i}">`).join('')}</div>
        <button class="btn pri lg" type="submit">${ic('send', 'sm')} Kirim presensi</button></form>
        <small class="muted">Kode berganti tiap 30 detik; kode sebelumnya masih diterima ±90 detik.${API.demo ? ' <b>Demo:</b> buka QR dari peran Dosen, atau ketik <span class="mono">DEMO42</span> saat ada sesi aktif.' : ''}</small></div>`;
      const ins = $$('.kode-in input', body);
      ins.forEach((x, i) => {
        x.addEventListener('input', () => { x.value = x.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (x.value.length > 1) { const s = x.value; s.split('').slice(0, 6 - i).forEach((c, j) => { ins[i + j].value = c; }); (ins[Math.min(5, i + s.length)]).focus(); } else if (x.value && i < 5) ins[i + 1].focus(); });
        x.addEventListener('keydown', (e) => { if (e.key === 'Backspace' && !x.value && i) ins[i - 1].focus(); });
        x.addEventListener('paste', (e) => { e.preventDefault(); const s = (e.clipboardData.getData('text') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6); s.split('').forEach((c, j) => { if (ins[j]) ins[j].value = c; }); });
      });
      $('#fKode').onsubmit = (e) => { e.preventDefault(); const k = ins.map((x) => x.value).join(''); if (k.length !== 6) return toast('Kode harus 6 karakter.', 'warn'); kirim(k, null); };
      body.querySelector('[data-cam]').onclick = mulaiKamera;
      if (navigator.mediaDevices && 'BarcodeDetector' in window) mulaiKamera();
    };
    /** Optimistic: tampil "Tercatat" segera, sinkron di latar (jitter + backoff), dibatalkan bila server menolak. */
    async function kirim(kode, sesi) {
      if (sibuk) return; sibuk = true; if (S.cam) { S.cam(); S.cam = null; }
      body.innerHTML = `<div class="card hasil" id="hasil"><span class="tile green">${ic('checkC', 'xl')}</span><h3>Tercatat</h3><p class="muted" style="margin:0">${esc(S.me.nama)} · <span class="mono">${esc(S.me.nim)}</span></p>
        <span class="pill info" id="sinkron"><span class="boot" style="min-height:0;display:inline"><span class="spin" style="width:12px;height:12px;border-width:2px;display:inline-block;vertical-align:middle"></span></span> Menyinkronkan ke server…</span></div>`;
      try {
        const r = await API.call('scan', { kode, sesi_id: sesi || undefined, perangkat: navigator.userAgent.slice(0, 60) }, { jitter: true });
        $('#hasil').innerHTML = `<span class="tile green">${ic('checkC', 'xl')}</span><h3>${r.status === 'SUDAH' ? 'Sudah tercatat sebelumnya' : 'Presensi tercatat ✓'}</h3><p class="muted" style="margin:0">${esc(r.kelas)}</p>
          <div class="kv" style="text-align:left;margin-top:8px"><dt>Nama</dt><dd>${esc(r.nama)}</dd><dt>NIM</dt><dd class="mono">${esc(r.nim)}</dd><dt>Waktu</dt><dd>${fmt.jam(r.waktu)} WIB</dd><dt>Status</dt><dd>${pill('H')}</dd></div>
          <a class="btn pri blk" href="#/">${ic('home', 'sm')} Kembali ke beranda</a>`;
        if (navigator.vibrate) navigator.vibrate(80);
        API.basi(['dashboard']);
      } catch (e) {
        $('#hasil').innerHTML = `<span class="tile red">${ic('xC', 'xl')}</span><h3>Presensi gagal</h3><p class="muted" style="margin:0">${esc(errMsg(e))}</p><button class="btn pri blk" data-ulang>${ic('refresh', 'sm')} Coba lagi</button>`;
        $('[data-ulang]').onclick = () => { sibuk = false; history.replaceState(null, '', '#/scan'); formUlang(); };
      }
    }
    async function mulaiKamera() {
      const cam = $('#cam'); if (!cam) return;
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { toast('Browser tidak mendukung kamera. Gunakan kode manual.', 'warn'); return; }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
        cam.innerHTML = '<video playsinline muted></video><div class="frame"></div><div class="laser"></div>';
        const v = cam.querySelector('video'); v.srcObject = stream; await v.play();
        let hidup = true; S.cam = () => { hidup = false; stream.getTracks().forEach((t) => t.stop()); };
        let det = null, cv = null, ctx = null;
        if ('BarcodeDetector' in window) { try { det = new BarcodeDetector({ formats: ['qr_code'] }); } catch (e) { det = null; } }
        if (!det) { await UI.muatSkrip('https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js'); cv = document.createElement('canvas'); ctx = cv.getContext('2d', { willReadFrequently: true }); }
        const loop = async () => {
          if (!hidup) return;
          try {
            let teks = null;
            if (det) { const r = await det.detect(v); if (r[0]) teks = r[0].rawValue; }
            else if (v.videoWidth) { cv.width = v.videoWidth; cv.height = v.videoHeight; ctx.drawImage(v, 0, 0); const r = jsQR(ctx.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height); if (r) teks = r.data; }
            if (teks) { const mm = String(teks).match(/scan\/([\w-]+)\/([A-Z0-9]{6})/i); if (mm) return kirim(mm[2].toUpperCase(), mm[1]); if (/^[A-Z0-9]{6}$/i.test(teks)) return kirim(teks.toUpperCase(), null); }
          } catch (e) { }
          setTimeout(() => requestAnimationFrame(loop), 180);
        };
        loop();
      } catch (e) { toast('Kamera tidak dapat diakses: ' + (e.name === 'NotAllowedError' ? 'izin ditolak' : errMsg(e)) + '. Gunakan kode manual.', 'warn'); }
    }
    if (sesiUrl && kodeUrl.length === 6) kirim(kodeUrl, sesiUrl); else formUlang();
  }

  /* ================= KELAS ================= */
  function pgKelas(view, _m, q) {
    if (isMhs() && !isPJ()) { view.innerHTML = kosong('Halaman ini untuk PJ Kelas.', 'lock'); return; }
    const judul = isAdmin() ? 'Kelas & Jadwal' : isDosen() ? 'Jadwal & BAP' : 'Kelas yang Saya Bantu (PJ)';
    view.innerHTML = pageH(judul, 'Memuat…') + skel(200);
    pakai(view, 'kelasList', {}, (list) => {
      if (isAdmin()) {
        let prodi = q.get('prodi') || '';
        view.innerHTML = pageH(judul, `${list.length} kelas · Semester ${esc(S.semester)}`, `${API.demo ? '' : `<button class="btn" data-impor-csv>${ic('upload', 'sm')} Impor CSV</button>`}<button class="btn" data-impor>${ic('upload', 'sm')} Impor Mahasiswa</button><button class="btn pri" data-baru>${ic('plus', 'sm')} Tambah Kelas</button>`)
          + `<div class="card" style="padding-top:16px" id="tKelas"></div>`;
        const t = Tabel($('#tKelas'), { rows: list, placeholder: 'Cari kode, mata kuliah, kelas, dosen…', sort: 'prodi',
          tools: S.me.peran !== 'PRODI' ? `<select class="inp" style="width:auto;height:42px" data-fp><option value="">Semua prodi</option>${PRODI.map((p) => `<option ${p === prodi ? 'selected' : ''}>${p}</option>`).join('')}</select>` : '',
          filter: (k) => !prodi || k.prodi === prodi,
          kolom: [{ k: 'kode_mk', label: 'Kode', render: (k) => `<span class="mono">${esc(k.kode_mk)}</span>` }, { k: 'nama_mk', label: 'Mata Kuliah', render: (k) => `<b>${esc(k.nama_mk)}</b><br><small class="muted">${esc(k.sks)} SKS</small>` },
            { k: 'nama_kelas', label: 'Kelas', render: (k) => `<span class="tag">${esc(k.nama_kelas)}</span>` }, { k: 'prodi', label: 'Prodi' }, { k: 'dosen_nama', label: 'Dosen', render: (k) => esc(k.dosen_nama || '—') },
            { k: 'jadwal', label: 'Jadwal & Ruang', render: (k) => `${esc(k.jadwal)}<br><small class="muted">${esc(k.ruang)}</small>` }, { k: 'peserta', label: 'Peserta', cls: 'c' },
            { label: '', sort: false, cls: 'r', render: (k) => `<div class="row nowrap" style="justify-content:flex-end"><a class="btn xs" href="#/kelas/${esc(k.kelas_id)}">Detail</a><button class="btn xs ghost" data-edit="${esc(k.kelas_id)}" aria-label="Ubah">${ic('edit', 'sm')}</button></div>` }] });
        const fp = $('[data-fp]', view); if (fp) fp.onchange = () => { prodi = fp.value; t.redraw(); };
        $('[data-baru]', view).onclick = () => formKelas();
        $('[data-impor]', view).onclick = () => imporMhs(list);
        const ic2 = $('[data-impor-csv]', view); if (ic2) ic2.onclick = () => imporAkademik();
        view._kelasList = list;
        if (!view._editOn) { view._editOn = true; view.addEventListener('click', (e) => { const b = e.target.closest('[data-edit]'); if (b && view._kelasList) formKelas(view._kelasList.find((k) => k.kelas_id === b.dataset.edit)); }); }
        return;
      }
      const kls = isMhs() ? list.filter((k) => (S.me.pjKelas || []).includes(k.kelas_id)) : list;
      view.innerHTML = pageH(judul, `${kls.length} kelas · Semester ${esc(S.semester)}`, isDosen() ? `<button class="btn pri" data-act="pertemuanBaru">${ic('plus', 'sm')} Pertemuan Baru</button>` : '')
        + `<div class="grid g3">${kls.map((k) => `<div class="card mk"><div class="row between"><span class="tag">${esc(k.nama_kelas)}</span><span class="muted small">${esc(k.prodi)} · ${esc(k.sks)} SKS</span></div>
          <div><h4 style="font-size:16px;margin:0 0 4px">${esc(k.nama_mk)}</h4><div class="meta"><span>${ic('calendar', 'sm')} ${esc(k.jadwal)}</span><span>${ic('door', 'sm')} ${esc(k.ruang)}</span><span>${ic('users', 'sm')} ${k.peserta} peserta${k.pj.length ? ' · ' + k.pj.length + ' PJ' : ''}</span></div></div>
          <div class="row"><a class="btn pri sm" href="#/kelas/${esc(k.kelas_id)}">${ic('checkSq', 'sm')} BAP & Presensi</a>${isDosen() ? `<a class="btn sm" href="#/kelas/${esc(k.kelas_id)}/peserta">${ic('users', 'sm')} Peserta & PJ</a>` : ''}</div></div>`).join('') || kosong('Belum ada kelas.', 'school')}</div>`;
    });
  }
  async function formKelas(k) {
    k = k || {};
    let dosen = [];
    try { dosen = (await API.read('akunList', {})).dosen.filter((d) => d.status === 'AKTIF'); } catch (e) { }
    const pilih = String(k.dosen_ids || '').split(',').filter(Boolean);
    const prodiOpt = S.me.peran === 'PRODI' ? [S.me.prodi] : PRODI;
    const m = modal({ title: k.kelas_id ? 'Ubah Kelas' : 'Tambah Kelas', sub: 'Master jadwal; team teaching didukung (pilih lebih dari satu dosen).', icon: 'school',
      body: `<div class="grid g2"><div class="fld"><label>Prodi</label><select class="inp" id="kProdi">${prodiOpt.map((p) => `<option ${p === k.prodi ? 'selected' : ''}>${p}</option>`).join('')}</select></div>
        <div class="fld"><label>Kode MK</label><input class="inp" id="kKode" value="${esc(k.kode_mk || '')}" placeholder="K3301"></div></div>
        <div class="fld"><label>Nama mata kuliah</label><input class="inp" id="kMk" value="${esc(k.nama_mk || '')}"></div>
        <div class="grid g2"><div class="fld"><label>Nama kelas</label><input class="inp" id="kKls" value="${esc(k.nama_kelas || '')}" placeholder="K3-3A"></div><div class="fld"><label>SKS</label><input class="inp" id="kSks" type="number" min="1" max="6" value="${esc(k.sks || 2)}"></div></div>
        <div class="grid g2"><div class="fld"><label>Jadwal</label><input class="inp" id="kJdw" value="${esc(k.jadwal || '')}" placeholder="Senin 08:00-10:30"><small>Awali dengan nama hari agar muncul di "Jadwal Hari Ini".</small></div><div class="fld"><label>Ruang</label><input class="inp" id="kRg" value="${esc(k.ruang || '')}"></div></div>
        <div class="fld"><span class="lbl-s">Dosen pengampu</span><div class="list" style="max-height:200px;overflow:auto">${dosen.map((d) => `<label class="li" style="cursor:pointer"><input type="checkbox" value="${esc(d.dosen_id)}" ${pilih.includes(d.dosen_id) ? 'checked' : ''}>${av(d.nama)}<span class="t"><b>${esc(d.nama)}</b><small>${esc(d.email)}</small></span></label>`).join('') || '<span class="muted small">Belum ada dosen aktif.</span>'}</div></div>`,
      foot: `${k.kelas_id && S.me.peran !== 'PRODI' ? `<button class="btn bad" data-hapus>${ic('trash', 'sm')} Hapus</button><span class="sp"></span>` : ''}<button class="btn" data-x2>Batal</button><button class="btn pri" data-ok>Simpan</button>` });
    m.$('[data-x2]').onclick = m.close;
    const h = m.$('[data-hapus]'); if (h) h.onclick = async () => { if (!(await konfirmasi({ title: 'Hapus kelas?', msg: 'Hanya bisa jika belum ada pertemuan.', bahaya: true, ok: 'Hapus' }))) return; try { await API.call('kelasHapus', { kelas_id: k.kelas_id }); m.close(); API.basi(['kelasList', 'me']); toast('Kelas dihapus', 'ok'); muatUlangMe(); route(); } catch (e) { toast(errMsg(e), 'bad'); } };
    m.$('[data-ok]').onclick = async () => {
      const b = m.$('[data-ok]'); b.classList.add('busy');
      try {
        await API.call('kelasSave', { kelas_id: k.kelas_id, prodi: m.$('#kProdi').value, kode_mk: m.$('#kKode').value.trim(), nama_mk: m.$('#kMk').value.trim(), nama_kelas: m.$('#kKls').value.trim(), sks: m.$('#kSks').value, jadwal: m.$('#kJdw').value.trim(), ruang: m.$('#kRg').value.trim(), dosen_ids: m.$$('.list input:checked').map((x) => x.value).join(',') });
        m.close(); toast('Kelas disimpan', 'ok'); API.basi(['kelasList', 'me', 'dashboard']); muatUlangMe(); route();
      } catch (e) { toast(errMsg(e), 'bad'); b.classList.remove('busy'); }
    };
  }
  function imporMhs(kelas) {
    const m = modal({ title: 'Impor Mahasiswa', sub: 'Tempel dari Excel: kolom NIM, Nama, Prodi, dan (opsional) Kelas ID. Aman diulang (upsert berdasarkan NIM).', icon: 'upload', size: 'lg',
      body: `<div class="fld"><label for="imTxt">Data (satu baris per mahasiswa, dipisah Tab/koma/titik koma)</label><textarea class="inp mono" id="imTxt" rows="8" placeholder="2024010042	Dimas Pratama	K3	K3-DEMO1"></textarea></div>
        <details><summary class="small muted" style="cursor:pointer">Daftar Kelas ID</summary><div class="tbl-wrap" style="max-height:200px"><table class="tbl compact"><tbody>${kelas.map((k) => `<tr><td class="mono small">${esc(k.kelas_id)}</td><td>${esc(k.nama_mk)} · ${esc(k.nama_kelas)}</td></tr>`).join('')}</tbody></table></div></details><div id="imHasil"></div>`,
      foot: '<button class="btn" data-x2>Tutup</button><button class="btn" data-pindai>Pindai (dry-run)</button><button class="btn pri" data-ok>Impor</button>' });
    m.$('[data-x2]').onclick = m.close;
    const rows = () => m.$('#imTxt').value.split(/\r?\n/).map((l) => l.split(/\t|;|,/).map((x) => x.trim())).filter((r) => r[0]).map((r) => ({ nim: r[0], nama: r[1] || '', prodi: (r[2] || '').toUpperCase(), kelas_id: r[3] || '' }));
    const jalan = async (dry, b) => { b.classList.add('busy'); try { const r = await API.call('mhsImpor', { rows: rows(), dryRun: dry }); m.$('#imHasil').innerHTML = `<div class="note ${dry ? 'info' : 'ok'}">${ic(dry ? 'info' : 'checkC', 'sm')}<p>${dry ? 'Hasil pindai' : 'Impor selesai'}: <b>${r.baru}</b> mahasiswa baru, <b>${r.peserta}</b> relasi peserta baru.</p></div>`; if (!dry) { API.basi(['kelasList', 'akunList']); } } catch (e) { toast(errMsg(e), 'bad'); } b.classList.remove('busy'); };
    m.$('[data-pindai]').onclick = (e) => jalan(true, e.currentTarget);
    m.$('[data-ok]').onclick = (e) => jalan(false, e.currentTarget);
  }

  /** Parser CSV sederhana: mendukung kutip ganda, pemisah koma atau titik koma (dideteksi dari baris pertama). */
  function parseCsv(teks) {
    const pemisah = (teks.split(/\r?\n/)[0] || '').split(';').length > (teks.split(/\r?\n/)[0] || '').split(',').length ? ';' : ',';
    const rows = []; let row = [], cur = '', q = false;
    for (let i = 0; i < teks.length; i++) {
      const c = teks[i];
      if (q) { if (c === '"') { if (teks[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
      else if (c === '"') q = true;
      else if (c === pemisah) { row.push(cur); cur = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && teks[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; }
      else cur += c;
    }
    if (cur || row.length) { row.push(cur); rows.push(row); }
    return rows.filter((r) => r.some((x) => x.trim()));
  }

  /** Modal impor data akademik: mahasiswa → kelas → peserta, plus daftar dosen yang belum tertaut. */
  function imporAkademik() {
    const blok = (id, judul, berkas, kolom) => `<div class="sec" style="margin-bottom:12px"><b>${judul}</b> <small class="muted">${berkas} · kolom: ${kolom}</small>
      <div class="row" style="margin-top:8px"><input type="file" accept=".csv,text/csv" id="f_${id}"><button class="btn sm" data-pindai="${id}">Pindai</button><button class="btn sm pri" data-impor="${id}">Impor</button></div><div id="h_${id}" style="margin-top:8px"></div></div>`;
    const m = modal({ title: 'Impor Data Akademik', sub: 'Unggah CSV sesuai urutan. Aman diulang: data yang sudah ada dilewati.', icon: 'upload', size: 'lg',
      body: `${blok('mhs', '1. Mahasiswa', 'mahasiswa.csv', 'nim, nama, prodi, angkatan')}${blok('kls', '2. Kelas & jadwal', 'kelas.csv', 'prodi, kode_mk, nama_mk, nama_kelas, sks, dosen_pengampu, ruang, hari, jam')}${blok('psr', '3. Peserta', 'peserta.csv', 'nim, id_kelas')}
        <div class="sec"><b>Dosen belum tertaut</b><p class="small muted" style="margin:4px 0 8px">Dosen yang belum mendaftar atau belum disetujui, atau namanya ganda, muncul di sini. Dosen yang mendaftar dengan nama yang sama akan tertaut otomatis saat disetujui.</p><button class="btn sm" data-cocok>Cek daftar</button><div id="cocokHasil" style="margin-top:8px"></div></div>`,
      foot: '<button class="btn" data-x2>Tutup</button>' });
    m.$('[data-x2]').onclick = m.close;
    const aksiPer = { mhs: 'mhsImpor', kls: 'kelasImpor', psr: 'pesertaImpor' };
    const tulis = (id, hasil, dry) => {
      const h = m.$('#h_' + id), info = dry ? 'info' : 'ok';
      let teks = '', daftar = '';
      if (id === 'mhs') teks = `<b>${hasil.baru}</b> mahasiswa baru, <b>${hasil.ubah}</b> diperbarui.`;
      if (id === 'kls') {
        teks = `<b>${hasil.baru}</b> kelas baru, <b>${hasil.lewati}</b> sudah ada (dilewati), <b>${hasil.salah}</b> baris tidak valid.`;
        if (hasil.belumCocok && hasil.belumCocok.length) daftar = `<p class="small">Dosen belum terdaftar: ${hasil.belumCocok.map(esc).join(', ')}</p>`;
        if (hasil.ganda && hasil.ganda.length) daftar += `<p class="small">Nama ganda, perlu dipilih manual: ${hasil.ganda.map(esc).join(', ')}</p>`;
      }
      if (id === 'psr') {
        teks = `<b>${hasil.peserta}</b> peserta baru, <b>${hasil.mhsBaru}</b> mahasiswa dibuat sementara (nama kosong), <b>${hasil.lewati}</b> sudah terdaftar, <b>${hasil.salah}</b> tidak valid.`;
        if (hasil.kelasTidakDitemukan && hasil.kelasTidakDitemukan.length) daftar = `<p class="small">Kelas tidak ditemukan: ${hasil.kelasTidakDitemukan.slice(0, 10).map(esc).join(', ')}${hasil.kelasTidakDitemukan.length > 10 ? ' …' : ''}</p>`;
      }
      h.innerHTML = `<div class="note ${info}">${ic(dry ? 'info' : 'checkC', 'sm')}<div><p style="margin:0">${dry ? 'Hasil pindai' : 'Impor selesai'}: ${teks}</p>${daftar}</div></div>`;
    };
    const jalan = async (id, dry, b) => {
      const berkas = m.$('#f_' + id).files[0];
      if (!berkas) { toast('Pilih berkas CSV dulu', 'bad'); return; }
      b.classList.add('busy');
      try {
        const baris = parseCsv(await berkas.text());
        if (baris.length < 2) throw new Error('Berkas kosong atau hanya berisi judul kolom.');
        const kepala = baris.shift().map((x) => x.trim().toLowerCase());
        const rows = baris.map((r) => Object.fromEntries(kepala.map((k, i) => [k, (r[i] || '').trim()])));
        const hasil = await API.call(aksiPer[id], { rows, dryRun: dry });
        tulis(id, hasil, dry);
        if (!dry) API.basi(['kelasList', 'akunList', 'dashboard', 'me']);
      } catch (e) { toast(errMsg(e), 'bad'); }
      b.classList.remove('busy');
    };
    m.$$('[data-pindai]').forEach((b) => { b.onclick = () => jalan(b.dataset.pindai, true, b); });
    m.$$('[data-impor]').forEach((b) => { b.onclick = () => jalan(b.dataset.impor, false, b); });
    m.$('[data-cocok]').onclick = async (e) => {
      const b = e.currentTarget; b.classList.add('busy');
      try {
        const r = await API.call('dosenBelumCocok', {});
        m.$('#cocokHasil').innerHTML = r.jumlah ? `<p class="small muted">${r.jumlah} pengampu belum tertaut${r.jumlah > r.daftar.length ? ` (menampilkan ${r.daftar.length})` : ''}.</p><div class="tbl-wrap" style="max-height:260px"><table class="tbl compact"><tbody>${r.daftar.map((x) => `<tr><td>${esc(x.nama)}</td><td class="small">${esc(x.prodi)} · ${esc(x.nama_mk)} · ${esc(x.nama_kelas)}</td><td><span class="pill">${esc(x.status)}</span></td></tr>`).join('')}</tbody></table></div>` : '<p class="small">Semua pengampu sudah tertaut.</p>';
      } catch (err) { toast(errMsg(err), 'bad'); }
      b.classList.remove('busy');
    };
  }

  /* ---------- detail kelas: grid P1–P14 + daftar pertemuan ---------- */
  function pgKelasDetail(view, m) {
    const id = m[0];
    view.innerHTML = skel(240);
    pakai(view, 'sesiList', { kelas_id: id }, (d) => {
      const k = d.kelas, by = {}; d.sesi.forEach((s) => { by[s.pertemuan_ke] = s; });
      const kelola = d.hak === 'kelola', bisaIsi = kelola || d.hak === 'pj';
      const grid = Array.from({ length: d.maks }, (_, i) => { const s = by[i + 1]; const c = !s ? '' : s.status === 'TERVERIFIKASI' ? 'done' : s.status === 'DITOLAK' ? 'tolak' : 'wait'; return `<button class="${c}" data-p="${i + 1}" ${!bisaIsi && !s ? 'disabled' : ''} title="${s ? UI.STATUS[s.status][1] : 'Belum diisi'}">P${i + 1}<small>${s ? (s.qr_aktif ? 'QR' : c === 'done' ? '✓' : c === 'tolak' ? '✗' : '…') : '•'}</small></button>`; }).join('');
      view.innerHTML = pageH(k.nama_mk, `<span class="tag">${esc(k.nama_kelas)}</span> ${esc(k.kode_mk)} · ${esc(k.sks)} SKS · ${esc(k.dosen_nama)} · ${esc(k.jadwal)} · ${esc(k.ruang)}`,
        `${kelola ? `<a class="btn" href="#/kelas/${esc(id)}/peserta">${ic('users', 'sm')} Peserta & PJ (${d.peserta})</a><a class="btn" href="#/laporan?kelas=${esc(id)}">${ic('chart', 'sm')} Rekap</a>` : ''}`,
        `<a href="#/kelas">${isAdmin() ? 'Kelas' : isDosen() ? 'Jadwal & BAP' : 'Kelas PJ'}</a> ${ic('chevR', 'sm')} <b>${esc(k.nama_kelas)}</b>`)
        + `<div class="grid g-main"><div class="stack"><div class="card card-p stack" style="gap:12px"><div class="row between"><b>${ic('calendar', 'sm')} Pertemuan ke-</b><span class="muted small">${d.sesi.length} dari ${d.maks} pertemuan · klik untuk ${bisaIsi ? 'mengisi / membuka' : 'melihat'}</span></div><div class="pgrid">${grid}</div>
          <div class="row small muted"><span class="row" style="gap:4px"><span class="st-cell st-H">✓</span> Terverifikasi</span><span class="row" style="gap:4px"><span class="st-cell" style="background:var(--warn-bg);color:var(--warn)">…</span> Menunggu verifikasi</span><span class="row" style="gap:4px"><span class="st-cell st-A">✗</span> Ditolak</span></div></div>
          <div class="card" style="padding-top:16px" id="tSesi"></div></div>
          <div class="stack"><div class="card"><div class="card-h"><div><h3>Ringkasan Kelas</h3></div></div><div class="card-b">${UI.donut(d.sesi.filter((s) => s.status === 'TERVERIFIKASI').reduce((a, s) => ({ H: a.H + s.H, I: a.I + s.I, S: a.S + s.S, A: a.A + s.A }), { H: 0, I: 0, S: 0, A: 0 }))}</div></div>
          ${d.hak === 'pj' ? `<div class="note info">${ic('info', 'sm')}<p>Sebagai PJ, Anda membuat <b>draf</b> berstatus Menunggu Verifikasi. Anda tidak dapat menampilkan QR atau mengubah presensi yang sudah diverifikasi dosen.</p></div>` : ''}</div></div>`;
      $$('.pgrid [data-p]', view).forEach((b) => { b.onclick = () => go(`#/sesi/${id}/${b.dataset.p}`); });
      Tabel($('#tSesi'), { rows: d.sesi, cari: false, sort: 'pertemuan_ke', kosong: 'Belum ada pertemuan. Klik nomor P di atas untuk mulai.', kosongIcon: 'calendar',
        kolom: [{ k: 'pertemuan_ke', label: 'P', render: (s) => `<b>P${s.pertemuan_ke}</b>` }, { k: 'tanggal', label: 'Tanggal', render: (s) => fmt.tgl(s.tanggal) },
          { k: 'topik', label: 'Topik', render: (s) => `<span style="display:block;max-width:280px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(s.topik)}</span><small class="muted">${esc(s.metode)} · ${esc(s.peran_pengisi)}</small>` },
          { label: 'H / I / S / A', sort: false, render: (s) => `<span class="tnum"><b style="color:var(--ok)">${s.H}</b> / ${s.I} / ${s.S} / <b style="color:var(--bad)">${s.A}</b></span>` },
          { k: 'status', label: 'Status', render: (s) => s.qr_aktif ? pill('BERJALAN', 'QR Aktif') : pill(s.status) },
          { label: '', sort: false, cls: 'r', render: (s) => `<div class="row nowrap" style="justify-content:flex-end">${kelola && s.status === 'TERVERIFIKASI' ? (s.qr_aktif ? `<a class="btn xs pri" href="#/qr/${esc(s.sesi_id)}">Layar QR</a>` : `<button class="btn xs soft" data-qr="${esc(s.sesi_id)}">${ic('qr', 'sm')} QR</button>`) : ''}<a class="btn xs" href="#/sesi/${esc(id)}/${s.pertemuan_ke}">Buka</a></div>` }] });
      $$('[data-qr]', view).forEach((b) => { b.onclick = () => bukaQr(b.dataset.qr, b); });
    });
  }

  /* ---------- peserta & PJ ---------- */
  function pgPeserta(view, m) {
    const id = m[0];
    view.innerHTML = skel(200);
    pakai(view, 'pesertaList', { kelas_id: id }, (d) => {
      const k = d.kelas, kelola = isAdmin() || isDosen();
      view.innerHTML = pageH('Peserta & PJ Kelas', `${kelasLabel(k)} · ${d.peserta.length} peserta`, kelola ? `<button class="btn pri" data-add>${ic('userPlus', 'sm')} Tambah Peserta</button>` : '',
        `<a href="#/kelas">Kelas</a> ${ic('chevR', 'sm')} <a href="#/kelas/${esc(id)}">${esc(k.nama_kelas)}</a> ${ic('chevR', 'sm')} <b>Peserta</b>`)
        + `<div class="note info" style="margin-bottom:16px">${ic('star', 'sm')}<p>PJ Kelas dapat membuat draf presensi & topik yang wajib Anda verifikasi. Tunjuk 1–2 mahasiswa yang dapat dipercaya.</p></div><div class="card" style="padding-top:16px" id="tPes"></div>`;
      const t = Tabel($('#tPes'), { rows: d.peserta, placeholder: 'Cari nama atau NIM…', sort: 'nama',
        kolom: [{ label: 'No', sort: false, render: (x, i) => `<span class="mono muted">${String(i + 1).padStart(2, '0')}</span>` }, { k: 'nama', label: 'Mahasiswa', render: (x) => `<div class="who">${av(x.nama || x.nim)}<span><b>${esc(x.nama || '(belum mendaftar)')}</b><small>${esc(x.nim)}</small></span></div>` },
          { k: 'prodi', label: 'Prodi' }, { k: 'terdaftar', label: 'Akun', render: (x) => x.terdaftar ? pill('AKTIF', 'Terhubung Gmail') : pill('MENUNGGU', 'Belum daftar') },
          { k: 'pj', label: 'PJ Kelas', render: (x) => kelola ? `<label class="switch" title="Tunjuk sebagai PJ"><input type="checkbox" data-pj="${esc(x.nim)}" ${x.pj ? 'checked' : ''} aria-label="PJ ${esc(x.nama)}"><span></span></label>` : (x.pj ? '<span class="tag">PJ</span>' : '') },
          { label: '', sort: false, cls: 'r', render: (x) => kelola ? `<button class="btn xs ghost" data-rm="${esc(x.nim)}" aria-label="Keluarkan">${ic('trash', 'sm')}</button>` : '' }] });
      $('#tPes').addEventListener('change', async (e) => {
        const c = e.target.closest('[data-pj]'); if (!c) return;
        const nim = c.dataset.pj, on = c.checked; d.peserta.find((x) => x.nim === nim).pj = on; // optimistic
        try { await API.call('pjSet', { kelas_id: id, nim, aktif: on }); toast(on ? 'PJ ditunjuk' : 'PJ dilepas', 'ok'); API.basi(['pesertaList', 'kelasList', 'sesiList']); }
        catch (er) { c.checked = !on; d.peserta.find((x) => x.nim === nim).pj = !on; toast(errMsg(er), 'bad'); }
      });
      $('#tPes').addEventListener('click', async (e) => {
        const b = e.target.closest('[data-rm]'); if (!b) return;
        if (!(await konfirmasi({ title: 'Keluarkan peserta?', msg: `NIM ${b.dataset.rm} dikeluarkan dari kelas ini. Riwayat presensi tetap tersimpan.`, bahaya: true, ok: 'Keluarkan' }))) return;
        const lama = d.peserta.slice(); d.peserta = d.peserta.filter((x) => x.nim !== b.dataset.rm); t.set(d.peserta);
        try { await API.call('pesertaRemove', { kelas_id: id, nim: b.dataset.rm }); API.basi(['pesertaList', 'kelasList', 'sesiList']); toast('Peserta dikeluarkan', 'ok'); }
        catch (er) { d.peserta = lama; t.set(lama); toast(errMsg(er), 'bad'); }
      });
      const add = $('[data-add]', view); if (add) add.onclick = () => {
        const mm = modal({ title: 'Tambah Peserta', sub: 'Tempel daftar NIM (pisahkan spasi, koma, atau baris baru).', icon: 'userPlus', body: '<textarea class="inp mono" id="nimTxt" rows="6" placeholder="2024010001&#10;2024010002"></textarea><small class="muted">NIM yang belum terdaftar akan dibuat otomatis; mahasiswa mengikat Gmail saat login pertama.</small>', foot: '<button class="btn" data-x2>Batal</button><button class="btn pri" data-ok>Tambahkan</button>' });
        mm.$('[data-x2]').onclick = mm.close;
        mm.$('[data-ok]').onclick = async (e) => { const b = e.currentTarget; b.classList.add('busy'); try { const r = await API.call('pesertaAdd', { kelas_id: id, nims: mm.$('#nimTxt').value }); mm.close(); toast(`${r.ditambah} peserta ditambahkan`, 'ok'); API.basi(['pesertaList', 'kelasList']); route(); } catch (er) { toast(errMsg(er), 'bad'); b.classList.remove('busy'); } };
      };
    });
  }

  /* ================= FORM BAP & PRESENSI ================= */
  function pgSesi(view, m) {
    const kelasId = m[0], ke = Number(m[1]);
    view.innerHTML = skel(400);
    const tok = S.rt;
    API.read('sesiGet', { kelas_id: kelasId, pertemuan_ke: ke }, { persist: false }).then((d) => { if (tok === S.rt) gambar(d); }).catch((e) => { if (tok === S.rt) view.innerHTML = kosong(errMsg(e), 'alert'); });
    function gambar(d) {
      const k = d.kelas, s = d.sesi, pj = d.hak === 'pj', kelola = d.hak === 'kelola';
      const terkunci = pj && s && s.status === 'TERVERIFIKASI';
      const st = {}; d.presensi.forEach((p) => { st[p.nim] = { status: p.status, keterangan: p.keterangan || '' }; });
      let metode = s ? s.metode : 'Luring', ubah = false;
      const hitung = () => { const c = { H: 0, I: 0, S: 0, A: 0, kosong: 0 }; d.presensi.forEach((p) => { const v = st[p.nim].status; if (v) c[v]++; else c.kosong++; }); return c; };
      const grid = Array.from({ length: d.maks }, (_, i) => { const n = i + 1, ada = d.terpakai.includes(n); return `<button data-p="${n}" class="${n === ke ? 'on' : ada ? 'done' : ''}">P${n}<small>${n === ke ? 'AKTIF' : ada ? '✓' : '•'}</small></button>`; }).join('');
      view.innerHTML = pageH('Form BAP & Presensi', `${kelasLabel(k)} · Pertemuan ke-${ke}`,
        s ? `${pill(s.status)}${d.qr_aktif ? pill('BERJALAN', 'QR Aktif') : ''}` : '<span class="pill">Belum disimpan</span>',
        `<a href="#/kelas">${isAdmin() ? 'Kelas' : isDosen() ? 'Jadwal & BAP' : 'Kelas PJ'}</a> ${ic('chevR', 'sm')} <a href="#/kelas/${esc(kelasId)}">${esc(k.nama_kelas)}</a> ${ic('chevR', 'sm')} <b>P${ke}</b>`)
        + `${terkunci ? `<div class="note warn" style="margin-bottom:16px">${ic('lock', 'sm')}<p>Presensi ini sudah diverifikasi dosen. PJ tidak dapat mengubahnya.</p></div>` : ''}
        ${s && s.status === 'MENUNGGU_VERIFIKASI' && kelola ? `<div class="note warn" style="margin-bottom:16px">${ic('clock', 'sm')}<p>Draf dari <b>${esc(s.diisi_oleh)}</b> (${esc(s.peran_pengisi)}). Periksa lalu <b>Setujui</b>, ubah lalu <b>Simpan & Verifikasi</b>, atau <b>Tolak</b>.</p></div>` : ''}
        ${s && s.status === 'DITOLAK' ? `<div class="note bad" style="margin-bottom:16px">${ic('xC', 'sm')}<p>Draf ini ditolak dosen. ${pj ? 'Perbaiki lalu kirim ulang.' : ''}</p></div>` : ''}
        <div class="grid g-half"><div class="card"><div class="card-h"><div class="row nowrap"><span class="tile sm blue">${ic('file', 'sm')}</span><div><h3>Berita Acara Perkuliahan</h3><p>Dokumen administrasi sesi</p></div></div></div>
          <div class="card-b stack" style="gap:16px"><div class="pgrid" aria-label="Pilih pertemuan">${grid}</div>
          <div class="note info" style="display:block"><small class="muted">Mata kuliah & rombel</small><div style="font-weight:700;color:var(--ink)">${ic('school', 'sm')} ${esc(k.nama_mk)}</div><span class="tag" style="margin-top:6px">Kelas ${esc(k.nama_kelas)}</span> <span class="muted small">· ${esc(k.sks)} SKS · ${esc(k.ruang)}</span></div>
          <div class="grid g2"><div class="fld"><label for="sTgl">Tanggal pertemuan</label><input class="inp" type="date" id="sTgl" value="${esc(s ? s.tanggal.slice(0, 10) : fmt.iso())}" ${terkunci ? 'disabled' : ''}></div>
            <div class="fld"><label>Metode perkuliahan</label><div class="seg blk" id="sMet">${['Luring', 'Daring', 'Hybrid'].map((x) => `<button type="button" data-m="${x}" class="${x === metode ? 'on' : ''}" ${terkunci ? 'disabled' : ''}>${x}</button>`).join('')}</div></div></div>
          <div class="fld"><label for="sTopik">Topik / Capaian Pembelajaran (Sub-CPMK)</label><textarea class="inp" id="sTopik" rows="4" maxlength="1000" placeholder="Mahasiswa mampu …" ${terkunci ? 'disabled' : ''}>${esc(s ? s.topik : '')}</textarea></div>
          ${s ? `<div class="li">${av(s.diisi_oleh)}<div class="t"><b>${esc(s.diisi_oleh)}</b><small>Diisi oleh ${esc(s.peran_pengisi)} · diubah ${fmt.tglJam(s.diubah)}</small></div>${s.status === 'TERVERIFIKASI' ? pill('TERVERIFIKASI') : ''}</div>` : ''}
          </div></div>
          <div class="card"><div class="card-h"><div class="row nowrap"><span class="tile sm blue">${ic('users', 'sm')}</span><div><h3>Daftar Presensi Mahasiswa <span class="badge blue">${d.presensi.length}</span></h3><p>Sinkron dengan scan QR</p></div></div>
            ${terkunci ? '' : `<div class="row"><button class="btn sm ok" data-semua="H">${ic('check', 'sm')} Tandai Semua Hadir</button><button class="btn sm ghost" data-semua="A" title="Set semua Alpa (sebelum membuka QR)">${ic('refresh', 'sm')} Semua Alpa</button></div>`}</div>
            <div class="card-b" style="padding-bottom:0"><div class="row between"><div class="search" style="width:min(260px,100%)"><span>${ic('search', 'sm')}</span><input type="search" id="sCari" placeholder="Cari nama atau NIM…"></div><div class="counts" id="sCnt"></div></div></div>
            <div class="tbl-wrap" style="margin-top:12px;max-height:620px;overflow:auto"><table class="tbl"><thead><tr><th>No</th><th>Mahasiswa</th><th>Status</th><th class="hide-xs">Sumber</th></tr></thead><tbody id="sRows"></tbody></table></div></div></div>
        <div class="sticky-bar"><span class="tile sm blue">${ic('chart', 'sm')}</span><div><small class="muted">Ringkasan kehadiran</small><div id="sRing" style="font-weight:700"></div></div><span class="sp"></span>
          ${s && kelola && s.status === 'MENUNGGU_VERIFIKASI' ? `<button class="btn bad" data-tolak>${ic('xC', 'sm')} Tolak</button><button class="btn ok" data-setuju>${ic('checkC', 'sm')} Setujui draf</button>` : ''}
          ${kelola && s && s.status === 'TERVERIFIKASI' ? (d.qr_aktif ? `<a class="btn warn" href="#/qr/${esc(s.sesi_id)}">${ic('monitor', 'sm')} Layar QR</a>` : `<button class="btn warn" data-qrbuka>${ic('qr', 'sm')} Aktifkan QR</button>`) : ''}
          ${terkunci ? '' : pj ? `<button class="btn pri" data-simpan>${ic('send', 'sm')} Kirim Draf ke Dosen</button>` : `<button class="btn pri" data-simpan>${ic('checkC', 'sm')} Simpan & Verifikasi</button>`}</div>`;
      const rows = $('#sRows'), q = $('#sCari');
      const baris = () => {
        const f = (q.value || '').toLowerCase();
        rows.innerHTML = d.presensi.filter((p) => !f || (p.nim + ' ' + p.nama).toLowerCase().includes(f)).map((p, i) => `<tr data-nim="${esc(p.nim)}"><td class="mono muted">${String(i + 1).padStart(2, '0')}</td>
          <td><div class="who">${av(p.nama || p.nim)}<span><b>${esc(p.nama || '(belum daftar)')} ${p.pj ? '<span class="tag">PJ</span>' : ''}</b><small>${esc(p.nim)}</small></span></div></td>
          <td><div class="his" role="radiogroup" aria-label="Status ${esc(p.nama)}" ${terkunci ? 'aria-disabled="true"' : ''}>${['H', 'I', 'S', 'A'].map((x) => `<button type="button" class="${x} ${st[p.nim].status === x ? 'on' : ''}" data-s="${x}" role="radio" aria-checked="${st[p.nim].status === x}" title="${UI.STATUS[x][1]}">${x}</button>`).join('')}</div></td>
          <td class="hide-xs">${p.sumber ? `<span class="src ${esc(p.sumber)}">${ic(p.sumber === 'QR' ? 'qr' : p.sumber === 'PJ' ? 'star' : 'user', 'sm')} ${esc(p.sumber)}${p.waktu ? ' ' + fmt.jam(p.waktu) : ''}</span>` : '<span class="muted small">—</span>'}</td></tr>`).join('') || `<tr><td colspan="4">${kosongMini('Tidak ada peserta. Tambahkan peserta kelas terlebih dahulu.')}</td></tr>`;
      };
      const ringkas = () => { const c = hitung(); $('#sRing').textContent = `Hadir ${c.H} · Izin ${c.I} · Sakit ${c.S} · Alpa ${c.A}${c.kosong ? ' · Belum diisi ' + c.kosong : ''}`;
        $('#sCnt').innerHTML = `<span class="pill ok">H: ${c.H}</span><span class="pill izin">I: ${c.I}</span><span class="pill sakit">S: ${c.S}</span><span class="pill bad">A: ${c.A}</span>`; };
      baris(); ringkas();
      q.addEventListener('input', UI.debounce(baris, 150));
      rows.addEventListener('click', (e) => { const b = e.target.closest('[data-s]'); if (!b || terkunci) return; const nim = b.closest('tr').dataset.nim; st[nim].status = b.dataset.s; ubah = true; $$('button', b.parentNode).forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); }); ringkas(); });
      $$('[data-semua]', view).forEach((b) => { b.onclick = () => { d.presensi.forEach((p) => { st[p.nim].status = b.dataset.semua; }); ubah = true; baris(); ringkas(); }; });
      $$('#sMet [data-m]').forEach((b) => { b.onclick = () => { metode = b.dataset.m; ubah = true; $$('#sMet [data-m]').forEach((x) => x.classList.toggle('on', x === b)); }; });
      $$('.pgrid [data-p]', view).forEach((b) => { b.onclick = async () => { if (+b.dataset.p === ke) return; if (ubah && !(await konfirmasi({ title: 'Perubahan belum disimpan', msg: 'Pindah pertemuan tanpa menyimpan?', ok: 'Pindah' }))) return; go(`#/sesi/${kelasId}/${b.dataset.p}`); }; });
      const simpan = async (btn, lalu) => {
        const topik = $('#sTopik').value.trim(), tgl = $('#sTgl').value;
        if (topik.length < 3) { $('#sTopik').classList.add('bad'); $('#sTopik').focus(); return toast('Topik / capaian pembelajaran wajib diisi.', 'warn'); }
        const abs = d.presensi.filter((p) => st[p.nim].status).map((p) => ({ nim: p.nim, status: st[p.nim].status, keterangan: st[p.nim].keterangan }));
        btn.classList.add('busy');
        try {
          const r = await API.call('sesiSave', { sesi_id: s ? s.sesi_id : undefined, kelas_id: kelasId, pertemuan_ke: ke, tanggal: tgl, topik, metode, absensi: abs });
          ubah = false; API.basi(['sesiList', 'sesiGet', 'dashboard', 'laporan', 'me']);
          toast(r.status === 'TERVERIFIKASI' ? 'BAP & presensi tersimpan (terverifikasi)' : 'Draf terkirim ke dosen untuk verifikasi', 'ok');
          if (lalu) return lalu(r);
          muatUlangMe(); go('#/kelas/' + kelasId);
        } catch (e) { toast(errMsg(e), 'bad'); btn.classList.remove('busy'); }
      };
      const bs = $('[data-simpan]', view); if (bs) bs.onclick = () => simpan(bs);
      const bq = $('[data-qrbuka]', view); if (bq) bq.onclick = async () => { if (ubah) await simpan(bq, () => { }); bukaQr(s.sesi_id, bq); };
      const by = $('[data-setuju]', view); if (by) by.onclick = async () => {
        if (ubah) return simpan(by);
        by.classList.add('busy'); try { await API.call('sesiVerifikasi', { sesi_id: s.sesi_id, aksi: 'SETUJU' }); toast('Draf disetujui & terverifikasi', 'ok'); API.basi(['sesiList', 'sesiGet', 'dashboard', 'laporan', 'me']); muatUlangMe(); go('#/kelas/' + kelasId); } catch (e) { toast(errMsg(e), 'bad'); by.classList.remove('busy'); } };
      const bt = $('[data-tolak]', view); if (bt) bt.onclick = async () => {
        const cat = await konfirmasi({ title: 'Tolak draf PJ?', msg: 'Draf akan berstatus DITOLAK dan PJ dapat memperbaikinya.', input: 'Catatan untuk PJ (opsional)', bahaya: true, ok: 'Tolak draf' }); if (cat === false) return;
        bt.classList.add('busy'); try { await API.call('sesiVerifikasi', { sesi_id: s.sesi_id, aksi: 'TOLAK', catatan: cat === true ? '' : cat }); toast('Draf ditolak', 'ok'); API.basi(['sesiList', 'sesiGet', 'dashboard', 'laporan', 'me']); muatUlangMe(); go('#/verifikasi'); } catch (e) { toast(errMsg(e), 'bad'); bt.classList.remove('busy'); } };
    }
  }

  /* ================= LAYAR QR (proyektor) ================= */
  function pgQr(view, m) {
    const sesiId = m[0];
    view.innerHTML = skel(420);
    let data = null, offset = 0, qrLib = null, kodeTampil = '';
    const tok = S.rt;
    UI.muatSkrip('https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js').then(() => { qrLib = window.qrcode; render(true); }).catch(() => { qrLib = null; });
    const ambil = async (pertama) => {
      try { const d = await API.call('qrStatus', { sesi_id: sesiId }); if (tok !== S.rt) return; data = d; offset = d.server - Date.now(); render(pertama); }
      catch (e) { if (pertama && tok === S.rt) view.innerHTML = kosong(errMsg(e), 'alert'); }
    };
    const kodeSekarang = () => { if (!data || !data.codes.length) return ''; const t = Date.now() + offset; let c = data.codes[0]; data.codes.forEach((x) => { if (x.mulai <= t) c = x; }); return c.kode; };
    function gambarQr(kode) {
      const box = $('#qrBox'); if (!box) return;
      if (!kode) { box.innerHTML = `<div class="kosong">${ic('lock', 'xl')}<b>QR ditutup</b></div>`; box.classList.add('off'); return; }
      box.classList.remove('off');
      const url = location.origin + location.pathname + '#/scan/' + sesiId + '/' + kode;
      if (qrLib) { const q = qrLib(0, 'M'); q.addData(url); q.make(); box.innerHTML = q.createSvgTag({ cellSize: 8, margin: 2, scalable: true }); }
      else box.innerHTML = `<div class="kosong">${ic('qr', 'xl')}<b>Pustaka QR gagal dimuat</b><small>Mahasiswa tetap bisa memakai kode di bawah.</small></div>`;
    }
    function render(full) {
      if (!data) return;
      const k = data.kelas, pct = data.total ? Math.round(data.count / data.total * 1000) / 10 : 0;
      if (full || !$('#qrBox')) {
        view.innerHTML = `<div class="card card-p row between" style="margin-bottom:20px"><div class="row nowrap" style="min-width:0">${UI.LOGO}<div style="min-width:0"><b style="font-size:17px">Portal Absensi Polteknaker <span class="tag">PROYEKTOR</span></b><div class="muted small">${esc(k.nama_mk)} · Kelas ${esc(k.nama_kelas)} · ${esc(k.ruang)} · ${esc(k.dosen_nama)}</div></div></div>
          <div class="row"><span class="pill ${data.aktif ? 'ok' : 'bad'}" id="qrSt">${data.aktif ? 'Sesi Presensi Aktif' : 'QR Ditutup'}</span>${data.aktif ? `<button class="btn bad" data-tutup>${ic('stop', 'sm')} Tutup QR</button>` : `<button class="btn pri" data-buka>${ic('qr', 'sm')} Buka QR lagi</button>`}<button class="icon-btn" data-full aria-label="Layar penuh">${ic('max')}</button><a class="btn ghost" href="#/kelas/${esc(k.kelas_id)}">${ic('chevL', 'sm')} Kembali</a></div></div>
          <div class="qr-screen"><div class="card qr-main"><span class="pill info nodot">${ic('qr', 'sm')} PRESENSI REAL-TIME MAHASISWA</span><h2>Pindai Kode QR Presensi</h2><p class="muted" style="margin:0">Buka kamera ponsel / menu <b>Scan QR</b> di portal, arahkan ke kode ini.</p>
            <div class="qr-box" id="qrBox"></div>
            <div class="kode-wrap"><small class="muted" style="font-weight:700;letter-spacing:.08em">KODE ALTERNATIF (INPUT MANUAL)</small><div class="kode-besar" id="qrKode">——</div><small class="muted">Ketik di menu Scan QR bila kamera terkendala jarak pandang.</small></div>
            <div class="rot"><svg width="46" height="46" viewBox="0 0 46 46" aria-hidden="true"><circle cx="23" cy="23" r="19" fill="none" stroke="var(--surface-3)" stroke-width="5"/><circle id="rotRing" cx="23" cy="23" r="19" fill="none" stroke="var(--primary)" stroke-width="5" stroke-linecap="round" stroke-dasharray="119.4" transform="rotate(-90 23 23)"/></svg>
              <div style="flex:1"><b>Rotasi kode otomatis</b><div class="muted small">Berganti dalam <b class="mono" id="rotS">30</b> detik</div></div><div style="text-align:right"><small class="muted">SISA SESI</small><div class="mono" style="font-size:22px;font-weight:800;color:var(--primary)" id="qrSisa">--:--</div></div></div>
            <small class="muted">${ic('shield', 'sm')} Kode HMAC-SHA256 berganti tiap 30 detik; kode lama ditolak setelah ±90 detik.</small></div>
          <div class="stack"><div class="card"><div class="card-h"><h3>${ic('users', 'sm')} Monitoring Presensi</h3><span class="pill ok">Langsung</span></div>
            <div class="card-b stack" style="gap:12px"><div class="note info" style="display:grid;gap:8px"><div class="row between"><span><span class="big-count" id="qrCnt">0</span> <span style="font-size:20px;font-weight:700">/ <span id="qrTot">0</span></span></span><b id="qrPct" style="font-size:18px">0%</b></div>
              <div class="progress ok"><i id="qrBar" style="width:0"></i></div><div class="row between small"><span style="color:var(--ok)">● <span id="qrH">0</span> sudah scan</span><span style="color:var(--bad)" id="qrB">0 belum</span></div></div>
              <div class="row between small muted"><b style="letter-spacing:.06em">AKTIVITAS TERKINI</b><span class="mono" id="qrSync">sync …</span></div><div class="list" id="qrRec"></div>
              <div class="note info">${ic('info', 'sm')}<p>Penghitung diperbarui tiap 10 detik. Menutup QR langsung menggabungkan scan ke presensi.</p></div></div></div></div></div>`;
        const bt = $('[data-tutup]', view); if (bt) bt.onclick = async () => { if (!(await konfirmasi({ title: 'Tutup QR sekarang?', msg: 'Mahasiswa tidak dapat scan lagi. Scan yang masuk langsung digabung ke presensi.', ok: 'Tutup QR', bahaya: true }))) return; bt.classList.add('busy'); try { const r = await API.call('qrTutup', { sesi_id: sesiId }); toast(`QR ditutup · ${r.digabung} scan digabung`, 'ok'); API.basi(['dashboard', 'sesiList', 'sesiGet', 'laporan']); ambil(true); } catch (e) { toast(errMsg(e), 'bad'); bt.classList.remove('busy'); } };
        const bb = $('[data-buka]', view); if (bb) bb.onclick = async () => { bb.classList.add('busy'); try { await API.call('qrBuka', { sesi_id: sesiId }); ambil(true); } catch (e) { toast(errMsg(e), 'bad'); bb.classList.remove('busy'); } };
        $('[data-full]', view).onclick = () => { const el = $('.qr-screen'); (document.fullscreenElement ? document.exitFullscreen() : (el.requestFullscreen ? el.requestFullscreen() : Promise.resolve())).catch(() => { }); };
        kodeTampil = '';
      }
      $('#qrCnt').textContent = data.count; $('#qrTot').textContent = data.total; $('#qrPct').textContent = fmt.pct(pct); $('#qrBar').style.width = pct + '%';
      $('#qrH').textContent = data.count; $('#qrB').textContent = Math.max(0, data.total - data.count) + ' belum presensi';
      $('#qrSync').textContent = 'sync ' + fmt.jam(new Date());
      $('#qrRec').innerHTML = data.recent.map((r) => `<div class="li">${av(r.nama || r.nim)}<div class="t"><b>${esc(r.nama || '(belum daftar)')}</b><small class="mono">${esc(r.nim)}</small></div><div style="text-align:right">${pill('H')}<div class="mono small muted">${fmt.jam(r.waktu)}</div></div></div>`).join('') || kosongMini('Menunggu scan pertama…');
      tik();
    }
    function tik() {
      if (!data || tok !== S.rt) return;
      const t = Date.now() + offset, k = data.aktif && data.sampai > t ? kodeSekarang() : '';
      if (k !== kodeTampil) { kodeTampil = k; gambarQr(k); const el = $('#qrKode'); if (el) el.textContent = k ? k : '——'; }
      const sisaSesi = data.sampai - t, sisaRot = 30 - Math.floor((t % 30000) / 1000);
      const s1 = $('#qrSisa'); if (s1) s1.textContent = data.aktif ? fmt.sisa(sisaSesi) : '00:00';
      const s2 = $('#rotS'); if (s2) s2.textContent = k ? sisaRot : '–';
      const rr = $('#rotRing'); if (rr) rr.style.strokeDashoffset = k ? String(119.4 * (1 - sisaRot / 30)) : '119.4';
      if (data.aktif && sisaSesi <= 0) { data.aktif = false; ambil(true); }
      if (data.aktif && data.codes.length && t > data.codes[data.codes.length - 1].mulai) ambil(false);
    }
    ambil(true);
    S.tick = setInterval(tik, 1000);
    // polling 10 detik — berhenti saat tab tidak terlihat (hemat kuota eksekusi serentak)
    S.poll = setInterval(() => { if (document.visibilityState === 'visible') ambil(false); }, 10000);
  }

  /* ================= VERIFIKASI ================= */
  function pgVerifikasi(view) {
    view.innerHTML = pageH('Verifikasi Draf PJ', 'Memuat…') + skel(200);
    pakai(view, 'laporan', { jenis: 'bap', status: 'MENUNGGU_VERIFIKASI' }, (d) => {
      view.innerHTML = pageH('Verifikasi Draf PJ', `${d.rows.length} draf presensi & topik menunggu pengesahan`) + `<div class="card" style="padding-top:16px" id="tVer"></div>`;
      const t = Tabel($('#tVer'), { rows: d.rows, placeholder: 'Cari kelas, mata kuliah…', kosong: 'Tidak ada draf menunggu verifikasi 🎉', kosongIcon: 'checkC',
        kolom: [{ k: 'tanggal', label: 'Tanggal · P', render: (b) => `<b>${fmt.tgl(b.tanggal)}</b><br><span class="tag">P${b.pertemuan_ke}</span>` }, { k: 'nama_mk', label: 'Mata Kuliah & Kelas', render: (b) => `<b>${esc(b.nama_mk)}</b><br><small class="muted">${esc(b.nama_kelas)} · ${esc(b.prodi)}</small>` },
          { k: 'topik', label: 'Topik', render: (b) => `<span style="display:block;max-width:260px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(b.topik)}</span>` }, { k: 'diisi_oleh', label: 'Diisi oleh', render: (b) => `<small>${esc(b.diisi_oleh)}</small>` },
          { label: 'H/I/S/A', sort: false, render: (b) => `<span class="tnum">${b.H}/${b.I}/${b.S}/${b.A}</span>` },
          { label: '', sort: false, cls: 'r', render: (b) => `<div class="row nowrap" style="justify-content:flex-end"><a class="btn xs" href="#/sesi/${esc(b.kelas_id)}/${b.pertemuan_ke}">Tinjau</a><button class="btn xs ok" data-ok="${esc(b.sesi_id)}">Setujui</button></div>` }] });
      $('#tVer').addEventListener('click', async (e) => {
        const b = e.target.closest('[data-ok]'); if (!b) return;
        const lama = d.rows.slice(); d.rows = d.rows.filter((x) => x.sesi_id !== b.dataset.ok); t.set(d.rows); toast('Draf disetujui', 'ok');
        try { await API.call('sesiVerifikasi', { sesi_id: b.dataset.ok, aksi: 'SETUJU' }); API.basi(['laporan', 'dashboard', 'sesiList', 'sesiGet']); muatUlangMe(); }
        catch (er) { d.rows = lama; t.set(lama); toast(errMsg(er), 'bad'); }
      });
    });
  }

  /* ================= TUGAS ================= */
  function pgTugas(view) {
    view.innerHTML = pageH('Tugas Kuliah', 'Memuat…') + skel(200);
    pakai(view, 'tugasList', {}, (list) => {
      if (isMhs()) {
        view.innerHTML = pageH('Tugas Kuliah', `${list.filter((t) => t.status === 'BUKA').length} tugas aktif · format ${esc(String(S.config.ALLOWED_EXT || 'pdf,doc,docx,jpg,jpeg,png').toUpperCase())} · maks ${S.config.MAX_UPLOAD_MB || 3} MB/berkas`)
          + `<div class="grid g2">${list.map((t) => `<div class="card tugas-c"><div class="row between nowrap"><span class="tag gray" style="max-width:60%;overflow:hidden;text-overflow:ellipsis">${esc(t.kelas)}</span>${tenggatPill(t)}</div><h4>${esc(t.judul)}</h4>
            <div class="meta"><span>${ic('clock', 'sm')} Batas: ${fmt.tglJam(t.tenggat)} WIB</span><span>${ic('file', 'sm')} Maks. ${t.maks_file} berkas</span>${t.saya ? `<span style="color:${t.saya.terlambat ? 'var(--bad)' : 'var(--ok)'}">${ic('checkC', 'sm')} Terkirim v${t.saya.versi} · ${fmt.tglJam(t.saya.waktu)}${t.saya.terlambat ? ' (terlambat)' : ''}</span>` : ''}</div>
            <div class="row"><a class="btn sm" href="#/tugas/${esc(t.tugas_id)}">${ic('eye', 'sm')} Detail</a>${t.status === 'BUKA' ? `<button class="btn sm pri" data-unggah="${esc(t.tugas_id)}">${ic('upload', 'sm')} ${t.saya ? 'Kirim ulang' : 'Unggah Tugas'}</button>` : ''}</div></div>`).join('') || kosong('Belum ada tugas.', 'file')}</div>`;
        $$('[data-unggah]', view).forEach((b) => { b.onclick = () => formUnggah(list.find((t) => t.tugas_id === b.dataset.unggah)); });
        return;
      }
      view.innerHTML = pageH('Manajemen Tugas Kuliah', `${list.length} tugas · berkas tersimpan di Google Drive (Prodi → Kelas → Judul)`, `<button class="btn pri" data-baru>${ic('plus', 'sm')} Buat Tugas Baru</button>`)
        + `<div class="grid g3">${list.map((t) => { const pct = t.peserta ? t.terkumpul / t.peserta * 100 : 0; return `<a class="card tugas-c" href="#/tugas/${esc(t.tugas_id)}" style="color:inherit;text-decoration:none"><div class="row between nowrap"><span class="tag gray" style="max-width:60%;overflow:hidden;text-overflow:ellipsis">${esc(t.kelas)}</span>${pill(t.status)}</div><h4>${esc(t.judul)}</h4>
          <div class="meta"><span>${ic('clock', 'sm')} ${fmt.tglJam(t.tenggat)} WIB · ${fmt.relatif(t.tenggat)}</span></div><div class="row between small"><span><b>${t.terkumpul}</b> / ${t.peserta} terkumpul</span>${t.terlambat ? `<span style="color:var(--bad)">${t.terlambat} terlambat</span>` : ''}</div><div class="progress ok"><i style="width:${pct}%"></i></div></a>`; }).join('') || kosong('Belum ada tugas. Klik "Buat Tugas Baru".', 'file')}</div>`;
      $('[data-baru]', view).onclick = () => formTugas();
    });
  }
  function formTugas(t) {
    t = t || {};
    const kelas = S.kelas, maxF = Number(S.config.MAX_FILES) || 5;
    let mf = Number(t.maks_file) || 1;
    const def = new Date(Date.now() + 7 * 864e5); def.setHours(23, 59, 0, 0);
    const iso = (d) => `${fmt.iso(d)}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    const m = modal({ title: t.tugas_id ? 'Ubah Tugas' : 'Buat Tugas Kuliah Baru', sub: 'Sistem penyimpanan berkas berbasis Google Drive institusi', icon: 'file',
      body: `<div class="fld"><label for="tJ">Judul penugasan <span style="color:var(--bad)">*</span></label><input class="inp" id="tJ" maxlength="120" value="${esc(t.judul || '')}" placeholder="Tugas 05: Perancangan Matriks Pengendalian Risiko"></div>
        <div class="grid g2"><div class="fld"><label for="tK">Mata kuliah & kelas *</label><select class="inp" id="tK" ${t.tugas_id ? 'disabled' : ''}>${kelas.map((k) => `<option value="${esc(k.kelas_id)}" ${k.kelas_id === t.kelas_id ? 'selected' : ''}>${esc(k.nama_mk)} — ${esc(k.nama_kelas)}</option>`).join('')}</select></div>
        <div class="fld"><label for="tT">Batas waktu (tenggat) *</label><input class="inp" type="datetime-local" id="tT" value="${esc(t.tenggat || iso(def))}"></div></div>
        <div class="fld"><label for="tD">Deskripsi & instruksi</label><textarea class="inp" id="tD" rows="4">${esc(t.deskripsi || '')}</textarea></div>
        <div class="card card-p stack" style="gap:12px;background:var(--surface-2)"><div class="row between"><div><b>Batas maksimal berkas</b><br><small class="muted">1–${maxF} berkas per mahasiswa</small></div><div class="stepper"><button type="button" data-st="-1" aria-label="Kurangi">−</button><span id="tMf">${mf}</span><button type="button" data-st="1" aria-label="Tambah">+</button></div></div>
        <div class="row between"><b>Format diizinkan</b><small style="color:var(--warn)">${ic('info', 'sm')} ZIP dan RAR ditolak otomatis</small></div><div class="row">${String(S.config.ALLOWED_EXT || 'pdf,doc,docx,jpg,jpeg,png').split(',').map((x) => `<span class="tag">${esc(x.toUpperCase())}</span>`).join('')}</div>
        <small class="muted">Kapasitas: maksimal ${S.config.MAX_UPLOAD_MB || 3} MB per berkas, ${S.config.MAX_TOTAL_MB || 10} MB total per pengumpulan. Pengumpulan setelah tenggat tetap diterima selama BUKA dan ditandai terlambat.</small></div>`,
      foot: '<button class="btn" data-x2>Batal</button><button class="btn pri" data-ok>' + ic('send', 'sm') + (t.tugas_id ? ' Simpan' : ' Terbitkan Tugas') + '</button>' });
    m.$('[data-x2]').onclick = m.close;
    m.$$('[data-st]').forEach((b) => { b.onclick = () => { mf = Math.max(1, Math.min(maxF, mf + Number(b.dataset.st))); m.$('#tMf').textContent = mf; }; });
    m.$('[data-ok]').onclick = async () => {
      const b = m.$('[data-ok]'), judul = m.$('#tJ').value.trim(); if (judul.length < 3) return toast('Judul wajib diisi.', 'warn');
      b.classList.add('busy');
      try { const r = await API.call('tugasSave', { tugas_id: t.tugas_id, kelas_id: t.kelas_id || m.$('#tK').value, judul, deskripsi: m.$('#tD').value, tenggat: m.$('#tT').value, maks_file: mf, status: t.status || 'BUKA' });
        m.close(); toast(t.tugas_id ? 'Tugas diperbarui' : 'Tugas diterbitkan', 'ok'); API.basi(['tugasList', 'pengumpulanList', 'dashboard']); if (!t.tugas_id) go('#/tugas/' + r.tugas_id); else route(); }
      catch (e) { toast(errMsg(e), 'bad'); b.classList.remove('busy'); }
    };
  }
  /** Unggah: validasi ukuran/ekstensi/jumlah di browser (REQ-PERF-08), kompres gambar > 1 MB, Base64. */
  function formUnggah(t) {
    const izin = String(S.config.ALLOWED_EXT || 'pdf,doc,docx,jpg,jpeg,png').toLowerCase().split(','), maxMB = Number(S.config.MAX_UPLOAD_MB) || 3, totMB = Number(S.config.MAX_TOTAL_MB) || 10;
    let files = [];
    const m = modal({ title: 'Unggah Tugas', sub: t.judul, icon: 'upload',
      body: `<div class="files-in" id="fDrop" tabindex="0" role="button">${ic('upload', 'xl')}<b>Klik atau seret berkas ke sini</b><small class="muted">${izin.map((x) => x.toUpperCase()).join(', ')} · maks ${maxMB} MB/berkas · ${t.maks_file} berkas · total ${totMB} MB</small><input type="file" id="fIn" multiple accept="${izin.map((x) => '.' + x).join(',')}" hidden></div>
        <div class="list" id="fList"></div>${t.saya ? `<div class="note info">${ic('info', 'sm')}<p>Kiriman ulang akan menjadi <b>versi ${t.saya.versi + 1}</b>. Riwayat versi sebelumnya tetap tersimpan.</p></div>` : ''}
        ${new Date(t.tenggat) < new Date() ? `<div class="note warn">${ic('clock', 'sm')}<p>Tenggat sudah lewat — kiriman tetap diterima namun ditandai <b>terlambat</b>.</p></div>` : ''}
        <div id="fProg" hidden><div class="progress"><i style="width:0"></i></div><small class="muted">Mengunggah…</small></div>`,
      foot: '<button class="btn" data-x2>Batal</button><button class="btn pri" data-ok disabled>' + ic('upload', 'sm') + ' Kirim</button>' });
    const inp = m.$('#fIn'), drop = m.$('#fDrop');
    m.$('[data-x2]').onclick = m.close;
    drop.onclick = () => inp.click(); drop.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') inp.click(); };
    ['dragover', 'dragenter'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('drag'); }));
    ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, () => drop.classList.remove('drag')));
    drop.addEventListener('drop', (e) => { e.preventDefault(); tambah(e.dataTransfer.files); });
    inp.onchange = () => tambah(inp.files);
    function tambah(fl) { files = files.concat(Array.from(fl)).slice(0, 10); gambar(); }
    function cek(f) { const ext = f.name.split('.').pop().toLowerCase(); if (['zip', 'rar', '7z', 'exe'].includes(ext) || !izin.includes(ext)) return 'Format .' + ext + ' tidak diizinkan'; if (f.size > maxMB * 1048576 && !/^image\//.test(f.type)) return 'Melebihi ' + maxMB + ' MB'; return ''; }
    function gambar() {
      const tot = files.reduce((a, f) => a + f.size, 0), errs = files.map(cek), lebih = files.length > t.maks_file;
      m.$('#fList').innerHTML = files.map((f, i) => `<div class="fitem ${errs[i] ? 'bad' : ''}">${ic(/^image/.test(f.type) ? 'image' : 'file')}<div class="t"><b>${esc(f.name)}</b><small class="muted">${fmt.mb(f.size)}${errs[i] ? ' · <b style="color:var(--bad)">' + errs[i] + '</b>' : /^image/.test(f.type) && f.size > 1048576 ? ' · akan dikompres' : ''}</small></div><button class="btn xs ghost" data-rm="${i}" aria-label="Hapus">${ic('x', 'sm')}</button></div>`).join('')
        + (files.length ? `<small class="${lebih || tot > totMB * 1048576 ? '' : 'muted'}" style="${lebih || tot > totMB * 1048576 ? 'color:var(--bad);font-weight:600' : ''}">${files.length}/${t.maks_file} berkas · total ${fmt.mb(tot)} / ${totMB} MB</small>` : '');
      m.$$('[data-rm]').forEach((b) => { b.onclick = () => { files.splice(+b.dataset.rm, 1); gambar(); }; });
      m.$('[data-ok]').disabled = !files.length || errs.some(Boolean) || lebih;
    }
    m.$('[data-ok]').onclick = async () => {
      const b = m.$('[data-ok]'); b.classList.add('busy'); m.$('#fProg').hidden = false; const bar = m.$('#fProg i');
      try {
        const out = [];
        for (let i = 0; i < files.length; i++) { const f = await kompres(files[i]); if (f.size > maxMB * 1048576) throw new Error(`"${files[i].name}" masih melebihi ${maxMB} MB setelah kompresi.`); out.push({ name: files[i].name.replace(/\.(png|jpe?g)$/i, (x) => f.type === 'image/jpeg' ? '.jpg' : x), type: f.type, b64: await keB64(f) }); bar.style.width = ((i + 1) / files.length * 50) + '%'; }
        if (out.reduce((a, x) => a + x.b64.length * 0.75, 0) > totMB * 1048576) throw new Error('Total berkas melebihi ' + totMB + ' MB.');
        bar.style.width = '70%';
        const r = await API.call('unggah', { tugas_id: t.tugas_id, files: out });
        bar.style.width = '100%'; m.close();
        toast(`Tugas terkirim (v${r.versi})${r.terlambat ? ' — ditandai terlambat' : ''}`, r.terlambat ? 'warn' : 'ok');
        API.basi(['tugasList', 'dashboard', 'pengumpulanList']); route();
      } catch (e) { toast(errMsg(e), 'bad'); b.classList.remove('busy'); m.$('#fProg').hidden = true; }
    };
  }
  function keB64(blob) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(blob); }); }
  /** Kompres gambar > 1 MB di browser (sisi terpanjang 1920 px, JPEG 0.82) — hemat payload Base64. */
  function kompres(f) {
    if (!/^image\/(jpeg|png)$/.test(f.type) || f.size <= 1048576) return Promise.resolve(f);
    return new Promise((res) => {
      const img = new Image(), url = URL.createObjectURL(f);
      img.onload = () => { const s = Math.min(1, 1920 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); c.toBlob((b) => { URL.revokeObjectURL(url); res(b && b.size < f.size ? b : f); }, 'image/jpeg', 0.82); };
      img.onerror = () => res(f); img.src = url;
    });
  }
  function pgTugasDetail(view, m) {
    const id = m[0];
    view.innerHTML = skel(300);
    pakai(view, 'pengumpulanList', { tugas_id: id }, (d) => {
      const t = d.tugas;
      if (!d.rekap) { // mahasiswa
        const list = (API.cache('tugasList', {}) || []).find((x) => x.tugas_id === id) || t;
        view.innerHTML = pageH(t.judul, `${tenggatPill(t)} Batas ${fmt.tglJam(t.tenggat)} WIB · maks ${t.maks_file} berkas`, t.status === 'BUKA' ? `<button class="btn pri" data-unggah>${ic('upload', 'sm')} ${d.riwayat.length ? 'Kirim ulang' : 'Unggah Tugas'}</button>` : '', `<a href="#/tugas">Tugas</a> ${ic('chevR', 'sm')} <b>Detail</b>`)
          + `<div class="grid g-half"><div class="card"><div class="card-h"><h3>Instruksi</h3></div><div class="card-b"><p style="margin:0;white-space:pre-wrap">${esc(t.deskripsi || '—')}</p></div></div>
          <div class="card"><div class="card-h"><h3>Riwayat Kiriman</h3></div><div class="card-b list">${d.riwayat.length ? d.riwayat.slice().sort((a, b) => b.versi - a.versi || a.urut - b.urut).map((p) => `<div class="fitem">${ic('file')}<div class="t"><b>${esc(p.nama_file)}</b><small class="muted">v${esc(p.versi)} · ${fmt.tglJam(p.waktu)} ${p.terlambat === 'YA' ? '· <b style="color:var(--bad)">terlambat</b>' : ''}</small></div><button class="btn xs" data-dl="${esc(p.file_id)}">${ic('download', 'sm')}</button></div>`).join('') : kosongMini('Belum ada kiriman.')}</div></div></div>`;
        const u = $('[data-unggah]', view); if (u) u.onclick = () => formUnggah(Object.assign({}, t, { saya: d.riwayat.length ? { versi: Math.max(...d.riwayat.map((x) => +x.versi)) } : null }, list.kelas ? { kelas: list.kelas } : {}));
        pasangUnduh(view); return;
      }
      const c = { TEPAT: 0, TERLAMBAT: 0, BELUM: 0 }; d.rekap.forEach((r) => { c[r.status]++; });
      let filt = '';
      view.innerHTML = pageH(t.judul, `${kelasLabel(d.kelas)} · tenggat ${fmt.tglJam(t.tenggat)} WIB · ${pill(t.status)}`,
        `<button class="btn" data-edit>${ic('edit', 'sm')} Ubah</button><button class="btn ${t.status === 'BUKA' ? 'warn' : 'ok'}" data-status>${ic(t.status === 'BUKA' ? 'lock' : 'zap', 'sm')} ${t.status === 'BUKA' ? 'Tutup Tugas' : 'Buka Lagi'}</button><button class="btn" data-xls>${ic('sheet', 'sm')} Excel</button>${d.folder_url ? `<a class="btn" href="${esc(d.folder_url)}" target="_blank" rel="noopener">${ic('folder', 'sm')} Drive</a>` : ''}`,
        `<a href="#/tugas">Tugas</a> ${ic('chevR', 'sm')} <b>Pengumpulan</b>`)
        + `<div class="grid g4 keep2" style="margin-bottom:20px">${statCard('Terkumpul', c.TEPAT + c.TERLAMBAT, `dari ${d.rekap.length} mahasiswa`, 'checkC', 'green')}${statCard('Tepat Waktu', c.TEPAT, 'sebelum tenggat', 'clock', 'blue')}${statCard('Terlambat', c.TERLAMBAT, 'setelah tenggat', 'alert', 'red', '', c.TERLAMBAT > 0)}${statCard('Belum', c.BELUM, 'belum mengumpulkan', 'hourglass', 'orange')}</div>
        <div class="card" style="padding-top:16px" id="tKum"></div>`;
      const tb = Tabel($('#tKum'), { rows: d.rekap, placeholder: 'Cari nama / NIM…', sort: 'nama', filter: (r) => !filt || r.status === filt,
        tools: `<div class="seg">${[['', 'Semua'], ['TEPAT', 'Tepat'], ['TERLAMBAT', 'Terlambat'], ['BELUM', 'Belum']].map((x) => `<button data-f="${x[0]}" class="${x[0] === filt ? 'on' : ''}">${x[1]}</button>`).join('')}</div>`,
        kolom: [{ k: 'nim', label: 'NIM', render: (r) => `<span class="mono">${esc(r.nim)}</span>` }, { k: 'nama', label: 'Mahasiswa', render: (r) => `<div class="who">${av(r.nama || r.nim)}<b>${esc(r.nama || '(belum daftar)')}</b></div>` },
          { label: 'Berkas', sort: false, render: (r) => r.berkas.length ? r.berkas.map((b) => `<button class="btn xs" data-dl="${esc(b.id)}" title="${esc(b.nama)}">${ic('download', 'sm')} ${esc(b.nama.split('.').pop().toUpperCase())}</button>`).join(' ') : '<span class="muted mono small">— belum ada —</span>' },
          { k: 'versi', label: 'Versi', cls: 'c', render: (r) => r.versi ? `<span class="tag gray">v${r.versi}</span>` : '—' }, { k: 'waktu', label: 'Waktu', render: (r) => r.waktu ? fmt.tglJam(r.waktu) : '—' }, { k: 'status', label: 'Status', render: (r) => pill(r.status) }] });
      $$('[data-f]', view).forEach((b) => { b.onclick = () => { filt = b.dataset.f; $$('[data-f]', view).forEach((x) => x.classList.toggle('on', x === b)); tb.redraw(); }; });
      $('[data-edit]', view).onclick = () => formTugas(Object.assign({}, t));
      $('[data-status]', view).onclick = async (e) => { const b = e.currentTarget, baru = t.status === 'BUKA' ? 'TUTUP' : 'BUKA'; b.classList.add('busy'); try { await API.call('tugasStatus', { tugas_id: id, status: baru }); toast('Tugas ' + (baru === 'TUTUP' ? 'ditutup' : 'dibuka lagi'), 'ok'); API.basi(['pengumpulanList', 'tugasList', 'dashboard']); route(); } catch (er) { toast(errMsg(er), 'bad'); b.classList.remove('busy'); } };
      $('[data-xls]', view).onclick = () => UI.excel('Pengumpulan_' + t.judul.replace(/\W+/g, '_').slice(0, 40), [{ nama: 'Pengumpulan', header: ['nim', 'nama', 'status', 'versi', 'waktu', 'jumlah_berkas', 'nama_berkas'], rows: d.rekap.map((r) => [r.nim, r.nama, r.status, r.versi, r.waktu, r.berkas.length, r.berkas.map((b) => b.nama).join('; ')]) }]);
      pasangUnduh(view);
    });
  }
  function pasangUnduh(view) {
    if (view._dlOn) return; view._dlOn = true;
    view.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-dl]'); if (!b) return;
      b.classList.add('busy');
      try { const r = await API.call('berkasUnduh', { file_id: b.dataset.dl }); UI.unduhB64(r.b64, r.nama, r.mime); } catch (er) { toast(errMsg(er), 'bad'); }
      b.classList.remove('busy');
    });
  }

  /* ================= LAPORAN ================= */
  function pgLaporan(view, _m, q) {
    if (isMhs()) { view.innerHTML = kosong('Laporan tersedia untuk dosen dan admin.', 'lock'); return; }
    let tab = q.get('tab') || 'kehadiran';
    const f = { prodi: S.me.peran === 'PRODI' ? S.me.prodi : (q.get('prodi') || ''), kelas_id: q.get('kelas') || '', dari: '', sampai: '', status: '', ambang: String(ambang()), tugas_id: '' };
    const cariAwal = q.get('q') || '';
    const TABS = [['kehadiran', 'Rekap Kehadiran', 'calendar'], ['bap', 'Rekap BAP', 'checkSq'], ['risiko', `Kehadiran < ${ambang()}%`, 'alert'], ['statistik', 'Statistik', 'chart'], ['tugas', 'Pengumpulan Tugas', 'file']];
    view.innerHTML = pageH('Laporan & Rekap', 'Tabel berfilter dengan pencarian, urut kolom, paginasi 25 baris. Excel dibuat di browser; PDF resmi bertanda tangan dibuat server.', isAdmin() ? `<button class="btn pri" data-act="buatRekap">${ic('sheet', 'sm')} Buat Rekap Sheets</button>` : '')
      + `<div class="tabs" role="tablist">${TABS.map((t) => `<button data-tab="${t[0]}" class="${t[0] === tab ? 'on' : ''}" role="tab">${ic(t[2], 'sm')} ${t[1]}</button>`).join('')}</div>
      <div class="card card-p" style="margin-bottom:16px"><form class="toolbar" id="fLap" onsubmit="return false"></form></div><div id="lapOut"></div>`;
    const kelasOpt = () => S.kelas.filter((k) => !f.prodi || k.prodi === f.prodi);
    function toolbar() {
      $('#fLap').innerHTML = `${isAdmin() && S.me.peran !== 'PRODI' ? `<div class="fld"><label>Prodi</label><select class="inp" data-k="prodi"><option value="">Semua prodi</option>${PRODI.map((p) => `<option ${p === f.prodi ? 'selected' : ''}>${p}</option>`).join('')}</select></div>` : ''}
        <div class="fld w"><label>Kelas</label><select class="inp" data-k="kelas_id"><option value="">${isDosen() ? 'Semua kelas saya' : 'Semua kelas'}</option>${kelasOpt().map((k) => `<option value="${esc(k.kelas_id)}" ${k.kelas_id === f.kelas_id ? 'selected' : ''}>${esc(k.nama_kelas)} · ${esc(k.nama_mk)}</option>`).join('')}</select></div>
        ${tab !== 'tugas' ? `<div class="fld"><label>Dari tanggal</label><input class="inp" type="date" data-k="dari" value="${esc(f.dari)}"></div><div class="fld"><label>Sampai</label><input class="inp" type="date" data-k="sampai" value="${esc(f.sampai)}"></div>` : ''}
        ${tab === 'bap' ? `<div class="fld"><label>Status verifikasi</label><select class="inp" data-k="status"><option value="">Semua</option><option value="TERVERIFIKASI" ${f.status === 'TERVERIFIKASI' ? 'selected' : ''}>Terverifikasi</option><option value="MENUNGGU_VERIFIKASI" ${f.status === 'MENUNGGU_VERIFIKASI' ? 'selected' : ''}>Menunggu</option><option value="DITOLAK" ${f.status === 'DITOLAK' ? 'selected' : ''}>Ditolak</option></select></div>` : ''}
        ${tab === 'risiko' ? `<div class="fld" style="max-width:130px"><label>Ambang (%)</label><input class="inp" type="number" min="50" max="100" data-k="ambang" value="${esc(f.ambang)}"></div>` : ''}`;
      $$('#fLap [data-k]').forEach((el) => { el.onchange = () => { f[el.dataset.k] = el.value; if (el.dataset.k === 'prodi') { f.kelas_id = ''; toolbar(); } muat(); }; });
    }
    $$('[data-tab]', view).forEach((b) => { b.onclick = () => { tab = b.dataset.tab; $$('[data-tab]', view).forEach((x) => x.classList.toggle('on', x === b)); history.replaceState(null, '', '#/laporan?tab=' + tab); toolbar(); muat(); }; });
    const out = $('#lapOut');
    function param() { const p = { jenis: tab }; ['prodi', 'kelas_id', 'dari', 'sampai'].forEach((k) => { if (f[k]) p[k] = f[k]; }); if (tab === 'bap' && f.status) p.status = f.status; if (tab === 'risiko') p.ambang = Number(f.ambang) || ambang(); if (tab === 'tugas' && f.tugas_id) p.tugas_id = f.tugas_id; return p; }
    const tombol = (pdf) => `<button class="btn" data-xls>${ic('sheet', 'sm')} Unduh Excel</button>${pdf ? `<button class="btn" data-pdf>${ic('printer', 'sm')} Unduh PDF</button>` : ''}`;
    function muat() {
      const p = param(); out.innerHTML = '<div class="sk blk" style="height:360px"></div>';
      pakai(out, 'laporan', p, (d) => gambar(d, p));
    }
    function gambar(d, p) {
      const maks = d.maks || maksP();
      if (tab === 'statistik') {
        out.innerHTML = `<div class="grid g-main"><div class="stack"><div class="card"><div class="card-h"><div><h3>Tren Kehadiran P1–P${maksP()}</h3><p>${fmt.angka(d.totalCatat)} catatan · hadir ${fmt.pct(d.persenHadir)}</p></div><button class="btn sm no-print" onclick="window.print()">${ic('printer', 'sm')} Cetak</button></div><div class="card-b">${UI.garis(d.tren, ambang())}</div></div>
          <div class="card"><div class="card-h"><h3>% Kehadiran per ${f.prodi || isDosen() ? 'Kelas' : 'Prodi'}</h3></div><div class="card-b">${f.prodi || isDosen() ? UI.batang(d.perKelas.map((x) => ({ label: x.label, persen: x.persen })), ambang()) : UI.batang(d.perProdi.map((x) => ({ label: PRODI_NAMA[x.label] || x.label, sub: x.mhs + ' mhs', persen: x.persen })), ambang())}</div></div></div>
          <div class="card"><div class="card-h"><h3>Komposisi H/I/S/A</h3></div><div class="card-b">${UI.donut(d.komposisi)}</div></div></div>`;
        return;
      }
      out.innerHTML = `<div class="card" style="padding-top:16px" id="tLap"></div>`;
      let kolom, xls, pdfJenis = '';
      if (tab === 'kehadiran') {
        kolom = [{ k: 'nim', label: 'NIM', render: (r) => `<span class="mono">${esc(r.nim)}</span>` }, { k: 'nama', label: 'Nama', render: (r) => `<b>${esc(r.nama)}</b><br><small class="muted">${esc(r.nama_kelas)} · ${esc(r.nama_mk)}</small>` }]
          .concat(Array.from({ length: maks }, (_, i) => ({ label: 'P' + (i + 1), sort: false, cls: 'c', render: (r) => UI.stCell(r.p[i]) })))
          .concat([{ k: 'H', label: 'H', cls: 'c' }, { k: 'I', label: 'I', cls: 'c' }, { k: 'S', label: 'S', cls: 'c' }, { k: 'A', label: 'A', cls: 'c' }, { k: 'persen', label: '% Hadir', cls: 'r', render: (r) => r.total ? `<b style="color:${r.persen < ambang() ? 'var(--bad)' : 'var(--ok)'}">${fmt.pct(r.persen)}</b>` : '–' }]);
        xls = () => ({ nama: 'Rekap_Kehadiran', header: ['prodi', 'kode_mk', 'nama_mk', 'nama_kelas', 'nim', 'nama'].concat(Array.from({ length: maks }, (_, i) => 'P' + (i + 1))).concat(['hadir', 'izin', 'sakit', 'alpa', 'total', 'persen_hadir']), rows: tb.filtered().map((r) => [r.prodi, r.kode_mk, r.nama_mk, r.nama_kelas, r.nim, r.nama].concat(r.p).concat([r.H, r.I, r.S, r.A, r.total, r.persen])) });
        pdfJenis = 'kehadiran';
      } else if (tab === 'risiko') {
        kolom = [{ k: 'nim', label: 'NIM', render: (r) => `<span class="mono">${esc(r.nim)}</span>` }, { k: 'nama', label: 'Nama', render: (r) => `<div class="who">${av(r.nama)}<b>${esc(r.nama)}</b></div>` }, { k: 'prodi', label: 'Prodi' }, { k: 'nama_kelas', label: 'Kelas', render: (r) => `${esc(r.nama_kelas)}<br><small class="muted">${esc(r.nama_mk)}</small>` },
          { k: 'H', label: 'H', cls: 'c' }, { k: 'I', label: 'I', cls: 'c' }, { k: 'S', label: 'S', cls: 'c' }, { k: 'A', label: 'A', cls: 'c' }, { k: 'persen', label: '% Hadir', cls: 'r', render: (r) => `<span class="pill bad nodot">${fmt.pct(r.persen)}</span>` }];
        xls = () => ({ nama: 'Mahasiswa_Risiko', header: ['prodi', 'kode_mk', 'nama_mk', 'nama_kelas', 'nim', 'nama', 'hadir', 'izin', 'sakit', 'alpa', 'total', 'persen_hadir'], rows: tb.filtered().map((r) => [r.prodi, r.kode_mk, r.nama_mk, r.nama_kelas, r.nim, r.nama, r.H, r.I, r.S, r.A, r.total, r.persen]) });
        pdfJenis = 'risiko';
      } else if (tab === 'bap') {
        kolom = [{ k: 'tanggal', label: 'Tanggal', render: (r) => fmt.tgl(r.tanggal) }, { k: 'pertemuan_ke', label: 'P', cls: 'c', render: (r) => `<span class="tag">P${r.pertemuan_ke}</span>` }, { k: 'nama_mk', label: 'Mata Kuliah & Kelas', render: (r) => `<b>${esc(r.nama_mk)}</b><br><small class="muted">${esc(r.nama_kelas)} · ${esc(r.dosen_nama)}</small>` },
          { k: 'topik', label: 'Topik', render: (r) => `<span style="display:block;max-width:260px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${esc(r.topik)}">${esc(r.topik)}</span><small class="muted">${esc(r.metode)}</small>` },
          { label: 'H/I/S/A', sort: false, render: (r) => `<span class="tnum">${r.H}/${r.I}/${r.S}/${r.A}</span>` }, { k: 'persen', label: '% Hadir', cls: 'r', render: (r) => fmt.pct(r.persen) }, { k: 'status', label: 'Status', render: (r) => pill(r.status) }];
        xls = () => ({ nama: 'Rekap_Pertemuan', header: ['prodi', 'kode_mk', 'nama_mk', 'nama_kelas', 'dosen', 'pertemuan_ke', 'tanggal', 'topik', 'metode', 'diisi_oleh', 'peran_pengisi', 'status', 'diverifikasi_oleh', 'hadir', 'izin', 'sakit', 'alpa', 'persen_hadir'], rows: tb.filtered().map((r) => [r.prodi, r.kode_mk, r.nama_mk, r.nama_kelas, r.dosen_nama, r.pertemuan_ke, r.tanggal, r.topik, r.metode, r.diisi_oleh, r.peran_pengisi, r.status, r.diverifikasi_oleh, r.H, r.I, r.S, r.A, r.persen]) });
        pdfJenis = 'bap';
      } else {
        kolom = [{ k: 'judul', label: 'Tugas', render: (r) => `<b>${esc(r.judul)}</b>` }, { k: 'nim', label: 'NIM', render: (r) => `<span class="mono">${esc(r.nim)}</span>` }, { k: 'nama', label: 'Nama' }, { k: 'versi', label: 'Versi', cls: 'c' }, { k: 'waktu', label: 'Waktu', render: (r) => r.waktu ? fmt.tglJam(r.waktu) : '—' }, { k: 'status', label: 'Status', render: (r) => pill(r.status) }];
        xls = () => ({ nama: 'Rekap_Tugas', header: ['tugas', 'nim', 'nama', 'status', 'versi', 'waktu', 'jumlah_berkas'], rows: tb.filtered().map((r) => [r.judul, r.nim, r.nama, r.status, r.versi, r.waktu, r.berkas.length]) });
      }
      const tb = Tabel($('#tLap'), { rows: d.rows, kolom, placeholder: 'Cari nama, NIM, kelas…', cls: tab === 'kehadiran' ? 'compact' : '', tools: tombol(!!pdfJenis) + (tab === 'tugas' ? `<select class="inp" style="width:auto;height:42px" data-tg><option value="">Semua tugas</option>${(d.tugas || []).map((t) => `<option value="${esc(t.tugas_id)}" ${t.tugas_id === f.tugas_id ? 'selected' : ''}>${esc(t.judul)}</option>`).join('')}</select>` : ''),
        kosong: tab === 'risiko' ? 'Tidak ada mahasiswa di bawah ambang 🎉' : 'Tidak ada data untuk filter ini' });
      if (cariAwal) { const i = $('#tLap input[type=search]'); if (i) { i.value = cariAwal; i.dispatchEvent(new Event('input')); } }
      $('[data-xls]', out).onclick = () => { const s = xls(); UI.excel(s.nama + '_' + (f.prodi || 'SEMUA') + '_' + fmt.iso(), [s]); };
      const pb = $('[data-pdf]', out); if (pb) pb.onclick = () => unduhPDF(pdfJenis, p, pb);
      const tg = $('[data-tg]', out); if (tg) tg.onchange = () => { f.tugas_id = tg.value; muat(); };
    }
    toolbar(); muat();
  }
  async function unduhPDF(jenis, p, btn) {
    if (jenis === 'kehadiran' && !p.kelas_id) toast('Tip: pilih satu kelas agar PDF rekap P1–P14 rapi per kelas.', 'warn');
    btn.classList.add('busy');
    try {
      const r = await API.call('eksporPDF', Object.assign({}, p, { jenis }));
      if (r.demo) { toast('Mode Demo: PDF resmi dibuat server dari template Google Docs. Membuka dialog cetak browser.', 'warn', 4500); setTimeout(() => window.print(), 400); }
      else if (r.b64) { UI.unduhB64(r.b64, r.nama, 'application/pdf'); toast('PDF tersimpan juga di folder Laporan Drive', 'ok'); }
      else window.open(r.url, '_blank', 'noopener');
    } catch (e) { toast(errMsg(e), 'bad'); }
    btn.classList.remove('busy');
  }

  /* ================= KELOLA AKUN ================= */
  function pgAkun(view, _m, q) {
    if (!isAdmin()) { view.innerHTML = kosong('Khusus admin.', 'lock'); return; }
    let tab = q.get('tab') || 'dosen';
    view.innerHTML = pageH('Kelola Akun', 'Memuat…') + skel(200);
    pakai(view, 'akunList', {}, (d) => {
      const tabs = [['dosen', 'Dosen', d.dosen.filter((x) => x.status === 'MENUNGGU').length], ['mahasiswa', 'Mahasiswa', 0]].concat(d.admin ? [['admin', 'Admin', d.admin.filter((x) => x.status === 'MENUNGGU').length]] : []);
      view.innerHTML = pageH('Kelola Akun', `${S.me.peran === 'PRODI' ? 'Admin Prodi hanya dapat melihat dosen & mereset Gmail mahasiswa prodinya.' : 'Setujui, nonaktifkan, reset ikatan Gmail.'}`, '<span id="akBtn"></span>')
        + `<div class="tabs">${tabs.map((t) => `<button data-tab="${t[0]}" class="${t[0] === tab ? 'on' : ''}">${t[1]}${t[2] ? ` <span class="badge">${t[2]}</span>` : ''}</button>`).join('')}</div><div class="card" style="padding-top:16px" id="tAk"></div>`;
      const host = $('#tAk');
      const aksiBtn = (items) => `<div class="menu-dots"><button class="btn xs ghost" data-menu aria-label="Aksi">${ic('dots', 'sm')}</button><div class="drop" hidden>${items.map((x) => `<button data-aksi="${x[0]}" data-id="${esc(x[2])}" class="${x[3] || ''}">${ic(x[4] || 'chevR', 'sm')} ${x[1]}</button>`).join('')}</div></div>`;
      function gambar() {
        $$('[data-tab]', view).forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
        const tb = $('#akBtn');
        if (tab === 'dosen') {
          tb.innerHTML = S.me.peran !== 'PRODI' ? `<button class="btn pri" data-tambah="dosen">${ic('userPlus', 'sm')} Tambah Dosen</button>` : '';
          Tabel(host, { rows: d.dosen, placeholder: 'Cari nama atau email dosen…', sort: 'status', kolom: [{ k: 'nama', label: 'Dosen', render: (x) => `<div class="who">${av(x.nama)}<span><b>${esc(x.nama)}</b><small style="font-family:var(--font)">${esc(x.email)}</small></span></div>` },
            { k: 'kelas', label: 'Kelas diampu', sort: false, render: (x) => (x.kelas || []).map((k) => `<span class="tag gray">${esc(k)}</span>`).join(' ') || '<span class="muted">—</span>' }, { k: 'didaftar', label: 'Didaftar', render: (x) => fmt.tgl(x.didaftar) }, { k: 'status', label: 'Status', render: (x) => pill(x.status) },
            { label: '', sort: false, cls: 'r', render: (x) => S.me.peran === 'PRODI' ? '' : x.status === 'MENUNGGU' ? `<div class="row nowrap" style="justify-content:flex-end"><button class="btn xs ghost" data-aksi="d:TOLAK" data-id="${esc(x.dosen_id)}">Tolak</button><button class="btn xs ok" data-aksi="d:SETUJU" data-id="${esc(x.dosen_id)}">Setujui</button></div>`
              : aksiBtn([[x.status === 'AKTIF' ? 'd:NONAKTIF' : 'd:AKTIF', x.status === 'AKTIF' ? 'Nonaktifkan' : 'Aktifkan', x.dosen_id, '', x.status === 'AKTIF' ? 'lock' : 'check'], ['d:RESET', 'Reset Gmail', x.dosen_id, '', 'refresh'], ['d:HAPUS', 'Hapus akun', x.dosen_id, 'bad', 'trash']]) }] });
        } else if (tab === 'mahasiswa') {
          tb.innerHTML = '';
          Tabel(host, { rows: d.mahasiswa, placeholder: 'Cari NIM, nama, email…', sort: 'nim', kolom: [{ k: 'nim', label: 'NIM', render: (x) => `<span class="mono">${esc(x.nim)}</span>` }, { k: 'nama', label: 'Nama', render: (x) => `<div class="who">${av(x.nama || x.nim)}<b>${esc(x.nama || '(belum daftar)')}</b></div>` }, { k: 'prodi', label: 'Prodi' },
            { k: 'email', label: 'Gmail terikat', render: (x) => x.email ? `<small>${esc(x.email)}</small>` : '<span class="pill">Belum terikat</span>' }, { k: 'kelas', label: 'Kelas', cls: 'c' },
            { label: '', sort: false, cls: 'r', render: (x) => x.email ? `<button class="btn xs warn" data-aksi="m:RESET" data-id="${esc(x.nim)}">${ic('refresh', 'sm')} Reset Gmail</button>` : '' }] });
        } else {
          tb.innerHTML = `<button class="btn pri" data-tambah="admin">${ic('userPlus', 'sm')} Tambah Admin</button>`;
          Tabel(host, { rows: d.admin, placeholder: 'Cari admin…', kolom: [{ k: 'nama', label: 'Admin', render: (x) => `<div class="who">${av(x.nama)}<span><b>${esc(x.nama)}</b><small style="font-family:var(--font)">${esc(x.email)}</small></span></div>` },
            { k: 'peran', label: 'Peran', render: (x) => `<span class="tag">${esc(UI.PERAN_LABEL[x.peran])}</span> ${esc(x.prodi || '')}` }, { k: 'status', label: 'Status', render: (x) => pill(x.status) }, { k: 'disetujui_oleh', label: 'Disetujui oleh', render: (x) => `<small>${esc(x.disetujui_oleh || '—')}</small>` },
            { label: '', sort: false, cls: 'r', render: (x) => x.email === S.me.email ? '<span class="muted small">Anda</span>' : x.status === 'MENUNGGU' ? `<div class="row nowrap" style="justify-content:flex-end"><button class="btn xs ghost" data-aksi="a:TOLAK" data-id="${esc(x.admin_id)}">Tolak</button><button class="btn xs ok" data-aksi="a:SETUJU" data-id="${esc(x.admin_id)}">Setujui</button></div>`
              : aksiBtn([['a:UBAH', 'Ubah peran/prodi', x.admin_id, '', 'edit'], [x.status === 'AKTIF' ? 'a:NONAKTIF' : 'a:AKTIF', x.status === 'AKTIF' ? 'Nonaktifkan' : 'Aktifkan', x.admin_id, '', 'lock'], ['a:RESET', 'Reset Gmail', x.admin_id, '', 'refresh'], ['a:HAPUS', 'Hapus', x.admin_id, 'bad', 'trash']]) }] });
        }
      }
      gambar();
      $$('[data-tab]', view).forEach((b) => { b.onclick = () => { tab = b.dataset.tab; history.replaceState(null, '', '#/akun?tab=' + tab); gambar(); }; });
      view.onclick = async (e) => {
        const menu = e.target.closest('[data-menu]');
        if (menu) { e.stopPropagation(); const dr = menu.nextElementSibling; const buka = dr.hidden; $$('.menu-dots .drop', view).forEach((x) => { x.hidden = true; }); dr.hidden = !buka; return; }
        $$('.menu-dots .drop', view).forEach((x) => { x.hidden = true; });
        const t = e.target.closest('[data-tambah]'); if (t) return tambahAkun(t.dataset.tambah);
        const b = e.target.closest('[data-aksi]'); if (!b) return;
        const [jenis, aksi] = b.dataset.aksi.split(':'), id = b.dataset.id;
        const data = jenis === 'd' ? { dosen_id: id, aksi } : jenis === 'a' ? { admin_id: id, aksi } : { nim: id };
        if (aksi === 'RESET' && jenis !== 'm') { const em = await konfirmasi({ title: 'Reset Gmail', msg: 'Sesi lama dicabut; akun berikutnya masuk dengan Gmail baru.', input: 'Email Gmail baru', ok: 'Reset' }); if (!em || em === true) return; data.email = em; }
        else if (aksi === 'UBAH') { const x = d.admin.find((y) => y.admin_id === id); const v = await konfirmasi({ title: 'Ubah peran admin', msg: 'Ketik peran: SUPER, AKADEMIK, atau PRODI:RI / PRODI:K3 / PRODI:MSDM', input: 'Peran baru', nilai: x.peran + (x.prodi ? ':' + x.prodi : ''), ok: 'Simpan' }); if (!v || v === true) return; const [pr, pd] = v.toUpperCase().split(':'); data.peran = pr; data.prodi = pd || ''; }
        else if (['TOLAK', 'HAPUS', 'NONAKTIF'].includes(aksi) || jenis === 'm') { if (!(await konfirmasi({ title: jenis === 'm' ? 'Reset ikatan Gmail mahasiswa?' : 'Konfirmasi', msg: jenis === 'm' ? `Gmail NIM ${id} dilepas. Mahasiswa harus login & mendaftar ulang NIM dengan Gmail yang benar.` : 'Tindakan ini dicatat di Log audit.', bahaya: true, ok: 'Lanjutkan' }))) return; }
        b.classList.add('busy');
        try { await API.call(jenis === 'd' ? 'dosenSet' : jenis === 'a' ? 'adminSet' : 'mhsReset', data); toast('Berhasil disimpan', 'ok'); API.basi(['akunList', 'dashboard', 'kelasList']); muatUlangMe(); route(); }
        catch (er) { toast(errMsg(er), 'bad'); b.classList.remove('busy'); }
      };
    });
  }
  function tambahAkun(jenis) {
    const m = modal({ title: jenis === 'dosen' ? 'Tambah Dosen' : 'Tambah Admin', sub: jenis === 'dosen' ? 'Akun langsung AKTIF; dosen login dengan Gmail ini.' : 'Hanya Super Admin.', icon: 'userPlus',
      body: `<div class="fld"><label>Nama lengkap</label><input class="inp" id="aN"></div><div class="fld"><label>Email Gmail</label><input class="inp" id="aE" type="email" placeholder="nama@gmail.com"></div>
        ${jenis === 'admin' ? `<div class="grid g2"><div class="fld"><label>Peran</label><select class="inp" id="aP"><option value="AKADEMIK">Admin Akademik</option><option value="PRODI">Admin Prodi</option><option value="SUPER">Super Admin</option></select></div><div class="fld"><label>Prodi</label><select class="inp" id="aPr">${PRODI.map((p) => `<option>${p}</option>`).join('')}</select></div></div>` : ''}`,
      foot: '<button class="btn" data-x2>Batal</button><button class="btn pri" data-ok>Simpan</button>' });
    m.$('[data-x2]').onclick = m.close;
    m.$('[data-ok]').onclick = async (e) => {
      const b = e.currentTarget; b.classList.add('busy');
      try { await API.call(jenis === 'dosen' ? 'dosenSet' : 'adminSet', { aksi: 'TAMBAH', nama: m.$('#aN').value.trim(), email: m.$('#aE').value.trim(), peran: m.$('#aP') ? m.$('#aP').value : '', prodi: m.$('#aPr') ? m.$('#aPr').value : '' }); m.close(); toast('Akun ditambahkan', 'ok'); API.basi(['akunList']); route(); }
      catch (er) { toast(errMsg(er), 'bad'); b.classList.remove('busy'); }
    };
  }

  /* ================= PENGATURAN ================= */
  function pgPengaturan(view) {
    if (!['SUPER', 'AKADEMIK'].includes(S.me.peran)) { view.innerHTML = kosong('Khusus Super Admin & Admin Akademik.', 'lock'); return; }
    view.innerHTML = pageH('Pengaturan Sistem', 'Memuat…') + skel(300);
    pakai(view, 'pengaturanGet', {}, (d) => {
      const ubah = S.me.peran === 'SUPER', v = {}; d.pengaturan.forEach((r) => { v[r.kunci] = r.nilai; });
      const ext = String(v.ALLOWED_EXT || '').split(',');
      const num = (k, label, sat, ket, min, max) => `<div class="fld"><label class="row between"><span>${label}</span><span class="tag gray mono">${k}</span></label><div class="row nowrap"><input class="inp" type="number" data-k="${k}" value="${esc(v[k] || '')}" min="${min}" max="${max}" ${ubah ? '' : 'disabled'}><span class="muted">${sat}</span></div><small>${ket}</small></div>`;
      view.innerHTML = pageH('Pengaturan Sistem', 'Kuota berkas, durasi QR, ambang kehadiran, integrasi Google. Rahasia (kunci HMAC, sesi, sandi darurat) hanya di Script Properties.', `<span class="pill ok">${ic('shield', 'sm')} v${esc(d.versi)}</span>`)
        + `${API.demo ? `<div class="card" style="margin-bottom:20px"><div class="card-h"><div><h3>${ic('zap', 'sm')} Simulasi 7 Peran Pengguna</h3><p>Sandbox — coba alur kerja setiap peran.</p></div><span class="pill info nodot">Peran aktif: ${esc(DemoServer.ROLES[S.demoRole].label)}</span></div>
          <div class="card-b"><div class="role-grid">${Object.keys(DemoServer.ROLES).map((r, i) => `<button class="card role-card ${r === S.demoRole ? 'on' : ''}" data-demo="${r}"><b>${i + 1}. ${esc(DemoServer.ROLES[r].label)}</b><span class="btn sm soft">${r === S.demoRole ? 'Sedang aktif' : 'Masuk sebagai peran ini'}</span></button>`).join('')}</div></div></div>` : ''}
        ${!ubah ? `<div class="note info" style="margin-bottom:16px">${ic('info', 'sm')}<p>Admin Akademik hanya dapat melihat pengaturan. Perubahan dilakukan Super Admin.</p></div>` : ''}
        <div class="grid g-half"><div class="card"><div class="card-h"><div><h3>${ic('upload', 'sm')} Unggah Berkas & Tugas</h3><p>Batasan penyimpanan Google Drive</p></div></div><div class="card-b stack" style="gap:14px">
          ${num('MAX_UPLOAD_MB', 'Batas ukuran per berkas', 'MB', 'Default 3 MB.', 1, 10)}${num('MAX_FILES', 'Batas jumlah berkas per kiriman', 'berkas', 'Rentang 1–5.', 1, 5)}${num('MAX_TOTAL_MB', 'Batas total per kiriman', 'MB', 'Default 10 MB.', 1, 25)}
          <div class="fld"><label class="row between"><span>Format diizinkan</span><span class="tag gray mono">ALLOWED_EXT</span></label><div class="row">${['pdf', 'doc', 'docx', 'jpg', 'jpeg', 'png'].map((x) => `<label class="row" style="gap:6px;border:1px solid var(--line);border-radius:8px;padding:6px 10px"><input type="checkbox" data-ext="${x}" ${ext.includes(x) ? 'checked' : ''} ${ubah ? '' : 'disabled'}> .${x.toUpperCase()}</label>`).join('')}</div><small style="color:var(--warn)">${ic('shield', 'sm')} .ZIP, .RAR, .EXE selalu diblokir.</small></div></div></div>
          <div class="card"><div class="card-h"><div><h3>${ic('qr', 'sm')} Presensi & Kode QR</h3><p>Masa berlaku QR & ambang kehadiran</p></div></div><div class="card-b stack" style="gap:14px">
          ${num('QR_MENIT', 'Masa berlaku sesi QR', 'menit', 'Rekomendasi 15 menit. Kode berganti tiap 30 detik.', 5, 60)}
          <div class="li"><div class="t"><b>Aktifkan scan QR mandiri</b><small>Jika nonaktif, presensi wajib diisi dosen/PJ.</small></div><label class="switch"><input type="checkbox" data-sw="SCAN_AKTIF" ${v.SCAN_AKTIF !== 'TIDAK' ? 'checked' : ''} ${ubah ? '' : 'disabled'}><span></span></label></div>
          ${num('MAKS_PERTEMUAN', 'Batas pertemuan per semester', 'pertemuan', '14 pertemuan tatap muka.', 1, 16)}${num('AMBANG_HADIR', 'Ambang kehadiran UAS', '%', 'Mahasiswa di bawah ambang tampil merah & masuk laporan risiko.', 50, 100)}</div></div></div>
        <div class="grid g-half" style="margin-top:20px"><div class="card"><div class="card-h"><div><h3>${ic('link', 'sm')} Integrasi & Kredensial</h3><p>Nilai publik — bukan rahasia</p></div></div><div class="card-b stack" style="gap:14px">
          <div class="fld"><label class="row between"><span>Email Super Admin</span><span class="tag gray mono">ADMIN_EMAILS</span></label><input class="inp" data-k="ADMIN_EMAILS" value="${esc(v.ADMIN_EMAILS || '')}" ${ubah ? '' : 'disabled'}><small>Pisahkan dengan koma.</small></div>
          <div class="fld"><label class="row between"><span>OAuth Client ID (Login Google)</span><span class="tag gray mono">UI_CLIENT_ID</span></label><input class="inp mono" data-k="UI_CLIENT_ID" value="${esc(v.UI_CLIENT_ID || '')}" placeholder="xxxx.apps.googleusercontent.com" ${ubah ? '' : 'disabled'}><small>Wajib diisi agar tombol Masuk dengan Google muncul. Tambahkan alamat Vercel di Authorized JavaScript origins.</small></div>
          ${[['PANDUAN_PDF_DOSEN', 'Tautan panduan PDF — Dosen'], ['PANDUAN_PDF_MHS', 'Tautan panduan PDF — Mahasiswa'], ['PANDUAN_PDF_PJ', 'Tautan panduan PDF — PJ Kelas'], ['PANDUAN_PDF_ADMIN', 'Tautan panduan PDF — Admin'], ['PANDUAN_PDF', 'Tautan panduan PDF — cadangan (jika peran belum diisi)']].map((x) => `<div class="fld"><label class="row between"><span>${x[1]}</span><span class="tag gray mono">${x[0]}</span></label><input class="inp" data-k="${x[0]}" value="${esc(v[x[0]] || '')}" placeholder="https://drive.google.com/..." ${ubah ? '' : 'disabled'}></div>`).join('')}
          <div class="fld"><label class="row between"><span>Label semester</span><span class="tag gray mono">SEMESTER</span></label><input class="inp" data-k="SEMESTER" value="${esc(v.SEMESTER || '')}" ${ubah ? '' : 'disabled'}></div></div></div>
          <div class="card"><div class="card-h"><div><h3>${ic('shield', 'sm')} Status Layanan & Keamanan</h3><p>Rahasia disimpan di Script Properties</p></div></div><div class="card-b stack" style="gap:12px">
          ${Object.keys(d.rahasia).map((k) => `<div class="li"><span class="tile sm ${d.rahasia[k] ? 'green' : 'red'}">${ic(d.rahasia[k] ? 'lock' : 'alert', 'sm')}</span><div class="t"><b class="mono">${k}</b><small>${d.rahasia[k] ? 'Tersimpan aman (tidak ditampilkan)' : 'Belum ada — jalankan setupAppEnvironment()'}</small></div></div>`).join('')}
          <div class="li"><span class="tile sm blue">${ic('qr', 'sm')}</span><div class="t"><b>${d.qrAktif} sesi QR aktif</b><small>Pemicu gabungAbsensiMasuk berjalan hanya selama ada QR aktif</small></div></div>
          ${num('LOG_MAKS_BARIS', 'Batas baris Log', 'baris', 'Di atas ini dipindah ke Log_Arsip tiap 01.00 WIB.', 1000, 100000)}${num('CACHE_MENIT', 'TTL cache data master', 'menit', '5–10 menit.', 5, 10)}
          ${d.spreadsheet ? `<a class="btn blk" href="${esc(d.spreadsheet)}" target="_blank" rel="noopener">${ic('db', 'sm')} Buka spreadsheet database</a>` : ''}</div></div></div>
        ${ubah && !API.demo ? `<div class="card" style="margin-top:20px"><div class="card-h"><div><h3>${ic('db', 'sm')} Migrasi dari v2.0</h3><p>Salin data dari spreadsheet lama (tidak diubah). Upsert idempoten — aman diulang untuk delta-sync sebelum cutover.</p></div></div>
          <div class="card-b stack" style="gap:12px"><div class="row nowrap"><input class="inp" id="mgSrc" placeholder="ID atau URL spreadsheet v2.0"><button class="btn" data-mg="1">Pindai</button><button class="btn pri" data-mg="0">Jalankan</button></div><div id="mgOut"></div></div></div>` : ''}
        ${ubah ? `<div class="sticky-bar"><span class="muted small">${ic('info', 'sm')} Perubahan berlaku untuk semua pengguna dalam ≤ ${v.CACHE_MENIT || 10} menit.</span><span class="sp"></span><button class="btn pri" data-simpan>${ic('save', 'sm')} Simpan Pengaturan</button></div>` : ''}`;
      $$('[data-demo]', view).forEach((b) => { b.onclick = () => { location.hash = '#/'; mulaiDemo(b.dataset.demo); }; });
      const bs = $('[data-simpan]', view); if (bs) bs.onclick = async () => {
        const nilai = {}; $$('[data-k]', view).forEach((el) => { nilai[el.dataset.k] = el.value.trim(); });
        nilai.ALLOWED_EXT = $$('[data-ext]:checked', view).map((x) => x.dataset.ext).join(','); nilai.SCAN_AKTIF = $('[data-sw=SCAN_AKTIF]', view).checked ? 'YA' : 'TIDAK';
        bs.classList.add('busy');
        try { const r = await API.call('pengaturanSave', { nilai }); toast(`${r.diubah} pengaturan disimpan`, 'ok'); API.basi(['pengaturanGet', 'config', 'me']); muatUlangMe(); }
        catch (e) { toast(errMsg(e), 'bad'); } bs.classList.remove('busy');
      };
      $$('[data-mg]', view).forEach((b) => { b.onclick = async () => {
        const src = $('#mgSrc').value.trim(); if (!src) return toast('Masukkan ID spreadsheet lama.', 'warn');
        const dry = b.dataset.mg === '1'; if (!dry && !(await konfirmasi({ title: 'Jalankan migrasi?', msg: 'Data v2.0 akan disalin (upsert) ke database v2.1. Spreadsheet lama tidak diubah.', ok: 'Jalankan' }))) return;
        b.classList.add('busy');
        try { const r = await API.call(dry ? 'migrasiPindai' : 'migrasiJalankan', { sumber: src });
          $('#mgOut').innerHTML = `<div class="note ${dry ? 'info' : 'ok'}">${ic(dry ? 'info' : 'checkC', 'sm')}<p>${dry ? 'Hasil pindai (belum menulis)' : 'Migrasi selesai'} dari <b>${esc(r.sumber)}</b> · ${r.ms} ms</p></div><div class="tbl-wrap"><table class="tbl compact"><thead><tr><th>Sheet</th><th class="r">Sumber</th><th class="r">Tambah</th><th class="r">Ubah</th><th class="r">Lewati</th></tr></thead><tbody>${r.hasil.map((h) => `<tr><td>${esc(h.sheet)}</td>${h.tidakAda ? '<td colspan="4" class="muted">tidak ada di sumber</td>' : h.tertunda ? '<td colspan="4" class="muted">tertunda (batas waktu) — jalankan lagi</td>' : `<td class="r">${h.sumber}</td><td class="r"><b>${h.tambah}</b></td><td class="r">${h.ubah}</td><td class="r muted">${h.lewati}</td>`}</tr>`).join('')}</tbody></table></div>`;
          if (!dry) API.basi(['']); }
        catch (e) { toast(errMsg(e), 'bad'); } b.classList.remove('busy');
      }; });
    });
  }

  /* ================= PROFIL ================= */
  /* ---------- panduan singkat per peran (pop-up awal) ---------- */
  const INTRO = {
    DOSEN: { judul: 'Selamat datang, Dosen', langkah: [
      'Pilih <b>Jadwal &amp; BAP</b> untuk melihat kelas yang Anda ampu.',
      'Di kelas, klik <b>Pertemuan Baru</b> lalu isi topik dan tandai H / I / S / A tiap mahasiswa.',
      'Untuk presensi cepat, klik <b>Buka QR</b> lalu tampilkan layar ke kelas. Kode berganti tiap 30 detik.',
      'Verifikasi draf BAP dari PJ kelas di menu <b>Verifikasi Draf</b>.' ] },
    MHS: { judul: 'Selamat datang, Mahasiswa', langkah: [
      'Lihat kelas dan jadwal Anda di <b>Beranda</b>, dan persentase kehadiran di <b>Kehadiran</b>.',
      'Untuk presensi, klik <b>Scan QR</b>, lalu arahkan kamera ke layar dosen atau ketik kode 6 huruf.',
      'Kumpulkan tugas lewat menu <b>Tugas</b>. Format yang diterima: PDF, DOC, DOCX, JPG, JPEG, PNG.' ] },
    ADMIN: { judul: 'Selamat datang, Admin', langkah: [
      'Gunakan filter <b>prodi</b> di Dashboard untuk melihat data sesuai cakupan Anda.',
      'Impor data akademik dari halaman <b>Kelas</b>, tombol <b>Impor CSV</b>: mahasiswa, lalu kelas, lalu peserta.',
      'Setujui akun dosen dan kelola akun di <b>Kelola Akun</b>.',
      'Buat rekap dan laporan dari <b>Laporan &amp; Rekap</b>.' ] } };
  function tampilkanIntro(paksa) {
    const grup = isAdmin() ? 'ADMIN' : isDosen() ? 'DOSEN' : 'MHS';
    const kunci = 'pa_intro_' + grup;
    if (!paksa && localStorage.getItem(kunci) === '1') return;
    const c = INTRO[grup];
    const m = modal({ title: c.judul, sub: 'Panduan singkat untuk peran Anda. Panduan lengkap ada di sidebar.', icon: 'book', size: 'sm',
      body: `<ol style="margin:0;padding-left:20px;display:grid;gap:8px">${c.langkah.map((x) => `<li>${x}</li>`).join('')}</ol>
        <label class="row nowrap" style="margin-top:14px;cursor:pointer"><input type="checkbox" id="introSkip" ${localStorage.getItem(kunci) === '1' ? 'checked' : ''}> Jangan tampilkan lagi</label>`,
      foot: '<button class="btn pri" data-ok>Mengerti</button>' });
    m.$('[data-ok]').onclick = () => { if (m.$('#introSkip').checked) localStorage.setItem(kunci, '1'); else localStorage.removeItem(kunci); m.close(); };
  }

  /** Tautan panduan PDF sesuai peran; jika kosong, pakai tautan cadangan PANDUAN_PDF. */
  function panduanInfo() {
    const c = S.config || {};
    const peran = isAdmin() ? ['PANDUAN_PDF_ADMIN', 'Panduan Admin (PDF)'] : isDosen() ? ['PANDUAN_PDF_DOSEN', 'Panduan Dosen (PDF)']
      : isPJ() ? ['PANDUAN_PDF_PJ', 'Panduan PJ Kelas (PDF)'] : ['PANDUAN_PDF_MHS', 'Panduan Mahasiswa (PDF)'];
    const url = c[peran[0]] || (peran[0] === 'PANDUAN_PDF_PJ' ? c.PANDUAN_PDF_MHS : '') || c.PANDUAN_PDF || '';
    return { url, label: peran[1] };
  }

  function pgProfil(view) {
    const me = S.me;
    view.innerHTML = pageH('Profil & Akun', 'Informasi akun dan preferensi tampilan.')
      + `<div class="grid g-half"><div class="card card-p stack" style="gap:16px"><div class="row nowrap">${av(me.nama, me.foto).replace('class="av', 'style="width:64px;height:64px;font-size:22px" class="av')}<div><h3 style="font-size:19px">${esc(me.nama || me.email)}</h3><span class="pill info nodot">${esc(peranLabel())}</span></div></div>
        <dl class="kv"><dt>Email Gmail</dt><dd>${esc(me.email)}</dd>${me.nim ? `<dt>NIM</dt><dd class="mono">${esc(me.nim)}</dd>` : ''}${me.prodi ? `<dt>Prodi</dt><dd>${esc(me.prodi)} — ${esc(PRODI_NAMA[me.prodi] || '')}</dd>` : ''}<dt>Semester</dt><dd>${esc(S.semester)}</dd><dt>Kelas terkait</dt><dd>${S.kelas.length} kelas${isPJ() ? ' · PJ di ' + me.pjKelas.length + ' kelas' : ''}</dd></dl>
        <div class="note info">${ic('lock', 'sm')}<p>Satu Gmail hanya untuk satu peran${me.nim ? ', dan NIM Anda terkunci ke Gmail ini' : ''}. Salah akun? Hubungi Admin Akademik / Admin Prodi untuk Reset.</p></div></div>
        <div class="stack"><div class="card card-p stack" style="gap:12px"><b>Tampilan</b><div class="li"><div class="t"><b>Mode gelap</b><small>Disimpan di perangkat ini</small></div><label class="switch"><input type="checkbox" id="swTema" ${tema.get() === 'dark' ? 'checked' : ''}><span></span></label></div></div>
        <div class="card card-p stack" style="gap:10px">${panduanInfo().url ? `<a class="btn blk" href="${esc(panduanInfo().url)}" target="_blank" rel="noopener">${ic('book', 'sm')} ${esc(panduanInfo().label)}</a>` : ''}<a class="btn blk" href="privacy.html">${ic('shield', 'sm')} Kebijakan Privasi</a>
        <button class="btn bad blk" data-keluar>${ic('logout', 'sm')} ${API.demo ? 'Keluar dari Mode Demo' : 'Keluar'}</button></div>
        <p class="muted small" style="text-align:center;margin:0">Portal Absensi & Pengumpulan Tugas Polteknaker v2.1 · Subbagian AAKK</p></div></div>`;
    $('#swTema').onchange = (e) => tema.set(e.target.checked ? 'dark' : 'light');
    $('[data-keluar]', view).onclick = logout;
  }
  function logout() {
    stopPoll();
    if (API.demo) return keluarDemo();
    API.keluar(); S.me = null;
    try { if (window.google && google.accounts) google.accounts.id.disableAutoSelect(); } catch (e) { }
    history.replaceState(null, '', location.pathname); viewLogin();
  }

  boot();
})();
