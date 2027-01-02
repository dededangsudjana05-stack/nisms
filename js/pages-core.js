/* ==========================================================
   HALAMAN INTI: Beranda, Notifikasi, Profil, Pegawai, Rombel,
   Pengaturan, Log
   ========================================================== */

/* ---------- BERANDA (berbeda per jabatan) ---------- */
Pages.dashboard = async function () {
  const v = $('#view');
  const r = await API.call('dashboard', { unit_id: unitParam() });
  const u = S.user, p = r.pribadi;
  const jam = new Date().getHours();
  const salam = jam < 11 ? 'Selamat pagi' : jam < 15 ? 'Selamat siang' : jam < 18 ? 'Selamat sore' : 'Selamat malam';
  let h = `<div class="welcome"><div><span class="eyebrow">Assalamu'alaikum · ${salam}</span><h2>${esc(u.nama)}</h2><p>${esc(roleLabel())} · ${esc(unitName(unitParam()))} · ${tglPanjang()}</p></div>
    <div class="acts">${p ? `<a class="btn btn-gold" href="#/absen">${ic('face')} Absen Sekarang</a>` : ''}${p ? `<a class="btn btn-on-navy" href="#/tugas-sop">${ic('task_alt')} Tugas SOP</a>` : `<a class="btn btn-on-navy" href="#/sk">${ic('workspace_premium')} Surat Keputusan</a>`}</div></div>`;

  if (p) {
    const a = p.absen;
    const absenTxt = a.masuk ? a.masuk.substring(11, 16) + (a.pulang ? ' – ' + a.pulang.substring(11, 16) : '') : 'Belum';
    h += `<div class="grid g4 mt">
      ${statCard('login', absenTxt, 'Absen hari ini ' + (a.masuk_status ? badge(a.masuk_status) : ''), a.masuk ? 'green' : 'red', `<div class="small muted">${a.libur ? 'Jadwal: libur' : 'Jadwal ' + esc(a.jam_masuk) + '–' + esc(a.jam_pulang)}</div>`)}
      ${statCard('task_alt', `${p.sop.selesai}/${p.sop.wajib}`, 'Langkah SOP terlaksana', 'gold', p.sop.wajib ? progress(p.sop.selesai / p.sop.wajib * 100) : '')}
      ${statCard('event_available', pct(p.rekap_bulan.persen_hadir), 'Kehadiran bulan ini', '', `<div class="small muted">${p.rekap_bulan.terlambat} kali terlambat</div>`)}
      ${p.dokumen ? statCard('folder_open', pct(p.dokumen.persen), 'Dokumen disetujui', '', `<div class="small muted">${p.dokumen.belum} belum/revisi</div>`) : statCard('workspace_premium', p.sk_aktif, 'SK aktif milik Anda')}
    </div>`;
    if (p.muhasabah_pending.length || p.supervisi) {
      h += `<div class="grid g2 mt">`;
      if (p.muhasabah_pending.length) h += `<a class="card card-pad row" href="#/supervisi/${p.muhasabah_pending[0].id}" style="text-decoration:none;border-left:4px solid var(--gold)"><span class="stat"><span class="ic gold">${ic('self_improvement', 'fill')}</span></span><div><b>Muhasabah menunggu</b><div class="small muted">Hasil supervisi ${tgl(p.muhasabah_pending[0].tanggal)} sudah tersedia. Isi refleksi Anda maksimal 3 hari.</div></div></a>`;
      if (p.supervisi) h += `<a class="card card-pad row" href="#/supervisi/${p.supervisi.id}" style="text-decoration:none"><span class="stat"><span class="ic">${ic('event', 'fill')}</span></span><div><b>Supervisi ${esc(p.supervisi.tahap || '')} terjadwal</b><div class="small muted">${tgl(p.supervisi.tanggal)} ${esc(p.supervisi.jam || '')} · Kelas ${esc(p.supervisi.kelas || '-')}</div></div></a>`;
      h += `</div>`;
    }
  }

  const cards = r.unit_cards || [];
  if (r.antrean.length || cards.length) {
    h += `<div class="grid ${r.antrean.length && cards.length ? 'g-1-2' : ''} mt">`;
    if (r.antrean.length) h += `<div class="card"><div class="card-head"><h3>${ic('pending_actions', 'fill')} Perlu Tindakan</h3><span class="badge b-gold">${r.antrean.length}</span></div><div class="card-body" style="padding-top:4px;padding-bottom:4px"><ul class="queue">${r.antrean.map(q => `<li><a href="#${q.link}"><span class="ic">${ic(q.ikon)}</span><span>${esc(q.teks)}</span>${ic('chevron_right', 'chev')}</a></li>`).join('')}</ul></div></div>`;
    if (cards.length) h += `<div class="stack">${cards.map(c => `<div class="card"><div class="card-head"><h3>${ic('apartment', 'fill')} ${esc(c.nama)}</h3><span class="small muted">${c.pegawai} pegawai</span></div>
      <div class="card-body"><div class="grid ${c.sop_bulan !== undefined ? 'g4' : 'g2'}">
        ${miniMetric('Hadir hari ini', `${c.hadir_hari_ini}/${c.pegawai}`, c.pegawai ? c.hadir_hari_ini / c.pegawai * 100 : 0, c.terlambat_hari_ini ? c.terlambat_hari_ini + ' terlambat' : '')}
        ${miniMetric('Kehadiran bulan ini', pct(c.kehadiran_bulan), c.kehadiran_bulan)}
        ${c.sop_bulan !== undefined ? miniMetric('Kepatuhan SOP', pct(c.sop_bulan), c.sop_bulan) + miniMetric('Dokumen disetujui', pct(c.dokumen), c.dokumen, c.supervisi !== null ? 'Supervisi rata-rata ' + nil(c.supervisi) : '') : ''}
      </div></div></div>`).join('')}</div>`;
    h += `</div>`;
  }
  if (r.tren_kehadiran && r.tren_kehadiran.length) h += `<div class="card mt"><div class="card-head"><h3>${ic('trending_up', 'fill')} Tren Kehadiran 6 Bulan</h3><a class="btn btn-sm btn-outline" href="#/absensi">Rekap lengkap</a></div><div class="card-body"><div class="chart-box sm"><canvas id="ch-tren"></canvas></div></div></div>`;

  // Pintasan
  const quick = navItems().flatMap(g => g.items).filter(i => !['/beranda', '/notifikasi'].includes(i.r)).slice(0, 8);
  h += `<div class="mt2"><span class="eyebrow">Pintasan</span><div class="modgrid mt">${quick.map(q => `<a class="modcard" href="#${q.r}" style="text-decoration:none"><span class="ic">${ic(q.i)}</span><div><h4>${q.t}</h4></div></a>`).join('')}</div></div>`;
  v.innerHTML = h;
  if (r.tren_kehadiran && r.tren_kehadiran.length) drawChart('ch-tren', 'line', r.tren_kehadiran.map(x => x.bulan), [{ label: 'Kehadiran (%)', data: r.tren_kehadiran.map(x => x.persen) }], { max: 100 });
};
function miniMetric(label, val, p, sub = '') {
  return `<div><div class="small muted">${label}</div><div style="font:700 20px var(--f-display);color:var(--heading);margin:2px 0 6px">${val}</div>${progress(p)}${sub ? `<div class="small muted" style="margin-top:4px">${esc(sub)}</div>` : ''}</div>`;
}

