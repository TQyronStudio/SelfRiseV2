"""
PROPOSAL (2026-12-24), not used by the app yet: the crystal for Home, look A "druse".
Waits for Petr's choice; when it is built it replaces scripts/render-crystal.py.

  /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup \\
    -P scripts/render-crystal-next.py -- jobs.json

jobs.json = [{"out": "/abs/d1_50.png", "stage": 0-5, "day": 0-1, "mode": "dark"|"light",
"k": pixels per point, "spp": 64}]. Next to every picture a .json with the tips and the
corners where a glint may sit (points in the 184 x 140 frame, ground line at y = 124).
"""
import bpy, bmesh, math, random, sys, json
from mathutils import Vector
jobs=json.loads(open(sys.argv[sys.argv.index('--')+1]).read())
U=40.0; FW,FH,BASE=184,140,16   # points: the frame every stage shares, and the ground line in it
def srgb(h):
    c=[int(h[i:i+2],16)/255 for i in (1,3,5)]; return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c)
def mix(p,q,t): return tuple(x+(y-x)*t for x,y in zip(p,q))
# lean (deg), height, radius, depth, kind  -- in points
S=[
 [(2,80,14,0,'ice'),(-24,36,7.5,-3,'ice'),(28,28,7,-4,'deep'),(-58,17,5.5,-5,'deep'),(8,20,6.5,-10,'ice'),(62,15,5,-3,'ice')],
 [(4,90,14.5,0,'ice'),(-14,68,11.5,3,'deep'),(25,52,10,1,'ice'),(-36,42,9,-3,'ice'),(45,33,8,-4,'deep'),(-7,31,8.5,-12,'ice'),(17,24,7.5,-13,'deep'),(-64,22,6.5,-5,'deep'),(68,20,6,-5,'ice')],
 [(-1,98,14.5,2,'ice'),(-17,76,12,4,'deep'),(16,82,12.5,3,'deep'),(-34,62,11,0,'ice'),(35,58,10.5,0,'ice'),(-54,46,9,-3,'deep'),(55,44,9,-3,'deep'),(-9,46,9.5,-12,'violet'),(11,38,9,-14,'violet'),(-27,30,8,-13,'violet'),(29,26,7.5,-13,'ice'),(-74,28,7,-6,'ice'),(76,25,6.5,-6,'ice')],
 [(-12,103,15,3,'ice'),(14,99,14.5,2,'ice'),(-29,74,11.5,3,'deep'),(32,70,11.5,1,'deep'),(1,72,10,5,'deep'),(-45,66,11,0,'ice'),(48,62,10.5,-1,'ice'),(-60,48,9,-3,'deep'),(64,50,9.5,-4,'deep'),(1,60,11,-13,'gold'),(-18,40,8.5,-14,'violet'),(18,43,9,-15,'gold'),(-36,31,8,-13,'violet'),(38,30,7.5,-13,'violet'),(-77,34,7.5,-6,'ice'),(79,31,7.5,-6,'ice')],
 [(2,108,16,3,'ice'),(-11,88,12,6,'deep'),(15,96,12.5,4,'deep'),(-23,99,13,1,'ice'),(28,82,11.5,3,'ice'),(-36,72,10.5,2,'deep'),(40,88,11.5,0,'deep'),(-47,82,11,-2,'ice'),(54,62,9.5,-2,'ice'),(-62,54,9,-4,'deep'),(66,58,9,-5,'deep'),(-76,38,7.5,-6,'ice'),(79,30,7,-6,'ice'),(-3,55,10.5,-13,'gold'),(12,43,9,-15,'gold'),(-18,38,8.5,-15,'violet'),(27,40,8.5,-14,'violet'),(-36,34,8,-14,'violet'),(47,27,7,-14,'ice'),(-55,24,6.5,-13,'deep')],
 [(-1,113,17,3,'ice'),(-11,92,12,7,'deep'),(12,99,13,6,'deep'),(-21,105,13.5,2,'ice'),(23,88,12,4,'ice'),(-32,82,11.5,4,'deep'),(33,103,13,1,'deep'),(-42,97,12.5,-1,'ice'),(45,80,11,0,'ice'),(-53,72,10.5,-1,'deep'),(56,90,11.5,-3,'deep'),(-63,84,10.5,-4,'ice'),(68,62,9,-4,'ice'),(-76,50,8.5,-6,'deep'),(79,52,8.5,-6,'deep'),(2,66,12,-13,'gold'),(-13,54,10,-15,'gold'),(17,51,10,-15,'gold'),(-29,46,9.5,-14,'violet'),(33,44,9,-14,'violet'),(-46,36,8.5,-14,'violet'),(50,33,8,-14,'gold'),(-66,24,6.5,-13,'gold'),(68,22,6.5,-13,'violet')],
]
FLOAT={5:[(-62,97,10,3.6),(73,94,9,3.2),(-18,114,8,2.8),(40,112,9.5,3.4)]}  # x, z, half height, radius
RAMP={'dark':{'ice':['#0B3A58','#1C7BA6','#3FBCE4','#86E2F8','#CFF5FF'],'deep':['#0A2A50','#175C96','#2F96DA','#66C8F4','#BFEDFF'],'violet':['#22145C','#4A34B8','#7E66EE','#B9A8FF','#F0EAFF'],'gold':['#7A3E06','#CF7F18','#FFBE55','#FFDF9C','#FFF8E4']},
 'light':{'ice':['#143F86','#2273BE','#3E9FDC','#6FC2EE','#B9E6FA'],'deep':['#16307E','#24579F','#3581C8','#5AA8E4','#A9DAF8'],'violet':['#2A1A74','#4A35B6','#6B53DA','#9580F0','#D5CBFF'],'gold':['#7A3E06','#C27412','#F0A02E','#FFC663','#FFEBC0']}}
