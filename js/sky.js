// 天空、海、四個時段的光。所有時段共用同一組 uniform，切換時慢慢滑過去。
import * as THREE from 'three';
import { G } from './terrain.js';

const C = h => new THREE.Color(h), V = (x, y, z) => new THREE.Vector3(x, y, z).normalize();
export const TIMES = {
  dawn:  { sun: V(.80, .12, .52), sc: C(0xffb27a), si: 3.0, zen: C(0x3a6ea8), hor: C(0xffcfa0), deep: C(0x12435c), shal: C(0x4b8f92), hs: C(0xb9cbe6), hg: C(0x5f5a4a), hi: 1.5, night: .3, cloud: C(0xffd9bd), exp: 1.0 },
  noon:  { sun: V(.62, .66, -.42), sc: C(0xfff0d6), si: 3.5, zen: C(0x1259b5), hor: C(0x9ccfee), deep: C(0x06506f), shal: C(0x2fa7a4), hs: C(0xc9e2f7), hg: C(0x62705a), hi: 1.35, night: 0, cloud: C(0xffffff), exp: 1.12 },
  dusk:  { sun: V(-.80, .24, -.42), sc: C(0xff9d62), si: 2.6, zen: C(0x46589a), hor: C(0xf6b5a4), deep: C(0x1d3f63), shal: C(0x64798f), hs: C(0xb3a9d2), hg: C(0x5b4b4a), hi: 1.35, night: .6, cloud: C(0xffb9a0), exp: 1.0 },
  night: { sun: V(-.35, .60, -.35), sc: C(0x9dbbf2), si: 1.7, zen: C(0x050d22), hor: C(0x1d3556), deep: C(0x051624), shal: C(0x12384a), hs: C(0x4f70aa), hg: C(0x1c2834), hi: 2.1, night: 1, cloud: C(0x3c5378), exp: 1.1 },
};
function noiseTexture() { // 可無縫重複的雲狀雜訊；rgba = 四個不同種子
  const n = 256, d = new Uint8Array(n * n * 4);
  for (let c = 0; c < 4; c++) {
    const f = new Float32Array(n * n); let amp = 1;
    for (let p = 4; p <= 64; p *= 2, amp *= .52) {
      const r = Float32Array.from({ length: p * p }, (_, i) => { const s = Math.sin((i + 1) * 12.9898 + p * 78.233 + c * 37.7) * 43758.5453; return s - Math.floor(s); });
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const u = x / n * p, v = y / n * p, i = u | 0, j = v | 0; let a = u - i, b = v - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b);
        const i1 = (i + 1) % p, j1 = (j + 1) % p;
        f[y * n + x] += amp * ((r[j * p + i] * (1 - a) + r[j * p + i1] * a) * (1 - b) + (r[j1 * p + i] * (1 - a) + r[j1 * p + i1] * a) * b);
      }
    }
    let lo = 9, hi = -9; for (const v of f) { if (v < lo) lo = v; if (v > hi) hi = v; }
    for (let k = 0; k < f.length; k++) d[k * 4 + c] = (f[k] - lo) / (hi - lo) * 255;
  }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const c = v => ({ value: v });
export function makeUniforms() {
  const T = TIMES.noon;
  return { uNoise: c(noiseTexture()), uShore: c(null), uTime: c(0), uSun: c(T.sun.clone()), uSunC: c(T.sc.clone()), uZen: c(T.zen.clone()), uHor: c(T.hor.clone()), uDeep: c(T.deep.clone()), uShal: c(T.shal.clone()), uCloud: c(T.cloud.clone()), uNight: c(0), uFog: c(.0016) };
}
const SKY = `uniform vec3 uSun,uSunC,uZen,uHor,uCloud;uniform float uNight,uTime;uniform sampler2D uNoise;
vec3 skyBase(vec3 d){float h=max(d.y,0.);vec3 c=mix(uHor,uZen,pow(smoothstep(0.,.62,h),.62));
 float s=max(dot(d,uSun),0.);float low=1.-smoothstep(.1,.6,uSun.y);
 c+=uSunC*(pow(s,6.)*.28*low+pow(s,60.)*.22)*(1.-uNight*.65);return c;}`;