/* ---------- NOTIFIKASI ---------- */
Pages.notifikasi = async function () {
  const r = await API.call('notifList');
  setUnread(r.unread);
  $('#view').innerHTML = pageHead('Kotak Masuk', 'Notifikasi', r.unread + ' belum dibaca', r.unread ? `<button class="btn btn-outline" id="read-all">${ic('done_all')} Tandai semua dibaca</button>` : '') +
    (r.items.length ? `<p class="small muted show-m" style="margin:-6px 0 10px">${ic('swipe')} Geser ke kiri untuk menghapus, ke kanan untuk menandai sudah dibaca.</p>` : '') +
    `<div class="card">${r.items.length ? `<ul class="queue swipe-list" style="padding:4px 16px">${r.items.map(n => `<li data-swipe data-swipe-left ${n.dibaca !== 'Y' ? 'data-swipe-right' : ''} data-id="${n.id}" data-baru="${n.dibaca !== 'Y' ? 1 : 0}">
      <span class="sw-bg sw-bg-r">${ic('done_all')} Dibaca</span><span class="sw-bg sw-bg-l">Hapus ${ic('delete')}</span>
      <a class="sw-front" href="${n.link ? '#' + esc(n.link) : '#/notifikasi'}" data-id="${n.id}" style="${n.dibaca === 'Y' ? 'opacity:.62' : ''}">
      <span class="ic" style="${n.dibaca === 'Y' ? 'background:var(--surface-mid);color:var(--outline)' : ''}">${ic('notifications', 'fill')}</span>
      <span style="flex:1;min-width:0"><b>${esc(n.judul)}</b><span class="small muted" style="display:block">${esc(n.pesan)}</span><span class="small muted">${tgl(n.created_at, true)}</span></span>${n.dibaca !== 'Y' ? '<span class="badge b-gold">Baru</span>' : ''}${'<button class="btn btn-ghost btn-icon btn-sm hide-m" data-del="' + n.id + '" title="Hapus">' + ic('delete') + '</button>'}</a></li>`).join('')}</ul>`
    : emptyState('notifications_off', 'Belum ada notifikasi')}</div>`;
  $$('#view .queue a').forEach(a => a.addEventListener('click', e => {
    const del = e.target.closest('[data-del]');
    if (del) { e.preventDefault(); e.stopPropagation(); const li = del.closest('li'); API.call('notifHapus', { id: del.dataset.del }).then(() => { if (li.dataset.baru === '1') setUnread(Math.max(0, S.unread - 1)); li.remove(); }).catch(x => toast(x.message, 'error')); return; }
    API.call('notifRead', { id: a.dataset.id }).catch(() => {});
  }));
  const list = $('#view .swipe-list');
  if (list) list.addEventListener('swipe', e => {
    const li = e.target, id = li.dataset.id, baru = li.dataset.baru === '1';
    if (e.detail.dir === 'left') API.call('notifHapus', { id }).then(() => { if (baru) setUnread(Math.max(0, S.unread - 1)); toast('Notifikasi dihapus.'); }).catch(x => toast(x.message, 'error'));
    else API.call('notifRead', { id }).then(() => { setUnread(Math.max(0, S.unread - 1)); Pages.notifikasi(); }).catch(x => toast(x.message, 'error'));
  });
  const b = $('#read-all'); if (b) b.onclick = async () => { await run(b, () => API.call('notifRead', { all: true })); Pages.notifikasi(); };
};

/* ---------- PROFIL PEGAWAI ---------- */
Pages.profil = async function (id) {
  const r = await API.call('pegawaiGet', { id });
  const p = r.item, self = p.id === S.user.id, admin = hasRole('SDM') || (hasRole('KS') && !self);
  const ab = p.absen_bulan_ini;
  $('#view').innerHTML = pageHead(self ? 'Akun Saya' : 'Data Pegawai', esc(p.nama), esc(p.jabatan || '') + ' · ' + esc(p.unit_nama || ''),
    `${self ? `<button class="btn btn-outline" id="ed-self">${ic('edit')} Ubah Profil</button>` : ''}${admin ? `<button class="btn btn-navy" id="ed-adm">${ic('manage_accounts')} Ubah Data Kepegawaian</button>` : ''}`) +
  `<div class="grid g-1-2">
    <div class="stack">
      <div class="card card-pad center">${avatar(p, 'lg')}<h3 style="margin-top:10px">${esc(p.nama)}</h3><div class="muted small">${esc(p.email)}</div>
        <div class="row mt" style="justify-content:center">${(p.roles || '').split(',').filter(Boolean).map(x => `<span class="badge b-blue">${esc(ROLE_NAMA[x] || x)}</span>`).join('')}</div>
        <div class="row mt" style="justify-content:center">${badge(p.status_kepegawaian || 'Belum')}${p.perangkat ? '<span class="badge b-green">HP absen terdaftar</span>' : '<span class="badge b-red">HP absen belum</span>'}${p.ttd ? '<span class="badge b-purple">TTD tersimpan</span>' : ''}</div>
        ${(self && hasRole('KY', 'KS')) || hasRole('SDM') ? `<button class="btn btn-sm btn-outline mt" id="up-ttd">${ic('draw')} Unggah tanda tangan</button>` : ''}</div>
      <div class="card"><div class="card-head"><h3>${ic('event_available', 'fill')} Kehadiran Bulan Ini</h3></div><div class="card-body">
        <div class="grid g2">${miniMetric('Kehadiran', pct(ab.persen_hadir), ab.persen_hadir)}${miniMetric('Tepat waktu', pct(ab.persen_tepat), ab.persen_tepat)}</div>
        <div class="small muted mt">${ab.hadir} hadir dari ${ab.hari_kerja} hari kerja · ${ab.terlambat} terlambat · ${ab.pulang_awal} pulang awal</div></div></div>
    </div>
    <div class="stack">
      <div class="card"><div class="card-head"><h3>${ic('id_card', 'fill')} Biodata</h3></div><div class="card-body"><dl class="kv">
        ${[['NIY', p.niy], ['Ranah', p.ranah], ['Mapel', p.mapel], ['Kelas diampu', p.kelas_diampu], ['Bergabung', tgl(p.tgl_bergabung)], ['No. HP', p.hp], ['Jenis kelamin', p.jenis_kelamin === 'P' ? 'Perempuan' : p.jenis_kelamin === 'L' ? 'Laki-laki' : ''], ['Tempat, tgl lahir', [p.tempat_lahir, p.tgl_lahir ? tgl(p.tgl_lahir) : ''].filter(Boolean).join(', ')], ['Pendidikan', p.pendidikan], ['Alamat', p.alamat]]
          .map(x => `<dt>${x[0]}</dt><dd>${esc(x[1] || '—')}</dd>`).join('')}</dl></div></div>
      <div class="card"><div class="card-head"><h3>${ic('workspace_premium', 'fill')} Surat Keputusan</h3></div><div class="card-body">${p.sk.length ? `<ul class="timeline">${p.sk.map(s => `<li class="on"><b>${esc(s.nomor)}</b><div class="small muted">${esc(s.perihal)} · ${tgl(s.tgl_mulai)} – ${s.tgl_akhir ? tgl(s.tgl_akhir) : 'sekarang'}</div>${s.pdf_url ? `<a class="small" href="${esc(s.pdf_url)}" target="_blank" rel="noopener">${ic('picture_as_pdf')} Unduh PDF</a>` : ''}</li>`).join('')}</ul>` : '<p class="muted">Belum ada SK yang disahkan.</p>'}</div></div>
      <div class="card"><div class="card-head"><h3>${ic('grading', 'fill')} Rapor Kinerja & Supervisi</h3></div><div class="card-body">
        ${p.rapor.length ? p.rapor.map(x => `<div class="row between" style="padding:6px 0;border-bottom:1px dashed var(--outline-variant)"><span>${esc(x.tahun_ajaran)} ${esc(x.semester)}</span><span class="row"><b>${nil(x.nilai_akhir)}</b>${badge(x.predikat)}${x.pdf_url ? `<a href="${esc(x.pdf_url)}" target="_blank" rel="noopener">${ic('picture_as_pdf')}</a>` : ''}</span></div>`).join('') : '<p class="muted">Belum ada rapor final.</p>'}
        ${p.supervisi.length ? `<div class="chart-box sm mt"><canvas id="ch-sup"></canvas></div>` : ''}</div></div>
    </div>
  </div>`;
  if (p.supervisi.length) drawChart('ch-sup', 'line', p.supervisi.map(x => x.periode), [{ label: 'Teknis', data: p.supervisi.map(x => x.teknis), fill: false }, { label: 'Adab & Keteladanan', data: p.supervisi.map(x => x.adab), fill: false }], { max: 100 });
  const es = $('#ed-self'); if (es) es.onclick = () => profilForm(p);
  const ea = $('#ed-adm'); if (ea) ea.onclick = () => pegawaiForm(p, () => Pages.profil(p.id));
  const ut = $('#up-ttd'); if (ut) ut.onclick = () => {
    const m = modal({ title: 'Unggah Tanda Tangan', body: `<p class="muted">Gunakan gambar PNG berlatar transparan/putih. Tanda tangan dipakai otomatis pada SK dan dokumen resmi.</p>${field('Berkas gambar', '<input type="file" id="ttd-f" accept="image/png,image/jpeg">')}`, foot: `<button class="btn btn-ghost" data-close>Batal</button><button class="btn btn-gold" id="ttd-ok">Simpan</button>` });
    $('#ttd-ok', m).onclick = async e => { const f = await fileToB64($('#ttd-f', m).files[0], { maxW: 600, quality: .92 }).catch(x => toast(x.message, 'error')); if (!f) return toast('Pilih gambar.', 'error'); if (await run(e.target, () => API.call('ttdUpload', { pegawai_id: p.id, file: f }))) { m.close(); Pages.profil(p.id); } };
  };
};

