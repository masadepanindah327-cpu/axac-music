module.exports = async (req, res) => {
  const key = process.env.YT_API_KEY;
  if (!key) return res.status(503).json({ error: 'nokey' });
  const q = String(req.query.q || '').slice(0, 100);
  const page = String(req.query.page || '').slice(0, 80);
  const p = new URLSearchParams({ part: 'snippet', maxResults: '50', key, videoCategoryId: '10' });
  if (page) p.set('pageToken', page);
  if (q) { p.set('q', q); p.set('type', 'video'); p.set('videoEmbeddable', 'true'); }
  else { p.set('chart', 'mostPopular'); p.set('regionCode', 'ID'); }
  const r = await fetch('https://www.googleapis.com/youtube/v3/' + (q ? 'search' : 'videos') + '?' + p);
  if (!r.ok) return res.status(502).json({ error: 'youtube' });
  const d = await r.json();
  res.setHeader('Cache-Control', 'public, s-maxage=43200, max-age=3600');
  res.setHeader('X-Next', d.nextPageToken || '');
  res.json((d.items || []).map(x => ({ yt: x.id.videoId || x.id, t: x.snippet.title, a: x.snippet.channelTitle, img: x.snippet.thumbnails.medium.url })));
};
