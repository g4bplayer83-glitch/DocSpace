"use client";import{a as he}from"./chunk-AQANWCNB.js";import{a as De}from"./chunk-AEFWIJBE.js";import{c as J}from"./chunk-2RUN43TJ.js";var h=J(De());var ye=J(he()),Ne="gradient-waves-container",Ge="gradient-waves-canvas",D=4,de=3.2,Xe=2.8,pe=8,Ye=2.6,we=30,ve={low:56,medium:84,high:120},Ue=`#version 300 es
in vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`,Ve=`#version 300 es
precision highp float;
uniform vec2 uResolution;
uniform float uTime;
uniform float uClock;
uniform float uAmplitude;
uniform float uWaveScale;
uniform float uWaveRatio;
uniform float uSwell;
uniform float uTurbulence;
uniform float uHeight;
uniform float uTilt;
uniform float uZoom;
uniform vec2 uLook;
uniform float uFogDepth;
uniform float uBrightness;
uniform float uOpacity;
uniform float uGrain;
uniform vec3 uHorizon;
uniform vec3 uWave;
uniform vec3 uCrest;
uniform vec3 uBackground;
uniform float uOpaque;
uniform float uLight;
uniform vec3 uSun;
uniform float uRelief;
uniform float uSheen;
uniform float uSteps;
uniform float uStride;
uniform vec3 uIntro;
uniform vec3 uSwells[${D}];
uniform float uSwellWidth;
out vec4 outColor;

const float FAR = 4000.0;

float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec3 surface(vec2 xy) {
  vec2 freq = vec2(uWaveScale / 7.0, (uWaveScale * uWaveRatio) / 3.0);
  vec4 tc = vec4(uTime / 0.130, uTime / 0.810, uTime / 0.200, uTime / 0.710);
  float a = xy.x + tc.x;
  float swellPhase = (xy.y + a) / 20.0 + tc.y;
  float bend = uSwell * cos(swellPhase) / 20.0;
  float mx = a + uSwell * sin(swellPhase);
  float crossPhase = xy.x / 23.0 + tc.w;
  float my = xy.y - tc.z + uTurbulence * cos(crossPhase);
  float twist = -uTurbulence * sin(crossPhase) / 23.0;
  float cx = cos(mx * freq.x);
  float cy = cos(my * freq.y);
  float rise = 1.0;
  if (uIntro.z > 0.0) rise = mix(1.0, smoothstep(uIntro.y * 0.45, uIntro.y * 1.6, xy.x), uIntro.z);
  float amp = uAmplitude * rise;
  float h = (sin(mx * freq.x) + sin(my * freq.y)) * amp + uHeight;
  float dx = amp * (freq.x * cx * (1.0 + bend) + freq.y * cy * twist);
  float dy = amp * (freq.x * cx * bend + freq.y * cy);
  for (int k = 0; k < ${D}; k++) {
    vec3 sw = uSwells[k];
    if (sw.z <= 0.0) continue;
    float u = (xy.x - sw.x) / uSwellWidth;
    float v = (xy.y - sw.y) / (uSwellWidth * 3.5);
    float bump = sw.z * exp(-u * u - v * v);
    h += bump;
    dx += bump * (-2.0 * u / uSwellWidth);
    dy += bump * (-2.0 * v / (uSwellWidth * 3.5));
  }
  return vec3(h, dx, dy);
}

float march(vec3 origin, vec3 dir) {
  float dist = 0.0;
  for (int i = 0; i < 128; i++) {
    if (float(i) >= uSteps) break;
    float gap = origin.z + dist * dir.z - surface(origin.xy + dist * dir.xy).x;
    if (abs(gap) < 0.002 * dist + 0.01) break;
    dist += uStride * gap;
    if (!(abs(dist) < FAR)) return FAR;
  }
  return dist;
}

void main() {
  float c;
  float s;
  float vfov = (3.14159 / 2.3) / max(uZoom, 0.05);
  vec3 cam = vec3(0.0, 0.0, ${we.toFixed(1)});
  vec2 uv = gl_FragCoord.xy / uResolution - 0.5;
  uv.x *= uResolution.x / uResolution.y;
  uv.y *= -1.0;

  vec3 dir = vec3(0.0, 0.0, -1.0);
  float ulen = length(uv);
  float xrot = vfov * ulen;
  c = cos(xrot);
  s = sin(xrot);
  dir = mat3(1.0, 0.0, 0.0, 0.0, c, -s, 0.0, s, c) * dir;
  vec2 nuv = ulen > 1e-5 ? uv / ulen : vec2(1.0, 0.0);
  dir = mat3(nuv.x, -nuv.y, 0.0, nuv.y, nuv.x, 0.0, 0.0, 0.0, 1.0) * dir;
  c = cos(uTilt + uLook.y);
  s = sin(uTilt + uLook.y);
  dir = mat3(c, 0.0, s, 0.0, 1.0, 0.0, -s, 0.0, c) * dir;
  c = cos(uLook.x);
  s = sin(uLook.x);
  dir = mat3(c, s, 0.0, -s, c, 0.0, 0.0, 0.0, 1.0) * dir;

  float dist = march(cam, dir);
  vec3 pos = cam + dist * dir;
  vec3 field = surface(pos.xy);
  vec3 view = -dir;

  float crest = clamp((field.x - uHeight) / max(2.0 * uAmplitude, 0.001) * 0.5 + 0.5, 0.0, 1.0);
  vec3 body = mix(uWave, uCrest, smoothstep(0.45, 1.0, crest) * 0.5);
  vec3 normal = normalize(vec3(-field.yz * (1.0 + 1.5 * uRelief), 1.0));
  float diffuse = clamp(dot(normal, uSun) * 0.5 + 0.5, 0.0, 1.0);
  float lightness = mix(1.0, diffuse * diffuse * (3.0 - 2.0 * diffuse), uRelief);
  float sheen = pow(clamp(dot(normal, normalize(uSun + view)), 0.0, 1.0), 14.0) * uSheen * (0.4 + 0.6 * uRelief);
  float rim = pow(1.0 - clamp(dot(normal, view), 0.0, 1.0), 3.0);

  vec3 col;
  float alpha;
  float haze = 1.0 - exp(-dist / (uFogDepth * 5.0));
  float fade = 1.0 - smoothstep(0.35, 1.0, haze);
  if (uLight < 0.5) {
    vec3 lit = mix(uHorizon * 0.18, body, lightness) + uCrest * sheen;
    lit = mix(lit, uHorizon, rim * 0.15 * uRelief);
    col = mix(lit, uHorizon, smoothstep(0.0, 1.0, haze)) * 0.85 * uBrightness;
    alpha = fade;
  } else {
    vec3 hue = mix(uHorizon, body, 0.35 + 0.65 * lightness);
    float density = mix(0.16, 0.9, 1.0 - lightness);
    density *= 1.0 - clamp(sheen, 0.0, 1.0) * 0.85;
    density *= 1.0 - 0.5 * smoothstep(0.0, 1.0, haze);
    col = hue;
    alpha = fade * clamp(density * uBrightness, 0.0, 1.0);
  }

  float reveal = uIntro.x;
  col = clamp(col, 0.0, 1.0);
  float grain = (hash(gl_FragCoord.xy + fract(uClock) * 64.0) - 0.5) * uGrain;
  alpha = clamp(alpha * (1.0 + grain), 0.0, 1.0) * reveal * uOpacity;
  if (uOpaque > 0.5) {
    outColor = vec4(mix(uBackground, col, alpha), 1.0);
  } else {
    outColor = vec4(col * alpha, alpha);
  }
}`,L=(r,f,l)=>Math.min(l,Math.max(f,r)),Ze=r=>r<.5?2*r*r:1-Math.pow(-2*r+2,2)/2,F=null,B=(r,f)=>{if(r==="transparent")return null;if(typeof document>"u"||(F||(F=document.createElement("canvas").getContext("2d")),!F))return f;F.fillStyle="#000000",F.fillStyle=r;let l=F.fillStyle;if(l.startsWith("#")){let m=parseInt(l.slice(1),16);return[(m>>16&255)/255,(m>>8&255)/255,(m&255)/255]}let a=/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/.exec(l);return a?a[4]!==void 0&&Number(a[4])===0?null:[Number(a[1])/255,Number(a[2])/255,Number(a[3])/255]:f},ge=(r,f,l)=>{let a=r.createShader(f);return a?(r.shaderSource(a,l),r.compileShader(a),r.getShaderParameter(a,r.COMPILE_STATUS)?a:(console.error(r.getShaderInfoLog(a)),r.deleteShader(a),null)):null},$e=(r,f,l,a)=>{let m=(r[0]-.5)*f,g=r[1]-.5,N=Math.PI/2.3/Math.max(l.zoom,.05),x=Math.hypot(m,g),W=N*x,s=[0,-Math.sin(W),-Math.cos(W)],z=x>1e-5?m/x:1,I=x>1e-5?g/x:0;s=[z*s[0]+I*s[1],-I*s[0]+z*s[1],s[2]];let C=l.tilt+a[1],P=Math.cos(C),q=Math.sin(C);s=[P*s[0]-q*s[2],s[1],q*s[0]+P*s[2]];let H=Math.cos(a[0]),O=Math.sin(a[0]);return s=[H*s[0]-O*s[1],O*s[0]+H*s[1],s[2]],s},Ke=(r,f,l,a)=>{let m=$e(r,f,l,a);if(m[2]>-.02)return null;let g=(we-l.height)/-m[2];return[m[0]*g,m[1]*g]},xe=()=>typeof window<"u"&&(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches??!1);function Qe({horizonColor:r="#5227FF",waveColor:f="#FF9FFC",crestColor:l="#FFFFFF",backgroundColor:a="transparent",lightMode:m=!1,speed:g=.4,amplitude:N=2.5,waveScale:x=.6,waveRatio:W=.9,swell:s=35,turbulence:z=20,tilt:I=64,zoom:C=1,height:P=5.5,fogDepth:q=15,relief:H=1,lightAngle:O=120,sheen:Se=0,brightness:Me=1,opacity:be=1,grain:G=.2,quality:Ae="medium",intro:Re=!0,mouseInteraction:ke=!0,parallaxStrength:Ee=.5,mouseStrength:Le=.6,swellOnClick:Fe=!0,paused:Te=!1,dpr:We=2,className:ze="",style:Ie}){let ee=(0,h.useRef)(null),Ce=(0,h.useMemo)(()=>B(r,[.32,.15,1])??[.32,.15,1],[r]),Pe=(0,h.useMemo)(()=>B(f,[1,.62,.99])??[1,.62,.99],[f]),qe=(0,h.useMemo)(()=>B(l,[1,1,1])??[1,1,1],[l]),He=(0,h.useMemo)(()=>B(a,null),[a]),te={horizon:Ce,wave:Pe,crest:qe,paper:He,lightMode:m,speed:g,amplitude:Math.max(0,N),waveScale:Math.max(.01,x),waveRatio:Math.max(.01,W),swell:s,turbulence:z,tilt:L(I,10,85)*Math.PI/180,zoom:Math.max(.05,C),height:P,fogDepth:Math.max(.5,q),relief:L(H,0,1),lightAngle:O*Math.PI/180,sheen:Math.max(0,Se),brightness:Math.max(0,Me),opacity:L(be,0,1),grain:typeof G=="number"?Math.max(0,G):G?.05:0,steps:ve[Ae]??ve.medium,intro:Re,mouseInteraction:ke,parallaxStrength:Math.max(0,Ee),mouseStrength:L(Le,0,1),swellOnClick:Fe,paused:Te,dpr:Math.max(.5,We)},y=(0,h.useRef)(te);y.current=te;let X=(0,h.useRef)(null);return(0,h.useEffect)(()=>{X.current?.()}),(0,h.useEffect)(()=>{let w=ee.current;if(!w)return;let p=document.createElement("canvas");p.className=Ge,w.appendChild(p);let t=p.getContext("webgl2",{alpha:!0,antialias:!1,depth:!1,stencil:!1,premultipliedAlpha:!0,powerPreference:"high-performance"});if(!t){p.remove();return}let Y=ge(t,t.VERTEX_SHADER,Ue),U=ge(t,t.FRAGMENT_SHADER,Ve),d=t.createProgram();if(!Y||!U||!d){p.remove();return}if(t.attachShader(d,Y),t.attachShader(d,U),t.bindAttribLocation(d,0,"aPosition"),t.linkProgram(d),t.deleteShader(Y),t.deleteShader(U),!t.getProgramParameter(d,t.LINK_STATUS)){t.deleteProgram(d),p.remove();return}let Oe=["uResolution","uTime","uClock","uAmplitude","uWaveScale","uWaveRatio","uSwell","uTurbulence","uHeight","uTilt","uZoom","uLook","uFogDepth","uBrightness","uOpacity","uGrain","uHorizon","uWave","uCrest","uBackground","uOpaque","uLight","uSun","uRelief","uSheen","uSteps","uStride","uIntro","uSwells","uSwellWidth"],n={};Oe.forEach(i=>{n[i]=t.getUniformLocation(d,i)});let oe=t.createVertexArray();t.bindVertexArray(oe);let ne=t.createBuffer();t.bindBuffer(t.ARRAY_BUFFER,ne),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),t.STATIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,0,0),t.useProgram(d);let V=new Float32Array(D*3),e={width:1,height:1,cssWidth:0,cssHeight:0,time:0,clock:0,last:0,raf:0,visible:!1,introAt:-1,pointer:[.5,.5],inside:!1,look:[0,0],steer:[0,0],swells:[],quiet:0,seen:null},_e=()=>{let i=y.current,o=Math.min(window.devicePixelRatio||1,i.dpr),u=Math.max(1,Math.round(e.cssWidth*o)),c=Math.max(1,Math.round(e.cssHeight*o));u===e.width&&c===e.height||(e.quiet=0,e.width=u,e.height=c,p.width=u,p.height=c)},ie=()=>{e.cssWidth=w.clientWidth,e.cssHeight=w.clientHeight,e.quiet=0,v()},re=(i,o)=>!i.intro||o||e.introAt<0?1:L((e.clock-e.introAt)/Ye,0,1),Be=i=>{let o=y.current;t.viewport(0,0,e.width,e.height),t.uniform2f(n.uResolution,e.width,e.height),t.uniform1f(n.uTime,e.time),t.uniform1f(n.uClock,e.clock),t.uniform1f(n.uAmplitude,o.amplitude),t.uniform1f(n.uWaveScale,o.waveScale),t.uniform1f(n.uWaveRatio,o.waveRatio),t.uniform1f(n.uSwell,o.swell),t.uniform1f(n.uTurbulence,o.turbulence),t.uniform1f(n.uHeight,o.height),t.uniform1f(n.uTilt,o.tilt),t.uniform1f(n.uZoom,o.zoom),t.uniform2f(n.uLook,e.look[0],e.look[1]),t.uniform1f(n.uFogDepth,o.fogDepth),t.uniform1f(n.uBrightness,o.brightness),t.uniform1f(n.uOpacity,o.opacity),t.uniform1f(n.uGrain,o.grain),t.uniform3fv(n.uHorizon,o.horizon),t.uniform3fv(n.uWave,o.wave),t.uniform3fv(n.uCrest,o.crest);let u=o.paper??[0,0,0];t.uniform3f(n.uBackground,u[0],u[1],u[2]),t.uniform1f(n.uOpaque,o.paper?1:0),t.uniform1f(n.uLight,o.lightMode?1:0);let c=.52,S=o.lightAngle+e.steer[0]*o.mouseStrength*2,M=c-e.steer[1]*o.mouseStrength*.7;t.uniform3f(n.uSun,Math.cos(M)*Math.cos(S),Math.cos(M)*Math.sin(S),Math.sin(M)),t.uniform1f(n.uRelief,o.relief),t.uniform1f(n.uSheen,o.sheen),t.uniform1f(n.uSteps,o.steps);let _=o.amplitude*(o.waveScale/7*(1+Math.abs(o.swell)/20)+o.waveScale*o.waveRatio/3*(1+Math.abs(o.turbulence)/23)),b=re(o,i),A=Math.min(1,b/.22),$=160*Math.pow(3/160,Ze(Math.max(0,(b-.1)/.9))),R=L((b-.75)/.25,0,1);t.uniform3f(n.uIntro,A*A*(3-2*A),$,1-R*R*(3-2*R)),V.fill(0);let k=0;e.swells.forEach((E,K)=>{let T=e.clock-E.at,Q=T/de,j=(1-Math.exp(-T/.25))*Math.pow(1-Q,1.6),me=o.amplitude*Xe*j;V.set([E.x-T*12,E.y,me],K*3),k=Math.max(k,me)}),t.uniform3fv(n.uSwells,V),t.uniform1f(n.uSwellWidth,pe),t.uniform1f(n.uStride,.9/Math.max(1,(_+k*.86/pe)/1.5)),t.clearColor(0,0,0,0),t.clear(t.COLOR_BUFFER_BIT),t.drawArrays(t.TRIANGLES,0,3)},Z=i=>{if(e.raf=0,!e.visible||document.hidden)return;let o=y.current,u=e.last?Math.min((i-e.last)/1e3,.1):0;e.last=i;let c=xe();e.clock+=u,e.introAt<0&&(e.introAt=e.clock),!o.paused&&!c&&(e.time+=u*o.speed);let S=o.mouseInteraction&&e.inside&&!c,M=S?e.pointer:[.5,.5],_=1-Math.exp(-u/.45),b=(M[0]-.5)*o.parallaxStrength*.35,A=(M[1]-.5)*o.parallaxStrength*.18;e.look[0]+=(b-e.look[0])*_,e.look[1]+=(A-e.look[1])*_;let $=Math.abs(b-e.look[0])+Math.abs(A-e.look[1])>2e-4,R=1-Math.exp(-u/.6),k=S?e.pointer[0]-.5:0,E=S?.5-e.pointer[1]:0;e.steer[0]+=(k-e.steer[0])*R,e.steer[1]+=(E-e.steer[1])*R;let K=Math.abs(k-e.steer[0])+Math.abs(E-e.steer[1])>5e-4;e.swells=e.swells.filter(j=>e.clock-j.at<de);let T=o.paused||c,Q=$||K||e.swells.length>0||re(o,c)<1;e.seen!==o||Q||!T?e.quiet=0:e.quiet+=1,e.seen=o,!(e.quiet>3)&&(e.raf=requestAnimationFrame(Z),_e(),Be(c))},v=()=>{e.raf||!e.visible||document.hidden||(e.last=0,e.raf=requestAnimationFrame(Z))};X.current=v;let ae=i=>{let o=w.getBoundingClientRect();return{x:(i.clientX-o.left)/Math.max(o.width,1),y:(i.clientY-o.top)/Math.max(o.height,1),inside:i.clientX>=o.left&&i.clientX<=o.right&&i.clientY>=o.top&&i.clientY<=o.bottom}},se=i=>{let o=ae(i),u=e.inside;e.inside=o.inside,o.inside&&(e.pointer=[o.x,o.y]),(o.inside||u)&&y.current.mouseInteraction&&v()},ue=()=>{e.inside=!1,v()},le=i=>{let o=y.current;if(!o.swellOnClick||i.button!==0||xe()||i.target instanceof Element&&i.target.closest('a, button, input, textarea, select, label, [role="button"]'))return;let u=ae(i);if(!u.inside)return;let c=Ke([u.x,u.y],e.width/Math.max(e.height,1),o,e.look);c&&(e.swells.push({x:c[0],y:c[1],at:e.clock}),e.swells.length>D&&e.swells.shift(),v())},ce=new IntersectionObserver(i=>{e.visible=i.some(o=>o.isIntersecting),v()});ce.observe(w);let fe=new ResizeObserver(ie);return fe.observe(w),ie(),document.addEventListener("visibilitychange",v),window.addEventListener("pointermove",se,{passive:!0}),window.addEventListener("pointerdown",le),document.documentElement.addEventListener("pointerleave",ue),e.raf=requestAnimationFrame(Z),()=>{cancelAnimationFrame(e.raf),X.current=null,document.removeEventListener("visibilitychange",v),ce.disconnect(),fe.disconnect(),window.removeEventListener("pointermove",se),window.removeEventListener("pointerdown",le),document.documentElement.removeEventListener("pointerleave",ue),t.deleteProgram(d),t.deleteBuffer(ne),t.deleteVertexArray(oe),t.getExtension("WEBGL_lose_context")?.loseContext(),p.remove()}},[]),(0,ye.jsx)("div",{ref:ee,className:[Ne,ze].filter(Boolean).join(" "),style:Ie})}export{Qe as default};
