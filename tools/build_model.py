"""見本の人体モデルを Blender (bpy) で作り、model.js に書き出す。
使い方: python build_model.py <mpfb2 データのフォルダ> <出力 model.js> [確認用 preview.png]
素材: MakeHuman / MPFB2 の基本メッシュ・体型・骨格・重み (CC0 1.0)"""
import sys,gzip,json,base64,math
import bpy,bmesh,numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
SRC,OUT=sys.argv[1:3]
# ---------- 基本メッシュと体型 ----------
V=[];UV=[];F=[];FU=[];grp=''
for l in open(SRC+'/3dobjs/base.obj'):
    p=l.split()
    if not p:continue
    if p[0]=='v':V.append([float(x) for x in p[1:4]])
    elif p[0]=='vt':UV.append([float(x) for x in p[1:3]])
    elif p[0]=='g':grp=p[1]
    elif p[0]=='f':
        q=[x.split('/') for x in p[1:]];F.append((grp,[int(x[0])-1 for x in q]));FU.append([int(x[1])-1 for x in q])
V=np.array(V)
def target(n,w):
    with gzip.open(f'{SRC}/targets/{n}.target.gz','rt') as f:
        for l in f:
            if l[0] in '#\n':continue
            i,*d=l.split();V[int(i)]+=w*np.array([float(x) for x in d])
target('macrodetails/asian-male-young',1)
target('macrodetails/universal-male-young-averagemuscle-averageweight',.45)
target('macrodetails/universal-male-young-maxmuscle-averageweight',.55)
V*=.1
body=[i for i,(g,_) in enumerate(F) if g=='body']
used=sorted({v for i in body for v in F[i][1]})
V[:,1]-=V[used,1].min()
S=1.72/V[used,1].max();V*=S                       # 身長172cm
groups=json.load(open(SRC+'/mesh_metadata/basemesh_vertex_groups.json'))
def cube(n):
    ids=[]
    for a,b in groups[n]:ids+=range(a,b+1)
    return V[ids].mean(0)
# ---------- 骨格 ----------
rig=json.load(open(SRC+'/rigs/standard/rig.game_engine.json'));rig=rig.get('bones',rig)
def pos(h):
    s=h['strategy']
    return cube(h['cube_name']) if s=='CUBE' else V[h['vertex_indices']].mean(0) if s=='MEAN' else V[h['vertex_index']]
names=[];
def walk(p):
    for k,b in rig.items():
        if b['parent']==p and k!='Root':names.append(k);walk(k)
walk('Root')
idx={n:i for i,n in enumerate(names)}
J={n:pos(rig[n]['head']) for n in names};T={n:pos(rig[n]['tail']) for n in names}
W=json.load(open(SRC+'/rigs/standard/weights.game_engine.json'))['weights']
# ---------- Blender へ (glTF と同じ y-up のまま扱う) ----------
bpy.ops.wm.read_factory_settings(use_empty=True)
def link(me,name):
    o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o);return o
remap={v:i for i,v in enumerate(used)}
me=bpy.data.meshes.new('body');me.from_pydata([tuple(V[v]) for v in used],[],[[remap[v] for v in F[i][1]] for i in body])
base=link(me,'body')
for n in names:
    g=base.vertex_groups.new(name=n)
    for v,w in W[n]:
        if v in remap and w>0:g.add([remap[v]],w,'REPLACE')
lay=me.uv_layers.new(name='uv');k=0
for i in body:
    for u in FU[i]:lay.data[k].uv=UV[u];k+=1
bvh=BVHTree.FromPolygons([tuple(V[v]) for v in used],[[remap[v] for v in F[i][1]] for i in body])
def wt(v,d,*pre):return sum(w for g,w in v[d].items() if names[g].startswith(pre))
def bm_of():
    b=bmesh.new();b.from_mesh(base.data);b.verts.ensure_lookup_table();return b
