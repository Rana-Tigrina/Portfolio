import * as T from 'three'
export const time={value:0}, pulse={value:0}, power={value:0}, focus={value:0}, tour={value:0}
const vertex=`
varying vec3 vP,vN,vL,vEye;varying vec2 tex;
void main(){
  vec4 q=vec4(position,1.);
  mat3 basis=mat3(1.);
  #ifdef USE_INSTANCING
   q=instanceMatrix*q;
   basis=mat3(instanceMatrix);
  #endif
  vec4 w=modelMatrix*q;
  vL=position;
  vP=w.xyz;
  vN=normalize((vec4(normalMatrix*basis*normal,0.)*viewMatrix).xyz);
  vEye=normalize((cameraPosition-w.xyz)*mat3(modelMatrix));
  tex=uv;
  gl_Position=projectionMatrix*viewMatrix*w;
}`
const head=`
varying vec3 vP,vN,vL,vEye;varying vec2 tex;
uniform float tm,pulse,power,focus,tour;
const float PI=3.14159265;
float sat(float v){return clamp(v,0.,1.);}
float rand(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float peak(float x,float center,float width){return exp(-pow(abs(x-center)/width,2.));}
float band(float a,float b,float x,float w){return smoothstep(a-w,a+w,x)-smoothstep(b-w,b+w,x);}
vec3 lightbox(vec3 R,float blur){
  float a=atan(R.x,R.z);float h=R.y;
  vec3 b=vec3(.037,.039,.047)+.05*abs(h);
  b+=vec3(.78,.85,1.)*band(-.85,-.27,a,.05+blur)*band(-.68,.91,h,.12);
  b+=vec3(1.,.97,.91)*band(.16,.74,a,.064+blur)*band(.06,.92,h,.09+blur);
  b+=vec3(1.22)*band(.88,1.12,a,.021+blur)*band(-.77,.64,h,.08);
  b+=vec3(.86,.9,1.02)*band(-2.03,-1.52,a,.05+blur)*(1.-smoothstep(.45,.88,h));
  b+=vec3(1.04,.99,.89)*peak(h,.77,.13+blur);
  b+=vec3(.44,.52,.62)*peak(h,-.46,.15+blur)*band(-1.75,.81,a,.33);
  b+=vec3(.71,.7,.69)*smoothstep(.33,.59,-R.z);
  b+=vec3(1.3,.44,.18)*peak(a,2.37,.031+blur);
  b+=vec3(1.)*peak(h,-.84,.024+blur);
  return b;
}`
function shader(fragment,options={},extra={}){
 return new T.ShaderMaterial({vertexShader:vertex,fragmentShader:head+fragment,
  uniforms:{tm:time,pulse,power,focus,tour,...extra},side:T.DoubleSide,...options})
}
const indices={'Ceramic_black':0,Palladium:1,Graphite:2,Vermilion:3,Titanium:4,Coated_crystal:5,Vitreous_rim:6,Copper:7}
export function convert(o){
 const k=indices[o.material.name.replaceAll(' ','_')]
 o.material=k===5?crystal:metal(k??2)
}
const mats=[]
export function metal(k){
 return mats[k]??=shader(`
 void main(){
  vec3 N=normalize(vN),V=normalize(cameraPosition-vP);N=faceforward(N,-V,N);
  vec3 R=reflect(-V,N);
  float d=max(0.,dot(N,V)),r=length(vL.xy),a=atan(vL.y,vL.x);
  float f=pow(sat(1.-d),3.5);
  float grain=rand(gl_FragCoord.xy)-.5;
  float lathe=sin(r*1660.)*.017+sin(r*755.)*.016;
  float h=.52+.34*N.y-.17*N.x+.13*N.z;
  float l=pow(max(dot(R,normalize(vec3(-.6,.86,.67))),0.),13.);
  float rib=.68+.27*cos(2.*a+.6)+.18*sin(5.*a)+.16*cos(8.*a);
  vec3 reflection=lightbox(R,.026+grain*.017);
  vec3 c=vec3(.05);
  #if INDEX == 0
   c=vec3(.021,.026,.034)+.067*h+.095*reflection+.042*f+.061*l;
  #elif INDEX == 1
   c=vec3(.215,.231,.249)+.13*h+.59*reflection+.22*l;
   c*=.76+.34*rib;
  #elif INDEX == 2
   c=vec3(.051,.055,.062)+.068*h+.21*reflection+.117*f+.055*l;
  #elif INDEX == 3
   c=vec3(1.,.265,.028)*(.81+.32*h)+.11*reflection+.06*f;
  #elif INDEX == 4
   c=vec3(.123,.135,.153)+.083*h+.401*reflection+.12*f+.099*l;
  #elif INDEX == 6
   c=vec3(.144,.197,.245)+.73*reflection+.42*f;
  #elif INDEX == 7
   c=vec3(.85,.43,.217)*(.45+.24*h+.61*reflection)+.23*f;
  #elif INDEX == 8
   c=vec3(.093,.134,.57)*(.7+.95*h)+.46*reflection+.17*f;
  #endif
  c+=vec3(.084,.11,.19)*f*(1.-h);
  c+=vec3(1.,.17,.014)*peak(vP.y,.0,.34)*power*.42*(.19+f+.37*h);
  c*=.75+.25*smoothstep(-1.5,1.3,vP.y);
  c*=.85+.25*sat(vP.z+.56);
  c+=focus*focus*(vec3(.08,.21,.68)*peak(vP.z,-2.4,2.2)+vec3(.46,.07,.015)*peak(vP.z,.98,1.4))*(.19+.79*f+r*.23);
  #ifdef USE_INSTANCING
   #if INDEX == 1 || INDEX == 2
     c=mix(c,vec3(.77,.80,.86)+.21*reflection+.04*N.z,smoothstep(6.65,7.,tour));
   #endif
  #endif
  c+=grain*.029+lathe*.43;
  gl_FragColor=vec4(c,1.);
 }`,{defines:{INDEX:k}})
}
// Nested curved coatings, internal reflected softboxes and a movable pupil.
export const crystal=shader(`
void main(){
 vec3 N=normalize(vN),V=normalize(cameraPosition-vP);N=faceforward(N,-V,N);
 vec3 R=reflect(-V,N);
 vec2 q=vL.xy/1.049;
 float r=length(q),theta=atan(q.y,q.x),f=pow(sat(1.-abs(dot(N,V))),2.4);
 vec2 eye=vEye.xy;
 vec2 u=q+.27*eye*(1.-r*r);
 float a=atan(u.y,u.x),t=length(u);
 float rad=.335+.047*sin(tm*.9)+.08*pulse-.145*focus;
 float facet=cos(mod(a+PI/11.+.14*tm,2.*PI/11.)-PI/11.);
 float gate=smoothstep(rad-.008,rad+.004,t*facet);
 float groove=fract(a*1.7507-t*.92+.24*tm);
 float blade=(.26+.47*groove+.27*sin(4.*a+3.*t))*band(.32,.76,t,.028);
 vec3 c=vec3(.009,.014,.037);
 c+=gate*blade*vec3(.052,.079,.15);
 c+=gate*.1*vec3(.21,.34,.6)*peak(t,.53,.15);
 c+=vec3(.08,.108,.21)*peak(t,rad+.016,.012);
 for(int i=0;i<5;i++){
   float j=float(i);float b=length(q+eye*(.063+j*.042)*(1.-r*.86));
   c+=vec3(.085,.124,.22)*peak(b,.54+j*.092,.002+.001*j)*(.57+.44*sin(2.*a+j));
   c+=vec3(.07,.065,.14)*peak(b,.555+j*.092,.008);
 }
 float back=sin(2.*a+1.8*t+.85+.35*eye.x);
 c+=vec3(.034,.174,.74)*peak(t,.689,.224)*sat(.52+.55*back);
 c+=vec3(.39,.027,.7)*peak(t,.764,.131)*sat(cos(a*2.+.55)+.1);
 c+=vec3(.08,.63,.97)*peak(t,.804,.067)*pow(sat(cos(a-2.26)),7.);
 c+=vec3(1.,.135,.021)*peak(t,.69,.133)*pow(sat(cos(a+.71)),11.);
 c+=vec3(.99,.52,.16)*peak(t,.741,.028)*pow(sat(cos(a+.59)),26.);
 c+=vec3(.022,.42,.53)*peak(t,.57,.08)*pow(sat(cos(a+2.7)),9.);
 c*=1.-smoothstep(.841,.979,r)*.93;
 vec2 h=q-.18*eye;
 float box=length(h-vec2(.44,-.73));
 c+=vec3(.59,.76,1.)*band(1.29,1.54,box,.044)*band(-.89,-.09,h.x,.07)*smoothstep(-.38,.71,h.y);
 c+=vec3(.7,.81,1.)*peak(box,1.57,.014)*band(-.74,-.21,h.x,.048);
 c+=vec3(.3,.16,.2)*peak(length(h+vec2(.37,.32)),.953,.056)*band(.17,.68,h.x,.074);
 c+=vec3(.07,.106,.18)*peak(length(h+vec2(.04,-.06)),.331,.036)*sat(h.y*2.);
 c+=lightbox(R,.018)*(.042+f*.24)+vec3(.23,.42,.73)*peak(r,.948,.006);
 c+=vec3(.67,.78,1.)*peak(r,.983,.007)*sat(.5+.5*sin(3.*theta));
 c+=vec3(1.,.27,.05)*power*peak(t,0.,.45);
 c+=.018*(rand(gl_FragCoord.xy)-.5);
 gl_FragColor=vec4(c,1.);
}`)
export const prism=shader(`
void main(){
 vec3 N=normalize(vN),V=normalize(cameraPosition-vP);N=faceforward(N,-V,N);
 float f=pow(1.-abs(dot(V,N)),2.);
 vec3 R=reflect(-V,N);
 vec3 hue=.5+.5*cos(6.28*(dot(V,N)*2.+vec3(.16,.48,.8)));
 vec3 c=.65*lightbox(R,.02)+.27*hue+.25;
 gl_FragColor=vec4(c,.22+.74*f);
}`,{transparent:true,depthWrite:false})
export const beam=shader(`
 void main(){
   float d=abs(tex.y-.5)*2.;
   float q=.57+.43*pow(.5+.5*sin(tex.x*41.-tm*8.),3.);
   gl_FragColor=vec4(mix(vec3(1.,.24,.01),vec3(1.,.98,.72),exp(-d*26.)),power*q*smoothstep(0.,.16,min(tex.x,1.-tex.x))*(exp(-d*4.8)+.85*exp(-d*39.)));
 }`,{transparent:true,depthWrite:false})
