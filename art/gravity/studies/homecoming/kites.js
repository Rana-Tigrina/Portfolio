// Static folded paper and ribbon topology. Only the camera and flight
// parameters change each frame. All 22 kites share a single draw call.
import * as T from 'three'
import { ease, clamp, stops } from '../../motion.js'
const count = 22,
  segments = 36,
  stride = 18 + 6 * segments
const colors = ['#fff1c6', '#0a8586', '#b41a51', '#ffcc65', '#083351', '#fa6a51', '#69e0cc'].map(
  (c) => new T.Color(c),
)
const inks = [
  [0, 2, 1, 4],
  [3, 2, 5, 0],
  [6, 1, 4, 0],
]
const tips = [
  [0, 1, 0],
  [-0.86, 0.13, -1],
  [0, -1, 0],
  [0.86, 0.13, -1],
  [0, 0.1, 0.18],
  [-0.21, -1.24, -0.02],
  [0.21, -1.24, -0.02],
  [0, -1.14, 0.02],
]
export function kiteFlight(scene) {
  const geometry = new T.BufferGeometry()
  const vertices = [],
    palette = [],
    params = []
  for (let i = 0; i < count; i++) {
    const emit = (index, ink, k = 0, side = 0) => {
      vertices.push(...tips[index])
      const { r, g, b } = colors[ink]
      palette.push(r, g, b)
      params.push(i, k, side)
    }
    for (let f = 0; f < 4; f++) {
      const ink = inks[i % 3][f]
      emit(f, ink)
      emit((f + 1) % 4, ink)
      emit(4, ink)
    }
    for (const j of [5, 6]) for (const n of [2, j, 7]) emit(n, j - 3)
    for (let n = 1; n <= segments; n++) {
      const ink = i === 0 ? (n % 9 < 2 ? 0 : 2) : [3, 0, 6][i % 3]
      const a = (n - 1) / segments,
        b = n / segments
      emit(7, ink, a, -1)
      emit(7, ink, a, 1)
      emit(7, ink, b, -1)
      emit(7, ink, b, -1)
      emit(7, ink, a, 1)
      emit(7, ink, b, 1)
    }
  }
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('pigment', new T.Float32BufferAttribute(palette, 3))
  geometry.setAttribute('ribbon', new T.Float32BufferAttribute(params, 3))
  const lens = new T.Vector4(),
    route = new T.Vector4(),
    breeze = new T.Vector2()
  const material = new T.ShaderMaterial({
    uniforms: { lens: { value: lens }, route: { value: route }, breeze: { value: breeze } },
    side: T.DoubleSide,
    vertexShader: `
    attribute vec3 pigment,ribbon;
    varying vec3 ink;
    uniform vec4 lens,route;
    uniform vec2 breeze;
    mat2 rotate2(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
    void main(){
      ink=pigment;
      float i=ribbon.x,k=ribbon.y,u=route.x,bank=route.y,j=route.z,strength=route.w;
      float width=lens.x,offset=i*2.39996,t=breeze.x;
      bool lead=i<.5;
      float angle=bank*((u-.5)*7.8+.44)+offset;
      float depth=lead?3.3:4.7+1.65*(1.+cos(offset+u*4.))+i*.247;
      float dist=depth*lens.y;
      float radius=lead?.45:.33+.48*(i/22.);
      vec2 origin=radius*vec2(width*sin(angle),cos(angle))+vec2(0.,.08*sin(2.*angle+j));
      float size=dist*strength*min(1.,width*1.17)*(lead?.183:.032+.045*(.5+.5*cos(i*4.)));
      vec3 p=position;
      if(p.z<-.5)p.z=-.24-.13*sin(4.*t+angle);
      // Same ZXY Euler order as the paper models.
      p.zx=rotate2(.65*sin(angle*1.8+.21*t))*p.zx;
      p.yz=rotate2(.25+.39*sin(angle+i))*p.yz;
      p.xy=rotate2(1.57079633-angle+(bank>0.?3.14159265:0.))*p.xy;
      p=p*size+vec3((origin+lens.zw)*dist,-depth);
      if(ribbon.z!=0.){
        float a=angle-bank*k*(lead?1.64:.92)*(1.+.26*breeze.y);
        vec2 dir=vec2(sin(a),cos(a));
        float flutter=sin(11.*k-3.4*t+offset)*size*.19*k;
        p.xy+=dist*radius*vec2(width,1.)*(dir-vec2(sin(angle),cos(angle)))*strength;
        p.xy+=vec2(1.,.4)*flutter+ribbon.z*(1.-k)*size*(lead?.044:.061)*dir;
        p.z-=k*size*1.3;
      }
      gl_Position=projectionMatrix*vec4(p,1.);
    }`,
    fragmentShader: `varying vec3 ink;void main(){gl_FragColor=vec4(ink,1.);}`,
  })
  const flock = new T.Mesh(geometry, material)
  flock.frustumCulled = false
  scene.add(flock)
  return (s, cam, t, speed) => {
    const j = stops.findIndex((x) => x > s.progress)
    flock.visible = j > 0 && s.center > 0.002
    if (!flock.visible) return
    const u = clamp((s.progress - stops[j - 1]) / (stops[j] - stops[j - 1]))
    const limit = j === 1 || j === stops.length - 1 ? count : j === 5 ? 1 : j >= 6 ? 5 : 9
    geometry.setDrawRange(0, limit * stride)
    lens.set(
      Math.min(1.55, cam.aspect),
      Math.tan((cam.fov * Math.PI) / 360),
      cam.projectionMatrix.elements[8] * cam.aspect,
      cam.projectionMatrix.elements[9],
    )
    route.set(u, j % 2 ? 1 : -1, j, ease(0, 0.89, s.center))
    breeze.set(t, speed)
  }
}