def keep(b,fn):
    bmesh.ops.delete(b,geom=[f for f in b.faces if not fn(f)],context='FACES')
    bmesh.ops.delete(b,geom=[v for v in b.verts if not v.link_faces],context='VERTS')
def cut(b,co,no,region=lambda f:True):
    """平面で切り、法線側を捨てる(regionの面だけ)"""
    fs=[f for f in b.faces if region(f)];geom=set(fs)|{e for f in fs for e in f.edges}|{v for f in fs for v in f.verts}
    bmesh.ops.bisect_plane(b,geom=list(geom),plane_co=co,plane_no=no,dist=1e-5)
    c,n=Vector(co),Vector(no)
    keep(b,lambda f:not(region(f) and (f.calc_center_median()-c).dot(n)>0))
def smooth(b,n,f=.5,pin=True,w=lambda v:1):
    for _ in range(n):
        new={}
        for v in b.verts:
            if pin and v.is_boundary:
                nb=[e.other_vert(v) for e in v.link_edges if e.is_boundary]
            else:nb=[e.other_vert(v) for e in v.link_edges]
            new[v]=v.co.lerp(sum((x.co for x in nb),Vector())/len(nb),f*w(v))
        for v,c in new.items():v.co=c
def offset(b,fn):
    b.normal_update();d={v:v.co+v.normal*fn(v) for v in b.verts}
    for v,c in d.items():v.co=c
def rim(b,t):
    """端を内側へ折り返して布の厚みを出す"""
    b.normal_update();es=[e for e in b.edges if e.is_boundary];n={v:v.normal.copy() for e in es for v in e.verts}
    r=bmesh.ops.extrude_edge_only(b,edges=es);vs=[x for x in r['geom'] if isinstance(x,bmesh.types.BMVert)]
    pos={tuple(round(c,6) for c in v.co):m for v,m in n.items()}
    for v in vs:v.co-=pos[tuple(round(c,6) for c in v.co)]*t
parts=[]
def done(b,name,color):
    bmesh.ops.triangulate(b,faces=b.faces[:]);bmesh.ops.recalc_face_normals(b,faces=b.faces[:]) if name in('shoe',) else None
    b.normal_update();m=bpy.data.meshes.new(name);b.to_mesh(m);o=link(m,name)
    for n in names:o.vertex_groups.new(name=n)
    parts.append((o,color))
    return o
sh,el=J['upperarm_l'],J['lowerarm_l'];arm=(el-sh)/np.linalg.norm(el-sh)
hip,kn=J['thigh_l'],J['calf_l'];waist=J['spine_01'][1]
Mx=np.array([-1,1,1])
isarm=lambda s,d:lambda f:f.calc_center_median().x*s>0 and sum(wt(v,d,'upperarm','lowerarm','hand','thumb','index','middle','ring','pinky') for v in f.verts)/len(f.verts)>.5
NECK=J['neck_01']+np.array([0,.012,0]);SLEEVE=sh+(el-sh)*.5;HEM=hip[1]+.0;SHORT=hip[1]-(hip[1]-kn[1])*.62
# Tシャツ
b=bm_of();d=b.verts.layers.deform.verify()
keep(b,lambda f:sum(wt(v,d,'head','hand','lowerarm') for v in f.verts)<.6*len(f.verts))
for s in(1,-1):cut(b,SLEEVE*(Mx if s<0 else 1),arm*(Mx if s<0 else 1),isarm(s,d))
cut(b,NECK,(0,.82,.57),lambda f:f.calc_center_median().y>J['spine_03'][1]+.05 and abs(f.calc_center_median().x)<.13)
cut(b,(0,HEM,0),(0,-1,0),lambda f:not(isarm(1,d)(f) or isarm(-1,d)(f)))
smooth(b,7)
offset(b,lambda v:.009+.006*min(1,max(0,(waist+.1-v.co.y)/.15))*(wt(v,d,'upperarm')<.3)+.007*wt(v,d,'upperarm'))
smooth(b,2);rim(b,.007);done(b,'shirt',(.07,.20,.78))
# ショートパンツ
b=bm_of();d=b.verts.layers.deform.verify()
keep(b,lambda f:sum(wt(v,d,'upperarm','lowerarm','hand','thumb','index','middle','ring','pinky','foot','ball') for v in f.verts)<.3*len(f.verts))
cut(b,(0,hip[1]+.06,0),(0,1,0));cut(b,(0,SHORT,0),(0,-1,0))
smooth(b,14,w=lambda v:min(1,max(0,(v.co.y-hip[1]+.17)/.08)))
offset(b,lambda v:.007+.014*min(1,max(0,(hip[1]-v.co.y)/(hip[1]-SHORT))))
rim(b,.008);done(b,'shorts',(.035,.035,.05))
# 靴
def weights_from_body(o):
    m=base.data
    for v in o.data.vertices:
        _,_,fi,_=bvh.find_nearest(v.co);acc={};tot=0
        for vi in m.polygons[fi].vertices:
            q=1/((m.vertices[vi].co-v.co).length+1e-4);tot+=q
            for g in m.vertices[vi].groups:acc[g.group]=acc.get(g.group,0)+g.weight*q
        for g,w in acc.items():o.vertex_groups[g].add([v.index],w/tot,'REPLACE')
