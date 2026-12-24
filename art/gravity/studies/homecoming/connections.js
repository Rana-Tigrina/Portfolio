import { silk } from './sail.js'
import * as T from 'three'
import { v, basic, mesh, group, PI, TAU, cos, sin } from '../../craft.js'
import { ease, clamp } from './motion.js'

// The same subdivided piece of paper moves between three coordinate systems.
// Project the outside poses from the actual scene graph, even while dragging.
export function transfer(root, { sheet, source, pages }, book) {
  const geometry = new T.PlaneGeometry(1, 1, 48, 22)
  const uniforms = {
    startPose: { value: new T.Matrix4() },
    endPose: { value: new T.Matrix4() },
    flight: { value: new T.Vector4() },
    note: { value: sheet.material.map },
    reference: { value: source.material.map },
    leftPage: { value: pages[0].material.map },
    rightPage: { value: pages[1].material.map },
    indexMix: { value: 0 },
    binding: { value: 0 },
    bend: { value: 0 },
  }
  const paper = mesh(
    root,
    geometry,
    new T.ShaderMaterial({
      uniforms,
      side: T.DoubleSide,
      vertexShader: `varying vec2 st;
      uniform mat4 startPose,endPose;
      uniform vec4 flight;
      uniform float bend;
      void main(){
        st=uv;
        float x=uv.x-.5,y=uv.y-.5,p=flight.x,phase=p*6.28318531;
        bool bind=flight.y>0.;
        vec2 span=bind?vec2(1.68,2.14):vec2(6.68,6.08);
        vec3 a=(startPose*vec4((uv-.5)*span,0.,1.)).xyz;
        vec3 b,c;
        if(bind){
          float fold=1.31*(1.-smoothstep(.36,.93,p));
          b=vec3(11.8*x,.31+.46*sin(6.28318531*abs(x)),-7.31*y);
          c=vec3(x*10.*cos(fold),y*6.1+.5*sin(3.14159265*abs(x)),4.15+abs(x)*8.6*sin(fold));
        }else{
          b=vec3(x*1.68,y*2.14,0.);
          float turn=(p-.47)*6.28318531*.8,angle=x*1.94+turn;
          c=vec3(3.6*(sin(angle)-sin(turn)),y*6.3+.55*sin(4.*x+turn),6.+3.6*(cos(angle)-cos(turn)));
        }
        b=(endPose*vec4(b,1.)).xyz;
        float roll=(bind?-.33:.36)*sin(phase)-.12;
        c.xy=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*c.xy+vec2(0.,.4);
        vec3 point=mix(mix(a,c,flight.z),b,flight.w);
        point.y+=bend*.26*sin(x*6.+phase);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(point,1.);
      }`,
      fragmentShader: `varying vec2 st;
    uniform sampler2D note,reference,leftPage,rightPage;
    uniform float indexMix,binding,bend;
    void main(){
      float unroll=st.y*.82+st.x*.10+.04;
      float printIndex=smoothstep(unroll-.032,unroll+.032,indexMix);
      vec4 col=mix(texture2D(note,st),texture2D(reference,st),printIndex);
      vec2 page=vec2(fract(st.x*2.),st.y);
      vec4 text=st.x<.5?texture2D(leftPage,page):texture2D(rightPage,page);
      float spread=abs(st.x-.5)*1.8+.05;
      col=mix(col,text,smoothstep(spread-.035,spread+.035,binding));
      col.rgb+=vec3(.28,.14,.03)*max(exp(-100.*abs(spread-binding)),exp(-100.*abs(unroll-indexMix)));
      col.rgb*=1.-bend*(.2+.18*sin(st.x*6.28+st.y*3.14)+.36*binding*exp(-abs(st.x-.5)*40.));
      gl_FragColor=col;
      #include <colorspace_fragment>
    }`,
    }),
  )
  paper.frustumCulled = false
  return (p) => {
    const bind = p > 0.8
    const progress = bind ? (p - 0.818) / 0.06 : (p - 0.714) / 0.064
    const moving = progress > 0 && progress < 1
    sheet.visible = bind || !moving
    source.visible = !moving
    paper.visible = moving
    if (!moving) return
    const from = bind ? source : sheet,
      to = bind ? book : source
    from.updateWorldMatrix(true, false)
    to.updateWorldMatrix(true, false)
    const out = ease(0, 0.49, progress),
      into = ease(0.48, 1, progress)
    const bend = sin(PI * progress) ** 2
    uniforms.indexMix.value = bind ? 1 : ease(0.37, 0.62, progress)
    uniforms.binding.value = bind ? ease(0.3, 0.62, progress) : 0
    uniforms.bend.value = bend
    uniforms.startPose.value.copy(from.matrixWorld)
    uniforms.endPose.value.copy(to.matrixWorld)
    uniforms.flight.value.set(progress, +bind, out, into)
  }
}

