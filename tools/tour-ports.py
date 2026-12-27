import sys,regions,terrain,json,requests
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
rows=json.loads(Path('assets/tour-ports.json').read_text())
tiles=json.loads(Path('/private/tmp/alien-air-ref/tour-port-tiles.json').read_text())
r=requests.get('https://tiles.openfreemap.org/planet',timeout=20)
r.raise_for_status()
regions.template=r.json()['tiles'][0]
assert regions.template.startswith('https://tiles.openfreemap.org/planet/')
with ThreadPoolExecutor(3) as pool:
 for row in rows[int(sys.argv[1]) if len(sys.argv)>1 else 0:]:
  key=row[0]
  jobs=[('pbf',x,y) for x,y in tiles[key]]
  result=list(pool.map(regions.fetch,jobs))
  print(key,sum(bool(v) for v in result),len(jobs),flush=True)
  meta=terrain.build(row,pool)
  p=Path('assets/terrain.json')
  table=json.loads(p.read_text())
  table[key]=meta
  p.write_text(json.dumps(table))
