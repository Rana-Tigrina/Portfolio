import * as T from 'three'
import { group, mesh, TAU, sin, cos, PI } from './craft.js'
import { random, ease } from './motion.js'

// A pair of ribbons peel off the water plane. The same sky highlights run
// across the crests and the suspended spray as the bank becomes vertical.
const waterLight = `
  varying vec3 n,eye;
  void main(){
    vec3 N=normalize(n), E=normalize(eye);
    float rim=pow(1.-abs(dot(N,E)),2.4);
    vec3 ray=reflect(-E,N);
    vec3 c=mix(vec3(.056,.176,.412),vec3(.28,.91,.94),smoothstep(-.86,.8,ray.y));
    c+=vec3(1.,.51,.18)*smoothstep(.6,.91,-ray.x);
    c+=vec3(1.,.9,.7)*pow(max(dot(ray,normalize(vec3(-.53,.62,.62))),0.),11.);
    c+=vec3(.94,1.,1.)*pow(max(dot(ray,normalize(vec3(.79,.2,.7))),0.),55.);
    gl_FragColor=vec4(c+rim*.82,.39+.5*rim+.21*smoothstep(.35,1.,ray.y));
  }
`
export function riverBreak(scene) {
  const body = group(scene),
    count = 714,
    rand = random(871)
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fragmentShader: waterLight,
    vertexShader: `
      varying vec3 n,eye;
      void main(){
        vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);
        n=normalMatrix*mat3(instanceMatrix)*normal;
        eye=-p.xyz;
        gl_Position=projectionMatrix*p;
      }`,
  })
  const spray = new T.InstancedMesh(new T.SphereGeometry(1, 10, 7), mat, count)
  spray.frustumCulled = false
  spray.instanceMatrix.setUsage(T.DynamicDrawUsage)
  body.add(spray)
  const seeds = Array.from({ length: count }, () => ({
    a: TAU * rand(),
    x: (rand() - 0.5) * 27,
    y: (rand() - 0.5) * 13,
    z: (rand() - 0.32) * 17,
    b: rand(),
  }))
  const obj = new T.Object3D()
  const strips = [1, -1].map((sign) => {
    const uniform = { clock: { value: 0 }, force: { value: 0 }, sign: { value: sign } }
    const m = new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: uniform,
      transparent: true,
      depthWrite: false,
      fragmentShader: waterLight,
      vertexShader: `
        varying vec3 n,eye;
        uniform float force,sign,clock;
        void main(){
          vec3 pt=position;
          float a=pt.x*.8+clock+sign*1.8;
          float b=1.6*pt.x-.56*clock;
          float z=sin(a)*1.25+.36*cos(b);
          float h=force*(.26+pow(sin(b*.5),2.)*.48);
          pt.y=sign*((pt.y+.5)*h+.45*force*z);
          pt.z=2.1+z*force;
          n=normalMatrix*vec3(cos(a)*force,sin(b)*.69,1.);
          vec4 p=modelViewMatrix*vec4(pt,1.);
          eye=-p.xyz;
          gl_Position=projectionMatrix*p;
        }`,
    })
    const ribbon = mesh(body, new T.PlaneGeometry(48, 1, 180, 1), m)
    ribbon.frustumCulled = false
    return uniform
  })
  return (s, t, kick) => {
    body.visible = s.release > 0.002
    if (!body.visible) return
    body.rotation.z = PI * s.time
    for (const u of strips) {
      u.clock.value = 0.65 * t + 17 * s.time
      u.force.value = s.release * (1 + 0.49 * kick)
    }
    for (let i = 0; i < count; i++) {
      const m = seeds[i]
      const leap = ease(0.23 * m.b, 0.81 + 0.19 * m.b, s.release)
      const r = leap * (0.025 + 0.198 * m.b ** 5)
      obj.position.set(m.x + 0.69 * leap * cos(m.a + s.time * 4), leap * (m.y + 0.41 * sin(m.a + t)), m.z)
      obj.scale.set(r, r * (1 + kick * 0.57), r)
      obj.updateMatrix()
      spray.setMatrixAt(i, obj.matrix)
    }
    spray.instanceMatrix.needsUpdate = true
  }
}
