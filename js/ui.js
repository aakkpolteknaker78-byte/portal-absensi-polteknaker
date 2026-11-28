/* ui.js — ikon garis (gaya Lucide), helper format, toast, modal, tabel (cari/urut/paginasi 25), grafik SVG ringan. */
(function (W) {
  'use strict';
  const P = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    checkSq: '<path d="m9 11 3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/>',
    chart: '<path d="M3 3v18h18"/><path d="M18 17V9M13 17V5M8 17v-3"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    userCog: '<circle cx="9" cy="7" r="4"/><path d="M3 21v-2a4 4 0 0 1 4-4h4"/><circle cx="18" cy="17" r="3"/><path d="M18 12v2M18 20v2M13 17h2M21 17h2"/>',
    school: '<path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>',
    qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM21 14v.01M14 21h.01M17.5 17.5H21V21h-3.5z"/>',
    scan: '<path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 12h10"/>',
    bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
    moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>',
    chevR: '<path d="m9 18 6-6-6-6"/>', chevL: '<path d="m15 18-6-6 6-6"/>', chevD: '<path d="m6 9 6 6 6-6"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3zM12 9v4M12 17h.01"/>',
    check: '<path d="M20 6 9 17l-5-5"/>', checkC: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="M22 4 12 14.01l-3-3"/>',
    xC: '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6M9 9l6 6"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
    dots: '<circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/>',
    trendUp: '<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>', trendDown: '<path d="m22 17-8.5-8.5-5 5L2 7"/><path d="M16 17h6v-6"/>',
    trash: '<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    edit: '<path d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>',
    max: '<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/>',
    user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
    lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
    book: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2zM22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
    folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
    camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
    keyboard: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M6 8h.01M10 8h.01M14 8h.01M18 8h.01M6 12h.01M10 12h.01M14 12h.01M18 12h.01M7 16h10"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    printer: '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8M7 3v5h8"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    sheet: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h8M12 13v8"/>',
    send: '<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>',
    db: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>',
    stop: '<rect x="5" y="5" width="14" height="14" rx="2"/>', monitor: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
    userPlus: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/>',
    star: '<path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"/>',
    filter: '<path d="M22 3H2l8 9.46V19l4 2v-8.54z"/>', hourglass: '<path d="M5 22h14M5 2h14M17 22v-4.17a2 2 0 0 0-.59-1.42L12 12l-4.41 4.41A2 2 0 0 0 7 17.83V22M7 2v4.17a2 2 0 0 0 .59 1.42L12 12l4.41-4.41A2 2 0 0 0 17 6.17V2"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/>',
    door: '<path d="M13 4h3a2 2 0 0 1 2 2v14M2 20h3M13 20h9M10 12v.01M13 4.56v16.88a.5.5 0 0 1-.68.47l-6-2.4A2 2 0 0 1 5 17.65V6.35a2 2 0 0 1 1.32-1.88l6-2.4a.5.5 0 0 1 .68.47z"/>',
    zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>'
  };
  const ic = (n, cls) => `<svg class="ico ${cls || ''}" viewBox="0 0 24 24" aria-hidden="true">${P[n] || P.info}</svg>`;
  const LOGO = `<svg class="logo" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" fill="#2563EB"/><circle cx="24" cy="24" r="17" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="4 3"/><path d="M24 12l9 4v7c0 6-4 10-9 12-5-2-9-6-9-12v-7z" fill="#fff"/><path d="M19.5 24l3 3 6-6" fill="none" stroke="#2563EB" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  const esc = (s) => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const HARI3 = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const BLNP = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const tanggal = (v) => { if (!v) return null; const d = v instanceof Date ? v : new Date(String(v).length === 10 ? v + 'T00:00:00' : v); return isNaN(d) ? null : d; };
  const fmt = {
    tgl: (v) => { const d = tanggal(v); return d ? `${HARI3[d.getDay()]}, ${d.getDate()} ${BLN[d.getMonth()]} ${d.getFullYear()}` : '-'; },
    tglPanjang: (v) => { const d = tanggal(v); return d ? `${HARI[d.getDay()]}, ${d.getDate()} ${BLNP[d.getMonth()]} ${d.getFullYear()}` : '-'; },
    tglJam: (v) => { const d = tanggal(v); return d ? `${d.getDate()} ${BLN[d.getMonth()]} ${d.getFullYear()}, ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` : '-'; },
    jam: (v) => { const d = tanggal(v); return d ? `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` : '-'; },
    pct: (n, dec = 1) => (n === null || n === undefined || isNaN(n)) ? '–' : Number(n).toFixed(dec).replace('.', ',') + '%',
    angka: (n) => Number(n || 0).toLocaleString('id-ID'),
    iso: (d) => { d = d || new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; },
    sisa: (ms) => { if (ms <= 0) return '00:00'; const s = Math.floor(ms / 1000); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; },
    relatif: (v) => {
      const d = tanggal(v); if (!d) return '-'; const ms = d - Date.now(), a = Math.abs(ms), m = 60000, h = 3600000, hr = 86400000;
      const t = a < h ? Math.round(a / m) + ' menit' : a < hr ? Math.round(a / h) + ' jam' : Math.round(a / hr) + ' hari';
      return ms >= 0 ? t + ' lagi' : t + ' lalu';
    },
    mb: (b) => (b / 1048576).toFixed(b < 104858 ? 2 : 1).replace('.', ',') + ' MB'
  };
  const inisial = (n) => String(n || '?').replace(/^(dr|ir|prof|drs?)\.?\s+/i, '').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';
  const avc = (n) => { let h = 0; String(n || '').split('').forEach((c) => { h = (h * 31 + c.charCodeAt(0)) % 997; }); return ['', 'c1', 'c2', 'c3', 'c4', 'c5'][h % 6]; };
  const av = (n, foto) => `<span class="av ${avc(n)}">${foto ? `<img src="${esc(foto)}" alt="" referrerpolicy="no-referrer">` : esc(inisial(n))}</span>`;

  const STATUS = {
    H: ['ok', 'Hadir'], I: ['izin', 'Izin'], S: ['sakit', 'Sakit'], A: ['bad', 'Alpa'],
    TERVERIFIKASI: ['ok', 'Terverifikasi'], MENUNGGU_VERIFIKASI: ['warn', 'Menunggu Verifikasi'], DITOLAK: ['bad', 'Ditolak'],
    AKTIF: ['ok', 'Aktif'], MENUNGGU: ['warn', 'Menunggu'], NONAKTIF: ['bad', 'Nonaktif'],
    BUKA: ['info', 'Buka'], TUTUP: ['', 'Tutup'], TEPAT: ['ok', 'Tepat Waktu'], TERLAMBAT: ['bad', 'Terlambat'], BELUM: ['', 'Belum Mengumpulkan'],
    BERJALAN: ['info', 'Berjalan'], SELESAI: ['ok', 'Selesai'], DRAF: ['warn', 'Draf'], 'BELUM ': ['', 'Belum Dimulai']
  };
  const pill = (st, label) => { const s = STATUS[st] || ['', st]; return `<span class="pill ${s[0]}">${esc(label || s[1])}</span>`; };
  const stCell = (s) => `<span class="st-cell st-${esc(s || '')}" title="${s ? STATUS[s][1] : 'Belum tercatat'}">${esc(s || '·')}</span>`;
  const PERAN_LABEL = { SUPER: 'Super Admin', AKADEMIK: 'Admin Akademik', PRODI: 'Admin Prodi', DOSEN: 'Dosen Pengampu', MHS: 'Mahasiswa', PJ: 'PJ Kelas', BARU: 'Pengguna Baru' };

  /* ---------- toast & progres jaringan ---------- */
  function toast(msg, tipe, ms) {
    let box = $('.toasts'); if (!box) { box = document.createElement('div'); box.className = 'toasts'; box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
    const t = document.createElement('div'); t.className = 'toast ' + (tipe || '');
    t.innerHTML = ic(tipe === 'ok' ? 'checkC' : tipe === 'bad' ? 'xC' : tipe === 'warn' ? 'alert' : 'info', 'sm') + `<span>${esc(msg)}</span>`;
    box.appendChild(t); setTimeout(() => { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; setTimeout(() => t.remove(), 300); }, ms || 3200);
  }
  let netN = 0;
  function net(on) {
    let b = $('.netbar'); if (!b) { b = document.createElement('div'); b.className = 'netbar'; document.body.appendChild(b); }
    netN = Math.max(0, netN + (on ? 1 : -1));
    if (netN) { b.classList.add('on'); } else { b.style.width = '100%'; setTimeout(() => { b.classList.remove('on'); b.style.width = ''; }, 250); }
  }

  /* ---------- modal ---------- */
  function modal(o) {
    const ovl = document.createElement('div'); ovl.className = 'ovl';
    ovl.innerHTML = `<div class="modal ${o.size || ''}" role="dialog" aria-modal="true" aria-label="${esc(o.title)}">
      <div class="modal-h">${o.icon ? `<span class="tile sm blue">${ic(o.icon)}</span>` : ''}<h3>${esc(o.title)}${o.sub ? `<p>${esc(o.sub)}</p>` : ''}</h3>
      <button class="icon-btn" data-x aria-label="Tutup">${ic('x')}</button></div>
      <div class="modal-b">${o.body || ''}</div>${o.foot ? `<div class="modal-f">${o.foot}</div>` : ''}</div>`;
    const prev = document.activeElement;
    const close = () => { ovl.remove(); document.removeEventListener('keydown', esc_); if (prev && prev.focus) prev.focus(); o.onClose && o.onClose(); };
    const esc_ = (e) => { if (e.key === 'Escape') close(); };
    ovl.addEventListener('mousedown', (e) => { if (e.target === ovl) close(); });
    ovl.querySelector('[data-x]').onclick = close;
    document.addEventListener('keydown', esc_);
    document.body.appendChild(ovl);
    const f = ovl.querySelector('input:not([type=hidden]),select,textarea,button.pri'); if (f) setTimeout(() => f.focus(), 30);
    const m = { el: ovl, close, $: (s) => ovl.querySelector(s), $$: (s) => Array.from(ovl.querySelectorAll(s)) };
    o.onOpen && o.onOpen(m);
    return m;
  }
  function konfirmasi(o) {
    return new Promise((res) => {
      let done = false;
      const m = modal({ title: o.title, size: 'sm', icon: o.icon || (o.bahaya ? 'alert' : 'info'), body: `<p style="margin:0">${o.html || esc(o.msg)}</p>${o.input ? `<div class="fld"><label>${esc(o.input)}</label><input class="inp" id="kfIn" value="${esc(o.nilai || '')}"></div>` : ''}`,
        foot: `<button class="btn" data-n>Batal</button><button class="btn ${o.bahaya ? 'bad' : 'pri'}" data-y>${esc(o.ok || 'Ya, lanjutkan')}</button>`,
        onClose: () => { if (!done) res(false); } });
      m.$('[data-n]').onclick = () => m.close();
      m.$('[data-y]').onclick = () => { done = true; const v = o.input ? m.$('#kfIn').value.trim() : true; m.close(); res(v || (o.input ? false : true)); };
    });
  }

  /* ---------- tabel ---------- */
  function Tabel(host, o) {
    const st = { q: '', sort: o.sort || null, dir: o.dir || 1, page: 1, rows: o.rows || [] };
    const per = o.per || 25;
    host.innerHTML = `${o.cari !== false ? `<div class="tbl-tools">${o.tools || ''}<div class="search"><span>${ic('search', 'sm')}</span><input type="search" placeholder="${esc(o.placeholder || 'Cari…')}" aria-label="Cari di tabel"></div><span class="sp"></span><span class="muted small" data-info></span></div>` : ''}
      <div class="tbl-wrap"><table class="tbl ${o.cls || ''}"><thead><tr>${o.kolom.map((k, i) => `<th data-i="${i}" class="${k.sort !== false && k.k ? 'sort' : ''} ${k.cls || ''}">${esc(k.label)}${k.sort !== false && k.k ? '<span class="ar">↕</span>' : ''}</th>`).join('')}</tr></thead><tbody></tbody></table></div>
      <div class="tbl-foot"><span data-cnt></span><div class="pager"></div></div>`;
    const tb = host.querySelector('tbody'), inp = host.querySelector('input[type=search]');
    let tmr;
    if (inp) inp.addEventListener('input', () => { clearTimeout(tmr); tmr = setTimeout(() => { st.q = inp.value.toLowerCase().trim(); st.page = 1; draw(); }, 200); });
    host.querySelectorAll('th.sort').forEach((th) => th.addEventListener('click', () => {
      const k = o.kolom[+th.dataset.i].k; st.dir = st.sort === k ? -st.dir : 1; st.sort = k; draw();
    }));
    host.querySelector('.pager').addEventListener('click', (e) => { const b = e.target.closest('button[data-p]'); if (!b) return; st.page = +b.dataset.p; draw(); host.querySelector('.tbl-wrap').scrollIntoView({ block: 'nearest' }); });
    function filt() {
      let r = st.rows;
      if (st.q) r = r.filter((x) => (o.teksCari ? o.teksCari(x) : Object.values(x).join(' ')).toLowerCase().includes(st.q));
      if (o.filter) r = r.filter(o.filter);
      if (st.sort) { const k = st.sort, d = st.dir; r = r.slice().sort((a, b) => { const x = a[k], y = b[k]; return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x ?? '').localeCompare(String(y ?? ''), 'id', { numeric: true })) * d; }); }
      return r;
    }
    function draw() {
      const r = filt(), n = r.length, pages = Math.max(1, Math.ceil(n / per));
      st.page = Math.min(st.page, pages);
      const sl = r.slice((st.page - 1) * per, st.page * per), off = (st.page - 1) * per;
      tb.innerHTML = sl.length ? sl.map((x, i) => `<tr ${o.rowAttr ? o.rowAttr(x) : ''}>${o.kolom.map((k) => `<td class="${k.cls || ''}">${k.render ? k.render(x, off + i) : esc(x[k.k])}</td>`).join('')}</tr>`).join('')
        : `<tr><td colspan="${o.kolom.length}"><div class="kosong"><span class="tile blue">${ic(o.kosongIcon || 'search')}</span><b>${esc(o.kosong || 'Belum ada data')}</b></div></td></tr>`;
      host.querySelectorAll('th.sort').forEach((th) => { const k = o.kolom[+th.dataset.i].k; th.classList.toggle('asc', st.sort === k && st.dir === 1); th.classList.toggle('desc', st.sort === k && st.dir === -1); th.querySelector('.ar').textContent = st.sort === k ? (st.dir === 1 ? '↑' : '↓') : '↕'; });
      host.querySelector('[data-cnt]').innerHTML = n ? `Menampilkan <b>${off + 1}–${off + sl.length}</b> dari <b>${fmt.angka(n)}</b> baris` : '';
      const pg = host.querySelector('.pager'), btn = (p, l, dis, on) => `<button data-p="${p}" ${dis ? 'disabled' : ''} class="${on ? 'on' : ''}" aria-label="Halaman ${p}">${l}</button>`;
      if (pages <= 1) pg.innerHTML = ''; else {
        const list = []; for (let p = 1; p <= pages; p++) if (p === 1 || p === pages || Math.abs(p - st.page) <= 1) list.push(p); else if (list[list.length - 1] !== '…') list.push('…');
        pg.innerHTML = btn(st.page - 1, '‹', st.page === 1) + list.map((p) => p === '…' ? '<span class="muted">…</span>' : btn(p, p, false, p === st.page)).join('') + btn(st.page + 1, '›', st.page === pages);
      }
      o.onDraw && o.onDraw(r);
    }
    draw();
    return { set(rows) { st.rows = rows || []; draw(); }, filtered: filt, redraw: draw, el: host };
  }

  /* ---------- grafik SVG ---------- */
  const WARNA = { H: '#16A34A', I: '#7C3AED', S: '#CA8A04', A: '#DC2626' };
  function donut(k, opt) {
    opt = opt || {};
    const tot = (k.H || 0) + (k.I || 0) + (k.S || 0) + (k.A || 0), R = 70, C = 2 * Math.PI * R;
    let off = 0;
    const seg = tot ? ['H', 'I', 'S', 'A'].map((s) => { const v = k[s] || 0, len = v / tot * C; const el = len ? `<circle r="${R}" cx="90" cy="90" fill="none" stroke="${WARNA[s]}" stroke-width="22" stroke-dasharray="${len} ${C - len}" stroke-dashoffset="${-off}"><title>${STATUS[s][1]}: ${v}</title></circle>` : ''; off += len; return el; }).join('') : '';
    return `<div class="donut-wrap"><svg viewBox="0 0 180 180" class="chart" role="img" aria-label="Komposisi presensi"><g transform="rotate(-90 90 90)"><circle r="${R}" cx="90" cy="90" fill="none" stroke="var(--surface-3)" stroke-width="22"/>${seg}</g></svg>
      <div class="c"><b>${fmt.pct(tot ? k.H / tot * 100 : 0)}</b><small>${esc(opt.label || 'Tingkat Hadir')}</small></div></div>
      <div class="legend" style="margin-top:14px">${['H', 'I', 'S', 'A'].map((s) => `<div><i style="background:${WARNA[s]}"></i>${STATUS[s][1]}<b>${fmt.angka(k[s] || 0)}<small>${fmt.pct(tot ? (k[s] || 0) / tot * 100 : 0)}</small></b></div>`).join('')}</div>`;
  }
  function garis(tren, ambang) {
    const W2 = 640, H2 = 230, pl = 38, pr = 12, pt = 16, pb = 28, n = tren.length || 1;
    const x = (i) => pl + (W2 - pl - pr) * (n === 1 ? .5 : i / (n - 1)), lo = 50, y = (v) => pt + (H2 - pt - pb) * (1 - (Math.max(lo, v) - lo) / (100 - lo));
    const pts = tren.map((t, i) => t.persen === null ? null : [x(i), y(t.persen), t]).filter(Boolean);
    const path = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    const area = pts.length ? path + ` L${pts[pts.length - 1][0]} ${H2 - pb} L${pts[0][0]} ${H2 - pb} Z` : '';
    const grid = [50, 60, 70, 80, 90, 100].map((v) => `<line x1="${pl}" x2="${W2 - pr}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${pl - 6}" y="${y(v) + 4}" text-anchor="end">${v}%</text>`).join('');
    return `<svg viewBox="0 0 ${W2} ${H2}" class="chart" role="img" aria-label="Tren kehadiran per pertemuan"><defs><linearGradient id="gA" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#2563EB" stop-opacity=".28"/><stop offset="1" stop-color="#2563EB" stop-opacity="0"/></linearGradient></defs>${grid}
      <line x1="${pl}" x2="${W2 - pr}" y1="${y(ambang)}" y2="${y(ambang)}" stroke="#DC2626" stroke-dasharray="5 4" stroke-width="1.5"/><text x="${W2 - pr}" y="${y(ambang) - 6}" text-anchor="end" style="fill:#DC2626;font-weight:700">Batas ${ambang}%</text>
      ${area ? `<path d="${area}" fill="url(#gA)"/><path d="${path}" fill="none" stroke="#2563EB" stroke-width="2.5" stroke-linejoin="round"/>` : ''}
      ${pts.map((p) => `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="var(--surface)" stroke="#2563EB" stroke-width="2.5"><title>${p[2].label}: ${fmt.pct(p[2].persen)}</title></circle>`).join('')}
      ${tren.map((t, i) => `<text x="${x(i)}" y="${H2 - 8}" text-anchor="middle">${t.label}</text>`).join('')}
      ${!pts.length ? `<text x="${W2 / 2}" y="${H2 / 2}" text-anchor="middle">Belum ada pertemuan terverifikasi</text>` : ''}</svg>`;
  }
  function batang(items, ambang) {
    if (!items.length) return '<div class="kosong">Belum ada data</div>';
    const warna = ['', 'violet', 'ok'];
    return `<div class="stack" style="gap:16px">${items.map((it, i) => `<div class="bar-row"><div class="row between nowrap"><span style="min-width:0;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"><b>${esc(it.label)}</b>${it.sub ? ` <span class="muted small">· ${esc(it.sub)}</span>` : ''}</span>
      <span class="row nowrap" style="gap:8px"><b class="tnum">${fmt.pct(it.persen)}</b>${it.persen < ambang ? '<span class="pill bad nodot">Waspada</span>' : ''}</span></div>
      <div class="progress ${it.persen < ambang ? 'bad' : warna[i % 3]}"><i style="width:${Math.min(100, it.persen || 0)}%"></i></div></div>`).join('')}</div>`;
  }
  function cincin(p, ambang, ukuran) {
    const s = ukuran || 64, r = s / 2 - 5, c = 2 * Math.PI * r, w = p === null ? 0 : Math.min(100, p) / 100 * c;
    const col = p === null ? 'var(--line-2)' : p < ambang ? '#DC2626' : '#16A34A';
    return `<div class="ring" style="width:${s}px;height:${s}px"><svg viewBox="0 0 ${s} ${s}"><circle cx="${s / 2}" cy="${s / 2}" r="${r}" fill="none" stroke="var(--surface-3)" stroke-width="6"/><circle cx="${s / 2}" cy="${s / 2}" r="${r}" fill="none" stroke="${col}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${w} ${c}"/></svg><b style="color:${col}">${p === null ? '–' : fmt.pct(p, p % 1 ? 1 : 0)}</b></div>`;
  }

  /* ---------- unduh & skrip eksternal ---------- */
  const _skrip = {};
  function muatSkrip(url) {
    if (_skrip[url]) return _skrip[url];
    return (_skrip[url] = new Promise((res, rej) => { const s = document.createElement('script'); s.src = url; s.async = true; s.onload = res; s.onerror = () => { delete _skrip[url]; rej(new Error('Gagal memuat ' + url)); }; document.head.appendChild(s); }));
  }
  function unduhBlob(blob, nama) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }
  function unduhB64(b64, nama, mime) { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); unduhBlob(new Blob([u], { type: mime || 'application/octet-stream' }), nama); }
  /** Ekspor Excel di browser (SheetJS, tanpa kuota server). sheets: [{nama, header[], rows[][]}] */
  async function excel(namaFile, sheets) {
    try {
      await muatSkrip('https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js');
      const wb = XLSX.utils.book_new();
      sheets.forEach((s) => { const ws = XLSX.utils.aoa_to_sheet([s.header].concat(s.rows)); ws['!cols'] = s.header.map((h) => ({ wch: Math.max(6, Math.min(40, String(h).length + 4)) })); XLSX.utils.book_append_sheet(wb, ws, s.nama.slice(0, 31)); });
      XLSX.writeFile(wb, namaFile + '.xlsx');
    } catch (e) {
      const s = sheets[0], csv = [s.header].concat(s.rows).map((r) => r.map((v) => '"' + String(v ?? '').replace(/"/g, '""') + '"').join(',')).join('\r\n');
      unduhBlob(new Blob(['﻿' + csv], { type: 'text/csv' }), namaFile + '.csv');
      toast('SheetJS tidak dapat dimuat — diunduh sebagai CSV.', 'warn');
    }
  }
  const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

  W.UI = { ic, LOGO, esc, $, $$, fmt, inisial, av, pill, stCell, STATUS, PERAN_LABEL, HARI, toast, net, modal, konfirmasi, Tabel, donut, garis, batang, cincin, muatSkrip, unduhBlob, unduhB64, excel, debounce, WARNA };
})(window);
