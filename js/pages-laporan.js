/* ==========================================================
   LAPORAN TUGAS HARIAN — checklist SOP setiap pegawai (guru, TU, keuangan,
   kebersihan, keamanan), foto bukti, verifikasi Kepsek, rekap bulanan PDF
   ========================================================== */
const LT_VERIF = ['KY', 'SDM', 'KS', 'KOR_KURNAS', 'KOR_QURAN', 'KOR_ADAB'];
const ltThumb = (id, w = 400) => `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w${w}`;
const ltFrek = { harian: 'Harian', mingguan: 'Mingguan (pekan ini)', bulanan: 'Bulanan (bulan ini)', per_kegiatan: 'Per kegiatan (hari ini)' };

Pages.laporanTugas = async function (q = {}) {
  S.lt = Object.assign(S.lt || { tab: 'pegawai', ranah: '' }, q);
  const st = S.lt, unitId = unitParam() !== 'ALL' ? unitParam() : S.user.unit_id;
  const tanggal = st.tanggal || todayISO();
  const r = await API.call('laporanTugas', { unit_id: unitId, tanggal, ranah: st.ranah });
  S.ltData = r;
  const R = r.ringkas;
  $('#view').innerHTML = pageHead('Mutu & SOP', 'Laporan Tugas Harian', `Pelaksanaan checklist SOP setiap pegawai · ${tgl(r.tanggal)}`,
    `<input type="date" id="lt-tg" value="${esc(r.tanggal)}" max="${todayISO()}" style="width:auto" aria-label="Tanggal">`) +
    `<div class="seg mb" role="tablist" aria-label="Bagian" style="flex-wrap:wrap">${[''].concat(r.ranah_list).map(x => `<button class="seg-b ${x === st.ranah ? 'active' : ''}" data-rn="${esc(x)}">${x || 'Semua'}</button>`).join('')}</div>
    <div class="grid g4 mb">${statCard('groups', R.pegawai, 'Pegawai bertugas')}${statCard('task_alt', R.lengkap, 'Tugas harian lengkap', 'green')}${statCard('pending', R.belum, 'Belum mulai sama sekali', R.belum ? 'red' : '')}${statCard('verified', R.diverifikasi + '/' + R.pegawai, 'Sudah diperiksa', 'gold')}</div>
    <div class="tabs"><button class="tab ${st.tab === 'pegawai' ? 'active' : ''}" data-t="pegawai">${ic('person')} Per Pegawai</button><button class="tab ${st.tab === 'foto' ? 'active' : ''}" data-t="foto">${ic('photo_library')} Galeri Foto (${R.foto})</button></div>
    <div id="lt"></div>`;
  $('#lt-tg').onchange = e => Pages.laporanTugas({ tanggal: e.target.value });
  $$('[data-rn]').forEach(b => b.onclick = () => Pages.laporanTugas({ ranah: b.dataset.rn }));
  $$('.tab').forEach(b => b.onclick = () => Pages.laporanTugas({ tab: b.dataset.t }));
  const box = $('#lt');
  if (st.tab === 'foto') {
    box.innerHTML = r.foto.length ? `<div class="lt-galeri">${r.foto.map((f, i) => `<button class="lt-foto" data-f="${i}"><img src="${ltThumb(f.id)}" alt="" loading="lazy"><span><b>${esc(f.pegawai)}</b>${esc(f.uraian)}${f.jam ? ' · ' + esc(f.jam) : ''}</span></button>`).join('')}</div>`
      : `<div class="card card-pad">${emptyState('hide_image', 'Belum ada foto bukti pada tanggal ini')}</div>`;
    $$('[data-f]').forEach(b => b.onclick = () => ltLightbox(r.foto[Number(b.dataset.f)]));
    return;
  }
  if (!r.items.length) { box.innerHTML = `<div class="card card-pad">${emptyState('assignment_late', 'Belum ada pegawai dengan checklist SOP', 'Laporan muncul setelah SOP tugas rutin disahkan dan berlaku untuk pegawai.')}</div>`; return; }
  const urut = r.items.slice().sort((a, b) => (a.harian.total ? a.harian.done / a.harian.total : 1) - (b.harian.total ? b.harian.done / b.harian.total : 1));
  box.innerHTML = `<div class="lt-list">${urut.map(p => {
    const pc = p.harian.total ? Math.round(p.harian.done / p.harian.total * 100) : null;
    const vb = p.verif ? (p.verif.hasil === 'Sesuai' ? '<span class="badge b-green">Diperiksa: sesuai</span>' : '<span class="badge b-red">Diperiksa: tidak sesuai</span>') : '<span class="badge b-gray">Belum diperiksa</span>';
    const foto = p.items.filter(i => i.bukti_id && i.tanggal_lapor === r.tanggal).length;
    return `<button class="card lt-peg" data-p="${p.id}"><span class="lt-av ${pc === 100 ? 'ok' : pc ? 'mid' : 'no'}">${esc(p.nama.split(' ').filter(w => !/^(ust|usth|ustadz|ustadzah|bapak|ibu|pak|bu)\.?$/i.test(w)).slice(0, 2).map(w => w[0]).join('').toUpperCase())}</span>
      <span class="lt-info"><b>${esc(p.nama)}</b><span class="small muted">${esc(p.ranah)}${p.jabatan ? ' · ' + esc(p.jabatan) : ''}</span>
      <span class="row" style="gap:8px;margin-top:6px">${progress(pc || 0, pc === 100 ? '' : 'navy')}<b class="small nowrap">${p.harian.done}/${p.harian.total}</b></span>
      <span class="row wrap" style="gap:6px;margin-top:6px">${vb}${foto ? `<span class="badge b-blue">${ic('photo_camera')} ${foto}</span>` : ''}${p.items.some(i => i.terlambat && i.tanggal_lapor === r.tanggal) ? '<span class="badge b-gold">ada lapor terlambat</span>' : ''}</span></span>${ic('chevron_right')}</button>`;
  }).join('')}</div>`;
  $$('[data-p]').forEach(b => b.onclick = () => ltDetail(r.items.find(x => x.id === b.dataset.p), r.tanggal));
};

