import * as T from 'three'

// Render the opposite bank twice, with the second camera just below the
// surface. Displacing that image keeps a moving reflection on every fold.
export function water(renderer) {
  const make = (samples) => new T.WebGLRenderTarget(1, 1, { samples })
  const bank = make(renderer.capabilities.maxSamples >= 4 ? 4 : 0),
    mirror = make(0)
  const paper = new T.Color()
  const uniforms = {
    bank: { value: bank.texture },
    mirror: { value: mirror.texture },
    time: { value: 0 },
    day: { value: 0 },
    tint: { value: paper },
    aspect: { value: 1 },
    night: { value: 0 },
    sun: { value: new T.Vector2() },
    boat: { value: new T.Vector2() },
    pointer: { value: new T.Vector3(-2, -2, -100) },
    boatSize: { value: 0 },
    small: { value: 0 },
    horizon: { value: 0 },
    scroll: { value: 0 },
    flight: { value: 1 },
    crossing: { value: 0 },
  }
  const material = new T.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    transparent: true,
    vertexShader: `varying vec2 v;
   void main(){ v=uv;gl_Position=vec4(position.xy,0.,1.); }`,
    fragmentShader: `
   varying vec2 v;
   uniform sampler2D bank,mirror;
   uniform vec3 tint,pointer;
   uniform float time,day,aspect,night,boatSize,small,horizon,scroll,flight,crossing;
   uniform vec2 sun,boat;
   float hash(vec2 p){
     vec3 v=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
     v+=dot(v,v.yzx+33.33);
     return fract((v.x+v.y)*v.z);
   }
   float noise(vec2 p){
     vec2 q=floor(p),b=fract(p);
     b=b*b*(3.-2.*b);
     return mix(mix(hash(q),hash(q+vec2(1.,0.)),b.x),mix(hash(q+vec2(0.,1.)),hash(q+1.),b.x),b.y);
   }
   float ring(vec2 p,float age){
     float r=length(p);
     float band=(r-age*.15)*220.;
     return sin(band)*exp(-abs(band)*.106)*(1.-smoothstep(0.,2.85,age))*smoothstep(0.,.14,age);
   }
   vec3 readInk(vec4 c,vec3 bg){
     return mix(bg,pow(max(vec3(0.),c.rgb/max(c.a,.001)),vec3(.4545)),c.a);
   }
   void main(){
     vec2 p=vec2(v.x*aspect,v.y);
     vec2 s=sun*vec2(aspect,1.);
     float dist=length(p-s);
     vec3 haze=mix(vec3(1.,.74,.46),vec3(1.,.894,.702),day);
     haze=mix(haze,vec3(.71,.38,.48),night);
     vec3 high=mix(vec3(1.,.585,.365),vec3(.37,.736,.832),day);
     high=mix(high,vec3(.078,.104,.246),night);
     vec3 sky=mix(haze,high,smoothstep(.42,1.03,v.y));
     vec2 cloud=vec2(p.x+.18*scroll+.01*time,p.y*6.);
     float cloudLight=smoothstep(.56,.94,noise(cloud*2.)*.62+noise(cloud*4.)*.28+noise(cloud*9.)*.1);
     sky+=cloudLight*vec3(.16,.14,.11)*(1.-.66*night);
     sky+=exp(-7.*dist)*vec3(.32,.239,.097);
     float star=hash(floor(p*352.));
     sky+=smoothstep(.9982,.99999,star)*night*(.43+.18*sin(1.22*time+star*318722.))*smoothstep(.45,.84,v.y);
     float sunSize=mix(.099,.062,night);
     sky=mix(sky,vec3(1.,.973,.778),1.-smoothstep(sunSize-.001,sunSize+.001,dist));
     vec3 c=sky;
     if(v.y<horizon+.16){
       vec2 w=vec2(p.x+scroll*1.8,p.y);
       float depth=clamp((horizon-v.y)*2.7,0.,1.);
       float wave=noise(w*vec2(19.,158.)+vec2(.29,-.31)*time);
       float chop=noise(w*vec2(45.,341.)-vec2(.45,.23)*time);
       float a=(wave-.5)*.79+(chop-.5)*.45;
       vec2 local=(v-boat)*vec2(aspect,3.3);

       float u=fract(time*.42);
       float pulse=ring(local,u*2.68)+ring(local,(u+1.)*2.68);
       float drop=ring((v-pointer.xy)*vec2(aspect,3.3),time-pointer.z);
       float breeze=(pulse*boatSize+drop)*.009;
       vec2 q=vec2(v.x+a*.026/aspect,1.-v.y+a*(.021+.081*depth)+breeze);
       float sep=abs(p.x-s.x+.09*a);
       vec3 deep=mix(vec3(.237,.56,.618),vec3(.108,.143,.286),night);
       vec3 base=mix(haze,deep,.49+.45*depth+.08*a);
       vec3 refl=readInk(texture2D(mirror,q),mix(haze,high,depth));
       c=mix(base,refl,.79-.39*depth+.13*a);
       c+=a*.086+vec3(.12,.137,.126)*smoothstep(.235,.492,a);
       c+=vec3(1.,.79,.36)*(.32*exp(-11.*sep)+.93*smoothstep(.66,.92,wave)*exp(-5.*sep))*(.68-.36*day);
       c+=vec3(.66,.63,.46)*(smoothstep(.91,.985,chop)+.49*smoothstep(.43,.569,a));
       c+=vec3(.96,.84,.56)*(breeze*31.+max(0.,breeze)*9.);
       c-=vec3(.27,.178,.075)*exp(-length(local*vec2(11.,24.)))*boatSize;
       c=mix(c,sky,smoothstep(horizon+.024,horizon+.159,v.y));
     }
     c=readInk(texture2D(bank,v),c);
     c=mix(c,vec3(1.,.66,.338),.045*(1.-night));
     float wash=1.-smoothstep(.342,.593,v.x+.024*(noise(p*2.)-.5));
     if(small>.5) wash=1.-smoothstep(.0,.14,v.y);
     if(small<.5){
       wash*=1.-.961*smoothstep(.325,.909,crossing);
       wash=max(wash,.72*smoothstep(.845,1.,v.y));
       wash=max(wash,(1.-smoothstep(.29,.566,v.x))*(1.-smoothstep(.076,.18,v.y))*.89);
     }
     c=mix(c,tint,clamp(wash+(1.-flight)*.16,0.,1.));
     float grain=hash(gl_FragCoord.xy);
     gl_FragColor=vec4(c+(grain-.5)*.036,flight);
   }`,
  })
  const scene = new T.Scene(),
    cam = new T.Camera()
  const frame = new T.Mesh(new T.PlaneGeometry(2, 2), material)
  frame.frustumCulled = false
  scene.add(frame)
  return {
    ripple(x, y, time) {
      uniforms.pointer.value.set(x, y, time)
    },
    render(world, camera, reflection, w, h, args) {
      // Keep the attachments allocated while the phone viewport expands
      // between landings. Only the final composite changes size.
      const targetHeight = innerHeight * (args.small ? 0.618 : 1)
      const ratio = Math.min(renderer.getPixelRatio(), Math.sqrt(1710000 / (w * targetHeight)))
      const W = Math.round(w * ratio),
        H = Math.round(targetHeight * ratio)
      bank.setSize(W, H)
      mirror.setSize(Math.round(W * 0.62), Math.round(H * 0.6))
      renderer.setRenderTarget(bank)
      renderer.clear()
      renderer.render(world, camera)
      renderer.setRenderTarget(mirror)
      renderer.clear()
      renderer.render(world, reflection)
      renderer.setRenderTarget(null)
      for (const key of Object.keys(args)) uniforms[key].value = args[key]
      renderer.setViewport(0, innerHeight - h, w, h)
      renderer.render(scene, cam)
    },
  }
}
