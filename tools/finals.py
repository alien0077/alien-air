from regions import *
extra={}
with ThreadPoolExecutor(3) as pool:
 for r in [rows[1]]+json.load(open('airports.json')):
  k,_,_,_,lat,lon,hdg,*_=r
  x,y=project(lat,lon)
  step=40030173.59*math.cos(math.radians(lat))/16384
  d=(6000 if k=='tpe' else -6100)/step
  x0,y0=round(x+d*math.sin(math.radians(hdg))-1.5),round(y-d*math.cos(math.radians(hdg))-1.5)
  tiles=list(pool.map(fetch,[('jpg',x0+i%3,y0+i//3) for i in range(9)]))
  if all(tiles):
   im=Image.new('RGB',(768,768))
   for i,t in enumerate(tiles):im.paste(Image.open(t),(i%3*256,i//3*256))
   im.save(base/(k+'-path.jpg'),quality=92)
   extra[k]=[(x0-x)*step,(y0-y)*step,step*3]
   print(k,flush=True)
head=''.join(f"import {k} from './assets/city/{k}-path.jpg'\n" for k in extra)
Path('finals.js').write_text(head+'export const finals={'+','.join(k+':['+k+','+json.dumps(v)+']' for k,v in extra.items())+'}\n')
