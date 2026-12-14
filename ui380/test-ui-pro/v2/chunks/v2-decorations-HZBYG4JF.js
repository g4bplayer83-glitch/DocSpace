import{a as Et}from"./chunk-QAX6I2TP.js";import{b as Yt}from"./chunk-LJVRNV2J.js";import{a as We}from"./chunk-AQANWCNB.js";import{a as mt}from"./chunk-AEFWIJBE.js";import{c as Se}from"./chunk-2RUN43TJ.js";var st=Se(mt()),at=Se(Yt());var $=Se(mt());var Z=Se(We()),Qe=1e20,Jt=`#version 300 es
in vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`,Qt=`#version 300 es
precision highp float;
uniform sampler2D uBackdrop;
uniform sampler2D uMap;
uniform vec2 uCanvas;
uniform vec2 uSize;
uniform vec2 uOrigin;
uniform vec2 uStep;
uniform vec3 uScale;
uniform float uSpread;
uniform float uLod;
uniform float uSaturation;
out vec4 outColor;

vec4 take(vec2 p, vec2 shift, float scale) {
  vec2 q = clamp(p + shift * scale, vec2(0.0), uSize);
  return textureLod(uBackdrop, uOrigin + q * uStep, uLod);
}

vec4 bend(vec2 p) {
  vec2 shift = texture(uMap, clamp(p / uSize, 0.0, 1.0)).rg - 0.5;
  vec4 red = take(p, shift, uScale.r);
  vec4 green = take(p, shift, uScale.g);
  vec4 blue = take(p, shift, uScale.b);
  return vec4(red.r, green.g, blue.b, 1.0 - (1.0 - red.a) * (1.0 - green.a) * (1.0 - blue.a));
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uCanvas.y - gl_FragCoord.y) / uCanvas * uSize;
  vec4 color = vec4(0.0);
  if (uSpread < 0.05) {
    color = bend(p);
  } else {
    float total = 0.0;
    for (int j = -2; j <= 2; j++) {
      for (int i = -2; i <= 2; i++) {
        vec2 offset = vec2(float(i), float(j)) * uSpread * 0.8;
        float weight = exp(-dot(offset, offset) / (2.0 * uSpread * uSpread));
        color += bend(p + offset) * weight;
        total += weight;
      }
    }
    color /= total;
  }
  vec3 rgb = color.a > 0.0 ? color.rgb / color.a : vec3(0.0);
  float s = uSaturation;
  mat3 tone = mat3(
    0.213 + 0.787 * s, 0.213 - 0.213 * s, 0.213 - 0.213 * s,
    0.715 - 0.715 * s, 0.715 + 0.285 * s, 0.715 - 0.715 * s,
    0.072 - 0.072 * s, 0.072 - 0.072 * s, 0.072 + 0.928 * s
  );
  rgb = clamp(tone * rgb, 0.0, 1.0);
  outColor = vec4(rgb * color.a, color.a);
}`,St={R:0,G:1,B:2,A:3},Zt=t=>{let r=(i,f)=>{let u=t.createShader(i);return u?(t.shaderSource(u,f),t.compileShader(u),t.getShaderParameter(u,t.COMPILE_STATUS)?u:(t.deleteShader(u),null)):null},o=r(t.VERTEX_SHADER,Jt),l=r(t.FRAGMENT_SHADER,Qt),s=t.createProgram();return!o||!l||!s?null:(t.attachShader(s,o),t.attachShader(s,l),t.bindAttribLocation(s,0,"aPosition"),t.linkProgram(s),t.deleteShader(o),t.deleteShader(l),t.getProgramParameter(s,t.LINK_STATUS)?s:(t.deleteProgram(s),null))},ht=t=>{if(typeof window>"u"||!t)return null;let r=typeof t=="object"&&"current"in t?t.current:t;return r instanceof Element?r:null},Pt=t=>t instanceof HTMLImageElement||t instanceof HTMLVideoElement||t instanceof HTMLCanvasElement,er=t=>{let r=ht(t);return r&&Pt(r)?r:null},tr=()=>{let t=navigator.userAgent,r=/AppleWebKit/.test(t)&&!/Chrome|Chromium|Edg\//.test(t),o=!1;if(!r&&!/Firefox\//.test(t)){let s=document.createElement("div");s.style.backdropFilter="url(#glass)",o=s.style.backdropFilter!==""}let l=typeof CSSStyleSheet=="function"&&"replaceSync"in CSSStyleSheet.prototype&&"adoptedStyleSheets"in document&&typeof Element.prototype.attachShadow=="function"&&typeof MessageChannel=="function";return{webkit:r,backdrop:o,mirror:l}},$t=t=>t instanceof HTMLImageElement?[t.naturalWidth,t.naturalHeight]:t instanceof HTMLVideoElement?[t.videoWidth,t.videoHeight]:[t.width,t.height],Tt=(t,r)=>{if(!t)return r/2;if(t.endsWith("%"))return parseFloat(t)/100*r;let o=parseFloat(t);return Number.isFinite(o)?o:r/2},rr=t=>{let r=t.getBoundingClientRect(),[o,l]=$t(t),s=getComputedStyle(t),i=s.objectFit||"fill";if(!o||!l||i==="fill")return{x:r.left,y:r.top,width:r.width,height:r.height};let f=Math.min(r.width/o,r.height/l),u=Math.max(r.width/o,r.height/l),p=i==="cover"?u:i==="contain"?f:i==="none"?1:Math.min(1,f),S=o*p,C=l*p,[I,N]=(s.objectPosition||"50% 50%").split(" ");return{x:r.left+Tt(I,r.width-S),y:r.top+Tt(N??I,r.height-C),width:S,height:C}},Mt=(t,r,o,l,s)=>{let i=0;o[0]=0,l[0]=-Qe,l[1]=Qe;for(let f=1;f<s;f++){let u=(t[f]+f*f-(t[o[i]]+o[i]*o[i]))/(2*f-2*o[i]);for(;u<=l[i];)i--,u=(t[f]+f*f-(t[o[i]]+o[i]*o[i]))/(2*f-2*o[i]);i++,o[i]=f,l[i]=u,l[i+1]=Qe}i=0;for(let f=0;f<s;f++){for(;l[i+1]<f;)i++;r[f]=(f-o[i])*(f-o[i])+t[o[i]]}},Rt=(t,r,o)=>{let l=Math.max(r,o),s=new Float64Array(l),i=new Float64Array(l),f=new Int32Array(l),u=new Float64Array(l+1);for(let p=0;p<r;p++){for(let S=0;S<o;S++)s[S]=t[S*r+p];Mt(s,i,f,u,o);for(let S=0;S<o;S++)t[S*r+p]=i[S]}for(let p=0;p<o;p++){for(let S=0;S<r;S++)s[S]=t[p*r+S];Mt(s,i,f,u,r);for(let S=0;S<r;S++)t[p*r+S]=i[S]}},kt=(t,r,o,l,s,i)=>{let f=1/(2*i+1),u=t[o]*(i+1);for(let p=1;p<=i;p++)u+=t[o+Math.min(p,s-1)*l];for(let p=0;p<s;p++)r[o+p*l]=u*f,u+=t[o+Math.min(p+i+1,s-1)*l]-t[o+Math.max(p-i,0)*l]},or=(t,r,o,l)=>{let s=new Float32Array(r*o);for(let i=0;i<3;i++){for(let f=0;f<o;f++)kt(t,s,f*r,1,r,l);for(let f=0;f<r;f++)kt(s,t,f,r,o,l)}},pt=t=>1/(1+Math.exp(-1.702*t)),It=(t,r,o)=>{let l=document.createElement("canvas");l.width=t,l.height=r;let s=l.getContext("2d"),i=s.createImageData(t,r);return o(i.data),s.putImageData(i,0,0),l.toDataURL()},At=(t,r,o,l)=>It(r,o,s=>{s.fill(255);for(let i=0;i<r*o;i++)s[i*4+3]=255*(1-l(t[i]))}),nr=(t,r,o,l)=>{let s=t.naturalWidth||r,i=t.naturalHeight||o,f=Math.min(r/s,o/i),u={x:(r-s*f)/2,y:(o-i*f)/2,width:s*f,height:i*f},p=Math.max(2,Math.round(r*l)),S=Math.max(2,Math.round(o*l)),C=document.createElement("canvas");C.width=p,C.height=S;let I=C.getContext("2d",{willReadFrequently:!0});I.drawImage(t,u.x*l,u.y*l,u.width*l,u.height*l);let N=I.getImageData(0,0,p,S).data,G=new Float32Array(p*S),_=new Float32Array(p*S);for(let R=0;R<p*S;R++){let U=.5-N[R*4+3]/255;G[R]=U>=.5?Qe:Math.max(U,0)**2,_[R]=U<=-.5?Qe:Math.min(U,0)**2}Rt(G,p,S),Rt(_,p,S);let H=new Float32Array(p*S);for(let R=0;R<p*S;R++)H[R]=(Math.sqrt(_[R])-Math.sqrt(G[R]))/l;return{box:u,depth:H,w:p,h:S,ratio:l,line:At(H,p,S,R=>pt(R-1)),glow:At(H,p,S,R=>pt((R-4)/5))}},ir=(t,r,o,l,s)=>{let{depth:i,w:f,h:u,ratio:p}=t,S=r+o*2,C=new Float32Array(f*u);for(let I=0;I<f*u;I++)C[I]=Math.min(Math.max(i[I],-6),S);return or(C,f,u,Math.max(1,Math.round(Math.max(1.5,o*.35)*p))),It(f,u,I=>{for(let N=0;N<u;N++)for(let G=0;G<f;G++){let _=N*f+G,H=C[_+(G<f-1?1:0)]-C[_-(G>0?1:0)],R=C[_+(N<u-1?f:0)]-C[_-(N>0?f:0)],U=l*pt((i[_]-r)/o),O=(1-U)*p*.25,W=U*(s-.5);I[_*4]=255*(.5+H*O+W),I[_*4+1]=255*(.5+R*O+W),I[_*4+2]=255*(.5+W),I[_*4+3]=255}})},ar=new Set(["SCRIPT","STYLE","LINK","META","TITLE","BASE","HEAD","NOSCRIPT","TEMPLATE","AUDIO","OBJECT","EMBED"]),sr=["color","color-scheme","direction","font-family","font-size","font-style","font-weight","font-feature-settings","font-variation-settings","letter-spacing","line-height","text-align","text-indent","text-rendering","text-shadow","text-transform","white-space","word-break","word-spacing","writing-mode","-webkit-font-smoothing","-webkit-text-fill-color"],_t={position:"absolute",left:"0",top:"0",right:"auto",bottom:"auto",margin:"0","box-sizing":"border-box","min-width":"0","min-height":"0","max-width":"none","max-height":"none",translate:"none",rotate:"none",scale:"none","transform-origin":"0 0"},cr="position:absolute;inset:0;overflow:hidden;contain:strict;visibility:visible;pointer-events:none;user-select:none;-webkit-user-select:none;cursor:default",lr="*,*::before,*::after{view-transition-name:none!important}[data-glass-shell]{display:contents!important}",ur=4e4,j={sheet:null,base:null,links:[],signature:"",checked:0,watcher:null,users:0,nodes:0},Ft=t=>{if(typeof CSSImportRule>"u"||!(t instanceof CSSImportRule))return t.cssText;try{let r="";for(let l of t.styleSheet.cssRules)r+=Ft(l);t.layerName!=null&&(r=`@layer ${t.layerName}{${r}}`),t.supportsText&&(r=`@supports ${t.supportsText}{${r}}`);let o=t.media?.mediaText;return o&&o!=="all"?`@media ${o}{${r}}`:r}catch{return""}},fr=t=>{if(j.signature&&t-j.checked<400)return;j.checked=t;let r=[...document.styleSheets,...document.adoptedStyleSheets||[]],o="";for(let i of r){let f=-1;try{f=i.cssRules.length}catch{f=-1}let u=i.ownerNode?.firstChild;o+=`${i.href||""}:${f}:${u?.length??0}:${i.disabled?0:1}:${i.media?.mediaText}|`}if(o===j.signature)return;j.signature=o;let l="",s=[];for(let i of r){if(i.disabled)continue;let f=null;try{f=i.cssRules}catch{i.href&&s.push(i.href);continue}let u="";for(let S of f)u+=Ft(S);let p=i.media?.mediaText;l+=p&&p!=="all"?`@media ${p}{${u}}`:u}j.links=s;try{j.sheet?.replaceSync(l)}catch{j.sheet?.replaceSync("")}},dr=()=>{let t=j.sheet||new CSSStyleSheet,r=j.base||new CSSStyleSheet;if(j.base||r.replaceSync(lr),j.sheet=t,j.base=r,!j.users++){let o=new MutationObserver(()=>{j.signature=""});o.observe(document.head,{childList:!0,subtree:!0,characterData:!0,attributes:!0}),j.watcher=o}return[t,r]},mr=()=>{--j.users||(j.watcher?.disconnect(),j.watcher=null,j.signature="",j.sheet?.replaceSync(""))},Ut=t=>{if(!t||t==="transparent")return!1;let r=t.match(/\/\s*([\d.]+)(%?)\s*\)$/);if(r)return parseFloat(r[1])/(r[2]?100:1)>.9;let o=t.match(/^rgba?\(([^)]+)\)$/)?.[1].split(",");return!o||o.length<4||parseFloat(o[3])>.9},hr=t=>{let r=t.getBoundingClientRect(),o=r.left+r.width/2,l=r.top+r.height/2,s=t.parentElement;for(;s&&s!==document.body&&s!==document.documentElement;){let i=getComputedStyle(s);if(i.backgroundImage!=="none"||Ut(i.backgroundColor))return s;for(let f of s.querySelectorAll("img, video, canvas, svg")){if(t.contains(f))continue;let u=f.getBoundingClientRect();if(u.left<=o&&u.right>=o&&u.top<=l&&u.bottom>=l)return s}s=s.parentElement}return document.body},Dt=(t,r,o,l,s,i,f)=>{let u=0;for(let p=Math.max(0,-i);p<Math.min(s,f-i);p++)u+=t[o+p*l];for(let p=0;p<s;p++){r[o+p*l]=u/f;let S=p-i,C=S+f;S>=0&&S<s&&(u-=t[o+S*l]),C>=0&&C<s&&(u+=t[o+C*l])}},pr=(t,r,o,l)=>{let s=l.blur*o,i=Math.floor(s*3*Math.sqrt(2*Math.PI)/4+.5),f=s<2?Math.ceil(s*3)+1:Math.ceil(i*1.5)+2,u=t+f*2,p=r+f*2,S=Math.max(0,t/o/2-l.inset),C=Math.max(0,r/o/2-l.inset),I=Math.max(0,Math.min(l.radius,S)),N=Math.max(0,Math.min(l.radius,C)),G=new Float32Array(u*p),_=new Float32Array(u*p);for(let R=0;R<p;R++){let U=Math.abs((R-f+.5-r/2)/o);for(let O=0;O<u;O++){let W=Math.abs((O-f+.5-t/2)/o),X=W-(S-I),V=U-(C-N),ne=X>0&&V>0&&I>0&&N>0?(Math.hypot(X/I,V/N)-1)*Math.min(I,N):Math.max(W-S,U-C);G[R*u+O]=Math.min(1,Math.max(0,.5-ne*o))}}let H=(R,U)=>{for(let O=0;O<p;O++)Dt(G,_,O*u,1,u,R,U);for(let O=0;O<u;O++)Dt(_,G,O,u,p,R,U)};if(s>=2&&i%2)for(let R=0;R<3;R++)H((i-1)/2,i);else if(s>=2)H(i/2,i),H(i/2-1,i),H(i/2,i+1);else if(s>.05){let R=Math.ceil(s*3),U=[],O=0;for(let X=-R;X<=R;X++)U.push(Math.exp(-(X*X)/(2*s*s))),O+=U[X+R];let W=(X,V,ne,re)=>{for(let F=0;F<p;F++)for(let e=0;e<u;e++){let ae=0;for(let K=-R;K<=R;K++){let z=e+K*ne,ee=F+K*re;z>=0&&ee>=0&&z<u&&ee<p&&(ae+=X[ee*u+z]*U[K+R])}V[F*u+e]=ae/O}};W(G,_,1,0),W(_,G,0,1)}return(R,U)=>G[(U+f)*u+R+f]},Lt=(t,r)=>{if(t.offsetParent===r&&r===document.body){let o=r.getBoundingClientRect();return[t.offsetLeft-o.left-window.scrollX,t.offsetTop-o.top-window.scrollY]}return t.offsetParent===r?[t.offsetLeft+r.clientLeft,t.offsetTop+r.clientTop]:t.offsetParent&&t.offsetParent===r.offsetParent?[t.offsetLeft-r.offsetLeft,t.offsetTop-r.offsetTop]:null},Ct=(t,r)=>{let o=t%(r*2);return o<0&&(o+=r*2),o>r&&(o=r*2-o),Math.min(r-.75,Math.max(.75,o))},gr=(t,r,o,l,s,i,f)=>new Promise((u,p)=>{let S=new Image;S.onload=()=>{try{let C=window.devicePixelRatio||1,I=Math.min(2,C,Math.sqrt(4e5/(r*o))),N=Math.max(2,Math.round(r*I)),G=Math.max(2,Math.round(o*I)),_=document.createElement("canvas");_.width=N,_.height=G;let H=_.getContext("2d",{willReadFrequently:!0});H.drawImage(S,0,0,N,G);let R=H.getImageData(0,0,N,G),U=R.data,O=l?pr(N,G,N/r,l):null,W=s||1;for(let X=0;X<G;X++){let V=(X+.5)/G*o;for(let ne=0;ne<N;ne++){let re=(ne+.5)/N*r,F=(X*N+ne)*4,e=U[F+i],ae=U[F+f];if(O){let ee=l.strength*O(ne,X);e=e*(1-ee)+l.level*255*ee,ae=ae*(1-ee)+l.level*255*ee}let K=Ct(re+W*(e/255-.5),r)-re,z=Ct(V+W*(ae/255-.5),o)-V;U[F]=Math.round(255*Math.min(1,Math.max(0,K/W+.5))),U[F+1]=Math.round(255*Math.min(1,Math.max(0,z/W+.5))),U[F+2]=128,U[F+3]=255}}H.putImageData(R,0,0),u(_.toDataURL("image/png"))}catch(C){p(C)}},S.onerror=p,S.src=t}),xr=t=>{let r=t>.9?2:1,o=[],l=0;for(let s=-r;s<=r;s++)for(let i=-r;i<=r;i++){let f=Math.exp(-(i*i+s*s)/(2*t*t));o.push(f),l+=f}return{order:r*2+1,matrix:o.map(s=>(s/l).toFixed(5)).join(" ")}},vr=(t,r,o,l)=>{let s=r.shadowRoot||r.attachShadow({mode:"open"}),i=document.createElement("div"),f=new MessageChannel,u=null,p=new WeakMap,S=new WeakMap,C=new Map,I=[],N=[],G=[],_=null,H=0,R=!1,U=!0,O=!0,W=!0,X="",V="",ne=[0,0],re=0,F=0,e=0;r.setAttribute("inert",""),i.style.cssText=cr,s.replaceChildren(i),s.adoptedStyleSheets=dr();let ae=()=>{if(_){for(let g in _t)_.style.setProperty(g,_t[g],"important");u===document.body&&_.style.setProperty("overflow","visible","important"),X=""}},K=g=>{if(g.nodeType===3){let w=document.createTextNode(g.data);return p.set(g,w),w}if(g.nodeType!==1||ar.has(g.tagName)||g.hasAttribute("data-glass-lens"))return null;if(g===t){let w=g.cloneNode(!1);return w.style.setProperty("visibility","hidden","important"),p.set(g,w),w}let c=g.tagName,v=null;if(F++,c==="VIDEO"){v=document.createElement("canvas");for(let w of["class","style","id"])g.hasAttribute(w)&&v.setAttribute(w,g.getAttribute(w))}else v=g.cloneNode(!1),v.removeAttribute("autofocus"),c==="IFRAME"&&(v.removeAttribute("src"),v.removeAttribute("srcdoc"));if(p.set(g,v),(c==="VIDEO"||c==="CANVAS")&&I.push({from:g,to:v,stamp:-1}),c==="VIDEO"||c==="CANVAS"||c==="IFRAME")return v;for(let w=g.firstChild;w;w=w.nextSibling){let D=K(w);D&&v.appendChild(D)}return c==="SELECT"&&(v.value=g.value),v},z=()=>{let g=getComputedStyle(document.documentElement);for(let v of sr)i.style.setProperty(v,g.getPropertyValue(v));let c=[g.backgroundColor,getComputedStyle(document.body).backgroundColor].find(Ut);i.style.backgroundColor=u===document.body&&c?c:"transparent"},ee=()=>{W=!1,p=new WeakMap,S=new WeakMap;for(let c of C.values())c.cancel();if(C=new Map,I=[],N=[],F=0,_=K(u),j.nodes+=F-e,e=F,j.nodes>ur&&(_=null,l()),!_)return;let g=_;for(let c=u.parentElement;c;c=c.parentElement){let v=c.cloneNode(!1);v.setAttribute("data-glass-shell",""),v.appendChild(g),N.push([c,v]),g=v}z(),ae(),_.style.setProperty("width",`${u.offsetWidth}px`,"important"),_.style.setProperty("height",`${u.offsetHeight}px`,"important"),i.replaceChildren(g),ne=[0,0];for(let c of u.children){let v=p.get(c);if(c===t||v?.nodeType!==1||!c.offsetParent)continue;let w=getComputedStyle(c).position;if(w!=="static"&&w!=="relative")continue;let D=Lt(c,u),b=Lt(v,_);D&&b&&(ne=[D[0]-b[0],D[1]-b[1]]);break}for(let c of u.querySelectorAll("*")){if(!c.scrollTop&&!c.scrollLeft)continue;let v=p.get(c);v?.nodeType===1&&(v.scrollTop=c.scrollTop,v.scrollLeft=c.scrollLeft)}X="",re=0},$e=()=>{if(!_||!u)return null;let g=t.getBoundingClientRect(),c=u.getBoundingClientRect(),v=u.offsetWidth,w=u.offsetHeight;if(!g.width||!g.height||!v||!w)return null;let D=`${g.left}|${g.top}|${g.width}|${g.height}|${c.left}|${c.top}|${c.width}|${c.height}|${v}|${w}`;if(D===X)return g;X=D;let b=window.devicePixelRatio||1,k=g.width/(t.offsetWidth||g.width),Y=g.height/(t.offsetHeight||g.height),te=c.width/v/k,ie=c.height/w/Y,se=Math.round(((c.left-g.left)/k+ne[0]*te)*b)/b,ge=Math.round(((c.top-g.top)/Y+ne[1]*ie)*b)/b;return _.style.setProperty("width",`${v}px`,"important"),_.style.setProperty("height",`${w}px`,"important"),_.style.setProperty("transform",`translate(${se}px, ${ge}px) scale(${te}, ${ie})`,"important"),g},Te=g=>{if(I.length){I=I.filter(c=>c.from.isConnected&&c.to.isConnected);for(let c of I){let{from:v,to:w}=c,D=v.getBoundingClientRect();if(D.right<g.left||D.left>g.right||D.bottom<g.top||D.top>g.bottom)continue;let b=v.tagName==="VIDEO";if(b&&v.readyState<2)continue;let k=b?v.currentTime:-1;if(b&&k===c.stamp)continue;let Y=b?v.videoWidth:v.width,te=b?v.videoHeight:v.height;if(!Y||!te)continue;let ie=Math.min(1,1600/Math.max(Y,te)),se=Math.max(1,Math.round(Y*ie)),ge=Math.max(1,Math.round(te*ie));(w.width!==se||w.height!==ge)&&(w.width=se,w.height=ge);let we=w.getContext("2d");if(we){c.stamp=k;try{we.clearRect(0,0,se,ge),we.drawImage(v,0,0,se,ge)}catch{c.stamp=-1}}}}},ye=()=>{if(typeof u.getAnimations!="function")return;let g=new Set;for(let c of u.getAnimations({subtree:!0})){let v=c.effect,w=v?.target&&v.target!==t?p.get(v.target):null;if(!w||w.nodeType!==1)continue;let D=v.pseudoElement||null,b=S.get(c);if(!b||b.effect?.target!==w){let k=c.animationName,Y=c.transitionProperty;if(b=null,k||Y)b=w.getAnimations().find(te=>(te.effect?.pseudoElement||null)===D&&(k?te.animationName===k:te.transitionProperty===Y));else try{let te={...v.getTiming(),pseudoElement:D};b=new Animation(new KeyframeEffect(w,v.getKeyframes(),te),c.timeline),C.set(c,b)}catch{b=null}if(!b)continue;S.set(c,b)}g.add(c);try{b.timeline!==c.timeline&&(b.timeline=c.timeline),b.playbackRate!==c.playbackRate&&(b.playbackRate=c.playbackRate),c.playState==="paused"||c.startTime===null?(b.playState!=="paused"&&b.pause(),b.currentTime=c.currentTime):b.startTime!==c.startTime&&(b.startTime=c.startTime)}catch{S.delete(c)}}for(let[c,v]of C)g.has(c)||(v.cancel(),C.delete(c))},Me=()=>{let g=j.links.join("|");if(g!==V){V=g;for(let c of G)c.remove();G=j.links.map(c=>{let v=document.createElement("link");return v.rel="stylesheet",v.href=c,s.insertBefore(v,i),v})}},x=g=>{if(!(W||!_))for(let c of g){let v=c.target,w=p.get(v);if(!w)continue;if(c.type==="characterData"){w.data=v.data;continue}let D=v.tagName;if(c.type==="attributes"){let b=c.attributeName;if(b==="autofocus"||D==="IFRAME"&&(b==="src"||b==="srcdoc")||D==="VIDEO"&&b!=="class"&&b!=="style"&&b!=="id")continue;let k=c.attributeNamespace,Y=k?v.getAttributeNS(k,b):v.getAttribute(b);Y===null&&k?w.removeAttributeNS(k,b):Y===null?w.removeAttribute(b):k?w.setAttributeNS(k,b,Y):w.setAttribute(b,Y),v===t&&w.style.setProperty("visibility","hidden","important"),v===u&&ae();continue}if(!(v===t||D==="CANVAS"||D==="VIDEO"||D==="IFRAME")){for(let b of c.removedNodes){let k=p.get(b);k&&k.parentNode===w&&k.remove()}for(let b of c.addedNodes){if(b.parentNode!==v)continue;let k=p.get(b);k?.parentNode&&k.remove();let Y=K(b);if(!Y)continue;let te=null;for(let ie=b.nextSibling;ie&&!te;ie=ie.nextSibling){let se=p.get(ie);se&&se.parentNode===w&&(te=se)}w.insertBefore(Y,te)}j.signature="",re=0}}},Re=g=>{for(let c of g){let v=N.find(b=>b[0]===c.target)?.[1],w=c.attributeName;if(!v||!w)continue;let D=c.target.getAttribute(w);D===null?v.removeAttribute(w):v.setAttribute(w,D)}z(),X=""},ce=g=>{let c=p.get(g.target);!c||c.nodeType!==1||("checked"in g.target&&(c.checked=g.target.checked),"value"in g.target&&g.target.type!=="file"&&(c.value=g.target.value))},pe=g=>{let c=p.get(g.target);!c||c.nodeType!==1||(c.scrollTop=g.target.scrollTop,c.scrollLeft=g.target.scrollLeft)},ke=new MutationObserver(x),be=new MutationObserver(Re),Ne=()=>{ke.disconnect(),be.disconnect(),j.nodes-=e,e=0,u&&(u.removeEventListener("input",ce,!0),u.removeEventListener("change",ce,!0),u.removeEventListener("scroll",pe,!0),u=null,_=null)},me=g=>{Ne(),u=g,W=!0,ke.observe(g,{subtree:!0,childList:!0,attributes:!0,characterData:!0});for(let c=g.parentElement;c;c=c.parentElement)be.observe(c,{attributes:!0});g.addEventListener("input",ce,!0),g.addEventListener("change",ce,!0),g.addEventListener("scroll",pe,!0)};function he(){R||!U||!O||document.hidden||(R=!0,f.port2.postMessage(0))}let Ie=g=>{if(H=0,R=!1,!U||!O||document.hidden)return;if(he(),!u?.isConnected||re%30===0){let v=o();v&&v!==u&&me(v)}if(!u?.isConnected)return;fr(g),Me(),W&&ee();let c=$e();c&&(Te(c),re++%4===0&&ye())},Ae=()=>{U&&O&&!W&&$e(),he()};f.port1.onmessage=()=>{U&&!H&&(H=requestAnimationFrame(Ie))};let _e=new IntersectionObserver(g=>{O=g.some(c=>c.isIntersecting),he()});return _e.observe(t),document.addEventListener("visibilitychange",he),window.addEventListener("scroll",Ae,!0),window.addEventListener("resize",Ae),he(),()=>{U=!1,cancelAnimationFrame(H),f.port1.onmessage=null,f.port1.close(),f.port2.close(),Ne(),_e.disconnect(),document.removeEventListener("visibilitychange",he),window.removeEventListener("scroll",Ae,!0),window.removeEventListener("resize",Ae);for(let g of C.values())g.cancel();s.replaceChildren(),s.adoptedStyleSheets=[],mr()}},yr=({children:t,width:r=200,height:o=80,borderRadius:l=20,borderWidth:s=.07,brightness:i=50,opacity:f=.93,blur:u=11,displace:p=0,backgroundOpacity:S=0,saturation:C=1,distortionScale:I=-180,redOffset:N=0,greenOffset:G=10,blueOffset:_=20,xChannel:H="R",yChannel:R="G",mixBlendMode:U="difference",refraction:O=!0,renderer:W="auto",backdrop:X,shape:V,className:ne="",style:re={}})=>{let F=(0,$.useId)().replace(/:/g,"-"),e=`glass-filter-${F}`,ae=`red-grad-${F}`,K=`blue-grad-${F}`,z=`soft-${F}`,[ee,$e]=(0,$.useState)(null),[Te,ye]=(0,$.useState)("none"),[Me,x]=(0,$.useState)(!1),[Re,ce]=(0,$.useState)(!1),[pe,ke]=(0,$.useState)(""),[be,Ne]=(0,$.useState)(""),[me,he]=(0,$.useState)(1),[Ie,Ae]=(0,$.useState)(""),[_e,g]=(0,$.useState)({src:"",image:null}),[c,v]=(0,$.useState)(null),w=(0,$.useRef)(null),D=(0,$.useRef)(null),b=(0,$.useRef)(null),k=(0,$.useRef)(null),Y=(0,$.useRef)(null),te=(0,$.useRef)(null),ie=(0,$.useRef)(null),se=(0,$.useRef)(""),ge=(0,$.useRef)(null),we=(0,$.useRef)(null),qe=(0,$.useRef)(null),Ve=(0,$.useRef)(""),et=(0,$.useRef)(0),Ge=(0,$.useRef)(null);Ge.current={backdrop:X,displace:p,saturation:C,distortionScale:I,redOffset:N,greenOffset:G,blueOffset:_};let xe=(m=!0)=>{let T=w.current?.getBoundingClientRect(),n=T?.width||400,L=T?.height||200,A=Math.min(n,L)*(s*.5),le=`
      <svg width="${n}" height="${L}" viewBox="0 0 ${n} ${L}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="${ae}" x1="100%" y1="0%" x2="0%" y2="0%">
            <stop offset="0%" stop-color="#0000"/>
            <stop offset="100%" stop-color="red"/>
          </linearGradient>
          <linearGradient id="${K}" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#0000"/>
            <stop offset="100%" stop-color="blue"/>
          </linearGradient>
          <filter id="${z}" filterUnits="userSpaceOnUse" x="0" y="0" width="${n}" height="${L}" color-interpolation-filters="sRGB">
            <feGaussianBlur stdDeviation="${u}" />
          </filter>
        </defs>
        <rect x="0" y="0" width="${n}" height="${L}" fill="black"></rect>
        <rect x="0" y="0" width="${n}" height="${L}" rx="${l}" fill="url(#${ae})" />
        <rect x="0" y="0" width="${n}" height="${L}" rx="${l}" fill="url(#${K})" style="mix-blend-mode: ${U}" />
        ${m?`<rect x="${A}" y="${A}" width="${n-A*2}" height="${L-A*2}" rx="${l}" fill="hsl(0 0% ${i}% / ${f})" filter="url(#${z})" />`:""}
      </svg>
    `;return`data:image/svg+xml,${encodeURIComponent(le)}`},ze=()=>{ke(se.current||xe())};(0,$.useEffect)(()=>{ze()},[Ie,r,o,l,s,i,f,u,U]),(0,$.useEffect)(()=>{if(!w.current)return;let m=new ResizeObserver(()=>{let T=w.current;T&&Ae(`${T.offsetWidth}x${T.offsetHeight}`)});return m.observe(w.current),()=>{m.disconnect()}},[]),(0,$.useEffect)(()=>{if(!V)return;let m=!0,T=new Image;return T.crossOrigin="anonymous",T.decoding="async",T.onload=()=>m&&g({src:V,image:T}),T.onerror=()=>m&&g({src:V,image:null}),T.src=V,()=>{m=!1}},[V]);let Fe=V&&_e.src===V?_e.image:null;(0,$.useEffect)(()=>{let m=w.current,T=m?.offsetWidth||0,n=m?.offsetHeight||0,L="",A=null;if(Fe&&T&&n){let le=Math.min(2,window.devicePixelRatio||1,Math.sqrt(4e5/(T*n)));A=ie.current;try{(!A||A.image!==Fe||A.width!==T||A.height!==n||A.ratio!==le)&&(A={image:Fe,width:T,height:n,...nr(Fe,T,n,le)},ie.current=A),L=ir(A,Math.min(T,n)*s*.5,Math.max(u,.5),f,i/100)}catch{A=null,ie.current=null}}se.current=L,ze(),V&&A?v({src:V,box:A.box,line:A.line,glow:A.glow}):V&&_e.src===V&&v({src:V,failed:!0})},[V,_e,Ie,s,u,f,i]),(0,$.useEffect)(()=>{let m=()=>he(window.devicePixelRatio||1);return $e(tr()),m(),window.addEventListener("resize",m),()=>window.removeEventListener("resize",m)},[]),(0,$.useEffect)(()=>{let m=ht(X);ye(m?m instanceof HTMLVideoElement||m instanceof HTMLCanvasElement?"motion":m instanceof HTMLImageElement?"still":"element":"none")});let je=!!ee?.mirror&&!Re,tt=Te==="motion"||Te==="still"?W==="webgl"||W==="auto"&&!ee?.backdrop&&Te==="motion":!1,Ue=!ee||!O?"frosted":tt&&!Me?"webgl":W==="mirror"&&je?"mirror":ee.backdrop&&W!=="mirror"?"svg":je?"mirror":"frosted",Ee=Ue==="webgl",a=Ue==="mirror",y=Ue==="svg",d=Ue==="frosted",h=a&&ee?.webkit&&p>0&&p*me<=1.7?xr(p*me):null,M=[N,G,_].map(m=>I+m).reduce((m,T)=>Math.abs(T)>Math.abs(m)?T:m,0);(0,$.useEffect)(()=>{if(!a&&!Ee||!pe)return;let m=w.current,T=m?.offsetWidth||0,n=m?.offsetHeight||0;if(!T||!n)return;let L=!0,A=se.current,le=A?null:{inset:Math.min(T,n)*s*.5,radius:l,blur:Math.max(0,u),level:i/100,strength:f};return gr(A||xe(!1),T,n,le,M,St[H]??0,St[R]??1).then(ue=>{L&&(Ve.current=ue,Ne(ue))}).catch(()=>L&&(a?ce(!0):x(!0))),()=>{L=!1}},[a,Ee,pe,M,H,R,me]),(0,$.useEffect)(()=>{let m=a?be:pe,T=D.current,n=w.current;T&&m&&T.setAttribute("href",m),T&&(T.setAttribute("width",a&&n?`${n.offsetWidth}`:"100%"),T.setAttribute("height",a&&n?`${n.offsetHeight}`:"100%")),[{ref:b,offset:N},{ref:k,offset:G},{ref:Y,offset:_}].forEach(({ref:ue,offset:Be})=>{ue.current&&(ue.current.setAttribute("scale",(I+Be).toString()),ue.current.setAttribute("xChannelSelector",a?"R":H),ue.current.setAttribute("yChannelSelector",a?"G":R))}),te.current?.setAttribute("stdDeviation",p.toString());let L=qe.current;if(!L)return;if(!a){L.id=e;return}let A=()=>{L.id=`${e}-${++et.current}`,we.current&&(we.current.style.filter=be?`url(#${L.id}) saturate(${C})`:"none")};if(A(),!ee?.webkit||!be)return;let le=[60,250,700].map(ue=>setTimeout(A,ue));return()=>le.forEach(clearTimeout)},[ee,a,pe,be,Ie,h?.matrix,p,C,I,N,G,_,H,R]),(0,$.useEffect)(()=>{if(!a)return;let m=w.current,T=we.current;if(!m||!T)return;let n=null,L=()=>{let A=ht(Ge.current?.backdrop);return A instanceof HTMLElement&&!Pt(A)&&A!==m&&!m.contains(A)?A:((!n||!n.isConnected||!n.contains(m))&&(n=hr(m)),n)};try{return vr(m,T,L,()=>ce(!0))}catch{ce(!0);return}},[a]),(0,$.useEffect)(()=>{if(!Ee)return;let m=ge.current,T=w.current,n=m?.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1}),L=n?Zt(n):null;if(!m||!T||!n||!L){x(!0);return}let A={};["uBackdrop","uMap","uCanvas","uSize","uOrigin","uStep","uScale","uSpread","uLod","uSaturation"].forEach(B=>{A[B]=n.getUniformLocation(L,B)});let le=n.createVertexArray(),ue=n.createBuffer();n.bindVertexArray(le),n.bindBuffer(n.ARRAY_BUFFER,ue),n.bufferData(n.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),n.STATIC_DRAW),n.enableVertexAttribArray(0),n.vertexAttribPointer(0,2,n.FLOAT,!1,0,0),n.pixelStorei(n.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0);let Be=()=>{let B=n.createTexture();return n.bindTexture(n.TEXTURE_2D,B),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_S,n.CLAMP_TO_EDGE),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_T,n.CLAMP_TO_EDGE),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MIN_FILTER,n.LINEAR),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MAG_FILTER,n.LINEAR),B},Oe=Be(),ct=Be(),Le=document.createElement("canvas"),lt=Le.getContext("2d"),de={node:null,key:"",width:0,height:0,mipmapped:!1,ready:!1},He={url:"",ready:!1},Ke=0,ut=!0,rt="",Wt=B=>{He.url=B;let Q=new Image;Q.onload=()=>{if(He.url!==B||!lt)return;let De=Math.min(2,window.devicePixelRatio||1);Le.width=Math.max(1,Math.round(T.offsetWidth*De)),Le.height=Math.max(1,Math.round(T.offsetHeight*De)),lt.clearRect(0,0,Le.width,Le.height),lt.drawImage(Q,0,0,Le.width,Le.height),n.bindTexture(n.TEXTURE_2D,ct),n.texImage2D(n.TEXTURE_2D,0,n.RGBA,n.RGBA,n.UNSIGNED_BYTE,Le),He.ready=!0,rt=""},Q.src=B},Xt=B=>{let Q=B instanceof HTMLImageElement;n.bindTexture(n.TEXTURE_2D,Oe),n.texImage2D(n.TEXTURE_2D,0,n.RGBA,n.RGBA,n.UNSIGNED_BYTE,B),Q&&n.generateMipmap(n.TEXTURE_2D),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MIN_FILTER,Q?n.LINEAR_MIPMAP_LINEAR:n.LINEAR),[de.width,de.height]=$t(B),de.mipmapped=Q,de.ready=!0},vt=()=>{if(Ke=0,!ut||document.hidden)return;Ke=requestAnimationFrame(vt);let B=Ge.current;if(!B)return;Ve.current&&Ve.current!==He.url&&Wt(Ve.current);let Q=er(B.backdrop);if(!Q)return;let De="";if(Q instanceof HTMLImageElement?De=Q.complete&&Q.naturalWidth?Q.currentSrc||Q.src:"":Q instanceof HTMLVideoElement?De=Q.readyState>=2?`${Q.currentSrc}|${Q.currentTime}`:"":De=`${Q.width}x${Q.height}|${performance.now()}`,De&&(Q!==de.node||De!==de.key)){try{Xt(Q)}catch{x(!0);return}de.node=Q,de.key=De,rt=""}if(!de.ready||!He.ready)return;let nt=T.offsetWidth,it=T.offsetHeight;if(!nt||!it)return;let Ce=T.getBoundingClientRect(),fe=rr(Q);if(!fe.width||!fe.height)return;let ft=Math.min(2,window.devicePixelRatio||1),Ye=Math.max(1,Math.round(nt*ft)),Je=Math.max(1,Math.round(it*ft)),wt=[Ce.left,Ce.top,Ce.width,Ce.height,fe.x,fe.y,fe.width,fe.height,Ye,Je,de.key,He.url,B.displace,B.saturation,B.distortionScale,B.redOffset,B.greenOffset,B.blueOffset].join("|");if(wt===rt)return;rt=wt,(m.width!==Ye||m.height!==Je)&&(m.width=Ye,m.height=Je);let dt=Ce.width/nt,qt=Ce.height/it,zt=de.width/fe.width*(dt/ft),jt=de.width/fe.width*dt*Math.max(0,B.displace),Kt=de.mipmapped?Math.max(0,Math.log2(Math.max(zt,jt*.5,1e-6))):0;n.viewport(0,0,Ye,Je),n.useProgram(L),n.bindVertexArray(le),n.activeTexture(n.TEXTURE0),n.bindTexture(n.TEXTURE_2D,Oe),n.uniform1i(A.uBackdrop,0),n.activeTexture(n.TEXTURE1),n.bindTexture(n.TEXTURE_2D,ct),n.uniform1i(A.uMap,1),n.uniform2f(A.uCanvas,Ye,Je),n.uniform2f(A.uSize,nt,it),n.uniform2f(A.uOrigin,(Ce.left-fe.x)/fe.width,(Ce.top-fe.y)/fe.height),n.uniform2f(A.uStep,dt/fe.width,qt/fe.height),n.uniform3f(A.uScale,B.distortionScale+B.redOffset,B.distortionScale+B.greenOffset,B.distortionScale+B.blueOffset),n.uniform1f(A.uSpread,Math.max(0,B.displace)),n.uniform1f(A.uLod,Kt),n.uniform1f(A.uSaturation,B.saturation),n.drawArrays(n.TRIANGLES,0,3)},ot=()=>{!Ke&&ut&&!document.hidden&&(Ke=requestAnimationFrame(vt))},yt=B=>{B.preventDefault(),x(!0)},bt=new IntersectionObserver(B=>{ut=B.some(Q=>Q.isIntersecting),ot()});return bt.observe(T),document.addEventListener("visibilitychange",ot),m.addEventListener("webglcontextlost",yt),ot(),()=>{cancelAnimationFrame(Ke),bt.disconnect(),document.removeEventListener("visibilitychange",ot),m.removeEventListener("webglcontextlost",yt),n.deleteTexture(Oe),n.deleteTexture(ct),n.deleteBuffer(ue),n.deleteVertexArray(le),n.deleteProgram(L)}},[Ee]);let E=V&&c?.src===V&&!c.failed?c:null,P=E?`url("${E.src.replace(/"/g,"%22").replace(/[\n\r]+/g," ")}")`:"",J=E?`${E.box.x}px ${E.box.y}px / ${E.box.width}px ${E.box.height}px no-repeat`:"",oe=E?{borderRadius:0,boxShadow:"none",WebkitMask:`${P} ${J}`,mask:`${P} ${J}`}:V&&c?.src!==V?{opacity:0,transition:"none"}:{},q={...re,width:typeof r=="number"?`${r}px`:r,height:typeof o=="number"?`${o}px`:o,borderRadius:`${l}px`,"--glass-frost":S,"--glass-saturation":C,"--filter-id":`url(#${e})`,...oe};return(0,Z.jsxs)("div",{ref:w,className:`glass-surface glass-surface--${Ee||a?"webgl":y?"svg":"fallback"} ${ne}`,style:q,children:[(0,Z.jsx)("svg",{className:"glass-surface__filter",xmlns:"http://www.w3.org/2000/svg",children:(0,Z.jsx)("defs",{children:(0,Z.jsxs)("filter",{ref:qe,id:e,colorInterpolationFilters:"sRGB",x:"0%",y:"0%",width:"100%",height:"100%",children:[(0,Z.jsx)("feImage",{ref:D,x:"0",y:"0",width:"100%",height:"100%",preserveAspectRatio:"none",result:"map"}),(0,Z.jsx)("feDisplacementMap",{ref:b,in:"SourceGraphic",in2:"map",id:"redchannel",result:"dispRed"}),(0,Z.jsx)("feColorMatrix",{in:"dispRed",type:"matrix",values:`1 0 0 0 0\r
                      0 0 0 0 0\r
                      0 0 0 0 0\r
                      0 0 0 1 0`,result:"red"}),(0,Z.jsx)("feDisplacementMap",{ref:k,in:"SourceGraphic",in2:"map",id:"greenchannel",result:"dispGreen"}),(0,Z.jsx)("feColorMatrix",{in:"dispGreen",type:"matrix",values:`0 0 0 0 0\r
                      0 1 0 0 0\r
                      0 0 0 0 0\r
                      0 0 0 1 0`,result:"green"}),(0,Z.jsx)("feDisplacementMap",{ref:Y,in:"SourceGraphic",in2:"map",id:"bluechannel",result:"dispBlue"}),(0,Z.jsx)("feColorMatrix",{in:"dispBlue",type:"matrix",values:`0 0 0 0 0\r
                      0 0 0 0 0\r
                      0 0 1 0 0\r
                      0 0 0 1 0`,result:"blue"}),(0,Z.jsx)("feBlend",{in:"red",in2:"green",mode:"screen",result:"rg"}),(0,Z.jsx)("feBlend",{in:"rg",in2:"blue",mode:"screen",result:"output"}),h?(0,Z.jsx)("feConvolveMatrix",{in:"output",order:h.order,kernelMatrix:h.matrix,divisor:"1",edgeMode:"none",preserveAlpha:"false"}):(0,Z.jsx)("feGaussianBlur",{ref:te,in:"output",stdDeviation:"0.7"})]})})}),a&&(0,Z.jsx)("div",{ref:we,className:"glass-surface__lens","data-glass-lens":"","aria-hidden":"true"}),Ee&&(0,Z.jsx)("canvas",{ref:ge,className:"glass-surface__canvas","aria-hidden":"true"}),(Ee||a)&&(0,Z.jsx)("span",{className:"glass-surface__frame","aria-hidden":"true",style:E?{boxShadow:"none"}:void 0}),d&&(0,Z.jsx)("span",{className:"glass-surface__sheen","aria-hidden":"true"}),d&&!E&&(0,Z.jsx)("span",{className:"glass-surface__rim","aria-hidden":"true"}),E&&(0,Z.jsx)("span",{className:"glass-surface__glow","aria-hidden":"true",style:{WebkitMaskImage:`url(${E.glow})`,maskImage:`url(${E.glow})`}}),E&&(0,Z.jsx)("span",{className:"glass-surface__line","aria-hidden":"true",style:{WebkitMaskImage:`url(${E.line})`,maskImage:`url(${E.line})`}}),(0,Z.jsx)("div",{className:"glass-surface__content",children:t})]})},Bt=yr;var Xe=Se(mt());var Ze=Se(We()),br=`#version 300 es
in vec2 aPosition;
uniform vec2 uTexel;
out vec2 vUv;
out vec2 vL;
out vec2 vR;
out vec2 vT;
out vec2 vB;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  vL = vUv - vec2(uTexel.x, 0.0);
  vR = vUv + vec2(uTexel.x, 0.0);
  vT = vUv + vec2(0.0, uTexel.y);
  vB = vUv - vec2(0.0, uTexel.y);
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`,ve=`#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 vUv;
in vec2 vL;
in vec2 vR;
in vec2 vT;
in vec2 vB;
out vec4 outColor;
`,wr=`${ve}
uniform sampler2D uTarget;
uniform float uAspect;
uniform vec2 uA;
uniform vec2 uB;
uniform float uRadius;
uniform float uWide;
uniform vec3 uValue;
uniform float uMode;
uniform float uStrength;
float erf(float x) {
  float x2 = x * x;
  float a = 0.147;
  return sign(x) * sqrt(1.0 - exp(-x2 * (1.2732395 + a * x2) / (1.0 + a * x2)));
}
float sweep(float along, float length, float across, float radius) {
  return exp(-across * across / (radius * radius)) * 0.5 * (erf(along / radius) - erf((along - length) / radius));
}
void main() {
  vec2 p = vec2(vUv.x * uAspect, vUv.y);
  vec2 a = vec2(uA.x * uAspect, uA.y);
  vec2 ab = vec2(uB.x * uAspect, uB.y) - a;
  float len = length(ab);
  vec2 dir = len > 1e-6 ? ab / len : vec2(1.0, 0.0);
  vec2 ap = p - a;
  vec3 base = texture(uTarget, vUv).xyz;
  if (uMode > 1.5) {
    float along = dot(ap, dir);
    float across = dot(ap, vec2(-dir.y, dir.x));
    if (uMode > 2.5) {
      outColor = vec4(mix(base, uValue, sweep(along, len, across, uRadius) * uStrength), 1.0);
      return;
    }
    vec3 add = vec3(uValue.xy * sweep(along, len, across, uRadius), uValue.z * sweep(along, len, across, uWide));
    outColor = vec4(base + add, 1.0);
    return;
  }
  float h = clamp(dot(ap, ab) / max(dot(ab, ab), 1e-9), 0.0, 1.0);
  vec2 d = ap - ab * h;
  float r2 = dot(d, d);
  float falloff = exp(-r2 / (uRadius * uRadius));
  float wide = exp(-r2 / (uWide * uWide));
  vec3 result = uMode > 0.5 ? mix(base, uValue, falloff * uStrength) : base + vec3(uValue.xy * falloff, uValue.z * wide);
  outColor = vec4(result, 1.0);
}`,Er=`${ve}
uniform sampler2D uVelocity;
uniform sampler2D uSource;
uniform vec2 uVelocityTexel;
uniform float uDt;
uniform vec4 uDecay;
void main() {
  vec2 coord = vUv - uDt * texture(uVelocity, vUv).xy * uVelocityTexel;
  outColor = texture(uSource, coord) * uDecay;
}`,Sr=`${ve}
uniform sampler2D uVelocity;
uniform sampler2D uSource;
uniform sampler2D uForward;
uniform sampler2D uBack;
uniform vec2 uVelocityTexel;
uniform vec2 uSourceTexel;
uniform float uDt;
uniform vec4 uDecay;
void main() {
  vec2 coord = vUv - uDt * texture(uVelocity, vUv).xy * uVelocityTexel;
  vec4 forward = texture(uForward, vUv);
  vec4 corrected = forward + 0.5 * (texture(uSource, vUv) - texture(uBack, vUv));
  vec2 base = (floor(coord / uSourceTexel - 0.5) + 0.5) * uSourceTexel;
  vec4 a = texture(uSource, base);
  vec4 b = texture(uSource, base + vec2(uSourceTexel.x, 0.0));
  vec4 c = texture(uSource, base + vec2(0.0, uSourceTexel.y));
  vec4 d = texture(uSource, base + uSourceTexel);
  vec4 low = min(min(a, b), min(c, d));
  vec4 high = max(max(a, b), max(c, d));
  outColor = clamp(corrected, low, high) * uDecay;
}`,Tr=`${ve}
uniform sampler2D uVelocity;
void main() {
  float left = texture(uVelocity, vL).x;
  float right = texture(uVelocity, vR).x;
  float top = texture(uVelocity, vT).y;
  float bottom = texture(uVelocity, vB).y;
  vec2 center = texture(uVelocity, vUv).xy;
  if (vL.x < 0.0) left = -center.x;
  if (vR.x > 1.0) right = -center.x;
  if (vT.y > 1.0) top = -center.y;
  if (vB.y < 0.0) bottom = -center.y;
  outColor = vec4(0.5 * (right - left + top - bottom), 0.0, 0.0, 1.0);
}`,Mr=`${ve}
uniform sampler2D uSource;
uniform float uValue;
void main() {
  outColor = texture(uSource, vUv) * uValue;
}`,Rr=`${ve}
uniform sampler2D uPressure;
uniform sampler2D uDivergence;
void main() {
  float left = texture(uPressure, vL).x;
  float right = texture(uPressure, vR).x;
  float top = texture(uPressure, vT).x;
  float bottom = texture(uPressure, vB).x;
  float divergence = texture(uDivergence, vUv).x;
  outColor = vec4((left + right + bottom + top - divergence) * 0.25, 0.0, 0.0, 1.0);
}`,kr=`${ve}
uniform sampler2D uPressure;
uniform sampler2D uVelocity;
void main() {
  float left = texture(uPressure, vL).x;
  float right = texture(uPressure, vR).x;
  float top = texture(uPressure, vT).x;
  float bottom = texture(uPressure, vB).x;
  vec2 velocity = texture(uVelocity, vUv).xy - vec2(right - left, top - bottom);
  outColor = vec4(velocity, 0.0, 1.0);
}`,Ot=`
uniform vec3 uColor;
uniform vec3 uSecondary;
uniform float uIntensity;
uniform float uHotspot;
vec3 shade(vec3 dye) {
  float energy = max(dye.x, 0.0);
  float heat = clamp(dye.y, 0.0, energy);
  float gas = max(dye.z, 0.0);
  float fresh = heat / max(energy, 0.0001);
  vec3 tint = mix(uSecondary, uColor, fresh);
  return (tint * energy + uSecondary * gas + vec3(heat * heat * 0.3 * uHotspot)) * uIntensity;
}
`,Ar=`${ve}${Ot}
uniform sampler2D uDye;
uniform vec2 uDyeTexel;
void main() {
  vec2 o = uDyeTexel * 0.5;
  vec3 light = shade(texture(uDye, vUv + vec2(-o.x, -o.y)).xyz);
  light += shade(texture(uDye, vUv + vec2(o.x, -o.y)).xyz);
  light += shade(texture(uDye, vUv + vec2(-o.x, o.y)).xyz);
  light += shade(texture(uDye, vUv + vec2(o.x, o.y)).xyz);
  outColor = vec4(light * 0.25, 1.0);
}`,_r=`${ve}
uniform sampler2D uSource;
uniform vec2 uSourceTexel;
void main() {
  vec2 o = uSourceTexel;
  vec3 color = texture(uSource, vUv).rgb * 4.0;
  color += texture(uSource, vUv + vec2(-o.x, -o.y)).rgb;
  color += texture(uSource, vUv + vec2(o.x, -o.y)).rgb;
  color += texture(uSource, vUv + vec2(-o.x, o.y)).rgb;
  color += texture(uSource, vUv + vec2(o.x, o.y)).rgb;
  outColor = vec4(color / 8.0, 1.0);
}`,Dr=`${ve}
uniform sampler2D uSource;
uniform vec2 uSourceTexel;
void main() {
  vec2 o = uSourceTexel;
  vec3 color = texture(uSource, vUv + vec2(-o.x * 2.0, 0.0)).rgb;
  color += texture(uSource, vUv + vec2(o.x * 2.0, 0.0)).rgb;
  color += texture(uSource, vUv + vec2(0.0, -o.y * 2.0)).rgb;
  color += texture(uSource, vUv + vec2(0.0, o.y * 2.0)).rgb;
  color += texture(uSource, vUv + vec2(-o.x, -o.y)).rgb * 2.0;
  color += texture(uSource, vUv + vec2(o.x, -o.y)).rgb * 2.0;
  color += texture(uSource, vUv + vec2(-o.x, o.y)).rgb * 2.0;
  color += texture(uSource, vUv + vec2(o.x, o.y)).rgb * 2.0;
  outColor = vec4(color / 12.0, 1.0);
}`,Lr=`${ve}${Ot}
uniform sampler2D uDye;
uniform sampler2D uBloom;
uniform float uGlow;
uniform float uGrain;
uniform float uTime;
uniform float uLight;
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
void main() {
  vec3 dye = texture(uDye, vUv).xyz;
  vec3 light = shade(dye);
  vec3 bloom = texture(uBloom, vUv).rgb * uGlow;
  float edge = smoothstep(0.0, 0.02, min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y)));
  float grain = 1.0 + (hash(gl_FragCoord.xy + fract(uTime * 13.7) * 97.0) - 0.5) * uGrain * 2.0;
  if (uLight > 0.5) {
    float energy = max(dye.x, 0.0);
    float heat = clamp(dye.y, 0.0, energy);
    float gas = max(dye.z, 0.0);
    float fresh = heat / max(energy, 0.0001);
    vec3 tint = mix(uSecondary, uColor, fresh);
    float halo = dot(bloom, vec3(0.2126, 0.7152, 0.0722));
    float density = 1.0 - exp(-((energy * 1.1 + gas * 0.8) * uIntensity + halo * 0.25));
    float tone = dot(tint, vec3(0.2126, 0.7152, 0.0722));
    vec3 ink = tint * min(1.0, 0.5 / max(tone, 0.001)) * mix(0.95, 0.72, smoothstep(0.5, 3.0, energy));
    ink = mix(ink, vec3(1.0), clamp(heat * heat * 0.05 * uHotspot, 0.0, 0.45));
    density = clamp(density * grain, 0.0, 1.0) * edge;
    outColor = vec4(ink * density, density);
  } else {
    vec3 color = 1.0 - exp(-(light + bloom) * grain);
    color *= edge;
    outColor = vec4(color, max(color.r, max(color.g, color.b)));
  }
}`,Nt={low:{sim:96,dye:384},medium:{sim:128,dye:576},high:{sim:160,dye:768}},Cr=20,Pr=.75,Vt=5,gt=(t,r,o)=>Math.min(o,Math.max(r,t)),Gt=(t,r,o)=>{let l=t.createShader(r);return l?(t.shaderSource(l,o),t.compileShader(l),t.getShaderParameter(l,t.COMPILE_STATUS)?l:(t.deleteShader(l),null)):null},$r=([t,r,o])=>{let l=Math.max(t,r,o),s=Math.min(t,r,o),i=l-s,f=0;return i>0&&(l===t?f=(r-o)/i%6:l===r?f=(o-t)/i+2:f=(t-r)/i+4),[(f*60+360)%360,l>0?i/l:0,l]},Ir=(t,r,o)=>{let l=(t%360+360)%360/60,s=o*r,i=s*(1-Math.abs(l%2-1)),f=o-s,[u,p,S]=l<1?[s,i,0]:l<2?[i,s,0]:l<3?[0,s,i]:l<4?[0,i,s]:l<5?[i,0,s]:[s,0,i];return[u+f,p+f,S+f]},Fr=({color:t="#5f8bff",secondaryColor:r,intensity:o=1.3,trailWidth:l=3,linger:s=1.4,glow:i=1.2,hotspot:f=.8,followSpeed:u=.6,grain:p=0,clickBurst:S=!0,quality:C="high",theme:I="dark",blendMode:N,maxDevicePixelRatio:G=2,enabled:_=!0,children:H,className:R="",style:U,...O})=>{let W=(0,Xe.useRef)(null),X=(0,Xe.useRef)(null),V=(0,Xe.useRef)(null);V.current={color:String(t),secondaryColor:r?String(r):"",intensity:Math.max(0,o),trailWidth:gt(l,.5,40),linger:gt(s,.1,10),glow:Math.max(0,i),hotspot:Math.max(0,f),followSpeed:gt(u,0,1),grain:Math.max(0,p),clickBurst:S,quality:Nt[C]?C:"high",theme:I,maxDevicePixelRatio:G,enabled:_},(0,Xe.useEffect)(()=>{let re=W.current,F=X.current,e=F?.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1});if(!re||!F||!e||!e.getExtension("EXT_color_buffer_float"))return;let ae=Gt(e,e.VERTEX_SHADER,br);if(!ae)return;let K=a=>{let y=Gt(e,e.FRAGMENT_SHADER,a),d=e.createProgram();if(!y||!d)return null;if(e.attachShader(d,ae),e.attachShader(d,y),e.bindAttribLocation(d,0,"aPosition"),e.linkProgram(d),e.deleteShader(y),!e.getProgramParameter(d,e.LINK_STATUS))return e.deleteProgram(d),null;let h={},M=e.getProgramParameter(d,e.ACTIVE_UNIFORMS);for(let E=0;E<M;E++){let P=e.getActiveUniform(d,E);P&&(h[P.name]=e.getUniformLocation(d,P.name))}return{program:d,uniforms:h}},z={splat:K(wr),advect:K(Er),maccormack:K(Sr),divergence:K(Tr),scale:K(Mr),pressure:K(Rr),gradient:K(kr),prefilter:K(Ar),down:K(_r),up:K(Dr),display:K(Lr)};if(Object.values(z).some(a=>!a))return;let ee=e.createVertexArray(),$e=e.createBuffer();e.bindVertexArray(ee),e.bindBuffer(e.ARRAY_BUFFER,$e),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0);let Te=document.createElement("canvas");Te.width=1,Te.height=1;let ye=Te.getContext("2d",{willReadFrequently:!0}),Me=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches??!1,x={width:1,height:1,ratio:1,colorKey:"",color:[.37,.55,1],secondary:[.25,.3,1],pointer:{x:0,y:0,inside:!1},emitter:{x:0,y:0,vx:0,vy:0,px:0,py:0,travelled:0},ready:!1,bursts:[],active:-1/0,time:0,allocated:"",targets:null},Re=0,ce=0,pe=!0,ke=!0,be=(a,y)=>{if(!ye||!a)return y;let d=/^[0-9a-f]{3,8}$/i.test(a)?`#${a}`:a;ye.clearRect(0,0,1,1),ye.fillStyle="#000000",ye.fillStyle=d,ye.fillRect(0,0,1,1);let[h,M,E]=ye.getImageData(0,0,1,1).data;return[h/255,M/255,E/255]},Ne=a=>{let y=`${a.color}|${a.secondaryColor}`;if(y!==x.colorKey)if(x.colorKey=y,x.color=be(a.color,[.37,.55,1]),a.secondaryColor)x.secondary=be(a.secondaryColor,x.color);else{let[d,h,M]=$r(x.color);x.secondary=Ir(d+8,Math.min(1,h*1.1+.05),M)}},me=(a,y,d,h,M)=>{let E=e.createTexture();e.bindTexture(e.TEXTURE_2D,E),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,M),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,M),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texImage2D(e.TEXTURE_2D,0,d,a,y,0,h,e.HALF_FLOAT,null);let P=e.createFramebuffer();return e.bindFramebuffer(e.FRAMEBUFFER,P),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,E,0),e.viewport(0,0,a,y),e.clearColor(0,0,0,0),e.clear(e.COLOR_BUFFER_BIT),{texture:E,fbo:P,width:a,height:y,texel:[1/a,1/y]}},he=(a,y,d,h,M)=>{let E=me(a,y,d,h,M),P=me(a,y,d,h,M);return{get read(){return E},get write(){return P},swap(){let J=E;E=P,P=J},targets(){return[E,P]}}},Ie=a=>{e.deleteTexture(a.texture),e.deleteFramebuffer(a.fbo)},Ae=()=>{let a=x.targets;a&&([...a.velocity.targets(),...a.dye.targets(),...a.pressure.targets(),a.divergence,a.forward,a.back,...a.bloom].forEach(Ie),x.targets=null)},_e=()=>{let a=x.targets;a&&(e.clearColor(0,0,0,0),[...a.velocity.targets(),...a.dye.targets(),...a.pressure.targets()].forEach(y=>{e.bindFramebuffer(e.FRAMEBUFFER,y.fbo),e.clear(e.COLOR_BUFFER_BIT)}))},g=()=>{let a=V.current,y=`${a.quality}|${x.width}|${x.height}|${F.width}|${F.height}`;if(y===x.allocated&&x.targets)return;Ae(),x.allocated=y;let d=Nt[a.quality],h=x.width/x.height,M=L=>h>=1?[Math.round(L*h),L]:[L,Math.round(L/h)],[E,P]=M(d.sim),[J,oe]=M(d.dye),q=Math.min(1,F.width/J,F.height/oe);J=Math.max(2,Math.round(J*q)),oe=Math.max(2,Math.round(oe*q));let m=[],T=J>>1,n=oe>>1;for(let L=0;L<Vt;L++)m.push(me(Math.max(1,T),Math.max(1,n),e.RGBA16F,e.RGBA,e.LINEAR)),T>>=1,n>>=1;x.targets={velocity:he(E,P,e.RG16F,e.RG,e.LINEAR),dye:he(J,oe,e.RGBA16F,e.RGBA,e.LINEAR),forward:me(J,oe,e.RGBA16F,e.RGBA,e.LINEAR),back:me(J,oe,e.RGBA16F,e.RGBA,e.LINEAR),pressure:he(E,P,e.R16F,e.RED,e.NEAREST),divergence:me(E,P,e.R16F,e.RED,e.NEAREST),bloom:m}},c=!1,v=()=>{let a=V.current,y=Math.max(1,re.clientWidth),d=Math.max(1,re.clientHeight),h=Math.min(window.devicePixelRatio||1,Math.max(.5,a.maxDevicePixelRatio||2)),M=Math.max(1,Math.round(y*h)),E=Math.max(1,Math.round(d*h));(F.width!==M||F.height!==E)&&(F.width=M,F.height=E),x.width=y,x.height=d,x.ratio=h,g()},w=()=>{c=!0,xe()},D=a=>{a?(e.bindFramebuffer(e.FRAMEBUFFER,a.fbo),e.viewport(0,0,a.width,a.height)):(e.bindFramebuffer(e.FRAMEBUFFER,null),e.viewport(0,0,F.width,F.height)),e.drawArrays(e.TRIANGLES,0,3)},b=(a,y)=>(e.useProgram(a.program),a.uniforms.uTexel&&e.uniform2f(a.uniforms.uTexel,y[0],y[1]),a.uniforms),k=(a,y)=>(e.activeTexture(e.TEXTURE0+a),e.bindTexture(e.TEXTURE_2D,y.texture),a),Y=(a,y,d,h,M,E,P,J,oe,q=E)=>{let m=b(z.splat,a.read.texel);e.uniform1i(m.uTarget,k(0,a.read)),e.uniform1f(m.uAspect,x.width/x.height),e.uniform2f(m.uA,y/x.width,1-d/x.height),e.uniform2f(m.uB,h/x.width,1-M/x.height),e.uniform1f(m.uRadius,E/x.height),e.uniform1f(m.uWide,q/x.height),e.uniform3f(m.uValue,P[0],P[1],P[2]),e.uniform1f(m.uMode,J),e.uniform1f(m.uStrength,oe),D(a.write),a.swap()},te=(a,y)=>{let{velocity:d}=x.targets;return[a*d.read.width/x.width,-y*d.read.height/x.height]},ie=a=>Math.max(a.trailWidth*.5,x.height/x.targets.dye.read.height*.9),se=(a,y,d)=>{let{emitter:h,pointer:M}=x,{velocity:E,dye:P}=x.targets;if(h.px=h.x,h.py=h.y,Me||a.followSpeed>=1)h.x=M.x,h.y=M.y;else{let T=10+a.followSpeed*50,n=Math.max(1,Math.ceil(y/.004)),L=y/n;for(let A=0;A<n;A++)h.vx+=(T*T*(M.x-h.x)-2*T*h.vx)*L,h.vy+=(T*T*(M.y-h.y)-2*T*h.vy)*L,h.x+=h.vx*L,h.y+=h.vy*L}let J=h.x-h.px,oe=h.y-h.py;if(Math.hypot(J,oe)<.05||!a.enabled)return;let m=ie(a);if(!Me){let T=te(J/Math.max(y,.001),oe/Math.max(y,.001));Y(E,h.px,h.py,h.x,h.y,m*4+18,[T[0],T[1],0],3,Pr*.6)}Y(P,h.px,h.py,h.x,h.y,m,[5.6,5.6,.7],2,1,m*5+6),x.active=d},ge=(a,y,d,h)=>{let{velocity:M,dye:E}=x.targets,P=ie(a),J=6,oe=Math.random()*Math.PI*2;for(let q=0;q<J;q++){let m=oe+q/J*Math.PI*2+(Math.random()-.5)*.5,T=Math.cos(m),n=Math.sin(m),L=20+Math.random()*14,A=y+T*3,le=d+n*3,ue=y+T*L,Be=d+n*L;if(!Me){let Oe=te(Math.cos(m+.6)*760,Math.sin(m+.6)*760);Y(M,A,le,ue,Be,18,[Oe[0],Oe[1],0],1,.9)}Y(E,A,le,ue,Be,P*1.1,[2.4,2.4,.3],0,1,P*5+6)}Y(E,y,d,y+.01,d,P*2.2,[1.8,1.8,.4],0,1,P*7+10),x.active=h},we=(a,y)=>{let{velocity:d,dye:h,pressure:M,divergence:E}=x.targets;if(!Me){let m=b(z.divergence,d.read.texel);e.uniform1i(m.uVelocity,k(0,d.read)),D(E),m=b(z.scale,M.read.texel),e.uniform1i(m.uSource,k(0,M.read)),e.uniform1f(m.uValue,.8),D(M.write),M.swap(),m=b(z.pressure,M.read.texel),e.uniform1i(m.uDivergence,k(1,E));for(let n=0;n<Cr;n++)e.uniform1i(m.uPressure,k(0,M.read)),D(M.write),M.swap();m=b(z.gradient,d.read.texel),e.uniform1i(m.uPressure,k(0,M.read)),e.uniform1i(m.uVelocity,k(1,d.read)),D(d.write),d.swap(),m=b(z.advect,d.read.texel),e.uniform2f(m.uVelocityTexel,d.read.texel[0],d.read.texel[1]),e.uniform1i(m.uVelocity,k(0,d.read)),e.uniform1i(m.uSource,k(0,d.read)),e.uniform1f(m.uDt,y);let T=Math.exp(-y*1.2);e.uniform4f(m.uDecay,T,T,1,1),D(d.write),d.swap()}let P=[Math.exp(-y*4.6/(a.linger*.8)),Math.exp(-y*4.6/(a.linger*.2)),Math.exp(-y*4.6/(a.linger*1.2)),1],{forward:J,back:oe}=x.targets;if(Me){let m=b(z.advect,h.read.texel);e.uniform2f(m.uVelocityTexel,d.read.texel[0],d.read.texel[1]),e.uniform1i(m.uVelocity,k(0,d.read)),e.uniform1i(m.uSource,k(1,h.read)),e.uniform1f(m.uDt,0),e.uniform4f(m.uDecay,P[0],P[1],P[2],P[3]),D(h.write),h.swap();return}let q=b(z.advect,h.read.texel);e.uniform2f(q.uVelocityTexel,d.read.texel[0],d.read.texel[1]),e.uniform1i(q.uVelocity,k(0,d.read)),e.uniform1i(q.uSource,k(1,h.read)),e.uniform1f(q.uDt,y),e.uniform4f(q.uDecay,1,1,1,1),D(J),e.uniform1i(q.uSource,k(1,J)),e.uniform1f(q.uDt,-y),D(oe),q=b(z.maccormack,h.read.texel),e.uniform2f(q.uVelocityTexel,d.read.texel[0],d.read.texel[1]),e.uniform2f(q.uSourceTexel,h.read.texel[0],h.read.texel[1]),e.uniform1i(q.uVelocity,k(0,d.read)),e.uniform1i(q.uSource,k(1,h.read)),e.uniform1i(q.uForward,k(2,J)),e.uniform1i(q.uBack,k(3,oe)),e.uniform1f(q.uDt,y),e.uniform4f(q.uDecay,P[0],P[1],P[2],P[3]),D(h.write),h.swap()},qe=(a,y)=>{e.uniform3f(a.uColor,x.color[0],x.color[1],x.color[2]),e.uniform3f(a.uSecondary,x.secondary[0],x.secondary[1],x.secondary[2]),e.uniform1f(a.uIntensity,y.intensity),e.uniform1f(a.uHotspot,y.hotspot)},Ve=a=>{let{dye:y,bloom:d}=x.targets;if(a.glow>0){let M=b(z.prefilter,d[0].texel);e.uniform1i(M.uDye,k(0,y.read)),e.uniform2f(M.uDyeTexel,y.read.texel[0],y.read.texel[1]),qe(M,a),D(d[0]),M=b(z.down,d[0].texel);for(let E=1;E<d.length;E++)e.uniform1i(M.uSource,k(0,d[E-1])),e.uniform2f(M.uSourceTexel,d[E-1].texel[0],d[E-1].texel[1]),D(d[E]);e.enable(e.BLEND),e.blendFunc(e.ONE,e.ONE),M=b(z.up,d[0].texel);for(let E=d.length-1;E>0;E--)e.uniform1i(M.uSource,k(0,d[E])),e.uniform2f(M.uSourceTexel,d[E].texel[0],d[E].texel[1]),D(d[E-1]);e.disable(e.BLEND)}let h=b(z.display,[1/F.width,1/F.height]);e.uniform1i(h.uDye,k(0,y.read)),e.uniform1i(h.uBloom,k(1,d[0])),qe(h,a),e.uniform1f(h.uGlow,a.glow>0?a.glow*1.4/Vt:0),e.uniform1f(h.uGrain,a.grain),e.uniform1f(h.uTime,x.time),e.uniform1f(h.uLight,a.theme==="light"?1:0),D(null)},et=()=>{e.bindFramebuffer(e.FRAMEBUFFER,null),e.viewport(0,0,F.width,F.height),e.clearColor(0,0,0,0),e.clear(e.COLOR_BUFFER_BIT)},Ge=a=>{if(Re=0,c&&(c=!1,v()),!pe||!ke||document.hidden)return;let y=V.current,d=ce?Math.min(1/30,(a-ce)/1e3):1/60;ce=a,x.time+=d;let h=Math.min(window.devicePixelRatio||1,Math.max(.5,y.maxDevicePixelRatio||2));for(Math.abs(h-x.ratio)>.01&&v(),g(),Ne(y),e.bindVertexArray(ee),e.disable(e.BLEND),x.ready&&se(y,d,a);x.bursts.length;){let[P,J]=x.bursts.shift();ge(y,P,J,a)}we(y,d),Ve(y);let M=a-x.active>y.linger*1200+900,E=Math.hypot(x.emitter.vx,x.emitter.vy)<1;if(M&&E){_e(),et(),ce=0;return}Re=requestAnimationFrame(Ge)},xe=()=>{!Re&&pe&&ke&&!document.hidden&&(Re=requestAnimationFrame(Ge))},ze=a=>{let y=re.getBoundingClientRect(),d=a.clientX-y.left,h=a.clientY-y.top;if(!(d>=0&&h>=0&&d<=y.width&&h<=y.height)){x.pointer.inside&&(x.pointer.inside=!1,x.ready=!1,xe());return}x.ready||(x.emitter.x=d,x.emitter.y=h,x.emitter.px=d,x.emitter.py=h,x.emitter.vx=0,x.emitter.vy=0,x.ready=!0),x.pointer.x=d,x.pointer.y=h,x.pointer.inside=!0,xe()},Fe=a=>{let y=V.current;if(!y.clickBurst||!y.enabled)return;let d=re.getBoundingClientRect(),h=a.clientX-d.left,M=a.clientY-d.top;h<0||M<0||h>d.width||M>d.height||(x.bursts.push([h,M]),xe())},je=()=>{x.pointer.inside=!1,x.ready=!1,xe()},tt=()=>{ce=0,xe()},Ue=new ResizeObserver(()=>{w(),xe()});Ue.observe(re);let Ee=new IntersectionObserver(a=>{ke=a.some(y=>y.isIntersecting),ke&&(ce=0,xe())});return Ee.observe(re),window.addEventListener("pointermove",ze,{passive:!0}),window.addEventListener("pointerdown",Fe,{passive:!0}),document.documentElement.addEventListener("pointerleave",je),document.addEventListener("visibilitychange",tt),w(),et(),()=>{pe=!1,cancelAnimationFrame(Re),Ue.disconnect(),Ee.disconnect(),window.removeEventListener("pointermove",ze),window.removeEventListener("pointerdown",Fe),document.documentElement.removeEventListener("pointerleave",je),document.removeEventListener("visibilitychange",tt),Ae(),Object.values(z).forEach(a=>e.deleteProgram(a.program)),e.deleteShader(ae),e.deleteBuffer($e),e.deleteVertexArray(ee)}},[]);let ne=N??(I==="light"?"normal":"screen");return(0,Ze.jsxs)("div",{ref:W,className:`glow-cursor${R?` ${R}`:""}`,style:U,...O,children:[(0,Ze.jsx)("canvas",{ref:X,className:"glow-cursor__canvas",style:{mixBlendMode:ne},"aria-hidden":"true"}),H&&(0,Ze.jsx)("div",{className:"glow-cursor__content",children:H})]})},Ht=Fr;var Pe=Se(We());function xt(t){let r=()=>({...t.get(),quiet:matchMedia("(prefers-reduced-motion: reduce)").matches||window.DocSpace?.preferences.motion||document.body.dataset.glassMotion==="off",theme:document.body.dataset.theme,hidden:document.hidden,game:window.DocSpace?.state.view==="arcade",fine:matchMedia("(hover:hover) and (pointer:fine)").matches}),[o,l]=(0,st.useState)(r);return(0,st.useEffect)(()=>{let s=()=>l(r()),i=matchMedia("(prefers-reduced-motion: reduce)");i.addEventListener("change",s);let f=new MutationObserver(s);f.observe(document.body,{attributes:!0,attributeFilter:["class","data-glass-quality","data-glass-motion","data-theme"]});for(let u of["docspace:v2-appearance","docspace:navigate"])window.addEventListener(u,s);return document.addEventListener("visibilitychange",s),()=>{f.disconnect(),i.removeEventListener("change",s);for(let u of["docspace:v2-appearance","docspace:navigate"])window.removeEventListener(u,s);document.removeEventListener("visibilitychange",s)}},[]),o}function Ur({bridge:t}){let r=xt(t);return r.quality!=="full"||r.theme!=="liquidglass"||r.hidden?null:(0,Pe.jsx)(Bt,{width:"100%",height:"100%",borderRadius:(r.radius||16)+4,renderer:"svg",refraction:!r.quiet,distortionScale:-65,borderWidth:.08,displace:.2,backgroundOpacity:.06,redOffset:0,greenOffset:3,blueOffset:6})}function Br({bridge:t}){let r=xt(t);return!r.cursorGlow||r.quiet||!r.fine||r.hidden||r.game||r.quality==="opaque"||r.theme!=="liquidglass"?null:(0,Pe.jsx)(Ht,{color:r.colors?.accent||"#b49adb",secondaryColor:r.colors?.warm||"#bc917a",quality:"low",maxDevicePixelRatio:1,intensity:.6,glow:.5,linger:.5,trailWidth:1.5,clickBurst:!1,hotspot:.2,style:{width:"100%",height:"100%"}})}function Nr({bridge:t}){let r=xt(t),o=()=>window.DocSpaceFeatures?.openFeature("themes");return r.quiet?(0,Pe.jsx)("button",{type:"button",className:"nav-item",onClick:o,children:"Apparence V2"}):(0,Pe.jsx)(Et,{as:"button",color:"#c3a6e8",trailColor:"#c5a489",hover:"lap",duration:5,thickness:1,glow:.3,clickPulse:!0,textColor:"#e7dcf2",backgroundColor:"#2c2436",className:"v2-appearance-shortcut",onClick:o,children:"Apparence V2"})}function Qr(t){let r=document.getElementById("composer");if(r){let s=document.createElement("span");s.className="v2-composer-glass",s.setAttribute("aria-hidden","true"),r.prepend(s),(0,at.createRoot)(s).render((0,Pe.jsx)(Ur,{bridge:t}))}let o=document.createElement("div");o.className="v2-cursor",o.setAttribute("aria-hidden","true"),document.body.append(o),(0,at.createRoot)(o).render((0,Pe.jsx)(Br,{bridge:t}));let l=document.querySelector(".v58-app-links");if(l){let s=document.createElement("div");s.className="v2-appearance-entry",l.append(s),(0,at.createRoot)(s).render((0,Pe.jsx)(Nr,{bridge:t}))}}export{Qr as installDecorations};
