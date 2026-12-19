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
const waterMat=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,uniforms:{clock:{value:0},night:{value:0}},vertexShader:'varying vec3 pos;void main(){pos=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}',fragmentShader:`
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
 float depth=cameraPosition.y;
 vec3 ceiling=mix(vec3(.012,.14,.245),vec3(.14,.82,.82),pow(a,2.));
 ceiling+=vec3(.011,.056,.068)*f/(.5+.14*d);
 col=mix(ceiling,col,smoothstep(-.11,.11,depth));
 float proximity=1.-smoothstep(.0,.75,abs(depth));
 float alpha=1.-.95*proximity*(1.-smoothstep(1.7,6.,d));
 gl_FragColor=vec4(col,alpha);
 #include <colorspace_fragment>
 }`})
const surface=shape(pond,new T.PlaneGeometry(100,100),waterMat,0,0,0);surface.rotation.x=-PI/2;surface.renderOrder=-4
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
 const x=(i%2?1:-1)*(5.75+rand()*4),z=rand()*16-10,r=.3+rand()*.46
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
const gardener=person(seat,1.25,3.2,-.42,1.24,0x257c75,true)
gardener.a.rotation.y=PI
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
const smallPad=pad(pond,0,-.4,1.23)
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
const stream=cascade(pond,0,0,-11.85,3.33,2.28)
box(pond,stone,0,2.23,-13.44,4.5,.2,3.32)
for(const side of [-1,1])box(pond,stone,side*2.08,1.02,-14.16,.4,2.19,.47)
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
for(let i=0;i<3;i++){
 const a=arcade(arcadeWorld,0,-8,-6-7*i)
 a.scale.setScalar(4.86);a.children.slice(-2).forEach(slab=>slab.scale.z=.32)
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
 let x=(i%2?1:-1)*(7+rand()*5),z=-rand()*12
 tube(deep,0x255065,.16+rand()*.24,[x,9.7,z],[x*.84,6,z-1],[x,3,z+1],[x*1.2,-3,z+2])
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
// One coordinate space. The sunken arches sit beneath the carved bench.
deep.position.set(0,-3.55,1)
deep.scale.setScalar(.34)
const niche=group(pond,-.52,.15,-13.06)
niche.scale.setScalar(.64)
box(niche,0x422b41,0,1.36,-1.8,8.4,3.72,.54)
box(niche,0x784142,1.8,-.25,0,4.5,.5,2.64)
arch(niche,3,0,-1.24,1.21,2.74,stone,sun)
const lamp=group(niche,3,.2,-.1)
oval(lamp,stone,0,0,0,.68,.23,.51)
oval(lamp,sun,0,.15,0,.57,.105,.43)
oval(lamp,'#fff5ae',0,.48,0,.127,.33,.126)
halo(lamp,0,.5,0,0xff9442,4,.9)
const light=new T.PointLight(0xffae43,7,7);lamp.add(light);light.position.set(0,.91,.41)
const wash=group(pond)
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
const bubbles=Array.from({length:46},()=>{const a=hoop(scene,'#7de9ff',0,0,0,1,.039);a.rotation.x=.12;return a})
const shadow=oval(mainPad,new T.MeshBasicMaterial({color:0x083435,transparent:true,opacity:.46}),0,.056,0,.69,.009,.53)
const twins=actors.slice(3)
const ride=Array.from({length:5},(_,i)=>pad(pond,-3.9+i*1.56,-2.36,.67))
const cue=$('#cue')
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
function frontTap(f,when,hind=false){
 const d=t-when
 const part=hind?f.feet[1]:f.arms[0]
 if(abs(d)<.68){
 const lift=jump(when-.65,when),hit=jump(when-.06,when+.49)
 part.rotation.x=(hind?1.23:.98)*lift-.48*hit
 if(hind)part.rotation.y=jump(when-.68,when+.68)*(.95+lift*.35)
 f.body.rotation.z=(hind?-.15:.16)*hit
 }
}
function gleam(x,y,z,k=1){
 flash.visible=true;flash.position.set(x,y,z);flash.scale.setScalar(k*(1+.13*sin(6*wall)))
}
// Timed Hermite splines. A shared velocity at each knot keeps a dolly move
// smooth in both directions. Limit tangents to keep the lens out of stone.
function path(rows){
 const rate=(i,col)=>(rows[i+1][col]-rows[i][col])/(rows[i+1][0]-rows[i][0])
 const tangents=rows.map((a,i)=>a.map((_,j)=>{
   if(i===0||i===rows.length-1)return 0
   const l=rate(i-1,j),r=rate(i,j)
   return l*r<=0?0:2*l*r/(l+r)
 }))
 return at=>{
   const i=max(0,min(rows.length-2,rows.findLastIndex(a=>a[0]<=at)))
   const a=rows[i],b=rows[i+1],d=b[0]-a[0],k=clamp((at-a[0])/d)
   return a.slice(1).map((x,j)=>mix(x,b[j+1],ease(k))+
     d*k*(1-k)*((1-k)*tangents[i][j+1]-k*tangents[i+1][j+1]))
 }
}
const rad=PI/180
// Time, foot position, heading in degrees, scale. The surface is y=0.
const route=path([
 [0,.91,.23,15.48,-24,.75],
 [5,.56,.23,15.42,-88,.75],
 [8,.25,.23,15.34,-183,.75],
 [10,.12,.23,15.24,-183,.75],
 [12,0,.23,12.38,-160,.75],
 [14,-.93,-.25,8.55,-169,.75],
 [15.9,-1,-.28,6.31,-210,.75],
 [17,-.42,.16,4.45,-283,.75],
 [20,-.13,.16,4,-362,.75],
 [27,-.13,.16,4,-378,.75],
 [34.3,-.13,.16,4,-345,.75],
 [35.6,-.37,.16,3.71,-491,.75],
 [37,-1.43,-.26,2.12,-514,.73],
 [39,-1.88,.14,-.26,-592,.69],
 [43,-1.75,.14,-.48,-643,.68],
 [48,-1.63,.14,-.48,-638,.68],
 [50.6,-.48,.16,-.43,-662,.68],
 [53.5,-.48,.16,-.43,-624,.68],
 [54.8,.78,.16,-2.31,-643,.68],
 [56,2.33,.16,-2.36,-688,.69],
 [57.35,2.61,-.31,.53,-731,.72],
 [58.6,1.61,-.24,2.75,-768,.75],
 [59.9,-.17,.16,4,-755,.79],
 [65.2,-.17,.16,4,-755,.79],
 [66.9,.02,.16,3.6,-897,.79],
 [68,.12,1.26,2.51,-894,.79],
 [68.92,.15,-.47,1.46,-886,.78],
 [70,.2,-2.33,1.17,-878,.68],
 [72,.11,-3.86,.84,-909,.58],
 [75,-.11,-4.19,.19,-931,.52],
 [78,-.21,-4.27,-.65,-904,.48],
 [82,.09,-4.08,-2.56,-887,.48],
 [86,.51,-3.72,-4.08,-867,.48],
 [89,.73,-3.54,-5.15,-837,.48],
 [91,.56,-3.55,-5.52,-827,.48],
 [94,-.18,-3.86,-5.89,-944,.48],
 [97,-.63,-4.17,-6.39,-917,.48],
 [101,-.07,-3.69,-8.96,-881,.49],
 [103,.18,-1.36,-10.57,-899,.58],
 [104.7,.3,-.21,-11.54,-902,.63],
 [106.55,.43,-.27,-10.16,-937,.64],
 [108.4,1.78,-.24,-11.07,-945,.64],
 [110.5,2.12,-.19,-12.33,-882,.64],
 [112,1.82,.23,-12.79,-804,.63],
 [114,1.01,.22,-12.89,-702,.63],
 [116,.69,.22,-12.83,-660,.63],
 [118.3,.69,.22,-12.83,-653,.63],
 [119.8,1.42,.23,-12.83,-646,.63],
 [121,2.31,-.24,-11.8,-695,.65],
 [122.5,2.68,-.26,-10.08,-693,.66],
 [124.4,3.96,-.27,-8.01,-698,.67],
 [126,4.47,-.28,-5.92,-726,.68],
 [127.7,3.42,-.22,-3.8,-773,.7],
 [129.8,2.49,.025,-3.21,-773,.72],
 [139.7,2.49,.025,-3.21,-791,.72],
 [142,.7,-.29,-3.06,-798,.72],
 [144,-1.14,0,-3.25,-783,.72],
 [151,-1.18,0,-3.25,-790,.72],
 [154,-1.18,0,-3.25,-769,.72],
 [155.4,-.75,-.26,-2.41,-703,.72],
 [157,.25,-.29,1.93,-708,.72],
 [158.25,.62,.16,4,-749,.72],
 [161,.77,.16,4,-765,.72],
 [170,.77,.16,4,-765,.72],
 [172,.77,.16,4,-748,.72],
 [178,.77,.16,4,-766,.72],
 [182,.77,.16,4,-785,.72],
 [183.6,.12,-.26,2.25,-862,.72],
 [185,-1.97,-.23,.69,-835,.72],
 [186,-2.6,-.12,.4,-796,.72],
 [187.4,-1.09,-.24,1.98,-681,.74],
 [188.65,-.22,.16,4,-710,.76],
 [190,-.22,.16,4,-775,.76],
 [200,-.22,.16,4,-775,.76]
])
const companion=path([
 [118,-4.64,-1.48,-4.61,72],[128,-2.89,-1.41,-3.85,72],
 [136,-2.42,-.41,-3.39,68],[140,-2.42,.012,-3.39,64],
 [152,-2.42,.012,-3.39,61],[154.45,-2.42,-.04,-3.39,31],
 [155.6,-2.18,-.24,-2.3,14],[157.15,-1.21,-.25,2.01,11],
 [158.42,-.65,.16,4,32],[161,-.77,.16,4,43],[171,-.77,.16,4,45],
 [175,-.77,.16,4,27],[181.83,-.77,.16,4,63],
 [183.16,-1.41,-.29,2.36,198],[184.88,-3.63,.04,.1,294],
 [186.3,-3.65,.04,.11,414],[200,-3.65,.04,.11,418]
])
// Camera truck, crane and orbit are one track. Each row describes a point
// of attention followed by orbit angle, reach, elevation and lens roll.
const dolly=path([
 [0,-.05,1.12,15.36,-11,4.95,.73,0],
 [2,.03,1.08,15.3,-8,6.13,1.08,0],
 [5,-.13,1.28,14.64,0,8.12,1.57,0],
 [8,.21,1.35,14.34,5,8.41,1.13,0],
 [10,.18,1.31,14.35,6,7.49,1.32,0],
 [12,0,1.13,12.08,6,4.42,1.79,-3],
 [14,-.91,.42,8.32,-1,3.52,2.12,-6],
 [16,-1.29,.49,5.64,-14,4.13,1.69,-3],
 [18,-1.02,.99,3.5,-9,5.86,1.48,0],
 [21,-.17,.9,4,-21,4.17,.86,0],
 [26,-.06,.94,4,17,3.56,.68,0],
 [30,.04,.76,4.27,26,3.15,2.75,2],
 [33,.17,.61,4.4,5,3.21,3.48,0],
 [35.8,-.23,.95,3.55,-4,3.81,2.3,-3],
 [37,-1.15,.63,1.76,-11,4.05,1.95,-5],
 [39,-1.11,.96,-.48,-17,4.95,1.93,-2],
 [42,-.69,.85,-.46,-10,4.1,.91,0],
 [45,-.37,.65,-.39,6,3.97,.53,0],
 [47,-.26,.62,-.36,14,3.68,.44,0],
 [49.45,-.27,1.15,-.35,10,3.85,.73,2],
 [51.3,-.04,.72,-.39,0,3.12,.39,0],
 [53.26,.06,.81,-.67,-12,4.22,1.04,0],
 [55,1.14,1,-2.16,-24,4.81,2.39,-4],
 [56.2,2.63,.87,-1.96,-12,4.81,2.55,-6],
 [58,2.33,.76,1.95,19,4.92,2.5,4],
 [60,-.15,.66,4,16,3.33,3.8,3],
 [62.42,.02,.52,4,-1,1.52,5.51,0],
 [64.55,0,.52,4,-32,2.31,4.72,0],
 [66.72,-.04,.98,3.78,-31,3.65,.67,-2],
 [68,.12,1.84,2.51,-22,3.53,.86,-9],
 [69,.14,-.06,1.34,1,2.31,1.23,-6],
 [70,.2,-1.91,1.17,14,2.66,.38,0],
 [71.9,.14,-3.48,.89,93,2.22,-.29,-15],
 [73.95,0,-3.72,.76,186,2.01,-.41,-7],
 [75.4,-.09,-3.75,.68,245,1.93,.21,0],
 [77.7,-.21,-3.92,-.54,346,2.88,.91,5],
 [81,.04,-3.48,-2.86,361,3.86,1.21,5],
 [84,.38,-3.28,-3.54,350,3.33,.73,1],
 [87,.94,-3.25,-4.63,339,2.71,.16,-6],
 [89.7,1.06,-3.39,-5.52,349,2.55,.54,-3],
 [92,.53,-3.3,-5.62,378,2.06,.31,2],
 [94,-.07,-3.51,-6,381,2.36,.36,5],
 [97,-.56,-3.82,-6.78,373,2.61,.6,7],
 [100.6,-.18,-3.58,-8.65,352,2.92,.14,0],
 [102,.12,-2.63,-9.77,345,2.63,-.44,-6],
 [103.45,.17,-.56,-10.77,351,2.42,-.42,-4],
 [104.88,.32,.27,-11.43,369,2.82,.68,6],
 [106.82,.72,.31,-10.28,390,2.73,1.19,1],
 [109,1.96,.35,-11.44,404,2.94,.94,-3],
 [111.7,1.89,.83,-12.62,421,2.7,.64,0],
 [114.1,1.14,.72,-12.94,438,2.58,.8,0],
 [116.44,1.04,.53,-12.91,431,2.06,.89,0],
 [118.2,1.05,.72,-12.92,440,2.32,.76,0],
 [119.88,1.48,.78,-12.57,460,2.52,.76,2],
 [121,2.34,.43,-11.57,486,2.73,.83,4],
 [122.55,2.36,.8,-9.57,505,5.08,1.74,3],
 [124,2.63,1.26,-7.91,487,8.63,3.48,0],
 [125.65,2.88,1.28,-6.18,451,8.11,4.61,-4],
 [127,2.88,1.12,-4.9,410,6.9,3.81,-3],
 [128.64,2.63,.81,-3.48,373,4.6,1.56,0],
 [130.53,2.31,.64,-3.25,366,3.68,.7,0],
 [134.78,2.28,.64,-3.22,362,3.46,.58,0],
 [136.48,1.7,.55,-3.2,357,4.23,1.47,0],
 [138.3,.04,.23,-3.28,359,6.62,5.35,0],
 [140.77,-.03,.59,-3.27,362,6.83,2.45,2],
 [142.55,-.96,.62,-3.27,376,4.81,1.18,0],
 [144.5,-1.8,.69,-3.26,373,3.62,.62,0],
 [148.27,-1.91,.76,-3.27,343,3.3,.5,0],
 [152.54,-1.92,.76,-3.32,355,3.81,.68,0],
 [154.5,-1.78,.79,-3.15,375,4.02,.96,0],
 [155.8,-1.26,.47,-1.69,383,4.36,1.62,3],
 [157,-.49,.48,1.8,375,4.44,2.31,4],
 [158.58,0,.79,4,362,4.56,1.61,1],
 [161,0,.78,4,354,4.15,.54,0],
 [163.62,-.43,.85,4,366,3.54,.4,0],
 [165.86,.02,.75,4.11,375,3.96,.85,0],
 [168.71,.11,.57,4.47,363,3.91,2.56,0],
 [171.77,-.03,.55,4.42,351,2.96,.42,0],
 [174.98,-.04,.69,4.17,358,3.45,.52,0],
 [178,.02,.82,4,368,3.79,.51,0],
 [181.27,-.4,.88,4,383,3.5,.38,0],
 [183.43,-.6,.62,2.39,398,4.24,2.62,3],
 [185.74,-2.75,.57,.55,380,4.68,1.71,1],
 [187.6,-2.06,.64,1.87,346,5.66,2.16,-2],
 [189.29,-.93,.91,3.29,331,5.02,1.26,-2],
 [192.85,-.3,.92,4,332,3.76,.59,0],
 [194.91,-.31,.89,3.97,340,4.27,.92,1],
 [197,-.72,1.33,.65,353,9.11,4.71,2],
 [200,-4,2,-5,380,26.7,16.8,0]
])


// Avoid moving a narrow-screen camera through the gate or through the bank.
// Keep the same physical path and change only the projection for portrait.
function lens(track,time){
 const [x,y,z,degrees,riseOut,lift,bank]=track(time)
 const theta=degrees*rad
 const portrait=ease((.92-camera.aspect)/.5)
 const extra=1+portrait*(.59*span(1,4.82,9,11.5)+.33*span(15.2,17.2,19.2,22))
 const center=x+portrait*(.56*(1-ramp(1,4))-.92*span(14,17.3,19.2,22))
 const height=y+portrait*.27*(1-ramp(1,4))
 look(center+extra*riseOut*sin(theta),height+lift,z+extra*riseOut*cos(theta),center,height,z-.72*span(73.55,75.33,75.64,77.5),bank*rad,false)
}
function span(a,b,c,d){return ramp(a,b)-ramp(c,d)}
function vignette(){
 const [x,y,z,angle,size]=route(t)
 const leap=jump(10.27,12)*.87+jump(12.3,14)*.83+jump(15.9,17)*.78+
   jump(35.6,37)*.91+jump(37.5,39)*.68+jump(48,50.6)*1.05+
   jump(53.57,54.8)*.83+jump(54.8,56)*.68+jump(56.07,57.35)*.84+jump(58.65,59.9)*.74+
   jump(110.74,112)*.41+jump(119.81,121)*.45+jump(157,158.25)*.8+
   jump(182,183.6)*.63+jump(187.54,188.65)*.74
 pose(rana,x,y+leap,z,size,angle*rad)
 const swim=span(13.5,14.2,15.86,16.8)+span(36.51,37.12,37.49,38.34)+
   span(56.8,57.46,58.44,59.3)+span(68,69.48,110.6,111.89)+
   span(120.03,121.33,127,129.6)+span(140,141.69,142.5,143.98)+
   span(154,155.48,156.95,158.21)+span(182,183.75,184.88,185.63)+span(186.17,187,187.38,188.55)
 paddle(rana,swim)
 const flip=span(60,61.6,64.64,66.44)
 rana.a.rotation.x=-flip*1.43+span(67.92,69.36,70,71.6)*1.1-TAU*ramp(70.12,73.37)
 rana.arms.forEach((a,i)=>a.rotation.z+=(i?1:-1)*flip*(1.7+.5*cos(t*5+i)))
 rana.feet.forEach((e,i)=>e.rotation.x+=flip*(1.28+.42*sin(t*6+i)))
 rana.head.rotation.x+=.4*jump(114,119)+.2*jump(42,48)
 weed.visible=inside(69,77)
 weed.position.set(.06+.49*ramp(74.8,76.8),.48+.91*ramp(74.8,76.8),.09)
 weed.scale.setScalar(.14*span(69,69.4,76.2,77))
 rana.arms[1].rotation.z+=2.94*jump(74,76)
 shadow.position.x=x;shadow.visible=inside(17,36)||inside(59,68)
 shadow.scale.x=.6*span(17,18,35,36)+.62*span(59,60,67,68)
 // Small responses on the surface keep the path of each landing visible.
 for(const [at,X,Z] of [[14,-.93,8.55],[37,-1.43,2.12],[57.35,2.61,.53],[68.92,.15,1.46],[104.7,.3,-11.54],[121,2.31,-11.8],[142,.7,-3.06],[155.6,-1.25,-2.39],[183.6,.12,2.25],[187.4,-1.09,1.98]]){
   if(inside(at,at+1.95))wave(2,at,X,Z,1.13,1.73)
 }
 children[0].a.position.x=-1.24-.52*ramp(3,8)
 children[1].arms[1].rotation.z=span(7,8,10,11)*(2.42+.42*sin(t*6))
 children[0].a.rotation.y=1.1;children[1].a.rotation.y=-.54
 const race=ramp(53.5,56)
 const climb=ramp(35.1,38.4)
 const bX=.43+2.52*race+3.8*ramp(56.4,60)
 pose(brown,bX,mix(-.79,.17,climb)+.61*abs(sin(race*TAU))-.97*ramp(56.7,59),-.29-race*2.13,.46,1-1.75*ramp(48,50)+2.18*ramp(52,53.8))
 brown.head.rotation.x=.57-.77*ramp(48,51)
 twins.forEach((f,i)=>{
   const q=ramp(51,55)
   pose(f,-3.8+i*1.52+q*10,.18+.66*abs(sin(q*TAU*2))-.98*ramp(54.36,56)-.94*(1-climb),-2.37,.54,1.6)
 })
 const glint=span(22,24,34.1,35.6)+span(60,61.45,65,66.8)+span(157.72,158.2,169.34,170.4)
 if(glint>0){
 const k=jump(30,31.6)+jump(32.6,34.5)+jump(62.5,64.6)+jump(158.5,159.8)+jump(166,167.5)+jump(167.6,169)
 gleam(.22+1.36*k,.19+.38*k,5.38-.44*k,1.25*glint)
 }
 wave(0,30,-.46,4.5,1.16,2.4,.174);wave(1,32.6,.44,4.45,1.42,2.9,.179)
 wave(0,61.2,2.87,5.26,1.93,3.8,.16)
 if(inside(113,119)){
 gleam(1.18,.19,-12.67,.78*span(113,114,118,119))
 wave(0,115.6,1.18,-12.67,.25,1.8,.181)
 }
 gardener.arms[0].rotation.x=-1.2+.39*sin(t*3)
 const [px,py,pz,pa]=companion(t)
 pose(pal,px,py+.68*jump(157.15,158.42)+.61*jump(181.86,183.16),pz,.72,pa*rad)
 paddle(pal,span(151.8,155.42,157.15,158.42)+span(181.86,183.25,184,184.96))
 rana.feet[1].rotation.x+=.7*jump(131,136.5)+.66*jump(159,166)
 for(const when of [30,115.6,130,158.5])frontTap(rana,when)
 for(const when of [32.6,136.6,166])frontTap(rana,when,true)
 frontTap(pal,137.14);frontTap(pal,167.6)
 wave(0,130,2,-3,1.1,4.23)
 wave(1,136.6,2,-3,1.84,3.6)
 wave(2,137.14,-2,-3,1.84,3.6)
 wave(0,158.5,.5,4.44,1.37,2.76,.168)
 wave(1,166,.5,4.44,1.37,2.8,.168)
 wave(2,167.6,-.58,4.44,1.42,2.4,.168)
 if(inside(144,155)) (inside(144,145.6)||inside(147,148.3)||inside(150,152)?rana:pal).head.rotation.z=.115*sin(t*7)
 snail.position.x=-.64+1.25*ramp(14,33)-1.29*ramp(47,67)+1.41*ramp(168,184)
 snail.position.z=1.03+.09*sin(t*.31)
 for(const [i,f] of [rana,pal].entries()){
 const k=jump(176,181)
 f.body.position.y+=.11*k*abs(sin(t*7+i))
 f.head.rotation.x+=.31*jump(170,176)-.27*k
 f.head.rotation.z+=(i?-1:1)*.12*jump(177,183)
 }
 rana.arms[0].rotation.z-=span(192,193,197,199)*(1.98+.32*sin(t*7))
 rana.arms[0].scale.y=1+.53*span(192,193,197,199)
 pal.arms[1].rotation.z+=1.9*span(191,193,197,199)
 lens(dolly,t)
 if(inside(3,7.8))marker(0)
 if(inside(7.8,10.3))marker(1)
 if(inside(14.5,23))marker(2)
}

// The optional second perspective follows her own continuous swim under the seat.
const herPath=path([
 [200,-2.2,.02,-3.27,64],[202.6,-2.2,.02,-3.27,64],
 [204,-1.33,-1.23,-2.25,61],[205.5,-.29,-3.89,-2.48,112],
 [207.6,-.65,-3.92,-4.94,207],[209,-.88,-3.89,-2.35,330],
 [211,-2.25,-.19,-2.27,307],[215,-2.42,.01,-3.39,428],
 [219,-2.45,.01,-3.41,428]
])
const herLens=path([
 [200,-2.01,.71,-3.27,15,3.3,.79,0],
 [202.6,-1.83,.67,-3.27,34,3.61,.75,0],
 [204,-1.19,-.72,-2.35,90,2.74,.21,5],
 [205.53,-.3,-3.65,-2.79,36,2.15,.09,2],
 [207.6,-.18,-3.54,-4.87,15,3.06,.18,-4],
 [209,-.86,-3.5,-2.4,58,2.4,.1,-3],
 [210.6,-1.8,.05,-2.29,96,3,.38,0],
 [213,-2.18,.61,-3.23,28,3.54,.74,0],
 [215,-2.23,.66,-3.25,17,3.1,.46,0],
 [219,0,.58,-3.24,0,5.78,3.7,0]
])
function herSide(){
 const [x,y,z,angle]=herPath(t)
 pose(pal,x,y,z,.72-.22*span(203,206,209,211),angle*rad)
 paddle(pal,span(203,204,209.7,211))
 pal.arms[0].rotation.x+=.97*(span(200,201,202,202.5)+span(211,212,216,216.5))
 wave(0,200,1,-3,1.42,2.7);wave(1,201.5,1,-3,1.4,2.6);wave(2,202.55,-1.5,-3,1.6,3)
 wave(0,211,2,-3,1.14,3.5);wave(1,216,1,-3,1.34,3.4);wave(2,216.5,-1,-3,1.34,3.4)
 const s=ramp(204,210)
 pose(rana,.69+1.8*ramp(209,211),-3.92+3.94*ramp(209,211),-2.25-2.75*jump(204,210)-.96*ramp(210,211),mix(.49,.72,s),PI+2*s)
 paddle(rana,1-ramp(209,211))
 lens(herLens,t)
}

function waterLife(){
 const scatter=ramp(83.7,88)
 fish.forEach((a,i)=>{
 const dir=i%2?1:-1
 a.position.set(sin(i*18.4)*4.61+dir*12*scatter,.36+i%7*.69-1+sin(wall*1.2+i)*.42,-15-(i%11)*1.12)
 a.rotation.y=(dir<0?PI:0)+.32*sin(wall*4+i)
 })
 const actor=reverseView?pal:rana
 const {x,y,z}=actor.a.position
 bubbles.forEach((b,i)=>{
 const q=(i*.77+wall*.32)%1
 b.position.set(x+sin(i*14)*(.14+.55*q),y+q*1.47,z+cos(i*6)*.79)
 b.scale.setScalar((1-q)*(.012+.053*(i%9)/9)*ease(-y/.71))
 })
 const chase=span(95,98,102.8,104)
 sparks.forEach((s,i)=>{
 s.scale.y=.32+.28*sin(t*5+i);s.position.x=Math.sign(s.position.x)*(3.7+.5*cos(t*2+i))
 s.visible=chase>0&&s.position.z> -16-6*(t-95)
 })
 echoes.visible=chase>0
 echoes.children.forEach((a,i)=>{
 const r=span(95+i*.43,95.5+i*.43,102.5,104)*(.99+.045*sin(7*t+i))
 a.visible=r>.01;a.scale.set(r,r*1.18,1)
 })
 wash.visible=inside(104,106.9)
 wash.position.set(.12,.16,-11.3)
 wash.scale.setScalar(.48*jump(104,106.9))
 const haze=span(86.6,87.6,89.55,90.5)
 if(haze>0){
 pose(pal,1.39+.98*ramp(86,90),-3.54,-6.25,.48*haze,2.13);paddle(pal,1)
 }
}

function draw(){
 actors.forEach(f=>f.a.visible=false);flash.visible=weed.visible=wash.visible=shadow.visible=false
 rings.flat().forEach(a=>a.visible=false)
 picked=-1
 land.visible=true;gate.visible=true;gate.position.z=12.5
 seat.visible=seal.visible=snail.visible=book.visible=instrument.visible=mainPad.visible=true
 mainPad.rotation.y=.24
 // The leafy bank settles out of sight as we travel underneath it.
 screen.visible=t<71
 // He sits down while the camera is beneath the pool. Walk away along
 // the far side instead of sinking the gardener through the stone.
 gardener.a.visible=inside(77,134.8)
 gardener.a.position.set(1.25-9*ramp(127.7,135),2.34+.84*ramp(127.3,129),-.42)
 gardener.a.rotation.y=PI+1.57*ramp(127.3,129)
 const leaves=1.42*span(15,18,63,67)
 smallPad.visible=t<68
 smallPad.position.y=leaves-1.37
 ride.forEach(a=>{a.visible=t<68;a.position.y=leaves-1.37})
 mainPad.position.z=4+2.65*span(67,69.6,76,100)
 // Camera follows through the opening left by the push-off.
 brown.a.visible=twins[0].a.visible=twins[1].a.visible=inside(32,64)
 lamps.position.y=-1.86*(1-ramp(160,190))
 if(reverseView)herSide()
 else vignette()
 camera.fov=inspect>=0?(phone?53:42):42+35*ease((1.05-camera.aspect)/.65)
 camera.updateProjectionMatrix()
 const sub=ease((.3-camera.position.y)/1.08)
 const night=.19+.52*ramp(13,36)-.48*ramp(37,40)+.56*ramp(54,62)+.21*ramp(175,189)
 gradient.uniforms.night.value=night;gradient.uniforms.sub.value=sub
 waterMat.uniforms.clock.value=wall;waterMat.uniforms.night.value=night
 fog.color.set(0x475584).lerp(color(0x015373),sub)
 fog.density=mix(.019-.011*ramp(195,200),.112,sub)
 hemi.color.set(0xfff7f1).lerp(color(0x6fffff),sub)
 key.intensity=1.87-.72*sub
 motes.position.x=.34*sin(wall*.77);motes.position.y=.19*sin(wall*1.1)
 plank.position.y=sin(wall*.65)
 stream()
 deep.visible=inside(67,110)||inside(202.6,211.5)
 light.intensity=1.18+.12*sin(wall*6)
 if(deep.visible)waterLife()
 else bubbles.forEach(a=>a.scale.setScalar(0))
 dome.position.copy(camera.position)
 if(inspect>=0){flash.visible=false;explore();dome.position.copy(camera.position)}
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
 goal=null
 resume=play;play=false;stopMusic()
 journal.showModal();journalPage(0,n)
}
journal.onclose=()=>{play=resume&&inspect===-1;last=performance.now()}
$('#close').onclick=()=>journal.close()
$('#work').onclick=()=>openJournal()
cue.onclick=()=>openJournal(picked)
$('#start').onclick=()=>{if(!soundSet)setAudio(true);play=true}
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
let goal=null
function seek(n){goal=null;reverseView=false;time=min(200,max(0,n));if(time>=200)play=false}
function move(d){
 if(journal.open||inspect!==-1)return
 play=false;reverseView=false;goal=clamp(((goal??min(time,200))+d)/200)*200
}
addEventListener('wheel',e=>{if(!e.ctrlKey)move(Math.sign(e.deltaY)*Math.min(1.5,abs(e.deltaY)*.012*(e.deltaMode?18:1)))},{passive:true})
let touch
$('#movie').addEventListener('touchstart',e=>{touch=e.target.closest('button,input,select,a')?null:e.touches[0].clientY},{passive:true})
$('#movie').addEventListener('touchmove',e=>{if(touch!=null){const y=e.touches[0].clientY;move((touch-y)*.026);touch=y}},{passive:true})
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
 gate.visible=inspect<2;gate.position.z=0;land.visible=true;deep.visible=false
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
 const splashing=jump(67.9,71.6)+jump(102,108)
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
 camera.fov=42+35*ease((1.05-camera.aspect)/.65);camera.updateProjectionMatrix()
 view.setPixelRatio(min(1.45,devicePixelRatio));view.setSize(innerWidth,innerHeight,false)
}
addEventListener('resize',resize);resize()
let last=performance.now(),shown=-1
function format(n){return Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0')}
function frame(now){
 const dt=min(.14,max(0,(now-last)/1000)),prev=t
 last=now;wall+=dt
 if(play)goal=null
 if(goal!=null&&!journal.open){
   const distance=goal-time
   time+=Math.sign(distance)*min(4.6*dt,abs(distance)*(1-Math.exp(-dt*9)))
   if(abs(distance)<.009){time=goal;goal=null}
 }
 if(play&&!document.hidden){
 time+=dt
 if(time>=(reverseView?219:200)){time=200;play=false;reverseView=false}
 }
 t=inspect>=0?200:time
 const cover=time<2&&!reverseView,done=time>=200&&!reverseView
 $('#titles').hidden=!cover||inspect>=0;$('#titles').style.opacity=1-ramp(.08,1.95)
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
 score(prev);draw()
}
const initial=new URLSearchParams(location.search)
seek(Number(initial.get('at'))||0)
view.setAnimationLoop(frame)
