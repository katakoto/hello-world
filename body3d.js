/* 3Dの見本。model.js の人体に骨格を組み、姿勢の指定から関節角をIKで解いて描く。
座標(m): x=画面右(立位で体の正面), y=上, z=手前(立位で体の右側)
姿勢:  lift: 途中で足と腰を浮かせる高さ
 p 骨盤[x,y]  t 骨盤の向き(度,90=直立,180=あおむけ,0=うつぶせ)  c 背骨の丸め(+前)  tw ひねり(+左)  n 首(+前)  roll 長軸まわり
 hr/hl 手首: [x,y,外] | ['a',角度,長さ,外](肩から) | ['h'](頭の後ろ)   er/el ひじの向き[前,上,外](胸基準)  g 手のひらを床につける度合い[右,左]
 fr/fl 足首: [x,y,外] | ['a',角度,長さ,外](股関節から)  ar/al つま先の向き(度)  tr/tl つま先の反り  ko ひざの開き  fy 足先の開き */
const POSE3=(()=>{
 const R=Math.PI/180,L=.828,T=.45;
 const S={p:[0,.895],t:90,hr:[.05,.865,.27],hl:[.05,.865,.27],fr:[0,.07,.12],fl:[0,.07,.12]};
 const arm={er:[-1,-.3,.15],el:[-1,-.3,.15]},F=[.33,1.24,.13],B=[-.13,1.02,.25];
 const line=(x,y,a)=>({p:[x+L*Math.cos(a*R),y+L*Math.sin(a*R)],t:a});
 const prone={fr:[-.8,.145,.1],fl:[-.8,.145,.1],ar:-72,al:-72,tr:62,tl:62,g:[1,1],n:-12};
 const PK={...prone,er:[1,-.8,.1],el:[1,-.8,.1],hr:[.72,.045,.13],hl:[.72,.045,.13]};
 const U={...prone,er:[-.3,-1,.55],el:[-.3,-1,.55],hr:[.41,.05,.23],hl:[.41,.05,.23]};
 const LB={p:[0,.09],t:180,n:-2,fr:[.43,.07,.12],fl:[.43,.07,.12],hr:[.03,.05,.3],hl:[.03,.05,.3],g:[1,1],hf:[1,0,0]};
 const DB={...LB,g:[0,0],hr:['a',90,.5,.0],hl:['a',90,.5,.0],fr:[.42,.53,.11],fl:[.42,.53,.11],ar:65,al:65};
 const Q={p:[-.25,.455],t:13,n:-14,hr:[.19,.05,.18],hl:[.19,.05,.18],g:[1,1],er:[-.2,-1,.4],el:[-.2,-1,.4],fr:[-.665,.068,.11],fl:[-.665,.068,.11],ar:180,al:180};
 const BK={...LB,c:32,n:20,g:[0,0],hr:['h'],hl:['h'],er:[.25,.25,1],el:[.25,.25,1]};
 const V={roll:-90,abs:1,nat:1,fr:[-.795,.15,.0],fl:[-.795,.055,.0],hl:[0,0,0],g:[0,1],hf:[0,0,1]};
 const sq={...S,ko:.28,fy:14,fr:[0,.07,.17],fl:[0,.07,.17]};
 const cob={fr:[-.825,.075,.11],fl:[-.825,.075,.11],ar:180,al:180,hr:[.40,.05,.24],hl:[.40,.05,.24],g:[1,1],er:[-.5,-1,.2],el:[-.5,-1,.2]};
 const chi={fr:[-.40,.068,.1],fl:[-.40,.068,.1],ar:180,al:180,ko:.5,hr:[.56,.05,.18],hl:[.56,.05,.18],g:[1,1],er:[-.4,-.4,1],el:[-.4,-.4,1]};
 const ln=(o,i)=>({...S,p:[-.33,.525],t:88,hr:[-.30,.86,.24],hl:[-.30,.86,.24],er:[-1,0,.6],el:[-1,0,.6],['f'+o]:[0,.07,.11],['f'+i]:[-.73,.155,.11],['a'+i]:-62,['t'+i]:58});
 const both=(o)=>({...S,...arm,...o});
 return{
  march:{v:0,f:[both({fr:[.25,.40,.11],ar:-25,hr:B,hl:F}),both({fl:[.25,.40,.11],al:-25,hl:B,hr:F})]},
  knee:{v:0,f:[both({p:[0,.9],fr:[.37,.50,.11],ar:-20,hr:B,hl:F}),both({p:[0,.9],fl:[.37,.50,.11],al:-20,hl:B,hr:F})]},
  squat:{v:0,f:[sq,{...sq,p:[-.29,.50],t:60,c:6,n:-16,hr:[.44,.93,.15],hl:[.44,.93,.15],er:[0,-1,.25],el:[0,-1,.25]}]},
  lunge:{v:0,lift:[.07,0],f:[S,ln('r','l'),S,ln('l','r')]},
  plank:{v:1,f:[{...PK,...line(-.8,.145,6.6)},{...PK,...line(-.8,.145,7.2),c:3}]},
  climb:{v:1,lift:[.13,.05],f:[{...U,...line(-.8,.145,18),c:8,fr:[-.02,.19,.11],ar:-80,tr:20},{...U,...line(-.8,.145,18),c:8,fl:[-.02,.19,.11],al:-80,tl:20}]},
  push:{v:1,f:[{...U,...line(-.8,.145,18)},{...U,...line(-.8,.145,4.5)}]},
  crunch:{v:1,f:[{...LB,g:[0,0],hr:[.05,.21,.17],hl:[.05,.21,.17]},{...LB,g:[0,0],c:31,n:20,hr:[.20,.37,.15],hl:[.20,.37,.15]}]},
  dead:{v:1,f:[DB,{...DB,hl:['a',168,.5,.03],fr:['a',9,L-.01,.11]},DB,{...DB,hr:['a',168,.5,.03],fl:['a',9,L-.01,.11]}]},
  raise:{v:1,f:[{...LB,fr:['a',84,L-.004,.07],fl:['a',84,L-.004,.07],ar:140,al:140},{...LB,fr:['a',12,L-.004,.07],fl:['a',12,L-.004,.07],ar:65,al:65}]},
  bridge:{v:1,f:[LB,{...LB,p:[-T+T*Math.cos(32*R),.105+T*Math.sin(32*R)],t:212,n:54}]},
  bird:{v:1,w:2.5,f:[Q,{...Q,g:[1,0],hl:['a',8,.505,.02],fr:['a',180,L-.004,.1],ar:200},Q,{...Q,g:[0,1],hr:['a',8,.505,.02],fl:['a',180,L-.004,.1],al:200}]},
  bike:{v:1,f:[{...BK,tw:-30,fr:[.22,.44,.1],fl:['a',14,L-.01,.1],ar:40,al:50},{...BK,tw:30,fl:[.22,.44,.1],fr:['a',14,L-.01,.1],al:40,ar:50}]},
  side:{v:1,y:8,f:[{...V,p:[.02,.265],t:27,hr:['a',90,.5,.0]},{...V,p:[0,.347],t:16.6,hr:['a',90,.5,.0]}]},
  cobra:{v:1,f:[{...cob,p:[0,.148],t:8,c:-34,n:-8},{...cob,p:[0,.148],t:10,c:-46,n:-10}]},
  child:{v:1,f:[{...chi,p:[-.33,.262],t:14,c:22,n:-6},{...chi,p:[-.34,.245],t:13,c:25,n:-4}]}
 }})();