ank=J['foot_l'];TOP=ank[1]+.012
for s in(1,-1):
    b=bm_of();keep(b,lambda f:f.calc_center_median().x*s>0 and f.calc_center_median().y<TOP+.03)
    cut(b,(0,TOP+.02,0),(0,1,0));offset(b,lambda v:.007)
    bmesh.ops.holes_fill(b,edges=[e for e in b.edges if e.is_boundary]);m=bpy.data.meshes.new('t');b.to_mesh(m);o=link(m,'t')
    md=o.modifiers.new('r','REMESH');md.mode='VOXEL';md.voxel_size=.0065
    ev=o.evaluated_get(bpy.context.evaluated_depsgraph_get());b=bmesh.new();b.from_mesh(ev.to_mesh());bpy.data.objects.remove(o)
    smooth(b,16)
    for v in b.verts:                                      # 靴底を平らに、つま先を少し反らす
        if v.co.y<.006:v.co.y=-.012
        elif v.co.y<.024:
            c=b.verts;v.co.x+=(v.co.x-ank[0]*s)*.05
    cut(b,(0,TOP,0),(0,1,0));bmesh.ops.holes_fill(b,edges=[])
    dec=bpy.data.meshes.new('t');bmesh.ops.triangulate(b,faces=b.faces[:]);b.to_mesh(dec);o=link(dec,'t');md=o.modifiers.new('d','DECIMATE');md.ratio=.32
    ev=o.evaluated_get(bpy.context.evaluated_depsgraph_get());b=bmesh.new();b.from_mesh(ev.to_mesh());bpy.data.objects.remove(o)
    rim(b,.006);weights_from_body(done(b,'shoe',None))
# 髪
hc=J['head'];top=V[used,1].max();fz=max(V[v][2] for v in used if V[v][1]>top-.12 and abs(V[v][0])<.02)
eye=(cube('joint-l-eye')+cube('joint-r-eye'))/2
def hairline(c):
    """正の値=髪の内側"""
    z=(c.z-eye[2]);x=abs(c.x)                              # z: 前が0付近、後ろが負
    st=lambda a,b,t:(lambda k:k*k*(3-2*k))(min(1,max(0,(t-a)/(b-a))))
    front=eye[1]+.076-.25*max(0,x-.03)+.0022*math.sin(c.x*210+1)+.0015*math.sin(c.x*390)
    y=front+(eye[1]+.006-front)*st(.038,.066,-z)           # もみあげ
    y+=(eye[1]+.030-y)*st(.074,.084,-z)                    # 耳の上
    y+=(eye[1]-.078-y)*st(.112,.140,-z)                    # えりあし
    return c.y-y
