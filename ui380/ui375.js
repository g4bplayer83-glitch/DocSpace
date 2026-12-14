/* DocSpace 3.7.5 — conversations, contacts, profils et réglages. */
(() => {
 'use strict';const D=window.DocSpace;if(!D)return;
 const {socket,state,esc,icon,avatarHTML,toast}=D,$=id=>document.getElementById(id),key=v=>String(v||'').toLowerCase();
 const statusLabel=s=>({online:'Disponible',idle:'Absent',dnd:'Ne pas déranger',invisible:'Invisible',offline:'Hors ligne'}[s]||'Hors ligne');
 let dmTab='conversations',dmQuery='',pendingUnread=0,boundary=null;
 const strip=value=>window.decodeLegacy?.(value)||String(value||'');
 const person=name=>(state.members||[]).find(u=>key(u.username)===key(name))||{username:name,status:'offline'};
 const friendName=f=>typeof f==='string'?f:f.username;
 const originalNavigate=window.navigate;
 window.navigate=function(view,peer=null,channel=state.channel){
  pendingUnread=view==='dms'&&peer?Number(state.unread[key(peer)]||0):view==='channels'?Number(window.DocSpaceFeatures?.channelUnread?.()[channel]||0):0;boundary=null;
  if(view==='dms'&&peer)dmTab='conversations';
  originalNavigate(view,peer,channel);
 };
 D.navigate=window.navigate;
 function dmNav(){
  if(state.view!=='dms')return;
  const root=$('nav-list'),focus=document.activeElement?.id==='dm-sidebar-search',cursor=focus?document.activeElement.selectionStart:0;
  const rows=[...state.conversations];if(state.peer&&!rows.some(c=>key(c.username)===key(state.peer)))rows.unshift({username:state.peer,lastMessage:'Nouvelle conversation'});
  root.innerHTML=`<div class="ui-dm-tabs"><button data-ui-dm-tab="conversations" class="${dmTab==='conversations'?'active':''}">Conversations</button><button data-ui-dm-tab="friends" class="${dmTab==='friends'?'active':''}">Amis${state.friends.requests?.length?` <b>${state.friends.requests.length}</b>`:''}</button></div><div class="ui-dm-search">${icon('search')}<input id="dm-sidebar-search" type="search" aria-label="Rechercher une conversation" placeholder="Retrouver quelqu’un…" value="${esc(dmQuery)}"></div><button class="nav-item ui-new-dm" data-find-person>${icon('plus')}<span>Nouvelle conversation</span></button><div class="nav-label">${dmTab==='friends'?'Tes amis':'Messages privés'}</div>${(dmTab==='friends'?(state.friends.friends||[]).map(f=>({username:friendName(f),lastMessage:statusLabel(person(friendName(f)).status)})):rows).filter(c=>key(c.username).includes(key(dmQuery))).map(c=>{const p=person(c.username);return `<button class="nav-item ui-dm-nav ${key(state.peer)===key(c.username)?'active':''}" data-peer="${esc(c.username)}">${avatarHTML(c.username,c.avatar||p.avatar)}<span class="dm-copy"><strong>${esc(c.username)}</strong><small>${esc(strip(c.lastMessage||'Dire bonjour'))}</small></span>${state.unread[key(c.username)]?`<span class="unread">${state.unread[key(c.username)]}</span>`:`<span class="online-dot ${esc(p.status)}"></span>`}</button>`;}).join('')||'<p class="section-note">Aucun contact pour cette recherche.</p>'}`;
  if(focus){$('dm-sidebar-search').focus();$('dm-sidebar-search').setSelectionRange(cursor,cursor);}
 }
 const originalNav=window.renderNavigation;window.renderNavigation=function(){
  originalNav();dmNav();
  if(state.view!=='dms'){
   const groups=new Map();for(const c of state.voiceChannels){const category=c.category||'Salons vocaux';if(!groups.has(category))groups.set(category,[]);groups.get(category).push(c);}
   $('voice-list').innerHTML=[...groups].sort((a,b)=>(state.categories||[]).indexOf(a[0])-(state.categories||[]).indexOf(b[0])).map(([category,rows])=>`<div class="nav-label">${esc(category)}</div>${rows.map(c=>`<button class="nav-item" data-voice-room="${esc(c.name)}">${icon('volume')}<span>${esc(c.label||c.name)}</span><small data-voice-count="${esc(c.name)}"></small></button>`).join('')}`).join('');
  }
 };
 window.renderDMHome=function(){
  const friends=state.friends.friends||[],requests=state.friends.requests||[];
  if(dmTab==='friends'){
   $('page').innerHTML=`<div class="ui-social-shell"><header class="ui-social-heading"><span class="hub-eyebrow">LES GENS DE TON ESPACE</span><h2>On se retrouve ?</h2><p>Un message, une invitation et la conversation continue.</p><button class="primary" data-find-person>Ajouter un contact</button></header>${requests.length?`<section class="ui-social-section"><h3>Demandes reçues <span class="pill">${requests.length}</span></h3>${requests.map(f=>`<article class="ui-friend">${avatarHTML(friendName(f),person(friendName(f)).avatar)}<span><strong>${esc(friendName(f))}</strong><small>Souhaite t’ajouter à ses amis</small></span><div><button class="primary" data-accept-friend="${esc(friendName(f))}">Accepter</button><button data-reject-friend="${esc(friendName(f))}">Refuser</button></div></article>`).join('')}</section>`:''}<section class="ui-social-section"><h3>Mes amis <span class="pill">${friends.length}</span></h3>${friends.map(f=>{const name=friendName(f),p=person(name);return `<article class="ui-friend">${avatarHTML(name,p.avatar)}<span><strong>${esc(name)}</strong><small><i class="online-dot ${esc(p.status)}"></i>${statusLabel(p.status)}</small></span><div><button data-peer="${esc(name)}">Message</button><button data-game-invite-to="${esc(name)}" ${p.status==='offline'?'disabled':''}>Inviter à jouer</button><button data-profile="${esc(name)}" aria-label="Profil de ${esc(name)}">•••</button></div></article>`;}).join('')||'<div class="ui-social-empty"><span>◌</span><h3>Tout commence par un bonjour.</h3><p>Retrouve un membre pour lui écrire ou l’ajouter à tes amis.</p><button data-find-person>Retrouver quelqu’un</button></div>'}</section></div>`;
  }else{
   $('page').innerHTML=`<div class="ui-social-shell"><header class="ui-social-heading"><span class="hub-eyebrow">JUSTE ENTRE VOUS</span><h2>Les bonnes conversations.</h2><p>Retrouve tes proches, tes projets et les derniers messages.</p><button class="primary" data-find-person>Nouvelle conversation</button></header>${requests.length?`<button class="ui-friend-request-note" data-ui-dm-tab="friends">${icon('users')} ${requests.length} demande(s) d’amitié à consulter →</button>`:''}<div class="ui-conversation-list">${state.conversations.map(c=>`<button class="ui-conversation" data-peer="${esc(c.username)}">${avatarHTML(c.username,c.avatar||person(c.username).avatar)}<span><strong>${esc(c.username)}</strong><small>${esc(strip(c.lastMessage||'Reprendre la conversation'))}</small></span>${state.unread[key(c.username)]?`<b>${state.unread[key(c.username)]}</b>`:'<i>↗</i>'}</button>`).join('')||'<div class="ui-social-empty"><span>✦</span><h3>Un espace pour vos échanges.</h3><p>Commence une conversation avec un membre du serveur.</p><button data-find-person>Choisir un contact</button></div>'}</div></div>`;
  }
 };
 function profileHTML(p,aside=false){
  const banner=/^\/uploads\/[A-Za-z0-9_.-]+$/.test(String(p.banner||''))?p.banner:'',color=/^#[a-f0-9]{6}$/i.test(p.profileColor||'')?p.profileColor:'var(--button)';
  const own=key(p.username)===key(state.me?.username),badges=(p.badges||[]).slice(0,6);
  return `<div class="ui-profile ${aside?'ui-profile-aside':''}"><div class="ui-profile-banner" style="${banner?`background-image:url('${esc(banner)}')`:`--profile-color:${color}`}"><span>✦</span></div><div class="ui-profile-main">${avatarHTML(p.username,p.avatar)}<h2>${esc(p.username)}</h2><p class="ui-profile-status"><i class="online-dot ${esc(p.status||'offline')}"></i>${statusLabel(p.status)}${p.customStatus?' · '+esc(p.customStatus):''}</p><div class="ui-profile-badges"><span>Niveau ${p.level||0}</span>${badges.map(b=>`<span>${esc(b)}</span>`).join('')}</div><div class="ui-profile-about"><small>QUELQUES MOTS</small><p>${esc(p.bio||'Ce profil attend encore quelques mots.')}</p></div>${p.activity?`<div class="ui-profile-activity">${icon('game')} ${esc(p.activity)}</div>`:''}<div class="ui-profile-actions">${own?'<button class="primary" data-feature="settings">Modifier mon profil</button>':`${friendActionHTML(p.username)}<button class="primary" data-profile-dm="${esc(p.username)}">${icon('chat')} Message</button><button data-game-invite-to="${esc(p.username)}" ${p.status==='offline'?'disabled':''}>${icon('game')} Inviter à jouer</button>`}</div><details class="ui-profile-details"><summary>Plus sur ce membre</summary><p>Membre depuis ${p.joinDate?new Date(p.joinDate).toLocaleDateString('fr-FR'):'les débuts du serveur'}.</p>${p.arcade?`<p>Arcade · Niveau ${p.arcade.level||1}<br>${p.arcade.totals?.played||0} parties · ${p.arcade.totals?.wins||0} victoires</p>`:''}</details></div></div>`;
 }
 function profile(p){window.DocSpaceFeatures.showDialog(p.username,profileHTML(p),'profile');$('feature-dialog').classList.add('ui-profile-dialog');}
 function profileAside(p){$('members').innerHTML=profileHTML(p,true);}
 const previewCache=new Map(),previewPending=new Map();
 const previewObserver='IntersectionObserver' in window?new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){previewObserver.unobserve(e.target);loadPreview(e.target);}}):null;
 function validLink(value){try{const u=new URL(value);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password?u:null;}catch{return null;}}
 async function loadPreview(card){
  const url=card.dataset.linkPreview,owner=state.me?.username;
  if(!url||!state.token)return;
  try{
   if(!previewCache.has(url)){
    if(!previewPending.has(url))previewPending.set(url,fetch('/api/link-preview?url='+encodeURIComponent(url),{headers:{Authorization:'Bearer '+state.token}}).then(r=>r.ok?r.json():null).finally(()=>previewPending.delete(url)));
    previewCache.set(url,await previewPending.get(url));
   }
   if(owner!==state.me?.username||!card.isConnected)return;const p=previewCache.get(url);
   if(p?.available){card.querySelector('strong').textContent=p.title;card.querySelector('p').textContent=p.description||'Ouvrir cette page';card.querySelector('small').textContent=p.site;}
   else card.querySelector('p').textContent='Ouvrir ce site';
  }catch{if(card.isConnected)card.querySelector('p').textContent='Ouvrir ce site';}
 }
 function links(row){
  const content=row.querySelector('.message-content');if(!content)return;
  const found=[],walker=document.createTreeWalker(content,NodeFilter.SHOW_TEXT),nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
  for(const node of nodes){if(node.parentElement.closest('a,button'))continue;const text=node.textContent;const matches=[...text.matchAll(/(?:https?:\/\/|www\.)[^\s<>"']+/gi)];if(!matches.length)continue;
   const fragment=document.createDocumentFragment();let from=0;
   for(const match of matches){let label=match[0].replace(/[.,!?;:]+$/,'');while(label.endsWith(')')&&(label.match(/\)/g)||[]).length>(label.match(/\(/g)||[]).length)label=label.slice(0,-1);const u=validLink(label.startsWith('www.')?'https://'+label:label);if(!u)continue;
    fragment.append(document.createTextNode(text.slice(from,match.index)));const a=document.createElement('a');a.className='message-link';a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';a.textContent=label;fragment.append(a);from=match.index+label.length;if(!found.some(v=>v.href===u.href))found.push(u);
   }
   fragment.append(document.createTextNode(text.slice(from)));node.replaceWith(fragment);
  }
  for(const u of found.slice(0,2)){const card=document.createElement('a');card.className='link-preview';card.href=u.href;card.target='_blank';card.rel='noopener noreferrer';card.dataset.linkPreview=u.href;card.innerHTML=`<span class="link-preview-mark">${esc(u.hostname.slice(0,1).toUpperCase())}</span><span class="link-preview-copy"><small>${esc(u.hostname)}</small><strong>${esc(u.hostname)}</strong><p>Chargement de l’aperçu…</p></span>`;row.querySelector('.message-body').append(card);if(previewObserver)previewObserver.observe(card);else loadPreview(card);}
 }
 function decorateMessage(row,m){
  links(row);
  if(row.classList.contains('grouped')){const time=document.createElement('time');time.className='ui-grouped-time';time.textContent=new Date(m.timestamp).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});row.prepend(time);}
  const quote=row.querySelector('.reply-quote');if(quote&&m.replyTo?.id){quote.dataset.uiJump=String(m.replyTo.id);quote.tabIndex=0;quote.setAttribute('role','button');quote.setAttribute('aria-label','Voir le message auquel cette réponse fait référence');}
 }
 const originalMessage=window.renderMessage;window.renderMessage=function(m,previous){const row=originalMessage(m,previous);if(m.type!=='system')decorateMessage(row,m);return row;};
 const originalMessages=window.renderMessages;window.renderMessages=function(){
  previewObserver?.disconnect();originalMessages();
  const messages=state.messages.filter(m=>key(m.from||m.username)!==key(state.me?.username)&&m.type!=='system');
  if(!boundary&&pendingUnread)boundary=messages.slice(-pendingUnread)[0]?.id;
  if(boundary){const row=[...$('message-list').querySelectorAll('.message[data-id]')].find(r=>r.dataset.id===String(boundary));if(row&&!$('ui-unread-divider')){const divider=document.createElement('div');divider.id='ui-unread-divider';divider.className='ui-unread-divider';divider.textContent='Nouveaux messages';row.before(divider);}}
 };
 function settings(){
  const tabs=$('settings-tabs');if(!tabs||tabs.dataset.uiReady)return;
  tabs.dataset.uiReady='1';const order=[['profile','Mon profil','users'],['account','Compte','settings'],['appearance','Apparence','smile'],['notifications','Notifications','bell'],['voice','Vocal & audio','volume'],['plus','DocSpace Plus','plus']];
  for(const [id,title,symbol] of order){const b=tabs.querySelector(`[data-tab="${id}"]`);if(b){b.innerHTML=icon(symbol)+`<span>${title}</span>`;tabs.append(b);}}
  const header=$('settings-dialog').querySelector('header h2');header.innerHTML='<small>PERSONNALISE TON ESPACE</small>Paramètres';
 }
 const originalSettings=window.renderSettings;window.renderSettings=function(tab){originalSettings(tab);settings();const content=$('settings-content');if(content&&!$('ui-settings-state'))content.insertAdjacentHTML('afterbegin',`<p id="ui-settings-state" class="ui-settings-state" role="status">${['appearance','notifications','voice'].includes(tab)?'Tes préférences sont enregistrées automatiquement.':'Valide tes changements avec le bouton Enregistrer.'}</p>`);};
 function saved(text='Enregistré'){const el=$('ui-settings-state');if(el){el.textContent='✓ '+text;el.classList.remove('error');}}
 socket.on('bio_updated',()=>saved('Description enregistrée'));socket.on('profile_details_updated',()=>saved('Profil enregistré'));socket.on('account_settings_saved',()=>saved('Mot de passe modifié'));
 for(const event of ['account_error','account_settings_error','profile_error'])socket.on(event,d=>{if($('settings-dialog')?.open&&$('ui-settings-state')){$('ui-settings-state').textContent=d.message;$('ui-settings-state').classList.add('error');}});
 document.addEventListener('change',e=>{if(e.target.matches('[data-pref],[data-theme-choice],#v37-scale,#v37-sidebar-order'))saved('Préférences enregistrées');});
 document.addEventListener('click',e=>{
  const tab=e.target.closest('[data-ui-dm-tab]');if(tab){dmTab=tab.dataset.uiDmTab;D.navigate('dms');}
  const quote=e.target.closest('[data-ui-jump]');if(quote)jump(quote.dataset.uiJump);
  if(e.target.closest('[data-cc-delete-account]'))deleteAccount(e.target.closest('[data-cc-delete-account]').dataset.ccDeleteAccount);
 });
 function jump(id){const row=[...document.querySelectorAll('.message[data-id]')].find(r=>r.dataset.id===id);if(row){row.scrollIntoView({block:'center',behavior:'smooth'});row.classList.add('jump-highlight');setTimeout(()=>row.classList.remove('jump-highlight'),2200);}else toast('Ce message ne se trouve plus dans l’historique chargé.');}
 document.addEventListener('keydown',e=>{if(e.target.dataset.uiJump&&['Enter',' '].includes(e.key)){e.preventDefault();jump(e.target.dataset.uiJump);}});
 document.addEventListener('input',e=>{if(e.target.id==='dm-sidebar-search'){dmQuery=e.target.value;dmNav();}});
 function deleteAccount(username){
  let dialog=$('ui-delete-account');if(!dialog){dialog=document.createElement('dialog');dialog.id='ui-delete-account';dialog.innerHTML='<header><h2>Supprimer ce compte</h2><button data-ui-close-delete aria-label="Fermer">×</button></header><p id="ui-delete-description"></p><label>Pseudo à recopier<input id="ui-delete-confirm" autocomplete="off"></label><p id="ui-delete-error" role="alert"></p><footer><button data-ui-close-delete>Annuler</button><button class="danger" id="ui-delete-submit" disabled>Supprimer le compte</button></footer>';document.body.append(dialog);dialog.querySelectorAll('[data-ui-close-delete]').forEach(b=>b.onclick=()=>dialog.close());}
  $('ui-delete-description').textContent=`Le compte ${username} sera supprimé et toutes ses sessions seront fermées. Ses anciens messages restent visibles. Son pseudo restera réservé pour protéger ses anciennes conversations privées.`;
  $('ui-delete-confirm').value='';$('ui-delete-error').textContent='';$('ui-delete-submit').disabled=true;
  $('ui-delete-confirm').oninput=()=>{$('ui-delete-submit').disabled=$('ui-delete-confirm').value!==username;};
  $('ui-delete-submit').onclick=()=>{const b=$('ui-delete-submit');b.disabled=true;socket.timeout(10000).emit('admin_delete_account',{username,confirmUsername:$('ui-delete-confirm').value},(error,r)=>{if(error||!r?.success){$('ui-delete-error').textContent=r?.message||'La suppression n’a pas été confirmée.';b.disabled=false;return;}dialog.close();toast(r.message);window.DocSpaceControlCenter?.refresh({silent:true});});};
  dialog.showModal();$('ui-delete-confirm').focus();
 }
 socket.on('channel_layout_applied',d=>{
  const map=new Map((d.renames||[]).map(r=>[r.oldName,r.newName]));
  if(map.has(state.channel))state.channel=map.get(state.channel);if((d.removed||[]).includes(state.channel))state.channel='général';
  const storageKey=`docspace.hub.favorites.${key(state.me?.username)}`;
  try{const favorites=JSON.parse(localStorage.getItem(storageKey)||'[]');localStorage.setItem(storageKey,JSON.stringify(favorites.filter(n=>!(d.removed||[]).includes(n)).map(n=>map.get(n)||n)));}catch{}
  if(state.view==='channels')D.navigate('channels',null,state.channel);
 });
 window.addEventListener('docspace:navigate',()=>{$('feature-dialog')?.classList.remove('ui-profile-dialog');});
 $('feature-dialog')?.addEventListener('close',()=>{$('feature-dialog').classList.remove('ui-profile-dialog');});
 window.addEventListener('docspace:logged-out',()=>{dmTab='conversations';dmQuery='';pendingUnread=0;boundary=null;previewCache.clear();previewPending.clear();previewObserver?.disconnect();$('ui-delete-account')?.close();});
 window.DocSpaceUI={profile,profileAside};
})();
