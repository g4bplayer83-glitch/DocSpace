/* DocSpace 3.7.5 — accueil, Découvrir et espaces personnels. */
(() => {
  'use strict';
  const D=window.DocSpace;if(!D)return;
  const {socket,state,esc,icon,toast,avatarHTML}=D;
  const $=id=>document.getElementById(id), nameKey=x=>String(x||'').toLowerCase();
  const games=[
    {id:'tetris',name:'Tetris Clash',tag:'PUZZLE',mark:'▦',copy:'Entraîne-toi en solo ou affronte tes amis en ligne.',tone:'violet'}
  ];
  let snapshot={recentMessages:[],recentFiles:[],lobbies:[],voice:[]}, busy=false, refreshTimer=0, debounce=0, snapshotOwner='';
  const storeKey=type=>`docspace.hub.${type}.${nameKey(state.me?.username)}`;
  const read=(type,fallback)=>{try{return JSON.parse(localStorage.getItem(storeKey(type))||'null')??fallback;}catch{return fallback;}};
  const save=(type,value)=>{try{localStorage.setItem(storeKey(type),JSON.stringify(value));}catch{}};
  const favorites=()=>{const v=read('favorites',[]);return Array.isArray(v)?v.filter(x=>typeof x==='string'):[];};
  const gameFavorites=()=>{const v=read('games',[]);return Array.isArray(v)?v.filter(x=>games.some(g=>g.id===x)):[];};
  const safeFile=p=>/^\/uploads\/[A-Za-z0-9_.-]+$/.test(String(p||''))?String(p):'';
  const gameLabel=id=>games.find(g=>g.id===id)?.name||'Arcade';
  const online=()=>state.users.filter(u=>['online','idle','dnd'].includes(u.status||'online'));
  const unread=()=>window.DocSpaceFeatures?.channelUnread?.()||{};
  const totalUnread=()=>Object.values(unread()).reduce((n,v)=>n+(Number(v)||0),0)+Object.values(state.unread).reduce((n,v)=>n+(Number(v)||0),0);
  const tag=t=>`<span class="hub-tag">${esc(t)}</span>`;
  const heading=(label,action='')=>`<div class="hub-section-head"><h3>${label}</h3>${action}</div>`;
  const empty=(title,body)=>`<div class="hub-empty"><strong>${title}</strong><p>${body}</p></div>`;
  function shell(title,copy,kicker,tools='',art='') {
    return `<header class="hub-hero"><div><span class="hub-eyebrow">${kicker}</span><h2>${title}</h2><p>${copy}</p>${tools?`<div class="hub-hero-actions">${tools}</div>`:''}</div>${art}</header>`;
  }
  function blockArt(tone='violet') {
    return `<div class="hub-art ${tone}" aria-hidden="true"><div class="hub-art-orbit"></div><div class="hub-art-tiles">${[0,1,2,3,4,5,6,7,8].map(i=>`<i class="tile-${i}"></i>`).join('')}</div><span class="hub-art-note">✦</span></div>`;
  }
  function memberRow(u){return `<button class="hub-person" data-profile="${esc(u.username)}">${avatarHTML(u.username,u.avatar)}<span><strong>${esc(u.username)}</strong><small>${u.status==='idle'?'Absent':u.status==='dnd'?'Ne pas déranger':'Disponible'}</small></span><i class="online-dot ${esc(u.status||'online')}"></i></button>`;}
  function roomCard(l){return `<article class="hub-room"><div class="hub-room-top"><span class="hub-room-symbol">${games.find(g=>g.id===l.game)?.mark||'✦'}</span>${tag(l.open?'Places libres':'Complet')}</div><strong>${esc(gameLabel(l.game))}</strong><small>${esc(l.host)} · ${l.playerCount}/${l.maxPlayers} joueurs</small><div class="hub-room-bottom"><span>${esc(l.code)}</span><button class="${l.open?'primary':''}" data-hub-join="${esc(l.code)}" ${l.open?'':'disabled'}>${l.open?'Rejoindre':'Complet'}</button></div></article>`;}
  function resumeCards(){
    const conv=state.conversations.filter(c=>state.unread[nameKey(c.username)]>0).slice(0,3);
    const channels=state.channels.filter(c=>unread()[c.name]>0||favorites().includes(c.name)).slice(0,4);
    return conv.map(c=>`<button class="hub-resume" data-peer="${esc(c.username)}">${avatarHTML(c.username,c.avatar)}<span><strong>${esc(c.username)}</strong><small>${esc(c.lastMessage||'Reprendre la conversation')}</small></span><b>${state.unread[nameKey(c.username)]}</b></button>`).join('')+
      channels.map(c=>`<button class="hub-resume" data-channel="${esc(c.name)}"><span class="hub-channel-icon">#</span><span><strong>${esc(c.name)}</strong><small>${favorites().includes(c.name)?'Salon favori':'Messages non lus'}</small></span>${unread()[c.name]?`<b>${unread()[c.name]}</b>`:'<i>↗</i>'}</button>`).join('')||
      `<div class="hub-empty"><strong>Tu es à jour.</strong><p>Ajoute une étoile à tes salons préférés pour les retrouver ici.</p><button data-channel="${esc(state.channels[0]?.name||'général')}">Ouvrir les discussions →</button></div>`;
  }
  function activities(){
    const rooms=snapshot.lobbies.slice(0,3).map(l=>`<button class="hub-activity" data-hub-join="${esc(l.code)}" ${l.open?'':'disabled'}><span class="hub-activity-mark game">${icon('game')}</span><span><strong>${esc(l.host)} a une partie de ${esc(gameLabel(l.game))}</strong><small>${l.playerCount}/${l.maxPlayers} joueurs · ${l.open?'Rejoindre la partie':'Partie complète'}</small></span><b>↗</b></button>`);
    const voices=snapshot.voice.slice(0,2).map(r=>`<button class="hub-activity" data-voice-room="${esc(r.name)}"><span class="hub-activity-mark voice">${icon('volume')}</span><span><strong>${esc(r.players.join(', '))}</strong><small>Dans le vocal ${esc(r.name)}</small></span><b>↗</b></button>`);
    const files=snapshot.recentFiles.slice(0,3).map((f,i)=>`<button class="hub-activity" data-hub-file="${i}"><span class="hub-activity-mark file">${icon('folder')}</span><span><strong>${esc(f.username)} a partagé un fichier</strong><small>${esc(f.attachment.originalname)} · #${esc(f.channel)}</small></span><b>↗</b></button>`);
    return [...rooms,...voices,...files].join('')||empty('Le serveur est tranquille.','Les parties, salons vocaux et fichiers partagés apparaîtront ici.');
  }
  function recentMessages(){return snapshot.recentMessages.slice(0,5).map((m,i)=>`<button class="hub-message" data-hub-message="${i}"><span class="hub-message-header"><strong>${esc(m.username)}</strong><small>#${esc(m.channel)}</small></span><span>${esc(m.content||(m.hasAttachment?'Pièce jointe':'Message'))}</span></button>`).join('')||empty('Un espace pour discuter.','Les derniers messages des salons apparaîtront ici.');}
  function refreshWidgets(){
    if($('hub-online-count'))$('hub-online-count').textContent=online().length;
    if($('hub-unread-count'))$('hub-unread-count').textContent=totalUnread();
    if($('hub-room-count'))$('hub-room-count').textContent=snapshot.lobbies.filter(l=>l.open).length;
    if($('hub-resume-list'))$('hub-resume-list').innerHTML=resumeCards();
    if($('hub-home-members'))$('hub-home-members').innerHTML=online().filter(u=>nameKey(u.username)!==nameKey(state.me?.username)).slice(0,5).map(memberRow).join('')||empty('Les membres arriveront ici.','Tu peux retrouver tous les comptes dans la colonne de droite.');
    if($('hub-activity-list'))$('hub-activity-list').innerHTML=activities();
    if($('hub-message-list'))$('hub-message-list').innerHTML=recentMessages();
    if($('hub-public-rooms'))$('hub-public-rooms').innerHTML=snapshot.lobbies.slice(0,4).map(roomCard).join('')||empty('La prochaine partie peut être la tienne.','Ouvre l’Arcade pour créer un lobby et inviter tes amis.');
    if($('hub-game-cards'))$('hub-game-cards').innerHTML=gameCards();
    if($('hub-last-refresh'))$('hub-last-refresh').textContent=snapshot.generatedAt?'Actualisé à '+new Date(snapshot.generatedAt).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}):'Connexion au serveur…';
  }
  function refresh(){
    if(!state.ready||busy||!['home','discover','arcade'].includes(state.view))return;
    busy=true;const owner=nameKey(state.me?.username);
    socket.timeout(7000).emit('home_snapshot',{},(error,r)=>{
      busy=false;if(owner!==nameKey(state.me?.username))return;
      if(error||!r?.success){if($('hub-last-refresh'))$('hub-last-refresh').textContent='Actualisation indisponible. Réessaie.';return;}
      snapshot=r;refreshWidgets();
    });
  }
  function home(){
    if(state.view!=='home')return;
    const hour=new Date().getHours(),hello=hour>=18?'Bonsoir':'Bonjour';
    $('page').innerHTML=`<div class="hub-shell hub-home">${shell(`${hello}, ${esc(state.me?.username||'toi')}.`,'Tes conversations, tes amis et les prochaines parties.','TON DOCSPACE',`<button class="primary" data-view="discover">Explorer Découvrir ${icon('game')}</button><button data-feature="quick">${icon('search')} Rechercher</button>`,blockArt())}
      <div class="hub-stats"><button data-view="dms"><span>${icon('chat')} À lire</span><strong id="hub-unread-count">${totalUnread()}</strong><small>messages non lus</small></button><button data-hub-members><span>${icon('users')} Se retrouver</span><strong id="hub-online-count">${online().length}</strong><small>membres connectés</small></button><button data-view="arcade"><span>${icon('game')} Jouer ensemble</span><strong id="hub-room-count">0</strong><small>parties ouvertes</small></button></div>
      <div class="hub-home-grid"><section class="hub-panel">${heading('À reprendre','<button data-view="dms">Mes messages →</button>')}<div id="hub-resume-list"></div></section><section class="hub-panel">${heading('En ce moment','<button data-hub-refresh aria-label="Actualiser l’activité">↻</button>')}<div id="hub-activity-list"></div></section><section class="hub-panel">${heading('Dernières discussions')}<div id="hub-message-list"></div></section><section class="hub-panel">${heading('On se retrouve ?','<button data-view="dms">Mes amis →</button>')}<div id="hub-home-members"></div></section></div><div class="hub-update-line"><span id="hub-last-refresh"></span><button data-hub-refresh>Actualiser</button></div></div>`;
    refreshWidgets();refresh();
  }
  function destination(title,sub,copy,target,tone,mark){return `<button class="hub-destination ${tone}" ${target}><span class="hub-destination-art" aria-hidden="true"><i></i><b>${mark}</b><em>✦</em></span><span class="hub-destination-text"><small>${sub}</small><strong>${title}</strong><span>${copy}</span></span><span class="hub-destination-arrow">↗</span></button>`;}
  function discover(){
    if(state.view!=='discover')return;
    D.setPage('Découvrir','Une pause, un jeu ou une bonne idée.','✧');window.renderMembers();
    const corners=state.channels.filter(c=>!['général','présentation','arcade docspace','youtube'].includes(nameKey(c.name))).slice(0,6);
    $('page').innerHTML=`<div class="hub-shell hub-discover">${shell('Change un peu d’air.','Une partie de Tetris Clash ou une vidéo à partager. Choisis ton prochain arrêt.','DÉCOUVRIR',`<span class="hub-live-label"><i></i> Ton serveur, en direct</span>`)}
      <div class="hub-destinations">${destination('L’Arcade','JOUE ENSEMBLE','Tetris Clash : entraînement, défis et parties entre amis.','data-view="arcade"','violet','▦')}${destination('YouTube','REGARDE & PARTAGE','Des vidéos, de la musique et tes découvertes.','data-view="youtube"','red','▶')}</div>
      <section class="hub-discover-section">${heading('Une place pour toi','<button data-view="arcade">Toutes les parties →</button>')}<div class="hub-rooms" id="hub-public-rooms"></div></section>
      <section class="hub-discover-section">${heading('Les coins du serveur')}<div class="hub-corners">${corners.map((c,i)=>`<button data-channel="${esc(c.name)}"><span class="hub-corner-mark tone-${i%3}">#</span><span><strong>${esc(c.name)}</strong><small>${esc(c.category||'Discussion')}</small></span><b>↗</b></button>`).join('')||'<button data-view="channels">Ouvrir les discussions →</button>'}</div></section>
      <div class="hub-discover-footer"><button class="hub-drive-shortcut" data-view="files">${icon('folder')}<span><strong>Une idée à partager ?</strong><small>Retrouve tes fichiers dans le Mini Drive.</small></span><b>↗</b></button>${new Date().getMonth()===9?'<button class="hub-season-shortcut" data-ds374-open-event><span>☾</span><span><strong>Les surprises d’octobre</strong><small>Ouvrir les défis Halloween →</small></span></button>':''}</div></div>`;
    refreshWidgets();refresh();
  }
  function gameCards(){return [...games].sort((a,b)=>Number(gameFavorites().includes(b.id))-Number(gameFavorites().includes(a.id))).map(g=>`<article class="hub-game-card ${g.tone}"><div class="hub-game-cover"><span>${g.mark}</span><i></i><button class="hub-game-fav" data-hub-game-fav="${g.id}" aria-label="${gameFavorites().includes(g.id)?'Retirer':'Ajouter'} ${g.name} des favoris" aria-pressed="${gameFavorites().includes(g.id)}">${gameFavorites().includes(g.id)?'★':'☆'}</button></div><div class="hub-game-copy"><small>${g.tag}${g.id==='rhythm'?'':' · 2–4 JOUEURS'}</small><h3>${g.name}</h3><p>${g.copy}</p><div><span>${g.id==='rhythm'?'Jeu officiel · solo':snapshot.lobbies.filter(l=>l.game===g.id&&l.open).length+' partie(s) ouverte(s)'}</span><button class="primary" data-game-open="${g.id}">Jouer →</button></div></div></article>`).join('');}
  function arcade(){
    if(state.view!=='arcade')return;window.renderMembers();
    $('page').innerHTML=`<div class="hub-shell hub-arcade">${shell('Tetris Clash','Joue en solo, crée un lobby ou rejoins tes amis.','ARCADE','<div class="clash-home-actions"><button class="primary" id="dsClashSolo">Jouer en solo</button><button id="dsClashLobbies">Lobbies</button><button id="dsClashRanking">Classement</button><button id="dsClashHistory">Historique</button></div><div class="clash-home-secondary"><button id="dsClashFriends">Créer un lobby</button><button id="dsClashDaily">Défi du jour</button></div>',blockArt('green'))}<p id="dsClashHomeScore" class="clash-home-score" role="status">Chargement de ton record…</p><div id="dsArcadeLobbyRoot"></div></div>`;
    queueMicrotask(()=>window.DocSpaceArcade?.mountLobbyBrowser());refresh();
  }
  const originalNav=window.renderNavigation;
  window.renderNavigation=function(){
    originalNav();const root=$('nav-list');
    if(state.view==='dms')return;
    const favs=favorites().filter(n=>state.channels.some(c=>c.name===n)),closed=read('collapsed',{});
    const hidden=new Set(['random','aide','arcade docspace','youtube']),groups=new Map();
    state.channels.filter(c=>!hidden.has(nameKey(c.name))).forEach(c=>{const cat=c.category||'Discussions';if(!groups.has(cat))groups.set(cat,[]);groups.get(cat).push(c);});
    const orderedGroups=[...groups].sort((a,b)=>(state.categories||[]).indexOf(a[0])-(state.categories||[]).indexOf(b[0]));
    const channel=c=>`<div class="hub-nav-channel"><button class="nav-item ${state.view==='channels'&&state.channel===c.name?'active':''}" data-channel="${esc(c.name)}"><span class="hash">${esc(c.icon||'#')}</span><span>${esc(c.name)}</span></button><button class="hub-nav-star" data-hub-favorite="${esc(c.name)}" title="${favs.includes(c.name)?'Retirer des favoris':'Ajouter aux favoris'}" aria-label="${favs.includes(c.name)?'Retirer':'Ajouter'} ${esc(c.name)} des favoris" aria-pressed="${favs.includes(c.name)}">${favs.includes(c.name)?'★':'☆'}</button></div>`;
    root.innerHTML=`<button class="nav-item hub-home-nav ${state.view==='home'?'active':''}" data-view="home">${icon('home')}<span>Accueil</span></button><div class="hub-nav-divider"></div><details class="hub-nav-group" data-hub-group="Favoris" ${closed.Favoris?'':'open'}><summary>Favoris <span>★</span></summary>${favs.length?favs.map(n=>channel(state.channels.find(c=>c.name===n))).join(''):'<small class="hub-favorite-hint">Une étoile pour tes salons préférés.</small>'}</details>${orderedGroups.map(([category,channels])=>`<details class="hub-nav-group" data-hub-group="${esc(category)}" ${closed[category]?'':'open'}><summary>${esc(category)}</summary>${channels.map(channel).join('')}</details>`).join('')}<div class="hub-nav-divider"></div><button class="nav-item ${state.view==='discover'?'active':''}" data-view="discover">${icon('game')}<span>Découvrir</span><span>↗</span></button><button class="nav-item ${state.view==='arcade'?'active':''}" data-view="arcade">${icon('game')}<span>Arcade</span></button>`;
    window.DocSpaceFeatures?.refreshNavigationBadges();
    root.querySelectorAll('details').forEach(details=>details.addEventListener('toggle',()=>{const values=read('collapsed',{});values[details.dataset.hubGroup]=!details.open;save('collapsed',values);}));
  };
  function openFile(item){
    const a=item?.attachment,url=safeFile(a?.path);if(!url)return toast('Ce fichier est indisponible.');
    let dialog=$('hub-file-preview');if(!dialog){dialog=document.createElement('dialog');dialog.id='hub-file-preview';dialog.innerHTML='<header><h2 id="hub-file-title"></h2><button data-hub-close-file aria-label="Fermer">×</button></header><div id="hub-file-body"></div>';document.body.append(dialog);}
    $('hub-file-title').textContent=a.originalname||'Fichier';
    const media=/\.(png|jpe?g|webp|gif|avif)$/i.test(url)?`<img src="${esc(url)}" alt="${esc(a.originalname)}">`:/\.pdf$/i.test(url)?`<iframe src="${esc(url)}" title="${esc(a.originalname)}"></iframe>`:/\.(mp4|webm)$/i.test(url)?`<video controls src="${esc(url)}"></video>`:/\.(mp3|ogg|wav|m4a)$/i.test(url)?`<audio controls src="${esc(url)}"></audio>`:'<p>Tu peux télécharger ce fichier pour l’ouvrir.</p>';
    $('hub-file-body').innerHTML=media+`<a class="hub-download" href="${esc(url)}" download="${esc(a.originalname||'fichier')}">${icon('download')} Télécharger</a>`;dialog.showModal();
  }
  function movieDialog(){
    let dialog=$('hub-movies');if(!dialog){dialog=document.createElement('dialog');dialog.id='hub-movies';dialog.innerHTML='<header><div><span class="hub-eyebrow">LE CATALOGUE</span><h2>Films & séries</h2></div><button data-hub-close-movies aria-label="Fermer">×</button></header><div class="hub-movie-tabs"><button data-hub-movie-tab="search" class="active">Explorer</button><button data-hub-movie-tab="saved">À voir</button><button data-hub-movie-tab="watch">Regarder ici</button></div><form id="hub-movie-form"><label for="hub-movie-query">Que veux-tu regarder ?</label><div><input id="hub-movie-query" required minlength="2" maxlength="70" placeholder="Un film, une série…"><button class="primary">Rechercher</button></div></form><div id="hub-movie-results" aria-live="polite"></div><small class="hub-tmdb-credit">Ce produit utilise l’API TMDB mais n’est ni approuvé ni certifié par TMDB.</small>';document.body.append(dialog);}
    dialog.showModal();$('hub-movie-query').focus();
  }
  let movieResults=[],movieTab='search',movieSequence=0;
  const savedMovies=()=>{const value=read('movies',[]);return Array.isArray(value)?value.slice(0,80):[];};
  function paintMovies(){
    const rows=movieTab==='saved'?savedMovies():movieResults;
    $('hub-movie-form').hidden=movieTab!=='search';
    document.querySelectorAll('[data-hub-movie-tab]').forEach(b=>b.classList.toggle('active',b.dataset.hubMovieTab===movieTab));
    if(movieTab==='watch'){window.DocSpaceCinema?.selection();return;}
    $('hub-movie-results').innerHTML=rows.map((m,i)=>`<article class="hub-movie-card">${/^https:\/\/image\.tmdb\.org\//.test(m.poster||'')?`<img src="${esc(m.poster)}" loading="lazy" alt="Affiche de ${esc(m.title)}">`:'<div class="hub-no-poster">▤</div>'}<div><small>${m.kind==='tv'?'SÉRIE':'FILM'} · ${esc(m.year||'—')}</small><h3>${esc(m.title)}</h3><p>${esc(m.overview||'Description indisponible.')}</p><button data-cinema-film="${i}" class="primary">Voir les lectures</button><button data-hub-save-movie="${i}" aria-pressed="${savedMovies().some(s=>s.id===m.id&&s.kind===m.kind)}">${savedMovies().some(s=>s.id===m.id&&s.kind===m.kind)?'✓ Dans ma liste':'＋ À voir'}</button></div></article>`).join('')||(movieTab==='saved'?empty('Ta prochaine soirée commence ici.','Ajoute des films ou des séries à ta liste « À voir ».'):empty('Trouve quelque chose à regarder.','Recherche un titre pour découvrir sa fiche.'));
  }
  document.addEventListener('submit',async e=>{
    if(e.target.id!=='hub-movie-form')return;e.preventDefault();
    const sequence=++movieSequence,owner=nameKey(state.me?.username),q=$('hub-movie-query').value.trim();if(q.length<2)return;
    $('hub-movie-results').textContent='Recherche…';
    try{const response=await fetch('/api/tmdb/search?q='+encodeURIComponent(q),{cache:'no-store'}),r=await response.json();
      if(sequence!==movieSequence||owner!==nameKey(state.me?.username)||!$('hub-movies')?.open||movieTab!=='search')return;
      if(!response.ok||!r.configured){$('hub-movie-results').textContent=r.error||r.message||'La recherche est indisponible.';return;}
      movieResults=r.results||[];paintMovies();if(!movieResults.length)$('hub-movie-results').textContent='Aucun résultat pour cette recherche.';
    }catch{if(sequence===movieSequence&&$('hub-movies')?.open)$('hub-movie-results').textContent='La recherche est temporairement indisponible.';}
  });
  document.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.hasAttribute('data-hub-refresh'))refresh();
    if(b.hasAttribute('data-hub-members')){$('members').classList.add('open');$('member-search')?.focus();}
    if(b.dataset.hubFavorite){const current=favorites(),name=b.dataset.hubFavorite;save('favorites',current.includes(name)?current.filter(n=>n!==name):[...current,name]);window.renderNavigation();refreshWidgets();}
    if(b.dataset.hubGameFav){const current=gameFavorites(),game=b.dataset.hubGameFav;save('games',current.includes(game)?current.filter(g=>g!==game):[...current,game]);refreshWidgets();}
    if(b.dataset.hubJoin){D.navigate('arcade');window.DocSpaceArcade?.joinLobby(b.dataset.hubJoin);}
    if(b.hasAttribute('data-hub-message')){const m=snapshot.recentMessages[Number(b.dataset.hubMessage)];if(m)window.DocSpaceFeatures?.openMessage(m);}
    if(b.hasAttribute('data-hub-file'))openFile(snapshot.recentFiles[Number(b.dataset.hubFile)]);
    if(b.hasAttribute('data-hub-close-file'))$('hub-file-preview').close();
    if(b.hasAttribute('data-hub-movies')){movieTab='search';movieDialog();paintMovies();}
    if(b.hasAttribute('data-hub-close-movies')){$('hub-movies').close();movieSequence++;}
    if(b.dataset.hubMovieTab){movieTab=b.dataset.hubMovieTab;movieSequence++;paintMovies();}
    if(b.hasAttribute('data-hub-save-movie')){const m=(movieTab==='saved'?savedMovies():movieResults)[Number(b.dataset.hubSaveMovie)];if(!m)return;const rows=savedMovies();save('movies',rows.some(x=>x.id===m.id&&x.kind===m.kind)?rows.filter(x=>x.id!==m.id||x.kind!==m.kind):[m,...rows].slice(0,80));paintMovies();}
  });
  for(const event of ['users_update','dm_conversations','friends_list'])socket.on(event,refreshWidgets);
  for(const event of ['arcade_lobbies_changed','new_message','voice_participants_update'])socket.on(event,()=>{clearTimeout(debounce);debounce=setTimeout(refresh,300);});
  window.addEventListener('docspace:unread',refreshWidgets);
  window.addEventListener('docspace:navigate',e=>{
    document.body.dataset.hubView=e.detail.view;
    if(e.detail.view==='discover')discover();
    if(e.detail.view==='home')home();
    if(e.detail.view==='files'){D.setPage('Mini Drive','Tes fichiers, bien rangés.','▱');window.renderMembers();}
    clearInterval(refreshTimer);if(['home','discover','arcade'].includes(e.detail.view))refreshTimer=setInterval(()=>{if(!document.hidden)refresh();},20000);
    requestAnimationFrame(()=>{$('page').scrollTop=0;});
  });
  window.addEventListener('docspace:connected',()=>{
    if(snapshotOwner!==nameKey(state.me?.username)){snapshot={recentMessages:[],recentFiles:[],lobbies:[],voice:[]};snapshotOwner=nameKey(state.me?.username);}
    window.renderNavigation();if(state.view==='home')home();else if(state.view==='discover')discover();
  });
  window.addEventListener('docspace:logged-out',()=>{clearInterval(refreshTimer);clearTimeout(debounce);snapshot={recentMessages:[],recentFiles:[],lobbies:[],voice:[]};snapshotOwner='';movieResults=[];movieSequence++;$('hub-movies')?.close();$('hub-file-preview')?.close();});
  window.DocSpaceHub={home,discover,refresh,movieAt:i=>(movieTab==='saved'?savedMovies():movieResults)[i]};
  window.renderArcade=arcade;
  if(state.ready){window.renderNavigation();if(state.view==='home')home();if(state.view==='discover')discover();}
})();