function ltLightbox(f) {
  modal({ title: esc(f.pegawai), wide: true, body: `<img src="${ltThumb(f.id, 1600)}" alt="" style="width:100%;border-radius:12px;background:var(--surface-high)"><p class="small muted mt">${esc(f.uraian)}${f.jam ? ' · pukul ' + esc(f.jam) : ''}</p>`,
    foot: `<a class="btn btn-ghost" href="${esc(f.url)}" target="_blank" rel="noopener">${ic('open_in_new')} Buka asli</a><button class="btn btn-gold" data-close>Tutup</button>` });
}

function ltDetail(p, tanggal) {
  const grup = ['harian', 'mingguan', 'bulanan', 'per_kegiatan'].map(f => ({ f, items: p.items.filter(i => i.frekuensi === f) })).filter(g => g.items.length);
  const bisaVerif = hasRole(...LT_VERIF);
  const sops = [...new Map(p.items.map(i => [i.sop_id, i.sop])).entries()];
  const bln = tanggal.substring(0, 7);
  const m = modal({ title: esc(p.nama), wide: true, body: `
    <p class="small muted" style="margin-top:0">${esc(p.ranah)}${p.jabatan ? ' · ' + esc(p.jabatan) : ''} · ${tgl(tanggal)} · tugas harian <b>${p.harian.done}/${p.harian.total}</b></p>
    ${grup.map(g => `<h4 class="lt-h">${ltFrek[g.f]}</h4><ul class="lt-items">${g.items.map(i => {
      const ok = i.status === 'Terlaksana', no = i.status === 'Tidak Terlaksana';
      return `<li class="${ok ? 'ok' : no ? 'no' : ''}">${ic(ok ? 'check_circle' : no ? 'cancel' : 'radio_button_unchecked', ok || no ? 'fill' : '')}<span style="flex:1;min-width:0"><span>${esc(i.uraian)}</span>
        <span class="small muted" style="display:block">${ok ? 'Dikerjakan' + (i.jam ? ' pukul ' + esc(i.jam) : '') + (i.tanggal_lapor && i.tanggal_lapor !== tanggal ? ' (' + tgl(i.tanggal_lapor) + ')' : '') : no ? 'Tidak terlaksana' : 'Belum dikerjakan'}${i.terlambat ? ' · <b style="color:#B45309">dilapor terlambat</b>' : ''}${i.catatan ? ' · ' + esc(i.catatan) : ''}</span></span>
        ${i.bukti_id ? `<button class="lt-th" data-img="${esc(i.bukti_id)}" data-u="${esc(i.bukti_url)}" data-c="${esc(i.uraian)}" data-j="${esc(i.jam)}"><img src="${ltThumb(i.bukti_id, 200)}" alt="Foto bukti" loading="lazy"></button>` : i.wajib_bukti && !ok ? '<span class="badge b-gold">wajib foto</span>' : ''}</li>`;
    }).join('')}</ul>`).join('')}
    ${p.verif ? `<div class="card card-pad mt" style="background:var(--surface-high)"><b>${ic('verified')} Hasil pemeriksaan:</b> ${p.verif.hasil === 'Sesuai' ? '<span class="badge b-green">Sesuai</span>' : '<span class="badge b-red">Tidak sesuai</span>'}<div class="small muted">${esc(p.verif.catatan || '')}${p.verif.oleh_nama ? ' · oleh ' + esc(p.verif.oleh_nama) : ''}</div></div>` : ''}
    ${bisaVerif ? `<div class="mt"><h4 class="lt-h">${ic('fact_check')} Verifikasi pemeriksa</h4><div class="form">
      <div class="seg"><button type="button" class="seg-b ${!p.verif || p.verif.hasil === 'Sesuai' ? 'active' : ''}" data-h="Sesuai">${ic('thumb_up')} Sesuai</button><button type="button" class="seg-b ${p.verif && p.verif.hasil !== 'Sesuai' ? 'active' : ''}" data-h="Tidak sesuai">${ic('thumb_down')} Tidak sesuai</button></div>
      <div id="lv-sop" ${p.verif && p.verif.hasil !== 'Sesuai' ? '' : 'hidden'}>${field('SOP terkait', `<select id="lv-s">${sops.map(([id, j]) => `<option value="${esc(id)}">${esc(j)}</option>`).join('')}</select>`)}</div>
      ${field('Catatan', `<textarea id="lv-c" style="min-height:60px" placeholder="mis. Toilet lantai 2 masih bau; gerbang belakang tidak dikunci">${esc(p.verif ? p.verif.catatan : '')}</textarea>`, 'Bila tidak sesuai, catatan ini otomatis menjadi temuan di Evaluasi & Tindak Lanjut dan dikirim ke pegawai.')}</div></div>` : ''}`,
    foot: `<a class="btn btn-ghost" href="#/cetak/rekap-tugas/${encodeURIComponent(p.id + '~' + bln)}">${ic('calendar_month')} Rekap Bulanan PDF</a>${bisaVerif ? `<button class="btn btn-gold" id="lv-ok">${ic('save')} Simpan Verifikasi</button>` : '<button class="btn btn-gold" data-close>Tutup</button>'}` });
  let hasil = p.verif ? p.verif.hasil : 'Sesuai';
  $$('[data-h]', m).forEach(b => b.onclick = () => { hasil = b.dataset.h; $$('[data-h]', m).forEach(x => x.classList.toggle('active', x === b)); $('#lv-sop', m).hidden = hasil === 'Sesuai'; });
  $$('[data-img]', m).forEach(b => b.onclick = () => ltLightbox({ id: b.dataset.img, url: b.dataset.u, uraian: b.dataset.c, jam: b.dataset.j, pegawai: p.nama }));
  const ok = $('#lv-ok', m);
  if (ok) ok.onclick = async e => {
    const catatan = $('#lv-c', m).value.trim();
    if (hasil === 'Tidak sesuai' && !catatan) return toast('Tuliskan apa yang tidak sesuai.', 'error');
    if (await run(e.target, () => API.call('laporanVerif', { pegawai_id: p.id, tanggal, hasil, catatan, sop_id: hasil === 'Tidak sesuai' ? $('#lv-s', m).value : '' }))) { m.close(); Pages.laporanTugas({}); }
  };
}

