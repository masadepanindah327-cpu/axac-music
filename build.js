const fs = require('fs');
const icon = require('./icons.js');
fs.mkdirSync('public', { recursive: true });
const css = ['ui.css', 'fx.css', 'bg.css', 'more.css', 'look.css', 'big.css', 'app.css'];
const js = ['ui.js', 'fx.js', 'bg.js', 'detail.js', 'more.js', 'look.js', 'source.js', 'big.js', 'app.js'];
const head = '<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="logo.svg"><link rel="apple-touch-icon" href="icon-192.png"><meta name="theme-color" content="#12100f">';
const h = fs.readFileSync('index.html', 'utf8')
  .replace('</head>', head + css.map(f => '<link rel="stylesheet" href="' + f + '">').join('') + '</head>')
  .replace('</body>', js.map(f => '<script src="' + f + '"></script>').join('') + '</body>');
fs.writeFileSync('public/index.html', h);
for (const f of [...css, ...js, 'sw.js', 'manifest.webmanifest', 'logo.svg']) fs.copyFileSync(f, 'public/' + f);
icon(192, 'public/icon-192.png');
icon(512, 'public/icon-512.png');
