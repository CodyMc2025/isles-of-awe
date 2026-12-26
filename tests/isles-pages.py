"""Check the static game locally, optionally comparing each file with a Pages release."""
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
from pathlib import Path
import re
import sys
from urllib.parse import urljoin, urlsplit
from urllib.request import urlopen

root = Path(__file__).resolve().parents[1]
site = sys.argv[1] if len(sys.argv) > 1 else None
if site and not site.endswith('/'):
    raise ValueError('Include the final slash in the Pages URL')
files = set()


def add(base, ref):
    if ref.startswith('#'):
        return
    url = urlsplit(ref)
    if url.scheme or url.netloc or ref.startswith('/'):
        raise ValueError(f'Expected a relative path in {base}: {ref}')
    path = (base.parent / url.path).resolve()
    if not path.is_relative_to(root) or not path.is_file():
        raise ValueError(f'Missing file or escaped game root: {ref}')
    files.add(path.relative_to(root).as_posix())


class Links(HTMLParser):
    def handle_starttag(self, tag, attrs):
        for attr, value in attrs:
            if attr in ('src', 'href') or (attr == 'content' and dict(attrs).get('property') == 'og:image'):
                add(self.page, value)


for name in ('index.html', 'classic.html', 'guide.html', 'hand/index.html'):
    files.add(name)
    parser = Links()
    parser.page = root / name
    parser.feed(parser.page.read_text())
    parser.close()
for name in sorted(files):
    if name.endswith('.css'):
        for ref in re.findall(r'''url\(['"]?([^'")]+)''', (root / name).read_text()):
            add(root / name, ref)
assert {'preview.png', 'src/isles/powers.js', 'assets/vendor/three.min.js'} <= files
print(f'{len(files)} game files resolved under the project root.')


def compare(name):
    url = urljoin(site, name)
    with urlopen(url, timeout=30) as response:
        if response.status != 200 or response.read() != (root / (name or 'index.html')).read_bytes():
            raise ValueError(f'Unexpected response from {url}')


if site:
    with ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(compare, ['', *sorted(files)]))
    print('Pages root and all game files match the local release byte for byte.')
