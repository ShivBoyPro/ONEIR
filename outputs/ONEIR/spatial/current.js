import * as T from "three";
import land from "./land.json";
import { radius } from "../components/ui/geo-globe";

// Natural Earth 1:110m land. The halftone is printed into the basemap once,
// never added to the selectable record geometry or the pick grid.
function atlas() {
  const canvas = document.createElement("canvas");
  canvas.width = 4096;
  canvas.height = 2048;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#1f1f1f";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const path = new Path2D();
  for (const polygon of land) for (const ring of polygon) {
    ring.forEach(([lon,lat],i) => {
      const x = (180 + lon) * canvas.width / 360;
      const y = (90 - lat) * canvas.height / 180;
      if (!i) path.moveTo(x,y);
      else path.lineTo(x,y);
    });
    path.closePath();
  }
  ctx.strokeStyle = "#545454";
  ctx.lineWidth = 1.2;
  ctx.stroke(path);
  ctx.clip(path,"evenodd");
  ctx.fillStyle = "#99989d";
  for (let y=0; y<2048; y+=9) {
    const cols = Math.max(1, Math.round(456 * Math.sin(Math.PI*y/2048)));
    for (let x=0;x<cols;x++) ctx.fillRect(x*4096/cols,y,3.2*456/cols,3.2);
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

// Show a small number of real shared-theme links. Suppress filtered links.
function routes(g) {
  const arcs = [];
  const seen = new Map();
  for (const [i,p] of g.points.entries()) {
    const theme = p.keywords[0]?.toLowerCase();
    if (!theme) continue;
    const j = seen.get(theme);
    seen.set(theme,i);
    if (j === undefined) continue;
    const a = g.position(j), b = g.position(i);
    const angle = a.angleTo(b);
    if (angle < .45 || angle > 1.65) continue;
    const vertices = Array.from({length:81},(_,k) => {
      const t = k/80;
      return a.clone().lerp(b,t).setLength(radius*(1+.21*Math.sin(Math.PI*t)));
    });
    const line = new T.Line(new T.BufferGeometry().setFromPoints(vertices),
      new T.LineDashedMaterial({color:0x9261ff, dashSize:.72, gapSize:.85, transparent:true, opacity:.8}));
    line.computeLineDistances();
    g.scene.add(line);
    arcs.push({i,j,line});
    if (arcs.length===2) break;
  }
  return arcs;
}

export function current(g) {
  const earth = new T.Mesh(new T.SphereGeometry(radius,160,96),
    new T.MeshBasicMaterial({map:atlas(),side:T.FrontSide}));
  earth.rotation.y = -Math.PI/2;
  g.scene.add(earth);
  const arcs = routes(g);
  // A camera-facing tangent disc keeps the limb thin at any pixel ratio.
  const limb = new T.Mesh(new T.PlaneGeometry(2.3,2.3),new T.ShaderMaterial({
    transparent:true,depthWrite:false,depthTest:false,
    vertexShader:`varying vec2 v;
    void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;
    void main(){
      float d=length(v)-1.;
      float edge=1.-smoothstep(0.,1.12*fwidth(d),abs(d));
      float glow=.16*exp(-420.*d*d)*step(0.,d);
      gl_FragColor=vec4(mix(vec3(.48,.25,.91),vec3(1.),edge),max(edge,glow));
    }`
  }));
  g.scene.add(limb);
  g.highlight.visible = false;
  return () => {
    g.syncCamera();
    const distance = g.camera.position.length();
    const exterior = distance > radius;
    earth.visible = exterior;
    limb.visible = distance > radius*1.01;
    if (limb.visible) {
      limb.quaternion.copy(g.camera.quaternion);
      limb.scale.setScalar(radius/Math.sqrt(1-(radius/distance)**2));
    }
    for (const {i,j,line} of arcs)
      line.visible = exterior && !!g.visible[i] && !!g.visible[j];
    g.cloud.material.uniforms.uZoom.value = g.projectedZoom();
  };
}
