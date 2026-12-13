import * as THREE from './vendor/three.module.js';
export function starMaterial(dpr,settings){return new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,blending:THREE.NormalBlending,uniforms:{uDpr:{value:dpr},uSize:{value:settings.pointSize},uBrightness:{value:settings.brightness},uTime:{value:0},uMotion:{value:0},uSceneDim:{value:1},uOverview:{value:1},uDistance:{value:1050}},vertexShader:`
attribute vec3 color;attribute float alpha;attribute vec4 stellar;
uniform float uDpr,uSize,uBrightness,uTime,uMotion,uOverview,uDistance,uSceneDim;
varying vec3 vColor;varying float vAlpha,vGlow;
void main(){vec4 view=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*view;
 float depth=clamp(uDistance/max(1.,-view.z),.70,1.45);
 float perspective=pow(depth,.65);
 gl_PointSize=clamp(stellar.x*uSize*2.4, 2.1, 3.2)*uDpr;
 float twinkle=1.+uMotion*(.035+stellar.z*.16)*sin(uTime*.63+stellar.w)*sin(uTime*.37+stellar.w*2.13);
 vColor=mix(color,vec3(1.),.14)*uBrightness;
 vAlpha=(alpha>.001?mix(alpha,max(alpha,.78),1.-uOverview):0.)*twinkle*uSceneDim;vGlow=stellar.z*mix(.35,1.,uOverview);}
`,fragmentShader:`varying vec3 vColor;varying float vAlpha,vGlow;
void main(){float r=length(gl_PointCoord-vec2(.5))*2.;if(r>1.||vAlpha<.001)discard;
 float core=1.-smoothstep(.55,.95,r),halo=0.;
 gl_FragColor=vec4(vColor,clamp((core+halo)*vAlpha,0.,1.));
 #include <colorspace_fragment>
}`})}
// A single decorative draw batch; no movie identities or picking geometry.
export function createClusterDust(positions,colors,points,hash,dpr){
 const cells=new Map(),cellSize=18;
 const keys=points.map((p,i)=>{
  const j=i*3,key=p.category+':'+Math.floor(positions[j]/cellSize)+':'+Math.floor(positions[j+1]/cellSize)+':'+Math.floor(positions[j+2]/cellSize);
  cells.set(key,(cells.get(key)||0)+1);return key;
 });
 const candidates=[];
 for(let i=0;i<points.length;i++){
  const density=cells.get(keys[i]),h=hash('dust:'+points[i].id);
  if(density>=5&&h%13===0)candidates.push({i,h,density});
 }
 candidates.sort((a,b)=>a.h-b.h);
 const anchors=candidates.slice(0,3200),xyz=[],rgb=[],opacity=[],size=[];
 for(const {i,h,density} of anchors){
  const offset=axis=>((hash(h+':'+axis)&65535)/32767.5-1)*cellSize*.65;
  for(let axis=0;axis<3;axis++){xyz.push(positions[i*3+axis]+offset(axis));rgb.push(colors[i*3+axis]);}
  opacity.push(.045+Math.min(.03,Math.log2(density)*.004));
  size.push(4+(h>>>16)/65535*5);
 }
 const geometry=new THREE.BufferGeometry();
 for(const [key,values,width] of [['position',xyz,3],['tint',rgb,3],['opacity',opacity,1],['diameter',size,1]])geometry.setAttribute(key,new THREE.Float32BufferAttribute(values,width));
 const material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{dpr:{value:dpr},overview:{value:1},distance:{value:1050}},vertexShader:`
 attribute vec3 tint;attribute float opacity,diameter;
 uniform float dpr,overview,distance;varying vec3 color;varying float strength;
 void main(){vec4 view=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*view;
 float depth=clamp(distance/max(1.,-view.z),.65,1.4);
 gl_PointSize=diameter*depth*dpr;color=tint;strength=opacity*overview*depth;}`,fragmentShader:`
 varying vec3 color;varying float strength;
 void main(){float r=length(gl_PointCoord-.5)*2.;if(r>=1.||strength<.001)discard;
 gl_FragColor=vec4(color,strength*exp(-4.*r*r)*(1.-smoothstep(.65,1.,r)));
 #include <colorspace_fragment>
 }`});
 const cloud=new THREE.Points(geometry,material);cloud.raycast=()=>{};
 return {cloud,anchors:anchors.map(a=>a.i),opacity};
}

