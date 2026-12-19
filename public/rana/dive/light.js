import * as T from 'three'
export const filmTime={value:0},clock={value:0},depth={value:0},mirror={value:null},resolution={value:new T.Vector2()},hit={value:0}
const common={filmTime,tm:clock,wet:depth,refl:mirror,res:resolution,hit}
const noise=`
float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float fb(vec2 p){
 vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);
}
float net(vec2 p){
 p=mat2(.8,.6,-.6,.8)*p;
 p+=.45*sin(2.32*p.yx+tm*.52)+.26*sin(3.6*p+tm*.38);
 float r=abs(sin(p.x+tm*.24)+cos(p.y-tm*.26)+.52*sin(1.8*p.x-p.y+tm*.63));
 return .35/(.31+80.*r*r);
}
vec3 sea(vec3 d){
 float h=clamp(d.y*.87+.44,0.,1.);
 vec3 col=mix(vec3(.001,.009,.038),vec3(.002,.17,.26),h*h);
 return col+vec3(.018,.23,.29)*pow(max(0.,dot(d,normalize(vec3(-.45,.54,-.87)))),5.);
}
`
export function shader(v,f,extra={},args={}){
 return new T.ShaderMaterial({uniforms:{...common,...extra},vertexShader:'uniform float tm,wet,hit,filmTime;\n'+v,fragmentShader:'uniform float tm,wet,hit,filmTime;uniform sampler2D refl;uniform vec2 res;\n'+noise+f,...args})
}
export const sky=shader(`varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}`,
`varying vec3 d;
void main(){
 vec3 ray=normalize(d);
 vec3 moon=normalize(vec3(.99,.182,.154));float r=length(ray-moon);
 vec2 uv=ray.xz/(max(.035,ray.y+.08));
 vec2 p=uv*.9+tm*.005;
 float m=fb(p)*.55+fb(p*2.1)*.3+fb(p*4.6)*.17+fb(p*10.)*.09;
 vec3 cloud=mix(vec3(.07,.09,.27),vec3(.67,.19,.25),smoothstep(.48,.78,m));
 vec3 air=mix(vec3(.005,.013,.085),vec3(.04,.17,.47),exp(-max(0.,ray.y)*4.3));
 air+=vec3(.43,.133,.06)*exp(-14.*abs(ray.y));
 air=mix(air,cloud,.64*smoothstep(.44,.73,m)*smoothstep(.08,.13,r));
 air+=vec3(.48,.74,1.)*(.004/(.005+r*r)+2.*(1.-smoothstep(.034,.036,r))*(.69+.39*fb(ray.xy*160.)));
 vec2 star=uv*32.;
 air+=smoothstep(.97,1.,hash(floor(star)))*(1.-smoothstep(.0,.12,length(fract(star)-.5)))*.68;
 gl_FragColor=vec4(mix(air,sea(ray),wet),1.);
}`,{},{side:T.BackSide,depthWrite:false})
const baseVert=`
 varying vec3 w,n,al,local;
 uniform vec3 pigment;
 void main(){
 vec3 pos=position;local=pos;
 #ifdef GRASS
 pos.x+=.18*pos.y*sin(tm*1.43+pos.y*1.33+modelMatrix[3].x);
 #endif
 vec4 world=modelMatrix*vec4(pos,1.);w=world.xyz;
 n=normalize(vec3(vec4(normalMatrix*normal,0.)*viewMatrix));
 al=pigment;
 #ifdef USE_COLOR
 al*=color.rgb;
 #endif
 gl_Position=projectionMatrix*viewMatrix*world;
 }`
