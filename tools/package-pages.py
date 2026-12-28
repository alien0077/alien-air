"""Bundle an allowlisted, self-contained Pages tree. Never upload anything."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from hashlib import sha256
from gzip import decompress
import re
import json

root = Path(__file__).resolve().parent.parent
site = root / 'docs'
bundle = root / 'preview' / 'Alien-Air-Pages.zip'
bundle.parent.mkdir(exist_ok=True)
js = (site / 'sim.js').read_text()
html = (site / 'index.html').read_text()
names = {'index.html', 'flight.css', 'sim.js', 'LICENSES.txt', '.nojekyll'}
for file in ['flight.css', 'sim.js']:
    version = sha256((site / file).read_bytes()).hexdigest()[:10]
    if file + '?v=' + version not in html:
        raise ValueError('Stale entry point for ' + file)
assets = set(re.findall(r'"(?:\./)?((?:maps|media)/[a-zA-Z0-9_.-]+\.(?:jpg|gz|bin|webp|mp3))"', js))
names.update(assets)
# Dynamic GLTFLoader URLs are assembled by the fleet and landmark selectors.
models = json.loads((root / 'assets/scene-models.json').read_text())
paths = ['glb/' + item for item in models['fleet']]
paths += ['glb/landmarks/' + item + '.glb' for item in models['landmarks']]
for name in set(paths):
    if not re.fullmatch(r'glb/(?:landmarks/)?[a-z0-9_-]+\.glb', name):
        raise ValueError(name)
    if (root / 'assets' / name).read_bytes() != (site / name).read_bytes():
        raise ValueError('Stale model ' + name)
    names.add(name)
for ext in ['.webp', '.mp3', '.jpg']:
    if not any(a.startswith('media/') and a.endswith(ext) for a in assets):
        raise ValueError('No bundled media for ' + ext)
for key in ['height-', 'field-', 'city-']:
    actual = sum(name.startswith('maps/' + key) for name in assets)
    expected = 33 if key == 'field-' else 54
    if actual != expected:
        raise ValueError(f'{key} {actual} of {expected}')
sizes = {}
for name in sorted(names):
    path = site / name
    if site not in path.resolve().parents or path.is_symlink():
        raise ValueError(name)
    data = path.read_bytes()
    sizes[name] = len(data)
    if name.startswith('maps/'):
        raw = decompress(data) if name.endswith('.gz') else data
        if not path.stem.endswith('-' + sha256(raw).hexdigest()[:10]):
            raise ValueError('Incorrect asset version ' + name)
        if name.startswith('maps/height-') and len(raw) != 513 * 513 * 2:
            raise ValueError(name)
        if name.startswith(('maps/field-', 'maps/airports-')):
            json.loads(raw)
        if name.startswith('maps/city-'):
            json.loads(decompress(raw))
unused = [str(p.relative_to(site)) for p in site.rglob('*')
          if p.is_file() and p.relative_to(site).as_posix() not in names]
print('Skipped unreferenced paths', unused)
print('Files', len(names), 'bytes', sum(sizes.values()), 'largest', max(sizes.values()))
with ZipFile(bundle, 'w', ZIP_DEFLATED) as z:
    for name in sorted(names):
        z.write(site / name, name)
with ZipFile(bundle) as z:
    if z.testzip() or set(z.namelist()) != names:
        raise ValueError('Archive invalid')
print(bundle.name, bundle.stat().st_size, 'bytes verified')