def point(r,h,rng,foot=.5):
    """a faceted shard as in the logo: narrow root, widest above the middle, uneven tip, triangles all over"""
    bm=bmesh.new(); n=6; a0=rng.random()*6.28; P=[]
    wide=h-r*rng.uniform(1.75,2.15); low=h*rng.uniform(.26,.4)
    for i in range(n):
        t=a0+i*6.2832/n+rng.uniform(-.12,.12); d=Vector((math.cos(t),math.sin(t),0)); k=rng.uniform(.88,1.1)
        P.append(d*r*foot*k+Vector((0,0,-6))); P.append(d*r*k+Vector((0,0,wide+r*rng.uniform(-.42,.42))))
        t2=t+3.1416/n; d2=Vector((math.cos(t2),math.sin(t2),0)); P.append(d2*r*(foot+.42*(low/max(wide,1))+.12)*rng.uniform(.95,1.05)+Vector((0,0,low+r*rng.uniform(-.5,.5))))
    if h>60:
        for i in range(5):
            t=a0+.5+i*1.2566+rng.uniform(-.2,.2); d=Vector((math.cos(t),math.sin(t),0)); zz=wide*rng.uniform(.62,.8); P.append(d*r*(1.0*zz/wide+.10)*rng.uniform(.98,1.06)+Vector((0,0,zz)))
    P.append(Vector((r*rng.uniform(-.16,.16),r*rng.uniform(-.16,.16),h)))
    vs=[bm.verts.new(p/U) for p in P]; bmesh.ops.convex_hull(bm,input=vs)
    for v in [v for v in bm.verts if not v.link_faces]: bm.verts.remove(v)
    bmesh.ops.dissolve_limit(bm,angle_limit=math.radians(2.5),verts=bm.verts,edges=bm.edges); bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>4])
    me=bpy.data.meshes.new('p'); bm.to_mesh(me); bm.free(); return me
