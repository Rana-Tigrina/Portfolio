import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {time,pulse,power,focus,tour,metal,crystal,convert,prism,beam,texture,dial} from './materials.js'

const {sin,cos,PI,abs,min,max,pow}=Math,TAU=PI*2
const mix=(a,b,f)=>a+(b-a)*f
const clamp=t=>max(0,min(1,t))
function smooth(a,b,t){const f=clamp((t-a)/(b-a));return f*f*(3-2*f)}
const flag=(t,i)=>1-smooth(.02,.54,abs(t-i))
const group=(p)=>{const g=new T.Group();p.add(g);return g}
function mesh(p,g,m,x=0,y=0,z=0){const o=new T.Mesh(g,m);p.add(o);o.position.set(x,y,z);return o}
function placard(p,size,w,h,z,draw){
 const mat=texture(size,draw),o=mesh(p,new T.PlaneGeometry(w,h),mat,0,0,z)
 o.renderOrder=4;return o
}
function documentPage(c,i){
 c.fillStyle='#fbfafa';c.fillRect(0,0,1024,1024)
 c.fillStyle=i===0?'#ff4e0a':'#2e393d';c.fillRect(88,80,74,72)
 c.fillStyle='#101215';c.font='bold 32px monospace';c.fillText('MM     /     0'+(i+1),605,125)
 c.fillRect(87,196,850,4);c.font='bold 82px Arial'
 c.fillText(['SOURCE','INDEX','QUERY','SCAN','INPUT'][i],80,332)
 for(let j=0;j<11;j++){
  const y=422+46*j
  if(j===3&&i===0){c.fillStyle='#ff6929';c.fillRect(75,y-14,786,38)}
  c.fillStyle='#36373b'
  for(let k=0;k<8;k++)c.fillRect(89+104*k,y,40+44*abs(sin(i*3.5+k+j)),12)
 }
 c.fillRect(87,954,850,4)
}
function mark(c){
 c.translate(512,512)
 c.fillStyle='#121317';c.beginPath();c.arc(0,0,470,0,TAU);c.fill()
 c.strokeStyle='#ff591f';c.lineWidth=12;c.stroke()
 
 c.fillStyle='#ff4911';c.beginPath();c.arc(0,-123,51,0,TAU);c.fill()
}
function stamp(c){
 c.translate(512,512);c.fillStyle='#ff4f10';c.beginPath();c.arc(0,0,483,0,TAU);c.fill()
 c.strokeStyle='#fff8e5';c.lineWidth=7
 for(let i of [414,441,294]){c.beginPath();c.arc(0,0,i,0,TAU);c.stroke()}
 c.textAlign='center';c.fillStyle=c.strokeStyle;c.font='bold 228px Arial';c.fillText('RTI',0,74)
 c.font='bold 56px Arial'
 const s='RIGHT TO INFORMATION   •   FIRST APPEAL   •   '
 for(let i=0;i<s.length;i++){c.fillText(s[i],0,-338);c.rotate(TAU/s.length)}
}
// Every pose uses the same hardware and the same optical axis.
const views=[
 // pitch, yaw, bank, scale
 [-.35,-.55,-.17,1],
 [-.29,-1.12,.24,.733],
 [-.22,-.26,-.45,.867],
 [-.21,-.45,-.085,.95],
 [-.07,1.23,-.04,.718],
 [-.14,-.25,.33,.93],
 [-1.17,-.22,.24,.745],
 [-.12,-.26,.07,1]
]
const scales=[1,1.01,.94,1,.965,1.045,1.035,1,1.01]
function pose(i,stage,z,t){
 const j=i-4,even=i%2?1:-1
 switch(stage){
 case 0:return [0,0,z,0,0,0,1]
 case 1:return [0,0,j*.492,0,0,.48*j,scales[i]*(.72+.2*abs(j)/4)]
 case 2:return [0,0,0,.17+j*.59,sin(t*.27)*1.05+j*1.08,.54*j,.42+i*.086]
 case 3:return [0,0,z*.26-.49,0,0,-.17*j,.91+sin(i*.4)*.028]
 case 4:return [0,0,even*(1.81+i*.088),0,0,.31*j,.53-.022*i]
 case 5:return [0,0,-.35+z*.63,.03*even,.015*even,j*.25,1.11-i*.038]
 case 6:return [0,0,.52*j,0,0,j*.7,.74+.195*cos(j*2.1)]
 default:return [0,0,z*.9,0,0,j*PI*.5,1]
 }
}
export async function makeRig(canvas){
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'})
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(32,1,.04,70)
 cam.position.z=7.8
 const data=await new GLTFLoader().loadAsync('_OPTICS_GLB_')
 const model=data.scene
 model.traverse(o=>{if(o.isMesh)convert(o)})
 const stage=group(scene),bench=group(stage),drum=group(bench)
 const cells=Array.from({length:9},(_,i)=>{
   let o=model.getObjectByName('Cell'+i)
   o.userData.home=o.position.z;drum.add(o);return o
 })
 const front=model.getObjectByName('Crown')
 bench.add(front)
 placard(cells[8],2048,2.84,2.84,.069,dial)
 const allGlass=group(bench)
 const flat=new T.SphereGeometry(1,80,26)
 const blanks=[1,3,5,7].map(i=>{
   const lens=mesh(allGlass,flat,prism)
   const edge=mesh(allGlass,new T.TorusGeometry(.718,.017,8,96),metal(6))
   return {i,lens,edge}
 })
 // The rear coating is normally hidden deep inside the barrel.
 const coating=mesh(bench,new T.CircleGeometry(1.06,128),crystal)
 const fan=group(bench)
 const leaves=Array.from({length:14},()=>{
   let b=model.getObjectByName('Leaf').clone()
   fan.add(b);return b
 })
 const hub=group(bench),ball=new T.SphereGeometry(.44,64,36)
 mesh(hub,ball,metal(3))
 const satellites=[]
 for(let i=0;i<5;i++){
   const a=group(hub),b=group(a)
   mesh(b,new T.SphereGeometry(.131,24,20),metal(1))
   mesh(b,new T.TorusGeometry(.163,.015,8,48),metal(3))
   const link=mesh(b,new T.CylinderGeometry(.011,.011,1,6),metal(4))
   link.rotation.z=PI/2
   satellites.push({a,b,link})
 }
 const ray=group(bench)
 for(let i=0;i<4;i++){
  const strut=mesh(ray,new T.PlaneGeometry(6.32,.53),beam)
  strut.rotation.order='ZYX';strut.rotation.y=PI/2;strut.rotation.z=i*PI/4
 }
 const sheet=group(bench)
 const pages=Array.from({length:5},(_,i)=>{
   const g=group(sheet)
   mesh(g,new RoundedBoxGeometry(1.62,2.07,.052,3,.025),metal(i===0?4:6))
   placard(g,1024,1.58,2.03,.027,c=>documentPage(c,i))
   return g
 })
 const scan=mesh(sheet,new T.BoxGeometry(1.77,.024,.038),metal(3))
 const scanLight=mesh(sheet,new T.PlaneGeometry(1.92,.38),beam)
 const imprint=group(bench)
 placard(imprint,1024,1.685,1.685,.08,stamp)
 const sign=group(bench)
 placard(sign,1024,1.82,1.82,.19,mark)
 const pivot=group(bench)
 for(let i=0;i<3;i++){
  let a=i*TAU/3
  const pole=mesh(pivot,new T.CylinderGeometry(.039,.039,4.87,16),metal(1),.6*cos(a),.6*sin(a))
  pole.rotation.x=PI/2
 }
 // The barrel's fragments assemble into a multi-channel waveform.
 const n=420,bar=new T.BoxGeometry(1,1,1),tmp=new T.Object3D()
 const chips=[metal(3),metal(1),metal(2)].map(m=>{
   let batch=new T.InstancedMesh(bar,m,n/3);scene.add(batch);batch.frustumCulled=false;return batch
 })
 // At contact the loose fragments dock in machined channels on the nameplate.
 const dock=new T.Object3D(),ring=new T.Object3D(),finalScale=new T.Vector3()
 const path=[[-.426,-.253],[-.426,.21],[0,-.19],[.426,.21],[.426,-.253]]
 const frames=[]
 for(let i=0;i<n;i++){
   const a=i*2.39996323
   const lane=Math.floor(i/3),edge=Math.floor(lane/35)
   const [x1,y1]=path[edge],[x2,y2]=path[edge+1]
   const fraction=(lane%35+.5)/35,step=Math.atan2(y2-y1,x2-x1)
   const offset=i%3===1?-.032:.032
   const angle=TAU*lane/140
   const engraving=i%3===0
    ?[.777*cos(angle),.777*sin(angle),1.333,angle,.017+.042*(lane%5===0),.012,.018]
    :[mix(x1,x2,fraction)-sin(step)*offset,mix(y1,y2,fraction)+cos(step)*offset,1.344,step,Math.hypot(x2-x1,y2-y1)/35*.98,.064,.06]
   frames.push({engraving,a,roll:sin(a*4.83)*3.68,speed:sin(i*.784),tilt:cos(i*.129),r:.5+.5*cos(i*1.323)})
 }
 const halo=group(bench)
 for(let i=0;i<3;i++){
  let h=mesh(halo,new T.TorusGeometry(1.66+i*.035,.004,6,176),metal(i===1?3:4))
  h.rotation.set(.31*i,i*.24,.13*i)
 }
 function draw(progress,seconds,mouse,velocity,reduce,shortcut){
  const i=shortcut?.from??min(6,Math.floor(progress)),next=shortcut?.to??i+1
  const u=shortcut?.f??progress-i
  const f=.67*smooth(.039,.961,u)+.33*u,p=mix(i,next,f),flight=sin(PI*f),burst=flight**1.22
  const t=reduce?0:seconds
  const weight=j=>j===i?flag(f,0):j===next?flag(f,1):0
  const energy=weight(1),claims=weight(2),docs=weight(3),voice=weight(4),seal=weight(5),work=weight(6),end=weight(7)
  time.value=t;pulse.value=min(1,abs(velocity)*.55);tour.value=p
  power.value=energy+.64*docs;focus.value=burst
  const [rx,ry,rz,scale]=views[i].map((x,k)=>mix(x,views[next][k],f))
  const zoom=reduce?0:burst
  const aspect=innerWidth/innerHeight
  const mobile=(innerWidth<=680||aspect<=.94)&&!(innerHeight<=550&&aspect>=1)
  const left=mobile?.5:mix(.719,.50,smooth(.05,.818,zoom))
  const top=mobile?mix(.321,.51,zoom):.482
  const fit=mobile?min(.518,aspect*.971):min(.913,aspect*.588)
  cam.setViewOffset(innerWidth,innerHeight,innerWidth*(.5-left),innerHeight*(.5-top),innerWidth,innerHeight)
  // The camera looks down the optical axis during the macro pass.
  const tunnel=[0,2,4,6].includes(i)
  const plunge=pow(zoom,2.23)
  const center=tunnel?smooth(.34,.946,zoom):0
  const bore=fit*(mobile?min(1.04,aspect*1.22):1)
  cam.position.z=mix(7.8,tunnel?bore*.72:4.22,plunge)
  stage.position.y=(.036*sin(.94*t)+.015*mouse.y)*(1-plunge)
  stage.scale.setScalar(mix(fit*scale*(1+.2*zoom),bore,center))
  bench.rotation.order='ZXY'
  const flip=i%3===1?-1:1
  const roll=flip*TAU*(f-sin(TAU*f)*.085)*(reduce?0:1)
  bench.rotation.set(mix(rx+.052*sin(t*.64)+mouse.y*.16+.37*zoom,.032*sin(t),center),
    mix(ry+.077*sin(t*.51)+mouse.x*.21-zoom*.63*flip,.04*cos(t),center),rz+.027*sin(t*.52)+roll)
  drum.rotation.z=sin(t*.29)*.073+flight*.22
  cells.forEach((o,j)=>{
   const z=o.userData.home,h=j-4,a=pose(j,i,z,t),b=pose(j,next,z,t)
   const v=a.map((k,m)=>mix(k,b[m],f))
   const phase=j*2.39+f*(1.4+j*.097)+i*.95
   const spread=mix(zoom*(.82+abs(h)*.33),.11+.065*cos(phase),center)
   const depth=-2.65+h*1.34-(f-.5)*17
   o.position.set(cos(phase)*spread,sin(phase)*spread,mix(v[2]+zoom*h*.44,depth,center))
   o.rotation.set(mix(v[3]+zoom*sin(j*2.92)*1.12,.14*sin(phase),center),
    mix(v[4]+zoom*cos(j*3.1)*1.32,.14*cos(phase),center),
    v[5]+h*zoom*.7+p*.21*(j%2?1:-1)+sin(t*.3)*.06)
   o.scale.setScalar(mix(v[6]*(1-.175*zoom),1.23+.18*sin(j+i),center))
  })
  coating.visible=center>.001
  coating.position.z=-9.32-(f-.5)*17
  coating.scale.setScalar(center*1.72)
  const home=weight(0)
  front.position.z=1.023-.2*(1-home)
  front.scale.setScalar(max(.0001,home*(1-.88*burst)))
  front.visible=home>.001
  halo.visible=burst+claims>.007&&center<.995
  halo.scale.setScalar(min(1,burst*2+claims)*1.09*(1+center*2))
  halo.rotation.set(t*.15,t*.28,t*.09)
  for(const {i:j,lens,edge} of blanks){
    const k=(energy+work*.53)*(1-center)
    lens.visible=edge.visible=k>.003
    lens.position.z=edge.position.z=cells[j].position.z+.115
    lens.scale.set(.72*k,.72*k,.152*k);edge.scale.setScalar(k)
  }
  hub.visible=claims>.001;hub.scale.setScalar(claims)
  satellites.forEach(({a,b,link},j)=>{
   a.rotation.set(.88*sin(j*2),t*.49+j*1.835,j*TAU/5+t*.39)
   b.position.x=1.05+.45*cos(j*1.8+t*.66)
   link.scale.y=b.position.x;link.position.x=-b.position.x/2
  })
  ray.visible=energy>.01;ray.scale.setScalar(energy)
  fan.visible=seal+end+burst>.007
  fan.scale.setScalar((seal+end*.88+burst*1.37))
  fan.position.z=.21*seal+.85*end
  leaves.forEach((o,j)=>{
   const a=TAU*j/leaves.length+t*.12+p*3.14
   const r=(.979+.038*seal)+.033*sin(t*1.44)+2.19*burst
   o.position.set(cos(a)*r,sin(a)*r,.105+.037*sin(j*1.43)*burst)
   o.rotation.set(.093+.055*sin(t*1.24),burst*.93,a+1.14+burst*1.67)
  })
  sheet.visible=docs>.001;sheet.scale.setScalar(docs)
  sheet.position.set(.09,0,.63)
  pages.forEach((g,k)=>{
   g.position.set(.145*k,-.031*k,-k*.31)
   g.rotation.z=.073*k-.18+.025*sin(t*.64+k*.55)
  })
  scan.position.set(-.148*cos(t*1.85),-.83*cos(t*1.85),.082);scan.rotation.z=-.18
  scanLight.position.copy(scan.position);scanLight.rotation.z=-.18
  imprint.position.z=.59;imprint.scale.setScalar(seal);imprint.visible=seal>.01
  sign.position.z=1.134;sign.scale.setScalar(end);sign.visible=end>.01
  pivot.visible=work>.01;pivot.scale.setScalar(work)
  let amount=0
  if(end>.001){
    bench.updateWorldMatrix(true,false)
    bench.matrixWorld.decompose(ring.position,ring.quaternion,finalScale)
  }
  if(zoom+voice+end>.001)for(let j=0;j<n;j++){
   const {a,roll,speed,tilt,r}=frames[j]
   const ang=a+zoom*roll+t*.161*tilt
   const len=mix(fit*(1.2+zoom*(2.4*r+1.31)+.2*speed),bore*(.44+.74*r),center)
   const w=(Math.floor(j/6)-34.5)/34.5
   const amp=(.14+.67*abs(sin(w*5.71+t*1.92))+.41*abs(cos(w*15.7+t*2.43)))*Math.sqrt(1-w*w)
   const k=zoom*(.009+r*.038)*(1-.67*center)+voice*.028
   const jolt=sin(a*3.7+t*.85)
   const avoid=plunge*plunge
   tmp.position.set(mix(cos(ang)*len,w*1.58*fit,voice),
     mix(sin(ang)*len,amp*.27*sin(11*w+t*1.8)*fit,voice),
     mix(mix((speed*2.46*zoom+tilt*.77)*fit-avoid*1.1,(-3.5+speed*4.6)*bore,center),((j%6)-2.5)*.122*fit,voice))
   tmp.rotation.set(mix(roll*zoom,.055*speed,voice),mix(ang*.63,.12*speed,voice),mix(ang+t*.34+2*jolt,.036*speed,voice))
   tmp.scale.set(k*fit,max(.0001,k*fit*(1+3*r)+amp*(1.73-j%6*.21)*fit*voice),k*fit*2.66)
   if(end>.001){
     const [x,y,z,angle,width,height,depth]=frames[j].engraving
     dock.position.set(x,y,z).applyMatrix4(bench.matrixWorld)
     dock.rotation.set(0,0,angle)
     dock.quaternion.premultiply(ring.quaternion)
     dock.scale.set(width,height,depth).multiply(finalScale)
     const lock=smooth(.02+.31*r,.91+.08*r,end)
     tmp.position.lerp(dock.position,lock)
     tmp.quaternion.slerp(dock.quaternion,lock)
     tmp.scale.lerp(dock.scale,lock)
   }
   tmp.updateMatrix()
   chips[j%3].setMatrixAt(Math.floor(j/3),tmp.matrix)
   amount+=k+end
  }
  for(let chunk of chips){chunk.visible=amount>.01;chunk.instanceMatrix.needsUpdate=true}
  renderer.render(scene,cam)
  return {p:shortcut?f:p,burst:zoom,left,top,fit}
 }
 function resize(){
  renderer.setPixelRatio(min(devicePixelRatio,2,Math.sqrt(2600000/(innerWidth*innerHeight))))
  renderer.setSize(innerWidth,innerHeight,false)
 }
 resize();return {draw,resize}
}
