"""How the month's minerals are cut: the arrangements of shapes.py (stars) with shards of their own (premium-design-plan.md 11.16).
export_stones.py writes them for the app."""
import sys,math,random,os
HERE=os.path.dirname(os.path.abspath(__file__));R=os.path.dirname(HERE)
sys.dont_write_bytecode=True; sys.path.insert(0,R)
import numpy as np, shapes, export_app as X
U=shapes.U; cut=shapes.cut; slope=shapes.slope; pi=math.pi
def nrm(a,polar): return U(math.cos(a)*math.sin(polar),math.sin(a)*math.sin(polar),math.cos(polar))
def at(n,p): return (n,float(n@p))
def sides(n,r,zs,a0,rng,flare=.12,wob=.05,sq=None):
    P=[]
    for i in range(n):
        a=a0+i*2*pi/n+rng.uniform(-wob,wob); k=r*(sq[i%len(sq)] if sq else 1)*rng.uniform(.95,1.04); t=math.atan2(k*flare,max(zs,r))
        e=U(math.cos(a),math.sin(a),0); P.append(at(U(e[0]*math.cos(t),e[1]*math.cos(t),-math.sin(t)),e*k+U(0,0,zs)))
    return P
def root(r,a0,rng,n=3,deep=1.3,z=.1):
    ro=U(0,0,-deep*r); return [slope(a0+i*2*pi/n+.3,r*.9,z*r,ro) for i in range(n)]
def ell(c,ax,n):  # plane touching an ellipsoid
    return (n,float(math.sqrt(sum((a*b)**2 for a,b in zip(ax,n)))+n@c))
def cap(h,a): return at(nrm(a+.5,.35),U(0,0,h*.985))
def garnet(r,h,rng):
    r*=1.22;a=rng.random()*6.28;z=h-r*.62;P=sides(6,r,z-r*.5,a,rng,.30)
    for i in range(3): P.append(at(nrm(a+i*2*pi/3,math.radians(36)),U(0,0,h)))
    for i in range(3): P.append(at(nrm(a+pi/3+i*2*pi/3,math.radians(62)),nrm(a+pi/3+i*2*pi/3,pi/2)*r*.80+U(0,0,z-.1*r)))
    return cut(P+root(r,a,rng))
def aqua(r,h,rng):
    r*=.74;a=rng.random()*6.28;P=sides(6,r,h-r,a,rng,.05);P.append(at(nrm(rng.random()*6,.06),U(0,0,h)))
    for i in range(6): P.append(at(nrm(a+i*pi/3+pi/6*(i%2),math.radians(52)),U(0,0,h+r*(.62 if i%2 else .48))))
    return cut(P+root(r,a,rng))
def diamond(r,h,rng):
    r*=1.18;a=rng.random()*6.28;zs=h-1.25*r;P=[]
    for i in range(4):
        b=a+i*pi/2+rng.uniform(-.05,.05);P+=[slope(b,r,zs,U(0,0,h)),slope(b,r,zs,U(0,0,-1.1*r))]
    for i in range(4):
        b=a+i*pi/2+pi/4;P+=[at(nrm(b,pi/2),nrm(b,pi/2)*r*1.24+U(0,0,zs)),slope(b,r*1.24,zs+r*.18,U(0,0,h+r*.10))]
    return cut(P)
def emerald(r,h,rng):   # a step cut whose table leans, so it is never a flat-topped post
    a=rng.random()*6.28;P=sides(6,r,h-r*.6,a,rng,.12,.03);P.append(at(nrm(a+.4,.24),U(0,0,h-r*.10)))
    for i in range(6): P.append(at(nrm(a+i*pi/3,math.radians(34 if i%2 else 56)),nrm(a+i*pi/3,pi/2)*r*(.52 if i%2 else .80)+U(0,0,h-(0 if i%2 else r*.12))))
    return cut(P+root(r,a,rng))
def moon(r,h,rng):
    r*=1.08;a=rng.random()*6.28;L=min(h*.55,r*2.1);c=U(0,0,h-L);ax=(r,r,L);P=[ell(c,ax,U(0,0,1))]
    P+=[ell(c,ax,nrm(a+i*pi/3,math.radians(82))) for i in range(6)]+[ell(c,ax,nrm(a+pi/6+i*pi/3,math.radians(60))) for i in range(6)]
    return cut(P+root(r,a,rng,4,1.25,.9))
def ruby(r,h,rng):
    r*=1.12;a=rng.random()*6.28;P=sides(6,r,h*.55,a,rng,.16);P.append(at(nrm(a,.04),U(0,0,h)))
    for i in range(3): P.append(at(nrm(a+i*2*pi/3,math.radians(50)),nrm(a+i*2*pi/3,pi/2)*r*.42+U(0,0,h)))
    for i in range(3): P.append(slope(a+pi/3+i*2*pi/3,r,h*.55,U(0,0,h*1.9)))
    return cut(P+root(r,a,rng))
