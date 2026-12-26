"""Copy only the playable public assets to a dedicated static directory."""
import csv
import hashlib
from pathlib import Path
from shutil import copyfile

root = Path(__file__).resolve().parents[1]
target = root / 'dist/public-demo/dist'
target.mkdir(parents=True, exist_ok=True)

def publish(name, dest=None):
    output = target / (dest or name)
    output.parent.mkdir(exist_ok=True, parents=True)
    copyfile(root / name, output)

with (root / 'assets/credits.csv').open(newline='') as rows:
    credits = {row['game_path']: row for row in csv.DictReader(rows)}

for name in ['assets/vendor/three.min.js', 'assets/fonts/barlow-latin-700-normal.woff2',
             'assets/isles/miracles.png', 'assets/isles/legends.png']:
    row = credits[name]
    if hashlib.sha256((root / name).read_bytes()).hexdigest() != row['game_sha256']:
        raise ValueError(name)
    publish(name)
    publish(row['notice_path'])

for name in ('powers', 'saga', 'story', 'worship', 'creatures', 'sacred', 'world', 'tides', 'game'):
    publish('src/isles/' + name + '.js', name + '.js')
publish('docs/screenshots/two-shores.png','preview.png')
for name in ['index.html', 'sky.css']:
    source = (root / 'src/isles' / name).read_text()
    text = source.replace('../../assets/', 'assets/')
    if name == 'index.html':
        text = text.replace('</head>', '''<meta name="description" content="Play Isles of Awe. Rule two continents with miracles and curses, heal villagers, raise rival temples and reincarnate heroes.">
<meta property="og:title" content="Isles of Awe">
<meta property="og:description" content="Two continents, one miracle a year. Which prayer will you answer?">
<meta property="og:image" content="/preview.png">
<link rel="alternate" type="text/html" href="guide.html" title="Game overview and gameplay image">
</head>''')
        text = text.replace('<noscript>This game needs JavaScript and WebGL.</noscript>', '''<noscript>
<style>main,#sea{display:none}article{max-width:960px;margin:2rem auto;padding:1rem}img{max-width:100%}a{color:#ffd47b}</style>
<article><h1>Isles of Awe</h1><p>Enable JavaScript to play this 3D god game. You have one miracle per year to shape two rival tribes.</p>
<img src="preview.png" alt="A gold temple on Honeybank and a dark temple on Pinewatch with a kraken in the strait">
<p><a href="guide.html">Read the guide and explore the powers</a></p></article>
</noscript>''')
    (target / name).write_text(text)

publish('src/isles/guide.html','guide.html')
print('Staged', sum(p.is_file() for p in target.rglob('*')), 'public files')
