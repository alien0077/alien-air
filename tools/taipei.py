"""Build the Taipei 101 patch alone. No API keys or commercial tiles."""
import regions,terrain,json,requests
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
row=['taipei','臺北','台灣','台北 101',25.034,121.5645,62,1050]
r=requests.get('https://tiles.openfreemap.org/planet',timeout=20)
r.raise_for_status()
regions.template=r.json()['tiles'][0]
assert regions.template.startswith('https://tiles.openfreemap.org/planet/')
regions.rows=[row]
regions.main()
with ThreadPoolExecutor(3) as pool:
 meta=terrain.build(row,pool)
p=Path('assets/terrain.json')
data=json.loads(p.read_text())
data[row[0]]=meta
p.write_text(json.dumps(data))
