/* ==========================================================
   UI — komponen & utilitas tampilan
   ========================================================== */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ic = (n, cls = '') => `<span class="ms ${cls}" aria-hidden="true">${n}</span>`;

const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const HARI = ['Ahad', 'Senin', 'Selasa', 'Rabu', 'Kamis', "Jum'at", 'Sabtu'];
function tgl(s, withTime) {
  if (!s) return '-';
  const p = String(s).substring(0, 10).split('-');
  if (p.length < 3) return s;
  let r = Number(p[2]) + ' ' + BULAN[Number(p[1]) - 1].substring(0, 3) + ' ' + p[0];
  if (withTime && String(s).length > 10) r += ', ' + String(s).substring(11, 16);
  return r;
}
function tglPanjang(d = new Date()) { return HARI[d.getDay()] + ', ' + d.getDate() + ' ' + BULAN[d.getMonth()] + ' ' + d.getFullYear(); }
function todayISO() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function pct(v) { return v === null || v === undefined || v === '' ? '—' : (Math.round(Number(v) * 10) / 10) + '%'; }
function nil(v) { return v === null || v === undefined || v === '' ? '—' : (Math.round(Number(v) * 10) / 10); }
function initials(n) { return String(n || '?').replace(/^(ust\.?|usth\.?|pak|bu)\s+/i, '').split(/\s+/).slice(0, 2).map(x => x[0]).join('').toUpperCase(); }
function avatar(p, cls = '') { return `<span class="avatar ${cls}">${p && p.foto_url ? `<img src="${esc(p.foto_url)}" alt="" referrerpolicy="no-referrer">` : esc(initials(p && p.nama))}</span>`; }

/* Warna status */
const STATUS_COLOR = {
  'Disahkan': 'green', 'Disetujui': 'green', 'Terlaksana': 'green', 'Tepat Waktu': 'green', 'Final': 'green', 'Selesai': 'green', 'Terverifikasi': 'green', 'Pulang': 'green',
  'Diajukan': 'blue', 'Berjalan': 'blue', 'Diperiksa': 'purple', 'Diusulkan': 'blue', 'Diunggah': 'blue', 'Terjadwal': 'blue', 'Dalam Proses': 'blue', 'Dinilai': 'blue', 'Muhasabah': 'purple',
  'Draf': 'gray', 'Belum': 'gray', 'Usang': 'gray',
  'Revisi': 'gold', 'Perlu Revisi': 'gold', 'Dikembalikan': 'gold', 'Terlambat': 'gold', 'Pulang Awal': 'gold', 'Terbuka': 'gold',
  'Izin': 'purple', 'Sakit': 'purple', 'Dinas Luar': 'blue', 'Cuti': 'purple', 'Dibatalkan': 'gray', 'Ditolak': 'red',
  'Tidak Berlaku': 'red', 'Dicabut': 'red', 'Tidak Hadir': 'red', 'Tidak Terlaksana': 'red'
};
function badge(s) { if (!s) return ''; const k = Object.keys(STATUS_COLOR).find(x => String(s).indexOf(x) === 0); return `<span class="badge b-${STATUS_COLOR[s] || (k ? STATUS_COLOR[k] : 'gray')}">${esc(s)}</span>`; }

/* Toast */
function toast(msg, type = 'info', ms = 3800) {
  const box = $('#toasts'); if (!box) return alert(msg);
  const t = document.createElement('div');
  t.className = 'toast ' + type;
  t.innerHTML = ic(type === 'error' ? 'error' : type === 'success' ? 'check_circle' : 'info') + `<div>${esc(msg)}</div>`;
  box.appendChild(t);
  setTimeout(() => { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; setTimeout(() => t.remove(), 300); }, ms);
}

