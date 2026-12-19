import * as T from 'three'
import {material,shader} from './light.js'
const V=(...p)=>new T.Vector3(...p), PI=Math.PI
const mix=(a,b,t)=>a+(b-a)*t
const sphere=new T.SphereGeometry(1,24,16)
function ell(parent,m,x,y,z,a,b,d){
 const o=new T.Mesh(sphere,m);parent.add(o);o.position.set(x,y,z);o.scale.set(a,b,d);return o
}
// A tapered continuous skin along each articulated limb, from thigh to ankle.
function limb(parent,mat,radii,segments=24,radial=12){
 let g=new T.BufferGeometry(),idx=[]
 const pos=new T.BufferAttribute(new Float32Array((segments+1)*radial*3),3)
 g.setAttribute('position',pos)
 for(let i=0;i<segments;i++)for(let j=0;j<radial;j++){
   let a=i*radial+j,b=i*radial+(j+1)%radial
   idx.push(a,b,a+radial,b,b+radial,a+radial)
 }
 g.setIndex(idx)
 const obj=new T.Mesh(g,mat);obj.frustumCulled=false;parent.add(obj)
 const path=new T.CatmullRomCurve3([],false,'catmullrom',.43)
 const p=V(),axis=V(),second=V(),dir=V(),off=V()
 return pts=>{
   path.points=pts
   axis.set(0,1,0)
   for(let i=0;i<=segments;i++){
     let u=i/segments
     path.getPoint(u,p);path.getTangent(u,dir)
     if(Math.abs(axis.dot(dir))>.997)axis.set(1,0,0)
     second.crossVectors(dir,axis).normalize();axis.crossVectors(second,dir).normalize()
     let j=u*(radii.length-1),k=Math.min(Math.floor(j),radii.length-2),r=mix(radii[k],radii[k+1],j-k)
     for(let l=0;l<radial;l++){
       let a=2*PI*l/radial
       off.copy(p).addScaledVector(axis,r*Math.cos(a)).addScaledVector(second,r*Math.sin(a))
       pos.setXYZ(i*radial+l,off.x,off.y,off.z)
     }
   }
   pos.needsUpdate=true;g.computeVertexNormals()
 }
}
const iris=shader(`varying vec3 p,n,w;void main(){p=position;n=normalMatrix*normal;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
`varying vec3 p,n,w;void main(){
 float r=length(p.xy);float angle=atan(p.y,p.x);
 float streak=sin(87.*angle+sin(angle*57.)+4.*r)*.18+sin(angle*143.)*.09;
 vec3 c=mix(vec3(.29,.058,.002),vec3(1.88,.94,.07),clamp(.59-p.y*.87+streak,0.,1.));
 c=mix(c,vec3(.018,.009,.004),smoothstep(.81,.96,r));
 float pupil=length(p.xy*vec2(1.8,1.14)+vec2(.0,.022));
 c=mix(vec3(.002,.003,.006),c,smoothstep(.74,.775,pupil));
 if(p.z<0.)c=vec3(.02,.012,.008);
 vec3 N=normalize(n);float glint=length(N.xy-vec2(-.29,.39));
 c+=vec3(.15,.31,.52)*smoothstep(.13,.86,N.y)*.65;
 c+=vec3(2.)*(1.-smoothstep(.135,.17,glint))+.045/(glint*glint+.09)*.17;
 c+=vec3(1.4,1.6,2.)*(1.-smoothstep(.035,.074,length(N.xy-vec2(-.07,.55))));
 c+=vec3(.07,.25,.36)*pow(1.-abs(N.z),4.);
 gl_FragColor=vec4(c,1.);}`)
export function frog(model){
 const root=new T.Group(),body=new T.Group()
 root.add(body);body.position.y=-.32
 const torso=new T.Mesh(model,material(0xffffff,1,true));body.add(torso)
 const skin=material(0x60af26,1),finger=material(0xb3c832,1),honey=material(0xf5b335,1)
 const moves=[]
 for(let s of [-1,1]){
   const eye=new T.Group();eye.position.set(s*.302,.567,-.519);body.add(eye)
   eye.rotation.order='YXZ';eye.rotation.y=PI-s*.69;eye.rotation.x=-.04
   ell(eye,material(0x152820,1),0,0,0,.162,.178,.145)
   ell(eye,iris,0,0,.032,.15,.164,.148)
   const orbit=ell(body,skin,s*.29,.569,-.475,.195,.218,.171)
   moves.push((k,t)=>{let b=1-.98*Math.pow(Math.max(0,Math.cos(1.86*t-2.75)),130)
    eye.scale.y=b;eye.rotation.y=PI-s*.69+.1*Math.sin(t*1.45)
    orbit.scale.y=.217+.009*(1-b)})
   for(const back of [true,false]){
     const legs=limb(body,skin,back?[.115,.193,.18,.116,.109,.112,.064]:[.081,.098,.081,.083,.063,.044,.036])
     const foot=ell(body,finger,0,0,0,.096,.046,.102)
     const toes=[]
     for(let i=-1.5;i<=1.5;i++){
       const digit=limb(body,finger,[.027,.024,.017,.021],8,7)
       const pad=ell(body,honey,0,0,0,.033,.023,.038)
       toes.push({digit,pad,i})
     }
     moves.push((k,t,lift)=>{
       const a=back?V(s*.241,.304,.394):V(s*.286,.315,-.238)
       const knee=back?V(s*(.503-.08*k),.208+.068*k,.045+.774*k):
                        V(s*(.49+.14*k),.132+.12*lift,-.136+.11*k)
       const ankle=back?V(s*(.449-.15*k),.084+.154*k,.619+.56*k):
                        V(s*(.398+.25*k),.064+.101*lift,-.467+.85*k)
       const half=a.clone().lerp(knee,.5);half.y+=.062;half.x+=.045*s
       const heel=knee.clone().lerp(ankle,.5);heel.x+=.066*s
       legs([a,half,knee,heel,ankle])
       foot.position.copy(ankle)
       for(const {digit,pad,i} of toes){
         const spread=i*.087,tip=ankle.clone()
         tip.x+=s*(spread+(back?.112:.035))
         tip.y+=-.04+.033*lift+.039*Math.sin(t*4+i)*lift
         tip.z+=(back?-.197+.51*k:-.222+.38*k)*(1-.1*Math.abs(i))
         const mid=ankle.clone().lerp(tip,.49);mid.y+=.032
         digit([ankle,mid,tip]);pad.position.copy(tip)
       }
     })
   }
 }
 return {root,move(t,k,lift,crouch){
   body.scale.y=1-crouch*.26+.015*Math.sin(4.48*t)
   for(const fn of moves)fn(k,t,lift)
 }}
}
