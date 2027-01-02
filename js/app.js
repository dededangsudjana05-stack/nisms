/* ==========================================================
   APP — state, router, kerangka tampilan, halaman depan & login
   ========================================================== */
const CFG = window.NISMS_CONFIG;
const S = { token: localStorage.getItem('nisms_token') || '', user: null, units: [], unit: localStorage.getItem('nisms_unit') || '', periode: {}, unread: 0, shell: false };
const Pages = window.Pages = window.Pages || {};

const ROLE_NAMA = {
  KY: 'Ketua Yayasan', SDM: 'SDM Yayasan', PY: 'Pengawas Yayasan', KS: 'Kepala Sekolah', KOR_KURNAS: 'Koord. Kurikulum Nasional',
  KOR_QURAN: "Koord. Qur'an", KOR_ADAB: 'Koord. Adab', KEU: 'Admin Keuangan', WK: 'Wali Kelas', GR: 'Guru', STF: 'Staf'
};
const R_YAY = ['KY', 'SDM', 'PY'], R_KOR = ['KOR_KURNAS', 'KOR_QURAN', 'KOR_ADAB'];
function hasRole(...r) { r = r.flat(); return !!(S.user && S.user.roles.some(x => r.includes(x))); }
function isYayasan() { return hasRole(R_YAY); }
function roleLabel(u = S.user) { return u ? (u.roles || []).map(r => ROLE_NAMA[r] || r).slice(0, 2).join(' · ') : ''; }
function unitParam() { return S.unit || (S.user && S.user.unit_id) || 'ALL'; }
function unitName(id) { const u = S.units.find(x => x.id === id); return u ? u.nama : (id === 'ALL' ? 'Semua Unit' : '-'); }
function go(path) { location.hash = '#' + path; }

