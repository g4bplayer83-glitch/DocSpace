/* DocSpace 3.6.0 — Arcade Classic rework: Tetris Clash, Block Blast, Pulse Pong, Beat Clash, Neon Hockey. MULTI 2–4. */



(() => {



  'use strict';







  const $ = (id) => document.getElementById(id);



  const sock = () => window.DocSpace?.socket || null;



  const me = () => String(window.DocSpace?.state?.me?.username || 'Player');



  const same = (a, b) => String(a || '').toLowerCase() === String(b || '').toLowerCase();



  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));



  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));



  const reduceMotion = () => !!window.DocSpace?.preferences?.motion;







  let boundSocket = null;



  let gameEvents = new AbortController();



  let recovering = false;



  let activeGame = '';



  let minimized = false;



  let restoringFromMini = false;



  let miniPausedTetris = false;



  let arcadeProfile = null;



  let arcadeProfileOwner = '';



  let arcadeProfilePending = false;



  let arcadeProfileRetries = 0;



  let arcadeProfileRetryTimer = 0;



  let arcadeProfileLoadedAt = 0;



  let arcadeLeaderboard = [];



  let arcadeLeaderboardGame = 'tetris-score';



  let leaderboardStatus = 'loading', leaderboardRequest = 0;



  let arcadeActivity = [];



  let lastMatchResultId = '';



  let lastMatchPayload = null;



  let spectateTimer = 0;



  let spectateCode = '';







  const ARCADE_CATALOG = Object.freeze({



    tetris:{label:'Tetris Clash',icon:'▦',defaultMode:'classic',modes:[['expanded','Grand format'],['classic','Classique'],['chaos','Chaos+'],['sprint','Sprint 40 lignes']]},



  });



  const launchSettings = Object.create(null);



  let activeLobbyCode = '';



  let lobbyRows = [];



  const resumeKey = 'docspace.arcadeResume';



  const defaultSettings = game => ({game,mode:ARCADE_CATALOG[game]?.defaultMode||'classic',maxPlayers:4,startPlayers:2,visibility:'public',bonuses:true,ranked:false});



  function normalizedClientSettings(game, raw={}) {



    const meta=ARCADE_CATALOG[game]||ARCADE_CATALOG.tetris,allowed=meta.modes.map(m=>m[0]);



    const mode=allowed.includes(String(raw.mode||''))?String(raw.mode):meta.defaultMode;



    let maxPlayers=clamp(Math.floor(Number(raw.maxPlayers)||4),2,4);if(game==='pong'&&mode==='teams')maxPlayers=4;



    let startPlayers=clamp(Math.floor(Number(raw.startPlayers)||2),2,maxPlayers);if(game==='pong'&&mode==='teams')startPlayers=4;



    const ranked=raw.ranked===true;



    return {game,mode,maxPlayers,startPlayers,visibility:raw.visibility==='private'?'private':'public',bonuses:ranked?false:raw.bonuses!==false,ranked};



  }



  const setLaunchSettings=(game,settings)=>{launchSettings[game]=normalizedClientSettings(game,settings||{});return launchSettings[game];};



  const gameSettings=game=>launchSettings[game]||defaultSettings(game);



  const saveResume = (game, code) => { try { sessionStorage.setItem(resumeKey, JSON.stringify({game, code, settings:gameSettings(game), lobbyCode:activeLobbyCode||''})); } catch {} };



  const loadResume = () => { try { return JSON.parse(sessionStorage.getItem(resumeKey) || 'null'); } catch { return null; } };



  const clearResume = () => { try { sessionStorage.removeItem(resumeKey); } catch {} };







  function stageTop(title, extra = '') {



    return `<div class="ds-game-topbar"><button class="ds-game-btn" data-back>← Arcade</button><h2>${title}</h2><div class="grow"></div>${extra}</div>`;



  }











  const clashDay=()=>new Date().toISOString().slice(0,10);



  function modeLabel(game,mode){if(game==='tetris'&&String(mode).startsWith('daily-'))return 'Défi du jour';return ARCADE_CATALOG[game]?.modes.find(m=>m[0]===mode)?.[1]||mode||'Classique';}



  function lobbyModeOptions(game,includeAll=false){



    if(!game||game==='all'){



      const labels=new Map();Object.values(ARCADE_CATALOG).forEach(g=>g.modes.forEach(([id,label])=>{if(!labels.has(id))labels.set(id,label);}));



      return `${includeAll?'<option value="all">Tous les modes</option>':''}${[...labels].map(([id,label])=>`<option value="${esc(id)}">${esc(label)}</option>`).join('')}`;



    }



    return `${includeAll?'<option value="all">Tous les modes</option>':''}${ARCADE_CATALOG[game].modes.map(([id,label])=>`<option value="${id}">${esc(label)}</option>`).join('')}`;



  }



  function renderLobbyRows(){



    const root=$('dsLobbyList');if(!root)return;



    if(!lobbyRows.length){root.innerHTML='<div class="ds-lobby-empty"><strong>Aucun lobby public pour ces filtres.</strong><span>Crée-en un ou rejoins un code privé.</span></div>';return;}



    root.innerHTML=lobbyRows.map(l=>{



      const meta=ARCADE_CATALOG[l.game]||{},players=(l.players||[]).slice(0,4);



      return `<article class="ds-lobby-card ${l.open?'':'full'}">



        <div class="ds-lobby-card-icon">${meta.icon||'✦'}</div>



        <div class="ds-lobby-card-main"><div><strong>${esc(meta.label||l.game)}</strong><span>${esc(modeLabel(l.game,l.mode))}</span></div>



          <small>Hôte : ${esc(l.host||'—')} · ${l.playerCount||0}/${l.maxPlayers||4} joueurs · départ à ${l.startPlayers||2} ${l.ranked?'· RANKED':(l.bonuses===false?'· sans bonus':'· bonus actifs')}</small>



          <div class="ds-lobby-players">${players.map(n=>`<i>${esc(String(n).slice(0,2).toUpperCase())}</i>`).join('')}</div>



        </div>



        <div class="ds-lobby-code">${esc(l.code)}</div>



        <div class="ds-lobby-card-actions"><button type="button" class="ds-game-btn" data-lobby-watch="${esc(l.code)}" ${l.playerCount?'':'disabled'}>Regarder</button><button type="button" class="ds-game-btn ${l.open?'primary':''}" data-lobby-join="${esc(l.code)}" ${l.open?'':'disabled'}>${l.open?'Rejoindre':'Complet'}</button></div>



      </article>`;



    }).join('');



    root.querySelectorAll('[data-lobby-join]').forEach(b=>b.onclick=()=>joinArcadeLobby(b.dataset.lobbyJoin));



    root.querySelectorAll('[data-lobby-watch]').forEach(b=>b.onclick=()=>openLobbySpectator(b.dataset.lobbyWatch));



  }



  function requestLobbyList(){



    const root=$('dsArcadeLobbyRoot'),s=sock();if(!root||!s?.connected)return;



    const game=$('dsLobbyFilterGame')?.value||'all',mode=$('dsLobbyFilterMode')?.value||'all',openOnly=$('dsLobbyOpenOnly')?.checked!==false,maxPlayers=$('dsLobbyFilterMax')?.value||0,bonuses=$('dsLobbyFilterBonuses')?.value||'all',ranked=$('dsLobbyFilterRanked')?.value||'all';



    s.timeout(5000).emit('arcade_lobby_list',{game,mode,openOnly,maxPlayers,bonuses,ranked},(error,r)=>{



      if(error||!r?.success)return;



      lobbyRows=Array.isArray(r.lobbies)?r.lobbies.filter(lobby=>lobby.game==='tetris'):[];renderLobbyRows();



    });



  }



  function renderLobbySpectator(data){



    const body=$('dsSpectateBody'),title=$('dsSpectateTitle');if(!body)return;const lobby=data?.lobby,state=data?.state;if(!lobby||!state){body.innerHTML='<p class="ds-progress-copy">Cette partie n’est plus disponible.</p>';return;}



    const meta=ARCADE_CATALOG[lobby.game]||{},phase={waiting:'En attente',countdown:'Départ imminent',playing:'En cours',reconnecting:'Reconnexion',finished:'Terminée','round-end':'Fin de manche'}[state.phase]||state.phase||'En attente';



    if(title)title.textContent=`${meta.icon||'✦'} ${meta.label||lobby.game} · Spectateur`;



    const players=(state.players||[]).slice().sort((a,b)=>(b.score||0)-(a.score||0));



    body.innerHTML=`<div class="ds-spectate-summary"><div><span>${esc(modeLabel(lobby.game,lobby.mode))}</span><strong>${esc(phase)}</strong></div><div><span>Lobby</span><strong>${esc(lobby.code)}</strong></div><div><span>Joueurs</span><strong>${players.length}/${lobby.maxPlayers||4}</strong></div></div><div class="ds-spectate-scoreboard">${players.length?players.map((p,i)=>`<article class="${p.connected===false?'offline':''}"><b>#${i+1}</b><span><strong>${esc(p.username)}</strong><small>${p.connected===false?'reconnexion…':lobby.game==='tetris'?`${p.lines||0} lignes · niv. ${p.level||1}`:lobby.game==='rhythm'?`combo ${p.combo||0} · ${p.perfect||0} PERFECT`:lobby.game==='blockblast'?`combo ${p.combo||0}${p.over?' · éliminé':''}`:lobby.game==='pong'?`équipe ${Number(p.side)===0?'gauche':'droite'}`:'en jeu'}</small></span><em>${p.score||0}</em></article>`).join(''):'<p>Aucun joueur dans la manche.</p>'}</div><p class="ds-spectate-note">Vue spectateur légère : scores et état de la manche sont actualisés sans prendre de place joueur.</p>`;



  }



  function pollLobbySpectator(){if(!spectateCode||$('dsSpectateModal')?.hidden)return;const s=sock();if(!s?.connected)return;s.timeout(4000).emit('arcade_lobby_spectate',{code:spectateCode},(error,r)=>{if(error||!r?.success){closeLobbySpectator();return;}renderLobbySpectator(r);});}



  function openLobbySpectator(code){const modal=$('dsSpectateModal');if(!modal)return;spectateCode=String(code||'').toUpperCase();modal.hidden=false;document.body.classList.add('ds-lobby-modal-open');pollLobbySpectator();clearInterval(spectateTimer);spectateTimer=setInterval(pollLobbySpectator,900);}



  function closeLobbySpectator(){clearInterval(spectateTimer);spectateTimer=0;spectateCode='';const modal=$('dsSpectateModal');if(modal){modal.hidden=true;modal._returnFocus?.focus?.({preventScroll:true});}document.body.classList.remove('ds-lobby-modal-open');}







  function launchArcadeLobby(lobby,settings){



    if(lobby?.game!=='tetris'||!lobby?.code)return window.DocSpace?.toast?.('Ce lobby ne correspond pas à Tetris Clash.');



    activeLobbyCode=lobby.code;



    setLaunchSettings(lobby.game,settings||lobby);



    window.DocSpaceArcade?.startOnline?.(lobby.game,lobby.code,gameSettings(lobby.game));



  }



  function joinArcadeLobby(code){



    const s=sock();if(!s?.connected)return window.DocSpace?.toast?.('Connexion requise.');



    s.timeout(7000).emit('arcade_lobby_join',{code},(error,r)=>{



      if(error||!r?.success)return window.DocSpace?.toast?.(r?.message||'Impossible de rejoindre ce lobby.');



      launchArcadeLobby(r.lobby,r.settings||r.lobby);



    });



  }



  function leaveArcadeLobby(){



    if(!activeLobbyCode)return;



    const code=activeLobbyCode;activeLobbyCode='';



    if(sock()?.connected)sock().emit('arcade_lobby_leave',{code});



  }







  function profileGameLabel(game){return ARCADE_CATALOG[game]?.label||game||'Arcade';}



  function profileXpPercent(p){if(!p)return 0;const span=Math.max(1,(p.nextLevelXp||1)-(p.levelStartXp||0));return clamp(((p.xp-(p.levelStartXp||0))/span)*100,0,100);}



  function requestArcadeProfile(done,force=false){



    const s=sock(), owner=me().toLowerCase();



    if(!s?.connected || !window.DocSpace?.state?.ready)return;



    if(arcadeProfileOwner !== owner){arcadeProfile=null;arcadeActivity=[];arcadeProfileOwner=owner;arcadeProfileLoadedAt=0;arcadeProfilePending=false;arcadeProfileRetries=0;clearTimeout(arcadeProfileRetryTimer);}



    if(arcadeProfile && !force && Date.now()-arcadeProfileLoadedAt<45000){if(typeof done==='function')done(arcadeProfile);renderArcadeProgression();return;}



    if(arcadeProfilePending)return;



    arcadeProfilePending=true;



    s.timeout(6000).emit('arcade_profile_get',{},(error,r)=>{



      arcadeProfilePending=false;



      if(error||!r?.success||!r.profile||me().toLowerCase()!==owner){



        if(me().toLowerCase()===owner && arcadeProfileRetries < 4){



          arcadeProfileRetries++; clearTimeout(arcadeProfileRetryTimer);



          arcadeProfileRetryTimer=setTimeout(()=>requestArcadeProfile(undefined,true),1500 * arcadeProfileRetries);



        }



        return;



      }



      arcadeProfileRetries=0;clearTimeout(arcadeProfileRetryTimer);



      arcadeProfile=r.profile;arcadeProfileLoadedAt=Date.now();



      if(Array.isArray(r.activity))arcadeActivity=r.activity;



      renderArcadeProgression();



      window.dispatchEvent(new CustomEvent('docspace:arcade-profile',{detail:{profile:arcadeProfile}}));



      if(typeof done==='function')done(r.profile);



    });



  }



  function requestArcadeActivity(){const s=sock();if(!s?.connected)return;s.timeout(5000).emit('arcade_activity_feed',{},(error,r)=>{if(error||!r?.success)return;arcadeActivity=Array.isArray(r.rows)?r.rows:[];renderArcadeProgression();});}



  function requestArcadeLeaderboard(game=arcadeLeaderboardGame,done){



    const socket=sock(), request=++leaderboardRequest;



    arcadeLeaderboardGame=game;



    arcadeLeaderboard=[];



    leaderboardStatus=socket?.connected?'loading':'error';



    if($('dsProgressModal')?.dataset.tab==='leaderboard')renderProgressModal('leaderboard');



    if(!socket?.connected)return;



    socket.timeout(6000).emit('arcade_leaderboard',{game},(error,result)=>{



      if(request!==leaderboardRequest)return;



      leaderboardStatus=error||!result?.success?'error':'ready';



      arcadeLeaderboard=Array.isArray(result?.rows)?result.rows:[];



      if(typeof done==='function')done(arcadeLeaderboard);



      if(!$('dsProgressModal')?.hidden&&$('dsProgressModal')?.dataset.tab==='leaderboard')renderProgressModal('leaderboard');



    });



  }



  function progressionSummaryHtml(){



    const p=arcadeProfile;if(!p)return `<div class="ds-progression-loading">Chargement de ton profil Arcade…</div>`;



    const dailyDone=(p.daily||[]).filter(x=>x.done).length,achDone=(p.achievements||[]).filter(x=>x.unlockedAt).length,pct=profileXpPercent(p),rank=p.bestRank||{};



    const activity=arcadeActivity.filter(result=>result.game==='tetris').slice(0,4);



    return `<div class="ds-progression-head"><div class="ds-progression-level"><b>${p.level}</b><span><strong>Niveau Arcade ${p.level}</strong><small>${esc(p.title||'Joueur Arcade')}</small></span></div><div class="ds-progression-xp"><div><span>${p.xp} XP</span><span>${Math.max(0,(p.nextLevelXp||p.xp)-p.xp)} avant niveau ${p.level+1}</span></div><i><b style="width:${pct}%"></b></i></div><div class="ds-progression-rank"><small>MEILLEUR RANG</small><strong>${esc(rank.tier||'Argent')} · ${rank.rating||1000}</strong><span>${esc(rank.label||'Tetris Clash')}</span></div></div>



    <div class="ds-progression-actions"><button type="button" data-progress-tab="profile"><b>${p.totals?.played||0}</b><span>Parties</span></button><button type="button" data-progress-tab="daily"><b>${dailyDone}/3</b><span>Défis</span></button><button type="button" data-progress-tab="achievements"><b>${achDone}</b><span>Succès</span></button><button type="button" data-progress-tab="leaderboard"><b>⌁</b><span>Classements</span></button><button type="button" data-progress-tab="history"><b>↺</b><span>Historique</span></button><button type="button" data-progress-tab="presets"><b>▣</b><span>Presets</span></button></div>



    <div class="ds-arcade-activity"><strong>Activité Arcade</strong><div>${activity.length?activity.map(a=>`<span><b>${esc(a.username)}</b> ${a.won?'a gagné':a.draw?'a terminé':'a joué'} sur ${esc(profileGameLabel(a.game))}${a.ranked?' <i>RANKED</i>':''}<small>${new Date(a.at).toLocaleString('fr-FR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}</small></span>`).join(''):'<span><small>Les résultats récents du serveur apparaîtront ici.</small></span>'}</div></div>`;



  }



  function renderArcadeProgression(){



    const summary=$('dsClashHomeScore');



    if(summary&&arcadeProfile){



      const score=Number(arcadeProfile.stats?.tetris?.bestScore)||0;



      summary.textContent='Ton record · '+score.toLocaleString('fr-FR')+' pts';



      if(summary.dataset.rank)summary.textContent+=' · Classement global #'+summary.dataset.rank;



    }



    const root=$('dsArcadeProgression');if(!root)return;root.innerHTML=progressionSummaryHtml();root.querySelectorAll('[data-progress-tab]').forEach(b=>b.onclick=()=>openProgressModal(b.dataset.progressTab));



  }



  function openProgressModal(tab='profile'){



    const modal=$('dsProgressModal');if(!modal)return;modal._returnFocus=document.activeElement;modal.hidden=false;modal.dataset.tab=tab;document.body.classList.add('ds-lobby-modal-open');renderProgressModal(tab);



    if(tab==='leaderboard')requestArcadeLeaderboard(arcadeLeaderboardGame);



  }



  function closeProgressModal(){const modal=$('dsProgressModal');if(modal){modal.hidden=true;modal._returnFocus?.focus?.({preventScroll:true});}document.body.classList.remove('ds-lobby-modal-open');}



  function gameStatCards(p){return Object.entries(ARCADE_CATALOG).filter(([,m])=>!m.solo).map(([g,m])=>{const st=p.stats?.[g]||{};return `<article class="ds-progress-game"><div><b>${m.icon}</b><span><strong>${esc(m.label)}</strong><small>${st.played||0} parties · ${st.wins||0} victoires</small></span></div><dl><div><dt>Rating</dt><dd>${st.rating||1000}</dd></div><div><dt>Record</dt><dd>${st.bestScore||0}</dd></div><div><dt>Combo</dt><dd>${st.bestCombo||0}</dd></div></dl></article>`;}).join('');}



  function renderProgressModal(tab=$('dsProgressModal')?.dataset.tab||'profile'){



    const modal=$('dsProgressModal'),body=$('dsProgressModalBody'),title=$('dsProgressModalTitle');if(!modal||!body)return;modal.dataset.tab=tab;const p=arcadeProfile;



    const names={profile:'Profil Arcade',daily:'Défis quotidiens',achievements:'Succès',leaderboard:'Classements',history:'Historique des parties',presets:'Presets de lobby'};if(title)title.textContent=names[tab]||'Arcade';



    if(!p&&tab!=='leaderboard'){body.innerHTML='<div class="ds-progression-loading">Profil en cours de chargement…</div>';requestArcadeProfile(()=>renderProgressModal(tab));return;}



    if(tab==='profile'){const titleOptions=(p.titles||[p.title]).map(t=>`<option value="${esc(t)}" ${(p.title===t)?'selected':''}>${esc(t)}</option>`).join('');body.innerHTML=`<div class="ds-progress-profile-hero"><b>${p.level}</b><div><span>NIVEAU ARCADE</span><h3>${esc(p.title)}</h3><p>${p.xp} XP · ${p.totals?.wins||0} victoires sur ${p.totals?.played||0} parties</p></div><strong>${esc(p.bestRank?.tier||'Argent')} ${p.bestRank?.rating||1000}</strong></div><div class="ds-title-picker"><label for="dsArcadeTitleSelect">Titre affiché</label><select id="dsArcadeTitleSelect">${titleOptions}</select><small>De nouveaux titres se débloquent avec les niveaux et certains succès.</small></div><div class="ds-progress-games">${gameStatCards(p)}</div>`;const titleSel=$('dsArcadeTitleSelect');if(titleSel)titleSel.onchange=()=>setArcadeTitle(titleSel.value);}



    if(tab==='daily'){const cards=list=>(list||[]).map(d=>`<article class="${d.done?'done':''}"><i>${d.done?'✓':'○'}</i><div><strong>${esc(d.label)}</strong><small>${esc(d.desc)}</small><span><b style="width:${clamp((d.progress/d.target)*100,0,100)}%"></b></span></div><em>${Math.min(d.target,d.progress||0)}/${d.target}<br>+${d.xp} XP</em></article>`).join('');body.innerHTML=`<p class="ds-progress-copy">Les objectifs se valident automatiquement à la fin des parties et donnent de l’XP Arcade.</p><h4 class="ds-progress-subtitle">Aujourd’hui</h4><div class="ds-progress-list">${cards(p.daily)}</div><h4 class="ds-progress-subtitle">Cette semaine</h4><div class="ds-progress-list weekly">${cards(p.weekly)}</div>`;}



    if(tab==='achievements'){body.innerHTML=`<div class="ds-progress-achievements">${(p.achievements||[]).map(a=>`<article class="${a.unlockedAt?'unlocked':''}"><b>${a.unlockedAt?'★':'☆'}</b><div><strong>${esc(a.label)}</strong><small>${esc(a.desc)}</small></div><em>+${a.xp} XP</em></article>`).join('')}</div>`;}



    if(tab==='leaderboard'){



      const metrics=[['tetris-score','Meilleur score · tous modes'],['tetris-total','Points cumulés'],['tetris','Rating classé'],['tetris-daily','Défi du jour'],...ARCADE_CATALOG.tetris.modes.map(([id,label])=>['tetris-mode-'+id,label])];



      const own=arcadeLeaderboard.find(row=>same(row.username,me()));



      const options=metrics.map(([id,name])=>`<option value="${id}" ${arcadeLeaderboardGame===id?'selected':''}>${name}</option>`).join('');



      const rows=arcadeLeaderboard.map(row=>`<div class="${same(row.username,me())?'me':''}"><b>#${Number(row.rank)}</b><strong>${esc(row.username)}</strong><span>${Number(row.played)||0} parties</span><em>${Number(row.value).toLocaleString('fr-FR')}</em></div>`).join('');



      const empty=leaderboardStatus==='loading'?'Chargement du classement…':leaderboardStatus==='error'?'Classement indisponible.':'Aucun score enregistré.';



      body.innerHTML=`<div class="ds-progress-leader-head"><select aria-label="Type de classement" id="dsRankGame">${options}</select><button class="ds-game-btn" id="dsRankRefresh">Actualiser</button></div>${own?`<p class="clash-rank-self">Ta position · #${Number(own.rank)} · ${Number(own.value).toLocaleString('fr-FR')}</p>`: ''}<div class="ds-rank-table">${rows||`<p role="status">${empty}</p>`}</div>`;



      $('dsRankGame').onchange=(event)=>requestArcadeLeaderboard(event.target.value);



      $('dsRankRefresh').onclick=()=>requestArcadeLeaderboard();



    }



    if(tab==='history'){body.innerHTML=`<div class="ds-progress-history">${(p.history||[]).length?(p.history||[]).map(h=>`<article><b>${h.won?'VICTOIRE':h.draw?'ÉGALITÉ':'PARTIE'}</b><div><strong>${esc(profileGameLabel(h.game))} · ${esc(modeLabel(h.game,h.mode))}</strong><small>${new Date(h.at).toLocaleString('fr-FR')} · ${h.score||0} pts${h.ranked?' · Ranked':''}</small></div><span>+${h.xp||0} XP${h.ranked?`<br>${h.ratingDelta>=0?'+':''}${h.ratingDelta||0} rating`:''}</span></article>`).join(''):'<p>Aucune partie enregistrée pour le moment.</p>'}</div>`;}



    if(tab==='presets'){body.innerHTML=`<p class="ds-progress-copy">Enregistre tes réglages préférés depuis la dernière étape du créateur de lobby, puis relance-les ici en un clic.</p><div class="ds-preset-list">${(p.presets||[]).length?(p.presets||[]).map(pr=>`<article><div><b>${ARCADE_CATALOG[pr.game]?.icon||'✦'}</b><span><strong>${esc(pr.name)}</strong><small>${esc(profileGameLabel(pr.game))} · ${esc(modeLabel(pr.game,pr.mode))} · ${pr.maxPlayers} joueurs${pr.ranked?' · Ranked':''}</small></span></div><button type="button" data-preset-play="${esc(pr.id)}">Créer</button><button type="button" data-preset-delete="${esc(pr.id)}">×</button></article>`).join(''):'<p>Tu n’as pas encore de preset.</p>'}</div>`;body.querySelectorAll('[data-preset-play]').forEach(b=>b.onclick=()=>createLobbyFromPreset(b.dataset.presetPlay));body.querySelectorAll('[data-preset-delete]').forEach(b=>b.onclick=()=>deleteArcadePreset(b.dataset.presetDelete));}



  }



  function saveArcadePreset(settings,name){const s=sock();if(!s?.connected)return;const payload={...normalizedClientSettings(settings.game,settings),name:String(name||'Preset').trim().slice(0,32)||'Preset'};s.timeout(6000).emit('arcade_preset_save',payload,(error,r)=>{if(error||!r?.success)return window.DocSpace?.toast?.(r?.message||'Impossible de sauvegarder le preset.');arcadeProfile=r.profile;renderArcadeProgression();window.DocSpace?.toast?.('Preset Arcade sauvegardé.');});}



  function deleteArcadePreset(id){const s=sock();if(!s?.connected)return;s.timeout(6000).emit('arcade_preset_delete',{id},(error,r)=>{if(error||!r?.success)return;arcadeProfile=r.profile;renderArcadeProgression();renderProgressModal('presets');});}



  function setArcadeTitle(title){const s=sock();if(!s?.connected)return;s.timeout(5000).emit('arcade_title_set',{title},(error,r)=>{if(error||!r?.success||!r.profile)return window.DocSpace?.toast?.(r?.message||'Titre indisponible.');arcadeProfile=r.profile;renderArcadeProgression();renderProgressModal('profile');window.DocSpace?.toast?.('Titre Arcade mis à jour.');});}



  function createLobbyFromPreset(id){const p=arcadeProfile?.presets?.find(x=>x.id===id),s=sock();if(!p||!s?.connected)return;s.timeout(7000).emit('arcade_lobby_create',p,(error,r)=>{if(error||!r?.success)return window.DocSpace?.toast?.(r?.message||'Création impossible.');closeProgressModal();launchArcadeLobby(r.lobby,r.lobby);});}



  let scoreInFlight=false;



  const scoreStore=owner=>'docspace.arcade.pending.v1.'+owner;



  function pendingScores(owner){



    try{



      const rows=JSON.parse(localStorage.getItem(scoreStore(owner))||'[]');



      return Array.isArray(rows)?rows.filter(row=>row&&typeof row.requestId==='string'&&row.game).slice(0,100):[];



    }catch{return [];}



  }



  function savePendingScores(owner,rows){



    localStorage.setItem(scoreStore(owner),JSON.stringify(rows));



  }



  function reportSoloResult(data){



    const owner=window.DocSpace?.state?.me?.username?.toLowerCase();



    if(!owner)return;



    const entry={...data,requestId:crypto.randomUUID()};



    try{



      const rows=pendingScores(owner);



      if(rows.length>=100)throw Error('La file des scores est pleine.');



      savePendingScores(owner,[...rows,entry]);



    }catch(error){window.DocSpace?.toast?.('Sauvegarde locale du score impossible : '+error.message);return;}



    window.DocSpace?.toast?.('Score conservé. Enregistrement sur le serveur…');



    flushPendingScores();



  }



  function flushPendingScores(){



    const socket=sock(),state=window.DocSpace?.state,owner=state?.me?.username?.toLowerCase();



    if(scoreInFlight||!owner||!state.ready||!socket?.connected)return;



    const entry=pendingScores(owner)[0];



    if(!entry)return;



    scoreInFlight=true;



    socket.timeout(8000).emit('arcade_solo_result',entry,(error,result)=>{



      scoreInFlight=false;



      if(error||!result?.success||!result.progression){



        if(same(me(),owner))window.DocSpace?.toast?.('Score en attente. Nouvelle tentative automatique.');



        return;



      }



      try{savePendingScores(owner,pendingScores(owner).filter(row=>row.requestId!==entry.requestId));}



      catch{return;}



      if(same(me(),owner)){



        arcadeProfile=result.profile||result.progression.profile;



        showArcadeMatchResult(result.progression);



        renderArcadeProgression();



        window.DocSpace?.toast?.('Score enregistré sur le serveur.');



      }



      setTimeout(flushPendingScores,250);



    });



  }



  window.addEventListener('docspace:connected',flushPendingScores);



  window.addEventListener('online',flushPendingScores);



  setInterval(flushPendingScores,15000);







  function replayLastArcadeMatch(){



    const res=lastMatchPayload?.result;if(!res)return;



    if(minimized)restoreArcade();openGames();openStage(res.game);



    if((res.players||1)>1){



      if(tetrisController.readyNext())statusMsg('Prêt pour la revanche. En attente des autres joueurs.');



      else statusMsg('La manche du lobby est en cours.');



      return;



    }



    if(res.game==='tetris'&&String(res.mode).startsWith('daily-'))return startClashSolo(true);



    const settings=setLaunchSettings(res.game,{...gameSettings(res.game),mode:res.mode||gameSettings(res.game).mode,ranked:false});



    if(res.game==='tetris')startTetris(Date.now(),true,settings);



    if(res.game==='blockblast'){stopBlast(true);setLaunchSettings('blockblast',settings);blastReset(false);}



    if(res.game==='pong'){setLaunchSettings('pong',settings);resetPong();}



    if(res.game==='rhythm'){setLaunchSettings('rhythm',settings);startRhythmSolo();}



    if(res.game==='hockey'){setLaunchSettings('hockey',settings);startHockey('solo');}



  }



  function showArcadeMatchResult(payload){



    const res=payload?.result;if(!res?.id||lastMatchResultId===res.id)return;lastMatchResultId=res.id;lastMatchPayload=payload;arcadeProfile=payload.profile||arcadeProfile;



    let box=$('dsArcadeResult');if(!box){box=document.createElement('div');box.id='dsArcadeResult';box.className='ds-arcade-result-backdrop';document.body.append(box);}



    const unlocked=[...(payload.achievementsUnlocked||[]).map(x=>`★ ${x.label}`),...(payload.dailyCompleted||[]).map(x=>`✓ ${x.label}`),...(payload.weeklyCompleted||[]).map(x=>`◆ ${x.label}`)];



    const bonus=unlocked.length?Math.max(0,(payload.xpGained||0)-(payload.baseXp??payload.xpGained??0)):0;



    const details=res.game==='tetris'? `<div class="clash-result-details"><span>${Number(res.lines)||0} lignes</span><span>Niveau ${Math.floor((Number(res.lines)||0)/10)+1}</span><span>Partie +${Number(payload.baseXp??payload.xpGained)||0} XP</span>${bonus?`<span>Quêtes et succès +${bonus} XP</span>`:''}</div>`:'';



    const standings=Array.isArray(payload.standings)?payload.standings:[];



    const podium=standings.length>1?`<div class="ds-result-podium">${standings.slice(0,4).map(s=>`<div class="${same(s.username,me())?'me':''}"><b>#${s.placement}</b><strong>${esc(s.username)}</strong><span>${s.score||0} pts</span></div>`).join('')}</div>`:'';



    box.innerHTML=`<section class="ds-arcade-result"><span class="eyebrow">FIN DE PARTIE</span><h2>${res.won?'Victoire !':res.draw?'Partie terminée':'Résultats'}</h2><p>${esc(profileGameLabel(res.game))} · ${esc(modeLabel(res.game,res.mode))}${res.ranked?' · Ranked':''}${res.players>1?` · #${res.placement}/${res.players}`:''}</p>${podium}<div class="ds-result-score"><div><b>${res.score||0}</b><span>Score</span></div><div><b>+${payload.xpGained||0}</b><span>XP Arcade</span></div>${res.ranked?`<div><b>${payload.ratingDelta>=0?'+':''}${payload.ratingDelta||0}</b><span>${esc(payload.tier||'Rating')}</span></div>`:''}</div>${details}${payload.levelUp?`<div class="ds-result-levelup">Niveau ${payload.levelAfter} atteint !</div>`:''}${unlocked.length?`<div class="ds-result-unlocks">${unlocked.map(x=>`<span>${esc(x)}</span>`).join('')}</div>`:''}<div class="ds-result-actions"><button type="button" id="dsResultClose">Continuer</button><button type="button" class="primary" id="dsResultRematch">Revanche</button></div></section>`;



    box.hidden=false;$('dsResultClose').onclick=()=>box.hidden=true;$('dsResultRematch').onclick=()=>{box.hidden=true;replayLastArcadeMatch();};renderArcadeProgression();



  }



  function startClashSolo(daily=false){



    openGames();openStage('tetris');stopTetris(true);



    const date=daily?clashDay():null;



    const seed=date?Number(date.replaceAll('-','')):Date.now();



    const config=daily?{...gameSettings('tetris'),mode:'classic',bonuses:false,dailyDate:date}:gameSettings('tetris');



    startTetris(seed,true,config);



    if(daily)statusMsg('Défi du jour · '+date+' · Sans bonus');



  }







  function mountLobbyBrowser(){



    const root=$('dsArcadeLobbyRoot');if(!root)return;bindSocket();



    const games=Object.entries(ARCADE_CATALOG).filter(([,g])=>!g.solo).map(([id,g])=>`<option value="${id}">${g.icon} ${esc(g.label)}</option>`).join('');



    root.innerHTML=`${arcadeEventHTML()}<section class="ds-arcade-progression" id="dsArcadeProgression">${progressionSummaryHtml()}</section><section class="ds-lobby-browser">



      <div class="ds-lobby-heading">



        <div><span class="eyebrow">LOBBIES EN LIGNE</span><h3>Trouve une partie ou crée la tienne</h3><p>Rejoins une partie publique ou saisis le code d’un lobby privé.</p></div>



        <div class="ds-lobby-heading-actions"><button type="button" class="ds-game-btn" id="dsLobbyRefresh">↻ Actualiser</button><button type="button" class="ds-game-btn primary" id="dsLobbyOpenCreator">＋ Créer un lobby</button></div>



      </div>



      <div class="ds-lobby-join-code"><input id="dsLobbyCodeJoin" class="ds-game-input" maxlength="20" placeholder="Tu as un code privé ? Ex. TET-A1B2C3"><button type="button" class="ds-game-btn" id="dsLobbyJoinCode">Rejoindre par code</button></div>



      <div class="ds-lobby-filters">



        <strong>Filtres</strong>



        <select id="dsLobbyFilterGame" hidden>${games}</select>



        <select id="dsLobbyFilterMode"><option value="all">Tous les modes</option></select>



        <select id="dsLobbyFilterMax"><option value="0">Toutes capacités</option><option value="2">2 joueurs</option><option value="3">3 joueurs</option><option value="4">4 joueurs</option></select>



        <select id="dsLobbyFilterBonuses"><option value="all">Bonus : tous</option><option value="on">Bonus actifs</option><option value="off">Sans bonus</option></select>



        <select id="dsLobbyFilterRanked"><option value="all">Type : tous</option><option value="ranked">Ranked</option><option value="normal">Normal</option></select>



        <label class="ds-lobby-check"><input id="dsLobbyOpenOnly" type="checkbox" checked> Places libres</label>



      </div>



      <div id="dsLobbyList" class="ds-lobby-list"><div class="ds-lobby-empty">Chargement des lobbies…</div></div>



      <div class="ds-lobby-wizard-backdrop" id="dsLobbyWizard" hidden>



        <section class="ds-lobby-wizard" role="dialog" aria-modal="true" aria-labelledby="dsLobbyWizardTitle">



          <header class="ds-lobby-wizard-head"><div><span class="eyebrow">CRÉATION DU LOBBY</span><h3 id="dsLobbyWizardTitle">Configure ta partie</h3></div><button type="button" class="ds-lobby-wizard-close" id="dsLobbyWizardClose" aria-label="Fermer">×</button></header>



          <div class="ds-lobby-wizard-progress" id="dsLobbyWizardProgress"></div>



          <div class="ds-lobby-wizard-body" id="dsLobbyWizardBody"></div>



          <footer class="ds-lobby-wizard-foot"><button type="button" class="ds-game-btn" id="dsLobbyWizardBack">← Retour</button><span id="dsLobbyWizardHint"></span><button type="button" class="ds-game-btn primary" id="dsLobbyWizardNext">Continuer →</button></footer>



        </section>



      </div>



      <div class="ds-progress-modal-backdrop" id="dsProgressModal" hidden><section class="ds-progress-modal" role="dialog" aria-modal="true" aria-labelledby="dsProgressModalTitle"><header><div><span class="eyebrow">ARCADE PROGRESSION</span><h3 id="dsProgressModalTitle">Profil Arcade</h3></div><button type="button" id="dsProgressModalClose" aria-label="Fermer">×</button></header><div id="dsProgressModalBody"></div></section></div>



      <div class="ds-progress-modal-backdrop" id="dsSpectateModal" hidden><section class="ds-progress-modal ds-spectate-modal" role="dialog" aria-modal="true"><header><div><span class="eyebrow">MODE SPECTATEUR</span><h3 id="dsSpectateTitle">Partie en direct</h3></div><button type="button" id="dsSpectateClose" aria-label="Fermer">×</button></header><div id="dsSpectateBody"></div></section></div>



    </section>`;







    const summary=$('dsClashHomeScore');



    if(summary){



      $('dsClashSolo').onclick=()=>startClashSolo();



      $('dsClashDaily').onclick=()=>startClashSolo(true);



      $('dsClashFriends').onclick=()=>$('dsLobbyOpenCreator').click();



      $('dsClashRanking').onclick=()=>openProgressModal('leaderboard');

      $('dsClashHistory')?.addEventListener('click',()=>openProgressModal('history'));

      $('dsClashLobbies')?.addEventListener('click',()=>{$('dsLobbyList')?.closest('.ds-lobby-browser')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});$('dsLobbyOpenCreator')?.focus({preventScroll:true});});



      const socket=sock();



      if(socket?.connected)socket.timeout(6000).emit('arcade_leaderboard',{game:'tetris-score'},(error,result)=>{



        if(error||!result?.success||!summary.isConnected)return;



        const row=result.rows?.find(entry=>same(entry.username,me()));



        if(row)summary.dataset.rank=String(row.rank);



        renderArcadeProgression();



      });



    }



    const filterGame=$('dsLobbyFilterGame'),filterMode=$('dsLobbyFilterMode');



    filterGame.onchange=()=>{filterMode.innerHTML=lobbyModeOptions(filterGame.value,true);requestLobbyList();};



    filterMode.innerHTML=lobbyModeOptions("tetris",true);



    filterMode.onchange=requestLobbyList;



    $('dsLobbyFilterMax').onchange=requestLobbyList;$('dsLobbyFilterBonuses').onchange=requestLobbyList;$('dsLobbyFilterRanked').onchange=requestLobbyList;



    $('dsLobbyOpenOnly').onchange=requestLobbyList;



    $('dsLobbyRefresh').onclick=requestLobbyList;



    $('dsLobbyJoinCode').onclick=()=>joinArcadeLobby($('dsLobbyCodeJoin').value.trim().toUpperCase());



    $('dsLobbyCodeJoin').addEventListener('keydown',(e)=>{if(e.key==='Enter')$('dsLobbyJoinCode').click();});







    const wizard=$('dsLobbyWizard'),body=$('dsLobbyWizardBody'),progress=$('dsLobbyWizardProgress'),back=$('dsLobbyWizardBack'),next=$('dsLobbyWizardNext'),hint=$('dsLobbyWizardHint');



    const steps=['Mode','Joueurs','Options','Résumé'];



    const modeHelp={



      expanded:'Terrain plus large et plus haut, pensé pour les longues parties.',classic:'Les règles Tetris les plus simples et lisibles.',chaos:'Formes supplémentaires et partie plus imprévisible.',sprint:'Objectif : atteindre 40 lignes le plus vite possible.',



      battle:'Attaques et bonus contre les autres joueurs.',score:'Le meilleur score gagne, avec moins d\'interférences.',mayhem:'Plus de bonus et de pression entre joueurs.',



      turbo:'Rythme accéléré pour des manches plus courtes.',teams:'Deux équipes de deux joueurs.',



      rush:'Notes plus rapides et séquences plus denses.',endless:'Une manche plus longue pour tenir le combo le plus longtemps possible.',



      hockeyclassic:'Règles équilibrées pour une partie normale.',hockeychaos:'Bonus plus fréquents et partie plus mouvementée.'



    };



    let step=0,draft={game:'',mode:'',maxPlayers:4,startPlayers:2,visibility:'public',bonuses:true,ranked:false};



    const selected=(a,b)=>a===b?' selected':'';



    const syncDraftRules=()=>{



      if(draft.game==='pong'&&draft.mode==='teams'){draft.maxPlayers=4;draft.startPlayers=4;}



      draft.maxPlayers=clamp(Number(draft.maxPlayers)||4,2,4);



      draft.startPlayers=clamp(Number(draft.startPlayers)||2,2,draft.maxPlayers);



      if(draft.ranked)draft.bonuses=false;



    };



    const validStep=()=>step===0?!!draft.game:step===1?!!draft.mode:true;



    function renderProgress(){progress.innerHTML=steps.map((name,index)=>{const i=index+1;return `<div class="ds-lobby-step ${i===step?'active':''} ${i<step?'done':''}"><i>${i<step?'✓':i+1}</i><span>${name}</span></div>`;}).join('');}



    function gameCards(){return Object.entries(ARCADE_CATALOG).filter(([,g])=>!g.solo).map(([id,g])=>`<button type="button" class="ds-lobby-choice${selected(draft.game,id)}" data-wiz-game="${id}"><b>${g.icon}</b><span><strong>${esc(g.label)}</strong><small>${g.modes.length} modes disponibles</small></span><i>›</i></button>`).join('');}



    function modeCards(){const meta=ARCADE_CATALOG[draft.game];if(!meta)return '';return meta.modes.map(([id,label])=>{let key=id;if(draft.game==='hockey'&&id==='classic')key='hockeyclassic';if(draft.game==='hockey'&&id==='chaos')key='hockeychaos';return `<button type="button" class="ds-lobby-choice ds-lobby-mode-choice${selected(draft.mode,id)}" data-wiz-mode="${id}"><span><strong>${esc(label)}</strong><small>${esc(modeHelp[key]||'Une variante différente pour cette partie.')}</small></span><i>✓</i></button>`;}).join('');}



    function numberChoices(kind,current,values,disabled=()=>false){return `<div class="ds-lobby-segment">${values.map(v=>`<button type="button" data-wiz-${kind}="${v}" class="${Number(current)===v?'selected':''}" ${disabled(v)?'disabled':''}>${v}<small>${kind==='max'?'places':'joueurs'}</small></button>`).join('')}</div>`;}



    function renderWizard(){



      syncDraftRules();renderProgress();back.style.visibility=step===1?'hidden':'visible';next.textContent=step===4?'Créer le lobby':'Continuer →';next.disabled=!validStep();hint.textContent='';



      if(step===0){body.innerHTML=`<div class="ds-lobby-wizard-copy"><h4>À quel jeu tu veux jouer ?</h4><p>Choisis d'abord le jeu. Les réglages suivants s'adapteront automatiquement.</p></div><div class="ds-lobby-choice-grid">${gameCards()}</div>`;}



      if(step===1){const meta=ARCADE_CATALOG[draft.game];body.innerHTML=`<div class="ds-lobby-wizard-copy"><button type="button" class="ds-lobby-current-game" disabled>${meta.icon} ${esc(meta.label)}</button><h4>Quel mode de jeu ?</h4><p>Chaque mode peut avoir ses propres règles et contraintes.</p></div><div class="ds-lobby-choice-grid modes">${modeCards()}</div>`;}



      if(step===2){const locked=draft.game==='pong'&&draft.mode==='teams';body.innerHTML=`<div class="ds-lobby-wizard-copy"><h4>Combien de joueurs ?</h4><p>La capacité est le maximum. « Démarrer à » indique combien de joueurs sont nécessaires pour lancer la manche.</p></div><div class="ds-lobby-player-config"><section><span>CAPACITÉ MAXIMALE</span>${numberChoices('max',draft.maxPlayers,[2,3,4],()=>locked)}</section><section><span>DÉMARRER À</span>${numberChoices('start',draft.startPlayers,[2,3,4],v=>locked||v>draft.maxPlayers)}</section></div>${locked?'<div class="ds-lobby-info">Le mode 2v2 utilise obligatoirement 4 joueurs.</div>':''}`;}



      if(step===3){body.innerHTML=`<div class="ds-lobby-wizard-copy"><h4>Derniers réglages</h4><p>Choisis l’accès, les bonus et si la partie compte pour ton rating.</p></div><div class="ds-lobby-option-grid"><button type="button" class="ds-lobby-option${selected(draft.visibility,'public')}" data-wiz-vis="public"><b>🌐</b><span><strong>Lobby public</strong><small>Visible dans la liste des parties.</small></span></button><button type="button" class="ds-lobby-option${selected(draft.visibility,'private')}" data-wiz-vis="private"><b>🔒</b><span><strong>Lobby privé</strong><small>Les joueurs rejoignent avec le code.</small></span></button><button type="button" class="ds-lobby-option wide${draft.ranked?' selected':''}" data-wiz-ranked><b>◆</b><span><strong>Ranked ${draft.ranked?'activé':'désactivé'}</strong><small>${draft.ranked?'Le résultat modifie le rating de chaque joueur. Les bonus sont désactivés pour l’équité.':'Partie normale sans impact sur le rating.'}</small></span><i class="ds-lobby-switch ${draft.ranked?'on':''}"></i></button><button type="button" class="ds-lobby-option wide${draft.bonuses?' selected':''}${draft.ranked?' disabled':''}" data-wiz-bonus ${draft.ranked?'disabled':''}><b>✦</b><span><strong>Bonus ${draft.bonuses?'activés':'désactivés'}</strong><small>${draft.ranked?'Les bonus sont coupés en ranked.':draft.bonuses?'Les bonus propres au mode seront disponibles.':'Partie plus sobre, sans bonus supplémentaires.'}</small></span><i class="ds-lobby-switch ${draft.bonuses?'on':''}"></i></button></div>`;}



      if(step===4){const meta=ARCADE_CATALOG[draft.game];body.innerHTML=`<div class="ds-lobby-wizard-copy"><h4>Ton lobby est prêt</h4><p>Vérifie les réglages puis crée la partie. Tu peux aussi les mémoriser comme preset.</p></div><div class="ds-lobby-summary"><div class="hero"><b>${meta.icon}</b><span><strong>${esc(meta.label)}</strong><small>${esc(modeLabel(draft.game,draft.mode))}</small></span></div><dl><div><dt>Capacité</dt><dd>${draft.maxPlayers} joueurs</dd></div><div><dt>Démarrage</dt><dd>à ${draft.startPlayers}</dd></div><div><dt>Accès</dt><dd>${draft.visibility==='private'?'Privé par code':'Public'}</dd></div><div><dt>Type</dt><dd>${draft.ranked?'Ranked':'Normal'}</dd></div><div><dt>Bonus</dt><dd>${draft.bonuses?'Activés':'Désactivés'}</dd></div></dl></div><div class="ds-preset-save"><input id="dsPresetName" class="ds-game-input" maxlength="32" placeholder="Nom du preset (ex. Tetris entre potes)"><button type="button" class="ds-game-btn" data-save-preset>Enregistrer le preset</button></div>`;}



      body.querySelectorAll('[data-wiz-game]').forEach(el=>el.onclick=()=>{draft.game=el.dataset.wizGame;draft.mode='';renderWizard();});



      body.querySelectorAll('[data-wiz-mode]').forEach(el=>el.onclick=()=>{draft.mode=el.dataset.wizMode;syncDraftRules();renderWizard();});



      body.querySelectorAll('[data-wiz-max]').forEach(el=>el.onclick=()=>{draft.maxPlayers=Number(el.dataset.wizMax);syncDraftRules();renderWizard();});



      body.querySelectorAll('[data-wiz-start]').forEach(el=>el.onclick=()=>{draft.startPlayers=Number(el.dataset.wizStart);syncDraftRules();renderWizard();});



      body.querySelectorAll('[data-wiz-vis]').forEach(el=>el.onclick=()=>{draft.visibility=el.dataset.wizVis;renderWizard();});



      body.querySelector('[data-wiz-ranked]')?.addEventListener('click',()=>{draft.ranked=!draft.ranked;if(draft.ranked)draft.bonuses=false;renderWizard();});



      body.querySelector('[data-wiz-bonus]')?.addEventListener('click',()=>{if(draft.ranked)return;draft.bonuses=!draft.bonuses;renderWizard();});



      body.querySelector('[data-save-preset]')?.addEventListener('click',()=>saveArcadePreset({...draft,game:draft.game},$('dsPresetName')?.value||`${ARCADE_CATALOG[draft.game]?.label||'Arcade'} ${modeLabel(draft.game,draft.mode)}`));



      body.querySelector('[data-wiz-prev]')?.addEventListener('click',()=>{step=0;renderWizard();});



    }



    const closeWizard=()=>{wizard.hidden=true;document.body.classList.remove('ds-lobby-modal-open');};



    const openWizard=()=>{step=1;draft={game:'tetris',mode:'classic',maxPlayers:4,startPlayers:2,visibility:'public',bonuses:true,ranked:false};wizard.hidden=false;document.body.classList.add('ds-lobby-modal-open');renderWizard();setTimeout(()=>$('dsLobbyWizardClose')?.focus(),0);};



    $('dsLobbyOpenCreator').onclick=openWizard;$('dsLobbyWizardClose').onclick=closeWizard;



    wizard.addEventListener('click',(e)=>{if(e.target===wizard)closeWizard();});



    wizard.addEventListener('keydown',(e)=>{if(e.key==='Escape'&&!wizard.hidden)closeWizard();});



    back.onclick=()=>{if(step>1){step--;renderWizard();}};



    next.onclick=()=>{



      if(!validStep())return;



      if(step<4){step++;renderWizard();return;}



      const s=sock();if(!s?.connected)return window.DocSpace?.toast?.('Connexion requise.');



      next.disabled=true;next.textContent='Création…';



      const settings=normalizedClientSettings(draft.game,draft);



      s.timeout(7000).emit('arcade_lobby_create',settings,(error,r)=>{



        next.disabled=false;next.textContent='Créer le lobby';



        if(error||!r?.success)return window.DocSpace?.toast?.(r?.message||'Création du lobby impossible.');



        closeWizard();launchArcadeLobby(r.lobby,settings);



      });



    };



    $('dsProgressModalClose').onclick=closeProgressModal;$('dsProgressModal').addEventListener('click',(e)=>{if(e.target===$('dsProgressModal'))closeProgressModal();});



    $('dsSpectateClose').onclick=closeLobbySpectator;$('dsSpectateModal').addEventListener('click',(e)=>{if(e.target===$('dsSpectateModal'))closeLobbySpectator();});



    requestArcadeProfile();



    requestArcadeActivity();



    requestLobbyList();



  }







  // Halloween Arcade: cosmetic event for this browser only. Never alters competitive XP/rating.



  const halloweenActive = () => new Date().getMonth() === 9;



  const arcadeEventKey = () => {



    const d = new Date();



    const ym = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;



    return `docspace.arcade.halloween.${ym}.${me().toLowerCase().replace(/[^a-z0-9_.-]/g,'_')}`;



  };



  function arcadeEventRead(){



    try {



      const parsed=JSON.parse(localStorage.getItem(arcadeEventKey())||'null');



      return parsed && typeof parsed==='object' && !Array.isArray(parsed)



        ? {games:Array.isArray(parsed.games)?parsed.games.filter(g=>Object.hasOwn(ARCADE_CATALOG,g)):[],lines:clamp(Number(parsed.lines)||0,0,999),starts:clamp(Number(parsed.starts)||0,0,999)}



        : {games:[],lines:0,starts:0};



    } catch {return {games:[],lines:0,starts:0};}



  }



  function arcadeEventUpdate(kind,value){



    if(!halloweenActive()||!window.DocSpace?.state?.me)return;



    const event=arcadeEventRead();



    if(kind==='visit'&&Object.hasOwn(ARCADE_CATALOG,value) && !event.games.includes(value))event.games.push(value);



    if(kind==='lines')event.lines=Math.min(999,event.lines+Math.max(0,Number(value)||0));



    if(kind==='start')event.starts=Math.min(999,event.starts+1);



    try {localStorage.setItem(arcadeEventKey(),JSON.stringify(event));}catch{}



    arcadeEventRefresh();



  }



  function arcadeEventHTML(){



    if(!halloweenActive())return '';



    const e=arcadeEventRead();



    const quests=[['🎮','Première partie',Math.min(e.starts,1),1],['🧩','10 lignes Tetris',Math.min(e.lines,10),10],['🦇','Explorer 2 jeux',Math.min(e.games.length,2),2]];



    const finished=quests.filter(x=>x[2]===x[3]).length;



    return `<section id="dsArcadeHalloween" class="ds374-arcade-halloween" aria-label="Événement Arcade Halloween">



      <div class="ds374-arcade-halloween-head"><div><small>🎃 ÉVÉNEMENT D'OCTOBRE · ARCADE</small><h3>Défis de la nuit <span>${finished}/3</span></h3><p>Joue et explore les jeux pour collectionner des badges. Récompenses cosmétiques, sans modifier le classement.</p></div><span class="ds374-arcade-event-emblem" aria-hidden="true">${finished===3?'🏆':'👻'}</span></div>



      <div class="ds374-arcade-quests">${quests.map(([icon,name,count,target])=>`<div class="${count===target?'done':''}"><span>${icon}</span><strong>${name}</strong><small>${count}/${target} ${count===target?'✓':''}</small><i><b style="width:${Math.round(100*count/target)}%"></b></i></div>`).join('')}</div>



      <footer>${finished===3?'🏅 Badge local débloqué : Chasseur de minuit':'✧ Chaque défi se débloque automatiquement en jouant.'}</footer>



    </section>`;



  }



  function arcadeEventRefresh(){const panel=$('dsArcadeHalloween');if(panel){const holder=document.createElement('div');holder.innerHTML=arcadeEventHTML();panel.replaceWith(holder.firstElementChild);}}







  function ensureHub() {



    if ($('dsArcadeHub')) return;



    gameEvents = new AbortController();



    $('page').replaceChildren();



    const hub = document.createElement('div');



    hub.id = 'dsArcadeHub';



    hub.innerHTML = `<div class="ds-arcade-shell">



      <div class="ds-arcade-stage" id="dsStageTetris"></div>



      <div class="ds-arcade-stage" id="dsStageBlockblast"></div>



      <div class="ds-arcade-stage" id="dsStagePong"></div>



      <div class="ds-arcade-stage" id="dsStageRhythm"></div>



      <div class="ds-arcade-stage" id="dsStageHockey"></div>



    </div>`;



    $('page').appendChild(hub);



  }







  function openGames() {



    ensureHub();



    if($('dsArcadeHub')?.parentElement!==$('page')){$('page').replaceChildren($('dsArcadeHub'));}



    minimized=false;$('dsArcadeMiniDock')?.remove();$('dsArcadeHub').hidden=false;



    document.body.classList.add('ds-games-active');



    bindSocket();



  }







  function closeGames() {



    stopAllGames(!recovering);



    if(!recovering)leaveArcadeLobby();



    hockeyController.dispose();



    tetrisController.dispose();



    gameEvents.abort();



    document.body.classList.remove('ds-games-active');



    $('dsArcadeMiniDock')?.remove();



    $('dsArcadeHub')?.remove();



    minimized=false;miniPausedTetris=false;activeGame = '';



  }







  function returnToArcade() {



    closeGames();



    if (window.DocSpace?.navigate) window.DocSpace.navigate('arcade');



    else closeGames();



  }







  function openStage(game) {



    if(activeGame && activeGame!==game){stopAllGames(true);leaveArcadeLobby();hockeyController.dispose();}



    ensureHub();



    bindSocket();



    if(!Object.hasOwn(ARCADE_CATALOG,game))return returnToArcade();



    activeGame = game;



    arcadeEventUpdate('visit', game);



    const map = {tetris:'Tetris', blockblast:'Blockblast', pong:'Pong', rhythm:'Rhythm', hockey:'Hockey'};



    for (const n of Object.values(map)) $('dsStage' + n)?.classList.remove('active');



    const suffix = map[game];



    if (!suffix) return returnToArcade();



    $('dsStage' + suffix)?.classList.add('active');



    if($('page'))$('page').scrollTop=0;



    if (game === 'tetris') mountTetris();



    if (game === 'blockblast') mountBlockBlast();



    if (game === 'pong') mountPong();



    if (game === 'rhythm') mountRhythm();



    if (game === 'hockey') mountHockey();



  }







  function statusMsg(text) {



    const e = document.querySelector('.ds-arcade-stage.active .ds-game-status');



    if (e) e.textContent = text;



    const mini = $('dsArcadeMiniStatus');



    if (mini && minimized) mini.textContent = text || 'Partie en cours';



  }



  function arcadeInputAllowed(stage) {



    return !!stage?.classList?.contains('active') && !minimized && !document.querySelector('dialog[open]');



  }







  function gameListen(target, event, fn, options = {}) {



    target.addEventListener(event, fn, {...options, signal: gameEvents.signal});



  }







  function addTouchControls(stage, buttons, action, hold = false) {



    const row = document.createElement('div');



    row.className = 'game-touch-controls';



    for (const [label, key] of buttons) {



      const b = document.createElement('button');



      b.type = 'button';



      b.textContent = label;



      b.setAttribute('aria-label', label);



      if (hold) {



        b.onpointerdown = (e) => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); action(key, true); };



        for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, () => action(key, false));



      } else b.onclick = () => action(key, true);



      row.append(b);



    }



    stage.append(row);



    return row;



  }







  function activeSessionAlive(){



    if(!activeGame)return false;



    if(activeGame==='tetris')return !!(tetris.room||tetris.running);



    if(activeGame==='blockblast')return !!(blast.room||blast.phase==='playing'||blast.score>0);



    if(activeGame==='pong')return !!(pong.room||pong.running);



    if(activeGame==='rhythm')return !!(rhythm.room||rhythm.mode==='solo'||rhythm.running);



    if(activeGame==='hockey')return !!(hockey.room||hockey.running);



    return false;



  }



  function miniTitle(){return ARCADE_CATALOG[activeGame]?.label||'Arcade';}



  function ensureMiniDock(){



    let dock=$('dsArcadeMiniDock');if(dock)return dock;



    dock=document.createElement('aside');dock.id='dsArcadeMiniDock';dock.className='ds-arcade-mini-dock';



    dock.innerHTML=`<button type="button" class="ds-mini-restore" id="dsArcadeMiniRestore"><span class="ds-mini-live"></span><span><b id="dsArcadeMiniTitle">Partie Arcade</b><small id="dsArcadeMiniStatus">Partie en cours</small></span><strong>Ouvrir</strong></button><button type="button" class="ds-mini-quit" id="dsArcadeMiniQuit" title="Quitter la partie">×</button>`;



    document.body.append(dock);$('dsArcadeMiniRestore').onclick=restoreArcade;$('dsArcadeMiniQuit').onclick=()=>{closeGames();dock.remove();};return dock;



  }



  function minimizeArcade(){



    const hub=$('dsArcadeHub');if(!hub||!activeSessionAlive())return false;



    minimized=true;document.body.classList.remove('ds-games-active');hub.hidden=true;document.body.append(hub);



    if(tetris.solo&&tetris.running&&!tetris.paused){miniPausedTetris=true;tetris.paused=true;}else miniPausedTetris=false;



    const dock=ensureMiniDock();$('dsArcadeMiniTitle').textContent=miniTitle();const status=document.querySelector('.ds-arcade-stage.active .ds-game-status')?.textContent||'Partie en cours';$('dsArcadeMiniStatus').textContent=status;dock.hidden=false;return true;



  }



  function restoreArcade(){



    const hub=$('dsArcadeHub');if(!hub)return;



    restoringFromMini=true;



    if(window.DocSpace?.navigate)window.DocSpace.navigate('arcade');



    queueMicrotask(()=>{const page=$('page');if(page){page.replaceChildren();page.append(hub);}hub.hidden=false;document.body.classList.add('ds-games-active');$('dsArcadeMiniDock')?.remove();minimized=false;if(miniPausedTetris&&tetris.solo&&tetris.running){tetris.paused=false;tetris.last=performance.now();}miniPausedTetris=false;restoringFromMini=false;});



  }



  function beforeNavigate(nextView){



    if(activeGame==='rhythm'){closeGames();return false;}



    if(restoringFromMini)return true;



    if(minimized&&activeSessionAlive())return true;



    if(activeSessionAlive()){minimizeArcade();return true;}



    return false;



  }







  function bindSocket() {



    const s = sock();



    if (!s || boundSocket === s) return;



    boundSocket = s;



    s.on('disconnect', () => {



      recovering = true;



      if (tetris.running && !tetris.solo) tetris.paused = true;



      if (pong.room) pong.running = false;



      if (rhythm.room) rhythm.onlinePaused = true;



      if (blast.room) blast.phase = 'reconnecting';



      if (hockey.room) hockey.onlinePaused = true;



      statusMsg('Connexion interrompue · tentative de reconnexion…');



    });



    s.on('arcade_error', (d) => statusMsg(d?.message || 'Erreur partie'));



    s.on('arcade_progression_update', (d) => { if(d?.profile)arcadeProfile=d.profile;showArcadeMatchResult(d);renderArcadeProgression();requestArcadeActivity(); });



    s.on('arcade_activity_changed',()=>{if($('dsArcadeProgression'))requestArcadeActivity();});



    s.on('arcade_lobbies_changed', () => { if($('dsArcadeLobbyRoot')) requestLobbyList(); });



    s.on('arcade_lobby_closed', (d) => {



      if(d?.code&&d.code===activeLobbyCode){activeLobbyCode='';clearResume();statusMsg('Le lobby a été fermé par son hôte.');}



      if($('dsArcadeLobbyRoot'))requestLobbyList();



    });



    s.on('arcade_tetris_room', onTetrisRoom);



    s.on('arcade_tetris_start', onTetrisStart);



    s.on('arcade_tetris_peer_state', onTetrisPeerState);



    s.on('arcade_tetris_garbage', onTetrisGarbage);



    s.on('arcade_tetris_win', onTetrisWin);



    s.on('arcade_tetris_peer_left', (d) => { if (tetris.room) statusMsg(`${d?.username || 'Un joueur'} a quitté la partie.`); });



    s.on('pong_state', onPongState);



    s.on('pong_peer_left', () => pong.room && statusMsg('Un joueur a quitté l’arène.'));



    s.on('pong_expired', () => { stopPong(true); statusMsg('La partie a expiré.'); });



    s.on('rhythm_state', onRhythmState);



    s.on('rhythm_peer_left', (d) => { if (rhythm.room) statusMsg(`${d?.username || 'Un joueur'} a quitté Beat Clash.`); });



    s.on('blockblast_state', onBlastState);



    s.on('blockblast_start', onBlastStart);



    s.on('blockblast_hit', onBlastHit);



    s.on('blockblast_peer_left', (d) => { if (blast.room) statusMsg(`${d?.username || 'Un joueur'} a quitté Block Blast.`); });



    s.on('hockey_state', onHockeyState);



    s.on('hockey_peer_left', (d) => { if (hockey.room) statusMsg(`${d?.username || 'Un joueur'} a quitté la patinoire.`); });



    s.on('hockey_expired', () => { stopHockey(true); statusMsg('La partie de hockey a expiré.'); });



  }







  function recoverOnlineGame() {



    const resume = loadResume();



    if (!resume?.game || !resume.code || !['tetris','hockey'].includes(resume.game)) {



      recovering = false;



      return;



    }



    if (window.DocSpace?.state) window.DocSpace.state.view = 'arcade';



    if(resume.settings)setLaunchSettings(resume.game,resume.settings);



    activeLobbyCode=resume.lobbyCode||resume.code||'';



    openGames();



    openStage(resume.game);



    recovering = false;



    if (resume.game === 'tetris') joinTetris(resume.code, true);



    if (resume.game === 'pong') joinPong(resume.code, true);



    if (resume.game === 'blockblast') joinBlast(resume.code, true);



    if (resume.game === 'rhythm') joinRhythm(resume.code, true);



    if (resume.game === 'hockey') joinHockey(resume.code, true);



  }



  window.addEventListener('docspace:connected', () => {



    if (recovering || loadResume()) setTimeout(recoverOnlineGame, 0);



    // Profil Arcade et XP disponibles juste après l'authentification, même dans #général.



    requestArcadeProfile(undefined,true);



    if($('dsArcadeLobbyRoot')){setTimeout(requestLobbyList,0);setTimeout(requestArcadeActivity,0);}



  });



  window.addEventListener('docspace:logged-out', () => {clearTimeout(arcadeProfileRetryTimer);arcadeProfileRetries=0;arcadeProfile=null;arcadeProfileOwner='';arcadeProfileLoadedAt=0;arcadeProfilePending=false;});







  // Shared helpers retained for other legacy game engines.



  function seeded(seed) {return window.DocSpaceBlocks.seeded(seed);}



  const tetrisController=window.DocSpaceTetris.create({sock,me,esc,settings:gameSettings,setSettings:setLaunchSettings,status:statusMsg,listen:gameListen,allowed:arcadeInputAllowed,back:returnToArcade,report:reportSoloResult,event:arcadeEventUpdate,save:saveResume,clear:clearResume});



  const tetris=tetrisController.state, mountTetris=tetrisController.mount, startTetris=tetrisController.start, joinTetris=tetrisController.join, stopTetris=tetrisController.stop, onTetrisRoom=tetrisController.room, onTetrisPeerState=tetrisController.peer, onTetrisGarbage=tetrisController.garbage, onTetrisWin=tetrisController.win;



  function onTetrisStart(d){if(d.code===tetris.room)startTetris(d.seed,false,d.settings||gameSettings('tetris'),d.startedAt);}



  // ===== BLOCK BLAST =====



  const BLOCK_SHAPES = [



    [[1]],[[1,1]],[[1],[1]],[[1,1,1]],[[1],[1],[1]],[[1,1],[1,1]],[[1,1,1,1]],[[1],[1],[1],[1]],



    [[1,0],[1,1]],[[0,1],[1,1]],[[1,1],[1,0]],[[1,1],[0,1]],[[1,1,1],[0,1,0]],[[1,1,1],[1,0,0]],[[1,1,1],[0,0,1]],



    [[1,1,1],[1,1,1]],[[1,1,1],[1,1,1],[1,1,1]],[[1,0,1],[1,1,1]],



  ];



  const BLAST_COLORS=['#ff9f43','#ff5d73','#43d17c','#4f7cff','#ffd43b','#a66cff','#35d6ff'];



  const BLAST_SAFE_COLORS=new Set([...BLAST_COLORS,'#697386']);



  const blast={grid:[],pieces:[],selected:-1,score:0,combo:0,over:false,locked:false,hover:null,hammers:0,hammerMode:false,best:0,clearTimer:0,clearing:new Set(),room:'',phase:'solo',players:[],energy:0,ownIndex:-1,drag:null,dragGhost:null,hydrateNext:false,boardSig:'',piecesSig:'',playersSig:'',bestCombo:0,soloReported:false,startedAt:0};



  const blastCanPlay=()=>!blast.room||blast.phase==='playing';



  function randomBlastPiece(){return {shape:BLOCK_SHAPES[Math.floor(Math.random()*BLOCK_SHAPES.length)].map(r=>r.slice()),used:false,color:BLAST_COLORS[Math.floor(Math.random()*BLAST_COLORS.length)]};}



  function blastReset(onlineStart=false){



    if(!onlineStart && !blast.room)arcadeEventUpdate('start');



    clearTimeout(blast.clearTimer);cancelBlastDrag();blast.grid=Array.from({length:8},()=>Array(8).fill(''));blast.score=0;blast.combo=0;blast.bestCombo=0;blast.soloReported=false;blast.startedAt=performance.now();blast.over=false;blast.locked=false;blast.hover=null;blast.hammers=0;blast.hammerMode=false;blast.clearing.clear();blast.boardSig='';blast.piecesSig='';blast.playersSig='';blast.best=Number(localStorage.getItem('docspace.blockblast.best')||0);blastPieces();



    if(!onlineStart&&!blast.room){blast.phase='solo';statusMsg('Maintiens une forme, glisse-la sur la grille puis relâche.');}



    renderBlast();



  }



  function blastPieces(){blast.pieces=Array.from({length:3},randomBlastPiece);blast.selected=-1;}



  function canPlace(shape,oy,ox){for(let y=0;y<shape.length;y++)for(let x=0;x<shape[y].length;x++)if(shape[y][x]&&(oy+y<0||ox+x<0||oy+y>=8||ox+x>=8||blast.grid[oy+y]?.[ox+x]))return false;return true;}



  function anyPlacement(){return blast.pieces.some(p=>!p.used&&blast.grid.some((_,y)=>blast.grid[y].some((__,x)=>canPlace(p.shape,y,x))));}



  function sendBlastTurn(clears=0){



    if(!blast.room||!sock()?.connected)return;



    sock().emit('blockblast_turn',{code:blast.room,board:blast.grid,score:blast.score,combo:blast.combo,clears,over:blast.over});



  }



  function finishBlastTurn(clears=0){



    if(blast.pieces.every(q=>q.used))blastPieces();blast.selected=-1;blast.hover=null;



    if(!anyPlacement()){blast.over=true;statusMsg(blast.room?'Plus de place · tu es éliminé.':`Partie terminée · ${blast.score} points`);if(!blast.room&&!blast.soloReported){blast.soloReported=true;reportSoloResult({game:'blockblast',mode:gameSettings('blockblast').mode||'score',draw:true,score:blast.score,durationMs:Math.max(0,Math.round(performance.now()-(blast.startedAt||performance.now()))),stats:{combo:blast.bestCombo||0}});}}



    blast.best=Math.max(blast.best,blast.score);try{localStorage.setItem('docspace.blockblast.best',String(blast.best));}catch{}



    renderBlast();sendBlastTurn(clears);



  }



  function blastBurst(cells,color='#ffffff'){const layer=$('dsBlastFx');if(!layer||reduceMotion())return;const rect=layer.getBoundingClientRect();for(const [y,x] of cells.slice(0,22)){for(let i=0;i<3;i++){const p=document.createElement('i');p.className='ds-dom-particle';p.style.left=`${((x+.5)/8)*rect.width}px`;p.style.top=`${((y+.5)/8)*rect.height}px`;p.style.setProperty('--dx',`${(Math.random()-.5)*110}px`);p.style.setProperty('--dy',`${-25-Math.random()*80}px`);p.style.background=color;layer.append(p);setTimeout(()=>p.remove(),700);}}}



  function blastShake(){const shell=document.querySelector('.ds-blast-board-shell');if(!shell||reduceMotion())return;shell.classList.remove('attack-shake');void shell.offsetWidth;shell.classList.add('attack-shake');setTimeout(()=>shell.classList.remove('attack-shake'),330);}



  function placeBlast(y,x){



    if(blast.locked||blast.over||!blastCanPlay())return;



    if(blast.hammerMode){if(!blast.grid[y]?.[x])return statusMsg('Choisis un bloc occupé.');blast.grid[y][x]='';blast.hammers=Math.max(0,blast.hammers-1);blast.hammerMode=false;blast.score+=25;blastBurst([[y,x]],'#ffd166');statusMsg('🔨 Bloc retiré.');return finishBlastTurn();}



    const p=blast.pieces[blast.selected];



    if(!p||p.used)return statusMsg('Maintiens une forme en bas puis fais-la glisser.');



    if(!canPlace(p.shape,y,x)){document.querySelector('.ds-blast-board-shell')?.classList.add('bad-bump');setTimeout(()=>document.querySelector('.ds-blast-board-shell')?.classList.remove('bad-bump'),180);blast.selected=-1;renderBlast();return statusMsg('Cette forme ne rentre pas ici.');}



    const placed=[];let blocks=0;



    for(let py=0;py<p.shape.length;py++)for(let px=0;px<p.shape[py].length;px++)if(p.shape[py][px]){blast.grid[y+py][x+px]=p.color;placed.push([y+py,x+px]);blocks++;}



    p.used=true;blast.score+=blocks*8;blastBurst(placed,p.color);



    const rows=[],cols=[];



    for(let r=0;r<8;r++)if(blast.grid[r].every(Boolean))rows.push(r);



    for(let c=0;c<8;c++)if(blast.grid.every(row=>row[c]))cols.push(c);



    if(rows.length||cols.length){



      blast.locked=true;blast.combo++;blast.bestCombo=Math.max(blast.bestCombo||0,blast.combo);



      const unique=new Map();for(const r of rows)for(let c=0;c<8;c++)unique.set(`${r}:${c}`,[r,c]);for(const c of cols)for(let r=0;r<8;r++)unique.set(`${r}:${c}`,[r,c]);



      blast.clearing=new Set(unique.keys());



      const clears=rows.length+cols.length;const comboMul=1+Math.min(4,blast.combo-1)*.35;



      blast.score+=Math.round(clears*120*comboMul);



      if(clears>=2)blast.hammers=Math.min(3,blast.hammers+1);



      statusMsg(`${clears>=2?'✨ MEGA BLAST':'💥 BLAST'} · ${clears} ligne(s) · combo x${blast.combo}${blast.room?' · énergie gagnée':''}`);



      renderBlast();blastBurst([...unique.values()],'#ffffff');blastShake();



      blast.clearTimer=setTimeout(()=>{for(const r of rows)blast.grid[r].fill('');for(const c of cols)for(let r=0;r<8;r++)blast.grid[r][c]='';blast.clearing.clear();blast.locked=false;finishBlastTurn(clears);},240);



      return;



    }



    blast.combo=0;finishBlastTurn(0);



  }



  function piecePreview(shape,color){const w=Math.max(...shape.map(r=>r.length)),cells=[];for(let y=0;y<shape.length;y++)for(let x=0;x<w;x++)cells.push(`<span class="${shape[y]?.[x]?'on':''}" ${shape[y]?.[x]?`style="--piece:${color}"`:''}></span>`);return `<span class="ds-blast-mini" style="--cols:${w}">${cells.join('')}</span>`;}



  function clearBlastPreview(){document.querySelectorAll('#dsBlastGrid .preview-ok,#dsBlastGrid .preview-bad').forEach(e=>e.classList.remove('preview-ok','preview-bad'));}



  function paintBlastPreview(y,x,shape){clearBlastPreview();const ok=canPlace(shape,y,x);for(let py=0;py<shape.length;py++)for(let px=0;px<shape[py].length;px++)if(shape[py][px]){const cell=document.querySelector(`[data-blast-cell="${y+py}:${x+px}"]`);cell?.classList.add(ok?'preview-ok':'preview-bad');}return ok;}



  function blastDropCell(e,shape){const board=$('dsBlastGrid');if(!board)return null;const r=board.getBoundingClientRect();if(e.clientX<r.left-r.width*.06||e.clientX>r.right+r.width*.06||e.clientY<r.top-r.height*.16||e.clientY>r.bottom+r.height*.08)return null;const w=Math.max(...shape.map(row=>row.length)),h=shape.length,cw=r.width/8,ch=r.height/8;const cx=(e.clientX-r.left)/cw,cy=(e.clientY-r.top)/ch;const touchLift=e.pointerType==='touch'||e.pointerType==='pen';return {x:Math.floor(cx-w/2),y:Math.floor(cy-(touchLift?h+.65:h/2))};}



  function startBlastDrag(e,index){



    if(blast.locked||blast.over||!blastCanPlay()||blast.hammerMode)return;const p=blast.pieces[index];if(!p||p.used)return;e.preventDefault();blast.selected=index;blast.drag={pointerId:e.pointerId,index};



    const ghost=document.createElement('div');ghost.className='ds-blast-drag-ghost';ghost.innerHTML=piecePreview(p.shape,p.color);document.body.append(ghost);blast.dragGhost=ghost;document.querySelector(`[data-blast-piece="${index}"]`)?.classList.add('drag-source');



    moveBlastDrag(e);try{$('dsStageBlockblast')?.setPointerCapture?.(e.pointerId);}catch{}



  }



  function moveBlastDrag(e){if(!blast.drag||blast.drag.pointerId!==e.pointerId)return;e.preventDefault();const p=blast.pieces[blast.drag.index];if(!p)return;if(blast.dragGhost){blast.dragGhost.style.left=`${e.clientX}px`;blast.dragGhost.style.top=`${e.clientY}px`;}



    const cell=blastDropCell(e,p.shape);blast.hover=cell;if(cell)paintBlastPreview(cell.y,cell.x,p.shape);else clearBlastPreview();



  }



  function endBlastDrag(e,cancel=false){if(!blast.drag||blast.drag.pointerId!==e.pointerId)return;e.preventDefault();const p=blast.pieces[blast.drag.index],cell=!cancel&&p?blastDropCell(e,p.shape):null;const index=blast.drag.index;cancelBlastDrag(false);blast.selected=index;if(cell)placeBlast(cell.y,cell.x);else{blast.selected=-1;renderBlast();}}



  function cancelBlastDrag(resetSelection=true){clearBlastPreview();blast.dragGhost?.remove();blast.dragGhost=null;document.querySelectorAll('.ds-blast-piece.drag-source').forEach(e=>e.classList.remove('drag-source'));blast.drag=null;blast.hover=null;if(resetSelection)blast.selected=-1;}



  function safeBlastColor(v){return BLAST_SAFE_COLORS.has(v)?v:'#697386';}



  function renderBlastPlayers(){



    const root=$('dsBlastPlayers');if(!root)return;const players=blast.players||[];



    const playerSig=players.map((p,i)=>`${p.username}|${p.connected!==false}|${p.score||0}|${p.energy||0}|${!!p.over}|${i===blast.ownIndex}|${Array.isArray(p.board)?p.board.flat().join(','):''}`).join(';');



    if(playerSig!==blast.playersSig){



      blast.playersSig=playerSig;root.innerHTML=players.map((p,i)=>{const board=Array.isArray(p.board)?p.board:Array.from({length:8},()=>Array(8).fill(''));const cells=board.flat().map(v=>`<i ${v?`style="--mini:${safeBlastColor(v)}"`:''} class="${v?'on':''}"></i>`).join('');return `<div class="ds-blast-player ${i===blast.ownIndex?'me':''} ${p.over?'out':''}"><div class="ds-blast-player-head"><strong>${esc(p.username)}${i===blast.ownIndex?' · toi':''}</strong><span>${p.score||0}</span></div><div class="ds-blast-rival-grid">${cells}</div><small>${p.connected===false?'reconnexion…':p.over?'éliminé':`⚡ ${p.energy||0}`}</small></div>`;}).join('')||'<small>Rejoins une arène pour voir les adversaires.</small>';



    }



    const select=$('dsBlastTarget');if(select){const old=select.value;const rivals=players.filter((p,i)=>i!==blast.ownIndex&&!p.over&&p.connected!==false);const targetSig=rivals.map(p=>p.username).join('|');if(select.dataset.sig!==targetSig){select.dataset.sig=targetSig;select.innerHTML=rivals.map(p=>`<option value="${esc(p.username)}">${esc(p.username)}</option>`).join('')||'<option value="">Aucune cible</option>';if(rivals.some(p=>p.username===old))select.value=old;}}



  }



  function renderBlast(){



    const gridEl=$('dsBlastGrid'),piecesEl=$('dsBlastPieces');if(!gridEl||!piecesEl)return;



    const disabled=blast.over||blast.locked||!blastCanPlay();



    const boardSig=`${disabled}|${blast.grid.flat().join(',')}|${[...blast.clearing].sort().join(',')}`;



    if(boardSig!==blast.boardSig){blast.boardSig=boardSig;gridEl.innerHTML=blast.grid.flatMap((row,y)=>row.map((v,x)=>`<button type="button" class="ds-blast-cell ${v?'filled':''} ${blast.clearing.has(`${y}:${x}`)?'clearing':''}" data-blast-cell="${y}:${x}" ${disabled?'disabled':''} ${v?`style="--cell:${safeBlastColor(v)}"`:''}></button>`)).join('');}



    const piecesSig=`${disabled}|${blast.pieces.map(p=>`${p.used?'1':'0'}:${p.color}:${p.shape.map(r=>r.join('')).join('/')}`).join('|')}`;



    if(piecesSig!==blast.piecesSig&&!blast.drag){blast.piecesSig=piecesSig;piecesEl.innerHTML=blast.pieces.map((p,i)=>`<button type="button" class="ds-blast-piece" data-blast-piece="${i}" ${p.used||disabled?'disabled':''}>${piecePreview(p.shape,p.color)}<span class="ds-drag-hint">maintenir + glisser</span></button>`).join('');}



    $('dsBlastScore').textContent=blast.score;$('dsBlastCombo').textContent=blast.combo;$('dsBlastBest').textContent=blast.best;$('dsBlastHammerCount').textContent=blast.hammers;if($('dsBlastEnergy'))$('dsBlastEnergy').textContent=blast.energy||0;



    const hammer=$('dsBlastHammer');if(hammer){hammer.disabled=!blast.hammers||blast.over||blast.locked||!blastCanPlay();hammer.classList.toggle('active',blast.hammerMode);}



    const costs={dsBlastJunk:2,dsBlastMix:3,dsBlastStorm:6};for(const [id,cost] of Object.entries(costs)){const b=$(id);if(b)b.disabled=gameSettings('blockblast').bonuses===false||gameSettings('blockblast').mode==='score'||!blast.room||blast.phase!=='playing'||blast.energy<cost||blast.over;}



    $('dsBlastGameover')?.classList.toggle('show',blast.over);renderBlastPlayers();



  }



  function onBlastState(state){



    if(!state||state.code!==blast.room)return;if(state.settings)setLaunchSettings('blockblast',state.settings);blast.phase=state.phase||'waiting';blast.players=state.players||[];blast.ownIndex=blast.players.findIndex(p=>same(p.username,me()));const own=blast.players[blast.ownIndex];if(own){blast.energy=own.energy||0;if(Array.isArray(own.board)&&own.board.length===8&&(blast.phase!=='playing'||blast.hydrateNext)){blast.grid=own.board.map(r=>r.map(v=>BLAST_SAFE_COLORS.has(v)?v:''));blast.score=own.score||0;blast.combo=own.combo||0;blast.over=!!own.over;blast.hydrateNext=false;}}



    if(state.phase==='waiting')statusMsg(`En attente · ${blast.players.filter(p=>p.connected!==false).length}/${state.settings?.maxPlayers||4} · départ à ${state.settings?.startPlayers||2} · ${modeLabel('blockblast',state.settings?.mode||gameSettings('blockblast').mode)}`);



    else if(state.phase==='countdown')statusMsg('La manche démarre…');



    else if(state.phase==='reconnecting')statusMsg('Un joueur se reconnecte…');



    else if(state.phase==='finished')statusMsg(state.winner?`🏆 ${state.winner} gagne la manche · nouvelle manche bientôt`:'Manche terminée · nouvelle manche bientôt');



    renderBlast();



  }



  function onBlastStart(d){if(!blast.room||d?.code!==blast.room)return;blast.phase='playing';blast.energy=0;blastReset(true);statusMsg(`🔥 GO · ${modeLabel('blockblast',gameSettings('blockblast').mode)}${gameSettings('blockblast').bonuses===false?' · sans bonus':' · charge tes attaques avec les lignes'}.`);}



  function addBlastJunk(count=2){const empty=[];for(let y=0;y<8;y++)for(let x=0;x<8;x++)if(!blast.grid[y][x])empty.push([y,x]);const cells=[];while(empty.length&&cells.length<count){const i=Math.floor(Math.random()*empty.length),c=empty.splice(i,1)[0];blast.grid[c[0]][c[1]]='#697386';cells.push(c);}blastBurst(cells,'#ff6b7a');blastShake();return cells;}



  function onBlastHit(d){



    if(!blast.room||blast.over)return;cancelBlastDrag();



    if(d?.kind==='mix'){blast.pieces=blast.pieces.map(p=>p.used?p:randomBlastPiece());blast.selected=-1;statusMsg(`🌀 ${d.from||'Un rival'} a mélangé tes formes !`);blastShake();renderBlast();return;}



    const n=Math.max(1,Math.min(8,Number(d?.count)||2));addBlastJunk(n);statusMsg(`💣 ${d?.from||'Un rival'} t’envoie ${n} bloc${n>1?'s':''} parasite${n>1?'s':''} !`);if(!anyPlacement()){blast.over=true;}renderBlast();sendBlastTurn(0);



  }



  function sendBlastAttack(kind){



    if(!blast.room||blast.phase!=='playing'||!sock()?.connected)return;const target=$('dsBlastTarget')?.value||'';sock().timeout(5000).emit('blockblast_attack',{code:blast.room,kind,target},(err,r)=>{if(err||!r?.success)return statusMsg(r?.message||'Attaque impossible.');blast.energy=r.energy??blast.energy;statusMsg(r.message||'Attaque envoyée !');renderBlast();});



  }



  function stopBlast(explicit=false){cancelBlastDrag();clearTimeout(blast.clearTimer);if(explicit&&blast.room&&sock()?.connected)sock().emit('blockblast_leave',{code:blast.room});if(explicit){blast.room='';blast.phase='solo';blast.players=[];blast.energy=0;blast.ownIndex=-1;clearResume();}}



  function joinBlast(code,rejoin=false,settings=null){



    if(!sock()?.connected)return statusMsg('Connexion requise.');if(!rejoin)stopBlast(true);const chosen=setLaunchSettings('blockblast',settings||gameSettings('blockblast'));blast.room=String(code||'BLAST').trim().toUpperCase();blast.phase='waiting';blast.hydrateNext=!!rejoin;saveResume('blockblast',blast.room);if($('dsBlastCode'))$('dsBlastCode').value=blast.room;statusMsg(rejoin?'Reconnexion à Block Blast…':`Connexion · ${modeLabel('blockblast',chosen.mode)}…`);sock().timeout(8000).emit('blockblast_join',{code:blast.room,settings:chosen},(error,r)=>{if(error||!r?.success){if(!rejoin)stopBlast(true);return statusMsg(r?.message||'Connexion impossible.');}onBlastState(r.state);});



  }



  function mountBlockBlast(){



    const st=$('dsStageBlockblast');if(!st)return;



    if(!st.dataset.mounted){



      st.dataset.mounted='1';



      st.innerHTML=stageTop('💥 Block Blast',`<input id="dsBlastCode" class="ds-game-input" maxlength="20" value="BLAST" aria-label="Code"><button id="dsBlastJoin" class="ds-game-btn primary">Rejoindre 2–4</button><button id="dsBlastReset" class="ds-game-btn">Solo</button>`)+`<div class="ds-game-layout ds-blast-layout"><div class="ds-game-main ds-blast-main"><div class="ds-blast-board-shell"><div id="dsBlastGrid" class="ds-blast-grid"></div><div id="dsBlastFx" class="ds-blast-fx"></div><div id="dsBlastGameover" class="ds-blast-gameover"><strong>Plus de place !</strong><span>${'En multi, le dernier joueur encore en jeu remporte la manche.'}</span></div></div><div class="ds-blast-tray"><div class="ds-tray-label">Maintiens une forme et glisse-la</div><div id="dsBlastPieces" class="ds-blast-pieces"></div></div></div><div class="ds-game-side"><h3>Block Blast Battle</h3><div class="ds-game-status">Maintiens une forme, déplace-la et relâche pour la poser.</div><div class="ds-game-statrow"><div class="ds-game-stat"><strong id="dsBlastScore">0</strong><span>Score</span></div><div class="ds-game-stat"><strong id="dsBlastCombo">0</strong><span>Combo</span></div><div class="ds-game-stat"><strong id="dsBlastEnergy">0</strong><span>Énergie</span></div></div><div class="ds-blast-attacks"><label>Cible<select id="dsBlastTarget" class="ds-game-input"></select></label><div><button id="dsBlastJunk" class="ds-game-btn ds-attack-btn">🧱 Parasites · 2</button><button id="dsBlastMix" class="ds-game-btn ds-attack-btn">🌀 Mélange · 3</button><button id="dsBlastStorm" class="ds-game-btn ds-attack-btn">⚡ Tempête · 6</button></div></div><button id="dsBlastHammer" class="ds-game-btn ds-power-btn">🔨 Marteau ×<span id="dsBlastHammerCount">0</span></button><div id="dsBlastPlayers" class="ds-blast-players"></div><div class="ds-keyhelp">Chaque ligne/colonne nettoyée charge l’énergie. Parasites ajoute des cases à une cible, Mélange change ses formes, Tempête envoie des parasites à tous les adversaires. Les doubles clears donnent aussi un marteau.</div><div class="ds-blast-best">Record solo : <strong id="dsBlastBest">0</strong></div></div></div>`;



      st.querySelector('[data-back]').onclick=returnToArcade;$('dsBlastReset').onclick=()=>{stopBlast(true);blastReset();};$('dsBlastJoin').onclick=()=>joinBlast($('dsBlastCode').value);$('dsBlastHammer').onclick=()=>{if(!blast.hammers||!blastCanPlay())return;blast.hammerMode=!blast.hammerMode;cancelBlastDrag();statusMsg(blast.hammerMode?'🔨 Clique un bloc à retirer.':'Marteau annulé.');renderBlast();};$('dsBlastJunk').onclick=()=>sendBlastAttack('junk');$('dsBlastMix').onclick=()=>sendBlastAttack('mix');$('dsBlastStorm').onclick=()=>sendBlastAttack('storm');



      st.addEventListener('click',e=>{const c=e.target.closest('[data-blast-cell]');if(c&&blast.hammerMode){const [y,x]=c.dataset.blastCell.split(':').map(Number);placeBlast(y,x);}});



      st.addEventListener('pointerdown',e=>{const p=e.target.closest('[data-blast-piece]');if(p)startBlastDrag(e,Number(p.dataset.blastPiece));});



      st.addEventListener('pointermove',moveBlastDrag);st.addEventListener('pointerup',e=>endBlastDrag(e,false));st.addEventListener('pointercancel',e=>endBlastDrag(e,true));st.addEventListener('lostpointercapture',e=>{if(blast.drag?.pointerId===e.pointerId)endBlastDrag(e,true);});



    }



    if(!blast.grid.length)blastReset();else renderBlast();



  }







  // ===== PULSE PONG =====



  const PONG_COLORS=['#7d8cff','#ff5dd7','#5eead4','#ffd166'];



  const pong={room:'',phase:'solo',sentAt:0,running:false,raf:0,last:0,pY:.5,aY:.5,bx:.5,by:.5,vx:.42,vy:.18,scores:[0,0],keys:{},players:[],paddles:[],visualPaddles:[],ownIndex:-1,ownSide:0,trail:[],fx:[],shakeUntil:0,flashUntil:0,round:1,state:null,ballFrames:[],ballId:0,lastSeq:0,lastEvent:0,visualBall:null,lastTrailAt:0,lastTrailPoint:null,localReady:false,pulse:[0,0],shields:[0,0],wideUntil:[0,0],bonusCycle:0,lastBonus:['',''],soloReported:false,startedAt:0};



  function mountPong(){



    const st=$('dsStagePong');if(!st)return;



    if(!st.dataset.mounted){



      st.dataset.mounted='1';



      st.innerHTML=stageTop('⚡ Pulse Pong',`<input id="dsPongCode" class="ds-game-input" maxlength="20" value="PONG" aria-label="Code"><button id="dsPongJoin" class="ds-game-btn primary">Rejoindre 2–4</button><button id="dsPongStart" class="ds-game-btn">Solo</button>`)+`<div class="ds-game-layout"><div class="ds-game-main ds-pong-main"><div class="ds-canvas-wrap"><canvas id="dsPongCanvas" width="960" height="540"></canvas><div class="ds-pong-score"><strong id="dsPongLeft">0</strong><span>:</span><strong id="dsPongRight">0</strong></div></div></div><div class="ds-game-side"><h3>Pulse Arena · 7 points</h3><div class="ds-game-status">Solo ou arène en ligne 2 à 4 joueurs.</div><div class="ds-pong-pulsehud"><div><span>Gauche</span><i><b id="dsPongPulseLeft"></b></i><small id="dsPongBonusLeft">Pulse 0%</small></div><div><span>Droite</span><i><b id="dsPongPulseRight"></b></i><small id="dsPongBonusRight">Pulse 0%</small></div></div><div id="dsPongPlayers" class="ds-pong-players"></div><div class="ds-keyhelp">Z/S, W/S ou ↑/↓ pour bouger. Chaque retour charge le Pulse : palette large, balle ralentie ou bouclier. En ligne, le serveur garde une seule balle pour tous les joueurs.</div></div></div>`;



      st.querySelector('[data-back]').onclick=returnToArcade;$('dsPongStart').onclick=resetPong;$('dsPongJoin').onclick=()=>joinPong($('dsPongCode').value);



      gameListen(window,'keydown',e=>{if(arcadeInputAllowed(st)&&!e.target.closest('input,textarea')){pong.keys[e.key.toLowerCase()]=true;if(e.key.startsWith('Arrow'))e.preventDefault();}});



      gameListen(window,'keyup',e=>pong.keys[e.key.toLowerCase()]=false);



      const c=$('dsPongCanvas');c.style.touchAction='none';const pointer=e=>{if(e.buttons||e.pointerType==='touch'||e.pointerType==='pen'){const r=c.getBoundingClientRect();pong.pY=clamp((e.clientY-r.top)/r.height,.08,.92);}};c.addEventListener('pointerdown',e=>{c.setPointerCapture?.(e.pointerId);pointer(e);});c.addEventListener('pointermove',pointer);



    }



    if(!pong.running&&!pong.room)resetPong();



  }



  function pongBurst(x,y,color,count=10){if(reduceMotion())count=Math.min(2,count);for(let i=0;i<count;i++){const a=Math.random()*Math.PI*2,v=.05+Math.random()*.18;pong.fx.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.22+Math.random()*.18,max:.4,color});}if(pong.fx.length>48)pong.fx.splice(0,pong.fx.length-48);}



  function resetBall(dir=1){pong.bx=.5;pong.by=.5;pong.vx=.44*dir;pong.vy=(Math.random()-.5)*.45;pong.trail=[];pong.lastTrailPoint=null;}



  function resetPong(){arcadeEventUpdate('start');stopPong(true);Object.assign(pong,{phase:'solo',state:null,scores:[0,0],pY:.5,aY:.5,running:true,last:performance.now(),players:[{username:me(),side:0},{username:'IA',side:1}],paddles:[.5,.5],visualPaddles:[.5,.5],ownIndex:0,ownSide:0,trail:[],fx:[],round:1,ballFrames:[],ballId:0,lastSeq:0,lastEvent:0,visualBall:null,localReady:true,pulse:[0,0],shields:[0,0],wideUntil:[0,0],bonusCycle:0,lastBonus:['',''],soloReported:false,startedAt:performance.now()});resetBall(Math.random()<.5?-1:1);statusMsg('Solo contre l’IA · premier à 7.');cancelAnimationFrame(pong.raf);pong.raf=requestAnimationFrame(pongLoop);}



  function pongBonusLabel(kind){return kind==='wide'?'PALETTE LARGE':kind==='slow'?'RALENTI':kind==='shield'?'BOUCLIER':'';}



  function activateSoloPongBonus(side){



    const kind=['wide','slow','shield'][pong.bonusCycle%3];pong.bonusCycle++;pong.pulse[side]=0;pong.lastBonus[side]=kind;



    if(kind==='wide')pong.wideUntil[side]=Date.now()+5000;



    else if(kind==='slow'){pong.vx*=.72;pong.vy*=.72;}



    else pong.shields[side]=Math.min(2,(pong.shields[side]||0)+1);



    statusMsg(`⚡ ${side===0?'Gauche':'Droite'} · ${pongBonusLabel(kind)}`);



  }



  function chargeSoloPong(side){if(pong.room)return;pong.pulse[side]=Math.min(100,(pong.pulse[side]||0)+34);if(pong.pulse[side]>=100)activateSoloPongBonus(side);}



  function samplePongBall(now){const f=pong.ballFrames;if(!f.length)return pong.state?.ball||null;const renderAt=now-72;let a=f[0],b=f[f.length-1];if(renderAt<=f[0].t)return{x:f[0].x,y:f[0].y,vx:f[0].vx,vy:f[0].vy};for(let i=0;i<f.length-1;i++){if(f[i].t<=renderAt&&f[i+1].t>=renderAt){a=f[i];b=f[i+1];break;}}if(renderAt>=b.t)return{x:b.x,y:b.y,vx:b.vx,vy:b.vy};if(a===b||b.t<=a.t)return{x:b.x,y:b.y,vx:b.vx,vy:b.vy};const k=clamp((renderAt-a.t)/(b.t-a.t),0,1);return{x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k,vx:a.vx+(b.vx-a.vx)*k,vy:a.vy+(b.vy-a.vy)*k};}



  function pongLoop(now){



    if(!pong.running)return;const dt=Math.min(.035,(now-pong.last)/1000||.016);pong.last=now;const sp=.9*dt;



    if(pong.keys.w||pong.keys.z||pong.keys.arrowup)pong.pY-=sp;if(pong.keys.s||pong.keys.arrowdown)pong.pY+=sp;pong.pY=clamp(pong.pY,.08,.92);



    if(pong.room){



      if(pong.phase==='playing'&&now-pong.sentAt>33){sock()?.emit('pong_move',{code:pong.room,y:pong.pY});pong.sentAt=now;}



      const sample=samplePongBall(now);if(sample){pong.bx=clamp(sample.x,-.04,1.04);pong.by=clamp(sample.y,.02,.98);pong.vx=sample.vx||0;pong.vy=sample.vy||0;pong.visualBall={x:pong.bx,y:pong.by};}



      const alpha=1-Math.exp(-dt*18);for(let i=0;i<pong.paddles.length;i++){const cur=Number.isFinite(pong.visualPaddles[i])?pong.visualPaddles[i]:(pong.paddles[i]??.5);pong.visualPaddles[i]=cur+((pong.paddles[i]??.5)-cur)*alpha;}



      pong.trail.length=0;pong.lastTrailPoint=null;



      updatePongFx(dt);drawPong();pong.raf=requestAnimationFrame(pongLoop);return;



    }



    pong.aY+=(pong.by-pong.aY)*Math.min(1,dt*2.8);pong.bx+=pong.vx*dt;pong.by+=pong.vy*dt;



    if(pong.by<.035||pong.by>.965){pong.vy*=-1;pong.by=clamp(pong.by,.035,.965);pongBurst(pong.bx,pong.by,'#ffffff',4);}



    const leftHalf=Date.now()<(pong.wideUntil[0]||0) ? .18 : .13,rightHalf=Date.now()<(pong.wideUntil[1]||0) ? .18 : .13;



    if(pong.bx<.075&&pong.vx<0&&Math.abs(pong.by-pong.pY)<leftHalf){pong.vx=Math.abs(pong.vx)*1.045;pong.vy+=(pong.by-pong.pY)*1.75;chargeSoloPong(0);pongBurst(.075,pong.by,PONG_COLORS[0],9);}



    if(pong.bx>.925&&pong.vx>0&&Math.abs(pong.by-pong.aY)<rightHalf){pong.vx=-Math.abs(pong.vx)*1.045;pong.vy+=(pong.by-pong.aY)*1.6;chargeSoloPong(1);pongBurst(.925,pong.by,PONG_COLORS[1],9);}



    if(pong.bx<0){if(pong.shields[0]>0){pong.shields[0]--;statusMsg('🛡 Bouclier gauche !');resetBall(1);}else{pong.scores[1]++;pongGoal(1);resetBall(1);}}if(pong.bx>1){if(pong.shields[1]>0){pong.shields[1]--;statusMsg('🛡 Bouclier droite !');resetBall(-1);}else{pong.scores[0]++;pongGoal(0);resetBall(-1);}}



    if(pong.scores[0]>=7||pong.scores[1]>=7){pong.running=false;const won=pong.scores[0]>pong.scores[1];statusMsg(won?'🏆 Victoire !':'🤖 L’IA gagne.');if(!pong.soloReported){pong.soloReported=true;reportSoloResult({game:'pong',mode:gameSettings('pong').mode||'classic',won,score:pong.scores[0],durationMs:Math.max(0,Math.round(performance.now()-(pong.startedAt||performance.now()))),stats:{combo:0}});}}



    pong.trail.push({x:pong.bx,y:pong.by,life:.18,max:.18});if(pong.trail.length>9)pong.trail.shift();updatePongFx(dt);drawPong();pong.raf=requestAnimationFrame(pongLoop);



  }



  function updatePongFx(dt){for(const t of pong.trail)t.life-=dt;pong.trail=pong.trail.filter(t=>t.life>0);for(const p of pong.fx){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;}pong.fx=pong.fx.filter(p=>p.life>0);}



  function pongGoal(side){pong.shakeUntil=performance.now()+(reduceMotion()?0:180);pong.flashUntil=performance.now()+140;pongBurst(.5,.5,side===0?PONG_COLORS[0]:PONG_COLORS[1],12);statusMsg(`⚡ Point équipe ${side===0?'gauche':'droite'} !`);}



  function drawPong(){



    const c=$('dsPongCanvas');if(!c)return;const x=c.getContext('2d'),w=c.width,h=c.height,now=performance.now();x.save();if(now<pong.shakeUntil&&!reduceMotion())x.translate((Math.random()-.5)*5,(Math.random()-.5)*4);



    x.fillStyle='#090d14';x.fillRect(0,0,w,h);x.fillStyle='rgba(255,255,255,.018)';for(let gy=0;gy<h;gy+=24)x.fillRect(0,gy,w,1);x.strokeStyle='rgba(120,135,170,.20)';x.lineWidth=2;x.setLineDash([8,12]);x.beginPath();x.moveTo(w/2,0);x.lineTo(w/2,h);x.stroke();x.setLineDash([]);x.strokeStyle='rgba(255,255,255,.07)';x.strokeRect(8,8,w-16,h-16);



    const counts=[pong.players.filter(p=>p.side===0).length,pong.players.filter(p=>p.side===1).length],paddleH=side=>(counts[side]>1?h*.16:h*.22)*(Date.now()<(pong.wideUntil?.[side]||0)?1.42:1),paddles=pong.room?pong.visualPaddles:[pong.pY,pong.aY];



    pong.players.forEach((p,i)=>{const side=p.side??(i%2),py=(pong.room&&i===pong.ownIndex)?pong.pY:(paddles[i]??.5),ph=paddleH(side),px=side===0?w*.045:w*.94,col=PONG_COLORS[i%PONG_COLORS.length];x.shadowBlur=5;x.shadowColor=col;x.fillStyle=col;x.fillRect(px,py*h-ph/2,w*.014,ph);x.shadowBlur=0;if(i===pong.ownIndex){x.strokeStyle='#fff';x.lineWidth=2;x.strokeRect(px-2,py*h-ph/2-2,w*.014+4,ph+4);}});



    if(pong.trail.length>1){x.save();x.globalAlpha=.18;x.strokeStyle='#dbeafe';x.lineWidth=5;x.lineCap='round';x.beginPath();pong.trail.forEach((t,i)=>{if(i===0)x.moveTo(t.x*w,t.y*h);else x.lineTo(t.x*w,t.y*h);});x.stroke();x.restore();}



    x.shadowBlur=pong.room?2:7;x.shadowColor='#fff';x.fillStyle='#fff';x.beginPath();x.arc(pong.bx*w,pong.by*h,12,0,Math.PI*2);x.fill();x.shadowBlur=0;x.strokeStyle='rgba(10,15,30,.55)';x.lineWidth=2;x.stroke();



    for(const p of pong.fx){x.globalAlpha=clamp(p.life/p.max,0,1);x.fillStyle=p.color;x.fillRect(p.x*w-2,p.y*h-2,4,4);}x.globalAlpha=1;if(now<pong.flashUntil){x.fillStyle='rgba(255,255,255,.06)';x.fillRect(0,0,w,h);}x.restore();$('dsPongLeft').textContent=pong.scores[0]||0;$('dsPongRight').textContent=pong.scores[1]||0;



    const pulse=pong.pulse||[0,0],shields=pong.shields||[0,0],wide=pong.wideUntil||[0,0],labels=pong.lastBonus||['',''];[['dsPongPulseLeft','dsPongBonusLeft',0],['dsPongPulseRight','dsPongBonusRight',1]].forEach(([barId,labelId,side])=>{const bar=$(barId),label=$(labelId);if(bar)bar.style.width=`${clamp(Number(pulse[side])||0,0,100)}%`;if(label){const activeWide=Date.now()<(wide[side]||0),shield=shields[side]||0,bonus=activeWide?'PALETTE LARGE':shield?`BOUCLIER x${shield}`:pongBonusLabel(labels[side]);label.textContent=bonus||`Pulse ${Math.floor(pulse[side]||0)}%`;}});renderPongPlayers();



  }



  function renderPongPlayers(){const root=$('dsPongPlayers');if(!root)return;const sig=(pong.players||[]).map((p,i)=>`${p.username}|${p.side}|${p.connected!==false}|${i===pong.ownIndex}`).join(';');if(root.dataset.sig===sig)return;root.dataset.sig=sig;root.innerHTML=(pong.players||[]).map((p,i)=>`<div class="ds-pong-player"><i style="--pcolor:${PONG_COLORS[i%PONG_COLORS.length]}"></i><span>${esc(p.username)}${i===pong.ownIndex?' · toi':''}</span><b>${p.side===0?'←':'→'}</b><small>${p.connected===false?'reconnexion':''}</small></div>`).join('')||'<small>En attente…</small>';}



  function joinPong(code,rejoin=false,settings=null){if(!sock()?.connected)return statusMsg('Connexion requise.');if(!rejoin)stopPong(true);const chosen=setLaunchSettings('pong',settings||gameSettings('pong'));pong.room=String(code||'PONG').trim().toUpperCase();pong.phase='waiting';pong.state=null;pong.ballFrames=[];pong.trail=[];pong.fx=[];pong.lastSeq=0;pong.lastEvent=0;pong.ballId=0;pong.visualBall=null;pong.visualPaddles=[];pong.localReady=false;saveResume('pong',pong.room);if($('dsPongCode'))$('dsPongCode').value=pong.room;statusMsg(rejoin?'Reconnexion à l’arène…':'Connexion à l’arène…');sock().timeout(8000).emit('pong_join',{code:pong.room,settings:chosen},(error,r)=>{if(error||!r?.success){if(!rejoin)stopPong(true);return statusMsg(r?.message||'Connexion impossible.');}onPongState(r.state);pong.running=true;pong.last=performance.now();cancelAnimationFrame(pong.raf);pong.raf=requestAnimationFrame(pongLoop);});}



  function onPongState(d){



    if(!pong.room||!d||d.code!==pong.room)return;if(d.settings)setLaunchSettings('pong',d.settings);if(Number.isFinite(d.seq)&&d.seq<=pong.lastSeq)return;if(Number.isFinite(d.seq))pong.lastSeq=d.seq;



    const index=(d.players||[]).findIndex(p=>same(p.username,me()));if(index<0)return;const received=performance.now(),newBallId=Number(d.ballId)||0;



    pong.state=d;pong.players=d.players||[];pong.paddles=d.paddles||[];pong.ownIndex=index;pong.ownSide=pong.players[index]?.side??0;pong.scores=d.scores||[0,0];pong.phase=d.phase;pong.round=d.round||pong.round;pong.pulse=d.pulse||pong.pulse||[0,0];pong.shields=d.shields||pong.shields||[0,0];pong.wideUntil=d.wideUntil||pong.wideUntil||[0,0];pong.lastBonus=d.lastBonus||pong.lastBonus||['',''];



    if(!pong.localReady){pong.pY=pong.paddles[index]??.5;pong.localReady=true;}if(pong.visualPaddles.length!==pong.paddles.length)pong.visualPaddles=pong.paddles.slice();



    if(newBallId!==pong.ballId){pong.ballId=newBallId;pong.ballFrames=[];pong.trail=[];pong.lastTrailPoint=null;pong.visualBall=d.ball?{x:d.ball.x,y:d.ball.y}:null;}



    if(d.ball){pong.ballFrames.push({t:received,x:d.ball.x,y:d.ball.y,vx:d.ball.vx||0,vy:d.ball.vy||0,id:newBallId});if(pong.ballFrames.length>8)pong.ballFrames.splice(0,pong.ballFrames.length-8);}



    const ev=d.event;if(ev&&ev.id!==pong.lastEvent){pong.lastEvent=ev.id;if(ev.type==='goal')pongGoal(Number(ev.side)||0);else if(ev.type==='hit')pongBurst(Number(ev.x)||.5,Number(ev.y)||.5,PONG_COLORS[Number(ev.side)||0],2);else if(ev.type==='bonus')statusMsg(`⚡ ${Number(ev.side)===0?'Gauche':'Droite'} · ${pongBonusLabel(ev.kind)}`);else if(ev.type==='shield')statusMsg(`🛡 ${Number(ev.side)===0?'Gauche':'Droite'} bloque le point !`);else if(ev.type==='serve'){pong.trail=[];pong.lastTrailPoint=null;}}



    const sideNames=[0,1].map(side=>pong.players.filter(p=>p.side===side).map(p=>p.username).join(' + ')||'—'),ps=d.settings||gameSettings('pong'),mode=modeLabel('pong',ps.mode);statusMsg(d.phase==='waiting'?`En attente · ${pong.players.filter(p=>p.connected!==false).length}/${ps.maxPlayers||4} · départ à ${ps.startPlayers||2} · ${mode}`:d.phase==='reconnecting'?'Un joueur se reconnecte · partie en pause…':d.phase==='finished'?`Manche terminée · ${d.winnerSide===0?sideNames[0]:sideNames[1]} gagne · ${mode}`:`${mode} · Équipe gauche ${sideNames[0]} · Équipe droite ${sideNames[1]} · ${d.winScore||7} points`);



    pong.running=true;if(!pong.raf){pong.last=performance.now();pong.raf=requestAnimationFrame(pongLoop);}drawPong();



  }



  function stopPong(explicit=false){cancelAnimationFrame(pong.raf);pong.raf=0;pong.running=false;pong.keys={};if(explicit&&pong.room&&sock()?.connected)sock().emit('pong_leave',{code:pong.room});if(explicit){pong.room='';pong.players=[];pong.state=null;pong.ballFrames=[];pong.trail=[];pong.fx=[];pong.lastSeq=0;pong.lastEvent=0;pong.ballId=0;pong.visualBall=null;pong.visualPaddles=[];pong.localReady=false;clearResume();}}







  // ===== SNAKE ARENA =====



  const SNAKE_COLORS=['#6ee7b7','#7d8cff','#ff7ac8','#ffd166'];



  const snake={room:'',state:null,mode:'idle',raf:0,lastFrame:0,onlinePaused:false,particles:[],local:null};



  function mountSnake(){



    const st=$('dsStageSnake');if(!st)return;



    if(!st.dataset.mounted){



      st.dataset.mounted='1';



      st.innerHTML=stageTop('🐍 Snake Arena',`<input id="dsSnakeCode" class="ds-game-input" maxlength="20" value="SNAKE" aria-label="Code"><button id="dsSnakeJoin" class="ds-game-btn primary">Rejoindre 2–4</button><button id="dsSnakeSolo" class="ds-game-btn">Solo</button>`)+`<div class="ds-game-layout"><div class="ds-game-main ds-snake-main"><div class="ds-canvas-wrap"><canvas id="dsSnakeCanvas" width="900" height="600"></canvas><div id="dsSnakeOverlay" class="ds-snake-overlay"></div></div></div><div class="ds-game-side"><h3>Arène</h3><div class="ds-game-status">Solo immédiat ou code commun pour 2 à 4 joueurs.</div><div id="dsSnakePlayers" class="ds-snake-scoreboard"></div><div class="ds-keyhelp">Flèches ou ZQSD/WASD · mange les orbes · évite les murs et les serpents. Le solo démarre tout de suite pour pouvoir tester le jeu seul.</div></div></div>`;



      st.querySelector('[data-back]').onclick=returnToArcade;$('dsSnakeJoin').onclick=()=>joinSnake($('dsSnakeCode').value);$('dsSnakeSolo').onclick=startSnakeSolo;gameListen(window,'keydown',snakeKeys);addTouchControls(st,[['←','left'],['↑','up'],['↓','down'],['→','right']],dir=>sendSnakeDir(dir));



    }



    startSnakeRenderLoop();drawSnake();



  }



  function snakeKeys(e){if(!$('dsStageSnake')?.classList.contains('active')||e.target?.closest?.('input,textarea'))return;const key=e.key.toLowerCase(),dir={arrowup:'up',w:'up',z:'up',arrowdown:'down',s:'down',arrowleft:'left',a:'left',q:'left',arrowright:'right',d:'right'}[key];if(dir){e.preventDefault();sendSnakeDir(dir);}}



  function sendSnakeDir(dir){if(snake.mode==='solo'&&snake.local){const opp={up:'down',down:'up',left:'right',right:'left'};if(opp[snake.local.dir]!==dir)snake.local.nextDir=dir;return;}if(snake.room)sock()?.emit('snake_input',{code:snake.room,dir});}



  function startSnakeRenderLoop(){if(snake.raf)return;snake.lastFrame=performance.now();snake.raf=requestAnimationFrame(snakeLoop);}



  function snakeLoop(now){const dt=Math.min(.05,(now-snake.lastFrame)/1000||.016);snake.lastFrame=now;for(const p of snake.particles){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;}snake.particles=snake.particles.filter(p=>p.life>0);if(snake.mode==='solo'&&snake.local?.running){if(now>=snake.local.nextStep){stepSnakeSolo(now);snake.local.nextStep=now+snake.local.speed;}}drawSnake(now);snake.raf=requestAnimationFrame(snakeLoop);}



  function randomSnakeFood(local){const busy=new Set(local.snake.map(c=>`${c.x},${c.y}`));for(let i=0;i<200;i++){const p={x:1+Math.floor(Math.random()*28),y:1+Math.floor(Math.random()*18)};if(!busy.has(`${p.x},${p.y}`))return p;}return{x:15,y:10};}



  function startSnakeSolo(){stopSnake(true);snake.mode='solo';snake.state=null;snake.local={snake:[{x:8,y:10},{x:7,y:10},{x:6,y:10}],dir:'right',nextDir:'right',food:{x:18,y:10},score:0,running:true,nextStep:performance.now()+150,speed:150};statusMsg('Solo · mange les orbes et tiens le plus longtemps possible.');startSnakeRenderLoop();drawSnake();}



  function stepSnakeSolo(now){const l=snake.local;if(!l?.running)return;l.dir=l.nextDir;const v={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[l.dir]||[1,0],head=l.snake[0],next={x:head.x+v[0],y:head.y+v[1]};const hit=next.x<0||next.x>=30||next.y<0||next.y>=20||l.snake.some((c,i)=>i<l.snake.length-1&&c.x===next.x&&c.y===next.y);if(hit){l.running=false;statusMsg(`💥 Fin du solo · ${l.score} point(s). Clique Solo pour recommencer.`);return;}l.snake.unshift(next);if(next.x===l.food.x&&next.y===l.food.y){l.score++;l.speed=Math.max(65,150-l.score*4);snakeFoodBurst(next.x,next.y,SNAKE_COLORS[0]);l.food=randomSnakeFood(l);statusMsg(`Solo · ${l.score} point(s) · vitesse ${Math.round(15000/l.speed)/100}x`);}else l.snake.pop();}



  function snakeFoodBurst(x,y,color){if(reduceMotion())return;for(let i=0;i<18;i++){const a=Math.random()*Math.PI*2,v=1+Math.random()*3;snake.particles.push({x:x+.5,y:y+.5,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.45+Math.random()*.3,max:.75,color});}}



  function joinSnake(code,rejoin=false,settings=null){if(!sock()?.connected)return statusMsg('Connexion requise.');if(!rejoin)stopSnake(true);const chosen=setLaunchSettings('snake',settings||gameSettings('snake'));snake.mode='online';snake.room=String(code||'SNAKE').trim().toUpperCase();saveResume('snake',snake.room);if($('dsSnakeCode'))$('dsSnakeCode').value=snake.room;statusMsg(rejoin?'Reconnexion à l’arène…':'Connexion à l’arène…');sock().timeout(8000).emit('snake_join',{code:snake.room,settings:chosen},(error,r)=>{if(error||!r?.success){if(!rejoin)stopSnake(true);return statusMsg(r?.message||'Connexion impossible.');}onSnakeState(r.state);startSnakeRenderLoop();});}



  function onSnakeState(d){if(!snake.room||d.code!==snake.room)return;if(d.settings)setLaunchSettings('snake',d.settings);const old=snake.state;snake.state=d;snake.onlinePaused=d.phase==='reconnecting';if(old){for(const p of d.players){const prev=old.players?.find(q=>same(q.username,p.username));if(prev&&p.score>prev.score){const h=p.snake?.[0];if(h)snakeFoodBurst(h.x,h.y,SNAKE_COLORS[p.colorIndex%SNAKE_COLORS.length]);}}}const ss=d.settings||gameSettings('snake'),phase=d.phase==='waiting'?`En attente · départ à ${ss.startPlayers||2}`:d.phase==='countdown'?'Départ imminent…':d.phase==='reconnecting'?'Pause réseau · reconnexion en cours…':d.phase==='round-end'?(d.winner?`🏆 ${d.winner} gagne la manche`:'Manche terminée'):`Manche ${d.round}`;statusMsg(`${phase} · ${d.players.length}/${ss.maxPlayers||4} · ${modeLabel('snake',ss.mode)}`);drawSnake();}



  function drawSnake(now=performance.now()){



    const c=$('dsSnakeCanvas');if(!c)return;const x=c.getContext('2d'),w=c.width,h=c.height,cw=w/30,ch=h/20;x.fillStyle='#050914';x.fillRect(0,0,w,h);const glow=x.createRadialGradient(w/2,h/2,30,w/2,h/2,w*.65);glow.addColorStop(0,'rgba(48,81,120,.17)');glow.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=glow;x.fillRect(0,0,w,h);x.strokeStyle='rgba(124,145,180,.055)';for(let i=1;i<30;i++){x.beginPath();x.moveTo(i*cw,0);x.lineTo(i*cw,h);x.stroke();}for(let i=1;i<20;i++){x.beginPath();x.moveTo(0,i*ch);x.lineTo(w,i*ch);x.stroke();}



    let food=null,players=[];



    if(snake.mode==='solo'&&snake.local){food=snake.local.food;players=[{username:me(),snake:snake.local.snake,score:snake.local.score,colorIndex:0,alive:snake.local.running}];}



    else if(snake.state){food=snake.state.food;players=snake.state.players||[];}



    if(food){const pulse=1+Math.sin(now/130)*.12;x.shadowBlur=20;x.shadowColor='#ffd166';x.fillStyle='#ffd166';x.beginPath();x.arc((food.x+.5)*cw,(food.y+.5)*ch,Math.min(cw,ch)*.25*pulse,0,Math.PI*2);x.fill();x.shadowBlur=0;}



    players.forEach((p,pi)=>{const color=SNAKE_COLORS[p.colorIndex%SNAKE_COLORS.length];for(let i=(p.snake||[]).length-1;i>=0;i--){const q=p.snake[i],alpha=p.alive===false?.28:1;x.globalAlpha=alpha;x.fillStyle=color;x.shadowBlur=i===0?16:5;x.shadowColor=color;const pad=i===0?2:4;x.beginPath();x.roundRect?.(q.x*cw+pad,q.y*ch+pad,cw-pad*2,ch-pad*2,i===0?8:5);if(x.roundRect)x.fill();else x.fillRect(q.x*cw+pad,q.y*ch+pad,cw-pad*2,ch-pad*2);if(i===0){x.shadowBlur=0;x.fillStyle='#07101a';x.beginPath();x.arc((q.x+.38)*cw,(q.y+.4)*ch,2.3,0,Math.PI*2);x.arc((q.x+.62)*cw,(q.y+.4)*ch,2.3,0,Math.PI*2);x.fill();}}x.globalAlpha=1;x.shadowBlur=0;});



    for(const p of snake.particles){x.globalAlpha=clamp(p.life/p.max,0,1);x.fillStyle=p.color;x.beginPath();x.arc(p.x*cw,p.y*ch,5,0,Math.PI*2);x.fill();}x.globalAlpha=1;



    const board=$('dsSnakePlayers');if(board){const sig=players.slice().sort((a,b)=>(b.score||0)-(a.score||0)).map(p=>`${p.username}|${p.score||0}|${p.connected!==false}|${p.alive!==false}`).join(';');if(board.dataset.sig!==sig){board.dataset.sig=sig;board.innerHTML=players.slice().sort((a,b)=>(b.score||0)-(a.score||0)).map(p=>`<div class="ds-snake-player"><span style="background:${SNAKE_COLORS[p.colorIndex%SNAKE_COLORS.length]}"></span><strong>${esc(p.username)}</strong><b>${p.score||0}</b><small>${p.connected===false?'reconnexion':p.alive===false?'éliminé':'en jeu'}</small></div>`).join('')||'<small>Lance Solo ou rejoins une arène.</small>';}}



    const overlay=$('dsSnakeOverlay');if(overlay){let text='';if(snake.state?.phase==='countdown'){const left=Math.max(1,Math.ceil((snake.state.startAt-Date.now())/1000));text=String(left);}else if(snake.onlinePaused)text='PAUSE';else if(snake.mode==='solo'&&snake.local&&!snake.local.running)text='GAME OVER';overlay.textContent=text;overlay.classList.toggle('show',!!text);}



  }



  function stopSnake(explicit=false){if(explicit&&snake.room&&sock()?.connected)sock().emit('snake_leave',{code:snake.room});if(explicit){snake.room='';snake.state=null;snake.mode='idle';snake.local=null;snake.onlinePaused=false;clearResume();}}







  // Beat Clash now hosts the official Friday Night Funkin' web build.



  const funkinController=window.DocSpaceFunkin.create({back:returnToArcade,event:arcadeEventUpdate});



  const rhythm=funkinController.state,mountRhythm=funkinController.mount,stopRhythm=funkinController.stop,startRhythmSolo=funkinController.start,joinRhythm=funkinController.join,onRhythmState=funkinController.onState;



  const hockeyController=window.DocSpaceHockey.create({sock,me,esc,settings:gameSettings,setSettings:setLaunchSettings,status:statusMsg,listen:gameListen,allowed:arcadeInputAllowed,back:returnToArcade,report:reportSoloResult,event:arcadeEventUpdate,save:saveResume,clear:clearResume});



  const hockey=hockeyController.state,mountHockey=hockeyController.mount,startHockey=hockeyController.start,joinHockey=hockeyController.join,stopHockey=hockeyController.stop,onHockeyState=hockeyController.onState;



  function stopAllGames(explicit=true){closeLobbySpectator();stopTetris(explicit);stopBlast(explicit);stopPong(explicit);stopSnake(explicit);stopRhythm(explicit);stopHockey(explicit);clearTimeout(blast.clearTimer);}



  window.addEventListener('blur',()=>{pong.keys={};hockey.keys={};if(tetris.running&&tetris.solo){tetris.paused=true;tetris.keys={};tetris.dir=0;}});



  document.addEventListener('visibilitychange',()=>{if(document.hidden){pong.keys={};hockey.keys={};if(tetris.running&&tetris.solo){tetris.paused=true;tetris.keys={};tetris.dir=0;}}});







  window.DocSpaceArcade={



    mountLobbyBrowser,



    joinLobby:joinArcadeLobby,



    getProfile:()=>arcadeProfile,



    getHalloween:arcadeEventRead,



    prefetchProfile:()=>requestArcadeProfile(),



    beforeNavigate,



    minimize:minimizeArcade,



    restore:restoreArcade,



    hasActiveGame:activeSessionAlive,



    refreshLobbies:requestLobbyList,



    startOnline(game,code,settings=null){



      if(game!=='tetris')return;



      const rawSettings=settings?.settings||settings||gameSettings(game),chosen=setLaunchSettings(game,rawSettings);



      if(settings?.settings)activeLobbyCode=String(code||'').trim().toUpperCase();



      openGames();openStage(game);



      if(game==='tetris')joinTetris(code,false,{...chosen,inviteAccepted:!!(settings?.from&&settings?.to)});



      if(game==='pong')joinPong(code,false,chosen);



      if(game==='blockblast')joinBlast(code,false,chosen);



      if(game==='rhythm')joinRhythm(code,false,chosen);



      if(game==='hockey')joinHockey(code,false,chosen);



    }



  };



  window.openDocSpaceGames=openGames;



  window.closeDocSpaceGames=closeGames;



  window.openDocSpaceStage=openStage;



})();
