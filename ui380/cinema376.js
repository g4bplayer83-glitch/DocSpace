/* Fiches de lecture : lecteurs officiels et disponibilités en France. */
(() => {
 'use strict';const D=window.DocSpace;if(!D)return;
 const {state,socket,esc,toast}=D,$=id=>document.getElementById(id);let film=null,sources=[],selectionFilms=[],serial=0,selectionSerial=0,canManage=!!state.me?.adminActive,revision='';
 async function api(url,options={}){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
  try{const r=await fetch(url,{...options,signal:controller.signal,cache:'no-store',headers:{Authorization:'Bearer '+state.token,...(options.body?{'Content-Type':'application/json'}:{}),...options.headers}}),d=await r.json();if(!r.ok)throw Error(d.error||'Lecture indisponible.');return d;}finally{clearTimeout(timer);}
 }
 function safePage(value){try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&['www.arte.tv','arte.tv','www.france.tv','france.tv','pluto.tv','www.youtube.com','youtube.com','archive.org','commons.wikimedia.org','www.themoviedb.org','durian.blender.org'].includes(u.hostname)?u.href:'';}catch{return '';}}
 function safeEmbed(value){try{const u=new URL(value);if(u.protocol!=='https:'||u.username||u.password||u.port)return '';if(u.hostname==='www.youtube-nocookie.com'&&/^\/embed\/[\w-]{11}$/.test(u.pathname))return u.href;if(['www.arte.tv','arte.tv'].includes(u.hostname)&&/^\/player\/v\d+\/index\.html$/.test(u.pathname))return u.href;return '';}catch{return '';}}
 async function selection(){
  const id=++selectionSerial,owner=state.me?.username,root=$('hub-movie-results');if(!root)return;root.textContent='Chargement des lectures disponibles…';
  try{const r=await api('/api/cinema/selection');if(id!==selectionSerial||owner!==state.me?.username||!$('hub-movies')?.open||!document.querySelector('[data-hub-movie-tab="watch"].active'))return;selectionFilms=r.films||[];
   root.innerHTML=`<div class="cinema-selection-note"><strong>Des films à lancer dans ton espace.</strong><p>Films et courts métrages avec une source de lecture intégrée. Les autres titres du catalogue ont leurs propres disponibilités.</p><a href="https://www.arte.tv/fr/videos/cinema/" target="_blank" rel="noopener noreferrer">Explorer les films gratuits sur ARTE ↗</a></div>`+selectionFilms.map((f,i)=>`<article class="hub-movie-card cinema-selection-card"><div class="cinema-cover" aria-hidden="true">▶<small>À REGARDER ICI</small></div><div><small>${f.kind==='curated'?'COURT MÉTRAGE':'FILM / SÉRIE'} · ${esc(f.year||'')}</small><h3>${esc(f.title)}</h3><p>${esc(f.overview||'Lecteur disponible sur ce serveur.')}</p><button class="primary" data-cinema-selection="${i}">Regarder</button></div></article>`).join('');
  }catch(error){if(id===selectionSerial&&root.isConnected)root.textContent=error.message;}
 }
 function ensure(){
  if($('cinema-film'))return;const dialog=document.createElement('dialog');dialog.id='cinema-film';dialog.innerHTML='<header><div><small class="hub-eyebrow">TA SÉANCE</small><h2 id="cinema-title"></h2></div><button id="cinema-close" aria-label="Fermer">×</button></header><div id="cinema-player"></div><div id="cinema-source-list"></div><section id="cinema-platforms"></section><div id="cinema-admin"></div>';document.body.append(dialog);
  $('cinema-close').onclick=()=>{$('cinema-player').replaceChildren();dialog.close();};dialog.addEventListener('close',()=>{serial++;$('cinema-player').replaceChildren();$('cinema-admin').replaceChildren();film=null;sources=[];});
  $('cinema-source-list').onclick=e=>{const b=e.target.closest('[data-cinema-source]');if(b)play(Number(b.dataset.cinemaSource));};
 }
 async function open(f){
  ensure();film={kind:f.kind,id:f.id,title:f.title,year:f.year||''};const id=++serial,owner=state.me?.username;
  $('cinema-title').textContent=f.title;$('cinema-player').replaceChildren();$('cinema-platforms').replaceChildren();$('cinema-admin').replaceChildren();$('cinema-source-list').textContent='Recherche des possibilités de lecture…';if(!$('cinema-film').open)$('cinema-film').showModal();
  try{const r=await api('/api/cinema/'+encodeURIComponent(f.kind)+'/'+encodeURIComponent(f.id));if(id!==serial||owner!==state.me?.username||!$('cinema-film').open)return;sources=r.sources||[];paintSources();paintPlatforms(r.providers,f.kind);if(canManage&&f.kind!=='curated')await admin();}
  catch(error){if(id===serial)$('cinema-source-list').textContent=error.message;}
 }
 function paintSources(){
  $('cinema-source-list').innerHTML=`<h3>Lecture</h3>${sources.length?sources.map((s,i)=>safeEmbed(s.embed)?`<button class="cinema-source" data-cinema-source="${i}"><span>▶</span><span><strong>${esc(s.name)}</strong><small>${esc(s.language)} · ${s.type==='arte'?'Lecteur ARTE':'Lecteur YouTube'}</small></span><b>Regarder ici</b></button>`:safePage(s.url)?`<a class="cinema-source" href="${esc(safePage(s.url))}" target="_blank" rel="noopener noreferrer"><span>↗</span><span><strong>${esc(s.name)}</strong><small>${esc(s.language)}</small></span><b>Ouvrir la plateforme</b></a>`:'').join(''):'<p class="cinema-empty">Aucun lecteur intégré disponible pour ce titre. Consulte les plateformes ci-dessous pour le regarder.</p>'}`;
 }
 function play(i){
  const s=sources[i],url=safeEmbed(s?.embed);if(!url)return;const root=$('cinema-player');root.replaceChildren();const wrap=document.createElement('div');wrap.className='cinema-frame';const frame=document.createElement('iframe');frame.src=url;frame.title='Lecture de '+film.title;frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin';wrap.append(frame);root.append(wrap);
  const footer=document.createElement('div');footer.className='cinema-player-note';footer.innerHTML=`<p>${esc(s.credit||'La lecture et les options sont fournies par '+(s.type==='arte'?'ARTE':'YouTube')+'.')}${s.creditURL&&safePage(s.creditURL)?` <a href="${esc(safePage(s.creditURL))}" target="_blank" rel="noopener noreferrer">Licence et crédits ↗</a>`:''}</p><a href="${esc(safePage(s.url))}" target="_blank" rel="noopener noreferrer">Ouvrir sur la source ↗</a>`;root.append(footer);root.scrollIntoView({block:'start',behavior:'smooth'});
 }
 function paintPlatforms(p,kind){
  const root=$('cinema-platforms');if(kind==='curated'){root.innerHTML='';return;}
  root.innerHTML='<h3>Où regarder en France ?</h3>';
  if(p?.error||!p?.configured){root.insertAdjacentHTML('beforeend',`<p>${esc(p?.error||'Les disponibilités par plateforme ne sont pas disponibles pour le moment.')}</p>`);return;}
  let count=0;for(const [id,label] of [['free','Gratuit'],['ads','Gratuit avec publicité'],['flatrate','Avec abonnement'],['rent','Location'],['buy','Achat']]){const rows=p.groups?.[id]||[];if(!rows.length)continue;count+=rows.length;root.insertAdjacentHTML('beforeend',`<div class="cinema-offer"><small>${label}</small><div>${rows.map(x=>`<span>${esc(x.name)}</span>`).join('')}</div></div>`);}
  root.insertAdjacentHTML('beforeend',`${!count?'<p>Aucune disponibilité référencée en France pour le moment.</p>':''}${safePage(p.url)?`<a class="cinema-offers-link" href="${esc(safePage(p.url))}" target="_blank" rel="noopener noreferrer">Consulter les offres et les liens de lecture ↗</a>`:''}<small class="cinema-attribution">Disponibilités : JustWatch via TMDB. Les offres peuvent changer.</small>`);
 }
 async function admin(){
  const target=film,id=serial;try{const r=await api('/api/admin/cinema');if(id!==serial||!target)return;revision=r.revision;paintAdmin();}catch{}
 }
 function paintAdmin(){
  const root=$('cinema-admin');root.innerHTML=`<details><summary>Gérer les sources de cette fiche</summary><p>Ajoute un film complet ou un lien vers sa plateforme. Les lecteurs restent ceux des diffuseurs.</p><div class="cinema-admin-existing">${sources.map(s=>`<div><span>${esc(s.name)}</span><button type="button" data-cinema-remove="${esc(s.id)}">Retirer</button></div>`).join('')}</div><form id="cinema-source-form"><label>Source<select name="type"><option value="youtube">Lecteur YouTube</option><option value="arte">Code officiel ARTE</option><option value="external">Lien vers une plateforme</option></select></label><label>Nom affiché<input name="name" maxlength="90" required placeholder="Film complet · chaîne officielle"></label><label>Langue<select name="language"><option>VF</option><option>VOSTFR</option><option>VO</option></select></label><label><span id="cinema-value-label">Lien de la vidéo YouTube</span><textarea name="value" rows="3" maxlength="8192" required></textarea></label><label id="cinema-arte-page" hidden>Lien de la fiche ARTE<input name="pageURL" type="url" placeholder="https://www.arte.tv/fr/videos/…"></label><label id="cinema-source-rights" class="cinema-checkbox"><input name="authorized" type="checkbox" required>Cette vidéo autorise la diffusion et l’intégration sur ce site.</label><p id="cinema-admin-status" role="status"></p><div class="cinema-admin-actions"><button class="primary">Ajouter la source</button><button type="button" id="cinema-sources-reload">Recharger les sources</button></div></form></details>`;
  const form=$('cinema-source-form');form.elements.type.onchange=()=>{const type=form.elements.type.value;$('cinema-value-label').textContent=type==='arte'?'Code Intégrer copié depuis le lecteur ARTE':type==='external'?'Lien de la plateforme officielle':'Lien de la vidéo YouTube';$('cinema-arte-page').hidden=type!=='arte';form.elements.pageURL.required=type==='arte';$('cinema-source-rights').hidden=type==='external';form.elements.authorized.required=type!=='external';};
  $('cinema-sources-reload').onclick=()=>open(film);root.querySelectorAll('[data-cinema-remove]').forEach(b=>b.onclick=()=>mutate({removeId:b.dataset.cinemaRemove}));
  form.onsubmit=e=>{e.preventDefault();const data=Object.fromEntries(new FormData(form));data.authorized=form.elements.authorized.checked;mutate(data);};
 }
 async function mutate(data){
  const id=serial,target={...film},form=$('cinema-source-form'),button=form?.querySelector('.primary');if(button)button.disabled=true;
  try{const r=await api('/api/admin/cinema',{method:'POST',body:JSON.stringify({...target,...data,expectedRevision:revision})});if(id!==serial)return;revision=r.revision;sources=r.film.sources;paintSources();paintAdmin();toast('Sources de lecture enregistrées.');}catch(error){if(id===serial&&$('cinema-admin-status'))$('cinema-admin-status').textContent=error.message;}finally{if(button?.isConnected)button.disabled=false;}
 }
 document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-cinema-film')){const f=window.DocSpaceHub?.movieAt(Number(b.dataset.cinemaFilm));if(f)open(f);}if(b.hasAttribute('data-cinema-selection')){const f=selectionFilms[Number(b.dataset.cinemaSelection)];if(f)open(f);}});
 socket.on('admin_list_update',d=>{canManage=!!state.me?.adminActive||(d.admins||[]).some(n=>String(n).toLowerCase()===String(state.me?.username).toLowerCase());});
 window.addEventListener('docspace:connected',()=>{canManage=canManage||!!state.me?.adminActive;});
 window.addEventListener('docspace:logged-out',()=>{serial++;selectionSerial++;canManage=false;selectionFilms=[];$('cinema-film')?.close();});
 window.DocSpaceCinema={selection,open};
})();
