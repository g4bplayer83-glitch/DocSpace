/* DocSpace 3.7.0 — Drive, profils, Arcade favoris et personnalisation */
(() => {
  'use strict';
  const D = window.DocSpace;
  if (!D) return;
  const { socket, state, toast, esc, preferences } = D;
  const $ = id => document.getElementById(id);
  const safe = p => /^\/uploads\/[A-Za-z0-9_.-]+$/.test(String(p||'')) ? String(p) : '';
  const bytes = value => { let n=Number(value)||0,i=0,u=['o','Ko','Mo','Go']; while(n>=1024&&i<u.length-1){n/=1024;i++;} return `${n.toFixed(i?1:0)} ${u[i]}`; };
  const ack = (event,payload={}) => new Promise(resolve => socket.timeout(8000).emit(event,payload,(err,r)=>resolve(err?{success:false,message:'Le serveur ne répond pas.'}:r)));
  let drive={folders:[],items:[],recentShared:[]}, driveFolder='', driveQuery='', driveFavOnly=false, lastProfile=null;

  function applyPersonalization(){
    const scale=Math.max(.82,Math.min(1.18,Number(preferences.interfaceScale)||1));
    document.documentElement.style.setProperty('--ds-ui-scale',String(scale));
    document.body.dataset.chatBackground=preferences.chatBackground||'none';
    document.body.dataset.sidebarDensity=preferences.sidebarDensity||'normal';
    const nav=document.getElementById('nav-list'), voice=document.getElementById('voice-list'), host=nav?.parentElement;
    if(host&&nav&&voice){ if((preferences.sidebarOrder||'channels-first')==='voice-first'){ host.insertBefore(voice,nav); } else { host.insertBefore(nav,voice); } }
  }
  applyPersonalization();

  const originalRenderSettings = window.renderSettings;
  if (typeof originalRenderSettings === 'function') {
    window.renderSettings = function(tab){
      originalRenderSettings(tab);
      const panel=$('settings-content'); if(!panel)return;
      if(tab==='profile'){
        const form=$('profile-form'); if(form&&!$('profile-custom-status')){
          const button=form.querySelector('button.primary');
          button?.insertAdjacentHTML('beforebegin',`<label>Statut personnalisé<input id="profile-custom-status" maxlength="80" placeholder="Ex. Je bosse sur DocSpace"></label><label>Activité actuelle<input id="profile-activity" maxlength="80" placeholder="Ex. Tetris Clash · Ranked"></label><label>Bannière de profil<input id="profile-banner" type="file" accept="image/png,image/jpeg,image/webp,image/gif"></label>`);
          if(lastProfile)fillProfileExtras(lastProfile);
        }
      }
      if(tab==='appearance'&&!$('v37-personalization')){
        panel.insertAdjacentHTML('beforeend',`<section id="v37-personalization" class="v37-settings-block"><h4>Interface DocSpace 3.7</h4><label>Taille de l’interface<input id="v37-scale" type="range" min="82" max="118" value="${Math.round((Number(preferences.interfaceScale)||1)*100)}"><small id="v37-scale-value">${Math.round((Number(preferences.interfaceScale)||1)*100)}%</small></label><label>Fond des conversations<select id="v37-chat-bg"><option value="none">Aucun</option><option value="dots">Points discrets</option><option value="grid">Grille douce</option><option value="glow">Halo léger</option></select></label><label>Densité de la barre latérale<select id="v37-sidebar-density"><option value="normal">Normale</option><option value="compact">Compacte</option><option value="comfortable">Aérée</option></select></label><label>Ordre de la barre latérale<select id="v37-sidebar-order"><option value="channels-first">Salons puis vocal</option><option value="voice-first">Vocal puis salons</option></select></label></section>`);
        $('v37-chat-bg').value=preferences.chatBackground||'none'; $('v37-sidebar-density').value=preferences.sidebarDensity||'normal'; $('v37-sidebar-order').value=preferences.sidebarOrder||'channels-first';
      }
    };
  }
  function savePrefs(){localStorage.setItem('docspace.preferences',JSON.stringify(preferences));applyPersonalization();}
  document.addEventListener('input',e=>{
    if(e.target.id==='v37-scale'){preferences.interfaceScale=Number(e.target.value)/100;$('v37-scale-value').textContent=`${e.target.value}%`;savePrefs();}
  });
  document.addEventListener('change',e=>{
    if(e.target.id==='v37-chat-bg'){preferences.chatBackground=e.target.value;savePrefs();}
    if(e.target.id==='v37-sidebar-density'){preferences.sidebarDensity=e.target.value;savePrefs();}
    if(e.target.id==='v37-sidebar-order'){preferences.sidebarOrder=e.target.value;savePrefs();}
  });

  function fillProfileExtras(p){lastProfile=p;if($('profile-custom-status'))$('profile-custom-status').value=p.customStatus||'';if($('profile-activity'))$('profile-activity').value=p.activity||'';}
  socket.on('user_profile',fillProfileExtras);
  async function uploadBanner(file){
    const body=new FormData();body.append('avatar',file);const r=await fetch('/upload-avatar',{method:'POST',headers:{Authorization:`Bearer ${state.token}`},body});const j=await r.json();if(!r.ok)throw Error(j.error||'Upload impossible');return j.path||j.avatar;
  }
  document.addEventListener('submit',async e=>{
    if(e.target.id!=='profile-form')return;
    try{
      let banner=lastProfile?.banner||'';const file=$('profile-banner')?.files?.[0];if(file)banner=await uploadBanner(file);
      socket.emit('update_profile_details',{customStatus:$('profile-custom-status')?.value||'',activity:$('profile-activity')?.value||'',banner});
    }catch(err){toast(err.message);}
  });

  function previewMarkup(a){
    const url=safe(a?.path);if(!url)return '<p>Aperçu indisponible.</p>';const name=esc(a.originalname||a.filename||'Fichier');
    if(/\.(png|jpe?g|gif|webp|avif)$/i.test(url))return `<img class="v37-preview-media" src="${url}" alt="${name}">`;
    if(/\.(mp4|webm)$/i.test(url))return `<video class="v37-preview-media" src="${url}" controls autoplay></video>`;
    if(/\.pdf$/i.test(url))return `<iframe class="v37-preview-pdf" src="${url}" title="${name}"></iframe>`;
    return `<p>${name}</p><a class="primary v37-download" href="${url}" download>Télécharger</a>`;
  }
  function ensurePreview(){if($('v37-preview'))return;$('app')?.insertAdjacentHTML('beforeend','<dialog id="v37-preview"><header><h2 id="v37-preview-title">Aperçu</h2><button type="button" data-v37-preview-close>×</button></header><div id="v37-preview-body"></div></dialog>');}
  function driveFolders(){return [{id:'',name:'Tous les fichiers'},...drive.folders];}
  function driveItemCard(item,owned=true){const a=item.attachment||{},url=safe(a.path),name=a.originalname||a.filename||'Fichier';return `<article class="v37-drive-item" data-drive-id="${esc(item.id)}"><button class="v37-file-main" data-drive-preview="${esc(item.id)}">${/\.(png|jpe?g|gif|webp)$/i.test(url)?`<img class="v37-file-thumb" src="${url}" loading="lazy" alt="${esc(name)}">`:`<span class="v37-file-icon">${/\.pdf$/i.test(url)?'PDF':/\.(mp4|webm)$/i.test(url)?'▶':'▤'}</span>`}<span><strong>${esc(name)}</strong><small>${bytes(a.size)}${item.channel?` · #${esc(item.channel)}`:''}</small></span></button><div class="v37-file-actions">${owned?`<button title="Favori" data-drive-favorite="${esc(item.id)}">${item.favorite?'★':'☆'}</button><select data-drive-move="${esc(item.id)}"><option value="">Sans dossier</option>${drive.folders.map(f=>`<option value="${esc(f.id)}" ${item.folderId===f.id?'selected':''}>${esc(f.name)}</option>`).join('')}</select><button data-drive-share="${esc(item.id)}">Partager</button><button data-drive-remove="${esc(item.id)}">Retirer</button>`:`<button data-drive-import="${esc(item.id)}">Ajouter au Drive</button><button data-drive-share-recent="${esc(item.id)}">Partager</button>`}</div></article>`;}
  function renderDrive(){
    const focused=document.activeElement?.id==='v37-drive-search', selection=focused?document.activeElement.selectionStart:0;
    if(state.view!=='files'||!$('page'))return;
    const q=driveQuery.trim().toLowerCase();let items=drive.items.filter(i=>(!driveFolder||i.folderId===driveFolder)&&(!driveFavOnly||i.favorite)&&(!q||String(i.attachment?.originalname||'').toLowerCase().includes(q)));
    const recent=drive.recentShared.filter(i=>!q||String(i.attachment?.originalname||'').toLowerCase().includes(q)).slice(0,20);
    $('page').innerHTML=`<div class="page-heading v37-drive-head"><div><span class="eyebrow">DOCSPACE DRIVE</span><h2>Fichiers & médias</h2><p>Range, recherche, prévisualise et repartage tes fichiers sans quitter DocSpace.</p></div><div class="v37-drive-head-actions"><button class="primary" id="v37-drive-upload">＋ Importer</button><button id="v37-drive-folder">Nouveau dossier</button></div></div><input id="v37-drive-file" type="file" hidden><div class="v37-drive-toolbar"><input id="v37-drive-search" placeholder="Rechercher dans le Drive…" value="${esc(driveQuery)}"><select id="v37-drive-folder-filter">${driveFolders().map(f=>`<option value="${esc(f.id)}" ${driveFolder===f.id?'selected':''}>${esc(f.name)}</option>`).join('')}</select>${driveFolder?'<button type="button" id="v37-drive-delete-folder" class="v37-danger-lite">Supprimer le dossier</button>':''}<label><input id="v37-drive-fav" type="checkbox" ${driveFavOnly?'checked':''}> Favoris</label></div><div id="v37-upload-progress" class="v37-progress" hidden><i></i><span>Envoi…</span></div><section class="v37-drop-zone" id="v37-drop-zone"><strong>Glisse un fichier ici</strong><small>ou utilise « Importer » · 100 Mo maximum</small></section><section><h3>Mon Drive <span class="pill">${items.length}</span></h3><div class="v37-drive-list">${items.map(i=>driveItemCard(i,true)).join('')||'<div class="empty"><h3>Ton Drive est vide.</h3><p>Importe un fichier ou ajoute un fichier déjà partagé.</p></div>'}</div></section><section class="v37-recent-section"><h3>Fichiers partagés récemment</h3><div class="v37-drive-list">${recent.map(i=>driveItemCard(i,false)).join('')||'<p class="section-note">Aucun fichier récent.</p>'}</div></section>`;
    if(focused){$('v37-drive-search').focus();$('v37-drive-search').setSelectionRange(selection,selection);}
    window.dispatchEvent(new Event('docspace:drive-rendered'));
  }
  async function loadDrive(){const owner=state.me?.username;const r=await ack('drive_list');if(r?.success&&state.me?.username===owner){drive=r.drive||drive;renderDrive();}}
  async function driveUpload(file){
    if(!file)return; if(file.size>100*1048576)return toast('Fichier trop volumineux.');
    const progress=$('v37-upload-progress');if(progress)progress.hidden=false;
    let attachment;try{attachment=await new Promise((resolve,reject)=>{const xhr=new XMLHttpRequest();xhr.open('POST','/upload');xhr.setRequestHeader('Authorization',`Bearer ${state.token}`);xhr.upload.onprogress=e=>{if(e.lengthComputable&&progress){progress.querySelector('i').style.width=`${Math.round(e.loaded/e.total*100)}%`;progress.querySelector('span').textContent=`Envoi ${Math.round(e.loaded/e.total*100)}%`;}};xhr.onload=()=>{try{const j=JSON.parse(xhr.responseText||'{}');if(xhr.status>=200&&xhr.status<300)resolve(j);else reject(Error(j.error||'Upload impossible'));}catch{reject(Error('Réponse upload invalide'));}};xhr.onerror=()=>reject(Error('Upload interrompu'));const fd=new FormData();fd.append('file',file);xhr.send(fd);});}catch(error){if(progress){progress.hidden=false;progress.classList.add('failed');progress.querySelector('span').textContent=error.message;}throw error;}
    const r=await ack('drive_add',{attachment,folderId:driveFolder});if(!r.success)throw Error(r.message||'Impossible d’ajouter au Drive.');drive=r.drive;renderDrive();toast('Fichier ajouté au Drive.');
  }
  const originalRenderFiles=window.renderFiles;
  if(typeof originalRenderFiles==='function')window.renderFiles=function(){renderDrive();loadDrive();};
  document.addEventListener('click',async e=>{
    const b=e.target.closest('button');if(!b)return;
    try{
      if(b.id==='v37-drive-upload')return $('v37-drive-file')?.click();
      if(b.id==='v37-drive-folder'){const name=prompt('Nom du nouveau dossier');if(name){const r=await ack('drive_folder_create',{name});if(!r.success)throw Error(r.message);drive=r.drive;renderDrive();}return;}
      if(b.id==='v37-drive-delete-folder'){if(!driveFolder)return;if(confirm('Supprimer ce dossier ? Les fichiers resteront dans le Drive.')){const r=await ack('drive_folder_delete',{id:driveFolder});if(!r.success)throw Error(r.message);driveFolder='';drive=r.drive;renderDrive();}return;}
      if(b.dataset.drivePreview){ensurePreview();const item=[...drive.items,...drive.recentShared].find(i=>i.id===b.dataset.drivePreview);if(!item)return;$('v37-preview-title').textContent=item.attachment?.originalname||'Aperçu';$('v37-preview-body').innerHTML=previewMarkup(item.attachment);$('v37-preview').showModal();return;}
      if(b.hasAttribute('data-v37-preview-close'))return $('v37-preview').close();
      if(b.dataset.driveFavorite){const item=drive.items.find(i=>i.id===b.dataset.driveFavorite);const r=await ack('drive_favorite',{id:item.id,favorite:!item.favorite});if(r.success){drive=r.drive;renderDrive();}return;}
      if(b.dataset.driveRemove){const r=await ack('drive_remove',{id:b.dataset.driveRemove});if(r.success){drive=r.drive;renderDrive();}return;}
      if(b.dataset.driveImport){const item=drive.recentShared.find(i=>i.id===b.dataset.driveImport);const r=await ack('drive_add',{attachment:item.attachment,folderId:driveFolder});if(!r.success)throw Error(r.message);drive=r.drive;renderDrive();return;}
      if(b.dataset.driveShare||b.dataset.driveShareRecent){const idv=b.dataset.driveShare||b.dataset.driveShareRecent,item=[...drive.items,...drive.recentShared].find(i=>i.id===idv);if(!item)return;const channel=prompt(`Partager dans quel salon ?\n${(state.channels||[]).map(c=>c.name).join(', ')}`,state.channel||'général');if(!channel)return;socket.timeout(8000).emit('send_message',{channel,content:'',attachment:item.attachment},(err,r)=>toast(err||!r?.success?(r?.message||'Partage impossible'):`Partagé dans #${channel}`));return;}
      if(b.dataset.arcadeFavorite){e.preventDefault();e.stopPropagation();toggleArcadeFavorite(b.dataset.arcadeFavorite);}
    }catch(err){toast(err.message);}
  },true);
  document.addEventListener('change',async e=>{
    try{
      if(e.target.id==='v37-drive-file'){const f=e.target.files?.[0];e.target.value='';if(f)await driveUpload(f);}
      if(e.target.id==='v37-drive-folder-filter'){driveFolder=e.target.value;renderDrive();}
      if(e.target.id==='v37-drive-fav'){driveFavOnly=e.target.checked;renderDrive();}
      if(e.target.dataset.driveMove){const r=await ack('drive_move',{id:e.target.dataset.driveMove,folderId:e.target.value});if(r.success){drive=r.drive;renderDrive();}}
    }catch(err){toast(err.message);}
  });
  document.addEventListener('input',e=>{if(e.target.id==='v37-drive-search'){driveQuery=e.target.value;renderDrive();}});
  document.addEventListener('dragover',e=>{if(state.view==='files'&&e.dataTransfer?.types?.includes('Files'))e.preventDefault();});
  document.addEventListener('drop',async e=>{if(state.view!=='files'||!e.dataTransfer?.files?.length)return;e.preventDefault();try{await driveUpload(e.dataTransfer.files[0]);}catch(err){toast(err.message);}});

  const arcadeFavKey='docspace.arcadeFavorites';
  const getArcadeFav=()=>{try{return JSON.parse(localStorage.getItem(arcadeFavKey)||'[]')}catch{return[]}};
  function toggleArcadeFavorite(game){let a=getArcadeFav();a=a.includes(game)?a.filter(x=>x!==game):[...a,game];localStorage.setItem(arcadeFavKey,JSON.stringify(a));decorateArcade();}
  function decorateArcade(){
    if(state.view!=='arcade'||window.DocSpaceHub)return;const fav=getArcadeFav();document.querySelectorAll('[data-game-open]').forEach(card=>{const game=card.dataset.gameOpen;card.dataset.favorite=fav.includes(game)?'1':'0';if(!card.querySelector('[data-arcade-favorite]'))card.insertAdjacentHTML('afterbegin',`<button type="button" class="v37-arcade-star" data-arcade-favorite="${esc(game)}" title="Favori">${fav.includes(game)?'★':'☆'}</button>`);else card.querySelector('[data-arcade-favorite]').textContent=fav.includes(game)?'★':'☆';});const head=document.querySelector('.page-heading');if(head&&!$('v37-arcade-shortcuts')){const last=localStorage.getItem('docspace.arcadeLastGame')||'';head.insertAdjacentHTML('afterend',`<div id="v37-arcade-shortcuts" class="v37-arcade-shortcuts"><strong>Accès rapide</strong>${last?`<button data-game-open="${esc(last)}">↻ Reprendre ${esc(last)}</button>`:''}${fav.length?fav.map(g=>`<button data-game-open="${esc(g)}">★ ${esc(g)}</button>`).join(''):'<small>Ajoute une étoile sur tes jeux préférés.</small>'}</div>`);}
  }
  const originalRenderArcade=window.renderArcade;if(typeof originalRenderArcade==='function')window.renderArcade=function(){originalRenderArcade();queueMicrotask(decorateArcade);};
  document.addEventListener('click',e=>{const game=e.target.closest('[data-game-open]')?.dataset.gameOpen;if(game)localStorage.setItem('docspace.arcadeLastGame',game);},false);

  const lazy=new MutationObserver(()=>document.querySelectorAll('img:not([loading])').forEach(img=>img.loading='lazy'));lazy.observe(document.body,{subtree:true,childList:true});
  window.addEventListener('docspace:connected',()=>{drive={folders:[],items:[],recentShared:[]};driveFolder='';driveQuery='';driveFavOnly=false;lastProfile=null;applyPersonalization();if(state.view==='files')loadDrive();});
})();
