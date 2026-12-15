// ONEIR Hybrid/field.js ground shader, projected by the actual Cineverse camera.
import * as THREE from "three";
export function addPlane(galaxy) {
  const material = new THREE.ShaderMaterial({
    depthWrite: false,
    depthTest: false,
    transparent: true,
    uniforms: {
      invView: { value: new THREE.Matrix4() },
      scale: { value: 1 },
      fade: { value: 0 },
      opacityScale: { value: 1 },
    },
    vertexShader:
      "varying vec2 p;void main(){p=position.xy;gl_Position=vec4(p,0.,1.);}",
    fragmentShader: `
 varying vec2 p;
 uniform mat4 invView;
 uniform float scale,fade,opacityScale;
float ruled(vec2 p){
vec2 footprint=max(fwidth(p),vec2(.00001));
vec2 dist=abs(fract(p-.5)-.5)/footprint;
vec2 ink=(1.-smoothstep(vec2(.05),vec2(1.05),dist))*(1.-smoothstep(vec2(.12),vec2(.6),footprint));
return max(ink.x,ink.y);
}
 void main(){
 vec4 q=invView*vec4(p,1.,1.);
 vec3 ray=normalize(q.xyz/q.w-cameraPosition);
 float t=-cameraPosition.y/(abs(ray.y)<.00001?.00001:ray.y);
 vec3 location=cameraPosition+t*ray;
 float s=log(max(1.,scale))/log(5.);
 vec2 uv=location.xz/pow(5.,floor(s)-1.);
 float coverage=mix(ruled(uv)+ruled(uv*.2)*.65,ruled(uv*.2)+ruled(uv*.04)*.65,smoothstep(.15,.94,fract(s)));
 vec2 ax=abs(uv)/max(fwidth(uv),vec2(.0001));
 coverage=max(coverage,1.95*(1.-smoothstep(.1,1.25,min(ax.x,ax.y))));
 float attenuation=step(.001,t)*(1.-smoothstep(1.25,6.,t/scale))*smoothstep(.002,.066,abs(ray.y));
 gl_FragColor=vec4(1.,1.,1.,(.0084+.0385*fade)*coverage*attenuation*opacityScale);
 }`,
  });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  plane.renderOrder = -1;
  plane.frustumCulled = false;
  const axis = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, -5000, 0),
      new THREE.Vector3(0, 5000, 0),
    ]),
    new THREE.LineBasicMaterial({
      transparent: true,
      opacity: 0.028,
      depthWrite: false,
    }),
  );
  let moving = false;
  galaxy.controls.addEventListener("start", () => (moving = true));
  galaxy.controls.addEventListener("end", () => {
    moving = false;
    galaxy.request();
  });
  plane.onBeforeRender = (_, __, camera) => {
    material.uniforms.invView.value.multiplyMatrices(
      camera.matrixWorld,
      camera.projectionMatrixInverse,
    );
    material.uniforms.scale.value = camera.position.distanceTo(
      galaxy.controls.target,
    );
    material.uniforms.fade.value = moving ? 1 : 0;
  };
  galaxy.scene.add(plane, axis);
}
