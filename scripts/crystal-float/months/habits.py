"""Sketch, not used by the app (premium-design-plan.md 11.16): the app's arrangements (stars) with shards
cut like the month's own mineral. Writes habits.json next to itself; draw.mjs draws from it."""
import sys,math,json,base64,random,os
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
def emerald(r,h,rng):
    r*=1.0;a=rng.random()*6.28;P=sides(6,r,h-r*.5,a,rng,.10,.03);P.append(at(nrm(a,.05),U(0,0,h)))
    for i in range(6): P.append(at(nrm(a+i*pi/3,math.radians(46)),nrm(a+i*pi/3,pi/2)*r*.74+U(0,0,h)))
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
    return cut(P)
def opal(r,h,rng):
    L=h*.46;c=U(0,0,h-L);ax=(r*1.12,r*.95,L);P=[]
    for i in range(13):
        y=1-(i+.5)*1.55/13;b=i*2.39996+rng.uniform(-.5,.5);P.append(ell(c,ax,nrm(b,math.acos(max(-1,min(1,y+rng.uniform(-.1,.1)))))))
    return cut(P+root(r,rng.random()*6,rng,4,1.3,.4))
def topaz(r,h,rng):
    a=rng.random()*6.28;r*=1.0;zs=h-1.5*r;P=sides(4,r,zs,a,rng,.14,.03)
    for i in range(4): P.append(at(nrm(a+pi/4+i*pi/2,pi/2+.03),nrm(a+pi/4+i*pi/2,pi/2)*r*1.16+U(0,0,zs)))
    for i in range(4): P.append(slope(a+pi/4+i*pi/2,r*1.16,zs+r*(.1 if i%2 else -.25),U(0,0,h)))
    return cut(P+root(r,a,rng))
def blade(r,h,rng):
    a=rng.random()*6.28;r*=1.25;zs=h*.60;P=[];ap=U(0,0,h)
    for s in (0,pi):
        P.append(slope(a+s,r,zs,ap));P.append(slope(a+s,r,zs,U(0,0,-h*.25-r)))
        for d in (-.5,.5): P.append(slope(a+pi/2+s+d,r*.36,zs*.9,ap+U(0,0,h*.10)));P.append(slope(a+pi/2+s+d,r*.36,zs*.9,U(0,0,-h*.5-r)))
    return cut(P)
H=dict(garnet=garnet,aquamarine=aqua,diamond=diamond,emerald=emerald,moonstone=moon,ruby=ruby,peridot=peridot,sapphire=sapphire,opal=opal,topaz=topaz,turquoise=blade)
own=(shapes.shard,shapes.spike); STAGES=[0,1,2,5,4]; out={}
for name,f in [('amethyst',None),*H.items()]:
    if f: shapes.shard=lambda r,h,rng,f=f,**k:f(r,h,rng); shapes.spike=lambda r,h,rng,f=f,**k:f(r*.86,h,rng)
    else: shapes.shard,shapes.spike=own
    res=[]
    for i,g in enumerate(shapes.build()):
        m=max(sum(1 for x in g['f'] if x['h']==k) for k in {x['h'] for x in g['f']})
        assert m<=17,(name,i,m)
        d,info=X.table(g); res.append(dict(top=float(g['top']),bot=float(g['bot']),half=X.HALF[i],scale=min(.97,112/(g['top']-g['bot'])),reach=float(X.REACH[i]),rows=d.shape[0],shards=[float(x) for r in info for x in r],stars=[],seen=[],table=base64.b64encode(d.astype('<f2').tobytes()).decode()))
    out[name]=res; print(name,m)
json.dump(out,open(os.path.join(HERE,'habits.json'),'w'))
