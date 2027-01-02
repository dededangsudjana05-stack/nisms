/* ==========================================================
   KEPEGAWAIAN: Rekap Absensi, Rapor Kinerja, Surat Keputusan
   ========================================================== */
const ABSEN_ADMIN = ['KS', 'SDM', 'KY', 'PY', 'KEU'];
const RAPOR_ADMIN = ['KS', 'SDM', 'KY', 'PY'];

/* ---------- REKAP ABSENSI ---------- */
Pages.absensi = async function (tab, q = {}) {
  const admin = hasRole(ABSEN_ADMIN);
  tab = tab || (admin ? 'hari' : 'saya');
  const tabs = admin ? [['hari', 'Hari Ini'], ['bulan', 'Rekap Bulanan']] : [['saya', 'Kehadiran Saya']];
  if (hasRole('KS', 'SDM')) tabs.push(['perangkat', 'Perangkat Pegawai']);
  $('#view').innerHTML = pageHead('Kepegawaian', 'Rekap Absensi', admin ? (hasRole('KEU') && !hasRole('KS', 'SDM', 'KY') ? 'Dasar perhitungan gaji' : 'Kehadiran & kedisiplinan pegawai') : 'Riwayat kehadiran Anda',
    `<a class="btn btn-gold" href="#/absen">${ic('face')} Absen</a>`) + `<div class="tabs">${tabs.map(t => `<button class="tab ${t[0] === tab ? 'active' : ''}" data-t="${t[0]}">${t[1]}</button>`).join('')}</div><div id="ab">${skeleton(2)}</div>`;
  $$('.tab').forEach(b => b.onclick = () => Pages.absensi(b.dataset.t));
  const box = $('#ab');
  if (tab === 'hari') {
    const tanggal = q.tanggal || todayISO();
    const r = await API.call('absenHarian', { unit_id: unitParam(), tanggal });
    const hadir = r.items.filter(x => x.masuk).length, telat = r.items.filter(x => x.masuk_status === 'Terlambat').length, awal = r.items.filter(x => x.pulang_status.indexOf('Pulang Awal') === 0).length;
    box.innerHTML = `<div class="grid g4 mb">${statCard('how_to_reg', `${hadir}/${r.items.length}`, 'Hadir', 'green', progress(r.items.length ? hadir / r.items.length * 100 : 0))}${statCard('schedule', telat, 'Terlambat', 'gold')}${statCard('directions_walk', awal, 'Pulang lebih awal', 'gold')}${statCard('person_off', r.items.length - hadir, 'Belum / tidak hadir', 'red')}</div><div class="card" id="ab-t"></div>`;
    dataTable($('#ab-t'), { rows: r.items, exportName: 'absensi-' + tanggal, tools: `<input type="date" id="ab-d" value="${tanggal}" max="${todayISO()}" style="width:auto">`,
      filters: [{ key: 'masuk_status', label: 'Semua status', options: ['Tepat Waktu', 'Terlambat', 'Belum'].map(x => ({ v: x, l: x })) }],
      columns: [{ key: 'nama', label: 'Pegawai', render: x => `<b>${esc(x.nama)}</b><span class="sub">${esc(x.jabatan || '')}</span>` },
        { key: 'masuk', label: 'Masuk', render: x => x.masuk ? `<b class="tabnum">${x.masuk}</b> ${badge(x.masuk_status)}${fotoBtn(x.masuk_id)}` : badge('Belum') },
        { key: 'pulang', label: 'Pulang', render: x => x.pulang ? `<b class="tabnum">${x.pulang}</b> ${badge(x.pulang_status)}${fotoBtn(x.pulang_id)}` : '—' },
        { key: 'alasan', label: 'Alasan pulang awal' }] });
    $('#ab-d').onchange = e => Pages.absensi('hari', { tanggal: e.target.value });
    $('#ab-t').addEventListener('click', e => { const b = e.target.closest('[data-foto]'); if (b) showFoto(b.dataset.foto); });
  }
  if (tab === 'bulan' || tab === 'saya') {
    const bulan = q.bulan || todayISO().substring(0, 7);
    const r = await API.call('absenRekap', { unit_id: unitParam(), bulan, pegawai_id: tab === 'saya' ? S.user.id : undefined });
    if (tab === 'saya') {
      const x = r.rows[0] || {};
      box.innerHTML = `<div class="row mb"><input type="month" id="ab-m" value="${bulan}" style="width:auto"></div>
        <div class="grid g4 mb">${statCard('event_available', pct(x.persen_hadir), 'Kehadiran', 'green', progress(x.persen_hadir))}${statCard('alarm_on', pct(x.persen_tepat), 'Tepat waktu', '', progress(x.persen_tepat, 'navy'))}${statCard('schedule', x.terlambat || 0, 'Terlambat', 'gold')}${statCard('directions_walk', x.pulang_awal || 0, 'Pulang awal', 'gold')}</div><div class="card" id="ab-t"></div>`;
      dataTable($('#ab-t'), { rows: r.detail || [], exportName: 'kehadiran-' + bulan, search: false, columns: dayCols() });
    } else {
      box.innerHTML = `<div class="row mb"><input type="month" id="ab-m" value="${bulan}" style="width:auto"><span class="small muted">Periode ${tgl(r.dari)} – ${tgl(r.sampai)}</span></div>
        <div class="grid g-1-2 mb"><div class="stack">${statCard('event_available', pct(r.ringkas.persen_hadir), 'Rata-rata kehadiran', 'green', progress(r.ringkas.persen_hadir))}${statCard('alarm_on', pct(r.ringkas.persen_tepat), 'Rata-rata tepat waktu', '', progress(r.ringkas.persen_tepat, 'navy'))}</div>
        <div class="card"><div class="card-head"><h3>${ic('trending_up', 'fill')} Tren Kehadiran</h3></div><div class="card-body"><div class="chart-box sm"><canvas id="c-ab"></canvas></div></div></div></div><div class="card" id="ab-t"></div>`;
      if (r.tren.length) drawChart('c-ab', 'line', r.tren.map(x => x.bulan), [{ label: 'Kehadiran (%)', data: r.tren.map(x => x.persen) }], { max: 100 });
      dataTable($('#ab-t'), { rows: r.rows, exportName: 'rekap-absensi-' + bulan, filters: [{ key: 'ranah', label: 'Semua ranah', options: ['Guru', 'TU', 'Keuangan', 'Kebersihan', 'Keamanan'].map(x => ({ v: x, l: x })) }],
        columns: [{ key: 'nama', label: 'Pegawai', render: x => `<a href="#" data-p="${x.pegawai_id}"><b>${esc(x.nama)}</b></a><span class="sub">${esc(x.jabatan || '')} · ${esc(x.unit || '')}</span>` },
          { key: 'hari_kerja', label: 'Hari kerja' }, { key: 'hadir', label: 'Hadir' }, { key: 'tepat', label: 'Tepat' }, { key: 'terlambat', label: 'Terlambat' }, { key: 'pulang_awal', label: 'Pulang awal' }, { key: 'tanpa_pulang', label: 'Tanpa absen pulang' }, { key: 'izin', label: 'Izin' }, { key: 'sakit', label: 'Sakit' }, { key: 'dinas_luar', label: 'Dinas luar' }, { key: 'cuti', label: 'Cuti' }, { key: 'tidak_hadir', label: 'Alpa' },
          { key: 'persen_hadir', label: '% Hadir', render: x => `<div style="min-width:110px">${progress(x.persen_hadir)}<span class="small">${pct(x.persen_hadir)}</span></div>` }] });
      $('#ab-t').addEventListener('click', async e => {
        const a = e.target.closest('[data-p]'); if (!a) return; e.preventDefault();
        const d = await API.call('absenRekap', { unit_id: unitParam(), bulan, pegawai_id: a.dataset.p });
        const m = modal({ title: 'Kehadiran ' + esc(d.rows[0].nama) + ' · ' + BULAN[Number(bulan.substring(5)) - 1] + ' ' + bulan.substring(0, 4), wide: true, body: '<div id="dd"></div>' });
        dataTable($('#dd', m), { rows: d.detail, exportName: 'kehadiran-' + d.rows[0].nama + '-' + bulan, search: false, columns: dayCols() });
      });
    }
    $('#ab-m').onchange = e => Pages.absensi(tab, { bulan: e.target.value });
  }
  if (tab === 'perangkat') {
    const r = await API.call('deviceList', { unit_id: unitParam() });
    box.innerHTML = `<div class="card card-pad mb small muted">${ic('info')} Setiap pegawai hanya dapat absen dari <b>satu HP terdaftar</b>. Bila pegawai berganti HP, klik <b>Reset</b> lalu minta pegawai mendaftar ulang lewat menu "HP & Wajah Absen".</div><div class="card" id="dv"></div>`;
    dataTable($('#dv'), { rows: r.items, exportName: 'perangkat-absen', columns: [{ key: 'nama', label: 'Pegawai', render: x => `<b>${esc(x.nama)}</b><span class="sub">${esc(x.jabatan || '')}</span>` },
      { key: 'perangkat', label: 'HP terdaftar', render: x => x.perangkat ? `${esc(x.perangkat)}<span class="sub">sejak ${tgl(x.terdaftar)}</span>` : badge('Belum') },
      { key: 'wajah', label: 'Wajah', value: x => x.wajah ? 'Ya' : 'Belum', render: x => x.wajah ? ic('face', 'fill') : badge('Belum') },
      { key: 'r', label: '', noExport: true, render: x => x.perangkat ? `<button class="btn btn-sm btn-outline" data-rs="${x.pegawai_id}">${ic('restart_alt')} Reset</button>` : '' }] });
    $('#dv').addEventListener('click', async e => { const b = e.target.closest('[data-rs]'); if (b && await confirmBox('Reset perangkat absen pegawai ini? Pegawai harus mendaftar ulang HP & wajah.', { danger: true, ok: 'Reset' })) { if (await run(null, () => API.call('deviceReset', { pegawai_id: b.dataset.rs }))) Pages.absensi('perangkat'); } });
  }
};
function dayCols() {
  return [{ key: 'tanggal', label: 'Tanggal', render: x => `<b>${tgl(x.tanggal)}</b><span class="sub">${HARI[new Date(x.tanggal + 'T00:00').getDay()]}</span>` },
    { key: 'masuk', label: 'Masuk', render: x => x.masuk ? `<span class="tabnum">${x.masuk}</span> ${badge(x.status_masuk)}` : badge(x.status_masuk) },
    { key: 'pulang', label: 'Pulang', render: x => x.pulang ? `<span class="tabnum">${x.pulang}</span> ${badge(x.status_pulang)}` : '—' }, { key: 'alasan', label: 'Alasan' }];
}
function fotoBtn(id) { return id && hasRole('KS', 'SDM', 'KY') ? ` <button class="btn btn-ghost btn-icon" style="width:28px;height:28px" data-foto="${id}" title="Lihat foto absen">${ic('photo_camera')}</button>` : ''; }
async function showFoto(id) {
  const m = modal({ title: 'Foto Saat Absen', body: `<div class="center">${skeleton(1)}</div>` });
  try { const r = await API.call('absenFoto', { id }); $('.modal-body', m).innerHTML = `<img src="${r.data_url}" alt="Foto absen" style="border-radius:12px;max-height:60vh;transform:scaleX(-1)">`; }
  catch (e) { $('.modal-body', m).innerHTML = emptyState('no_photography', 'Foto tidak tersedia', esc(e.message)); }
}

