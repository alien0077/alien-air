"""ODbL taxi centre lines. The last lead-in and stand IDs are simulated."""
import json,math,heapq
from collections import defaultdict
from pathlib import Path
fields=json.load(open('assets/tour-fields.json'))
dist=math.dist
def inside(p,ring):
 x,y=p
 return sum((a[1]>y)!=(b[1]>y) and x<a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]) for a,b in zip(ring,ring[1:]))%2
def route(row):
 key=row[0];angle=math.radians(row[6]);sn,cs=math.sin(angle),math.cos(angle)
 def uv(p):return p[0]*sn-p[1]*cs,p[0]*cs+p[1]*sn
 graph=defaultdict(dict);bays=[];term=[]
 for kind,name,w,h,points in fields[key]:
  if kind=='terminal':term.append(points)
  if kind=='apron':
   xs,ys=zip(*points)
   bays.append((min(xs),max(xs),min(ys),max(ys),points))
  if kind=='taxiway':
   for a,b in zip(points,points[1:]):
    a,b=tuple(a),tuple(b)
    if a!=b:graph[a][b]=graph[b][a]=name
 # AMS map ends at the edge of the western taxi network. This link is fictional.
 if key=='ams':
  a,b=(1647,767.5),(2363,710)
  graph[a][b]=graph[b][a]='SIM'
 # Tile boundaries may split taxiways. Connect close endpoints only.
 for limit in ([4,22,60,130] if key=='ams' else [4,22]):
  ends=[a for a in graph if len(graph[a])==1]
  for a in ends:
   for b in graph:
    if a!=b and abs(b[0]-a[0])<limit and dist(a,b)<limit and b not in graph[a]:
     graph[a][b]=graph[b][a]=''
  queue=[]
  for p in graph:
   along,cross=uv(p)
   if min(row[8]-350,1750)<along<row[8]+20 and abs(cross)<max(28,limit):
    heapq.heappush(queue,(abs(along-2190)*.75+abs(cross)*5,p,None))
  parent={};picks=[]
  while queue:
   cost,p,prev=heapq.heappop(queue)
   if p in parent:continue
   parent[p]=prev
   for q in graph[p]:
    if q not in parent and abs(uv(q)[1])>17:heapq.heappush(queue,(cost+dist(p,q),q,p))
   if not prev or abs(uv(p)[1])<140:continue
   if key=='ams' and p==(2363,710):picks.append((0,p,(2465,702)))
   for x0,x1,z0,z1,area in bays:
    if not (x0-105<p[0]<x1+105 and z0-105<p[1]<z1+105):continue
    bearing=math.atan2(p[1]-prev[1],p[0]-prev[0])
    for turn in [0,45,-45,75,-75,90,-90]:
     a=bearing+math.radians(turn);dx,dz=math.cos(a),math.sin(a)
     def point(t,w=0):return (round(p[0]+t*dx-w*dz,1),round(p[1]+t*dz+w*dx,1))
     end=point(102)
     if not(x0<end[0]<x1 and z0<end[1]<z1):continue
     if not all(inside(point(l),area) for l in (65,83,102)):continue
     if any(inside(point(l),r) for r in term if abs(r[0][0]-p[0])<1500 and abs(r[0][1]-p[1])<1500 for l in [70,102,117]):continue
     clearance=sum(inside(point(70,i),area) for i in (-38,-20,20,38))
     near=min((dist(end,b) for r in term for b in r),default=180)
     score=abs(near-40)*2+abs(cost-1850)*.14+abs(turn-0)*.84+(4-clearance)*80
     picks.append((score,p,end))
  if picks:
   _,start,end=min(picks);p=start;road=[];names=[]
   while p:
    road.append(p)
    if parent[p]:
     ref=graph[p][parent[p]]
     if ref and names[-1:]!=[ref]:names.append(ref)
    p=parent[p]
   print(key,'exit',round(uv(road[-1])[0]),'snap',limit,'length',round(sum(dist(a,b) for a,b in zip(road,road[1:]))),'lead',start,end)
   return dict(stand=key.upper()+'-S1',simulated=True,road=road[::-1],park=[start,end],names=names[::-1])
 print(key,'NO ROUTE',len(parent),len(graph))
rows=json.load(open('assets/tour-ports.json'))
routes={r[0]:route(r) for r in rows}
if not all(routes.values()):raise SystemExit(1)
Path('assets/arrival-roads.json').write_text(json.dumps(routes,separators=(',',':')))
