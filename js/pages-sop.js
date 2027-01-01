/* ==========================================================
   MODUL SOP: Builder (AI), Approval, Versi, Arsip, Checklist,
   Bukti, Monitoring, Evaluasi
   ========================================================== */
const BIDANG_SOP = ['Kurikulum Nasional', "Qur'an", 'Adab', 'Kesiswaan', 'Kepegawaian', 'Supervisi', 'Sarana Prasarana', 'Keamanan', 'Kebersihan', 'Keuangan', 'Humas', 'Umum'];
const FREK = [{ id: 'harian', nama: 'Harian' }, { id: 'mingguan', nama: 'Mingguan' }, { id: 'bulanan', nama: 'Bulanan' }, { id: 'per_kegiatan', nama: 'Per kegiatan' }];
const FREK_NAMA = { harian: 'Harian', mingguan: 'Mingguan', bulanan: 'Bulanan', per_kegiatan: 'Per kegiatan' };
const SOP_EDITOR = ['KS', 'KOR_KURNAS', 'KOR_QURAN', 'KOR_ADAB', 'SDM', 'GR', 'WK']; // GR/WK mengusulkan

/* ---------- Daftar SOP ---------- */
Pages.sopList = async function () {
  const r = await API.call('sopList', { unit_id: unitParam() });
  const ed = hasRole(SOP_EDITOR);
  const n = s => r.items.filter(x => x.status === s).length;
  $('#view').innerHTML = pageHead('Mutu & SOP', 'Daftar SOP', 'Arsip digital seluruh SOP sekolah', ed ? `<a class="btn btn-gold" href="#/sop/baru">${ic('auto_awesome')} Buat SOP</a>` : '') +
    `<div class="grid g4 mb">${statCard('verified', n('Disahkan'), 'SOP berlaku', 'green')}${statCard('pending', r.items.filter(x => ['Diajukan', 'Diperiksa'].includes(x.draf_status)).length, 'Menunggu pemeriksaan / pengesahan', 'gold')}${statCard('edit_note', n('Draf') + n('Revisi'), 'Draf / revisi')}${statCard('block', n('Tidak Berlaku'), 'Tidak berlaku', 'red')}</div><div class="card" id="tbl"></div>`;
  dataTable($('#tbl'), {
    rows: r.items, exportName: 'daftar-sop',
    filters: [{ key: 'status', label: 'Semua status', options: ['Disahkan', 'Diperiksa', 'Diajukan', 'Draf', 'Revisi', 'Tidak Berlaku'].map(x => ({ v: x, l: x })) }, { key: 'bidang', label: 'Semua bidang', options: BIDANG_SOP.map(x => ({ v: x, l: x })) }],
    columns: [
      { key: 'nomor', label: 'Nomor', render: x => `<span class="nowrap tabnum">${esc(x.nomor || '—')}</span>` },
      { key: 'judul', label: 'Judul SOP', render: x => `<a href="#/sop/${x.id}"><b>${esc(x.judul)}</b></a>${x.dibuat_ai === 'Y' ? ' <span class="badge b-purple">' + ic('auto_awesome') + ' AI</span>' : ''}<span class="sub">${esc(x.bidang)} · PJ: ${esc(x.pj_nama)}</span>` },
      { key: 'no_versi', label: 'Versi', render: x => x.no_versi ? 'v' + esc(x.no_versi) : '—' },
      { key: 'status', label: 'Status', render: x => badge(x.status) + (x.draf_status && x.status === 'Disahkan' ? `<span class="sub">Revisi: ${esc(x.draf_status)}</span>` : '') },
      { key: 'tgl_berlaku', label: 'Berlaku', value: x => x.tgl_berlaku, render: x => tgl(x.tgl_berlaku) },
      { key: 'pdf', label: 'PDF', noExport: true, render: x => x.pdf_url ? `<a class="btn btn-sm btn-ghost" href="${esc(x.pdf_url)}" target="_blank" rel="noopener" title="Unduh PDF">${ic('picture_as_pdf')}</a>` : '' }
    ]
  });
};

