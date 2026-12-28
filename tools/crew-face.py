"""Fit the CC BY 3.0 Infinite head scan to the game skeleton. See assets/credits.md."""
import struct,json,numpy as np,sys
from pathlib import Path
b=Path(sys.argv[1]).read_bytes()
n=struct.unpack_from('<I',b,12)[0]
meta=json.loads(b[20:20+n])
def read(i,typ,dim):
 a=meta['accessors'][i]
 v=meta['bufferViews'][a['bufferView']]
 return np.frombuffer(b,typ,dim*a['count'],28+n+v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,dim).copy()
p=read(1,'<f4',3)
faces=read(0,'<u2',1).reshape(-1,3)
uv=read(3,'<f4',2)
faces=faces[p[faces,1].min(axis=1)>-1.95]
idx,remap=np.unique(faces.ravel(),return_inverse=True)
p=p[idx]
p[:,0]=(p[:,0]+.044)*.052
p[:,2]=(p[:,2]-.21)*.05
p[:,1]=p[:,1]*.052+.612
# Intersect the shirt collar inside its rim, including when the head turns.
q=np.clip((.575-p[:,1])/.064,0,1)
p[:,0]*=1-.62*q
p[:,2]=p[:,2]*(1-.55*q)+.013*q
Path('assets/models/crew-face.bin').write_bytes(struct.pack('<II',len(p),faces.size)+p.tobytes()+uv[idx].tobytes()+remap.astype('<u2').tobytes())
