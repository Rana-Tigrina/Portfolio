import * as T from 'https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js'

const $=s=>document.querySelector(s), {PI,sin,cos}=Math, tau=PI*2
const renderer=new T.WebGLRenderer({canvas:$('canvas'),antialias:true})
const camera=new T.PerspectiveCamera(43.6,1,.1,185)
camera.position.z=10
const world=new T.Scene(),palace=new T.Scene(),target=new T.WebGLRenderTarget(1,1)
const group=(parent,x=0,y=0,z=0)=>{let g=new T.Group();parent.add(g);g.position.set(x,y,z);return g}
const mats=new Map(),ball=new T.SphereGeometry(1,22,16),block=new T.BoxGeometry()
function mesh(parent,geo,c,x,y,z,w=1,h=1,d=1){
 if(!mats.has(c))mats.set(c,c.isMaterial?c:typeof c==='string'?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:c,roughness:.46}))
 const m=new T.Mesh(geo,mats.get(c));m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m
}
const oval=(p,c,...a)=>mesh(p,ball,c,...a),box=(p,c,...a)=>mesh(p,block,c,...a)
function ring(p,x,y,z,r,t,c){return mesh(p,new T.TorusGeometry(r,t,7,72),c,x,y,z)}
const gold=0xffaf35, cream=0xffdaa1,red=0xb74631,glow='#ffce6a',ink=0x062435
for(const s of [palace,world]){
 s.add(new T.HemisphereLight(0xfffaff,0x7689b8,1.52))
 for(const [c,v,x,y,z] of [[0xffd3a2,2.6,-5,7,5],[0x56eafa,3,2,3,-3]]){
   const l=new T.DirectionalLight(c,v);l.position.set(x,y,z);s.add(l)
 }
}
let aspect,mobile,width,route,offset
const origin=new T.Vector3(0,0,10),zero=new T.Vector3(),skyCamera=camera.clone()
const roof=group(palace)
function pavilion(parent,x,y,z,k){
 const g=group(parent,x,y,z);g.scale.setScalar(k)
 for(let i=-2;i<=2;i++){
  let a=i*1.08
  box(g,red,a,1.1,0,.145,2.25,.28)
  for(const j of [.15,1.78,2])box(g,gold,a,j,0,.24,.075,.32)
  if(i===2)continue
  const arch=group(g,a+.54,1.46,0)
  for(let j=0;j<9;j++){
    let u=(j+.5)/9*PI
    box(arch,red,.49*cos(u),.61*sin(u),0,.23,.14,.23).rotation.z=u-PI/2
    oval(arch,glow,.47*cos(u),.54*sin(u),.13,.028,.028,.03)
  }
  box(g,'#ff9a35',a+.54,1.05,-.65,.9,1.88,.04)
  for(let j=-2;j<=2;j++)box(g,0x8c392c,a+.54+j*.17,1.05,-.54,.048,1.94,.04)
  oval(g,'#fff3b6',a+.54,1.31,.02,.07,.14,.07)
 }
 for(const h of [0,.13,2.1,2.26])box(g,h===2.26?gold:red,0,h,0,4.95,.15,1.7)
 for(let i=-1;i<=1;i++){
  const tower=group(g,i*1.79,2.29);tower.scale.setScalar(i?.68:1.18)
  for(const j of [-1,1])box(tower,cream,j*.41,.36,0,.1,.79,.1)
  box(tower,gold,0,.7,0,1.2,.1,1)
  mesh(tower,new T.SphereGeometry(.55,18,10,0,tau,0,PI/2),cream,0,.75,0)
  mesh(tower,new T.ConeGeometry(.07,.46,8),gold,0,1.46,0)
  oval(tower,glow,0,1.38,0,.08,.08,.08)
 }
 return g
}
pavilion(roof,0,0,0,1.35)
for(const i of [-1,1])pavilion(roof,i*5,-.04,-1,.78)
for(let i=0;i<26;i++){
 const x=(i%2?1:-1)*(3.4+i*.39)
 oval(roof,0x0d4853,x,1,-.6,.36,1.4+sin(i*17),.45)
}
const moon=oval(palace,'#fff5c2',0,0,-6,.53,.53,.53)
const skyMat=new T.ShaderMaterial({uniforms:{dawn:{value:0}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}',fragmentShader:`
uniform float dawn;varying vec2 v;void main(){
 vec3 c=mix(vec3(.014,.18,.31),vec3(.002,.006,.06),smoothstep(.24,1.,v.y));
 c+=vec3(.22,.065,.023)*exp(-20.*distance(v,vec2(.76,.36)));
 c=mix(c,mix(vec3(1.,.39,.105),vec3(.31,.052,.23),smoothstep(.38,1.,v.y)),dawn);
 gl_FragColor=vec4(c,1.);
}`,depthWrite:false})
mesh(palace,new T.PlaneGeometry(2,2),skyMat,0,0,0).renderOrder=-10

// The waterline wipes between the real pavilion and its distorted, inverted twin.
const uniforms={t:{value:0},horizon:{value:.34},dive:{value:0},sky:{value:target.texture},ar:{value:1}}
const water=new T.ShaderMaterial({uniforms,depthWrite:false,vertexShader:skyMat.vertexShader,fragmentShader:`
uniform float realm,speed,celebrate;uniform vec3 tint;uniform sampler2D sky;uniform float t,dive,ar,horizon;varying vec2 v;
void main(){
 float x=v.x*ar, y=v.y, h=horizon;
 float d=h-y+.003*sin(x*28.+t)+.003*cos(x*44.-t*1.7);
 vec3 c=texture2D(sky,v).rgb;
 if(d>0.){
 float ripple=sin(190.*y+sin(27.*x+t*2.)+t*2.)+.5*sin(370.*y+23.*x-t);
 float w=smoothstep(.08,.86,dive);
 vec2 q=vec2(v.x+.006*ripple,.34+d*.85+.009*ripple);
 q.y=mix(q.y,.34+(1.-y)*.84+.004*ripple,w);
 vec3 reflected=texture2D(sky,q).rgb;
 vec3 deep=mix(vec3(.001,.007,.043),tint*1.65,pow(y,1.7));
 deep+=.05*pow(.5+.5*sin(18.*x-6.*y+sin(x*12.+t*.6)),5.)*y;
 // Palettes are mixed in travel order, including when scrubbing backwards.
 float night=smoothstep(2.26,2.59,realm)*(1.-smoothstep(3.22,3.58,realm));
 float dawn=smoothstep(3.24,3.66,realm)*(1.-smoothstep(4.14,4.6,realm));
 vec2 uv=vec2((v.x-.5)*ar,v.y-.5);
 float radius=length(uv);
 vec3 library=mix(vec3(.026,.004,.048),vec3(.86,.23,.035),exp(-3.3*radius));
 deep=mix(deep,library,smoothstep(.15,.76,realm)*(1.-smoothstep(1.2,1.69,realm)));
 vec3 neon=mix(vec3(.038,.004,.18),vec3(.87,.042,.19),exp(-abs(v.y-.41)*6.));
 deep=mix(deep,neon,smoothstep(1.27,1.77,realm)*(1.-smoothstep(2.3,2.52,realm)));
 vec2 st=uv*114.;
 float spark=step(.986,fract(sin(dot(floor(st),vec2(94.1,41.5)))*4312.32))*(1.-smoothstep(.0,.19,length(fract(st)-.5)));
 float nebula=exp(-abs(uv.y+.5*uv.x+.084*sin(uv.x*6.+t*.3))*8.);
 deep=mix(deep,vec3(.003,.001,.029)+vec3(.105,.007,.24)*nebula+vec3(spark),night);
 deep=mix(deep,mix(vec3(1.,.62,.32),vec3(.017,.39,.84),smoothstep(.12,.93,v.y)),dawn);
 float sparks=pow(.5+.5*sin(atan(uv.y,uv.x)*72.+t*3.),12.)*smoothstep(.32,.88,radius)*speed;
 deep+=vec3(.14,.082,.1)*sparks;
 vec3 dusk=mix(vec3(.008,.006,.061),vec3(.36,.024,.14),1.-smoothstep(.34,1.,y));
 dusk=mix(vec3(1.,.31,.055),dusk,smoothstep(.26,.69,y));
 dusk+=vec3(.44,.18,.026)*exp(-radius*4.)+.78*vec3(spark)*smoothstep(.57,.91,y);
 deep=mix(deep,dusk,celebrate);
 c=mix(vec3(.004,.061,.13)+reflected*.56+max(ripple-1.2,0.)*.26,deep+vec3(.12,.44,.6)*sin(dive*3.14159),w);
 c+=vec3(.24,.76,.82)*exp(-d*180.);
 }
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`})
const backdrop=mesh(world,new T.PlaneGeometry(2,2),water,0,0,0)
backdrop.renderOrder=-10;backdrop.frustumCulled=false

const island=group(world),pivot=group(world),frog=group(pivot),fly=group(world),portal=group(world)
const green=0x35bb68,creamSkin=0xf7db79
oval(island,0x136658,0,-.15,0,1.62,.17,1)
oval(island,0x60ba65,0,-.07,0,1.6,.13,1)
oval(frog,green,.16,.38,0,.69,.5,.58)
oval(frog,creamSkin,-.14,.35,.21,.57,.39,.44)
const head=group(frog,-.3,.76,.08)
oval(head,green,0,0,0,.7,.45,.61)
oval(head,creamSkin,-.12,-.16,.08,.63,.28,.56)
const legs=[],eyes=[]
for(const i of [-1,1]){
 const eye=group(head,-.27,.27,i*.36)
 oval(eye,green,0,0,0,.293,.31,.29)
 oval(eye,0xffb626,-.075,.025,.08,.251,.251,.23)
 const pupil=group(eye,-.185,.04,.243)
 oval(pupil,ink,0,0,0,.135,.14,.076)
 oval(pupil,'#ffffff',-.026,.054,.067,.043,.043,.025)
 eyes.push([eye,pupil])
 const leg=group(frog,.4,.32,i*.46);legs.push(leg)
 oval(leg,0x189a52,0,0,0,.42,.32,.24)
 oval(leg,green,.11,-.16,.03,.48,.16,.2)
 oval(frog,green,-.31,.28,i*.42,.107,.335,.118).rotation.z=-.25
 for(const j of [-1,0,1]){
   oval(frog,creamSkin,-.5+.04*j,.04,i*.43+j*.09,.145,.055,.056)
   oval(leg,creamSkin,.44,-.26,j*.09,.19,.064,.069)
 }
}
const smile=new T.CatmullRomCurve3([[-.79,-.106,.29],[-.58,-.155,.5],[-.27,-.157,.611],[.03,-.071,.599]].map(a=>new T.Vector3(...a)))
mesh(head,new T.TubeGeometry(smile,20,.018,6),ink,0,0,0)
oval(fly,glow,0,0,0,.17,.044,.05)
const wings=[-1,1].map(i=>oval(fly,'#fff2b0',i*.07,.1,0,.055,.16,.04))
const hoops=[]
for(let j=0;j<3;j++){
 const g=group(portal,0,0,-j*.48);hoops.push(g)
 const r=2.2-j*.43
 ring(g,0,0,0,r,.085,gold);ring(g,0,0,0,r-.13,.012,glow)
 for(let i=0;i<24;i++){
   const a=tau*i/24
   box(g,i%3?gold:glow,r*cos(a),r*sin(a),0,.27,i%3?.072:.135,.12).rotation.z=a
 }
}
const card=group(portal,0,0,.38)
box(card,cream,0,0,0,1.48,1.03,.08)
box(card,0xdb5b40,0,0,.05,1.48,.09,.015)
oval(card,red,0,0,.09,.18,.18,.066)
const flowers=group(world)
for(let i=0;i<8;i++){
 const f=group(flowers,0,0,3)
 for(let j=0;j<7;j++){
   const a=tau*j/7
   oval(f,i%2?0xfd5282:0xff8469,.27*cos(a),.27*sin(a),0,.21,.34,.15).rotation.z=a-PI/2
 }
 oval(f,gold,0,0,.1,.21,.21,.19)
}
// The gorge, gateway and distant towers all live in the same 3D space.
const reef=group(world), city=group(reef), shoal=group(reef)
world.fog=new T.Fog(0x065c80,4,50)
const rock=new T.IcosahedronGeometry(1,0)
const stone=0x143764,teal=0x147989,light='#7dffea',amber='#ffca63'
const drum=new T.CylinderGeometry(1,1,1,12)
const cap=new T.LatheGeometry([[0,0],[.85,0],[1,.35],[.97,.6],[.8,.89],[.4,1.18],[.13,1.42],[0,1.72]].map(([x,y])=>new T.Vector2(x,y)),16)
function tower(x,y,z,s,h,c){
 const g=group(city,x,y,z)
 g.scale.setScalar(s)
 mesh(g,drum,stone,0,-h/2,0,1,h,1)
 for(const r of [0,-.23,-1.83]){
  mesh(g,drum,teal,0,r,0,1.19,.16,1.19)
  mesh(g,drum,amber,0,r+.09,0,1.18,.038,1.18)
 }
 for(let i=0;i<12;i++){
  const a=i*PI/6
  oval(g,i%3?amber:light,sin(a)*.98,-1,cos(a)*.98,.13,.52,.13)
 }
 mesh(g,cap,c,0,.04,0,1.08,1.18,1.08)
 mesh(g,drum,gold,0,2,0,.045,1.45,.045)
 oval(g,amber,0,2.44,0,.14,.19,.14)
}
tower(0,-13,-62,4.5,6,0xff9840)
for(const side of [-1,1]){
 tower(side*8,-15,-52,2,10,0xef6080)
 tower(side*13,-10,-57,1.6,16,0xffbc52)
 for(let i=0;i<13;i++){
  const x=side*(8+i%4*5+2*sin(i*7)), z=-17-i*3.6
  tower(x,-18+sin(i*16+side)*5,z,1.1+(i%3)*.58,15,i%2?teal:0x995381)
 }
}
// A scalloped arch large enough for the lens to pass through.
const gateway=group(city,1.6,-18,-24)
for(const i of [-1,1]){
 box(gateway,stone,i*5,-4,0,1.8,13,2)
 for(const r of [-5,1,1.6,2]) box(gateway,gold,i*5,r,0,2.35,.25,2.45)
 for(const x of [-.49,.49])box(gateway,light,i*5+x,-1.85,1.02,.065,5.6,.04)
 tower(1.6+i*5,-11,-24,1.18,5,0xfa6b65)
}
for(let i=0;i<19;i++){
 const a=i*PI/18
 const b=group(gateway,5*cos(a),1.85+5*sin(a),0)
 b.rotation.z=a
 box(b,stone,0,0,0,1.9,1,2)
 box(b,gold,-.77,0,1,.34,.92,.2)
 oval(b,light,-.81,0,1.13,.09,.09,.08)
}
const reefColors=[0xfa4677,0xff8b3d,0x1bd4bd,0x8d56bf]
function coral(x,y,z,s,i){
 const g=group(city,x,y,z)
 g.scale.setScalar(s)
 for(let k=-2;k<=2;k++){
  const a=k*.47, h=1.1+.39*sin(k*15+i)
  oval(g,reefColors[i%4],sin(a)*h,cos(a)*h,cos(k*8)*.35,.2,h+.1,.22).rotation.z=-a
  oval(g,i%2?light:amber,2*sin(a)*h,2*cos(a)*h,cos(k*8)*.35,.15,.15,.15)
 }
}
for(const side of [-1,1]){
 for(let i=0;i<20;i++){
  const z=2-i*2.9, x=side*(8+sin(i*2.5)*1.5)-(i<4?2:0)
  const y=i<4?-9-i*3:-24+2*sin(i*17+side)
  mesh(city,rock,i%2?stone:0x195576,x,y-4,z,4,6,4).rotation.y=i
  coral(x-side*1.15,y+1.15,z,1.07+.32*cos(i*5),i+(side+1))
 }
 for(let i=0;i<5;i++){
  const x=side*(6.5+.45*sin(i))-2,y=-5-i*2.7,z=-1-i*1.5
  mesh(city,rock,stone,x,y,z,2.7,3.4,2.9)
  coral(x-side*1.76,y+.88,z,.75,i)
 }
}
box(city,0x123762,0,-30,-32,95,2,90)
// Batch repeated geometry so a wide view stays inexpensive.
const batches=new Map()
city.updateMatrixWorld(true)
city.traverse(o=>{
 if(!o.isMesh)return
 const key=o.geometry.uuid+o.material.uuid
 if(!batches.has(key))batches.set(key,[])
 batches.get(key).push(o)
})
city.clear()
for(const items of batches.values()){
 const m=new T.InstancedMesh(items[0].geometry,items[0].material,items.length)
 items.forEach((o,i)=>m.setMatrixAt(i,o.matrixWorld))
 city.add(m)
}
const jellies=[]
for(const [x,y,z,s] of [[-5,-9,-4,.68],[1,-14,-7,.64],[-6,-15,-13,1.25],[5,-14,-17,.95],[-3,-19,-19,.46],[6,-16,-30,1.35],[-4,-17,-33,.8],[4,-15,-41,.9],[-6,-16,-43,1.2]]){
 const j=group(reef,x,y,z)
 const dome=new T.MeshBasicMaterial({color:0xff68bc,transparent:true,opacity:.68,depthWrite:false})
 mesh(j,new T.SphereGeometry(1,18,10,0,tau,0,PI/2),dome,0,0,0,1,.9,1)
 ring(j,0,0,0,.98,.043,'#ffbfdc').rotation.x=PI/2
 oval(j,'#ffdfad',0,.16,0,.5,.39,.5)
 for(let i=0;i<6;i++){
  const line=Array.from({length:9},(_,k)=>new T.Vector3(.63*cos(i)+.13*sin(k+i),-k*(.2+.07*sin(i)),.63*sin(i)))
  mesh(j,new T.TubeGeometry(new T.CatmullRomCurve3(line),12,.027,4),i%2?'#ffa3f4':'#ff6491',0,0,0)
 }
 jellies.push({j,x,y,s})
}
const fish=[]
for(let i=0;i<47;i++){
 const g=group(shoal), c=i%4?0xff882e:0x42ded1
 oval(g,c,0,0,0,.4,.175,.12)
 mesh(g,new T.ConeGeometry(.22,.31,4),c,-.43,0,0).rotation.z=-PI/2
 oval(g,ink,.22,.05,.09,.042,.042,.036)
 fish.push(g)
}
const bubbles=[]
const glass=new T.MeshBasicMaterial({color:0x82faff,transparent:true,opacity:.33,depthWrite:false})
for(let i=0;i<54;i++){
 const bubble=group(world)
 oval(bubble,glass,0,0,0)
 oval(bubble,'#e3fffb',-.35,.46,.77,.19,.12,.14)
 bubbles.push(bubble)
}
const splash=group(world,-1,-1.45,1)
for(let i=0;i<4;i++) ring(splash,0,0,0,1,.016,light).rotation.x=PI/2
const shaftMat=new T.ShaderMaterial({uniforms,transparent:true,depthTest:false,depthWrite:false,blending:T.AdditiveBlending,vertexShader:skyMat.vertexShader,fragmentShader:`
varying vec2 v;uniform float t,ar,dive,realm;
void main(){
 float x=(v.x-.52)*ar/(1.55-v.y)+.035*sin(t*.46);
 float rays=pow(.5+.5*sin(x*22.+1.6*sin(x*11.+t*.35)),5.)+.32*pow(.5+.5*cos(x*81.+t),6.);
 float light=(.17*rays+.065)*pow(v.y,1.75);
 float mist=pow(sin(dive*3.14159),5.);
 gl_FragColor=vec4(.45,.94,1.,light*dive*(1.-.94*smoothstep(.18,.9,realm))+.59*mist);
}`})
const shafts=mesh(world,new T.PlaneGeometry(2,2),shaftMat,0,0,0)
shafts.renderOrder=50
shafts.frustumCulled=false

const count=330,points=new Float32Array(count*3)
const particles=new T.BufferGeometry()
particles.setAttribute('position',new T.BufferAttribute(points,3))
const dust=new T.Points(particles,new T.PointsMaterial({color:0xb9ffff,transparent:true,opacity:.62,size:.025}))
dust.frustumCulled=false
world.add(dust)
function resize(){
 aspect=innerWidth/innerHeight;mobile=aspect<=1;width=4*aspect
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6))
 renderer.setSize(innerWidth,innerHeight,false)
 target.setSize(renderer.domElement.width,renderer.domElement.height)
 camera.aspect=aspect;camera.updateProjectionMatrix();uniforms.ar.value=aspect
 skyCamera.aspect=aspect;skyCamera.updateProjectionMatrix()
 // One control point per tenth of the scroll, from takeoff to the project.
 const path=points=>new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)),false,'catmullrom',.47)
 const start=[width*(mobile?.22:.39),(mobile?-1.82:-1.45)+.54*(mobile?.76:1),2.25]
 route=path([start,[0,1.3,2],[-1,-1,1],[-2,-6,-1],[-3,-14,-6],[-1,-18,-14],[2,-19,-21],[1,-18,-30],[0,-18.5,-38],[0,-19.6,-41]])
 offset=path([[0,0,7.75],[.6,.24,4.8],[1.65,1.43,3.9],[2,4.4,3],[.2,5.7,5.2],[-1.8,1.84,10.5],[-1,1,7],[1,1,5.8],[.8,1,6],[0,1.21,7.75]])
 const k=mobile?.42:Math.min(width/6.2,1.25)
 roof.position.set(width*(mobile?.23:.655),-1.86,-4)
 roof.scale.setScalar(k)
 moon.position.set(width*(mobile?.76:.11),mobile?4.4:4.6,-6)
 for(let [i,f] of flowers.children.entries()){
   f.position.set((i%2?-1:1)*(width*.7-(i>>1)*.5),-1.84-(i>>1)*.31+.12*sin(i*24),3)
   f.scale.setScalar(mobile?.5:.86)
 }
}
resize();addEventListener('resize',resize)
const ease=(a,b,v)=>T.MathUtils.smoothstep(v,a,b),lerp=T.MathUtils.lerp
const slider=$('input'),play=$('#play'),hint=$('#hint'),intro=$('#intro')
// Stops are measured in seconds. Each object has its own resting place and
// a short stretch of open water before the next stop.
const stops=[
 {at:18,name:'Claims Auditor',xyz:[0,-19.6,-41],color:0x065c80},
 {at:26,name:'Document Q&A',xyz:[-6,-23,-62],color:0x632d56},
 {at:34,name:'Therapy notes',xyz:[4,-18,-83],color:0x592075},
 {at:42,name:'Research assistant',xyz:[-4,-22,-104],color:0x1a0c42},
 {at:50,name:'Civic RTI',xyz:[3,-17,-125],color:0xf9c78c},
 {at:58,name:'Qapp.ai',xyz:[0,-15,-146],color:0x6f295f},
 {at:67,name:'Jan Elaaj',xyz:[0,-3,-146],color:0x185467},
 {at:76,name:'Uncia',xyz:[0,9,-146],color:0xa34a3b},
 {at:86,name:'Skills',xyz:[0,15,-170],color:0x176563},
 {at:109,name:'Contact',xyz:[0,27,-240],color:0x743556}
]
const duration=stops.at(-1).at
const travel=[5,5,5,5,5,5.4,5.4,6.3,17]
const setPieces=stops.map(s=>group(world,...s.xyz))
const tint=uniforms.tint={value:new T.Color()}
function timeline(seconds){
 let i=0
 while(i+1<stops.length&&seconds>=stops[i+1].at)i++
 const a=stops[i],b=stops[i+1]||a
 const linear=a===b?0:T.MathUtils.clamp(1-(b.at-seconds)/travel[i],0,1)
 const move=i===8?linear*.66+.34*ease(0,1,linear):ease(0,1,linear)
 const flight=sin(move*PI)
 const along=i+move
 const point=new T.Vector3(...a.xyz).lerp(new T.Vector3(...b.xyz),move)
 const side=i%2?-1:1
 point.x+=side*flight*(i===5||i===6?3.6:1.8)
 point.y+=flight*(i===8?3:1.45)
 if(i<5)point.copy(routePoint(i,move))
 if(i===5)point.set(3*sin(move*tau)*flight,-15+12*move,-146+2.3*(1-cos(move*tau)))
 if(i===6)point.set(-2.2*sin(tau*move)*flight,-3+12*move,-146+1.45*flight)
 if(i===7)point.set(1.8*flight*sin(tau*move),9+6*move+1.35*flight,-146-24*move)
 if(i===8)point.copy(royalRoute.getPoint(move)).add(plaza)
 tint.value.set(a.color).lerp(new T.Color(b.color),move)
 return {i,move,flight,along,point,side}
}
const glowPink='#ff98c1',ivory='#fff0c4'
const panels=[...document.querySelectorAll('.stop')],jump=$('#chapters')
const menu=[[0,'Palace'],[5,'The dive'],[11,'Sunken city'],...stops.map(s=>[s.at,s.name])]
for(const [at,name] of menu)jump.add(new Option(name,at))
function go(at){
 pause()
 progress=at/duration
 seek(progress)
}
jump.onpointerdown=pause
jump.onchange=()=>{go(Number(jump.value));jump.blur()}
let destination=null
$('#next').onclick=()=>{
 const next=menu.find(([at])=>at>progress*duration+.25)
 if(!next){go(0);return}
 destination=next[0]
 const k=stops.findIndex(s=>s.at===destination)
 progress=Math.max(progress,(destination-(travel[k-1]||5))/duration)
 playing=true
}
const toggles=[false,false,false,false,false]
const values=toggles.map(()=>0)
panels.slice(1,5).forEach((panel,k)=>{
 const btn=panel.querySelector('button'),off=btn.textContent,description=panel.querySelector('p'),copy=description.textContent
 btn.onclick=()=>{
  pause()
  const on=toggles[k+1]=!toggles[k+1]
  btn.textContent=on?btn.dataset.back:off
  description.textContent=on?description.dataset.result:copy
 }
})
let skill=0
const skillText=['Python · LangGraph · LangChain · Gemini · MCP','SQL · ChromaDB · Pinecone · Docling · RapidOCR','PyTorch · FastAPI · Docker · Git · Streamlit']
const skillButtons=[...$('#skills nav').children]
function showSkill(n){
 skill=n
 skillButtons.forEach((btn,j)=>btn.setAttribute('aria-pressed',j===n))
 $('#tools').textContent=skillText[n]
}
skillButtons.forEach((btn,n)=>btn.onclick=()=>{pause(); showSkill(n)})
showSkill(0)

// A sunken library. A lens picks out a single line in a floating folio.
const folio=group(setPieces[1],0,1.9,-3)
const lensGlass=group(folio,0,0,.95)
ring(lensGlass,0,0,0,.59,.075,gold)
mesh(lensGlass,drum,0x982448,.68,-.68,0,.09,1,.09).rotation.z=.79
oval(lensGlass,glass,0,0,0,.54,.54,.08)
for(const s of [-1,1]){
 const page=group(folio)
 page.rotation.y=-s*.33
 box(page,0x9a224c,s,0,-.1,2.07,2.67,.22)
 box(page,cream,s,0,.08,1.93,2.5,.16)
 for(let j=0;j<8;j++)box(page,j===3&&s===1?0xff572f:0x754252,s,.9-j*.26,.181,j%3?1.54:1.18,j===3?.11:.051,.03)
 for(let i=0;i<3;i++){
  const shelf=group(setPieces[1],s*5.6,3.5*i-2,-6)
  shelf.rotation.y=-s*.55
  box(shelf,0x422363,0,0,0,6,.23,1.5)
  for(let j=0;j<10;j++){
   const h=1.28+.88*Math.abs(sin(j*31+i))
   box(shelf,[0x267b96,0x964074,0x2a3856,0xbc6837][(i+j)%4],j*.57-2.6,h/2+.1,0,.54,h,1)
   box(shelf,amber,j*.57-2.6,.61,.52,.46,.072,.03)
  }
 }
}
mesh(folio,drum,gold,0,0,.08,.1,2.66,.1)

// Sound ripples contract into four sections of a SOAP note.
const audioGroup=group(setPieces[2],0,1.9,-3),bars=[],notes=[]
for(let j=-12;j<=12;j++){
 const b=group(audioGroup,j*.166,0,0)
 const c=j%3?light:ivory
 mesh(b,drum,c,0,0,0,.053,1,.053)
 for(const y of [-.5,.5])oval(b,c,0,y,0,.053,.054,.053)
 bars.push(b)
}
for(let i=0;i<4;i++){
 const g=group(audioGroup)
 box(g,cream,0,0,0,.93,1.57,.13)
 box(g,teal,0,.44,.08,.62,.23,.05)
 for(let j=0;j<4;j++)box(g,0x285476,0,.11-j*.18,.08,.6,.053,.05)
 notes.push(g)
}
const echoes=[1,2,3,4,5].map(j=>ring(audioGroup,0,0,-j*.7,1,.026,j%2?light:gold))

// Orbiting tools around a central question.
const orrery=group(setPieces[3],0,1.92,-3.5),orbits=[]
oval(orrery,0xff9e36,0,0,0,.6,.6,.6)
for(let j=0;j<4;j++){
 const orbit=group(orrery)
 orbit.rotation.order='ZXY'
 orbit.rotation.z=j*PI/4
 orbit.rotation.x=1.13
 ring(orbit,0,0,0,2.14,.027,j%2?glowPink:amber)
 const arm=group(orbit)
 oval(arm,[0xff5280,0x1edbb8,0x8ea6ff,0xffbe51][j],2.14,0,0,.29,.29,.29)
 orbits.push(arm)
}
const starField=group(setPieces[3],0,0,-8)
for(let i=0;i<62;i++){
 const x=sin(17.3*i)*10,y=cos(6.77*i)*7
 box(starField,i%3?amber:light,x,y,0,.04,.24,.04)
 box(starField,ivory,x,y,0,.19,.04,.04)
}

// A rolled petition unfurls above the seal.
const petition=group(setPieces[4],0,1.9,-3),scrollPaper=group(petition)
box(scrollPaper,cream,0,0,0,2.5,2.9,.13)
for(let i=0;i<8;i++)box(scrollPaper,i?0x704263:0x912d43,-.15,.97-.24*i,.084,i%3?1.88:1.29,i?.06:.13,.04)
const rollers=[-1,1].map(s=>{
 const roller=group(petition)
 mesh(roller,drum,gold,0,0,0,.16,3.2,.16).rotation.z=PI/2
 for(const x of [-1.6,1.6])oval(roller,red,x,0,0,.19,.22,.22)
 return roller
})
const seal=group(petition,.81,-.68,.14)
oval(seal,red,0,0,0,.49,.49,.13)
ring(seal,0,0,.13,.34,.027,amber)
for(let i=0;i<6;i++){
 const a=i*PI/3
 oval(seal,amber,.146*cos(a),.146*sin(a),.15,.069,.12,.03).rotation.z=a-PI/2
}

// A lantern lights up on each storey as Rana climbs the tower.
const lanterns=[]
for(let i=5;i<=7;i++){
 const floor=setPieces[i],lantern=group(floor,0,1.9,-3)
 lanterns.push(lantern)
 for(const side of [-1,1]){
  mesh(floor,drum,0x762855,side*3.1,1,-5,.35,9.1,.35)
  for(let j=0;j<4;j++)mesh(floor,drum,gold,side*3.1,j*.26-1.7,-5,.49,.11,.49)
 }
 box(floor,0x882e4c,0,5,-5,8,.46,2.6)
 box(floor,gold,0,4.76,-5,8,.12,2.6)
 for(let j=0;j<11;j++){
  const a=j*PI/10
  box(floor,0xcc6731,3.13*cos(a),2.07+2.72*sin(a),-5,1.1,.48,1.4).rotation.z=a-PI/2
 }
 const hue=[glowPink,light,amber][i-5]
 mesh(lantern,drum,hue,0,0,0,.96,1.63,.96)
 for(let k=0;k<8;k++)box(lantern,gold,.96*sin(k*PI/4),0,.96*cos(k*PI/4),.1,1.76,.1)
 for(const s of [-1,1]){
  mesh(lantern,drum,0xb05924,0,s*.88,0,1.14,.17,1.14)
  mesh(lantern,new T.ConeGeometry(1.1,.88,8),gold,0,s*1.36,0).rotation.x=s<0?PI:0
 }
 mesh(lantern,drum,gold,0,2.22,0,.036,1.32,.036)
 for(let k=0;k<=i-5;k++)ring(lantern,0,.26*(k-(i-5)/2),0,1,.033,gold).rotation.x=PI/2
}

// The last room opens like a lotus, one layer per skill family.
const lotus=group(setPieces[8],0,1.87,-3.4),petals=[]
for(let i=0;i<3;i++){
 const layer=group(lotus)
 petals.push(layer)
 const n=12-i*3
 for(let j=0;j<n;j++){
  const petal=group(layer)
  petal.rotation.z=tau*j/n
  oval(petal,[0x17bda7,0xfa5475,0xffae32][i],0,1.36-i*.35,.37*i,.48,1.03-i*.22,.23)
  oval(petal,ivory,0,2.15-i*.53,.37*i+.12,.07,.07,.07)
 }
}
oval(lotus,amber,0,0,1,.43,.43,.39)
// Project flights. Coordinates are offsets from Rana, in his moving frame.
// Each row is [camera x, y, z, bank, vertical FOV]. The stop framing is shared.
const rest=[0,1.21,7.75,0,43.6]
const moves=[
 // Slip through the rotating seal, then roll around the spine of the archive.
 [rest,[.35,1,4.8,-.14,50],[.2,.32,3.7,.18,70],[-.7,.18,4.8,2.82,81],
  [-1.4,.5,6.2,5.58,68],[-1.5,1,8,6.38,52],rest],
 // Crane straight up over the score before dropping to keyboard height.
 [rest,[-2,3,5.4,.33,56],[-2,8,2,.8,67],[.5,9,1.6,.16,73],
  [3,3,4,-.53,74],[1.3,-.76,5.4,-.15,58],rest],
 // The pulse becomes a launch tube. Circle the pilot as gravity disappears.
 [rest,[1.1,.4,4.6,-.28,62],[.6,0,3.25,-.05,86],[0,1,5,.48,78],
  [0,1.8,6,.25,65],[0,1,7,-.15,50],rest],
 // Fall out of orbit, bank between flying kites and climb into daylight.
 [rest,[2,.35,4.4,.32,63],[3.5,-2,3.7,.87,68],[1.8,3,5,.21,80],
  [-2,6.4,3.8,-.81,72],[-2,1.4,5.5,-.33,54],rest],
 // Pull way back, then race the lanterns up to the first balcony.
 [rest,[-1,2.4,6,-.2,55],[-3,3.5,10,-.5,64],[-5,1.5,8,-.29,67],
  [-2,-2,4,.26,76],[1,-1.4,4.7,.34,58],rest],
 // Ascend the staircase, look up the turbine, then dive into a rose window.
 [rest,[0,2.2,5.8,-.26,56],[0,3.1,4,-.47,69],[0,1,3.6,-.34,73],[0,-1,5,.27,62],rest],
 [rest,[0,-3.4,4,.31,66],[1,-5.2,2.4,1.12,79],[-1,-3,4,.35,62],[-2,2,7,-.19,54],rest],
 [rest,[2,1,5,.46,58],[.4,.2,4,.74,74],[-.8,-.4,5,-.2,82],[.3,2.6,9,-.63,68],[0,1,6,-.07,57],rest]
]
const shots=moves.map((keys,i)=>{
 if(!i)keys[keys.length-1]=[0,1.21,7.75,tau,43.6]
 const curve=pts=>new T.CatmullRomCurve3(pts,false,'catmullrom',.41)
 return {
  eye:curve(keys.map(([x,y,z])=>new T.Vector3(x,y,z))),
  optics:curve(keys.map(([,,,r,f])=>new T.Vector3(r,f,0)))
 }
})
function flyCamera(q,aim){
 const shot=shots[q.i]
 if(!shot||!q.flight)return
 const u=q.move,w=ease(0,.17,u)*(1-ease(.84,1,u))
 const eye=shot.eye.getPoint(u),opt=shot.optics.getPoint(u)
 if(q.i===5){
  const a=tau*ease(.02,.98,u),r=eye.z
  eye.x=-sin(a)*r;eye.z=cos(a)*r
 }
 if(q.i===2){
  const a=tau*ease(.23,.955,u),r=eye.z
  eye.x+=sin(a)*r;eye.z=cos(a)*r
 }
 if(mobile)eye.multiplyScalar(1.13)
 const cameraGoal=aim.clone().add(eye)
 camera.position.lerp(cameraGoal,w)
 camera.lookAt(aim)
 // Maintain the accumulated turn when blending out at the library.
 camera.rotateZ(opt.x)
 camera.fov=opt.y+(mobile?9*q.flight:0)
}
function routePoint(i,u){
 const start=stops[i].xyz,finish=stops[i+1].xyz
 const v=new T.Vector3(...start).lerp(new T.Vector3(...finish),u)
 const arc=sin(PI*u)
 const [dx,dy]=[
  [1.05*sin(tau*u),1.95],[2.5*sin(tau*u),1.85*cos(PI*u)],
  [-1.7,3.2],[2.8*sin(tau*u),6.9*cos(PI*u)],[3.4,-4.85]
 ][i]
 v.x+=dx*arc;v.y+=dy*arc
 return v
}
function alongPath(parent,i,u){
 const g=group(parent)
 g.position.copy(routePoint(i,u))
 return g
}
const passages=shots.slice(0,5).map(()=>group(world))
const realm=uniforms.realm={value:0}
const flights=uniforms.speed={value:0}
const archGold='#ffbc55',rose='#ff5e9a',ice='#50f8ff',milk='#fff0c9'

// Entry. The policies are kept in a vault of interlocking wheels.
const wheels=[]
for(const s of [-1,1]){
 for(let n=0;n<3;n++){
  const g=group(setPieces[0],s*(n===1?6.4:4.8),n*4-2.6,-7-n*.41)
  const r=n===1?2.72:1.9
  wheels.push(g)
  ring(g,0,0,0,r,.25,0xcc6c23)
  ring(g,0,0,.24,r,.036,amber)
  for(let j=0;j<20;j++){
   const a=j*tau/20
   box(g,gold,r*1.1*cos(a),r*1.1*sin(a),0,.71,.28,.4).rotation.z=a
   if(j%4===0)box(g,0xd3772a,r*.5*cos(a),r*.5*sin(a),0,r,.19,.22).rotation.z=a
  }
  mesh(g,drum,gold,0,0,0,.4,.66,.4).rotation.x=PI/2
 }
}

// A helix of loose pages and brass-bound books.
const pages=[]
const bindings=[0x7a2452,0x145655,0xd65122,0x34488b]
function book(g,i){
 box(g,cream,0,0,0,.83,1.25,.23)
 for(const s of [-1,1])box(g,bindings[i%4],0,0,s*.137,.94,1.33,.048)
 box(g,gold,-.4,0,0,.12,1.32,.31)
 box(g,amber,0,.15,.17,.34,.34,.024).rotation.z=PI/4
}
for(let n=0;n<88;n++){
 const u=.11+.89*n/88
 const axis=alongPath(passages[0],0,u),page=group(axis)
 const r=4.65+1.6*sin(n*2.3)**2
 page.position.x=r
 if(n%3===0)book(page,n)
 else {
  box(page,n%2?cream:milk,0,0,0,.88,1.24,.04)
  for(let j=0;j<3;j++)box(page,0x974030,0,.34-.16*j,.03,.56,.048,.01)
 }
 pages.push({page,axis,n})
}
const library=setPieces[1]
const windowRose=group(library,0,2,-9)
for(let n=0;n<16;n++){
 const a=n*PI/8
 oval(windowRose,n%2?0xc9512d:0xd78b47,3*cos(a),3*sin(a),0,1.43,.57,.16).rotation.z=a
 box(windowRose,amber,3*cos(a),3*sin(a),.18,2.56,.048,.09).rotation.z=a
}
for(const r of [1.7,4.32,4.64])ring(windowRose,0,0,0,r,.085,gold)
for(let i=0;i<13;i++){
 const a=tau*i/13
 const g=group(library,5.7*cos(a),1.5+5.7*sin(a),-1+sin(i*12)*2)
 book(g,i);g.rotation.set(.2,a*.7,a);g.name='satelliteBook'
}

// The library breaks into a playable-looking score and a valley of sound.
const keys=[],meters=[]
for(let i=0;i<36;i++){
 const u=i/36,anchor=alongPath(passages[1],1,u)
 const tile=group(anchor,0,-1.94,0)
 tile.rotation.y=-.45
 const black=[1,2,4,5,6].includes(i%7)
 box(tile,milk,0,0,0,4.6,.21,.56)
 if(black)box(tile,0x22234e,1.25,.18,.31,2.12,.25,.24)
 keys.push(tile)
 for(const side of [-1,1]){
  const c=group(anchor,side*(3.68+.5*sin(i)),-2.5,0)
  const h=.7+3.9*sin(i*1.56+side)**2
  box(c,i%2?0x672390:0x2c2677,0,h/2,0,.63,h,.53)
  box(c,side===1?ice:rose,0,h,0,.67,.12,.57)
  box(c,i%2?rose:ice,-side*.32,h/2,0,.02,h,.055)
  meters.push(c)
 }
}
const coast=setPieces[2]
box(coast,0x191346,0,-2,-6,65,.17,21)
for(let n=-16;n<=16;n++){
 box(coast,'#a75afc',n*1.3,-1.9,-6,.026,.02,20)
 if(n<8)box(coast,'#ff619c',0,-1.892,-6+n*1.12,48,.02,.027)
}
for(let k=0;k<26;k++){
 const x=(k%2?1:-1)*(4.6+(k%13)*.83),h=2.2+4.1*sin(14*k)**2
 const m=mesh(coast,new T.ConeGeometry(2.22,h,5),k%3?0x612185:0x381755,x,h*.5-1.88,-9+sin(k)*3)
 m.rotation.y=k
}
const disc=group(coast,-5.2,2.55,-10)
for(let n=0;n<19;n++){
 const y=(n-9)/9.5
 box(disc,n>11?'#ffdb66':n>6?'#ff8957':'#ff5381',0,y*3.28,0,6.56*Math.sqrt(1-y*y),.16+n*.011,.08)
}

// A tunnel of sound rings launches Rana into an orbital slingshot.
const radiators=[],comets=[]
for(let n=0;n<12;n++){
 const axis=alongPath(passages[2],2,.04+n*.04)
 ring(axis,0,0,0,2.9+.38*cos(n),.046,n%2?ice:rose)
 for(let j=0;j<12;j++){
  const a=tau*j/12
  box(axis,j%2?milk:ice,3.4*cos(a),3.4*sin(a),0,.61,.08,.08).rotation.z=a
 }
 radiators.push(axis)
}
for(let n=0;n<145;n++){
 const a=n*2.4,r=6+9*(sin(n*18)**2)
 const m=box(passages[2],n%2?ice:milk,0,0,0,.035,.035,1.6)
 m.position.copy(routePoint(2,.67))
 m.position.x+=r*cos(a);m.position.y+=r*sin(a);m.position.z+=14*sin(n*42)
 comets.push(m)
}
function planet(parent,x,y,z,r,c,bands){
 const g=group(parent,x,y,z)
 oval(g,c,0,0,0,r,r,r)
 g.rotation.z=.39
 if(bands)for(let i=0;i<4;i++)ring(g,0,0,0,r*(1.22+i*.14),r*.052,i%2?amber:0xff6e8d).rotation.x=1.33
 return g
}
const cosmos=setPieces[3]
planet(cosmos,-6,4.55,-6.54,2.39,0x8855f5,true)
planet(cosmos,6.3,-2.6,-4.6,1.88,0x24cccb,false)
planet(cosmos,3.9,6,-8,1.36,0xf27152,true)
for(let i=0;i<38;i++){
 const a=i*2.4,r=5.3+1.4*cos(i*14),s=.14+.26*sin(i)**2
 mesh(cosmos,rock,i%3?0x784987:0x4280ac,r*cos(a),r*sin(a),-4+sin(i)*3,s,s*.89,s).rotation.y=i
}

// A falling star crosses a cloud layer. Gliding kites lead to floating courts.
const clouds=[],kites=[]
function cloud(parent,x,y,z,k){
 const g=group(parent,x,y,z)
 for(let i=-2;i<=2;i++)oval(g,i%2?0xfff3eb:0xffdec7,i*.94,.36*cos(i*2),.32*sin(i),1.34,1.03-.21*Math.abs(i),1)
 g.scale.setScalar(k)
 clouds.push({g,x})
}
function kite(parent,x,y,z,k,i){
 const g=group(parent,x,y,z)
 g.scale.setScalar(k)
 const wing=group(g)
 wing.rotation.z=PI/4
 box(wing,i%2?0xff3966:0xff993a,0,0,0,1.34,1.34,.07)
 for(const a of [-1,1])box(wing,milk,0,0,.05,1.83,.046,.04).rotation.z=a*PI/4
 for(let j=0;j<6;j++)box(g,j%2?0xeb2b55:gold,.2*sin(j*.95),-1.02-j*.215,0,.135,.135,.09).rotation.z=.66
 kites.push({g,y})
}
for(let n=0;n<18;n++){
 const u=.16+n*.045,anchor=alongPath(passages[3],3,u),s=n%2?-1:1
 cloud(anchor,s*(9.6+sin(n*12)),-1.8+sin(n*7),0,.83+.38*sin(n)**2)
 if(n%3===0)kite(anchor,s*4.6,1.7*cos(n),0,.66,n)
}
const court=setPieces[4]
for(let i=0;i<14;i++)cloud(court,13*cos(i*4),-3+sin(i*.8)*3,-7-4*sin(i),1.3)
for(let n=0;n<6;n++){
 const x=(n%2?1:-1)*(4.85+2.42*(n%3)),y=sin(n*9.2)*3.1-1
 const g=group(court,x,y,-5-n*1.31)
 mesh(g,new T.ConeGeometry(2.43,3.78,8),0xb84942,0,-1.89,0).rotation.z=PI
 mesh(g,drum,0x36805b,0,0,0,2.52,.29,2.52)
 for(const s of [-1,1])box(g,red,s,1.27,0,.27,2.5,.4)
 box(g,gold,0,2.46,0,3.36,.22,3)
 mesh(g,cap,n%2?cream:0xff7740,0,2.55,0,1.3,1.26,1.3)
 kite(court,x*.8,4.38+sin(n*18)*1.5,-2-n,.72,n)
}

// Descend through a festival of lights, then ride the lantern tower upward.
const parade=[]
for(let n=0;n<76;n++){
 const u=n/76,axis=alongPath(passages[4],4,u),a=n*2.4,r=4.7+2.5*sin(n)**2
 const g=group(axis,r*cos(a),r*sin(a),0)
 const c=n%4===0?glowPink:n%3?amber:ivory
 mesh(g,drum,c,0,0,0,.32,.67,.32)
 for(const s of [-1,1])mesh(g,drum,red,0,s*.36,0,.34,.08,.34)
 box(g,gold,0,-.58,0,.042,.45,.043)
 parade.push({g,y:g.position.y})
}
for(let n=0;n<5;n++){
 const a=alongPath(passages[4],4,.36+n*.124)
 for(const s of [-1,1])box(a,red,s*6.7,0,0,.56,11,.69)
 for(const y of [4.52,5.47])box(a,gold,0,y,0,14.9,.32,.6)
}

function choreograph(q,t){
 const {i,along,move,flight}=q
 realm.value=along
 flights.value=flight
 setPieces[0].visible=p>.76&&along<.54
 setPieces[0].position.y=stops[0].xyz[1]-14*ease(0,.36,along)
 for(const g of library.children)if(g.name==='satelliteBook')g.scale.setScalar(1-ease(1.01,1.125,along))
 wheels.forEach((g,k)=>g.rotation.z=t*(k%2?-.22:.22)+4*along)
 passages.forEach((g,k)=>{
  g.visible=k===i&&move>.01&&move<.97
  if(!g.visible)return
  const entrance=1-ease(.01,.18,move),exit=ease(.71,.97,move)
  if(k===1)g.position.y=-9*(entrance+exit)
  if(k===3)g.position.y=-10*(entrance+exit)
  if(k===4){
   for(const [n,arch] of g.children.entries()){
    if(n<76)arch.children[0].scale.setScalar(.001+(1-entrance)*(1-exit))
    else arch.scale.setScalar(.001+1+5*(entrance+exit))
   }
  }
 })
 if(i===0){
  pages.forEach(({axis,page,n})=>{
   axis.rotation.z=n*2.41+move*4+t*.12
   page.rotation.set(.43*sin(n+t),.67*cos(t+n),n+.3*t)
   const progress=move-(.11+.89*n/88)
   page.position.x=(4.45+1.6*sin(n*2.3)**2)*(1+.65*ease(.18,.31,progress))
   page.scale.setScalar(.001+ease(.01,.12,move)*(1-ease(.68,.92,move))*(1-ease(.06,.17,progress)))
  })
 }
 if(i===1){
  keys.forEach((k,n)=>k.rotation.x=.12*sin(t*4+n))
  meters.forEach((m,n)=>m.scale.y=.77+.29*sin(4*t+n*.7))
 }
 if(i===2){
  radiators.forEach((g,n)=>{g.rotation.z=n*.3+4*move;g.scale.setScalar(1+3*ease(.31,.46,move)+3*(1-ease(.01,.16,move)))})
  comets.forEach(m=>m.scale.z=.18+3.3*flight)
 }
 if(i>=3&&i<=4){
  clouds.forEach(({g,x},n)=>g.position.x=x+.27*sin(t*.48+n))
  kites.forEach(({g,y},n)=>{g.position.y=y+.33*cos(t+n);g.rotation.z=.38*sin(t+n)})
  parade.forEach(({g,y},n)=>g.position.y=y+.59*sin(t+n))
 }
 // Move scenery away from the camera as each set gives way to the next.
 for(let k=1;k<=4;k++){
  const g=setPieces[k],exit=ease(.01,.33,along-k)
  g.position.y=stops[k].xyz[1]+(k===2?-1:1)*exit*19
  g.visible=along>k-.88&&along<k+.43
 }
}

// The lantern climb. The three rooms share a tower but each machine tells
// a different part of the story: connected tools, a heartbeat, and Pulse.
const towers=group(world),stair=group(towers,0,-15,-146)
const stems=[],pulses=[],gears=[],bloomRings=[]
function cable(parent,points,c,r){
 const path=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)))
 mesh(parent,new T.TubeGeometry(path,Math.max(16,points.length*5),r,5),c,0,0,0)
 return path
}
for(let i=0;i<54;i++){
 const a=i*.209-PI/2
 const step=group(stair,5.6*cos(a),i*.24-1,5.6*sin(a))
 step.rotation.y=-a
 box(step,0x833766,0,0,0,2.4,.19,1.2)
 box(step,amber,-1.18,.06,0,.046,.075,1.15)
 if(i%3===0){
  mesh(step,drum,gold,.85,.82,0,.05,1.63,.05)
  oval(step,glowPink,.85,1.7,0,.23,.35,.23)
 }
}
for(let i=0;i<3;i++){
 const points=Array.from({length:9},(_,n)=>[(n-4)*1.72,2+2.8*cos(i*2+n*.88),-7-.5*i])
 pulses.push([cable(setPieces[5],points,i===1?light:glowPink,.039),oval(setPieces[5],milk,0,0,0,.19,.19,.19)])
 for(const [x,y,z] of points){
  mesh(setPieces[5],rock,i===1?0x15aaa2:0xf05586,x,y,z,.44,.44,.44)
  ring(setPieces[5],x,y,z,.51,.039,amber)
 }
}
const heart=group(setPieces[6],0,1.94,-5.8)
const contour=Array.from({length:65},(_,i)=>{
 const a=tau*i/64
 return [3.55*sin(a)**3,.23*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a)),0]
})
cable(heart,contour,glowPink,.116)
const trace=[[-14,0,0],[-7,0,0],[-6,.43,0],[-5.5,-.34,0],[-5,1.68,0],[-4.54,-1.22,0],[-4,0,0],[4,0,0],[4.54,.58,0],[5,-.38,0],[5.5,1.85,0],[6,-1,0],[6.56,0,0],[14,0,0]]
pulses.push([cable(heart,trace,light,.065),oval(heart,milk,0,0,0,.19,.19,.19)])
const pulseHall=group(setPieces[7],0,2,-6.4)
for(let i=0;i<3;i++){
 const gear=group(pulseHall,(i-1)*5.2,0,-i*.45)
 gears.push(gear)
 for(const r of [2.17,2.6])ring(gear,0,0,0,r,.086,i===1?amber:gold)
 for(let j=0;j<24;j++){
  const a=j*PI/12
  box(gear,j%3?gold:milk,2.68*cos(a),2.68*sin(a),0,.59,.25,.19).rotation.z=a
  if(j%4===0)box(gear,gold,1.5*cos(a),1.5*sin(a),0,1.38,.16,.19).rotation.z=a
 }
}
const chamber=group(towers,0,1,-146)
for(let i=0;i<10;i++){
 const h=group(chamber,0,i*1.25-4,0)
 for(let j=0;j<8;j++){
  const a=tau*j/8+.27*i
  const blade=group(h,6.4*cos(a),0,6.4*sin(a))
  blade.rotation.y=-a
  box(blade,i%2?gold:0xf07041,0,0,0,1,.18,2.5)
  box(blade,i%2?light:milk,-.55,0,0,.07,.17,2.55)
 }
 stems.push(h)
}
const garden=group(world,0,15,-170)
function rosette(parent,n,r,c){
 const g=group(parent)
 for(let j=0;j<n;j++){
  const a=j*tau/n
  oval(g,c,r*cos(a),r*sin(a),0,.32*r,2.13*r/n,.091*r).rotation.z=a
  oval(g,ivory,1.2*r*cos(a),1.2*r*sin(a),.056*r,.049,.049,.049)
 }
 ring(g,0,0,0,r*.73,.034,amber)
 return g
}
for(let j=0;j<7;j++){
 const g=rosette(garden,14+j*2,6.1,[0x149978,0xe13471,0xff7c39][j%3])
 g.position.set(1.1*sin(j),j*1.6-5,18-j*3.9)
 bloomRings.push(g)
}
const lilies=[]
for(let i=0;i<26;i++){
 const a=i*2.4,r=6.2+2.4*sin(i*13)**2
 const flower=group(garden,r*cos(a),r*sin(a),sin(i)*2)
 lilies.push(flower)
 const n=7+i%3
 for(let k=0;k<n;k++){
  const angle=k*tau/n
  oval(flower,[0x37c98c,0xff6398,0xff8249][i%3],.53*cos(angle),.53*sin(angle),0,.63,.32,.29).rotation.z=angle
 }
 oval(flower,amber,0,0,.22,.38,.38,.25)
}

// Finale coordinates are local to the reflecting pool, with Rana landing
// at its near end. The pilot and camera ride independent, reversible paths.
const plaza=new T.Vector3(0,25,-240)
const finale=group(world,...plaza.toArray()),stonework=group(finale)
const path5=pts=>new T.CatmullRomCurve3(pts.map(pt=>new T.Vector3(...pt)),false,'catmullrom',.44)
const royalRoute=path5([[0,-10,70],[0,-7,67],[-1,3,63],[0,18,60],[3,28,54],[5,25,44],[-4,15,34],[-3,5,24],[1,3,14],[0,3.6,5],[0,2,0]])
const royalEye=path5([[0,1.21,7.75],[2,1,5],[2.1,.85,4.8],[.35,1.5,6],[-5,4.5,10],[-2,9,12],[5,4,7],[2,.3,4],[-2,-.6,5],[0,2,8],[0,1,7.75]])
const crown=group(stonework,0,0,-23)
crown.scale.setScalar(.91)
const sandstone=0xb84c3b,alabaster=0xffd5a4
function finial(parent,x,y,z,r,c){
 const g=group(parent,x,y,z)
 g.scale.setScalar(r)
 mesh(g,drum,alabaster,0,.21,0,.87,.42,.87)
 mesh(g,cap,c,0,.33,0)
 mesh(g,drum,gold,0,2.02,0,.029,.75,.029)
 for(const k of [1.95,2.18])oval(g,amber,0,k,0,.09,.09,.09)
}
function minaret(parent,x,z,s){
 const g=group(parent,x,0,z);g.scale.setScalar(s)
 mesh(g,drum,sandstone,0,5.3,0,.77,10.6,.77)
 for(let n=0;n<8;n++){
  const a=tau*n/8
  box(g,alabaster,.749*sin(a),5.3,.749*cos(a),.12,10.5,.12)
  box(g,amber,.64*sin(a),11.37,.64*cos(a),.09,1.38,.09)
 }
 for(const y of [.42,3.76,7.1,10.5,12.08]){
  mesh(g,drum,alabaster,0,y,0,1.03,.24,1.03)
  mesh(g,drum,amber,0,y-.17,0,1.04,.062,1.04)
 }
 finial(g,0,12.2,0,.78,gold)
}
function facade(g,x,y,z,r,lit){
 const p=group(g,x,y,z);p.scale.setScalar(r)
 box(p,sandstone,0,1.57,0,2.08,3.14,.5)
 box(p,lit?amber:0x592142,0,1,.27,1.46,2,.08)
 oval(p,lit?amber:0x592142,0,2,.27,.73,.76,.05)
 for(const sign of [-1,1])box(p,alabaster,.84*sign,1.06,.33,.14,2.12,.17)
 for(let k=0;k<11;k++){
  const a=PI*k/10
  box(p,alabaster,.84*cos(a),2.04+.85*sin(a),.33,.29,.142,.16).rotation.z=a-PI/2
 }
 box(p,amber,0,3.12,.31,2.14,.067,.12)
}
box(crown,sandstone,0,2.5,-.9,35,5,2)
for(let k=-8;k<=8;k++){
 facade(crown,k*2.06,.2,0,1,k%3!==0)
 facade(crown,k*2.06,3.35,0,.99,k%3===0)
}
for(const y of [.2,3.4,6.58])box(crown,alabaster,0,y,0,36,.22,1.53)
facade(crown,0,.21,1.13,2.83,false)
box(crown,gold,0,9.22,1.12,6.53,.26,3)
finial(crown,0,9.27,0,3.24,alabaster)
for(const s of [-1,1]){
 for(let k=1;k<=3;k++)finial(crown,s*(k*4.12+1),6.68,0,k===2?1.66:1.07,k===2?alabaster:gold)
 minaret(crown,s*12.8,2.46,1.17)
 minaret(crown,s*6.67,2.2,.82)
 minaret(crown,s*17.5,.3,.92)
}
const sunWheel=group(finale,0,9,-32)
sunWheel.scale.setScalar(.88)
oval(sunWheel,'#ffbb58',0,0,-.7,10.4,10.4,.36)
for(let i=0;i<72;i++){
 const a=tau*i/72
 box(sunWheel,amber,11.7*cos(a),11.7*sin(a),0,i%2?2.25:4,.1,.12).rotation.z=a
}
ring(sunWheel,0,0,0,10.93,.06,milk)
ring(sunWheel,0,0,0,11.25,.045,milk)

// Four gardens, twin colonnades, a blue canal and small golden lamps.
// The horizon continues past the colonnades into layered hills and water.
box(stonework,0x173a54,0,-.34,18,310,.5,310)
for(let n=0;n<45;n++){
 const a=tau*n/45
 const x=97*sin(a),z=13-88*cos(a)
 const h=8+9*sin(38*n)**2
 mesh(stonework,rock,n%2?0x2b315f:0x382c61,x,-3,z,23,h,19)
}
for(let side of [-1,1]){
 for(let k=0;k<16;k++){
  const x=side*(29+12*sin(k*91)**2),z=-31+k*5.3
  oval(stonework,0x125c57,x,-.28,z,6,.78,6.1)
  for(let n=0;n<6;n++){
   const a=n*tau/6
   oval(stonework,0x134f4f,x+3*cos(a),1,z+3*sin(a),.95,1.5+.92*sin(k+2*n),.95)
   oval(stonework,amber,x+4*cos(a),.41,z+4*sin(a),.16,.16,.16)
  }
  if(k%2===0)minaret(stonework,x,z,.5)
 }
}
box(stonework,0x10496c,0,-.12,18,9,.22,81)
for(const side of [-1,1]){
 for(const a of [4.6,5.1,14.4,15])box(stonework,alabaster,side*a,.05,15,.23,.19,74)
 for(let n=0;n<17;n++){
  const z=-16+n*4.1
  box(stonework,0x0d7662,side*9.7,0,z,8.58,.4,3.74)
  for(const x of [6.2,13.34]){
   oval(stonework,0x084e54,side*x,1.29,z,.73,2+.23*sin(n),.73)
   oval(stonework,amber,side*(x-.68),.48,z,.13,.17,.13)
  }
  for(let i=0;i<3;i++)oval(stonework,archGold,side*4.54,.22,z+i*1.34,.08,.12,.08)
  if(n%3===0){
   minaret(stonework,side*16.4,z,.69)
   finial(stonework,side*21.8,4.15,z,1.9,gold)
   box(stonework,sandstone,side*21.8,2,z,6,4.21,6)
  }
  if(n%4===0)box(stonework,gold,side*10,.26,z,10,.08,.21)
 }
 for(let i=0;i<12;i++)facade(stonework,side*18,0,47-i*5.1,1.5,i%3===0)
}
const jets=[]
for(let side of [-1,1])for(let n=0;n<18;n++){
 const jet=group(finale,side*4.13,0,-13+n*3.26)
 const path=cable(jet,[[0,0,0],[-side*.3,1.56,0],[-side*.84,2.14,0],[-side*1.41,1.7,0],[-side*1.94,0,0]],'#9cffff',.031)
 const bead=oval(jet,milk,0,0,0,.084,.12,.084)
 jets.push({jet,path,bead,n})
}
const ripples=[]
for(let i=0;i<86;i++){
 const m=oval(finale,i%3?amber:light,3.76*sin(i*43),.008,-19+i*.79,.54,.011,.029)
 ripples.push(m)
}
// Combine the many small architectural pieces by material and geometry.
function bake(g){
 g.updateMatrixWorld(true)
 const sets=new Map()
 g.traverse(o=>{
  if(!o.isMesh)return
  const key=o.geometry.uuid+o.material.uuid
  if(!sets.has(key))sets.set(key,[])
  sets.get(key).push(o)
 })
 g.clear()
 for(const parts of sets.values()){
  const m=new T.InstancedMesh(parts[0].geometry,parts[0].material,parts.length)
  parts.forEach((o,i)=>m.setMatrixAt(i,o.matrixWorld))
  g.add(m)
 }
}
bake(stonework)
const sail=group(world)
const sailPetals=[]
for(let i=0;i<12;i++){
 const a=i*tau/12,g=group(sail)
 g.rotation.y=a
 const petal=oval(g,i%2?0xff447c:0xff8b6b,0,0,.91,.44,.15,1.03)
 sailPetals.push(petal)
 oval(g,amber,0,.05,1.88,.056,.062,.056)
}
oval(sail,0xffb63f,0,0,0,.88,.19,.88)
const gates=[]
for(let j=0;j<8;j++){
 const p=royalRoute.getPoint(.09+j*.034)
 const axis=group(finale,p.x,p.y,p.z)
 axis.rotation.x=-1.22
 const g=rosette(axis,16,5.3,[0xff427b,0x12cbba,0xfa9c35][j%3])
 gates.push(g)
}
// Five bursts with individual sparks and falling trails. Scroll triggers the
// first cascade. A quieter repeating display keeps the final stop alive.
const bursts=[]
for(const [x,y,z,r,c] of [[-14,14,-22,5,glowPink],[13,13,-19,5,ice],[-8,11,-18,3.5,amber],[8,16,-26,5,milk],[1,20,-29,5.4,glowPink],[16,10,-15,3,amber]]){
 const geo=new T.BufferGeometry(),data=new Float32Array(72*6*3)
 geo.setAttribute('position',new T.BufferAttribute(data,3))
 const mat=new T.PointsMaterial({color:c,size:.17,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 const cloud=new T.Points(geo,mat)
 cloud.position.set(x,y,z)
 cloud.frustumCulled=false;finale.add(cloud)
 bursts.push({cloud,data,r,x,y})
}
const balcony=uniforms.celebrate={value:0}
function lateWorlds(q,t){
 const {along,i,move}=q
 const u=Math.max(0,along-8)
 towers.visible=along>4.69&&along<7.55
 stair.visible=along>5&&along<6
 stair.scale.setScalar(1.08+3.5*(1-ease(.09,.32,move)+ease(.76,.99,move)))
 stair.scale.y=1
 chamber.visible=i===6
 stems.forEach((g,k)=>{
  g.rotation.y=t*.22+k*.12+move*3.3
  g.scale.setScalar(1.29+3*(1-ease(.01,.2,move)+ease(.69,1,move)))
 })
 for(const [path,bead] of pulses)bead.position.copy(path.getPoint(t*.31%1))
 heart.scale.setScalar(1+.072*Math.pow(Math.max(0,sin(t*4.9)),8))
 gears.forEach((g,k)=>g.rotation.z=(k===1?-1:1)*(.3*t+move))
 for(let k=5;k<=7;k++){
  const g=setPieces[k]
  g.visible=along>k-.99&&along<k+.58
  g.position.z=stops[k].xyz[2]-16*ease(.02,.49,along-k)
  if(k===7)g.position.y=stops[k].xyz[1]-15*ease(.02,.365,along-7)
  if(k>5)g.position.z-=8*(1-ease(k-.6,k-.12,along))
 }
 garden.visible=along>7.03&&along<8.33
 bloomRings.forEach((g,k)=>{
  g.rotation.z=(k%2?1:-1)*(.16*t+along*2.3)
  g.scale.setScalar(1.47+5*(1-ease(7.03,7.29,along)+ease(7.48,7.85,along))*(k<5?1:.08)+9*ease(8,8.10,along))
 })
 lilies.forEach((g,k)=>{g.rotation.z=.32*t+k;g.scale.setScalar(.001+1-ease(0,.074,u))})
 lotus.rotation.z=t*.094+u*5
 lotus.scale.multiplyScalar(1+ease(0,.3,u)*3)
 setPieces[8].position.z=-170-22*ease(0,.24,u)
 finale.visible=u>.008
 balcony.value=ease(.175,.342,u)
 stonework.visible=u>.274
 sunWheel.visible=u>.274
 sunWheel.rotation.z=t*.023
 gates.forEach((g,j)=>{
  g.rotation.z=(j%2?1:-1)*(u*9+t*.13)
  g.scale.setScalar(1.9+5*(1-ease(.06,.16,u)+ease(.23,.35,u)))
  g.visible=u<.38
 })
 if(!finale.visible)return
 ripples.forEach(m=>m.visible=u>.32)
 for(const {jet,path,bead,n} of jets){
  jet.visible=u>.32
  jet.scale.y=(.19+ease(.51,.85,u+n*.007)*(1.15+.34*sin(t*2.4+n*.78)))*(1-.64*ease(.845,.991,u))
  bead.position.copy(path.getPoint((t*1.34+n*.31)%1))
 }
 ripples.forEach((m,k)=>m.scale.x=.45+.33*cos(3*t+12*k))
 bursts.forEach(({cloud,data,r,x,y},j)=>{
  const first=(u-.48-.056*j)*4.35
  const age=first<1?first:(t*.255+j*.376)%1.53
  cloud.visible=age>=0&&age<1
  if(!cloud.visible)return
  cloud.position.x=x*(mobile?.49:1)
  cloud.position.y=y*(mobile?.78:.88)
  cloud.material.opacity=Math.min(1,3*(1-age))
  for(let n=0;n<72;n++){
   const a=n*2.4,s=r*(.54+.46*cos(n*73)**2)
   for(let k=0;k<6;k++){
    const v=Math.max(0,age-k*.015),d=s*(1-(1-v)**3),idx=(n*6+k)*3
    data[idx]=d*cos(a)
    data[idx+1]=d*sin(a)-2.7*v*v
    data[idx+2]=.65*d*cos(62*n)
   }
  }
  cloud.geometry.attributes.position.needsUpdate=true
 })
}

const streams=[]
for(let k=1;k<9;k++){
 const start=stops[k-1].xyz,finish=stops[k].xyz
 const g=group(world)
 streams.push(g)
 for(let i=0;i<18;i++){
  const a=i*2.4,u=(i+1)/19
  const x=lerp(start[0],finish[0],u)+cos(a)*5
  const y=lerp(start[1],finish[1],u)+sin(a)*4
  const z=lerp(start[2],finish[2],u)-(k===6||k===7?5:0)
  const m=mesh(g,rock,[light,amber,glowPink][i%3],x,y,z,.066,.17,.066)
  m.rotation.z=a
 }
}
function animateStops(q,t,dt){
 const {along}=q
 setPieces.forEach((g,k)=>{g.visible=k>0&&along>k-.96&&along<k+.9})
 streams.forEach((s,j)=>s.visible=j>=5&&j<7&&along>j+.07&&along<j+1.1)
 const objects=[null,folio,audioGroup,orrery,petition,...lanterns,lotus]
 for(let k=1;k<objects.length;k++){
  const obj=objects[k],delta=along-k
  const factor=1-ease(.025,.47,delta)
  obj.scale.setScalar((mobile?.61:1)*(.001+factor))
  obj.position.y=(mobile?1.16:2.02)+.085*sin(t*1.8)+3*(1-factor)
  obj.rotation.y=.14*sin(t)+1.3*(1-factor)
 }
 for(let k=1;k<5;k++)values[k]=lerp(values[k],toggles[k]?1:0,1-Math.exp(-dt*6))
 const [_,read,write,check,stamp]=values
 lensGlass.position.x=lerp(-1+.26*sin(t*1.7),1,read)
 lensGlass.position.y=lerp(.45+.29*cos(t),.12,read)
 lensGlass.scale.setScalar(1+.38*read)
 folio.rotation.x=-.13+.1*cos(t*.85)
 bars.forEach(bar=>bar.scale.setScalar(.001+1-write))
 bars.forEach((bar,n)=>bar.scale.y*=.18+Math.abs(1.7*sin(n*.6+t*3.5)*cos(n*.21-t)))
 notes.forEach((note,n)=>{
  note.position.set((n-1.5)*1.04,.12*sin(n+t),0)
  note.scale.setScalar(.001+write)
 })
 echoes.forEach((r,n)=>r.scale.setScalar(1.74+.46*n+.22*sin(t*3-n)))
 orbits.forEach((arm,n)=>arm.rotation.z=t*.62+n*1.65+check*PI*.7)
 starField.rotation.z=.08*t
 rollers.forEach((r,j)=>r.position.y=(j?1:-1)*(1.45-.96*stamp))
 scrollPaper.scale.y=1-.69*stamp
 seal.position.set(.81*(1-stamp),-.68*(1-stamp),.16+sin(PI*stamp))
 petition.rotation.z=.07*sin(t)
 lanterns.forEach((g,n)=>g.rotation.z=.14*sin(t+n))
 petals.forEach((g,n)=>{
  g.rotation.z=t*(n%2?-.19:.12)+n
  const f=skill===n?1.13:.86
  g.scale.setScalar(lerp(g.scale.x,f,1-Math.exp(-dt*5)))
 })
}

let p=0,elapsed=0,progress=0,last=0,playing=false,missing=false,mouse=0,slide=0
function seek(n){scrollTo(0,n*(document.documentElement.scrollHeight-innerHeight))}
slider.max=duration*100
function pause(){playing=false;destination=null}
slider.oninput=()=>{pause();seek(slider.value/(duration*100))}
for(const ev of ['wheel','touchmove','keydown'])addEventListener(ev,e=>{if(e.target!==play||ev!=='keydown')pause()},{passive:true})
addEventListener('pointermove',e=>mouse=e.clientX/innerWidth-.5)
play.onclick=()=>{destination=null;if(elapsed>duration-.16){seek(0);elapsed=0;missing=false;toggles.fill(false);showSkill(0);resetExamples()}progress=scrollY/(document.documentElement.scrollHeight-innerHeight);playing=!playing}
$('#case button').onclick=e=>{
 pause(); missing=!missing
 e.currentTarget.textContent=missing?'Restore policy ↩':'Remove policy ↗'
 $('#case p').textContent=missing?'No matching policy. The claim goes to a human reviewer. No appeal is drafted.':'My agents check claims against policy rules. What if we remove the matching policy?'
}
const examples=panels.slice(0,5).map(panel=>[panel.querySelector('p'),panel.querySelector('button')])
const initialExamples=examples.map(([p,b])=>[p.textContent,b.textContent])
function resetExamples(){
 examples.forEach(([p,b],i)=>{[p.textContent,b.textContent]=initialExamples[i]})
}
$('#again').onclick=()=>{
 elapsed=stops[8].at+5.8
 go(elapsed)
 playing=true
}
const previews={'#worlds':12.6,'#projects':18,'#experience':52,'#finale':91.2}
if(location.hash in previews){
 history.scrollRestoration='manual'
 elapsed=previews[location.hash]
 go(elapsed)
}
renderer.setAnimationLoop(ms=>{
 const t=ms*.001,dt=Math.min(.07,t-last);last=t
 let goal=T.MathUtils.clamp(scrollY/(document.documentElement.scrollHeight-innerHeight),0,1)
 if(playing){
  const limit=destination===null?1:destination/duration
  goal=progress=Math.min(limit,progress+dt/duration);seek(goal)
  if(goal>=limit)pause()
 }
 progress=goal
 elapsed=lerp(elapsed,goal*duration,1-Math.exp(-dt*9))
 if(Math.abs(elapsed-goal*duration)<.008)elapsed=goal*duration
 p=Math.min(1,elapsed/18)
 const q=timeline(elapsed),{along,flight,side}=q
 const finalU=Math.max(0,along-8),home=ease(.83,1,finalU)
 const deep=ease(.315,.398,p),end=ease(.84,.966,p),arc=sin(PI*ease(.094,.307,p))
 const swim=ease(.32,.43,p)*(1-ease(.8,.947,p))+flight
 const introAlpha=1-ease(.03,.155,p)
 const still=along>8.6?ease(.925,.996,finalU):end*(1-ease(0,.32,flight))
 $('#shade').style.opacity=still
 intro.style.opacity=introAlpha;intro.inert=introAlpha<.2
 panels.forEach((el,k)=>{
  const opacity=k===Math.round(along)?still:0
  el.style.opacity=opacity
  el.inert=opacity<.75
  el.style.visibility=opacity?'visible':'hidden'
 })
 if(playing&&q.i===8&&q.move===0){
  const active=Math.min(2,Math.floor((elapsed-stops[8].at)/2))
  if(skill!==active)showSkill(active)
 }
 slider.value=Math.round(elapsed*100)
 play.textContent=playing?'Ⅱ  Pause':elapsed>duration-.16?'↺  Replay':'▶  Play'
 const current=menu.findLastIndex(([at])=>elapsed+.08>=at)
 if(document.activeElement!==jump&&jump.selectedIndex!==current)jump.selectedIndex=current
 $('#next').textContent=current===menu.length-1?'↺':'→'
 const title=['The paper spiral','Sound valley','Zero gravity','The sky court','Lantern festival','The spiral staircase','The pulse engine','The lotus garden',finalU<.31?'The lotus takes flight':finalU<.64?'The Monsoon Palace':'Home at last'][q.i]
 $('#reveal').textContent=title||''
 $('#reveal').style.opacity=title?ease(.26,.78,flight):0
 $('#next').setAttribute('aria-label',current===menu.length-1?'Back to start':'Next chapter')
 animateStops(q,t,dt)
 choreograph(q,t)
 lateWorlds(q,t)
 hint.style.opacity=introAlpha
 const x=width*(mobile?.22:.39),y=mobile?-1.82:-1.45,size=mobile?.76:1
 island.position.set(x,y+.025*sin(2*t),2)
 island.scale.setScalar(size)
 island.visible=flowers.visible=p<.356||finalU>.72
 fly.visible=p<.32||home>.1
 fly.scale.setScalar(1-ease(.13,.294,p)+home)
 fly.position.set(x-size*1.55+.21*sin(1.5*t)+mouse*.35,y+size+1.9*arc+.16*sin(3*t),2.35)
 wings.forEach((w,i)=>w.rotation.z=(i?1:-1)*(.66+.49*sin(t*31)))

 // Follow the same spline in both directions. Offset the lens from Rana's
 // center so a bank or change of pitch never pulls him out of frame.
 const launch=ease(.093,.2,p)
 const phase=T.MathUtils.clamp((p<=.2?launch:1+(p-.2)*10)/9,0,1)
 const center=elapsed>18?q.point:route.getPoint(phase)
 // The second courtyard uses the same props at the far end of the route.
 const returnOrigin=new T.Vector3(0,27,-242.25)
 if(along>8){
  center.x+=x*home
  center.y+=(y+.54*size)*home+1.3*sin(PI*home)
  island.position.add(returnOrigin)
  fly.position.add(returnOrigin)
  flowers.position.copy(returnOrigin)
 }else flowers.position.set(0,0,0)
 const lens=offset.getPoint(phase)
 const rise=sin(PI*ease(.093,.31,p))
 const bob=(1-deep)*.025*sin(2*t)+deep*.085*sin(3*t)
 center.y+=bob
 pivot.position.copy(center)
 const riding=ease(.04,.19,finalU)*(1-ease(.804,.985,finalU))
 sail.visible=riding>0
 sail.position.copy(center);sail.position.y-=.53*size
 sail.scale.setScalar(.001+riding*(1+.3*flight))
 sail.rotation.y=t*.5+finalU*4
 sailPetals.forEach((petal,j)=>petal.rotation.x=-.21+.12*sin(t*3+j))
 const scale=size*(1-end*.28*(1-home))*(1+.51*riding)
 frog.position.y=-.54*scale
 frog.scale.set(scale,scale*(1-.22*sin(PI*ease(.01,.13,p))+.018*sin(t*3)),scale)
 pivot.rotation.order='YXZ'
 pivot.rotation.y=.41-1.58*ease(.29,.46,p)+1.58*ease(.753,.93,p)+.16*mouse+.55*swim*sin(p*23+.6)
 pivot.rotation.z=-.44*rise+1.37*ease(.19,.335,p)-1.29*ease(.39,.59,p)-.08*end+.09*deep*sin(t*3)
 pivot.rotation.y-=1.69*flight
 if(q.i===2)pivot.rotation.y+=.9*sin(tau*q.move)*flight
 pivot.rotation.z-=flight*(along>=5?.88:.28)
 pivot.rotation.x=.23*swim*sin(24*p)
 if(riding>0){
  pivot.rotation.z*=1-riding
  pivot.rotation.y=lerp(pivot.rotation.y,-1.31+.52*sin(14*finalU),riding)
 }
 head.rotation.x=.06*sin(2*t)
 for(const [eye,pupil] of eyes){
  eye.scale.y=1-.93*Math.pow(Math.max(0,cos(t*1.7)),130)
  pupil.position.x=-.185+mouse*.058
 }
 for(const [i,leg] of legs.entries()){
  const stroke=swim*(.5+.5*cos(6*t+i*.4))
  leg.rotation.z=.2*arc+.45*stroke
  leg.position.x=.4+.25*stroke
  leg.position.z=(i?1:-1)*(.46+.14*(swim-stroke))
 }

 const aim=center.clone()
 aim.y-=bob
 camera.position.copy(aim).add(lens)
 camera.position.x+=flight*side*1.15
 camera.position.y+=flight*.87
 camera.position.z-=flight*1.75
 const pan=width*(mobile?.02:.36)*end*(1-flight)
 camera.position.x-=pan;aim.x-=pan
 aim.y+=(1-flight)*end*(mobile?1.99:1.21)+1.57*sin(PI*ease(.48,.755,p))
 camera.position.y+=end*(mobile?.78:0)
 camera.position.lerp(origin,1-launch)
 aim.lerp(zero,1-launch)
 if(along>8){
  const focus=center.clone().sub(new T.Vector3(x,y+.54*size+bob,2.25))
  camera.position.lerp(focus.clone().add(origin),home)
  aim.lerp(focus,home)
 }
 camera.lookAt(aim)
 camera.rotateZ(flight*.17*side+.15*sin(PI*ease(.2,.44,p))-.12*sin(PI*ease(.45,.72,p)))
 camera.fov=43.6+flight*16+19*sin(PI*ease(.213,.493,p))+22*sin(PI*ease(.465,.79,p))+(mobile?14:0)*sin(PI*ease(.1,.94,p))
 if(q.i<8&&flight>0)flyCamera(q,aim)
 if(q.i===8&&finalU>0){
  const u=finalU,w=ease(0,.131,u)*(1-ease(.81,1,u))
  const eye=royalEye.getPoint(u)
  if(mobile){eye.multiplyScalar(1.32);eye.x*=1-.57*ease(.32,.43,u)}
  camera.position.lerp(center.clone().add(eye),w)
  const look=center.clone()
  look.y+=ease(.32,.58,u)*1.14
  look.z-=2.3*sin(PI*ease(.21,.9,u))
  aim.lerp(look,w)
  camera.lookAt(aim)
  camera.rotateZ(w*(.41*sin(14*u)-.24*sin(21*u)))
  camera.fov=lerp(camera.fov,58+18*sin(PI*ease(.23,.65,u))+11*sin(PI*ease(.54,.91,u))+(mobile?15:0),w)
 }
 if(home>0){
  camera.fov+=home*(mobile?8:6)
  aim.y+=home*(mobile?.48:.62)
  camera.lookAt(aim)
 }
 camera.updateProjectionMatrix()
 uniforms.t.value=t;uniforms.dive.value=deep
 uniforms.horizon.value=.34+(.21*ease(.192,.31,p)+.72*ease(.3,.372,p))
 // Hide the skyline until the lens clears the reef.
 world.fog.near=lens.length()+.4
 world.fog.far=world.fog.near+lerp(90,2.2,deep)+9*ease(.35,.46,p)+38*ease(.48,.618,p)-28*end
 world.fog.color.copy(tint.value)
 if(along>0)world.fog.far=world.fog.near+lerp(21,18,ease(0,.35,along))+6*flight
 if(along>8){
  const lift=ease(.25,.405,finalU)
  world.fog.near+=lift*40
  world.fog.far+=lift*113
  world.fog.color.set(0xf27760)
 }
 reef.visible=p>.356&&along<.37
 if(along>0&&along<.37)reef.position.y=-32*ease(.01,.27,along)
 else reef.position.y=0
 splash.visible=p>.26&&p<.37
 splash.children.forEach((r,i)=>r.scale.setScalar(.01+3.4*ease(.276+i*.012,.39+i*.012,p)))
 for(const [i,b] of bubbles.entries()){
  const a=19.37*i,r=(.52+.31*cos(i*63))* (1.35+ease(.32,.39,p)*2.3)
  const u=(i*.618+t*.39)%1
  b.position.set(center.x+r*cos(a),center.y+u*4.8-.65,center.z+r*sin(a)+u*1.4)
  b.scale.setScalar((.08+.053*sin(i*71))*sin(PI*u)*ease(.28,.33,p)*(1-.55*ease(.38,.48,p))*(1-end+flight))
  b.visible=p>.28&&(end<1||flight>.01)&&(along<.5||along>7.8&&along<8.21)
 }
 for(const [i,{j,x,y,s}] of jellies.entries()){
  j.position.set(x+.45*sin(t*.67+i),y+.42*cos(t*.99+i),j.position.z)
  j.scale.set(s,s*(1+.13*cos(t*2+i)),s)
  j.rotation.z=.22*sin(t+i)
 }
 fish.forEach((f,i)=>{
  const dir=i<26?1:-1
  f.scale.setScalar(dir===1?1:1-ease(.84,.95,p))
  f.position.set(dir*((t*1.68+i*.89)%25-12.5), (dir>0?-15.7:-20.4)+1.18*sin(i*71)+.9*sin(f.position.x*.6+t*.8), (dir>0?-18:-32)+2.6*cos(14*i))
  f.rotation.y=(dir>0?0:PI)+.35*sin(6*t+i)
  f.rotation.z=.2*cos(f.position.x*.6+t*.8)
 })
 slide=lerp(slide,missing?1:0,1-Math.exp(-6*dt))
 portal.position.set(-3.1*ease(.14,.41,along),-18.34-1.23*ease(.08,.4,along),-44)
 portal.scale.setScalar((mobile?.59:1)+ease(0,.32,along)*1.72)
 portal.visible=p>.356&&along<.67
 hoops.forEach((g,i)=>{g.rotation.z=(i%2?-1:1)*(p*4+t*.12)*(1-slide)+slide*i*.23;g.rotation.y=.35*sin(i*.3+p*PI)})
 card.position.y=.47+1.3*slide;card.rotation.z=.08-.3*slide
 card.scale.setScalar(.001+ease(.75,.89,p)*(1-slide)*(1-ease(0,.12,along)))
 for(let i=0;i<count;i++){
  const a=i*19.72,b=i*9.175
  points[3*i]=center.x+(width+5*deep)*sin(a)+.13*sin(t+b)
  points[3*i+1]=((1000+i*3.24+t*lerp(-3.6,.5,deep))%14+14)%14-7+center.y
  points[3*i+2]=sin(b)*(3+deep*9)+center.z-2
 }
 dust.material.size=.023+.044*deep
 particles.attributes.position.needsUpdate=true
 dust.material.opacity=.62-.54*ease(8.18,8.44,along)
 if(deep<1){
  renderer.setRenderTarget(target);renderer.render(palace,skyCamera)
 }
 renderer.setRenderTarget(null);renderer.render(world,camera)
})
