// Abdullah Ejaz — Portfolio V6 · fixed 3D background (Three.js)
// A noise-displaced iridescent core, wire shell, orbit rings and a particle galaxy
// that follow the mouse and travel through the page as you scroll.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

const canvas = document.getElementById('webgl');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isMobile = matchMedia('(max-width: 860px)').matches;

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: !isMobile, alpha: true, powerPreference: 'high-performance' });
} catch (e) { canvas.style.display = 'none'; throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio, isMobile ? 1.5 : 1.75));
renderer.setClearColor(0x000000, 0);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x07060e, 0.045);
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
camera.position.set(0, 0, 8);

/* ---------------- shared simplex noise (Ashima / Stefan Gustavson, MIT) */
const NOISE = /* glsl */`
vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}
vec4 mod289(vec4 x){return x-floor(x*(1./289.))*289.;}
vec4 permute(vec4 x){return mod289(((x*34.)+1.)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1./6.,1./3.);const vec4 D=vec4(0.,.5,1.,2.);
  vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
  float n_=.142857142857;vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.*x_);
  vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.+1.;vec4 s1=floor(b1)*2.+1.;vec4 sh=-step(h,vec4(0.));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);m=m*m;
  return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`;

/* ---------------------------------------------------------------- core */
const uniforms = {
  uTime: { value: 0 },
  uAmp: { value: 0.32 },
  uFreq: { value: 0.9 },
  uHover: { value: 0 },
  uScroll: { value: 0 },
  uBright: { value: 1 },
};
const core = new THREE.Mesh(
  new THREE.IcosahedronGeometry(1.55, isMobile ? 28 : 56),
  new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */`
      uniform float uTime,uAmp,uFreq,uHover;
      varying vec3 vN; varying vec3 vView; varying float vD;
      ${NOISE}
      void main(){
        vec3 p=position;
        float n=snoise(normal*uFreq+vec3(uTime*.22));
        float n2=snoise(normal*uFreq*2.6-vec3(uTime*.31))*.35;
        float d=(n+n2)*(uAmp+uHover*.18);
        p+=normal*d; vD=d;
        // approximate displaced normal via neighbouring samples
        vec3 t=normalize(cross(normal,vec3(0.,1.,.001)));vec3 b=normalize(cross(normal,t));
        float e=.03;
        vec3 n1=normalize(normal+t*e),n3=normalize(normal+b*e);
        float d1=(snoise(n1*uFreq+vec3(uTime*.22))+snoise(n1*uFreq*2.6-vec3(uTime*.31))*.35)*(uAmp+uHover*.18);
        float d3=(snoise(n3*uFreq+vec3(uTime*.22))+snoise(n3*uFreq*2.6-vec3(uTime*.31))*.35)*(uAmp+uHover*.18);
        vec3 pa=position+t*e*1.55+n1*d1, pb=position+b*e*1.55+n3*d3;
        vec3 nn=normalize(cross(pa-p,pb-p));
        if(dot(nn,normal)<0.) nn=-nn;
        vN=normalize(normalMatrix*nn);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        vView=normalize(-mv.xyz);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: /* glsl */`
      uniform float uTime,uScroll,uBright;
      varying vec3 vN; varying vec3 vView; varying float vD;
      vec3 pal(float t){ // teal → sky → violet iridescence
        return .5+.5*cos(6.28318*(vec3(1.,1.,1.)*t+vec3(.75,.55,.35)+vec3(0.,.1,.2)));
      }
      void main(){
        vec3 n=normalize(vN);
        float fres=pow(1.-max(dot(n,vView),0.),2.4);
        vec3 L=normalize(vec3(-.4,.8,.6));
        float diff=max(dot(n,L),0.);
        float spec=pow(max(dot(reflect(-L,n),vView),0.),48.);
        vec3 teal=vec3(.71,.61,1.), violet=vec3(.45,.89,1.), deep=vec3(.05,.03,.1);
        float band=.5+.5*sin(n.y*5.+n.x*3.+uTime*.5+uScroll*6.);
        vec3 irid=mix(teal,violet,band);
        irid=mix(irid,pal(n.y*.5+vD+uScroll*.6),.25);
        vec3 col=deep+irid*diff*.45+irid*fres*1.45+vec3(1.,.95,.9)*spec*1.1;
        col+=teal*smoothstep(.15,.5,vD)*.25;
        gl_FragColor=vec4(col*uBright,1.);
      }`,
  })
);

/* wire shell */
const shell = new THREE.LineSegments(
  new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(2.25, 2)),
  new THREE.LineBasicMaterial({ color: 0xb69cff, transparent: true, opacity: 0.12 })
);

/* rings */
const ringMat = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, side: THREE.DoubleSide });
const ring1 = new THREE.Mesh(new THREE.TorusGeometry(2.75, 0.008, 8, 220), ringMat(0xb69cff, 0.55));
const ring2 = new THREE.Mesh(new THREE.TorusGeometry(3.25, 0.006, 8, 220), ringMat(0x7fe3ff, 0.45));
ring1.rotation.set(1.2, 0.2, 0); ring2.rotation.set(1.9, -0.5, 0.4);

/* small satellites travelling on the rings */
const satGeo = new THREE.SphereGeometry(0.06, 16, 16);
const sat1 = new THREE.Mesh(satGeo, new THREE.MeshBasicMaterial({ color: 0xb69cff }));
const sat2 = new THREE.Mesh(satGeo, new THREE.MeshBasicMaterial({ color: 0xff8fd0 }));
ring1.add(sat1); ring2.add(sat2);

/* soft glow halo behind the core */
const halo = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.ShaderMaterial({
  uniforms: { uTime: uniforms.uTime, uBright: uniforms.uBright },
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform float uTime,uBright;varying vec2 vUv;
    void main(){vec2 p=vUv-.5;float d=length(p);float a=atan(p.y,p.x);
      float g=smoothstep(.5,.0,d);g=pow(g,2.6);
      vec3 c=mix(vec3(.71,.61,1.),vec3(1.,.56,.82),.5+.5*sin(a*2.+uTime*.4));
      gl_FragColor=vec4(c*g*.55*uBright,g);}`,
}));
halo.position.z = -1.2;