/* ---------- RAPOR KINERJA ---------- */
Pages.rapor = async function () {
  if (!hasRole(RAPOR_ADMIN)) return Pages.raporDetail(S.user.id);
  const r = await API.call('raporList', { unit_id: unitParam() });
  const fin = r.items.filter(x => x.status === 'Final');
  $('#view').innerHTML = pageHead('Kepegawaian', 'Rapor Kinerja Pegawai', `${esc(S.periode.tahun_ajaran)} · Semester ${esc(S.periode.semester)}`) +
    `<div class="grid g4 mb">${statCard('task', `${fin.length}/${r.items.length}`, 'Rapor final', 'green', progress(r.items.length ? fin.length / r.items.length * 100 : 0))}${statCard('workspace_premium', fin.length ? nil(fin.reduce((a, x) => a + Number(x.nilai_akhir), 0) / fin.length) : '—', 'Rata-rata nilai akhir', 'gold')}
      ${statCard('star', fin.filter(x => Number(x.nilai_akhir) >= 90).length, 'Predikat Istimewa')}${statCard('support', fin.filter(x => Number(x.nilai_akhir) < 60).length, 'Perlu pembinaan', 'red')}</div>
    ${fin.length ? `<div class="card mb"><div class="card-head"><h3>${ic('bar_chart', 'fill')} Nilai Akhir per Pegawai</h3></div><div class="card-body"><div class="chart-box"><canvas id="c-rp"></canvas></div></div></div>` : ''}<div class="card" id="rp"></div>`;
  if (fin.length) drawChart('c-rp', 'bar', fin.map(x => x.nama.split(' ').slice(0, 2).join(' ')), [{ label: 'Nilai akhir', data: fin.map(x => Number(x.nilai_akhir)) }], { max: 100 });
  dataTable($('#rp'), { rows: r.items, exportName: 'rapor-kinerja', filters: [{ key: 'ranah', label: 'Semua ranah', options: ['Guru', 'TU', 'Keuangan', 'Kebersihan', 'Keamanan'].map(x => ({ v: x, l: x })) }, { key: 'status', label: 'Semua status', options: ['Belum', 'Draf', 'Final'].map(x => ({ v: x, l: x })) }],
    columns: [{ key: 'nama', label: 'Pegawai', render: x => `<a href="#/rapor/${x.pegawai_id}"><b>${esc(x.nama)}</b></a><span class="sub">${esc(x.jabatan || '')}</span>` }, { key: 'ranah', label: 'Ranah' },
      { key: 'nilai_akhir', label: 'Nilai', render: x => x.nilai_akhir ? `<b>${nil(x.nilai_akhir)}</b>` : '—' }, { key: 'predikat', label: 'Predikat', render: x => x.predikat ? `<span class="badge b-gold">${esc(x.predikat)}</span>` : '—' },
      { key: 'status', label: 'Status', render: x => badge(x.status) }, { key: 'a', label: '', noExport: true, render: x => `<span class="row nowrap" style="gap:4px">${x.pdf_url ? `<a class="btn btn-sm btn-ghost" href="${esc(x.pdf_url)}" target="_blank" rel="noopener">${ic('picture_as_pdf')}</a>` : ''}<a class="btn btn-sm btn-outline" href="#/rapor/${x.pegawai_id}">${hasRole('KS', 'SDM') && x.status !== 'Final' ? 'Nilai' : 'Lihat'}</a></span>` }] });
};

