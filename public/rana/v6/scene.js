import * as T from 'https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js'

const $=s=>document.querySelector(s),{sin,cos,PI,abs,max,min}=Math,TAU=2*PI
const view=new T.WebGLRenderer({canvas:$('canvas'),antialias:true})
const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.045,175)
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const clamp=x=>max(0,min(1,x)),ease=x=>clamp(x)**2*(3-2*clamp(x)),mix=(a,b,k)=>a+(b-a)*k
let t=0,wall=0,phone=false,play=false,reverseView=false,time=0
const ramp=(a,b)=>ease((t-a)/(b-a)),jump=(a,b)=>sin(PI*clamp((t-a)/(b-a)))
const inside=(a,b)=>t>=a&&t<b
let seed=44
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
function group(p,x=0,y=0,z=0){const a=new T.Group();p.add(a);a.position.set(x,y,z);return a}
const mats=new Map(),sphere=new T.SphereGeometry(1,20,14),cube=new T.BoxGeometry(),cyl=new T.CylinderGeometry(1,1,1,20)
function shape(p,geo,c,x,y,z,w=1,h=1,d=1){
 if(!mats.has(c))mats.set(c,c.isMaterial?c:typeof c==='string'?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:c,roughness:.62}))
 const a=new T.Mesh(geo,mats.get(c));a.position.set(x,y,z);a.scale.set(w,h,d);p.add(a);return a
}
const oval=(p,c,...a)=>shape(p,sphere,c,...a),box=(p,c,...a)=>shape(p,cube,c,...a),rod=(p,c,...a)=>shape(p,cyl,c,...a)
function tube(p,c,r,...points){return shape(p,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(a=>v(...a))),18,r,7),c,0,0,0)}
function hoop(p,c,x,y,z,r,tube=.015){const a=shape(p,new T.TorusGeometry(r,tube,6,66),c,x,y,z);a.rotation.x=PI/2;return a}
const sun=0xffaf44,honey='#ffdb83',pink=0xfa6880,stone=0xbc6345,cream=0xffdda3,leaf=0x29835a,ink=0x102338
const land=group(scene),deep=group(scene),sky=group(land),pond=group(land),gate=group(land)
const hemi=new T.HemisphereLight(0xfff8ef,0x5682bd,1.6)
scene.add(hemi)
const key=new T.DirectionalLight(0xffdfb7,2.15),rim=new T.DirectionalLight(0x5ff5ff,2.7)
key.position.set(-4,7,4);rim.position.set(2,4,-5);scene.add(key,rim)
const fog=new T.FogExp2(0x396487,.024);scene.fog=fog
const color=(hex)=>new T.Color(hex)
function glowTexture(){
 const a=document.createElement('canvas');a.width=a.height=96
 const b=a.getContext('2d'),g=b.createRadialGradient(48,48,0,48,48,48)
 g.addColorStop(0,'#ffffffff');g.addColorStop(.25,'#ffffff77');g.addColorStop(1,'#ffffff00')
 b.fillStyle=g;b.fillRect(0,0,96,96);return new T.CanvasTexture(a)
}
const flare=glowTexture()
function halo(p,x,y,z,c,w,opacity=.6){
 const s=new T.Sprite(new T.SpriteMaterial({map:flare,color:c,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending}))
 p.add(s);s.position.set(x,y,z);s.scale.set(w,w,1);return s
}
const gradient=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{night:{value:0},sub:{value:0}},vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`
 varying vec3 dir;uniform float night,sub;
 void main(){vec3 d=normalize(dir); float a=smoothstep(-.09,.55,d.y);
 vec3 c=mix(vec3(1.,.34,.16),vec3(.04,.056,.259),a);
 c=mix(c,mix(vec3(.092,.25,.32),vec3(.004,.009,.065),a),night);
 c=mix(c,mix(vec3(.002,.009,.068),vec3(.012,.51,.57),smoothstep(-.34,1.,d.y)),sub);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`})
const dome=shape(scene,new T.SphereGeometry(125,24,16),gradient,0,0,0)
const waterMat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{clock:{value:0},night:{value:0}},vertexShader:'varying vec3 pos;void main(){pos=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}',fragmentShader:`
 varying vec3 pos;uniform float clock,night;
 void main(){float x=pos.x,z=pos.z,t=clock;
 float d=length(cameraPosition-pos);
 float f=sin(8.*z+1.32*sin(x*3.+t)+t)+.46*cos(16.*z+x*4.7-1.4*t)+.2*cos(x*9.+33.*z+t);
 f*=.6+.35*sin(x*4.+z+1.3*t);
 float a=abs(normalize(cameraPosition-pos).y);
 vec3 col=mix(vec3(.021,.142,.26),vec3(.004,.07,.109),smoothstep(.04,.62,a));
 float arch=sin((x+.12*f)*1.9);
 col+=vec3(.052,.026,.037)*arch*arch*smoothstep(2.,15.,d);
 col=mix(col,vec3(.008,.03,.09),.48*night);
 col+=.013*f*vec3(.2,1.,1.4)+vec3(.1,.44,.44)*pow(max(f*.62,0.),8.);
 col+=vec3(1.,.43,.09)*smoothstep(.42,1.6,f)*exp(-abs(x+.27*f-1.9)*1.4)*.58;
 col+=vec3(.6,.23,.035)*pow(max(f*.66,0.),4.)*(.5+.5*cos(3.1*x+f))*smoothstep(3.,14.,d);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`})
