import * as T from 'three'

// The arch, trees and island share the same flight. Preserve the original
// seeded paths and object-space rotations in both the color and shadow pass.
// The source instance matrices never have to cross the bus after upload.
export function animateGate(pieces) {
  const phase = { value: 0 }
  function shaderHook(shader) {
    shader.uniforms.gatePhase = phase
    shader.vertexShader = shader.vertexShader.replace(
      'void main() {',
      `
    attribute vec3 scatterSeed;
    uniform float gatePhase;
    mat4 gateMatrix(mat4 rest) {
      float p=gatePhase;
      if(p==0.)return rest;
      vec3 origin=rest[3].xyz;
      float level=origin.y>2.9?1.:(origin.y < -2.8?-1.:0.);
      float layer=level==0.?sign(origin.x):0.;
      float d=scatterSeed.x;
      float a=scatterSeed.y+p*2.5;
      float r=5.15-level+1.2*d;
      float wind=smoothstep(.2+.18*d,.98,p);
      origin.xy+=vec2(layer*2.,level*3.9)*sin(3.14159265359*p);
      vec3 center=mix(origin,vec3(r*cos(a),level*3.4-1.4+d*.6,r*sin(a)),wind);
      // Apply local Y and Z rotations before restoring non-uniform scale.
      vec3 scale=vec3(length(rest[0].xyz),length(rest[1].xyz),length(rest[2].xyz));
      mat3 basis=mat3(rest[0].xyz/scale.x,rest[1].xyz/scale.y,rest[2].xyz/scale.z);
      vec2 angles=vec2(a,scatterSeed.z)*wind;
      vec2 s=sin(angles),c=cos(angles);
      mat3 spin=mat3(c.x*c.y,s.y,-s.x*c.y,-c.x*s.y,c.y,s.x*s.y,s.x,0.,c.x);
      basis=basis*spin;
      scale*=1.-wind;
      return mat4(vec4(basis[0]*scale.x,0.),vec4(basis[1]*scale.y,0.),vec4(basis[2]*scale.z,0.),vec4(center,1.));
    }
    void main(){
      mat4 animatedInstance=gateMatrix(instanceMatrix);
      #define instanceMatrix animatedInstance
   `,
    )
  }
  const shadow = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking })
  shadow.onBeforeCompile = shaderHook
  const seeds = new Map()
  for (const { bat, i, d, start, twist } of pieces) {
    if (!seeds.has(bat)) {
      const attr = new T.InstancedBufferAttribute(new Float32Array(bat.count * 3), 3)
      seeds.set(bat, attr)
      bat.geometry = bat.geometry.clone()
      bat.geometry.setAttribute('scatterSeed', attr)
      bat.material = bat.material.clone()
      bat.material.onBeforeCompile = shaderHook
      bat.customDepthMaterial = shadow
    }
    seeds.get(bat).setXYZ(i, d, start, twist)
  }
  return phase
}
