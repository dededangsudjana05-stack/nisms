/* ==========================================================
   API — komunikasi ke Google Apps Script (fetch JSON)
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

  function configured() { return C.GAS_URL && C.GAS_URL.indexOf('GANTI_DENGAN') < 0; }

  /**
   * Panggil aksi backend.
   * POST wajib Content-Type text/plain agar tidak memicu CORS preflight.
   */
  async function call(action, data = {}, opt = {}) {
    if (!configured()) throw new Error('Alamat server (GAS_URL) belum diisi di js/config.js');
    busy(true);
    try {
      const res = await fetch(C.GAS_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action, data, token: localStorage.getItem('nisms_token') || '' }),
        redirect: 'follow'
      });
      const j = await res.json();
      if (!j.success) {
        if (j.code === 'AUTH' && !opt.noAuthRedirect) {
          localStorage.removeItem('nisms_token');
          window.dispatchEvent(new CustomEvent('nisms:logout', { detail: j.message }));
        }
        const e = new Error(j.message || 'Terjadi kesalahan.'); e.code = j.code; throw e;
      }
      return j;
    } catch (err) {
      if (err instanceof TypeError) throw new Error('Tidak dapat terhubung ke server. Periksa koneksi internet Anda.');
      throw err;
    } finally { busy(false); }
  }

  return { call, configured };
})();