// A reversible wake. Every ribbon sample is a point further back along
// the same flight path, so seeking and reversing don't leave ghost trails.
function wake(parent, path) {
  const n = 88
  const ribbons = ['#b41b49', '#fff2b8', '#058c87', '#f3a126', '#fff9db'].map((color) => {
    const g = new T.PlaneGeometry(1, 1, n, 1)
    const strip = mesh(parent, g, basic(color))
    strip.frustumCulled = false
    g.attributes.position.setUsage(T.DynamicDrawUsage)
    return g.attributes.position
  })
  const point = v(),
    ahead = v(),
    normal = v()
  return (u, width, spread, t) => {
    for (let i = 0; i <= n; i++) {
      const k = i / n
      const f = Math.max(0.001, u - k * Math.min(0.36, u))
      path.getPoint(f, point)
      path.getPoint(f - 0.001, ahead)
      normal.set(ahead.y - point.y, point.x - ahead.x, 0).normalize()
      const taper = width * (1 - k) ** 0.72
      ribbons.forEach((pos, j) => {
        const angle = k * 9 - t * 2.1 + (j * TAU) / 5
        const radius = spread * Math.sin(k * PI) * (0.44 + j * 0.14)
        const shift = radius * cos(angle) + (j - 2) * 0.155 * taper
        const half = (j < 3 ? 0.088 : 0.031) * taper
        const z = point.z + radius * sin(angle) - 0.17
        for (let row = 0; row < 2; row++) {
          const d = shift + (row ? half : -half)
          pos.setXYZ(i + row * (n + 1), point.x + normal.x * d, point.y + normal.y * d, z)
        }
        if (i === n) pos.needsUpdate = true
      })
    }
  }
}

export function returnFlight(root, kite, book) {
  const anchor = group(kite.parent)
  const rig = group(root),
    streamers = group(root)
  const path = new T.CatmullRomCurve3([
    v(),
    v(-5.4, 4.04, 1.65),
    v(-4, 1.3, 6),
    v(0.7, -2.1, 9),
    v(4.5, 0.7, 10.4),
    v(2.1, 3.5, 9),
    v(-2.8, 2, 8),
    v(-3, -1, 7),
    v(0.7, -1.4, 6.1),
    v(4.6, 2.2, 4.5),
    v(5.55, 5.65, 1.7),
  ])
  const drawWake = wake(streamers, path)
  const q = new T.Quaternion(),
    pose = new T.Euler(),
    base = v()
  const tail = kite.children.at(-1)
  const billow = silk(kite)
  return (s, t, cam) => {
    const h = s.home
    const exit = ease(0.12, 0.9, s.loop)
    billow(h, t)
    rig.visible = h > 0 && exit < 1
    streamers.visible = h > 0
    if (!h) {
      if (kite.parent === rig) {
        anchor.parent.add(kite)
        kite.scale.setScalar(1)
      }
      tail.visible = true
      tail.position.setScalar(0)
      tail.scale.setScalar(1)
      return
    }
    // school() has just animated the local pose. Keep that socket on the
    // campus and detach its actual sail before the book tips out of view.
    anchor.position.copy(kite.position)
    anchor.quaternion.copy(kite.quaternion)
    anchor.updateWorldMatrix(true, false)
    anchor.matrixWorld.decompose(path.points[0], q, base)
    if (kite.parent !== rig) rig.add(kite)
    const leave = ease(0.045, 0.43, h)
    book.rotation.x += 0.84 * leave
    book.rotation.y -= 1.46 * leave
    book.position.set(3 * leave, book.position.y - 10 * leave, -17 * leave)
    book.scale.multiplyScalar(1 - leave)
    book.visible = leave < 1
    const u = ease(0, 0.97, h) * 0.4 + 0.6 * clamp(h / 0.97)
    const flow = ease(0, 0.2, h) * (1 - ease(0.76, 0.975, h))
    path.points.at(-1).y = 5.65 + 0.24 * sin(t * 1.9)
    path.getPoint(u, kite.position)
    // Let the returning kite drift out before handing the scene back to Home.
    kite.position.x += 2 * exit
    kite.position.y += 3 * exit
    kite.position.z -= 4 * exit
    const phone = cam.aspect < 0.9
    const zoom = 1 + (phone ? 1.12 : 0.68) * flow
    kite.scale.setScalar(zoom * (1 - exit))
    pose.set(
      -0.16 + 0.41 * sin(13 * u),
      0.58 * cos(u * TAU * 2.6),
      0.71 + 0.33 * sin(u * TAU * 2.1) + 0.085 * sin(t * 2.1),
      'YXZ',
    )
    kite.quaternion.setFromEuler(pose).slerp(q, 1 - ease(0, 0.15, h))
    tail.visible = flow < 0.1
    if (tail.visible) {
      tail.scale.setScalar(1 - ease(0, 0.1, flow))
      tail.position.set(-0.32 * ease(0.6, 0.94, h), -0.32 * ease(0.6, 0.94, h), 0)
    }
    streamers.visible = flow > 0.001
    if (streamers.visible) drawWake(u, 1.53 * flow, 1.26 * flow, t)
  }
}