def run(a):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene; sc.render.engine='CYCLES'
    pr=bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type='METAL'; pr.get_devices()
    for d in pr.devices: d.use=True
    sc.cycles.device='GPU'; sc.cycles.samples=a.get('spp',40); sc.cycles.use_denoising=True; sc.cycles.max_bounces=8; sc.cycles.transmission_bounces=7
    sc.cycles.sample_clamp_indirect=.6; sc.cycles.sample_clamp_direct=1.5; sc.cycles.use_adaptive_sampling=False; sc.cycles.caustics_refractive=False; sc.cycles.caustics_reflective=False; sc.render.film_transparent=True
    k=a.get('k',4); sc.render.resolution_x=FW*k; sc.render.resolution_y=FH*k; sc.render.image_settings.color_mode='RGBA'; sc.view_settings.view_transform='Standard'
    day=a['day']; mode=a.get('mode','dark'); st=a['stage']; H=a.get('H',S[st][0][1])/U; fin=a.get('core',{0:0,.5:.22,1:1}.get(day,day**2.2)); lum=a.get('lum',.64+.36*min(1,day*2))
    ang=math.pi*(1-day); sun=Vector((math.cos(ang)*1.0,-.62,math.sin(ang)*.85+.22)).normalized()
    WARM=srgb('#FFC56B'); NOON=srgb('#D2F4FF' if mode=='dark' else '#86C8F2'); SUNC=mix(srgb('#8FE0FF'),NOON,day*2) if day<=.5 else mix(NOON,srgb('#FFC79A' if mode=='dark' else '#EE8F55'),min(1,(day-.5)*2.4))
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; nt=w.node_tree; bg=nt.nodes['Background']
    g=nt.nodes.new('ShaderNodeTexGradient'); tc=nt.nodes.new('ShaderNodeTexCoord'); sep=nt.nodes.new('ShaderNodeSeparateXYZ'); mr=nt.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value=-1
    rp=nt.nodes.new('ShaderNodeValToRGB'); nt.links.new(tc.outputs['Generated'],sep.inputs[0]); nt.links.new(sep.outputs[2],mr.inputs[0]); nt.links.new(mr.outputs[0],rp.inputs[0]); nt.links.new(rp.outputs[0],bg.inputs[0])
    e=rp.color_ramp.elements; e[0].color=(*srgb('#10206A'),1); e[1].color=(*srgb('#C9F6FF'),1); x=e.new(.5); x.color=(*srgb('#2C86C4'),1); bg.inputs[1].default_value=.5*lum
    def shard_mat(kind):
        m=bpy.data.materials.new(kind); m.use_nodes=True; n=m.node_tree; n.nodes.clear(); L=n.links.new
        def N(t,**kw):
            o=n.nodes.new('ShaderNode'+t)
            for q,v in kw.items(): setattr(o,q,v)
            return o
        def M(op,p,q=None,clamp=False):
            o=N('Math',operation=op,use_clamp=clamp)
            for i,v in enumerate((p,q)):
                if v is None: continue
                if isinstance(v,(int,float)): o.inputs[i].default_value=v
                else: L(v,o.inputs[i])
            return o.outputs[0]
        geo=N('NewGeometry'); dot=N('VectorMath',operation='DOT_PRODUCT'); L(geo.outputs['True Normal'],dot.inputs[0]); dot.inputs[1].default_value=sun
        rv=N('Attribute',attribute_type='GEOMETRY',attribute_name='rv'); oi=N('ObjectInfo')
        rx=N('SeparateXYZ'); L(rv.outputs['Vector'],rx.inputs[0]); rnd=rx.outputs[0]; d=dot.outputs['Value']
        pos=N('SeparateXYZ'); L(geo.outputs['Position'],pos.inputs[0]); z=pos.outputs[2]
        # facet tone: towards the sun = light, a throw of the dice per facet, a little darker at the root
        tone=M('ADD',M('ADD',M('MULTIPLY',d,.46),a.get('base',.29+.08*fin-(.09 if mode=='light' and day<.9 else 0))),M('MULTIPLY',M('SUBTRACT',rnd,.5),a.get('dice',.62))); tone=M('ADD',tone,M('MULTIPLY',M('SUBTRACT',M('DIVIDE',z,H),.45),.24)); shade=N('SeparateXYZ'); L(oi.outputs['Color'],shade.inputs[0]); tone=M('ADD',tone,M('SUBTRACT',shade.outputs[0],.5),True)
        ctr=N('Attribute',attribute_type='GEOMETRY',attribute_name='fp'); rel=N('VectorMath',operation='SUBTRACT'); L(geo.outputs['Position'],rel.inputs[0]); L(ctr.outputs['Vector'],rel.inputs[1])
        rd=N('VectorMath',operation='SUBTRACT'); L(rv.outputs['Vector'],rd.inputs[0]); rd.inputs[1].default_value=(.5,.5,.5); rs=N('VectorMath',operation='ADD'); L(rd.outputs[0],rs.inputs[0]); rs.inputs[1].default_value=sun*.55; gd=N('VectorMath',operation='DOT_PRODUCT'); L(rel.outputs[0],gd.inputs[0]); L(rs.outputs[0],gd.inputs[1])
        grad=M('MAXIMUM',M('MINIMUM',M('MULTIPLY',gd.outputs['Value'],a.get('grad',.75)),.26),-.26); tone=M('ADD',tone,grad,True)
        cr=N('ValToRGB'); cs=RAMP[mode][kind]; els=cr.color_ramp.elements; els[0].color=(*srgb(cs[0]),1); els[1].color=(*srgb(cs[4]),1)
        for p_,c_ in zip((.27,.52,.78),cs[1:4]): els.new(p_).color=(*srgb(c_),1)
        L(tone,cr.inputs[0]); hr_=N('MixRGB',blend_type='MULTIPLY'); hr_.inputs[0].default_value=1; L(cr.outputs[0],hr_.inputs[1]); hr_.inputs[2].default_value=(*a.get('hour',mix((.42,.76,1.05) if kind!='gold' else (.80,.66,.62),(1,1,1),min(1,day/.3))),1); col=hr_.outputs[0]
        # the light the finished habits left inside: strongest low in the middle, uneven by facet
        vd=N('VectorMath',operation='DISTANCE'); sc_=N('VectorMath',operation='MULTIPLY'); sc_.inputs[1].default_value=(.8,.0,1); L(geo.outputs['Position'],sc_.inputs[0]); L(sc_.outputs[0],vd.inputs[0]); vd.inputs[1].default_value=(0,0,H*.24)
        at=N('Attribute',attribute_type='GEOMETRY',attribute_name='fc'); fd=at.outputs['Fac']
        R=max(.001,H*a.get('coreR',((.27 if st<3 else .29) if mode=='dark' else (.205 if st<3 else .25)))*(.52+.48*fin)*(1+.05*st)) if fin>0 else .001
        pw=a.get('soft',.72-.30*fin); near=M('ADD',M('MULTIPLY',fd,1-pw),M('MULTIPLY',vd.outputs['Value'],pw)); fall=M('SUBTRACT',1,M('DIVIDE',near,R))
        heart=M('ADD',fall,M('MULTIPLY',M('SUBTRACT',rnd,.5),a.get('scatter',.22+.42*fin)),True)
        gr=N('ValToRGB'); ge=gr.color_ramp.elements; HR=a.get('hr') or ((['#9C93FF','#D08BE6','#FF9DC0','#FFB596','#FFD79A','#FFF3CF'] if fin<.6 else ['#8E8CFF','#E58AC0','#FF9F62','#FFB643','#FFCE6E','#FFF3CF']) if mode=='dark' else (['#6D70E6','#B070D6','#E985B4','#F2A07E','#F9C27A','#FFE9B0'] if fin<.6 else ['#6468DC','#BE72CC','#EC8470','#F0A038','#F8BE52','#FFEDBE']))
        ge[0].color=(*srgb(HR[0]),1); ge[0].position=.02; ge[1].color=(*srgb(HR[5]),1); ge[1].position=1
        for p_,c_ in zip((.10,.22,.44,.76),HR[1:5]): ge.new(p_).color=(*srgb(c_),1)
        L(heart,gr.inputs[0]); al=M('MULTIPLY',M('MULTIPLY',heart,a.get('hk',2.6+3.4*fin),True),.45 if kind=='violet' else 1)
        # facets keep their own tone inside the gold, or the core turns into a flat blob
        tn=N('MixRGB',blend_type='MULTIPLY'); tn.inputs[0].default_value=1; L(gr.outputs[0],tn.inputs[1]); tv=N('CombineXYZ'); v1=M('ADD',M('MULTIPLY',tone,.62),.52); L(M('MINIMUM',v1,1),tv.inputs[0]); L(M('MINIMUM',v1,1),tv.inputs[1]); L(M('MINIMUM',v1,1),tv.inputs[2]); L(tv.outputs[0],tn.inputs[2])
        mx=N('MixRGB'); L(al,mx.inputs[0]); L(col,mx.inputs[1]); L(tn.outputs[0],mx.inputs[2])
        # the sun's own colour on the facets that face it
        sl=M('MULTIPLY',M('MULTIPLY',M('SUBTRACT',d,a.get('sunT',.8+.08*max(0,day*2-1))),14,True),a.get('sunlit',.6+.32*abs(day-.5)*2)); sx=N('MixRGB'); L(sl,sx.inputs[0]); L(mx.outputs[0],sx.inputs[1]); sx.inputs[2].default_value=(*SUNC,1)
        em=N('Emission'); L(sx.outputs[0],em.inputs[0]); L(M('ADD',lum,M('MULTIPLY',heart,.28)),em.inputs[1])
        gl=N('BsdfGlass'); gl.inputs['IOR'].default_value=1.42; gl.inputs['Roughness'].default_value=0; gt=N('MixRGB'); gt.inputs[0].default_value=.85; gt.inputs[1].default_value=(1,1,1,1); L(sx.outputs[0],gt.inputs[2]); L(gt.outputs[0],gl.inputs[0])
        ms=N('MixShader'); ms.inputs[0].default_value=a.get('clear',.2); L(em.outputs[0],ms.inputs[1]); L(gl.outputs[0],ms.inputs[2])
        gs=N('BsdfGlossy'); gs.inputs['Roughness'].default_value=.22; fr=N('Fresnel'); fr.inputs[0].default_value=1.45; ms2=N('MixShader'); L(M('MULTIPLY',fr.outputs[0],a.get('gloss',.4)),ms2.inputs[0]); L(ms.outputs[0],ms2.inputs[1]); L(gs.outputs[0],ms2.inputs[2])
        out=N('OutputMaterial'); L(ms2.outputs[0],out.inputs[0])
        # the rim: one bright point along every edge, brighter where the sun hits
        r=bpy.data.materials.new(kind+'r'); r.use_nodes=True; n=r.node_tree; n.nodes.clear(); L=n.links.new
        geo=N('NewGeometry'); dot=N('VectorMath',operation='DOT_PRODUCT'); L(geo.outputs['Normal'],dot.inputs[0]); dot.inputs[1].default_value=sun
        hrt=mix((.42,.76,1.05) if kind!='gold' else (.80,.66,.62),(1,1,1),min(1,day/.3)); r0=[srgb(c_) for c_ in RAMP[mode][kind]]
        c1=tuple(x*y for x,y in zip(mix(r0[1],r0[3],.24),hrt)); c2=tuple(x*y for x,y in zip(mix(r0[4],(1,1,1),.75 if day>0 else .2),hrt)); mm=N('MixRGB'); nz=N('TexNoise'); nz.inputs['Scale'].default_value=1.6; L(geo.outputs['Position'],nz.inputs['Vector'])
        L(M('ADD',M('MULTIPLY',dot.outputs['Value'],1.1),M('MULTIPLY',M('SUBTRACT',nz.outputs[0],.62),1.9),True),mm.inputs[0]); mm.inputs[1].default_value=(*c1,1); mm.inputs[2].default_value=(*c2,1)
        lw=N('LayerWeight'); lw.inputs[0].default_value=.5; sil=N('MixRGB'); L(M('MULTIPLY',M('GREATER_THAN',lw.outputs['Facing'],.62),1.0 if mode=='light' else 0),sil.inputs[0]); L(mm.outputs[0],sil.inputs[1]); sil.inputs[2].default_value=(*srgb('#3346B0' if kind!='gold' else '#A8620C'),1)
        em=N('Emission'); L(sil.outputs[0],em.inputs[0]); em.inputs[1].default_value=lum*1.02; out=N('OutputMaterial'); L(em.outputs[0],out.inputs[0])
        return m,r
    mats={q:shard_mat(q) for q in RAMP[mode]}; tips=[]; shoulders=[]; LAST=[None]; DICE=random.Random(a.get('dseed',3)*100+st)
    rng=random.Random(a.get('gseed',11)+st*7)
    def add(me,kind,loc,direction,sh=.5):
        ob=bpy.data.objects.new('c',me); ob.color=(sh,sh,sh,1); sc.collection.objects.link(ob); me.materials.append(mats[kind][0]); me.materials.append(mats[kind][1])
        q=Vector((0,0,1)).rotation_difference(Vector(direction).normalized()); ob.rotation_mode='QUATERNION'; ob.rotation_quaternion=q; ob.location=loc; LAST[0]=me
        fv=me.attributes.new('fp','FLOAT_VECTOR','FACE'); fr_=me.attributes.new('rv','FLOAT_VECTOR','FACE'); fa=me.attributes.new('fc','FLOAT','FACE'); hp=Vector((0,0,H*.24))
        for f in me.polygons:
            c=Vector(loc)+q@f.center; fv.data[f.index].vector=c; fr_.data[f.index].vector=(DICE.random(),DICE.random(),DICE.random()); fa.data[f.index].value=math.hypot((c.x)*.8,c.z-hp.z)
        b=ob.modifiers.new('b','BEVEL'); b.width=a.get('rim',.3)/U; b.segments=1; b.limit_method='ANGLE'; b.angle_limit=math.radians(a.get('edge',13)); b.material=1; b.harden_normals=False
        return q
    g=a.get('grow',1.0)
    for lean,h,r,dep,kind,*xo in a.get('shards',S[st]):
        h*=g; r*=g; t=math.radians(lean); d=(math.sin(t),(-.16 if dep<-8 else .02 if dep<0 else .06),math.cos(t)); x0=xo[0] if xo else lean*.16*(1+st*.12)
        loc=Vector((x0/U,dep/U,0)); 
        if abs(lean)>50: loc.z=3/U
        q=add(point(r,h,rng),kind,loc,d,.5+(-.11 if dep>3 else -.05 if dep>2.5 else .06 if dep<-8 else 0)+(0 if h<S[st][0][1] else .09)); tips.append((loc+q@Vector((0,0,h/U)),h,kind)); mw=[loc+q@v.co for v in LAST[0].vertices if .4*h/U<v.co.z<.96*h/U] or [loc+q@Vector((0,0,h/U))]; ax=loc+q@Vector((0,0,.7*h/U)); best=max(mw,key=lambda p:(p-ax).normalized().dot(Vector((sun.x*.8,-1,sun.z*.4)))); shoulders.append((best,h,kind))
    for x,zz,hh,r in a.get('float',FLOAT.get(st,[])):
        bm=bmesh.new(); P=[Vector((0,0,hh)),Vector((0,0,-hh*1.2))]+[Vector((math.cos(i*1.047+x)*r*rng.uniform(.85,1.15),math.sin(i*1.047+x)*r,rng.uniform(-.2,.3)*hh)) for i in range(6)]
        bmesh.ops.convex_hull(bm,input=[bm.verts.new(p/U) for p in P]); me=bpy.data.meshes.new('f'); bm.to_mesh(me); bm.free(); add(me,'ice',(x*g/U,0,zz*g/U),(x*.004,0,1))
    # the ground: hides what is below it, so the druse grows out of the horizon
    me=bpy.data.meshes.new('pl'); me.from_pydata([(-50,-50,0),(50,-50,0),(50,50,0),(-50,50,0)],[],[(0,1,2,3)]); pl=bpy.data.objects.new('pl',me); sc.collection.objects.link(pl); hm=bpy.data.materials.new('h'); hm.use_nodes=True; hm.node_tree.nodes.clear(); ho=hm.node_tree.nodes.new('ShaderNodeHoldout'); oo=hm.node_tree.nodes.new('ShaderNodeOutputMaterial'); hm.node_tree.links.new(ho.outputs[0],oo.inputs[0]); me.materials.append(hm)
    pl.visible_transmission=False; pl.visible_glossy=False; pl.visible_diffuse=False; pl.visible_shadow=False
    def area(loc,size,power,col,sy=None):
        l=bpy.data.lights.new('l','AREA'); l.energy=power; l.color=col; l.size=size
        if sy: l.shape='RECTANGLE'; l.size_y=sy
        ob=bpy.data.objects.new('l',l); sc.collection.objects.link(ob); ob.location=loc; ob.rotation_euler=(Vector((0,0,H*.5))-Vector(loc)).to_track_quat('-Z','Y').to_euler(); ob.visible_camera=False; ob.visible_transmission=False
    area(sun*5+Vector((0,0,H*.4)),1.6,300*lum,SUNC); area(Vector((-sun.x*3,-3,2.6)),.5,110*lum,srgb('#BFEFFF'),3); area((sun.x*2.2,-3.6,3.6),.35,120*lum,(1,1,1) if mode=='dark' else (.55,.62,.7),2.4)
    tilt=math.radians(7); cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=FW/U; co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co
    aim=Vector((0,0,(FH/2-BASE)/U)); co.location=aim+Vector((0,-12*math.cos(tilt),12*math.sin(tilt))); co.rotation_euler=(aim-co.location).to_track_quat('-Z','Y').to_euler()
    sc.render.filepath=a['out']; bpy.ops.render.render(write_still=True)
    up=co.rotation_euler.to_matrix()@Vector((0,1,0)); pts=[(round(FW/2+p.x*U,1),round(FH/2-(p-aim).dot(up)*U,1),h,kd) for p,h,kd in tips+shoulders]
    open(a['out'].replace('.png','.json'),'w').write(json.dumps(pts)); print('Saved ok',a['out'],flush=True)
for j in jobs: run(j)
