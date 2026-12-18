"""Rebuild the original meshes, maps and visibility data with no asset downloads.

Use the Python environment described by tools/art/pyproject.toml. Running
with --verify creates a new, isolated build under output, then checks the
generated resources against the ones included with the game.
"""
from argparse import ArgumentParser
import gzip
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import mkdtemp
import time

ROOT = Path(__file__).resolve().parents[1]
STAGES = ('land', 'surfaces', 'plants', 'fabric', 'characters', 'windows', 'light')
parser = ArgumentParser(description=__doc__)
parser.add_argument('stage', choices=('all',)+STAGES, default='all', nargs='?')
parser.add_argument('--verify', action='store_true', help='Rebuild all assets in a new directory without overwriting anything')
parser.add_argument('--threads', type=int, default=6)
opts = parser.parse_args()
if opts.verify and opts.stage != 'all':
    parser.error('--verify creates the entire game from scratch')
if opts.threads <= 0:
    parser.error('The number of threads must be positive')
start = time.monotonic()
(ROOT / 'output').mkdir(exist_ok=True)
work = ROOT
if opts.verify:
    work = Path(mkdtemp(prefix='workshop-', dir=ROOT/'output'))
    print('Reconstruction',work,flush=True)
    for tree in ['src','blender','tests','tools/art','voice']:
        shutil.copytree(ROOT/tree, work/tree, ignore=shutil.ignore_patterns(
            '.*','node_modules','__pycache__','*.blend*','deployment.json','verification.json','voices.local.json'))
    for name in ['package.json', 'assets.json']:
        shutil.copy2(ROOT/name, work)
    for script in (ROOT/'tools').glob('*.mjs'):
        shutil.copy2(script, work/'tools')

for part in ['output/art', 'public/models', 'public/land', 'public/maps']:
    (work/part).mkdir(exist_ok=True,parents=True)

def run(*args):
    print(' ',*args, flush=True)
    subprocess.run(args,cwd=work,check=True)

def generate(*names):
    for name in names:
        run(sys.executable,'tools/art/'+name+'.py')

def model(*names):
    for name in names:
        run('blender','-b','--factory-startup','-t',str(opts.threads),
            '--python-exit-code','1','--python','blender/'+name+'.py')

def finish():
    run('node','tools/art/architecture.mjs')
    for tool in ('skylight','lamps'):
        exe='output/art/'+tool
        run('c++','-std=c++17','-O3','-ffast-math','tools/art/'+tool+'.cpp','-lz','-o',exe)
        run(exe)

def step(name):
    print('Rebuilding',name,flush=True)
    if name=='land':
        generate('terrain','cartography','atmosphere')
    elif name=='surfaces':
        generate('surfaces','drake','snow','dial','ramparts')
    elif name=='plants':
        generate('foliage','understory')
    elif name=='fabric':
        generate('regalia','strands','complexion','linen','wares','chapel','north')
    elif name=='characters':
        model('knight','horse','ashwing','folk','wildlife','court','osric')
        generate('characters')
    elif name=='windows':
        model('interiors')
    elif name=='light':
        finish()

def fingerprint(path):
    if path.suffix=='.png':
        # Cycles includes the scene path and time in PNG metadata.
        from PIL import Image
        with Image.open(path) as image:
            raw=repr((image.size,image.mode)).encode()+image.tobytes()
            return hashlib.sha256(raw).hexdigest()
    data=path.read_bytes()
    if path.suffix=='.gz':
        data=gzip.decompress(data)
    return hashlib.sha256(data).hexdigest()

def report():
    base=ROOT/'public'
    def inventory(path):
        return {p.relative_to(path).as_posix() for d in ('land','models','maps')
                for p in (path/d).glob('*') if p.is_file() and not p.name.startswith('.')}
    old=inventory(base)
    expected=set(json.loads((ROOT/'assets.json').read_text())['files'])
    generated=inventory(work/'public')
    result={'included':len(old),'rebuilt':len(generated),
            'missing':sorted(expected-generated),'extra':sorted(generated-expected),
            'different':[p for p in sorted(old&generated)
                         if fingerprint(base/p)!=fingerprint(work/'public'/p)]}
    scenes=['Knight','Rowan','Dawnmarket','Hindwood','Ashwing','HighCourt','Osric','Chambers']
    missing=[name+'.blend' for name in scenes if not (work/'blender'/(name+'.blend')).is_file()]
    result['missingScenes']=sorted(missing)
    (work/'output'/'comparison.json').write_text(json.dumps(result,indent=2))
    print(json.dumps(result,indent=2),flush=True)
    if missing or result['missing']:
        raise RuntimeError('Some files were not reconstructed')
    # Blender versions and Cycles thread schedules can affect detailed samples.
    # Exercise the regenerated geometry against the actual gameplay suite.
    run('npm','test')

if __name__=='__main__':
    for stage in STAGES if opts.stage=='all' else [opts.stage]:
        step(stage)
    if opts.verify:
        report()
    print('Rebuilt in',round(time.monotonic()-start,2),'s',flush=True)
