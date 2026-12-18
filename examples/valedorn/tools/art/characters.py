"""Apply ambient contact to each new Blender export. Source geometry is
left unchanged, and the version tag prevents double-baking on reruns."""
from pathlib import Path
import gzip, json, struct, subprocess, sys

root=Path(__file__).resolve().parents[2]
parts=root/'public/models'
cache=root/'output/art'
cache.mkdir(exist_ok=True,parents=True)
solver=cache/'cavity'
subprocess.run(['c++','-std=c++17','-O3','-ffast-math',str(Path(__file__).with_name('cavity.cpp')),'-o',str(solver)],check=True)
names=set(sys.argv[1:])
for fn in sorted(parts.glob('*.mesh.gz')):
    key=fn.name.split('.')[0]
    if names and key not in names:continue
    raw=gzip.decompress(fn.read_bytes())
    offset=int.from_bytes(raw[:4],'little')+4
    meta=json.loads(raw[4:offset])
    if meta.get('ambient'):continue
    count=meta['vertices']
    # Compact closest-contact distances for the head, a wider reach
    # around caparisons, the drake's armoured flank, wings and spines.
    scale=2.96 if key.startswith('Ashwing') else 1.69 if key.startswith('Rowan') else .713 if key.startswith(('Hen','Sheep','Ram')) else 1.
    rays=36 if 'Far' in key else 112
    request=struct.pack('<IIIf',count,meta['indices'],rays,scale)+raw[offset:]
    result=subprocess.run([str(solver)],input=request,stdout=subprocess.PIPE,check=True)
    data=result.stdout
    assert len(data)==count*32
    if key in ('Knight','Ashwing','Ysra','Mara','Merrin','Aldren','Rowan','Davia'):
        (cache/f'{key}.original.gz').write_bytes(fn.read_bytes())
    meta['ambient']=rays
    header=json.dumps(meta,separators=(',',':')).encode()
    header+=b' '*((-len(header))%4)
    payload=struct.pack('<I',len(header))+header+data+raw[offset+count*32:]
    fn.write_bytes(gzip.compress(payload,6,mtime=0))
    print(key,round(count*rays/1e6,2),'M rays, ambient average',round(sum(data[27::32])/count/255,3),flush=True)
