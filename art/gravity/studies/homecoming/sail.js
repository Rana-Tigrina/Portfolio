import * as T from 'three'
import { mesh, texture, PI } from '../../craft.js'
import { ease } from './motion.js'

// The square campus model stays in place until takeoff. Rotate the paper's
// local coordinates onto its diagonal to bow the spar and billow both wings.
export function silk(kite) {
  const frame = kite.children.slice(0, -1)
  const map = texture(1024, 1024, (c, w, h) => {
    c.translate(w / 2, h / 2)
    c.scale(w / 2, h / 2)
    c.rotate(PI / 4)
    c.scale(Math.SQRT2, Math.SQRT2)
    const line = (color, width, ...coords) => {
      c.beginPath()
      c.moveTo(...coords[0])
      for (const point of coords.slice(1))
        point.length === 2 ? c.lineTo(...point) : c.quadraticCurveTo(...point)
      c.strokeStyle = color
      c.lineWidth = width
      c.stroke()
    }
    c.fillStyle = '#078283'
    c.fillRect(-1, -1, 2, 2)
    c.fillStyle = '#bb1a50'
    c.fillRect(-1, -1, 1, 2)
    c.fillStyle = '#fff6d9'
    c.beginPath()
    c.moveTo(-1, 0)
    c.quadraticCurveTo(-0.5, -0.44, 0, -0.44)
    c.lineTo(0, 1)
    c.fill()
    const ink = '#102b42'
    line(ink, 0.064, [0, -1], [1, 0], [0, 1], [-1, 0], [0, -1])
    line(ink, 0.046, [0, -1], [0, 1])
    line(ink, 0.044, [-1, 0], [0, -0.88], [1, 0])
    line('#ffc366', 0.018, [-1, 0.027], [0, -0.853], [1, 0.027])
    line(ink, 0.032, [0.42, 0.12], [0.64, 0.12])
    line(ink, 0.032, [-0.42, 0.12], [-0.42, -0.12])
    line('#ffbe62', 0.042, [-0.055, -0.44], [0.055, -0.44])
    line('#ffbe62', 0.042, [-0.055, 0.86], [0.055, 0.86])
  })
  const g = new T.PlaneGeometry(1, 1, 32, 32)
  const mat = new T.MeshStandardMaterial({ map, side: T.DoubleSide, roughness: 0.76 })
  const sail = mesh(kite, g, mat)
  // Keep the full 32 x 32 weave resident. For each vertex use the
  // same area-weighted triangle normals as computeVertexNormals().
  const wind = new T.Vector3()
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.wind = { value: wind }
    shader.vertexShader =
      `
      uniform vec3 wind;
      vec3 silkPoint(vec2 xy){
        float wing=xy.x-xy.y,spine=xy.x+xy.y-1.,lift=wind.x;
        float across=wing*1.0465*(1.+.45*lift);
        float along=(spine*1.0465-.29*lift*max(-spine,0.))*(1.+.16*lift);
        float puff=.19*sin(3.14159265*abs(wing))-.32*wing*wing+.065*sin(spine*6.-wind.y)*abs(wing);
        return vec3((along+across)*.70710678,(along-across)*.70710678,wind.z+lift*puff);
      }
      ` +
      shader.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          `
      vec2 du=vec2(1./32.,0.),dv=du.yx;
      vec3 centerPoint=silkPoint(uv);
      vec3 east=silkPoint(uv+du)-centerPoint,north=silkPoint(uv+dv)-centerPoint;
      vec3 west=silkPoint(uv-du)-centerPoint,south=silkPoint(uv-dv)-centerPoint;
      vec3 ne=silkPoint(uv+du+dv)-centerPoint,sw=silkPoint(uv-du-dv)-centerPoint;
      vec3 objectNormal=vec3(0.);
      if(uv.x<1. && uv.y<1.) objectNormal+=cross(east,ne)+cross(ne,north);
      if(uv.x>0. && uv.y<1.) objectNormal+=cross(north,west);
      if(uv.x>0. && uv.y>0.) objectNormal+=cross(west,sw)+cross(sw,south);
      if(uv.x<1. && uv.y>0.) objectNormal+=cross(south,east);
      objectNormal=normalize(objectNormal);
      `,
        )
        .replace('#include <begin_vertex>', 'vec3 transformed=centerPoint;')
  }
  sail.frustumCulled = false
  return (h, t) => {
    const lift = ease(0.04, 0.23, h)
    sail.visible = lift > 0
    for (const part of frame) {
      part.visible = lift < 0.54
      part.scale.setScalar(1 - ease(0, 0.54, lift))
    }
    if (!sail.visible) return
    wind.set(lift, 5 * t, -0.1 + 0.23 * ease(0, 0.4, lift))
  }
}
