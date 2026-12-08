import re, pathlib, numpy as np, colorsys, json
from PIL import Image, ImageDraw, ImageFont
exec(open('dmd_board.py').read().split('F=ImageFont')[0].split("src=pathlib.Path")[0])
def colors_(t):
    pass
src=open('dmd_board.py').read(); body=src[src.index('def colors'):src.index('F=ImageFont')]; exec(body)
def lab(h):
    c=[int(h[i:i+2],16)/255 for i in (1,3,5)]; c=[x/12.92 if x<=0.04045 else ((x+.055)/1.055)**2.4 for x in c]
    X=(.4124*c[0]+.3576*c[1]+.1805*c[2])/.9505; Y=.2126*c[0]+.7152*c[1]+.0722*c[2]; Z=(.0193*c[0]+.1192*c[1]+.9505*c[2])/1.089
    f=lambda t: t**(1/3) if t>.008856 else 7.787*t+16/116
    return np.array([116*f(Y)-16,500*(f(X)-f(Y)),200*(f(Y)-f(Z))])
rows=[]
for f in sorted(pathlib.Path('allsrc').glob('*.md')):
    cs=colors(f.read_text())
    if len(cs)<3: continue
    named=[v for k,v in cs if re.search(r'canvas|background|^bg|page',k,re.I)]
    neutr=[v for k,v in cs if np.hypot(*lab(v)[1:])<12]
    canvas=(named or neutr or [cs[0][1]])[0]
    chrom=sorted([v for k,v in cs if np.hypot(*lab(v)[1:])>=20],key=lambda v:-np.hypot(*lab(v)[1:]))
    # accent = first chromatic in file order (usually primary)
    acc=[v for k,v in cs if v in chrom][:1] or [min((v for k,v in cs if v!=canvas),key=lambda v:lab(v)[0])]
    L=lab(canvas); A=lab(acc[0])
    hues=set(int((np.degrees(np.arctan2(lab(v)[2],lab(v)[1]))%360)//45) for v in chrom)
    feat=np.r_[L[0]/2, L[1:]*1.5, A/[2,1,1], len(hues)*8]
    rows.append(dict(name=f.stem[2:],cs=cs,canvas=canvas,acc=acc[0],feat=feat,L=L,A=A,nh=len(hues)))
X=np.array([r['feat'] for r in rows]); rng=np.random.default_rng(0); k=12
best=None
for s in range(20):
    C=X[rng.choice(len(X),k,replace=False)]
    for _ in range(50):
        lb=np.argmin(((X[:,None]-C)**2).sum(-1),1)
        C=np.array([X[lb==j].mean(0) if (lb==j).any() else C[j] for j in range(k)])
    sse=((X-C[lb])**2).sum()
    if best is None or sse<best[0]: best=(sse,lb.copy(),C.copy())
_,lb,C=best
def flag(r):
    L,A=r['L'],r['A']; f=[]
    warm_cream= L[0]>93 and L[2]>2 and L[2]<14
    terracotta= 15<np.degrees(np.arctan2(A[2],A[1]))%360<60 and 45<A[0]<70 and np.hypot(*A[1:])>25
    if warm_cream and terracotta: f.append('①크림+테라코타')
    if L[0]<12 and r['nh']<=1: f.append('②검정+강조 하나')
    if warm_cream and not terracotta: f.append('크림 바탕')
    return ' '.join(f)
out=[]
for j in range(k):
    idx=np.where(lb==j)[0]
    if not len(idx): continue
    m=idx[np.argmin(((X[idx]-C[j])**2).sum(1))]
    out.append((len(idx),rows[m],[rows[i]['name'] for i in idx]))
out.sort(key=lambda o:-o[0])
F=ImageFont.truetype('/System/Library/Fonts/AppleSDGothicNeo.ttc',22); S=ImageFont.truetype('/System/Library/Fonts/AppleSDGothicNeo.ttc',14)
N=10; sw=78; rh=110; W=300+N*sw
img=Image.new('RGB',(W,rh*len(out)),'white'); d=ImageDraw.Draw(img)
for r,(n,row,members) in enumerate(out):
    y=r*rh; d.text((8,y+6),f"{chr(65+r)}. {row['name']}",font=F,fill='black'); d.text((8,y+36),f"비슷한 것 {n}개",font=S,fill='#444')
    fl=flag(row); 
    if fl: d.text((8,y+56),'AI 군집: '+fl,font=S,fill='#B00020')
    d.text((8,y+78),', '.join(m for m in members if m!=row['name'])[:40],font=S,fill='#777')
    for i,(kk,v) in enumerate(row['cs'][:N]):
        x=300+i*sw; d.rectangle([x,y+6,x+sw-5,y+66],fill=v,outline='#bbb'); d.text((x,y+70),v,font=S,fill='#333'); d.text((x,y+88),kk[:10],font=S,fill='#888')
img.save('rep12.jpg',quality=90)
json.dump([(n,row['name'],members,flag(row)) for n,row,members in out],open('rep12.json','w'),ensure_ascii=False)
for n,row,m in out: print(n,row['name'],flag(row),'|',' '.join(m)[:150])