b=bm_of();d=b.verts.layers.deform.verify()
keep(b,lambda f:f.calc_center_median().y>eye[1]-.11 and wt(f.verts[0],d,'head','neck')>.5 and bvh.ray_cast(f.calc_center_median()+f.normal*.002,f.normal,.3)[0] is None)
bmesh.ops.subdivide_edges(b,edges=b.edges[:],cuts=2,use_grid_fill=True)
keep(b,lambda f:hairline(f.calc_center_median())>0)
# 一番大きいかたまりだけ残す(耳などの切れ端を除く)
seen=set();best=[]
for f in b.faces:
    if f in seen:continue
    st=[f];seen.add(f);isl=[]
    while st:
        x=st.pop();isl.append(x)
        for e in x.edges:
            for y in e.link_faces:
                if y not in seen:seen.add(y);st.append(y)
    if len(isl)>len(best):best=isl
best=set(best);keep(b,lambda f:f in best);smooth(b,6)
def tuft(v):
    h=max(0,hairline(v.co));k=min(1,h/.035);a=math.atan2(v.co.x,v.co.z-eye[2]+.09)
    up=max(0,min(1,(v.co.y-eye[1]-.05)/.05))
    return .003+k*(.009+.012*up)+k*.0022*math.sin(a*23+v.co.y*60)+k*.0014*math.sin(a*41-v.co.y*90)
offset(b,tuft);smooth(b,1,.3);rim(b,.006);done(b,'hair',(.022,.016,.014))
# 眉
b=bm_of();keep(b,lambda f:abs(f.calc_center_median().y-eye[1]-.02)<.03 and f.calc_center_median().z>eye[2]-.03 and abs(f.calc_center_median().x)<.075 and bvh.ray_cast(f.calc_center_median()+f.normal*.002,f.normal,.3)[0] is None)
bmesh.ops.subdivide_edges(b,edges=b.edges[:],cuts=4,use_grid_fill=True)
def brow(c):
    t=(abs(c.x)-.014)/.040
    return 0<t<1 and abs(c.y-(eye[1]+.0255+.0035*math.sin(t*2.6)-.003*t))<.0043*(1-t*.6)
keep(b,lambda f:brow(f.calc_center_median()));smooth(b,2);offset(b,lambda v:.0014);done(b,'brow',(.03,.02,.018))
# 体: 服に隠れる面を外す
def mask(n):
    im=bpy.data.images.load(f'{SRC}/textures/mpfb_{n}.jpg');w,h=im.size;a=np.array(im.pixels[:]).reshape(h,w,4)[...,0]
    return lambda u,v:float(a[min(h-1,int(v*h)),min(w-1,int(u*w))])
lips=mask('lips')
b=bm_of();d=b.verts.layers.deform.verify();uvl=b.loops.layers.uv.active
def hidden(f):
    c=f.calc_center_median();a=sum(wt(v,d,'upperarm','lowerarm','hand','thumb','index','middle','ring','pinky') for v in f.verts)/len(f.verts)
    if c.y<TOP-.012:return True
    if a>.5:
        s=1 if c.x>0 else -1;return (Vector(SLEEVE*(Mx if s<0 else 1))-c).dot(Vector(arm*(Mx if s<0 else 1)))>.03
    return c.y>SHORT+.03 and (c-Vector(NECK)).dot(Vector((0,.82,.57)))<-.022
keep(b,lambda f:not hidden(f))
col=b.verts.layers.float_color.new('c')
for v in b.verts:
    u=v.link_loops[0][uvl].uv;k=lips(u.x,u.y);c=np.array([.80,.50,.345])*(1-k)+np.array([.62,.27,.22])*k
    if v.co.y>eye[1]-.06 and abs(v.co.x)>.06:c*=np.array([1,.93,.9])
    v[col]=(*c,1)
