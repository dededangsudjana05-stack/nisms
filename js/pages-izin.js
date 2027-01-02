/* =====================================================================
   IZIN, SAKIT, DINAS LUAR, CUTI
   Pegawai mengajukan dari HP → Kepala Sekolah/Yayasan memutuskan →
   rekap absensi & rapor otomatis mencatat jenisnya (bukan alpa)
   ===================================================================== */
const IZIN_IKON = { 'Izin': 'event_busy', 'Sakit': 'medication', 'Dinas Luar': 'directions_car', 'Cuti': 'beach_access' };
const IZIN_KET = {
  'Izin': 'Keperluan pribadi/keluarga. Tercatat Izin (bukan alpa), tetap mengurangi persen kehadiran.',
  'Sakit': 'Tidak mengurangi persen kehadiran. Lebih dari 2 hari wajib foto surat dokter.',
  'Dinas Luar': 'Tugas sekolah/yayasan di luar kantor. Dihitung hadir.',
  'Cuti': 'Cuti yang sudah disepakati. Tidak mengurangi persen kehadiran.'
};

Pages.izin = async function (tab) {
  const r = await API.call('izinList', { unit_id: unitParam() }, { fresh: true });
  tab = tab || (r.pemutus && r.menunggu ? 'masuk' : 'saya');
  const tabs = [['saya', 'Pengajuan Saya']].concat(r.pemutus ? [['masuk', 'Persetujuan' + (r.menunggu ? ` <span class="badge b-gold">${r.menunggu}</span>` : '')]] : []);
  $('#view').innerHTML = pageHead('Kepegawaian', 'Izin & Cuti', 'Ajukan izin, sakit, dinas luar, atau cuti. Setelah disetujui, rekap absensi otomatis mencatatnya.',
    `<button class="btn btn-gold" id="iz-add">${ic('add')} Ajukan</button>`) +
    (tabs.length > 1 ? `<div class="tabs">${tabs.map(t => `<button class="tab ${t[0] === tab ? 'active' : ''}" data-t="${t[0]}">${t[1]}</button>`).join('')}</div>` : '') + `<div id="iz"></div>`;
  $$('.tabs .tab').forEach(b => b.onclick = () => Pages.izin(b.dataset.t));
  $('#iz-add').onclick = () => izinForm(r.jenis);
  const box = $('#iz');
  const rentang = x => tgl(x.tgl_mulai) + (x.tgl_selesai && x.tgl_selesai !== x.tgl_mulai ? ' – ' + tgl(x.tgl_selesai) : '') + ` <span class="muted">(${x.hari} hari)</span>`;
  const kartu = (x, pemutus) => `<div class="task" style="align-items:flex-start">
      <div class="tick" style="pointer-events:none">${ic(IZIN_IKON[x.jenis] || 'event_busy')}</div>
      <div class="txt"><div><b>${pemutus ? esc(x.nama) + ' · ' : ''}${esc(x.jenis)}</b> ${badge(x.status === 'Menunggu' ? 'Diajukan' : x.status)}</div>
        <div class="small">${rentang(x)}</div>
        <div class="small muted">${esc(x.alasan)}</div>
        <div class="meta">${x.bukti_url ? `<a class="small" href="${esc(x.bukti_url)}" target="_blank" rel="noopener">${ic('attach_file')} bukti</a>` : ''}${x.pemutus_nama ? `<span class="small muted">oleh ${esc(x.pemutus_nama)}${x.catatan ? ': ' + esc(x.catatan) : ''}</span>` : ''}${pemutus && x.jabatan ? `<span class="small muted">${esc(x.jabatan)}</span>` : ''}</div></div>
      <div class="row" style="gap:6px;flex-wrap:wrap;justify-content:flex-end">${pemutus && x.status === 'Menunggu' ? `<button class="btn btn-sm btn-gold" data-ok="${x.id}">${ic('check')} Setujui</button><button class="btn btn-sm btn-outline" data-no="${x.id}">Tolak</button>` : ''}${!pemutus && x.status === 'Menunggu' ? `<button class="btn btn-sm btn-ghost" data-batal="${x.id}">Batalkan</button>` : ''}</div></div>`;
  if (tab === 'masuk') {
    const tunggu = r.masuk.filter(x => x.status === 'Menunggu'), lain = r.masuk.filter(x => x.status !== 'Menunggu');
    box.innerHTML = `<div class="card mb"><div class="card-head"><h3>${ic('pending_actions', 'fill')} Menunggu persetujuan</h3><span class="badge b-gray">${tunggu.length}</span></div><div class="card-body" style="padding-top:2px;padding-bottom:2px">${tunggu.length ? tunggu.map(x => kartu(x, true)).join('') : `<div class="small muted" style="padding:14px 0">Tidak ada pengajuan yang menunggu.</div>`}</div></div>
      <div class="card"><div class="card-head"><h3>${ic('history', 'fill')} Riwayat</h3></div><div class="card-body" style="padding-top:2px;padding-bottom:2px">${lain.length ? lain.map(x => kartu(x, true)).join('') : `<div class="small muted" style="padding:14px 0">Belum ada riwayat.</div>`}</div></div>`;
  } else {
    box.innerHTML = `<div class="card card-pad mb small">${ic('info')} <b>Aturan perhitungan:</b> Dinas Luar dihitung hadir · Sakit dan Cuti tidak mengurangi persen kehadiran · Izin tercatat Izin (bukan alpa) tetapi tetap mengurangi persen kehadiran. Pengajuan paling lambat 7 hari setelah tanggal tidak masuk.</div>
      <div class="card"><div class="card-body" style="padding-top:2px;padding-bottom:2px">${r.saya.length ? r.saya.map(x => kartu(x, false)).join('') : emptyState('event_available', 'Belum ada pengajuan', 'Bila berhalangan masuk, tekan tombol Ajukan.')}</div></div>`;
  }
  box.addEventListener('click', async e => {
    const ok = e.target.closest('[data-ok]'), no = e.target.closest('[data-no]'), bt = e.target.closest('[data-batal]');
    if (ok) { if (await run(ok, () => API.call('izinPutus', { id: ok.dataset.ok, keputusan: 'Disetujui' }))) Pages.izin('masuk'); }
    if (no) {
      const m = modal({ title: 'Tolak pengajuan', body: field('Alasan penolakan', '<textarea id="iz-c" rows="3" placeholder="Misal: mohon lampirkan surat dokter"></textarea>', 'Alasan dikirim ke pegawai.'),
        foot: `<button class="btn btn-ghost" data-close>Batal</button><button class="btn btn-gold" id="iz-t">Tolak</button>` });
      $('#iz-t', m).onclick = async ev => { if (await run(ev.target, () => API.call('izinPutus', { id: no.dataset.no, keputusan: 'Ditolak', catatan: $('#iz-c', m).value }))) { m.close(); Pages.izin('masuk'); } };
    }
    if (bt) { if (await run(bt, () => API.call('izinBatal', { id: bt.dataset.batal }))) Pages.izin('saya'); }
  });
};

