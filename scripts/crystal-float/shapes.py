"""Shapes of the hovering crystal, six chapters. Pure Python + numpy, no Blender.
Every shard is cut like a real crystal: a set of planes, not a cloud of points. That gives a few large flat faces,
which stay readable at 100 pt and flash as a whole when they turn into the light."""
import math,random,itertools
import numpy as np
U=lambda *v:np.array(v,float)
def cut(planes):
    N=np.array([p[0] for p in planes]);D=np.array([p[1] for p in planes]);V=[]
    for i,j,k in itertools.combinations(range(len(planes)),3):
        M=N[[i,j,k]];det=np.linalg.det(M)
        if abs(det)<1e-6: continue
        v=np.linalg.solve(M,D[[i,j,k]])
        if (N@v<=D+1e-6).all(): V.append(v)
    V=np.array(V);keep=[]
    for v in V:
        if all(np.abs(v-w).max()>2e-3 for w in keep): keep.append(v)
    V=np.array(keep);F=[]
    for n,d in zip(N,D):
        on=V[np.abs(V@n-d)<2e-3]
        if len(on)<3: continue
        c=on.mean(0);u=on[0]-c;u/=np.linalg.norm(u);w=np.cross(n,u);a=np.arctan2((on-c)@w,(on-c)@u);P=on[np.argsort(a)]
        area=.5*np.linalg.norm(sum(np.cross(P[q]-c,P[(q+1)%len(P)]-c) for q in range(len(P))))
        if area>.05: F.append((P,n))
    return F
def slope(a,s,z0,apex):
    """plane through the point (radius s, height z0) in direction a and through the apex"""
    e=U(math.cos(a),math.sin(a),0);dz=apex[2]-z0;h=s-apex[:2]@e[:2];n=U(e[0]*dz,e[1]*dz,h)*(1 if dz>0 else -1)
    n=n/np.linalg.norm(n);return n,float(n@apex)
def shard(r,h,rng,tip=2.0,flare=.26,root=1.3):
    """stands on its root, grows wider to the shoulder, ends in one sharp point; three faces of the tip are large, three small"""
    a0=rng.random()*6.283;P=[];zs=h-tip*r;ap=U(r*rng.uniform(-.14,.14),r*rng.uniform(-.14,.14),h);ro=U(r*rng.uniform(-.15,.15),r*rng.uniform(-.15,.15),-root*r)
    for i in range(6):
        a=a0+i*math.pi/3+rng.uniform(-.09,.09);k=rng.uniform(.88,1.06);e=U(math.cos(a),math.sin(a),0);t=math.atan2(r*k*flare,max(zs,r));n=U(e[0]*math.cos(t),e[1]*math.cos(t),-math.sin(t));P.append((n,float(n@(e*r*k+U(0,0,zs)))))
        big=i%2==0;P.append(slope(a+rng.uniform(-.06,.06),r*rng.uniform(.98,1.05),zs+r*(rng.uniform(-.55,-.25) if big else rng.uniform(.10,.35)),ap))
        if i%2: P.append(slope(a+rng.uniform(-.1,.1),r*(1-flare)*rng.uniform(.95,1.05),rng.uniform(-.1,.25)*r,ro))
    for j in rng.sample(range(6),2):          # two narrow faces along the edges of the tip; steeper than the tip, so they never cut it off
        a=a0+j*math.pi/3+math.pi/6;P.append(slope(a,r*rng.uniform(.99,1.05),zs+r*.1,ap+U(math.cos(a),math.sin(a),0)*r*.05))
    return cut(P)
