(() => {
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const el = (tag, text, fn) => {
    const e = document.createElement(tag);
    if (text) e.textContent = text;
    if (fn) e.onclick = fn;
    return e;
  };
  const field = label => {
    const i = el('input');
    i.type = 'text';
    i.placeholder = label;
    i.setAttribute('aria-label', label);
    return i;
  };
  const watch = (node, fn, opts) => new MutationObserver(fn).observe(node, opts || { childList: true });

  const line = el('div');
  line.id = 'line';
  $('nowrow').after(line);
  const skip = /\b(official|music|video|lyrics?|lirik|audio|mv|hd|4k|full album|terbaru|viral|tiktok|topic)\b/gi;
  const clean = s => s.replace(/\(.*?\)|\[.*?\]|【.*?】/g, ' ').split('|')[0].replace(skip, ' ').replace(/\s+/g, ' ').replace(/[-–\s]+$/, '').trim();
  lyrics = async (s, manual) => {
    const n = ++seq;
    lines = [];
    off = 0;
    line.textContent = '';
    $('lyr').textContent = 'Mencari lirik…';
    const title = clean(s.t), artist = clean((s.a || '').replace(/- Topic|VEVO|Official/gi, ''));
    const parts = title.split(/\s[-–]\s/);
    const tries = manual ? [manual] : [parts.length > 1 ? parts.slice(0, 2).join(' ') : title + ' ' + artist, title, parts[0], parts[1]];
    try {
      let hit;
      for (const q of tries) {
        if (!q) continue;
        const r = await fetch('https://lrclib.net/api/search?q=' + encodeURIComponent(q));
        if (!r.ok) throw 0;
        const d = await r.json();
        if (n !== seq) return;
        const length = dur() || 0;
        const near = x => length ? Math.abs(x.duration - length) : 0;
        hit = d.filter(x => x.syncedLyrics).sort((x, y) => near(x) - near(y))[0] || d.find(x => x.plainLyrics);
        if (hit) break;
      }
      if (!hit) { $('lyr').textContent = 'Lirik belum ketemu. Ketik judul dan artisnya di kolom atas.'; return; }
      $('lyr').replaceChildren(el('small', hit.trackName + ', ' + hit.artistName), ...(hit.syncedLyrics || hit.plainLyrics).split('\n').map(raw => {
        const m = raw.match(/^\[(\d+):([\d.]+)\](.*)/);
        const p = el('p', m ? m[3].trim() || '…' : raw);
        if (m) {
          const at = +m[1] * 60 + +m[2];
          lines.push([at, p]);
          p.onclick = () => { if (cur.yt) yt.seekTo(at + off, true); else a.currentTime = at + off; };
        }
        return p;
      }));
    } catch (e) {
      if (n === seq) $('lyr').textContent = 'Lirik gagal dimuat. Periksa koneksi.';
    }
  };
  watch($('lyr'), () => {
    const on = $('lyr').querySelector('p.on');
    line.textContent = on ? on.textContent : '';
  }, { subtree: true, attributes: true, childList: true });
  const manual = field('Cari lirik: judul artis');
  $('lyrbar').prepend(manual, el('button', 'Cari lirik', () => {
    if (cur && manual.value.trim()) lyrics(cur, manual.value.trim());
    else say('Putar lagu dulu, lalu ketik judulnya.');
  }));

  const day = t => new Date(t).toLocaleDateString('sv');
  const stats = read('stats', { streak: 0, best: 0, last: '', plays: 0, days: 0 });
  const hello = $('hero').querySelector('p');
  const greet = hello.textContent.split('.')[0];
  const alive = () => stats.last === day(Date.now()) || stats.last === day(Date.now() - 864e5);
  const showStreak = () => {
    hello.textContent = greet + '. ' + (alive() && stats.streak ? stats.streak + ' hari beruntun.' : 'Mau dengar apa?');
  };
  showStreak();
  const history = read('history', []);
  let counted;
  watch($('play'), () => {
    if ($('play').textContent !== 'Jeda' || !cur || counted === cur) return;
    counted = cur;
    const today = day(Date.now());
    if (stats.last !== today) {
      stats.streak = stats.last === day(Date.now() - 864e5) ? stats.streak + 1 : 1;
      stats.best = Math.max(stats.best, stats.streak);
      stats.days++;
      stats.last = today;
    }
    stats.plays++;
    write('stats', stats);
    showStreak();
    if (cur.yt || cur.src) {
      const i = history.findIndex(x => key(x) === key(cur));
      if (i >= 0) history.splice(i, 1);
      history.unshift(cur);
      history.length = Math.min(history.length, 30);
      write('history', history);
    }
  });

  const favList = () => pls.find(p => p.name === 'Favorit');
  const fav = el('button', 'Tambah ke Favorit', () => {
    if (!cur) return say('Putar lagu dulu.');
    let p = favList();
    if (!p) { p = { name: 'Favorit', songs: [] }; pls.push(p); }
    const i = p.songs.findIndex(x => key(x) === key(cur));
    if (i >= 0) p.songs.splice(i, 1);
    else p.songs.push(cur.yt || cur.src ? cur : { id: cur.id });
    save();
    options($('pl').value);
    markFav();
  });
  fav.id = 'fav';
  const repeat = el('button', 'Ulang satu: mati', () => {
    a.loop = !a.loop;
    repeat.textContent = 'Ulang satu: ' + (a.loop ? 'nyala' : 'mati');
  });
  const extra = el('div');
  extra.className = 'row';
  extra.append(fav, repeat);
  line.after(extra);
  const markFav = () => {
    const p = favList();
    const on = !!(cur && p && p.songs.some(x => key(x) === key(cur)));
    fav.setAttribute('aria-pressed', on);
    fav.textContent = on ? 'Di Favorit' : 'Tambah ke Favorit';
  };
  watch($('now'), markFav);
  setInterval(() => {
    if (a.loop && cur && cur.yt && ytReady && dur() && dur() - time() < 0.6) yt.seekTo(0, true);
  }, 300);

  const removePl = el('button', 'Hapus playlist ini', () => {
    const i = $('pl').value;
    if (i === '') return say('Pilih dulu playlist yang mau dihapus.');
    if (removePl.dataset.sure !== i) {
      removePl.dataset.sure = i;
      removePl.textContent = 'Tekan lagi untuk menghapus';
      return;
    }
    pls.splice(i, 1);
    save();
    options('');
    draw();
  });
  $('pa').after(removePl);
  watch($('list'), () => {
    delete removePl.dataset.sure;
    removePl.textContent = 'Hapus playlist ini';
    if (view !== 'lib') return;
    const list = items();
    [...$('list').children].forEach((li, i) => {
      const del = li.querySelector('option[value=del]');
      if (del && list[i] && list[i].src) del.remove();
    });
  });

  const spot = el('section');
  spot.id = 'spot';
  spot.hidden = true;
  $('list').before(spot);
  const closeSpot = () => { spot.hidden = true; spot.replaceChildren(); };
  const openSpot = path => {
    stopAll();
    const f = el('iframe');
    f.src = 'https://open.spotify.com/embed/' + path;
    f.title = 'Pemutar Spotify';
    f.allow = 'autoplay; encrypted-media';
    spot.replaceChildren(el('button', 'Tutup Spotify', closeSpot), f);
    spot.hidden = false;
    spot.scrollIntoView();
  };
  watch($('now'), () => { if (cur) closeSpot(); });

  const sheet = el('dialog');
  document.body.append(sheet);
  const open = (title, ...nodes) => {
    sheet.replaceChildren(el('h2', title), ...nodes, el('button', 'Kembali', () => (title === 'Menu' ? sheet.close() : menu())));
    if (!sheet.open) sheet.showModal();
  };
  const grid = nodes => { const g = el('div'); g.className = 'grid'; g.append(...nodes); return g; };

  const themes = { Arang: '', Kertas: 'kertas', Laut: 'laut', Hutan: 'hutan', Plum: 'plum', 'Hitam pekat': 'hitam' };
  const setTheme = t => { document.documentElement.dataset.theme = t; write('theme', t); };
  setTheme(read('theme', ''));

  const spotify = () => {
    const saved = read('spot', []);
    const input = field('Tempel link playlist, album, atau lagu Spotify');
    input.style.width = '100%';
    const add = el('button', 'Buka dan simpan', () => {
      const m = input.value.match(/(playlist|album|track)\/([A-Za-z0-9]+)/);
      if (!m) { input.value = ''; input.placeholder = 'Link tidak dikenali. Salin dari menu Bagikan.'; return; }
      const path = m[1] + '/' + m[2];
      if (!saved.some(x => x.path === path)) {
        saved.push({ path, name: (m[1] === 'playlist' ? 'Playlist ' : m[1] === 'album' ? 'Album ' : 'Lagu ') + (saved.length + 1) });
        write('spot', saved);
      }
      sheet.close();
      openSpot(path);
    });
    open('Spotify', el('p', 'Diputar oleh pemutar resmi Spotify. Tanpa login, biasanya hanya cuplikan.'), input, add,
      grid(saved.map(x => el('button', x.name, () => { sheet.close(); openSpot(x.path); }))));
  };

  const statsView = () => {
    const box = el('div');
    box.className = 'stats';
    [['Beruntun', alive() ? stats.streak : 0], ['Terbaik', stats.best], ['Diputar', stats.plays]].forEach(([name, value]) => {
      const c = el('div', name);
      c.prepend(el('b', String(value)));
      box.append(c);
    });
    const recent = history.slice(0, 10).map(s => el('button', s.t.slice(0, 40), () => { sheet.close(); queue = history.slice(); load(queue.find(x => key(x) === key(s))); }));
    open('Statistik', box, el('h3', 'Terakhir diputar'), grid(recent));
  };

  const backup = () => {
    const box = el('textarea');
    box.rows = 6;
    box.style.width = '100%';
    box.setAttribute('aria-label', 'Data cadangan');
    const keys = ['pl', 'au', 'spot', 'stats', 'history', 'theme'];
    open('Cadangan', el('p', 'Salin teks ini untuk disimpan, atau tempel cadangan lama lalu pulihkan. File lagu tidak ikut.'), box,
      grid([
        el('button', 'Buat cadangan', () => { box.value = JSON.stringify(Object.fromEntries(keys.map(k => [k, read(k, null)]))); box.select(); }),
        el('button', 'Pulihkan', () => {
          try {
            const data = JSON.parse(box.value);
            keys.forEach(k => { if (data[k]) write(k, data[k]); });
            location.reload();
          } catch (e) { box.value = 'Teks cadangan tidak valid.'; }
        })
      ]));
  };

  const menu = () => open('Menu', el('h3', 'Tema'), grid(Object.keys(themes).map(n => el('button', n, () => setTheme(themes[n])))),
    el('h3', 'Lainnya'), grid([el('button', 'Playlist Spotify', spotify), el('button', 'Statistik dan streak', statsView), el('button', 'Cadangkan data', backup)]));
  const button = el('button', 'Menu', menu);
  button.id = 'menu';
  $('disc').before(button);
})();