def peridot(r,h,rng):
    r*=1.05;a=rng.random()*6.28;P=sides(8,r,h-r*1.1,a,rng,.20,.03,[1,.92,.78,.92])
    for s in (0,pi): P.append(at(nrm(a+pi/2+s,math.radians(44)),U(0,0,h)))
    for s in (0,pi): P.append(at(nrm(a+s,math.radians(66)),nrm(a+s,pi/2)*r*.42+U(0,0,h)))
    return cut(P+root(r,a,rng))
def sapphire(r,h,rng):
    a=rng.random()*6.28;zs=h*.42;r*=1.06;P=[]
    for i in range(6):
        b=a+i*pi/3+rng.uniform(-.05,.05);k=r*rng.uniform(.94,1.05);P.append(slope(b,k,zs,U(0,0,h)));P.append(slope(b,k,zs,U(0,0,-h*.42-r*.4)))
    return cut(P+[cap(h,a)])
def opal(r,h,rng):
    L=h*.46;c=U(0,0,h-L);ax=(r*1.12,r*.95,L);P=[]
    for i in range(13):
        y=1-(i+.5)*1.55/13;b=i*2.39996+rng.uniform(-.5,.5);P.append(ell(c,ax,nrm(b,math.acos(max(-1,min(1,y+rng.uniform(-.1,.1)))))))
    return cut(P+root(r,rng.random()*6,rng,4,1.3,.4))
def topaz(r,h,rng):
    a=rng.random()*6.28;r*=1.0;zs=h-1.5*r;P=sides(4,r,zs,a,rng,.14,.03)
    for i in range(4): P.append(at(nrm(a+pi/4+i*pi/2,pi/2+.03),nrm(a+pi/4+i*pi/2,pi/2)*r*1.16+U(0,0,zs)))
    for i in range(4): P.append(slope(a+pi/4+i*pi/2,r*1.16,zs+r*(.1 if i%2 else -.25),U(0,0,h)))
    return cut(P+root(r,a,rng)+[cap(h,a)])
def blade(r,h,rng):
    a=rng.random()*6.28;r*=1.62;zs=h*.56;P=[];ap=U(0,0,h)
    for s in (0,pi):
        P.append(slope(a+s,r,zs,ap));P.append(slope(a+s,r,zs,U(0,0,-h*.25-r)))
        for d in (-.5,.5): P.append(slope(a+pi/2+s+d,r*.36,zs*.9,ap+U(0,0,h*.10)));P.append(slope(a+pi/2+s+d,r*.36,zs*.9,U(0,0,-h*.5-r)))
    return cut(P+[cap(h,a)])
H=dict(garnet=garnet,aquamarine=aqua,diamond=diamond,emerald=emerald,moonstone=moon,ruby=ruby,peridot=peridot,sapphire=sapphire,opal=opal,topaz=topaz,turquoise=blade)
# One and two stars of the blunt minerals: a few crystals leaning out of one root. Upright, with two arms and a stem, they were cacti.
LOW=[[(20,9,66,14,'ice',0,0),(196,24,49,10.4,'deep',-2,3),(300,43,27,7.6,'ice',-1,4),(95,50,20,7,'deep',0,4),(20,172,23,10.5,'deep',4,0),(215,140,17,7.6,'ice',3,3)],
 [(15,8,70,14.4,'ice',1,0),(195,20,57,12,'deep',-1,4),(305,35,43,10.2,'ice',0,5),(100,42,35,9.8,'deep',-2,5),(235,62,27,8.4,'ice',-3,5),(150,71,20,7.6,'deep',0,5),(40,174,27,11.6,'ice',4,0),(20,140,20,8.6,'deep',4,5),(200,138,18,8,'ice',3,5)]]
LEAN=('garnet','aquamarine','emerald','peridot');LEFT=('moonstone','ruby','opal','topaz');chapters=shapes.chapters
def arranged(name):
    C=[list(c) for c in chapters()]
    if name in LEAN: C[:2]=LOW
    if name=='aquamarine': C[1]=[(az,l,27 if h==43 else h,8.6 if h==43 else r,*x) for az,l,h,r,*x in LOW[1]]   # so slim that two arms of one height still made a cactus
    if name in LEFT: C[:2]=[[(k-az,*l) for az,*l in c] for k,c in zip((-83.6,-3.4),LOW)]   # the same, mirrored as the picture sees it
    if name=='turquoise': C[5]=[l for i,l in enumerate(C[5]) if not(l[1]<170 and i%3==2)]   # wide blades need air, or they close into a leaf
    return C
own=(shapes.shard,shapes.spike); STAGES=[0,1,2,5,4]; NAMES=['amethyst',*H]
def built(name):   # the chapters of one stone, as shapes.build() makes those of the ice
    f=H.get(name); shapes.chapters=lambda:arranged(name)
    if f: shapes.shard=lambda r,h,rng,**k:f(r,h,rng); shapes.spike=lambda r,h,rng,**k:f(r*.86,h,rng)
    try: return shapes.build()
    finally: shapes.shard,shapes.spike=own; shapes.chapters=chapters