/* ---------- Tema gelap/terang ---------- */
function applyTheme() {
  const t = localStorage.getItem('nisms_theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  document.documentElement.classList.toggle('dark', t === 'dark');
}
function toggleTheme() {
  const dark = !document.documentElement.classList.contains('dark');
  localStorage.setItem('nisms_theme', dark ? 'dark' : 'light'); applyTheme();
  const b = $('#theme-ic'); if (b) b.textContent = dark ? 'light_mode' : 'dark_mode';
  route();
}

/* ---------- Navigasi per peran ---------- */
const NAV = [
  { g: 'Utama', items: [
    { r: '/beranda', i: 'space_dashboard', t: 'Beranda' },
    { r: '/absen', i: 'face', t: 'Absen Wajah', hideFor: () => S.user.units[0] === '*' && !hasRole('KS', 'GR', 'WK', 'STF', 'KEU') },
    { r: '/tugas-sop', i: 'task_alt', t: 'Tugas SOP Saya', hideFor: () => S.user.units[0] === '*' && !hasRole('GR', 'WK', 'STF', 'KS') },
    { r: '/notifikasi', i: 'notifications', t: 'Notifikasi', cnt: () => S.unread }
  ] },
  { g: 'Mutu & SOP', items: [
    { r: '/sop', i: 'menu_book', t: 'Daftar SOP' },
    { r: '/sop-monitor', i: 'monitoring', t: 'Monitoring SOP', roles: ['KY', 'SDM', 'PY', 'KS', ...R_KOR] },
    { r: '/sop-evaluasi', i: 'rule', t: 'Evaluasi & Tindak Lanjut' },
    { r: '/laporan-tugas', i: 'fact_check', t: 'Laporan Tugas Harian', roles: ['KS', 'KY', 'SDM', 'PY', ...R_KOR] },
    { r: '/rkt', i: 'event_note', t: 'Rencana Kerja (RKT)', roles: ['KS', 'KY', 'SDM', 'PY', 'GR', 'WK', 'KEU', ...R_KOR] },
    { r: '/rapat', i: 'groups_3', t: 'Rapat & Notulen' },
    { r: '/akreditasi', i: 'verified', t: 'Persiapan Akreditasi', roles: ['KS', 'KY', 'SDM', 'PY', ...R_KOR] }
  ] },
  { g: 'Pendidikan', items: [
    { r: '/rombel', i: 'groups', t: 'Rombel Kelas', roles: ['WK', 'GR', 'KS', 'SDM', 'KY', 'PY', ...R_KOR] },
    { r: '/dokumen', i: 'folder_open', t: 'Dokumen Pembelajaran', roles: ['GR', 'WK', 'KS', 'KY', 'SDM', 'PY', ...R_KOR] },
    { r: '/supervisi', i: 'visibility', t: 'Supervisi', roles: ['GR', 'WK', 'KS', 'KY', 'SDM', 'PY', ...R_KOR] },
    { r: '/ksp', i: 'auto_stories', t: 'Kurikulum (KSP)', roles: ['GR', 'WK', 'KS', 'KY', 'SDM', 'PY', ...R_KOR] }
  ] },
  { g: 'Kepegawaian', items: [
    { r: '/pegawai', i: 'badge', t: 'Data Pegawai', roles: ['KS', 'SDM', 'KY', 'PY'] },
    { r: '/absensi', i: 'event_available', t: 'Rekap Absensi' },
    { r: '/izin', i: 'event_busy', t: 'Izin & Cuti' },
    { r: '/rapor', i: 'grading', t: 'Rapor Kinerja' },
    { r: '/sk', i: 'workspace_premium', t: 'Surat Keputusan' }
  ] },
  { g: 'Akun & Sistem', items: [
    { r: '/profil', i: 'account_circle', t: 'Profil Saya' },
    { r: '/perangkat', i: 'phonelink_lock', t: 'HP & Wajah Absen' },
    { r: '/pengaturan', i: 'settings', t: 'Pengaturan', roles: ['SDM'] },
    { r: '/log', i: 'history', t: 'Riwayat Aktivitas', roles: ['KY', 'SDM', 'KS'] }
  ] }
];
function navItems() {
  return NAV.map(g => ({ g: g.g, items: g.items.filter(it => (!it.roles || hasRole(it.roles)) && !(it.hideFor && it.hideFor())) })).filter(g => g.items.length);
}

/* ---------- Router ---------- */
const ROUTES = [
  ['', () => S.user ? go('/beranda') : (localStorage.getItem('nisms_device') ? go('/absen') : Pages.landing()), { pub: true }],
  ['login', () => Pages.login(), { pub: true }],
  ['daftar', () => Pages.daftar(), { pub: true }],
  ['absen', () => Pages.absen(), { pub: true }],
  ['beranda', () => Pages.dashboard()],
  ['notifikasi', () => Pages.notifikasi()],
  ['profil', () => Pages.profil(S.user.id)],
  ['pegawai', () => Pages.pegawaiList()],
  ['pegawai/:id', p => Pages.profil(p.id)],
  ['rombel', () => Pages.rombel()],
  ['rombel/:id', p => Pages.rombelDetail(p.id)],
  ['sop', () => Pages.sopList()],
  ['sop/baru', () => Pages.sopEdit(null)],
  ['sop/:id', p => Pages.sopDetail(p.id)],
  ['sop/:id/ubah', p => Pages.sopEdit(p.id)],
  ['tugas-sop', () => Pages.sopTasks()],
  ['sop-monitor', () => Pages.sopMonitor()],
  ['sop-evaluasi', () => Pages.sopEval()],
  ['dokumen', () => Pages.dokumen()],
  ['supervisi', () => Pages.supervisi()],
  ['supervisi/:id', p => Pages.supervisiDetail(p.id)],
  ['absensi', () => Pages.absensi()],
  ['izin', () => Pages.izin()],
  ['perangkat', () => Pages.perangkat()],
  ['rapor', () => Pages.rapor()],
  ['rapor/:id', p => Pages.raporDetail(p.id)],
  ['sk', () => Pages.sk()],
  ['sk/baru', () => Pages.skBaru()],
  ['sk/:id', p => Pages.skDetail(p.id)],
  ['ksp', () => Pages.ksp()],
  ['ksp/:doc/:kode', p => Pages.kspBagian(p.doc, p.kode)],
  ['akreditasi', () => Pages.akreditasi()],
  ['rkt', () => Pages.rkt()],
  ['laporan-tugas', () => Pages.laporanTugas()],
  ['rapat', () => Pages.rapatList()],
  ['rapat/:id', p => Pages.rapat(p.id)],
  ['pengaturan', () => Pages.pengaturan()],
  ['cetak/:jenis/:id', p => Pages.cetak(p.jenis, p.id), { bare: true }],
  ['log', () => Pages.log()]
];

function matchRoute(path) {
  const segs = path.split('/').filter(Boolean);
  for (const [pat, fn, meta] of ROUTES) {
    const ps = pat.split('/').filter(Boolean);
    if (ps.length !== segs.length) continue;
    const params = {}; let ok = true;
    ps.forEach((p, i) => { if (p.startsWith(':')) params[p.slice(1)] = decodeURIComponent(segs[i]); else if (p !== segs[i]) ok = false; });
    if (ok) return { fn, params, meta: meta || {} };
  }
  return null;
}

async function route(opt = {}) {
  const path = (location.hash || '#/').replace(/^#/, '').split('?')[0];
  const m = matchRoute(path);
  const y = window.scrollY;
  if (!opt.silent) window.scrollTo(0, 0);
  closeDrawer();
  if (!m) return notFound();
  if (!m.meta.pub && !S.user) { sessionStorage.setItem('nisms_after', path); return go('/login'); }
  if (!m.meta.pub && !m.meta.bare) { ensureShell(); markActive(path); if (!opt.silent) $('#view').innerHTML = skeleton(3); }
  else S.shell = false;
  S.viewDirty = false;
  try { await m.fn(m.params); if (opt.silent) window.scrollTo(0, y); }
  catch (e) { console.error(e); const v = $('#view') || $('#app'); v.innerHTML = `<div class="card card-pad">${emptyState('error', 'Halaman gagal dimuat', esc(e.message), `<button class="btn btn-gold" onclick="route()">${ic('refresh')} Coba lagi</button>`)}</div>`; }
}
function notFound() { ensureShell(); $('#view').innerHTML = `<div class="card card-pad">${emptyState('explore_off', 'Halaman tidak ditemukan', '', `<a class="btn btn-gold" href="#/beranda">Kembali ke Beranda</a>`)}</div>`; }

/* ---------- Kerangka aplikasi ---------- */
function ensureShell() {
  if (S.shell && $('#view')) return;
  S.shell = true;
  const u = S.user;
  const multi = S.units.length > 1;
  $('#app').innerHTML = `
  <div class="utility app-utility"><div class="wrap">
    <div class="items">
      ${multi ? `<span class="it">${ic('apartment')}<select id="unit-sel" aria-label="Pilih unit">${isYayasan() ? `<option value="ALL">Semua Unit</option>` : ''}${opt(S.units, S.unit)}</select></span>` : `<span class="it">${ic('apartment')} ${esc(unitName(u.unit_id))}</span>`}
      <span class="it">${ic('calendar_month')} TA ${esc(S.periode.tahun_ajaran || '')} · ${esc(S.periode.semester || '')}</span>
      <span class="it hide-m">${ic('schedule')} <span id="util-clock"></span></span>
    </div>
    <div class="items"><button id="theme-btn" title="Mode gelap/terang">${ic(document.documentElement.classList.contains('dark') ? 'light_mode' : 'dark_mode').replace('class="ms ', 'id="theme-ic" class="ms ')}<span class="hide-m">Tampilan</span></button></div>
  </div></div>
  <header class="site-header app-header"><div class="wrap">
    <div class="row" style="gap:6px">
      <button class="btn btn-ghost btn-icon" id="menu-btn" aria-label="Menu" style="display:none">${ic('menu')}</button>
      <a class="brand" href="#/beranda"><img src="assets/logo-mark.png" alt="Logo Yayasan Nufais Ishlahul Fikri"><span><span class="t1">NISMS</span><span class="t2">Yayasan Nufais Ishlahul Fikri</span><span class="t3">${esc(CFG.TAGLINE)}</span></span></a>
    </div>
    <div class="actions">
      ${!(u.units[0] === '*' && !hasRole('KS', 'GR', 'WK', 'STF', 'KEU')) ? `<a class="btn btn-gold hide-m" href="#/absen">${ic('face')} Absen</a>` : ''}
      <a class="btn btn-ghost btn-icon bell" href="#/notifikasi" aria-label="Notifikasi">${ic('notifications')}<span class="dot" id="bell-dot" style="${S.unread ? '' : 'display:none'}">${S.unread}</span></a>
      <div style="position:relative">
        <button class="user-chip" id="user-btn">${avatar(u)}<span class="nm">${esc(u.nama)}<span class="rl">${esc(roleLabel())}</span></span>${ic('expand_more')}</button>
      </div>
    </div>
  </div></header>
  <div class="layout">
    <aside class="sidebar" id="sidebar">${renderNav()}</aside>
    <main class="content" id="view"></main>
  </div>
  <nav class="bottom-nav" id="bnav">
    <a href="#/beranda" data-r="/beranda">${ic('space_dashboard')}Beranda</a>
    <a href="#/tugas-sop" data-r="/tugas-sop">${ic('task_alt')}Tugas SOP</a>
    <a href="#/absen" data-r="/absen">${ic('face')}Absen</a>
    <a href="#/notifikasi" data-r="/notifikasi">${ic('notifications')}Notifikasi<span class="dot" id="bn-dot" style="${S.unread ? '' : 'display:none'}">${S.unread}</span></a>
    <a href="#" id="bn-menu">${ic('apps')}Lainnya</a>
  </nav>`;
  if (matchMedia('(max-width:900px)').matches) $('#menu-btn').style.display = '';
  $('#view').addEventListener('input', () => { S.viewDirty = true; });
  $('#view').addEventListener('change', () => { S.viewDirty = true; });
  $('#theme-btn').onclick = toggleTheme;
  $('#menu-btn').onclick = openDrawer;
  $('#bn-menu').onclick = e => { e.preventDefault(); window.NX ? NX.menuSheet() : openDrawer(); };
  $('#user-btn').onclick = e => { e.stopPropagation(); userMenu(); };
  const us = $('#unit-sel'); if (us) us.onchange = () => { S.unit = us.value; localStorage.setItem('nisms_unit', S.unit); route(); prefetchCommon(); };
  tickClock();
}
function renderNav() {
  return navItems().map(g => `<div class="nav-group"><div class="lbl">${g.g}</div>${g.items.map(it => {
    const c = it.cnt ? it.cnt() : 0;
    return `<a class="nav-link" href="#${it.r}" data-r="${it.r}">${ic(it.i)}<span>${it.t}</span>${c ? `<span class="cnt">${c}</span>` : ''}</a>`;
  }).join('')}</div>`).join('') + `<div class="side-foot"><div class="script">Amanah &amp; Tarbiyah</div><p>Supervisi sebagai amanah, bukan sekadar penilaian.</p></div>`;
}
function markActive(path) {
  const base = '/' + path.split('/').filter(Boolean)[0];
  $$('.nav-link, .bottom-nav a').forEach(a => a.classList.toggle('active', a.dataset.r === base || (base === '/pegawai' && a.dataset.r === '/pegawai')));
}
function openDrawer() {
  const sb = $('#sidebar'); sb.classList.add('open');
  const bg = document.createElement('div'); bg.className = 'drawer-bg'; bg.id = 'drawer-bg'; bg.onclick = closeDrawer; document.body.appendChild(bg);
}
function closeDrawer() { const sb = $('#sidebar'); if (sb) sb.classList.remove('open'); const bg = $('#drawer-bg'); if (bg) bg.remove(); }
function userMenu() {
  const host = $('#user-btn').parentElement;
  const old = $('.menu', host); if (old) return old.remove();
  const m = document.createElement('div'); m.className = 'menu';
  m.innerHTML = `<div style="padding:8px 12px"><b>${esc(S.user.nama)}</b><div class="small muted">${esc(S.user.email)}</div><div class="small muted">${esc(roleLabel())}</div></div><hr>
    <a href="#/profil">${ic('account_circle')} Profil Saya</a><a href="#/perangkat">${ic('phonelink_lock')} HP & Wajah Absen</a>
    <button id="mn-theme">${ic('dark_mode')} Mode gelap / terang</button><hr><button id="mn-out" style="color:var(--error)">${ic('logout')} Keluar</button>`;
  host.appendChild(m);
  $('#mn-out', m).onclick = logout; $('#mn-theme', m).onclick = toggleTheme;
  setTimeout(() => document.addEventListener('click', function f() { m.remove(); document.removeEventListener('click', f); }), 0);
}
function setUnread(n) {
  S.unread = n;
  ['#bell-dot', '#bn-dot'].forEach(s => { const d = $(s); if (d) { d.textContent = n; d.style.display = n ? '' : 'none'; } });
  const sb = $('#sidebar'); if (sb) { sb.innerHTML = renderNav(); markActive((location.hash || '').replace('#', '')); }
}
let _clk;
function tickClock() {
  clearInterval(_clk);
  const f = () => { const c = $('#util-clock'); if (c) c.textContent = tglPanjang() + ' · ' + new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }); };
  f(); _clk = setInterval(f, 30000);
}

