import {
  BufferGeometry,
  Float32BufferAttribute,
  Points,
  ShaderMaterial,
  Vector2,
  AdditiveBlending,
  NormalBlending,
} from "three";
import { hashString } from "./galaxy-field.js";

// One particle batch. Anchors stay in Cineverse's CPU pick grid, never in this pool.
export function current(g) {
  const light = document.documentElement.dataset.theme === "light";
  const { position, color, stellar, alpha } = g.cloud.geometry.attributes;
  const radius = Math.max(1, g.worldSphere.radius);
  const count = position.count;
  const geometry = new BufferGeometry();
  const capacity = Math.min(85000, Math.max(24000, count * 2300));
  const randomData = [],
    centers = [],
    tints = [],
    weights = [],
    indices = [];
  const cells = new Map();
  const keys = g.points.map(({ x3, y3, z3 }) => {
    const key = [x3, y3, z3].map((n) => Math.round((n * 7) / radius)).join(",");
    cells.set(key, 1 + (cells.get(key) || 0));
    return key;
  });
  for (let i = 0; i < count; i++) {
    const density = Math.log2(1 + cells.get(keys[i]));
    stellar.setW(
      i,
      (hashString(g.points[i].id + "::phase") / 4294967296) * 6.283185,
    );
    stellar.setX(i, 1.6 / Math.pow(density, 0.24));
    stellar.setZ(i, Math.min(1, density * 0.18));
  }
  let seed = hashString(g.points[0].id);
  const rand = () =>
    ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) + 0.5) / 4294967296;
  for (let j = 0; j < capacity; j++) {
    const i = j % count;
    indices.push(i);
    const a = 6.283185 * rand(),
      b = 6.283185 * rand(),
      r = Math.sqrt(-2 * Math.log(rand()));
    centers.push(position.getX(i), position.getY(i), position.getZ(i));
    tints.push(color.getX(i), color.getY(i), color.getZ(i));
    randomData.push(
      r * Math.cos(a),
      r * Math.sin(a),
      Math.sqrt(-2 * Math.log(rand())) * Math.sin(b),
      stellar.getW(i),
    );
    weights.push(1);
  }
  const attr = (name, values, size) =>
    geometry.setAttribute(name, new Float32BufferAttribute(values, size));
  attr("position", centers, 3);
  attr("tint", tints, 3);
  attr("scatter", randomData, 4);
  attr("weight", weights, 1);
  const pointer = new Vector2(-3, -3),
    target = pointer.clone();
  const uniforms = {
    center: { value: g.worldSphere.center.clone() },
    radius: { value: radius },
    shell: { value: 1 },
    diameter: { value: 1 },
    pointer: { value: pointer },
    clock: { value: 0 },
    aspect: { value: 1 },
    spread: { value: radius * Math.min(0.091, 0.36 / Math.cbrt(count)) },
    ratio: { value: 1 },
    range: { value: 1 },
    gain: { value: 1 },
  };
  const material = new ShaderMaterial({
    uniforms,
    transparent: true,
    blending: light ? NormalBlending : AdditiveBlending,
    depthWrite: false,
    vertexShader: `
 attribute vec3 tint;
 attribute float weight;
 attribute vec4 scatter;
 uniform vec2 pointer;
 uniform vec3 center;
 uniform float radius,shell,diameter;
 uniform float clock,aspect,spread,ratio,range,gain;
 varying vec3 hue;
 varying float power;
 void main(){
   float phase=scatter.w, t=clock*.24, r=length(scatter.xyz);
   vec3 q=scatter.xyz*vec3(.85+.19*sin(phase*3.),.42+.21*cos(phase*4.),.65);
   float angle=phase+r*(.32+.55*cos(phase*3.))+t*.21;
   q.xy=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*q.xy;
   vec3 wave=sin(q.yzx*2.2+phase+t)+.38*sin(q.zxy*4.3-t*1.4);
   q+=.26*wave+.19*sin(q.xyz*2.+t+phase);
   // Gaussian pairs give a uniform azimuth. Bias latitude toward both poles.
   float latitude=1.57*(1.-exp(-.84*abs(scatter.z)));
   float az=atan(scatter.y,scatter.x)+t*(.25+.12*cos(latitude*4.));
   float grain=fract(scatter.x*537.1+scatter.z*123.43);
   float ripple=.006*sin(az*4.+t+latitude*7.)*sin(latitude)+.005*sin(t*2.+scatter.y);
   vec3 unit=vec3(sin(latitude)*cos(az),sign(scatter.z)*cos(latitude),sin(latitude)*sin(az));
   vec3 surface=center+unit*radius*(.981+.022*(sin(scatter.y*94.)+cos(scatter.z*117.))+ripple);
   vec4 eye=modelViewMatrix*vec4(mix(position+q*spread*weight,surface,shell),1.);
   vec4 clip=projectionMatrix*eye;
   vec2 delta=(clip.xy/max(.01,clip.w)-pointer)*vec2(aspect,1.);
   clip.xy+=delta/vec2(aspect,1.)*mix(.32,.085,shell)*exp(-dot(delta,delta)*48.)*clip.w;
   gl_Position=clip;
   float depth=clamp(range/max(.01,-eye.z),.45,2.);
   gl_PointSize=ratio*clamp((1.95+.69*sin(scatter.z*14.))*depth,1.,4.);
   hue=${light ? "tint*.34" : "mix(tint,vec3(.87,.96,1.),.38)"};
   power=gain*weight*depth*exp(-r*r*.34)*(.68+.22*sin(phase+q.x+t));
   float scale=clamp(diameter/326.,.72,2.);
   gl_PointSize=mix(gl_PointSize,ratio*max(1.,scale*(.75+2.0*grain*grain)*depth),shell);
   float cap=smoothstep(.015,.86,abs(unit.y));
   float luminance=(.14+.86*cap)*(.22+.78*grain)*(.88+.27*sin(az+phase+t));
   float sampleMask=1.-step(21000.,float(gl_VertexID));
   power=mix(power,sampleMask*weight*luminance*depth,shell);
   hue=mix(hue,vec3(${light ? "0.04" : "1."}),shell);
 }`,
    fragmentShader: `
 varying vec3 hue;
 varying float power;
 void main(){
   float r=length(gl_PointCoord-.5)*2.;
   gl_FragColor=vec4(hue,power*(1.-smoothstep(.18,1.,r)));
   #include <colorspace_fragment>
 }`,
  });
  const cloud = new Points(geometry, material);
  cloud.frustumCulled = false;
  cloud.renderOrder = -0.5;
  g.scene.add(cloud);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  g.canvas.addEventListener("pointermove", (e) => {
    target.set(
      (e.clientX / innerWidth) * 2 - 1,
      1 - (e.clientY / innerHeight) * 2,
    );
    if (pointer.x === -3) pointer.copy(target);
  });
  g.canvas.addEventListener("pointerleave", () => target.set(-3, -3));
  let last = performance.now(),
    average = 17,
    frames = 0,
    quality = 1,
    revision = -1,
    changing = false;
  const nativeDpr = g.renderer.getPixelRatio();
  const desired = alpha.array.slice();
  const original = g.updateAlpha.bind(g);
  g.updateAlpha = () => {
    const prev = alpha.array.slice();
    original();
    desired.set(alpha.array);
    if (!reduced.matches) alpha.array.set(prev);
    changing = true;
  };
  return () => {
    const now = performance.now(),
      dt = Math.min(80, now - last);
    last = now;
    const blend = reduced.matches ? 1 : 1 - Math.exp(-dt / 110);
    if (!reduced.matches) {
      if (target.x === -3) pointer.copy(target);
      else pointer.lerp(target, blend);
      uniforms.clock.value += dt / 1000;
      average += (dt - average) * 0.06;
      if (++frames % 18 === 0) {
        // Limit fill cost on slow devices without dropping real records.
        const previous = g.renderer.getPixelRatio();
        const next =
          average > 36
            ? Math.max(0.75, previous - 0.25)
            : average < 18
              ? Math.min(nativeDpr, previous + 0.25)
              : previous;
        if (next !== previous) {
          g.renderer.setPixelRatio(next);
          g.cloud.material.uniforms.uDpr.value = next;
          g.highlight.material.uniforms.dpr.value = next;
        }
        quality = Math.min(
          1,
          Math.max(
            0.35,
            quality + (average > 29 ? -0.18 : average < 20 ? 0.08 : 0),
          ),
        );
        geometry.setDrawRange(
          0,
          Math.max(count, Math.floor(capacity * quality)),
        );
      }
    } else pointer.set(-3, -3);
    if (changing || revision !== g.visibleRevision) {
      revision = g.visibleRevision;
      changing = false;
      for (let i = 0; i < count; i++) {
        const d = desired[i] - alpha.array[i];
        alpha.array[i] =
          Math.abs(d) < 0.005 ? desired[i] : alpha.array[i] + d * blend;
        if (Math.abs(d) >= 0.005) changing = true;
      }
      alpha.needsUpdate = true;
      const w = geometry.attributes.weight;
      for (let j = 0; j < capacity; j++) w.array[j] = alpha.array[indices[j]];
      w.needsUpdate = true;
    }
    uniforms.aspect.value = innerWidth / innerHeight;
    uniforms.range.value = g.camera.position.distanceTo(g.controls.target);
    const zoom = g.projectedZoom();
    const progress = Math.min(1, Math.max(0, (zoom - 1.03) / 0.75));
    uniforms.shell.value = 1 - progress * progress * (3 - 2 * progress);
    g.cloud.material.uniforms.uShell.value = uniforms.shell.value;
    uniforms.diameter.value =
      (innerHeight * g.worldSphere.radius) /
      (g.fitDistance * Math.tan((8 * Math.PI) / 180));
    uniforms.center.value.lerp(g.worldSphere.center, blend);
    uniforms.radius.value +=
      (g.worldSphere.radius - uniforms.radius.value) * blend;
    uniforms.ratio.value = g.renderer.getPixelRatio();
    uniforms.gain.value =
      ((count < 100 ? 1.13 : 0.4) * Math.min(1, innerWidth / 700)) /
      Math.sqrt(quality);
  };
}
