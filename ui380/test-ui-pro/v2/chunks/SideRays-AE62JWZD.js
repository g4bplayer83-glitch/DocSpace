"use client";import{a as ae}from"./chunk-AQANWCNB.js";import{a as Fe}from"./chunk-AEFWIJBE.js";import{c as Y}from"./chunk-2RUN43TJ.js";var h=Y(Fe());var G=Y(ae()),Le=24e5,O=Math.PI*2,re={"top-right":{flipX:0,flipY:0,side:0},"top-left":{flipX:1,flipY:0,side:0},"bottom-right":{flipX:0,flipY:1,side:0},"bottom-left":{flipX:1,flipY:1,side:0},right:{flipX:0,flipY:0,side:1},left:{flipX:1,flipY:0,side:1}},Ce=`#version 300 es
const vec2 corners[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
void main() {
  gl_Position = vec4(corners[gl_VertexID], 0.0, 1.0);
}`,Ie=`#version 300 es
precision highp float;
uniform vec2 uResolution;
uniform float uTime;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform float uBlend;
uniform float uIntensity;
uniform float uSpread;
uniform float uDensity;
uniform float uSharpness;
uniform float uFalloff;
uniform float uGlow;
uniform float uSaturation;
uniform float uDust;
uniform float uOpacity;
uniform float uReveal;
uniform float uLight;
uniform vec3 uFrame;
uniform float uAim;
uniform vec3 uFocus;
uniform float uSway;
out vec4 fragColor;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = p - i;
  vec2 w = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, w.x), mix(c, d, w.x), w.y);
}

float shafts(float u, float t, float seed, float aa) {
  float sway = (0.4 * sin(t * 0.31 + seed) + 0.24 * sin(t * 0.17 + seed * 2.3)) * uSway;
  float n = 0.7 * noise(vec2(u + sway + seed, t * 0.3)) + 0.3 * noise(vec2(u * 2.4 + sway * 1.5 + seed * 1.7, t * 0.45 + 3.0));
  float width = mix(0.5, 0.1, uSharpness);
  float s = mix(smoothstep(0.5 - width, 0.5 + width, n), 0.5, aa);
  return mix(0.05, 1.0, s);
}

float motes(vec2 p, float cell, float t, float seed) {
  p += vec2(t * 0.021, -t * 0.013) + seed * 7.31;
  vec2 grid = p / cell;
  vec2 id = floor(grid);
  vec2 f = grid - id;
  float h = hash(id + seed);
  if (h > 0.5) return 0.0;
  vec2 center = 0.25 + 0.5 * vec2(hash(id + 1.7 + seed), hash(id + 3.1 + seed));
  center += 0.1 * vec2(sin(t * 0.7 + h * 31.0), cos(t * 0.6 + h * 23.0));
  float size = mix(0.035, 0.09, hash(id + 5.3 + seed));
  float edge = length(fwidth(grid)) * 0.7;
  float twinkle = 0.55 + 0.45 * sin(t * 1.9 + h * 41.0);
  return (1.0 - smoothstep(size - edge, size + edge, length(f - center))) * twinkle;
}

void main() {
  float aspect = uResolution.x / uResolution.y;
  vec2 q = (gl_FragCoord.xy - 0.5 * uResolution) / uResolution.y;
  if (uFrame.x > 0.5) q.x = -q.x;
  if (uFrame.y > 0.5) q.y = -q.y;
  vec2 source = uFrame.z > 0.5 ? vec2(aspect * 0.5 + 0.42, 0.3) : vec2(aspect * 0.5 + 0.1, 0.62);
  float heading = (uFrame.z > 0.5 ? 3.42 : -2.48) + uAim + 0.035 * sin(uTime * 0.21) * uSway;
  vec2 v = q - source;
  float r = length(v);
  float angle = mod(atan(v.y, v.x) - heading + 3.14159265, 6.28318531) - 3.14159265;
  float t = uTime;
  float u = angle * uDensity;
  float aa = smoothstep(0.12, 0.45, fwidth(u));
  float offset = uSpread * 0.22;
  float fanA = exp(-pow((angle + offset) / uSpread, 2.0) * 1.4);
  float fanB = exp(-pow((angle - offset) / (uSpread * 1.15), 2.0) * 1.4);
  float focus = 1.0 + uFocus.z * exp(-pow((angle - uFocus.x) / uFocus.y, 2.0));
  float lightA = fanA * shafts(u, t, 0.0, aa) * focus;
  float lightB = fanB * shafts(u * 0.83, t * 0.6, 17.0, aa) * focus;
  float reach = 1.0 / (1.0 + pow(r / 0.4, uFalloff));
  vec3 glowColor = mix(uColorA, uColorB, uBlend);
  vec3 light = (uColorA * lightA * (1.0 - uBlend) + uColorB * lightB * uBlend) * 2.0 * reach;
  light += glowColor * uGlow * exp(-pow(r / 0.4, 2.0));
  if (uDust > 0.0) {
    float sparkle = motes(q, 0.06, t, 0.0) + 0.7 * motes(q, 0.038, t * 0.8, 9.0);
    light += mix(glowColor, vec3(1.0), 0.6) * sparkle * (lightA + lightB) * reach * uDust * 2.5;
  }
  light *= uIntensity * (1.0 - smoothstep(uReveal * 2.6 - 0.45, uReveal * 2.6, r)) * smoothstep(0.0, 0.35, uReveal);
  float gray = dot(light, vec3(0.2126, 0.7152, 0.0722));
  light = max(mix(vec3(gray), light, uSaturation), 0.0);
  float peak = max(light.r, max(light.g, light.b));
  float grain = (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;
  if (uLight > 0.5) {
    vec3 ink = pow(light / max(peak, 1e-4), vec3(2.0)) * 0.75;
    float alpha = clamp(pow(1.0 - exp(-peak * 2.6), 2.5) * 0.9 * uOpacity + grain, 0.0, 1.0);
    fragColor = vec4(pow(ink, vec3(1.0 / 2.2)) * alpha, alpha);
    return;
  }
  float mapped = 1.0 - exp(-peak);
  vec3 tone = light * (mapped / max(peak, 1e-4));
  tone = mix(tone, vec3(mapped), smoothstep(0.7, 1.0, mapped) * 0.55);
  vec3 shown = clamp(tone * uOpacity, 0.0, 1.0);
  float alpha = max(shown.r, max(shown.g, shown.b));
  vec3 color = clamp(shown * alpha + grain, 0.0, 1.0);
  fragColor = vec4(min(color, vec3(alpha)), alpha);
}`,c=(t,r,s)=>Math.min(s,Math.max(r,t)),Pe=t=>((t+Math.PI)%O+O)%O-Math.PI,se=t=>{let r=String(t||"").trim(),s=/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(r);if(s){let p=s[1].length===3?s[1].replace(/./g,d=>d+d):s[1];return[0,2,4].map(d=>parseInt(p.slice(d,d+2),16)/255)}let n=/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(r);return n?[n[1],n[2],n[3]].map(p=>c(parseFloat(p)/255,0,1)):[1,1,1]},Be=(t,r)=>({source:t.side?[r*.5+.42,.3]:[r*.5+.1,.62],heading:t.side?3.42:-2.48}),le=(t,r,s)=>{let n=t.createShader(r);return n?(t.shaderSource(n,s),t.compileShader(n),t.getShaderParameter(n,t.COMPILE_STATUS)?n:(console.error(t.getShaderInfoLog(n)),t.deleteShader(n),null)):null},Te=t=>{let r=le(t,t.VERTEX_SHADER,Ce),s=le(t,t.FRAGMENT_SHADER,Ie),n=r&&s?t.createProgram():null;if(!r||!s||!n)return r&&t.deleteShader(r),s&&t.deleteShader(s),null;if(t.attachShader(n,r),t.attachShader(n,s),t.linkProgram(n),t.deleteShader(r),t.deleteShader(s),!t.getProgramParameter(n,t.LINK_STATUS))return console.error(t.getProgramInfoLog(n)),t.deleteProgram(n),null;let p={},d=t.getProgramParameter(n,t.ACTIVE_UNIFORMS);for(let A=0;A<d;A++){let b=t.getActiveUniform(n,A);b&&(p[b.name]=t.getUniformLocation(n,b.name))}return{program:n,uniforms:p}},ke=({rayColor1:t="#FFC46B",rayColor2:r="#96c8ff",blend:s=.6,origin:n="top-right",speed:p=2.5,intensity:d=2,spread:A=2,density:b=5,sharpness:ce=.5,tilt:fe=0,falloff:ue=1.6,glow:he=1,saturation:de=1,dust:me=0,followMouse:pe=!0,mouseInfluence:ve=.5,intro:ge=!0,lightMode:we=!1,opacity:xe=1,maxDevicePixelRatio:ye=2,className:V="",style:Se})=>{let U=(0,h.useRef)(null),N=(0,h.useRef)(null),T=(0,h.useRef)(null),[H,Ae]=(0,h.useState)(0),$={colorA:se(t),colorB:se(r),blend:c(s,0,1),frame:re[n]??re["top-right"],speed:Math.max(0,p)*.4,intensity:Math.max(0,d)*.75,spread:c(A,.1,8)*.225,density:c(b,1,40),sharpness:c(ce,0,1),tilt:c(fe,-180,180)*Math.PI/180,falloff:c(ue,.2,6),glow:Math.max(0,he)*1.2,saturation:Math.max(0,de),dust:c(me,0,1),followMouse:pe,mouseInfluence:c(ve,0,1),intro:ge,light:we,opacity:c(xe,0,1),maxRatio:c(ye,.5,3)},C=(0,h.useRef)($);return C.current=$,(0,h.useEffect)(()=>{T.current?.()}),(0,h.useEffect)(()=>{let M=U.current,l=N.current;if(!M||!l)return;let o=l.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1,powerPreference:"high-performance"}),I=o?Te(o):null;if(!o||!I)return;let R=window.matchMedia("(prefers-reduced-motion: reduce)").matches,K=o.createVertexArray(),v={width:1,height:1},w={x:0,y:0,inside:!1},m={value:0,velocity:0},x={angle:0,strength:0},W=Math.random()*100,E=C.current.intro&&!R&&H===0?0:1,y=0,P=0,k=!0,X=document.visibilityState!=="hidden",_=!1,q=!1,be=()=>{let i=C.current,e=M.getBoundingClientRect(),f=Math.max(1,e.width),u=Math.max(1,e.height),S=Math.min(window.devicePixelRatio||1,i.maxRatio,Math.sqrt(Le/(f*u))),F=Math.max(1,Math.round(f*S)),L=Math.max(1,Math.round(u*S));(l.width!==F||l.height!==L)&&(l.width=F,l.height=L),v.width=f,v.height=u},z=()=>{q=!0,g()},Me=i=>{let e=(w.x-v.width/2)/v.height,f=(v.height/2-w.y)/v.height;i.frame.flipX&&(e=-e),i.frame.flipY&&(f=-f);let{source:u,heading:S}=Be(i.frame,v.width/v.height);return Pe(Math.atan2(f-u[1],e-u[0])-S-i.tilt)},J=i=>{if(y=0,q&&(q=!1,be()),_)return;let e=C.current,f=c((i-P)/1e3||0,0,.05);P=Math.max(P,i),W+=f*e.speed*(R?.3:1),E<1&&(E=Math.min(1,E+f/1.6));let u=e.followMouse&&w.inside&&!R,S=u?Me(e):0,F=u?c(S,-e.spread,e.spread)*e.mouseInfluence:0,L=u?e.mouseInfluence:0,ne=1-Math.exp(-f*6);u&&(x.angle+=(c(S-m.value,-e.spread*1.5,e.spread*1.5)-x.angle)*ne),x.strength+=(L-x.strength)*ne;let ie=18,Re=2*Math.sqrt(ie);m.velocity+=((F-m.value)*ie-m.velocity*Re)*f,m.value+=m.velocity*f,o.viewport(0,0,l.width,l.height),o.useProgram(I.program),o.bindVertexArray(K);let a=I.uniforms;o.uniform2f(a.uResolution,l.width,l.height),o.uniform1f(a.uTime,W),o.uniform3f(a.uColorA,e.colorA[0],e.colorA[1],e.colorA[2]),o.uniform3f(a.uColorB,e.colorB[0],e.colorB[1],e.colorB[2]),o.uniform1f(a.uBlend,e.blend),o.uniform1f(a.uIntensity,e.intensity),o.uniform1f(a.uSpread,e.spread),o.uniform1f(a.uDensity,e.density),o.uniform1f(a.uSharpness,e.sharpness),o.uniform1f(a.uFalloff,e.falloff),o.uniform1f(a.uGlow,e.glow),o.uniform1f(a.uSaturation,e.saturation),o.uniform1f(a.uDust,e.dust),o.uniform1f(a.uOpacity,e.opacity),o.uniform1f(a.uReveal,1-Math.pow(1-E,3)),o.uniform1f(a.uLight,e.light?1:0),o.uniform3f(a.uFrame,e.frame.flipX,e.frame.flipY,e.frame.side),o.uniform1f(a.uAim,e.tilt+m.value),o.uniform3f(a.uFocus,x.angle,Math.max(.06,e.spread*.25),x.strength*1.4),o.uniform1f(a.uSway,R?0:1),o.drawArrays(o.TRIANGLES,0,3);let Ee=Math.abs(F-m.value)>1e-4||Math.abs(m.velocity)>1e-4||Math.abs(L-x.strength)>.001;(e.speed>0&&!R||E<1||Ee)&&k&&X&&(y=requestAnimationFrame(J))},g=()=>{y||_||!k||!X||(P=performance.now(),y=requestAnimationFrame(J))};T.current=()=>{z(),g()};let Q=i=>{let e=M.getBoundingClientRect();w.x=i.clientX-e.left,w.y=i.clientY-e.top,w.inside=i.clientX>=e.left&&i.clientX<=e.right&&i.clientY>=e.top&&i.clientY<=e.bottom,g()},D=()=>{w.inside=!1,g()},B=i=>{i.pointerType!=="mouse"&&D()};window.addEventListener("pointermove",Q,{passive:!0}),window.addEventListener("pointerup",B,{passive:!0}),window.addEventListener("pointercancel",B,{passive:!0}),document.documentElement.addEventListener("pointerleave",D);let Z=i=>{i.preventDefault(),_=!0,cancelAnimationFrame(y),y=0},j=()=>Ae(i=>i+1);l.addEventListener("webglcontextlost",Z),l.addEventListener("webglcontextrestored",j);let ee=new ResizeObserver(()=>{z(),g()});ee.observe(M);let te=new IntersectionObserver(i=>{k=i.some(e=>e.isIntersecting),g()});te.observe(M);let oe=()=>{X=document.visibilityState!=="hidden",g()};return document.addEventListener("visibilitychange",oe),z(),g(),()=>{cancelAnimationFrame(y),T.current=null,ee.disconnect(),te.disconnect(),window.removeEventListener("pointermove",Q),window.removeEventListener("pointerup",B),window.removeEventListener("pointercancel",B),document.documentElement.removeEventListener("pointerleave",D),document.removeEventListener("visibilitychange",oe),l.removeEventListener("webglcontextlost",Z),l.removeEventListener("webglcontextrestored",j),o.isContextLost()||(o.deleteVertexArray(K),o.deleteProgram(I.program))}},[H]),(0,G.jsx)("div",{ref:U,className:`side-rays${V?` ${V}`:""}`,style:Se,children:(0,G.jsx)("canvas",{ref:N,className:"side-rays__canvas","aria-hidden":"true"})})},De=ke;export{De as default};
