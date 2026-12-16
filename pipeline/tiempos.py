from pathlib import Path
import json,sys
directory=Path('work')/sys.argv[1]
times=json.loads((directory/'times.json').read_text())
print(len(times),round(times[-1]-times[0],3),min(b-a for a,b in zip(times,times[1:])),max(b-a for a,b in zip(times,times[1:])))
with (directory/'timing.txt').open('w') as f:
 for i,t in enumerate(times):
  print('file %04d.jpg'%i,file=f)
  print('option framerate 1000',file=f)
  if i<len(times)-1:print('duration %.6f'%max(.001,times[i+1]-t),file=f)
