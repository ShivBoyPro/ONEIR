// Original soft-volume sampler, informed by the source study in REFERENCE-STUDY.md.
// Every returned point belongs to a real movie. No mesh or image mask is sampled.
export const FIELD_DEFAULTS={seed:71327,particleCount:null,shapeInfluence:.90,backgroundDensity:.05,noiseScale:.012,noiseStrength:1.05,clusteringIntensity:3,depth:145,pointSize:.82,brightness:1,bloom:.16};
export function sanitizeFieldConfig(input={},count=67916){const c={...FIELD_DEFAULTS,...input};for(const [k,min,max]of [['shapeInfluence',0,1],['backgroundDensity',.01,.5],['noiseScale',.004,.035],['noiseStrength',0,1.5],['clusteringIntensity',.5,4],['depth',65,260],['pointSize',.5,2],['brightness',.4,1.8],['bloom',0,.5]]){const value=Number(c[k]);c[k]=Math.max(min,Math.min(max,Number.isFinite(value)?value:FIELD_DEFAULTS[k]))}c.particleCount=Math.max(Math.min(2000,count),Math.min(count,Math.round(Number(c.particleCount)||count)));c.seed=Number(c.seed)>>>0;return c}
export function hashString(s){let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0}
function rng(seed){let a=seed>>>0;return()=>{a+=0x6D2B79F5;let t=Math.imul(a^(a>>>15),1|a);t^=t+Math.imul(t^(t>>>7),61|t);return ((t^(t>>>14))>>>0)/4294967296}}
function hash3(x,y,z,seed){let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,2147483647)^seed;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295}
const fade=t=>t*t*t*(t*(t*6-15)+10),mix=(a,b,t)=>a+(b-a)*t;
function noise(x,y,z,seed){const ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z),u=fade(x-ix),v=fade(y-iy),w=fade(z-iz);return mix(mix(mix(hash3(ix,iy,iz,seed),hash3(ix+1,iy,iz,seed),u),mix(hash3(ix,iy+1,iz,seed),hash3(ix+1,iy+1,iz,seed),u),v),mix(mix(hash3(ix,iy,iz+1,seed),hash3(ix+1,iy,iz+1,seed),u),mix(hash3(ix,iy+1,iz+1,seed),hash3(ix+1,iy+1,iz+1,seed),u),v),w)}
function fbm(x,y,z,seed,octaves=4){let sum=0,amp=.5,total=0;for(let i=0;i<octaves;i++){sum+=noise(x,y,z,seed+i*1013)*amp;total+=amp;x=x*2.03+13.1;y=y*2.01-8.4;z=z*2.04+19.7;amp*=.5}return sum/total}
const sq=v=>v*v, fourth=v=>sq(sq(v));
// Overlapping asymmetric clouds give the galaxy structure without a silhouette.
function cloudDensity(x,y,z,depth){
 const main=Math.exp(-sq((x+24)/275)-sq((y+15+.36*x+42*Math.sin(x/150))/128)-sq((z-.16*x)/depth));
 const branch=Math.exp(-sq((x-96)/176)-sq((y-111+.30*x)/103)-sq((z+62)/(depth*.77)));
 const wake=Math.exp(-sq((x+220)/154)-sq((y+118-.25*x)/103)-sq((z-42)/(depth*.8)));
 return main*.73+branch*.56+wake*.39;
}

