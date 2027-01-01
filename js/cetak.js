/* ==========================================================
   CETAK DOKUMEN RESMI DENGAN KOP YAYASAN
   SK · SOP · Rapor Kinerja · Laporan Supervisi
   Kop A4 (assets/kop-a4.jpg) tampil di setiap halaman saat dicetak.
   ========================================================== */
const ORDINAL = ['KESATU', 'KEDUA', 'KETIGA', 'KEEMPAT', 'KELIMA', 'KEENAM', 'KETUJUH', 'KEDELAPAN', 'KESEMBILAN', 'KESEPULUH'];
const BLN = BULAN;
function tglID(s) { if (!s) return '-'; const p = String(s).substring(0, 10).split('-'); return Number(p[2]) + ' ' + BLN[Number(p[1]) - 1] + ' ' + p[0]; }
function lines(t) { return String(t || '').split('\n').map(x => x.trim()).filter(Boolean); }
function fill(t, f) { return String(t || '').replace(/\{\{(\w+)\}\}/g, (m, k) => f[k] !== undefined && f[k] !== null ? f[k] : m); }

/** Blok tanda tangan: jabatan, stempel + ttd, nama */
function ttdBlock({ atas = [], jabatan, nama, ttd, cap, kiri = false }) {
  return `<div class="ttd-blk ${kiri ? 'kiri' : ''}">${atas.map(x => `<div>${x}</div>`).join('')}<div class="b">${esc(jabatan)}</div>
    <div class="ttd-img">${cap ? `<img class="cap" src="${cap}" alt="">` : ''}${ttd ? `<img class="sig" src="${ttd}" alt="">` : ''}</div>
    <div class="b u">${esc(nama || '……………………………')}</div></div>`;
}

Pages.cetak = async function (jenis, id) {
  S.shell = false;
  $('#app').innerHTML = `<div class="cetak-bar no-print"><div class="row"><button class="btn btn-on-navy btn-sm" onclick="history.back()">${ic('arrow_back')} Kembali</button><b id="ct-judul" class="hide-m">Dokumen</b></div>
    <div class="row"><span class="small hide-m" style="opacity:.85" id="ct-info">Chrome · kertas A4 · Margin: None</span><button class="btn btn-gold btn-sm" id="ct-print">${ic('print')} Cetak / Simpan PDF</button></div></div>
    <div class="cetak-wrap" id="ct-wrap"><div class="lembar"><img class="kop" src="assets/kop-a4.jpg" alt=""><div class="dok">${skeleton(4)}</div></div></div>`;
  $('#ct-print').onclick = () => window.print();
  let r;
  try { r = await RENDER[jenis](id); }
  catch (e) { $('#ct-wrap .dok').innerHTML = emptyState('error', 'Dokumen gagal dimuat', esc(e.message)); return; }
  document.title = r.judul + ' — NISMS';
  $('#ct-judul').textContent = r.judul;
  await paginate($('#ct-wrap'), r.html, r.draf, r.paginate || {});
  const n = $$('#ct-wrap .lembar').length;
  $('#ct-info').textContent = n + ' halaman · Chrome · kertas A4 · Margin: None';
};

