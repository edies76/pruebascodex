"""Download CC0 sources via Poly Haven's model manifests and verify each file."""
from pathlib import Path
import urllib.request, subprocess, json, hashlib, concurrent.futures
root = Path('work/v6')
root.mkdir(exist_ok=True,parents=True)
def fetch(item):
    dst, meta = item
    dst.parent.mkdir(exist_ok=True, parents=True)
    for trial in range(2):
        if dst.exists() and hashlib.md5(dst.read_bytes()).hexdigest()==meta['md5']:
            return
        subprocess.run(['curl','-fsSL','--retry','1',meta['url'],'-o',str(dst)])
    assert dst.exists() and hashlib.md5(dst.read_bytes()).hexdigest()==meta['md5'],dst
jobs=[]
for name in ('fire_hydrant','outdoor_table_chair_set_01','painted_wooden_bench','metal_trash_can','street_lamp_02','water_manhole_cover'):
    f = root/(name+'.json')
    if not f.exists():
        subprocess.run(['curl','-fsSL','https://api.polyhaven.com/files/'+name,'-o',str(f)],check=True)
    model=json.loads(f.read_text())['gltf']['1k']['gltf']
    for filename, meta in [(name+'.gltf',model),*model['include'].items()]:
        jobs.append((root/name/filename,meta))
with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
    list(pool.map(fetch,jobs))
