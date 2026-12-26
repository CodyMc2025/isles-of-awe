"""Create a portable, offline edition of Isles of Awe from the local sources."""
import base64
import csv
import hashlib
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'src' / 'isles'
DEST = ROOT / 'dist' / 'Isles of Awe.html'


def build():
    with (ROOT / 'assets/credits.csv').open(newline='') as rows:
        credits = {row['game_path']: row for row in csv.DictReader(rows)}
    notices = []

    def asset(name):
        record = credits[name]
        data = (ROOT / name).read_bytes()
        if hashlib.sha256(data).hexdigest() != record['game_sha256']:
            raise ValueError(f'Unexpected change to {name}')
        notices.extend([record['original_path'], record['source_url'],
                        (ROOT / record['notice_path']).read_text()])
        return data

    page = (ROOT / 'classic.html').read_text()
    # The standalone file has no companion guide or preview.
    start = page.index('<noscript>')
    end = page.index('</noscript>') + len('</noscript>')
    page = page[:start] + '<noscript>This game needs JavaScript and WebGL.</noscript>' + page[end:]
    page = '\n'.join(line for line in page.splitlines()
                     if 'href="guide.html"' not in line and 'preview.png' not in line)
    font = 'assets/fonts/barlow-latin-700-normal.woff2'
    encoded = base64.b64encode(asset(font)).decode()
    css = (SOURCE / 'sky.css').read_text().replace('../../' + font, 'data:font/woff2;base64,' + encoded)
    for art in ['assets/isles/legends.png', 'assets/isles/miracles.png']:
        css = css.replace('../../' + art, 'data:image/png;base64,' + base64.b64encode(asset(art)).decode())
    page = page.replace('<link rel="stylesheet" href="src/isles/sky.css">', '<style>\n' + css + '\n</style>')
    for name in ['assets/vendor/three.min.js', 'powers.js', 'saga.js', 'worship.js', 'story.js', 'geography.js', 'creatures.js', 'sacred.js', 'tides.js', 'world.js', 'game.js']:
        if name.startswith('assets/'):
            js = asset(name).decode()
        else:
            name = 'src/isles/' + name
            js = (ROOT / name).read_text()
        if '</script' in js.lower():
            raise ValueError(f'Cannot inline {name}')
        page = page.replace(f'<script src="{name}"></script>', '<script>\n' + js + '\n</script>')
    notes = '\n'.join(notices)
    if '-->' in notes or any(x in page for x in ['<script src=', 'rel="stylesheet"', '../../assets/', '.local/']):
        raise ValueError('Check standalone assets and notices')
    page = page.replace('</body>', '<!-- Dependency notices\n' + notes + '\n-->\n</body>')
    DEST.parent.mkdir(exist_ok=True)
    DEST.write_text(page)
    print(DEST, DEST.stat().st_size, 'bytes')


if __name__ == '__main__':
    build()