def spike(r,h,rng,root=1.0):
    """hangs below the crystal: one long clean taper with a slight bend half way"""
    a0=rng.random()*6.283;P=[];zs=h*rng.uniform(.12,.18);zm=h*rng.uniform(.48,.56);ap=U(r*rng.uniform(-.08,.08),r*rng.uniform(-.08,.08),h);ro=U(0,0,-root*r)
    for i in range(6):
        a=a0+i*math.pi/3+rng.uniform(-.08,.08);e=U(math.cos(a),math.sin(a),0);s=r*rng.uniform(.92,1.05);m=r*rng.uniform(.66,.71);n=U(e[0]*(zm-zs),e[1]*(zm-zs),s-m);n/=np.linalg.norm(n);P.append((n,float(n@(e*s+U(0,0,zs)))))
        if i%2==0: P.append(slope(a,m,zm,ap))
        else: P.append(slope(a,m*1.02,zm+h*.10,ap))
        if i%2: P.append(slope(a,r,zs-r*.3,ro))
    return cut(P)
def gem(h,r,rng):
    P=[]
    for i in range(4):
        a=i*math.pi/2+rng.uniform(-.15,.15);P+= [slope(a,r,0,U(0,0,h)),slope(a,r,0,U(0,0,-h*1.15))]
    return cut(P)
def turn(d):
    d=d/np.linalg.norm(d);z=U(0,0,1);v=np.cross(z,d);c=z@d
    if c<-.99999: return np.diag([1.,-1.,-1.])
    K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);return np.eye(3)+K+K@K/(1+c)
K={'ice':0,'deep':1,'violet':2,'rose':3}
# (azimuth, lean from the axis, length, radius, kind, root height along z, root distance from the axis[, tip length in radii])
def ring(n,turnby,lean,h,r,kinds,z=(-4,4),off=6,jh=.09,ja=7,jl=4,rng=None):
    return [(turnby+i*360/n+rng.uniform(-ja,ja),lean+rng.uniform(-jl,jl),h*(1+rng.uniform(-jh,jh)),r*rng.uniform(.94,1.06),kinds[i%len(kinds)],rng.uniform(*z),off) for i in range(n)]
def chapters():
    """1 seed, 2 cluster, 3 crown, 4 spire, 5 lotus, 6 spire above a crown with stones in orbit. Every chapter has one clear outline from every side."""
    C=[];R=random.Random
    g=R(3);C.append([(0,2,68,13,'ice',0,0),(35,25,38,8.6,'deep',0,5),(215,33,30,7.8,'ice',2,5),(0,178,42,10,'deep',3,0),(125,155,25,7.8,'ice',4,3)])
    g=R(5);C.append([(0,3,72,13.6,'ice',2,0),(200,22,58,11.4,'deep',0,6),(318,29,49,10.4,'ice',3,6),(80,36,43,10.2,'deep',-1,6),(258,62,32,8.6,'ice',-3,6),(140,68,26,8,'deep',2,6),(40,178,46,11,'ice',3,0),(20,152,32,9,'deep',5,6),(150,150,27,8.4,'ice',2,6),(275,143,22,7.6,'deep',4,6)])
    g=R(8);C.append([(0,2,72,14,'ice',2,0)]+ring(4,40,27,59,11.6,['deep','ice'],off=7,rng=g)+ring(4,85,59,44,10.2,['violet','ice'],z=(-4,2),off=8,rng=g)+[(0,178,47,12,'deep',2,0)]+ring(4,60,152,31,9.4,['ice','violet','deep','ice'],z=(1,6),off=7,rng=g))
    g=R(11);C.append([(20,2,94,15.4,'ice',0,0),(200,15,62,12,'deep',-1,8),(305,22,54,11.4,'ice',2,8),(95,27,47,11,'deep',-3,8)]+[(250,52,40,10.2,'violet',-4,9),(150,56,36,9.8,'rose',0,9),(20,57,38,10,'ice',-5,9),(335,64,31,8.8,'violet',3,9)]+[(0,178,43,13.6,'ice',2,0),(60,153,33,10,'violet',4,7),(185,150,32,9.6,'deep',1,7),(300,155,29,9,'ice',5,7)])
    g=R(17);C.append([(0,2,66,14.2,'ice',3,0)]+ring(5,10,26,64,12.4,['deep','ice'],off=8,rng=g)+ring(8,30,57,66,12,['ice','violet','deep','ice','rose','deep','ice','violet'],z=(-6,3),off=10,jh=.07,jl=3,rng=g)+[(0,178,50,15.4,'deep',2,0)]+ring(5,20,150,37,10.6,['violet','deep','ice'],z=(1,6),off=9,rng=g))
    g=R(23);C.append([(0,2,103,16,'ice',0,0)]+ring(4,25,18,78,12.6,['deep','ice'],off=8,rng=g)+ring(6,60,43,70,12.2,['ice','rose','deep','violet','ice','deep'],z=(-5,3),off=10,rng=g)+ring(6,30,75,58,11,['deep','violet','ice','ice','rose','deep'],z=(-4,3),off=10,jh=.06,jl=4,rng=g)+[(0,178,49,15,'ice',2,0)]+ring(5,50,151,41,11.4,['violet','ice','rose','deep'],z=(1,6),off=10,rng=g))
    return C
