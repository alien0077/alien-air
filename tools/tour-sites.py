"""Limit new scenery requests to the curated sightseeing areas."""
import regions,terrain,json,requests
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
rows=json.loads(Path('assets/tour-sites.json').read_text())
r=requests.get('https://tiles.openfreemap.org/planet',timeout=20)
r.raise_for_status()
regions.template=r.json()['tiles'][0]
assert regions.template.startswith('https://tiles.openfreemap.org/planet/')
with ThreadPoolExecutor(3) as pool:
 for row in rows:
  key=row[0]
  regions.rows=[row]
  regions.main()
  meta=terrain.build(row,pool)
  p=Path('assets/terrain.json')
  data=json.loads(p.read_text())
  data[key]=meta
  p.write_text(json.dumps(data))
