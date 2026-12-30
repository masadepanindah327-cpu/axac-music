(() => {
  const tab = [...document.querySelectorAll('nav button')].find(b => b.textContent === 'Latar');
  tab.textContent = 'Indie';

  const real = window.fetch.bind(window);
  window.fetch = async (url, options) => {
    const r = await real(url, options);
    if (!String(url).startsWith('https://api.audius.co/v1/tracks/search') || !r.ok) return r;
    const body = await r.json();
    const words = new URL(url).searchParams.get('query').toLowerCase().split(/\s+/).filter(Boolean);
    const text = t => (t.title + ' ' + t.user.name).toLowerCase();
    const data = body.data
      .filter(t => words.every(w => text(t).includes(w)))
      .sort((x, y) => (y.user.is_verified - x.user.is_verified) || (y.play_count - x.play_count));
    return new Response(JSON.stringify({ data }), { status: 200 });
  };

  const note = document.createElement('div');
  const text = document.createElement('p');
  text.textContent = 'Indie berisi unggahan pengguna Audius, termasuk cover dan remix. Untuk rilisan asli, cari di YouTube.';
  const go = document.createElement('button');
  go.textContent = 'Cari versi asli di YouTube';
  go.onclick = () => {
    const q = $('q').value.trim();
    document.querySelector('[data-v=find]').click();
    if (!q) return $('q').focus();
    $('q').value = q;
    $('f').requestSubmit();
  };
  note.append(text, go);
  note.hidden = true;
  $('list').before(note);
  new MutationObserver(() => {
    note.hidden = !tab.hasAttribute('aria-current');
  }).observe(tab, { attributes: true });
})();