const hero = new THREE.Group();
hero.add(halo, core, shell, ring1, ring2);
scene.add(hero);

/* --------------------------------------------------------- particle galaxy */
const COUNT = isMobile ? 1400 : 3200;
const pos = new Float32Array(COUNT * 3), seed = new Float32Array(COUNT), col = new Float32Array(COUNT * 3);
const cA = new THREE.Color(0xb69cff), cB = new THREE.Color(0x7fe3ff), cC = new THREE.Color(0xf1e9ff);
for (let i = 0; i < COUNT; i++) {
  const r = 4 + Math.pow(Math.random(), 0.7) * 16;
  const th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
  pos.set([r * Math.sin(ph) * Math.cos(th), r * Math.sin(ph) * Math.sin(th) * 0.7, r * Math.cos(ph) - 4], i * 3);
  seed[i] = Math.random();
  const c = Math.random() < 0.45 ? cA : Math.random() < 0.5 ? cB : cC;
  col.set([c.r, c.g, c.b], i * 3);
}
const pGeo = new THREE.BufferGeometry();
pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
pGeo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
pGeo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
const pUniforms = { uTime: uniforms.uTime, uPR: { value: renderer.getPixelRatio() } };
const particles = new THREE.Points(pGeo, new THREE.ShaderMaterial({
  uniforms: pUniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: /* glsl */`
    uniform float uTime,uPR; attribute float aSeed; attribute vec3 aColor;
    varying vec3 vC; varying float vA;
    void main(){
      vec3 p=position; p.y+=sin(uTime*.3+aSeed*20.)*.15;
      vec4 mv=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*mv;
      gl_PointSize=(1.2+aSeed*2.6)*uPR*(16./-mv.z);
      vC=aColor; vA=.35+.65*(.5+.5*sin(uTime*1.4+aSeed*40.));
    }`,
  fragmentShader: /* glsl */`
    varying vec3 vC; varying float vA;
    void main(){ float d=length(gl_PointCoord-.5); float a=smoothstep(.5,0.,d); gl_FragColor=vec4(vC,a*a*vA*.85); }`,
}));
scene.add(particles);

/* ------------------------------------------------------------- layout */
let vw = 1, vh = 1;
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  vh = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
  vw = vh * camera.aspect;
  dirty = true;
}