/** Memecah isi dokumen menjadi lembar A4 berkop. Tabel dipecah per baris, daftar bernomor per butir. */
async function paginate(wrap, html, draf, opt = {}) {
  try { await document.fonts.ready; } catch (e) { }
  const src = document.createElement('div'); src.innerHTML = html;
  wrap.innerHTML = '';
  if (opt.toc) { // baris daftar isi disiapkan dulu agar ruangnya ikut dihitung
    const ph = src.querySelector('[data-toc-list]');
    if (ph) ph.outerHTML = $$('[data-toc]', src).map((el, i) => `<div class="toc-row l${el.dataset.toc}" data-toc-i="${i}"><span>${esc(el.dataset.tocT)}</span><i></i><b>000</b></div>`).join('');
  }
  let box;
  const newPage = (polos) => {
    const pg = document.createElement('div'); pg.className = 'lembar' + (polos ? ' polos' : '');
    pg.innerHTML = `${polos ? '' : '<img class="kop" src="assets/kop-a4.jpg" alt="">'}${draf ? `<div class="draf-mark">${esc(draf)}</div>` : ''}<div class="dok"></div>${opt.nomor && !polos ? '<div class="no-hal"></div>' : ''}`;
    wrap.appendChild(pg); box = pg.querySelector('.dok');
  };
  const over = () => box.scrollHeight > box.clientHeight + 1;
  const fresh = () => box.children.length === 0;
  // Pindah halaman sambil membawa judul/sub-judul yang tertinggal di bawah halaman lama
  // (dan, bila diminta, satu paragraf terakhir agar tanda tangan tidak sendirian)
  const isHead = el => el && el.classList && (el.classList.contains('sub-h') || el.classList.contains('sub-h2') || el.classList.contains('sub-in'));
  const pageBreak = (ikut) => {
    const bawa = [];
    while (box.children.length > bawa.length + 1 && isHead(box.lastElementChild)) bawa.unshift(box.removeChild(box.lastElementChild));
    if (ikut && !bawa.length && box.children.length > 1) { const l = box.lastElementChild; if (l.tagName === 'P') bawa.unshift(box.removeChild(l)); }
    newPage(); bawa.forEach(x => box.appendChild(x));
  };

  // Pecah satu baris tabel yang berisi daftar (ol/ul): butir yang muat tetap di halaman ini
  function splitRow(r, tb) {
    const list = r.querySelector('ol,ul');
    if (!list || list.children.length < 2) return null;
    const items = [...list.children];
    const a = r.cloneNode(true), al = a.querySelector('ol,ul'); al.innerHTML = ''; tb.appendChild(a);
    let k = 0;
    for (; k < items.length; k++) { al.appendChild(items[k].cloneNode(true)); if (over()) { al.removeChild(al.lastChild); break; } }
    if (k === 0 || k === items.length) { a.remove(); return null; }
    const b = r.cloneNode(true), bl = b.querySelector('ol,ul');
    [...bl.children].slice(0, k).forEach(x => x.remove());
    bl.setAttribute('start', Number(list.getAttribute('start') || 1) + k);
    [...b.cells].forEach(td => { if (!td.contains(bl)) td.innerHTML = ''; });
    return b;
  }

  function placeTable(t) {
    const shell = () => { const c = t.cloneNode(false); if (t.tHead) c.appendChild(t.tHead.cloneNode(true)); const tb = document.createElement('tbody'); c.appendChild(tb); box.appendChild(c); return [c, tb]; };
    const rows = [...t.querySelectorAll(':scope > tbody > tr, :scope > tr')];
    let [c, tb] = shell();
    while (rows.length) {
      const r = rows.shift();
      tb.appendChild(r);
      if (!over()) continue;
      tb.removeChild(r);
      const rest = splitRow(r, tb);
      if (rest) rows.unshift(rest);
      else if (!tb.rows.length && box.children.length === 1) { tb.appendChild(r); continue; } // tidak bisa dipecah: biarkan
      else rows.unshift(r);
      const kosongHal = !tb.rows.length; if (kosongHal) c.remove();
      if (kosongHal) pageBreak(); else newPage();
      [c, tb] = shell();
    }
  }

  function place(node) {
    if (node.classList.contains('sampul')) { if (!fresh()) newPage(); box.parentNode.remove(); newPage(true); box.appendChild(node); newPage(); return; }
    if (node.classList.contains('hal-baru') && !fresh()) newPage();
    box.appendChild(node);
    if (!over()) return;
    box.removeChild(node);
    if (node.tagName === 'TABLE' && node.querySelector('tr')) return placeTable(node);
    if (!fresh() && ![...box.children].every(isHead)) { pageBreak(node.dataset && node.dataset.ikut); return place(node); }
    box.appendChild(node); // lebih besar dari satu halaman: tampilkan apa adanya
  }

  newPage();
  [...src.childNodes].forEach(n => {
    if (n.nodeType === 3) { if (!n.textContent.trim()) return; const sp = document.createElement('p'); sp.textContent = n.textContent; n = sp; }
    if (n.nodeType !== 1) return;
    place(n);
  });
  // Halaman kosong di akhir dibuang
  const pages = $$('.lembar', wrap); const lastP = pages[pages.length - 1];
  if (lastP && !lastP.querySelector('.dok').children.length && pages.length > 1) lastP.remove();
  // (judul yatim sudah dibawa ke halaman berikut saat pindah halaman)
  if (opt.nomor) {
    // romawi untuk bagian awal, angka mulai dari elemen data-hal="arab"; sampul tanpa nomor
    const ROM = ['', 'i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x', 'xi', 'xii', 'xiii', 'xiv', 'xv'];
    let mode = 'romawi', n = 0;
    $$('.lembar', wrap).forEach(pg => {
      if (pg.classList.contains('polos')) return;
      if (pg.querySelector('[data-hal="arab"]') && mode !== 'arab') { mode = 'arab'; n = 0; }
      n++;
      const lab = mode === 'arab' ? String(n) : (ROM[n] || String(n));
      pg.dataset.no = lab; const el = pg.querySelector('.no-hal'); if (el) el.textContent = lab;
    });
  }
  if (opt.toc) {
    const heads = $$('.dok [data-toc]', wrap);
    $$('[data-toc-i]', wrap).forEach(row => { const h = heads[Number(row.dataset.tocI)]; $('b', row).textContent = h ? (h.closest('.lembar').dataset.no || '') : ''; });
  }
}

