/* ==========================================================
   API — komunikasi ke Google Apps Script (fetch JSON)
   + Cache cepat: halaman yang pernah dibuka langsung tampil,
     lalu diperbarui diam-diam di latar belakang.
   ========================================================== */
const API = (() => {
  const C = window.NISMS_CONFIG;
  let pending = 0;
  const bar = () => document.getElementById('loadbar');
  const busy = on => {
    pending += on ? 1 : -1;
    const b = bar(); if (!b) return;
    if (pending > 0) b.classList.add('on'); else { b.classList.remove('on'); b.style.width = '100%'; setTimeout(() => b.style.width = '', 250); }
  };

  // Aksi baca yang boleh di-cache
  const READ = /^(authMe|dashboard|notifList|unitList|settingsGet|logList|pegawaiList|pegawaiGet|rombelList|muridList|sopList|sopGet|sopTasks|sopMonitor|sopEvalList|jenisDokList|dokList|dokMatrix|supIndikator|supJadwalList|supGet|supRekap|supRiwayat|absenHarian|absenRekap|deviceList|jadwalList|raporIndikator|raporList|raporGet|skTemplates|skList|skGet|dokAset|kspGet|kspList|akrGet|rktGet|rapatList|rapatGet|laporanTugas|laporanBulanan)$/;
  const MAX_AGE = 7 * 24 * 3600 * 1000; // data tersimpan di perangkat 7 hari (selalu diperbarui diam-diam saat dibuka)
  const SKEY = 'nisms_cache_v2', RKEY = 'nisms_recent_v2';
  let store = {}, recent = {}, gen = 0;
  try { store = JSON.parse(localStorage.getItem(SKEY) || '{}'); } catch (e) { store = {}; }
  try { recent = JSON.parse(localStorage.getItem(RKEY) || '{}'); } catch (e) { recent = {}; }
  try { sessionStorage.removeItem('nisms_cache_v1'); } catch (e) { }
  let _saveT;
  const save = () => {
    clearTimeout(_saveT);
    _saveT = setTimeout(() => {
      for (let i = 0; i < 4; i++) {
        try { localStorage.setItem(SKEY, JSON.stringify(store)); localStorage.setItem(RKEY, JSON.stringify(recent)); return; }
        catch (e) { // penyimpanan penuh → buang separuh data paling lama
          const ks = Object.keys(store).sort((a, b) => store[a].t - store[b].t);
          ks.slice(0, Math.ceil(ks.length / 2)).forEach(k => delete store[k]);
        }
      }
    }, 150);
  };
  const who = () => localStorage.getItem('nisms_uid') || (localStorage.getItem('nisms_token') || '').slice(-12);
  const keyOf = (action, data) => who() + '|' + action + '|' + JSON.stringify(data || {});

  function configured() { return C.GAS_URL && C.GAS_URL.indexOf('GANTI_DENGAN') < 0; }
  function clearCache() { gen++; store = {}; recent = {}; try { localStorage.removeItem(SKEY); localStorage.removeItem(RKEY); } catch (e) {} }

  // Setelah menyimpan, hanya data modul yang sama yang dibuang; menu lain tetap tampil instan
  const words = a => a.replace(/([A-Z])/g, ' $1').toLowerCase().split(' ').filter(Boolean);
  const VERB = /^(save|delete|upload|submit|approve|return|revise|deactivate|report|review|read|register|reset|propose|update|init|reopen|sahkan|batal|sah|ai|draft|word|pdf|bulk|verif|nilai|muhasabah|rtl|request|verify|decide)$/;
  const ALIAS = { profil: ['pegawai'], ttd: ['pegawai'], dev: ['device'], murid: ['rombel', 'murid'], rombel: ['rombel', 'murid'], aset: ['dok'], settings: ['settings', 'auth'], unit: ['unit', 'auth'] };
  function invalidate(action) {
    gen++;
    let mods = words(action).filter(w => !VERB.test(w));
    mods = mods.flatMap(m => ALIAS[m] || [m]);
    Object.keys(store).forEach(k => {
      const act = k.split('|')[1] || '';
      const ws = words(act);
      if (act === 'dashboard' || act === 'notifList' || ws.some(w => mods.includes(w))) delete store[k];
    });
    save();
  }

  async function raw(action, data, opt) {
    if (!configured()) throw new Error('Alamat server (GAS_URL) belum diisi di js/config.js');
    if (!opt.quiet) busy(true);
    try {
      const res = await fetch(C.GAS_URL, {
        method: 'POST',
        // text/plain agar tidak memicu CORS preflight (diblokir GAS)
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action, data, token: localStorage.getItem('nisms_token') || '' }),
        redirect: 'follow'
      });
      const j = await res.json();
      if (!j.success) {
        if (j.code === 'AUTH' && !opt.noAuthRedirect) {
          localStorage.removeItem('nisms_token'); clearCache();
          window.dispatchEvent(new CustomEvent('nisms:logout', { detail: j.message }));
        }
        const e = new Error(j.message || 'Terjadi kesalahan.'); e.code = j.code; throw e;
      }
      return j;
    } catch (err) {
      if (err instanceof TypeError) throw new Error('Tidak dapat terhubung ke server. Periksa koneksi internet Anda.');
      throw err;
    } finally { if (!opt.quiet) busy(false); }
  }

  /**
   * Panggil aksi backend.
   * - Aksi baca: bila ada di cache → langsung dikembalikan, lalu diperbarui di latar belakang.
   *   Jika data terbaru berbeda, halaman dimuat ulang otomatis (event nisms:fresh).
   * - Aksi tulis: cache dikosongkan agar data selalu mutakhir.
   */
  async function call(action, data = {}, opt = {}) {
    const cacheable = READ.test(action) && !opt.fresh;
    if (!cacheable) {
      const r = await raw(action, data, opt);
      if (!READ.test(action)) invalidate(action);
      else { const k = keyOf(action, data); store[k] = { t: Date.now(), d: r }; save(); }
      return r;
    }
    const k = keyOf(action, data), hit = store[k];
    recent[k] = { a: action, d: data, t: Date.now() };
    if (hit && Date.now() - hit.t < MAX_AGE) {
      const route = location.hash, g = gen;
      raw(action, data, Object.assign({}, opt, { quiet: true })).then(r => {
        if (g !== gen) return; // data sudah diubah sementara itu — abaikan hasil lama
        const changed = JSON.stringify(r) !== JSON.stringify(hit.d);
        store[k] = { t: Date.now(), d: r }; save();
        if (changed && location.hash === route) window.dispatchEvent(new CustomEvent('nisms:fresh', { detail: action }));
      }).catch(() => {});
      return JSON.parse(JSON.stringify(hit.d));
    }
    const g = gen;
    const r = await raw(action, data, opt);
    if (g === gen) { store[k] = { t: Date.now(), d: r }; save(); }
    return r;
  }

  /** Ambil data di latar belakang agar halaman berikutnya terbuka instan */
  function prefetch(list, force) {
    list.forEach(([a, d], i) => setTimeout(() => {
      const k = keyOf(a, d);
      if (!force && store[k] && Date.now() - store[k].t < 10 * 60 * 1000) return;
      const g = gen;
      raw(a, d, { quiet: true }).then(r => { if (g === gen) { store[k] = { t: Date.now(), d: r }; save(); } }).catch(() => {});
    }, 300 + i * 400));
  }

  /** Perbarui diam-diam semua data yang pernah dibuka (dipanggil saat aplikasi dibuka) */
  function warm() {
    const me = who() + '|';
    const ks = Object.keys(recent).filter(k => k.indexOf(me) === 0).sort((a, b) => recent[b].t - recent[a].t);
    ks.slice(40).forEach(k => delete recent[k]);
    const list = ks.slice(0, 40).filter(k => !store[k] || Date.now() - store[k].t > 60000).map(k => [recent[k].a, recent[k].d]);
    prefetch(list, true);
  }

  return { call, configured, prefetch, clearCache, warm };
})();