async function Body3D(canvas,src='https://cdn.jsdelivr.net/npm/three@0.186.1/build/three.module.js'){
 const X=await import(src),M=self.MODEL,{Vector3:V3,Quaternion:Qn,Matrix4:M4}=X,R=Math.PI/180;
 const r=new X.WebGLRenderer({canvas,antialias:true,alpha:true});r.setPixelRatio(Math.min(devicePixelRatio,2));
 r.shadowMap.enabled=true;r.shadowMap.type=X.PCFSoftShadowMap;
 const scene=new X.Scene(),cam=new X.PerspectiveCamera(24,1,.1,40);
 scene.add(new X.HemisphereLight('#fff4ec','#ff9a66',1.7));
 const key=new X.DirectionalLight('#fff6ea',2.4);key.position.set(1.6,4.2,3);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.0004;key.shadow.normalBias=.012;key.shadow.radius=5;
 Object.assign(key.shadow.camera,{left:-1.5,right:1.5,top:1.8,bottom:-1.3,near:1,far:9});scene.add(key);
 const rim=new X.DirectionalLight('#ffd9c0',1.5);rim.position.set(-2.5,2.5,-3);scene.add(rim);
 /* 床とマット */
 const sh=new X.Mesh(new X.PlaneGeometry(12,12),new X.ShadowMaterial({opacity:.22}));sh.rotation.x=-Math.PI/2;sh.position.y=-.038;sh.receiveShadow=true;scene.add(sh);
 const shp=new X.Shape(),w=1.02,h=.38,c=.05;shp.moveTo(-w+c,-h);shp.lineTo(w-c,-h);shp.quadraticCurveTo(w,-h,w,-h+c);shp.lineTo(w,h-c);shp.quadraticCurveTo(w,h,w-c,h);shp.lineTo(-w+c,h);shp.quadraticCurveTo(-w,h,-w,h-c);shp.lineTo(-w,-h+c);shp.quadraticCurveTo(-w,-h,-w+c,-h);
 const mat=new X.Mesh(new X.ExtrudeGeometry(shp,{depth:.018,bevelEnabled:true,bevelSize:.004,bevelThickness:.004,bevelSegments:2}),new X.MeshStandardMaterial({color:'#e6dbd2',roughness:.95}));
 mat.rotation.x=-Math.PI/2;mat.position.y=-.034;mat.receiveShadow=true;mat.castShadow=true;scene.add(mat);
 /* 体 */
 const raw=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0)),G=new X.BufferGeometry();
 {const q=new Uint16Array(raw(M.p).buffer),a=new Float32Array(q.length);for(let i=0;i<q.length;i++)a[i]=M.lo[i%3]+q[i]/65535*(M.hi[i%3]-M.lo[i%3]);
  G.setAttribute('position',new X.BufferAttribute(a,3));G.setAttribute('normal',new X.BufferAttribute(new Int8Array(raw(M.nr).buffer),3,true));
  const k=raw(M.c),f=new Float32Array(k.length),col=new X.Color();for(let i=0;i<k.length;i+=3){col.setRGB(k[i]/255,k[i+1]/255,k[i+2]/255,X.SRGBColorSpace);f.set([col.r,col.g,col.b],i)}
  G.setAttribute('color',new X.BufferAttribute(f,3));G.setAttribute('skinIndex',new X.BufferAttribute(raw(M.si),4));G.setAttribute('skinWeight',new X.BufferAttribute(raw(M.sw),4,true));G.setIndex(new X.BufferAttribute(new Uint16Array(raw(M.i).buffer),1))}
 const rough={skin:.62,eye:.15,hair:.7,shirt:.88,shorts:.92,shoe:.6},mats=M.parts.map(([n,s,k],i)=>{G.addGroup(s,k,i);return new X.MeshStandardMaterial({vertexColors:true,roughness:rough[n]??.8,side:/shirt|shorts|shoe|hair/.test(n)?X.DoubleSide:X.FrontSide})});
 const J={},E={},I={},W={},O={},bones=M.bones.map(([n,p,j,t],i)=>{const b=new X.Bone();J[n]=new V3(...j);E[n]=new V3(...t);I[n]=i;W[n]=new Qn;O[n]=new V3;if(p>=0)b.position.copy(J[n]).sub(J[M.bones[p][0]]);else b.position.copy(J[n]);return b});
 M.bones.forEach(([,p],i)=>p>=0&&bones[p].add(bones[i]));
 const mesh=new X.SkinnedMesh(G,mats);mesh.add(bones[0]);mesh.updateMatrixWorld(true);mesh.bind(new X.Skeleton(bones));mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;
 const fig=new X.Group();fig.add(mesh);scene.add(fig);
 /* ---- 姿勢を解く ---- */
 const v=(a,b,c)=>new V3(a,b,c),ax=v(1,0,0),ay=v(0,1,0),az=v(0,0,1),par=M.bones.map(b=>b[1]);
 const basis=(a,b)=>{const x=a.clone().normalize(),z=x.clone().cross(b).normalize(),y=z.clone().cross(x);return new Qn().setFromRotationMatrix(new M4().makeBasis(x,y,z))};
 const turn=(a0,b0,a1,b1)=>basis(a1,b1).multiply(basis(a0,b0).invert());
 const rx=d=>new Qn().setFromAxisAngle(ax,d*R),ry=d=>new Qn().setFromAxisAngle(ay,d*R),rz=d=>new Qn().setFromAxisAngle(az,d*R);
 const place=n=>{const p=par[I[n]];if(p>=0){const q=M.bones[p][0];O[n].copy(J[n]).sub(J[q]).applyQuaternion(W[q]).add(O[q])}return O[n]};
 const set=(n,q)=>{place(n);W[n].copy(q)};
 const perp=(a,d)=>a.clone().addScaledVector(d,-a.dot(d)).normalize();
 const rest={};for(const s of['l','r'])for(const[k,a,b,c0]of[['leg','thigh_','calf_','foot_'],['arm','upperarm_','lowerarm_','hand_']]){
  const A=J[a+s],B=J[b+s],C=J[c0+s],d1=B.clone().sub(A),d2=C.clone().sub(B),d=C.clone().sub(A).normalize();
  const pole=k==='leg'?v(0,0,1):perp(B.clone().sub(A),d);rest[k+s]={l1:d1.length(),l2:d2.length(),d1:d1.normalize(),d2:d2.normalize(),h:perp(pole,d).cross(d).normalize()}}
 const hand={};for(const s of['l','r']){const f=J['middle_01_'+s].clone().sub(J['hand_'+s]).normalize(),q=J['index_01_'+s].clone().sub(J['pinky_01_'+s]),n=f.clone().cross(q).normalize();if(s==='r')n.negate();hand[s]={f,n,a:f.clone().cross(n).normalize()}}
 function limb(k,s,a,b,target,pole){const q=rest[k+s],A=O[a+s],d=target.clone().sub(A),D=Math.min(d.length(),(q.l1+q.l2)*.9995);d.normalize();
  const m=(q.l1*q.l1-q.l2*q.l2+D*D)/(2*D),e=Math.sqrt(Math.max(0,q.l1*q.l1-m*m)),p=perp(pole,d),h=p.clone().cross(d);
  const d1=d.clone().multiplyScalar(m).addScaledVector(p,e).normalize(),mid=A.clone().addScaledVector(d1,q.l1),d2=A.clone().addScaledVector(d,D).sub(mid).normalize();
  W[a+s].copy(turn(q.d1,q.h,d1,h));set(b+s,turn(q.d2,q.h,d2,h));return d2}
 const at=(q,o,z,deg)=>v(o.x+q[2]*Math.cos(q[1]*R),o.y+q[2]*Math.sin(q[1]*R),o.z+z*(q[3]||0));
 const num=(o,k,d=0)=>o[k]??d,lerp=(a,b,k)=>a+(b-a)*k;
 const torso=o=>{const t=o.t*R,u=v(Math.cos(t),Math.sin(t),0),f=v(Math.sin(t),-Math.cos(t),0).applyAxisAngle(u,num(o,'roll')*R),l=u.clone().cross(f);
  O.pelvis.set(o.p[0],o.p[1],0);W.pelvis.setFromRotationMatrix(new M4().makeBasis(l,u,f));
  let p='pelvis';for(const n of['spine_01','spine_02','spine_03']){set(n,W[p].clone().multiply(ry(num(o,'tw')/3)).multiply(rx(num(o,'c')*{spine_01:.22,spine_02:.33,spine_03:.45}[n])));p=n}
  set('neck_01',W.spine_03.clone().multiply(rx(num(o,'n')*.5)));set('head',W.neck_01.clone().multiply(ry(-num(o,'tw')*.3)).multiply(rx(num(o,'n')*.5)));
  for(const s of['l','r']){set('clavicle_'+s,W.spine_03);place('upperarm_'+s);place('thigh_'+s)}return f};
 /* 指定(手足の目標)を世界座標に直す */
 function goals(o){torso(o);const g={};for(const s of['r','l']){const z=s==='r'?1:-1;
  const H=o['h'+s],F=o['f'+s];
  g['f'+s]=F[0]==='a'?v(O['thigh_'+s].x+F[2]*Math.cos(F[1]*R),O['thigh_'+s].y+F[2]*Math.sin(F[1]*R),z*F[3]):v(F[0],F[1],o.abs?F[2]:z*F[2]);
  const sd=O['upperarm_'+s];
  g['h'+s]=H[0]==='a'?v(sd.x+H[2]*Math.cos(H[1]*R),sd.y+H[2]*Math.sin(H[1]*R),sd.z+z*H[3]):H[0]==='h'?v(-z*.095,.085,-.055).applyQuaternion(W.head).add(O.head):v(H[0],H[1],o.abs?H[2]:z*H[2])}
  if(o.abs){const e=O.upperarm_l;g.hl=v(e.x+.02,.05,e.z+.262)}
  return g}
 function pose(a,b,k,lift=[0,0]){const hop=Math.sin(Math.PI*k);
  const o={p:[lerp(a.p[0],b.p[0],k),lerp(a.p[1],b.p[1],k)+hop*lift[1]]};for(const[n,d]of[['t',0],['c',0],['tw',0],['n',0],['roll',0],['ko',.06],['fy',5],['ar',0],['al',0],['tr',0],['tl',0]])o[n]=lerp(num(a,n,d),num(b,n,d),k);
  o.abs=b.abs;for(const s of['r','l'])for(const c0 of['h','f']){const x=a[c0+s],y=b[c0+s];o[c0+s]=x[0]==='a'&&y[0]==='a'?['a',lerp(x[1],y[1],k),lerp(x[2],y[2],k),lerp(x[3],y[3],k)]:x[0]==='h'&&y[0]==='h'?x:null}
  const mix=['hr','hl','fr','fl'].filter(n=>!o[n]),ga=mix.length&&goals({...a}),A=mix.map(n=>ga[n].clone()),gb=mix.length&&goals({...b}),B=mix.map(n=>gb[n]);
  for(const n of mix)o[n]=[0,0,0];const f=(()=>{const g=goals(o);mix.forEach((n,i)=>{const far=A[i].distanceTo(B[i]);g[n]=A[i].lerp(B[i],k);if(n[0]==='f'&&far>.2)g[n].y+=hop*lift[0]});return g})(),front=torso(o);
  for(const s of['l','r']){const z=s==='r'?1:-1,sx=s==='l'?1:-1;
   /* 脚 */
   limb('leg',s,'thigh_','calf_',f['f'+s],front.clone().add(v(0,0,o.abs?0:z*o.ko)));place('foot_'+s);
   if(b.nat)W['foot_'+s].copy(W['calf_'+s]).multiply(rx(8));
   else{const q=o['a'+s]*R,d=v(Math.cos(q),Math.sin(q),0),u=v(-Math.sin(q),Math.cos(q),0);d.applyAxisAngle(u,-z*o.fy*R);W['foot_'+s].setFromRotationMatrix(new M4().makeBasis(u.clone().cross(d),u,d))}
   set('ball_'+s,W['foot_'+s].clone().multiply(rx(-o['t'+s])));
   /* 腕: 上げるほど鎖骨も持ち上がる */
   const up=f['h'+s].clone().sub(O['upperarm_'+s]).normalize().dot(ay.clone().applyQuaternion(W.spine_03)),cl=Math.max(0,Math.min(1,(up+.25)/1.2));
   set('clavicle_'+s,W.spine_03.clone().multiply(rz(sx*cl*cl*24)));const old=O['upperarm_'+s].clone();place('upperarm_'+s);
   f['h'+s].addScaledVector(O['upperarm_'+s].clone().sub(old),lerp(+(a['h'+s][0]==='a'),+(b['h'+s][0]==='a'),k));
   const ea=a['e'+s]||[-.9,-.4,.45],eb=b['e'+s]||[-.9,-.4,.45],m=[0,1,2].map(i=>lerp(ea[i],eb[i],k));
   const pole=o.abs?(s==='l'?v(0,-1,0):v(-1,0,0)):v(sx*m[2],m[1],m[0]).applyQuaternion(W.spine_03);
   limb('arm',s,'upperarm_','lowerarm_',f['h'+s],pole);place('hand_'+s);
   const i=s==='r'?0:1,g=lerp((a.g||[0,0])[i],(b.g||[0,0])[i],k),H=hand[s],fore=W['lowerarm_'+s].clone(),free=fore.clone();
   if(g>0){const hf=b.hf||a.hf||[1,0,0],flat=turn(H.f,H.n,v(hf[0],0,hf[2]),v(0,-1,0));
    /* 前腕のねじれを手首だけに集めない */
    const rel=fore.clone().invert().multiply(flat),d=rest['arm'+s].d2,pj=d.clone().multiplyScalar(rel.x*d.x+rel.y*d.y+rel.z*d.z),tw=new Qn(pj.x,pj.y,pj.z,rel.w);
    if(tw.length()>1e-4){tw.normalize();if(tw.w<0)tw.set(-tw.x,-tw.y,-tw.z,-tw.w);W['lowerarm_'+s].copy(fore).multiply(new Qn().slerp(tw,.6*g));}
    free.slerp(flat,g)}
   W['hand_'+s].copy(free);
   for(const n of['thumb','index','middle','ring','pinky']){let q=W['hand_'+s];const e=(1-g)*(n==='thumb'?6:16);for(const j of['_01_','_02_','_03_']){q=q.clone().multiply(new Qn().setFromAxisAngle(H.a,e*R));set(n+j+s,q)}}
  }
  bones.forEach((x,i)=>{const n=M.bones[i][0],p=par[i];x.quaternion.copy(p<0?W[n]:W[M.bones[p][0]].clone().invert().multiply(W[n]))});bones[0].position.copy(O.pelvis)}
 /* ---- カメラ ---- */
 const look={y:.79,h:2.12,w:1.3},now={...look,yaw:32,pitch:9};let size='',key0='';
 function draw(ex,i,k,{flip=false,yaw=0,snap=false}={}){
  const P=POSE3[ex],n=P.f.length,low=P.v===1;
  const goal={y:low?.3:.79,h:low?1.08:2.12,w:P.w||(low?2.08:1.2),yaw,pitch:low?15:9};
  if(ex==='raise'||ex==='dead')goal.h=1.25,goal.y=.42;if(ex==='side')goal.h=1.32,goal.y=.43;
  for(const q in goal)now[q]=snap?goal[q]:now[q]+(goal[q]-now[q])*.12;
  const cw=canvas.clientWidth,ch=canvas.clientHeight;if(!cw||!ch)return;
  const sz=cw+'x'+ch,ky=[ex,i,k.toFixed(4),flip,sz,now.yaw.toFixed(2),now.y.toFixed(4),now.w.toFixed(4)].join();if(ky===key0)return;key0=ky;
  if(sz!==size){size=sz;r.setSize(cw,ch,false);cam.aspect=cw/ch}
  pose(P.f[(i+n-1)%n],P.f[i],k,P.lift);fig.scale.x=flip?-1:1;
  const a=Math.abs(Math.cos(now.yaw*R)),w=now.w*a+1.05*(1-a)+.1,t=Math.tan(12*R),d=Math.max(now.h/2/t,w/2/t/cam.aspect)+.45,y=now.yaw*R,p=now.pitch*R;
  cam.position.set(Math.sin(y)*Math.cos(p)*d,now.y+Math.sin(p)*d,Math.cos(y)*Math.cos(p)*d);cam.lookAt(0,now.y,0);cam.updateProjectionMatrix();r.render(scene,cam)}
 /* 検査用: 部位ごとの最低点 */
 function probe(ex,i,k){const P=POSE3[ex],n=P.f.length;pose(P.f[(i+n-1)%n],P.f[i],k,P.lift);fig.scale.x=1;fig.updateMatrixWorld(true);const q=new V3,res={},si=G.attributes.skinIndex,sw=G.attributes.skinWeight;
  for(let j=0;j<M.n;j+=3){mesh.getVertexPosition(j,q);const b=M.bones[si.getX(j)][0].replace(/_0\d|(thumb|index|middle|ring|pinky)/g,m=>/_/.test(m)?'':'fingers');if(!(b in res)||q.y<res[b])res[b]=q.y}
  return res}
 return{draw,probe,joints:O}}
