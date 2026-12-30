(() => {
  const h1 = document.querySelector('h1');
  const hero = document.createElement('div');
  hero.id = 'hero';
  const hour = new Date().getHours();
  const hi = hour < 11 ? 'Selamat pagi' : hour < 15 ? 'Selamat siang' : hour < 18 ? 'Selamat sore' : 'Selamat malam';
  hero.innerHTML = '<div><p></p></div><div id="disc" aria-hidden="true"></div>';
  h1.before(hero);
  hero.firstChild.prepend(h1);
  hero.querySelector('p').textContent = hi + '. Mau dengar apa?';

  const chips = document.createElement('div');
  chips.id = 'chips';
  ['Pop Indonesia', 'Lagu galau', 'Santai', 'Semangat', 'Dangdut koplo', 'Indie Indonesia'].forEach(name => {
    const b = document.createElement('button');
    b.textContent = name;
    b.onclick = () => {
      document.querySelector('[data-v=find]').click();
      $('q').value = name;
      $('f').requestSubmit();
    };
    chips.append(b);
  });
  document.querySelector('nav').before(chips);

  const sk = document.createElement('div');
  sk.id = 'sk';
  sk.innerHTML = '<i></i><i></i><i></i><i></i>';
  $('list').before(sk);

  const mark = () => {
    document.body.dataset.v = view;
    [...$('list').children].forEach((li, i) => {
      li.style.setProperty('--i', Math.min(i, 10));
      const title = li.querySelector('b');
      li.classList.toggle('now', !!cur && title.textContent === cur.t);
    });
  };
  const watch = (el, fn) => new MutationObserver(fn).observe(el, { childList: true, characterData: true, subtree: true });
  watch($('list'), mark);
  watch($('now'), mark);
  watch($('play'), () => document.body.classList.toggle('playing', $('play').textContent === 'Jeda'));
  const loading = () => document.body.classList.toggle('loading', $('msg').textContent.startsWith('Memuat'));
  watch($('msg'), loading);
  loading();
  mark();
})();