def build():
    res=[]
    for si,L in enumerate(chapters()):
        rng=random.Random(31+si*7);dice=random.Random(300+si);F=[];sh=0;top=max(l[2] for l in L)
        order=sorted(range(len(L)),key=lambda i:(-top+.5 if L[i][1]>170 else -L[i][2] if L[i][1]<120 else -L[i][2]*.8))   # the long point below grows right after the main one: without it the crystal is a stump
        def put(fs,q,loc,kind,shade,body,rank,h):
            nonlocal sh
            for P,n in fs:
                W=[q@p+loc for p in P];c=sum(W)/len(W);nn=q@n;m=len(W)
                rad=min(np.linalg.norm(np.cross(W[(i+1)%m]-W[i],c-W[i]))/np.linalg.norm(W[(i+1)%m]-W[i]) for i in range(m))
                F.append(dict(v=[[round(float(x),2) for x in w]+[round(float(max(0,p[2])/h),3)] for w,p in zip(W,P)],n=[round(float(x),4) for x in nn],c=[round(float(x),2) for x in c],k=K[kind],d=[round(dice.random(),3) for _ in range(3)],s=shade,b=body,h=sh,r=round(float(rad),2),o=[round(float(x),2) for x in loc],q=rank))
            sh+=1
        for i,(az,lean,h,r,kind,z,off) in enumerate(L):
            a,t=math.radians(az),math.radians(lean);d=U(math.sin(t)*math.cos(a),math.sin(t)*math.sin(a),math.cos(t));loc=U(math.cos(a)*off,math.sin(a)*off,z)
            fs=spike(r,h,rng) if lean>140 else shard(r,h,rng,tip=min(2.2,h/r*.46));put(fs,turn(d),loc,kind,.07 if h==top else (.02 if lean<60 else -.01),0,round(order.index(i)/max(1,len(L)-1),3),h)
        if si==5:
            for i in range(8):
                a=i*2*math.pi/8+rng.uniform(-.13,.13);h=rng.uniform(8.5,12);put(gem(h,rng.uniform(3.2,4.2),rng),turn(U(rng.uniform(-.35,.35),rng.uniform(-.35,.35),1)),U(math.cos(a)*92,math.sin(a)*92,10+rng.uniform(-4,4)),'rose' if i%3==0 else 'ice',.05,1,round(i/7,3),h)
        zs=[v[2] for f in F if not f['b'] for v in f['v']];rr=max(math.hypot(v[0],v[1]) for f in F if not f['b'] for v in f['v'])
        res.append(dict(top=max(zs),bot=min(zs),rad=round(rr,1),f=F))
    return res
if __name__=='__main__':
    for i,g in enumerate(build()): print(i+1,'shards',len({f['h'] for f in g['f']}),'faces',len(g['f']),'top',round(g['top']),'bottom',round(g['bot']),'radius',g['rad'])
