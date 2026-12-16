import * as THREE from "three";
export function starMaterial(dpr, settings) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.NormalBlending,
    uniforms: {
      uZoom: { value: 1 },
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
uniform float uZoom,uDpr,uSize,uBrightness,uTime,uMotion,uOverview,uDistance,uSceneDim;
varying vec3 vColor;varying float vAlpha,vGlow;
void main(){vec4 view=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*view;
 float depth=clamp(max(100.,uDistance)/max(1.,-view.z),.68,1.42);
 float perspective=pow(depth,.65);
 gl_PointSize=clamp(stellar.x*uSize*3.2, 3.2, 9.8)*uDpr*perspective;
 float detail=smoothstep(1.,3.,uZoom);
 gl_PointSize=clamp((uSize*6.+detail*3.)*perspective,5.,17.)*uDpr;
 float twinkle=1.+uMotion*(.035+stellar.z*.16)*sin(uTime*.63+stellar.w)*sin(uTime*.37+stellar.w*2.13);
 vColor=vec3(.235,.075,1.);
 if(length(cameraPosition)>100. && dot(position,cameraPosition)<10000.) gl_Position=vec4(2.,2.,2.,1.);
 vAlpha=clamp(.86*depth,.48,1.)*(alpha>.001?alpha:0.)*twinkle*uSceneDim;vGlow=stellar.z*mix(.35,1.,uOverview);}
`,
    fragmentShader: `varying vec3 vColor;varying float vAlpha,vGlow;
void main(){float r=length(gl_PointCoord-vec2(.5))*2.;if(r>1.||vAlpha<.001)discard;
 float core=1.-smoothstep(.57,.76,r),halo=0.;
 gl_FragColor=vec4(mix(vec3(.003),vColor,core),vAlpha*(1.-smoothstep(.82,1.,r)));
 #include <colorspace_fragment>
}`,
  });
}
