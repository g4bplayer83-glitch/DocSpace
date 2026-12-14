"use client";import{a as re}from"./chunk-AQANWCNB.js";import{a as Ee}from"./chunk-AEFWIJBE.js";import{c as V}from"./chunk-2RUN43TJ.js";var g=V(Ee());var U=V(re()),N=8,Le=1.8,ae={up:[0,1],down:[0,-1],left:[-1,0],right:[1,0]},Ce=`#version 300 es
in vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`,Fe=`
float hash(vec3 p3) {
  p3 = fract(p3 * 0.1031);
  p3 += dot(p3, p3.zyx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float smin(float a, float b, float k) {
  float r = exp2(-a / k) + exp2(-b / k);
  return -k * log2(r);
}

float sinlerp(float a, float b, float w) {
  return mix(a, b, (sin(w * 3.14159265 - 3.14159265 / 2.0) + 1.0) / 2.0);
}

float vn(vec2 p, float s, float seed) {
  vec2 cellp = floor(p / s);
  vec2 relp = mod(p, s);
  float g1 = hash(vec3(cellp, seed));
  float g2 = hash(vec3(cellp.x + 1.0, cellp.y, seed));
  float g3 = hash(vec3(cellp.x + 1.0, cellp.y + 1.0, seed));
  float g4 = hash(vec3(cellp.x, cellp.y + 1.0, seed));
  float bx = sinlerp(g1, g2, relp.x / s);
  float tx = sinlerp(g4, g3, relp.x / s);
  return sinlerp(bx, tx, relp.y / s);
}

float dbn(vec2 p, float s, float seed) {
  float o = s / 2.0;
  float n0 = vn(p, s, seed);
  float n1 = vn(p + vec2(o, o), s, seed + 0.1);
  float n2 = vn(p + vec2(-o, o), s, seed + 0.2);
  float n3 = vn(p + vec2(o, -o), s, seed + 0.3);
  float n4 = vn(p + vec2(-o, -o), s, seed + 0.4);
  return (2.0 * n0 + 1.5 * n1 + 1.25 * n2 + 1.125 * n3 + n4) / 7.0;
}
`,ke=`#version 300 es
precision highp float;
precision highp int;
uniform vec2 uResolution;
uniform float uTime;
uniform vec2 uFlow;
uniform float uSpeed;
uniform float uScale;
uniform float uTurbulence;
uniform float uFluidity;
uniform float uRimWidth;
uniform float uSharpness;
uniform float uShimmer;
uniform float uGlow;
uniform float uLine;
uniform float uMaxHalf;
uniform vec3 uColors[${N}];
uniform int uColorCount;
uniform vec4 uMagnet;
uniform vec4 uSwirl;
uniform float uReveal;
uniform float uLight;
uniform float uOpaque;
uniform vec3 uBackground;
uniform float uOpacity;
out vec4 outColor;
${Fe}

vec3 palette(float h) {
  float x = clamp(h, 0.0, 1.0) * float(uColorCount - 1);
  int i = int(floor(x));
  int j = min(i + 1, uColorCount - 1);
  return mix(uColors[i], uColors[j], smoothstep(0.0, 1.0, x - float(i)));
}

void main() {
  float ref = 700.0 / max(uScale, 0.05);
  vec2 frag = gl_FragCoord.xy;
  vec2 toMagnet = (frag - uMagnet.xy) / uResolution.y;
  float pull = uMagnet.z * exp(-dot(toMagnet, toMagnet) / (uMagnet.w * uMagnet.w));
  if (pull > 0.001) {
    float angle = pull * 0.55;
    float c = cos(angle);
    float s = sin(angle);
    frag = uMagnet.xy + mat2(c, s, -s, c) * (frag - uMagnet.xy);
  }
  if (uSwirl.w > 0.0) {
    vec2 d = frag - uSwirl.xy;
    float reach = uSwirl.z;
    float angle = uSwirl.w * exp(-dot(d, d) / (reach * reach));
    float c = cos(angle);
    float s = sin(angle);
    frag = uSwirl.xy + mat2(c, s, -s, c) * d;
  }
  vec2 p = frag / uResolution.y * ref;

  float spd = 200.0 * uSpeed;
  float t = uTime;
  vec2 dir = uFlow;
  vec2 perp = vec2(-dir.y, dir.x);
  float distort1 = vn(p + perp * (t * spd), 60.0, 10.0) * 50.0 * uTurbulence;
  float distort2 = vn(p - perp * (t * spd), 120.0, 15.0) * 100.0 * uTurbulence;
  float peaks = dbn(p + distort1 + dir * (t * spd * 0.5), 40.0, 1.0);
  float peaks2 = dbn(p + distort2 - dir * (t * spd * 0.5), 40.0, 0.0);
  float field = smin(peaks, peaks2, max(uFluidity, 0.001));

  float slope = length(vec2(dFdx(field), dFdy(field)));
  float gap = abs(field - 0.4);
  float pixels = gap / max(slope, 1e-6);
  float halfBand = max(uRimWidth, 0.001) * 0.5;
  float across = max(gap / halfBand, pixels / uMaxHalf);
  float band = 5.0 * uRimWidth * (1.0 - across);
  float reveal = smoothstep(0.2, 0.85, pull);
  float shimmer = vn(p + dir * (t * spd * 0.5), 60.0, 12.0) * uShimmer * (1.0 - reveal * 0.75);
  float lit = clamp(band - shimmer, 0.0, 1.0);
  float glow = pow(lit, uSharpness) * uGlow * (1.0 + reveal * 0.25);
  float core = uLine > 0.0 ? smoothstep(uLine + 0.75, uLine - 0.75, pixels) * max(smoothstep(0.08, 0.6, glow), reveal) : 0.0;
  float shine = clamp(glow, 0.0, 1.0);
  float energy = max(shine * shine, core * 0.85) * uReveal;

  float h = clamp(0.5 + (peaks - peaks2) * 0.8, 0.0, 1.0);
  vec3 tint = palette(h);

  if (uLight > 0.5) {
    float chroma = max(tint.r, max(tint.g, tint.b)) - min(tint.r, min(tint.g, tint.b));
    vec3 ink = mix(vec3(0.07, 0.07, 0.08), tint * 0.55, clamp(chroma * 1.6, 0.0, 1.0));
    float cover = energy * uOpacity;
    outColor = uOpaque > 0.5 ? vec4(mix(uBackground, ink, cover), 1.0) : vec4(ink * cover, cover);
    return;
  }

  vec3 light = tint * energy * uOpacity;
  outColor = uOpaque > 0.5 ? vec4(uBackground + light, 1.0) : vec4(light, max(light.r, max(light.g, light.b)));
}`,se=(n,c,m)=>Math.min(m,Math.max(c,n)),le=(n,c,m)=>{let r=n.createShader(c);return r?(n.shaderSource(r,m),n.compileShader(r),n.getShaderParameter(r,n.COMPILE_STATUS)?r:(n.deleteShader(r),null)):null},Te=n=>{let c=le(n,n.VERTEX_SHADER,Ce),m=le(n,n.FRAGMENT_SHADER,ke),r=n.createProgram();if(!c||!m||!r)return null;if(n.attachShader(r,c),n.attachShader(r,m),n.bindAttribLocation(r,0,"aPosition"),n.linkProgram(r),n.deleteShader(c),n.deleteShader(m),!n.getProgramParameter(r,n.LINK_STATUS))return n.deleteProgram(r),null;let C={},P=n.getProgramParameter(r,n.ACTIVE_UNIFORMS);for(let A=0;A<P;A++){let E=n.getActiveUniform(r,A);E&&(C[E.name.replace("[0]","")]=n.getUniformLocation(r,E.name))}return{program:r,uniforms:C}},Pe=({colors:n=["#ffffff","#ffffff","#ffffff"],speed:c=.5,scale:m=1.6,turbulence:r=1,fluidity:C=.1,rimWidth:P=.2,sharpness:A=2.5,shimmer:E=1.5,glow:ue=2,lineWidth:fe=1,flowDirection:ce="down",opacity:me=1,mouseInteraction:de=!0,mouseStrength:pe=1,mouseRadius:he=.35,mouseDampening:ve=.15,clickSwirl:ge=!0,intro:xe=!0,lightMode:we=!1,transparent:ye=!0,backgroundColor:Me,paused:be=!1,dpr:Se,mixBlendMode:q,className:z="",style:G,...Re})=>{let H=(0,g.useRef)(null),X=(0,g.useRef)(null),O=(0,g.useRef)(null),$={colors:Array.isArray(n)&&n.length?n.slice(0,N):["#ffffff"],speed:c,scale:Math.max(.05,m),turbulence:r,fluidity:Math.max(.001,C),rimWidth:Math.max(.001,P),sharpness:Math.max(.1,A),shimmer:Math.max(0,E),glow:Math.max(0,ue),lineWidth:Math.max(0,fe),flow:ae[ce]??ae.down,opacity:se(me,0,1),mouseInteraction:de,mouseStrength:Math.max(0,pe),mouseRadius:Math.max(.01,he),mouseDampening:Math.max(0,ve),clickSwirl:ge,intro:xe,lightMode:we,transparent:ye,backgroundColor:Me,paused:be,dpr:Se},p=(0,g.useRef)($);return p.current=$,(0,g.useEffect)(()=>{let x=H.current,f=X.current,e=f?.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1});if(!x||!f||!e)return;let F=Te(e);if(!F)return;let i=F.uniforms,Y=e.createBuffer(),_=e.createVertexArray();e.bindVertexArray(_),e.bindBuffer(e.ARRAY_BUFFER,Y),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0);let w=document.createElement("canvas").getContext("2d",{willReadFrequently:!0}),I=new Map,j=(t,o)=>{if(!t)return o;let a=String(t);if(I.has(a))return I.get(a);let s=o;if(w){w.clearRect(0,0,1,1),w.fillStyle="#000000",w.fillStyle=a,w.fillRect(0,0,1,1);let[d,R,v]=w.getImageData(0,0,1,1).data;s=[d/255,R/255,v/255]}return I.set(a,s),s},K=new Float32Array(N*3),L=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches??!1,l={x:0,y:0,inside:!1},u={x:0,y:0,active:0},h={x:0,y:0,age:10},J=0,y=p.current.intro&&!L?0:1,M=0,b=0,k=!0,W=()=>{let t=p.current,o=f.width/Math.max(1,x.clientWidth);t.colors.forEach((R,v)=>K.set(j(R,[1,1,1]),v*3));let a=Math.min(1,y);e.viewport(0,0,f.width,f.height),e.useProgram(F.program),e.bindVertexArray(_),e.uniform2f(i.uResolution,f.width,f.height),e.uniform1f(i.uTime,J),e.uniform2f(i.uFlow,t.flow[0],t.flow[1]),e.uniform1f(i.uSpeed,t.speed),e.uniform1f(i.uScale,t.scale),e.uniform1f(i.uTurbulence,t.turbulence),e.uniform1f(i.uFluidity,t.fluidity),e.uniform1f(i.uRimWidth,t.rimWidth),e.uniform1f(i.uSharpness,t.sharpness),e.uniform1f(i.uShimmer,t.shimmer),e.uniform1f(i.uGlow,t.glow),e.uniform1f(i.uLine,t.lineWidth*o*.5),e.uniform1f(i.uMaxHalf,28*o),e.uniform3fv(i.uColors,K),e.uniform1i(i.uColorCount,t.colors.length),e.uniform4f(i.uMagnet,u.x,u.y,u.active*t.mouseStrength,t.mouseRadius);let s=h.age,d=1.9*Math.min(1,s/.23)*Math.exp(-Math.max(0,s-.23)*1.1);e.uniform4f(i.uSwirl,h.x,h.y,f.height*.22*(1+s*.5),s<6?d:0),e.uniform1f(i.uReveal,a*a*(3-2*a)),e.uniform1f(i.uLight,t.lightMode?1:0),e.uniform1f(i.uOpaque,t.transparent?0:1),e.uniform3fv(i.uBackground,j(t.backgroundColor,t.lightMode?[1,1,1]:[.0706,.0588,.0902])),e.uniform1f(i.uOpacity,t.opacity),e.drawArrays(e.TRIANGLES,0,3)},Q=t=>{if(M=0,!k||document.hidden)return;let o=p.current,a=b?se((t-b)/1e3,5e-4,.05):1/60;b=t;let s=o.paused||L?0:1;J+=a*s,h.age+=a,o.intro&&!L&&y<1?y=Math.min(1,y+a/Le):(!o.intro||L)&&(y=1);let d=o.mouseInteraction&&l.inside,R=o.mouseDampening>0?1-Math.exp(-a/o.mouseDampening):1;d&&(u.x+=(l.x-u.x)*R,u.y+=(l.y-u.y)*R);let v=d?1:0;u.active+=(v-u.active)*(1-Math.exp(-a/.3)),Math.abs(v-u.active)<.001&&(u.active=v),W(),s>0||u.active!==v||y<1||h.age<6?M=requestAnimationFrame(Q):b=0},S=()=>{!M&&k&&!document.hidden&&(M=requestAnimationFrame(Q))},B=()=>{let t=p.current,o=Math.max(1,x.clientWidth),a=Math.max(1,x.clientHeight),s=Math.min(t.dpr||window.devicePixelRatio||1,2);f.width=Math.max(1,Math.round(o*s)),f.height=Math.max(1,Math.round(a*s)),W(),S()},Ae=t=>{let o=x.getBoundingClientRect(),a=t.clientX-o.left,s=t.clientY-o.top,d=f.width/Math.max(1,o.width);l.inside=a>=0&&s>=0&&a<=o.width&&s<=o.height,l.x=a*d,l.y=(o.height-s)*d},D=t=>{let o=l.inside;Ae(t),l.inside&&!o&&u.active<.05&&(u.x=l.x,u.y=l.y),S()},Z=t=>{D(t),!(!l.inside||!p.current.clickSwirl||L)&&(h.x=l.x,h.y=l.y,h.age=0,S())},T=t=>{t.pointerType!=="mouse"&&(l.inside=!1)},ee=()=>{l.inside=!1},te=()=>{b=0,S()},ne=new ResizeObserver(B);ne.observe(x);let oe=new IntersectionObserver(t=>{k=t.some(o=>o.isIntersecting),k&&(b=0,S())});oe.observe(x),window.addEventListener("pointermove",D,{passive:!0}),window.addEventListener("pointerdown",Z,{passive:!0}),window.addEventListener("pointerup",T,{passive:!0}),window.addEventListener("pointercancel",T,{passive:!0}),document.documentElement.addEventListener("pointerleave",ee),document.addEventListener("visibilitychange",te),B();let ie=p.current.dpr;return O.current=()=>{let t=p.current;if(t.dpr!==ie){ie=t.dpr,B();return}M||W(),S()},()=>{cancelAnimationFrame(M),O.current=null,ne.disconnect(),oe.disconnect(),window.removeEventListener("pointermove",D),window.removeEventListener("pointerdown",Z),window.removeEventListener("pointerup",T),window.removeEventListener("pointercancel",T),document.documentElement.removeEventListener("pointerleave",ee),document.removeEventListener("visibilitychange",te),e.deleteProgram(F.program),e.deleteBuffer(Y),e.deleteVertexArray(_),f.isConnected||e.getExtension("WEBGL_lose_context")?.loseContext()}},[]),(0,g.useEffect)(()=>{O.current?.()}),(0,U.jsx)("div",{ref:H,className:`flux-lines-container${z?` ${z}`:""}`,style:q?{...G,mixBlendMode:q}:G,...Re,children:(0,U.jsx)("canvas",{ref:X,className:"flux-lines-canvas","aria-hidden":"true"})})},Be=Pe;export{Be as default};
