/* ==========================================================
   PERSIAPAN AKREDITASI — Instrumen Akreditasi BAN-PDM 2024 versi 2025 (SD/MI)
   4 komponen · 14 butir · 6 dokumen wajib pra-visitasi
   ========================================================== */
const AKR_WARNA = { hijau: ['Lengkap', 'b-green'], kuning: ['Sebagian', 'b-gold'], merah: ['Belum siap', 'b-red'] };

Pages.akreditasi = async function (ta) {
  ta = ta || S.akrTa || S.periode.tahun_ajaran;
  S.akrTa = ta;
  S.akrOpen = S.akrOpen || {};
  const unitId = unitParam() !== 'ALL' ? unitParam() : S.user.unit_id;
  if (!$('#akr')) $('#view').innerHTML = pageHead('Mutu', 'Persiapan Akreditasi', 'Instrumen Akreditasi BAN-PDM 2024 versi 2025 · jenjang SD') + `<div id="akr">${skeleton(3)}</div>`;
  const r = await API.call('akrGet', { unit_id: unitId, tahun_ajaran: ta });
  S.akrData = r;
  const R = r.ringkas, edit = r.bisa_ubah;
  const taSel = `<select id="akr-ta" class="sel-ta" aria-label="Tahun ajaran">${r.tahun_list.map(x => `<option ${x === ta ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>`;
  const id = encodeURIComponent(r.unit.id + '~' + ta.replace('/', '-'));
  $('#view').innerHTML = pageHead('Mutu', 'Persiapan Akreditasi', `${esc(r.unit.nama)} · Instrumen Akreditasi BAN-PDM 2024 versi 2025`,
    `${taSel}<a class="btn btn-navy" href="#/cetak/akreditasi/${id}">${ic('print')} Cetak Laporan Kesiapan</a>`) +
  `<div class="welcome mb akr-hero" style="grid-template-columns:auto 1fr">
      <div class="akr-ring" style="--p:${R.persen}"><b>${R.persen}%</b><span>siap</span></div>
      <div><span class="eyebrow">Kesiapan Akreditasi · TA ${esc(ta)}</span><h2>${R.persen >= 85 ? 'Hampir siap divisitasi' : R.persen >= 50 ? 'Separuh jalan, lanjutkan' : 'Mulai lengkapi bukti'}</h2>
        <div class="row wrap mt" style="gap:8px"><span class="badge b-green">${R.hijau} butir lengkap</span><span class="badge b-gold">${R.kuning} butir sebagian</span><span class="badge b-red">${R.merah} butir belum siap</span><span class="badge b-blue">Dokumen wajib ${R.dok_ok}/${R.dok_total}</span></div>
        <p class="small" style="margin-top:10px;opacity:.9">Sebagian bukti diambil otomatis dari NISMS (supervisi, KSP, dokumen pembelajaran, SOP, rapor kinerja). Bukti lain diunggah di setiap butir.</p></div></div>
    <div class="card mb"><div class="card-head"><h3>${ic('inventory_2', 'fill')} Dokumen Wajib Sebelum Visitasi</h3><span class="small muted">Diunggah ke Sispena sebelum asesor datang</span></div><div class="card-body akr-list">
      ${r.dokumen_wajib.map(x => akrDokRow(x, edit)).join('')}</div></div>
    ${r.komponen.filter(k => k.kode !== 'K4').map((k, i) => {
      const bs = r.butir.filter(b => b.komponen === k.kode);
      const p = Math.round(bs.reduce((a, b) => a + b.persen, 0) / (bs.length || 1));
      return `<div class="card mb"><div class="card-head"><h3>${ic(['school', 'shield_person', 'diversity_3'][i], 'fill')} Komponen ${i + 1}: ${esc(k.nama)}</h3><div class="row" style="gap:8px;min-width:170px"><div class="akr-kprog">${progress(p, p >= 100 ? '' : 'navy')}</div><b class="small">${p}%</b></div></div>
        <div class="card-body akr-list">${bs.map(b => akrButirRow(b, edit)).join('')}</div></div>`;
    }).join('')}
    <div class="card mb"><div class="card-head"><h3>${ic('insights', 'fill')} Komponen 4: Hasil Belajar Lulusan / Murid</h3></div><div class="card-body">
      <p>Komponen ini dinilai dari data <b>Rapor Pendidikan</b> (hasil Asesmen Nasional: literasi, numerasi, survei karakter, dan survei lingkungan belajar), sehingga <b>tidak perlu mengunggah bukti</b> di sini.</p>
      <p class="small muted">Yang bisa disiapkan: unduh Rapor Pendidikan terbaru dari akun sekolah, lalu bahas indikator merah/kuning dalam rapat perencanaan berbasis data. Notulennya dapat diunggah sebagai bukti Butir 7 atau 9.</p></div></div>`;
  $('#akr-ta').onchange = e => Pages.akreditasi(e.target.value);
  bindAkr(unitId, ta);
};

function akrStatusBadge(w, p) { const x = AKR_WARNA[w]; return `<span class="badge ${x[1]}">${x[0]} · ${p}%</span>`; }
function akrBuktiList(list, edit) {
  if (!list.length) return '<p class="small muted" style="margin:4px 0">Belum ada bukti yang diunggah.</p>';
  return `<ul class="akr-bukti">${list.map(x => `<li><span class="row" style="gap:6px;min-width:0">${ic(x.file_url ? 'description' : 'link')}<a href="${esc(x.file_url || x.tautan)}" target="_blank" rel="noopener"><b>${esc(x.judul)}</b></a></span>
    <span class="small muted">${esc(x.catatan || '')}${x.oleh_nama ? ' · ' + esc(x.oleh_nama) : ''} · ${tgl(x.created_at)}</span>${edit ? `<button class="btn btn-ghost btn-icon btn-sm" data-del="${x.id}" title="Hapus bukti">${ic('delete')}</button>` : ''}</li>`).join('')}</ul>`;
}
function akrDokRow(x, edit) {
  return `<div class="akr-row"><div class="akr-st ${x.ok ? 'hijau' : 'merah'}">${ic(x.ok ? 'check' : 'priority_high')}</div><div style="flex:1;min-width:0">
    <div class="row between wrap" style="gap:8px"><b>${esc(x.judul)}</b>${edit ? `<button class="btn btn-sm btn-outline" data-up="${x.kode}">${ic('upload')} Unggah</button>` : ''}</div>
    ${x.auto ? `<div class="small akr-auto">${ic('bolt')} Otomatis dari NISMS: ${esc(x.auto.info)} ${x.auto.url ? `· <a href="${esc(x.auto.url)}" target="_blank" rel="noopener">buka berkas</a>` : x.auto.link ? `· <a href="#${x.auto.link}">lihat</a>` : ''}</div>` : ''}
    ${akrBuktiList(x.bukti, edit)}</div></div>`;
}
function akrButirRow(b, edit) {
  const open = S.akrOpen[b.no] ? 'open' : '';
  return `<details class="akr-butir" data-no="${b.no}" ${open}><summary><div class="akr-st ${b.warna}">${b.no}</div><div style="flex:1;min-width:0"><b>${esc(b.judul)}</b><div class="small muted">${b.cek.filter(c => c.ok).length} dari ${b.cek.length} syarat terpenuhi</div></div>${akrStatusBadge(b.warna, b.persen)}${ic('expand_more')}</summary>
    <div class="akr-body">
      <p class="small muted" style="margin-top:0">${esc(b.petunjuk)}</p>
      <h4>${ic('checklist')} Pemeriksaan kesiapan</h4>
      <ul class="akr-cek">${b.cek.map(c => `<li class="${c.ok ? 'ok' : 'no'}">${ic(c.ok ? 'check_circle' : 'cancel', 'fill')}<span>${esc(c.label)}<span class="small muted"> · ${esc(c.info)}</span>${c.link && !c.ok ? ` <a class="small" href="#${c.link}">perbaiki ${ic('chevron_right')}</a>` : ''}</span></li>`).join('')}</ul>
      <div class="row between wrap mt" style="gap:8px"><h4 style="margin:0">${ic('folder', 'fill')} Bukti pendukung</h4>${edit ? `<button class="btn btn-sm btn-outline" data-up="${b.no}">${ic('upload')} Tambah bukti</button>` : ''}</div>
      ${akrBuktiList(b.bukti, edit)}
      <div class="row between wrap mt" style="gap:8px"><h4 style="margin:0">${ic('edit_note', 'fill')} Deskripsi kinerja (untuk Sispena)</h4>${b.narasi_at ? `<span class="small muted">Disimpan ${tgl(b.narasi_at, true)}</span>` : ''}</div>
      ${edit ? `<textarea class="akr-nar" data-nar="${b.no}" placeholder="Tuliskan praktik baik, bukti, dan rencana perbaikan untuk butir ini. Boleh tulis poin-poin singkat lalu klik Bantu tulis AI.">${esc(b.narasi)}</textarea>
        <div class="row mt" style="gap:8px"><button class="btn btn-sm btn-outline" data-ai="${b.no}">${ic('auto_awesome')} Bantu tulis AI</button><button class="btn btn-sm btn-gold" data-save="${b.no}">${ic('save')} Simpan deskripsi</button><button class="btn btn-sm btn-ghost" data-copy="${b.no}">${ic('content_copy')} Salin</button></div>
        <p class="small muted" style="margin:6px 0 0">AI hanya memakai data di atas. Tanda <b>[isi: …]</b> berarti data yang perlu Anda lengkapi sendiri.</p>`
      : `<div class="akr-nar-view">${b.narasi ? esc(b.narasi).replace(/\n/g, '<br>') : '<span class="muted">Belum ditulis.</span>'}</div>`}
    </div></details>`;
}

function bindAkr(unitId, ta) {
  const view = $('#view');
  const reload = () => { S.viewDirty = false; API.call('akrGet', { unit_id: unitId, tahun_ajaran: ta }, { fresh: true }).then(() => Pages.akreditasi(ta)); };
  $$('details.akr-butir').forEach(d => d.addEventListener('toggle', () => { S.akrOpen[d.dataset.no] = d.open; }));
  view.onclick = async e => {
    const up = e.target.closest('[data-up]'), del = e.target.closest('[data-del]'), ai = e.target.closest('[data-ai]'), sv = e.target.closest('[data-save]'), cp = e.target.closest('[data-copy]');
    if (up) akrUploadForm(unitId, ta, up.dataset.up, reload);
    if (del && await confirmBox('Hapus bukti ini? Berkasnya juga dipindahkan ke sampah Drive.', { ok: 'Hapus', danger: true })) { if (await run(del, () => API.call('akrHapus', { id: del.dataset.del }))) reload(); }
    if (ai) {
      const ta2 = $(`[data-nar="${ai.dataset.ai}"]`);
      const r = await run(ai, () => API.call('akrAi', { unit_id: unitId, tahun_ajaran: ta, butir: ai.dataset.ai, teks: ta2.value }));
      if (r && r.teks) { ta2.value = r.teks; S.viewDirty = true; toast('Draf AI siap. Periksa, lengkapi tanda [isi: …], lalu klik Simpan.'); }
    }
    if (sv) { const t = $(`[data-nar="${sv.dataset.save}"]`).value; if (await run(sv, () => API.call('akrNarasiSave', { unit_id: unitId, tahun_ajaran: ta, butir: sv.dataset.save, teks: t }))) reload(); }
    if (cp) { const t = $(`[data-nar="${cp.dataset.copy}"]`).value; try { await navigator.clipboard.writeText(t); toast('Teks disalin. Tempel di Sispena.'); } catch (x) { toast('Gagal menyalin. Blok teksnya lalu salin manual.', 'error'); } }
  };
}

function akrUploadForm(unitId, ta, butir, after) {
  const r = S.akrData || {};
  const nama = butir.charAt(0) === 'D' ? ((r.dokumen_wajib || []).find(x => x.kode === butir) || {}).judul : 'Butir ' + butir + ': ' + (((r.butir || []).find(x => x.no === butir) || {}).judul || '');
  const m = modal({ title: 'Unggah Bukti Akreditasi', body: `<p class="small muted" style="margin-top:0">${esc(nama || '')} · TA ${esc(ta)}</p><form class="form g2" id="akf">
    ${field('Judul bukti *', `<input type="text" name="judul" value="${butir.charAt(0) === 'D' ? esc(nama || '') : ''}" placeholder="mis. Notulen rapat kerja awal tahun">`, '', 'full')}
    ${field('Berkas', '<input type="file" id="akf-f" accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,image/*">', 'PDF/Word/Excel/foto, maks 5 MB.', 'full')}
    ${field('atau Tautan', '<input type="url" name="tautan" placeholder="https://drive.google.com/… atau https://youtu.be/…">', 'Untuk video atau berkas besar: unggah ke Google Drive/YouTube, lalu tempel tautannya.', 'full')}
    ${field('Keterangan', '<input type="text" name="catatan" placeholder="mis. Semester Ganjil, 25 guru hadir">', '', 'full')}</form>`,
    foot: `<button class="btn btn-ghost" data-close>Batal</button><button class="btn btn-gold" id="akf-ok">${ic('upload')} Simpan Bukti</button>` });
  $('#akf-ok', m).onclick = async e => {
    const d = formObj($('#akf', m)); const f = $('#akf-f', m).files[0];
    if (!d.judul) return toast('Judul bukti wajib diisi.', 'error');
    if (!f && !d.tautan) return toast('Pilih berkas atau isi tautan.', 'error');
    if (f) { d.file = await fileToB64(f).catch(x => { toast(x.message, 'error'); return null; }); if (!d.file) return; }
    Object.assign(d, { unit_id: unitId, tahun_ajaran: ta, butir });
    if (await run(e.target, () => API.call('akrUpload', d))) { m.close(); S.akrOpen[butir] = true; after(); }
  };
}

/* Cetak: Laporan Kesiapan Akreditasi */
RENDER.akreditasi = async function (id) {
  const [unitId, taK] = decodeURIComponent(id).split('~');
  const ta = (taK || '').replace('-', '/');
  const r = await API.call('akrGet', { unit_id: unitId, tahun_ajaran: ta }, { fresh: true });
  const R = r.ringkas, W = { hijau: 'Lengkap', kuning: 'Sebagian', merah: 'Belum siap' };
  const bukti = l => l.length ? l.map(x => esc(x.judul)).join('; ') : '—';
  const h = [];
  h.push(`<div class="c b" style="font-size:14pt">LAPORAN KESIAPAN AKREDITASI</div><div class="c b">${esc(r.unit.nama.toUpperCase())}</div><div class="c" style="margin-bottom:12pt">Tahun Ajaran ${esc(ta)} · Instrumen Akreditasi BAN-PDM 2024 versi 2025</div>`);
  h.push(`<div class="sub-h">A. Ringkasan</div><table class="bord"><tbody>
    <tr><td style="width:55%">Tingkat kesiapan keseluruhan</td><td class="b">${R.persen}%</td></tr>
    <tr><td>Butir lengkap / sebagian / belum siap</td><td>${R.hijau} / ${R.kuning} / ${R.merah} dari 14 butir</td></tr>
    <tr><td>Dokumen wajib pra-visitasi</td><td>${R.dok_ok} dari ${R.dok_total}</td></tr>
    <tr><td>Guru tersupervisi</td><td>${r.data.tersupervisi} dari ${r.data.guru} guru</td></tr>
    <tr><td>Rata-rata supervisi (teknis / adab / akhir)</td><td>${nil(r.data.nilai_teknis)} / ${nil(r.data.nilai_adab)} / ${nil(r.data.nilai_akhir)}</td></tr>
    <tr><td>SOP disahkan · Status KSP</td><td>${r.data.sop_disahkan} SOP · KSP ${esc(r.data.ksp)}</td></tr></tbody></table>`);
  h.push(`<div class="sub-h">B. Dokumen Wajib Sebelum Visitasi</div><table class="bord"><thead><tr><th style="width:6%">No</th><th>Dokumen</th><th style="width:16%">Status</th><th style="width:36%">Keterangan</th></tr></thead><tbody>
    ${r.dokumen_wajib.map((x, i) => `<tr><td class="c">${i + 1}</td><td>${esc(x.judul)}</td><td class="c">${x.ok ? 'Ada' : 'Belum'}</td><td>${x.auto ? esc(x.auto.info) + (x.bukti.length ? '; ' : '') : ''}${x.bukti.length ? bukti(x.bukti) : x.auto ? '' : '—'}</td></tr>`).join('')}</tbody></table>`);
  r.komponen.filter(k => k.kode !== 'K4').forEach((k, i) => {
    h.push(`<div class="sub-h">${'CDE'[i]}. Komponen ${i + 1}: ${esc(k.nama)}</div><table class="bord"><thead><tr><th style="width:7%">Butir</th><th>Uraian &amp; pemeriksaan</th><th style="width:15%">Status</th></tr></thead><tbody>
      ${r.butir.filter(b => b.komponen === k.kode).map(b => `<tr><td class="c b">${b.no}</td><td><b>${esc(b.judul)}</b><br><span style="font-size:10pt">${b.cek.map(c => (c.ok ? '✓ ' : '✗ ') + esc(c.label) + ' (' + esc(c.info) + ')').join('<br>')}<br><i>Bukti: ${bukti(b.bukti)}</i></span></td><td class="c">${W[b.warna]}<br>${b.persen}%</td></tr>`).join('')}</tbody></table>`);
  });
  h.push(`<div class="sub-h">F. Komponen 4: Hasil Belajar Lulusan / Murid</div><p>Dinilai dari data Rapor Pendidikan (hasil Asesmen Nasional). Sekolah menindaklanjuti indikator yang masih rendah melalui perencanaan berbasis data.</p>`);
  const nar = r.butir.filter(b => String(b.narasi || '').trim());
  if (nar.length) {
    h.push(`<div class="hal-baru c b judul-bab">LAMPIRAN: DESKRIPSI KINERJA PER BUTIR</div>`);
    nar.forEach(b => h.push(`<div class="sub-h2">Butir ${b.no}. ${esc(b.judul)}</div>${String(b.narasi).split(/\n+/).filter(Boolean).map(p => `<p style="text-align:justify">${esc(p)}</p>`).join('')}`));
  }
  h.push(ttdBlock({ atas: [(r.kota ? esc(r.kota) + ', ' : '') + tgl(todayISO())], jabatan: 'Kepala ' + r.unit.nama + ',', nama: r.ks ? r.ks.nama : '' }));
  return { judul: 'Kesiapan Akreditasi ' + r.unit.nama + ' ' + ta, html: h.join('\n'), draf: '' };
};
