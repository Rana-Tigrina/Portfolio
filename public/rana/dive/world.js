import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {material,shader,sky,water} from './light.js'
const pi=Math.PI,TAU=2*pi,{sin,cos}=Math,V=(...p)=>new T.Vector3(...p)
let seed=798
function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const range=(a,b)=>a+rand()*(b-a)
const ball=new T.SphereGeometry(1,14,10),cube=new T.BoxGeometry(),stick=new T.CylinderGeometry(1,1,1,12)
function put(p,o,x,y,z,a=1,b=a,c=a){p.add(o);o.position.set(x,y,z);o.scale.set(a,b,c);return o}
const group=(p,...a)=>put(p,new T.Group(),...a)
function mesh(p,g,m,...a){return put(p,new T.Mesh(g,m),...a)}
function shape(p,geo,c,x,y,z,a,b,d,k=0){return mesh(p,geo,material(c,k),x,y,z,a,b,d)}
function line(p,list,r,c,k=0,s=14){
 let path=new T.CatmullRomCurve3(list.map(q=>V(...q)))
 return mesh(p,new T.TubeGeometry(path,s,r,5),material(c,k),0,0,0)
}
// Bake static scenery together by shader. The animated cast stays separate.
function batch(p){
 p.updateWorldMatrix(true,true)
 const inv=p.matrixWorld.clone().invert(),sets=new Map()
 p.traverse(o=>{
   if(!o.isMesh)return
   let g=o.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld))
   const k=o.material.uniforms.kind.value
   if(!sets.has(k))sets.set(k,[])
   g.deleteAttribute('uv')
   if(!g.attributes.color){
     const ar=new Float32Array(g.attributes.position.count*3),c=o.material.uniforms.pigment.value
     for(let j=0;j<ar.length;j+=3)c.toArray(ar,j)
     g.setAttribute('color',new T.BufferAttribute(ar,3))
   }
   sets.get(k).push(g)
 })
 p.clear()
 for(const [k,geos] of sets)mesh(p,mergeGeometries(geos),material(0xffffff,k,true),0,0,0)
}
function grid(n,m,fn){
 const pos=[],colors=[],indices=[]
 for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   let [x,y,z,col]=fn(i/n,j/m)
   pos.push(x,y,z);colors.push(col.r,col.g,col.b)
   if(i<n&&j<m){const a=i+j*(n+1);indices.push(a,a+1,a+n+1,a+1,a+n+2,a+n+1)}
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(indices);g.computeVertexNormals();return g
}
const C=c=>new T.Color(c)
function pad(p,x,y,z,r,veins=false){
 const leaf=group(p,x,y,z,r)
 const f=(u,q)=>{
   const a=(u-.5)*6.11,t=q*(1+.024*sin(a*9)+.016*sin(a*23))
   return [t*sin(a),.024*sin(8*a)*q+.055*q*q*q+.032*q,t*cos(a),
     C(0x155233).lerp(C(0x8abd39),q*.7+.2*cos(28*a))]
 }
 mesh(leaf,grid(100,9,f),material(0xffffff,0,true),0,0,0)
 if(veins)for(let i=0;i<26;i++){
   let u=(i+.5)/26
   line(leaf,[.06,.36,.71,.96].map(q=>{let [x,y,z]=f(u,q);return [x,y+.002,z]}),.0028,0x96c957,0,6)
 }
 return leaf
}
function lotus(p,x,y,z,r){
 const cluster=group(p,x,y,z,r)
 for(let j=0;j<3;j++){
   let n=11-2*j
   const petal=grid(7,10,(u,t)=>{
     let a=u*2-1,k=Math.pow(sin(pi*t),.68)
     return [a*(.37-.04*j)*k,(.3+.22*j)*t+.26*t*t+.13*k*a*a,.1+(.97-.27*j)*t,
       C(0xffad54).lerp(C(0xff3285),Math.min(1,t*2)).lerp(C(0xffbfd2),t**4+.18*a*a)]
   })
   for(let i=0;i<n;i++)mesh(cluster,petal,material(0xffffff,6,true),0,0,0,range(.84,1.08)).rotation.y=TAU*(i+j*.49)/n
 }
 shape(cluster,ball,0xff9c15,0,.31,0,.258,.243,.258,3)
 for(let j=0;j<16;j++)shape(cluster,ball,0xffcf53,.26*sin(j*2.4),.44,.26*cos(j*2.4),.042,.147,.041,3)
}
function points(p,items,mode){
 const g=new T.BufferGeometry(),a=[],c=[],s=[]
 for(const [x,y,z,r,col] of items){a.push(x,y,z);C(col).toArray(c,c.length);s.push(r)}
 for(let [key,ar,d] of [['position',a,3],['tone',c,3],['radius',s,1]])g.setAttribute(key,new T.Float32BufferAttribute(ar,d))
 const mat=shader(`attribute vec3 tone;attribute float radius;varying vec3 col;varying float alpha;uniform vec2 res;
 void main(){
 vec3 w=position;float a=1.;
 #if MODE==1
 w.x+=sin(tm*1.42+w.y*5.)*.126;
 w.y=-mod(-w.y-tm*(.29+radius*2.),10.);a=smoothstep(0.,.44,-w.y);
 #elif MODE==2
 w.y=mod(position.y-tm*7.5,8.);
 #elif MODE==3
 w.y+=.18*sin(tm*1.7+position.x);w.x+=sin(tm+position.z)*.21;
 a=.48+.4*sin(tm*1.3+w.z*3.+w.y);
 #elif MODE==4
 float d=clamp(filmTime-3.86+radius*.31,0.,2.6);
 w=vec3(0.,-.07,-2.25)+vec3(position.x*d,position.y*d-2.6*d*d,position.z*d);
 a=smoothstep(.0,.1,d)*(1.-smoothstep(.7,1.,d));
 #endif
 vec4 mv=viewMatrix*vec4(w,1.);
 gl_Position=projectionMatrix*mv;
 gl_PointSize=clamp(res.y*radius/max(.01,-mv.z),1.,500.);
 col=tone;alpha=a*smoothstep(.08,.69,-mv.z);
 #if MODE==0
 if(position.y<0.) alpha*=smoothstep(9.,12.4,filmTime);
 #endif
 }`,`varying vec3 col;varying float alpha;
 void main(){vec2 q=(gl_PointCoord-.5)*2.;float r=length(q);if(r>1.)discard;
 float b=0.;
 #if MODE==0
 b=pow(1.-r,3.)*.67+.79*exp(-r*r*90.);
 #elif MODE==1 || MODE==4
 b=.024+.46*pow(r,9.)+1.4*exp(-80.*dot(q+vec2(.37,.54),q+vec2(.37,.54)))+.45*exp(-60.*dot(q-vec2(.4,.64),q-vec2(.4,.64)));
 #elif MODE==2
 b=.16*max(0.,1.-abs(q.x+.14*q.y)*25.)*(1.-r);
 #else
 b=.79*pow(1.-r,1.9);
 #endif
 gl_FragColor=vec4(col,b*alpha);}`,{},{transparent:true,blending:T.AdditiveBlending,depthWrite:false,defines:{MODE:mode}})
 const o=new T.Points(g,mat);o.frustumCulled=false;p.add(o);return o
}
export function world(scene,assets){
 const g=group(scene,0,0,0),deep=group(scene,0,0,0)
 const dome=assets('Cupola'),arc=assets('Arcade')
 const architecture=material(0xffffff,2,true)
 const plane=mesh(scene,new T.PlaneGeometry(145,145,140,140).rotateX(-pi/2),water,0,0,0)
 const skybox=mesh(scene,new T.SphereGeometry(1,32,18),sky,0,0,0)
 skybox.frustumCulled=false;skybox.renderOrder=-2
 const lanterns=[],low=[],pollen=[],foam=[],rain=[],bubbles=[],glint=[]
 const garden=group(g,0,0,0)
 const pal=group(g,19,.09,11.55,.35);pal.rotation.y=-2.11
 for(let j=-1;j<=1;j++){
   const w=group(pal,j*12.31,0,0)
   mesh(w,arc,architecture,0,0,0)
   const lamp=0xffa635
   shape(w,cube,0x5e221c,0,.22,0,12.4,.55,6.4)
   shape(w,cube,lamp,0,.555,2.85,12.31,.11,.17,3)
   shape(w,cube,0x802f2b,0,9.95,0,12.39,.42,5.5)
   shape(w,cube,0x592020,0,5,-1.72,12.31,9.9,.39)
   const screen=group(w,0,0,0)
   for(let i=-7;i<=7;i++){
     for(let j=0;j<17;j++){
       let y=j*.42+.82
       if(y>8.45-Math.pow(Math.abs(i/7),2)*3.03)continue
       shape(screen,cube,(i+j)%2===0?0xffb655:0xe37226,i*.429,y,-1.45,.21,.21,.08,3).rotation.z=.785
     }
   }
   for(let i=-7;i<=7;i++){
     shape(screen,stick,0xe69f42,i*.783,10.51,1.21,.062,1.28,.062)
     shape(screen,ball,0xffbf62,i*.783,11.23,1.21,.16,.27,.16)
   }
   batch(screen)
   for(let i=-3;i<=3;i++)
     shape(w,stick,0xe5923e,i*.91,5.25,-1.36,.067,6,.067,3)
   for(let i=0;i<5;i++){
     const t=TAU*i/5
     shape(w,ball,lamp,1.14*sin(t),5.6,1.14*cos(t),.22,.58,.22,3)
   }
   let pavilion=group(w,0,10.2,0,j===0?2.22:1.42)
   for(let k=0;k<8;k++)shape(pavilion,stick,0xe39d47,cos(k*pi/4),.82,sin(k*pi/4),.081,1.68,.081)
   shape(pavilion,ball,lamp,0,.78,0,.54,.81,.54,3)
   mesh(pavilion,dome,architecture,0,1.64,0)
   for(let y of [2.6,6.2,11.7])lanterns.push([...w.localToWorld(V(0,y,1.3)).toArray(),6,0xff812b])
 }
 // Distant stepped banks surrounded by cypresses.
 for(let i=0;i<135;i++){
   let t=i*2.4,r=range(33,50),h=range(.6,3.1)
   let x=cos(t)*r,z=sin(t)*r
   shape(garden,ball,0x142449,x,0,z,range(2,6),h,4,5)
   for(let j=0;j<3;j++)shape(garden,ball,j%2?0x153846:0x111f37,x+range(-2,2),h*.63,z+range(-1,1),range(.34,1.42),range(1,3),1,5)
 }
 pad(garden,0,.032,0,1.28,true).rotation.y=-pi*.88
 lotus(garden,-.24,.163,.99,.39)
 for(let i=0;i<58;i++){
   let r=range(2.8,16),x=cos(i*2.4)*r,z=sin(i*2.4)*r
   if((x<0&&z<1&&r<5)||r<3.8)continue
   let size=range(.41,1.16)
   pad(garden,x,.006,z,size).rotation.y=i
   if(i%3==0)lotus(garden,x,.079,z,.58*size)
 }
 for(let [x,z,s] of [[-1.93,1.32,.75],[2,-2.27,.47],[1.48,1.22,.46],[-2.16,2.86,.46],[5,-4.1,.84]])lotus(garden,x,.06,z,s)
 for(let i=0;i<190;i++){
   let x=range(-9,16),z=range(-9,12)
   if(x*x+z*z<4)continue
   glint.push([x,range(.23,3),z,range(.018,.12),0xffb033])
   if(i%5===0){
     shape(garden,ball,0xbb4c20,x,.039,z,.166,.05,.166)
     shape(garden,ball,0xffad31,x,.152,z,.045,.136,.045,3)
     lanterns.push([x,.15,z,.97,0xff8c28])
   }
 }
 // Raindrops on the leaf and lotus blooms at the edge of the lens.
 for(let i=0;i<60;i++){
   let a=i*2.4,r=range(.73,1.21),sz=range(.009,.034)
   if(Math.abs(a%TAU-3.54)<.19)continue
   let x=sin(a)*r,z=cos(a)*r,y=.044+.038*r+.05*r*r*r+.017*sin(8*a+22.1)*r
   shape(garden,ball,0x358238,x,y,z,sz,sz*.7,sz,1)
   shape(garden,ball,0xc9fef5,x-.41*sz,y+.55*sz,z-.22*sz,.23*sz,.16*sz,.19*sz,3)
 }
 lotus(garden,-1.27,.073,-2.56,.43)
 lotus(garden,-1.39,.057,1.34,.69)
 for(let i=0;i<125;i++){
   let a=range(-.12,.96),r=range(24,27),q=range(.36,1.15)
   let y=(1.4+.95*cos(7*a))*(.66+.34*sin(31*a))
   let x=r*cos(a),z=r*sin(a)
   shape(garden,ball,0x092038,x,y-.85,z,q,q+.73,q,5)
   for(let j=0;j<4;j++)shape(garden,ball,j%2?0x0d4650:0x153244,x+q*rand(),y+.38*j,z+q*sin(j),q*.71,q*.85,q*.71,5)
 }
 batch(garden)
 for(let i=0;i<970;i++)rain.push([range(-7,13),rand()*8,range(-10,12),.18,0xb2e2ff])
 points(g,lanterns,0);points(g,rain,2);points(g,glint,3)
 const sub=group(deep,0,0,0)
 // The notched leaf remains overhead after the reflection pass stops.
 pad(sub,0,-.136,0,1.28,true).rotation.y=-pi*.88
 line(sub,[[0,-.1,0],[.23,-2,.04],[.79,-4.4,.32],[.24,-6.9,.51],[.16,-11,.1]],.054,0x326643)
 const arches=[-13.5,-20.1,-26.8,-33.5,-40.2]
 for(let [j,z] of arches.entries()){
   const arch=group(deep,0,-10.68,z)
   mesh(arch,arc,architecture,0,0,0)
   for(let side of [-1,1]){
     let x=side*3.56
     for(let y of [-8.79,-6.25,-4.22]){
       shape(sub,ball,0xffb82c,x,y,z+1.19,.104,.147,.098,3)
       low.push([x,y,z+1.27,1.56,0xff9314])
     }
     // Pendant lattice lamps hanging in each opening.
     const xx=side*2.18
     shape(sub,stick,0xe5932c,xx,-3.73,z+.68,.018,3.24,.018)
     for(let y of [-4.95,-5.79]){
       shape(sub,stick,0xffbf38,xx,y,z+.68,.32,.074,.32)
       shape(sub,ball,0xb57429,xx,y+(y<-5?-.06:.06),z+.68,.289,.17,.29)
     }
     for(let i=0;i<6;i++)shape(sub,stick,0xf3a029,xx+.253*sin(i*pi/3),-5.38,z+.68+.253*cos(i*pi/3),.025,.9,.025)
     shape(sub,ball,0xffba3c,xx,-5.38,z+.68,.22,.48,.22,3)
     low.push([xx,-5.38,z+1.02,2.87,0xff820b])
     if(j===0){
       const wing=group(deep,side*10.6,-10.68,z-4.8,.84);wing.rotation.y=-side*.63
       mesh(wing,arc,architecture,0,0,0)
       mesh(wing,dome,architecture,0,9.87,0,.78)
     }
   }
 }
 // Traces of warm light in the channel below the bench.
 for(let i=0;i<45;i++)for(let s of [-1,1]){
   let z=-i*.82-4,x=s*(1.95+.28*sin(z*.75))
   shape(sub,ball,0xffa224,x,-10.08,z,.079,.079,.079,3)
   low.push([x,-10.04,z,.98,0xffa826])
 }
 for(let i=0;i<13;i++){
   shape(sub,cube,0x123957,0,-10.73,-3*i-4,5.7,.76,2.93)
   for(let s of [-1,1])shape(sub,cube,0xd38a25,s*1.84,-10.32,-3*i-4,.048,.035,3)
 }
 shape(sub,cube,0x0d3645,0,-11.6,-14,100,1,100)
 for(let i=0;i<95;i++){
   let x=range(3,10)*(i%2?-1:1),z=range(-40,4)
   shape(sub,ball,i%3?0x134456:0x233554,x,-10.42,z,range(.5,2),range(.39,1.49),range(.54,2))
 }
 // Root curtain with a clear swim lane, star-shaped submerged flowers.
 for(let i=0;i<145;i++){
   let s=i%2?1:-1,x=s*range(1.73,7),z=range(-11.3,1),h=range(2,8.6)
   if(z> -6&&x<0&&x>-4.9)continue
   if(i%6==0)pad(sub,x,-.032,z,range(.36,.97))
   let xx=range(.06,.28)
   line(sub,Array.from({length:10},(_,k)=>[x+xx*cos(k*1.5+i),-k*h/9,z+.21*sin(k*.98+i)]),range(.009,.032),i%4?0x386446:0xcca635)
   if(i%3===1)for(let j=0;j<7;j++){
     shape(sub,ball,0x539842,x+xx*cos(j*1.5+i)+.076*sin(j+i),-j*h/9,z+.21*sin(j*.98+i),.135,.255,.048).rotation.z=sin(j)*.94
   }
 }
 for(let i=0;i<66;i++){
   let x=range(2.86,6.25)*(i%2?-1:1),z=range(-30,-5),y=range(-10,-9)
   for(let j=0;j<8;j++){
     let a=2.4*j
     const blade=grid(6,17,(u,t)=>[(u-.5)*.53*sin(pi*t)**.87+.18*sin(t*7),t*1.97,.8*t*t+.11*sin(pi*t)*(1-Math.abs(u*2-1)),C(0x15273f).lerp(C(i%3?0x15a29b:0xff1055),t)])
     mesh(sub,blade,material(0xffffff,0,true),x,y,z,range(.45,1.46)).rotation.y=a
   }
   if(i%4===0)lotus(sub,x,y+.2,z,.59)
 }
 // The far screen is pierced like a flower. Its backlight draws the eye down the canal.
 const screen=group(deep,0,-6.27,-32.48,.87)
 for(let i=0;i<16;i++){
   let a=i*pi/8
   let stem=group(screen,0,0,0);stem.rotation.z=a
   shape(stem,ball,0xce0c35,0,2.54,.088,.102,.156,.083,2)
   shape(stem,ball,0xffab36,0,2.54,0,.17,.22,.094,2)
   for(let l of [-1,1]){
     let leaf=shape(stem,ball,0xffb422,.122*l,1.47,0,.059,.254,.099,2)
     leaf.rotation.z=.39*l
   }
   const petal=[]
   for(let k=0;k<=28;k++){let b=k*pi/14;petal.push([.285*sin(b)*(.86-.39*cos(b)),1.58-1.2*cos(b),0])}
   line(stem,petal,.056,0xffab27,2,22)
   shape(stem,ball,0xff9614,0,1.87,0,.088,.43,.079,3)
   shape(stem,ball,0xffb04d,0,2.97,0,.073,.083,.08,3)
 }
 for(let r of [.52,.73,2.88,3.07])mesh(screen,new T.TorusGeometry(r,.038,6,72),material(0xffaa19,3),0,0,0)
 shape(screen,ball,0xffbb42,0,0,0,.43,.43,.27,3)
 shape(screen,new T.CircleGeometry(3.09,64),0x092b47,0,0,-.22,1,1,1,5)
 batch(screen)
 low.push([0,-6.27,-31.95,8.2,0xff8c0b],[0,-6.27,-31.87,3,0xffbf45])
 batch(sub)
 for(let i=0;i<2100;i++)pollen.push([range(-8,8),range(-10,-.4),range(-32,3),range(.012,.061),i%4?0x91ffff:0xffc140])
 for(let i=0;i<320;i++)bubbles.push([range(-6,6),rand()*9,range(-26,0),range(.024,.15),0xbbffff])
 for(let i=0;i<204;i++)foam.push([range(-1.5,1.5),range(.67,2.85),range(-1.5,1.5),range(.019,.118),0xdafaff])
 points(deep,low,0);points(deep,pollen,3);points(deep,bubbles,1);points(scene,foam,4)
 const shoal=[]
 // An expanding scalloped splash, with a second rim following behind.
 const crown=group(scene,0,0,-2.24)
 const splash=grid(168,9,(u,v)=>{
   let a=u*TAU,r=.35+.36*v*v+.058*sin(a*7)
   let height=.27+.42*(.5+.5*sin(a*13+.42*cos(a*8)))**4+.18*sin(a*6)
   return [r*sin(a),v*height-.041,r*cos(a),C(0x56cbef).lerp(C(0xfffdec),v**4)]
 })
 const spray=shader(`
   varying vec3 p;
   void main(){
     p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,`
   varying vec3 p;
   void main(){
     float f=fb(p.xz*34.+p.y*11.);
     float rim=smoothstep(.64,.71,length(p.xz)+.03*f);
     float shine=net(p.xz*9.+p.y*3.);
     vec3 tint=mix(vec3(.036,.43,.61),vec3(.77,1.5,1.94),.29*shine+.57*rim);
     gl_FragColor=vec4(tint,.14+.28*f*f+.35*shine+.31*rim);
   }`,{},{side:T.DoubleSide,transparent:true,depthWrite:false})
 mesh(crown,splash,spray,0,0,0)
 for(let i=0;i<59;i++){
   let a=i*2.4,sz=.008+.018*(1+sin(i*9.2))*.5
   shape(crown,ball,0xbce6f4,sin(a)*.68,.22+.43*(.55+.45*sin(i*1.48)),cos(a)*.68,sz,sz*1.38,sz,3)
 }
 for(let i=0;i<2;i++)mesh(crown,new T.TorusGeometry(.45+i*.16,.016,5,90),material(0xaaefff,3),0,.05,0).rotation.x=pi/2
 for(let i=0;i<62;i++){
   const fish=group(deep,0,0,0,range(.51,1.11))
   const tint=[0xffac24,0xf74063,0x9febf2,0xffd147][i%4]
   shape(fish,ball,tint,0,0,0,.204,.092,.059,6)
   shape(fish,ball,0xffdfa0,-.041,.08,0,.071,.03,.01,6).rotation.z=-.52
   shape(fish,ball,0x112639,.124,.019,.037,.018,.018,.018)
   const tail=group(fish,-.16,0,0)
   for(let s of [-1,1])shape(tail,ball,tint,-.043,s*.04,0,.098,.035,.012,6).rotation.z=-s*.65
   shoal.push({fish,tail,x:range(-4,4),y:range(-2,2.4),z:range(-2,2),s:i%2?1:-1})
 }
 return {plane,update(t){
   deep.visible=t>3.40;g.visible=t<4.93
   const splashT=Math.max(0,Math.min(1,(t-3.61)/.84))
   crown.visible=splashT>0&&splashT<1
   const r=.43+splashT*1.72
   crown.scale.set(r,.77*sin(pi*splashT)**1.57,r)
   for(let [i,{fish,tail,x,y,z,s}] of shoal.entries()){
     let u=t-11.47-.18*x,split=Math.max(0,u)**1.58
     let a=i<39?x*.61+s*(split*1.34+.48*sin(u+i)):x*1.33+2*sin(t+i)
     fish.position.set(a,-6.17+y+.26*sin(i*1.4+t*2.18),z-(i<39?9.92:19)-.23*t)
     fish.visible=Math.abs(a)<12;fish.rotation.y=i<39?(s<0?pi-.45:.45):Math.atan2(.36,2*cos(t+i))
     fish.rotation.z=.32*cos(i+t*2)
     tail.rotation.y=.84*sin(i+t*13)
   }
 }}
}