// scroll keyframes: [progress, x (fraction of view width), y (fraction of view height), scale, brightness]
const KEYS = isMobile
  ? [[0, .42, .3, .5, .6], [.1, .4, .05, .5, .45], [.35, -.42, 0, .5, .4], [.6, .42, 0, .5, .4], [.85, -.4, 0, .5, .45], [1, 0, .12, .62, .8]]
  : [[0, .22, .02, 1, 1], [.1, -.36, .05, .8, .6], [.3, .38, 0, .7, .45], [.56, -.38, .05, .7, .4], [.8, .36, -.02, .75, .5], [1, .02, .06, 1, .95]];
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);
function sample(p) {
  for (let i = 0; i < KEYS.length - 1; i++) {
    const a = KEYS[i], b = KEYS[i + 1];
    if (p <= b[0]) { const t = ease((p - a[0]) / (b[0] - a[0])); return a.map((v, k) => lerp(v, b[k], t)); }
  }
  return KEYS[KEYS.length - 1];
}

/* -------------------------------------------------------------- input */
let mx = 0, my = 0, tmx = 0, tmy = 0, hover = 0, thover = 0;
addEventListener('pointermove', e => {
  tmx = e.clientX / innerWidth - 0.5; tmy = e.clientY / innerHeight - 0.5;
  // energise the core when the pointer is near it on screen
  const v = core.getWorldPosition(new THREE.Vector3()).project(camera);
  const sx = (v.x * .5 + .5) * innerWidth, sy = (-v.y * .5 + .5) * innerHeight;
  thover = Math.max(0, 1 - Math.hypot(e.clientX - sx, e.clientY - sy) / (Math.min(innerWidth, innerHeight) * .45));
  dirty = true;
}, { passive: true });
addEventListener('resize', resize);
addEventListener('scroll', () => { dirty = true; }, { passive: true });

/* --------------------------------------------------------------- loop */
const motion = () => window.__motion || { paused: reduced };
let dirty = true, time = 0, last = performance.now(), cur = sample(0), visible = !document.hidden;
document.addEventListener('visibilitychange', () => { visible = !document.hidden; last = performance.now(); });
addEventListener('motionchange', () => { dirty = true; });

function frame(now) {
  requestAnimationFrame(frame);
  if (!visible) return;
  const dt = Math.min((now - last) / 1000, 0.05); last = now;
  const paused = motion().paused;
  if (paused && !dirty) return;
  dirty = false;
  if (!paused) time += dt;

  const sc = window.__scroll || { p: 0 };
  const target = sample(sc.p);
  const k = paused ? 1 : 1 - Math.pow(0.002, dt);             // frame-rate independent smoothing
  cur = cur.map((v, i) => lerp(v, target[i], k));
  mx = lerp(mx, paused ? 0 : tmx, k); my = lerp(my, paused ? 0 : tmy, k);
  hover = lerp(hover, paused ? 0 : thover, k * .6);

  uniforms.uTime.value = time;
  uniforms.uScroll.value = sc.p;
  uniforms.uHover.value = hover;
  uniforms.uBright.value = cur[4];

  hero.position.set(cur[1] * vw + mx * .4, cur[2] * vh - my * .3, 0);
  const s = cur[3] * (isMobile ? 1 : Math.min(1, camera.aspect / 1.4));
  hero.scale.setScalar(s);
  core.rotation.set(time * .12 + my * .5 + sc.p * 3, time * .18 + mx * .8, 0);
  halo.lookAt(camera.position);
  shell.rotation.set(-time * .05 + sc.p * 2, -time * .08 - mx * .4, time * .03);
  ring1.rotation.z = time * .35 + sc.p * 4; ring2.rotation.z = -time * .25 - sc.p * 3;
  sat1.position.set(Math.cos(time * 1.1) * 2.75, Math.sin(time * 1.1) * 2.75, 0);
  sat2.position.set(Math.cos(-time * .8 + 2) * 3.25, Math.sin(-time * .8 + 2) * 3.25, 0);

  particles.rotation.y = time * .015 + mx * .15 + sc.p * .8;
  particles.rotation.x = my * .1;
  particles.position.y = sc.p * 4;
  camera.position.x = mx * .35; camera.position.y = -my * .25;
  camera.lookAt(0, 0, 0);

  renderer.render(scene, camera);
}
resize();
requestAnimationFrame(frame);
canvas.classList.add('ready');
