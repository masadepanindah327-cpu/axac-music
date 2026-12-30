(() => {
  const root = document.documentElement;
  const meta = document.querySelector('meta[name=theme-color]');
  const paint = () => { meta.content = getComputedStyle(root).getPropertyValue('--bg').trim(); };
  new MutationObserver(paint).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  paint();

  const set = name => {
    root.dataset.theme = name;
    try { localStorage.setItem('theme', JSON.stringify(name)); } catch (e) {}
  };
  const extra = { Terang: 'terang', Mawar: 'mawar', Mint: 'mint', Senja: 'senja', Kopi: 'kopi', Neon: 'neon' };
  const addThemes = sheet => {
    const title = sheet.querySelector('h2');
    const grid = sheet.querySelector('.grid');
    if (!title || title.textContent !== 'Menu' || !grid) return;
    Object.entries(extra).forEach(([label, name]) => {
      const b = document.createElement('button');
      b.textContent = label;
      b.onclick = () => set(name);
      grid.append(b);
    });
  };
  document.querySelectorAll('dialog').forEach(sheet => new MutationObserver(() => addThemes(sheet)).observe(sheet, { childList: true }));

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
  addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    const b = document.createElement('button');
    b.id = 'install';
    b.textContent = 'Pasang aplikasi Axac Musik';
    b.onclick = () => { b.remove(); event.prompt(); };
    $('chips').before(b);
  });
})();
