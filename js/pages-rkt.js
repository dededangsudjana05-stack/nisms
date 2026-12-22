/* ==========================================================
   RENCANA KERJA TAHUNAN (RKT) + RAPAT & NOTULEN
   RKT disusun Kepsek/Koordinator Kurikulum → diajukan → disahkan Ketua Yayasan
   ========================================================== */
const RKT_BULAN_TA = [7, 8, 9, 10, 11, 12, 1, 2, 3, 4, 5, 6];
const RKT_BLN = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const RKT_BLN_PANJANG = ['', 'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const RKT_ROMAWI = ['I', 'II', 'III', 'IV', 'V', 'VI'];
const RAPAT_ADMIN_ROLES = ['KS', 'KY', 'SDM', 'KOR_KURNAS', 'KOR_QURAN', 'KOR_ADAB'];
const rp = n => 'Rp' + (Number(n) || 0).toLocaleString('id-ID');
const rktBulanTeks = csv => { const b = String(csv || '').split(',').map(Number).filter(Boolean); return b.length ? RKT_BULAN_TA.filter(x => b.includes(x)).map(x => RKT_BLN[x]).join(', ') : '—'; };

/* ---------------- HALAMAN RKT ---------------- */
Pages.rkt = async function (tab) {
  tab = tab || S.rktTab || 'program'; S.rktTab = tab;
  const ta = S.rktTa || S.periode.tahun_ajaran;
  const unitId = unitParam() !== 'ALL' ? unitParam() : S.user.unit_id;
  if (!$('#rkt')) $('#view').innerHTML = pageHead('Mutu', 'Rencana Kerja Tahunan (RKT)', '') + `<div id="rkt">${skeleton(3)}</div>`;
  const r = await API.call('rktGet', { unit_id: unitId, tahun_ajaran: ta });
  S.rktData = r;
  const taSel = `<select id="rkt-ta" class="sel-ta" aria-label="Tahun ajaran">${r.tahun_list.map(x => `<option ${x === ta ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>`;
  const D = r.dokumen;
  if (!D) {
    $('#view').innerHTML = pageHead('Mutu', 'Rencana Kerja Tahunan (RKT)', `${esc(r.unit.nama)} · TA ${esc(ta)}`, taSel) +
      `<div class="card card-pad">${emptyState('event_note', 'RKT ' + esc(ta) + ' belum disusun', 'RKT disusun Kepala Sekolah bersama Tim Pengembang Sekolah berdasarkan Rapor Pendidikan (Perencanaan Berbasis Data), lalu disahkan Ketua Yayasan.',
        r.bisa_mulai ? `<label class="row small" style="justify-content:center;gap:6px;margin-bottom:10px"><input type="checkbox" id="rkt-salin"> Salin program kerja dari RKT tahun sebelumnya</label><button class="btn btn-gold" id="rkt-mulai">${ic('add')} Mulai Susun RKT</button>` : '<p class="small muted">Menunggu Kepala Sekolah memulai penyusunan.</p>')}</div>`;
    $('#rkt-ta').onchange = e => { S.rktTa = e.target.value; Pages.rkt(); };
    const b = $('#rkt-mulai'); if (b) b.onclick = async () => { if (await run(b, () => API.call('rktInit', { unit_id: unitId, tahun_ajaran: ta, salin: $('#rkt-salin').checked }))) { await API.call('rktGet', { unit_id: unitId, tahun_ajaran: ta }, { fresh: true }); Pages.rkt('dokumen'); } };
    return;
  }
  const prog = r.program, total = prog.reduce((a, p) => a + (Number(p.biaya) || 0), 0);
  const selesai = prog.filter(p => p.status === 'Selesai').length, pjN = new Set(prog.map(p => p.pj_id).filter(Boolean)).size;
  const pid = encodeURIComponent(r.unit.id + '~' + ta.replace('/', '-'));
  $('#view').innerHTML = pageHead('Mutu', 'Rencana Kerja Tahunan (RKT)', `${esc(r.unit.nama)} · TA ${esc(ta)} · versi ${esc(D.versi || 1)} · ${badge(D.status)}`,
    `${taSel}${r.bisa_ajukan ? `<button class="btn btn-gold" id="rkt-ajukan">${ic('send')} Ajukan ke Yayasan</button>` : ''}
     ${r.bisa_sahkan ? `<button class="btn btn-outline" id="rkt-kembali">${ic('undo')} Kembalikan</button><button class="btn btn-gold" id="rkt-sahkan">${ic('verified')} Sahkan RKT</button>` : ''}
     ${r.bisa_batal ? `<button class="btn btn-ghost" id="rkt-batal">${ic('lock_open')} Buka Pengesahan</button>` : ''}
     <a class="btn btn-navy" href="#/cetak/rkt/${pid}">${ic('picture_as_pdf')} PDF</a><button class="btn btn-outline" id="rkt-word">${ic('description')} Word</button>`) +
    (D.status === 'Perlu Revisi' && D.catatan ? `<div class="card card-pad mb" style="border-color:var(--gold)"><b>${ic('edit_note')} Catatan Ketua Yayasan:</b> ${esc(D.catatan)}</div>` : '') +
    (D.status === 'Diajukan' ? `<div class="card card-pad mb small">${ic('hourglass_top')} RKT sedang diperiksa Ketua Yayasan. Isi dikunci sampai disahkan atau dikembalikan.</div>` : '') +
    `<div class="grid g4 mb">${statCard('checklist', prog.length, 'Program kerja')}${statCard('payments', rp(total), 'Total rencana biaya', 'gold')}${statCard('groups', pjN, 'Penanggung jawab')}${statCard('task_alt', prog.length ? Math.round(selesai / prog.length * 100) + '%' : '—', 'Program selesai', 'green', progress(prog.length ? selesai / prog.length * 100 : 0))}</div>
    <div class="tabs">${[['program', 'Program Kerja'], ['dokumen', 'Isi Dokumen'], ['jadwal', 'Jadwal Tahunan'], ['rapat', 'Rapat & Bukti']].map(t => `<button class="tab ${t[0] === tab ? 'active' : ''}" data-t="${t[0]}">${t[1]}</button>`).join('')}</div><div id="rkt">${''}</div>`;
  $$('.tab').forEach(b => b.onclick = () => Pages.rkt(b.dataset.t));
  $('#rkt-ta').onchange = e => { S.rktTa = e.target.value; Pages.rkt(); };
  const reload = async t => { await API.call('rktGet', { unit_id: unitId, tahun_ajaran: ta }, { fresh: true }); S.viewDirty = false; Pages.rkt(t || tab); };
  const on = (s, f) => { const b = $(s); if (b) b.onclick = f; };
  on('#rkt-ajukan', async e => { if (await confirmBox('Ajukan RKT ke Ketua Yayasan? Selama diperiksa, isi tidak dapat diubah.', { ok: 'Ajukan' }) && await run(e.target, () => API.call('rktSubmit', { id: D.id }))) reload(); });
  on('#rkt-sahkan', async e => { if (await confirmBox('Sahkan RKT ' + ta + '? Setiap penanggung jawab program akan menerima pemberitahuan.', { ok: 'Sahkan' }) && await run(e.target, () => API.call('rktSahkan', { id: D.id }))) reload(); });
  on('#rkt-kembali', async () => { const c = await confirmBox('Kembalikan RKT untuk diperbaiki.', { input: 'Catatan perbaikan (wajib)', ok: 'Kembalikan' }); if (c && await run(null, () => API.call('rktKembalikan', { id: D.id, catatan: c }))) reload(); });
  on('#rkt-batal', async e => { if (await confirmBox('Buka pengesahan? RKT kembali menjadi draf dengan nomor versi baru.', { ok: 'Buka', danger: true }) && await run(e.target, () => API.call('rktBatalSah', { id: D.id }))) reload(); });
  on('#rkt-word', async e => {
    const res = await run(e.currentTarget, async () => { const rr = await API.call('rktGet', { unit_id: unitId, tahun_ajaran: ta }, { fresh: true }); return API.call('rktWord', { id: D.id, html: rktWordHtml(rr) }); });
    if (res) modal({ title: 'Dokumen Word siap', body: '<p>File Word (.docx) tersimpan di Google Drive, folder RKT.</p><p class="small muted">Tanda tangan dan stempel hanya tampil di versi PDF.</p>', foot: `${res.gdoc_url ? `<a class="btn btn-ghost" href="${esc(res.gdoc_url)}" target="_blank" rel="noopener">${ic('edit_document')} Buka di Google Docs</a>` : ''}<a class="btn btn-gold" href="${esc(res.download)}" target="_blank" rel="noopener">${ic('download')} Unduh .docx</a>` });
  });
  const box = $('#rkt');
  if (tab === 'program') rktTabProgram(box, r, reload);
  if (tab === 'dokumen') rktTabDokumen(box, r, reload);
  if (tab === 'jadwal') rktTabJadwal(box, r);
  if (tab === 'rapat') rktTabRapat(box, r, ta);
};

function rktTabProgram(box, r, reload) {
  const D = r.dokumen, prog = r.program, edit = r.bisa_ubah, sah = D.status === 'Disahkan';
  const grup = r.bidang_list.map(b => ({ b, items: prog.filter(p => (p.bidang || 'Lainnya') === b) })).filter(g => g.items.length);
  let no = 0;
  box.innerHTML = `<div class="card"><div class="card-head"><h3>${ic('view_list', 'fill')} Matriks Program Kerja</h3><div class="row" style="gap:8px">${edit ? `<button class="btn btn-sm btn-outline" id="pg-ai">${ic('auto_awesome')} Usulan AI dari PBD</button><button class="btn btn-sm btn-gold" id="pg-add">${ic('add')} Tambah Program</button>` : ''}</div></div>
    ${prog.length ? `<div class="tbl-wrap"><table class="tbl rkt-tbl"><thead><tr><th>No</th><th>Program / Kegiatan</th><th>Indikator keberhasilan</th><th>Penanggung jawab</th><th>Waktu</th><th class="r">Biaya</th><th>Pelaksanaan</th><th></th></tr></thead><tbody>
      ${grup.map(g => `<tr class="grp"><td colspan="8"><b>${esc(g.b)}</b> <span class="small muted">· ${g.items.length} program · ${rp(g.items.reduce((a, p) => a + (Number(p.biaya) || 0), 0))}</span></td></tr>${g.items.map(p => `<tr>
        <td class="c">${++no}</td><td><b>${esc(p.kegiatan)}</b>${p.sasaran ? `<span class="sub">Sasaran: ${esc(p.sasaran)}</span>` : ''}${p.masalah ? `<span class="sub">Menjawab: ${esc(p.masalah)}</span>` : ''}${p.butir_akr ? `<span class="badge b-blue" style="margin-top:4px">Akreditasi butir ${esc(p.butir_akr)}</span>` : ''}</td>
        <td>${esc(p.indikator || '—')}</td><td>${esc(p.pj_nama || '—')}</td><td class="nowrap small">${rktBulanTeks(p.bulan)}</td><td class="r nowrap">${p.biaya ? rp(p.biaya) : '—'}<span class="sub">${esc(p.sumber_dana || '')}</span></td>
        <td>${badge(p.status || 'Belum')}${p.catatan ? `<span class="sub">${esc(p.catatan)}</span>` : ''}${p.bukti_url ? `<a class="small" href="${esc(p.bukti_url)}" target="_blank" rel="noopener">${ic('attach_file')} bukti</a>` : ''}</td>
        <td class="nowrap">${edit ? `<button class="btn btn-ghost btn-icon btn-sm" data-ed="${p.id}" title="Ubah">${ic('edit')}</button><button class="btn btn-ghost btn-icon btn-sm" data-del="${p.id}" title="Hapus">${ic('delete')}</button>` : ''}${sah && p.bisa_lapor ? `<button class="btn btn-sm btn-outline" data-lap="${p.id}">${ic('fact_check')} Lapor</button>` : ''}</td></tr>`).join('')}`).join('')}
      <tr class="grp"><td colspan="5" class="r"><b>Total rencana biaya</b></td><td class="r nowrap"><b>${rp(prog.reduce((a, p) => a + (Number(p.biaya) || 0), 0))}</b></td><td colspan="2"></td></tr></tbody></table></div>`
    : `<div class="card-body">${emptyState('playlist_add', 'Belum ada program kerja', edit ? 'Isi dulu tabel Perencanaan Berbasis Data di tab <b>Isi Dokumen</b>, lalu klik <b>Usulan AI dari PBD</b> atau <b>Tambah Program</b>.' : '')}</div>`}</div>
    ${sah ? '<p class="small muted mt">Setelah disahkan, penanggung jawab melaporkan pelaksanaan lewat tombol <b>Lapor</b>.</p>' : ''}`;
  const on = (s, f) => { const b = $(s); if (b) b.onclick = f; };
  on('#pg-add', () => rktProgramForm(r, {}, reload));
  on('#pg-ai', () => rktAiProgram(r, reload));
  box.onclick = async e => {
    const ed = e.target.closest('[data-ed]'), del = e.target.closest('[data-del]'), lap = e.target.closest('[data-lap]');
    if (ed) rktProgramForm(r, prog.find(p => p.id === ed.dataset.ed), reload);
    if (del && await confirmBox('Hapus program ini?', { ok: 'Hapus', danger: true }) && await run(del, () => API.call('rktProgramDelete', { id: del.dataset.del }))) reload();
    if (lap) rktLaporForm(r, prog.find(p => p.id === lap.dataset.lap), reload);
  };
}

async function rktPegawai(unitId) { return (await API.call('pegawaiList', { unit_id: unitId })).items.filter(p => p.aktif !== 'N'); }

async function rktProgramForm(r, p, reload) {
  const peg = await rktPegawai(r.unit.id);
  const bl = String(p.bulan || '').split(',').map(Number);
  const m = modal({ title: p.id ? 'Ubah Program Kerja' : 'Tambah Program Kerja', wide: true, body: `<form class="form g2" id="pf">
    ${field('Bidang', `<select name="bidang">${opt(r.bidang_list, p.bidang || r.bidang_list[0])}</select>`)}
    ${field('Mendukung butir akreditasi', `<select name="butir_akr"><option value="">— tidak ada —</option>${Array.from({ length: 14 }, (_, i) => `<option value="${i + 1}" ${String(p.butir_akr) === String(i + 1) ? 'selected' : ''}>Butir ${i + 1}</option>`).join('')}</select>`)}
    ${field('Program / kegiatan *', `<input type="text" name="kegiatan" value="${esc(p.kegiatan || '')}" placeholder="mis. Klinik numerasi kelas 4–6 setiap Kamis">`, '', 'full')}
    ${field('Masalah yang dijawab (dari PBD)', `<input type="text" name="masalah" value="${esc(p.masalah || '')}" placeholder="mis. Numerasi kategori sedang">`, '', 'full')}
    ${field('Sasaran', `<input type="text" name="sasaran" value="${esc(p.sasaran || '')}" placeholder="mis. Murid kelas 4–6">`)}
    ${field('Penanggung jawab', `<select name="pj_id">${opt(peg, p.pj_id, 'id', 'nama', '— pilih —')}</select>`)}
    ${field('Indikator keberhasilan', `<input type="text" name="indikator" value="${esc(p.indikator || '')}" placeholder="mis. 80% murid mencapai KKTP numerasi">`, '', 'full')}
    ${field('Waktu pelaksanaan', `<div class="chips-select">${RKT_BULAN_TA.map(b => `<label><input type="checkbox" name="bulan" data-multi value="${b}" ${bl.includes(b) ? 'checked' : ''}>${RKT_BLN[b]}</label>`).join('')}</div>`, '', 'full')}
    ${field('Rencana biaya (Rp)', `<input type="text" inputmode="numeric" name="biaya" value="${esc(p.biaya || '')}" placeholder="0">`)}
    ${field('Sumber dana', `<select name="sumber_dana">${opt(['', 'BOSP', 'Yayasan', 'Dana orang tua / SPP', 'Donatur / Infaq', 'Lainnya'], p.sumber_dana || '')}</select>`)}</form>`,
    foot: `<button class="btn btn-ghost" data-close>Batal</button><button class="btn btn-gold" id="pf-ok">${ic('save')} Simpan</button>` });
  $('#pf-ok', m).onclick = async e => { const d = formObj($('#pf', m)); d.id = p.id; d.dokumen_id = r.dokumen.id; if (await run(e.target, () => API.call('rktProgramSave', d))) { m.close(); reload('program'); } };
}

function rktLaporForm(r, p, reload) {
  const m = modal({ title: 'Laporan Pelaksanaan Program', body: `<p class="small muted" style="margin-top:0"><b>${esc(p.kegiatan)}</b> · ${rktBulanTeks(p.bulan)}</p><form class="form" id="lf">
    ${field('Status', `<select name="status">${opt(['Belum', 'Berjalan', 'Selesai'], p.status || 'Belum')}</select>`)}
    ${field('Catatan pelaksanaan', `<textarea name="catatan" style="min-height:70px" placeholder="mis. Terlaksana 12 kali, 45 murid mengikuti">${esc(p.catatan || '')}</textarea>`)}
    ${field('Bukti (foto / laporan)', '<input type="file" id="lf-f" accept="image/*,.pdf,.doc,.docx">', p.bukti_url ? 'Sudah ada bukti; unggah lagi untuk mengganti.' : 'Opsional, maks 5 MB.')}</form>`,
    foot: `<button class="btn btn-ghost" data-close>Batal</button><button class="btn btn-gold" id="lf-ok">${ic('save')} Simpan Laporan</button>` });
  $('#lf-ok', m).onclick = async e => {
    const d = formObj($('#lf', m)); const f = $('#lf-f', m).files[0];
    if (f) { d.file = await fileToB64(f).catch(x => { toast(x.message, 'error'); return null; }); if (!d.file) return; }
    Object.assign(d, { id: p.id, dokumen_id: r.dokumen.id, hanya_lapor: true });
    if (await run(e.target, () => API.call('rktProgramSave', d))) { m.close(); reload('program'); }
  };
}

function rktAiProgram(r, reload) {
  const m = modal({ title: 'Usulan Program dari Perencanaan Berbasis Data', wide: true, body: `<p class="small muted" style="margin-top:0">AI membaca tabel PBD di tab <b>Isi Dokumen</b> (indikator, akar masalah, rencana benahi), lalu mengusulkan program. Pilih yang sesuai, lalu lengkapi penanggung jawab dan biayanya.</p>
    ${field('Petunjuk tambahan (opsional)', '<textarea id="ai-p" style="min-height:60px" placeholder="mis. Fokus pada numerasi dan iklim keamanan; anggaran terbatas"></textarea>')}
    <div id="ai-out" class="mt"></div>`, foot: `<button class="btn btn-ghost" data-close>Tutup</button><button class="btn btn-outline" id="ai-go">${ic('auto_awesome')} Buat Usulan</button><button class="btn btn-gold" id="ai-add" hidden>${ic('playlist_add')} Tambahkan yang Dipilih</button>` });
  let items = [];
  $('#ai-go', m).onclick = async e => {
    const res = await run(e.target, () => API.call('rktAi', { id: r.dokumen.id, jenis: 'program', teks: $('#ai-p', m).value }));
    if (!res) return; items = res.items || [];
    $('#ai-out', m).innerHTML = items.length ? `<div class="stack">${items.map((x, i) => `<label class="card card-pad row" style="gap:10px;align-items:flex-start;cursor:pointer"><input type="checkbox" data-i="${i}" checked style="margin-top:4px"><div><b>${esc(x.kegiatan)}</b> <span class="badge b-gray">${esc(x.bidang)}</span><div class="small muted">Menjawab: ${esc(x.masalah)} · Sasaran: ${esc(x.sasaran)}</div><div class="small">Indikator: ${esc(x.indikator)} · ${rktBulanTeks(x.bulan.join(','))}</div></div></label>`).join('')}</div>` : '<p class="muted">AI tidak memberi usulan. Lengkapi tabel PBD lalu coba lagi.</p>';
    $('#ai-add', m).hidden = !items.length;
  };
  $('#ai-add', m).onclick = async e => {
    const pilih = $$('[data-i]', m).filter(c => c.checked).map(c => items[Number(c.dataset.i)]);
    if (!pilih.length) return toast('Pilih minimal satu usulan.', 'error');
    const ok = await run(e.target, async () => { for (const x of pilih) await API.call('rktProgramSave', Object.assign({ dokumen_id: r.dokumen.id }, x)); return { message: pilih.length + ' program ditambahkan. Lengkapi penanggung jawab dan biayanya.' }; });
    if (ok) { m.close(); reload('program'); }
  };
}

function rktTabDokumen(box, r, reload) {
  const I = r.dokumen.isi || {}, edit = r.bisa_ubah, dis = edit ? '' : 'disabled';
  const ta = (k, label, hint, ai) => field(label, `<textarea name="${k}" ${dis} style="min-height:110px">${esc(I[k] || '')}</textarea>${edit && ai ? `<button type="button" class="btn btn-sm btn-outline mt" data-ai="${k}">${ic('auto_awesome')} Bantu tulis AI</button>` : ''}`, hint, 'full');
  const pbd = (I.pbd && I.pbd.length ? I.pbd : [['', '', '', '', '']]);
  const data = I.data || [];
  box.innerHTML = `<form id="rkt-f" class="stack">
    <div class="card card-pad"><h3 class="mb">${ic('looks_one', 'fill')} BAB I · Pendahuluan</h3><div class="form">
      ${ta('latar', 'A. Latar belakang', 'Mengapa sekolah menyusun RKT ini dan hubungannya dengan Rapor Pendidikan.', true)}
      ${field('B. Dasar hukum', `<textarea name="dasar_hukum" ${dis} style="min-height:110px">${esc(I.dasar_hukum || '')}</textarea>`, 'Satu peraturan per baris. Ganti tanda [isi: …] dengan nomor peraturan yang berlaku.', 'full')}
      ${ta('tujuan', 'C. Tujuan', '', true)}</div></div>
    <div class="card card-pad"><h3 class="mb">${ic('looks_two', 'fill')} BAB II · Profil Sekolah</h3><div class="form g2">
      ${field('Visi', `<textarea name="visi" ${dis} style="min-height:60px">${esc(I.visi || '')}</textarea>`, 'Diambil otomatis dari KSP bila sudah ada.', 'full')}
      ${field('Misi', `<textarea name="misi" ${dis} style="min-height:90px">${esc(I.misi || '')}</textarea>`, 'Satu misi per baris.', 'full')}
      ${ta('profil', 'Gambaran umum sekolah', '', true)}
      ${field('Data sekolah', `<table class="tbl" id="rkt-data"><tbody>${data.map(x => `<tr><td style="width:55%"><input type="text" value="${esc(x[0])}" ${dis}></td><td><input type="text" value="${esc(x[1])}" ${dis}></td></tr>`).join('')}</tbody></table>${edit ? `<button type="button" class="btn btn-sm btn-ghost mt" id="add-data">${ic('add')} Tambah baris</button>` : ''}`, 'Angka murid, rombel, dan pegawai diisi otomatis dari NISMS saat RKT dibuat. Periksa kembali.', 'full')}
      ${ta('rapor', 'Ringkasan hasil Rapor Pendidikan', 'Tulis capaian utama: literasi, numerasi, karakter, iklim keamanan, iklim kebinekaan, dan lainnya.', true)}</div></div>
    <div class="card card-pad"><h3 class="mb">${ic('looks_3', 'fill')} BAB III · Perencanaan Berbasis Data (PBD)</h3>
      <p class="small muted" style="margin-top:0">Identifikasi indikator Rapor Pendidikan yang masih rendah → refleksi akar masalahnya → rencana benahi. Tabel ini menjadi dasar <b>Usulan AI</b> program kerja.</p>
      <div class="tbl-wrap"><table class="tbl" id="rkt-pbd"><thead><tr><th>Indikator</th><th style="width:11%">Capaian</th><th style="width:13%">Kategori</th><th>Akar masalah</th><th>Rencana benahi</th>${edit ? '<th></th>' : ''}</tr></thead><tbody>
      ${pbd.map(x => rktPbdRow(x, edit)).join('')}</tbody></table></div>${edit ? `<button type="button" class="btn btn-sm btn-ghost mt" id="add-pbd">${ic('add')} Tambah indikator</button>` : ''}</div>
    <div class="card card-pad"><h3 class="mb">${ic('looks_4', 'fill')} BAB IV · Program Kerja & BAB V · Jadwal</h3><p class="small muted" style="margin:0">Disusun di tab <b>Program Kerja</b>; jadwal tahunan tersusun otomatis dari bulan pelaksanaan tiap program.</p></div>
    <div class="card card-pad"><h3 class="mb">${ic('looks_5', 'fill')} BAB VI · Penutup</h3><div class="form">${ta('penutup', 'Penutup', '', true)}</div></div>
    ${edit ? `<div class="sticky-save"><button type="button" class="btn btn-gold" id="rkt-simpan">${ic('save')} Simpan Isi Dokumen</button></div>` : ''}</form>`;
  if (!edit) return;
  const f = $('#rkt-f');
  $('#add-pbd').onclick = () => $('#rkt-pbd tbody').insertAdjacentHTML('beforeend', rktPbdRow(['', '', '', '', ''], true));
  $('#add-data').onclick = () => $('#rkt-data tbody').insertAdjacentHTML('beforeend', '<tr><td><input type="text"></td><td><input type="text"></td></tr>');
  f.onclick = async e => {
    const rm = e.target.closest('[data-rm]'); if (rm) { rm.closest('tr').remove(); S.viewDirty = true; }
    const ai = e.target.closest('[data-ai]');
    if (ai) { const t = $(`[name="${ai.dataset.ai}"]`, f); const res = await run(ai, () => API.call('rktAi', { id: r.dokumen.id, kode: ai.dataset.ai, teks: t.value })); if (res && res.teks) { t.value = res.teks; S.viewDirty = true; toast('Draf AI siap. Periksa dan lengkapi tanda [isi: …], lalu Simpan.'); } }
  };
  $('#rkt-simpan').onclick = async e => {
    const o = formObj(f);
    const isi = { latar: o.latar, dasar_hukum: o.dasar_hukum, tujuan: o.tujuan, visi: o.visi, misi: o.misi, profil: o.profil, rapor: o.rapor, penutup: o.penutup,
      data: $$('#rkt-data tbody tr').map(tr => $$('input', tr).map(x => x.value.trim())).filter(x => x[0]),
      pbd: $$('#rkt-pbd tbody tr').map(tr => $$('textarea, select', tr).map(x => x.value.trim())).filter(x => x.some(Boolean)) };
    if (await run(e.target, () => API.call('rktSave', { id: r.dokumen.id, isi }))) reload('dokumen');
  };
}
function rktPbdRow(x, edit) {
  const d = edit ? '' : 'disabled';
  return `<tr><td><textarea ${d} rows="2" placeholder="mis. Kemampuan numerasi">${esc(x[0])}</textarea></td><td><textarea ${d} rows="2" placeholder="mis. 58">${esc(x[1])}</textarea></td>
    <td><select ${d}>${opt(['', 'Baik', 'Sedang', 'Kurang'], x[2] || '')}</select></td><td><textarea ${d} rows="2">${esc(x[3])}</textarea></td><td><textarea ${d} rows="2">${esc(x[4])}</textarea></td>${edit ? `<td><button type="button" class="btn btn-ghost btn-icon btn-sm" data-rm title="Hapus baris">${ic('close')}</button></td>` : ''}</tr>`;
}

function rktTabJadwal(box, r) {
  const prog = r.program;
  box.innerHTML = `<div class="card"><div class="card-head"><h3>${ic('calendar_view_month', 'fill')} Jadwal Kegiatan Tahunan · TA ${esc(r.tahun_ajaran)}</h3><span class="small muted">Diambil dari bulan pelaksanaan setiap program</span></div>
    ${prog.length ? `<div class="tbl-wrap"><table class="tbl rkt-gantt"><thead><tr><th>Program / kegiatan</th><th>PJ</th>${RKT_BULAN_TA.map(b => `<th class="c">${RKT_BLN[b]}</th>`).join('')}</tr></thead><tbody>
      ${prog.map(p => { const bl = String(p.bulan || '').split(',').map(Number); return `<tr><td><b>${esc(p.kegiatan)}</b><span class="sub">${esc(p.bidang || '')}</span></td><td class="small">${esc(p.pj_nama || '—')}</td>${RKT_BULAN_TA.map(b => `<td class="c">${bl.includes(b) ? `<span class="g-on ${p.status === 'Selesai' ? 'done' : ''}"></span>` : ''}</td>`).join('')}</tr>`; }).join('')}
    </tbody></table></div>` : `<div class="card-body">${emptyState('calendar_month', 'Belum ada program', 'Tambahkan program di tab Program Kerja.')}</div>`}</div>`;
}

function rktTabRapat(box, r, ta) {
  const admin = hasRole(...RAPAT_ADMIN_ROLES);
  box.innerHTML = `<div class="card"><div class="card-head"><h3>${ic('groups', 'fill')} Rapat Penyusunan RKT & Bukti Fisik</h3>${admin ? `<button class="btn btn-sm btn-gold" id="rp-add">${ic('add')} Buat Rapat RKT</button>` : ''}</div><div class="card-body">
    <p class="small muted" style="margin-top:0">Bukti untuk akreditasi: SK Tim Pengembang Sekolah (menu Surat Keputusan), undangan, daftar hadir, notulen, dokumentasi foto, dan berita acara pengesahan. Semuanya dicetak dari halaman rapat.</p>
    ${r.rapat.length ? `<div class="stack">${r.rapat.map(x => `<a class="akr-row" href="#/rapat/${x.id}" style="text-decoration:none;color:inherit"><div class="akr-st ${x.ada_notulen ? 'hijau' : 'kuning'}">${ic(x.ada_notulen ? 'check' : 'schedule')}</div><div style="flex:1"><b>${esc(x.judul)}</b><div class="small muted">${tgl(x.tanggal)} · ${x.ada_notulen ? 'notulen sudah diisi' : 'notulen belum diisi'}</div></div>${badge(x.status)}</a>`).join('')}</div>` : emptyState('event_busy', 'Belum ada rapat RKT', 'Buat rapat untuk mencetak undangan, daftar hadir, notulen, dan berita acara.')}</div></div>`;
  const b = $('#rp-add'); if (b) b.onclick = () => rapatForm({ jenis: 'RKT', judul: 'Rapat Penyusunan Rencana Kerja Tahunan (RKT) Tahun Ajaran ' + ta, tahun_ajaran: ta });
}

/* ---------------- RAPAT ---------------- */
Pages.rapatList = async function () {
  const unitId = unitParam() !== 'ALL' ? unitParam() : S.user.unit_id;
  const admin = hasRole(...RAPAT_ADMIN_ROLES);
  $('#view').innerHTML = pageHead('Mutu', 'Rapat & Notulen', 'Undangan, daftar hadir, notulen, dokumentasi, dan berita acara rapat', admin ? `<button class="btn btn-gold" id="rp-add">${ic('add')} Buat Rapat</button>` : '') + `<div class="card" id="rp-t">${skeleton(2)}</div>`;
  const r = await API.call('rapatList', { unit_id: unitId });
  dataTable($('#rp-t'), { rows: r.items, exportName: 'daftar-rapat', empty: 'Belum ada rapat.', filters: [{ key: 'jenis', label: 'Semua jenis', options: Object.keys(r.jenis).map(k => ({ v: k, l: r.jenis[k] })) }],
    columns: [{ key: 'tanggal', label: 'Tanggal', render: x => `<a href="#/rapat/${x.id}"><b class="nowrap">${tgl(x.tanggal)}</b></a><span class="sub">${esc(x.jam_mulai || '')}</span>` },
      { key: 'judul', label: 'Rapat', render: x => `<a href="#/rapat/${x.id}"><b>${esc(x.judul)}</b></a><span class="sub">${esc(x.jenis_nama)} · ${esc(x.tempat || '-')}</span>` },
      { key: 'peserta', label: 'Peserta' }, { key: 'notulis_nama', label: 'Notulis' },
      { key: 'status', label: 'Status', render: x => badge(x.status) + (x.ada_notulen ? '' : '<span class="sub">notulen belum diisi</span>') },
      { key: 'go', label: '', noExport: true, render: x => `<a class="btn btn-sm btn-outline" href="#/rapat/${x.id}">Buka ${ic('chevron_right')}</a>` }] });
  const b = $('#rp-add'); if (b) b.onclick = () => rapatForm({ jenis: 'KERJA', tahun_ajaran: S.periode.tahun_ajaran });
};

function rapatJenisOpts(sel) { return Object.entries({ RKT: 'Penyusunan RKT', KSP: 'Penyusunan KSP', RKAS: 'Penyusunan RKAS', REFLEKSI: 'Refleksi Rapor Pendidikan', KERJA: 'Rapat Kerja', LAIN: 'Rapat Lainnya' }).map(([k, v]) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${v}</option>`).join(''); }

function rapatForm(x) {
  const m = modal({ title: 'Buat Rapat', body: `<form class="form g2" id="rf">
    ${field('Jenis rapat', `<select name="jenis">${rapatJenisOpts(x.jenis)}</select>`)}${field('Tanggal *', `<input type="date" name="tanggal" value="${esc(todayISO())}">`)}
    ${field('Judul rapat *', `<input type="text" name="judul" value="${esc(x.judul || '')}" placeholder="mis. Rapat Kerja Awal Tahun Ajaran">`, '', 'full')}
    ${field('Jam mulai', '<input type="time" name="jam_mulai" value="08:00">')}${field('Jam selesai', '<input type="time" name="jam_selesai" value="11:00">')}
    ${field('Tempat', '<input type="text" name="tempat" placeholder="mis. Ruang guru">', '', 'full')}</form><p class="small muted">Peserta, agenda, dan notulen diisi di halaman berikutnya.</p>`,
    foot: `<button class="btn btn-ghost" data-close>Batal</button><button class="btn btn-gold" id="rf-ok">${ic('arrow_forward')} Lanjut</button>` });
  $('#rf-ok', m).onclick = async e => {
    const d = formObj($('#rf', m)); d.tahun_ajaran = x.tahun_ajaran || S.periode.tahun_ajaran; d.unit_id = unitParam() !== 'ALL' ? unitParam() : S.user.unit_id;
    if (d.jenis === 'RKT') d.agenda = 'Pemaparan hasil Rapor Pendidikan\nIdentifikasi masalah dan refleksi akar masalah\nPenyusunan program kerja dan penanggung jawab\nPenyusunan jadwal kegiatan tahunan';
    const r = await run(e.target, () => API.call('rapatSave', d)); if (r) { m.close(); go('/rapat/' + r.id); }
  };
}

Pages.rapat = async function (id) {
  const [r, peg] = await Promise.all([API.call('rapatGet', { id }), API.call('pegawaiList', { unit_id: unitParam() !== 'ALL' ? unitParam() : S.user.unit_id }).catch(() => ({ items: [] }))]);
  const x = r.item, N = x.notulen || {}, edit = r.bisa_ubah, nt = r.bisa_notulen;
  const pegs = (peg.items || []).filter(p => p.aktif !== 'N');
  const sel = x.peserta.map(p => p.id);
  const ba = ['RKT', 'KSP', 'RKAS'].includes(x.jenis);
  const dis = edit ? '' : 'disabled', ndis = nt ? '' : 'disabled';
  const cetak = [['rapat-undangan', 'mail', 'Undangan'], ['rapat-hadir', 'how_to_reg', 'Daftar Hadir'], ['rapat-notulen', 'description', 'Notulen'], ['rapat-foto', 'photo_library', 'Dokumentasi'], ...(ba ? [['rapat-ba', 'verified', 'Berita Acara']] : [])];
  $('#view').innerHTML = pageHead(esc(x.jenis_nama), esc(x.judul), `${tgl(x.tanggal)} ${esc(x.jam_mulai || '')}${x.jam_selesai ? '–' + esc(x.jam_selesai) : ''} · ${esc(x.tempat || '-')} · ${badge(x.status)}`,
    `<a class="btn btn-ghost" href="#/rapat">${ic('arrow_back')} Daftar Rapat</a>${edit ? `<button class="btn btn-outline" id="rp-und">${ic('forward_to_inbox')} Kirim Undangan${x.diundang_at ? ' Ulang' : ''}</button><button class="btn btn-ghost btn-icon" id="rp-del" title="Hapus rapat">${ic('delete')}</button>` : ''}`) +
  `<div class="card card-pad mb"><div class="row wrap" style="gap:8px;align-items:center"><b class="small">${ic('print')} Cetak bukti:</b>${cetak.map(c => `<a class="btn btn-sm btn-navy" href="#/cetak/${c[0]}/${x.id}">${ic(c[1])} ${c[2]}</a>`).join('')}</div>
    <p class="small muted" style="margin:8px 0 0">Cetak di kertas berkop, lalu tandatangani dengan pulpen dan beri stempel. Daftar hadir ditandatangani peserta saat rapat.${x.diundang_at ? ' Undangan terkirim ' + tgl(x.diundang_at, true) + '.' : ''}</p></div>
  <div class="grid g-2-1"><div class="stack">
    <div class="card"><div class="card-head"><h3>${ic('mail', 'fill')} Undangan & Peserta</h3></div><div class="card-body"><form class="form g2" id="rf">
      ${field('Jenis rapat', `<select name="jenis" ${dis}>${rapatJenisOpts(x.jenis)}</select>`)}${field('Nomor undangan', `<input type="text" name="nomor" value="${esc(x.nomor || '')}" ${dis}>`)}
      ${field('Judul rapat', `<input type="text" name="judul" value="${esc(x.judul)}" ${dis}>`, '', 'full')}
      ${field('Tanggal', `<input type="date" name="tanggal" value="${esc(x.tanggal)}" ${dis}>`)}${field('Tempat', `<input type="text" name="tempat" value="${esc(x.tempat || '')}" ${dis}>`)}
      ${field('Jam mulai', `<input type="time" name="jam_mulai" value="${esc(x.jam_mulai || '')}" ${dis}>`)}${field('Jam selesai', `<input type="time" name="jam_selesai" value="${esc(x.jam_selesai || '')}" ${dis}>`)}
      ${field('Agenda', `<textarea name="agenda" ${dis} style="min-height:90px">${esc(x.agenda || '')}</textarea>`, 'Satu agenda per baris.', 'full')}
      ${field('Pimpinan rapat', `<select name="pimpinan_id" ${dis}>${opt(pegs, x.pimpinan_id, 'id', 'nama', '— pilih —')}</select>`)}${field('Notulis', `<select name="notulis_id" ${dis}>${opt(pegs, x.notulis_id, 'id', 'nama', '— pilih —')}</select>`, 'Notulis dapat mengisi notulen.')}
      ${field('Peserta dari pegawai', `<div class="chips-select" style="max-height:200px;overflow:auto">${pegs.map(p => `<label><input type="checkbox" name="peserta_ids" data-multi value="${p.id}" ${sel.includes(p.id) ? 'checked' : ''} ${dis}>${esc(p.nama)}</label>`).join('')}</div>${edit ? `<button type="button" class="btn btn-sm btn-ghost mt" id="pilih-semua">${ic('select_all')} Pilih semua</button>` : ''}`, '', 'full')}
      ${field('Peserta dari luar', `<textarea name="peserta_lain" ${dis} style="min-height:60px" placeholder="Nama | Unsur, satu per baris. Contoh:&#10;Bapak Fulan | Ketua Komite">${esc(x.peserta_lain || '')}</textarea>`, 'mis. perwakilan yayasan, komite, orang tua.', 'full')}</form>
      ${edit ? `<button class="btn btn-gold mt" id="rf-ok">${ic('save')} Simpan Undangan & Peserta</button>` : ''}</div></div>
    <div class="card"><div class="card-head"><h3>${ic('edit_note', 'fill')} Notulen</h3></div><div class="card-body"><form class="form" id="nf">
      ${nt ? `<details class="mb"><summary class="small" style="cursor:pointer"><b>${ic('auto_awesome')} Punya catatan kasar? Rapikan dengan AI</b></summary><div class="mt">${field('Catatan kasar rapat', '<textarea id="nf-kasar" style="min-height:110px" placeholder="Tulis apa adanya: siapa bicara apa, keputusan, PJ, tenggat…"></textarea>')}<button type="button" class="btn btn-sm btn-outline mt" id="nf-ai">${ic('auto_awesome')} Rapikan jadi notulen</button></div></details>` : ''}
      ${field('A. Pembukaan', `<textarea name="pembukaan" ${ndis} style="min-height:60px" placeholder="Rapat dibuka pukul … oleh … dengan basmalah dan tilawah.">${esc(N.pembukaan || '')}</textarea>`)}
      ${field('B. Pembahasan', `<textarea name="pembahasan" ${ndis} style="min-height:130px" placeholder="Satu butir pembahasan per baris">${esc((N.pembahasan || []).join('\n'))}</textarea>`, 'Satu butir per baris.')}
      ${field('C. Keputusan & tindak lanjut', `<table class="tbl" id="nf-kp"><thead><tr><th>Keputusan / tindak lanjut</th><th style="width:24%">Penanggung jawab</th><th style="width:18%">Batas waktu</th>${nt ? '<th></th>' : ''}</tr></thead><tbody>${(N.keputusan && N.keputusan.length ? N.keputusan : [['', '', '']]).map(k => rapatKpRow(k, nt)).join('')}</tbody></table>${nt ? `<button type="button" class="btn btn-sm btn-ghost mt" id="nf-addk">${ic('add')} Tambah baris</button>` : ''}`)}
      ${field('D. Penutup', `<textarea name="penutup" ${ndis} style="min-height:50px" placeholder="Rapat ditutup pukul … dengan doa kafaratul majelis.">${esc(N.penutup || '')}</textarea>`)}</form>
      ${nt ? `<button class="btn btn-gold mt" id="nf-ok">${ic('save')} Simpan Notulen</button>` : ''}</div></div>
  </div><div class="stack">
    <div class="card"><div class="card-head"><h3>${ic('photo_library', 'fill')} Dokumentasi Foto</h3><span class="small muted">${x.foto.length}/8</span></div><div class="card-body">
      ${x.foto.length ? `<div class="rp-foto">${x.foto.map((f, i) => `<figure><a href="${esc(f.url)}" target="_blank" rel="noopener"><img src="https://drive.google.com/thumbnail?id=${esc(f.id)}&sz=w400" alt="" loading="lazy"></a><figcaption>${esc(f.ket || '')}</figcaption>${nt ? `<button class="btn btn-ghost btn-icon btn-sm" data-fdel="${i}" title="Hapus">${ic('delete')}</button>` : ''}</figure>`).join('')}</div>` : '<p class="small muted">Belum ada foto. Foto suasana diskusi lebih kuat sebagai bukti daripada foto bersama.</p>'}
      ${nt && x.foto.length < 8 ? `<div class="form mt">${field('Tambah foto', '<input type="file" id="fo-f" accept="image/*">')}${field('Keterangan', '<input type="text" id="fo-k" placeholder="mis. Kepala Sekolah memaparkan Rapor Pendidikan">')}</div><button class="btn btn-sm btn-outline mt" id="fo-ok">${ic('add_a_photo')} Unggah Foto</button>` : ''}</div></div>
    <div class="card"><div class="card-head"><h3>${ic('group', 'fill')} Peserta (${x.peserta.length + x.peserta_luar.length})</h3></div><div class="card-body small">${x.peserta.concat(x.peserta_luar).map(p => `<div>${esc(p.nama)} <span class="muted">${esc(p.jabatan || '')}</span></div>`).join('') || '<span class="muted">Belum ada peserta.</span>'}</div></div>
  </div></div>`;
  const reload = async () => { await API.call('rapatGet', { id }, { fresh: true }); S.viewDirty = false; Pages.rapat(id); };
  const on = (s, f) => { const b = $(s); if (b) b.onclick = f; };
  const notulen = () => { const o = formObj($('#nf')); return { pembukaan: o.pembukaan, pembahasan: String(o.pembahasan || '').split('\n').map(s => s.trim()).filter(Boolean), keputusan: $$('#nf-kp tbody tr').map(tr => $$('input', tr).map(i => i.value.trim())).filter(k => k[0]), penutup: o.penutup }; };
  on('#pilih-semua', () => $$('[name=peserta_ids]').forEach(c => { c.checked = true; }));
  on('#rf-ok', async e => { const d = formObj($('#rf')); d.id = id; if (await run(e.target, () => API.call('rapatSave', d))) reload(); });
  on('#nf-ok', async e => { if (await run(e.target, () => API.call('rapatSave', Object.assign(edit ? formObj($('#rf')) : {}, { id, notulen: notulen() })))) reload(); });
  on('#nf-addk', () => $('#nf-kp tbody').insertAdjacentHTML('beforeend', rapatKpRow(['', '', ''], true)));
  on('#nf-ai', async e => {
    const res = await run(e.target, () => API.call('rapatAi', { id, teks: $('#nf-kasar').value })); if (!res) return;
    const n = res.notulen; $('[name=pembukaan]').value = n.pembukaan; $('[name=pembahasan]').value = n.pembahasan.join('\n'); $('[name=penutup]').value = n.penutup;
    $('#nf-kp tbody').innerHTML = (n.keputusan.length ? n.keputusan : [['', '', '']]).map(k => rapatKpRow(k, true)).join(''); S.viewDirty = true;
    toast('Notulen dirapikan. Periksa isinya lalu klik Simpan Notulen.');
  });
  on('#rp-und', async e => { if (await confirmBox('Kirim undangan ke semua peserta (notifikasi dan email)? Simpan dulu bila Anda baru mengubah peserta.', { ok: 'Kirim' }) && await run(e.target, () => API.call('rapatUndang', { id }))) reload(); });
  on('#rp-del', async e => { if (await confirmBox('Hapus rapat ini beserta notulen dan fotonya?', { ok: 'Hapus', danger: true }) && await run(e.currentTarget, () => API.call('rapatDelete', { id }))) go('/rapat'); });
  on('#fo-ok', async e => {
    const f = $('#fo-f').files[0]; if (!f) return toast('Pilih foto.', 'error');
    const file = await fileToB64(f).catch(err => { toast(err.message, 'error'); return null; }); if (!file) return;
    if (await run(e.target, () => API.call('rapatFoto', { id, file, ket: $('#fo-k').value }))) reload();
  });
  $$('[data-fdel]').forEach(b => b.onclick = async () => { if (await confirmBox('Hapus foto ini?', { ok: 'Hapus', danger: true }) && await run(b, () => API.call('rapatFotoHapus', { id, idx: b.dataset.fdel }))) reload(); });
  $('#nf').addEventListener('click', e => { const rm = e.target.closest('[data-krm]'); if (rm) rm.closest('tr').remove(); });
};
function rapatKpRow(k, edit) { const d = edit ? '' : 'disabled'; return `<tr><td><input type="text" value="${esc(k[0] || '')}" ${d}></td><td><input type="text" value="${esc(k[1] || '')}" ${d}></td><td><input type="text" value="${esc(k[2] || '')}" ${d}></td>${edit ? `<td><button type="button" class="btn btn-ghost btn-icon btn-sm" data-krm title="Hapus">${ic('close')}</button></td>` : ''}</tr>`; }

/* ---------------- CETAK ---------------- */
const rktParas = t => String(t || '').split(/\n+/).map(s => s.trim()).filter(Boolean).map(s => `<p style="text-align:justify">${esc(s)}</p>`).join('') || '<p><i>[belum diisi]</i></p>';
const rktOl = t => { const l = String(t || '').split('\n').map(s => s.trim()).filter(Boolean); return l.length ? `<ol>${l.map(s => `<li>${esc(s)}</li>`).join('')}</ol>` : '<p><i>[belum diisi]</i></p>'; };

function rktBody(r, mode) {
  const I = r.dokumen.isi || {}, P = r.program, ta = r.tahun_ajaran;
  const tocAdd = (id, lvl, txt) => mode === 'pdf' ? `data-toc="${lvl}" id="${id}" data-toc-t="${esc(txt)}"` : '';
  const bab = (i, judul, extra = '') => `<div class="hal-baru c b judul-bab" ${tocAdd('t-b' + i, 1, 'BAB ' + RKT_ROMAWI[i] + ' ' + judul)} ${extra}>BAB ${RKT_ROMAWI[i]}<br>${esc(judul)}</div>`;
  const out = [];
  out.push(`<div class="sampul"><div class="s-top">${esc(r.yayasan.toUpperCase())}</div><img class="s-logo" src="${new URL('assets/logo-mark.png', location.href).href}" alt="">
    <div class="s-judul">RENCANA KERJA TAHUNAN</div><div class="s-nama">${esc(r.unit.nama.toUpperCase())}</div><div class="s-sub">Disusun berdasarkan Perencanaan Berbasis Data (Rapor Pendidikan)</div>
    <div class="s-ta">TAHUN AJARAN ${esc(ta)}</div><div class="s-foot">${esc(r.unit.alamat || '')}${r.kota ? '<br>' + esc(r.kota) : ''}</div></div>`);
  out.push(`<div class="hal-baru c b judul-bab" ${tocAdd('t-sah', 1, 'Lembar Pengesahan')} data-hal="romawi">LEMBAR PENGESAHAN</div>
    <p style="text-align:justify">Rencana Kerja Tahunan ${esc(r.unit.nama)} Tahun Ajaran ${esc(ta)} telah disusun oleh Tim Pengembang Sekolah berdasarkan Perencanaan Berbasis Data dan ${r.dokumen.status === 'Disahkan' ? 'disahkan' : 'diajukan untuk disahkan'} sebagai pedoman penyusunan RKAS serta pelaksanaan kegiatan sekolah.</p>
    <div class="ttd-dua"><div data-ttd="ky"></div><div data-ttd="ks"></div></div>`);
  if (mode === 'pdf') out.push(`<div class="hal-baru c b judul-bab">DAFTAR ISI</div><div class="toc-list" data-toc-list></div>`);
  out.push(bab(0, 'PENDAHULUAN', 'data-hal="arab"') + `<div class="sub-h" ${tocAdd('t-latar', 2, 'A. Latar Belakang')}>A. Latar Belakang</div>${rktParas(I.latar)}
    <div class="sub-h" ${tocAdd('t-dasar', 2, 'B. Dasar Hukum')}>B. Dasar Hukum</div>${rktOl(I.dasar_hukum)}<div class="sub-h" ${tocAdd('t-tuj', 2, 'C. Tujuan')}>C. Tujuan</div>${rktParas(I.tujuan)}`);
  out.push(bab(1, 'PROFIL SEKOLAH') + `<div class="sub-h">A. Visi</div><p class="c b i">${esc(I.visi || '[belum diisi]')}</p><div class="sub-h">B. Misi</div>${rktOl(I.misi)}
    <div class="sub-h">C. Gambaran Umum</div>${rktParas(I.profil)}${(I.data || []).length ? `<table class="bord"><tbody>${I.data.map(d => `<tr><td style="width:60%">${esc(d[0])}</td><td>${esc(d[1] || '')}</td></tr>`).join('')}</tbody></table>` : ''}
    <div class="sub-h">D. Hasil Rapor Pendidikan</div>${rktParas(I.rapor)}`);
  const pbd = (I.pbd || []).filter(x => x.some(Boolean));
  out.push(bab(2, 'PERENCANAAN BERBASIS DATA') + `<p style="text-align:justify">Analisis dilakukan dengan tahapan Identifikasi, Refleksi, dan Benahi terhadap indikator Rapor Pendidikan.</p>
    <table class="bord"><thead><tr><th style="width:5%">No</th><th>Indikator</th><th style="width:10%">Capaian</th><th style="width:11%">Kategori</th><th>Akar masalah</th><th>Rencana benahi</th></tr></thead><tbody>${pbd.length ? pbd.map((x, i) => `<tr><td class="c">${i + 1}</td>${x.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('') : '<tr><td colspan="6" class="c"><i>[belum diisi]</i></td></tr>'}</tbody></table>`);
  const grup = r.bidang_list.map(b => ({ b, items: P.filter(p => (p.bidang || 'Lainnya') === b) })).filter(g => g.items.length);
  let no = 0;
  out.push(bab(3, 'PROGRAM KERJA') + `<table class="bord kecil"><thead><tr><th style="width:4%">No</th><th>Program / kegiatan</th><th>Sasaran</th><th>Indikator keberhasilan</th><th style="width:14%">Penanggung jawab</th><th style="width:12%">Biaya (Rp)</th></tr></thead><tbody>
    ${grup.map(g => `<tr><td colspan="6" class="b" style="background:#eef3f9">${esc(g.b)}</td></tr>${g.items.map(p => `<tr><td class="c">${++no}</td><td>${esc(p.kegiatan)}${p.masalah ? `<br><i>Menjawab: ${esc(p.masalah)}</i>` : ''}</td><td>${esc(p.sasaran || '')}</td><td>${esc(p.indikator || '')}</td><td>${esc(p.pj_nama || '')}</td><td class="r">${p.biaya ? (Number(p.biaya)).toLocaleString('id-ID') : '-'}${p.sumber_dana ? '<br>' + esc(p.sumber_dana) : ''}</td></tr>`).join('')}`).join('') || '<tr><td colspan="6" class="c"><i>[belum ada program]</i></td></tr>'}
    <tr><td colspan="5" class="r b">Jumlah</td><td class="r b">${P.reduce((a, p) => a + (Number(p.biaya) || 0), 0).toLocaleString('id-ID')}</td></tr></tbody></table>`);
  out.push(bab(4, 'JADWAL KEGIATAN TAHUNAN') + `<table class="bord kecil"><thead><tr><th style="width:4%">No</th><th>Program / kegiatan</th>${RKT_BULAN_TA.map(b => `<th style="width:5%">${RKT_BLN[b]}</th>`).join('')}</tr></thead><tbody>
    ${P.map((p, i) => { const bl = String(p.bulan || '').split(',').map(Number); return `<tr><td class="c">${i + 1}</td><td>${esc(p.kegiatan)}</td>${RKT_BULAN_TA.map(b => `<td class="c" ${bl.includes(b) ? 'style="background:#cfdcec"' : ''}>${bl.includes(b) ? '●' : ''}</td>`).join('')}</tr>`; }).join('') || '<tr><td colspan="14" class="c"><i>[belum ada program]</i></td></tr>'}</tbody></table>`);
  out.push(bab(5, 'PENUTUP') + rktParas(I.penutup));
  return out;
}

RENDER.rkt = async function (id) {
  const [unitId, taK] = decodeURIComponent(id).split('~');
  const r = await API.call('rktGet', { unit_id: unitId, tahun_ajaran: (taK || '').replace('-', '/') }, { fresh: true });
  if (!r.dokumen) throw new Error('RKT belum disusun.');
  const sah = r.dokumen.status === 'Disahkan';
  const aset = sah ? await API.call('dokAset', { ttd: [r.ks_id, r.ky_id].filter(Boolean), stempel: ['YAYASAN', r.unit.id] }) : { ttd: {}, stempel: {} };
  const tglSah = sah ? tgl(String(r.dokumen.disahkan_at).substring(0, 10)) : '……………';
  let h = rktBody(r, 'pdf').join('\n');
  h = h.replace('<div data-ttd="ky"></div>', ttdBlock({ atas: ['Mengesahkan,'], jabatan: 'Ketua ' + r.yayasan + ',', nama: r.ky_nama, ttd: aset.ttd[r.ky_id], cap: aset.stempel.YAYASAN, kiri: true }))
    .replace('<div data-ttd="ks"></div>', ttdBlock({ atas: [(r.kota ? esc(r.kota) + ', ' : '') + tglSah], jabatan: 'Kepala ' + r.unit.nama + ',', nama: r.ks_nama, ttd: aset.ttd[r.ks_id], cap: aset.stempel[r.unit.id] }));
  return { judul: 'RKT ' + r.unit.nama + ' ' + r.tahun_ajaran, html: h, draf: sah ? '' : 'DRAF', paginate: { nomor: true, toc: true } };
};

function rktWordHtml(r) {
  const css = 'font-family:"Times New Roman";font-size:12pt;line-height:1.5';
  const td = (t, w) => `<td style="width:50%;text-align:center;vertical-align:top">${t}<br><b>${esc(w[0])}</b><br><br><br><br><b><u>${esc(w[1] || '……………………')}</u></b></td>`;
  const box = document.createElement('div');
  box.innerHTML = rktBody(r, 'word').join('\n').replace('<div class="ttd-dua"><div data-ttd="ky"></div><div data-ttd="ks"></div></div>',
    `<table style="width:100%;margin-top:24pt;border:none"><tr>${td('Mengesahkan,', ['Ketua ' + r.yayasan, r.ky_nama])}${td(esc(r.kota || ''), ['Kepala ' + r.unit.nama, r.ks_nama])}</tr></table>`);
  $$('.sampul', box).forEach(s => { s.outerHTML = `<p style="text-align:center"><b>${esc(r.yayasan.toUpperCase())}</b></p><p style="text-align:center"><img src="${new URL('assets/logo-mark.png', location.href).href}" width="170"></p><p style="text-align:center;font-size:20pt"><b>RENCANA KERJA TAHUNAN</b></p><p style="text-align:center;font-size:16pt"><b>${esc(r.unit.nama.toUpperCase())}</b></p><p style="text-align:center;font-size:14pt"><b>TAHUN AJARAN ${esc(r.tahun_ajaran)}</b></p>`; });
  $$('.judul-bab', box).forEach(x => { const hh = document.createElement('h1'); hh.innerHTML = x.innerHTML; hh.setAttribute('style', 'text-align:center;font-size:14pt;font-family:"Times New Roman";page-break-before:always'); x.replaceWith(hh); });
  $$('.sub-h', box).forEach(x => { const hh = document.createElement('h2'); hh.textContent = x.textContent; hh.setAttribute('style', 'font-size:12pt;font-family:"Times New Roman"'); x.replaceWith(hh); });
  $$('table.bord', box).forEach(t => { t.setAttribute('style', 'border-collapse:collapse;width:100%'); $$('td,th', t).forEach(c => c.setAttribute('style', (c.getAttribute('style') || '') + ';border:1px solid #000;padding:4px;font-size:10pt;vertical-align:top')); });
  return `<div style='${css}'>${box.innerHTML}</div>`;
}

/* Kepala surat rapat */
function rapatJudul(x, r, judul) { return `<div class="c b" style="font-size:13pt">${judul}</div><div class="c b">${esc(x.judul.toUpperCase())}</div><div class="c b" style="margin-bottom:10pt">${esc(r.unit.nama.toUpperCase())}</div>`; }
function rapatWaktu(x) { return tgl(x.tanggal) + (x.jam_mulai ? ', pukul ' + esc(x.jam_mulai) + (x.jam_selesai ? '–' + esc(x.jam_selesai) : '') + ' WIB' : ''); }
async function rapatData(id) { return API.call('rapatGet', { id }, { fresh: true }); }

RENDER['rapat-undangan'] = async function (id) {
  const r = await rapatData(id), x = r.item;
  const ag = String(x.agenda || '').split('\n').map(s => s.trim()).filter(Boolean);
  const kv = rows => `<table style="width:100%;table-layout:fixed;border-collapse:collapse"><colgroup><col style="width:24%"><col style="width:3%"><col></colgroup><tbody>${rows.map(r => `<tr><td style="vertical-align:top;padding:1px 0">${r[0]}</td><td style="vertical-align:top">:</td><td style="vertical-align:top">${r[1]}</td></tr>`).join('')}</tbody></table>`;
  const h = `<p class="r" style="margin:0 0 6pt">${r.kota ? esc(r.kota) + ', ' : ''}${tgl(String(x.diundang_at || todayISO()).substring(0, 10))}</p>${kv([['Nomor', esc(x.nomor || '')], ['Lampiran', '1 (satu) lembar'], ['Perihal', '<b>Undangan ' + esc(x.judul) + '</b>']])}
    <p style="margin-top:12pt">Kepada Yth.<br>Bapak/Ibu peserta rapat<br>(daftar terlampir)<br>di tempat</p>
    <p><i>Assalamu'alaikum warahmatullahi wabarakatuh.</i></p>
    <p style="text-align:justify">Dengan hormat, kami mengundang Bapak/Ibu untuk hadir dalam ${esc(x.judul)} yang akan dilaksanakan pada:</p>
    <div style="margin-left:8mm">${kv([['Hari/tanggal', tgl(x.tanggal)], ['Waktu', esc(x.jam_mulai || '…') + (x.jam_selesai ? ' – ' + esc(x.jam_selesai) : '') + ' WIB'], ['Tempat', esc(x.tempat || '…')], ['Agenda', ag.length ? `<ol style="margin:0;padding-left:18px">${ag.map(a => `<li>${esc(a)}</li>`).join('')}</ol>` : '…']])}</div>
    <p style="text-align:justify">Mengingat pentingnya acara ini, kami mohon Bapak/Ibu hadir tepat waktu. Atas perhatiannya kami ucapkan <i>jazakumullahu khairan</i>.</p>
    <p><i>Wassalamu'alaikum warahmatullahi wabarakatuh.</i></p>
    ${ttdBlock({ atas: [], jabatan: 'Kepala ' + r.unit.nama + ',', nama: r.ks_nama })}
    <div class="hal-baru"><b>Lampiran: Daftar Undangan</b></div><table class="bord"><thead><tr><th style="width:8%">No</th><th>Nama</th><th>Jabatan / unsur</th></tr></thead><tbody>${x.peserta.concat(x.peserta_luar).map((p, i) => `<tr><td class="c">${i + 1}</td><td>${esc(p.nama)}</td><td>${esc(p.jabatan || '')}</td></tr>`).join('') || '<tr><td colspan="3" class="c"><i>[belum ada peserta]</i></td></tr>'}</tbody></table>`;
  return { judul: 'Undangan ' + x.judul, html: h, draf: '' };
};

RENDER['rapat-hadir'] = async function (id) {
  const r = await rapatData(id), x = r.item;
  const list = x.peserta.concat(x.peserta_luar).concat([{}, {}, {}]);
  const h = rapatJudul(x, r, 'DAFTAR HADIR') + `<p>Hari/tanggal: ${rapatWaktu(x)}<br>Tempat: ${esc(x.tempat || '…')}</p>
    <table class="bord hadir"><thead><tr><th style="width:6%">No</th><th style="width:34%">Nama</th><th style="width:28%">Jabatan / unsur</th><th>Tanda tangan</th></tr></thead><tbody>
    ${list.map((p, i) => `<tr style="height:9mm"><td class="c">${i + 1}</td><td>${esc(p.nama || '')}</td><td>${esc(p.jabatan || '')}</td><td style="text-align:${i % 2 ? 'right' : 'left'};vertical-align:middle">${i + 1}. ……………………</td></tr>`).join('')}</tbody></table>
    ${ttdBlock({ atas: [(r.kota ? esc(r.kota) + ', ' : '') + tgl(x.tanggal)], jabatan: 'Kepala ' + r.unit.nama + ',', nama: r.ks_nama })}`;
  return { judul: 'Daftar Hadir ' + x.judul, html: h, draf: '' };
};

RENDER['rapat-notulen'] = async function (id) {
  const r = await rapatData(id), x = r.item, N = x.notulen || {};
  const n = x.peserta.length + x.peserta_luar.length;
  const h = rapatJudul(x, r, 'NOTULEN RAPAT') + `<table class="bord"><tbody><tr><td style="width:30%">Hari/tanggal</td><td>${rapatWaktu(x)}</td></tr><tr><td>Tempat</td><td>${esc(x.tempat || '')}</td></tr><tr><td>Pimpinan rapat</td><td>${esc(x.pimpinan_nama || '')}</td></tr><tr><td>Notulis</td><td>${esc(x.notulis_nama || '')}</td></tr><tr><td>Peserta</td><td>${n} orang (daftar hadir terlampir)</td></tr><tr><td>Agenda</td><td>${String(x.agenda || '').split('\n').filter(Boolean).map(esc).join('<br>')}</td></tr></tbody></table>
    <div class="sub-h">A. Pembukaan</div>${rktParas(N.pembukaan)}
    <div class="sub-h">B. Pembahasan</div>${(N.pembahasan || []).length ? `<ol>${N.pembahasan.map(p => `<li style="text-align:justify">${esc(p)}</li>`).join('')}</ol>` : '<p><i>[belum diisi]</i></p>'}
    <div class="sub-h">C. Keputusan dan Tindak Lanjut</div><table class="bord"><thead><tr><th style="width:6%">No</th><th>Keputusan / tindak lanjut</th><th style="width:24%">Penanggung jawab</th><th style="width:18%">Batas waktu</th></tr></thead><tbody>${(N.keputusan || []).map((k, i) => `<tr><td class="c">${i + 1}</td><td>${esc(k[0])}</td><td>${esc(k[1] || '')}</td><td>${esc(k[2] || '')}</td></tr>`).join('') || '<tr><td colspan="4" class="c"><i>[belum diisi]</i></td></tr>'}</tbody></table>
    <div class="sub-h">D. Penutup</div>${rktParas(N.penutup)}
    <div class="ttd-dua">${ttdBlock({ atas: ['&nbsp;'], jabatan: 'Notulis,', nama: x.notulis_nama, kiri: true })}${ttdBlock({ atas: ['Mengetahui,'], jabatan: 'Kepala ' + r.unit.nama + ',', nama: r.ks_nama })}</div>`;
  return { judul: 'Notulen ' + x.judul, html: h, draf: N.pembahasan && N.pembahasan.length ? '' : 'DRAF' };
};

RENDER['rapat-foto'] = async function (id) {
  const r = await rapatData(id), x = r.item;
  const h = rapatJudul(x, r, 'DOKUMENTASI KEGIATAN') + `<p class="c">${rapatWaktu(x)} · ${esc(x.tempat || '')}</p>
    ${x.foto.length ? `<table class="foto-tbl"><tbody>${Array.from({ length: Math.ceil(x.foto.length / 2) }, (_, k) => `<tr>${[0, 1].map(j => { const f = x.foto[k * 2 + j]; return `<td>${f ? `<img src="https://drive.google.com/thumbnail?id=${esc(f.id)}&sz=w800" alt=""><div class="cap">Foto ${k * 2 + j + 1}. ${esc(f.ket || '')}</div>` : ''}</td>`; }).join('')}</tr>`).join('')}</tbody></table>` : '<p class="c"><i>[belum ada foto]</i></p>'}
    ${ttdBlock({ atas: ['Mengetahui,'], jabatan: 'Kepala ' + r.unit.nama + ',', nama: r.ks_nama })}`;
  return { judul: 'Dokumentasi ' + x.judul, html: h, draf: '' };
};

RENDER['rapat-ba'] = async function (id) {
  const r = await rapatData(id), x = r.item;
  const dok = { RKT: 'Rencana Kerja Tahunan (RKT)', KSP: 'Kurikulum Satuan Pendidikan (KSP)', RKAS: 'Rencana Kegiatan dan Anggaran Sekolah (RKAS)' }[x.jenis] || 'Dokumen';
  const ta = x.tahun_ajaran;
  const h = `<div class="c b" style="font-size:13pt">BERITA ACARA PENGESAHAN</div><div class="c b">${esc(dok.toUpperCase())}</div><div class="c b">TAHUN AJARAN ${esc(ta)}</div><div class="c b" style="margin-bottom:12pt">${esc(r.unit.nama.toUpperCase())}</div>
    <p style="text-align:justify">Pada hari ini, ……………… tanggal ……………………, bertempat di ……………………, telah dilaksanakan pembahasan dan pengesahan ${esc(dok)} ${esc(r.unit.nama)} Tahun Ajaran ${esc(ta)}.</p>
    <p style="text-align:justify">Dokumen tersebut disusun oleh Tim Pengembang Sekolah dan telah dibahas dalam ${esc(x.judul)} pada ${tgl(x.tanggal)}, sebagaimana tercantum dalam notulen dan daftar hadir terlampir.</p>
    <p style="text-align:justify">Dengan ditandatanganinya berita acara ini, ${esc(dok)} dinyatakan <b>sah</b> dan menjadi pedoman pelaksanaan kegiatan ${esc(r.unit.nama)} selama Tahun Ajaran ${esc(ta)}.</p>
    <div class="ttd-dua">${ttdBlock({ atas: ['Mengesahkan,'], jabatan: 'Ketua ' + r.yayasan + ',', nama: r.ky_nama, kiri: true })}${ttdBlock({ atas: [r.kota ? esc(r.kota) + ', ……………' : '&nbsp;'], jabatan: 'Kepala ' + r.unit.nama + ',', nama: r.ks_nama })}</div>
    <div style="margin-top:8mm">${ttdBlock({ atas: ['Mengetahui,'], jabatan: 'Ketua Komite / Perwakilan Orang Tua,', nama: '' })}</div>`;
  return { judul: 'Berita Acara ' + dok + ' ' + ta, html: h, draf: '' };
};
