"""Replace original source JPEG chunks with Blender's resampled maps, preserving buffer offsets."""
from pathlib import Path
import struct,json
dst=Path('art/collection.glb')
f=dst.read_bytes()
end=20+struct.unpack_from('<I',f,12)[0]
g=json.loads(f[20:end])
stream=f[end+8:]
out=bytearray()
jpeg={i['bufferView']:Path('work/v6/'+i['name'].replace('_1k','')+'.jpg') for i in g['images']}
for i,v in enumerate(g['bufferViews']):
    start=v.get('byteOffset',0)
    b=jpeg[i].read_bytes() if i in jpeg else stream[start:start+v['byteLength']]
    v['byteOffset']=len(out)
    v['byteLength']=len(b)
    out.extend(b)
    out.extend(b'\0'*(-len(out)%4))
g['buffers'][0]['byteLength']=len(out)
data=json.dumps(g,separators=(',',':')).encode()
data+=b' '*(-len(data)%4)
dst.write_bytes(struct.pack('<4sIII4s',b'glTF',2,28+len(data)+len(out),len(data),b'JSON')+data+struct.pack('<I4s',len(out),b'BIN\0')+out)
