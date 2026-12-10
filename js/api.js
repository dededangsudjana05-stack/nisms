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
  const READ = /^(authMe|dashboard|notifList|unitList|settingsGet|logList|pegawaiList|pegawaiGet|rombelList|muridList|sopList|sopGet|sopTasks|sopMonitor|sopEvalList|jenisDokList|dokList|dokMatrix|supIndikator|supJadwalList|supGet|supRekap|supRiwayat|absenHarian|absenRekap|deviceList|jadwalList|raporIndikator|raporList|raporGet|skTemplates|skList|skGet|dokAset|kspGet|kspList)$/;
  const MAX_AGE = 30 * 60 * 1000; // 30 menit
  const SKEY = 'nisms_cache_v1';
  let store = {}, gen = 0;
  try { store = JSON.parse(sessionStorage.getItem(SKEY) || '{}'); } catch (e) { store = {}; }
  const save = () => { try { sessionStorage.setItem(SKEY, JSON.stringify(store)); } catch (e) { store = {}; try { sessionStorage.removeItem(SKEY); } catch (x) {} } };
  const keyOf = (action, data) => (localStorage.getItem('nisms_token') || '').slice(-12) + '|' + action + '|' + JSON.stringify(data || {});

  function configured() { return C.GAS_URL && C.GAS_URL.indexOf('GANTI_DENGAN') < 0; }
  function clearCache() { gen++; store = {}; try { sessionStorage.removeItem(SKEY); } catch (e) {} }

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
      if (!READ.test(action)) clearCache();
      return r;
    }
    const k = keyOf(action, data), hit = store[k];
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
  function prefetch(list) {
    list.forEach(([a, d], i) => setTimeout(() => {
      const k = keyOf(a, d);
      if (store[k] && Date.now() - store[k].t < MAX_AGE) return;
      const g = gen;
      raw(a, d, { quiet: true }).then(r => { if (g === gen) { store[k] = { t: Date.now(), d: r }; save(); } }).catch(() => {});
    }, 300 + i * 400));
  }

  return { call, configured, prefetch, clearCache };
})();