/* Cetak: rekap bulanan satu pegawai */
RENDER['rekap-tugas'] = async function (id) {
  const [pid, bulan] = decodeURIComponent(id).split('~');
  const r = await API.call('laporanBulanan', { pegawai_id: pid, bulan }, { fresh: true });
  const [y, mo] = r.bulan.split('-').map(Number);
  const namaBulan = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'][mo - 1];
  const sym = { v: '✓', t: 'T', x: '✗', '-': '–', '': '' };
  const frekLbl = { harian: 'H', mingguan: 'M', bulanan: 'B', per_kegiatan: 'K' };
  let sop = '';
  const rows = r.baris.map((b, i) => {
    const head = b.sop !== sop ? `<tr><td colspan="${r.hari.length + 3}" class="b" style="background:#eef3f9">${esc(b.sop)}</td></tr>` : ''; sop = b.sop;
    return head + `<tr><td class="c">${i + 1}</td><td>${esc(b.uraian)}</td><td class="c">${frekLbl[b.frekuensi] || ''}</td>${b.sel.map(c => `<td class="c ${c === 'x' ? 'rk-x' : c === 't' ? 'rk-t' : ''}">${/^\d+$/.test(c) ? c : sym[c]}</td>`).join('')}</tr>`;
  }).join('');
  const h = `<div class="c b" style="font-size:12pt">REKAP PELAKSANAAN TUGAS BULANAN</div><div class="c b">${esc(r.unit.nama.toUpperCase())}</div><div class="c" style="margin-bottom:8pt">${namaBulan} ${y}</div>
    <table style="width:100%;table-layout:fixed;border-collapse:collapse;margin-bottom:6pt;font-size:10pt"><colgroup><col style="width:17%"><col style="width:35%"><col style="width:20%"><col></colgroup><tbody>
      <tr><td>Nama</td><td>: <b>${esc(r.pegawai.nama)}</b></td><td>Kepatuhan checklist</td><td>: <b>${r.persen === null || r.persen === undefined ? '—' : r.persen + '%'}</b> (${r.terlaksana} dari ${r.seharusnya})</td></tr>
      <tr><td>Bagian / jabatan</td><td>: ${esc(r.pegawai.ranah)}${r.pegawai.jabatan ? ' · ' + esc(r.pegawai.jabatan) : ''}</td><td>Hasil pemeriksaan</td><td>: ${r.verif_ringkas.sesuai} sesuai · ${r.verif_ringkas.tidak} tidak sesuai</td></tr></tbody></table>
    <table class="bord rekap"><thead><tr><th style="width:3%">No</th><th style="width:30%">Langkah tugas</th><th style="width:3%">F</th>${r.hari.map(t => `<th>${Number(t.substring(8))}</th>`).join('')}</tr></thead><tbody>${rows || `<tr><td colspan="${r.hari.length + 3}" class="c"><i>Belum ada checklist SOP</i></td></tr>`}
      <tr><td></td><td class="b">Pemeriksaan Kepala Sekolah</td><td></td>${r.verif.map(v => `<td class="c ${v === 'T' ? 'rk-x' : ''}">${v === 'S' ? '✓' : v === 'T' ? '✗' : ''}</td>`).join('')}</tr></tbody></table>
    <p style="font-size:8.5pt;margin-top:4pt">Keterangan: ✓ dikerjakan · T dikerjakan, dilapor terlambat (H+1) · ✗ tidak/belum dikerjakan · – hari libur · angka = jumlah laporan per kegiatan. F: H harian, M mingguan, B bulanan, K per kegiatan (tanda pada tanggal pelaporan).</p>
    <div class="ttd-dua">${ttdBlock({ atas: ['Pegawai,'], jabatan: esc(r.pegawai.ranah), nama: r.pegawai.nama, kiri: true })}${ttdBlock({ atas: [(r.kota ? esc(r.kota) + ', ' : '') + '……………'], jabatan: 'Kepala ' + r.unit.nama + ',', nama: r.ks_nama })}</div>`;
  return { judul: 'Rekap Tugas ' + r.pegawai.nama + ' ' + namaBulan + ' ' + y, html: h, draf: '' };
};
