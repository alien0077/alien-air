"""Y-up surface helpers and export for the three landmark sculptures."""
from meshkit import assets, part, path, bpy, scene
from math import sin, cos, pi, sqrt, exp
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import json, struct

def ramp(a,b,x):
    t=max(0,min(1,(x-a)/(b-a)))
    return t*t*(3-2*t)

def profile(rows,t):
    """Linear between stations, including sharp changes in the silhouette."""
    for a,b in zip(rows,rows[1:]):
        if t<=b[0]:
            u=max(0,(t-a[0])/(b[0]-a[0]))
            return [x+(y-x)*u for x,y in zip(a[1:],b[1:])]
    return rows[-1][1:]

def surface(label,col,rows,closed=True,caps=True,smooth=True):
    n=len(rows[0])
    faces=[]
    for j in range(1,len(rows)):
        for i in range(n if closed else n-1):
            p=n*j+i
            q=n*j+(i+1)%n
            faces.append((p-n,q-n,q,p))
    if closed and caps:
        faces.extend([tuple(reversed(range(n))),tuple(range(n*(len(rows)-1),n*len(rows)))])
    part(label,col,[p for row in rows for p in row],faces,smooth)

def rings(name,col,steps,n,fn,**opts):
    surface(name,col,[[fn(t,2*pi*i/n) for i in range(n)] for t in steps],**opts)

def sweep(name,col,pts,n=10,aspect=1):
    """Varying radius along a path, with parallel transported cross sections."""
    rows=[]
    centers=[Vector(p[:3]) for p in pts]
    u=None
    for i,c in enumerate(centers):
        d=(centers[min(i+1,len(pts)-1)]-centers[max(0,i-1)]).normalized()
        if u is None:
            u=d.orthogonal().normalized()
        u=(u-u.dot(d)*d).normalized()
        v=d.cross(u)*aspect
        rows.append([tuple(c+pts[i][3]*(u*cos(2*pi*k/n)+v*sin(2*pi*k/n))) for k in range(n)])
    surface(name,col,rows)

def eyes(x,y,w,h):
    # Relief measured from the local face plane. Recess the socket around
    # an almond-shaped convex lid, with a separately cut upper crease.
    u=(abs(x)-w)/(.68*w)
    t=y/h
    arc=1-u*u
    inside=ramp(-.18,.2,arc)
    top=.55*arc-.06*u
    lid=inside*(.40*exp(-((t-top)/.17)**2)-.27*exp(-((t-top-.23)/.16)**2)
                +.22*exp(-((t+.35*arc)/.18)**2))
    return h*(lid+.98*exp(-1.6*u*u-3*t*t)-1.14*exp(-.75*u*u-.62*t*t)
              +.86*exp(-.44*u*u-((t-1.35+.4*u*u)/.64)**2))

def lips(x,y,w,h,curve):
    u=abs(x)/w
    t=(y-curve*u**2)/h
    arch=.45+.16*exp(-((u-.32)/.22)**2)
    return h*ramp(1.14,.5,u)*(.69*exp(-((t-arch)/.5)**2)+.83*exp(-((t+.56)/.52)**2)
                              -.41*exp(-(t/.19)**2)-.34*exp(-((t+1.38)/.5)**2))

def export(name,scale,file):
    parts=assets[name]
    # Bake short-range occlusion into the existing colour channel. This gives
    # the same contact shadows in the guide and in flight, without a shadow pass.
    points=[];faces=[]
    for mesh,_ in parts:
        base=len(points)
        points.extend(v.co.copy() for v in mesh.vertices)
        faces.extend(tuple(base+i for i in p.vertices) for p in mesh.polygons)
    tree=BVHTree.FromPolygons(points,faces)
    rays=[]
    for i in range(48):
        z=(i+.5)/24-1
        r=sqrt(1-z*z)
        rays.append(Vector((r*sin(i*2.4),r*cos(i*2.4),z)))
    verts={};ix=[]
    for mesh,col in parts:
        mesh.calc_loop_triangles()
        normals=mesh.corner_normals
        channels=bytes.fromhex(col)
        packed={}
        for tri in mesh.loop_triangles:
            for l in tri.loops:
                if l not in packed:
                    v=mesh.vertices[mesh.loops[l].vertex_index]
                    x,y,z=v.co
                    a,b,c=normal=normals[l].vector
                    u,w=mesh.uv_layers.active.data[l].uv
                    attr=struct.pack('<3h3b',*[round(k*1000/scale) for k in (x,z,-y)],
                                     *[round(k*127) for k in (a,c,-b)])
                    key=(attr,col,round(u*500),round(w*500))
                    if key not in verts:
                        p=v.co+normal*.012
                        occlusion=0
                        for d in rays:
                            weight=normal.dot(d)
                            if weight<=0: continue
                            dist=tree.ray_cast(p,d,1.65)[3]
                            if dist is not None: occlusion+=weight*(1-dist/1.65)
                        shade=max(.48,1-.047*occlusion)*(.97+.03*c)
                        rgb=bytes(min(255,round(k*shade)) for k in channels)
                        verts[key]=(len(verts),attr+rgb+struct.pack('<2h',*key[2:]))
                    packed[l]=verts[key][0]
                ix.append(packed[l])
    assert len(verts)<65536
    (path/(name+'.bin')).write_bytes(b''.join(v[1] for v in verts.values())+struct.pack('<%dH'%len(ix),*ix))
    catalog=json.loads((path/'detail8.json').read_text())
    catalog[name]=[0,len(verts),len(ix),scale]
    (path/'detail8.json').write_text(json.dumps(catalog))
    print(name,len(verts),len(ix)//3)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(path/file),compress=True)
