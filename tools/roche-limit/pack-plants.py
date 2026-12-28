# python3 tools/roche-limit/pack-plants.py <work folder>
# plants.webp: the colours. plants-a.webp: one grey picture; above, the coverage; below at half size, left normal x, right how open the place is.
import sys
from pathlib import Path
from PIL import Image
w=Path(sys.argv[1]);out=Path(__file__).resolve().parents[2]/'public/assets/roche-limit';S=2048
c=Image.open(w/'plants-rgb.ppm');a=Image.open(w/'plants-a.pgm');n=Image.open(w/'plants-n.ppm').resize((S//2,S//2),Image.BOX).split()
g=Image.new('L',(S,S*3//2));g.paste(a,(0,0));g.paste(n[0],(0,S));g.paste(n[2],(S//2,S))
c.save(out/'plants.webp',quality=86,method=6);g.save(out/'plants-a.webp',quality=80,method=6)
c.resize((S//2,S//2),Image.LANCZOS).save(out/'plants-half.webp',quality=86,method=6);g.resize((S//2,S*3//4),Image.LANCZOS).save(out/'plants-a-half.webp',quality=80,method=6)
print({p.name:p.stat().st_size//1024 for p in sorted(out.glob('plants*'))})