/* Modal: kembalikan elemen modal; tombol dengan data-act */
function modal({ title, body, foot, wide, onOpen }) {
  const bg = document.createElement('div');
  bg.className = 'modal-bg';
  bg.innerHTML = `<div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true">
    <div class="modal-head"><h3>${title}</h3><button class="btn btn-ghost btn-icon" data-close aria-label="Tutup">${ic('close')}</button></div>
    <div class="modal-body">${body}</div>${foot ? `<div class="modal-foot">${foot}</div>` : ''}</div>`;
  document.body.appendChild(bg);
  if (window.NX) NX.modal(bg);
  const close = () => (window.NX ? NX.closeModal(bg) : bg.remove());
  bg.addEventListener('click', e => { if (e.target === bg || e.target.closest('[data-close]')) close(); });
  document.addEventListener('keydown', function k(e) { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', k); } });
  bg.close = close;
  if (onOpen) onOpen(bg);
  return bg;
}

function confirmBox(text, { ok = 'Ya, lanjutkan', danger = false, input = null } = {}) {
  return new Promise(res => {
    const m = modal({
      title: 'Konfirmasi',
      body: `<p>${text}</p>${input ? `<div class="field mt"><label>${esc(input)}</label><textarea id="cb-in"></textarea></div>` : ''}`,
      foot: `<button class="btn btn-ghost" data-close>Batal</button><button class="btn ${danger ? 'btn-danger' : 'btn-gold'}" id="cb-ok">${ok}</button>`
    });
    m.addEventListener('click', e => { if (e.target.closest('[data-close]') || e.target === m) res(null); });
    $('#cb-ok', m).onclick = () => { const v = input ? $('#cb-in', m).value.trim() : true; m.close(); res(v); };
  });
}

/* Jalankan aksi dengan tombol berstatus loading */
async function run(btn, fn) {
  const old = btn ? btn.innerHTML : '';
  if (btn) { btn.disabled = true; btn.innerHTML = '<span class="spin"></span> Memproses...'; }
  try { const r = await fn(); if (r && r.message) toast(r.message, 'success'); return r; }
  catch (e) { toast(e.message, 'error', 5500); return null; }
  finally { if (btn) { btn.disabled = false; btn.innerHTML = old; } }
}

/* Ambil isi form → objek */
function formObj(form) {
  const o = {};
  $$('input, select, textarea', form).forEach(el => {
    if (!el.name || el.type === 'file') return;
    if (el.type === 'checkbox') {
      if (el.dataset.multi !== undefined) { (o[el.name] = o[el.name] || []); if (el.checked) o[el.name].push(el.value); }
      else o[el.name] = el.checked;
    } else if (el.type === 'radio') { if (el.checked) o[el.name] = el.value; }
    else o[el.name] = el.value.trim();
  });
  return o;
}

/* Berkas → base64 (gambar dikompres) */
function fileToB64(file, { maxW = 1600, quality = 0.78, maxMB = 5 } = {}) {
  return new Promise((resolve, reject) => {
    if (!file) return resolve(null);
    const isImg = /^image\/(jpeg|png|webp)/.test(file.type);
    if (!isImg && file.size > maxMB * 1024 * 1024) return reject(new Error('Ukuran berkas maksimal ' + maxMB + ' MB.'));
    const rd = new FileReader();
    rd.onerror = () => reject(new Error('Gagal membaca berkas.'));
    rd.onload = () => {
      if (!isImg) return resolve({ name: file.name, mime: file.type || 'application/octet-stream', b64: rd.result.split(',')[1] });
      const img = new Image();
      img.onload = () => {
        const s = Math.min(1, maxW / Math.max(img.width, img.height));
        const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        const keepPng = file.type === 'image/png' && maxW <= 600; // tanda tangan transparan
        const url = c.toDataURL(keepPng ? 'image/png' : 'image/jpeg', quality);
        resolve({ name: file.name.replace(/\.\w+$/, keepPng ? '.png' : '.jpg'), mime: keepPng ? 'image/png' : 'image/jpeg', b64: url.split(',')[1] });
      };
      img.onerror = () => reject(new Error('Gambar tidak valid.'));
      img.src = rd.result;
    };
    rd.readAsDataURL(file);
  });
}

/* Muat skrip eksternal sekali saja */
const _scripts = {};
function loadScript(src) {
  if (_scripts[src]) return _scripts[src];
  _scripts[src] = new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => { delete _scripts[src]; rej(new Error('Gagal memuat ' + src)); }; document.head.appendChild(s); });
  return _scripts[src];
}

