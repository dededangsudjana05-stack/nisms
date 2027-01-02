/* ==========================================================
   ABSENSI WAJAH + LOKASI GPS
   - Pengenalan wajah berjalan di browser (face-api.js)
   - Server membandingkan wajah, lokasi, dan memakai jam server
   ========================================================== */
const FaceKit = (() => {
  const LIB = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1/dist/face-api.js';
  const MODELS = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1/model/';
  let ready = null, stream = null, loop = null;
  const opts = () => new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.5 });

  function load() {
    if (ready) return ready;
    ready = (async () => {
      await loadScript(LIB);
      await Promise.all([faceapi.nets.tinyFaceDetector.loadFromUri(MODELS), faceapi.nets.faceLandmark68Net.loadFromUri(MODELS), faceapi.nets.faceRecognitionNet.loadFromUri(MODELS)]);
    })().catch(e => { ready = null; throw new Error('Model pengenal wajah gagal dimuat. Periksa koneksi internet lalu muat ulang halaman.'); });
    return ready;
  }
  async function camera(video) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('Browser tidak mendukung kamera. Gunakan Chrome/Safari terbaru dan pastikan alamat diawali https://');
    stop();
    try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false }); }
    catch (e) { throw new Error(e.name === 'NotAllowedError' ? 'Izin kamera ditolak. Izinkan akses kamera di pengaturan browser, lalu muat ulang.' : 'Kamera tidak dapat dibuka: ' + e.message); }
    video.srcObject = stream; video.setAttribute('playsinline', ''); video.muted = true;
    await video.play();
  }
  /** Pantau wajah terus-menerus untuk umpan balik visual */
  function watch(video, cb) {
    clearInterval(loop);
    loop = setInterval(async () => {
      if (!window.faceapi || video.readyState < 2) return;
      try { const d = await faceapi.detectSingleFace(video, opts()); cb(!!d, d); } catch (e) {}
    }, 450);
  }
  async function descriptor(video) {
    const d = await faceapi.detectSingleFace(video, opts()).withFaceLandmarks().withFaceDescriptor();
    if (!d) throw new Error('Wajah tidak terdeteksi. Pastikan wajah terlihat jelas di dalam bingkai dan cahaya cukup.');
    if (d.detection.score < 0.6) throw new Error('Wajah kurang jelas. Hadapkan wajah lurus ke kamera.');
    return Array.from(d.descriptor).map(x => Math.round(x * 1e5) / 1e5);
  }
  function snapshot(video, w = 480) {
    const c = document.createElement('canvas'); const s = w / video.videoWidth;
    c.width = w; c.height = Math.round(video.videoHeight * s);
    c.getContext('2d').drawImage(video, 0, 0, c.width, c.height);
    return { name: 'absen.jpg', mime: 'image/jpeg', b64: c.toDataURL('image/jpeg', 0.6).split(',')[1] };
  }
  function stop() { clearInterval(loop); if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; } }
  return { load, camera, watch, descriptor, snapshot, stop };
})();
window.addEventListener('hashchange', () => { if (!/^#\/(absen|perangkat)/.test(location.hash)) FaceKit.stop(); });

const Geo = {
  watchId: null, last: null,
  start(cb) {
    if (!navigator.geolocation) return cb(null, new Error('Perangkat tidak mendukung lokasi.'));
    this.stop();
    this.watchId = navigator.geolocation.watchPosition(p => { this.last = p.coords; cb(p.coords); }, e => cb(null, new Error(e.code === 1 ? 'Izin lokasi ditolak. Aktifkan lokasi untuk browser ini.' : 'Lokasi belum terbaca (' + e.message + ').')), { enableHighAccuracy: true, maximumAge: 0, timeout: 30000 });
  },
  stop() { if (this.watchId !== null) navigator.geolocation.clearWatch(this.watchId); this.watchId = null; },
  dist(a, b, c, d) { const R = 6371000, t = x => x * Math.PI / 180; const h = Math.sin(t(c - a) / 2) ** 2 + Math.cos(t(a)) * Math.cos(t(c)) * Math.sin(t(d - b) / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); }
};
window.addEventListener('hashchange', () => { if (!/^#\/absen/.test(location.hash)) Geo.stop(); });

function deviceInfo() {
  const ua = navigator.userAgent;
  const os = /Android/i.test(ua) ? 'Android' : /iPhone|iPad/i.test(ua) ? 'iPhone/iPad' : /Windows/i.test(ua) ? 'Windows' : /Mac/i.test(ua) ? 'Mac' : 'Perangkat lain';
  const br = /Edg\//.test(ua) ? 'Edge' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : /Firefox\//.test(ua) ? 'Firefox' : 'Browser';
  const m = ua.match(/Android [\d.]+; ([^;)]+)/);
  return os + ' · ' + br + (m ? ' · ' + m[1].trim() : '');
}

/* ---------- HALAMAN ABSEN (tanpa login) ---------- */
Pages.absen = async function () {
  S.shell = false;
  const token = localStorage.getItem('nisms_device');
  $('#app').innerHTML = `<div class="absen-page"><div class="absen-top"><a class="brand" href="#/${S.user ? 'beranda' : ''}"><img src="assets/logo-mark.png" alt="" style="background:#fff;border-radius:12px;padding:3px"><span><span class="t1">Absen NISMS</span><span class="t3">${esc(CFG.YAYASAN)}</span></span></a>
    <div class="row" style="gap:6px"><button class="btn btn-on-navy btn-icon" onclick="toggleTheme()" aria-label="Tema">${ic('dark_mode')}</button><a class="btn btn-on-navy btn-sm" href="#/${S.user ? 'beranda' : 'login'}">${S.user ? ic('space_dashboard') + ' Beranda' : ic('login') + ' Masuk'}</a></div></div>
    <div class="absen-card" id="ab-body"><div class="clock"><div class="t" id="clk">--:--</div><div class="d">${tglPanjang()}</div></div>${skeleton(2)}</div></div>`;
  const body = $('#ab-body');
  let offset = 0; // selisih jam server - jam HP
  const clock = () => { const c = $('#clk'); if (!c) return clearInterval(t); const d = new Date(Date.now() + offset); c.textContent = d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }).replace(/\./g, ':'); };
  const t = setInterval(clock, 1000); clock();
  const nowTxt = () => new Date(Date.now() + offset).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }).replace(/\./g, ':');
  const clockHtmlF = () => `<div class="clock"><div class="t" id="clk">${nowTxt()}</div><div class="d">${tglPanjang()}</div></div>`;

  if (!API.configured()) { body.innerHTML = clockHtmlF() + `<div class="card card-pad">${emptyState('settings_alert', 'Server belum dihubungkan', 'Isi GAS_URL di js/config.js.')}</div>`; return; }
  const notReg = () => {
    body.innerHTML = clockHtmlF() + `<div class="card card-pad center"><div class="result-ok" style="padding:10px"><span class="big" style="background:#FEF3C7;color:#7C5800">${ic('phonelink_lock')}</span></div>
      <h2>HP ini belum terdaftar</h2><p class="muted">Agar absen tidak bisa diwakilkan, setiap pegawai mendaftarkan <b>satu HP miliknya</b> dan merekam wajah <b>satu kali</b>. Setelah itu absen cukup buka halaman ini — tanpa login.</p>
      <ol class="small muted" style="text-align:left;margin:12px auto;max-width:360px"><li>Masuk dengan Gmail Anda</li><li>Buka menu <b>HP & Wajah Absen</b></li><li>Rekam wajah 3 kali — selesai</li></ol>
      <a class="btn btn-gold btn-lg btn-block" href="#/${S.user ? 'perangkat' : 'login'}" id="go-reg">${ic('login')} ${S.user ? 'Daftarkan HP ini' : 'Masuk & Daftarkan HP'}</a></div>`;
    const g = $('#go-reg'); if (g && !S.user) g.onclick = () => sessionStorage.setItem('nisms_after', '/perangkat');
  };
  if (!token) return notReg();
  let info;
  try { info = await API.call('absenInfo', { device_token: token }); }
  catch (e) { body.innerHTML = clockHtmlF() + `<div class="card card-pad">${emptyState('wifi_off', 'Tidak dapat terhubung', esc(e.message), `<button class="btn btn-gold" onclick="Pages.absen()">${ic('refresh')} Coba lagi</button>`)}</div>`; return; }
  if (!info.registered) { localStorage.removeItem('nisms_device'); toast('Perangkat ini sudah tidak terdaftar (mungkin direset). Silakan daftar ulang.', 'error'); return notReg(); }
  offset = new Date(info.waktu_server.replace(' ', 'T') + '+07:00').getTime() - Date.now();
  const U = info.unit;
  const masuk = info.hari_ini.find(x => x.jenis === 'Masuk'), pulang = info.hari_ini.find(x => x.jenis !== 'Masuk');
  body.innerHTML = clockHtmlF() + `
    <div class="card card-pad mb row" style="gap:12px">${avatar(info)}<div style="flex:1;min-width:0"><div class="small muted">Assalamu'alaikum,</div><b style="font:700 17px var(--f-display);color:var(--heading)">${esc(info.nama)}</b><div class="small muted">${esc(info.jabatan || '')} · ${esc(U.nama)}</div><div class="small" style="margin-top:2px">${ic('schedule')} ${info.hari_kerja ? 'Jadwal hari ini ' + esc(U.jam_masuk) + '–' + esc(U.jam_pulang) : 'Hari ini jadwal libur'}</div></div>${info.hari_kerja ? '' : '<span class="badge b-gold">Hari libur</span>'}</div>
    <div class="cam" id="cam"><video id="vid" autoplay playsinline muted></video><div class="ring" id="ring"></div><div class="placeholder" id="ph">${ic('photo_camera')}<b>Menyiapkan kamera & pengenal wajah…</b><span class="small">Izinkan akses kamera bila diminta</span></div><div class="status" id="fst"><span class="spin"></span> Memuat…</div></div>
    <div class="card geo mt" id="geo"><span class="ic">${ic('location_searching')}</span><div style="flex:1"><b id="geo-t">Mencari lokasi…</b><div class="small muted" id="geo-s">Izinkan akses lokasi. Absen hanya sah di area ${esc(U.nama)} (radius ${U.radius_m} m).</div></div></div>
    <div class="today mt"><div class="box"><div class="k">${ic('login')} Masuk${info.hari_kerja ? ' · jadwal ' + esc(U.jam_masuk) : ''}</div><div class="v tabnum">${masuk ? masuk.waktu.substring(11, 16) : '--:--'}</div>${masuk ? badge(masuk.status) : ''}</div><div class="box"><div class="k">${ic('logout')} Pulang${info.hari_kerja ? ' · jadwal ' + esc(U.jam_pulang) : ''}</div><div class="v tabnum">${pulang ? pulang.waktu.substring(11, 16) : '--:--'}</div>${pulang ? badge(pulang.status) : ''}</div></div>
    ${masuk && pulang ? `<div class="card card-pad mt center"><b>${ic('task_alt', 'fill')} Absensi hari ini sudah lengkap.</b><div class="small muted">Jazakallahu khairan atas amanah hari ini.</div></div>` :
      `<div class="absen-btns"><button class="btn btn-gold" id="b-in" ${masuk ? 'disabled' : ''}>${ic('login')} Absen Masuk</button><button class="btn btn-navy" id="b-out" ${!masuk || pulang ? 'disabled' : ''}>${ic('logout')} Absen Pulang</button></div>`}
    <p class="small muted center mt">Foto dan lokasi hanya dipakai sebagai bukti kehadiran.</p>
    <p class="small center">Berhalangan masuk hari ini? <a href="#/izin">${ic('event_busy')} Ajukan izin / sakit / dinas luar</a></p>`;
  if (masuk && pulang) return;
  if (!masuk) { const bo = $('#b-out'); bo.disabled = false; bo.title = 'Bila lupa absen masuk'; bo.classList.replace('btn-navy', 'btn-outline'); }

  let faceOk = false, coords = null;
  const fst = $('#fst'), ring = $('#ring'), vid = $('#vid');
  // Lokasi
  Geo.start((c, err) => {
    const g = $('#geo'); if (!g) return Geo.stop();
    if (err) { g.className = 'card geo mt bad'; $('#geo-t').textContent = 'Lokasi tidak terbaca'; $('#geo-s').textContent = err.message; return; }
    coords = c;
    const d = U.lat ? Math.round(Geo.dist(c.latitude, c.longitude, U.lat, U.lng)) : 0;
    const inside = d <= U.radius_m, acc = Math.round(c.accuracy);
    g.className = 'card geo mt ' + (inside && acc <= 100 ? 'ok' : 'bad');
    $('.ic', g).innerHTML = ic(inside ? 'where_to_vote' : 'wrong_location', 'fill');
    $('#geo-t').textContent = inside ? 'Anda berada di area sekolah' : `Anda berada ±${d} m dari sekolah`;
    $('#geo-s').textContent = `Akurasi GPS ±${acc} m${acc > 100 ? ' — kurang akurat, pindah ke area terbuka' : ''}${inside ? '' : ' · batas ' + U.radius_m + ' m'}`;
  });
  // Kamera + wajah
  try {
    await FaceKit.camera(vid);
    $('#ph').style.display = 'none';
    fst.innerHTML = '<span class="spin"></span> Memuat pengenal wajah…';
    await FaceKit.load();
    FaceKit.watch(vid, ok => { faceOk = ok; ring.classList.toggle('ok', ok); fst.innerHTML = ok ? ic('check_circle', 'fill') + ' Wajah terdeteksi' : ic('face') + ' Posisikan wajah di dalam bingkai'; });
  } catch (e) { $('#ph').style.display = ''; $('#ph').innerHTML = ic('videocam_off') + `<b>${esc(e.message)}</b>`; fst.style.display = 'none'; }

  const submit = async (btn, jenis) => {
    if (!window.faceapi) return toast('Pengenal wajah belum siap.', 'error');
    if (!coords) return toast('Lokasi belum terbaca. Aktifkan GPS/lokasi lalu tunggu sebentar.', 'error');
    let alasan = '';
    const nowMin = (() => { const d = new Date(Date.now() + offset); const j = new Date(d.getTime() + (d.getTimezoneOffset() + 420) * 60000); return j.getHours() * 60 + j.getMinutes(); })();
    const [ph, pm] = String(U.jam_pulang).split(':').map(Number);
    if (jenis === 'Pulang' && info.hari_kerja && nowMin < ph * 60 + pm) {
      alasan = await confirmBox(`Saat ini belum pukul ${esc(U.jam_pulang)}. Pulang lebih awal wajib <b>sudah izin Kepala Sekolah</b> dan menuliskan alasannya.`, { input: 'Alasan pulang lebih awal', ok: 'Kirim absen pulang' });
      if (alasan === null) return; if (alasan.length < 5) return toast('Alasan minimal 5 karakter.', 'error');
    }
    const r = await run(btn, async () => {
      const descriptor = await FaceKit.descriptor(vid);
      const foto = FaceKit.snapshot(vid);
      return API.call('absenSubmit', { device_token: token, descriptor, foto, lat: coords.latitude, lng: coords.longitude, akurasi: coords.accuracy, jenis, alasan });
    });
    if (r) {
      FaceKit.stop(); Geo.stop();
      body.innerHTML = clockHtmlF() + `<div class="card result-ok"><span class="big">${ic('check', 'fill')}</span><h2 class="mt">${esc(r.jenis === 'Masuk' ? 'Absen masuk berhasil' : 'Absen pulang berhasil')}</h2>
        <div style="font:700 40px var(--f-display);color:var(--heading)" class="tabnum">${esc(r.waktu)}</div><div class="mt">${badge(r.status)}</div><p class="muted mt">${r.jenis === 'Masuk' ? 'Selamat bertugas. Semoga Allah memberkahi setiap langkah mengajar.' : 'Jazakallahu khairan. Hati-hati di jalan.'}</p>
        <div class="row mt" style="justify-content:center">${S.user ? `<a class="btn btn-gold" href="#/beranda">${ic('space_dashboard')} Ke Beranda</a>` : `<a class="btn btn-gold" href="#/login">${ic('login')} Masuk Aplikasi</a>`}<button class="btn btn-outline" onclick="Pages.absen()">${ic('refresh')} Muat ulang</button></div></div>`;
      if (navigator.vibrate) navigator.vibrate(120);
    }
  };
  const bi = $('#b-in'), bo = $('#b-out');
  if (bi) bi.onclick = () => submit(bi, 'Masuk');
  if (bo) bo.onclick = () => submit(bo, 'Pulang');
};

/* ---------- DAFTAR HP & WAJAH (perlu login sekali) ---------- */
Pages.perangkat = async function () {
  const local = localStorage.getItem('nisms_device');
  let localOk = false;
  if (local) { try { const i = await API.call('absenInfo', { device_token: local }); localOk = i.registered && i.nama === S.user.nama; } catch (e) {} }
  const steps = [['Lihat lurus ke kamera', 'face'], ['Toleh sedikit ke kiri', 'turn_left'], ['Toleh sedikit ke kanan', 'turn_right']];
  $('#view').innerHTML = pageHead('Akun', 'HP & Wajah Absen', 'Daftarkan satu HP milik Anda untuk absen tanpa login', hasRole('KS', 'SDM') ? `<a class="btn btn-outline" href="#/absensi" onclick="setTimeout(()=>Pages.absensi('perangkat'),50)">${ic('devices')} Perangkat pegawai</a>` : '') +
  `<div class="grid g-1-2"><div class="stack">
    <div class="card card-pad"><b>Status</b><div class="stack mt">
      <div class="row">${localOk ? ic('check_circle', 'fill') : ic('cancel')}<span>HP/browser ini ${localOk ? '<b>terdaftar</b> untuk absen' : '<b>belum terdaftar</b>'}</span></div>
      <div class="row">${S.deviceRegistered ? ic('smartphone', 'fill') : ic('smartphone')}<span>${S.deviceRegistered ? 'Akun Anda memiliki perangkat absen aktif' : 'Akun Anda belum memiliki perangkat absen'}</span></div></div>
      ${localOk ? `<a class="btn btn-gold btn-block mt" href="#/absen">${ic('face')} Buka halaman absen</a>` : ''}</div>
    <div class="card card-pad small"><b>${ic('info')} Penting</b><ul class="muted" style="padding-left:18px;margin:6px 0 0"><li>Lakukan pendaftaran di <b>HP yang akan dipakai absen</b>.</li><li>Mendaftar ulang akan <b>menonaktifkan HP lama</b>.</li><li>Gunakan cahaya cukup, tanpa masker/kacamata hitam.</li><li>Jangan menghapus data browser, atau HP perlu didaftarkan ulang.</li></ul></div>
  </div>
  <div class="card"><div class="card-head"><h3>${ic('add_a_photo', 'fill')} Rekam Wajah</h3><span class="badge b-navy" id="stp">0/3</span></div><div class="card-body">
    <div style="max-width:380px;margin:0 auto"><div class="cam"><video id="vid" autoplay playsinline muted></video><div class="ring" id="ring"></div><div class="placeholder" id="ph">${ic('photo_camera')}<b>Kamera belum aktif</b><span class="small">Klik "Mulai" di bawah</span></div><div class="status" id="fst">${ic('info')} ${steps[0][0]}</div></div>
    <div class="row mt" style="justify-content:center;gap:8px" id="dots">${steps.map((s, i) => `<span class="badge b-gray" data-d="${i}">${ic(s[1])} ${i + 1}</span>`).join('')}</div>
    <div class="stack mt"><button class="btn btn-gold btn-lg" id="go">${ic('videocam')} Mulai Kamera</button></div></div>
  </div></div></div>`;
  const vid = $('#vid'), go_ = $('#go'), fst = $('#fst');
  const shots = []; let fotoRef = null, started = false, faceOk = false;
  go_.onclick = async () => {
    if (!started) {
      const ok = await run(go_, async () => { await FaceKit.camera(vid); $('#ph').style.display = 'none'; fst.innerHTML = '<span class="spin"></span> Memuat pengenal wajah…'; await FaceKit.load(); });
      if (ok === null) return;
      started = true;
      FaceKit.watch(vid, ok2 => { faceOk = ok2; $('#ring').classList.toggle('ok', ok2); if (shots.length < 3) fst.innerHTML = (ok2 ? ic('check_circle', 'fill') : ic('face')) + ' ' + steps[shots.length][0]; });
      go_.innerHTML = ic('photo_camera') + ' Ambil Foto 1';
      return;
    }
    const r = await run(go_, async () => {
      const d = await FaceKit.descriptor(vid);
      if (!fotoRef) fotoRef = FaceKit.snapshot(vid, 400);
      shots.push(d);
      $(`[data-d="${shots.length - 1}"]`).className = 'badge b-green';
      $('#stp').textContent = shots.length + '/3';
      if (shots.length < 3) return { _next: true };
      fst.innerHTML = '<span class="spin"></span> Menyimpan…';
      return API.call('devRegister', { descriptors: shots, foto: fotoRef, info: deviceInfo() });
    });
    if (!r) return;
    if (r._next) { go_.innerHTML = ic('photo_camera') + ' Ambil Foto ' + (shots.length + 1); return; }
    localStorage.setItem('nisms_device', r.device_token);
    S.deviceRegistered = true;
    FaceKit.stop();
    $('.card-body', $('#view .grid').children[1]).innerHTML = `<div class="result-ok"><span class="big">${ic('check', 'fill')}</span><h2 class="mt">HP & wajah terdaftar</h2><p class="muted">Mulai sekarang buka <b>${esc(location.origin + location.pathname)}#/absen</b> di HP ini untuk absen — tanpa login.</p><p class="small muted">Tips: tambahkan halaman absen ke layar utama (menu browser → "Tambahkan ke Layar Utama").</p><a class="btn btn-gold btn-lg mt" href="#/absen">${ic('face')} Coba Absen Sekarang</a></div>`;
  };
};