/* ---------- Sesi ---------- */
function applyMe(r) {
  S.user = r.user; S.units = r.units; S.periode = r.periode; S.unread = r.unread; S.deviceRegistered = r.device_registered;
  if (!S.unit || (S.unit !== 'ALL' && !S.units.find(u => u.id === S.unit))) S.unit = (isYayasan() && S.units.length > 1) ? 'ALL' : S.user.unit_id;
  if (S.unit === 'ALL' && !isYayasan()) S.unit = S.user.unit_id;
}
/** Data akun: tampil langsung dari perangkat, lalu diperbarui di latar belakang */
async function loadMe(opt = {}) {
  let cached = null;
  try { cached = JSON.parse(localStorage.getItem('nisms_me') || 'null'); } catch (e) { }
  const fetchMe = async () => {
    const r = await API.call('authMe', {}, { noAuthRedirect: true, fresh: true, quiet: !!cached });
    localStorage.setItem('nisms_me', JSON.stringify(r)); localStorage.setItem('nisms_uid', r.user.id);
    return r;
  };
  if (cached && cached.user && !opt.fresh) {
    applyMe(cached);
    fetchMe().then(r => {
      const changed = JSON.stringify(r) !== JSON.stringify(cached);
      applyMe(r);
      if (changed) { S.shell = false; route({ silent: true }); }
    }).catch(e => { if (e.code === 'AUTH') window.dispatchEvent(new CustomEvent('nisms:logout', { detail: e.message })); });
    return;
  }
  applyMe(await fetchMe());
}
function saveSession(r) {
  S.token = r.token; localStorage.setItem('nisms_token', r.token);
}
function logout() {
  API.clearCache();
  localStorage.removeItem('nisms_token'); localStorage.removeItem('nisms_unit'); localStorage.removeItem('nisms_me'); localStorage.removeItem('nisms_uid');
  Object.assign(S, { token: '', user: null, units: [], unit: '', shell: false });
  go('/'); route();
}
/* Data terbaru tiba dari latar belakang → perbarui halaman bila aman (tidak sedang mengisi form) */
let _freshT;
window.addEventListener('nisms:fresh', () => {
  clearTimeout(_freshT);
  _freshT = setTimeout(() => {
    const path = location.hash || '';
    const ae = document.activeElement;
    if (S.viewDirty || $('.modal-bg') || /\/(baru|ubah)$|#\/(absen|perangkat|login|cetak)/.test(path) || (ae && /INPUT|TEXTAREA|SELECT/.test(ae.tagName))) return;
    if (!$('#view')) return;
    route({ silent: true });
  }, 200);
});
function prefetchCommon() {
  if (!S.user) return;
  const u = unitParam();
  const L = [['dashboard', { unit_id: u }], ['notifList', {}], ['sopTasks', { tanggal: todayISO() }], ['sopList', { unit_id: u }], ['supJadwalList', { unit_id: u }],
    ['skList', { unit_id: u, pegawai_id: hasRole('KY', 'SDM', 'PY', 'KS') ? '' : S.user.id }], ['raporList', { unit_id: u }], ['sopEvalList', { unit_id: u }]];
  if (hasRole('KS', 'SDM', 'KY', 'PY')) L.push(['pegawaiList', { unit_id: u, semua: true }]);
  if (hasRole('WK', 'GR', 'KS', 'SDM', 'KY', 'PY', ...R_KOR)) L.push(['rombelList', { unit_id: u }], ['pegawaiList', { unit_id: u }]);
  const ku = u !== 'ALL' ? u : (S.units.length === 1 ? S.units[0].id : null);
  if (ku && hasRole('GR', 'WK', 'KS', 'KY', 'SDM', 'PY', ...R_KOR)) L.push(['kspGet', { unit_id: ku, tahun_ajaran: S.periode.tahun_ajaran }]);
  API.prefetch(L);
}
window.addEventListener('nisms:logout', e => { localStorage.removeItem('nisms_me'); if (S.user) { toast(e.detail || 'Sesi berakhir.', 'error'); S.user = null; S.shell = false; go('/login'); } });

/* ==========================================================
   HALAMAN DEPAN (mengikuti desain referensi)
   ========================================================== */
function publicHeader(active) {
  return `<div class="utility"><div class="wrap"><div class="items">
      <span class="it">${ic('location_on')}${esc(CFG.ALAMAT)}</span><span class="it">${ic('call')}${esc(CFG.TELEPON)}</span><span class="it">${ic('mail')}${esc(CFG.EMAIL)}</span></div>
      <div class="items"><a href="${esc(CFG.INSTAGRAM)}" target="_blank" rel="noopener" style="color:#fff" aria-label="Instagram">${ic('photo_camera')}</a><a href="${esc(CFG.TIKTOK)}" target="_blank" rel="noopener" style="color:#fff" aria-label="TikTok">${ic('play_circle')}</a>
      <button onclick="toggleTheme()" aria-label="Mode gelap">${ic('dark_mode')}</button></div></div></div>
    <header class="site-header"><div class="wrap">
      <a class="brand" href="#/"><img src="assets/logo-mark.png" alt="Logo Yayasan Nufais Ishlahul Fikri"><span><span class="t1">Yayasan Nufais</span><span class="t2">Ishlahul Fikri</span><span class="t3">${esc(CFG.TAGLINE)}</span></span></a>
      <div class="row">${active !== 'absen' ? `<a class="btn btn-outline hide-m" href="#/absen">${ic('face')} Absen</a>` : ''}${active !== 'login' ? `<a class="btn btn-gold" href="#/login">${ic('login')} Masuk</a>` : ''}</div>
    </div></header>`;
}
function publicFooter() {
  return `<footer class="site-footer"><div class="wrap">
    <div class="row" style="align-items:flex-start;gap:12px"><div class="logo-box"><img src="assets/logo-mark.png" alt=""></div><div><b style="font:700 17px var(--f-display)">Yayasan Nufais</b><div style="opacity:.9">Ishlahul Fikri</div><div style="color:var(--gold);font-size:11px;margin-top:4px">${esc(CFG.TAGLINE)}</div></div></div>
    <div><h4>Tautan Cepat</h4><a href="#/login">Masuk Aplikasi</a><a href="#/absen">Absen Wajah</a><a href="#modul">Modul NISMS</a></div>
    <div><h4>Hubungi Kami</h4><span class="li">${ic('call')}${esc(CFG.TELEPON)}</span><span class="li">${ic('mail')}${esc(CFG.EMAIL)}</span><span class="li">${ic('location_on')}${esc(CFG.ALAMAT)}</span></div>
    <div><h4>Ikuti Kami</h4><a href="${esc(CFG.INSTAGRAM)}" target="_blank" rel="noopener">${ic('photo_camera')} Instagram</a><a href="${esc(CFG.TIKTOK)}" target="_blank" rel="noopener">${ic('play_circle')} TikTok</a></div>
    <div class="copy">© ${new Date().getFullYear()} ${esc(CFG.YAYASAN)} · NISMS — NUFAIS Integrated School Management System</div>
  </div></footer>`;
}

Pages.landing = function () {
  const pillars = [['menu_book', 'SOP Terstandar', 'Dibuat AI, disahkan Kepsek'], ['visibility', 'Supervisi Amanah', 'Berbasis Islamic Worldview'], ['face', 'Absensi Wajah', 'Tepat lokasi & waktu'], ['grading', 'Rapor Kinerja', 'Adil, terukur, terbuka'], ['workspace_premium', 'SK Digital', 'Usulan hingga pengesahan']];
  const mods = [['badge', 'Profil Pegawai', 'Setiap pegawai punya profil, riwayat SK, rapor & supervisi.'], ['groups', 'Rombel Kelas', 'Wali kelas menyusun daftar murid kelasnya sendiri.'], ['auto_awesome', 'SOP Builder + AI', 'Draf SOP otomatis, revisi berversi, arsip PDF.'], ['task_alt', 'Checklist & Bukti', 'Guru mencentang pelaksanaan SOP dan mengunggah bukti.'],
    ['folder_open', 'Dokumen Pembelajaran', 'Unggah prota, promes, modul ajar — pantau kelengkapannya.'], ['monitoring', 'Monitoring & Evaluasi', 'Persentase kepatuhan SOP dan tindak lanjut temuan.'], ['event_available', 'Rekap Kehadiran', 'Untuk keuangan, Kepsek, dan SDM Yayasan.'], ['notifications_active', 'Notifikasi Otomatis', 'Email & pemberitahuan di aplikasi.']];
  $('#app').innerHTML = publicHeader('') + `
  <section class="hero"><div class="wrap">
    <div><span class="eyebrow on-dark">Selamat Datang di NISMS</span>
      <h1>Sistem Manajemen Terpadu<span class="gold">Pendidikan Nufais</span></h1>
      <p class="lead">Satu pusat kendali untuk kebijakan & SOP, supervisi, absensi, rapor kinerja, dan surat keputusan di seluruh unit ${esc(CFG.YAYASAN)}.</p>
      <div class="ctas"><a class="btn btn-gold btn-lg" href="#/login">Masuk dengan Gmail ${ic('arrow_forward')}</a><a class="btn btn-on-navy btn-lg" href="#/absen">${ic('face')} Absen Sekarang</a></div></div>
    <div class="hero-visual" aria-hidden="true"><div class="rays"></div><div class="ring"></div><div class="disc"><img src="assets/logo-mark.png" alt=""></div>
      <div class="float f1"><span class="ic">${ic('verified', 'fill')}</span><span><b>Amanah</b>Supervisi bermakna</span></div>
      <div class="float f2"><span class="ic">${ic('location_on', 'fill')}</span><span><b>Tepat Lokasi</b>Absen di area sekolah</span></div></div>
  </div></section>
  <section class="pillars" aria-label="Keunggulan NISMS"><div class="wrap">${pillars.map(p => `<div class="pillar">${ic(p[0], 'fill')}<h4>${p[1]}</h4><p>${p[2]}</p></div>`).join('')}</div></section>
  <section class="section low"><div class="wrap about">
    <div class="img-card"><img src="assets/logo-mark.png" alt=""><span class="tag">Sekolah Dasar Quran Nufais</span></div>
    <div><span class="eyebrow">Tentang NISMS</span><h2 style="margin:10px 0">Standar yang jelas, pelaksanaan yang terukur</h2>
      <p class="muted">NISMS memastikan seluruh kegiatan pendidikan di lingkungan Yayasan memiliki standar, dokumentasi yang rapi, dan evaluasi berkelanjutan — dengan nilai Tauhid, Amanah, Adab sebelum Ilmu, dan Tarbiyah sebagai ruhnya.</p>
      <ul class="checklist"><li>${ic('check_circle', 'fill')}Kurikulum Nasional, Qur'an, dan Adab dalam satu sistem</li><li>${ic('check_circle', 'fill')}Dashboard berbeda untuk setiap jabatan</li><li>${ic('check_circle', 'fill')}Siap untuk Sekolah Dasar Quran Nufais, hingga SMP &amp; SMA</li></ul>
      <div class="row between mt"><a class="btn btn-navy" href="#/login">Mulai Sekarang ${ic('arrow_forward')}</a><span class="script" style="transform:rotate(-3deg)">Langkah Kecil, Mimpi Besar</span></div></div>
  </div></section>
  <section class="section mid" id="modul"><div class="wrap"><div class="section-title"><h2>Modul NISMS — Tahap 1</h2><p>Delapan fitur inti untuk tata kelola pendidikan dan kepegawaian.</p></div>
    <div class="modgrid">${mods.map(m => `<div class="modcard"><span class="ic">${ic(m[0])}</span><div><h4>${m[1]}</h4><p>${m[2]}</p></div></div>`).join('')}</div></div></section>
  <section class="cta-band"><div class="wrap"><div><h2>Supervisi sebagai Amanah, Bukan Sekadar Penilaian</h2><p>Masuk dengan akun Gmail yang terdaftar di sekolah.</p></div><a class="btn btn-gold btn-lg" href="#/login">Masuk Aplikasi ${ic('arrow_forward')}</a></div></section>
  ${publicFooter()}`;
};

/* ---------- Halaman Login (kode ke Gmail) ---------- */
Pages.login = async function () {
  if (S.user) return go('/beranda');
  $('#app').innerHTML = publicHeader('login') + `
  <div class="auth-wrap">
    <div class="auth-side"><span class="eyebrow on-dark">NISMS · ${esc(CFG.YAYASAN)}</span><h1>Assalamu'alaikum,<br><span>selamat datang kembali</span></h1>
      <p>Masuk menggunakan Gmail yang terdaftar. Kami akan mengirimkan kode 6 angka ke email Anda — tanpa perlu mengingat kata sandi.</p>
      <ul class="checklist" style="color:#fff"><li>${ic('check_circle', 'fill')}Aman: kode berlaku 10 menit</li><li>${ic('check_circle', 'fill')}Sesi tersimpan 7 hari di perangkat ini</li><li>${ic('check_circle', 'fill')}Absen wajah tidak perlu login</li></ul></div>
    <div class="auth-form"><div class="inner" id="login-box"></div></div>
  </div>` + publicFooter();
  if (!API.configured()) {
    $('#login-box').innerHTML = `<div class="card card-pad">${emptyState('settings_alert', 'Server belum dihubungkan', 'Isi <b>GAS_URL</b> di berkas <code>js/config.js</code> dengan URL Web App Apps Script, lalu unggah ulang.')}</div>`;
    return;
  }
  stepEmail();
  function stepEmail(prefill = '') {
    $('#login-box').innerHTML = `<span class="eyebrow">Masuk</span><h2 style="margin:8px 0 4px">Masuk ke NISMS</h2><p class="muted">Gunakan alamat Gmail yang didaftarkan SDM Yayasan.</p>
      <form id="f-email" class="form mt">${field('Alamat Gmail', `<input type="email" name="email" required placeholder="nama@gmail.com" value="${esc(prefill || localStorage.getItem('nisms_last_email') || '')}" autocomplete="email">`)}
      <button class="btn btn-gold btn-lg btn-block" type="submit">Kirim Kode Masuk ${ic('send')}</button></form>
      <div id="g-btn" class="mt" style="display:flex;justify-content:center"></div>
      <p class="small muted mt center">Ingin absen saja? <a href="#/absen">Buka halaman absen</a></p>
      <div class="card card-pad mt center" style="background:var(--surface-low)"><b>Pegawai baru?</b><div class="small muted" style="margin:2px 0 8px">Daftarkan diri Anda, lalu tunggu persetujuan Kepala Sekolah.</div><a class="btn btn-outline btn-sm" href="#/daftar">${ic('person_add')} Daftar sebagai Pegawai</a></div>`;
    $('#f-email').onsubmit = async e => {
      e.preventDefault(); const email = formObj(e.target).email.toLowerCase();
      const r = await run(e.submitter, () => API.call('authOtpRequest', { email }));
      if (r) { localStorage.setItem('nisms_last_email', email); stepOtp(email); }
    };
    if (CFG.GOOGLE_CLIENT_ID) loadScript('https://accounts.google.com/gsi/client').then(() => {
      google.accounts.id.initialize({ client_id: CFG.GOOGLE_CLIENT_ID, callback: async res => { const r = await run(null, () => API.call('authGoogle', { credential: res.credential })); if (r) done(r); } });
      $('#g-btn').innerHTML = '<div class="small muted center" style="width:100%">atau</div>';
      const d = document.createElement('div'); $('#g-btn').appendChild(d); $('#g-btn').style.flexDirection = 'column'; $('#g-btn').style.alignItems = 'center';
      google.accounts.id.renderButton(d, { theme: 'outline', size: 'large', shape: 'pill', text: 'signin_with', locale: 'id' });
    }).catch(() => {});
  }
  function stepOtp(email) {
    $('#login-box').innerHTML = `<span class="eyebrow">Verifikasi</span><h2 style="margin:8px 0 4px">Masukkan kode</h2><p class="muted">Kode 6 angka telah dikirim ke <b>${esc(email)}</b>. Periksa juga folder Spam.</p>
      <form id="f-otp" class="mt"><div class="otp">${Array.from({ length: 6 }, (_, i) => `<input inputmode="numeric" data-i="${i}" aria-label="Digit ${i + 1}" ${i === 0 ? 'autocomplete="one-time-code"' : ''}>`).join('')}</div>
      <button class="btn btn-gold btn-lg btn-block mt" type="submit">Masuk ${ic('login')}</button></form>
      <div class="row between mt small"><a href="#" id="ch-mail">${ic('arrow_back')} Ganti email</a><a href="#" id="resend">Kirim ulang kode</a></div>`;
    const ins = $$('.otp input');
    ins[0].focus();
    const fill = (txt, from) => { const d = String(txt).replace(/\D/g, '').slice(0, 6 - from).split(''); d.forEach((c, j) => ins[from + j].value = c); ins[Math.min(5, from + d.length)].focus(); if (ins.every(x => x.value)) $('#f-otp').requestSubmit(); };
    ins.forEach((el, i) => {
      el.addEventListener('paste', e => { e.preventDefault(); fill((e.clipboardData || window.clipboardData).getData('text'), 0); });
      el.addEventListener('input', () => {
        const v = el.value.replace(/\D/g, '');
        if (v.length > 1) { el.value = ''; return fill(v, v.length >= 6 ? 0 : i); }
        el.value = v; if (v && ins[i + 1]) ins[i + 1].focus();
        if (ins.every(x => x.value)) $('#f-otp').requestSubmit();
      });
      el.addEventListener('keydown', e => { if (e.key === 'Backspace' && !el.value && ins[i - 1]) ins[i - 1].focus(); });
    });
    $('#f-otp').onsubmit = async e => {
      e.preventDefault(); const kode = ins.map(x => x.value).join('');
      if (kode.length < 6) return toast('Lengkapi 6 angka kode.', 'error');
      const r = await run($('#f-otp button'), () => API.call('authOtpVerify', { email, kode }));
      if (r) done(r); else { ins.forEach(x => x.value = ''); ins[0].focus(); }
    };
    $('#ch-mail').onclick = e => { e.preventDefault(); stepEmail(email); };
    $('#resend').onclick = async e => { e.preventDefault(); await run(null, () => API.call('authOtpRequest', { email })); };
  }
  async function done(r) {
    saveSession(r);
    try { await loadMe({ fresh: true }); } catch (e) { return toast(e.message, 'error'); }
    toast('Assalamu\'alaikum, ' + S.user.nama + '!', 'success');
    prefetchCommon(); API.warm();
    const after = sessionStorage.getItem('nisms_after'); sessionStorage.removeItem('nisms_after');
    S.shell = false;
    go(after && after !== '/login' ? after : '/beranda');
  }
};

/* ---------- Pendaftaran mandiri pegawai baru ---------- */
Pages.daftar = async function () {
  if (S.user) return go('/beranda');
  $('#app').innerHTML = publicHeader('login') + `
  <div class="auth-wrap">
    <div class="auth-side"><span class="eyebrow on-dark">NISMS · ${esc(CFG.YAYASAN)}</span><h1>Ahlan wa sahlan,<br><span>pegawai baru</span></h1>
      <p>Isi data diri Anda dengan Gmail yang aktif. Setelah Kepala Sekolah menyetujui, Anda akan menerima email dan dapat langsung masuk.</p>
      <ul class="checklist" style="color:#fff"><li>${ic('check_circle', 'fill')}Gmail diverifikasi dengan kode</li><li>${ic('check_circle', 'fill')}Disetujui Kepala Sekolah</li><li>${ic('check_circle', 'fill')}Setelah aktif: lengkapi profil &amp; daftarkan wajah</li></ul></div>
    <div class="auth-form"><div class="inner" id="dft-box">${skeleton(2)}</div></div>
  </div>` + publicFooter();
  if (!API.configured()) { $('#dft-box').innerHTML = emptyState('settings_alert', 'Server belum dihubungkan'); return; }
  let units = [];
  try { units = (await API.call('publicInfo', {}, { fresh: true })).units || []; } catch (e) { $('#dft-box').innerHTML = emptyState('error', 'Gagal memuat', esc(e.message)); return; }
  const box = $('#dft-box');
  const step1 = (pre = '') => {
    box.innerHTML = `<span class="eyebrow">Daftar · Langkah 1 dari 2</span><h2 style="margin:8px 0 4px">Verifikasi Gmail</h2><p class="muted">Gmail ini nantinya dipakai untuk masuk ke NISMS.</p>
      <form id="d1" class="form mt">${field('Alamat Gmail', `<input type="email" name="email" required placeholder="nama@gmail.com" value="${esc(pre)}" autocomplete="email">`)}
      <button class="btn btn-gold btn-lg btn-block" type="submit">Kirim Kode Verifikasi ${ic('send')}</button></form>
      <p class="small muted mt center">Sudah punya akun? <a href="#/login">Masuk</a></p>`;
    $('#d1').onsubmit = async e => { e.preventDefault(); const email = formObj(e.target).email.trim().toLowerCase(); if (await run(e.submitter, () => API.call('daftarOtpRequest', { email }))) step2(email); };
  };
  const step2 = email => {
    box.innerHTML = `<span class="eyebrow">Daftar · Langkah 2 dari 2</span><h2 style="margin:8px 0 4px">Data diri</h2><p class="muted">Kode 6 angka telah dikirim ke <b>${esc(email)}</b>. Periksa juga folder Spam.</p>
      <form id="d2" class="form g2 mt">
        ${field('Kode verifikasi *', '<input type="text" name="kode" inputmode="numeric" maxlength="6" required placeholder="6 angka" autocomplete="one-time-code">', '', 'full')}
        ${field('Nama lengkap dengan gelar *', '<input type="text" name="nama" required placeholder="mis. Ahmad Fauzi, S.Pd.">', '', 'full')}
        ${field('No. HP / WhatsApp *', '<input type="tel" name="hp" required placeholder="08xxxxxxxxxx">')}
        ${field('Jenis kelamin', `<select name="jenis_kelamin">${opt([{ id: 'L', nama: 'Laki-laki' }, { id: 'P', nama: 'Perempuan' }], '', 'id', 'nama', '— pilih —')}</select>`)}
        ${units.length > 1 ? field('Unit sekolah *', `<select name="unit_id" required>${opt(units, '', 'id', 'nama', '— pilih —')}</select>`, '', 'full') : `<input type="hidden" name="unit_id" value="${esc((units[0] || {}).id || '')}">`}
        ${field('Posisi *', `<select name="ranah" required>${opt(['Guru', 'TU', 'Keuangan', 'Kebersihan', 'Keamanan'], '', '', '', '— pilih —')}</select>`)}
        ${field('Jabatan', '<input type="text" name="jabatan" placeholder="mis. Guru Kelas 2B / Staf TU">')}
        ${field('Mata pelajaran yang diampu', '<input type="text" name="mapel" placeholder="khusus guru">')}
        ${field('Pendidikan terakhir', '<input type="text" name="pendidikan" placeholder="mis. S1 Pendidikan Guru SD">')}
        <button class="btn btn-gold btn-lg btn-block full" type="submit">Kirim Pendaftaran ${ic('send')}</button>
      </form><div class="row between mt small"><a href="#" id="d-back">${ic('arrow_back')} Ganti email</a><a href="#" id="d-resend">Kirim ulang kode</a></div>`;
    $('#d-back').onclick = e => { e.preventDefault(); step1(email); };
    $('#d-resend').onclick = async e => { e.preventDefault(); await run(null, () => API.call('daftarOtpRequest', { email })); };
    $('#d2').onsubmit = async e => {
      e.preventDefault();
      const d = formObj(e.target); d.email = email;
      if (await run(e.submitter, () => API.call('daftarSubmit', d))) {
        box.innerHTML = `<div class="center">${emptyState('mark_email_read', 'Pendaftaran terkirim', 'Kepala Sekolah akan memeriksa data Anda. Setelah disetujui, Anda menerima email di <b>' + esc(email) + '</b> dan dapat langsung masuk.', `<a class="btn btn-gold" href="#/">${ic('home')} Kembali ke beranda</a>`)}</div>`;
      }
    };
  };
  step1();
};

/* ---------- Mulai ---------- */
async function boot() {
  applyTheme();
  window.addEventListener('hashchange', route);
  if (S.token && API.configured()) {
    try { await loadMe(); } catch (e) { if (e.code === 'AUTH') { localStorage.removeItem('nisms_token'); S.token = ''; } else toast(e.message, 'error'); }
  }
  route();
  setTimeout(() => { if (S.user) { API.warm(); prefetchCommon(); } }, 1200);
}
document.addEventListener('DOMContentLoaded', boot);
