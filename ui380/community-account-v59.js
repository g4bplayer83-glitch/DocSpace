/* Multi-account session chooser. Passwords are never retained. */
(()=>{'use strict';const D=window.DocSpace;if(!D)return;const {state,socket,esc}=D,$=id=>document.getElementById(id),key='docspace.accounts.v59';let preserving=false,active='',profileData={},pending=false;
const read=storage=>{try{const rows=JSON.parse(storage.getItem(key)||'[]');return Array.isArray(rows)?rows.filter(r=>r&&typeof r.username==='string'&&typeof r.token==='string'&&r.token):[];}catch{return [];}};
const write=(storage,rows)=>{try{storage.setItem(key,JSON.stringify(rows));return true;}catch{return false;}};
const name=s=>String(s||'').toLowerCase();
function records(){const map=new Map();for(const [storage,persistent] of [[localStorage,true],[sessionStorage,false]])for(const r of read(storage))map.set(name(r.username),{...r,persistent});return [...map.values()];}
active=records().find(r=>r.token===state.token)?.username||'';
function forget(username){for(const storage of [localStorage,sessionStorage])write(storage,read(storage).filter(r=>name(r.username)!==name(username)));}
function capture(){if(!state.me?.username||!state.token)return;const username=state.me.username,persistent=localStorage.getItem('docspace.token')===state.token;const row={username,token:state.token,avatar:currentProfile().avatar||'',savedAt:Date.now()};forget(username);if(!write(persistent?localStorage:sessionStorage,[...read(persistent?localStorage:sessionStorage),row]))D.toast('Cette connexion ne peut pas être mémorisée sur cet appareil.');active=username;}
const originalSave=window.DocSpaceSession.save,originalClear=window.DocSpaceSession.clear;
window.DocSpaceSession.save=function(value){originalSave(value);capture();};
window.DocSpaceSession.clear=function(){if(!preserving&&active)forget(active);originalClear();};
function currentProfile(){const member=(state.members||[]).find(u=>name(u.username)===name(state.me?.username));return {...state.me,...member,...profileData};}
function choose(username){const target=records().find(r=>name(r.username)===name(username));if(!target||pending)return;if(name(username)===name(state.me?.username))return;capture();pending=true;preserving=true;try{window.showAuth();socket.disconnect();state.token=target.token;const remember=$('remember-login');if(remember)remember.checked=target.persistent;originalSave(target.token);active=target.username;profileData={};socket.connect();}finally{preserving=false;pending=false;}}
function add(){
 if(pending||$('v59-add-dialog'))return;
 capture();
 close();
 const formDialog=document.createElement('dialog');
 formDialog.id='v59-add-dialog';
 formDialog.className='ds-add-account';
 formDialog.setAttribute('aria-labelledby','ds-add-account-title');
 formDialog.innerHTML='<form><h2 id="ds-add-account-title">Ajouter un compte</h2><label>Pseudo<input name="username" autocomplete="username" required maxlength="80"></label><label>Mot de passe<input name="password" type="password" autocomplete="current-password" required></label><label><input name="remember" type="checkbox"> Mémoriser sur cet appareil</label><p role="status"></p><footer><button type="button">Annuler</button><button type="submit" class="primary">Ajouter</button></footer></form>';
 const form=formDialog.querySelector('form'),status=form.querySelector('[role="status"]'),submit=form.querySelector('[type="submit"]');
 let signIn,timer;
 function reset(){clearTimeout(timer);signIn?.disconnect();signIn=null;submit.disabled=false;}
 form.querySelector('[type="button"]').onclick=()=>formDialog.close();
 formDialog.addEventListener('close',()=>{reset();form.remove();formDialog.remove();if(state.me&&$('settings-content')?.querySelector('.v59-account-list'))window.renderSettings('accounts');},{once:true});
 form.addEventListener('submit',event=>{
  event.preventDefault();if(signIn)return;
  const username=form.elements.username.value.trim(), password=form.elements.password.value;
  if(name(username)===name(state.me?.username)){status.textContent='Ce compte est déjà connecté.';return;}
  if(typeof window.io!=='function'){status.textContent='Connexion indisponible.';return;}
  submit.disabled=true;status.textContent='Vérification…';
  const owner=state.me?.username;
  const connection=window.io({forceNew:true,autoConnect:false,reconnection:false,timeout:8000});
  signIn=connection;
  function failed(message){reset();status.textContent=message;}
  connection.once('connect',()=>{connection.emit('login_account',{username,password});form.elements.password.value='';});
  connection.once('connect_error',()=>failed('Impossible de joindre DocSpace. Réessaie.'));
  connection.once('account_error',data=>failed(data?.message||'Connexion refusée.'));
  connection.once('account_logged_in',data=>{
   let store;
   if(owner!==state.me?.username||!data?.token||!data.username){failed('Le compte actif a changé.');return;}
   store=form.elements.remember.checked?localStorage:sessionStorage;
   const rows=read(store).filter(row=>name(row.username)!==name(data.username));
   if(!write(store,[...rows,{username:data.username,avatar:data.avatar||'',token:data.token,savedAt:Date.now()}])){failed('Impossible de mémoriser ce compte.');return;}
   const other=store===localStorage?sessionStorage:localStorage;
   write(other,read(other).filter(row=>name(row.username)!==name(data.username)));
   formDialog.close();
   D.toast('Compte ajouté. Tu peux le sélectionner dans ton profil.');
  });
  timer=setTimeout(()=>failed('Le serveur met trop de temps à répondre.'),12000);
  connection.connect();
 });
 document.body.append(formDialog);formDialog.showModal();
}

function listHTML(){return `<h3>Tes comptes DocSpace</h3><p>Retrouve les comptes connectés sur cet appareil. Aucun mot de passe n’est conservé.</p><div class="v59-account-list">${records().map(r=>`<div class="v59-account-row">${D.avatarHTML(r.username,r.avatar)}<div><strong>${esc(r.username)}</strong><small>${name(r.username)===name(state.me?.username)?'Compte actuel':r.persistent?'Connexion mémorisée':'Cet onglet uniquement'}</small></div><button type="button" data-v59-switch="${esc(r.username)}" ${name(r.username)===name(state.me?.username)?'disabled':''}>${name(r.username)===name(state.me?.username)?'✓':'Utiliser'}</button><button type="button" data-v59-forget="${esc(r.username)}" ${name(r.username)===name(state.me?.username)?'disabled':''} aria-label="Oublier ${esc(r.username)} sur cet appareil">×</button></div>`).join('')||'<p>Aucun autre compte enregistré.</p>'}</div><button type="button" class="primary" data-v59-add>Ajouter un compte</button><p class="section-note">Ajouter un compte conserve ta session actuelle. Changer de compte quitte le vocal actuel. Une session expirée demandera une nouvelle connexion.</p>`;}
const tabs=$('settings-tabs'),tab=document.createElement('button');tab.type='button';tab.dataset.tab='accounts';tab.textContent='Comptes connectés';tabs.append(tab);
const search=document.createElement('input');search.type='search';search.className='v59-settings-search';search.placeholder='Rechercher un réglage';search.setAttribute('aria-label','Rechercher une catégorie de paramètres');tabs.prepend(search);search.addEventListener('input',()=>{for(const b of tabs.querySelectorAll('[data-tab]'))b.hidden=!b.textContent.toLocaleLowerCase('fr').includes(search.value.toLocaleLowerCase('fr'));});
const oldSettings=window.DocSpaceFeatures.settings;window.DocSpaceFeatures.settings=function(tab,panel){if(tab==='accounts'){panel.innerHTML=listHTML();return true;}return oldSettings.apply(this,arguments);};
const oldRender=window.renderSettings;window.renderSettings=function(tab){if(!state.me&&tab!=='accounts')return;oldRender(tab);$('settings-dialog').dataset.category=tab;if(tab==='profile')decorateProfile();};
// V37 adds the existing profile fields asynchronously. Keep its single save form.
new MutationObserver(()=>{if($('profile-custom-status')&&$('v59-details-form'))$('v59-details-form').remove();}).observe($('settings-content'),{childList:true,subtree:true});
function decorateProfile(){const form=$('profile-form');if(!form)return;const p=currentProfile();const preview=document.createElement('div');preview.id='v59-profile-preview';preview.innerHTML=card(p);form.before(preview);const extra=document.createElement('form');extra.id='v59-details-form';extra.innerHTML=`<h3>Personnaliser mon profil</h3><label>Statut personnalisé<input name="customStatus" maxlength="50" placeholder="Qu’est-ce que tu fais ?" value="${esc(p.customStatus||'')}"></label><label>Activité<input name="activity" maxlength="80" value="${esc(p.activity||'')}" placeholder="Travaille sur un projet…"></label><label>Bannière<input name="bannerFile" type="file" accept="image/png,image/jpeg,image/webp,image/gif"></label><label><input name="removeBanner" type="checkbox"> Retirer ma bannière</label><button class="primary">Enregistrer la personnalisation</button><p class="section-note">Image PNG, JPG, WebP ou GIF · 10 Mo maximum.</p>`;form.after(extra);}
const statuses={online:'En ligne',idle:'Absent',dnd:'Ne pas déranger',invisible:'Invisible'};
function card(p){const banner=/^\/uploads\/[A-Za-z0-9_.-]+$/.test(p.banner||'')?p.banner:'';return `<div class="v59-profile-banner" ${banner?`style="background-image:url('${esc(banner)}')"`:''}></div><div class="v59-profile-info">${D.avatarHTML(p.username||'',p.avatar)}<strong>${esc(p.username||'')}</strong><span><i class="online-dot ${esc(['online','idle','dnd','invisible'].includes(p.status)?p.status:'online')}"></i>${esc(statuses[p.status]||'En ligne')}</span>${p.customStatus?`<p>${esc(p.customStatus)}</p>`:''}${p.bio?`<p class="v59-bio">${esc(p.bio)}</p>`:''}${p.badges?.length?`<div class="v59-badges">${p.badges.map(b=>`<span>${esc(typeof b==='string'?b:b.name||'Badge')}</span>`).join('')}</div>`:''}</div>`;}
const self=document.querySelector('.self-card'),dock=document.querySelector('.v58-account-dock');const popup=document.createElement('section');popup.id='v59-profile-menu';popup.hidden=true;popup.className='v58-dock-popup v59-profile-menu';popup.setAttribute('role','dialog');popup.setAttribute('aria-label','Mon profil');document.body.append(popup);
function close(){popup.hidden=true;self.setAttribute('aria-expanded','false');}
function position(){const r=dock.getBoundingClientRect();popup.style.left=Math.max(8,Math.min(r.left,innerWidth-332))+'px';popup.style.bottom=Math.max(8,innerHeight-r.top+8)+'px';popup.style.maxHeight=Math.max(130,r.top-16)+'px';}
function show(){if(!state.me)return;const p=currentProfile();document.querySelectorAll('.v58-dock-popup').forEach(n=>n.hidden=true);popup.innerHTML=`<div id="v59-menu-card">${card(p)}</div><div class="v59-profile-options"><button data-v59-settings="profile">✎ Modifier mon profil</button><details><summary><i class="online-dot ${esc(p.status||'online')}"></i>${esc(statuses[p.status]||'En ligne')}</summary><div class="v59-status-list">${Object.entries(statuses).map(([value,label])=>`<button data-v59-status="${value}"><i class="online-dot ${value}"></i>${label}</button>`).join('')}</div></details><button data-v59-status-editor>Définir un statut personnalisé</button><details><summary>Changer de compte</summary><div>${records().map(r=>`<button data-v59-switch="${esc(r.username)}">${esc(r.username)} ${name(r.username)===name(state.me.username)?'✓':''}</button>`).join('')}<button data-v59-add>＋ Ajouter un compte</button><button data-v59-settings="accounts">Gérer les comptes</button></div></details><button data-v59-settings="voice">Voix et périphériques</button><button data-v59-settings="account">Paramètres du compte</button></div>`;popup.hidden=false;position();self.setAttribute('aria-expanded','true');popup.querySelector('button')?.focus();socket.emit('get_user_profile',{username:state.me.username});}
self.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();popup.hidden?show():close();},true);
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-v59-add'))add();if(b.dataset.v59Switch)choose(b.dataset.v59Switch);if(b.dataset.v59Forget){forget(b.dataset.v59Forget);window.renderSettings('accounts');}if(b.dataset.v59Settings){close();window.showSettings(b.dataset.v59Settings);}if(b.dataset.v59Status){socket.emit('update_status',{status:b.dataset.v59Status});close();}if(b.hasAttribute('data-v59-status-editor')){close();window.showSettings('profile');($('profile-custom-status')||$('v59-details-form')?.elements.customStatus)?.focus();}},true);
document.addEventListener('submit',async e=>{if(e.target.id!=='v59-details-form')return;e.preventDefault();const form=e.target,button=form.querySelector('button'),owner=state.me?.username;button.disabled=true;try{const data={customStatus:form.elements.customStatus.value.trim(),activity:form.elements.activity.value.trim()};const file=form.elements.bannerFile.files[0];if(file){if(!/^image\/(png|jpeg|webp|gif)$/.test(file.type)||file.size>10*1048576)throw Error('Choisis une image PNG, JPG, WebP ou GIF de moins de 10 Mo.');const uploaded=await window.upload(file);data.banner=uploaded.path;}else if(form.elements.removeBanner.checked)data.banner='';if(state.me?.username!==owner)throw Error('Le compte a changé. Rouvre ton profil.');socket.emit('update_profile_details',data);socket.emit('update_status',{status:currentProfile().status||'online',customText:data.customStatus});}catch(err){D.toast(err.message);}finally{button.disabled=false;}},true);
socket.on('profile_details_updated',data=>{profileData={...profileData,...data};if($('v59-menu-card'))$('v59-menu-card').innerHTML=card(currentProfile());if($('v59-profile-preview'))$('v59-profile-preview').innerHTML=card(currentProfile());D.toast('Personnalisation du profil enregistrée.');});
socket.on('profile_error',data=>D.toast(data.message||'Modification du profil refusée.'));
socket.on('user_profile',data=>{if(name(data.username)!==name(state.me?.username))return;profileData={...profileData,...data};if($('v59-menu-card'))$('v59-menu-card').innerHTML=card(currentProfile());if($('v59-profile-preview'))$('v59-profile-preview').innerHTML=card(currentProfile());const form=$('v59-details-form');if(form&&!form.contains(document.activeElement)){form.elements.customStatus.value=data.customStatus||'';form.elements.activity.value=data.activity||'';}});
socket.on('user_status_changed',data=>{if(name(data.username)!==name(state.me?.username))return;profileData={...profileData,status:data.status,customStatus:data.customText??profileData.customStatus};$('self-status').textContent=statuses[data.status]||'En ligne';});
document.addEventListener('pointerdown',e=>{if(!popup.hidden&&!popup.contains(e.target)&&!self.contains(e.target))close();});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!popup.hidden){close();self.focus();}});window.addEventListener('resize',position);
const authButton=document.createElement('button');authButton.type='button';authButton.className='v59-auth-accounts';authButton.textContent='Mes comptes enregistrés';authButton.onclick=()=>window.showSettings('accounts');$('auth').append(authButton);
window.addEventListener('docspace:connected',()=>{capture();profileData={};authButton.hidden=!records().length;});window.addEventListener('docspace:logged-out',()=>{close();profileData={};authButton.hidden=!records().length;});
window.DocSpaceAccounts={openProfile:()=>popup.hidden?show():close(),list:()=>records().map(({token,...r})=>r),choose,add,forget};if(state.ready)capture();authButton.hidden=!records().length;
})();