const vertex=`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
export class StellarBloom{
 constructor(renderer){this.renderer=renderer;this.scene=new THREE.Scene();this.camera=new THREE.Camera();this.geometry=new THREE.PlaneGeometry(2,2);this.quad=new THREE.Mesh(this.geometry);this.quad.frustumCulled=false;this.scene.add(this.quad);const options={minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false,stencilBuffer:false};this.source=new THREE.WebGLRenderTarget(1,1,{...options,depthBuffer:true});this.a=new THREE.WebGLRenderTarget(1,1,options);this.b=new THREE.WebGLRenderTarget(1,1,options);
 this.blur=new THREE.ShaderMaterial({vertexShader:vertex,depthTest:false,depthWrite:false,uniforms:{inputMap:{value:null},stepSize:{value:new THREE.Vector2()},extract:{value:0}},fragmentShader:`varying vec2 vUv;uniform sampler2D inputMap;uniform vec2 stepSize;uniform float extract;
 vec3 sampleAt(vec2 uv){vec3 c=texture2D(inputMap,uv).rgb;float l=max(c.r,max(c.g,c.b));return c*mix(1.,smoothstep(.44,.82,l),extract);}
 void main(){vec3 c=sampleAt(vUv)*.227027;c+=(sampleAt(vUv+stepSize*1.384615)+sampleAt(vUv-stepSize*1.384615))*.316216;c+=(sampleAt(vUv+stepSize*3.230769)+sampleAt(vUv-stepSize*3.230769))*.070270;gl_FragColor=vec4(c,1.);}`});
 this.compose=new THREE.ShaderMaterial({vertexShader:vertex,depthTest:false,depthWrite:false,uniforms:{inputMap:{value:null},bloomMap:{value:null},strength:{value:.16}},fragmentShader:`varying vec2 vUv;uniform sampler2D inputMap,bloomMap;uniform float strength;void main(){gl_FragColor=vec4(texture2D(inputMap,vUv).rgb+texture2D(bloomMap,vUv).rgb*strength,1.);
 #include <colorspace_fragment>
 }`});this.sizeKey='';}
 render(scene,camera,strength){const r=this.renderer;const size=r.getDrawingBufferSize(new THREE.Vector2()),key=size.x+'x'+size.y;if(key!==this.sizeKey){this.sizeKey=key;this.source.setSize(size.x,size.y);this.a.setSize(Math.max(1,Math.floor(size.x/4)),Math.max(1,Math.floor(size.y/4)));this.b.setSize(this.a.width,this.a.height)}r.setRenderTarget(this.source);r.render(scene,camera);if(strength<=0){this.quad.material=this.compose;this.compose.uniforms.inputMap.value=this.source.texture;this.compose.uniforms.bloomMap.value=this.source.texture;this.compose.uniforms.strength.value=0;r.setRenderTarget(null);r.render(this.scene,this.camera);return}this.quad.material=this.blur;this.blur.uniforms.inputMap.value=this.source.texture;this.blur.uniforms.extract.value=1;this.blur.uniforms.stepSize.value.set(1/this.a.width,0);r.setRenderTarget(this.a);r.render(this.scene,this.camera);this.blur.uniforms.inputMap.value=this.a.texture;this.blur.uniforms.extract.value=0;this.blur.uniforms.stepSize.value.set(0,1/this.a.height);r.setRenderTarget(this.b);r.render(this.scene,this.camera);this.quad.material=this.compose;this.compose.uniforms.inputMap.value=this.source.texture;this.compose.uniforms.bloomMap.value=this.b.texture;this.compose.uniforms.strength.value=strength;r.setRenderTarget(null);r.render(this.scene,this.camera)}
 dispose(){for(const v of [this.source,this.a,this.b,this.blur,this.compose,this.geometry])v.dispose()}
}