const lit=`
 varying vec3 w,n,al,local;
 uniform float kind;
 void main(){
 vec3 N=normalize(n),V=normalize(cameraPosition-w);
 N=faceforward(N,-V,N);
 vec3 L=normalize(vec3(-.52,.85,.36));
 float D=length(cameraPosition-w), rim=pow(1.-max(0.,dot(N,V)),3.);
 vec3 A=al;
 float gold=step(.38,A.r)*step(A.b*.95,A.g);
 float fleck=hash(floor(local.xy*330.+local.z*163.));
 if(kind==1.){
    float q=fb(local.xz*35.+local.y*18.);
    A*=vec3(.57,.74,.45)*(.72+.52*q);
    A+=smoothstep(.82,.88,q)*vec3(.43,.28,.025);
 }
 if(kind==2.){
    A*=.77+.23*fleck+.21*fb(w.xy*12.);
    if(w.y>0.) A=mix(A,vec3(A.b*.97,A.g*.49,A.r*.62),1.-gold);
 }
 float diffuse=.19+.77*max(0.,dot(N,L))+.28*max(0.,N.y);
 float lobe=max(0.,dot(N,normalize(V+L)));
 float shine=pow(lobe,35.)*.47+pow(lobe,168.)*2.3;
 float back=max(0.,dot(N,normalize(vec3(.47,.32,-.86))));
 vec3 col=A*(diffuse*vec3(1.,1.,1.12)+vec3(.16,.22,.36)*max(0.,-N.x));
 col+=A*vec3(1.,.47,.08)*back*.9;
 col+=vec3(.24,.61,1.)*rim*.24;
 if(kind==2.){
   col*=.68+.43*fb(w.xy*2.);
   if(gold>.5) col+=vec3(1.,.52,.067)*(.21+pow(.5+.5*sin(13.*N.y+3.*N.z+2.*V.x),6.)*1.2);
   else col+=vec3(.035,.13,.21)*max(0.,N.y);
 }
 if(kind==1.||kind==4.){
   col+=vec3(.41,.88,1.)*rim*.29+vec3(1.,.6,.04)*pow(back,5.)*.82;
   col+=vec3(.28,.44,.21)*smoothstep(.984,1.,fleck)*diffuse;
 }
 if(kind==4.)col=A*.89+rim*vec3(.05,.28,.56);
 col+=shine*(kind==2.?.19:kind==0.?.12:.65);
 if(kind==3.) col=A*3.;
 if(kind==5.) col=A*(.26+.72*diffuse);
 if(kind==6.) col=A*(1.03+.46*diffuse)+rim*vec3(.52,.22,.24);
 if(w.y<.035){
   float caustic=net(w.xz*3.+w.y*vec2(1.2,1.8));
   col*=vec3(.76,1.03,1.14)*(.84+.38*caustic);
   col+=vec3(.075,.26,.25)*caustic*(.28+.72*max(0.,N.y));
 }
 float curtain=wet*(1.-smoothstep(9.60,12.55,filmTime));
 float mist=1.-exp(-max(0.,D-2.5)*mix(.016,.042+curtain*.36,wet));
 if(w.y>0.&&kind==2.)mist*=.59;
 if(w.y<0.&&kind==2.){
   float tile=mod(-w.z-10.13,6.67)-3.335;
   float dist=length(vec3(abs(w.x)-2.18,w.y+5.38,tile+.68));
   col*=.56+.37*smoothstep(-8.,-2.,w.y);
   col+=vec3(1.,.34,.027)*1.13/(.68+dist*dist)*(.42+gold);
   if(gold>.5)col*=vec3(1.21,.83,.51);
 }
 if(kind==1.||kind==4.)mist*=.34;
 if(kind==1.&&A.r>.3&&A.g>.14&&w.y>-.3) col*=vec3(1.22,1.14,1.);
 if(w.y<0.&&kind==2.) {
   float change=.5+.5*cos((w.z+13.5)*.46);
   if(gold<.5)col*=mix(vec3(.32,1.57,.97),vec3(.96,.85,1.03),change);
   col*=.75+.25*change;
 }
 if(kind==5.&&w.y<-.4)mist*=.66;
 col=mix(col,mix(vec3(.011,.035,.114),sea(-V)*.91,wet),mist);
 gl_FragColor=vec4(col,1.);
 }`
const mats=new Map()
export function material(c,kind=0,vertexColors=false,grass=false){
 let id=[c,kind,vertexColors,grass].join(':')
 if(!mats.has(id))mats.set(id,shader(baseVert,lit,{pigment:{value:new T.Color(c)},kind:{value:kind}},{vertexColors,side:T.DoubleSide,defines:grass?{GRASS:1}:{}}))
 return mats.get(id)
}
export const water=shader(`
 varying vec3 w;
 void main(){
 w=position;w.y+=.017*sin(w.x*3.+tm)*sin(w.z*2.1+tm*.66)+.008*sin(8.*w.z+tm*2.);
 float r=length(w.xz-vec2(0.,-2.24));
 w.y+=hit*.12*sin(17.*r-tm*7.)*exp(-r*1.3);
 gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
 }`,`varying vec3 w;void main(){
 vec3 V=normalize(cameraPosition-w);
 vec2 p=w.xz;
 vec2 t=p*vec2(2.4,5.2)+vec2(-.16,.32)*tm;
 float a=fb(t)*.48+fb(t*2.5+tm*.28)*.25+fb(t*6.-tm*.7)*.1;
 vec2 shift=vec2(a-.43,fb(t+1.8)-.55);
 float r=length(p-vec2(0.,-2.24));
 float wave=length(p-vec2(.52,-1.37));
 float gap=wave-.85-.67*filmTime;float gold=exp(-gap*gap*1600.);
 float ripple=sin(r*29.-tm*7.)*hit*exp(-r*.9);
 shift+=ripple*.71;
 vec2 uv=gl_FragCoord.xy/res;
 vec3 reflection=texture2D(refl,vec2(uv.x,1.-uv.y)+shift*vec2(.026,.074)).rgb;
 vec3 c=reflection*.68+vec3(.002,.025,.045)+vec3(.08,.27,.44)*smoothstep(.58,.84,a);
 c+=vec3(.56,.84,1.)*smoothstep(.64,.8,a)*(.15+max(0.,dot(-V,vec3(.88,0.,.4))));
 float f=net(p*3.6);
 vec3 under=sea(-V)*(.82+a*.55)+vec3(.035,.34,.32)*f;
 under+=vec3(.07,.21,.19)*smoothstep(.51,.68,a);
 c+=vec3(1.,.46,.05)*gold*(1.-smoothstep(1.,2.4,filmTime));
 under=mix(under,sea(-V),smoothstep(12.,49.,length(cameraPosition-w)));
 gl_FragColor=vec4(mix(c,under,wet),1.-.54*smoothstep(.0,.4,wet)*(1.-smoothstep(.6,1.,wet)));
 }`,{},{side:T.DoubleSide,transparent:true})
