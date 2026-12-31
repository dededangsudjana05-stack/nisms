/* ==========================================================
   MODUL KURIKULUM SATUAN PENDIDIKAN (KSP)
   Disusun Kepsek / Koordinator Kurikulum → disetujui per bagian
   oleh Ketua Yayasan → disahkan → cetak PDF berkop & unduh Word.
   ========================================================== */
const KSP_ADMIN = ['KS', 'KOR_KURNAS'];
const KELAS_SD = ['I', 'II', 'III', 'IV', 'V', 'VI'];

/* Struktur dokumen. Jenis isian: text · area (narasi) · list (satu butir per baris) · kv (label tetap) · table */
const KSP_STRUKTUR = [
  { bab: 'AWAL', judul: 'Bagian Awal', items: [
    { kode: 'sampul', judul: 'Sampul', fields: [
      { k: 'judul', l: 'Judul dokumen', t: 'text' }, { k: 'nama_sekolah', l: 'Nama sekolah', t: 'text' },
      { k: 'subjudul', l: 'Subjudul / slogan kurikulum', t: 'text' }] },
    { kode: 'identitas', judul: 'Identitas Satuan Pendidikan', fields: [
      { k: 'kv', t: 'kv', rows: [['nama_sekolah', 'Nama Satuan Pendidikan'], ['npsn', 'NPSN'], ['jenjang', 'Jenjang'], ['status', 'Status'], ['akreditasi', 'Akreditasi'],
        ['alamat', 'Alamat'], ['kelurahan', 'Kelurahan/Desa'], ['kecamatan', 'Kecamatan'], ['kota', 'Kabupaten/Kota'], ['provinsi', 'Provinsi'], ['kode_pos', 'Kode Pos'],
        ['telepon', 'Telepon/WhatsApp'], ['email', 'Email'], ['website', 'Website'], ['yayasan', 'Badan Penyelenggara'], ['izin', 'Nomor Izin Operasional'], ['kepala', 'Kepala Sekolah']] }] },
    { kode: 'pengantar', judul: 'Kata Pengantar', fields: [{ k: 'teks', l: 'Kata pengantar', t: 'area', ai: true }] }
  ] },
  { bab: 'I', judul: 'Pendahuluan', items: [
    { kode: 'latar', judul: 'Latar Belakang', fields: [{ k: 'teks', l: 'Latar belakang', t: 'area', ai: true }] },
    { kode: 'landasan', judul: 'Landasan Pengembangan Kurikulum', fields: [
      { k: 'filosofis', l: 'Landasan filosofis', t: 'area', ai: true }, { k: 'sosiologis', l: 'Landasan sosiologis', t: 'area', ai: true },
      { k: 'psikopedagogis', l: 'Landasan psikopedagogis', t: 'area', ai: true },
      { k: 'yuridis', l: 'Landasan yuridis (dasar hukum)', t: 'list', hint: 'Satu peraturan per baris. Periksa kembali nomor dan tahun peraturan; AI tidak mengisi bagian ini.' }] },
    { kode: 'karakteristik', judul: 'Karakteristik Satuan Pendidikan', fields: [
      { k: 'murid', l: 'Murid', t: 'area', ai: true, hint: 'Jumlah murid per kelas, latar belakang, kebutuhan khusus.' },
      { k: 'pendidik', l: 'Pendidik dan tenaga kependidikan', t: 'area', ai: true },
      { k: 'sarpras', l: 'Sarana dan prasarana', t: 'area', ai: true },
      { k: 'ortu', l: 'Orang tua dan masyarakat', t: 'area', ai: true },
      { k: 'lingkungan', l: 'Potensi lingkungan dan budaya', t: 'area', ai: true },
      { k: 'analisis', l: 'Analisis kebutuhan (kekuatan, tantangan, peluang)', t: 'area', ai: true }] },
    { kode: 'prinsip', judul: 'Prinsip Pengembangan Kurikulum', fields: [{ k: 'teks', l: 'Prinsip pengembangan', t: 'area', ai: true }] }
  ] },
  { bab: 'II', judul: 'Visi, Misi, dan Tujuan', items: [
    { kode: 'visi', judul: 'Visi', fields: [{ k: 'visi', l: 'Rumusan visi', t: 'area', hint: 'Diisi langsung dari rumusan visi sekolah.' }, { k: 'penjelasan', l: 'Penjelasan visi (opsional)', t: 'area' }] },
    { kode: 'misi', judul: 'Misi', fields: [{ k: 'misi', l: 'Rumusan misi', t: 'list', hint: 'Satu misi per baris.' }] },
    { kode: 'tujuan', judul: 'Tujuan Satuan Pendidikan', fields: [{ k: 'tujuan', l: 'Tujuan', t: 'list', ai: true, hint: 'Satu tujuan per baris; turunan dari visi dan misi.' }] },
    { kode: 'profil', judul: 'Profil Lulusan', fields: [
      { k: 'narasi', l: 'Pengantar', t: 'area', ai: true },
      { k: 'dimensi', l: 'Delapan dimensi profil lulusan', t: 'table', pre: true, cols: ['Dimensi', 'Perwujudan di sekolah'] }] }
  ] },
  { bab: 'III', judul: 'Pengorganisasian Pembelajaran', items: [
    { kode: 'intra', judul: 'Intrakurikuler dan Struktur Kurikulum', fields: [
      { k: 'narasi', l: 'Uraian intrakurikuler', t: 'area', ai: true },
      { k: 'struktur', l: 'Struktur kurikulum (JP per minggu)', t: 'table', pre: true, cols: ['Mata Pelajaran', ...KELAS_SD] },
      { k: 'catatan', l: 'Catatan struktur kurikulum', t: 'area' }] },
    { kode: 'kokurikuler', judul: 'Kokurikuler', fields: [
      { k: 'narasi', l: 'Uraian kokurikuler', t: 'area', ai: true },
      { k: 'program', l: 'Program kokurikuler', t: 'table', cols: ['Kegiatan', 'Tema / Fokus', 'Dimensi Profil Lulusan', 'Kelas', 'Alokasi'] }] },
    { kode: 'ekstra', judul: 'Ekstrakurikuler', fields: [
      { k: 'narasi', l: 'Uraian ekstrakurikuler', t: 'area', ai: true },
      { k: 'program', l: 'Daftar ekstrakurikuler', t: 'table', cols: ['Kegiatan', 'Jenis (Wajib/Pilihan)', 'Pembina', 'Waktu'] }] },
    { kode: 'khas', judul: "Program Khas Nufais (Qur'an, Adab, Islamic Worldview)", fields: [
      { k: 'narasi', l: 'Uraian program khas', t: 'area', ai: true },
      { k: 'program', l: 'Program khas', t: 'table', pre: true, cols: ['Program', 'Deskripsi', 'Alokasi Waktu', 'Target Capaian'] }] },
    { kode: 'kalender', judul: 'Beban Belajar dan Kalender Pendidikan', fields: [
      { k: 'beban', l: 'Pengaturan beban belajar', t: 'area', ai: true },
      { k: 'kalender', l: 'Kalender pendidikan', t: 'table', cols: ['Kegiatan', 'Mulai', 'Selesai', 'Keterangan'] }] }
  ] },
  { bab: 'IV', judul: 'Perencanaan Pembelajaran', items: [
    { kode: 'mendalam', judul: 'Pendekatan Pembelajaran Mendalam', fields: [{ k: 'teks', l: 'Uraian', t: 'area', ai: true }] },
    { kode: 'perencanaan', judul: 'Perencanaan Pembelajaran', fields: [{ k: 'teks', l: 'CP, TP, ATP, dan modul ajar', t: 'area', ai: true, hint: 'Gambaran umum. Rincian CP/TP/ATP per mata pelajaran dilampirkan.' }] },
    { kode: 'asesmen', judul: 'Asesmen Pembelajaran', fields: [{ k: 'teks', l: 'Uraian asesmen', t: 'area', ai: true }] },
    { kode: 'diferensiasi', judul: 'Pembelajaran Berdiferensiasi dan Inklusif', fields: [{ k: 'teks', l: 'Uraian', t: 'area', ai: true }] }
  ] },
  { bab: 'V', judul: 'Pendampingan, Evaluasi, dan Pengembangan Profesional', items: [
    { kode: 'pendampingan', judul: 'Pendampingan dan Supervisi', fields: [{ k: 'teks', l: 'Uraian', t: 'area', ai: true }] },
    { kode: 'evaluasi', judul: 'Evaluasi Kurikulum dan Pembelajaran', fields: [{ k: 'teks', l: 'Uraian', t: 'area', ai: true }] },
    { kode: 'profesional', judul: 'Pengembangan Profesional', fields: [{ k: 'teks', l: 'Uraian', t: 'area', ai: true }] },
    { kode: 'rtl', judul: 'Rencana Tindak Lanjut', fields: [
      { k: 'program', l: 'Rencana tindak lanjut', t: 'table', cols: ['Program', 'Sasaran', 'Waktu', 'Penanggung Jawab'] }] }
  ] },
  { bab: 'AKHIR', judul: 'Penutup dan Lampiran', items: [
    { kode: 'penutup', judul: 'Penutup', fields: [{ k: 'teks', l: 'Penutup', t: 'area', ai: true }] },
    { kode: 'lampiran', judul: 'Daftar Lampiran', fields: [{ k: 'daftar', l: 'Lampiran', t: 'table', cols: ['Judul Lampiran', 'Tautan berkas (opsional)'] }] }
  ] }
];
const KSP_ITEMS = KSP_STRUKTUR.flatMap(b => b.items.map(it => Object.assign({ bab: b.bab, babJudul: b.judul }, it)));
const kspItem = k => KSP_ITEMS.find(x => x.kode === k);