export function texture(size,paint){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=size
 const ctx=canvas.getContext('2d');ctx.scale(size/1024,size/1024);paint(ctx)
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
 return new T.MeshBasicMaterial({map:t,transparent:true,side:T.DoubleSide,depthWrite:false})
}
export function dial(c){
 c.translate(512,512)
 function arc(text,angle,r,sz,flip=false){
   c.save();c.rotate(angle*Math.PI/180)
   c.font='600 '+sz+'px Helvetica, Arial';c.textAlign='center';c.textBaseline='middle'
   const space=sz*.132,sign=flip?-1:1
   c.rotate(-sign*(c.measureText(text).width+space*text.length)/r/2)
   for(let s of text){
     const d=(c.measureText(s).width+space)*sign/r
     c.rotate(d/2);c.save();c.translate(0,-r);if(flip)c.rotate(Math.PI);c.fillText(s,0,0);c.restore();c.rotate(d/2)
   }
   c.restore()
 }
 for(let i=0;i<180;i++){
   c.save();c.rotate(i*Math.PI/90);c.fillStyle=i===0?'#ff5a18':'#aaa9a4'
   c.fillRect(-.8,-486,1.6,i%5===0?10:4);c.restore()
 }
 c.fillStyle='#f7f5ee'
 arc('MUN AWWAR'.replace(' ', '')+'    /    OPTICS',0,443,22)
 arc('AI  SYSTEMS     •     DELHI',180,443,19,true)
 arc('Ø  7 7',-89,445,19)
 arc('50 mm   1 : 1.4',90,444,19)
 for(let a of [51,132,229,308]){
  c.save();c.rotate(a*Math.PI/180);c.fillStyle='#ff530e';c.fillRect(-5,-458,10,26);c.restore()
 }
}
