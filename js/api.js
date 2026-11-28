/* api.js — klien REST ke Google Apps Script.
 * - POST text/plain (tanpa preflight CORS)        - SWR: tampilkan cache dulu, segarkan di latar
 * - dedup request kembar + batch otomatis (1 tick) - retry backoff eksponensial (maks 3x) + jitter untuk scan
 * - Mode Demo: diarahkan ke DemoServer di browser (tanpa backend)
 */
(function (W) {
  'use strict';
  const CFG = W.APP_CONFIG || {};
  const LS = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }, del(k) { try { localStorage.removeItem(k); } catch (e) { } } };
  const MEM = new Map(), INFLIGHT = new Map();
  let epoch = 0, antre = [], tmrBatch = null;
  const READ = /^(me|dashboard|cari|kelasList|pesertaList|sesiList|sesiGet|qrStatus|tugasList|pengumpulanList|akunList|laporan|pengaturanGet|config|ping)$/;

  const API = {
    token: LS.get('pa_token') || '',
    email: LS.get('pa_email') || '',
    demo: false,
    onAuthFail: null,
    onRetry: null,
    urlSiap() { return !!CFG.GAS_URL && /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(CFG.GAS_URL); },
    setSesi(token, email) { this.token = token || ''; this.email = email || ''; LS.set('pa_token', this.token); LS.set('pa_email', this.email); },
    keluar() { this.setSesi('', ''); MEM.clear(); Object.keys(localStorage).filter((k) => k.indexOf('pa_c:') === 0).forEach((k) => LS.del(k)); },

    /** Panggilan mentah satu aksi (dengan retry). */
    async call(action, data, opt) {
      opt = opt || {};
      if (!READ.test(action)) { epoch++; INFLIGHT.clear(); }
      if (opt.jitter) await tidur(100 + Math.random() * 500);
      let coba = 0;
      for (;;) {
        try {
          const res = await kirim(action, data || {});
          if (res.success) return res.data;
          const err = new Error(res.message || 'Terjadi kesalahan'); err.kode = res.kode;
          if (res.kode === 401) { if (this.onAuthFail && action !== 'login' && action !== 'loginDarurat') this.onAuthFail(err.message); throw err; }
          if (!(res.kode === 503 || res.kode === 429 || /sibuk|too many|invoked|Exceeded|timeout/i.test(err.message)) || coba >= 3) throw err;
        } catch (e) {
          if (e.kode && !(e.kode === 503 || e.kode === 429)) throw e;
          if (coba >= 3) { if (!e.kode) e.message = 'Tidak dapat terhubung ke server. Periksa internet Anda lalu coba lagi.'; throw e; }
        }
        coba++;
        if (this.onRetry) this.onRetry(coba);
        await tidur(Math.min(4000, 500 * Math.pow(2, coba - 1)) + Math.random() * 400);
      }
    },

    /** Baca dengan dedup + batch + cache. opt.swr(cb): cb(data, dariCache) dipanggil cepat dari cache lalu data segar. */
    read(action, data, opt) {
      opt = opt || {};
      const key = 'pa_c:' + this.email + ':' + action + ':' + JSON.stringify(data || {});
      const cached = MEM.get(key) || (opt.persist !== false ? LS.get(key) : null);
      if (cached && opt.swr) { MEM.set(key, cached); try { opt.swr(cached.d, true); } catch (e) { console.error(e); } }
      if (cached && opt.maxAge && Date.now() - cached.t < opt.maxAge) return Promise.resolve(cached.d);
      const ik = epoch + '|' + key;
      let p = INFLIGHT.get(ik);
      if (!p) {
        p = (this.demo || opt.noBatch ? this.call(action, data) : this.antre(action, data)).then((d) => {
          const v = { t: Date.now(), d };
          MEM.set(key, v);
          if (opt.persist !== false && JSON.stringify(d).length < 400000) LS.set(key, v);
          return d;
        });
        INFLIGHT.set(ik, p);
        p.then(() => INFLIGHT.delete(ik), () => INFLIGHT.delete(ik));
      }
      if (opt.swr) p.then((d) => { if (!cached || JSON.stringify(cached.d) !== JSON.stringify(d)) opt.swr(d, false); }).catch(() => { });
      return p;
    },
    /** Batch otomatis: semua read dalam tick yang sama → 1 request 'batch'. */
    antre(action, data) {
      return new Promise((res, rej) => {
        antre.push({ action, data, res, rej });
        if (!tmrBatch) tmrBatch = setTimeout(async () => {
          const q = antre; antre = []; tmrBatch = null;
          if (q.length === 1) return this.call(q[0].action, q[0].data).then(q[0].res, q[0].rej);
          try {
            const out = await this.call('batch', { calls: q.map((x) => ({ action: x.action, data: x.data })) });
            out.forEach((r, i) => { if (r.success) q[i].res(r.data); else { const e = new Error(r.message); e.kode = r.kode; if (r.kode === 401 && this.onAuthFail) this.onAuthFail(r.message); q[i].rej(e); } });
          } catch (e) { q.forEach((x) => x.rej(e)); }
        }, 0);
      });
    },
    /** Ambil cache tanpa jaringan (untuk optimistic update). */
    cache(action, data) { const v = MEM.get('pa_c:' + this.email + ':' + action + ':' + JSON.stringify(data || {})); return v ? v.d : null; },
    patchCache(action, data, fn) {
      const key = 'pa_c:' + this.email + ':' + action + ':' + JSON.stringify(data || {}), v = MEM.get(key) || LS.get(key);
      if (!v) return; const d = fn(JSON.parse(JSON.stringify(v.d))); if (d === undefined) return;
      const nv = { t: v.t, d }; MEM.set(key, nv); LS.set(key, nv);
    },
    /** Tandai cache basi agar dibaca ulang (tetap tampil dulu, SWR). */
    basi(prefixes) {
      const pre = [].concat(prefixes);
      [...MEM.keys()].forEach((k) => { if (pre.some((p) => k.indexOf('pa_c:' + this.email + ':' + p + ':') === 0)) { const v = MEM.get(k); v.t = 0; } });
      epoch++; INFLIGHT.clear();
    }
  };

  function tidur(ms) { return new Promise((r) => setTimeout(r, ms)); }
  async function kirim(action, data) {
    if (API.demo) return W.DemoServer.handle(action, data, API.token);
    if (!API.urlSiap()) return { success: false, kode: 500, message: 'Konfigurasi belum lengkap: isi GAS_URL di js/config.js.' };
    W.UI && UI.net(true);
    try {
      const r = await fetch(CFG.GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action, data, token: API.token }), redirect: 'follow', cache: 'no-store' });
      if (!r.ok) { const e = new Error('Server membalas HTTP ' + r.status); e.kode = r.status === 429 ? 429 : 503; throw e; }
      const txt = await r.text();
      try { return JSON.parse(txt); } catch (e) { const er = new Error('Server membalas tidak valid. Pastikan deployment Web App diatur "Siapa saja".'); er.kode = 502; throw er; }
    } finally { W.UI && UI.net(false); }
  }
  W.API = API;
})(window);