function profilForm(p) {
  const m = modal({
    title: 'Ubah Profil Saya', body: `<form class="form g2" id="pf">
      ${field('Foto profil', '<input type="file" name="foto" accept="image/*">', 'Opsional, maks 5 MB', 'full')}
      ${field('No. HP / WhatsApp', `<input type="text" name="hp" value="${esc(p.hp)}">`)}
      ${field('Jenis kelamin', `<select name="jenis_kelamin">${opt([{ id: 'L', nama: 'Laki-laki' }, { id: 'P', nama: 'Perempuan' }], p.jenis_kelamin, 'id', 'nama', '— pilih —')}</select>`)}
      ${field('Tempat lahir', `<input type="text" name="tempat_lahir" value="${esc(p.tempat_lahir)}">`)}
      ${field('Tanggal lahir', `<input type="date" name="tgl_lahir" value="${esc(p.tgl_lahir)}">`)}
      ${field('Pendidikan terakhir', `<input type="text" name="pendidikan" value="${esc(p.pendidikan)}" placeholder="S1 Pendidikan Agama Islam">`, '', 'full')}
      ${field('Alamat', `<textarea name="alamat">${esc(p.alamat)}</textarea>`, '', 'full')}</form>`,
    foot: `<button class="btn btn-ghost" data-close>Batal</button><button class="btn btn-gold" id="pf-ok">Simpan</button>`
  });
  $('#pf-ok', m).onclick = async e => {
    const d = formObj($('#pf', m)); const f = $('[name=foto]', m).files[0];
    if (f) d.foto = await fileToB64(f, { maxW: 500, quality: .82 });
    if (await run(e.target, () => API.call('profilSave', d))) { m.close(); await loadMe(); S.shell = false; route(); }
  };
}

/* ---------- DATA PEGAWAI ---------- */
Pages.pegawaiList = async function () {
  const [r, dft] = await Promise.all([API.call('pegawaiList', { unit_id: unitParam(), semua: true }), hasRole('KS') ? API.call('daftarList', { unit_id: unitParam() }, { fresh: true }).catch(() => ({ items: [] })) : Promise.resolve({ items: [] })]);
  const RANAH_ROLE = { Guru: 'GR', TU: 'STF', Keuangan: 'KEU', Kebersihan: 'STF', Keamanan: 'STF' };
  $('#view').innerHTML = pageHead('Kepegawaian', 'Data Pegawai', 'Akun, jabatan, dan peran setiap pegawai', hasRole('KS', 'SDM') ? `<button class="btn btn-gold" id="add-p">${ic('person_add')} Tambah Pegawai</button>` : '') +
    (dft.items.length ? `<div class="card mb" style="border-left:4px solid var(--gold)"><div class="card-head"><h3>${ic('how_to_reg', 'fill')} ${dft.items.length} pendaftar menunggu persetujuan</h3></div>
      <div class="ksp-list">${dft.items.map(x => `<div class="ksp-row"><span class="t"><b>${esc(x.nama)}</b><span class="sub">${esc(x.email)} · ${esc(x.ranah)}${x.jabatan ? ' · ' + esc(x.jabatan) : ''}${x.mapel ? ' · ' + esc(x.mapel) : ''} · ${esc(unitName(x.unit_id))} · daftar ${tgl(x.created_at, true)}</span></span>
        <button class="btn btn-sm btn-ghost" data-tolak="${x.id}">${ic('close')} Tolak</button><button class="btn btn-sm btn-gold" data-setuju="${x.id}">${ic('how_to_reg')} Periksa &amp; Setujui</button></div>`).join('')}</div></div>` : '') +
    `<div class="card" id="tbl"></div>`;
  $$('[data-setuju]').forEach(b => b.onclick = () => {
    const x = dft.items.find(y => y.id === b.dataset.setuju);
    pegawaiForm({ nama: x.nama, email: x.email, unit_id: x.unit_id, hp: x.hp, ranah: x.ranah, jabatan: x.jabatan, mapel: x.mapel, jenis_kelamin: x.jenis_kelamin, pendidikan: x.pendidikan, roles: RANAH_ROLE[x.ranah] || 'STF', aktif: 'Y', tgl_bergabung: todayISO() }, () => Pages.pegawaiList(),
      { title: 'Setujui Pendaftar: ' + x.nama, ok: 'Setujui & Aktifkan', lockEmail: true, submit: d => API.call('daftarPutus', { id: x.id, aksi: 'setujui', pegawai: d }) });
  });
  $$('[data-tolak]').forEach(b => b.onclick = async () => {
    const x = dft.items.find(y => y.id === b.dataset.tolak);
    const c = await confirmBox(`Tolak pendaftaran ${x.nama}? Pendaftar akan menerima email pemberitahuan.`, { input: 'Alasan (opsional)', ok: 'Tolak', danger: true });
    if (c === null || c === false) return;
    if (await run(null, () => API.call('daftarPutus', { id: x.id, aksi: 'tolak', catatan: c || '' }))) Pages.pegawaiList();
  });
  dataTable($('#tbl'), {
    rows: r.items, exportName: 'pegawai',
    filters: [{ key: 'ranah', label: 'Semua ranah', options: ['Guru', 'TU', 'Keuangan', 'Kebersihan', 'Keamanan', 'Yayasan'].map(x => ({ v: x, l: x })) }, { key: 'aktif', label: 'Semua status', options: [{ v: 'Y', l: 'Aktif' }, { v: 'N', l: 'Nonaktif' }] }],
    columns: [
      { key: 'nama', label: 'Nama', render: x => `<a href="#/pegawai/${x.id}" class="row" style="gap:10px;text-decoration:none">${avatar(x)}<span><b>${esc(x.nama)}</b><span class="sub">${esc(x.email)}</span></span></a>` },
      { key: 'jabatan', label: 'Jabatan', render: x => `${esc(x.jabatan || '-')}<span class="sub">${esc(unitName(x.unit_id))}</span>` },
      { key: 'ranah', label: 'Ranah' },
      { key: 'roles', label: 'Peran', render: x => (x.roles || '').split(',').filter(Boolean).map(r => `<span class="badge b-blue" style="margin:1px">${esc(r)}</span>`).join('') },
      { key: 'status_kepegawaian', label: 'Status', render: x => badge(x.status_kepegawaian) + (x.aktif === 'N' ? ' <span class="badge b-red">Nonaktif</span>' : '') },
      { key: 'perangkat', label: 'HP Absen', value: x => x.perangkat ? 'Ya' : 'Belum', render: x => x.perangkat ? ic('check_circle', 'fill') : `<span class="muted">${ic('remove')}</span>` },
      { key: 'aksi', label: '', noExport: true, render: x => hasRole('KS', 'SDM') ? `<button class="btn btn-sm btn-ghost" data-ed="${x.id}">${ic('edit')}</button>` : '' }
    ]
  });
  $('#tbl').addEventListener('click', e => { const b = e.target.closest('[data-ed]'); if (b) pegawaiForm(r.items.find(x => x.id === b.dataset.ed), () => Pages.pegawaiList()); });
  const a = $('#add-p'); if (a) a.onclick = () => pegawaiForm({ unit_id: unitParam() !== 'ALL' ? unitParam() : S.user.unit_id, aktif: 'Y' }, () => Pages.pegawaiList());
};

