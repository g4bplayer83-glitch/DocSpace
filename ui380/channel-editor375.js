/* Éditeur de salons : brouillon, déplacements et sauvegarde avec contrôle de version. */
(() => {
 'use strict';const D=window.DocSpace;if(!D)return;
 const {socket,state,esc,toast}=D;let draft=null,baseline=null,revision='',dirty=false,selected=null,owner='',root=null,drag=null,pending=false,id=0,events=null;
 const clone=x=>JSON.parse(JSON.stringify(x));
 const ack=(event,data)=>new Promise((resolve,reject)=>socket.timeout(10000).emit(event,data,(error,r)=>error?reject(Error('Le serveur ne répond pas.')):r?.success?resolve(r):reject(Error(r?.message||'Action refusée.'))));
 function hydrate(config){
  const categories=[...new Set([...(config.categories||[]),...(config.channels||[]).map(c=>c.category||'Discussion'),...(config.voiceChannels||[]).map(c=>c.category||'Salons vocaux')])];
  return {categories,channels:(config.channels||[]).map(c=>({...c,oldName:c.name,uid:'r'+(++id),category:c.category||'Discussion'})),voiceChannels:(config.voiceChannels||[]).map(c=>({...c,oldName:c.name,uid:'r'+(++id),category:c.category||'Salons vocaux'})),removedText:[],removedVoice:[]};
 }
 function status(text,error=false){const el=root?.querySelector('#ce-status');if(el){el.textContent=text;el.classList.toggle('error',error);}}
 function mark(){dirty=true;status('Modifications non enregistrées');root?.querySelector('#ce-save')?.removeAttribute('disabled');}
 function categoryOptions(chosen){return draft.categories.map(c=>`<option value="${esc(c)}" ${c===chosen?'selected':''}>${esc(c)}</option>`).join('');}
 function row(type,c){return `<div class="ce-channel ${selected?.uid===c.uid?'selected':''}" data-ce-row="${c.uid}" data-ce-type="${type}" draggable="true"><span class="ce-handle" title="Glisser pour déplacer" aria-hidden="true">⠿</span><button class="ce-select" data-ce-select="${c.uid}" data-ce-type="${type}" type="button"><span>${type==='channels'?'#':'◖'}</span><span><strong>${esc(c.name)}</strong><small>${type==='channels'?'Texte':'Vocal'}${c.oldName==null?' · nouveau':''}</small></span></button><div class="ce-row-move"><button type="button" data-ce-move="up" data-ce-uid="${c.uid}" data-ce-type="${type}" aria-label="Monter ${esc(c.name)}">↑</button><button type="button" data-ce-move="down" data-ce-uid="${c.uid}" data-ce-type="${type}" aria-label="Descendre ${esc(c.name)}">↓</button></div></div>`;}
 function fields(){
  if(!selected)return '<div class="ce-empty"><span>⠿</span><h4>Un serveur bien rangé.</h4><p>Glisse un salon vers sa nouvelle place, ou sélectionne-le pour modifier son nom et sa catégorie.</p></div>';
  if(selected.kind==='category')return `<div class="ce-details-head"><small>CATÉGORIE</small><h4>Modifier la catégorie</h4></div><label>Nom<input id="ce-category-name" maxlength="40" value="${esc(selected.name)}"></label><p class="ce-help">Les salons de cette catégorie suivent son nouveau nom.</p><div class="ce-detail-actions"><button data-ce-category-move="up">↑ Monter</button><button data-ce-category-move="down">↓ Descendre</button></div><button class="ce-danger" data-ce-delete-category>Retirer la catégorie</button>`;
  const c=draft[selected.type].find(c=>c.uid===selected.uid);if(!c)return '';
  return `<div class="ce-details-head"><small>${selected.type==='channels'?'SALON TEXTE':'SALON VOCAL'}</small><h4>Modifier le salon</h4></div><label>Nom<input id="ce-name" maxlength="30" value="${esc(c.name)}" ${c.oldName==='général'?'disabled':''}></label><label>Icône<input id="ce-icon" maxlength="12" value="${esc(c.icon||'#')}"></label><label>Catégorie<select id="ce-category">${categoryOptions(c.category)}</select></label><p class="ce-help">${selected.type==='channels'?'Le changement de nom conserve l’historique.':'Renommer ou retirer ce salon ferme les appels en cours dans ce salon.'} Le déplacement change la navigation pour tout le monde.</p><button class="ce-danger" data-ce-delete ${c.oldName==='général'?'disabled':''}>Retirer ce salon</button>`;
 }
 function paint(){
  if(!root?.isConnected||!draft)return;
  const treeScroll=root.querySelector('.ce-tree')?.scrollTop||0;
  root.innerHTML=`<div class="ce-toolbar"><div><span class="hub-eyebrow">TON SERVEUR</span><h3>Organise tes salons.</h3><p>Glisse, renomme et range. Enregistre quand tout est à sa place.</p></div><button id="ce-reload">Recharger</button></div><div class="ce-create-tools"><button data-ce-create="channels">＋ Salon texte</button><button data-ce-create="voiceChannels">＋ Salon vocal</button><button data-ce-create="category">＋ Catégorie</button></div><div class="ce-workspace"><div class="ce-tree">${draft.categories.map(category=>`<section class="ce-category" data-ce-category="${esc(category)}"><header data-ce-category-header="${esc(category)}" draggable="true"><span class="ce-handle" aria-hidden="true">⠿</span><button class="ce-category-title" data-ce-select-category="${esc(category)}">${esc(category)}</button><small>${[...draft.channels,...draft.voiceChannels].filter(c=>c.category===category).length}</small></header><div class="ce-drop-area" data-ce-drop-category="${esc(category)}">${['channels','voiceChannels'].map(type=>draft[type].filter(c=>c.category===category).map(c=>row(type,c)).join('')).join('')||'<p class="ce-category-empty">Dépose un salon ici.</p>'}</div></section>`).join('')}</div><aside class="ce-details">${fields()}</aside></div><footer class="ce-savebar"><span id="ce-status" role="status">${dirty?'Modifications non enregistrées':'Disposition enregistrée'}</span><div><button id="ce-undo" ${dirty?'':'disabled'}>Annuler les changements</button><button class="primary" id="ce-save" ${!dirty||pending?'disabled':''}>${pending?'Enregistrement…':'Enregistrer'}</button></div></footer>`;
  root.querySelector('.ce-tree').scrollTop=treeScroll;bind();
 }
 async function load(force=false){
  if(dirty&&!force&&!confirm('Recharger et abandonner les modifications non enregistrées ?'))return;
  try{const r=await ack('admin_channel_layout_get',{});if(!root?.isConnected)return;draft=hydrate(r.config);baseline=clone(draft);revision=r.revision;dirty=false;selected=null;paint();}catch(error){if(root)root.textContent=error.message;}
 }
 function selectedChannel(){return selected?.kind==='channel'?draft[selected.type].find(c=>c.uid===selected.uid):null;}
 function move(type,uid,direction){
  const list=draft[type],a=list.findIndex(c=>c.uid===uid);if(a<0)return;
  const peers=list.filter(c=>c.category===list[a].category),index=peers.findIndex(c=>c.uid===uid),target=peers[index+(direction==='up'?-1:1)];if(!target)return;
  const b=list.findIndex(c=>c.uid===target.uid);[list[a],list[b]]=[list[b],list[a]];mark();paint();
 }
 function add(type){
  if(type==='category'){let name='Nouvelle catégorie',n=2;while(draft.categories.includes(name))name='Nouvelle catégorie '+n++;draft.categories.push(name);selected={kind:'category',name};}
  else{let name=type==='channels'?'nouveau-salon':'Nouveau vocal',n=2;while(draft[type].some(c=>c.name===name))name=(type==='channels'?'nouveau-salon-':'Nouveau vocal ')+n++;const c={oldName:null,name,category:selected?.kind==='category'?selected.name:selectedChannel()?.category||draft.categories[0],icon:type==='channels'?'#':'🔊',uid:'r'+(++id)};draft[type].push(c);selected={kind:'channel',type,uid:c.uid};}
  mark();paint();root.querySelector('#ce-name,#ce-category-name')?.focus();
 }
 function updateTreeTitle(c){const node=[...root.querySelectorAll('[data-ce-row]')].find(n=>n.dataset.ceRow===c.uid);if(node)node.querySelector('strong').textContent=c.name;}
 function bind(){
  events?.abort();events=new AbortController();
  root.querySelectorAll('[data-ce-select]').forEach(b=>b.onclick=()=>{selected={kind:'channel',type:b.dataset.ceType,uid:b.dataset.ceSelect};paint();});
  root.querySelectorAll('[data-ce-select-category]').forEach(b=>b.onclick=()=>{selected={kind:'category',name:b.dataset.ceSelectCategory};paint();});
  root.querySelectorAll('[data-ce-move]').forEach(b=>b.onclick=()=>move(b.dataset.ceType,b.dataset.ceUid,b.dataset.ceMove));
  root.querySelectorAll('[data-ce-create]').forEach(b=>b.onclick=()=>add(b.dataset.ceCreate));
  root.querySelector('#ce-name')?.addEventListener('input',e=>{const c=selectedChannel();c.name=e.target.value;updateTreeTitle(c);mark();});
  root.querySelector('#ce-icon')?.addEventListener('input',e=>{selectedChannel().icon=e.target.value;mark();});
  root.querySelector('#ce-category')?.addEventListener('change',e=>{selectedChannel().category=e.target.value;mark();paint();});
  root.querySelector('#ce-category-name')?.addEventListener('change',e=>{
   const name=e.target.value.trim(),old=selected.name;if(!name||draft.categories.includes(name)&&name!==old){e.target.value=old;return status('Ce nom de catégorie est vide ou déjà utilisé.',true);}
   draft.categories[draft.categories.indexOf(old)]=name;for(const c of [...draft.channels,...draft.voiceChannels])if(c.category===old)c.category=name;selected.name=name;mark();paint();
  });
  root.querySelectorAll('[data-ce-category-move]').forEach(b=>b.onclick=()=>{const a=draft.categories.indexOf(selected.name),to=a+(b.dataset.ceCategoryMove==='up'?-1:1);if(to<0||to>=draft.categories.length)return;[draft.categories[a],draft.categories[to]]=[draft.categories[to],draft.categories[a]];mark();paint();});
  root.querySelector('[data-ce-delete-category]')?.addEventListener('click',()=>{if(draft.categories.length===1)return status('Garde au moins une catégorie.',true);const name=selected.name,target=draft.categories.find(c=>c!==name);if(!confirm(`Retirer « ${name} » et déplacer ses salons dans « ${target} » ?`))return;draft.categories=draft.categories.filter(c=>c!==name);for(const c of [...draft.channels,...draft.voiceChannels])if(c.category===name)c.category=target;selected=null;mark();paint();});
  root.querySelector('[data-ce-delete]')?.addEventListener('click',()=>{const c=selectedChannel();if(!c||c.oldName==='général')return;if(!confirm(`Retirer « ${c.name} » ? L’historique texte reste conservé sur le serveur.`))return;if(c.oldName!=null)draft[selected.type==='channels'?'removedText':'removedVoice'].push(c.oldName);draft[selected.type]=draft[selected.type].filter(row=>row.uid!==c.uid);selected=null;mark();paint();});
  root.querySelector('#ce-reload').onclick=()=>load();
  root.querySelector('#ce-undo').onclick=()=>{draft=clone(baseline);dirty=false;selected=null;paint();};
  root.querySelector('#ce-save').onclick=async()=>{
   if(pending)return;pending=true;paint();try{
    const payload={...clone(draft),expectedRevision:revision};for(const type of ['channels','voiceChannels'])payload[type]=payload[type].map(({uid,...c})=>c);
    const r=await ack('admin_channel_layout_save',payload);revision=r.revision;draft=hydrate(r.config);baseline=clone(draft);dirty=false;selected=null;pending=false;paint();toast(r.message);
   }catch(error){pending=false;paint();status(error.message,true);}
  };
  root.querySelectorAll('[draggable]').forEach(node=>node.addEventListener('dragstart',e=>{
   if(node.dataset.ceCategoryHeader){drag={kind:'category',name:node.dataset.ceCategoryHeader};}
   else{drag={kind:'channel',type:node.dataset.ceType,uid:node.dataset.ceRow};}
   e.dataTransfer.setData('text/plain',JSON.stringify(drag));e.dataTransfer.effectAllowed='move';node.classList.add('dragging');
  }));
  root.addEventListener('dragover',e=>{if(drag&&e.target.closest('.ce-category')){e.preventDefault();e.dataTransfer.dropEffect='move';}},{signal:events.signal});
  root.addEventListener('drop',e=>{
   const category=e.target.closest('.ce-category')?.dataset.ceCategory;if(!drag||!category)return;e.preventDefault();
   if(drag.kind==='category'){const a=draft.categories.indexOf(drag.name),b=draft.categories.indexOf(category);if(a<0||b<0||a===b)return;draft.categories.splice(a,1);draft.categories.splice(draft.categories.indexOf(category),0,drag.name);}
   else{const list=draft[drag.type],a=list.findIndex(c=>c.uid===drag.uid);if(a<0)return;const [item]=list.splice(a,1);item.category=category;const target=e.target.closest('[data-ce-row]');let b=target?.dataset.ceType===drag.type?list.findIndex(c=>c.uid===target.dataset.ceRow):-1;if(b<0)b=list.length;list.splice(b,0,item);}
   drag=null;mark();paint();
  },{signal:events.signal});
  root.addEventListener('dragend',()=>{drag=null;root.querySelector('.dragging')?.classList.remove('dragging');},{signal:events.signal});
 }
 window.DocSpaceChannelEditor={isDirty:()=>dirty,mount(element){root=element;const who=state.me?.username;if(owner!==who){owner=who;draft=null;baseline=null;dirty=false;}if(draft&&dirty)paint();else{root.textContent='Chargement des salons…';load(true);}}};
 window.addEventListener('docspace:logged-out',()=>{draft=null;baseline=null;dirty=false;owner='';root=null;});
 socket.on('channel_config_update',()=>{if(dirty&&root?.isConnected)status('La disposition du serveur a changé. Ton brouillon est conservé ; recharge avant d’enregistrer.',true);});
})();
