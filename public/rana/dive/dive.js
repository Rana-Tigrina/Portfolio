import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {world} from './world.js'
import {frog} from './rana.js'
import {finish,clock,depth,hit,shader,filmTime} from './light.js'
const $=id=>document.getElementById(id),V=(...p)=>new T.Vector3(...p)
const {sin,cos,PI,exp,min,max}=Math, clamp=x=>min(1,max(0,x)),mix=(a,b,u)=>a+(b-a)*u
function ramp(a,b,t){let u=clamp((t-a)/(b-a));return u*u*(3-2*u)}
// C1 tangents in seconds keep the follow camera independent of the frame rate.
function track(data){
 const tangent=(i,j)=>{
   let a=data[i-1],b=data[i],c=data[i+1]
   if(!a||!c)return 0
   const l=(b[j]-a[j])/(b[0]-a[0]),r=(c[j]-b[j])/(c[0]-b[0])
   return l*r>0?2*l*r/(l+r):0
 }
 return t=>{
   let i=0;while(i<data.length-2&&data[i+1][0]<t)i++
   const a=data[i],b=data[i+1],h=b[0]-a[0],u=clamp((t-a[0])/h)
   return a.map((v,j)=>mix(v,b[j],u*u*(3-2*u))+u*(1-u)*h*((1-u)*tangent(i,j)-u*tangent(i+1,j))).slice(1)
 }
}
const path=track([
 [0,0,.387,0,.012,.12],[1.8,0,.388,-.04,.04,-.25],[2.53,0,.291,-.12,.12,-.13],
 [3.13,0,1.15,-.95,.31,.05],[3.76,0,.29,-2.03,-.99,.06],[4.39,.025,-1.23,-2.63,-1.29,.07],
 [5.43,.12,-2.91,-2.84,-1.08,.03],[7.3,.1,-4.01,-3.64,-.11,-.12],
 [8.78,.24,-4.29,-4.25,.18,-.16],[10.34,.34,-5.05,-5.91,-.44,.08],
 [12,-.12,-6.53,-8.3,-.34,.16],[14,-.78,-7.02,-10.65,.04,-.01],
 [15.86,-.57,-6.89,-11.73,.11,-.34],[17.22,.26,-6.45,-13.65,.1,-.43],
 [19.69,1.1,-6.31,-17.82,.03,.08],[21.44,.12,-6.2,-20.94,.25,.35],[24,-.83,-5.83,-23.71,.12,-.48]
])
// Lens coordinates are relative to Rana. Look offsets let his gaze lead the eye.
const shot=track([
 [0,-3.24,.43,-2.4,.39,.25,-.58,39,0],
 [1.78,-2.38,.44,-1.79,.01,.09,-.09,38,0],
 [2.72,-2.55,.56,-.27,0,.12,-.14,41,0],
 [3.4,-2.18,.49,1.42,0,-.11,-.06,46,-.056],
 [4.08,-1.74,.59,2.04,0,-.15,-.11,51,-.13],
 [4.99,-2.26,.28,2.16,0,-.07,-.05,53,-.25],
 [6.41,-2.49,-1.05,-.41,0,.23,0,48,-.18],
 [7.81,-1.42,-.34,-2.45,0,.04,-.04,40,.08],
 [9.04,-2.22,.13,-1.42,-.04,.03,-.12,39,.06],
 [10.87,-1.77,.56,1.71,0,-.06,-.69,49,-.09],
 [12.34,-.74,.33,2.39,.36,.37,-1.09,59,-.06],
 [14.44,.89,-.34,4.42,.78,1.14,-1.72,62,0],
 [15.95,.92,-.43,3.52,.67,.84,-1.71,57,.026],
 [17.33,1.53,.12,2.84,-.41,.24,-1.27,51,.145],
 [19.51,.84,.18,2.64,-.51,.26,-1.06,53,.065],
 [21.39,-1.08,-.27,2.89,-.16,.51,-1.63,59,-.1],
 [24,1.61,-.14,4.14,1.39,.64,-2.58,62,0]
])
const subtitles=[
 [0,.1,''],[.45,2.75,'His friend had never taken a turn without him.'],
 [5.02,7.62,'All these years he had gone to fetch his friend.'],
 [7.83,11.74,'Suppose, just this once, his friend had come to fetch him?'],
 [13.43,16.67,'Down here there was a palace.'],
 [18.45,21.7,'Little silver fish hung in the doorways.']
]
let t=0,goal=0,playing=false,begun=false,cc=true,sound=false,explicit=false,ac,master,hiss,filter
const playIcon='<svg viewBox="0 0 24 24" style="fill:currentColor"><path d="M6 4L20 12L6 20Z"/></svg>'
const pauseIcon='<svg viewBox="0 0 24 24" style="stroke-width:4"><path d="M7 5V19M17 5V19"/></svg>'
function audio(on){
 if(!window.AudioContext){$('sound').hidden=true;return}
 if(!ac&&on){
   ac=new AudioContext()
   master=ac.createGain();master.connect(ac.destination)
   const noise=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate)
   const buf=noise.getChannelData(0)
   for(let i=0;i<buf.length;i++)buf[i]=Math.random()*2-1
   const src=ac.createBufferSource();src.buffer=noise;src.loop=true
   filter=ac.createBiquadFilter();filter.type='lowpass'
   hiss=ac.createGain();hiss.gain.value=0
   src.connect(filter);filter.connect(hiss);hiss.connect(master);src.start()
 }
 sound=on
 if(ac){if(on)ac.resume();master.gain.setTargetAtTime(on&&playing?.49:0,ac.currentTime,.05)}
 $('sound').setAttribute('aria-pressed',on);$('sound').classList.toggle('off',!on)
 $('label').textContent=on?'Sound on':'Sound off'
}
function score(last){
 if(!ac||!playing||!sound)return
 let a=ac.currentTime,s=depth.value,f=exp(-(((t-4.17)*2.23)**2))
 hiss.gain.setTargetAtTime(.044+.08*s+.61*f,a,.053)
 filter.frequency.setTargetAtTime(2210-1870*s+1540*f,a,.05)
 for(const [start,pitch,len,amp,end=pitch] of [
 [.44,784,.63,.14,503],[.46,392,1.8,.09],[2.12,196,2.5,.08],[3.86,180,.92,.23,52],
 [4.55,332,.33,.086,681],[4.76,511,.21,.07,810],[5.39,230,.31,.064,438],
 [6.35,146.83,4,.061],[7.73,293.66,3.4,.049],[8.28,440,2.6,.049],
 [10.41,196,3.1,.08],[11.4,293.66,4.2,.04],[12.34,73.42,5,.12],[12.77,220,5,.077],
 [13,293.66,6,.08],[13.24,369.99,4,.062],[13.55,554.37,4,.046],[14.1,880,3,.034],
 [16.54,246.94,4,.055],[17,164.81,5,.08],[18.66,329.63,3,.066],[20,220,4,.077],[21.4,293.66,2.56,.08],[21.72,440,2,.055]]){
   if(last>=start||t<start)continue
   const n=ac.createOscillator(),g=ac.createGain()
   n.frequency.setValueAtTime(pitch,a);n.frequency.exponentialRampToValueAtTime(end,a+len)
   g.gain.setValueAtTime(0,a);g.gain.linearRampToValueAtTime(amp,a+min(.35,len*.09))
   g.gain.exponentialRampToValueAtTime(.0001,a+len)
   n.connect(g);g.connect(master);n.start(a);n.stop(a+len)
 }
}
function setPlay(on){
 begun=true;playing=on
 if(on&&t>=23.999)t=0
 goal=t
 if(ac||on)audio(!explicit||sound)
 $('play').innerHTML=on?pauseIcon:playIcon
 $('play').setAttribute('aria-label',on?'Pause':'Play')
}
function seek(v,smooth=false){
 if(playing||!begun)setPlay(false)
 goal=24*clamp(v/24)
 if(!smooth)t=goal
}
function controls(){
 $('begin').innerHTML=playIcon+'Play the dive';$('play').innerHTML=playIcon
 $('play').disabled=$('begin').disabled=false
 $('begin').onclick=$('play').onclick=()=>setPlay(!playing)
 $('time').oninput=e=>seek(+e.target.value)
 $('restart').onclick=()=>{t=0;setPlay(true)}
 $('sound').onclick=()=>{explicit=true;audio(!sound)}
 $('cc').onclick=()=>{$('cc').setAttribute('aria-pressed',cc=!cc)}
 if(!document.fullscreenEnabled)$('full').hidden=true
 $('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
 addEventListener('wheel',e=>{if(!e.ctrlKey){e.preventDefault();seek(goal+e.deltaY*(e.deltaMode?.32:.009),true)}},{passive:false})
 let touch
 $('film').ontouchstart=e=>{touch=e.touches[0].clientY}
 $('film').ontouchmove=e=>{let y=e.touches[0].clientY;seek(goal+(touch-y)*.018,true);touch=y}
 addEventListener('keydown',e=>{
   if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();setPlay(!playing)}
   if(e.target!==$('time')&&e.key.startsWith('Arrow'))seek(goal+(['ArrowUp','ArrowLeft'].includes(e.key)?-.55:.55),true)
 })
 document.onvisibilitychange=()=>{if(document.hidden&&playing)setPlay(false)}
}
async function start(){
 const renderer=new T.WebGLRenderer({canvas:$('film'),powerPreference:'high-performance'})
 const post=finish(renderer),scene=new T.Scene(),cam=new T.PerspectiveCamera(42,1,.035,95),ref=cam.clone()
 const gltf=await new GLTFLoader().loadAsync('monsoon.glb')
 const asset=name=>gltf.scene.getObjectByName(name).geometry
 const garden=world(scene,asset),rana=frog(asset('Rana'));scene.add(rana.root)
 const shade=new T.Mesh(new T.PlaneGeometry(1.78,1.76).rotateX(-PI/2),shader(
   'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   'varying vec2 v;void main(){gl_FragColor=vec4(.002,.017,.014,.92*(1.-smoothstep(.08,.5,length(v-.5))));}',
   {},{transparent:true,depthWrite:false}))
 scene.add(shade);shade.position.y=.094
 const wake=new T.Group();scene.add(wake)
 const bubbleMat=shader(`varying vec3 n;void main(){n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 `varying vec3 n;void main(){vec3 N=normalize(n);float r=1.-N.z;gl_FragColor=vec4(.56,.92,1.,.046+.62*r*r+.93*exp(-66.*dot(N.xy-vec2(-.29,.6),N.xy-vec2(-.29,.6))));}`,{},{transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 const bubble=new T.SphereGeometry(1,12,8)
 for(let i=0;i<79;i++)wake.add(new T.Mesh(bubble,bubbleMat))
 let portrait=0
 function resize(){
   const w=innerWidth,h=innerHeight
   const d=min(devicePixelRatio,1.75,Math.sqrt(2100000/(w*h)))
   renderer.setSize(Math.floor(w*d),Math.floor(h*d),false)
   post.resize(renderer.domElement.width,renderer.domElement.height)
   cam.aspect=w/h;portrait=ramp(1.29,.49,cam.aspect)
 }
 resize();addEventListener('resize',()=>{resize();resting=false})
 $('cc').addEventListener('click',()=>{resting=false})
 controls()
 let prev=performance.now(),idle=0,resting=false,lastRendered=-1
 function frame(now){
   const dt=min(.085,max(0,(now-prev)/1000));prev=now
   if(resting&&begun&&!playing&&goal===t&&lastRendered===t)return
   const old=t
   if(playing)goal=t=min(24,t+dt)
   else if(Math.abs(goal-t)<.001)t=goal
   else t=mix(t,goal,1-exp(-dt*7))
   if(!begun)idle+=dt
   const anim=t+idle
   clock.value=anim;filmTime.value=t
   let [x,y,z,pitch,yaw]=path(t)
   let [cx,cy,cz,dx,dy,dz,fov,bank]=shot(t)
   let intro=1-ramp(0,2.2,t),rise=ramp(2.52,3.28,t)
   const swim=ramp(4.57,5.42,t),kick=rise*(1-swim)+swim*(.46+.414*sin(4.54*t+1.32))
   rana.root.position.set(x,y+.035*sin(anim*2.8)*swim,z)
   rana.root.rotation.set(pitch-PI*2*ramp(5.2,7.46,t)+swim*.05*cos(t*4.54),yaw+.085*sin(3.17*t)*swim,swim*.14*sin(t*2.1),'YXZ')
   rana.move(begun?t:anim,kick,rise,ramp(1.95,2.52,t)-ramp(2.52,2.97,t))
   shade.visible=t<2.96;shade.scale.setScalar(1-ramp(2.47,2.95,t))
   const margin=1+portrait*(.49-.09*intro-.24*ramp(13,16,t))
   cam.position.set(x+cx*margin,y+cy*margin,z+cz*margin)
   const target=V(x+dx*(1-.96*portrait),y+dy-.64*portrait*intro,z+dz+.57*portrait*intro)
   cam.fov=fov+portrait*(14+5*ramp(13,16,t));cam.updateProjectionMatrix();cam.lookAt(target);cam.rotateZ(bank)
   ref.copy(cam);ref.position.y*=-1;ref.lookAt(target.x,-target.y,target.z);ref.rotateZ(-bank)
   depth.value=ramp(.24,-.28,cam.position.y)
   hit.value=ramp(3.5,3.92,t)-ramp(4,5.1,t)
   garden.update(t)
   wake.visible=t>=3.82
   for(let i=0;wake.visible&&i<wake.children.length;i++){
     const b=wake.children[i],age=(i*.447+t*.73)%1
     const [X,Y,Z]=path(max(3.89,t-age*1.41))
     const s=sin(i*36.11),sz=.012+.052*(.5+.5*s)**3
     b.scale.setScalar(sz*sin(PI*age)**.46*ramp(3.8,4.2,t))
     b.position.set(X+sin(i*1.8)*(.28+age*.55),Y+age*(1.1+s*.62),Z+.31+age*.17)
   }
   score(old)
   post.render(scene,cam,ref,garden.plane,exp(-((cam.position.y**2)*6)))
   $('cover').hidden=begun&&t>.01
   $('caption').textContent=cc?subtitles.find(([a,b])=>t>=a&&t<b)?.[2]||'':''
   $('time').value=t;$('time').style.setProperty('--p',t/24*100+'%')
   $('now').textContent='0:'+String(Math.floor(t)).padStart(2,'0')
   lastRendered=t;resting=begun&&!playing&&t===old&&t===goal
   if(t>=24&&playing)setPlay(false)
 }
 renderer.setAnimationLoop(frame)
}
start().catch(e=>{console.error(e);$('begin').textContent='Unable to load · Retry';$('begin').disabled=false;$('begin').onclick=()=>location.reload()})
