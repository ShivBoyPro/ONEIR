import * as THREE from "three";
export function starMaterial(dpr, settings) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending: THREE.NormalBlending,
    uniforms: {
      uShell: { value: 1 },
      uDpr: { value: dpr },
      uSize: { value: settings.pointSize },
      uBrightness: { value: settings.brightness },
      uTime: { value: 0 },
      uMotion: { value: 0 },
      uSceneDim: { value: 1 },
      uOverview: { value: 1 },
      uDistance: { value: 1050 },
    },
    vertexShader: `
attribute vec3 color;attribute float alpha;attribute vec4 stellar;
uniform float uShell,uDpr,uSize,uBrightness,uTime,uMotion,uOverview,uDistance,uSceneDim;
varying vec3 vColor;varying float vAlpha,vGlow;
void main(){vec4 view=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*view;
 float depth=clamp(uDistance/max(1.,-view.z),.70,1.45);
 float perspective=pow(depth,.65);
 gl_PointSize=clamp(stellar.x*uSize*3.2, 3.2, 9.8)*uDpr*perspective;
 gl_PointSize=mix(gl_PointSize,3.5*uDpr,uShell);
 float twinkle=1.+uMotion*(.035+stellar.z*.16)*sin(uTime*.63+stellar.w)*sin(uTime*.37+stellar.w*2.13);
 vColor=mix(color,vec3(1.),.14)*uBrightness*perspective;
 vColor=mix(vColor,vec3(uBrightness<1.?0.:1.),uShell);
 vAlpha=mix(1.,.48,uShell)*(alpha>.001?alpha:0.)*twinkle*uSceneDim;vGlow=stellar.z*mix(.35,1.,uOverview);}
`,
    fragmentShader: `varying vec3 vColor;varying float vAlpha,vGlow;
void main(){float r=length(gl_PointCoord-vec2(.5))*2.;if(r>1.||vAlpha<.001)discard;
 float core=1.-smoothstep(.32,.68,r),halo=.24*exp(-3.*r*r);
 gl_FragColor=vec4(vColor,clamp((core+halo)*vAlpha,0.,1.));
 #include <colorspace_fragment>
}`,
  });
}