/* Komponen umum */
function pageHead(eyebrow, title, sub = '', acts = '') {
  return `<div class="page-head"><div><span class="eyebrow">${esc(eyebrow)}</span><h1>${title}</h1>${sub ? `<div class="sub">${sub}</div>` : ''}</div>${acts ? `<div class="acts">${acts}</div>` : ''}</div>`;
}
function statCard(icon, value, label, cls = '', extra = '') {
  return `<div class="card stat">${`<div class="ic ${cls}">${ic(icon, 'fill')}</div>`}<div style="min-width:0;flex:1"><div class="v tabnum">${value}</div><div class="l">${label}</div>${extra}</div></div>`;
}
function emptyState(icon, title, text = '', act = '') { return `<div class="empty">${ic(icon)}<h4>${esc(title)}</h4><p>${text}</p>${act}</div>`; }
function skeleton(n = 3) {
  return Array.from({ length: n }, (_, i) => `<div class="skeleton sk-card" style="animation-delay:${i * 0.12}s"><span class="sk-av"></span><span class="sk-lines"><i style="width:${[62, 48, 70][i % 3]}%"></i><i style="width:${[88, 76, 82][i % 3]}%"></i><i style="width:${[40, 55, 35][i % 3]}%"></i></span></div>`).join('');
}
function progress(v, cls = '') { const x = Math.max(0, Math.min(100, Number(v) || 0)); return `<div class="progress ${cls}"><i style="width:${x}%"></i></div>`; }
function opt(list, val, valKey = 'id', labKey = 'nama', blank = '') {
  return (blank ? `<option value="">${esc(blank)}</option>` : '') + list.map(x => {
    const v = typeof x === 'object' ? x[valKey] : x, l = typeof x === 'object' ? x[labKey] : x;
    return `<option value="${esc(v)}" ${String(v) === String(val) ? 'selected' : ''}>${esc(l)}</option>`;
  }).join('');
}
function field(label, input, hint = '', cls = '') { return `<div class="field ${cls}"><label>${label}</label>${input}${hint ? `<div class="hint">${hint}</div>` : ''}</div>`; }

/* ==========================================================
   TABEL DATA: cari, urutkan, ekspor Excel, cetak
   ========================================================== */
function dataTable(el, { columns, rows, search = true, filters = [], exportName = 'data', empty = 'Belum ada data.', tools = '', pageSize = 50 }) {
  const st = { q: '', sort: null, dir: 1, f: {}, page: 1 };
  const val = (r, c) => c.value ? c.value(r) : r[c.key];
  function filtered() {
    let d = rows.slice();
    if (st.q) { const q = st.q.toLowerCase(); d = d.filter(r => columns.some(c => String(val(r, c) ?? '').toLowerCase().includes(q))); }
    filters.forEach(f => { if (st.f[f.key]) d = d.filter(r => String(r[f.key]) === st.f[f.key]); });
    if (st.sort) { const c = columns.find(x => x.key === st.sort); d.sort((a, b) => { const x = val(a, c), y = val(b, c); return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x ?? '').localeCompare(String(y ?? ''), 'id', { numeric: true })) * st.dir; }); }
    return d;
  }
  function draw() {
    const d = filtered();
    const pages = Math.max(1, Math.ceil(d.length / pageSize)); if (st.page > pages) st.page = pages;
    const view = d.slice((st.page - 1) * pageSize, st.page * pageSize);
    $('tbody', el).innerHTML = view.length ? view.map(r => `<tr>${columns.map(c => `<td class="${c.cls || ''}">${c.render ? c.render(r) : esc(val(r, c) ?? '')}</td>`).join('')}</tr>`).join('')
      : `<tr><td colspan="${columns.length}">${emptyState('inbox', empty)}</td></tr>`;
    $('.tbl-foot', el).innerHTML = `<div class="row between"><span>${d.length} data${d.length !== rows.length ? ' (dari ' + rows.length + ')' : ''}</span>${pages > 1 ? `<span class="row"><button class="btn btn-sm btn-ghost" data-pg="-1" ${st.page <= 1 ? 'disabled' : ''}>${ic('chevron_left')}</button> ${st.page}/${pages} <button class="btn btn-sm btn-ghost" data-pg="1" ${st.page >= pages ? 'disabled' : ''}>${ic('chevron_right')}</button></span>` : ''}</div>`;
  }
  el.innerHTML = `<div class="tbl-tools no-print"><div class="left">${search ? `<div class="search">${ic('search')}<input type="search" placeholder="Cari..." data-q></div>` : ''}
    ${filters.map(f => `<select data-f="${f.key}" style="width:auto">${opt(f.options, '', 'v', 'l', f.label)}</select>`).join('')}${tools}</div>
    <div class="rt"><button class="btn btn-sm btn-outline" data-xls>${ic('download')} Excel</button><button class="btn btn-sm btn-ghost" data-print title="Cetak / PDF">${ic('print')}</button></div></div>
    <div class="tbl-wrap"><table class="tbl"><thead><tr>${columns.map(c => `<th data-k="${c.key}" class="${c.cls || ''}">${c.label}</th>`).join('')}</tr></thead><tbody></tbody></table></div><div class="tbl-foot"></div>`;
  el.addEventListener('input', e => { if (e.target.matches('[data-q]')) { st.q = e.target.value; st.page = 1; draw(); } });
  el.addEventListener('change', e => { if (e.target.matches('[data-f]')) { st.f[e.target.dataset.f] = e.target.value; st.page = 1; draw(); } });
  el.addEventListener('click', e => {
    const th = e.target.closest('th[data-k]'); if (th) { const k = th.dataset.k; st.dir = st.sort === k ? -st.dir : 1; st.sort = k; draw(); }
    const pg = e.target.closest('[data-pg]'); if (pg) { st.page += Number(pg.dataset.pg); draw(); }
    if (e.target.closest('[data-xls]')) exportXlsx(exportName, columns.filter(c => !c.noExport), filtered(), val);
    if (e.target.closest('[data-print]')) window.print();
  });
  draw();
  return { refresh(newRows) { rows = newRows; draw(); } };
}

