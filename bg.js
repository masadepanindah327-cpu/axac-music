(() => {
  const API = 'https://api.audius.co/v1/tracks/';
  let known = {};
  try { known = JSON.parse(localStorage.getItem('au')) || {}; } catch (e) {}

  const close = document.createElement('button');
  close.id = 'ytclose';
  close.textContent = 'Tutup video';
  close.onclick = () => {
    stopAll();
    cur = null;
    lines = [];
    seq++;
    $('ytbox').hidden = true;
    $('now').textContent = 'Pilih lagu untuk mulai';
    $('play').textContent = 'Putar';
    $('lyr').textContent = '';
    $('seek').value = 0;
  };
  $('ytbox').prepend(close);

  const row = document.createElement('div');
  row.id = 'nowrow';
  const cover = document.createElement('img');
  cover.alt = '';
  cover.hidden = true;
  $('now').before(row);
  row.append(cover, $('now'));

  const session = s => {
    if (!('mediaSession' in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({ title: s.t, artist: s.a || 'Axac Musik', artwork: s.img ? [{ src: s.img }] : [] });
  };
  if ('mediaSession' in navigator) {
    const on = (name, fn) => { try { navigator.mediaSession.setActionHandler(name, fn); } catch (e) {} };
    on('play', () => a.play());
    on('pause', () => a.pause());
    on('nexttrack', () => step(1));
    on('previoustrack', () => step(-1));
  }

  const baseLoad = load;
  load = s => {
    if (s.src) {
      stopAll();
      cur = s;
      $('now').textContent = s.t;
      $('seek').value = 0;
      $('ytbox').hidden = true;
      a.crossOrigin = 'anonymous';
      a.src = s.src;
      a.play().catch(() => say('Lagu ini gagal diputar. Pilih lagu lain.'));
      lyrics(s);
    } else {
      baseLoad(s);
    }
    cover.hidden = !s.img;
    if (s.img) cover.src = s.img;
    document.body.style.setProperty('--cover', s.img ? 'url("' + s.img + '")' : 'none');
    if (!s.yt) session(s);
  };

  items = () => {
    if (view === 'home') return home;
    if (view === 'find') return found;
    const p = pls[$('pl').value];
    return p ? p.songs.map(x => x.yt || x.src ? x : known[x.id] || files.find(f => f.id === x.id)).filter(Boolean) : files;
  };

  let background = false, ytFound = [], auFound = [], ytText = '', auText = '', request = 0;
  const tab = document.createElement('button');
  tab.textContent = 'Latar';
  const findTab = document.querySelector('[data-v=find]');
  findTab.after(tab);

  const baseDraw = draw;
  draw = () => {
    baseDraw();
    const inBg = background && view === 'find';
    tab.toggleAttribute('aria-current', inBg);
    if (inBg) findTab.removeAttribute('aria-current');
    $('q').placeholder = background ? 'Cari di Audius' : 'Judul, artis, atau link YouTube';
  };

  const audius = async q => {
    const mine = ++request;
    say('Memuat…');
    let list = null;
    try {
      const r = await fetch(API + (q ? 'search?query=' + encodeURIComponent(q) + '&' : 'trending?') + 'app_name=AxacMusik');
      if (!r.ok) throw 0;
      const d = await r.json();
      list = d.data.filter(t => t.is_streamable !== false).map(t => {
        const s = { id: 'au:' + t.id, t: t.title, a: t.user.name, img: t.artwork && t.artwork['480x480'], src: API + t.id + '/stream?app_name=AxacMusik' };
        known[s.id] = s;
        return s;
      });
      try { localStorage.setItem('au', JSON.stringify(known)); } catch (e) {}
    } catch (e) {}
    if (mine !== request) return;
    if (list) auFound = list;
    if (!background || view !== 'find') return;
    found = auFound;
    say(!list ? 'Audius gagal dimuat. Coba lagi.' : list.length ? 'Lagu dari Audius, bisa diputar di latar belakang.' : 'Tidak ada di Audius. Coba tab Cari untuk YouTube.');
    draw();
  };

  findTab.addEventListener('click', () => {
    if (!background) return;
    auText = $('q').value;
    background = false;
    found = ytFound;
    $('q').value = ytText;
    draw();
  });
  tab.onclick = () => {
    if (!background) {
      ytFound = found;
      ytText = $('q').value;
      background = true;
    }
    view = 'find';
    found = auFound;
    $('q').value = auText;
    say('');
    draw();
    if (!auFound.length) audius(auText.trim());
  };

  const submit = $('f').onsubmit;
  $('f').onsubmit = e => {
    if (!background) return submit(e);
    e.preventDefault();
    auText = $('q').value;
    audius(auText.trim());
  };
})();
