(() => {
  const foot = document.querySelector('footer');
  const ctl = $('play').parentElement;
  ctl.id = 'ctl';
  $('fav').parentElement.id = 'xtra';

  const expand = document.createElement('button');
  expand.id = 'expand';
  const label = () => {
    const on = document.body.classList.contains('open');
    expand.textContent = on ? '⌄' : '⌃';
    expand.setAttribute('aria-label', on ? 'Kecilkan pemutar' : 'Perbesar pemutar');
  };
  const set = on => {
    document.body.classList.toggle('open', on);
    label();
  };
  const close = () => {
    if (history.state && history.state.player) history.back();
    else set(false);
  };
  const openPlayer = () => {
    history.pushState({ player: true }, '');
    set(true);
  };
  expand.onclick = () => document.body.classList.contains('open') ? close() : openPlayer();
  $('nowrow').prepend(expand);
  $('now').onclick = () => { if (!document.body.classList.contains('open') && cur) openPlayer(); };
  addEventListener('popstate', () => set(false));
  addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('open')) close(); });
  label();

  const fit = () => {
    if (document.body.classList.contains('open')) return;
    const gap = innerHeight - foot.getBoundingClientRect().top + 16;
    document.body.style.setProperty('--pb', gap + 'px');
  };
  if ('ResizeObserver' in window) new ResizeObserver(fit).observe(foot);
  addEventListener('resize', fit);
  fit();

  document.querySelectorAll('nav button').forEach(b => b.addEventListener('click', () => scrollTo(0, 0)));
  addEventListener('play', () => { a.webkitPreservesPitch = a.preservesPitch; }, true);
})();