async function exportXlsx(name, cols, rows, val) {
  const data = [cols.map(c => c.label.replace(/<[^>]+>/g, ''))].concat(rows.map(r => cols.map(c => { const v = val(r, c); return v === null || v === undefined ? '' : v; })));
  try {
    await loadScript('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js');
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(data), 'Data');
    XLSX.writeFile(wb, name + '.xlsx');
  } catch (e) {
    const csv = '﻿' + data.map(r => r.map(x => '"' + String(x).replace(/"/g, '""') + '"').join(';')).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = name + '.csv'; a.click();
  }
}

/* ==========================================================
   GRAFIK (Chart.js, dengan cadangan batang sederhana)
   ========================================================== */
const _charts = {};
function chartColors() {
  const dark = document.documentElement.classList.contains('dark');
  return { navy: dark ? '#A6C8FF' : '#133C6B', gold: '#FDBB2D', green: '#16A34A', red: '#DC2626', grid: dark ? '#34373D' : '#E2E8F0', text: dark ? '#C3C6D0' : '#43474F' };
}
function drawChart(id, type, labels, datasets, opts = {}) {
  const el = document.getElementById(id); if (!el) return;
  if (!window.Chart) {
    const vals = datasets[0] ? datasets[0].data : [];
    el.parentElement.innerHTML = `<div class="chart-fallback">${labels.map((l, i) => `<div class="bar-row"><span class="muted">${esc(l)}</span>${progress(vals[i] ?? 0, 'navy')}<b>${nil(vals[i])}</b></div>`).join('')}</div>`;
    return;
  }
  if (_charts[id]) _charts[id].destroy();
  const c = chartColors();
  Chart.defaults.font.family = 'Poppins, sans-serif'; Chart.defaults.color = c.text;
  const pal = [c.navy, c.gold, c.green, c.red, '#7C3AED'];
  datasets.forEach((d, i) => {
    const col = d.color || pal[i % pal.length];
    if (type === 'line') Object.assign(d, { borderColor: col, backgroundColor: col + '22', tension: .35, fill: d.fill ?? true, pointRadius: 4, pointBackgroundColor: col, borderWidth: 2.5 });
    else if (type === 'radar') Object.assign(d, { borderColor: col, backgroundColor: col + '33', pointBackgroundColor: col });
    else if (type === 'doughnut') Object.assign(d, { backgroundColor: d.colors || [c.navy, c.gold, c.green, c.red, '#94A3B8'], borderWidth: 0 });
    else Object.assign(d, { backgroundColor: col, borderRadius: 6, maxBarThickness: 38 });
  });
  const scales = type === 'radar' ? { r: { suggestedMin: 0, suggestedMax: 100, grid: { color: c.grid }, angleLines: { color: c.grid }, ticks: { display: false } } }
    : type === 'doughnut' ? {} : { y: { beginAtZero: true, suggestedMax: opts.max || undefined, grid: { color: c.grid } }, x: { grid: { display: false } } };
  _charts[id] = new Chart(el, {
    type, data: { labels, datasets },
    options: Object.assign({ responsive: true, maintainAspectRatio: false, scales, plugins: { legend: { display: datasets.length > 1 || type === 'doughnut', position: 'bottom', labels: { usePointStyle: true, boxWidth: 8 } } } }, opts.chart || {})
  });
}