export function makeSky(U) {
  const m = new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 vD;${SKY}
    void main(){vec3 d=normalize(vD);vec3 c=skyBase(d);
     float s=max(dot(d,uSun),0.);c+=uSunC*smoothstep(.99935,.9997,s)*mix(3.5,1.2,uNight);
     if(d.y>0.){
      vec2 g=d.xz*220.;vec2 id=floor(g);float st=fract(sin(dot(id,vec2(41.3,289.1)))*43758.5);vec2 o=fract(g)-.5;c+=vec3(.9,.95,1.)*step(.985,st)*smoothstep(.3,.05,length(o))*smoothstep(.75,1.,uNight)*smoothstep(.02,.3,d.y);
      vec2 q=d.xz/(d.y+.16)*.075+uTime*.0006;float n=texture2D(uNoise,q).r*.62+texture2D(uNoise,q*2.7+.3).g*.27+texture2D(uNoise,q*7.).b*.13;
      float k=smoothstep(.56,.72,n)*smoothstep(.012,.085,d.y);
      vec2 l=normalize(uSun.xz+1e-3)*.022;float sh=texture2D(uNoise,q+l).r;
      vec3 cc=mix(uCloud,mix(uHor,uZen,.45),clamp((sh-.45)*1.0,0.,.55));cc+=uSunC*pow(s,8.)*.25*(1.-uNight*.7);
      c=mix(c,cc,k*.93);}
     gl_FragColor=vec4(c,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), m); s.frustumCulled = false; s.renderOrder = -1; return s;
}
export function makeSea(U) {
  const m = new THREE.ShaderMaterial({ uniforms: U, fog: false,
    vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `varying vec3 vW;uniform vec3 uDeep,uShal;uniform float uFog;uniform sampler2D uShore;${SKY}
    float wave(vec2 p){float t=uTime;return texture2D(uNoise,p*.0105+vec2(t*.0030,t*.0012)).r*1.5+texture2D(uNoise,p*.031+vec2(-t*.0045,t*.005)).g*.75+texture2D(uNoise,p*.11+vec2(t*.013,-t*.010)).b*.26;}
    void main(){vec3 E=cameraPosition-vW;float dist=length(E);vec3 v=E/dist;vec2 p=vW.xz;
     float e=.35+dist*.0045;float h=wave(p);vec3 n=normalize(vec3(h-wave(p+vec2(e,0.)),e*(1.05+dist*.010),h-wave(p+vec2(0.,e))));
     vec2 uv=(p-vec2(${G.x0}.,${G.z0}.)+1.)/vec2(${G.nx * G.step}.,${G.nz * G.step}.);
     vec2 sh=vec2(1.);if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.)sh=texture2D(uShore,uv).rg;
     float d=sh.r*40.;
     float day=1.-uNight*.72;
     vec3 body=mix(uShal,uDeep,smoothstep(0.,15.,d+(h-1.2)*3.));body*=.82+h*.16;
     vec3 r=reflect(-v,n);r.y=abs(r.y)+.02;
     float F=.02+.72*pow(1.-max(dot(n,v),0.),5.);
     vec3 c=mix(body,skyBase(normalize(r)),clamp(F,0.,.85));
     float sp=max(dot(normalize(r),uSun),0.);c+=uSunC*(pow(sp,240.)*2.2+pow(sp,28.)*.13)*(1.-uNight*.35);
     float open=uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.?texture2D(uShore,uv).b:1.;float fz=texture2D(uNoise,p*.09+uTime*.004).r*.6+texture2D(uNoise,p*.33-uTime*.006).g*.4;
     float band=sin(d*1.75+uTime*.75+fz*5.)*.5+.5;
     float foam=smoothstep(5.8,.2,d)*smoothstep(.52,.80,band*.42+fz*.72)+smoothstep(1.5,.3,d)*smoothstep(.36,.6,fz);
     foam*=.12+.88*open;foam+=smoothstep(1.86,2.05,h)*.35*smoothstep(260.,20.,dist);
     c=mix(c,vec3(.93,.97,.97)*day,clamp(foam,0.,.92)*.9);
     float fog=1.-exp(-pow(dist*uFog,2.));vec3 fd=normalize(vec3(-v.x,.012,-v.z));
     c=mix(c,skyBase(fd),clamp(fog+smoothstep(700.,1500.,dist),0.,1.));
     gl_FragColor=vec4(c,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }` });
  const s = new THREE.Mesh(new THREE.CircleGeometry(2400, 64).rotateX(-Math.PI / 2), m); s.position.set(0, 0, 0); return s;
}
