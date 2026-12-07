/* ==========================================================
   PENDIDIKAN: Dokumen Pembelajaran & Supervisi (eks-SIMSUPER)
   ========================================================== */
const DOK_ADMIN = ['KS', 'KOR_KURNAS', 'KOR_QURAN', 'KOR_ADAB', 'SDM', 'KY', 'PY'];

/* ---------- DOKUMEN PEMBELAJARAN ---------- */
Pages.dokumen = async function (tab) {
  const admin = hasRole(DOK_ADMIN), guru = hasRole('GR', 'WK');
  tab = tab || (admin ? 'matriks' : 'saya');
  const tabs = [];
  if (guru) tabs.push(['saya', 'Dokumen Saya']);
  if (admin) tabs.push(['matriks', 'Matriks Kelengkapan'], ['periksa', 'Perlu Diperiksa'], ['semua', 'Semua Dokumen']);
  $('#view').innerHTML = pageHead('Pendidikan', 'Dokumen Pembelajaran', `Prota, promes, modul ajar & administrasi lain · ${esc(S.periode.tahun_ajaran)} ${esc(S.periode.semester)}`) +
    `<div class="tabs">${tabs.map(t => `<button class="tab ${t[0] === tab ? 'active' : ''}" data-t="${t[0]}">${t[1]}</button>`).join('')}</div><div id="dk">${skeleton(2)}</div>`;
  $$('.tab').forEach(b => b.onclick = () => Pages.dokumen(b.dataset.t));
  const box = $('#dk');
  const unitId = unitParam() !== 'ALL' ? unitParam() : S.user.unit_id;

  if (tab === 'saya') {
    const [jd, mx, mine] = await Promise.all([API.call('jenisDokList', { unit_id: S.user.unit_id }), API.call('dokMatrix', { unit_id: S.user.unit_id }), API.call('dokList', { unit_id: S.user.unit_id, pegawai_id: S.user.id })]);
    const row = mx.rows.find(x => x.pegawai_id === S.user.id) || { cells: {}, persen: null };
    const myDocs = mine.items.filter(x => x.pegawai_id === S.user.id);
    box.innerHTML = `<div class="card card-pad mb"><div class="row between"><div><b>Kelengkapan dokumen Anda</b><div class="small muted">Dokumen dibuat di aplikasi terpisah, lalu unggah hasilnya di sini.</div></div><b style="font:700 24px var(--f-display);color:var(--heading)">${pct(row.persen)}</b></div><div class="mt">${progress(row.persen)}</div></div>
      <div class="modgrid mb">${jd.items.filter(j => row.cells[j.id] !== 'NA').map(j => { const st = row.cells[j.id] || 'Belum'; return `<div class="modcard"><span class="ic">${ic(st === 'Disetujui' ? 'task' : st === 'Revisi' ? 'edit_note' : st === 'Diunggah' ? 'hourglass_top' : 'upload_file')}</span><div style="flex:1"><h4>${esc(j.nama)}</h4><p>${j.tenggat ? 'Tenggat ' + tgl(j.tenggat) : 'Tanpa tenggat'}</p><div class="row mt" style="gap:6px">${badge(st)}<button class="btn btn-sm btn-gold" data-up="${j.id}">${ic('upload')} Unggah</button></div></div></div>`; }).join('')}</div>
      <div class="card"><div class="card-head"><h3>${ic('history', 'fill')} Riwayat Unggahan Saya</h3></div><div id="my-t"></div></div>`;
    dataTable($('#my-t'), { rows: myDocs, exportName: 'dokumen-saya', columns: docCols(false) });
    $$('[data-up]').forEach(b => b.onclick = () => uploadDok(jd.items, b.dataset.up));
  }
  if (tab === 'matriks') {
    const mx = await API.call('dokMatrix', { unit_id: unitId });
    const R = mx.ringkas;
    box.innerHTML = `<div class="grid g4 mb">${statCard('task', pct(R.persen), 'Dokumen disetujui', 'green', progress(R.persen))}${statCard('cloud_upload', pct(R.persen_unggah), 'Sudah diunggah', '', progress(R.persen_unggah, 'navy'))}${statCard('description', R.wajib, 'Total dokumen wajib')}${statCard('group', mx.rows.length, 'Guru')}</div>
      <div class="card"><div class="card-head"><h3>${ic('grid_view', 'fill')} Matriks Guru × Dokumen</h3><div class="row small">${['Disetujui', 'Diunggah', 'Revisi', 'Belum'].map(s => `<span class="row" style="gap:4px"><span class="cell-st ${s}" style="width:16px;height:16px"></span>${s}</span>`).join('')}</div></div>
      <div class="tbl-wrap"><table class="tbl matrix"><thead><tr><th>Guru</th>${mx.jenis.map(j => `<th class="center">${esc(j.nama)}</th>`).join('')}<th>Kelengkapan</th></tr></thead><tbody>
      ${mx.rows.map(r => `<tr><td><b>${esc(r.nama)}</b></td>${mx.jenis.map(j => { const s = r.cells[j.id]; return `<td class="c"><span class="cell-st ${s}" title="${s}">${ic(s === 'Disetujui' ? 'check' : s === 'Diunggah' ? 'schedule' : s === 'Revisi' ? 'edit' : s === 'NA' ? 'remove' : 'close')}</span></td>`; }).join('')}<td style="min-width:130px">${progress(r.persen)}<span class="small">${pct(r.persen)}</span></td></tr>`).join('') || `<tr><td colspan="${mx.jenis.length + 2}">${emptyState('group_off', 'Belum ada guru di unit ini')}</td></tr>`}
      </tbody></table></div></div>`;
  }
  if (tab === 'periksa' || tab === 'semua') {
    const r = await API.call('dokList', { unit_id: unitId, status: tab === 'periksa' ? 'Diunggah' : '' });
    box.innerHTML = `<div class="card" id="dk-t"></div>`;
    dataTable($('#dk-t'), { rows: r.items, exportName: 'dokumen-pembelajaran', empty: tab === 'periksa' ? 'Tidak ada dokumen yang menunggu pemeriksaan.' : 'Belum ada dokumen.', filters: tab === 'semua' ? [{ key: 'status', label: 'Semua status', options: ['Diunggah', 'Disetujui', 'Revisi'].map(x => ({ v: x, l: x })) }] : [], columns: docCols(true) });
    $('#dk-t').addEventListener('click', async e => {
      const ok = e.target.closest('[data-ok]'), rv = e.target.closest('[data-rv]');
      if (ok && await run(ok, () => API.call('dokReview', { id: ok.dataset.ok, status: 'Disetujui' }))) Pages.dokumen(tab);
      if (rv) { const c = await confirmBox('Kembalikan dokumen untuk revisi.', { input: 'Catatan revisi (wajib)', ok: 'Minta revisi' }); if (c) { if (await run(null, () => API.call('dokReview', { id: rv.dataset.rv, status: 'Revisi', catatan: c }))) Pages.dokumen(tab); } }
    });
  }
};
function docCols(admin) {
  return [
    ...(admin ? [{ key: 'pegawai_nama', label: 'Guru' }] : []),
    { key: 'jenis_nama', label: 'Dokumen', render: x => `<b>${esc(x.jenis_nama)}</b> <span class="badge b-gray">v${esc(x.versi)}</span><span class="sub">${esc([x.mapel, x.kelas].filter(Boolean).join(' · ') || '-')}</span>` },
    { key: 'created_at', label: 'Diunggah', render: x => tgl(x.created_at, true) },
    { key: 'status', label: 'Status', render: x => badge(x.status) + (x.catatan ? `<span class="sub">${esc(x.catatan)}</span>` : '') },
    { key: 'f', label: '', noExport: true, render: x => `<span class="row nowrap" style="gap:4px"><a class="btn btn-sm btn-outline" href="${esc(x.file_url)}" target="_blank" rel="noopener">${ic('open_in_new')} Buka</a>${admin && x.status === 'Diunggah' ? `<button class="btn btn-sm btn-success" data-ok="${x.id}">${ic('check')}</button><button class="btn btn-sm btn-outline" data-rv="${x.id}">${ic('undo')}</button>` : ''}</span>` }
  ];
}
function uploadDok(jenis, jenisId) {
  const m = modal({ title: 'Unggah Dokumen Pembelajaran', body: `<form class="form g2" id="uf">
    ${field('Jenis dokumen', `<select name="jenis_id">${opt(jenis, jenisId)}</select>`, '', 'full')}
    ${field('Mata pelajaran', '<input type="text" name="mapel" placeholder="mis. Matematika">')}${field('Kelas', '<input type="text" name="kelas" placeholder="mis. 1A">')}
    ${field('Berkas *', '<input type="file" id="uf-f" accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,image/*">', 'PDF/Word/Excel, maks 5 MB. Unggahan ulang tersimpan sebagai versi baru.', 'full')}
    ${field('Catatan', '<input type="text" name="catatan">', '', 'full')}</form>`, foot: `<button class="btn btn-ghost" data-close>Batal</button><button class="btn btn-gold" id="uf-ok">${ic('upload')} Unggah</button>` });
  $('#uf-ok', m).onclick = async e => {
    const f = $('#uf-f', m).files[0]; if (!f) return toast('Pilih berkas.', 'error');
    const file = await fileToB64(f).catch(x => { toast(x.message, 'error'); return null; }); if (!file) return;
    const d = formObj($('#uf', m)); d.file = file;
    if (await run(e.target, () => API.call('dokUpload', d))) { m.close(); Pages.dokumen('saya'); }
  };
}