Pages.raporDetail = async function (pid) {
  const r = await API.call('raporGet', { pegawai_id: pid });
  if (r.belum) {
    $('#view').innerHTML = pageHead('Kepegawaian', 'Rapor Kinerja Saya', `${esc(S.periode.tahun_ajaran)} · Semester ${esc(S.periode.semester)}`) + `<div class="card">${emptyState('hourglass_top', 'Rapor belum terbit', 'Rapor kinerja akan tampil di sini setelah difinalkan oleh Kepala Sekolah.')}</div>`;
    return;
  }
  const p = r.pegawai, rp = r.rapor, k = r.komponen, W = r.simulasi.bobot;
  const sk = (rp && rp.skor) || {}, edit = r.bisa_ubah;
  const final = rp && rp.status === 'Final';
  const L = ['', 'Kurang', 'Cukup', 'Baik', 'Sangat baik'];
  const komp = [['absensi', 'Kehadiran & ketepatan', 'event_available'], ['sop', 'Kepatuhan SOP', 'task_alt'], ['dokumen', 'Kelengkapan dokumen', 'folder_open'], ['supervisi', 'Nilai supervisi', 'visibility']].filter(x => k[x[0]]);
  $('#view').innerHTML = pageHead('Rapor Kinerja · ' + esc(p.ranah), esc(p.nama), `${esc(p.jabatan || '')} · ${esc(r.tahun_ajaran)} Semester ${esc(r.semester)} ${rp ? badge(rp.status) : badge('Belum')}`,
    `${hasRole(RAPOR_ADMIN) ? `<a class="btn btn-ghost" href="#/rapor">${ic('arrow_back')} Kembali</a>` : ''}${rp ? `<a class="btn btn-navy" href="#/cetak/rapor/${p.id}">${ic('print')} Cetak Kop Resmi</a>` : ''}${rp && rp.pdf_url ? `<a class="btn btn-outline" href="${esc(rp.pdf_url)}" target="_blank" rel="noopener">${ic('cloud_download')} Arsip PDF</a>` : ''}`) +
  `<div class="welcome mb"><div><span class="eyebrow">Nilai Akhir ${final ? '' : '(simulasi)'}</span><h2 id="na">${nil(final ? rp.nilai_akhir : r.simulasi.nilai)}</h2><p id="pd">${esc(final ? rp.predikat : predikatR(r.simulasi.nilai))}</p></div>
    <div class="acts small" style="color:#fff">Bobot: Penilaian ${W.penilaian}% · Kehadiran ${W.absensi}% · SOP ${W.sop}%${k.dokumen ? ' · Dokumen ' + W.dokumen + '%' : ''}${k.supervisi ? ' · Supervisi ' + W.supervisi + '%' : ''}</div></div>
  <div class="grid g4 mb">${komp.map(x => statCard(x[2], k[x[0]].skor === null ? '—' : nil(k[x[0]].skor), x[1] + ' (otomatis)', '', k[x[0]].skor !== null ? progress(k[x[0]].skor) : '<div class="small muted">Belum ada data</div>')).join('')}</div>
  <div class="grid g-2-1"><div class="card"><div class="card-head"><h3>${ic('rate_review', 'fill')} Penilaian Kepala Sekolah</h3><span class="small muted">Skala 1–4</span></div><div class="card-body" id="ri">
    ${r.indikator.map(i => `<div class="ind-row"><div><b>${esc(i.aspek)}</b><div class="small muted">${esc(i.uraian)}</div></div>${edit ? `<div class="scale">${[1, 2, 3, 4].map(n => `<label title="${L[n]}"><input type="radio" name="r_${i.id}" value="${n}" ${String(sk[i.id]) === String(n) ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div>` : `<span class="badge b-gold">${sk[i.id] ? sk[i.id] + ' · ' + L[sk[i.id]] : '-'}</span>`}</div>`).join('')}
  </div></div>
  <div class="stack"><div class="card card-pad"><div class="form">
    ${field('Catatan Kepala Sekolah', edit && hasRole('KS') ? `<textarea id="c-ks">${esc(rp ? rp.catatan_ks : '')}</textarea>` : `<p>${esc(rp && rp.catatan_ks || '—')}</p>`)}
    ${field('Catatan SDM Yayasan', hasRole('SDM') ? `<textarea id="c-sdm">${esc(rp ? rp.catatan_sdm : '')}</textarea>` : `<p>${esc(rp && rp.catatan_sdm || '—')}</p>`)}</div>
    ${edit ? `<div class="stack mt"><button class="btn btn-outline" id="rp-d">${ic('save')} Simpan Draf</button><button class="btn btn-gold" id="rp-f">${ic('verified')} Finalkan & Terbitkan PDF</button></div>` : ''}</div>
    ${k.absensi && k.absensi.detail ? `<div class="card card-pad small"><b>Rincian kehadiran semester</b><div class="muted mt">${k.absensi.detail.hadir} hadir / ${k.absensi.detail.hari_kerja} hari kerja · ${k.absensi.detail.terlambat} terlambat · ${k.absensi.detail.pulang_awal} pulang awal</div></div>` : ''}</div></div>`;
  if (!edit) return;
  const calc = () => {
    let s = 0, w = 0; r.indikator.forEach(i => { const c = $(`input[name="r_${i.id}"]:checked`); if (c) { const b = Number(i.bobot || 1); s += Number(c.value) * b; w += b; } });
    const nP = w ? s / w / 4 * 100 : null;
    let t = 0, tw = 0; if (nP !== null) { t += nP * W.penilaian; tw += W.penilaian; }
    ['absensi', 'sop', 'dokumen', 'supervisi'].forEach(x => { if (k[x] && k[x].skor !== null && k[x].skor !== undefined) { t += k[x].skor * W[x]; tw += W[x]; } });
    const v = tw ? t / tw : null; $('#na').textContent = nil(v); $('#pd').textContent = predikatR(v);
  };
  $('#ri').addEventListener('change', calc);
  const save = async (btn, final) => {
    const skor = {}; r.indikator.forEach(i => { const c = $(`input[name="r_${i.id}"]:checked`); if (c) skor[i.id] = Number(c.value); });
    if (final && Object.keys(skor).length < r.indikator.length) return toast('Semua indikator wajib dinilai sebelum difinalkan.', 'error');
    if (final && !await confirmBox('Rapor akan difinalkan, PDF dibuat, dan pegawai diberi tahu. Lanjutkan?')) return;
    const d = { pegawai_id: p.id, skor, final };
    if ($('#c-ks')) d.catatan_ks = $('#c-ks').value; if ($('#c-sdm')) d.catatan_sdm = $('#c-sdm').value;
    if (await run(btn, () => API.call('raporSave', d))) Pages.raporDetail(p.id);
  };
  $('#rp-d').onclick = e => save(e.currentTarget, false);
  $('#rp-f').onclick = e => save(e.currentTarget, true);
};
function predikatR(n) { if (n === null || n === undefined) return '—'; return n >= 90 ? 'Istimewa' : n >= 80 ? 'Sangat Baik' : n >= 70 ? 'Baik' : n >= 60 ? 'Cukup' : 'Perlu Pembinaan'; }

/* ---------- SURAT KEPUTUSAN ---------- */
Pages.sk = async function (tab) {
  const admin = hasRole('KY', 'SDM', 'PY', 'KS');
  tab = tab || (hasRole('KY') ? 'Diusulkan' : admin ? 'semua' : 'Disahkan');
  const r = await API.call('skList', { unit_id: unitParam(), pegawai_id: admin ? '' : S.user.id });
  const rows = tab === 'semua' ? r.items : r.items.filter(x => x.status === tab);
  const cnt = s => r.items.filter(x => x.status === s).length;
  const tabs = admin ? [['Diusulkan', (hasRole('KY') ? 'Menunggu Pengesahan' : 'Diusulkan') + ` (${cnt('Diusulkan')})`], ['Dikembalikan', `Dikembalikan (${cnt('Dikembalikan')})`], ['Disahkan', `Disahkan (${cnt('Disahkan')})`], ['semua', 'Semua']] : [];
  $('#view').innerHTML = pageHead('Kepegawaian', 'Surat Keputusan', admin ? 'Usulan Kepala Sekolah → pengesahan Ketua Yayasan' : 'SK yang Anda miliki', hasRole('KS') ? `<a class="btn btn-gold" href="#/sk/baru">${ic('post_add')} Usulkan SK</a>` : '') +
    (tabs.length ? `<div class="tabs">${tabs.map(t => `<button class="tab ${t[0] === tab ? 'active' : ''}" data-t="${t[0]}">${t[1]}</button>`).join('')}</div>` : '') + `<div class="card" id="skt"></div>`;
  $$('.tab').forEach(b => b.onclick = () => Pages.sk(b.dataset.t));
  dataTable($('#skt'), { rows, exportName: 'surat-keputusan', empty: tab === 'Diusulkan' ? 'Tidak ada usulan yang menunggu.' : 'Belum ada SK.', columns: [
    { key: 'nomor', label: 'Nomor', render: x => `<a href="#/sk/${x.id}"><b class="nowrap">${esc(x.nomor || '(belum bernomor)')}</b></a><span class="sub">${esc(x.template_nama)}</span>` },
    { key: 'pegawai_nama', label: 'Pegawai' }, { key: 'perihal', label: 'Perihal' },
    { key: 'tgl_mulai', label: 'Masa berlaku', value: x => x.tgl_mulai, render: x => `<span class="nowrap">${tgl(x.tgl_mulai)}${x.tgl_akhir ? ' – ' + tgl(x.tgl_akhir) : ''}</span>` },
    { key: 'status', label: 'Status', render: x => badge(x.status) + (x.pengusul_nama ? `<span class="sub">oleh ${esc(x.pengusul_nama)}</span>` : '') },
    { key: 'a', label: '', noExport: true, render: x => `<span class="row nowrap" style="gap:4px">${x.status === 'Disahkan' ? `<a class="btn btn-sm btn-ghost" href="#/cetak/sk/${x.id}" title="Cetak kop resmi">${ic('print')}</a>` : ''}<a class="btn btn-sm btn-outline" href="#/sk/${x.id}">${hasRole('KY') && x.status === 'Diusulkan' ? 'Tinjau' : 'Buka'}</a></span>` }] });
};

Pages.skBaru = async function (edit) {
  if (!hasRole('KS')) return go('/sk');
  const [tp, pg] = await Promise.all([API.call('skTemplates'), API.call('pegawaiList', { unit_id: unitParam() })]);
  const peg = pg.items.filter(p => !(p.roles || '').match(/(^|,)(KY|SDM|PY)(,|$)/) || (p.roles || '').match(/(^|,)KS(,|$)/)); // pengurus yayasan yang merangkap Kepsek tetap bisa dibuatkan SK
  $('#view').innerHTML = pageHead('Surat Keputusan', 'Usulkan SK', 'Usulan akan ditinjau dan disahkan oleh Ketua Yayasan', `<a class="btn btn-ghost" href="#/sk">${ic('arrow_back')} Batal</a>`) +
  `<form id="skf"><div class="grid g-2-1"><div class="stack">
    <div class="card card-pad"><div class="form g2">
      ${field('Jenis / template SK *', `<select name="template_id" id="tp">${opt(tp.items, '', 'id', 'nama', '— pilih —')}</select>`, '', 'full')}
      ${field('Perihal *', '<input type="text" name="perihal" id="ph" placeholder="mis. Pengangkatan sebagai Pegawai Tetap">', '', 'full')}
      ${field('Berlaku mulai', `<input type="date" name="tgl_mulai" value="${esc(S.periode.mulai || todayISO())}">`)}${field('Berlaku sampai', '<input type="date" name="tgl_akhir">', 'Kosongkan bila tidak dibatasi')}
      ${field('Jabatan (untuk SK)', '<input type="text" name="jabatan" placeholder="mis. Wakil Kepala Sekolah Bidang Kurikulum">', 'Kosongkan untuk memakai jabatan saat ini')}${field('Kelas / mapel', '<input type="text" name="kelas" placeholder="mis. 1A">')}
      ${field('Keterangan tambahan', '<textarea name="keterangan" style="min-height:60px" placeholder="Untuk SK Lainnya: isi diktum keputusan"></textarea>', '', 'full')}</div></div>
    <div class="card card-pad">${field('Laporan kelayakan *', '<textarea name="laporan_kelayakan" id="lk" style="min-height:140px" placeholder="Uraikan alasan pegawai layak mendapatkan SK ini: kinerja, kedisiplinan, hasil supervisi, adab, dll."></textarea>', 'Yayasan mempertimbangkan laporan ini sebelum mengesahkan.')}
      <button type="button" class="btn btn-sm btn-outline mt" id="auto">${ic('auto_awesome')} Isi otomatis dari data pegawai</button></div>
  </div><div class="stack"><div class="card"><div class="card-head"><h3>${ic('group', 'fill')} Pegawai</h3><span class="badge b-navy" id="sel-c">0 dipilih</span></div>
    <div class="card-body"><div class="search mb">${ic('search')}<input type="search" id="pq" placeholder="Cari pegawai"></div><div id="plist" style="max-height:420px;overflow:auto">${peg.map(p => `<label class="check" style="display:flex;padding:7px 0;border-bottom:1px dashed var(--outline-variant)" data-n="${esc(p.nama.toLowerCase())}"><input type="checkbox" name="pegawai_ids" data-multi value="${p.id}"><span><b>${esc(p.nama)}</b><span class="small muted" style="display:block">${esc(p.jabatan || '')} · ${esc(p.status_kepegawaian || '-')}</span></span></label>`).join('')}</div>
    <p class="small muted mt">Pilih lebih dari satu untuk SK kolektif (mis. SK Wali Kelas). Setiap pegawai mendapat SK sendiri.</p></div></div>
    <button type="submit" class="btn btn-gold btn-lg btn-block">${ic('send')} Kirim Usulan ke Yayasan</button></div></div></form>`;
  $('#tp').onchange = e => { const t = tp.items.find(x => x.id === e.target.value); if (t && !$('#ph').value) $('#ph').value = t.nama.replace(/^SK\s*/, ''); };
  $('#pq').oninput = e => $$('#plist label').forEach(l => l.style.display = l.dataset.n.includes(e.target.value.toLowerCase()) ? 'flex' : 'none');
  $('#plist').onchange = () => { $('#sel-c').textContent = $$('#plist input:checked').length + ' dipilih'; };
  $('#auto').onclick = async e => {
    const ids = $$('#plist input:checked').map(x => x.value); if (ids.length !== 1) return toast('Pilih tepat satu pegawai untuk isi otomatis.', 'error');
    const d = await run(e.currentTarget, () => API.call('raporGet', { pegawai_id: ids[0] })); if (!d) return;
    const k = d.komponen, ab = k.absensi && k.absensi.detail;
    $('#lk').value = `Berdasarkan data NISMS semester ${d.tahun_ajaran} ${d.semester}, ${d.pegawai.nama} (${d.pegawai.jabatan || '-'}):\n` +
      (ab ? `• Kehadiran ${pct(ab.persen_hadir)} (${ab.hadir}/${ab.hari_kerja} hari), tepat waktu ${pct(ab.persen_tepat)}, ${ab.terlambat} kali terlambat.\n` : '') +
      (k.sop && k.sop.skor !== null ? `• Kepatuhan pelaksanaan SOP ${pct(k.sop.skor)}.\n` : '') + (k.supervisi && k.supervisi.skor !== null ? `• Rata-rata nilai supervisi ${nil(k.supervisi.skor)}.\n` : '') + (k.dokumen && k.dokumen.skor !== null ? `• Kelengkapan dokumen pembelajaran ${pct(k.dokumen.skor)}.\n` : '') +
      (d.rapor && d.rapor.status === 'Final' ? `• Rapor kinerja: ${nil(d.rapor.nilai_akhir)} (${d.rapor.predikat}).\n` : '') + `Dengan pertimbangan tersebut, yang bersangkutan kami usulkan untuk ditetapkan sesuai perihal di atas.`;
  };
  $('#skf').onsubmit = async e => {
    e.preventDefault(); const f = formObj(e.target);
    if (!f.template_id) return toast('Pilih jenis SK.', 'error'); if (!(f.pegawai_ids || []).length) return toast('Pilih minimal satu pegawai.', 'error');
    const d = { template_id: f.template_id, pegawai_ids: f.pegawai_ids, perihal: f.perihal, tgl_mulai: f.tgl_mulai, tgl_akhir: f.tgl_akhir, laporan_kelayakan: f.laporan_kelayakan, data: { jabatan: f.jabatan, kelas: f.kelas, keterangan: f.keterangan, tahun_ajaran: S.periode.tahun_ajaran } };
    if (await run(e.submitter, () => API.call('skPropose', d))) go('/sk');
  };
};

Pages.skDetail = async function (id) {
  const r = await API.call('skGet', { id });
  const s = r.item, p = r.pegawai, K = r.kelayakan;
  const acts = [];
  if (r.bisa_sahkan) acts.push(`<button class="btn btn-outline" id="b-kb">${ic('undo')} Kembalikan</button><button class="btn btn-gold" id="b-sh">${ic('verified')} Sahkan SK</button>`);
  if (r.bisa_ubah) acts.push(`<button class="btn btn-gold" id="b-ub">${ic('edit')} Perbaiki & Ajukan Ulang</button>`);
  acts.push(`<a class="btn btn-navy" href="#/cetak/sk/${id}">${ic('print')} ${s.status === 'Disahkan' ? 'Cetak Kop Resmi' : 'Pratinjau Kop'}</a>`);
  if (s.pdf_url) acts.push(`<a class="btn btn-outline" href="${esc(s.pdf_url)}" target="_blank" rel="noopener" title="Arsip PDF di Google Drive">${ic('cloud_download')} Arsip PDF</a>`);
  if (s.pdf_basah_url && hasRole('KY', 'SDM', 'KS')) acts.push(`<a class="btn btn-ghost" href="${esc(s.pdf_basah_url)}" target="_blank" rel="noopener">${ic('draw')} Arsip untuk TTD basah</a>`);
  if (hasRole('KY') && s.status === 'Disahkan') acts.push(`<button class="btn btn-danger" id="b-cb">${ic('block')} Cabut</button>`);
  const steps = [['Diusulkan', 'Kepala Sekolah', s.pengusul_nama, s.diusulkan_at], ['Disahkan', 'Ketua Yayasan', s.pengesah_nama, s.disahkan_at]];
  $('#view').innerHTML = pageHead('Surat Keputusan · ' + esc(s.template_nama), esc(s.nomor || 'Usulan SK'), `${badge(s.status)} ${esc(s.perihal)}`, `<a class="btn btn-ghost" href="#/sk">${ic('arrow_back')}</a>${acts.join('')}`) +
  (s.catatan_yayasan && s.status !== 'Disahkan' ? `<div class="card card-pad mb" style="border-left:4px solid var(--gold)"><b>${ic('feedback', 'fill')} Catatan Yayasan:</b> ${esc(s.catatan_yayasan)}</div>` : '') +
  `<div class="grid g-2-1"><div class="stack">
    <div class="card"><div class="card-head"><h3>${ic('description', 'fill')} Rincian SK</h3></div><div class="card-body"><dl class="kv">
      <dt>Pegawai</dt><dd><a href="#/pegawai/${p.id}">${esc(p.nama)}</a> · NIY ${esc(p.niy || '-')}</dd><dt>Jabatan saat ini</dt><dd>${esc(p.jabatan || '-')} (${esc(p.status_kepegawaian || '-')})</dd>
      <dt>Unit</dt><dd>${esc(s.unit_nama)}</dd><dt>Jenis</dt><dd>${esc(s.template_nama)}</dd><dt>Perihal</dt><dd>${esc(s.perihal)}</dd>
      <dt>Masa berlaku</dt><dd>${tgl(s.tgl_mulai)} – ${s.tgl_akhir ? tgl(s.tgl_akhir) : 'tidak dibatasi'}</dd>
      ${s.data.jabatan ? `<dt>Jabatan dalam SK</dt><dd>${esc(s.data.jabatan)}</dd>` : ''}${s.data.kelas ? `<dt>Kelas / mapel</dt><dd>${esc(s.data.kelas)}</dd>` : ''}${s.data.keterangan ? `<dt>Keterangan</dt><dd>${esc(s.data.keterangan)}</dd>` : ''}</dl></div></div>
    <div class="card"><div class="card-head"><h3>${ic('fact_check', 'fill')} Laporan Kelayakan dari Kepala Sekolah</h3></div><div class="card-body"><p style="white-space:pre-line">${esc(s.laporan_kelayakan)}</p></div></div>
    ${K ? `<div class="card"><div class="card-head"><h3>${ic('insights', 'fill')} Data Pendukung (otomatis)</h3></div><div class="card-body"><div class="grid g4">
      ${[['Kehadiran', K.komponen.absensi], ['Kepatuhan SOP', K.komponen.sop], ['Dokumen', K.komponen.dokumen], ['Supervisi', K.komponen.supervisi]].filter(x => x[1]).map(x => miniMetric(x[0], x[1].skor === null ? '—' : nil(x[1].skor), x[1].skor)).join('')}</div>
      ${K.rapor_terakhir ? `<p class="mt">Rapor kinerja terakhir: <b>${nil(K.rapor_terakhir.nilai_akhir)}</b> ${badge(K.rapor_terakhir.predikat)} (${esc(K.rapor_terakhir.tahun_ajaran)} ${esc(K.rapor_terakhir.semester)})</p>` : '<p class="muted mt">Belum ada rapor kinerja final.</p>'}
      ${K.supervisi.length ? `<div class="chart-box sm mt"><canvas id="c-ks"></canvas></div>` : ''}
      ${K.sk_lain.length ? `<h4 class="mt">SK sebelumnya</h4>${K.sk_lain.map(x => `<div class="small">${esc(x.nomor)} · ${esc(x.jenis)} · ${tgl(x.tgl_mulai)}${x.tgl_akhir ? ' – ' + tgl(x.tgl_akhir) : ''}</div>`).join('')}` : ''}</div></div>` : ''}
  </div><div class="stack"><div class="card"><div class="card-head"><h3>${ic('route', 'fill')} Alur Pengesahan</h3></div><div class="card-body"><ul class="timeline">${steps.map(x => `<li class="${x[3] ? 'on' : ''}"><b>${x[0]}</b><div class="small muted">${x[1]}${x[2] ? ': ' + esc(x[2]) : ''}</div><div class="small muted">${x[3] ? tgl(x[3], true) : 'menunggu'}</div></li>`).join('')}</ul></div></div></div></div>`;
  if (K && K.supervisi.length) drawChart('c-ks', 'line', K.supervisi.map(x => x.periode), [{ label: 'Nilai supervisi', data: K.supervisi.map(x => x.akhir) }], { max: 100 });
  const on = (sel, f) => { const b = $(sel); if (b) b.onclick = f; };
  on('#b-sh', async e => { const c = await confirmBox(`Sahkan SK untuk <b>${esc(p.nama)}</b>? Nomor dibuat otomatis, PDF bertanda tangan diterbitkan, dan pegawai menerima email.`, { ok: 'Sahkan', input: 'Catatan (opsional)' }); if (c === null) return; if (await run(e.currentTarget, () => API.call('skDecide', { id, keputusan: 'Disahkan', catatan: c }))) Pages.skDetail(id); });
  on('#b-kb', async () => { const c = await confirmBox('Kembalikan usulan ke Kepala Sekolah.', { input: 'Catatan pertimbangan (wajib)', ok: 'Kembalikan' }); if (c) { if (await run(null, () => API.call('skDecide', { id, keputusan: 'Dikembalikan', catatan: c }))) Pages.skDetail(id); } else if (c === '') toast('Catatan wajib diisi.', 'error'); });
  on('#b-cb', async () => { const c = await confirmBox('Cabut SK ini? Tindakan tercatat di riwayat.', { input: 'Alasan pencabutan (wajib)', danger: true, ok: 'Cabut SK' }); if (c) { if (await run(null, () => API.call('skRevoke', { id, catatan: c }))) Pages.skDetail(id); } });
  on('#b-ub', () => {
    const m = modal({ title: 'Perbaiki Usulan SK', wide: true, body: `<form class="form g2" id="uf">${field('Perihal', `<input type="text" name="perihal" value="${esc(s.perihal)}">`, '', 'full')}${field('Berlaku mulai', `<input type="date" name="tgl_mulai" value="${esc(s.tgl_mulai)}">`)}${field('Berlaku sampai', `<input type="date" name="tgl_akhir" value="${esc(s.tgl_akhir)}">`)}
      ${field('Jabatan dalam SK', `<input type="text" name="jabatan" value="${esc(s.data.jabatan || '')}">`)}${field('Kelas / mapel', `<input type="text" name="kelas" value="${esc(s.data.kelas || '')}">`)}${field('Keterangan', `<textarea name="keterangan">${esc(s.data.keterangan || '')}</textarea>`, '', 'full')}${field('Laporan kelayakan', `<textarea name="laporan_kelayakan" style="min-height:130px">${esc(s.laporan_kelayakan)}</textarea>`, '', 'full')}</form>`,
      foot: `<button class="btn btn-ghost" data-close>Batal</button><button class="btn btn-gold" id="uf-ok">${ic('send')} Ajukan Ulang</button>` });
    $('#uf-ok', m).onclick = async e => { const f = formObj($('#uf', m)); if (await run(e.target, () => API.call('skUpdate', { id, perihal: f.perihal, tgl_mulai: f.tgl_mulai, tgl_akhir: f.tgl_akhir, laporan_kelayakan: f.laporan_kelayakan, data: Object.assign({}, s.data, { jabatan: f.jabatan, kelas: f.kelas, keterangan: f.keterangan }) }))) { m.close(); Pages.skDetail(id); } };
  });
};