function izinForm(jenis) {
  const t = todayISO();
  const m = modal({ title: 'Ajukan Izin / Sakit / Dinas / Cuti', body: `<form id="izf">
    <div class="field"><label>Jenis</label><div class="seg" id="iz-j">${jenis.map((j, i) => `<button type="button" class="seg-b ${i === 0 ? 'active' : ''}" data-j="${j}">${ic(IZIN_IKON[j])} ${j}</button>`).join('')}</div><div class="hint" id="iz-h">${IZIN_KET[jenis[0]]}</div></div>
    <div class="grid g2">${field('Tanggal mulai', `<input type="date" name="tgl_mulai" value="${t}" required>`)}${field('Tanggal selesai', `<input type="date" name="tgl_selesai" value="${t}" required>`)}</div>
    ${field('Alasan / keterangan', '<textarea name="alasan" rows="3" required placeholder="Contoh: demam, anak sakit, rapat di dinas pendidikan"></textarea>')}
    ${field('Bukti (opsional)', '<input type="file" id="iz-b" accept="image/*,application/pdf">', 'Foto surat dokter / surat tugas / undangan. Wajib untuk sakit lebih dari 2 hari.')}
  </form>`, foot: `<button class="btn btn-ghost" data-close>Batal</button><button class="btn btn-gold" id="iz-ok">${ic('send')} Kirim</button>` });
  let j = jenis[0];
  $('#iz-j', m).onclick = e => { const b = e.target.closest('[data-j]'); if (!b) return; j = b.dataset.j; $$('#iz-j .seg-b', m).forEach(x => x.classList.toggle('active', x === b)); $('#iz-h', m).textContent = IZIN_KET[j]; };
  const a = $('[name=tgl_mulai]', m), b = $('[name=tgl_selesai]', m);
  a.onchange = () => { if (!b.value || b.value < a.value) b.value = a.value; };
  $('#iz-ok', m).onclick = async e => {
    const d = formObj($('#izf', m)); d.jenis = j;
    const f = $('#iz-b', m).files[0];
    if (await run(e.target, async () => { if (f) d.bukti = await fileToB64(f); return API.call('izinAjukan', d); })) { m.close(); Pages.izin('saya'); }
  };
}
