(() => {
  const el = (tag, text, fn) => {
    const e = document.createElement(tag);
    if (text) e.textContent = text;
    if (fn) e.onclick = fn;
    return e;
  };
  const sheet = document.createElement('dialog');
  document.body.append(sheet);
  const open = (title, ...nodes) => {
    sheet.replaceChildren(el('h2', title), ...nodes, el('button', 'Tutup', () => sheet.close()));
    if (!sheet.open) sheet.showModal();
  };
  const grid = nodes => {
    const g = el('div');
    g.className = 'grid';
    g.append(...nodes);
    return g;
  };

  const put = (p, song) => {
    if (!p.songs.some(x => key(x) === key(song))) p.songs.push(song.yt ? song : { id: song.id });
    save();
    options($('pl').value);
    sheet.close();
    say('Masuk ke playlist ' + p.name);
  };
  const choose = song => {
    const input = el('input');
    input.type = 'text';
    input.placeholder = 'Nama playlist baru';
    input.setAttribute('aria-label', input.placeholder);
    const create = el('button', 'Buat dan simpan', () => {
      const name = input.value.trim();
      if (!name) return input.focus();
      const p = { name, songs: [] };
      pls.push(p);
      put(p, song);
    });
    const row = el('div');
    row.className = 'row';
    row.append(input, create);
    open('Simpan ke playlist', grid(pls.map(p => el('button', p.name, () => put(p, song)))), row);
  };
  const addButtons = () => {
    const list = items();
    [...$('list').children].forEach((li, i) => {
      if (li.querySelector('.add') || !list[i]) return;
      const b = el('button', '+', () => choose(list[i]));
      b.className = 'add';
      b.setAttribute('aria-label', 'Simpan ' + list[i].t + ' ke playlist');
      li.append(b);
    });
  };
  new MutationObserver(addButtons).observe($('list'), { childList: true });
  addButtons();

  const modes = {
    Normal: { rate: 1 },
    'Slowed + gema': { rate: 0.85, yt: 0.75, wet: 0.45 },
    Nightcore: { rate: 1.2, yt: 1.25 },
    'Gema aula': { rate: 1, wet: 0.6, file: true },
    'Bass nendang': { rate: 1, bass: 9, file: true },
    'Putar 8D': { rate: 1, pan: true, file: true }
  };
  let mode = 'Normal', wet, panner, depth;
  const chain = () => {
    if (wet || !ac || !bands.length) return;
    const out = bands[2];
    out.disconnect();
    panner = ac.createStereoPanner();
    panner.connect(ac.destination);
    const verb = ac.createConvolver();
    const len = ac.sampleRate * 2.5;
    const buf = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    }
    verb.buffer = buf;
    wet = ac.createGain();
    wet.gain.value = 0;
    out.connect(panner);
    out.connect(verb);
    verb.connect(wet);
    wet.connect(panner);
    const lfo = ac.createOscillator();
    depth = ac.createGain();
    depth.gain.value = 0;
    lfo.frequency.value = 0.12;
    lfo.connect(depth);
    depth.connect(panner.pan);
    lfo.start();
  };
  const apply = () => {
    const m = modes[mode];
    a.preservesPitch = m.rate === 1;
    a.defaultPlaybackRate = a.playbackRate = m.rate;
    chain();
    if (wet) {
      wet.gain.value = m.wet || 0;
      depth.gain.value = m.pan ? 1 : 0;
      bands[0].gain.value = m.bass || Number(document.querySelector('[data-eq="0"]').value);
    }
    if (ytReady && cur && cur.yt) yt.setPlaybackRate(m.yt || 1);
  };
  new MutationObserver(apply).observe($('now'), { childList: true });
  new MutationObserver(apply).observe($('play'), { childList: true });

  let sfx;
  const noise = (at, length, type, freq, vol) => {
    const buf = sfx.createBuffer(1, sfx.sampleRate * length, sfx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const s = sfx.createBufferSource(), f = sfx.createBiquadFilter(), g = sfx.createGain();
    s.buffer = buf; f.type = type; f.frequency.value = freq; g.gain.value = vol;
    s.connect(f); f.connect(g); g.connect(sfx.destination);
    s.start(sfx.currentTime + at);
  };
  const tone = (wave, from, to, length, at, vol) => {
    const o = sfx.createOscillator(), g = sfx.createGain(), t = sfx.currentTime + at;
    o.type = wave;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + length);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + length);
    o.connect(g); g.connect(sfx.destination);
    o.start(t); o.stop(t + length);
  };
  const pads = {
    Klakson: () => [0, 0.18, 0.36].forEach((t, i) => { const l = i === 2 ? 0.7 : 0.12; tone('sawtooth', 440, 430, l, t, 0.25); tone('sawtooth', 554, 545, l, t, 0.25); }),
    'Tepuk tangan': () => { for (let i = 0; i < 70; i++) noise(Math.random() * 1.6, 0.04, 'bandpass', 1500, 0.5); },
    'Drum roll': () => { for (let i = 0; i < 24; i++) noise(i * 0.05, 0.05, 'lowpass', 900, 0.2 + i / 40); noise(1.25, 0.8, 'highpass', 5000, 0.5); },
    Laser: () => tone('square', 1800, 120, 0.35, 0, 0.2)
  };
  const play = name => { sfx = sfx || new AudioContext(); sfx.resume(); pads[name](); };

  const panel = () => {
    const onYt = cur && cur.yt;
    const picks = Object.keys(modes).filter(n => !(onYt && modes[n].file)).map(n => {
      const b = el('button', n, () => { mode = n; apply(); panel(); });
      b.setAttribute('aria-pressed', n === mode);
      return b;
    });
    const note = el('p', onYt ? 'Lagu YouTube hanya bisa diubah kecepatannya. Gema, bass, dan 8D berlaku untuk file sendiri.' : 'Semua efek berlaku untuk file sendiri.');
    open('Efek suara', grid(picks), note, el('h3', 'Tombol seru'), grid(Object.keys(pads).map(n => el('button', n, () => play(n)))));
  };
  const fxb = el('button', 'Efek suara', panel);
  fxb.id = 'fxb';
  $('shuf').after(fxb);
})();