shape(pond,new T.PlaneGeometry(100,100),waterMat,0,0,0).rotation.x=-PI/2
const moon=oval(sky,new T.MeshBasicMaterial({color:0xffe9aa,fog:false}),16,9.9,-44,2.32,2.32,2.32)
halo(sky,16,9.9,-41,0xffad47,15,.59).material.fog=false
const stars=[]
for(let i=0;i<160;i++)stars.push(rand()*105-52,rand()*44,rand()*12-61)
function dust(parent,positions,c,size){
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 const points=new T.Points(geo,new T.PointsMaterial({color:c,size,map:flare,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 parent.add(points);return points
}
dust(sky,stars,0xfff8ef,.42)
for(let i=0;i<23;i++)shape(sky,new T.IcosahedronGeometry(1,1),i%2?0x314a72:0x37436f,-57+5*i,-6,-38-rand()*10,10,9+rand()*7,7)
function flower(p,x,y,z,k,col=pink){
 const a=group(p,x,y,z);a.scale.setScalar(k)
 for(let i=0;i<10;i++){
 const b=group(a);b.rotation.y=i*TAU/10
 oval(b,i%2?col:0xffb592,.24,.12,0,.32,.086,.123).rotation.z=i%2?.68:.3
 }
 oval(a,sun,0,.2,0,.18,.18,.18);return a
}
function pad(p,x,z,r){
 const a=group(p,x,.049,z)
 const geo=new T.CylinderGeometry(r,r,.088,44,1,false,.35,TAU-.55)
 shape(a,geo,leaf,0,0,0)
 for(let j=1;j<10;j++){let b=group(a);b.rotation.y=j*TAU/10;box(b,0x59a75a,0,.047,.45*r,.012,.008,.85*r)}
 return a
}
function rosette(p,x,y,z,r){
 const a=group(p,x,y,z);a.scale.setScalar(r)
 for(let i=0;i<8;i++){
 const b=group(a);b.rotation.z=i*PI/4
 oval(b,i===2?stone:sun,0,.55,0,.17,i===2?.19:.41,.09)
 }
 oval(a,honey,0,0,0,.22,.22,.13)
}
function arch(p,x,y,z,w,h,c,trim){
 const a=group(p,x,y,z)
 const path=new T.Shape()
 path.moveTo(-w,0);path.lineTo(-w,h*.59)
 path.bezierCurveTo(-w,h*.84,-w*.37,h*.82,0,h)
 path.bezierCurveTo(w*.37,h*.82,w,h*.84,w,h*.59)
 path.lineTo(w,0);path.lineTo(w*1.2,0);path.lineTo(w*1.2,h*1.11);path.lineTo(-w*1.2,h*1.11);path.lineTo(-w*1.2,0)
 shape(a,new T.ExtrudeGeometry(path,{depth:.32*w,bevelEnabled:false}),c,0,0,-w*.16)
 for(const s of [-1,1]){
 box(a,trim,s*w*1.055,h*.3,w*.18,w*.052,h*.6,.06)
 for(const yy of [.05,.52,.59])box(a,trim,s*w*1.1,h*yy,0,w*.34,h*.028,w*.56)
 tube(a,trim,w*.029,[s*w,h*.59,w*.18],[s*w*.94,h*.704,w*.18],[s*w*.68,h*.787,w*.18],[s*w*.3,h*.881,w*.18],[0,h,w*.18])
 }
 return a
}
const pavilion=group(pond,-2,1.4,-17)
function makePalace(){
 const a=pavilion
 box(pond,stone,0,.25,-19,36,2.3,9)
 box(pond,cream,0,1.38,-19,36,.16,9)
 for(let i=-2;i<=2;i++){
 let x=i*2.62
 arch(a,x,0,0,1.09,3.58,stone,cream)
 box(a,'#ea853b',x,1.7,-1,2.53,3.4,.14)
 for(let j=-2;j<=2;j++)box(a,0x743943,x+j*.42,1.6,-.8,.09,3.2,.1)
 oval(a,honey,x,2,0,.15,.31,.15);halo(a,x,2,.25,0xffaf45,2)
 }
 for(let i=0;i<3;i++)box(a,i===1?sun:stone,0,4+i*.18,0,13.6+i*.4,.18,4.3+.36*i)
 const top=group(a,0,4.42,0)
 for(const s of [-1,1])arch(top,s*1.28,0,0,1.08,1.6,stone,cream)
 box(top,cream,0,1.86,0,6.3,.23,4.8)
 const roof=new T.LatheGeometry([[0,0],[1,0],[1.08,.29],[1,.57],[.79,.78],[.27,1.12],[.06,1.29],[0,1.5]].map(q=>new T.Vector2(...q)),28)
 shape(top,roof,0x16777d,0,1.93,0,2.64,2.64,2.64)
 rod(top,sun,0,5.65,0,.05,1.6,.05);oval(top,honey,0,6,0,.17,.17,.17)
}
makePalace()
for(let i=0;i<30;i++){
 let x=(i%2?1:-1)*(9+rand()*12),z=rand()*21-16
 oval(pond,0x065354,x,1,z,.65,1.3+rand()*3,.71)
}
const tree=group(pond,-6,0,-1)
tube(tree,0x643e40,.59,[0,-1,0],[.4,2,0],[-.4,4,0],[.7,7,0])
for(let i=0;i<13;i++){
 const x=rand()*8-4,z=rand()*7-4,y=5.2+rand()*2.6
 tube(tree,0x643e40,.17,[0,3,0],[x*.7,4.3,z*.55],[x,y,z])
 shape(tree,new T.IcosahedronGeometry(1,1),[0xd46238,0xbd3f49,0xff9646][i%3],x,y,z,2.12,1.56,2)
 tube(tree,0x653c3e,.18,[.25,1,0],[x*.46,.4,z*.56],[x*.68,-.18,z])
}
for(let i=0;i<54;i++){
 const x=(i%2?1:-1)*(3.4+rand()*6),z=rand()*16-10,r=.3+rand()*.46
 rod(pond,leaf,x,.02,z,r,.063,r)
 if(i%3===0)flower(pond,x,.12,z,r)
}
const pollen=[]
for(let i=0;i<260;i++)pollen.push(rand()*22-11,rand()*10,rand()*20-13)
const motes=dust(land,pollen,0xffc577,.092)


// The same arcade is seen at two scales, above and below the water.
function arcade(p,x,y,z){
 const a=group(p,x,y,z)
 for(let i=-1;i<=1;i++){
 arch(a,i*2.4,0,0,1,2.62,0xb76551,sun)
 rosette(a,i*2.4-.85,2.37,.21,.29)
 }
 box(a,stone,0,3,0,7.8,.36,1.8)
 box(a,sun,0,2.85,0,7.91,.072,1.85)
 return a
}
const seat=arcade(pond,0,-1.26,-6)
function person(p,x,y,z,k,coat,sit=false){
 const a=group(p,x,y,z);a.scale.setScalar(k)
 const skin=0x9c5031,hair=0x352138
 oval(a,skin,0,2.17,0,.44,.47,.44);oval(a,hair,0,2.39,-.08,.47,.37,.46)
 shape(a,new T.CylinderGeometry(.32,.49,1.02,16),coat,0,1.22,0)
 const arms=[]
 for(const j of [-1,1]){
 const g=group(a,j*.35,1.59,0);arms.push(g)
 oval(g,coat,0,-.31,0,.128,.43,.15);oval(g,skin,0,-.73,0,.12,.16,.13)
 const leg=group(a,j*.21,.85,0)
 if(sit){oval(leg,ink,0,-.03,.3,.17,.16,.45);leg.position.z=.64}
 rod(leg,ink,0,-.37,0,.142,.77,.142)
 oval(leg,0x602e27,0,-.79,.09,.18,.12,.29)
 oval(a,ink,j*.18,2.16,.386,.035,.05,.028)
 }
 if(sit){
 oval(a,cream,0,2.5,0,.52,.35,.52)
 oval(a,cream,0,1.94,.2,.33,.31,.24)
 a.position.y-=.69*k;arms[1].rotation.x=-1.1
 }
 return {a,arms}
}
// A line of clay lights brings the water channel back into focus overhead.
const lamps=group(pond)
for(let i=0;i<22;i++){
 const x=(i%2?1:-1)*(8.2+.42*sin(i)),z=-12+Math.floor(i/2)*1.87
 rod(lamps,stone,x,.04,z,.22,.22,.22)
 oval(lamps,honey,x,.24,z,.07,.15,.07)
 halo(lamps,x,.26,z,0xffbb41,1.56,.8)
}
for(let i=-7;i<=7;i++){
 oval(lamps,honey,i*1.87,1.58,-14.54,.066,.18,.066)
 halo(lamps,i*1.87,1.65,-14.45,0xff9930,1.33,.92)
}
const gardener=person(seat,1.25,3.2,.42,1.24,0x257c75,true)
const children=[person(gate,-.96,.24,1.2,.95,0x198980),person(gate,1.17,.24,1.4,.85,0xd74543)]
arch(gate,0,0,0,3.2,6.4,stone,cream)
for(const i of [-1,1]){
 box(gate,stone,i*6,3,0,4.6,6,.88);box(gate,sun,i*6,6,0,4.7,.19,1)
 rosette(gate,i*3.47,4.96,.58,.56)
 box(gate,0x522c27,i*2.58,1.99,.26,1.18,4,.3)
 for(let j=0;j<5;j++)oval(gate,sun,i*2.38,j*.68+.5,.48,.06,.06,.06)
}
for(let i=0;i<4;i++)box(gate,i%2?0xc88a67:0xe6a774,0,-i*.14,1,16,.44,3.8+i*1.37)
const props=[]
function table(p,x,y,z){
 const a=group(p,x,y,z)
 box(a,0x90422e,0,-.08,0,1.75,.16,1.08)
 for(const i of [-1,1])for(const j of [-1,1])box(a,0x603125,i*.64,-.68,j*.36,.1,1.3,.1)
 return a
}
const petition=table(gate,-3.3,1.5,2.1);props.push(petition)
box(petition,cream,0,.075,0,1.13,.09,.73);rod(petition,0xb52f2d,0,.14,0,.15,.08,.15)
const cup=table(gate,3.36,1.47,2.1);props.push(cup)
shape(cup,new T.CylinderGeometry(.29,.19,.43,16),sun,0,.22,0)
hoop(cup,sun,.29,.25,0,.14,.032).rotation.x=0
for(let i=1;i<5;i++)box(cup,ink,0,.08*i,.21+i*.014,.14,.013,.03)
const book=table(pond,-3.68,1.25,1.05);props.push(book)
for(const j of [-1,1]){
 const a=group(book);a.rotation.z=j*.29
 box(a,0x71282e,j*.35,0,0,.72,.08,.98);box(a,cream,j*.35,.08,0,.66,.11,.91)
 for(let i=-2;i<=2;i++)box(a,0xa46235,j*.35,.14,i*.13,.46,.01,.022)
}
const seal=group(seat,-2.45,3.19,.48);props.push(seal)
rod(seal,sun,0,.08,0,.26,.15,.26);oval(seal,0x933726,0,.3,0,.14,.23,.14)
const instrument=table(pond,6.22,1.15,-1.1);props.push(instrument)
for(const [x,z] of [[-3.68,1.05],[6.22,-1.1]]){
 box(x<0?book:instrument,0x98514a,0,-1.29,0,2.77,.49,1.89)
 box(x<0?book:instrument,0xf2bc71,0,-1.11,0,2.8,.07,1.92)
}
const flute=rod(instrument,sun,0,.094,0,.072,1.44,.072);flute.rotation.z=1.57
for(let i=0;i<6;i++)oval(instrument,ink,i*.146-.3,.149,.043,.028,.022,.026)
const mainPad=pad(pond,0,4,1.96)
flower(mainPad,-1.4,.03,-.73,.86);flower(mainPad,1.53,.025,-.5,.62)
const screen=group(pond)
for(let i=0;i<23;i++){
 const x=rand()*13-6.5,y=rand()*.7+.6,z=rand()*1.25-5.3
 oval(screen,0x0d5148,x,.16,z,.85,y,.66)
 if(i%3===0)flower(screen,x,y+.12,z,.72)
}
const smallPad=pad(pond,0,-.4,1.52)
const grass=group(smallPad,.9,.1,.21)
for(let i=0;i<3;i++)oval(grass,0x89b541,0,.27,i*.08,.03,.42,.054).rotation.z=.25*i-.17
const snail=group(mainPad,.08,.13,.91)
oval(snail,0xffc064,0,.05,0,.3,.104,.1)
oval(snail,0xd85929,-.06,.2,0,.18,.184,.143)
hoop(snail,cream,-.06,.2,.134,.096,.017).rotation.x=0
for(let i of [-1,1]){rod(snail,cream,.21,.19,i*.053,.015,.16,.015);oval(snail,ink,.21,.28,i*.053,.032,.032,.032)}
function cascade(p,x,y,z,w,h){
 const a=group(p,x,y,z)
 const sheet=new T.MeshBasicMaterial({color:0x81e9fc,transparent:true,opacity:.48,depthWrite:false})
 box(a,sheet,0,h/2,0,w,h,.1)
 for(let i=0;i<25;i++)oval(a,'#bcfffa',w*(rand()-.5),.07,rand()*.4,.1+rand()*.3,.064,.15)
 const lines=Array.from({length:37},(_,i)=>box(a,i%4?sheet:'#a0f3fa',w*(i/37-.5),0,rand()*.1,.018*w,.1+h*.19*rand(),.02))
 return ()=>lines.forEach((l,i)=>l.position.y=h*((i*.41-wall*(.54+i%5*.09))%1+1)%h)
}
const stream=cascade(pond,5,0,-12,4,1.96)
box(pond,stone,5,.69,-12.96,5,2.58,1.21)
function frog(col,belly=0xffed9d,size=1){
 const a=group(scene),body=group(a,0,.52,0),head=group(body,0,.42,.06),eyes=[],feet=[],arms=[]
 oval(body,col,0,-.065,0,.604,.45,.527)
 oval(body,belly,0,-.1,.19,.49,.358,.395)
 oval(head,col,0,0,0,.728,.432,.527);oval(head,belly,0,-.158,.11,.657,.279,.502)
 for(const j of [-1,1]){
 const eye=group(head,j*.365,.31,.105);eyes.push(eye)
 oval(eye,col,0,0,0,.334,.36,.333)
 oval(eye,size>1?0xffc074:0xffdc7b,0,.026,.12,.286,.3,.27)
 oval(eye,ink,-j*.025,.028,.25,.23*size,.245*size,.178)
 oval(eye,'#fffdeb',-.072,.126,.412,.068,.073,.03)
 oval(eye,'#ffeaba',.066,-.025,.426,.024,.027,.02)
 oval(head,0xe98160,j*.491,-.07,.459,.094,.05,.033)
 oval(head,ink,j*.11,.018,.54,.02,.015,.012)
 const foot=group(body,j*.44,-.18,-.08);feet.push(foot)
 oval(foot,col,j*.129,.02,-.08,.279,.31,.41)
 oval(foot,col,j*.16,-.15,.08,.24,.16,.41)
 const arm=group(body,j*.32,.04,.25);arms.push(arm)
 oval(arm,col,j*.048,-.22,.126,.12,.305,.143).rotation.x=-.45
 for(let i=-1;i<=1;i++){
 oval(arm,belly,i*.094+j*.07,-.431,.299,.062,.062,.101)
 oval(foot,belly,i*.094+j*.243,-.21,.46,.067,.074,.149)
 }
 }
 tube(head,ink,.017,[-.29,-.102,.565],[-.15,-.15,.601],[0,-.16,.616],[.18,-.14,.598],[.29,-.102,.565])
 return {a,body,head,eyes,feet,arms}
}
const rana=frog(0x52c344),pal=frog(0x23b781,0xffeba7,1.09),brown=frog(0xc97837),others=[frog(0x31a1a3),frog(0xaed558)]
flower(pal.head,.58,.365,.08,.365).rotation.z=-.94
const weed=oval(rana.head,0x96bf38,.03,.486,.13,.155,.04,.098)
const actors=[rana,pal,brown,...others]
function pose(f,x,y,z,k=1,turn=0){
 const {a,body,head,eyes,feet,arms}=f
 a.visible=true;a.position.set(x,y+.52*k,z);a.rotation.set(0,turn,0,'YXZ');a.scale.setScalar(k)
 body.position.y=.013*sin(wall*3+x);body.rotation.set(0,0,0);head.rotation.set(.038*sin(2*wall+x),0,.035*sin(wall+x))
 eyes.forEach(e=>e.scale.y=1-.91*max(0,cos(wall*1.63+(f===pal?1:0)))**110)
 feet.forEach(e=>e.rotation.set(0,0,0));arms.forEach(e=>{e.rotation.set(0,0,0);e.scale.y=1})
}
function paddle(f,k){
 f.body.rotation.x=k*1.01
 f.head.rotation.x=-.41*k
 for(let j=0;j<2;j++){
 f.feet[j].rotation.x=k*(1.85+.6*sin(t*5+j*.8))
 f.arms[j].rotation.z=(j?1:-1)*k*(1.06+.5*cos(t*5))
 }
}
const flash=group(scene)
oval(flash,'#fff6ad',0,0,0,.122,.064,.081);halo(flash,0,.01,0,0xffae38,.96,.95)
const rings=Array.from({length:3},()=>Array.from({length:2},()=>{
 const m=new T.MeshBasicMaterial({color:0xffda72,transparent:true,depthWrite:false})
 return hoop(scene,m,0,0,0,1,.012)
}))
function wave(id,when,x,z,speed=1.25,length=2.5,y=.083){
 rings[id].forEach((a,j)=>{
 const d=t-when-.16*j
 if(d<0||d>length)return
 a.visible=true;a.position.set(x,y,z);a.scale.setScalar(.11+d*speed)
 a.material.opacity=(1-d/length)*(j?.47:1)
 })
}


const arcadeWorld=group(deep)
for(let i=0;i<5;i++){
 const a=arcade(arcadeWorld,0,-8,-6-7*i)
 a.scale.setScalar(4.86)
 for(const j of [-1,1]){
 const base=group(a,j*1.1,0,0)
 for(let q=0;q<7;q++)oval(base,'#4cf5dc',0,q*.18+.18,.26,.018,.032,.018)
 }
}
const weeds=group(deep)
for(let i=0;i<64;i++){
 const side=i%2?1:-1,x=(4+rand()*9)*side,z=rand()*-47
 const r=rand()*2
 shape(weeds,new T.IcosahedronGeometry(1,0),0x124764,x,-7.5,z,r,r*2,r)
 tube(weeds,i%3?0x188477:0xe86863,.115,[x,-8,z],[x+.73,-5,z],[x-.21,-4,z],[x,-.8-rand()*3,z])
}
for(let i=0;i<24;i++){
 let x=(i%2?1:-1)*(3+rand()*10),z=-rand()*12
 tube(deep,0x255065,.16+rand()*.24,[x,12,z],[x*.84,6,z-1],[x,3,z+1],[x*1.2,-3,z+2])
}
const plankton=[]
for(let i=0;i<1800;i++)plankton.push(rand()*25-12.5,rand()*19-8,-rand()*49)
const plank=dust(deep,plankton,0x9efff8,.175)
const fish=Array.from({length:40},(_,i)=>{
 const a=group(deep),c=i%4?'#a8fffd':'#ffb358'
 oval(a,c,0,0,0,.43,.16,.1)
 for(let j of [-1,1])oval(a,c,-.4,j*.068,0,.139,.059,.045).rotation.z=-j*.62
 oval(a,ink,.24,.03,.088,.035,.035,.03)
 return a
})
const bed=box(deep,0x073847,0,-8.65,-22,72,1,72)
const niche=group(deep,0,0,-42)
box(niche,0x422b41,0,0,-1.8,27,18,.54)
box(niche,0x784142,0,-.25,0,22,.5,4)
arch(niche,3,0,-1.24,1.35,3.2,stone,sun)
const lamp=group(niche,3,.2,-.1)
oval(lamp,stone,0,0,0,.68,.23,.51)
oval(lamp,sun,0,.15,0,.57,.105,.43)
oval(lamp,'#fff5ae',0,.48,0,.127,.33,.126)
halo(lamp,0,.5,0,0xff9442,4,.9)
const light=new T.PointLight(0xffae43,7,7);lamp.add(light);light.position.set(0,.91,.41)
const fall=cascade(deep,0,-3,-38,4.2,10)
const wash=group(deep)
for(let i=0;i<52;i++)oval(wash,'#c0fcff',rand()*6-3,rand()*2.5,rand()*3-1,.091,.11,.08)
const echoes=group(deep)
for(let i=0;i<15;i++){
 const a=hoop(echoes,i%2?'#ffac39':'#ffdf7f',0,0,-16-i*1.38,3.68,.024)
 a.rotation.x=0;a.scale.y=1.16
}
const sparks=[]
for(let i=0;i<120;i++){
 const a=oval(deep,honey,(i%2?1:-1)*(3.7+rand()),rand()*6-2,-14-rand()*23,.06,.09,.048);sparks.push(a)
}
const bubbles=Array.from({length:46},()=>{const a=hoop(deep,'#7de9ff',0,0,0,1,.039);a.rotation.x=.12;return a})
const shadow=oval(mainPad,new T.MeshBasicMaterial({color:0x083435,transparent:true,opacity:.46}),0,.056,0,.69,.009,.53)
const twins=actors.slice(3)
const ride=Array.from({length:5},(_,i)=>pad(pond,-3.9+i*1.56,-2.36,.67))
const cue=$('#cue')
const veil=document.createElement('div')
veil.style.cssText='position:absolute;inset:0;pointer-events:none'
$('canvas').after(veil)
function cut(){
 const d=Math.min(...[2,14,38,58,69,120,127,183,205,211].map(k=>abs(t-k)))
 const wet=inside(68,70)||inside(119,121)||inside(204,206)||inside(210,212)
 veil.style.background=wet?'linear-gradient(#b5f7fc,#2288ad)':'#041926'
 veil.style.opacity=inspect>=0?0:((wet?.88:.44)*(1-ease(d/(wet?.44:.32))))
}
let picked=-1
function marker(n){
 const q=props[n].getWorldPosition(v());q.y+=n===3?.58:.42;q.project(camera)
 if(q.z>1||abs(q.x)>.94||abs(q.y)>.66)return
 picked=n
 cue.style.left=(50+50*q.x)+'%';cue.style.top=(50-50*q.y)+'%'
}
function look(x,y,z,X,Y,Z,roll=0,expand=true){
 const pad=phone&&expand?max(1,min(1.8,1.13/camera.aspect)):1
 camera.position.set(X+(x-X)*pad,Y+(y-Y)*pad,Z+(z-Z)*pad)
 camera.lookAt(X,Y,Z);camera.rotateZ(roll)
 camera.updateMatrixWorld()
}
function track(...keys){
 let i=keys.findIndex(k=>k[0]>=t)
 if(i===-1||i===0){look(...keys[i===0?0:keys.length-1].slice(1));return}
 const a=keys[i-1],b=keys[i];let k=clamp((t-a[0])/(b[0]-a[0]))
 k=mix(k,ease(k),.68)
 look(...b.slice(1).map((q,j)=>mix(a[j+1]||0,q,k)))
}
function frontTap(f,when,hind=false){
 const d=t-when
 const part=hind?f.feet[1]:f.arms[0]
 if(abs(d)<.68){
 const lift=jump(when-.65,when),hit=jump(when-.06,when+.49)
 part.rotation.x=(hind?1.23:.98)*lift-.48*hit
 if(hind)part.rotation.y=.95+lift*.35
 f.body.rotation.z=(hind?-.15:.16)*hit
 }
}
function gleam(x,y,z,k=1){
 flash.visible=true;flash.position.set(x,y,z);flash.scale.setScalar(k*(1+.13*sin(6*wall)))
}
function atHome(){
 const a=ramp(14,17),x=t<14?1.1:mix(-.71,-.13,a), size=t<14?.94:.78
 pose(rana,x,.18,4,size,t<14?-.45:-.31+.23*sin(t*.45))
 shadow.position.x=x
 if(t<14){
 look(phone?1:-1.47,phone?1.95:1.82,phone?9.2:9.85,phone?.7:-.12,phone?1.81:1.19,3.56)
 }else{
 track([14,-4.38,2.9,6.65,-1.87,.94,2.43],[20,-1.65,1.71,8.35,-.17,.91,4],[27,1.58,1.52,7.3,0,.86,4],[32,1,3.92,7.68,.1,.65,4.45],[38,2.21,1.42,7.92,.14,.89,4.12])
 if(t<18.6)marker(2)
 }
 if(t>23||t<2){
 let k=jump(30,31.6)+jump(32.6,34.5)
 gleam(.19+1.46*k,.21+.45*k,5.26-.53*k,1.38)
 frontTap(rana,30);frontTap(rana,32.6,true)
 wave(0,30,-.46,4.5,1.16,2.4,.174);wave(1,32.6,.44,4.45,1.42,2.9,.179)
 }
}
function race(){
 let k=ramp(48,51),r=ramp(54,58)
 const x=mix(-2.35,-.46,k)+r*2.1
 pose(rana,x,.18+jump(48,51)*1.39+.65*abs(sin(r*PI*2)),-.48-r*2.04,.61,1.08)
 pose(brown,.43+r*2,.18+.52*abs(sin(r*PI*2)),-.29-r*2.13,.46,t<49?1:-.75+2*r)
 brown.head.rotation.x=.57-.77*k
 twins.forEach((f,i)=>pose(f,-3.8+i*1.52+ramp(51,55)*10,.2+.67*abs(sin(ramp(51,55)*TAU*2)),-2.37,.54,1.6))
 track([38,-1,2.5,6,-1,1,-.74],[43,.38,1.24,3.47,.28,.7,-.51],[46,1.17,.91,2.06,.6,.56,-.34],[51,-.17,1.22,3.28,0,.77,-.47],[54,0,1.3,3.71,0,.86,-.7],[58,2.25,3.3,4.32,2.5,1,-2])
}
function third(){
 const flip=ramp(59,61)-ramp(65,66.6),k=ramp(67,69)
 pose(rana,-.17+.38*k,.21+.02*flip+1.7*jump(67,69)-1.12*k,4-2.5*k,.84,-.71-2.41*k)
 rana.a.rotation.x=-flip*1.43+k*1.2
 rana.arms.forEach((a,i)=>a.rotation.z=(i?1:-1)*flip*(1.7+.5*cos(t*5+i)))
 rana.feet.forEach((e,i)=>e.rotation.x=flip*(1.28+.42*sin(t*6+i)))
 gleam(.33+1.38*jump(62.5,64.6),.16+.38*jump(62.5,64.6),5.35,1.33)
 wave(0,61.2,2.87,5.26,1.93,3.8,.16)
 track([58,2.05,1.9,8.48,0,1,4,0],[62,-.6,5.91,5.38,.1,.55,4.04,0],[65,-1.7,5.3,5.9,0,.58,4,.07],[67,-2.19,1.31,6.81,0,1,4,0],[68,-2.24,2.68,6.71,0,1.92,3.34,-.24],[69,0,.28,5.6,0,-.47,1.6,0])
}
function dive(){
 const s=ramp(69,75),u=clamp((t-74)/19),f=ramp(88,93),fast=ramp(97,104)
 const z= -u*23-14.75*fast+4.6*jump(104,109)-4*ramp(109,113)
 const x=1.14*sin(u*TAU)-1.66*jump(89,96)+3.71*ramp(106,110)-1.22*ramp(111,113)
 const y=6-7.8*s+1.52*f+.38*sin(7*u)+1.15*ramp(109,112)
 pose(rana,x,y,z,.83,PI+.25*cos(t)-1.2*jump(86,96)-1.65*jump(104,110)-1.84*ramp(110,113))
 paddle(rana,1-ramp(109,112))
 rana.a.rotation.x=-TAU*ramp(69.65,73.26)
 weed.visible=t<76;weed.position.y=.48+1.48*ramp(74.75,76)
 if(inside(74,76))rana.arms[1].rotation.z=2.94*jump(74,76)
 wash.visible=inside(103.6,107)
 wash.position.set(0,-.8,-36+2*sin(t*6))
 fish.forEach((a,i)=>{
 let k=ramp(84,88),j=i%2?1:-1
 a.position.set(sin(i*18.4)*4.61+j*11*k,.08+i%7*.62-1+sin(wall*1.2+i)*.42,-17-(i%11)*1.12)
 a.rotation.y=(j<0?PI:0)+.32*sin(wall*4+i)
 })
 bubbles.forEach((b,i)=>{
 const q=(i*.77+wall*.32)%1
 b.position.set(x+sin(i*14)*(.28+q),y+q*3.5,z+cos(i*6)*1.36)
 b.scale.setScalar((1-q)*(.024+.12*(i%9)/9))
 })
 sparks.forEach((s,i)=>{s.visible=inside(95,105);s.scale.y=.32+.28*sin(t*5+i);s.position.x=Math.sign(s.position.x)*(3.7+.5*cos(t*2+i))})
 if(inside(87,89.8)){
 const p=ramp(86,94)
 pose(pal,3.99+3.29*p,.32,-21-p*8,.72,2.13)
 paddle(pal,1)
 }
 if(t<78){
 const angle=PI*2*ramp(70,77)
 look(x+sin(angle)*4.15,y+1.2-2.6*jump(71,75),z+cos(angle)*4.28,x,y+.42,z,-.45*jump(69,76),false)
 }else if(t<103){
 const d=jump(77,90),side=jump(85,95)
 look(x*.45+side*3.32,y+1.28+d*1.7,z+4.95+d*3.34,x*.82+side*1.55,y+.69+.63*d,z-2.6*d,-.14*sin(u*TAU)-.20*side,false)
 }else{
 track([103,-.2,1.18,-32.2,-.37,.38,-37,0],[104.5,1,.8,-33.2,-.6,.39,-37,.14],[106.5,1.8,1.68,-28.1,.24,.61,-33,.02],[109,4.47,1.7,-32.32,2.77,.5,-37,-.09],[111,5.12,2.15,-35.87,3.24,1,-39,0],[113,5.1,2.15,-38,2.7,.88,-42,0])
 }
}


function discovery(){
 pose(rana,2.04,.097,-41.46,.75,1.31)
 rana.head.rotation.x=.32*jump(114,119)
 gleam(2.65,.083,-41.29,.71)
 wave(0,115.6,2.65,-41.29,.36,2,.084)
 frontTap(rana,115.6)
 track([113,5.1,2.15,-38,2.7,.88,-42],[116,2.79,1.12,-39.3,2.57,.54,-41.68],[120,1.28,1.52,-37.4,2.58,.85,-42])
}
function reveal(){
 const k=ramp(120,126)
 gardener.arms[0].rotation.x=-1.2+.39*sin(t*3)
 look(-2.22+2*k,.56+4.48*k,-3+10.9*k,0,.72+k*1.25,-6,0,false)
}
function waiting(){
 const swim=ramp(141,144)
 pose(rana,-2.49+swim*3.68,.07-.44*jump(141,144),-3.21,.72,1.02)
 pose(pal,2.44,-.016,-3.48,.74,-1.03)
 paddle(rana,jump(141,144))
 rana.feet[1].rotation.x=.7*jump(131,136.5)
 frontTap(rana,130);frontTap(rana,136.6,true);frontTap(pal,137.14)
 wave(0,130,-2,-3,1.1,4.23)
 wave(1,136.6,-2,-3,1.84,3.6)
 wave(2,137.14,2,-3,1.84,3.6)
 if(t<141){
 track([127,-.38,1.69,1.71,-2.38,.86,-3.26],[130,-1.79,1.12,.56,-2.22,.62,-3.18],[135,-1.79,1.12,.56,-2.22,.62,-3.18],[136.6,-1.49,1.94,1.83,-1.65,.52,-3.18],[138.25,.18,4.42,2.65,.03,.27,-3.26],[141,.36,1.31,.38,2.13,.71,-3.29])
 }else{
 track([141,.36,1.31,.38,2.13,.71,-3.29],[144,2.18,1.48,.21,1.98,.75,-3.21],[150,3.25,1.21,.28,2.05,.74,-3.21],[155,.36,1.23,.35,2.04,.74,-3.27])
 if(inside(144,155)) (inside(144,145.6)||inside(147,148.3)||inside(150,152)?rana:pal).head.rotation.z=.115*sin(t*7)
 }
}
function together(){
 let k=ramp(155,158),j=ramp(158,161)
 for(const [i,f] of [rana,pal].entries()){
 const side=i?1:-1
 pose(f,mix(1.19+i*1.25,side*(.62+j*.15),k),.16-.53*(1-k)+.46*jump(156.6,158),mix(-3,4,k),.716,-side*k*.72)
 paddle(f,1-k)
 }
 frontTap(rana,158.5);frontTap(rana,166,true);frontTap(pal,167.6)
 wave(0,158.5,-.5,4.44,1.37,2.76,.168)
 wave(1,166,-.5,4.44,1.37,2.8,.168)
 wave(2,167.6,.58,4.44,1.42,2.4,.168)
 if(inside(159,166))rana.feet[1].rotation.x=.66*jump(159,166)
 if(t<170)gleam(.1+1.2*(jump(158.5,159.8)+jump(166,167.5)+jump(167.6,169)),.21,5.84)
 if(t>=170){
 snail.position.x=-.64+.067*(t-170)
 const k=jump(176,181)
 for(const [i,f] of [rana,pal].entries()){
 f.body.position.y+=.11*k*abs(sin(t*7+i))
 f.head.rotation.x=.31*jump(170,176)-.27*k
 f.head.rotation.z=(i?1:-1)*.12*ramp(179,181)
 }
 }
 track([155,.36,1.23,.35,2.04,.74,-3.27],[158,1.72,2.2,8.75,0,.65,4],[161,0,1.27,8.11,0,.79,4],[163,-.33,1.18,7.62,.56,.9,4],[166,0,1.66,8.43,0,.77,4],[169,-.86,3.92,8.37,0,.58,4.4],[172,.12,.73,6.93,0,.54,4.38],[178,-.14,1.21,7.73,0,.79,4],[183,-.56,1.18,7.11,.55,.88,4])
}
function ending(){
 const home=ramp(183,186),turn=ramp(187,189)
 pose(pal,-3.59,.03,-.12,.73,1.17)
 pose(rana,-2.72+2.5*home,.1-.43*jump(183,186),.34+3.62*home,.84,.61-1.64*turn)
 paddle(rana,jump(183,186))
 rana.arms[0].rotation.z=-ramp(192,193)*(1.98+.32*sin(t*7));rana.arms[0].scale.y=1+.53*ramp(192,193)
 pal.arms[1].rotation.z=1.9*ramp(191,193)
 track([183,-1.77,2.26,5.7,-2.73,.83,.32],[186,2.34,2.25,9.3,-1.4,.86,2.4],[189,1.08,1.52,8.07,-.76,.92,3.62],[194,-2.14,1.41,7.45,-.26,.99,4],[200,7.1,15.1,23,-4.9,2.6,-6])
}
function herSide(){
 const k=ramp(207,210)
 pose(pal,1.65-k*.67,.017,-3.5,.86,-1.13)
 pal.arms[0].rotation.x=.97*(ramp(200,201)-ramp(202,202.4)+ramp(211,212)-ramp(216,216.5))
 wave(0,200,-1,-3,1.42,2.7);wave(1,201.5,-1,-3,1.4,2.6);wave(2,202.55,1.5,-3,1.6,3)
 wave(0,211,-2,-3,1.14,3.5);wave(1,216,-1,-3,1.34,3.4);wave(2,216.5,1,-3,1.34,3.4)
 if(inside(205,211)){
 pose(pal,3.56+1.6*ramp(205,210),.31,-24-6*ramp(205,210),.75,2.18);paddle(pal,1)
 pose(rana,1.61-2*ramp(205,211),.3,-23.8-6*ramp(205,211),.77,PI);paddle(rana,1)
 look(2,2.5,-19,2,.81,-26,0,false)
 }else look(2.3,1.62,1.05,1.27,.77,-3.28)
}
function draw(){
 const underwater=inside(69,120)||inside(205,211)
 deep.visible=underwater;land.visible=!underwater;gate.visible=inside(2,14);gate.position.z=0;lamps.visible=t>165
 gardener.a.visible=inside(120,127)
 screen.visible=t<69
 book.visible=!gate.visible
 instrument.visible=!gate.visible
 snail.visible=t>=169||inside(14,21)
 seal.visible=t>=120
 seat.visible=t>=120
 mainPad.rotation.y=.24
 ride.forEach(a=>a.visible=inside(38,58))
 smallPad.visible=inside(38,58)
 mainPad.visible=!inside(38,58)&&!gate.visible
 shadow.visible=t<38
 echoes.visible=inside(96,104.3)
 if(echoes.visible)echoes.children.forEach((a,i)=>{
 a.visible=t>96+i*.43
 const r=1+.045*sin(7*t+i);a.scale.set(r,r*1.21,1)
 })
 const night=.19+.52*ramp(13,36)-.48*ramp(37,40)+.56*ramp(54,62)+.21*ramp(175,189)
 gradient.uniforms.night.value=night;gradient.uniforms.sub.value=+underwater
 waterMat.uniforms.clock.value=wall;waterMat.uniforms.night.value=night
 fog.color.set(underwater?(t>110&&t<120?0x4d2e42:0x06597b):0x475584)
 fog.density=underwater?.039:.019-.011*ramp(195,200)
 hemi.color.set(underwater&&t<111?0x6fffff:0xfff7f1)
 key.intensity=underwater?1.15:1.87
 motes.position.x=.34*sin(wall*.77);motes.position.y=.19*sin(wall*1.1)
 plank.position.y=sin(wall*.65)
 stream();fall()
 arcadeWorld.children[4].visible=t<103||reverseView
 arcadeWorld.children[3].visible=t<105||reverseView
 niche.visible=inside(107,120)
 light.visible=niche.visible
 bed.visible=underwater
 if(underwater){sparks.forEach(a=>a.visible=false);fish.forEach(a=>a.visible=t<94);bubbles.forEach(a=>a.visible=t<111);wash.visible=false}
 
 actors.forEach(f=>f.a.visible=false);flash.visible=weed.visible=false
 rings.flat().forEach(a=>a.visible=false)
 picked=-1
 if(reverseView)herSide()
 else if(inside(2,14)){
 children[0].a.position.x=-1.13-.67*ramp(3,8)
 children[1].arms[1].rotation.z=ramp(7,8)*(2.42+.42*sin(t*6))
 children[0].a.rotation.y=1.1;children[1].a.rotation.y=-.54
 track([2,1.46,3.22,13.7,0,2.33,0],[8,-1.3,2.19,10,0,1.84,.89],[14,.3,2.2,12.7,0,2.1,.3])
 marker(t<7.8?0:1)
 }else if(t<38)atHome()
 else if(t<58)race()
 else if(t<69)third()
 else if(t<113)dive()
 else if(t<120)discovery()
 else if(t<127)reveal()
 else if(t<155)waiting()
 else if(t<183)together()
 else ending()
 
 dome.position.copy(camera.position)
 if(inspect>=0){flash.visible=false;explore()}
 if(inspect===5)mapPositions()
 cue.hidden=picked<0||journal.open
 if(picked!==-1&&cue.dataset.pick!==String(picked)){
 cue.dataset.pick=picked;cue.querySelector('span').textContent=work[picked][0];cue.setAttribute('aria-label',work[picked][0])
 }
 view.render(scene,camera)
}


// One timeline for play, scroll, touch, direct links and reverse scrubbing.
const chapters=[[0,'The garden'],[14,'An old friend'],[38,'The big pool'],[58,'The third tap'],[67,'The dive'],[78,'The palace'],[97,'Running gold'],[112,'The lamp'],[127,'The wait'],[141,'The listener'],[155,'Three turns'],[170,'The snail'],[183,'Tomorrow'],[200,'Afterword']]
const captions=[
[2,'Rana spent much of his childhood preparing an answer to a question nobody had asked him.'],
[7,'“Will you come again tomorrow?”'],
[9.5,'At the garden gate, a child could answer with a wave.'],
[12,'<i>Just let somebody ask me.</i>'],
[14,'He lived on a lotus leaf. It was big enough for two.'],
[17.5,'Three, in the rains. Provided the third was a snail.'],
[21,'Rana had made up a friend. No face. No name.'],
[24,'“By the time I say ‘Would you like to play?’ we’ve usually been playing for five minutes.”'],
[28.2,'The game was to make the gold jump.'],
[30,'<i>Tap.</i>'],[31,'His friend’s turn.'],[32.6,'<i>Tap.</i>'],
[33.6,'Rana had given his friend his strongest foot. Sometimes he was sorry he had.'],
[38,'In his first year at the big pool, they chose partners for a race.'],
[42,'“You’ll have to sit this one out.”'],
[44,'The little fellow took a great interest in a blade of grass.'],
[47,'Rana knew that blade of grass rather well.'],
[50,'<i>“He’s with me.”</i>'],
[51.8,'The very words he’d waited so long for somebody else to say.'],
[55.4,'They came last by a comfortable distance.'],
[58,'Years later, one evening, they’d both had their turns.'],
[61.65,''],[62.5,'<i>Tap.</i>'],[63.5,'Rana counted his feet. Twice.'],
[65.6,'His friend had never taken a turn without him.'],
[68.5,''],[70,'All these years he had gone to fetch his friend.'],
[73.3,'Suppose, just this once, his friend had come to fetch him?'],
[77.5,'From above, the pool looked scarcely deep enough to lose a slipper in.'],
[81.8,'Down here there was a palace.'],[84.5,''],
[87,'A wet green foot slipped round a pillar.'],
[90,'He opened his mouth to call out.'],
[92,'He’d never needed a name to call his friend by.'],
[95,'By the time he thought of “Oi!” the foot was gone.'],
[98,'There were two ways round the pillar. He took the wrong one.'],
[101.5,'The whole palace seemed to be running with him.'],
[104.3,'He shot straight into a waterfall.'],[106.6,'It put him back.'],
[109,'The second time he went round the edge.'],
[112,'Behind the water burned a little clay lamp.'],
[115.2,'There, small enough to cover with a toe, was the gold.'],
[118.1,'Every evening the lamp had given the water all the light it had.'],
[121.6,'On the roof sat the gardener, taking a pebble out of his shoe.'],
[124.7,'<i>It was the old stone bench.</i>'],
[127,'Had his friend waited on the leaf for him to come back?'],
[130,'<i>Tap.</i>'],[130.72,''],[136.6,'<i>Tap.</i>'],[137.14,'<i>Tap. &nbsp; Tap.</i>'],
[138.38,'The two rings met halfway across the pool.'],
[141,''],[143,'“Was that you?”'],[144.6,'<i>“Did it get across?”</i>'],[146,'“By a mile.”'],
[147.25,'<i>“Oh, good. I can’t see a thing from here.”</i>'],[150,'“How did you know when to play?”'],
[152,'<i>“I listened. Who won, by the way?”</i>'],[154.5,'“My friend. As usual.”'],
[157,'Rana took his turn and moved over.'],[159.4,'She waited.'],[160.9,'“Go on.”'],
[162.2,'<i>“Isn’t it your friend’s turn?”</i>'],[165.4,''],[166,'<i>Tap.</i>'],[167.6,'<i>Tap.</i>'],[168.5,''],
[170,'“Where do you suppose he’s taking his house?”'],[172.5,'<i>“Out for a walk.”</i>'],[174,'“Does a house need a walk?”'],
[176,'<i>“Poor thing. It hardly ever gets out.”</i>'],
[178.5,'Years later, he’d forget who said what about the snail.'],
[181.5,'He could still see the way she looked at him when they’d stopped laughing.'],
[185.8,'<i>“Rana!”</i>'],[187,''],[188,'<i>“Will you come again tomorrow?”</i>'],
[191,'He’d had some very fine answers ready.'],[193.5,'In the end, he just waved.'],[196.6,''],
[200,''],[200.01,'She knew the game by ear.'],[203,'Her first try.'],[205,'Two ways round the same pillar.'],
[209,'One looking for the other.'],[211,''],[214.6,'She was saving the second turn for his friend.'],[218.5,'']]
const work=[
['Right to Information','The folded petition','I matched grievances to templates for records requests and first appeals. The person filing reviews the draft.','BM25 · Rule-based matching','Match a request','A request for a copy of a public works order opens a records request template. Nothing is filed.'],
['UrjaLens','The brass oil measure','An electricity bill auditor for Indian small businesses. The design separates tariff calculations from the AI explanation.','Docling · RapidOCR · LangGraph · FastAPI','Check a sample line','Illustrative rate only. 120 units × ₹6 = ₹720. A billed ₹750 leaves ₹30 to check against the tariff order.'],
['Document Q&A','The open manuscript','I combined OCR with retrieval so a reader can check an answer against a scanned page.','OCR · Hybrid retrieval','Trace an answer','Where does Rana live? The first page gives the evidence. “He lived on a lotus leaf at the far end of the garden pool.”'],
['Healthcare Claims Auditor','The brass seal','My system checks claims against contract rules and routes uncertain cases to a person.','LangGraph · ChromaDB · Pydantic','Remove the matching policy','No matching policy. Send the claim to a human reviewer and hold the draft.'],
['Therapy Notes','The bamboo flute','I built a speech pipeline to turn a consultation into structured notes for clinical review.','WhisperX · Clinical NLP','Organize a sample','“I woke up twice last night.” This belongs under Subjective. Objective, Assessment and Plan stay blank for the reviewer.']]
const roles=[['Uncia Technologies','AI Developer · Nov 2026 – present','I build Pulse, an internal AI system for workflow automation. Daily demo feedback informs weekly releases.'],['Jan Elaaj','AI Engineer · Dec 2024 – Jul 2025','I used BioClinicalBERT for symptom extraction and Pinecone for context across conversations.'],['Qapp.ai','AI Engineer Intern · Jun – Sep 2024','I built an editor for connecting AI agents and APIs for analysing video interviews.']]
const skills=[['Agents','LangGraph · LangChain · MCP · Python','Claims auditing and tool orchestration'],['Retrieval & evaluation','ChromaDB · Pinecone · SQL · RAGAS','Document search, clinical context and evaluation'],['Speech & documents','WhisperX · Docling · RapidOCR','Clinical notes and scanned documents'],['Engineering','PyTorch · FastAPI · Docker · Git','Model pipelines and application services'],['Education','IIT Madras · 2025','BS in Data Science and Applications']]
const journal=$('#journal'),pages=$('#pages'),nav=$('nav'),slider=$('#timeline'),chapter=$('#chapter')
const tabs=['Projects','Experience','Skills','Fable']
let resume=false,inspect=-1
const story="# The Third Tap\n\nRana spent a good part of his childhood preparing an answer to a question nobody had ever asked him.\n\n“Will you come again tomorrow?”\n\nHe heard it every evening at the garden gate. Some child, already halfway down the steps, would come running back to ask a friend.\n\nAnd the friend, more often than not, would settle the whole matter with a wave of the hand.\n\n*Just let somebody ask me,* thought Rana.\n\n⁂\n\nHe lived on a lotus leaf at the far end of the garden pool. It was big enough for two. In the rainy season it could manage three, provided the third was a snail.\n\nWhen he was very small, Rana had made up a friend.\n\nHis friend had no face and no name. But if you asked Rana what his friend was like, he could tell you exactly.\n\n“By the time I say ‘Would you like to play?’ we’ve usually been playing for five minutes.”\n\nEvery evening a little patch of gold appeared on the water beside the leaf. The game was to make it jump clear of a notch in the leaf’s edge.\n\nRana went first.\n\n*Tap.*\n\nThen his friend.\n\n*Tap.*\n\nOn behalf of his friend, Rana used a hind foot. It was by far his strongest foot, and he was sometimes sorry he’d given it away.\n\n⁂\n\nIn his first year at the big pool, Rana learned to play all sorts of games.\n\nOne afternoon, the frogs were choosing sides for a race across the lily pads. A small brown frog was left over.\n\n“You’ll have to sit this one out,” somebody said. “You haven’t got a partner.”\n\nThe little fellow nodded and began to take a great interest in a blade of grass.\n\nRana knew that blade of grass rather well.\n\n“He’s with me,” he said.\n\nIt was a curious thing to hear, in his own voice, the very words he’d waited so long for somebody else to say.\n\nThey came last by a comfortable distance.\n\n⁂\n\nEven after he grew up, Rana would sometimes go back to the old leaf for a game before dark.\n\nOne evening, just after the first rain of summer, they’d both had their turns. Rana was lying on his back, all four feet in the air, watching a bat catch mosquitoes.\n\n*Tap.*\n\nThe gold jumped clean over the notch.\n\nRana counted his feet.\n\nHe counted them again.\n\nIn all those years, his friend had never once taken a turn without him.\n\nHe dived.\n\nOn the way down, a thought came to him that made him turn a perfect somersault.\n\nAll these years he had gone to fetch his friend.\n\nSuppose, just this once, his friend had come to fetch him?\n\nHe picked a bit of duckweed off his head.\n\n⁂\n\nFrom above, the pool had looked scarcely deep enough to lose a slipper in.\n\nDown here there was a palace.\n\nA long row of arches, blue with evening, stretched away under the trees. Little silver fish hung in the doorways. Beyond the last arch something moved, and all at once the doors were empty.\n\nRana hurried after the fish.\n\nAt the end of the arcade he came up for air in a little vaulted room. A wet green foot was just disappearing round a pillar.\n\nHe opened his mouth to call out.\n\nIt had never occurred to him, in all the happy years they’d spent together, that there might come an evening when he’d need a name to call his friend by.\n\nBy the time he’d thought of “Oi!” the foot was gone.\n\nThere were two ways round the pillar.\n\nHe took the wrong one.\n\n⁂\n\nA little way ahead, gold trembled on the ceiling. Every ripple he made sent it running up the walls. He swam faster. The whole palace seemed to be running with him.\n\nHe shot out into the open, straight into a waterfall.\n\nIt put him back.\n\nThe second time he went round the edge.\n\nBehind the falling water, in a hollow in the wall, burned a little clay lamp. A spoonful of water had gathered in the stone beneath it.\n\nAnd there, small enough to cover with a toe, was the gold.\n\nHe dipped his foot. Up it jumped.\n\nAll these years, every evening, the little lamp had given the water all the light it had.\n\nRana turned to look back at the palace.\n\nOn the roof sat the gardener, taking a pebble out of his shoe.\n\nIt was the old stone bench.\n\n⁂\n\nFrom here he could see his leaf in the distance. One end had curled up a little in his absence.\n\nHe wondered how long his friend might have waited there for him to come back.\n\nHe went down to the quiet water at the foot of the falls.\n\n*Tap.*\n\nHe kept his hind foot quite still.\n\nA ring of gold widened, grew thin and went out.\n\nHe waited a little longer.\n\nThen, very gently, as he had done every evening since he was small, he played his friend’s turn.\n\n*Tap.*\n\n*Tap.*\n\nThe answer came so quickly that the two rings met halfway across the pool.\n\nA green frog sat at the far end of the bench, one ear turned towards him, one foot still in the water.\n\nRana swam over.\n\n“Was that you?”\n\n“Did it get across?”\n\n“By a mile.”\n\n“Oh, good,” she said. “I can’t see a thing from here.”\n\nHe sat beside her. She was right.\n\n“How did you know when to play?”\n\n“I listened. Who won, by the way?”\n\n“My friend,” said Rana. “As usual.”\n\nThey swam back to the leaf. Rana took his turn and moved over to give her room.\n\nShe waited.\n\n“Go on,” he said.\n\nShe looked at him with her great, warm eyes. Then she glanced down at the hind foot tucked beneath his belly.\n\n“Isn’t it your friend’s turn?”\n\nFor a moment he couldn’t think what to say.\n\nThen he slipped his foot under the leaf.\n\n*Tap.*\n\nShe waited for the last little ring of water to reach her toes.\n\n*Tap.*\n\n⁂\n\nBy moonrise they were deep in a discussion about a snail.\n\n“Where do you suppose he’s taking his house?” Rana asked.\n\n“Out for a walk.”\n\n“Does a house need a walk?”\n\n“Poor thing. It hardly ever gets out.”\n\nYears later, Rana could never remember which of them had said what about the snail.\n\nHe could still see the way she looked at him when they’d stopped laughing. There was so much love in her eyes that, for once, he quite forgot the next ridiculous thing he’d been about to say.\n\nHe saw her home to the roots of the old tree. He was halfway back to his leaf when she called after him.\n\n“Rana!”\n\nHe turned.\n\n“Will you come again tomorrow?”\n\nHe’d had some very fine answers ready for that question.\n\nIn the end, he just waved.\n"
function add(parent,label,action,style=''){
 const a=document.createElement('button');a.textContent=label;a.className=style;a.onclick=action;parent.append(a);return a
}
function journalPage(page,which=-1){
 pages.replaceChildren()
 Array.from(nav.children).forEach((a,i)=>a.setAttribute('aria-pressed',i===page))
 if(page===3){
 pages.innerHTML='<article><h3>The Third Tap</h3>'+story.split('\n\n').slice(1).map(p=>'<p>'+p.replaceAll('*','')+'</p>').join('')+'</article>'
 }else if(page>0){
 for(const [a,b,c] of (page===1?roles:skills)){
 let s=document.createElement('section');s.innerHTML='<h3>'+a+'</h3><p>'+b+'</p><div class="note">'+c+'</div>';pages.append(s)
 }
 }else if(which<0){
 for(const [i,[name,object]] of work.entries()){
 const b=add(pages,'',()=>journalPage(0,i),'entry')
 b.innerHTML='<i>✤</i><b>'+name+'<span>'+object+'</span></b>›'
 }
 }else{
 const [name,object,text,tech,action,result]=work[which]
 add(pages,'← All projects',()=>journalPage(0))
 const detail=document.createElement('section');detail.style.marginTop='19px'
 detail.innerHTML='<small>'+object+'</small><h3>'+name+'</h3><p>'+text+'</p><div class="note">'+tech+'</div><aside><small>Illustrative example</small></aside>'
 const sample=detail.querySelector('aside')
 add(sample,action,()=>{sample.innerHTML='<small>Illustrative example</small><p>'+result+'</p>'})
 add(detail,'Find in the garden',()=>{inspect=which;resume=false;journal.close()})
 pages.append(detail)
 }
 journal.scrollTop=0
}
tabs.forEach((s,i)=>add(nav,s,()=>journalPage(i)))
function openJournal(n=-1){
 resume=play;play=false;stopMusic()
 journal.showModal();journalPage(0,n)
}
journal.onclose=()=>{play=resume&&inspect===-1;last=performance.now()}
$('#close').onclick=()=>journal.close()
$('#work').onclick=()=>openJournal()
cue.onclick=()=>openJournal(picked)
$('#start').onclick=()=>{if(!soundSet)setAudio(true);seek(2.23);play=true}
$('#play').onclick=()=>{
 if(inspect!==-1){inspect=-1;play=false;return}
 if(time>=200&&!reverseView){seek(0)}
 if(!soundSet)setAudio(true)
 play=!play;if(!play)stopMusic()
}
$('#openMap').onclick=()=>{inspect=5}
$('#side').onclick=()=>{reverseView=true;time=200;play=true}
chapters.forEach(([at,label])=>chapter.add(new Option(label,at)))
chapter.onchange=()=>{inspect=-1;seek(+chapter.value);chapter.blur()}
slider.oninput=()=>{play=false;inspect=-1;seek(+slider.value)}
function seek(n){reverseView=false;time=min(200,max(0,n));if(time>=200)play=false}
function move(d){
 if(journal.open||inspect!==-1)return
 play=false;seek(min(time,200)+d)
}
addEventListener('wheel',e=>{if(!e.ctrlKey)move(Math.sign(e.deltaY)*Math.min(2.7,abs(e.deltaY)*.018*(e.deltaMode?18:1)))},{passive:true})
let touch
$('#movie').addEventListener('touchstart',e=>{touch=e.target.closest('button,input,select,a')?null:e.touches[0].clientY},{passive:true})
$('#movie').addEventListener('touchmove',e=>{if(touch!=null){const y=e.touches[0].clientY;move((touch-y)*.037);touch=y}},{passive:true})
addEventListener('keydown',e=>{
 if(journal.open)return
 if(e.key==='Escape'&&inspect>=0){inspect=-1;return}
 if(e.target.matches('input,select'))return
 if(e.code==='Space'&&!e.target.matches('button')){e.preventDefault();$('#play').click()}
 if(e.key==='ArrowRight'||e.key==='ArrowDown')move(3)
 if(e.key==='ArrowLeft'||e.key==='ArrowUp')move(-3)
})
const gallery=document.createElement('div')
gallery.className='row';gallery.style.cssText='position:absolute;bottom:6%;width:100%;justify-content:center;gap:6px;flex-wrap:wrap'
$('#movie').append(gallery)
const left=add(gallery,'←',()=>inspect=(inspect+4)%5);left.setAttribute('aria-label','Previous object')
const show=add(gallery,'',()=>openJournal(inspect),'primary')
const right=add(gallery,'→',()=>inspect=(inspect+1)%5);right.setAttribute('aria-label','Next object')
const all=add(gallery,'Overview',()=>inspect=5)
const list=add(gallery,'Browse projects',()=>openJournal())
add(gallery,'Return',()=>inspect=-1)
const map=document.createElement('div')
$('#movie').append(map)
const pins=work.map(([name,object],i)=>{
 const el=add(map,'✤',()=>inspect=i,'pin');el.setAttribute('aria-label',object+' · '+name)
 const label=document.createElement('span')
 label.textContent=object;el.append(label)
 return el
})
function mapPositions(){
 props.forEach((p,i)=>{
 const q=p.getWorldPosition(v());q.y+=.39;q.project(camera)
 pins[i].style.left=(50+50*q.x)+'%'
 pins[i].style.top=(50-50*q.y)+'%'
 })
}
function explore(){
 actors.forEach(f=>f.a.visible=false)
 gate.visible=inspect<2;land.visible=true;deep.visible=false
 book.visible=instrument.visible=!gate.visible;seat.visible=!gate.visible
 mainPad.visible=!gate.visible;screen.visible=false
 gardener.a.visible=false;shadow.visible=false
 if(inspect===5){
 gate.visible=true;gate.position.z=8
 mainPad.visible=true;snail.visible=true
 if(phone)look(0,31,16,0,0,1,0,false)
 else look(1,31,17,0,0,2.78,0,false)
 return
 }
 const {x,y,z}=props[inspect].getWorldPosition(v())
 look(x+1.22,y+1.29,z+2.09,x,y+.17,z,0,false)
 marker(inspect)
 show.textContent=work[inspect][0]
}

let ac,music,waterGain,lowPass,audioOn=false,soundSet=false,lastNote=-1
const beats=[30,32.6,62.5,130,136.6,137.14,158.5,166,167.6,200.1,201.5,202.55,211,216,216.5]
function note(freq,len,gain,drop=1,tap=false){
 if(!ac||!audioOn)return
 const n=ac.currentTime,o=ac.createOscillator(),g=ac.createGain()
 o.type='sine';o.frequency.setValueAtTime(freq,n);o.frequency.exponentialRampToValueAtTime(freq*drop,n+len*.61)
 g.gain.setValueAtTime(.0001,n);g.gain.exponentialRampToValueAtTime(gain,n+(tap?.008:.12));g.gain.exponentialRampToValueAtTime(.0001,n+len)
 o.connect(g);g.connect(tap?ac.destination:music);o.start(n);o.stop(n+len+.04)
}
function stopMusic(){if(ac){music.gain.setTargetAtTime(0,ac.currentTime,.09);waterGain.gain.setTargetAtTime(0,ac.currentTime,.07)}}
function setAudio(on){
 soundSet=true
 if(!ac&&on){ac=new AudioContext();music=ac.createGain();music.connect(ac.destination)
 const buffer=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate)
 const data=buffer.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 const noise=ac.createBufferSource()
 noise.buffer=buffer;noise.loop=true
 lowPass=ac.createBiquadFilter();lowPass.type='lowpass';lowPass.frequency.value=480
 waterGain=ac.createGain();waterGain.gain.value=0
 noise.connect(lowPass);lowPass.connect(waterGain);waterGain.connect(ac.destination);noise.start()
 }
 audioOn=on;if(ac){if(on)ac.resume();else ac.suspend()}
 $('#sound').textContent='Sound '+(on?'on':'off')
}
$('#sound').onclick=()=>setAudio(!audioOn)
function score(prev){
 if(!audioOn||journal.open||inspect>=0)return
 const quiet=inside(128,138)||inside(210,218)
 const splashing=jump(67.9,70.7)+jump(102,108)
 const waterfall=jump(94,127)
 lowPass.frequency.setTargetAtTime(inside(70,101)?318:910+1730*splashing,ac.currentTime,.14)
 waterGain.gain.setTargetAtTime(play?.018+.125*splashing+.079*waterfall:0,ac.currentTime,.16)
 music.gain.setTargetAtTime(play&&!quiet?.55:0,ac.currentTime,.15)
 if(t>prev&&t-prev<2){
 let b=beats.findIndex(n=>prev<n&&t>=n)
 if(b>=0){note([570,420,786][b%3],.39,.19,.41,true);note(1160,.14,.056,.26,true)}
 }
 const n=Math.floor(t/2.38)
 if(!play||quiet||lastNote===n)return
 lastNote=n
 const f=[220,329.63,440,493.88,392,329.63,293.66,246.94][n%8]*(inside(69,111)?.5:1)
 note(f,3.1,.082);note(f*2.003,2,.039);note(n%4<2?110:98,4.4,.092)
}
function resize(){
 camera.aspect=innerWidth/innerHeight;phone=camera.aspect<.88
 camera.fov=phone?53:42;camera.updateProjectionMatrix()
 view.setPixelRatio(min(1.6,devicePixelRatio));view.setSize(innerWidth,innerHeight,false)
}
addEventListener('resize',resize);resize()
let last=performance.now(),shown=-1
function format(n){return Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0')}
function frame(now){
 const dt=min(.14,max(0,(now-last)/1000)),prev=t
 last=now;wall+=dt
 if(play&&!document.hidden){
 time+=dt
 if(time>=(reverseView?219:200)){time=200;play=false;reverseView=false}
 }
 t=inspect>=0?200:time
 const cover=time<2&&!reverseView,done=time>=200&&!reverseView
 $('#titles').hidden=!cover||inspect>=0
 $('#finish').hidden=!done||inspect>=0
 
 $('footer').hidden=inspect>=0;gallery.hidden=inspect<0
 map.hidden=inspect!==5
 left.hidden=right.hidden=all.hidden=show.hidden=inspect===5
 list.hidden=inspect!==5
 $('#play').textContent=done?'↺ Replay':play?'Ⅱ Pause':'▶ Play'
 if(+slider.value!==min(time,200))slider.value=min(time,200)
 $('#clock').textContent=reverseView?'Her side':format(time)+' / 3:20'
 const id=captions.findLastIndex(([at])=>at<=t)
 if(shown!==id){$('#caption').innerHTML=captions[id]?.[1]||'';shown=id}
 $('#caption').hidden=inspect>=0
 if(document.activeElement!==chapter)chapter.value=chapters.findLast(([at])=>at<=min(time,200))[0]
 score(prev);cut();draw()
}
const initial=new URLSearchParams(location.search)
seek(Number(initial.get('at'))||0)
view.setAnimationLoop(frame)