function pegawaiForm(p, after, cfg = {}) {
  const sdm = hasRole('SDM');
  const roles = Object.keys(ROLE_NAMA).filter(r => sdm || !R_YAY.includes(r));
  const cur = (p.roles || '').split(',');
  const m = modal({
    title: cfg.title || (p.id ? 'Ubah Data Pegawai' : 'Tambah Pegawai'), wide: true, body: `<form class="form g3" id="pg">
      ${field('Nama lengkap *', `<input type="text" name="nama" required value="${esc(p.nama)}">`)}
      ${field('Gmail (untuk login) *', `<input type="email" name="email" required value="${esc(p.email)}" ${cfg.lockEmail ? 'readonly' : ''}>`)}
      ${field('Unit *', `<select name="unit_id">${opt(S.units, p.unit_id)}</select>`)}
      ${field('NIY', `<input type="text" name="niy" value="${esc(p.niy)}">`)}
      ${field('Jabatan', `<input type="text" name="jabatan" value="${esc(p.jabatan)}" placeholder="Guru Kelas 1A">`)}
      ${field('Ranah rapor', `<select name="ranah">${opt(['Guru', 'TU', 'Keuangan', 'Kebersihan', 'Keamanan', 'Yayasan'], p.ranah)}</select>`)}
      ${field('Status kepegawaian', `<select name="status_kepegawaian">${opt(['Kontrak', 'Tetap', 'Honorer', 'Magang'], p.status_kepegawaian, '', '', '— pilih —')}</select>`)}
      ${field('Tanggal bergabung', `<input type="date" name="tgl_bergabung" value="${esc(p.tgl_bergabung)}">`)}
      ${field('No. HP', `<input type="text" name="hp" value="${esc(p.hp)}">`)}
      ${field('Mapel diampu', `<input type="text" name="mapel" value="${esc(p.mapel)}">`)}
      ${field('Kelas diampu', `<input type="text" name="kelas_diampu" value="${esc(p.kelas_diampu)}">`)}
      ${field('Jenis kelamin', `<select name="jenis_kelamin">${opt([{ id: 'L', nama: 'Laki-laki' }, { id: 'P', nama: 'Perempuan' }], p.jenis_kelamin, 'id', 'nama', '— pilih —')}</select>`)}
      ${field('Peran (hak akses)', `<div class="chips-select">${roles.map(r => `<label><input type="checkbox" name="roles" data-multi value="${r}" ${cur.includes(r) ? 'checked' : ''}>${ROLE_NAMA[r]}</label>`).join('')}</div>`, 'Satu orang boleh memiliki beberapa peran.', 'full')}
      ${sdm ? field('Akses unit', `<select name="akses_unit">${opt([{ id: '', nama: 'Hanya unitnya sendiri' }, { id: '*', nama: 'Semua unit (pengurus yayasan)' }], p.akses_unit || '')}</select>`) : ''}
      ${cfg.submit ? `<input type="hidden" name="pendidikan" value="${esc(p.pendidikan || '')}">` : ''}
      ${field('Status akun', `<select name="aktif">${opt([{ id: 'Y', nama: 'Aktif' }, { id: 'N', nama: 'Nonaktif' }], p.aktif || 'Y')}</select>`)}
    </form>`,
    foot: `<button class="btn btn-ghost" data-close>Batal</button><button class="btn btn-gold" id="pg-ok">${ic('save')} ${esc(cfg.ok || 'Simpan')}</button>`
  });
  $('#pg-ok', m).onclick = async e => {
    const d = formObj($('#pg', m)); d.id = p.id; d.roles = (d.roles || []).join(',');
    if (!d.roles) return toast('Pilih minimal satu peran.', 'error');
    if (await run(e.target, () => cfg.submit ? cfg.submit(d) : API.call('pegawaiSave', d))) { m.close(); after && after(); }
  };
}