const RENDER = {
  /* ---------- SURAT KEPUTUSAN ---------- */
  async sk(id) {
    const r = await API.call('skGet', { id });
    const s = r.item, p = r.pegawai, t = r.template, sah = s.status === 'Disahkan';
    const aset = sah ? await API.call('dokAset', { ttd: [r.pengesah_id], stempel: ['YAYASAN'] }) : { ttd: {}, stempel: {} };
    const d = s.data || {};
    const f = { nomor: s.nomor || '……/SK/YNIF/……', perihal: s.perihal, nama: p.nama, niy: p.niy || '-', jabatan: d.jabatan || p.jabatan || '-', unit: s.unit_nama || '', kelas: d.kelas || '-',
      tahun_ajaran: d.tahun_ajaran || S.periode.tahun_ajaran, keterangan: d.keterangan || '', tgl_mulai: s.tgl_mulai ? tglID(s.tgl_mulai) : tglID(todayISO()), tgl_akhir: s.tgl_akhir ? tglID(s.tgl_akhir) : 'ditetapkan kemudian',
      kota: r.kota, tgl_sah: tglID((s.disahkan_at || todayISO()).substring(0, 10)), status_kepegawaian: p.status_kepegawaian || '' };
    const L = x => lines(fill(x, f));
    const P = esc(String(s.perihal).toUpperCase());
    let h = `<div class="c b" style="font-size:13pt">KEPUTUSAN KETUA YAYASAN NUFAIS ISHLAHUL FIKRI</div><div class="c">Nomor: ${esc(f.nomor)}</div>
      <div class="c b mt">TENTANG</div><div class="c b">${P}</div><div class="c b mt">KETUA YAYASAN NUFAIS ISHLAHUL FIKRI,</div>
      <table class="kv3 mt"><tr><td>Menimbang</td><td>:</td><td><ol type="a">${L(t.menimbang).map(x => `<li>${esc(x)}</li>`).join('')}</ol></td></tr>
      <tr><td>Mengingat</td><td>:</td><td><ol>${L(t.mengingat).map(x => `<li>${esc(x)}</li>`).join('')}</ol></td></tr></table>
      <div class="c b mt">MEMUTUSKAN:</div>
      <table class="kv3"><tr><td>Menetapkan</td><td>:</td><td class="b">KEPUTUSAN KETUA YAYASAN NUFAIS ISHLAHUL FIKRI TENTANG ${P}.</td></tr>
      ${L(t.diktum).map((x, i) => `<tr><td>${ORDINAL[i] || 'KE-' + (i + 1)}</td><td>:</td><td>${esc(x)}${i === 0 ? `<table class="data"><tr><td>Nama</td><td>: <b>${esc(p.nama)}</b></td></tr><tr><td>NIY</td><td>: ${esc(f.niy)}</td></tr><tr><td>Jabatan</td><td>: ${esc(f.jabatan)}</td></tr><tr><td>Unit</td><td>: ${esc(f.unit)}</td></tr></table>` : ''}</td></tr>`).join('')}</table>`;
    h += ttdBlock({ atas: [`Ditetapkan di : ${esc(f.kota || '……………')}`, `Pada tanggal : ${esc(sah ? f.tgl_sah : '……………………')}`], jabatan: 'Ketua Yayasan Nufais Ishlahul Fikri,', nama: s.pengesah_nama, ttd: aset.ttd[r.pengesah_id], cap: aset.stempel.YAYASAN });
    const tb = L(t.tembusan);
    if (tb.length) h += `<div class="tembusan"><b>Tembusan:</b><ol>${tb.map(x => `<li>${esc(x)}</li>`).join('')}</ol></div>`;
    return { judul: (s.nomor || 'Usulan SK') + ' — ' + p.nama, html: h, draf: sah ? '' : (s.status === 'Dicabut' ? 'DICABUT' : 'USULAN — BELUM DISAHKAN') };
  },

  /* ---------- SOP ---------- */
  async sop(id) {
    const r = await API.call('sopGet', { id });
    const s = r.item, v = r.versi.find(x => x.id === s.versi_aktif_id) || r.versi[0], isi = (v && v.isi) || {};
    const sah = v && v.status === 'Disahkan';
    const yay = !!v.pengesah_jabatan || !sah; // pengesahan oleh Yayasan (SOP lama: Kepala Sekolah)
    const jab = v.pengesah_jabatan || (yay ? 'Ketua Yayasan Nufais Ishlahul Fikri' : 'Kepala ' + (s.unit_nama || 'Sekolah'));
    const capKey = yay ? 'YAYASAN' : s.unit_id;
    const aset = sah ? await API.call('dokAset', { ttd: [v.disahkan_oleh], stempel: [capKey] }) : { ttd: {}, stempel: {} };
    const FN = { harian: 'Harian', mingguan: 'Mingguan', bulanan: 'Bulanan', per_kegiatan: 'Per kegiatan' };
    let h = `<table class="bord idt"><tr><td rowspan="5" class="c" style="width:32%"><b>${esc(s.unit_nama || '')}</b><br><span style="font-size:10pt">Yayasan Nufais Ishlahul Fikri</span></td><td style="width:27%">Nomor SOP</td><td>${esc(s.nomor || '-')}</td></tr>
      <tr><td>Tanggal Pembuatan</td><td>${tglID(v.created_at)}</td></tr><tr><td>Versi / Revisi</td><td>${esc(v.no_versi)}${v.catatan_revisi ? ' — ' + esc(v.catatan_revisi) : ''}</td></tr>
      <tr><td>Tanggal Efektif</td><td>${v.tgl_berlaku ? tglID(v.tgl_berlaku) : '-'}</td></tr><tr><td>Disahkan oleh</td><td>${esc(v.disahkan_nama || '-')}<br><span style="font-size:10pt">${esc(jab)}</span></td></tr>
      <tr><td colspan="3" class="c b" style="font-size:13pt;padding:8px">STANDAR OPERASIONAL PROSEDUR<br>${esc(String(s.judul).toUpperCase())}</td></tr></table>
      <table class="kv3 mt"><tr><td>Bidang</td><td>:</td><td>${esc(s.bidang)}</td></tr><tr><td>Penanggung jawab</td><td>:</td><td>${esc(s.pj_nama)}</td></tr></table>`;
    let L = 0; const sub = t => `<div class="sub-h">${String.fromCharCode(65 + L++)}. ${t}</div>`;
    [['Tujuan', 'tujuan'], ['Ruang Lingkup', 'ruang_lingkup']].forEach(x => { if (isi[x[1]]) h += sub(x[0]) + `<p class="pre">${esc(isi[x[1]])}</p>`; });
    h += sub('Prosedur / Langkah-langkah') + `<table class="bord"><thead><tr><th style="width:7%">No</th><th>Uraian Kegiatan</th><th style="width:20%">Pelaksana</th><th style="width:15%">Frekuensi</th><th style="width:11%">Bukti</th></tr></thead><tbody>
      ${(isi.langkah || []).map((l, i) => `<tr><td class="c">${i + 1}</td><td>${esc(l.uraian)}${l.anjuran ? ' <i>(anjuran)</i>' : ''}</td><td>${esc(l.pelaksana || '-')}</td><td>${FN[l.frekuensi] || '-'}</td><td class="c">${l.wajib_bukti ? 'Wajib' : '-'}</td></tr>`).join('')}</tbody></table>`;
    const pel = [s.pegawai_label].concat(String(s.sasaran_roles || '').split(',').filter(Boolean).map(x => ROLE_NAMA[x] || x)).filter(Boolean).join(', ');
    h += sub('Berlaku Untuk') + `<table class="kv3"><tr><td>Murid</td><td>:</td><td>${esc(s.kelas_label || 'Semua kelas')}</td></tr><tr><td>Dilaksanakan oleh</td><td>:</td><td>${esc(pel || '-')}</td></tr></table>`;
    [['Definisi', 'definisi'], ['Pihak Terkait', 'pihak_terkait'], ['Indikator Keberhasilan', 'indikator'], ['Dokumen / Formulir Terkait', 'dokumen_terkait'], ['Referensi', 'referensi']].forEach(x => { if (isi[x[1]]) h += sub(x[0]) + `<p class="pre">${esc(isi[x[1]])}</p>`; });
    h += ttdBlock({ atas: [sah ? `Ditetapkan tanggal ${tglID(v.tgl_sah)}` : '&nbsp;', 'Mengesahkan,'], jabatan: jab + ',', nama: v.disahkan_nama, ttd: aset.ttd[v.disahkan_oleh], cap: aset.stempel[capKey] });
    return { judul: (s.nomor || 'SOP') + ' ' + s.judul, html: h, draf: sah ? '' : 'DRAF — BELUM DISAHKAN' };
  },

  /* ---------- RAPOR KINERJA ---------- */
  async rapor(pid) {
    const r = await API.call('raporGet', { pegawai_id: pid });
    if (r.belum || !r.rapor) throw new Error('Rapor belum tersedia.');
    const p = r.pegawai, rp = r.rapor, k = rp.status === 'Final' ? (r.komponen || {}) : r.komponen, W = r.simulasi.bobot, sk = rp.skor || {};
    const aset = await API.call('dokAset', { ttd: [rp.penilai_id], stempel: [p.unit_id] });
    const LB = ['', 'Kurang', 'Cukup', 'Baik', 'Sangat Baik'];
    const pen = await API.call('pegawaiList', { unit_id: p.unit_id }).then(x => (x.items.find(y => y.id === rp.penilai_id) || {}).nama).catch(() => '');
    let h = `<div class="c b" style="font-size:14pt">RAPOR KINERJA PEGAWAI</div><div class="c">Tahun Ajaran ${esc(r.tahun_ajaran)} · Semester ${esc(r.semester)}</div>
      <table class="kv3 mt"><tr><td>Nama</td><td>:</td><td class="b">${esc(p.nama)}</td></tr><tr><td>Jabatan</td><td>:</td><td>${esc(p.jabatan || '-')}</td></tr><tr><td>Ranah</td><td>:</td><td>${esc(p.ranah)}</td></tr><tr><td>Unit</td><td>:</td><td>${esc(unitName(p.unit_id))}</td></tr></table>
      <div class="sub-h">A. Penilaian Kepala Sekolah</div><table class="bord"><thead><tr><th style="width:6%">No</th><th style="width:22%">Aspek</th><th>Uraian</th><th style="width:20%">Nilai</th></tr></thead><tbody>
      ${r.indikator.map((i, n) => `<tr><td class="c">${n + 1}</td><td>${esc(i.aspek)}</td><td>${esc(i.uraian)}</td><td>${sk[i.id] ? sk[i.id] + ' – ' + LB[sk[i.id]] : '-'}</td></tr>`).join('')}
      <tr><td colspan="3" class="b">Nilai Penilaian</td><td class="b">${nil(rp.nilai_penilaian)}</td></tr></tbody></table>
      <div class="sub-h">B. Komponen Otomatis</div><table class="bord"><thead><tr><th>Komponen</th><th style="width:18%">Skor</th><th style="width:14%">Bobot</th></tr></thead><tbody>
      ${[['Kehadiran & ketepatan waktu', 'absensi'], ['Kepatuhan SOP', 'sop'], ['Kelengkapan dokumen pembelajaran', 'dokumen'], ['Nilai supervisi', 'supervisi']].filter(c => k[c[1]]).map(c => `<tr><td>${c[0]}</td><td>${k[c[1]].skor === null ? 'Belum ada data' : nil(k[c[1]].skor)}</td><td>${W[c[1]]}%</td></tr>`).join('')}
      <tr><td class="b">Penilaian Kepala Sekolah</td><td>${nil(rp.nilai_penilaian)}</td><td>${W.penilaian}%</td></tr></tbody></table>
      <table class="bord mt"><tr><th style="width:50%">NILAI AKHIR</th><th>PREDIKAT</th></tr><tr><td class="c b" style="font-size:18pt">${nil(rp.nilai_akhir)}</td><td class="c b" style="font-size:15pt">${esc(rp.predikat || '-')}</td></tr></table>
      ${rp.catatan_ks ? `<div class="sub-h">Catatan Kepala Sekolah</div><p class="pre">${esc(rp.catatan_ks)}</p>` : ''}${rp.catatan_sdm ? `<div class="sub-h">Catatan SDM Yayasan</div><p class="pre">${esc(rp.catatan_sdm)}</p>` : ''}`;
    h += ttdBlock({ atas: [`${esc(CFG_KOTA())}, ${tglID((rp.updated_at || rp.created_at || todayISO()).substring(0, 10))}`, 'Penilai,'], jabatan: 'Kepala ' + unitName(p.unit_id), nama: pen, ttd: aset.ttd[rp.penilai_id], cap: aset.stempel[p.unit_id] });
    return { judul: 'Rapor Kinerja ' + p.nama, html: h, draf: rp.status === 'Final' ? '' : 'DRAF' };
  },

  /* ---------- LAPORAN SUPERVISI ---------- */
  async supervisi(id) {
    const r = await API.call('supGet', { id });
    const j = r.item, hs = r.hasil;
    if (!hs) throw new Error('Penilaian supervisi belum tersedia.');
    const aset = await API.call('dokAset', { ttd: [j.penilai_id], stempel: [j.unit_id] });
    const LB = ['', 'Belum Tampak', 'Mulai Tampak', 'Baik', 'Sangat Baik'], sk = (hs.skor && hs.skor.skor) || {}, m = hs.muhasabah;
    let h = `<div class="c b" style="font-size:14pt">LAPORAN SUPERVISI GURU</div><div class="c i">Supervisi sebagai Amanah, Bukan Sekadar Penilaian</div>
      <table class="kv3 mt"><tr><td>Nama Guru</td><td>:</td><td class="b">${esc(j.guru_nama)}</td></tr><tr><td>Hari, tanggal</td><td>:</td><td>${tglID(j.tanggal)} ${esc(j.jam || '')}</td></tr><tr><td>Kelas</td><td>:</td><td>${esc(j.kelas || '-')}</td></tr><tr><td>Tahap</td><td>:</td><td>${esc(j.tahap || '')} — ${esc(j.tahun_ajaran)} ${esc(j.semester)}</td></tr><tr><td>Penilai</td><td>:</td><td>${esc(j.penilai_nama)}</td></tr></table>
      <table class="bord mt"><tr><th>Nilai Teknis</th><th>Nilai Adab &amp; Keteladanan</th><th>Nilai Akhir</th><th>Predikat</th></tr><tr class="c"><td>${nil(hs.nilai_teknis)}</td><td>${nil(hs.nilai_adab)}</td><td class="b">${nil(hs.nilai_akhir)}</td><td class="b">${esc(hs.predikat)}</td></tr></table>
      <p class="pre narasi">${esc(hs.narasi)}</p>
      <div class="sub-h">Rincian Penilaian</div><table class="bord"><thead><tr><th style="width:24%">Bidang</th><th>Indikator</th><th style="width:10%">Jenis</th><th style="width:18%">Skor</th></tr></thead><tbody>
      ${r.indikator.map(i => `<tr><td>${esc(i.nama_bidang)}</td><td>${esc(i.uraian)}</td><td>${i.jenis === 'adab' ? 'Adab' : 'Teknis'}</td><td>${sk[i.id] ? sk[i.id] + ' – ' + LB[sk[i.id]] : '-'}</td></tr>`).join('')}</tbody></table>
      ${hs.catatan_penilai ? `<div class="sub-h">Catatan Penilai</div><p class="pre">${esc(hs.catatan_penilai)}</p>` : ''}
      ${m ? `<div class="sub-h">Muhasabah Guru</div><table class="bord"><tr><td style="width:28%">Refleksi</td><td>${esc(m.refleksi)}</td></tr><tr><td>Yang disyukuri</td><td>${esc(m.syukur || '-')}</td></tr><tr><td>Yang perlu diperbaiki</td><td>${esc(m.perbaikan || '-')}</td></tr><tr><td>Komitmen</td><td>${esc(m.komitmen || '-')}</td></tr></table>` : ''}
      ${hs.rtl_teknis || hs.rtl_ruhiyah ? `<div class="sub-h">Rencana Tindak Lanjut</div><table class="bord"><tr><th>Perbaikan Teknis</th><th>Perbaikan Ruhiyah</th></tr><tr><td class="pre">${esc(hs.rtl_teknis || '-')}</td><td class="pre">${esc(hs.rtl_ruhiyah || '-')}</td></tr></table><p>Target: ${esc(hs.rtl_target || '-')}</p>` : ''}
      ${hs.verif_at ? `<p><b>Verifikasi Yayasan:</b> ${esc(hs.verif_nama)} (${tglID(hs.verif_at)}) — ${esc(hs.verif_catatan || '')}</p>` : ''}`;
    h += ttdBlock({ atas: [`${esc(CFG_KOTA())}, ${tglID((hs.dinilai_at || todayISO()).substring(0, 10))}`, 'Penilai,'], jabatan: 'Kepala ' + (j.unit_nama || 'Sekolah'), nama: j.penilai_nama, ttd: aset.ttd[j.penilai_id], cap: aset.stempel[j.unit_id] });
    return { judul: 'Supervisi ' + j.guru_nama + ' ' + tglID(j.tanggal), html: h };
  }
};
function CFG_KOTA() { return (S.periode && S.periode.kota) || ''; }