/** Apakah bagian sudah ada isinya */
function kspTerisi(it, isi) {
  isi = isi || {};
  return it.fields.some(f => {
    if (f.t === 'kv') return f.rows.some(r => String(isi[r[0]] || '').trim());
    const v = isi[f.k];
    if (f.t === 'table') return (v || []).some(r => (f.pre ? r.slice(1) : r).some(c => String(c || '').trim()));
    return String(v || '').trim();
  });
}

function kspUnit() {
  const u = unitParam();
  if (u !== 'ALL') return u;
  return S.units.length === 1 ? S.units[0].id : null;
}

/* ---------- Halaman utama: papan status ---------- */
Pages.ksp = async function (ta) {
  const unitId = kspUnit();
  if (!unitId) { $('#view').innerHTML = pageHead('Pendidikan', 'Kurikulum Satuan Pendidikan') + emptyState('apartment', 'Pilih unit sekolah', 'Pilih unit di bagian atas untuk membuka KSP-nya.'); return; }
  ta = ta || S.kspTa || S.periode.tahun_ajaran;
  const r = await API.call('kspGet', { unit_id: unitId, tahun_ajaran: ta });
  const taList = [...new Set([S.periode.tahun_ajaran, ...(r.tahun_list || [])])].sort().reverse();
  const taSel = `<select id="ksp-ta" class="sel-ta" aria-label="Tahun ajaran" title="Tahun ajaran">${taList.map(x => `<option ${x === ta ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>`;
  if (!r.dokumen) {
    $('#view').innerHTML = pageHead('Pendidikan · ' + esc(unitName(unitId)), 'Kurikulum Satuan Pendidikan', 'Tahun ajaran ' + esc(ta), taSel) +
      emptyState('menu_book', 'KSP tahun ajaran ' + esc(ta) + ' belum dibuat',
        r.bisa_mulai ? 'Klik tombol di bawah untuk menyiapkan 26 bagian dokumen KSP. Identitas sekolah, dasar hukum, dan delapan dimensi profil lulusan terisi otomatis sebagai bahan awal.' : 'KSP disusun oleh Kepala Sekolah atau Koordinator Kurikulum.',
        r.bisa_mulai ? `<button class="btn btn-gold" id="ksp-init">${ic('add')} Mulai Susun KSP ${esc(ta)}</button>` : '');
    const b = $('#ksp-init'); if (b) b.onclick = async e => { if (await run(e.currentTarget, () => API.call('kspInit', { unit_id: unitId, tahun_ajaran: ta }))) Pages.ksp(ta); };
    $('#ksp-ta').onchange = e => { S.kspTa = e.target.value; Pages.ksp(e.target.value); };
    return;
  }
  const d = r.dokumen, parts = r.bagian, P = {}; parts.forEach(p => P[p.kode] = p);
  const tot = KSP_ITEMS.length, n = s => parts.filter(p => p.status === s).length;
  const terisi = KSP_ITEMS.filter(it => P[it.kode] && kspTerisi(it, P[it.kode].isi)).length;
  const sah = d.status === 'Disahkan';
  const acts = [taSel, `<a class="btn btn-navy" href="#/cetak/ksp/${d.id}">${ic('print')} ${sah ? 'Cetak PDF' : 'Pratinjau / PDF'}</a>`];
  if (hasRole('KY', 'KS', 'KOR_KURNAS')) acts.push(`<button class="btn btn-outline" id="ksp-word">${ic('description')} Unduh Word</button>`);
  if (r.bisa_sahkan) acts.push(`<button class="btn btn-gold" id="ksp-sah">${ic('verified')} Sahkan KSP</button>`);
  if (r.bisa_batal) acts.push(`<button class="btn btn-ghost" id="ksp-batal">${ic('lock_open')} Buka Pengesahan</button>`);
  const diajukan = n('Diajukan');
  $('#view').innerHTML = pageHead('Pendidikan · ' + esc(d.unit_nama), 'Kurikulum Satuan Pendidikan', `TA ${esc(d.tahun_ajaran)} · versi ${esc(d.versi || 1)} · ${badge(d.status)}${sah ? ' disahkan ' + tgl(d.disahkan_at) + ' oleh ' + esc(d.disahkan_nama) : ''}`, acts.join('')) +
    `<div class="grid g4 mb">${statCard('edit_document', pct(terisi / tot * 100), 'Kelengkapan isi', '', progress(terisi / tot * 100))}${statCard('task_alt', n('Disetujui') + '/' + tot, 'Bagian disetujui', 'green', progress(n('Disetujui') / tot * 100, 'green'))}${statCard('pending_actions', diajukan, 'Menunggu persetujuan', 'gold')}${statCard('rate_review', n('Perlu Revisi'), 'Perlu revisi', 'red')}</div>` +
    (r.bisa_setujui && diajukan ? `<div class="card card-pad mb row between" style="border-left:4px solid var(--gold)"><div><b>${ic('pending_actions', 'fill')} ${diajukan} bagian menunggu persetujuan Anda</b><div class="small muted">Buka tiap bagian untuk membaca dan memberi catatan, atau setujui semuanya sekaligus.</div></div><button class="btn btn-gold btn-sm" id="ksp-setuju-semua">${ic('done_all')} Setujui semua yang diajukan</button></div>` : '') +
    (r.bisa_ubah && n('Draf') + n('Perlu Revisi') ? `<div class="card card-pad mb row between"><div><b>${ic('send', 'fill')} Ajukan ke Ketua Yayasan</b><div class="small muted">Bagian berstatus Draf atau Perlu Revisi dikirim untuk ditinjau.</div></div><button class="btn btn-outline btn-sm" id="ksp-ajukan-semua">${ic('send')} Ajukan semua draf</button></div>` : '') +
    KSP_STRUKTUR.map(b => {
      const its = b.items, ok = its.filter(it => P[it.kode] && P[it.kode].status === 'Disetujui').length;
      return `<div class="card mb"><div class="card-head row between"><h3>${b.bab === 'AWAL' || b.bab === 'AKHIR' ? '' : 'BAB ' + b.bab + ' · '}${esc(b.judul)}</h3><span class="small muted">${ok}/${its.length} disetujui</span></div>
        <div class="ksp-list">${its.map(it => { const p = P[it.kode] || {}; const isi = kspTerisi(it, p.isi);
          return `<a class="ksp-row" href="#/ksp/${d.id}/${it.kode}"><span class="ic-dot ${isi ? 'on' : ''}">${ic(isi ? 'check_circle' : 'radio_button_unchecked', isi ? 'fill' : '')}</span>
            <span class="t"><b>${esc(it.judul)}</b><span class="sub">${p.diubah_nama ? 'Diubah ' + esc(p.diubah_nama) + ' · ' + tgl(p.updated_at, true) : 'Belum diubah'}${p.status === 'Perlu Revisi' && p.catatan_revisi ? ' · <span class="txt-red">' + esc(p.catatan_revisi) + '</span>' : ''}</span></span>
            ${badge(p.status || 'Draf')}${ic('chevron_right')}</a>`; }).join('')}</div></div>`;
    }).join('');
  $('#ksp-ta').onchange = e => { S.kspTa = e.target.value; Pages.ksp(e.target.value); };
  const on = (s, f) => { const b = $(s); if (b) b.onclick = f; };
  on('#ksp-word', e => kspUnduhWord(e.currentTarget, d.id));
  on('#ksp-ajukan-semua', async e => { if (await run(e.currentTarget, () => API.call('kspSubmit', { dokumen_id: d.id }))) Pages.ksp(ta); });
  on('#ksp-setuju-semua', async e => { if (await confirmBox(`Setujui ${diajukan} bagian yang diajukan?`)) { if (await run(null, () => API.call('kspReview', { dokumen_id: d.id, aksi: 'setujui' }))) Pages.ksp(ta); } });
  on('#ksp-sah', async () => { if (await confirmBox(`Sahkan KSP ${d.tahun_ajaran}? Tanda tangan Kepala Sekolah dan Ketua Yayasan beserta stempel akan tampil di lembar pengesahan, dan seluruh bagian terkunci.`, { ok: 'Sahkan KSP' })) { if (await run(null, () => API.call('kspSahkan', { dokumen_id: d.id }))) Pages.ksp(ta); } });
  on('#ksp-batal', async () => { if (await confirmBox('Buka pengesahan untuk merevisi KSP? Nomor versi akan bertambah dan dokumen harus disahkan ulang.', { danger: true, ok: 'Buka Pengesahan' })) { if (await run(null, () => API.call('kspBatalSah', { dokumen_id: d.id }))) Pages.ksp(ta); } });
};

/* ---------- Editor satu bagian ---------- */
Pages.kspBagian = async function (docId, kode) {
  const it = kspItem(kode);
  if (!it) return go('/ksp');
  const r = await API.call('kspGet', { id: docId });
  const d = r.dokumen, p = r.bagian.find(x => x.kode === kode) || { isi: {}, status: 'Draf' };
  const isi = p.isi || {};
  const kunci = p.status === 'Disetujui' || d.status === 'Disahkan';
  const ubah = r.bisa_ubah && !kunci;
  const idx = KSP_ITEMS.findIndex(x => x.kode === kode), prev = KSP_ITEMS[idx - 1], next = KSP_ITEMS[idx + 1];
  const babLabel = it.bab === 'AWAL' || it.bab === 'AKHIR' ? it.babJudul : 'BAB ' + it.bab + ' · ' + it.babJudul;
  const acts = [`<a class="btn btn-ghost" href="#/ksp">${ic('arrow_back')} Papan KSP</a>`];
  const fieldsHtml = it.fields.map(f => kspFieldHtml(f, isi, ubah)).join('');
  $('#view').innerHTML = pageHead(esc(babLabel), esc(it.judul), `KSP ${esc(d.tahun_ajaran)} · ${badge(p.status)}${p.diubah_nama ? ' · diubah ' + esc(p.diubah_nama) + ' ' + tgl(p.updated_at, true) : ''}${p.disetujui_nama && p.status === 'Disetujui' ? ' · disetujui ' + esc(p.disetujui_nama) : ''}`, acts.join('')) +
    (p.status === 'Perlu Revisi' && p.catatan_revisi ? `<div class="card card-pad mb" style="border-left:4px solid var(--gold)"><b>${ic('feedback', 'fill')} Catatan Ketua Yayasan:</b> ${esc(p.catatan_revisi)}</div>` : '') +
    (kunci ? `<div class="card card-pad mb" style="border-left:4px solid var(--green, #2e7d4f)"><b>${ic('lock', 'fill')} ${d.status === 'Disahkan' ? 'Dokumen sudah disahkan.' : 'Bagian ini sudah disetujui dan terkunci.'}</b>${p.status === 'Disetujui' && d.status !== 'Disahkan' && hasRole('KY', 'KS', 'KOR_KURNAS') ? ` <button class="btn btn-sm btn-outline" id="kb-buka" style="margin-left:8px">${ic('lock_open')} Buka Kunci</button>` : ''}</div>` : '') +
    (ubah && it.fields.some(f => f.ai) ? `<div class="card mb" style="border:1px dashed var(--gold);background:linear-gradient(90deg,rgba(253,187,45,.08),transparent)"><div class="card-body">
      <b class="row" style="gap:8px">${ic('auto_awesome', 'fill')} Bantu tulis dengan AI</b><p class="small muted" style="margin:4px 0 8px">Tulis poin-poin penting atau fakta sekolah di kolom isian, lalu klik <b>Bantu tulis</b> pada kolom itu. AI merapikan dan melengkapinya tanpa mengarang angka atau nomor peraturan; bagian yang perlu data ditandai <code>[isi: ...]</code>.</p>
      ${field('Petunjuk untuk AI (opsional)', '<input type="text" id="ai-petunjuk" placeholder="mis. tekankan program tahfidz dan keterlibatan orang tua">')}</div></div>` : '') +
    `<form id="kf" class="card card-pad"><div class="form">${fieldsHtml}</div></form>
    <div class="row between mt wrap" style="gap:8px">
      <div class="row" style="gap:6px">${prev ? `<a class="btn btn-ghost btn-sm" href="#/ksp/${docId}/${prev.kode}">${ic('chevron_left')} ${esc(prev.judul)}</a>` : ''}${next ? `<a class="btn btn-ghost btn-sm" href="#/ksp/${docId}/${next.kode}">${esc(next.judul)} ${ic('chevron_right')}</a>` : ''}</div>
      <div class="row" style="gap:8px">
        ${ubah ? `<button class="btn btn-outline" id="kb-simpan">${ic('save')} Simpan Draf</button><button class="btn btn-gold" id="kb-ajukan">${ic('send')} Simpan &amp; Ajukan</button>` : ''}
        ${r.bisa_setujui && p.status === 'Diajukan' ? `<button class="btn btn-outline" id="kb-revisi">${ic('rate_review')} Perlu Revisi</button><button class="btn btn-gold" id="kb-setuju">${ic('task_alt')} Setujui</button>` : ''}
      </div></div>`;
  kspBindTables($('#kf'));
  let base = p.updated_at;
  const collect = () => kspCollect(it, $('#kf'));
  const save = async (btn, ajukan) => {
    const res = await run(btn, () => API.call('kspSave', { dokumen_id: docId, kode, isi: collect(), base, ajukan }));
    if (res) { base = res.updated_at; if (ajukan) next ? go('/ksp/' + docId + '/' + next.kode) : go('/ksp'); }
  };
  const on = (s, f) => { const b = $(s); if (b) b.onclick = f; };
  on('#kb-simpan', e => save(e.currentTarget, false));
  on('#kb-ajukan', e => save(e.currentTarget, true));
  on('#kb-setuju', async e => { if (await run(e.currentTarget, () => API.call('kspReview', { dokumen_id: docId, kode, aksi: 'setujui' }))) next ? go('/ksp/' + docId + '/' + next.kode) : go('/ksp'); });
  on('#kb-revisi', async () => { const c = await confirmBox('Kirim catatan perbaikan kepada penyusun.', { input: 'Catatan revisi (wajib)', ok: 'Kirim Catatan' }); if (c) { if (await run(null, () => API.call('kspReview', { dokumen_id: docId, kode, aksi: 'revisi', catatan: c }))) Pages.kspBagian(docId, kode); } });
  on('#kb-buka', async () => { if (await confirmBox('Buka kunci bagian ini? Statusnya kembali menjadi Draf dan harus diajukan ulang.')) { if (await run(null, () => API.call('kspReopen', { dokumen_id: docId, kode }))) Pages.kspBagian(docId, kode); } });
  $$('[data-ai]').forEach(b => b.onclick = async () => {
    const f = it.fields.find(x => x.k === b.dataset.ai), ta = $(`[name="${f.k}"]`, $('#kf'));
    const teks = ta.value.trim();
    const resp = await run(b, () => API.call('kspAi', { dokumen_id: docId, kode, field_label: it.fields.length > 1 ? f.l : '', jenis: f.t, teks, petunjuk: ($('#ai-petunjuk') || {}).value || '' }));
    if (!resp) return;
    ta.value = resp.teks; ta.dispatchEvent(new Event('input'));
    ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight + 4, 600) + 'px';
    toast('Draf AI dimasukkan. Periksa dan lengkapi penanda [isi: ...], lalu simpan.', 'info', 6000);
  });
};

function kspFieldHtml(f, isi, ubah) {
  const dis = ubah ? '' : 'disabled';
  const aiBtn = f.ai && ubah ? ` <button type="button" class="btn btn-sm btn-ghost" data-ai="${f.k}" style="float:right;margin-top:-4px">${ic('auto_awesome')} Bantu tulis</button>` : '';
  if (f.t === 'text') return field(f.l, `<input type="text" name="${f.k}" value="${esc(isi[f.k] || '')}" ${dis}>`, f.hint || '');
  if (f.t === 'area' || f.t === 'list') {
    const rows = Math.min(18, Math.max(f.t === 'list' ? 5 : 6, String(isi[f.k] || '').split('\n').length + 2));
    return `<div class="field full"><label>${esc(f.l)}${aiBtn}</label><textarea name="${f.k}" rows="${rows}" ${dis} ${f.t === 'list' ? 'placeholder="Satu butir per baris"' : ''}>${esc(isi[f.k] || '')}</textarea>${f.hint ? `<div class="hint">${esc(f.hint)}</div>` : ''}</div>`;
  }
  if (f.t === 'kv') return `<div class="form g2">${f.rows.map(r => field(r[1], `<input type="text" name="${r[0]}" value="${esc(isi[r[0]] || '')}" ${dis}>`)).join('')}</div>`;
  if (f.t === 'table') {
    const rows = (isi[f.k] && isi[f.k].length ? isi[f.k] : [f.cols.map(() => '')]);
    return `<div class="field full"><label>${esc(f.l)}</label><div class="tbl-wrap"><table class="tbl ksp-tbl" data-tk="${f.k}" data-ncol="${f.cols.length}"><thead><tr>${f.cols.map(c => `<th>${esc(c)}</th>`).join('')}${ubah ? '<th></th>' : ''}</tr></thead>
      <tbody>${rows.map(r => kspRowHtml(f.cols.length, r, ubah)).join('')}</tbody></table></div>
      ${ubah ? `<button type="button" class="btn btn-sm btn-ghost mt" data-addrow="${f.k}">${ic('add')} Tambah baris</button>` : ''}${f.hint ? `<div class="hint">${esc(f.hint)}</div>` : ''}</div>`;
  }
  return '';
}
function kspRowHtml(n, r, ubah) {
  r = r || [];
  return `<tr>${Array.from({ length: n }, (_, i) => `<td><textarea rows="1" ${ubah ? '' : 'disabled'}>${esc(r[i] || '')}</textarea></td>`).join('')}${ubah ? `<td class="nowrap"><button type="button" class="btn btn-icon btn-ghost btn-sm" data-delrow title="Hapus baris">${ic('delete')}</button></td>` : ''}</tr>`;
}
function kspBindTables(form) {
  $$('[data-addrow]', form).forEach(b => b.onclick = () => { const t = $(`table[data-tk="${b.dataset.addrow}"] tbody`, form); t.insertAdjacentHTML('beforeend', kspRowHtml(Number(t.parentNode.dataset.ncol), [], true)); bindDel(); });
  const bindDel = () => $$('[data-delrow]', form).forEach(b => b.onclick = () => { const tb = b.closest('tbody'); if (tb.rows.length > 1) b.closest('tr').remove(); else $$('textarea', b.closest('tr')).forEach(x => x.value = ''); });
  bindDel();
  // tinggi otomatis
  $$('textarea', form).forEach(t => { const fit = () => { t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight + 4, 600) + 'px'; }; t.addEventListener('input', fit); setTimeout(fit, 0); });
}
function kspCollect(it, form) {
  const o = {};
  it.fields.forEach(f => {
    if (f.t === 'kv') f.rows.forEach(r => o[r[0]] = $(`[name="${r[0]}"]`, form).value.trim());
    else if (f.t === 'table') o[f.k] = $$(`table[data-tk="${f.k}"] tbody tr`, form).map(tr => $$('textarea', tr).map(x => x.value.trim())).filter(r => r.some(Boolean));
    else o[f.k] = $(`[name="${f.k}"]`, form).value.replace(/\s+$/, '');
  });
  return o;
}

/* ---------- Unduh Word ---------- */
async function kspUnduhWord(btn, docId) {
  const res = await run(btn, async () => {
    const r = await API.call('kspGet', { id: docId }, { fresh: true });
    return API.call('kspWord', { dokumen_id: docId, html: kspWordHtml(r) });
  });
  if (!res) return;
  modal({ title: 'Dokumen Word siap', body: `<p>File Word (.docx) tersimpan di Google Drive, folder Kurikulum.</p><p class="small muted">Tanda tangan dan stempel hanya tampil di versi PDF. Versi Word disediakan untuk disunting atau dikirim.</p>`,
    foot: `${res.gdoc_url ? `<a class="btn btn-ghost" href="${esc(res.gdoc_url)}" target="_blank" rel="noopener">${ic('edit_document')} Buka di Google Docs</a>` : ''}<a class="btn btn-gold" href="${esc(res.download)}" target="_blank" rel="noopener">${ic('download')} Unduh .docx</a>` });
}

/* ---------- Isi dokumen (dipakai cetak PDF & Word) ---------- */
const ROMAWI = ['', 'I', 'II', 'III', 'IV', 'V', 'VI'];
/* Teks sebaris: *miring* dan **tebal** gaya Markdown diubah jadi huruf miring/tebal */
function kspInline(x) { return esc(x).replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>').replace(/\*([^*\n]+)\*/g, '<i>$1</i>'); }
/* Satu paragraf: paragraf biasa menjorok; butir bernomor/berhuruf/berstrip tidak menjorok; judul pendek bernomor ditebalkan */
function kspPara(x) {
  const butir = /^((\d{1,2}|[a-zA-Z])[.)]|[-•–])\s+\S/.test(x);
  if (butir && x.length <= 80 && !/[.:;,]$/.test(x) && /^(\d{1,2}|[a-zA-Z])[.)]/.test(x)) return `<p class="b sub-in">${kspInline(x)}</p>`;
  return `<p class="${butir ? 'butir' : 'ind'}">${kspInline(x)}</p>`;
}
function kspParas(t) { return String(t || '').split(/\n\s*\n|\n/).map(x => x.trim()).filter(Boolean); }
function kspBody(r, mode) {
  const P = {}; r.bagian.forEach(p => P[p.kode] = p.isi || {});
  const sah = r.dokumen.status === 'Disahkan';
  const kosong = '<p class="kosong"><i>[Belum diisi]</i></p>';
  const para = t => kspParas(t).map(kspPara).join('');
  const list = (t, type) => { const l = String(t || '').split('\n').map(x => x.trim().replace(/^(\d{1,2}|[a-zA-Z])[.)]\s+(?=\S)/, '').replace(/^(\d{1,2}[.)]\s+)+/, '')).filter(Boolean); return l.length ? `<ol${type ? ` type="${type}"` : ''}>${l.map(x => `<li>${kspInline(x)}</li>`).join('')}</ol>` : ''; };
  const table = (cols, rows) => rows && rows.length ? `<table class="bord"><thead><tr><th style="width:6%">No</th>${cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.map((r, i) => `<tr><td class="c">${i + 1}</td>${cols.map((c, j) => `<td>${kspInline(r[j] || '')}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '';
  const out = [];
  const tocAdd = (id, lvl, txt) => `data-toc="${lvl}" id="${id}" data-toc-t="${esc(txt)}"`;
  const sub = (no, judul, id) => `<div class="sub-h" ${tocAdd('t-' + id, 2, no + '. ' + judul)}>${no}. ${esc(judul)}</div>`;
  const fieldsOut = (it, isi, withSub) => {
    let h = '', any = false, n = 0;
    it.fields.forEach((f) => {
      let v = '';
      if (f.t === 'area') v = para(isi[f.k]);
      else if (f.t === 'list') v = list(isi[f.k]);
      else if (f.t === 'table') v = table(f.cols, isi[f.k]);
      if (!v) return;
      any = true;
      h += (withSub && it.fields.length > 1 ? `<div class="sub-h2">${String.fromCharCode(97 + n++)}. ${esc(f.l)}</div>` : '') + v;
    });
    return any ? h : kosong;
  };
  const sp = P.sampul || {}, idt = P.identitas || {};
  const nama = sp.nama_sekolah || r.unit.nama;
  // Sampul
  out.push(`<div class="sampul"><div class="s-top">${esc(r.yayasan.toUpperCase())}</div><img class="s-logo" src="${new URL('assets/logo-mark.png', location.href).href}" alt="">
    <div class="s-judul">${esc(sp.judul || 'KURIKULUM SATUAN PENDIDIKAN')}</div><div class="s-nama">${esc(nama)}</div>
    ${sp.subjudul ? `<div class="s-sub">${esc(sp.subjudul)}</div>` : ''}<div class="s-ta">TAHUN AJARAN ${esc(r.dokumen.tahun_ajaran)}</div>
    <div class="s-foot"><b>${esc(r.yayasan)}</b><br>${esc(idt.alamat || r.unit.alamat || '')}${idt.kota ? ', ' + esc(idt.kota) : ''}</div></div>`);
  // Lembar pengesahan
  out.push(`<div class="hal-baru c b judul-bab" ${tocAdd('t-sah', 1, 'Lembar Pengesahan')} data-hal="romawi">LEMBAR PENGESAHAN</div>
    <p class="mt" style="text-indent:10mm">Kurikulum Satuan Pendidikan ${esc(nama)} Tahun Ajaran ${esc(r.dokumen.tahun_ajaran)} ini telah disusun oleh tim pengembang kurikulum sekolah, ditelaah, dan disetujui untuk dijadikan pedoman penyelenggaraan pembelajaran di ${esc(nama)}.</p>
    <p style="text-align:right" class="mt">Ditetapkan di ${esc(r.kota || '……………')}, ${sah ? tglID(r.dokumen.disahkan_at.substring(0, 10)) : '……………………… 20……'}</p>
    <div class="ttd-dua" style="justify-content:flex-end"><div data-ttd="ky"></div></div>`);
  // Identitas
  const kvRows = kspItem('identitas').fields[0].rows;
  out.push(`<div class="hal-baru c b judul-bab" ${tocAdd('t-idt', 1, 'Identitas Satuan Pendidikan')}>IDENTITAS SATUAN PENDIDIKAN</div>
    <table class="kv3 mt">${kvRows.map(k => `<tr><td>${esc(k[1])}</td><td>:</td><td>${esc((k[0] === 'kepala' ? idt.kepala || r.ks_nama : idt[k[0]]) || '-')}</td></tr>`).join('')}</table>`);
  // Kata pengantar
  out.push(`<div class="hal-baru c b judul-bab" ${tocAdd('t-pengantar', 1, 'Kata Pengantar')}>KATA PENGANTAR</div>${para((P.pengantar || {}).teks) || kosong}
    <div class="ttd-blk" data-ikut="1"><div>${esc(r.kota || '')}, ${sah ? tglID(r.dokumen.disahkan_at.substring(0, 10)) : '………………'}</div><div class="b">Kepala ${esc(r.unit.nama)},</div><div class="ttd-img"></div><div class="b u">${esc(r.ks_nama || '……………………')}</div></div>`);
  // Daftar isi (diisi nomor halaman setelah dipecah per lembar)
  if (mode === 'pdf') out.push(`<div class="hal-baru c b judul-bab">DAFTAR ISI</div><div class="toc-list" data-toc-list></div>`);
  // Bab I–V
  KSP_STRUKTUR.filter(b => ROMAWI.includes(b.bab) && b.bab).forEach(b => {
    out.push(`<div class="hal-baru c b judul-bab" ${tocAdd('t-bab' + b.bab, 1, 'BAB ' + b.bab + ' ' + b.judul.toUpperCase())} ${b.bab === 'I' ? 'data-hal="arab"' : ''}>BAB ${b.bab}<br>${esc(b.judul.toUpperCase())}</div>`);
    b.items.forEach((it, i) => {
      const L = String.fromCharCode(65 + i);
      out.push(sub(L, it.judul, it.kode));
      const isi = P[it.kode] || {};
      if (it.kode === 'visi') out.push(isi.visi ? `<p class="c b i" style="font-size:13pt">“${esc(isi.visi)}”</p>${para(isi.penjelasan)}` : kosong);
      else out.push(fieldsOut(it, isi, true));
    });
  });
  // Penutup & lampiran
  out.push(`<div class="hal-baru c b judul-bab" ${tocAdd('t-penutup', 1, 'Penutup')}>PENUTUP</div>${para((P.penutup || {}).teks) || kosong}`);
  const lamp = (P.lampiran || {}).daftar || [];
  out.push(`<div class="hal-baru c b judul-bab" ${tocAdd('t-lampiran', 1, 'Daftar Lampiran')}>DAFTAR LAMPIRAN</div>${lamp.length ? `<table class="bord"><thead><tr><th style="width:8%">No</th><th>Judul Lampiran</th></tr></thead><tbody>${lamp.map((x, i) => `<tr><td class="c">${i + 1}</td><td>${esc(x[0])}${x[1] ? `<br><span style="font-size:10pt">${esc(x[1])}</span>` : ''}</td></tr>`).join('')}</tbody></table>` : kosong}`);
  return out;
}

/* Cetak PDF berkop */
RENDER.ksp = async function (id) {
  const r = await API.call('kspGet', { id }, { fresh: true });
  const sah = r.dokumen.status === 'Disahkan';
  const aset = sah ? await API.call('dokAset', { ttd: [r.ks_id, r.ky_id].filter(Boolean), stempel: ['YAYASAN', r.dokumen.unit_id] }) : { ttd: {}, stempel: {} };
  let h = kspBody(r, 'pdf').join('\n');
  const ky = ttdBlock({ atas: ['Mengesahkan,'], jabatan: 'Ketua ' + r.yayasan + ',', nama: r.ky_nama, ttd: aset.ttd[r.ky_id], cap: aset.stempel.YAYASAN });
  h = h.replace('<div data-ttd="ky"></div>', ky);
  return { judul: 'KSP ' + r.unit.nama + ' ' + r.dokumen.tahun_ajaran, html: h, draf: sah ? '' : 'DRAF', paginate: { nomor: true, toc: true } };
};

/* HTML untuk Word (tanpa kop, gaya sederhana yang dikenali Google Docs) */
function kspWordHtml(r) {
  const css = 'font-family:"Times New Roman";font-size:12pt;line-height:1.5';
  let h = kspBody(r, 'word').join('\n')
    .replace('<div data-ttd="ky"></div>', `<td style="width:50%"></td><td style="width:50%;text-align:center;vertical-align:top">Mengesahkan,<br><b>Ketua ${esc(r.yayasan)}</b><br><br><br><br><b><u>${esc(r.ky_nama || '……………………')}</u></b></td>`)
    .replace('<div class="ttd-dua" style="justify-content:flex-end">', '<table style="width:100%;margin-top:24pt;border:none"><tr>').replace(/(<\/td>)<\/div>/, '$1</tr></table>');
  const box = document.createElement('div'); box.innerHTML = h;
  $$('.sampul', box).forEach(s => { s.outerHTML = `<p style="text-align:center;font-size:12pt"><b>${esc(r.yayasan.toUpperCase())}</b></p><p style="text-align:center"><img src="${new URL('assets/logo-mark.png', location.href).href}" width="170"></p><p style="text-align:center;font-size:20pt"><b>${$('.s-judul', s).textContent}</b></p><p style="text-align:center;font-size:16pt"><b>${$('.s-nama', s).textContent}</b></p>${$('.s-sub', s) ? `<p style="text-align:center;font-style:italic">${$('.s-sub', s).textContent}</p>` : ''}<p style="text-align:center;font-size:14pt"><b>${$('.s-ta', s).textContent}</b></p><p style="text-align:center;font-size:11pt">${$('.s-foot', s).innerHTML}</p>`; });
  $$('.hal-baru', box).forEach(x => { x.style.pageBreakBefore = 'always'; });
  $$('.judul-bab', box).forEach(x => { const hh = document.createElement('h1'); hh.innerHTML = x.innerHTML; hh.setAttribute('style', 'text-align:center;font-size:14pt;font-family:"Times New Roman";page-break-before:always'); x.replaceWith(hh); });
  $$('.sub-h', box).forEach(x => { const hh = document.createElement('h2'); hh.textContent = x.textContent; hh.setAttribute('style', 'font-size:12pt;font-family:"Times New Roman"'); x.replaceWith(hh); });
  $$('.sub-h2', box).forEach(x => { const hh = document.createElement('h3'); hh.textContent = x.textContent; hh.setAttribute('style', 'font-size:12pt;font-family:"Times New Roman";font-weight:bold'); x.replaceWith(hh); });
  $$('table.bord', box).forEach(t => { t.setAttribute('style', 'border-collapse:collapse;width:100%'); $$('td,th', t).forEach(c => c.setAttribute('style', 'border:1px solid #000;padding:4px;font-size:11pt;vertical-align:top')); });
  $$('table.kv3 td', box).forEach(c => c.setAttribute('style', 'padding:2px 6px;vertical-align:top'));
  $$('.ttd-blk', box).forEach(t => t.outerHTML = `<p style="text-align:right">${$$('div', t).map(x => x.textContent).filter(Boolean).join('<br><br>')}</p>`);
  $$('p.ind', box).forEach(x => x.setAttribute('style', 'text-align:justify;text-indent:1.25cm'));
  $$('p.butir', box).forEach(x => x.setAttribute('style', 'text-align:justify;margin-left:0.6cm;text-indent:-0.6cm'));
  $$('p', box).forEach(x => { if (!x.getAttribute('style')) x.setAttribute('style', 'text-align:justify'); });
  return `<div style='${css}'>${box.innerHTML}</div>`;
}
