const fs = require('fs');
fs.mkdirSync('public', { recursive: true });
const css = ['ui.css', 'fx.css', 'bg.css', 'more.css', 'look.css', 'big.css'], js = ['ui.js', 'fx.js', 'bg.js', 'detail.js', 'more.js', 'look.js', 'source.js', 'big.js'];
const h = fs.readFileSync('index.html', 'utf8')
  .replace('</head>', css.map(f => '<link rel="stylesheet" href="' + f + '">').join('') + '</head>')
  .replace('</body>', js.map(f => '<script src="' + f + '"></script>').join('') + '</body>');
fs.writeFileSync('public/index.html', h);
for (const f of [...css, ...js]) fs.copyFileSync(f, 'public/' + f);