/* ---------- Editor SOP (baru / draf) dengan AI ---------- */
Pages.sopEdit = async function (id) {
  let sop = { judul: '', bidang: 'Umum', sasaran_roles: 'GR,WK', unit_id: unitParam() !== 'ALL' ? unitParam() : S.user.unit_id }, isi = { langkah: [] }, catatan = '', ai = false;
  if (id) {
    const g = await API.call('sopGet', { id });
    sop = g.item;
    const d = g.versi.find(v => ['Draf', 'Revisi'].includes(v.status));
    if (!d) { toast('SOP ini tidak sedang dalam draf. Buat revisi terlebih dahulu.', 'error'); return go('/sop/' + id); }
    isi = d.isi || { langkah: [] }; catatan = d.catatan_revisi; ai = d.dibuat_ai === 'Y';
    if (d.status === 'Revisi' && d.catatan_pengesah) setTimeout(() => toast('Catatan Kepala Sekolah: ' + d.catatan_pengesah, 'info', 9000), 300);
  }
  const [peg, rmb] = await Promise.all([API.call('pegawaiList', { unit_id: sop.unit_id }).then(x => x.items), API.call('rombelList', { unit_id: sop.unit_id }).then(x => x.items).catch(() => [])]);
  const selPeg = String(sop.sasaran_pegawai || '').split(',').filter(Boolean);
  const kls = String(sop.sasaran_rombel || 'SEMUA'), klsMode = kls === 'SEMUA' || kls === 'TIDAK' ? kls : 'PILIH', klsSel = klsMode === 'PILIH' ? kls.split(',') : [];
  const sas = String(sop.sasaran_roles || '').split(',');
  $('#view').innerHTML = pageHead('Mutu & SOP', id ? 'Ubah Draf SOP' : 'Buat SOP Baru', id ? esc(sop.nomor || 'Belum bernomor') : 'Gunakan AI untuk membuat draf, lalu sesuaikan', `<a class="btn btn-ghost" href="#/sop${id ? '/' + id : ''}">${ic('arrow_back')} Batal</a>`) + `
  ${id ? '' : `<div class="card mb" style="border:1px dashed var(--navy)"><div class="card-body">
    <div class="row between wrap" style="gap:10px"><div><h3 class="row" style="gap:8px">${ic('upload_file', 'fill')} Sudah punya SOP di Word?</h3><p class="small muted" style="margin:4px 0 0">Unggah file Word (.docx) atau PDF. Isinya dipindahkan otomatis ke kolom-kolom di bawah <b>tanpa mengubah kata-kata Anda</b>, lalu bisa ditambah dan diedit. Pilih beberapa file sekaligus untuk membuat banyak draf SOP.</p></div>
      <div class="row" style="gap:8px"><label class="btn btn-navy" style="cursor:pointer">${ic('upload')} Pilih file Word / PDF<input type="file" id="imp-file" accept=".docx,.doc,.pdf,.txt" multiple hidden></label><button type="button" class="btn btn-ghost btn-sm" id="imp-paste">${ic('content_paste')} Tempel teks</button></div></div>
    <div id="imp-paste-box" class="mt" hidden>${field('Tempel seluruh isi SOP di sini', '<textarea id="imp-teks" rows="8" placeholder="Salin semua isi SOP dari Word (Cmd+A, Cmd+C), lalu tempel di sini"></textarea>')}<button type="button" class="btn btn-navy btn-sm mt" id="imp-teks-go">${ic('input')} Pindahkan ke formulir</button></div>
    <div id="imp-prog" class="small mt" hidden></div></div></div>`}
  <div class="card mb" style="border:1px dashed var(--gold);background:linear-gradient(90deg,rgba(253,187,45,.08),transparent)"><div class="card-body">
    <div class="row between"><div><h3 class="row" style="gap:8px">${ic('auto_awesome', 'fill')} Atau buatkan draf baru dengan AI</h3><p class="small muted" style="margin:4px 0 0">Isi judul di bawah, tambahkan keterangan singkat, lalu klik tombol. Hasil AI tetap dapat diedit sebelum diajukan.</p></div></div>
    <div class="form g3 mt">${field('Tujuan singkat', '<input type="text" id="ai-tujuan" placeholder="mis. Menjamin murid disambut dengan adab Islami">')}${field('Pelaksana', '<input type="text" id="ai-pelaksana" placeholder="mis. Guru piket, wali kelas">')}${field('Catatan khusus', '<input type="text" id="ai-catatan" placeholder="mis. Dimulai pukul 06.30">')}</div>
    <button class="btn btn-gold mt" id="ai-go">${ic('auto_awesome')} Buatkan Draf SOP</button></div></div>
  <div class="card mb" style="border:1px solid var(--navy)"><div class="card-body">
    <h3 class="row" style="gap:8px">${ic('edit_note', 'fill')} Ubah atau tambah poin dengan AI</h3>
    <p class="small muted" style="margin:4px 0 8px">Tulis saja perubahan yang Anda mau dengan bahasa sehari-hari. AI akan merapikan kalimatnya, menambah, mengubah, atau menghapus poin, lalu menunjukkan hasilnya untuk Anda periksa sebelum dipakai.</p>
    <textarea id="ai-ubah" rows="3" placeholder="Contoh: tambahkan bersihkan kantin tiap hari pakai foto, hapus poin cuci keset, ubah jam menyapu jadi sebelum 06.15, kerja bakti jadi tiap pekan"></textarea>
    <button type="button" class="btn btn-navy mt" id="ai-ubah-go">${ic('auto_awesome')} Terapkan dengan AI</button></div></div>
  <form id="sf"><div class="grid g-2-1">
    <div class="stack">
      <div class="card card-pad"><div class="row mb" style="gap:8px"><span class="no-bulat">1–3</span><h3>Identitas SOP</h3></div><div class="form g2">
        ${field('1. Judul SOP *', `<input type="text" name="judul" required value="${esc(sop.judul)}" placeholder="SOP Penyambutan Murid Pagi">`, '', 'full')}
        ${field('2. Bidang', `<select name="bidang">${opt(BIDANG_SOP, sop.bidang)}</select>`)}
        ${field('3. Penanggung jawab (PJ)', `<select name="penanggung_jawab_id">${opt(peg, sop.penanggung_jawab_id, 'id', 'nama', '— pilih —')}</select>`)}
        ${S.units.length > 1 && !id ? field('Unit', `<select name="unit_id">${opt(S.units, sop.unit_id)}</select>`) : `<input type="hidden" name="unit_id" value="${esc(sop.unit_id)}">`}
      </div></div>
      <div class="card card-pad"><div class="row mb" style="gap:8px"><span class="no-bulat">4–5</span><h3>Tujuan &amp; Ruang Lingkup</h3></div><div class="form">
        ${field('4. Tujuan', `<textarea name="tujuan" style="min-height:70px">${esc(isi.tujuan || '')}</textarea>`)}
        ${field('5. Ruang lingkup', `<textarea name="ruang_lingkup" style="min-height:70px">${esc(isi.ruang_lingkup || '')}</textarea>`)}
      </div></div>
      <div class="card"><div class="card-head"><h3 class="row" style="gap:8px"><span class="no-bulat">6</span> Langkah-langkah</h3><button type="button" class="btn btn-sm btn-outline" id="add-step">${ic('add')} Langkah</button></div>
        <div class="card-body"><div class="small muted mb hide-m" style="display:grid;grid-template-columns:30px 1fr 150px 130px 92px 36px;gap:8px"><span></span><span>Uraian langkah</span><span>Pelaksana</span><span>Frekuensi</span><span>Bukti</span><span></span></div><div id="steps"></div></div></div>
      <div class="card card-pad"><div class="row mb" style="gap:8px"><span class="no-bulat">7</span><h3>Berlaku untuk</h3></div>
        <div class="form">
          ${field('Untuk murid', `<div class="chips-select" id="kls-mode">${[['SEMUA', 'Semua kelas'], ['PILIH', 'Kelas tertentu'], ['TIDAK', 'Tidak terkait murid']].map(x => `<label><input type="radio" name="kls_mode" value="${x[0]}" ${klsMode === x[0] ? 'checked' : ''}>${x[1]}</label>`).join('')}</div>
            <div class="chips-select mt" id="kls-list" ${klsMode === 'PILIH' ? '' : 'hidden'}>${rmb.length ? rmb.map(r => `<label><input type="checkbox" name="kls" data-multi value="${r.id}" ${klsSel.includes(r.id) ? 'checked' : ''}>Kelas ${esc(r.nama_kelas)}</label>`).join('') : '<span class="small muted">Belum ada rombel tahun ajaran ini. Buat dulu di menu Rombel Kelas.</span>'}</div>`, 'Jika memilih kelas tertentu dan mencentang Wali Kelas di bawah, checklist hanya untuk wali & pendamping kelas tersebut.')}
          ${field('Dilaksanakan oleh (peran)', `<div class="chips-select">${['GR', 'WK', 'STF', 'KS', 'KOR_KURNAS', 'KOR_QURAN', 'KOR_ADAB', 'KEU'].map(r => `<label><input type="checkbox" name="sasaran_roles" data-multi value="${r}" ${sas.includes(r) ? 'checked' : ''}>${ROLE_NAMA[r]}</label>`).join('')}</div>`, 'Semua pegawai dengan peran ini mendapat checklist di Tugas SOP Saya.')}
          ${field('Khusus bagian', `<div class="chips-select">${['Guru', 'TU', 'Keuangan', 'Kebersihan', 'Keamanan'].map(r => `<label><input type="checkbox" name="sasaran_ranah" data-multi value="${r}" ${String(sop.sasaran_ranah || '').split(',').includes(r) ? 'checked' : ''}>${r}</label>`).join('')}</div>`, 'Opsional. Kosongkan bila untuk semua bagian. Contoh: peran Staf + bagian Kebersihan = hanya petugas kebersihan.')}
          ${field('Atau guru / pegawai tertentu', `<div class="chips-select" style="max-height:180px;overflow:auto">${peg.filter(p => p.aktif !== 'N').map(p => `<label><input type="checkbox" name="sasaran_pegawai" data-multi value="${p.id}" ${selPeg.includes(p.id) ? 'checked' : ''}>${esc(p.nama)}</label>`).join('')}</div>`, 'Opsional. Dipakai bila SOP hanya untuk orang tertentu, mis. guru piket atau guru tahfidz.')}
        </div></div>
      <details class="card card-pad"><summary style="cursor:pointer;font-weight:600">Tambahan (opsional): definisi, pihak terkait, indikator, dokumen, referensi</summary><div class="form mt">
        ${[['definisi', 'Definisi'], ['pihak_terkait', 'Pihak terkait'], ['indikator', 'Indikator keberhasilan'], ['dokumen_terkait', 'Dokumen / formulir terkait'], ['referensi', 'Referensi']].map(x => field(x[1], `<textarea name="${x[0]}" style="min-height:60px">${esc(isi[x[0]] || '')}</textarea>`)).join('')}
        ${field('Catatan versi / revisi', `<input type="text" name="catatan_revisi" value="${esc(catatan)}" placeholder="mis. Versi awal">`)}</div></details>
    </div>
    <div class="stack"><div class="card card-pad" style="position:sticky;top:84px"><span class="eyebrow">Alur pengesahan</span>
      <ul class="timeline mt"><li class="on"><b>Draf</b><div class="small muted">Disusun guru, koordinator, atau Kepsek</div></li><li><b>Diajukan</b><div class="small muted">Diperiksa Kepala Sekolah</div></li><li><b>Diperiksa</b><div class="small muted">Menunggu pengesahan Ketua Yayasan</div></li><li><b>Disahkan</b><div class="small muted">Ditandatangani Yayasan, bernomor, checklist aktif</div></li></ul>
      <div class="stack mt"><button type="button" class="btn btn-outline btn-block" id="save-d">${ic('save')} Simpan Draf</button><button type="button" class="btn btn-gold btn-block" id="save-s">${ic('send')} Simpan & Ajukan</button></div></div></div>
  </div></form>`;

  let steps = (isi.langkah || []).map(l => Object.assign({}, l));
  const drawSteps = () => {
    $('#steps').innerHTML = steps.map((l, i) => `<div class="step" data-i="${i}"><span class="no">${i + 1}</span><input type="text" data-k="uraian" value="${esc(l.uraian)}" placeholder="Uraian langkah">
      <input type="text" class="opt" data-k="pelaksana" value="${esc(l.pelaksana)}" placeholder="Pelaksana"><select class="opt" data-k="frekuensi">${opt(FREK, l.frekuensi || 'harian')}</select>
      <label class="check opt" title="Pelaksana wajib melampirkan foto/dokumen"><input type="checkbox" data-k="wajib_bukti" ${l.wajib_bukti ? 'checked' : ''}> Wajib bukti</label><label class="check opt" title="Langkah anjuran tetap tertulis di SOP, tetapi tidak masuk checklist harian"><input type="checkbox" data-k="anjuran" ${l.anjuran ? 'checked' : ''}> Anjuran</label><button type="button" class="btn btn-ghost btn-icon" data-x="${i}" aria-label="Hapus">${ic('delete')}</button></div>`).join('') || `<p class="muted">Belum ada langkah. Gunakan AI atau klik "+ Langkah".</p>`;
  };
  drawSteps();
  $('#steps').addEventListener('input', e => { const s = e.target.closest('[data-i]'); if (s && e.target.dataset.k) steps[s.dataset.i][e.target.dataset.k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; });
  $('#steps').addEventListener('change', e => { const s = e.target.closest('[data-i]'); if (s && e.target.dataset.k) steps[s.dataset.i][e.target.dataset.k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; });
  $('#steps').addEventListener('click', e => { const b = e.target.closest('[data-x]'); if (b) { steps.splice(b.dataset.x, 1); drawSteps(); } });
  $('#add-step').onclick = () => { steps.push({ uraian: '', pelaksana: '', frekuensi: 'harian', wajib_bukti: false }); drawSteps(); $$('#steps [data-k=uraian]').pop().focus(); };

  $('#ai-go').onclick = async e => {
    const judul = $('[name=judul]').value.trim();
    if (!judul) { toast('Isi judul SOP terlebih dahulu.', 'error'); return $('[name=judul]').focus(); }
    if (steps.length && !await confirmBox('Isi SOP saat ini akan diganti dengan draf dari AI. Lanjutkan?')) return;
    const r = await run(e.target, () => API.call('sopAiDraft', { judul, bidang: $('[name=bidang]').value, tujuan: $('#ai-tujuan').value, pelaksana: $('#ai-pelaksana').value, catatan: $('#ai-catatan').value, unit_nama: unitName(sop.unit_id) }));
    if (!r) return;
    ['tujuan', 'ruang_lingkup', 'definisi', 'pihak_terkait', 'indikator', 'dokumen_terkait', 'referensi'].forEach(k => { const el = $(`[name=${k}]`); if (el) el.value = r.isi[k] || ''; });
    steps = r.isi.langkah; drawSteps(); ai = true;
    toast('Draf AI siap. Periksa dan sesuaikan sebelum diajukan.', 'success');
  };
  // ---- Ubah / tambah poin dengan AI (pratinjau dulu) ----
  $('#ai-ubah-go').onclick = async e => {
    const perintah = $('#ai-ubah').value.trim();
    if (perintah.length < 5) { toast('Tuliskan dulu perubahan yang Anda inginkan.', 'error'); return $('#ai-ubah').focus(); }
    const f = formObj($('#sf')); const isiNow = {}; ['tujuan', 'ruang_lingkup', 'definisi', 'pihak_terkait', 'indikator', 'dokumen_terkait', 'referensi'].forEach(k => isiNow[k] = f[k] || ''); isiNow.langkah = steps.filter(x => x.uraian);
    const r = await run(e.currentTarget, () => API.call('sopAiUbah', { id, judul: f.judul, bidang: f.bidang, isi: isiNow, perintah }));
    if (!r) return;
    const x = r.isi, tanda = { baru: '<span class="badge b-green">Baru</span>', ubah: '<span class="badge b-gold">Diubah</span>' };
    const bagian = ['tujuan', 'ruang_lingkup', 'definisi', 'pihak_terkait', 'indikator', 'dokumen_terkait', 'referensi'].filter(k => (x[k] || '') !== (isiNow[k] || ''));
    const nama = { tujuan: 'Tujuan', ruang_lingkup: 'Ruang lingkup', definisi: 'Definisi', pihak_terkait: 'Pihak terkait', indikator: 'Indikator', dokumen_terkait: 'Dokumen terkait', referensi: 'Referensi' };
    const m = modal({ title: 'Periksa perubahan dari AI', wide: true, body: `
      ${x.perubahan.length ? `<div class="card card-pad mb" style="background:var(--surface-high)"><b>${ic('checklist')} Yang diubah:</b><ul style="margin:6px 0 0;padding-left:20px">${x.perubahan.map(p => `<li>${esc(p)}</li>`).join('')}</ul></div>` : ''}
      ${x.judul !== f.judul ? `<p><b>Judul:</b> ${esc(x.judul)} ${tanda.ubah}</p>` : ''}
      ${bagian.map(k => `<p><b>${nama[k]}</b> ${tanda.ubah}<br>${esc(x[k] || '—')}</p>`).join('')}
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>No</th><th>Uraian langkah</th><th>Pelaksana</th><th>Frekuensi</th><th>Bukti</th><th></th></tr></thead><tbody>
      ${x.langkah.map((l, i) => `<tr ${l.status ? 'style="background:' + (l.status === 'baru' ? 'rgba(22,163,74,.08)' : 'rgba(253,187,45,.12)') + '"' : ''}><td>${i + 1}</td><td>${esc(l.uraian)}</td><td>${esc(l.pelaksana)}</td><td>${FREK_NAMA[l.frekuensi] || '-'}</td><td>${l.wajib_bukti ? '<span class="badge b-gold">Wajib</span>' : '—'}</td><td>${tanda[l.status] || ''}</td></tr>`).join('')}</tbody></table></div>
      <p class="small muted mt">Jumlah langkah: ${isiNow.langkah.length} → ${x.langkah.length}. Setelah dipakai, Anda masih bisa mengedit manual, lalu klik Simpan.</p>`,
      foot: `<button class="btn btn-ghost" data-close>Batal</button><button class="btn btn-gold" id="ai-pakai">${ic('check')} Pakai Hasil Ini</button>` });
    $('#ai-pakai', m).onclick = () => {
      if (x.judul) $('[name=judul]').value = x.judul;
      ['tujuan', 'ruang_lingkup', 'definisi', 'pihak_terkait', 'indikator', 'dokumen_terkait', 'referensi'].forEach(k => { const el = $(`[name=${k}]`); if (el) el.value = x[k] || ''; });
      const lama = {}; steps.forEach(l => lama[l.uraian] = l.anjuran); steps = x.langkah.map(l => ({ uraian: l.uraian, pelaksana: l.pelaksana, frekuensi: l.frekuensi, wajib_bukti: l.wajib_bukti, anjuran: !!(l.anjuran || lama[l.uraian]) })); drawSteps();
      const cr = $('[name=catatan_revisi]'); if (cr && !cr.value) cr.value = x.perubahan.slice(0, 3).join('; ').substring(0, 200);
      $('#ai-ubah').value = ''; m.close(); S.viewDirty = true;
      toast('Perubahan dipakai di formulir. Periksa lagi, lalu klik Simpan Draf atau Simpan & Ajukan.', 'success', 7000);
    };
  };
  // ---- Impor dari Word / PDF / teks ----
  const isiKeForm = (x, sumber) => {
    if (x.judul && (!$('[name=judul]').value.trim() || $('[name=judul]').value.trim() !== x.judul)) $('[name=judul]').value = x.judul;
    if (x.bidang && BIDANG_SOP.includes(x.bidang)) $('[name=bidang]').value = x.bidang;
    ['tujuan', 'ruang_lingkup', 'definisi', 'pihak_terkait', 'indikator', 'dokumen_terkait', 'referensi'].forEach(k => { const el = $(`[name=${k}]`); if (el) el.value = x[k] || ''; });
    if (!$('[name=catatan_revisi]').value) $('[name=catatan_revisi]').value = 'Impor dari ' + sumber;
    steps = x.langkah.length ? x.langkah : steps; drawSteps(); ai = false;
    toast(`${x.langkah.length} langkah dipindahkan dari ${sumber}. Periksa, lengkapi peran pelaksana & penanggung jawab, lalu simpan.`, 'success', 7000);
  };
  const impFile = $('#imp-file');
  if (impFile) {
    $('#imp-paste').onclick = () => { $('#imp-paste-box').hidden = !$('#imp-paste-box').hidden; };
    $('#imp-teks-go').onclick = async e => {
      const teks = $('#imp-teks').value.trim(); if (!teks) return toast('Tempel isi SOP terlebih dahulu.', 'error');
      if (steps.length && !await confirmBox('Isi formulir saat ini akan diganti dengan isi teks. Lanjutkan?')) return;
      const r = await run(e.currentTarget, () => API.call('sopImport', { teks, bidang_list: BIDANG_SOP })); if (r) { isiKeForm(r.isi, 'teks tempelan'); $('#imp-paste-box').hidden = true; }
    };
    impFile.onchange = async () => {
      const files = [...impFile.files]; impFile.value = ''; if (!files.length) return;
      const prog = $('#imp-prog'); prog.hidden = false;
      if (files.length === 1) {
        if (steps.length && !await confirmBox('Isi formulir saat ini akan diganti dengan isi file. Lanjutkan?')) { prog.hidden = true; return; }
        prog.innerHTML = `${ic('progress_activity')} Membaca <b>${esc(files[0].name)}</b>… (10–30 detik)`;
        try { const r = await API.call('sopImport', { file: await fileToB64(files[0], { maxMB: 10 }), bidang_list: BIDANG_SOP }); isiKeForm(r.isi, files[0].name); prog.innerHTML = `${ic('check_circle', 'fill')} ${esc(files[0].name)} berhasil dipindahkan.`; }
        catch (err) { prog.innerHTML = `<span class="txt-red">${ic('error')} ${esc(err.message)}</span>`; }
        return;
      }
      if (!await confirmBox(`Buat ${files.length} draf SOP sekaligus dari file yang dipilih? Setiap file menjadi satu draf yang nanti bisa Anda periksa dan edit satu per satu.`, { ok: 'Buat ' + files.length + ' draf' })) { prog.hidden = true; return; }
      const hasil = [];
      for (let i = 0; i < files.length; i++) {
        const fl = files[i];
        prog.innerHTML = `${ic('progress_activity')} (${i + 1}/${files.length}) Membaca <b>${esc(fl.name)}</b>…<div class="mt">${hasil.join('<br>')}</div>`;
        try {
          const r = await API.call('sopImport', { file: await fileToB64(fl, { maxMB: 10 }), bidang_list: BIDANG_SOP });
          const x = r.isi, isiBaru = {}; ['tujuan', 'ruang_lingkup', 'definisi', 'pihak_terkait', 'indikator', 'dokumen_terkait', 'referensi'].forEach(k => isiBaru[k] = x[k] || ''); isiBaru.langkah = x.langkah;
          await API.call('sopSave', { judul: x.judul || fl.name.replace(/\.\w+$/, ''), bidang: BIDANG_SOP.includes(x.bidang) ? x.bidang : 'Umum', unit_id: sop.unit_id, sasaran_roles: [], isi: isiBaru, catatan_revisi: 'Impor dari ' + fl.name, dibuat_ai: false });
          hasil.push(`${ic('check_circle', 'fill')} ${esc(x.judul || fl.name)} — ${x.langkah.length} langkah`);
        } catch (err) { hasil.push(`<span class="txt-red">${ic('error')} ${esc(fl.name)}: ${esc(err.message)}</span>`); }
      }
      prog.innerHTML = `<b>Selesai.</b> Draf tersimpan di Daftar SOP dengan status Draf.<div class="mt">${hasil.join('<br>')}</div><a class="btn btn-gold btn-sm mt" href="#/sop">${ic('list')} Buka Daftar SOP</a>`;
    };
  }
  $$('[name=kls_mode]').forEach(r => r.onchange = () => { $('#kls-list').hidden = r.value !== 'PILIH' || !r.checked; });
  const save = async (btn, ajukan) => {
    const f = formObj($('#sf'));
    const km = ($('[name=kls_mode]:checked') || {}).value || 'SEMUA';
    if (km === 'PILIH' && !(f.kls || []).length) return toast('Pilih minimal satu kelas, atau pilih "Semua kelas".', 'error');
    if (!(f.sasaran_roles || []).length && !(f.sasaran_pegawai || []).length) return toast('Pilih siapa yang melaksanakan SOP ini (langkah 7).', 'error');
    if (!f.judul) return toast('Judul SOP wajib diisi.', 'error');
    if (!steps.filter(s => s.uraian).length) return toast('Tambahkan minimal satu langkah.', 'error');
    const isiBaru = {}; ['tujuan', 'ruang_lingkup', 'definisi', 'pihak_terkait', 'indikator', 'dokumen_terkait', 'referensi'].forEach(k => isiBaru[k] = f[k] || '');
    isiBaru.langkah = steps.filter(s => s.uraian);
    const r = await run(btn, async () => {
      const s = await API.call('sopSave', { id, judul: f.judul, bidang: f.bidang, penanggung_jawab_id: f.penanggung_jawab_id, unit_id: f.unit_id, sasaran_roles: f.sasaran_roles || [], sasaran_pegawai: f.sasaran_pegawai || [], sasaran_rombel: km === 'PILIH' ? f.kls : km, isi: isiBaru, catatan_revisi: f.catatan_revisi, dibuat_ai: ai });
      if (ajukan) return API.call('sopSubmit', { id: s.id }).then(x => Object.assign(x, { id: s.id }));
      return s;
    });
    if (r) go('/sop/' + (r.id || id));
  };
  $('#save-d').onclick = e => save(e.currentTarget, false);
  $('#save-s').onclick = e => save(e.currentTarget, true);
};

/* ---------- Detail SOP: dokumen, versi, pengesahan ---------- */
Pages.sopDetail = async function (id, showDraft) {
  const r = await API.call('sopGet', { id });
  if (!$('#view')) return; // pengguna sudah pindah halaman (mis. ke cetak)
  const s = r.item, versi = r.versi;
  const aktif = versi.find(v => v.id === s.versi_aktif_id), draf = versi.find(v => v.id === s.versi_draf_id);
  const tampil = showDraft && draf ? draf : (aktif || draf || versi[0]);
  const acts = [];
  if (draf && ['Draf', 'Revisi'].includes(draf.status) && r.bisa_ubah) acts.push(`<a class="btn btn-outline" href="#/sop/${id}/ubah">${ic('edit')} Lanjutkan Draf</a>`, `<button class="btn btn-gold" id="b-ajukan">${ic('send')} ${hasRole('KS', 'KY') ? 'Ajukan ke Yayasan' : 'Ajukan ke Kepsek'}</button>`);
  const menunggu = draf && ['Diajukan', 'Diperiksa'].includes(draf.status);
  if (menunggu && ((draf.status === 'Diajukan' && r.bisa_teruskan) || r.bisa_sahkan)) acts.push(`<button class="btn btn-outline" id="b-kembali">${ic('undo')} Kembalikan</button>`);
  if (draf && draf.status === 'Diajukan' && r.bisa_teruskan && !r.bisa_sahkan) acts.push(`<button class="btn btn-gold" id="b-teruskan">${ic('forward')} Teruskan ke Yayasan</button>`);
  if (menunggu && r.bisa_sahkan) acts.push(`<button class="btn btn-gold" id="b-sahkan">${ic('verified')} Sahkan SOP</button>`);
  if (aktif && !draf && r.bisa_revisi && s.status === 'Disahkan') acts.push(`<button class="btn btn-outline" id="b-revisi">${ic('history_edu')} Buat Revisi</button>`);
  acts.push(`<a class="btn btn-navy" href="#/cetak/sop/${id}">${ic('print')} ${aktif ? 'Cetak Kop Resmi' : 'Pratinjau Kop'}</a>`);
  if (tampil && tampil.pdf_url) acts.push(`<a class="btn btn-ghost btn-icon" href="${esc(tampil.pdf_url)}" target="_blank" rel="noopener" title="Arsip PDF di Drive">${ic('cloud_download')}</a>`);
  const isi = (tampil && tampil.isi) || {};
  $('#view').innerHTML = pageHead('Mutu & SOP · ' + esc(s.bidang), esc(s.judul), `${badge(s.status)} ${esc(s.nomor || 'Belum bernomor')} · ${esc(s.unit_nama || '')}`, acts.join('')) +
  (draf && draf.catatan_pengesah && ['Revisi', 'Diperiksa'].includes(draf.status) ? `<div class="card card-pad mb" style="border-left:4px solid var(--gold)"><b>${ic('feedback', 'fill')} ${draf.status === 'Revisi' ? 'Catatan perbaikan' : 'Catatan Kepala Sekolah'}:</b> ${esc(draf.catatan_pengesah)}</div>` : '') +
  (draf && draf.status === 'Diajukan' ? `<div class="card card-pad mb small" style="border-left:4px solid var(--navy)">${ic('hourglass_top', 'fill')} Usulan dari <b>${esc(draf.diajukan_nama || '-')}</b> menunggu pemeriksaan Kepala Sekolah.</div>` : '') +
  (draf && draf.status === 'Diperiksa' ? `<div class="card card-pad mb small" style="border-left:4px solid var(--navy)">${ic('hourglass_top', 'fill')} Sudah diperiksa ${esc(draf.diperiksa_nama || 'Kepala Sekolah')}, menunggu pengesahan <b>Ketua Yayasan</b>.</div>` : '') +
  (aktif && draf ? `<div class="tabs"><button class="tab ${!showDraft ? 'active' : ''}" id="t-akt">Versi berlaku (v${aktif.no_versi})</button><button class="tab ${showDraft ? 'active' : ''}" id="t-drf">Draf revisi (v${draf.no_versi}) ${badge(draf.status)}</button></div>` : '') +
  `<div class="grid g-2-1"><div class="card card-pad doc">
    <div class="doc-kop"><b style="font:700 16px var(--f-display);color:var(--heading)">STANDAR OPERASIONAL PROSEDUR</b><div style="font:600 18px var(--f-display);margin-top:4px">${esc(s.judul)}</div></div>
    <dl class="kv mb"><dt>Nomor</dt><dd>${esc(s.nomor || '—')}</dd><dt>Versi</dt><dd>${tampil ? 'v' + tampil.no_versi + ' ' + badge(tampil.status) : '—'}</dd><dt>Penanggung jawab</dt><dd>${esc(s.pj_nama)}</dd><dt>Untuk murid</dt><dd>${esc(s.kelas_label || 'Semua kelas')}</dd><dt>Wajib bagi</dt><dd>${[s.pegawai_label].concat(String(s.sasaran_roles || '').split(',').filter(Boolean).map(x => ROLE_NAMA[x] || x)).filter(Boolean).join(', ') || '—'}${s.ranah_label ? ` <span class="badge b-blue">khusus bagian ${esc(s.ranah_label)}</span>` : ''}</dd>${tampil && tampil.tgl_berlaku ? `<dt>Berlaku mulai</dt><dd>${tgl(tampil.tgl_berlaku)}</dd>` : ''}</dl>
    ${[['Tujuan', 'tujuan'], ['Ruang Lingkup', 'ruang_lingkup'], ['Definisi', 'definisi'], ['Pihak Terkait', 'pihak_terkait']].filter(x => isi[x[1]]).map(x => `<h4>${x[0]}</h4><p>${esc(isi[x[1]])}</p>`).join('')}
    <h4>Langkah-langkah</h4><div class="tbl-wrap"><table class="tbl"><thead><tr><th>No</th><th>Uraian</th><th>Pelaksana</th><th>Frekuensi</th><th>Bukti</th></tr></thead><tbody>${(isi.langkah || []).map((l, i) => `<tr${l.anjuran ? ' style="opacity:.75"' : ''}><td>${i + 1}</td><td>${esc(l.uraian)}${l.anjuran ? ' <span class="badge b-gray">Anjuran</span>' : ''}</td><td>${esc(l.pelaksana)}</td><td>${FREK_NAMA[l.frekuensi] || '-'}</td><td>${l.wajib_bukti ? '<span class="badge b-gold">Wajib</span>' : '—'}</td></tr>`).join('')}</tbody></table></div>
    ${[['Indikator Keberhasilan', 'indikator'], ['Dokumen / Formulir Terkait', 'dokumen_terkait'], ['Referensi', 'referensi']].filter(x => isi[x[1]]).map(x => `<h4>${x[0]}</h4><p>${esc(isi[x[1]])}</p>`).join('')}
  </div>
  <div class="stack"><div class="card"><div class="card-head"><h3>${ic('history', 'fill')} Riwayat Versi</h3></div><div class="card-body"><ul class="timeline">${versi.map(v => `<li class="${v.id === s.versi_aktif_id ? 'on' : ''}"><b>Versi ${v.no_versi}</b> ${badge(v.status)}${v.dibuat_ai === 'Y' ? ' <span class="badge b-purple">AI</span>' : ''}
      <div class="small muted">${esc(v.catatan_revisi || '')}</div><div class="small muted">Dibuat ${tgl(v.created_at)}${v.disahkan_nama ? ' · Disahkan ' + esc(v.disahkan_nama) + ' ' + tgl(v.tgl_sah) : ''}${v.tgl_berlaku ? ' · Berlaku ' + tgl(v.tgl_berlaku) : ''}</div>${v.pdf_url ? `<a class="small" href="${esc(v.pdf_url)}" target="_blank" rel="noopener">${ic('picture_as_pdf')} PDF v${v.no_versi}</a>` : ''}</li>`).join('')}</ul></div></div>
    ${aktif ? `<div class="card card-pad"><b>${ic('task_alt', 'fill')} Checklist aktif</b><p class="small muted mt">${r.items.filter(x => x.wajib !== 'N').length} langkah wajib menjadi checklist${r.items.some(x => x.wajib === 'N') ? ` (${r.items.filter(x => x.wajib === 'N').length} anjuran tidak dicentang)` : ''} bagi pelaksana sejak ${tgl(aktif.tgl_berlaku)}.</p><div class="row"><a class="btn btn-sm btn-outline" href="#/tugas-sop">Lihat tugas saya</a>${hasRole('KS', 'KY', 'SDM', 'PY', ...R_KOR) ? `<a class="btn btn-sm btn-outline" href="#/sop-monitor">Monitoring</a>` : ''}</div></div>` : ''}
    ${s.status === 'Disahkan' && hasRole('KS', 'KY', 'SDM') ? `<button class="btn btn-outline btn-sm" id="b-sasaran">${ic('group')} Atur Pelaksana</button>` : ''}
    ${s.status === 'Disahkan' && hasRole('KS', 'KY', 'SDM') ? `<button class="btn btn-outline btn-sm" id="b-wajib">${ic('checklist')} Atur Langkah Wajib</button>` : ''}
    ${r.bisa_hapus ? `<button class="btn btn-danger btn-sm" id="b-hapus">${ic('delete_forever')} Hapus SOP</button>` : ''}
    ${s.status === 'Disahkan' && r.bisa_nonaktif ? `<button class="btn btn-danger btn-sm" id="b-nonaktif">${ic('block')} Nyatakan tidak berlaku</button>` : ''}
  </div></div>`;
  const on = (sel, fn) => { const b = $(sel); if (b) b.onclick = fn; };
  on('#t-akt', () => Pages.sopDetail(id, false)); on('#t-drf', () => Pages.sopDetail(id, true));
  on('#b-teruskan', async e => { const c = await confirmBox('Teruskan usulan SOP ini ke Ketua Yayasan untuk disahkan?', { input: 'Catatan untuk Yayasan (opsional)', ok: 'Teruskan' }); if (c === null) return; if (await run(null, () => API.call('sopForward', { id, catatan: c || '' }))) Pages.sopDetail(id, true); });
  on('#b-ajukan', async e => { if (await run(e.currentTarget, () => API.call('sopSubmit', { id }))) Pages.sopDetail(id, true); });
  on('#b-revisi', async e => { const c = await confirmBox('Buat draf revisi dari versi yang berlaku? Versi lama tetap berlaku sampai revisi disahkan.', { input: 'Alasan / catatan revisi' }); if (c === null) return; if (await run(e.currentTarget, () => API.call('sopRevise', { id, catatan_revisi: c }))) go('/sop/' + id + '/ubah'); });
  on('#b-kembali', async e => { const c = await confirmBox('Kembalikan SOP ini untuk diperbaiki.', { input: 'Catatan perbaikan (wajib)', ok: 'Kembalikan' }); if (c) { if (await run(null, () => API.call('sopReturn', { id, catatan: c }))) Pages.sopDetail(id, true); } else if (c === '') toast('Catatan wajib diisi.', 'error'); });
  on('#b-sasaran', async () => {
    const peg = (await API.call('pegawaiList', { unit_id: s.unit_id })).items.filter(p => p.aktif !== 'N');
    const sr = String(s.sasaran_roles || '').split(','), sp = String(s.sasaran_pegawai || '').split(','), sn = String(s.sasaran_ranah || '').split(',');
    const m = modal({ title: 'Atur Pelaksana SOP', wide: true, body: `<p class="small muted" style="margin-top:0"><b>${esc(s.judul)}</b>. Perubahan langsung berlaku, tanpa revisi dan pengesahan ulang, karena isi SOP tidak berubah.</p><form class="form" id="sas">
      ${field('Dilaksanakan oleh (peran)', `<div class="chips-select">${['GR', 'WK', 'STF', 'KS', 'KOR_KURNAS', 'KOR_QURAN', 'KOR_ADAB', 'KEU'].map(x => `<label><input type="checkbox" name="sasaran_roles" data-multi value="${x}" ${sr.includes(x) ? 'checked' : ''}>${ROLE_NAMA[x]}</label>`).join('')}</div>`)}
      ${field('Khusus bagian', `<div class="chips-select">${['Guru', 'TU', 'Keuangan', 'Kebersihan', 'Keamanan'].map(x => `<label><input type="checkbox" name="sasaran_ranah" data-multi value="${x}" ${sn.includes(x) ? 'checked' : ''}>${x}</label>`).join('')}</div>`, 'Kosongkan bila untuk semua bagian. Contoh: peran Staf + bagian TU = hanya staf TU.')}
      ${field('Atau pegawai tertentu', `<div class="chips-select" style="max-height:200px;overflow:auto">${peg.map(p => `<label><input type="checkbox" name="sasaran_pegawai" data-multi value="${p.id}" ${sp.includes(p.id) ? 'checked' : ''}>${esc(p.nama)} <span class="muted">· ${esc(p.ranah || '')}</span></label>`).join('')}</div>`)}</form>`,
      foot: `<button class="btn btn-ghost" data-close>Batal</button><button class="btn btn-gold" id="sas-ok">${ic('save')} Simpan</button>` });
    $('#sas-ok', m).onclick = async e => { const d = formObj($('#sas', m)); d.id = id; if (await run(e.target, () => API.call('sopSasaran', d))) { m.close(); await API.call('sopGet', { id }, { fresh: true }); Pages.sopDetail(id); } };
  });
  on('#b-wajib', () => {
    const FN = FREK_NAMA;
    const m = modal({ title: 'Atur Langkah Wajib', wide: true, body: `<p class="small muted" style="margin-top:0"><b>${esc(s.judul)}</b>. Centang langkah yang <b>wajib</b> dikerjakan dan dicentang pelaksana. Langkah yang tidak dicentang menjadi <b>Anjuran</b>: tetap tertulis di SOP, tetapi tidak muncul di checklist dan tidak mengurangi nilai kepatuhan. Berlaku langsung tanpa pengesahan ulang.</p>
      <div class="row mb"><button type="button" class="btn btn-sm btn-ghost" id="wj-all">Centang semua</button><button type="button" class="btn btn-sm btn-ghost" id="wj-har">Hanya harian</button><span class="small muted" id="wj-n"></span></div>
      <div id="wj" style="max-height:55vh;overflow:auto">${r.items.map(it => `<label class="task" style="cursor:pointer"><input type="checkbox" value="${it.id}" data-f="${it.frekuensi}" ${it.wajib !== 'N' ? 'checked' : ''} style="width:20px;height:20px;margin-top:2px"><div class="txt"><div>${it.urutan}. ${esc(it.uraian)}</div><div class="meta"><span class="badge b-gray">${FN[it.frekuensi] || ''}</span>${it.wajib_bukti === 'Y' ? '<span class="badge b-gold">Wajib bukti</span>' : ''}</div></div></label>`).join('')}</div>`,
      foot: `<button class="btn btn-ghost" data-close>Batal</button><button class="btn btn-gold" id="wj-ok">${ic('save')} Simpan</button>` });
    const cb = () => $$('#wj input', m);
    const hit = () => { const n = cb().filter(x => x.checked).length; $('#wj-n', m).textContent = n + ' wajib · ' + (cb().length - n) + ' anjuran'; };
    $('#wj', m).onchange = hit; hit();
    $('#wj-all', m).onclick = () => { cb().forEach(x => x.checked = true); hit(); };
    $('#wj-har', m).onclick = () => { cb().forEach(x => x.checked = x.dataset.f === 'harian'); hit(); };
    $('#wj-ok', m).onclick = async e => { const anjuran = cb().filter(x => !x.checked).map(x => x.value); if (await run(e.target, () => API.call('sopWajib', { id, anjuran }))) { m.close(); await API.call('sopGet', { id }, { fresh: true }); Pages.sopDetail(id); } };
  });
  on('#b-hapus', async () => {
    if (await confirmBox(`Hapus permanen SOP <b>${esc(s.judul)}</b> beserta semua versinya? Tindakan ini tidak bisa dibatalkan.`, { danger: true, ok: 'Hapus permanen' }) && await run(null, () => API.call('sopHapus', { id }))) go('/sop');
  });
  on('#b-nonaktif', async () => { if (await confirmBox('SOP tidak akan lagi muncul di checklist pegawai. Lanjutkan?', { danger: true, ok: 'Nyatakan tidak berlaku' })) { if (await run(null, () => API.call('sopDeactivate', { id }))) Pages.sopDetail(id); } });
  on('#b-sahkan', () => {
    const m = modal({ title: 'Sahkan SOP', body: `<p>SOP <b>${esc(s.judul)}</b> versi ${draf.no_versi} akan disahkan atas nama <b>Ketua Yayasan Nufais Ishlahul Fikri</b>, diberi nomor, dibuatkan PDF resmi bertanda tangan dan berstempel yayasan, lalu diberitahukan kepada pelaksana.</p>
      <div class="form mt">${field('Berlaku mulai', `<input type="date" id="tb" value="${todayISO()}">`)}${field('Catatan (opsional)', '<input type="text" id="cs">')}</div>`,
      foot: `<button class="btn btn-ghost" data-close>Batal</button><button class="btn btn-gold" id="ok-s">${ic('verified')} Sahkan</button>` });
    $('#ok-s', m).onclick = async e => { if (await run(e.target, () => API.call('sopApprove', { id, tgl_berlaku: $('#tb', m).value, catatan: $('#cs', m).value }))) { m.close(); Pages.sopDetail(id); } };
  });
};

/* Tampilan ringkas Tugas SOP Saya: yang belum dikerjakan di atas, yang sudah selesai dilipat,
   langkah "per kegiatan" dikumpulkan dalam satu kotak "Laporkan kegiatan" */
function sopTaskRow(it) {
  const done = it.status === 'Terlaksana', no = it.status === 'Tidak Terlaksana', pk = it.frekuensi === 'per_kegiatan';
  return `<div class="task ${done ? 'done' : no ? 'no' : ''}"><button class="tick" data-it="${it.id}" data-b="${it.wajib_bukti}" aria-label="Tandai terlaksana" title="${pk ? 'Laporkan kegiatan' : 'Tandai terlaksana'}">${ic(no ? 'close' : pk && it.laporan_hari_ini ? 'add' : 'check')}</button>
    <div class="txt"><div>${esc(it.uraian)}</div><div class="meta">${it.frekuensi !== 'harian' ? `<span class="badge b-gray">${FREK_NAMA[it.frekuensi]}${pk ? '' : ' · ' + it.periode}</span>` : ''}${it.wajib_bukti === 'Y' ? '<span class="badge b-gold">Wajib bukti</span>' : ''}${pk && it.laporan_hari_ini ? `<span class="badge b-green">${it.laporan_hari_ini}× dilaporkan</span>` : ''}${it.status && !done ? badge(it.status) : ''}${it.bukti_url ? `<a class="small" href="${esc(it.bukti_url)}" target="_blank" rel="noopener">${ic('attach_file')} bukti</a>` : ''}</div>${it.catatan ? `<div class="small muted">${esc(it.catatan)}</div>` : ''}</div>
    ${!done && !pk ? `<button class="btn btn-sm btn-ghost" data-no="${it.id}" title="Tidak terlaksana">${ic('more_horiz')}</button>` : ''}</div>`;
}
function sopTasksBody(r) {
  if (!r.items.length) return `<div class="card">${emptyState('task_alt', 'Tidak ada SOP untuk Anda', 'Checklist muncul otomatis setelah SOP yang menyasar peran Anda disahkan.')}</div>`;
  const buka = k => { try { return localStorage.getItem('nisms_tk_' + k) === '1'; } catch (e) { return false; } };
  const ORD = { harian: 0, mingguan: 1, bulanan: 2 };
  const sisa = [], selesai = [], kegiatan = [];
  r.items.forEach(s => {
    const rutin = s.items.filter(i => i.frekuensi !== 'per_kegiatan');
    const blm = rutin.filter(i => i.status !== 'Terlaksana').sort((a, b) => ORD[a.frekuensi] - ORD[b.frekuensi]);
    const sdh = rutin.filter(i => i.status === 'Terlaksana');
    const pk = s.items.filter(i => i.frekuensi === 'per_kegiatan');
    if (blm.length) sisa.push({ s, items: blm });
    if (sdh.length) selesai.push({ s, items: sdh });
    if (pk.length) kegiatan.push({ s, items: pk });
  });
  const head = (s, n) => `<div class="card-head"><h3>${ic('menu_book', 'fill')} ${esc(s.judul)}</h3><span class="row"><span class="badge b-gray">${n}</span>${s.pdf_url ? `<a class="btn btn-sm btn-ghost" href="${esc(s.pdf_url)}" target="_blank" rel="noopener" aria-label="Buka PDF SOP">${ic('picture_as_pdf')}</a>` : ''}</span></div>`;
  const body = items => `<div class="card-body" style="padding-top:2px;padding-bottom:2px">${items.map(sopTaskRow).join('')}</div>`;
  let h = '';
  if (sisa.length) h += `<div class="eyebrow mb">Belum dikerjakan</div>` + sisa.map(x => `<div class="card mb">${head(x.s, x.items.length + ' tersisa')}${body(x.items)}</div>`).join('');
  else if (r.wajib) h += `<div class="card card-pad mb" style="border-color:var(--green,#16a34a)">${ic('verified', 'fill')} <b>Semua tugas wajib untuk hari ini sudah selesai.</b> <span class="muted">Jazakallahu khairan.</span></div>`;
  if (kegiatan.length) {
    const n = kegiatan.reduce((a, x) => a + x.items.length, 0), lap = kegiatan.reduce((a, x) => a + x.items.reduce((b, i) => b + (i.laporan_hari_ini || 0), 0), 0);
    h += `<details class="card mb tk-lipat" data-k="kegiatan" ${buka('kegiatan') ? 'open' : ''}><summary class="card-head" style="cursor:pointer"><h3>${ic('event_note', 'fill')} Laporkan kegiatan</h3><span class="row"><span class="small muted">Dikerjakan hanya saat kegiatannya terjadi</span><span class="badge b-gray">${n} langkah${lap ? ' · ' + lap + '× dilaporkan hari ini' : ''}</span></span></summary>
      ${kegiatan.map(x => `<div class="card-body" style="padding-top:2px;padding-bottom:2px"><div class="small b" style="margin:8px 0 2px">${esc(x.s.judul)}</div>${x.items.map(sopTaskRow).join('')}</div>`).join('')}</details>`;
  }
  if (selesai.length) {
    const n = selesai.reduce((a, x) => a + x.items.length, 0);
    h += `<details class="card mb tk-lipat" data-k="selesai" ${buka('selesai') ? 'open' : ''}><summary class="card-head" style="cursor:pointer"><h3>${ic('task_alt', 'fill')} Sudah dikerjakan</h3><span class="badge b-green">${n} langkah</span></summary>
      ${selesai.map(x => `<div class="card-body" style="padding-top:2px;padding-bottom:2px"><div class="small b" style="margin:8px 0 2px">${esc(x.s.judul)}</div>${x.items.map(sopTaskRow).join('')}</div>`).join('')}</details>`;
  }
  return h;
}

/* ---------- Tugas SOP Saya (checklist + bukti) ---------- */
Pages.sopTasks = async function (tanggal) {
  tanggal = tanggal || todayISO();
  const r = await API.call('sopTasks', { tanggal });
  const persen = r.wajib ? Math.round(r.selesai / r.wajib * 100) : 0;
  const kemarin = (() => { const d = new Date(); d.setDate(d.getDate() - 1); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); })();
  $('#view').innerHTML = pageHead('Pelaksanaan SOP', 'Tugas SOP Saya', 'Centang langkah yang sudah dilaksanakan', `<input type="date" id="tg" value="${tanggal}" min="${kemarin}" max="${todayISO()}" style="width:auto" aria-label="Tanggal"><a class="btn btn-outline" href="#/cetak/rekap-tugas/${encodeURIComponent(S.user.id + '~' + tanggal.substring(0, 7))}">${ic('calendar_month')} Rekap Bulanan</a>`) +
    (tanggal < todayISO() ? `<div class="card card-pad mb small" style="border-color:var(--gold)">${ic('history')} Anda mengisi laporan <b>kemarin</b>. Laporan susulan diterima paling lambat H+1 dan ditandai <b>dilapor terlambat</b>.</div>` : '') +
    `<div class="card card-pad mb"><div class="row between"><div><b>${r.selesai} dari ${r.wajib} langkah wajib</b> <span class="muted">terlaksana untuk periode ${tgl(tanggal)}</span></div><b style="font:700 22px var(--f-display);color:var(--heading)">${persen}%</b></div><div class="mt">${progress(persen)}</div></div>` +
    sopTasksBody(r);
  $$('.tk-lipat').forEach(d => d.addEventListener('toggle', () => { try { localStorage.setItem('nisms_tk_' + d.dataset.k, d.open ? '1' : ''); } catch (e) { } }));
  $('#tg').onchange = e => Pages.sopTasks(e.target.value);
  const report = (itemId, wajib, status) => {
    const m = modal({ title: status === 'Tidak' ? 'Laporkan tidak terlaksana' : 'Laporkan pelaksanaan', body: `<div class="form">${status !== 'Tidak' ? field('Bukti pelaksanaan' + (wajib === 'Y' ? ' *' : ' (opsional)'), '<input type="file" id="bk" accept="image/*,application/pdf" capture="environment">', 'Foto atau PDF, maks 5 MB') : ''}${field(status === 'Tidak' ? 'Alasan *' : 'Catatan (opsional)', '<textarea id="ct"></textarea>')}</div>`,
      foot: `<button class="btn btn-ghost" data-close>Batal</button><button class="btn ${status === 'Tidak' ? 'btn-danger' : 'btn-gold'}" id="ok-r">Kirim</button>` });
    $('#ok-r', m).onclick = async e => {
      const f = $('#bk', m) && $('#bk', m).files[0];
      if (status !== 'Tidak' && wajib === 'Y' && !f) return toast('Langkah ini wajib melampirkan bukti.', 'error');
      if (status === 'Tidak' && !$('#ct', m).value.trim()) return toast('Alasan wajib diisi.', 'error');
      const bukti = f ? await fileToB64(f).catch(x => { toast(x.message, 'error'); return null; }) : null;
      if (f && !bukti) return;
      if (await run(e.target, () => API.call('sopReport', { item_id: itemId, tanggal, status, catatan: $('#ct', m).value, bukti }))) { m.close(); Pages.sopTasks(tanggal); }
    };
  };
  $$('.tick').forEach(b => b.onclick = async () => {
    if (b.dataset.b === 'Y' || b.closest('.task').classList.contains('done')) return report(b.dataset.it, b.dataset.b, 'Ya');
    if (await run(b, () => API.call('sopReport', { item_id: b.dataset.it, tanggal }))) Pages.sopTasks(tanggal);
  });
  $$('[data-no]').forEach(b => b.onclick = () => report(b.dataset.no, 'N', 'Tidak'));
};

/* ---------- Monitoring SOP ---------- */
Pages.sopMonitor = async function (q = {}) {
  const units = S.units;
  const uid = q.unit_id || (unitParam() !== 'ALL' ? unitParam() : (units[0] || {}).id);
  const r = await API.call('sopMonitor', { unit_id: uid, dari: q.dari, sampai: q.sampai });
  $('#view').innerHTML = pageHead('Mutu & SOP', 'Monitoring Pelaksanaan SOP', `Periode ${tgl(r.dari)} – ${tgl(r.sampai)}`,
    `${units.length > 1 ? `<select id="m-u" style="width:auto">${opt(units, uid)}</select>` : ''}<input type="date" id="m-d" value="${r.dari}" style="width:auto"><input type="date" id="m-s" value="${r.sampai}" style="width:auto"><button class="btn btn-navy" id="m-go">${ic('filter_alt')} Terapkan</button>`) +
  `<div class="grid g4">${statCard('donut_large', pct(r.persen), 'Tingkat pelaksanaan SOP', r.persen >= 80 ? 'green' : r.persen >= 60 ? 'gold' : 'red', progress(r.persen))}${statCard('check_circle', r.done, 'Langkah terlaksana', 'green')}${statCard('assignment', r.exp, 'Seharusnya dilaksanakan')}${statCard('warning', r.belum_hari_ini.length, 'Pegawai belum lengkap hari ini', 'red')}</div>
  <div class="grid g2 mt"><div class="card"><div class="card-head"><h3>${ic('trending_up', 'fill')} Tren 6 Bulan</h3></div><div class="card-body"><div class="chart-box"><canvas id="c-tren"></canvas></div></div></div>
    <div class="card"><div class="card-head"><h3>${ic('bar_chart', 'fill')} Per Bidang</h3></div><div class="card-body"><div class="chart-box"><canvas id="c-bid"></canvas></div></div></div></div>
  <div class="card mt"><div class="card-head"><h3>${ic('menu_book', 'fill')} Per SOP</h3></div><div id="t-sop"></div></div>
  <div class="grid g2 mt"><div class="card"><div class="card-head"><h3>${ic('person', 'fill')} Per Pegawai</h3></div><div id="t-peg"></div></div>
    <div class="card"><div class="card-head"><h3>${ic('schedule', 'fill')} Belum Lengkap Hari Ini</h3></div><div id="t-bel"></div></div></div>`;
  drawChart('c-tren', 'line', r.tren.map(x => x.bulan), [{ label: 'Pelaksanaan (%)', data: r.tren.map(x => x.persen) }], { max: 100 });
  drawChart('c-bid', 'bar', r.perBidang.map(x => x.bidang), [{ label: 'Pelaksanaan (%)', data: r.perBidang.map(x => x.persen) }], { max: 100 });
  const pc = x => `<div style="min-width:120px">${progress(x.persen)}<span class="small">${pct(x.persen)}</span></div>`;
  dataTable($('#t-sop'), { rows: r.perSop, exportName: 'monitoring-sop', columns: [{ key: 'judul', label: 'SOP', render: x => `<a href="#/sop/${x.sop_id}">${esc(x.judul)}</a><span class="sub">${esc(x.nomor)} · ${esc(x.bidang)} · ${x.target} pelaksana</span>` }, { key: 'done', label: 'Terlaksana' }, { key: 'exp', label: 'Seharusnya' }, { key: 'persen', label: '%', render: pc }] });
  dataTable($('#t-peg'), { rows: r.perPegawai, exportName: 'kepatuhan-pegawai', columns: [{ key: 'nama', label: 'Pegawai' }, { key: 'done', label: 'Terlaksana' }, { key: 'persen', label: '%', render: pc }] });
  dataTable($('#t-bel'), { rows: r.belum_hari_ini, exportName: 'belum-hari-ini', search: false, empty: 'Semua langkah harian sudah lengkap. Alhamdulillah.', columns: [{ key: 'nama', label: 'Pegawai' }, { key: 'sop', label: 'SOP' }, { key: 'kurang', label: 'Kurang', render: x => `${x.kurang}/${x.total}` }] });
  $('#m-go').onclick = () => Pages.sopMonitor({ unit_id: $('#m-u') ? $('#m-u').value : uid, dari: $('#m-d').value, sampai: $('#m-s').value });
};

/* ---------- Evaluasi & Tindak Lanjut ---------- */
Pages.sopEval = async function () {
  const canAdd = hasRole(SOP_EDITOR) || isYayasan();
  const [r, sops, peg] = await Promise.all([API.call('sopEvalList', { unit_id: unitParam() }), canAdd ? API.call('sopList', { unit_id: unitParam(), status: 'Disahkan' }) : { items: [] }, canAdd ? API.call('pegawaiList', { unit_id: unitParam() }) : { items: [] }]);
  $('#view').innerHTML = pageHead('Mutu & SOP', 'Evaluasi & Tindak Lanjut', 'Ketidaksesuaian pelaksanaan SOP dan perbaikannya', canAdd ? `<button class="btn btn-gold" id="ev-add">${ic('add')} Catat Temuan</button>` : '') + `<div class="card" id="ev"></div>`;
  dataTable($('#ev'), { rows: r.items, exportName: 'evaluasi-sop', filters: [{ key: 'status', label: 'Semua status', options: ['Terbuka', 'Dalam Proses', 'Selesai'].map(x => ({ v: x, l: x })) }], columns: [
    { key: 'temuan', label: 'Temuan', render: x => `<b>${esc(x.temuan)}</b><span class="sub">${esc(x.sop_nomor)} ${esc(x.sop_judul)}${x.periode ? ' · ' + esc(x.periode) : ''}</span>` },
    { key: 'tindak_lanjut', label: 'Tindak lanjut', render: x => `${esc(x.tindak_lanjut || '—')}${x.penyebab ? `<span class="sub">Penyebab: ${esc(x.penyebab)}</span>` : ''}` },
    { key: 'pj_nama', label: 'PJ' }, { key: 'tenggat', label: 'Tenggat', render: x => `<span class="${x.tenggat && x.tenggat < todayISO() && x.status !== 'Selesai' ? 'badge b-red' : ''}">${tgl(x.tenggat)}</span>` },
    { key: 'status', label: 'Status', render: x => badge(x.status) }, { key: 'e', label: '', noExport: true, render: x => `<button class="btn btn-sm btn-ghost" data-e="${x.id}">${ic('edit')}</button>` }] });
  const form = (x = {}) => {
    const own = x.id && x.pj_id === S.user.id && !hasRole('KS') && x.created_by !== S.user.id;
    const m = modal({ title: x.id ? 'Perbarui Evaluasi' : 'Catat Temuan Ketidaksesuaian', body: `<form class="form g2" id="ef">
      ${own ? `<div class="full"><b>${esc(x.temuan)}</b><div class="small muted">${esc(x.sop_judul)}</div></div>` : `
      ${field('SOP *', `<select name="sop_id">${opt(sops.items, x.sop_id, 'id', 'judul', '— pilih SOP —')}</select>`, '', 'full')}
      ${field('Temuan *', `<textarea name="temuan">${esc(x.temuan)}</textarea>`, '', 'full')}${field('Penyebab', `<textarea name="penyebab">${esc(x.penyebab)}</textarea>`, '', 'full')}
      ${field('Periode', `<input type="text" name="periode" value="${esc(x.periode || BULAN[new Date().getMonth()] + ' ' + new Date().getFullYear())}">`)}
      ${field('Penanggung jawab', `<select name="pj_id">${opt(peg.items, x.pj_id, 'id', 'nama', '— pilih —')}</select>`)}${field('Tenggat', `<input type="date" name="tenggat" value="${esc(x.tenggat)}">`)}`}
      ${field('Tindak lanjut', `<textarea name="tindak_lanjut">${esc(x.tindak_lanjut)}</textarea>`, '', 'full')}
      ${x.id ? field('Status', `<select name="status">${opt(['Terbuka', 'Dalam Proses', 'Selesai'], x.status)}</select>`) : ''}</form>`,
      foot: `<button class="btn btn-ghost" data-close>Batal</button><button class="btn btn-gold" id="ef-ok">Simpan</button>` });
    $('#ef-ok', m).onclick = async e => { const d = formObj($('#ef', m)); d.id = x.id; if (await run(e.target, () => API.call('sopEvalSave', d))) { m.close(); Pages.sopEval(); } };
  };
  const a = $('#ev-add'); if (a) a.onclick = () => form();
  $('#ev').addEventListener('click', e => { const b = e.target.closest('[data-e]'); if (b) form(r.items.find(x => x.id === b.dataset.e)); });
};
