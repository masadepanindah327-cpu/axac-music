(() => {
  const clock = document.createElement('small');
  clock.style.cssText = 'display:flex;justify-content:space-between;font-variant-numeric:tabular-nums';
  const now = document.createElement('span'), total = document.createElement('span');
  clock.append(now, total);
  $('seek').after(clock);
  const fmt = s => {
    if (!s || !isFinite(s)) return '0:00';
    const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), sec = String(Math.floor(s % 60)).padStart(2, '0');
    return h ? h + ':' + String(m).padStart(2, '0') + ':' + sec : m + ':' + sec;
  };
  setInterval(() => {
    now.textContent = fmt(cur ? time() : 0);
    total.textContent = fmt(cur ? dur() : 0);
  }, 500);

  let timer, until = 0;
  const sleep = document.createElement('button');
  sleep.textContent = 'Timer tidur: mati';
  const steps = [0, 15, 30, 60];
  let at = 0;
  sleep.onclick = () => {
    at = (at + 1) % steps.length;
    clearTimeout(timer);
    const min = steps[at];
    sleep.textContent = 'Timer tidur: ' + (min ? min + ' menit' : 'mati');
    until = min ? Date.now() + min * 60000 : 0;
    if (min) timer = setTimeout(() => {
      a.pause();
      if (ytReady) yt.pauseVideo();
      at = 0;
      sleep.textContent = 'Timer tidur: mati';
    }, min * 60000);
  };
  $('chips').append(sleep);

  const resume = document.createElement('button');
  let last = null;
  try { last = JSON.parse(localStorage.getItem('last')); } catch (e) {}
  if (last && (last.yt || last.src)) {
    resume.textContent = 'Lanjutkan: ' + last.t;
    resume.style.cssText = 'width:100%;text-align:left;margin:4px 0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis';
    resume.onclick = () => {
      queue = [last];
      load(last);
      resume.remove();
    };
    document.querySelector('nav').before(resume);
  }
  new MutationObserver(() => {
    if (!cur) return;
    resume.remove();
    if (cur.yt || cur.src) try { localStorage.setItem('last', JSON.stringify(cur)); } catch (e) {}
  }).observe($('now'), { childList: true });

  $('ytclose').textContent = 'Hentikan dan tutup video';
  const state = () => {
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = a.paused ? 'paused' : 'playing';
  };
  a.addEventListener('play', state);
  a.addEventListener('pause', state);
})();
