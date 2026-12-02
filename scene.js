// Native WebGL: ray-marched interlocking metallic rings. No CDN dependencies.
(()=>{
const canvas=document.querySelector('#hero3d'),gl=canvas.getContext('webgl',{alpha:true,antialias:false,powerPreference:'low-power'});
if(!gl){canvas.style.display='none';return}
const vertex='attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const fragment=`precision mediump float;
uniform vec2 res;uniform vec2 mouse;uniform float time;uniform float scroll;
mat2 rot(float a){return mat2(cos(a),-sin(a),sin(a),cos(a));}
float tor(vec3 p,float r){return length(vec2(length(p.xz)-r,p.y))-.16;}
float scene(vec3 p){p.xy=rot(.35+mouse.y*.3+scroll*.6)*p.xy;p.xz=rot(time*.18+mouse.x*.5)*p.xz;
float a=tor(p,1.05);p.yz=rot(1.5708)*p.yz;float b=tor(p,1.05);p.xy=rot(1.5708)*p.xy;return min(min(a,b),tor(p,.75));}
void main(){vec2 uv=(gl_FragCoord.xy*2.-res)/res.y;vec3 ro=vec3(0.,0.,4.4),rd=normalize(vec3(uv,-2.7));float t=0.;
for(int i=0;i<64;i++){float d=scene(ro+rd*t);if(d<.002||t>8.)break;t+=d*.8;}
vec3 bg=vec3(.055,.071,.086);vec3 p=ro+rd*t;
if(t<8.){vec2 e=vec2(.002,0.);vec3 n=normalize(vec3(scene(p+e.xyy)-scene(p-e.xyy),scene(p+e.yxy)-scene(p-e.yxy),scene(p+e.yyx)-scene(p-e.yyx)));
vec3 l=normalize(vec3(-2.,4.,4.));float diffuse=max(dot(n,l),0.);float spec=pow(max(dot(reflect(-l,n),-rd),0.),44.);float rim=pow(1.-max(dot(n,-rd),0.),2.);
vec3 metal=mix(vec3(.025,.12,.13),vec3(.3,.78,.74),diffuse);vec3 reflection=reflect(rd,n);float strip=pow(max(0.,sin(reflection.y*7.+reflection.x*3.)),12.);
bg=metal*(.25+diffuse*.7)+vec3(1.,.87,.7)*spec*1.5+vec3(.35,.55,.75)*rim*.7+vec3(.65,.7,.75)*strip*.5;
}gl_FragColor=vec4(pow(bg,vec3(.85)),1.);}`;
function compile(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
try{const program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,vertex));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('WebGL link failed');gl.useProgram(program);
const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);const a=gl.getAttribLocation(program,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
const uniforms=Object.fromEntries(['res','mouse','time','scroll'].map(k=>[k,gl.getUniformLocation(program,k)]));let mx=0,my=0,visible=true,last=0;let paused=matchMedia('(prefers-reduced-motion:reduce)').matches;let clock=0;
const button=document.querySelector('#motion');button.textContent=paused?'Play motion':'Pause motion';button.setAttribute('aria-pressed',String(paused));button.onclick=()=>{paused=!paused;document.documentElement.classList.toggle('motion-paused',paused);button.textContent=paused?'Play motion':'Pause motion';button.setAttribute('aria-pressed',String(paused));};
addEventListener('pointermove',e=>{if(!paused){mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5}},{passive:true});new IntersectionObserver(es=>visible=es[0].isIntersecting).observe(canvas);
function frame(now){requestAnimationFrame(frame);if(now-last<33)return;const dt=Math.min((now-last)/1000,.05);last=now;if(document.hidden||!visible)return;if(!paused)clock+=dt;const r=canvas.getBoundingClientRect();let scale=Math.min(devicePixelRatio,1.25);let w=Math.max(1,Math.round(r.width*scale)),h=Math.max(1,Math.round(r.height*scale));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h)}gl.uniform2f(uniforms.res,w,h);gl.uniform2f(uniforms.mouse,mx,my);gl.uniform1f(uniforms.time,clock);gl.uniform1f(uniforms.scroll,paused?0:Math.min(scrollY/innerHeight,2));gl.drawArrays(gl.TRIANGLES,0,6)}requestAnimationFrame(frame);
}catch(e){console.error(e);canvas.style.display='none'}
})();
