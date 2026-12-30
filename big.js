(() => {
  const el = (tag, text, fn) => {
    const e = document.createElement(tag);
    if (text) e.textContent = text;
    if (fn) e.onclick = fn;
    return e;
  };
  const decode = list => list.map(s => ({ ...s, t: dec(s.t) }));
  const request = async (q, page) => {
    const p = new URLSearchParams();
    if (q) p.set('q', q);
    if (page) p.set('page', page);
    const r = await fetch('/api/yt?' + p);
    if (!r.ok) throw 0;
    return { list: decode(await r.json()), next: r.headers.get('X-Next') };
  };
  const search = q => {
    document.querySelector('[data-v=find]').click();
    $('q').value = q;
    $('f').requestSubmit();
  };

  const shelves = el('div');
  shelves.id = 'shelves';
  const trend = el('h2', 'Sedang tren di Indonesia');
  trend.id = 'trendh';
  $('list').before(shelves, trend);

  const names = {
    'Pop Indonesia': 'lagu pop indonesia official',
    'Galau': 'lagu galau indonesia official',
    'Dangdut koplo': 'dangdut koplo terbaru',
    'Hits Barat': 'top pop hits official music video',
    'K-pop': 'kpop official mv',
    'Lagu anime': 'anime opening official',
    'Indie Indonesia': 'indie indonesia official',
    'Nostalgia 2000an': 'lagu indonesia 2000an official',
    'Religi': 'lagu religi terbaik',
    'Santai dan lofi': 'lofi chill songs'
  };
  const render = (row, list) => row.replaceChildren(...list.slice(0, 20).map(s => {
    const img = el('img');
    img.src = s.img;
    img.alt = '';
    img.loading = 'lazy';
    const b = el('button', '', () => { queue = list; load(s); });
    b.append(img, el('b', s.t), el('small', s.a));
    return b;
  }));
  const fill = async (row, q) => {
    const store = 'rak:' + q;
    try {
      const saved = JSON.parse(localStorage.getItem(store));
      if (saved && Date.now() - saved.at < 432e5) return render(row, saved.list);
    } catch (e) {}
    row.replaceChildren(el('p', 'Memuat lagu…'));
    try {
      const { list } = await request(q);
      render(row, list);
      try { localStorage.setItem(store, JSON.stringify({ at: Date.now(), list })); } catch (e) {}
    } catch (e) {
      row.replaceChildren(el('button', 'Gagal memuat, mungkin kuota harian habis. Tekan untuk coba lagi.', () => fill(row, q)));
    }
  };
  const seen = new IntersectionObserver(entries => entries.forEach(x => {
    if (!x.isIntersecting) return;
    seen.unobserve(x.target);
    fill(x.target, x.target.dataset.q);
  }), { rootMargin: '150px' });
  Object.entries(names).forEach(([name, q]) => {
    const section = el('section');
    section.className = 'shelf';
    const head = el('h2', name);
    head.append(el('button', 'Semua', () => search(q)));
    const row = el('div');
    row.className = 'cards';
    row.dataset.q = q;
    section.append(head, row);
    shelves.append(section);
    seen.observe(row);
  });

  const tokens = {};
  const context = () => {
    if (view === 'home') return '';
    const indie = [...document.querySelectorAll('nav button')].some(b => b.textContent === 'Indie' && b.hasAttribute('aria-current'));
    return view === 'find' && !indie && found.length && found[0].yt ? $('q').value.trim() : null;
  };
  const more = el('button', 'Muat lebih banyak lagu', async () => {
    const q = context();
    if (q === null) return;
    more.disabled = true;
    more.textContent = 'Memuat…';
    try {
      if (tokens[q] === undefined) tokens[q] = (await request(q)).next;
      if (!tokens[q]) say('Sudah sampai lagu terakhir.');
      else {
        const { list, next } = await request(q, tokens[q]);
        tokens[q] = next;
        const target = q ? found : home;
        const have = new Set(target.map(x => x.yt));
        target.push(...list.filter(x => !have.has(x.yt)));
        draw();
      }
    } catch (e) {
      say('Gagal memuat. Coba lagi nanti.');
    }
    more.disabled = false;
    more.textContent = 'Muat lebih banyak lagu';
  });
  more.id = 'loadmore';
  $('list').after(more);
  const toggle = () => { more.hidden = context() === null || !$('list').children.length; };
  new MutationObserver(toggle).observe($('list'), { childList: true });
  document.querySelectorAll('nav button').forEach(b => b.addEventListener('click', toggle));
  $('f').addEventListener('submit', () => { delete tokens[$('q').value.trim()]; });
  toggle();

  const sheet = el('dialog');
  document.body.append(sheet);
  const showQueue = () => {
    const box = el('div');
    box.className = 'queue';
    queue.forEach(s => {
      const b = el('button', s.t, () => { sheet.close(); load(s); });
      if (cur && key(s) === key(cur)) b.setAttribute('aria-current', 'true');
      box.append(b);
    });
    if (!queue.length) box.append(el('p', 'Antrian kosong. Putar lagu dari daftar mana pun.'));
    sheet.replaceChildren(el('h2', 'Antrian'), box, el('button', 'Tutup', () => sheet.close()));
    sheet.showModal();
  };
  $('xtra').append(el('button', 'Antrian', showQueue), el('button', 'Lagu artis ini', () => {
    if (!cur || !cur.a) return say('Putar lagu dulu.');
    if (document.body.classList.contains('open')) $('expand').click();
    search(cur.a.replace(/- Topic|VEVO/gi, '').trim());
  }));
  $('xtra').style.flexWrap = 'wrap';
})();