/* ---------- SUPERVISI ---------- */
Pages.supervisi = async function (tab) {
  const ks = hasRole('KS'), pim = ks || isYayasan() || hasRole(R_KOR);
  tab = tab || (pim ? 'jadwal' : 'saya');
  const tabs = pim ? [['jadwal', 'Jadwal & Hasil'], ['rekap', 'Rekap Semester']] : [];
  if (hasRole('GR', 'WK')) tabs.unshift(['saya', 'Supervisi Saya']);
  $('#view').innerHTML = `<div class="page-head"><div><span class="eyebrow">Pendidikan · Islamic Worldview</span><h1>Supervisi Guru</h1><div class="script" style="margin-top:4px;transform:rotate(-1.5deg);display:inline-block">Supervisi sebagai Amanah, Bukan Sekadar Penilaian</div></div>
    <div class="acts">${ks ? `<button class="btn btn-gold" id="sp-add">${ic('event')} Jadwalkan Supervisi</button>` : ''}</div></div>
    ${tabs.length > 1 ? `<div class="tabs">${tabs.map(t => `<button class="tab ${t[0] === tab ? 'active' : ''}" data-t="${t[0]}">${t[1]}</button>`).join('')}</div>` : ''}<div id="sp">${skeleton(2)}</div>`;
  $$('.tab').forEach(b => b.onclick = () => Pages.supervisi(b.dataset.t));
  const add = $('#sp-add'); if (add) add.onclick = () => jadwalForm({});
  const box = $('#sp');
  const unitId = unitParam() !== 'ALL' ? unitParam() : S.user.unit_id;
  if (tab === 'saya') {
    const [j, h] = await Promise.all([API.call('supJadwalList', { unit_id: S.user.unit_id, guru_id: S.user.id, semua: true }), API.call('supRiwayat', {})]);
    box.innerHTML = `<div class="grid g-2-1"><div class="card" id="sp-t"></div><div class="card"><div class="card-head"><h3>${ic('trending_up', 'fill')} Perkembangan Saya</h3></div><div class="card-body">${h.items.length ? '<div class="chart-box"><canvas id="c-my"></canvas></div>' : '<p class="muted">Grafik muncul setelah supervisi pertama dinilai.</p>'}</div></div></div>`;
    dataTable($('#sp-t'), { rows: j.items, exportName: 'supervisi-saya', columns: jadwalCols(false) });
    if (h.items.length) drawChart('c-my', 'line', h.items.map(x => x.periode), [{ label: 'Teknis', data: h.items.map(x => x.teknis), fill: false }, { label: 'Adab & Keteladanan', data: h.items.map(x => x.adab), fill: false }], { max: 100 });
  }
  if (tab === 'jadwal') {
    const j = await API.call('supJadwalList', { unit_id: unitParam() });
    box.innerHTML = `<div class="card" id="sp-t"></div>`;
    dataTable($('#sp-t'), { rows: j.items, exportName: 'jadwal-supervisi', filters: [{ key: 'status', label: 'Semua status', options: ['Terjadwal', 'Dinilai', 'Muhasabah', 'Selesai', 'Terverifikasi'].map(x => ({ v: x, l: x })) }, { key: 'tahap', label: 'Semua tahap', options: [{ v: 'Awal', l: 'Awal semester' }, { v: 'Akhir', l: 'Akhir semester' }] }], columns: jadwalCols(true) });
  }
  if (tab === 'rekap') {
    const r = await API.call('supRekap', { unit_id: unitId });
    const R = r.ringkas;
    box.innerHTML = `<div class="grid g4 mb">${statCard('groups', `${R.tersupervisi}/${R.guru}`, 'Guru tersupervisi')}${statCard('workspace_premium', nil(R.rata), 'Rata-rata nilai akhir', 'gold')}${statCard('construction', nil(R.teknis), 'Rata-rata nilai teknis')}${statCard('volunteer_activism', nil(R.adab), 'Rata-rata Adab & Keteladanan', 'green')}</div>
      <div class="grid g2"><div class="card"><div class="card-head"><h3>${ic('bar_chart', 'fill')} Teknis vs Adab & Keteladanan</h3></div><div class="card-body"><div class="chart-box"><canvas id="c-ta"></canvas></div></div></div>
        <div class="card"><div class="card-head"><h3>${ic('radar', 'fill')} Rata-rata Sekolah per Bidang</h3></div><div class="card-body"><div class="chart-box"><canvas id="c-bd"></canvas></div><p class="small muted">Bidang terendah menjadi prioritas pembinaan.</p></div></div></div>
      <div class="card mt"><div class="card-head"><h3>${ic('table', 'fill')} Rekap Semester (untuk laporan Yayasan & Dinas)</h3></div><div id="rk-t"></div></div>`;
    const v = r.rows.filter(x => x.nilai !== null);
    drawChart('c-ta', 'bar', v.map(x => x.nama.split(' ').slice(0, 2).join(' ')), [{ label: 'Teknis', data: v.map(x => x.teknis) }, { label: 'Adab & Keteladanan', data: v.map(x => x.adab) }], { max: 100 });
    drawChart('c-bd', 'radar', r.bidang.map(x => x.nama.split('–')[0].trim()), [{ label: 'Rata-rata', data: r.bidang.map(x => x.nilai) }]);
    dataTable($('#rk-t'), { rows: r.rows, exportName: 'rekap-supervisi', columns: [{ key: 'nama', label: 'Guru' }, { key: 'dinilai', label: 'Dinilai', render: x => `${x.dinilai}/${x.jadwal}` }, { key: 'awal', label: 'Awal', render: x => nil(x.awal) }, { key: 'akhir', label: 'Akhir', render: x => nil(x.akhir) }, { key: 'teknis', label: 'Teknis', render: x => nil(x.teknis) }, { key: 'adab', label: 'Adab', render: x => nil(x.adab) }, { key: 'nilai', label: 'Nilai', render: x => `<b>${nil(x.nilai)}</b>` }, { key: 'predikat', label: 'Predikat', render: x => x.predikat !== '-' ? `<span class="badge b-gold">${esc(x.predikat)}</span>` : '—' }] });
  }
};
function jadwalCols(admin) {
  return [
    { key: 'tanggal', label: 'Tanggal', render: x => `<a href="#/supervisi/${x.id}"><b class="nowrap">${tgl(x.tanggal)}</b></a><span class="sub">${esc(x.jam || '')} · ${esc(x.tahap || '')}</span>` },
    ...(admin ? [{ key: 'guru_nama', label: 'Guru' }] : []),
    { key: 'kelas', label: 'Kelas' }, { key: 'penilai_nama', label: 'Penilai' },
    { key: 'nilai_akhir', label: 'Nilai', render: x => x.nilai_akhir ? `<b>${nil(x.nilai_akhir)}</b><span class="sub">T ${nil(x.nilai_teknis)} · A ${nil(x.nilai_adab)}</span>` : '—' },
    { key: 'status', label: 'Status', render: x => badge(x.status) },
    { key: 'go', label: '', noExport: true, render: x => `<a class="btn btn-sm btn-outline" href="#/supervisi/${x.id}">Buka ${ic('chevron_right')}</a>` }
  ];
}
async function jadwalForm(x) {
  const peg = (await API.call('pegawaiList', { unit_id: unitParam() !== 'ALL' ? unitParam() : S.user.unit_id })).items.filter(p => /GR|WK/.test(p.roles));
  const m = modal({ title: x.id ? 'Ubah Jadwal Supervisi' : 'Jadwalkan Supervisi', body: `<form class="form g2" id="jf">
    ${field('Guru *', `<select name="guru_id">${opt(peg, x.guru_id, 'id', 'nama', '— pilih guru —')}</select>`, '', 'full')}
    ${field('Tanggal *', `<input type="date" name="tanggal" value="${esc(x.tanggal || todayISO())}">`)}${field('Jam', `<input type="time" name="jam" value="${esc(x.jam || '08:00')}">`)}
    ${field('Kelas yang diobservasi', `<input type="text" name="kelas" value="${esc(x.kelas)}">`)}${field('Tahap', `<select name="tahap">${opt([{ id: 'Awal', nama: 'Awal semester' }, { id: 'Akhir', nama: 'Akhir semester' }], x.tahap)}</select>`)}</form>
    <p class="small muted mt">Guru menerima notifikasi & email, serta pengingat otomatis H-1.</p>`, foot: `${x.id ? `<button class="btn btn-danger" id="jf-del">${ic('delete')} Hapus</button>` : ''}<button class="btn btn-ghost" data-close>Batal</button><button class="btn btn-gold" id="jf-ok">Simpan</button>` });
  $('#jf-ok', m).onclick = async e => { const d = formObj($('#jf', m)); d.id = x.id; const r = await run(e.target, () => API.call('supJadwalSave', d)); if (r) { m.close(); x.id ? Pages.supervisiDetail(x.id) : Pages.supervisi('jadwal'); } };
  const del = $('#jf-del', m); if (del) del.onclick = async () => { if (await run(del, () => API.call('supJadwalDelete', { id: x.id }))) { m.close(); go('/supervisi'); } };
}

