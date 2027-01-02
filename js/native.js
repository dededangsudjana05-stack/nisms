/* ==========================================================
   NISMS NATIVE — lapisan tampilan bergaya aplikasi native (mobile-first)
   Library (dimuat otomatis dari CDN, aplikasi tetap jalan bila gagal dimuat):
   - GSAP + ScrollTrigger : animasi masuk, animasi saat scroll, micro-interaction
   - Motion (motion.dev)  : transisi halaman & pegas (spring) untuk gesture
   - Lenis                : smooth scrolling (hanya laptop/desktop; HP memakai scroll bawaan yang sudah halus)
   Fitur: bottom sheet (drag untuk menutup), bottom navigation pill, scroll-snap carousel,
   swipe to dismiss, pull to refresh, skeleton, FAB, sticky header blur.
   Semua animasi hanya memakai transform & opacity agar 60fps.
   ========================================================== */
(function () {
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = () => matchMedia('(max-width: 900px)').matches;
  const touchDev = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  const CDN = 'https://cdn.jsdelivr.net/npm/';
  const libs = {};
  const load = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.async = true; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  const vib = ms => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { } };
  const NX = window.NX = { libs };

  /* ---------- Muat library (tidak menghalangi tampilan) ---------- */
  if (!RM) {
    load(CDN + 'gsap@3.12.5/dist/gsap.min.js').then(() => load(CDN + 'gsap@3.12.5/dist/ScrollTrigger.min.js')).then(() => {
      libs.gsap = window.gsap; window.gsap.registerPlugin(window.ScrollTrigger); libs.ST = window.ScrollTrigger; reveal();
      if (libs.lenis) libs.lenis.on('scroll', libs.ST.update);
    }).catch(() => { });
    load(CDN + 'motion@11/dist/motion.js').then(() => { libs.motion = window.Motion; }).catch(() => { });
    if (!touchDev) load(CDN + 'lenis@1/dist/lenis.min.js').then(() => {
      const L = new window.Lenis({ lerp: 0.12, wheelMultiplier: 1, smoothWheel: true });
      libs.lenis = L;
      const raf = t => { L.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf);
      if (libs.ST) L.on('scroll', libs.ST.update);
    }).catch(() => { });
  }
  /** animate(el, keyframes, opt): Motion bila ada, jika tidak Web Animations API */
  function animate(el, kf, opt = {}) {
    if (RM || !el) return Promise.resolve();
    if (libs.motion && libs.motion.animate) { try { const a = libs.motion.animate(el, kf, opt); return a && a.finished ? a.finished : Promise.resolve(); } catch (e) { } }
    const frames = {}; Object.keys(kf).forEach(k => frames[k] = kf[k]);
    const toCss = o => { const r = {}; if (o.y !== undefined || o.x !== undefined || o.scale !== undefined) r.transform = `translate(${o.x || 0}px, ${o.y || 0}px) scale(${o.scale === undefined ? 1 : o.scale})`; if (o.opacity !== undefined) r.opacity = o.opacity; return r; };
    const keys = Object.keys(kf); const n = Math.max(...keys.map(k => [].concat(kf[k]).length));
    const list = Array.from({ length: n }, (_, i) => toCss(Object.fromEntries(keys.map(k => [k, [].concat(kf[k])[Math.min(i, [].concat(kf[k]).length - 1)]]))));
    try { return el.animate(list, { duration: (opt.duration || 0.3) * 1000, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'none' }).finished; } catch (e) { return Promise.resolve(); }
  }
  NX.animate = animate;

  /* ---------- Sticky header: blur + bayangan saat scroll; FAB mengecil saat turun ---------- */
  let lastY = 0, ticking = false;
  window.addEventListener('scroll', () => {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY;
      document.body.classList.toggle('is-scrolled', y > 6);
      const fab = document.getElementById('fab');
      if (fab) fab.classList.toggle('mini', y > lastY && y > 120);
      lastY = y; ticking = false;
    });
  }, { passive: true });

  /* ---------- Masuk halaman: transisi + stagger kartu ---------- */
  let enterPending = true;
  window.addEventListener('hashchange', () => {
    enterPending = true;
    if (libs.lenis) libs.lenis.scrollTo(0, { immediate: true });
  });
  function enterAnim(view) {
    if (RM || !enterPending) return;
    const kids = [...view.children].filter(c => !c.classList.contains('skeleton'));
    if (!kids.length) return;
    enterPending = false;
    animate(view, { opacity: [0, 1], y: [10, 0] }, { duration: 0.28, easing: [0.2, 0.8, 0.2, 1] });
    if (libs.gsap) {
      const cards = view.querySelectorAll(':scope > .card, :scope > .grid > *, :scope > .welcome, .modgrid > *');
      const vis = [...cards].filter(c => c.getBoundingClientRect().top < innerHeight).slice(0, 14);
      libs.gsap.from(vis, { y: 16, opacity: 0, duration: 0.42, stagger: 0.035, ease: 'power3.out', clearProps: 'transform,opacity' });
    }
  }
  /* Kartu di bawah layar muncul halus saat di-scroll (ScrollTrigger) */
  function reveal() {
    if (!libs.gsap || !libs.ST || RM) return;
    const view = document.getElementById('view'); if (!view) return;
    const items = [...view.querySelectorAll('.card, .modcard, .akr-butir')].filter(el => !el.dataset.nxr && el.getBoundingClientRect().top > innerHeight);
    if (!items.length) return;
    items.forEach(el => { el.dataset.nxr = '1'; libs.gsap.set(el, { opacity: 0, y: 24 }); });
    libs.ST.batch(items, { start: 'top 92%', once: true, onEnter: b => libs.gsap.to(b, { opacity: 1, y: 0, duration: 0.5, stagger: 0.06, ease: 'power3.out', clearProps: 'transform,opacity' }) });
    libs.ST.refresh();
  }

  /* ---------- Scroll snap carousel: baris kartu statistik di HP ---------- */
  function snapRows(view) {
    view.querySelectorAll('.grid.g4').forEach(g => {
      if (g.dataset.snap) return;
      const kids = [...g.children];
      if (kids.length < 2 || !kids.every(k => k.classList.contains('stat') || k.classList.contains('card'))) return;
      g.dataset.snap = '1'; g.classList.add('snap-row');
      const dots = document.createElement('div'); dots.className = 'snap-dots';
      dots.innerHTML = kids.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('');
      g.after(dots);
      let t = 0;
      g.addEventListener('scroll', () => {
        if (t) return; t = requestAnimationFrame(() => {
          t = 0; const c = g.scrollLeft + g.clientWidth / 2; let best = 0, bd = 1e9;
          kids.forEach((k, i) => { const d = Math.abs(k.offsetLeft + k.offsetWidth / 2 - c); if (d < bd) { bd = d; best = i; } });
          [...dots.children].forEach((d, i) => d.classList.toggle('on', i === best));
        });
      }, { passive: true });
    });
  }

  /* ---------- Swipe to dismiss: elemen [data-swipe] (mis. notifikasi) ---------- */
  function bindSwipe(el) {
    if (el.dataset.swb) return; el.dataset.swb = '1';
    const row = el.querySelector('.sw-front') || el;
    let x0 = 0, y0 = 0, dx = 0, lock = '', id = null, w = 1, moved = false;
    row.style.touchAction = 'pan-y'; row.setAttribute('draggable', 'false'); row.addEventListener('dragstart', e => e.preventDefault());
    row.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button !== 0) return; x0 = e.clientX; y0 = e.clientY; dx = 0; lock = ''; id = e.pointerId; w = el.offsetWidth; moved = false; row.style.transition = 'none'; });
    row.addEventListener('pointermove', e => {
      if (e.pointerId !== id) return;
      const mx = e.clientX - x0, my = e.clientY - y0;
      if (!lock) { if (Math.abs(mx) > 8 && Math.abs(mx) > Math.abs(my) * 1.2) { lock = 'x'; row.setPointerCapture(id); } else if (Math.abs(my) > 8) { lock = 'y'; } }
      if (lock !== 'x') return;
      moved = true; dx = mx;
      const kanan = el.dataset.swipeRight !== undefined, kiri = el.dataset.swipeLeft !== undefined;
      if ((dx > 0 && !kanan) || (dx < 0 && !kiri)) dx = dx * 0.25; // tarikan arah yang tidak dipakai terasa berat
      row.style.transform = `translateX(${dx}px)`;
      el.classList.toggle('sw-l', dx < 0); el.classList.toggle('sw-r', dx > 0);
      el.classList.toggle('sw-armed', Math.abs(dx) > w * 0.35);
    });
    const end = e => {
      if (e.pointerId !== id) return; id = null;
      if (lock !== 'x') return;
      const dir = dx < 0 ? 'left' : 'right';
      const ok = Math.abs(dx) > w * 0.35 && el.dataset['swipe' + (dir === 'left' ? 'Left' : 'Right')] !== undefined;
      row.style.transition = 'transform .28s cubic-bezier(.2,.8,.2,1)';
      if (ok) {
        vib(12);
        row.style.transform = `translateX(${dir === 'left' ? -w : w}px)`;
        setTimeout(() => {
          const h = el.offsetHeight; el.style.height = h + 'px'; el.style.overflow = 'hidden';
          requestAnimationFrame(() => { el.style.transition = 'height .22s ease, opacity .22s ease, margin .22s ease'; el.style.height = '0px'; el.style.opacity = '0'; el.style.margin = '0'; });
          setTimeout(() => { el.dispatchEvent(new CustomEvent('swipe', { detail: { dir }, bubbles: true })); el.remove(); }, 240);
        }, 200);
      } else { row.style.transform = 'translateX(0)'; el.classList.remove('sw-armed'); }
      if (moved) { const stop = ev => { ev.preventDefault(); ev.stopPropagation(); }; row.addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => row.removeEventListener('click', stop, { capture: true }), 400); }
    };
    row.addEventListener('pointerup', end); row.addEventListener('pointercancel', end);
  }

  /* ---------- Bottom sheet: modal di HP naik dari bawah & bisa diseret untuk ditutup ---------- */
  NX.modal = function (bg) {
    if (!mobile()) return;
    bg.classList.add('sheet');
    const m = bg.querySelector('.modal'); if (!m) return;
    const grab = document.createElement('div'); grab.className = 'sheet-grab'; grab.innerHTML = '<i></i>'; m.prepend(grab);
    const body = m.querySelector('.modal-body');
    if (body) body.setAttribute('data-lenis-prevent', '');
    let y0 = 0, dy = 0, t0 = 0, drag = false;
    const start = (y) => { y0 = y; dy = 0; t0 = performance.now(); drag = true; m.style.transition = 'none'; bg.style.transition = 'none'; };
    const move = (y) => { if (!drag) return; dy = Math.max(0, y - y0); m.style.transform = `translateY(${dy}px)`; bg.style.backgroundColor = `rgba(5,16,33,${0.55 * Math.max(0, 1 - dy / (m.offsetHeight || 400))})`; };
    const stop = () => {
      if (!drag) return; drag = false;
      const v = dy / Math.max(1, performance.now() - t0);
      if (dy > Math.min(140, m.offsetHeight * 0.3) || v > 0.65) { vib(8); bg.close(); return; }
      m.style.transition = 'transform .3s cubic-bezier(.2,.8,.2,1)'; bg.style.transition = 'background-color .3s'; m.style.transform = ''; bg.style.backgroundColor = '';
    };
    // Pegangan & kepala sheet: pointer events
    [grab, m.querySelector('.modal-head')].filter(Boolean).forEach(h => {
      h.style.touchAction = 'none';
      h.addEventListener('pointerdown', e => { if (e.target.closest('button, a, input, select, textarea')) return; h.setPointerCapture(e.pointerId); start(e.clientY); });
      h.addEventListener('pointermove', e => move(e.clientY));
      h.addEventListener('pointerup', stop); h.addEventListener('pointercancel', stop);
    });
    // Isi sheet: tarik ke bawah saat isi sudah di paling atas
    if (body) {
      let ty = 0, ok = false;
      body.addEventListener('touchstart', e => { ty = e.touches[0].clientY; ok = body.scrollTop <= 0; }, { passive: true });
      body.addEventListener('touchmove', e => {
        const y = e.touches[0].clientY;
        if (ok && !drag && y - ty > 6 && body.scrollTop <= 0) start(ty);
        if (drag) { e.preventDefault(); move(y); }
      }, { passive: false });
      body.addEventListener('touchend', stop);
    }
  };
  NX.closeModal = function (bg) {
    if (bg.dataset.closing) return; bg.dataset.closing = '1';
    const m = bg.querySelector('.modal');
    if (RM || !m) return bg.remove();
    const sheet = bg.classList.contains('sheet');
    m.style.transition = 'transform .26s cubic-bezier(.4,0,1,1), opacity .2s'; bg.style.transition = 'background-color .26s';
    m.style.transform = sheet ? 'translateY(100%)' : 'translateY(12px) scale(.98)'; if (!sheet) m.style.opacity = '0';
    bg.style.backgroundColor = 'rgba(5,16,33,0)';
    setTimeout(() => bg.remove(), 260);
  };

  /* Menu "Lainnya": semua menu dalam bottom sheet */
  NX.menuSheet = function () {
    const m = modal({ title: 'Semua Menu', body: `<nav class="sheet-nav">${renderNav()}</nav>` });
    const base = '/' + (location.hash || '').replace('#', '').split('/').filter(Boolean)[0];
    m.querySelectorAll('.nav-link').forEach(a => { a.classList.toggle('active', a.dataset.r === base); a.addEventListener('click', () => m.close()); });
  };

  /* ---------- FAB: tombol aksi utama sesuai halaman ---------- */
  function fabFor(base) {
    const can = (...r) => typeof hasRole === 'function' && hasRole(...r);
    const absenOk = S.user && !(S.user.units && S.user.units[0] === '*' && !can('KS', 'GR', 'WK', 'STF', 'KEU'));
    const M = {
      '/beranda': absenOk && { i: 'face', t: 'Absen', go: () => go('/absen') },
      '/sop': (typeof SOP_EDITOR !== 'undefined' ? can(...SOP_EDITOR) : can('KS')) && !location.hash.includes('/sop/') && { i: 'add', t: 'Buat SOP', go: () => go('/sop/baru') },
      '/izin': { i: 'add', t: 'Ajukan', go: () => { const b = document.getElementById('iz-add'); if (b) b.click(); } },
      '/rapat': can('KS', 'KY', 'SDM', 'KOR_KURNAS', 'KOR_QURAN', 'KOR_ADAB') && !location.hash.includes('/rapat/') && { i: 'add', t: 'Buat Rapat', go: () => { const b = document.getElementById('rp-add'); if (b) b.click(); } },
      '/dokumen': can('GR', 'WK') && { i: 'upload', t: 'Unggah', go: () => { const b = document.querySelector('[data-up], #up-tp'); if (b) { b.scrollIntoView({ block: 'center' }); b.click(); } else go('/dokumen'); } },
      '/notifikasi': S.unread > 0 && { i: 'done_all', t: 'Baca semua', go: () => { const b = document.getElementById('read-all'); if (b) b.click(); } },
      '/tugas-sop': { i: 'refresh', t: 'Muat ulang', go: () => NX.refresh() }
    };
    return M[base] || null;
  }
  function updateFab() {
    let fab = document.getElementById('fab');
    const base = '/' + (location.hash || '').replace('#', '').split('?')[0].split('/').filter(Boolean)[0];
    const cfg = S.user && document.getElementById('view') ? fabFor(base) : null;
    if (!cfg) { if (fab) fab.remove(); return; }
    if (!fab) { fab = document.createElement('button'); fab.id = 'fab'; fab.className = 'fab-btn'; document.body.appendChild(fab); if (libs.gsap) libs.gsap.from(fab, { scale: 0.4, opacity: 0, duration: 0.35, ease: 'back.out(2)' }); }
    if (fab.dataset.k !== base) { fab.dataset.k = base; fab.innerHTML = `<span class="ms">${cfg.i}</span><span class="lbl">${cfg.t}</span>`; fab.setAttribute('aria-label', cfg.t); }
    fab.onclick = () => { vib(8); if (libs.gsap) libs.gsap.fromTo(fab, { scale: 0.9 }, { scale: 1, duration: 0.3, ease: 'back.out(3)' }); cfg.go(); };
  }

  /* ---------- Pull to refresh ---------- */
  NX.refresh = async function () {
    if (S.viewDirty) { toast('Ada isian yang belum disimpan. Simpan dulu sebelum memuat ulang.', 'error'); return; }
    API.clearCache();
    await route({ silent: false });
  };
  (function ptr() {
    if (!touchDev) return;
    const ind = document.createElement('div'); ind.className = 'ptr'; ind.innerHTML = '<span class="ms">refresh</span>'; document.body.appendChild(ind);
    let y0 = 0, x0 = 0, dy = 0, on = false, busy = false;
    const blocked = t => !S.user || !document.getElementById('view') || document.querySelector('.modal-bg') || t.closest('.snap-row, .tbl-wrap, [data-swipe], input, textarea, select, .chips-select, canvas');
    document.addEventListener('touchstart', e => {
      if (busy || window.scrollY > 0 || blocked(e.target)) { on = false; return; }
      y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; dy = 0; on = true;
    }, { passive: true });
    document.addEventListener('touchmove', e => {
      if (!on) return;
      const my = e.touches[0].clientY - y0, mx = e.touches[0].clientX - x0;
      if (my <= 0 || Math.abs(mx) > my) { if (dy === 0) on = false; return; }
      if (window.scrollY > 0) { on = false; return; }
      e.preventDefault();
      dy = Math.min(120, my * 0.5);
      ind.style.transition = 'none';
      ind.style.transform = `translate(-50%, ${dy}px) rotate(${dy * 3}deg)`;
      ind.style.opacity = Math.min(1, dy / 50);
      ind.classList.toggle('armed', dy > 68);
    }, { passive: false });
    document.addEventListener('touchend', async () => {
      if (!on) return; on = false;
      ind.style.transition = 'transform .3s cubic-bezier(.2,.8,.2,1), opacity .3s';
      if (dy > 68) {
        busy = true; vib(10);
        ind.classList.add('spin'); ind.style.transform = 'translate(-50%, 64px)';
        try { await NX.refresh(); } finally {
          ind.classList.remove('spin', 'armed'); ind.style.transform = 'translate(-50%, 0)'; ind.style.opacity = '0'; busy = false;
        }
      } else { ind.style.transform = 'translate(-50%, 0)'; ind.style.opacity = '0'; ind.classList.remove('armed'); }
      dy = 0;
    });
  })();

  /* ---------- Bottom nav: pill aktif memantul halus ---------- */
  document.addEventListener('click', e => {
    const a = e.target.closest('.bottom-nav a');
    if (a && libs.gsap && !RM) libs.gsap.fromTo(a.querySelector('.ms'), { scale: 0.82 }, { scale: 1, duration: 0.4, ease: 'back.out(3)' });
  });

  /* ---------- Pengamat perubahan halaman ---------- */
  let raf = 0;
  function enhance() {
    raf = 0;
    const view = document.getElementById('view');
    updateFab();
    if (!view) return;
    enterAnim(view);
    if (mobile()) snapRows(view);
    view.querySelectorAll('[data-swipe]').forEach(bindSwipe);
    if (libs.ST) requestAnimationFrame(reveal);
  }
  const mo = new MutationObserver(recs => { if (recs.every(r => r.target.closest && r.target.closest('.utility, #fab, .ptr'))) return; if (!raf) raf = requestAnimationFrame(enhance); });
  const start = () => { const app = document.getElementById('app'); if (app) mo.observe(app, { childList: true, subtree: true }); enhance(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  window.addEventListener('hashchange', () => { if (!raf) raf = requestAnimationFrame(enhance); });
})();