/* ---------- ROMBEL ---------- */
Pages.rombel = async function () {
  const [r, pg] = await Promise.all([API.call('rombelList', { unit_id: unitParam() }), hasRole('KS', 'SDM') ? API.call('pegawaiList', { unit_id: unitParam() }) : Promise.resolve({ items: [] })]);
  const canAdd = hasRole('WK', 'KS', 'SDM');
  $('#view').innerHTML = pageHead('Pendidikan', 'Rombel Kelas', 'Tahun Ajaran ' + esc(S.periode.tahun_ajaran), canAdd ? `<button class="btn btn-gold" id="add-r">${ic('add')} Buat Rombel</button>` : '') +
    (r.items.length ? `<div class="modgrid">${r.items.map(x => `<a class="modcard" href="#/rombel/${x.id}" style="text-decoration:none"><span class="ic">${ic('groups')}</span><div style="flex:1"><h4>${esc(x.nama_kelas)}</h4><p>Wali: ${esc(x.wali_nama)}${x.pendamping_nama !== '-' ? '<br>Pendamping: ' + esc(x.pendamping_nama) : ''}</p><div class="row mt" style="gap:6px"><span class="badge b-navy">${x.jumlah} murid</span><span class="badge b-gray">Tingkat ${esc(x.tingkat || '-')}</span></div></div></a>`).join('')}</div>`
      : `<div class="card">${emptyState('groups', 'Belum ada rombel', 'Wali kelas dapat membuat rombel kelasnya sendiri.')}</div>`);
  const a = $('#add-r'); if (a) a.onclick = () => rombelForm({}, pg.items);
};
function rombelForm(x, peg) {
  const adm = hasRole('KS', 'SDM');
  const guru = peg.filter(p => /GR|WK/.test(p.roles));
  const m = modal({
    title: x.id ? 'Ubah Rombel' : 'Buat Rombel', body: `<form class="form g2" id="rf">
      ${field('Tingkat', `<select name="tingkat">${opt(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'], x.tingkat)}</select>`)}
      ${field('Nama kelas *', `<input type="text" name="nama_kelas" value="${esc(x.nama_kelas)}" placeholder="1A Abu Bakar">`)}
      ${adm ? field('Wali kelas', `<select name="wali_kelas_id">${opt(guru, x.wali_kelas_id, 'id', 'nama', '— pilih —')}</select>`) : `<input type="hidden" name="wali_kelas_id" value="${S.user.id}">`}
      ${adm ? field('Guru pendamping', `<select name="pendamping_id">${opt(guru, x.pendamping_id, 'id', 'nama', '— tidak ada —')}</select>`) : ''}
      ${adm && S.units.length > 1 ? field('Unit', `<select name="unit_id">${opt(S.units, x.unit_id || S.user.unit_id)}</select>`) : ''}
    </form>`, foot: `<button class="btn btn-ghost" data-close>Batal</button><button class="btn btn-gold" id="rf-ok">Simpan</button>`
  });
  $('#rf-ok', m).onclick = async e => { const d = formObj($('#rf', m)); d.id = x.id; const r = await run(e.target, () => API.call('rombelSave', d)); if (r) { m.close(); go('/rombel/' + r.item.id); route(); } };
}
Pages.rombelDetail = async function (id) {
  const r = await API.call('muridList', { rombel_id: id });
  const rb = r.rombel, can = r.bisa_ubah;
  let rows = r.items.map(x => Object.assign({}, x));
  $('#view').innerHTML = pageHead('Rombel Kelas', esc(rb.nama_kelas), `Tingkat ${esc(rb.tingkat)} · TA ${esc(rb.tahun_ajaran)}`,
    `<a class="btn btn-ghost" href="#/rombel">${ic('arrow_back')} Kembali</a>${can ? `<button class="btn btn-outline" id="ed-rb">${ic('edit')} Ubah</button><button class="btn btn-outline" id="paste">${ic('content_paste')} Tempel dari Excel</button><button class="btn btn-gold" id="save-m">${ic('save')} Simpan Murid</button>` : ''}`) +
    `<div class="card"><div class="card-head"><h3>${ic('groups', 'fill')} Daftar Murid</h3><span class="badge b-navy" id="m-cnt">${rows.length} murid</span></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th style="width:50px">No</th><th style="width:140px">NIS</th><th>Nama Murid</th><th style="width:130px">L/P</th><th>Catatan</th>${can ? '<th style="width:50px"></th>' : ''}</tr></thead><tbody id="m-body"></tbody></table></div>
    ${can ? `<div class="tbl-foot"><button class="btn btn-sm btn-outline" id="add-m">${ic('add')} Tambah baris</button></div>` : ''}</div>
    ${can ? `<div class="row between mt"><button class="btn btn-danger btn-sm" id="del-rb">${ic('delete')} Hapus rombel</button><span class="small muted">Perubahan tersimpan setelah klik "Simpan Murid".</span></div>` : ''}`;
  const draw = () => {
    $('#m-body').innerHTML = rows.map((m, i) => can ? `<tr data-i="${i}"><td>${i + 1}</td><td><input type="text" data-k="nis" value="${esc(m.nis)}"></td><td><input type="text" data-k="nama" value="${esc(m.nama)}"></td><td><select data-k="jk">${opt([{ id: 'L', nama: 'Laki-laki' }, { id: 'P', nama: 'Perempuan' }], m.jk, 'id', 'nama', '-')}</select></td><td><input type="text" data-k="catatan" value="${esc(m.catatan)}"></td><td><button class="btn btn-ghost btn-icon" data-del="${i}">${ic('close')}</button></td></tr>`
      : `<tr><td>${i + 1}</td><td>${esc(m.nis)}</td><td>${esc(m.nama)}</td><td>${esc(m.jk)}</td><td>${esc(m.catatan)}</td></tr>`).join('') || `<tr><td colspan="6">${emptyState('person_off', 'Belum ada murid')}</td></tr>`;
    $('#m-cnt').textContent = rows.length + ' murid';
  };
  draw();
  if (!can) return;
  $('#m-body').addEventListener('input', e => { const tr = e.target.closest('tr'); if (tr && e.target.dataset.k) rows[tr.dataset.i][e.target.dataset.k] = e.target.value; });
  $('#m-body').addEventListener('change', e => { const tr = e.target.closest('tr'); if (tr && e.target.dataset.k) rows[tr.dataset.i][e.target.dataset.k] = e.target.value; });
  $('#m-body').addEventListener('click', async e => {
    const b = e.target.closest('[data-del]'); if (!b) return;
    const m = rows[b.dataset.del];
    if (m.id) { if (!await confirmBox('Hapus murid ' + esc(m.nama) + ' dari rombel?', { danger: true, ok: 'Hapus' })) return; await run(null, () => API.call('muridDelete', { id: m.id })); }
    rows.splice(b.dataset.del, 1); draw();
  });
  $('#add-m').onclick = () => { rows.push({ nis: '', nama: '', jk: '', catatan: '' }); draw(); $$('#m-body input[data-k=nama]').pop().focus(); };
  $('#save-m').onclick = async e => { if (await run(e.target, () => API.call('muridSaveBulk', { rombel_id: id, rows }))) Pages.rombelDetail(id); };
  $('#ed-rb').onclick = async () => { const pg = hasRole('KS', 'SDM') ? await API.call('pegawaiList', { unit_id: rb.unit_id }) : { items: [] }; rombelForm(rb, pg.items); };
  $('#del-rb').onclick = async () => { if (await confirmBox('Hapus rombel ' + esc(rb.nama_kelas) + ' beserta seluruh daftar muridnya?', { danger: true, ok: 'Hapus' })) { if (await run(null, () => API.call('rombelDelete', { id }))) go('/rombel'); } };
  $('#paste').onclick = () => {
    const m = modal({ title: 'Tempel Daftar Murid dari Excel', body: `<p class="muted">Salin kolom <b>NIS, Nama, L/P</b> dari Excel/Google Sheets lalu tempel di bawah (satu murid per baris).</p><textarea id="pst" style="min-height:200px" placeholder="001\tFatimah Az-Zahra\tP&#10;002\tUmar Al-Faruq\tL"></textarea>`, foot: `<button class="btn btn-ghost" data-close>Batal</button><button class="btn btn-gold" id="pst-ok">Tambahkan</button>` });
    $('#pst-ok', m).onclick = () => {
      $('#pst', m).value.split(/\r?\n/).map(l => l.split(/\t|;|,/)).filter(c => c.join('').trim()).forEach(c => {
        const [a, b, j] = c.length === 1 ? ['', c[0], ''] : c; rows.push({ nis: (a || '').trim(), nama: (b || '').trim(), jk: /^p/i.test(j || '') ? 'P' : /^l/i.test(j || '') ? 'L' : '', catatan: '' });
      });
      m.close(); draw(); toast('Baris ditambahkan. Klik "Simpan Murid" untuk menyimpan.');
    };
  };
};

/* ---------- PENGATURAN (SDM Yayasan) ---------- */
Pages.pengaturan = async function (tab = 'umum') {
  const tabs = [['umum', 'Umum & Periode'], ['unit', 'Unit Sekolah'], ['jadwal', 'Jadwal Kerja'], ['rapor', 'Indikator Rapor'], ['dok', 'Jenis Dokumen'], ['sk', 'Template SK'], ['kop', 'Kop & Stempel'], ['integrasi', 'Integrasi AI & Login']];
  $('#view').innerHTML = pageHead('Sistem', 'Pengaturan', 'Hanya dapat diubah oleh SDM Yayasan') + `<div class="tabs">${tabs.map(t => `<button class="tab ${t[0] === tab ? 'active' : ''}" data-t="${t[0]}">${t[1]}</button>`).join('')}</div><div id="tab-body">${skeleton(2)}</div>`;
  $$('.tab').forEach(b => b.onclick = () => Pages.pengaturan(b.dataset.t));
  const body = $('#tab-body');
  if (tab === 'umum') {
    const r = await API.call('settingsGet');
    const hide = ['GEMINI_MODEL'];
    body.innerHTML = `<div class="card card-pad"><form class="form g2" id="st">${r.items.filter(x => !hide.includes(x.key)).map(x => field(esc(x.keterangan || x.key) + ` <span class="small muted">(${x.key})</span>`, `<input type="${/SEMESTER_|MULAI/.test(x.key) ? 'date' : 'text'}" name="${x.key}" value="${esc(x.value)}">`)).join('')}</form>
      <div class="row mt"><button class="btn btn-gold" id="st-ok">${ic('save')} Simpan Pengaturan</button></div></div>`;
    $('#st-ok').onclick = async e => { if (await run(e.target, () => API.call('settingsSave', { items: formObj($('#st')) }))) { await loadMe(); } };
  }
  if (tab === 'unit') {
    const r = await API.call('unitList');
    body.innerHTML = `<div class="row mb"><button class="btn btn-gold" id="u-add">${ic('add')} Tambah Unit</button><span class="small muted">Siapkan unit baru (mis. SMP, SMA) kapan saja.</span></div><div class="card" id="u-tbl"></div>`;
    dataTable($('#u-tbl'), { rows: r.items, search: false, exportName: 'unit', columns: [
      { key: 'nama', label: 'Unit', render: x => `<b>${esc(x.nama)}</b><span class="sub">${esc(x.kode)} · ${esc(x.jenjang)}</span>` },
      { key: 'jam', label: 'Jam kerja', value: x => x.jam_masuk + '–' + x.jam_pulang },
      { key: 'lokasi', label: 'Titik absen', value: x => x.lat + ', ' + x.lng, render: x => `${esc(x.lat)}, ${esc(x.lng)}<span class="sub">radius ${esc(x.radius_m)} m</span>` },
      { key: 'aktif', label: 'Status', render: x => x.aktif === 'N' ? badge('Tidak Berlaku') : badge('Final').replace('Final', 'Aktif') },
      { key: 'e', label: '', noExport: true, render: x => `<button class="btn btn-sm btn-ghost" data-u="${x.id}">${ic('edit')}</button>` }] });
    const form = x => {
      const m = modal({ title: x.id ? 'Ubah Unit' : 'Tambah Unit', wide: true, body: `<form class="form g3" id="uf">
        ${field('Nama unit *', `<input type="text" name="nama" value="${esc(x.nama)}">`)}${field('Kode singkat *', `<input type="text" name="kode" value="${esc(x.kode)}" placeholder="SDQU">`, 'Dipakai pada nomor SOP/SK')}
        ${field('Jenjang', `<select name="jenjang">${opt(['TK', 'SD', 'SMP', 'SMA', 'Lainnya'], x.jenjang || 'SD')}</select>`)}
        ${field('Alamat', `<input type="text" name="alamat" value="${esc(x.alamat)}">`, '', 'full')}
        ${field('Latitude', `<input type="text" name="lat" value="${esc(x.lat)}">`)}${field('Longitude', `<input type="text" name="lng" value="${esc(x.lng)}">`)}
        ${field('Radius absen (meter)', `<input type="number" name="radius_m" value="${esc(x.radius_m || 100)}">`)}
        <div class="full"><button type="button" class="btn btn-sm btn-outline" id="geo-me">${ic('my_location')} Isi dengan lokasi saya sekarang</button> <span class="small muted">Lakukan saat Anda berdiri di halaman sekolah.</span></div>
        ${field('Jam masuk bawaan', `<input type="time" name="jam_masuk" value="${esc(x.jam_masuk || '07:00')}">`, 'Jadwal per kelompok diatur di tab Jadwal Kerja')}${field('Jam pulang bawaan', `<input type="time" name="jam_pulang" value="${esc(x.jam_pulang || '14:00')}">`)}
        ${field('Toleransi terlambat (menit)', `<input type="number" name="toleransi_menit" value="${esc(x.toleransi_menit || 10)}">`)}
        ${field('Hari kerja', `<div class="chips-select">${['Senin', 'Selasa', 'Rabu', 'Kamis', "Jum'at", 'Sabtu', 'Ahad'].map((h, i) => `<label><input type="checkbox" name="hk" data-multi value="${i + 1}" ${String(x.hari_kerja || '1,2,3,4,5').split(',').includes(String(i + 1)) ? 'checked' : ''}>${h}</label>`).join('')}</div>`, '', 'full')}
        ${field('Status', `<select name="aktif">${opt([{ id: 'Y', nama: 'Aktif' }, { id: 'N', nama: 'Nonaktif' }], x.aktif || 'Y')}</select>`)}</form>`,
        foot: `<button class="btn btn-ghost" data-close>Batal</button><button class="btn btn-gold" id="uf-ok">Simpan</button>` });
      $('#geo-me', m).onclick = e => { navigator.geolocation.getCurrentPosition(p => { $('[name=lat]', m).value = p.coords.latitude.toFixed(6); $('[name=lng]', m).value = p.coords.longitude.toFixed(6); toast('Lokasi terisi (akurasi ±' + Math.round(p.coords.accuracy) + ' m).', 'success'); }, er => toast('Lokasi tidak dapat dibaca: ' + er.message, 'error'), { enableHighAccuracy: true, timeout: 15000 }); };
      $('#uf-ok', m).onclick = async e => { const d = formObj($('#uf', m)); d.hari_kerja = (d.hk || []).join(','); delete d.hk; d.id = x.id; if (await run(e.target, () => API.call('unitSave', d))) { m.close(); await loadMe(); Pages.pengaturan('unit'); } };
    };
    $('#u-add').onclick = () => form({});
    $('#u-tbl').addEventListener('click', e => { const b = e.target.closest('[data-u]'); if (b) form(r.items.find(x => x.id === b.dataset.u)); });
  }
  if (tab === 'jadwal') {
    const uid = Pages._jadwalUnit || (unitParam() !== 'ALL' ? unitParam() : (S.units[0] || {}).id);
    const r = await API.call('jadwalList', { unit_id: uid }, { fresh: true });
    const items = r.items;
    const ICON = { Guru: 'school', TU: 'badge', Keuangan: 'payments', Kebersihan: 'cleaning_services', Keamanan: 'shield_person' };
    body.innerHTML = `<div class="card card-pad mb"><div class="row between"><div><b>Jadwal masuk & pulang per kelompok pegawai</b><div class="small muted">Menentukan status Terlambat, Pulang Awal, dan hari kerja di rekap kehadiran & rapor. Kelompok mengikuti isian <b>Ranah</b> di Data Pegawai.</div></div>
      ${S.units.length > 1 ? `<select id="jw-u" style="width:auto">${opt(S.units, uid)}</select>` : ''}</div></div>
      <div class="grid g2" id="jw">${r.ranah.map(rn => `<div class="card"><div class="card-head"><h3>${ic(ICON[rn] || 'group', 'fill')} ${esc(rn)}</h3><span class="small muted" data-sum="${rn}"></span></div><div class="card-body" style="padding-top:6px;padding-bottom:6px">
        ${items.map((x, i) => x.ranah === rn ? `<div class="row" style="padding:6px 0;border-bottom:1px dashed var(--outline-variant);flex-wrap:wrap;row-gap:4px" data-i="${i}">
          <b style="width:62px;font-size:13px">${esc(x.nama_hari)}</b>
          <input type="time" data-k="jam_masuk" value="${esc(x.jam_masuk)}" ${x.libur === 'Y' ? 'disabled' : ''} style="width:auto;padding:6px 8px">
          <span class="muted">–</span>
          <input type="time" data-k="jam_pulang" value="${esc(x.jam_pulang)}" ${x.libur === 'Y' ? 'disabled' : ''} style="width:auto;padding:6px 8px">
          <label class="check" style="margin-left:auto"><input type="checkbox" data-k="libur" ${x.libur === 'Y' ? 'checked' : ''}> Libur</label>
          <div class="jw-pola" data-akhir="${x.hari >= 6 || x.pola === 'selang' ? 1 : ''}" style="width:100%;padding-left:70px;display:${x.libur === 'Y' || !(x.hari >= 6 || x.pola === 'selang') ? 'none' : 'flex'};gap:6px;align-items:center;flex-wrap:wrap">
            <select data-k="pola" style="width:auto;padding:4px 8px;font-size:12px"><option value="">Setiap pekan</option><option value="selang" ${x.pola === 'selang' ? 'selected' : ''}>Selang sepekan (bergantian)</option></select>
            <span class="jw-mulai small" style="display:${x.pola === 'selang' ? 'inline-flex' : 'none'};gap:6px;align-items:center">masuk mulai <input type="date" data-k="mulai" value="${esc(x.mulai || '')}" style="width:auto;padding:4px 8px;font-size:12px"></span>
          </div></div>` : '').join('')}
      </div></div>`).join('')}</div>
      <div class="row mt"><button class="btn btn-gold" id="jw-ok">${ic('save')} Simpan Jadwal Kerja</button><span class="small muted">Untuk piket bergantian (misal Sabtu TU dan Keuangan berselang), pilih "Selang sepekan" lalu isi tanggal Sabtu pertama masing-masing masuk.</span></div>`;
    const sum = () => r.ranah.forEach(rn => { const n = items.filter(x => x.ranah === rn && x.libur !== 'Y').length; $(`[data-sum="${rn}"]`).textContent = n + ' hari kerja'; });
    sum();
    $('#jw').addEventListener('change', e => {
      const row = e.target.closest('[data-i]'); if (!row) return; const it = items[row.dataset.i], k = e.target.dataset.k;
      if (k === 'libur') {
        it.libur = e.target.checked ? 'Y' : 'N';
        $$('input[type=time]', row).forEach(t => t.disabled = e.target.checked);
        const jp = $('.jw-pola', row); jp.style.display = e.target.checked || !jp.dataset.akhir ? 'none' : 'flex';
        if (!e.target.checked && !it.jam_masuk) { it.jam_masuk = '07:00'; it.jam_pulang = '14:00'; $('[data-k=jam_masuk]', row).value = '07:00'; $('[data-k=jam_pulang]', row).value = '14:00'; }
        sum();
      } else {
        it[k] = e.target.value;
        if (k === 'pola') {
          $('.jw-mulai', row).style.display = it.pola === 'selang' ? 'inline-flex' : 'none';
          if (it.pola === 'selang' && !it.mulai) { // usulkan hari yang sama terdekat (pekan ini)
            const d = new Date(); const wd = d.getDay() === 0 ? 7 : d.getDay(); d.setDate(d.getDate() + ((Number(it.hari) - wd + 7) % 7));
            it.mulai = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); $('[data-k=mulai]', row).value = it.mulai;
          }
        }
      }
    });
    const us = $('#jw-u'); if (us) us.onchange = () => { Pages._jadwalUnit = us.value; Pages.pengaturan('jadwal'); };
    $('#jw-ok').onclick = async e => { if (await run(e.target, () => API.call('jadwalSave', { unit_id: uid, items }))) Pages.pengaturan('jadwal'); };
  }
  if (tab === 'rapor') {
    const r = await API.call('raporIndikator', { semua: true });
    let items = r.items;
    const draw = () => {
      body.innerHTML = `<div class="card card-pad"><p class="muted">Indikator penilaian Kepala Sekolah per ranah. Skala 1–4. Bobot menentukan pengaruh tiap indikator.</p>${r.ranah.map(rn => `<h3 class="mt">${rn}</h3>${items.map((x, i) => x.ranah === rn ? `<div class="step" style="grid-template-columns:1fr 2fr 80px 100px" data-i="${i}"><input type="text" data-k="aspek" value="${esc(x.aspek)}" placeholder="Aspek"><input type="text" data-k="uraian" value="${esc(x.uraian)}" placeholder="Uraian"><input type="number" data-k="bobot" value="${esc(x.bobot || 1)}" min="0" step="0.5" title="Bobot"><select data-k="aktif">${opt([{ id: 'Y', nama: 'Aktif' }, { id: 'N', nama: 'Nonaktif' }], x.aktif || 'Y')}</select></div>` : '').join('')}<button class="btn btn-sm btn-outline mt" data-add="${rn}">${ic('add')} Indikator ${rn}</button>`).join('')}
        <div class="row mt2"><button class="btn btn-gold" id="ri-ok">${ic('save')} Simpan Indikator</button></div></div>`;
      body.oninput = body.onchange = e => { const s = e.target.closest('[data-i]'); if (s && e.target.dataset.k) items[s.dataset.i][e.target.dataset.k] = e.target.value; };
      $$('[data-add]', body).forEach(b => b.onclick = () => { items.push({ ranah: b.dataset.add, aspek: '', uraian: '', bobot: 1, urutan: items.filter(x => x.ranah === b.dataset.add).length + 1, aktif: 'Y' }); draw(); });
      $('#ri-ok').onclick = async e => { if (await run(e.target, () => API.call('raporIndikatorSave', { items }))) Pages.pengaturan('rapor'); };
    };
    draw();
  }
  if (tab === 'dok') {
    const r = await API.call('jenisDokList', { unit_id: 'ALL' });
    body.innerHTML = `<div class="row mb"><button class="btn btn-gold" id="jd-add">${ic('add')} Tambah Jenis Dokumen</button></div><div class="card" id="jd"></div>`;
    dataTable($('#jd'), { rows: r.items, search: false, exportName: 'jenis-dokumen', columns: [
      { key: 'nama', label: 'Dokumen', render: x => `<b>${esc(x.nama)}</b><span class="sub">${esc(x.keterangan)}</span>` }, { key: 'unit_id', label: 'Unit', value: x => x.unit_id === 'ALL' ? 'Semua unit' : unitName(x.unit_id) },
      { key: 'wajib_roles', label: 'Wajib bagi' }, { key: 'tenggat', label: 'Tenggat', value: x => tgl(x.tenggat) },
      { key: 'e', label: '', noExport: true, render: x => `<button class="btn btn-sm btn-ghost" data-j="${x.id}">${ic('edit')}</button><button class="btn btn-sm btn-ghost" data-jx="${x.id}">${ic('delete')}</button>` }] });
    const form = x => {
      const m = modal({ title: 'Jenis Dokumen Pembelajaran', body: `<form class="form" id="jf">${field('Nama dokumen *', `<input type="text" name="nama" value="${esc(x.nama)}">`)}${field('Keterangan', `<input type="text" name="keterangan" value="${esc(x.keterangan)}">`)}
        ${field('Berlaku untuk unit', `<select name="unit_id"><option value="ALL">Semua unit</option>${opt(S.units, x.unit_id)}</select>`)}${field('Wajib bagi peran', `<input type="text" name="wajib_roles" value="${esc(x.wajib_roles || 'GR,WK')}">`, 'Kode peran dipisah koma, mis. GR,WK')}
        ${field('Tenggat unggah', `<input type="date" name="tenggat" value="${esc(x.tenggat)}">`, 'Pengingat otomatis H-7 dan H-1')}</form>`, foot: `<button class="btn btn-ghost" data-close>Batal</button><button class="btn btn-gold" id="jf-ok">Simpan</button>` });
      $('#jf-ok', m).onclick = async e => { const d = formObj($('#jf', m)); d.id = x.id; if (await run(e.target, () => API.call('jenisDokSave', d))) { m.close(); Pages.pengaturan('dok'); } };
    };
    $('#jd-add').onclick = () => form({});
    $('#jd').addEventListener('click', async e => { const b = e.target.closest('[data-j]'); if (b) form(r.items.find(x => x.id === b.dataset.j)); const d = e.target.closest('[data-jx]'); if (d && await confirmBox('Nonaktifkan jenis dokumen ini?', { danger: true })) { await run(null, () => API.call('jenisDokDelete', { id: d.dataset.jx })); Pages.pengaturan('dok'); } });
  }
  if (tab === 'sk') {
    const r = await API.call('skTemplates', { semua: true }, { fresh: true });
    body.innerHTML = `<div class="card card-pad mb"><b>Format isi SK</b><p class="small muted" style="margin:4px 0 0">Setiap SK tercetak di atas <b>kop resmi Yayasan</b>. Ubah teks Menimbang, Mengingat, Diktum (KESATU, KEDUA, …), dan Tembusan sesuai kebutuhan. Satu baris = satu butir; penomoran dibuat otomatis.</p>
      <p class="small muted mt">Kode yang otomatis terisi: <code>{{nama}}</code> <code>{{niy}}</code> <code>{{jabatan}}</code> <code>{{unit}}</code> <code>{{kelas}}</code> <code>{{tahun_ajaran}}</code> <code>{{perihal}}</code> <code>{{tgl_mulai}}</code> <code>{{tgl_akhir}}</code> <code>{{keterangan}}</code> <code>{{kota}}</code> <code>{{status_kepegawaian}}</code></p></div>
      <div class="row mb"><button class="btn btn-gold" id="tp-add">${ic('add')} Tambah Jenis SK</button></div><div class="card" id="tp"></div>`;
    dataTable($('#tp'), { rows: r.items, search: false, exportName: 'template-sk', columns: [
      { key: 'nama', label: 'Jenis SK', render: x => `<b>${esc(x.nama)}</b><span class="sub">${esc(x.jenis)} · kode nomor ${esc(x.kode)}</span>` },
      { key: 'diktum', label: 'Diktum', render: x => `<span class="small">${lines0(x.diktum).length} butir</span>` },
      { key: 'aktif', label: 'Status', render: x => x.aktif === 'N' ? badge('Tidak Berlaku') : '<span class="badge b-green">Aktif</span>' },
      { key: 'g', label: '', noExport: true, render: x => `<button class="btn btn-sm btn-outline" data-t="${x.id}">${ic('edit')} Ubah teks</button>` }] });
    const form = x => {
      const m = modal({ title: x.id ? 'Ubah Template: ' + esc(x.nama) : 'Tambah Jenis SK', wide: true, body: `<form class="form g3" id="tf">
        ${field('Nama jenis SK *', `<input type="text" name="nama" value="${esc(x.nama)}">`)}
        ${field('Jenis', `<select name="jenis">${opt(['KONTRAK', 'TETAP', 'PENGANGKATAN', 'WALI_KELAS', 'GURU_KELAS', 'WKS', 'KEPSEK', 'LAINNYA'], x.jenis || 'LAINNYA')}</select>`, 'Tetap/Kontrak memperbarui status kepegawaian; Pengangkatan/WKS/Kepsek memperbarui jabatan.')}
        ${field('Kode nomor', `<input type="text" name="kode" value="${esc(x.kode || 'SK')}">`, 'mis. SK-WK → 001/SK-WK/YNIF/…')}
        ${field('Menimbang (satu baris = a, b, c, …)', `<textarea name="menimbang" style="min-height:110px">${esc(x.menimbang)}</textarea>`, '', 'full')}
        ${field('Mengingat (satu baris = 1, 2, 3, …)', `<textarea name="mengingat" style="min-height:110px">${esc(x.mengingat)}</textarea>`, '', 'full')}
        ${field('Diktum (satu baris = KESATU, KEDUA, …)', `<textarea name="diktum" style="min-height:130px">${esc(x.diktum)}</textarea>`, 'Data pegawai (nama, NIY, jabatan, unit) otomatis tampil di bawah butir KESATU.', 'full')}
        ${field('Tembusan', `<textarea name="tembusan" style="min-height:70px">${esc(x.tembusan)}</textarea>`, '', 'full')}
        ${field('Status', `<select name="aktif">${opt([{ id: 'Y', nama: 'Aktif' }, { id: 'N', nama: 'Nonaktif' }], x.aktif || 'Y')}</select>`)}</form>`,
        foot: `<button class="btn btn-ghost" data-close>Batal</button><button class="btn btn-gold" id="tf-ok">${ic('save')} Simpan</button>` });
      $('#tf-ok', m).onclick = async e => { const d = formObj($('#tf', m)); d.id = x.id; if (await run(e.target, () => API.call('skTemplateSave', d))) { m.close(); Pages.pengaturan('sk'); } };
    };
    $('#tp-add').onclick = () => form({ menimbang: (r.items[0] || {}).menimbang, mengingat: (r.items[0] || {}).mengingat, tembusan: (r.items[0] || {}).tembusan, diktum: '{{keterangan}}' });
    $('#tp').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) form(r.items.find(x => x.id === b.dataset.t)); });
  }
  if (tab === 'kop') {
    const keys = ['YAYASAN'].concat(S.units.map(u => u.id));
    const aset = await API.call('dokAset', { stempel: keys }, { fresh: true });
    body.innerHTML = `<div class="grid g-1-2"><div class="card card-pad"><b>Kop resmi</b><p class="small muted">Dipakai di SK, SOP, Rapor Kinerja, dan Laporan Supervisi.</p><img src="assets/kop-a4.jpg" alt="Kop" style="width:100%;border:1px solid var(--outline-variant);border-radius:8px"></div>
      <div class="stack"><div class="card card-pad small"><b>${ic('info')} Tanda tangan & stempel</b><ul class="muted" style="padding-left:18px;margin:6px 0 0"><li><b>Tanda tangan</b> diunggah oleh masing-masing pengesah lewat menu <b>Profil Saya</b> (Ketua Yayasan untuk SK, Kepala Sekolah untuk SOP/rapor/supervisi).</li><li><b>Stempel</b> diunggah di bawah ini: stempel Yayasan untuk SK, stempel sekolah untuk dokumen tiap unit.</li><li>Gunakan gambar PNG berlatar transparan agar menyatu dengan tanda tangan.</li></ul></div>
      ${keys.map(k => `<div class="card card-pad row between"><div class="row">${aset.stempel[k] ? `<img src="${aset.stempel[k]}" alt="" style="height:56px;max-width:140px;object-fit:contain;opacity:.8">` : `<span class="avatar" style="border-radius:10px;width:56px;height:56px">${ic('approval')}</span>`}
        <div><b>${k === 'YAYASAN' ? 'Stempel Yayasan Nufais Ishlahul Fikri' : 'Stempel ' + esc(unitName(k))}</b><div class="small muted">${k === 'YAYASAN' ? 'Untuk Surat Keputusan' : 'Untuk SOP, rapor, supervisi unit ini'} · ${aset.stempel[k] ? 'sudah diunggah' : 'belum diunggah'}</div></div></div>
        <label class="btn btn-sm btn-outline">${ic('upload')} ${aset.stempel[k] ? 'Ganti' : 'Unggah'}<input type="file" accept="image/png,image/jpeg" data-k="${k}" hidden></label></div>`).join('')}</div></div>`;
    $$('input[data-k]', body).forEach(inp => inp.onchange = async () => {
      const f = await fileToB64(inp.files[0], { maxW: 600, quality: .92 }).catch(x => { toast(x.message, 'error'); return null; });
      if (f && await run(null, () => API.call('asetUpload', { key: inp.dataset.k, file: f }))) Pages.pengaturan('kop');
    });
  }
  if (tab === 'integrasi') {
    const r = await API.call('settingsGet');
    const model = (r.items.find(x => x.key === 'GEMINI_MODEL') || {}).value || 'gemini-flash-latest';
    body.innerHTML = `<div class="grid g2"><div class="card card-pad"><h3>${ic('auto_awesome', 'fill')} AI Penyusun SOP (Gemini)</h3><p class="muted mt">Dapatkan kunci gratis di <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a>. Kunci disimpan aman di server, tidak pernah dikirim ke browser.</p>
      <form class="form mt" id="ai">${field('Gemini API Key', `<input type="password" name="gemini_key" placeholder="${r.gemini_key_set ? '•••••••• (sudah tersimpan — isi untuk mengganti)' : 'AIza...'}">`)}${field('Model', `<input type="text" name="GEMINI_MODEL" value="${esc(model)}">`)}</form>
      <button class="btn btn-gold mt" id="ai-ok">${ic('save')} Simpan</button></div>
      <div class="card card-pad"><h3>${ic('login', 'fill')} Tombol "Masuk dengan Google" (opsional)</h3><p class="muted mt">Tanpa ini, pegawai tetap bisa masuk dengan kode yang dikirim ke Gmail. Bila diisi, isi juga <code>GOOGLE_CLIENT_ID</code> di <code>js/config.js</code>.</p>
      <form class="form mt" id="gc">${field('Google OAuth Client ID', `<input type="text" name="google_client_id" value="${esc(r.google_client_id)}" placeholder="xxxx.apps.googleusercontent.com">`)}</form>
      <button class="btn btn-gold mt" id="gc-ok">${ic('save')} Simpan</button></div></div>`;
    $('#ai-ok').onclick = async e => { const d = formObj($('#ai')); await run(e.target, () => API.call('settingsSave', { items: { GEMINI_MODEL: d.GEMINI_MODEL }, gemini_key: d.gemini_key })); };
    $('#gc-ok').onclick = async e => { await run(e.target, () => API.call('settingsSave', { google_client_id: formObj($('#gc')).google_client_id })); };
  }
};

function lines0(t) { return String(t || '').split('\n').filter(x => x.trim()); }

/* ---------- LOG AKTIVITAS ---------- */
Pages.log = async function () {
  const r = await API.call('logList');
  $('#view').innerHTML = pageHead('Sistem', 'Riwayat Aktivitas', '400 aktivitas terakhir') + `<div class="card" id="lg"></div>`;
  dataTable($('#lg'), { rows: r.items, exportName: 'log-aktivitas', columns: [
    { key: 'waktu', label: 'Waktu', render: x => `<span class="nowrap">${tgl(x.waktu, true)}</span>` }, { key: 'nama', label: 'Pengguna', render: x => `${esc(x.nama || '-')}<span class="sub">${esc(x.email)}</span>` },
    { key: 'aksi', label: 'Aksi', render: x => `<span class="badge ${/DITOLAK|HAPUS|CABUT/.test(x.aksi) ? 'b-red' : 'b-blue'}">${esc(x.aksi)}</span>` }, { key: 'modul', label: 'Modul' }, { key: 'detail', label: 'Keterangan' }] });
};