// Half-resolution glow with separable blur and a final film pass.
export function finish(renderer){
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,0,2)
 const type=renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType
 const tex=()=>new T.WebGLRenderTarget(1,1,{type})
 const original=tex(),a=tex(),b=tex(),ref=tex()
 original.depthTexture=new T.DepthTexture(1,1)
 mirror.value=ref.texture
 const vs='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}'
 const quad=new T.Mesh(new T.PlaneGeometry(2,2));quad.frustumCulled=false;scene.add(quad)
 const blur=shader(vs,`varying vec2 v; uniform sampler2D src;uniform vec2 delta;uniform bool cutoff;
 void main(){vec3 rgb=vec3(0.);float tot=0.;
 for(int i=-6;i<=6;i++){
 float g=exp(-.064*float(i*i));vec3 k=texture2D(src,v+float(i)*delta).rgb;
 rgb+=g*(cutoff?max(k-vec3(.77),vec3(0.)):k);tot+=g;}
 gl_FragColor=vec4(rgb/tot,1.);
 }`,{src:{value:null},delta:{value:new T.Vector2()},cutoff:{value:true}})
 const grade=shader(vs,`varying vec2 v; uniform sampler2D src,glow,zbuf;uniform float plunge;
 float dist(vec2 uv){return .035/(1.-texture2D(zbuf,uv).x*(1.-.035/95.));}
 float occlusion(vec2 uv,float d){
   float q=0.;
   for(int i=0;i<12;i++){
     float t=float(i)+.5;
     vec2 a=vec2(sin(t*2.4),cos(t*2.4))*(.0008+.0023*t)*vec2(res.y/res.x,1.);
     float diff=(d-dist(uv+a))/d;
     q+=smoothstep(.005,.035,diff)*(1.-smoothstep(.05,.25,diff));
   }
   return 1.-q*.068;
 }
 void main(){
 vec2 u=v;float e=length(u-.5);
 u+=plunge*.009*vec2(sin(41.*u.y+tm*19.),cos(37.*u.x+tm*15.))+.00094*wet*sin(21.*u.yx+tm*1.6);
 float d=dist(u);
 vec3 c=texture2D(src,u).rgb*occlusion(u,d)+texture2D(glow,u).rgb*.54;
 float s=u.x+.35*u.y+.018*sin(tm*.45+u.y*2.);
 float ray=fb(vec2(s*18.+tm*.23,3.))*fb(vec2(s*36.-tm*.12,2.));
 c+=vec3(.046,.26,.3)*pow(ray,1.67)*wet*(u.y+.15)*smoothstep(1.,6.,d);
 c+=plunge*vec3(.08,.21,.21);
 c*=.81-.61*e*e;
 c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);
 c=pow(c,vec3(.51));
 c=mix(vec3(dot(c,vec3(.25,.59,.16))),c,1.17);
 c+=.023*(hash(gl_FragCoord.xy+fract(tm)*379.)-.5);
 gl_FragColor=vec4(c,1.);
 }`,{src:{value:original.texture},glow:{value:b.texture},zbuf:{value:original.depthTexture},plunge:{value:0}})
 function draw(s,c,target){renderer.setRenderTarget(target);renderer.render(s,c)}
 return {resize(w,h){resolution.value.set(w,h);original.setSize(w,h);for(const x of [a,b,ref])x.setSize(Math.ceil(w/2),Math.ceil(h/2))},
 render(world,camera,refCam,plane,plunge){
   if(depth.value<.995){
    plane.visible=false;draw(world,refCam,ref);plane.visible=true
   }
   draw(world,camera,original)
   quad.material=blur;let f=blur.uniforms
   f.src.value=original.texture;f.delta.value.set(1.4/a.width,0);f.cutoff.value=true;draw(scene,cam,a)
   f.src.value=a.texture;f.delta.value.set(0,1.4/a.height);f.cutoff.value=false;draw(scene,cam,b)
   quad.material=grade;grade.uniforms.plunge.value=plunge;draw(scene,cam,null)
 }}
}
