"""Copy only the playable public assets to a dedicated static directory."""
import csv
import hashlib
from pathlib import Path
from shutil import copyfile

root = Path(__file__).resolve().parents[1]
target = root / 'dist/public-demo/dist'
target.mkdir(parents=True, exist_ok=True)

def publish(name):
    output = target / name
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

for name in ('powers', 'saga', 'story', 'worship', 'geography', 'creatures', 'sacred', 'world', 'tides', 'game'):
    publish('src/isles/' + name + '.js')

for name in ('src/isles/sky.css', 'classic.html', 'guide.html', 'preview.png'):
    publish(name)
copyfile(root / 'classic.html', target / 'index.html')
print('Staged', sum(p.is_file() for p in target.rglob('*')), 'public files')