Pages.supervisiDetail = async function (id) {
  const r = await API.call('supGet', { id });
  const j = r.item, h = r.hasil, P = r.peran;
  const ind = r.indikator;
  const bidang = [...new Set(ind.map(i => i.bidang))].map(b => ({ b, nama: ind.find(i => i.bidang === b).nama_bidang, items: ind.filter(i => i.bidang === b) }));
  const L = ['', 'Belum tampak', 'Mulai tampak', 'Baik', 'Sangat baik'];
  const sk = (h && h.skor && h.skor.skor) || {};
  const canNilai = P.penilai && !['Terverifikasi'].includes(j.status);
  const m = h && h.muhasabah;
  $('#view').innerHTML = pageHead('Supervisi ' + esc(j.tahap || ''), esc(j.guru_nama), `${tgl(j.tanggal)} ${esc(j.jam || '')} · Kelas ${esc(j.kelas || '-')} · Penilai ${esc(j.penilai_nama)} · ${badge(j.status)}`,
    `<a class="btn btn-ghost" href="#/supervisi">${ic('arrow_back')} Kembali</a>${P.penilai && j.status === 'Terjadwal' ? `<button class="btn btn-outline" id="ed-j">${ic('edit')} Ubah Jadwal</button>` : ''}${h ? `<a class="btn btn-navy" href="#/cetak/supervisi/${id}">${ic('print')} Cetak Kop Resmi</a><button class="btn btn-outline" id="pdf" title="Buat arsip PDF di Drive & kirim ke email guru">${ic('forward_to_inbox')} Kirim PDF ke Guru</button>${h.pdf_url ? `<a class="btn btn-ghost btn-icon" href="${esc(h.pdf_url)}" target="_blank" rel="noopener" title="Arsip PDF">${ic('cloud_download')}</a>` : ''}` : ''}`) +
  (h ? `<div class="welcome mb" style="grid-template-columns:1fr auto"><div><span class="eyebrow">Hasil Supervisi</span><h2>${esc(h.predikat)} · ${nil(h.nilai_akhir)}</h2><p>${esc(h.narasi)}</p></div>
      <div class="acts" style="gap:16px">${[['Teknis', h.nilai_teknis], ['Adab & Keteladanan', h.nilai_adab]].map(x => `<div style="text-align:center;background:rgba(255,255,255,.1);border-radius:12px;padding:10px 14px"><div style="font:700 26px var(--f-display);color:var(--gold)">${nil(x[1])}</div><div class="small" style="color:#fff">${x[0]}</div></div>`).join('')}</div></div>` : '') +
  `<div class="grid g-2-1"><div class="stack">
    <div class="card"><div class="card-head"><h3>${ic('fact_check', 'fill')} Penilaian 5 Bidang</h3>${canNilai ? '<span class="small muted">Skala 1–4</span>' : ''}</div><div class="card-body">
      ${!h && !canNilai ? emptyState('hourglass_top', 'Belum dinilai', 'Penilaian dilakukan oleh Kepala Sekolah saat supervisi.') : `<form id="nf">${bidang.map(b => `<h4 style="margin:12px 0 2px;color:var(--heading)">${b.b}. ${esc(b.nama)}</h4>${b.items.map(i => `<div class="ind-row"><div>${esc(i.uraian)} <span class="badge ${i.jenis === 'adab' ? 'b-green' : 'b-blue'} jenis">${i.jenis === 'adab' ? 'Adab' : 'Teknis'}</span></div>
        ${canNilai ? `<div class="scale">${[1, 2, 3, 4].map(n => `<label title="${L[n]}"><input type="radio" name="i_${i.id}" value="${n}" ${String(sk[i.id]) === String(n) ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div>` : `<span class="badge b-gold">${sk[i.id] ? sk[i.id] + ' · ' + L[sk[i.id]] : '-'}</span>`}</div>`).join('')}`).join('')}
        ${canNilai ? `<div class="form mt">${field('Catatan penilai', `<textarea name="catatan">${esc(h ? h.catatan_penilai : '')}</textarea>`)}${field('Lampiran (foto kegiatan / modul ajar)', '<input type="file" id="lamp" accept="image/*,application/pdf">')}</div><button type="button" class="btn btn-gold mt" id="nf-ok">${ic('save')} Simpan Penilaian</button>` : (h && h.catatan_penilai ? `<div class="mt"><b>Catatan penilai:</b> ${esc(h.catatan_penilai)}</div>` : '')}
        ${h && h.lampiran_url ? `<a class="small" href="${esc(h.lampiran_url)}" target="_blank" rel="noopener">${ic('attach_file')} Lampiran</a>` : ''}</form>`}
    </div></div>
  </div><div class="stack">
    ${h ? `<div class="card"><div class="card-head"><h3>${ic('radar', 'fill')} Nilai per Bidang</h3></div><div class="card-body"><div class="chart-box sm"><canvas id="c-b"></canvas></div></div></div>` : ''}
    <div class="card"><div class="card-head"><h3>${ic('self_improvement', 'fill')} Muhasabah Guru</h3>${m && m.terlambat ? '<span class="badge b-gold">Lewat 3 hari</span>' : ''}</div><div class="card-body">
      ${P.guru && h ? `<form class="form" id="mf">${field('Refleksi atas pembelajaran *', `<textarea name="refleksi">${esc(m ? m.refleksi : '')}</textarea>`)}${field('Yang saya syukuri', `<textarea name="syukur" style="min-height:60px">${esc(m ? m.syukur : '')}</textarea>`)}${field('Yang perlu saya perbaiki', `<textarea name="perbaikan" style="min-height:60px">${esc(m ? m.perbaikan : '')}</textarea>`)}${field('Komitmen saya', `<textarea name="komitmen" style="min-height:60px">${esc(m ? m.komitmen : '')}</textarea>`)}<button type="button" class="btn btn-gold" id="mf-ok">${ic('save')} Simpan Muhasabah</button></form>`
        : m ? `<dl class="kv"><dt>Refleksi</dt><dd>${esc(m.refleksi)}</dd><dt>Disyukuri</dt><dd>${esc(m.syukur || '—')}</dd><dt>Perbaikan</dt><dd>${esc(m.perbaikan || '—')}</dd><dt>Komitmen</dt><dd>${esc(m.komitmen || '—')}</dd></dl>` : '<p class="muted">Diisi guru paling lambat 3 hari setelah penilaian.</p>'}</div></div>
    ${h ? `<div class="card"><div class="card-head"><h3>${ic('route', 'fill')} Rencana Tindak Lanjut</h3>${h.rtl_status ? badge(h.rtl_status === 'Tuntas' ? 'Selesai' : 'Dalam Proses') : ''}</div><div class="card-body">
      ${P.guru || P.penilai ? `<form class="form" id="rf">${field('Perbaikan Teknis', `<textarea name="teknis" style="min-height:60px">${esc(h.rtl_teknis)}</textarea>`)}${field('Perbaikan Ruhiyah', `<textarea name="ruhiyah" style="min-height:60px">${esc(h.rtl_ruhiyah)}</textarea>`)}${field('Target waktu', `<input type="text" name="target" value="${esc(h.rtl_target)}">`)}${field('Status', `<select name="status">${opt(['Direncanakan', 'Berjalan', 'Tuntas'], h.rtl_status || 'Direncanakan')}</select>`)}<button type="button" class="btn btn-gold" id="rf-ok">${ic('save')} Simpan RTL</button></form>`
        : `<dl class="kv"><dt>Teknis</dt><dd>${esc(h.rtl_teknis || '—')}</dd><dt>Ruhiyah</dt><dd>${esc(h.rtl_ruhiyah || '—')}</dd><dt>Target</dt><dd>${esc(h.rtl_target || '—')}</dd></dl>`}</div></div>` : ''}
    ${h ? `<div class="card"><div class="card-head"><h3>${ic('verified', 'fill')} Verifikasi Yayasan</h3></div><div class="card-body">${h.verif_at ? `<p><b>${esc(h.verif_nama)}</b> · ${tgl(h.verif_at)}</p><p class="muted">${esc(h.verif_catatan || '')}</p>` : P.verifikator ? `<div class="form">${field('Catatan verifikasi', '<textarea id="vf-c"></textarea>')}</div><button class="btn btn-gold mt" id="vf-ok">${ic('verified')} Verifikasi</button>` : '<p class="muted">Belum diverifikasi Pengawas Yayasan.</p>'}</div></div>` : ''}
  </div></div>`;
  if (h && h.skor && h.skor.bidang) { const b = h.skor.bidang; const k = Object.keys(b).sort(); drawChart('c-b', 'radar', k.map(x => b[x].nama.split('–')[0].trim()), [{ label: 'Nilai', data: k.map(x => b[x].nilai) }]); }
  const on = (s, f) => { const b = $(s); if (b) b.onclick = f; };
  on('#ed-j', () => jadwalForm(j));
  on('#nf-ok', async e => {
    const skor = {}; ind.forEach(i => { const c = $(`input[name="i_${i.id}"]:checked`); if (c) skor[i.id] = Number(c.value); });
    if (Object.keys(skor).length < ind.length) return toast('Masih ada ' + (ind.length - Object.keys(skor).length) + ' indikator yang belum dinilai.', 'error');
    const f = $('#lamp').files[0]; const lampiran = f ? await fileToB64(f) : null;
    if (await run(e.target, () => API.call('supNilaiSave', { id, skor, catatan: $('[name=catatan]').value, lampiran }))) Pages.supervisiDetail(id);
  });
  on('#mf-ok', async e => { if (await run(e.target, () => API.call('supMuhasabahSave', Object.assign({ id }, formObj($('#mf')))))) Pages.supervisiDetail(id); });
  on('#rf-ok', async e => { if (await run(e.target, () => API.call('supRtlSave', Object.assign({ id }, formObj($('#rf')))))) Pages.supervisiDetail(id); });
  on('#vf-ok', async e => { if (await run(e.target, () => API.call('supVerif', { id, catatan: $('#vf-c').value }))) Pages.supervisiDetail(id); });
  on('#pdf', async e => { const r2 = await run(e.currentTarget, () => API.call('supPdf', { id })); if (r2 && r2.pdf_url) { window.open(r2.pdf_url, '_blank'); Pages.supervisiDetail(id); } });
};
