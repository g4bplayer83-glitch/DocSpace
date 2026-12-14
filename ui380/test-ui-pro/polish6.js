(()=>{'use strict';
const D=window.DocSpace,body=document.body,button=document.getElementById('members-toggle'),members=document.getElementById('members');
if(!D)return;
const desktop=matchMedia('(min-width:1121px)'),quiet=()=>matchMedia('(prefers-reduced-motion:reduce)').matches||D.preferences.motion||body.dataset.glassMotion==='off';
let hidden=false;try{hidden=localStorage.getItem('docspace.test.pro.members-hidden')==='true'}catch{}
const sync=()=>{body.classList.toggle('v2-members-hidden',desktop.matches&&hidden);const shown=desktop.matches?!hidden:members?.classList.contains('open');button?.setAttribute('aria-expanded',String(!!shown));button?.setAttribute('aria-label',shown?'Masquer les membres':'Afficher les membres');};
if(button&&members){button.onclick=()=>{if(desktop.matches){hidden=!hidden;try{localStorage.setItem('docspace.test.pro.members-hidden',String(hidden))}catch{}}else members.classList.toggle('open');sync();window.dispatchEvent(new Event('resize'));};desktop.addEventListener('change',sync);new MutationObserver(sync).observe(members,{attributes:true,attributeFilter:['class']});sync();}
// Edge-only navigation: preserve scrolling, text selection and game controls.
let gesture=null;
document.addEventListener('pointerdown',e=>{gesture=null;if(e.pointerType!=='touch'||innerWidth>760||document.querySelector('dialog[open]')||e.target.closest('input,textarea,select,button,canvas,.ts-arena'))return;const side=document.getElementById('sidebar'),people=document.getElementById('members');if(e.clientX<24||side?.classList.contains('open')||people?.classList.contains('open'))gesture={x:e.clientX,y:e.clientY};},{passive:true});
document.addEventListener('pointerup',e=>{if(!gesture)return;const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;gesture=null;if(Math.abs(dx)<85||Math.abs(dx)<Math.abs(dy)*1.8)return;const side=document.getElementById('sidebar'),people=document.getElementById('members');if(dx<0&&side?.classList.contains('open'))document.getElementById('drawer-shade')?.click();else if(dx>0&&people?.classList.contains('open'))document.getElementById('members-toggle')?.click();else if(dx>0&&!side?.classList.contains('open'))document.getElementById('menu-toggle')?.click();},{passive:true});
document.addEventListener('pointercancel',()=>gesture=null,{passive:true});
let pulse=null,last=0,timeout;const field=document.getElementById('message-input'),composer=document.getElementById('composer');
field?.addEventListener('input',e=>{clearTimeout(timeout);composer?.classList.add('v2-composing');timeout=setTimeout(()=>composer?.classList.remove('v2-composing'),500);if(e.isComposing||quiet()||performance.now()-last<140)return;last=performance.now();pulse?.cancel();pulse=field.animate([{opacity:.78},{opacity:1}],{duration:160,easing:'cubic-bezier(.075,.82,.165,1)'});});
field?.addEventListener('blur',()=>{clearTimeout(timeout);composer?.classList.remove('v2-composing');pulse?.cancel()});
})();
