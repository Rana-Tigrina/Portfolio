varying vec2 v;
uniform sampler2D city;
uniform float aspect,clockT,roll,river,flight,blast,nightfall,focus,atGate,portrait,settle;
uniform float pulse,memory,patchLight,surge;
uniform vec2 origin;
float hash(vec2 p){
  vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
float noise(vec2 p){
  vec2 a=floor(p),b=fract(p);
  b=b*b*(3.-2.*b);
  return mix(mix(hash(a),hash(a+vec2(1.,0.)),b.x),mix(hash(a+vec2(0.,1.)),hash(a+1.),b.x),b.y);
}
vec3 paint(vec4 town,vec3 under){
  return mix(under,pow(max(vec3(0.),town.rgb/max(.001,town.a)),vec3(.45454)),min(1.,town.a));
}
vec3 sky(vec2 q,float dark){
  float y=q.y;
  float n=noise(q*vec2(3.4,6.)+clockT*.012);
  vec3 apricot=mix(vec3(1.,.50,.344),vec3(1.,.85,.622),smoothstep(-.21,.285,y+.065*n));
  apricot=mix(apricot,vec3(.526,.60,.819),smoothstep(.20,.755,y+.08*n));
  vec3 dusk=mix(vec3(.584,.255,.46),vec3(.056,.091,.245),smoothstep(0.,.456,y+.083*n));
  vec3 col=mix(apricot,dusk,dark);
  float haze=noise(q*vec2(3.9,10.)-vec2(.011*clockT,0.))*.65+noise(q*vec2(13.,28.)+.04*clockT)*.19+.16*n;
  col+=vec3(1.,.866,.666)*smoothstep(.525,.745,haze)*.168*(1.-.74*dark);
  vec2 orb=q-vec2(mix(.097,.216,river)*(1.-.39*portrait),mix(.147,mix(.379,.269,portrait),river));
  float rad=mix(.258,.124,river);
  rad*=1.-portrait*.32;
  float d=length(orb);
  float disc=1.-smoothstep(rad-.001,rad+.001,d);
  float moon=smoothstep(.81*rad,.84*rad,length(orb-vec2(.027,.033)));
  disc*=mix(1.,moon,dark);
  col+=mix(vec3(.37,.156,.042),vec3(.122,.175,.247),dark)*exp(-5.*d);
  col=mix(col,mix(mix(vec3(1.,.657,.164),vec3(1.,.964,.725),smoothstep(-rad,rad,orb.y)),vec3(1.,.976,.779),dark),disc);
  if(pulse<1. && memory<1. && patchLight<1.) for(int j=0;j<3;j++){
    float i=float(j);
    vec2 f=q*vec2(3.55,8.)+vec2(i*4.1+.009*clockT,0.);
    float h=noise(f)*.82+.15*noise(f*3.)+.09*noise(f*8.1);
    float level=.10+.14*i-.27*river;
    float edge=y+level-(h-.4)*.173;
    vec3 cloud=mix(vec3(1.,.714,.528),vec3(1.,.916,.76),smoothstep(-.082,0.,edge));
    col=mix(col,cloud,(.63-.48*dark)*(1.-smoothstep(-.022,.012,edge)));
  }
  if(pulse>0.){
    vec3 amber=mix(vec3(.99,.354,.18),vec3(1.,.799,.416),smoothstep(-.44,.31,y+.16*haze));
    amber=mix(amber,vec3(.318,.47,.732),smoothstep(.12,.63,y+.17*n));
    amber=mix(amber,vec3(1.,.951,.717),1.-smoothstep(.302,.306,length(q-vec2(.088,.065))));
    float bank=smoothstep(.535,.735,haze+.092*sin(q.y*41.+n*1.56));
    amber=mix(amber,vec3(1.,.848,.633),.68*bank);
    col=mix(col,amber,pulse);
  }
  if(memory>0.){
    vec3 aqua=mix(vec3(.041,.438,.56),vec3(.713,.972,.884),smoothstep(-.57,.32,y+.18*haze));
    float band=length(q*vec2(.72,1.))+.043*sin(q.x*9.+clockT*.63+n*1.5);
    aqua+=vec3(.15,.16,.094)*(cos(102.*band-clockT*.49)*.5+.5)*smoothstep(.17,.56,band);
    aqua=mix(aqua,vec3(.97,1.,.81),.68*(1.-smoothstep(.24,.25,length(q))));
    col=mix(col,aqua,memory);
  }
  if(patchLight>0.){
    float radius=length(q);
    vec3 purple=mix(vec3(.515,.281,.813),vec3(.066,.049,.212),smoothstep(.11,.74,radius+.107*haze));
    purple+=vec3(.44,.127,.279)*exp(-7.*abs(y+.267+.067*n));
    purple+=vec3(.35,.18,.057)*exp(-158.*abs(radius-.349));
    col=mix(col,purple,patchLight);
  }
  float sparkle=hash(floor(q*224.));
  col+=smoothstep(.995,1.,sparkle)*(.71+.27*sin(clockT*2.14+sparkle*15452.))*(dark+patchLight);
  return col;
}
void main(){
  vec2 asp=vec2(aspect,1.);
  vec2 p=(v-origin)*asp;
  float a=cos(roll),b=sin(roll);
  mat2 inv=mat2(a,-b,b,a),fwd=mat2(a,b,-b,a);
  vec2 q=inv*p;
  float y=q.y;
  float ay=abs(y);
  float dark=step(y,0.)*river;
  vec3 color=sky(mix(q,-q,dark),dark);
  float dist=length(p);
  float swell=sin((dist-1.24*blast)*53.)*exp(-15.*abs(dist-.72*blast))*blast*(1.-blast);
  vec4 model;
  if(river<=.001){
    model=texture2D(city,v+p*.092*swell/asp);
    color=paint(model,color);
  }else{
  float ocean=noise(q*vec2(16.,191.)+clockT*vec2(.25,-.4));
  float ripple=(ocean-.5)+.46*(noise(q*vec2(42.,430.)-clockT*.63)-.5);
  float below=1.-smoothstep(-.028,.006,p.y);
  float fade=1.-smoothstep(.21,.68,sin(roll));
  float pane=(1.-smoothstep(.014,.125,ay))*river;
  float wet=river*max(below*fade,.30*pane);
  vec2 off=fwd*vec2(.0065,.009)*ripple*wet;
  vec2 uv=v+(off+p*.092*swell)/asp;
  model=texture2D(city,uv);
  color=paint(model,color);

    vec2 mirror=vec2(q.x+.018*ripple,-y+.027*ripple);
    vec4 ref=texture2D(city,origin+fwd*mirror/asp);
    vec3 surf=mix(vec3(.13,.136,.36),vec3(.99,.493,.29),smoothstep(-.073,.073,y));
    vec3 gleam=mix(vec3(1.,.713,.31),vec3(.46,.92,1.),nightfall);
    float axis=exp(-6.*abs(q.x+.047*ripple));
    vec3 water=paint(ref,surf)+ripple*.19;
    float foam=smoothstep(.31,.63,ripple);
    color=mix(color,water,.49*pane*(1.-smoothstep(.005,.083,ay)));
    color+=gleam*river*(.49*foam*(.13+.87*axis)*(pane+.36*wet)+.77*exp(-ay*247.)+.19*axis*pane);
    color=mix(color,mix(vec3(.067,.143,.318),vec3(.32,.163,.341),nightfall),.13*wet);
  }
  float tunnel=clamp(focus+.69*flight,0.,1.);
  vec3 space=mix(vec3(.111,.035,.132),vec3(.022,.028,.09),focus);
  color=mix(color,space,tunnel*(1.-min(model.a,1.))*.94);
  color+=exp(-8.*dist)*tunnel*vec3(1.,.36,.05)*.86;
  color+=vec3(1.,.715,.32)*max(0.,swell)*1.66;
  float shade=mix(1.-smoothstep(.204,.583,v.x),smoothstep(.554,.756,v.y),portrait);
  float tight=(1.-portrait)*(1.-smoothstep(1.,1.48,aspect));
  float mask=max(shade*max(atGate,settle),tight*atGate*(1.-smoothstep(.38,.554,v.x)));
  vec3 paper=vec3(1.,.949,.852);
  vec3 ink=vec3(.055,.075,.178);
  paper=mix(paper,vec3(.832,.962,.925),memory);
  paper=mix(paper,vec3(.091,.064,.195),patchLight);
  color=mix(color,mix(paper,ink,nightfall),mask*.99);
  float bottom=1.-smoothstep(0.,.152,v.y);
  color=mix(color,mix(paper,ink,nightfall),.68*bottom*atGate);
  color=mix(color,vec3(1.,.93,.76),bottom*surge*.52);
  color=mix(color,mix(paper,ink,nightfall),bottom*atGate*.54);
  // Keep the controls readable above the reflected sun or moon.
  float scrim=portrait*settle*(1.-smoothstep(.016,.158,v.y));
  color=mix(color,mix(ink,paper,nightfall),.84*scrim);
  float transfer=smoothstep(.40,.62,flight+focus);
  color=mix(color,vec3(.092,.041,.117),.25*bottom*transfer);
  color*=1.-.125*dot(v-.5,v-.5);
  gl_FragColor=vec4(color+(hash(gl_FragCoord.xy)-.5)*.033,1.);
}