done(b,'skin','layer')
# 目
for s,g in((1,'helper-l-eye'),(-1,'helper-r-eye')):
    fs=[f for n,f in F if n==g];vs=sorted({v for f in fs for v in f});rm={v:i for i,v in enumerate(vs)};c=V[vs].mean(0)
    b=bmesh.new();bv=[b.verts.new(V[v]) for v in vs];[b.faces.new([bv[rm[v]] for v in f]) for f in fs]
    bmesh.ops.subdivide_edges(b,edges=b.edges[:],cuts=2,use_grid_fill=True)
    col=b.verts.layers.float_color.new('c');r=max(np.linalg.norm(V[v]-c) for v in vs)
    for v in b.verts:
        q=(Vector(v.co)-Vector(c));a=math.hypot(q.x,q.y)/r if q.z>0 else 9
        v[col]=(.012,.008,.008,1) if a<.24 else (.10,.045,.025,1) if a<.5 else (.82,.80,.78,1)
    o=done(b,'eye','layer');o.vertex_groups['head'].add(range(len(o.data.vertices)),1,'REPLACE')
# ---------- 書き出し ----------
P=[];N=[];C=[];SI=[];SW=[];I=[];M=[];n0=0
for o,c in parts:
    m=o.data;st=len(I)
    lay=m.attributes.get('c') if c=='layer' else None
    for v in m.vertices:
        P.append(tuple(v.co));N.append(tuple(v.normal))
        if lay:C.append(lay.data[v.index].color[:3])
        elif o.name.startswith('shoe'):C.append((.85,.85,.83) if v.co.y<.016 else (.88,.15,.03))
        else:C.append(c)
        g=sorted(((x.weight,x.group) for x in v.groups),reverse=True)[:4];t=sum(x[0] for x in g) or 1
        q=[round(x[0]/t*255) for x in g];q[0]+=255-sum(q)
        SW.append(q+[0]*(4-len(q)));SI.append([x[1] for x in g]+[0]*(4-len(g)))
    for f in m.polygons:I+= [x+n0 for x in f.vertices]
    n0+=len(m.vertices);M.append([o.name.split('.')[0],st,len(I)-st]);print(o.name,len(m.vertices),len(m.polygons))
P=np.array(P);lo,hi=P.min(0),P.max(0)
assert len(P)<65536
enc=lambda a,t:base64.b64encode(np.asarray(a).astype(t).tobytes()).decode()
srgb=lambda a:np.where(np.array(a)<=.0031308,np.array(a)*12.92,1.055*np.clip(a,0,1)**(1/2.4)-.055)
data=dict(n=len(P),lo=lo.round(5).tolist(),hi=hi.round(5).tolist(),parts=M,
 bones=[[n,idx.get(rig[n]['parent'],-1),J[n].round(5).tolist(),T[n].round(5).tolist()] for n in names],
 p=enc(np.round((P-lo)/(hi-lo)*65535),'<u2'),nr=enc(np.round(np.array(N)*127),'i1'),c=enc(np.round(srgb(C)*255),'u1'),
 si=enc(SI,'u1'),sw=enc(SW,'u1'),i=enc(I,'<u2'))
open(OUT,'w').write('/* 人体モデル。tools/build_model.py で生成。元データ: MakeHuman/MPFB2 (CC0 1.0) */\nself.MODEL='+json.dumps(data,separators=(',',':'))+';\n')
print('verts',len(P),'tris',len(I)//3,'lo',lo,'hi',hi)
for n in('pelvis','spine_01','spine_02','spine_03','neck_01','head','clavicle_l','upperarm_l','lowerarm_l','hand_l','thigh_l','calf_l','foot_l','ball_l'):print(n,J[n].round(3),T[n].round(3))
