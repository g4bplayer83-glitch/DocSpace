/* Outils de conversation et brouillons locaux, isolés par compte. */
(() => {
 'use strict';const D=window.DocSpace;if(!D)return;
 const {state,socket,esc,icon,toast}=D,$=id=>document.getElementById(id);
 let ticket=0,context=null,tab='all',results=[],query='',draftSaved=true,storageOwner='';
 const storeKey=()=>`docspace.drafts.v1.${String(state.me?.username||'').toLowerCase()}`;
 function cleanDrafts(raw){
  const next=Object.create(null);if(!raw||typeof raw!=='object'||Array.isArray(raw))return next;
  for(const [k,v] of Object.entries(raw).slice(-100))if(/^(?:channel:.{1,30}|dm:[a-z0-9_.-]{2,20})$/i.test(k)&&typeof v==='string'&&v.trim())next[k]=v.slice(0,4000);
  return next;
 }
 function draftStatus(){
  let el=$('draft-status');if(!el){el=document.createElement('small');el.id='draft-status';el.setAttribute('role','status');$('composer').after(el);}
  const value=state.drafts[window.draftKey?.()]||'';el.hidden=!value;el.textContent=draftSaved?'Brouillon enregistré sur cet appareil':'Brouillon conservé dans cet onglet';
 }
 function saveDrafts(){if(!state.me)return;try{localStorage.setItem(storeKey(),JSON.stringify(cleanDrafts(state.drafts)));draftSaved=true;}catch{draftSaved=false;}draftStatus();}
 function loadDrafts(username){storageOwner=String(username||'').toLowerCase();try{state.drafts=cleanDrafts(JSON.parse(localStorage.getItem(storeKey())||'{}'));}catch{state.drafts=Object.create(null);}draftStatus();}
 const active=()=>state.view==='channels'||state.view==='dms'&&!!state.peer;
 function toolbar(){
  const root=document.querySelector('.topbar-tools');if(!root)return;
  if(!$('conversation-search')){root.insertAdjacentHTML('afterbegin',`<button id="conversation-search" title="Rechercher dans cette conversation · Ctrl + Maj + F" aria-label="Rechercher dans cette conversation">${icon('search')}</button><button id="conversation-gallery" title="Médias et fichiers de cette conversation" aria-label="Médias et fichiers de cette conversation">${icon('folder')}</button>`);$('conversation-search').onclick=()=>open('all');$('conversation-gallery').onclick=()=>open('images');}
  $('conversation-search').hidden=$('conversation-gallery').hidden=!active();draftStatus();
 }
 function ensure(){
  if($('conversation-tools'))return;
  const dialog=document.createElement('dialog');dialog.id='conversation-tools';dialog.innerHTML='<header><div><small class="hub-eyebrow">LA BIBLIOTHÈQUE DU SALON</small><h2 id="conversation-tools-title">Retrouver un message</h2><p id="conversation-tools-scope"></p></div><button id="conversation-tools-close" aria-label="Fermer">×</button></header><nav id="conversation-tools-tabs"></nav><form id="conversation-tools-form"><input id="conversation-tools-query" type="search" maxlength="100" aria-label="Texte, auteur ou nom de fichier" placeholder="Un mot, un auteur, un fichier…"><button class="primary">Rechercher</button></form><p id="conversation-tools-count" role="status"></p><div id="conversation-tools-results"></div>';document.body.append(dialog);
  $('conversation-tools-close').onclick=()=>dialog.close();dialog.addEventListener('close',()=>{ticket++;results=[];});
  $('conversation-tools-form').onsubmit=e=>{e.preventDefault();query=$('conversation-tools-query').value;search();};
  $('conversation-tools-tabs').onclick=e=>{const b=e.target.closest('[data-conversation-kind]');if(b){tab=b.dataset.conversationKind;paintTabs();search();}};
  $('conversation-tools-results').onclick=e=>{const b=e.target.closest('[data-conversation-result]');if(!b)return;const m=results[Number(b.dataset.conversationResult)];if(m){if(tab==='all')jumpTo(m);else preview(m);}};
 }
 function paintTabs(){$('conversation-tools-tabs').innerHTML=[['all','Messages'],['images','Images'],['videos','Vidéos'],['audio','Audio'],['files','Fichiers']].map(([id,label])=>`<button data-conversation-kind="${id}" class="${tab===id?'active':''}">${label}</button>`).join('');}
 function open(kind='all'){
  if(!active()||!state.ready)return toast('Ouvre d’abord une conversation.');ensure();context=state.peer?{peer:state.peer}:{channel:state.channel};tab=kind;query='';$('conversation-tools-query').value='';$('conversation-tools-title').textContent=kind==='all'?'Retrouver un message':'Médias & fichiers';$('conversation-tools-scope').textContent=context.peer?'Avec '+context.peer:'#'+context.channel;paintTabs();if(!$('conversation-tools').open)$('conversation-tools').showModal();search();$('conversation-tools-query').focus();
 }
 function ask(data){return new Promise((resolve,reject)=>socket.timeout(8000).emit('conversation_search',data,(error,r)=>error?reject(Error('Le serveur ne répond pas.')):!r?.success?reject(Error(r?.message||'Recherche indisponible.')):resolve(r)));}
 async function search(){
  const id=++ticket,owner=state.me?.username;$('conversation-tools-count').textContent='Recherche dans l’historique conservé…';$('conversation-tools-results').replaceChildren();
  try{const r=await ask({...context,query,kind:tab});if(id!==ticket||owner!==state.me?.username||!$('conversation-tools').open)return;results=r.messages;$('conversation-tools-count').textContent=`${r.total} résultat${r.total>1?'s':''}${r.limited?' · les 100 plus récents sont affichés':''}`;paintResults();}catch(error){if(id===ticket)$('conversation-tools-count').textContent=error.message;}
 }
 function paintResults(){
  const root=$('conversation-tools-results');root.classList.toggle('conversation-media-grid',tab==='images'||tab==='videos');root.innerHTML=results.map((m,i)=>{
   const a=m.attachment||{},file=String(a.path||a.url||''),safe=/^\/uploads\/[A-Za-z0-9_.-]+$/.test(file)&&!file.includes('..');
   const title=a.originalname||a.name||a.filename||'Fichier',author=m.username||m.from||'DocSpace',date=new Date(m.timestamp).toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'});
   if(tab==='images'&&safe)return `<button class="conversation-media" data-conversation-result="${i}"><img src="${esc(file)}" loading="lazy" decoding="async" alt="${esc(title)}"><span>${esc(title)}<small>${esc(author)} · ${esc(date)}</small></span></button>`;
   if(tab==='videos'&&safe)return `<button class="conversation-media v2-video-tile" data-conversation-result="${i}"><span class="v2-video-cover">${window.DocSpaceV2Icon?.('video')||icon('camera')}</span><span>${esc(title)}<small>${esc(author)} · ${esc(date)}</small></span></button>`;
   return `<button class="conversation-result" data-conversation-result="${i}"><span>${icon(tab==='all'?'chat':tab==='audio'?'volume':'folder')}</span><span><strong>${esc(tab==='all'?author:title)}</strong><p>${esc(tab==='all'?String(m.content||'📎 '+title).slice(0,300):author)}</p><small>${esc(date)}</small></span><span>↗</span></button>`;
  }).join('')||'<div class="conversation-tool-empty"><span>◌</span><h3>Rien ici pour le moment.</h3><p>Essaie un autre mot ou une autre catégorie.</p></div>';
 }
 async function jumpTo(m){
  const target=String(m.id),scope={...context},owner=state.me?.username;
  try{
   let row=[...document.querySelectorAll('.message[data-id]')].find(r=>r.dataset.id===target);
   if(!row){const r=await ask({...scope,aroundId:target});if(owner!==state.me?.username||!active()||(scope.peer?scope.peer!==state.peer:scope.channel!==state.channel))return;state.messages=r.messages;window.renderMessages();row=[...document.querySelectorAll('.message[data-id]')].find(r=>r.dataset.id===target);contextBar();}
   $('conversation-tools').close();if(row){row.scrollIntoView({block:'center',behavior:'smooth'});row.classList.add('jump-highlight');setTimeout(()=>row.classList.remove('jump-highlight'),2500);}else toast('Ce message a été retiré entre-temps.');
  }catch(error){toast(error.message);}
 }
 function contextBar(){let bar=$('conversation-context');if(!bar){bar=document.createElement('div');bar.id='conversation-context';bar.innerHTML='<span>Tu consultes un passage de l’historique.</span><button>Revenir aux derniers messages</button>';$('message-list').before(bar);bar.querySelector('button').onclick=()=>D.navigate(state.view,state.peer,state.channel);}bar.hidden=false;}
 function preview(m){
  const a=m.attachment||{},url=String(a.path||a.url||'');if(!/^\/uploads\/[A-Za-z0-9_.-]+$/.test(url)||url.includes('..'))return;
  let dialog=$('conversation-preview');if(!dialog){dialog=document.createElement('dialog');dialog.id='conversation-preview';document.body.append(dialog);dialog.addEventListener('close',()=>dialog.replaceChildren());}
  const title=a.originalname||a.name||a.filename||'Fichier';dialog.innerHTML=`<header><h2>${esc(title)}</h2><button aria-label="Fermer">×</button></header><div>${a.isVoiceClip||/^audio\//.test(a.mimetype||'')||/\.(mp3|ogg|wav|m4a)$/i.test(url)?`<audio controls preload="metadata" src="${esc(url)}"></audio>`:/^image\//.test(a.mimetype||'')||/\.(png|jpe?g|webp|gif|avif)$/i.test(url)?`<img src="${esc(url)}" alt="${esc(title)}">`:/^video\//.test(a.mimetype||'')||/\.(mp4|webm)$/i.test(url)?`<video controls playsinline preload="metadata" src="${esc(url)}"></video>`:'<p>Ouvre ce fichier pour le consulter.</p>'}</div><a class="primary" href="${esc(url)}" download="${esc(title)}">Télécharger le fichier</a>`;dialog.querySelector('header button').onclick=()=>dialog.close();dialog.showModal();
 }
 window.DocSpaceTools={loadDrafts,saveDrafts,open};
 window.addEventListener('docspace:navigate',()=>{ticket++;$('conversation-tools')?.close();$('conversation-preview')?.close();if($('conversation-context'))$('conversation-context').hidden=true;toolbar();});
 window.addEventListener('docspace:connected',()=>{if(storageOwner!==String(state.me?.username).toLowerCase())loadDrafts(state.me.username);toolbar();});
 window.addEventListener('docspace:logged-out',()=>{ticket++;storageOwner='';$('conversation-tools')?.close();$('conversation-preview')?.close();});
 window.addEventListener('pagehide',()=>window.rememberDraft?.());
 document.addEventListener('visibilitychange',()=>{if(document.hidden)window.rememberDraft?.();});
 document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.shiftKey&&e.key.toLowerCase()==='f'&&active()){e.preventDefault();open('all');}});
 if(state.me){loadDrafts(state.me.username);if(active()&&!$('message-input').value)$('message-input').value=state.drafts[window.draftKey()]||'';}
 toolbar();
})();