function morton(x,y,z){let v=0;for(let bit=0;bit<10;bit++){v|=((x>>bit)&1)<<(3*bit);v|=((y>>bit)&1)<<(3*bit+1);v|=((z>>bit)&1)<<(3*bit+2)}return v>>>0}
export function generateField(descriptors,input={}){
 const n=descriptors.count,c=sanitizeFieldConfig(input,n),random=rng(c.seed),[nx,ny,nz]=input.grid||[112,88,64],bounds=[-475,495,-390,370,-330,330],grid=new Float32Array(nx*ny*nz);let maximum=0;
 for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
  const x=mix(bounds[0],bounds[1],i/(nx-1)),y=mix(bounds[2],bounds[3],j/(ny-1)),z=mix(bounds[4],bounds[5],k/(nz-1));
  const warp=c.noiseStrength*42,s=c.noiseScale*.48,wx=x+(fbm(x*s+7,y*s,z*s,c.seed,3)-.5)*warp*2,wy=y+(fbm(x*s,y*s+17,z*s,c.seed+7,3)-.5)*warp*2,wz=z+(fbm(x*s,y*s,z*s+31,c.seed+17,3)-.5)*warp*1.3;
  const shape=cloudDensity(wx,wy,wz,c.depth),halo=Math.exp(-sq(x/365)-sq(y/280)-sq(z/(c.depth*1.24))),band=Math.exp(-sq((x+25)/340)-sq((y+25+.2*x)/180)-sq(z/(c.depth*.85)));
  const coarse=fbm(wx*c.noiseScale,wy*c.noiseScale,wz*c.noiseScale,c.seed+43,5),fine=fbm(wx*c.noiseScale*2.8,wy*c.noiseScale*2.8,wz*c.noiseScale*2.8,c.seed+71,3);
  const contrast=Math.pow(Math.max(0,(coarse-.34)/.5),c.clusteringIntensity),filament=Math.exp(-Math.abs(fine-.51)*17)*Math.exp(-Math.abs(fbm(wx*c.noiseScale*1.7+13,wy*c.noiseScale*1.7-7,wz*c.noiseScale*1.7+5,c.seed+91,3)-.49)*17)*Math.pow(coarse,1.3),texture=mix(1,.018+contrast*5+filament*.8,Math.min(1,c.noiseStrength));
  // Fade the entire field before the sampling box, including the diffuse halo.
  // Without this envelope even a faint halo exposes six straight clipping planes.
  const radius=Math.hypot((x-10)/480,(y+10)/380,z/330),edge=Math.max(0,Math.min(1,(radius-.55)/.45)),envelope=(1-edge*edge*(3-2*edge))**2;
  const density=envelope*(mix(band,shape,c.shapeInfluence)*(1-c.backgroundDensity)*texture+c.backgroundDensity*halo*.35);const at=(k*ny+j)*nx+i;grid[at]=density;maximum=Math.max(maximum,density)
 }
 const densityAt=(x,y,z)=>{const fx=(x-bounds[0])/(bounds[1]-bounds[0])*(nx-1),fy=(y-bounds[2])/(bounds[3]-bounds[2])*(ny-1),fz=(z-bounds[4])/(bounds[5]-bounds[4])*(nz-1),i=Math.min(nx-2,Math.floor(fx)),j=Math.min(ny-2,Math.floor(fy)),k=Math.min(nz-2,Math.floor(fz)),u=fx-i,v=fy-j,w=fz-k;const at=(a,b,d)=>grid[(d*ny+b)*nx+a];return mix(mix(mix(at(i,j,k),at(i+1,j,k),u),mix(at(i,j+1,k),at(i+1,j+1,k),u),v),mix(mix(at(i,j,k+1),at(i+1,j,k+1),u),mix(at(i,j+1,k+1),at(i+1,j+1,k+1),u),v),w)};
 const samples=new Float32Array(n*3),energy=new Float32Array(n),codes=new Uint32Array(n);let accepted=0,attempts=0;
 const separation=input.separation||3.8,buckets=new Map(),cellKey=(x,y,z)=>x+256*y+65536*z;
 const isSpaced=(x,y,z)=>{const ix=Math.floor(x/separation)+128,iy=Math.floor(y/separation)+128,iz=Math.floor(z/separation)+128;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++)for(const j of buckets.get(cellKey(ix+a,iy+b,iz+c))||[]){if(sq(x-samples[j*3])+sq(y-samples[j*3+1])+sq(z-samples[j*3+2])<separation*separation)return false}return true};
 while(accepted<n){if(++attempts>Math.max(200000,n*20000))throw Error("Spacing exceeds field capacity");const x=mix(bounds[0],bounds[1],random()),y=mix(bounds[2],bounds[3],random()),z=mix(bounds[4],bounds[5],random()),d=densityAt(x,y,z);if(random()*maximum>d||!isSpaced(x,y,z))continue;const b=accepted*3;samples[b]=x;samples[b+1]=y;samples[b+2]=z;const key=cellKey(Math.floor(x/separation)+128,Math.floor(y/separation)+128,Math.floor(z/separation)+128);if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(accepted);energy[accepted]=d/maximum;codes[accepted]=morton(Math.floor((x-bounds[0])/970*1023),Math.floor((y-bounds[2])/760*1023),Math.floor((z-bounds[4])/660*1023));accepted++}
 // Spatial ordering puts semantic subclusters into nearby pieces of the density field.
 const targets=Array.from({length:n},(_,i)=>i).sort((a,b)=>codes[a]-codes[b]);const groups=new Map();for(let i=0;i<n;i++){const key=descriptors.categories[i]+':'+descriptors.clusters[i];if(!groups.has(key))groups.set(key,[]);groups.get(key).push(i)}
 const orderedGroups=[...groups.values()].sort((a,b)=>descriptors.categories[a[0]]-descriptors.categories[b[0]]||descriptors.clusters[a[0]]-descriptors.clusters[b[0]]),order=[];
 for(const group of orderedGroups){group.sort((a,b)=>descriptors.semantic[a*2]-descriptors.semantic[b*2]||descriptors.semantic[a*2+1]-descriptors.semantic[b*2+1]);order.push(...group)}
 const positions=new Float32Array(n*3),appearance=new Float32Array(n*4);;
 for(let k=0;k<n;k++){const i=order[k],j=targets[k];positions.set(samples.subarray(j*3,j*3+3),i*3);const h=descriptors.hashes[i],u=hash3(h&1023,(h>>>10)&1023,h>>>20,c.seed+3),v=hash3(h&1023,h>>>10,7,c.seed+9),bright=u>.962;
  appearance[i*4]=bright?1.7+(u-.962)/.038*1.3:.55+Math.pow(u,1.8)*1.05;
  appearance[i*4]*=.75+.55*Math.sqrt(energy[j]);appearance[i*4+1]=(.38+Math.pow(v,.7)*.72)*(bright?1.5:1)*(.55+.45*Math.sqrt(energy[j]));appearance[i*4+2]=bright?.6:0.08+u*.10;appearance[i*4+3]=v*6.283185;
 }
 return {positions,appearance,config:c,home:{target:[5,-5,0],direction:[.08,.035,1]},stats:{count:n,seed:c.seed,attempts,volume:true,minimumSpacing:separation,softEnvelope:true,algorithm:'asymmetric 3D cloud density × domain-warped multi-octave noise + diffuse halo',grid:[nx,ny,nz]}}
}
