/* DocSpace 3.7.13 — classic board, visible spawn rows and restrained motion. */



(()=>{'use strict';



window.DocSpaceTetris={create(C){



 const B=window.DocSpaceBlocks,$=id=>document.getElementById(id),{sock,me,esc,settings,setSettings,status,listen,allowed,back,report,event}=C;



 const s={...B.create(),running:false,solo:true,room:'',players:[],peers:new Map(),raf:0,last:0,paused:false,fx:[],message:'PRÊT ?',until:0,played:false,shownLevel:0,levelUntil:0,reported:false,preview:'',clearFx:[],keys:{},repeat:0,dir:0,boardSeq:0,startsAt:0,recordCache:null,visual:null,particles:[]};



 const labels={classic:'Classique',sprint:'Sprint · 40 lignes',expanded:'Grand format',chaos:'Chaos+'};



 const reduced=()=>window.DocSpace?.preferences?.motion||quality==='off'||matchMedia('(prefers-reduced-motion: reduce)').matches;



 const presentation=window.DocSpaceClashPresentation;



 const replayKey=()=>recordKey()+'.replay';



 let quality='full', shaderCanvas, shaderDraw, pulse=null, previousReplay=null;



 try{quality=localStorage.getItem('docspace.clash.effects')||'full';}catch{}



 function captureReplay(force=false){if(aiTraining)return;



  if(!s.replay||(!force&&s.elapsed-s.replay.last<100))return;



  s.replay.last=s.elapsed;



  s.replay.frames.push(presentation.capture(s));



  if(s.replay.frames.length>3200)s.replay.frames.splice(1,1);



 }



 function finishReplay(){



  if(!s.replay)return;



  captureReplay(true);



  previousReplay=s.replay;



  try{localStorage.setItem(replayKey(),JSON.stringify(previousReplay));}catch{}



  const button=$('dsClashReplay');if(button)button.disabled=false;



 }



 const recordKey=()=>`docspace.tetris.records.v377.${encodeURIComponent(me().toLowerCase())}`;



 function records(){if(s.recordCache)return s.recordCache;try{const r=JSON.parse(localStorage.getItem(recordKey())||'{}');s.recordCache=r&&typeof r==='object'&&!Array.isArray(r)?r:{};}catch{s.recordCache={};}return s.recordCache;}



 function finish(won=false){if(s.reported)return;s.reported=true;if(aiTraining){aiActive=false;status("Entraînement IA terminé · "+s.score+" points · sans classement ni XP");return;}finishReplay();const r=records(),recordMode=s.settings?.dailyDate?'daily-'+s.settings.dailyDate:s.mode,old=r[recordMode]||{};r[recordMode]={score:Math.max(old.score||0,s.score),sprint:won&&s.mode==='sprint'?Math.min(old.sprint||Infinity,s.elapsed):old.sprint||null};try{localStorage.setItem(recordKey(),JSON.stringify(r));}catch{}if(s.solo)report({game:'tetris',mode:s.settings?.dailyDate?'daily-'+s.settings.dailyDate:s.mode,won,score:s.score,durationMs:Math.round(s.elapsed),stats:{lines:s.lines,combo:s.bestCombo}});else sock()?.emit(won?'arcade_tetris_finish':'arcade_tetris_gameover',{code:s.room,score:s.score,lines:s.lines,timeMs:Math.round(s.elapsed)});}



 function flash(text){s.message=text;s.until=performance.now()+1100;}



 function process(){for(const e of s.events.splice(0)){effects(e);if(e.type==='clear'){!aiTraining&&event('lines',e.lines);if(s.level!==s.shownLevel)announceLevel();



    s.clearFx=e.rows.map(row=>({row,until:performance.now()+300}));flash(e.perfect?'PERFECT CLEAR':e.spin?'T-SPIN'+(e.b2b?' · B2B':''):e.lines>=4?'TETRIS'+(e.b2b?' · B2B':''):`${e.lines} LIGNE${e.lines>1?'S':''}${s.combo>0?' · COMBO '+(s.combo+1):''}`);send();}if(e.type==='attack'&&!s.solo&&s.mode!=='sprint'&&e.lines)sock()?.emit('arcade_tetris_attack',{code:s.room,lines:Math.min(8,e.lines)});if(e.type==='over'){flash('FIN DE PARTIE');status('Partie terminée · '+s.score+' points.');finish();send();}if(e.type==='sprint'){flash((s.elapsed/1000).toFixed(2)+' SECONDES');status('40 lignes terminées !');finish(true);send();}if(e.type==='lock')send();if(e.type==='pulse')flash(e.removed?'PARASITES EFFACÉS':'BOUCLIER +1');}}



 function announceLevel(){



  s.shownLevel=s.level;



  pulse={at:performance.now(),kind:2,row:.5};



  s.levelUntil=performance.now()+1750;



  const stage=1+Math.floor((s.level-1)/5);



  const name=['Initiation','Accélération','Intense','Expert'][stage-1]||'Marathon';



  const banner=$('dsTsLevelBanner');



  if(banner)banner.textContent='Étape '+stage+' · Niveau '+s.level+' · '+name;



  $('dsStageTetris')?.style.setProperty('--ts-stage-hue',String(245+Math.min(stage-1,12)*9));



 }



 function action(fn){if(performance.now()<s.startsAt)return;fn();process();draw();}



 function send(){if(!s.solo&&s.room)sock()?.emit('arcade_tetris_state',{code:s.room,score:s.score,lines:s.lines,level:s.level,combo:s.bestCombo,board:s.board.map(r=>r.map(Boolean))});}






 let aiActive=false,aiTraining=false,serverWatching=false,aiSocket=null,aiUnbind=()=>{},aiServerBest=0;
 let serverControl='bot',serverController=null,serverLastPacket=0,serverHeld='',serverRepeat=0,handoffPending=false;
 const aiOwner=()=>false;
 function aiStep(){}
 function serverKey(e){
  if(handoffPending)return true;if(!serverWatching)return false;
  if(e.target?.closest?.('input,textarea,select,[contenteditable],[role=listbox],[role=radiogroup],[data-no-game-keys]')||!allowed($('dsStageTetris')))return true;
  if(e.key==='Escape'){$('dsStageTetris')?.classList.contains('ts-expanded')&&expand(false,true);return true;}
  if(serverControl!=='human'||serverController!==sock()?.id||performance.now()-serverLastPacket>1500)return true;
  const map={ArrowLeft:'left',ArrowRight:'right',ArrowDown:'down',ArrowUp:'rotate',x:'rotate',X:'rotate',z:'rotateLeft',Z:'rotateLeft',' ':'drop',c:'hold',C:'hold',a:'swap',A:'swap',v:'pulse',V:'pulse'};
  const action=map[e.key];if(!action)return true;e.preventDefault();if(e.repeat)return true;
  sock()?.emit('arcade_ai_input',{action});if(['left','right','down'].includes(action)){serverHeld=action;serverRepeat=performance.now()+150;}return true;
 }
 function watchFrame(now){
  if(!serverWatching||!$('dsTetrisCanvas')){s.raf=0;return;}
  if(serverHeld&&now>=serverRepeat&&serverControl==='human'&&serverController===sock()?.id&&now-serverLastPacket<1500){sock()?.emit('arcade_ai_input',{action:serverHeld});serverRepeat=now+45;}
  draw(now);s.raf=requestAnimationFrame(watchFrame);
 }
 function mountAi(st){
  if(!aiOwner())return;aiUnbind();
  const panel=document.createElement('section');panel.className='ts-ai-controls';
  panel.innerHTML='<div class="ts-ai-toolbar"><span class="ts-ai-identity"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="4" y="7" width="16" height="13" rx="4"/><path d="M12 3v4M8 12v3m8-3v3M9 18h6M2 11v5m20-5v5"/></svg><span><strong>bot · Copilote Tetris</strong><small id="dsAiState">Serveur · en attente</small></span></span><div class="ts-ai-actions"><button type="button" class="ds-game-btn" id="dsAiWatch">Regarder</button><button type="button" class="ds-game-btn primary" id="dsAiTakeover" disabled>Prendre la main</button><details id="dsAiConfig"><summary class="ds-game-btn">Réglages du bot</summary><div class="ts-ai-settings"><h3>Joueur automatique</h3><p>Le bot joue sur le Galaxy. Tu peux reprendre la partie, puis lui rendre la main.</p><div class="ts-ai-fields"><label>Niveau <select id="dsAiLevel" class="ds-game-input">'+Array.from({length:10},(_,i)=>'<option '+(i===4?'selected':'')+' value="'+(i+1)+'">'+(i+1)+' / 10</option>').join('')+'</select></label><label>Style <select id="dsAiStyle" class="ds-game-input"><option value="learning">Apprentissage</option><option value="anticipation">Anticipation · 2 pièces</option><option value="expert">Expert · sans hésitation</option></select></label><label>Partie <select id="dsAiGame" class="ds-game-input"><option value="solo">Entraînement continu</option><option value="multi">Salon multijoueur</option></select></label><label>Vitesse<select id="dsAiSpeed" class="ds-game-input"><option value="normal">Normale</option><option value="max">Maximum</option></select></label><label>Après une défaite<select id="dsAiAfterLoss" class="ds-game-input"><option value="stop">Arrêter le bot</option><option value="retry">Recommencer automatiquement</option></select></label><label id="dsAiRoomLabel" hidden>Code du salon<input id="dsAiRoom" class="ds-game-input" maxlength="16" placeholder="Ex. CLASH"></label></div><p>Apprentissage ajuste ses placements. Anticipation prépare aussi la pièce suivante. Expert joue sans erreurs volontaires.</p><label><input id="dsAiVaried" type="checkbox"> Réactions variables (hors Expert)</label><label><input id="dsAiReserve" type="checkbox" checked> Autoriser réserve et échange de pièces</label><div class="ts-ai-settings-actions"><button type="button" class="ds-game-btn primary" id="dsAiStart">Lancer une nouvelle partie</button><button type="button" class="ds-game-btn" id="dsAiPause" disabled>Mettre en pause</button><button type="button" class="ds-game-btn danger" id="dsAiStop" disabled>Arrêter</button></div><details><summary>Résultats sauvegardés sur le serveur</summary><ol id="dsAiHistory"></ol></details><small>bot · résultats serveur séparés · sans XP joueur</small></div></details></div></div><div class="ts-ai-feedback"><span id="dsAiDecision" role="status">Prêt à jouer sur le serveur</span><span id="dsAiLearning">0 essais</span></div><p id="dsAiManualHint" hidden>À toi de jouer · flèches : déplacement · X/Z : rotation · Espace : chute · C : réserve</p>';
  st.querySelector('.ds-game-topbar').after(panel);let eventCursor=null,lastPeersAt=0,serverJobActive=false,serverJobExists=false,serverVersion=0,restartConfirm=0,optionsHydrated=false;
  let optionsCleanup=window.DocSpaceBotOptions?.install(panel)||(()=>{});listen(window,'docspace:bot-options-ready',()=>{if(!panel.dataset.optionsReady)optionsCleanup=window.DocSpaceBotOptions.install(panel);});
  $('dsAiWatch').textContent='Activer l’IA';$('dsAiWatch').title='Confier la partie actuelle au bot, sans recommencer';
  const text=(id,value)=>{const el=$(id);if(el&&el.textContent!==value)el.textContent=value;};
  function bind(){const socket=sock();if(!socket)return null;if(aiSocket!==socket){aiSocket?.off('arcade_ai_snapshot',receive);aiSocket?.off('connect',reconnect);aiSocket=socket;socket.on('arcade_ai_snapshot',receive);socket.on('connect',reconnect);}return socket;}
  function reconnect(){bind()?.emit('arcade_ai_watch',{},ack=>{if(ack&&!ack.ok)status(ack.error);});}
  function restart(){if(restartConfirm<performance.now()){restartConfirm=performance.now()+5000;text('dsAiWatch','Confirmer le redémarrage');text('dsAiTakeover','Confirmer le redémarrage');return;}restartConfirm=0;sock()?.emit('admin_action',{action:'restart'});text('dsAiState','Redémarrage demandé…');}
  function receive(data){
   serverLastPacket=performance.now();serverControl=data.control||'bot';serverController=data.controller||null;serverJobActive=data.running;serverJobExists=!!data.options;serverVersion=data.version||1;aiServerBest=data.scores?.bestScore||0;
   if(data.options&&!optionsHydrated){optionsHydrated=true;for(const [id,value]of [['dsAiStyle',data.options.behavior||'learning'],['dsAiLevel',String(data.options.level)],['dsAiSpeed',data.options.speed||'normal'],['dsAiAfterLoss',data.options.repeat?'retry':'stop']]){if($(id)){$(id).value=value;$(id).dispatchEvent(new Event('change',{bubbles:true}));}}$('dsAiVaried').checked=data.options.varied===true;$('dsAiReserve').checked=data.options.useHold!==false||data.options.useSwap!==false;}
   const mine=serverControl==='human'&&serverController===sock()?.id;
   text('dsAiState',data.restartInMs>0?'Nouvelle partie dans '+Math.ceil(data.restartInMs/1000)+' s':data.state&&!data.state.running?'Partie terminée · résultat enregistré':!data.running?'bot · arrêté':data.paused?'Serveur · en pause':mine?'À toi de jouer · IA en attente':serverControl==='human'?'Contrôlé dans une autre fenêtre':data.room&&!data.state?'Lobby · IA prête':'IA active sur le serveur');
   text('dsAiWatch',serverWatching?(serverControl==='human'?'Activer l’IA':'IA active'):s.running||s.room?'Activer l’IA':data.running?'Voir la partie IA':'Activer l’IA');$('dsAiWatch').disabled=handoffPending||(serverWatching&&serverControl==='bot'&&data.running&&!data.paused);
   text('dsAiDecision',data.decision||'Choisis ton niveau et lance une partie');text('dsAiLearning',data.learning.episodes+' essais · '+data.learning.generation+' améliorations · record serveur '+aiServerBest.toLocaleString('fr-FR'));
   const caption=$('dsTsRecord')?.parentElement?.querySelector('small');if(serverWatching&&caption&&caption.textContent!=='Record bot · serveur')caption.textContent='Record bot · serveur';
   const history=$('dsAiHistory'),historyKey=String(data.scores?.rounds||0);if(history&&history.dataset.key!==historyKey){history.dataset.key=historyKey;history.replaceChildren();for(const result of (data.scores?.recent||[]).slice().reverse()){const row=document.createElement('li');row.textContent='bot · '+result.score.toLocaleString('fr-FR')+' points · '+result.lines+' lignes · '+result.behavior+(result.assisted?' · assisté':'');history.append(row);}if(!history.children.length){const row=document.createElement('li');row.textContent='Les parties terminées apparaîtront ici.';history.append(row);}}
   $('dsAiTakeover').disabled=handoffPending;text('dsAiTakeover',mine?'Redonner la main à l’IA':serverControl==='human'?'Reprendre ici':'Prendre la main');$('dsAiTakeover').title=!data.running?'Lance le bot avant de reprendre sa partie':!data.state?.running?'La partie est en attente ou terminée':'Le bot cesse de jouer dès que tu reprends la main';
   $('dsAiPause').disabled=!data.running||!!data.room;text('dsAiPause',data.paused?'Reprendre':'Mettre en pause');$('dsAiStop').disabled=!data.running;$('dsAiManualHint').hidden=!mine||!serverWatching;
   if(serverVersion<5){text('dsAiState','Nouveaux réglages prêts · redémarrage nécessaire');text('dsAiWatch',restartConfirm>performance.now()?'Confirmer le redémarrage':'Activer la mise à jour');$('dsAiWatch').disabled=false;if(serverVersion<3)text('dsAiTakeover','Mettre à jour le contrôle');}
   if(!serverWatching)return;
   if(!data.state){s.running=false;s.played=true;s.message=data.running?'EN ATTENTE DES JOUEURS':'BOT ARRÊTÉ';s.until=performance.now()+1500;return;}
   aiTraining=true;aiActive=false;
   Object.assign(s,data.state,{solo:true,played:true,reported:true,paused:data.paused,startsAt:0,waiting:false,message:data.restartInMs>0?'NOUVELLE PARTIE DANS '+Math.ceil(data.restartInMs/1000)+' S':!data.state.running?'PARTIE TERMINÉE':'',keys:{},dir:0});s.settings={mode:s.mode,cols:s.cols,rows:s.rows,bonuses:s.bonuses};if(performance.now()-lastPeersAt>200){s.players=(data.players||[]).filter(p=>!p.isBot);s.peers=new Map(s.players.map(p=>[p.username,p]));peers();lastPeersAt=performance.now();}
   if(eventCursor===null)eventCursor=data.eventSeq;
   for(const e of data.events||[]){if(e.seq<=eventCursor)continue;effects(e);if(e.type==='drop'&&!reduced()){const now=performance.now();s.fx.push({...e,color:B.colors[e.k],born:now,until:now+170});pulse={at:now,kind:3,row:e.to/s.rows};}if(e.type==='clear'){s.clearFx=e.rows.map(row=>({row,until:performance.now()+300}));flash(e.lines+' LIGNE'+(e.lines>1?'S':''));}eventCursor=e.seq;}
   eventCursor=Math.max(eventCursor,data.eventSeq||0);if(s.shownLevel!==s.level)announceLevel();fit();if(!s.raf)s.raf=requestAnimationFrame(watchFrame);
  }
  function watch(){serverWatching=true;aiTraining=true;serverHeld='';cancelAnimationFrame(s.raf);s.raf=0;eventCursor=null;reconnect();}
  function command(action){
   const socket=bind();if(!socket?.connected)return status('Reconnecte-toi au serveur DocSpace.');if(handoffPending)return;
   const room=action==='adopt'?s.room:($('dsAiGame').value==='multi'?$('dsAiRoom').value.trim():'');if(action==='start'&&$('dsAiGame').value==='multi'&&!room)return status('Indique le code du salon multijoueur.');
   const payload={action,force:action==='takeover',behavior:$('dsAiStyle').value,speed:$('dsAiSpeed').value,useHold:$('dsAiReserve').checked,useSwap:$('dsAiReserve').checked,level:Number($('dsAiLevel').value),varied:$('dsAiVaried')?.checked===true,room,mode:action==='adopt'?s.mode:$('dsTetrisMode').value,learn:true,repeat:$('dsAiAfterLoss').value==='retry'};const wasPaused=s.paused;
   if(action==='adopt'){payload.state=Object.fromEntries(['mode','running','board','piece','x','y','rotation','next','bag','held','score','lines','combo','bestCombo','pieces','elapsed','energy','garbage','shield','canHold','canSwapNext','backToBack','lastRotate'].map(k=>[k,k==='elapsed'?Math.round(s[k]):s[k]]));s.paused=true;s.keys={};s.dir=0;}
   handoffPending=true;serverHeld='';let finished=false;
   const finish=ack=>{if(finished)return;finished=true;clearTimeout(timeout);handoffPending=false;if(!ack?.ok){if(action==='adopt'){if(ack.uncertain)watch();else s.paused=wasPaused;}return status(ack?.error||'Le serveur ne répond pas.');}if(action==='adopt'){s.room='';s.waiting=false;C.clear();}if(['start','adopt','takeover','autoplay'].includes(action)){watch();$('dsAiConfig').open=false;}receive(ack);};
   const timeout=setTimeout(()=>finish({ok:false,uncertain:true,error:'Le transfert n’a pas été confirmé. Recharge la page pour vérifier son état.'}),7000);socket.emit('arcade_ai_control',payload,finish);
  }
  listen($('dsAiStart'),'click',()=>serverVersion<5?restart():command('start'));listen($('dsAiStop'),'click',()=>command('stop'));listen($('dsAiPause'),'click',()=>command('pause'));listen($('dsAiTakeover'),'click',()=>{if(serverVersion<3)return restart();command(serverControl==='human'&&serverController===sock()?.id?'autoplay':'takeover');});listen($('dsAiWatch'),'click',()=>{if(serverVersion<5)return restart();if(!serverWatching&&(s.running||s.room))command('adopt');else if(serverJobActive){if(serverControl==='human')command('autoplay');else watch();}else command('start');});
  listen($('dsAiGame'),'change',()=>{$('dsAiRoomLabel').hidden=$('dsAiGame').value!=='multi';});
  for(const id of ['dsAiLevel','dsAiStyle','dsAiVaried','dsAiSpeed','dsAiAfterLoss','dsAiReserve'])listen($(id),'change',()=>{if(serverVersion>=5&&serverWatching&&serverJobExists&&!handoffPending)command('configure');});
  listen(document,'pointerdown',e=>{if(!panel.contains(e.target)&&!e.target.closest?.('.ts-glide-list'))$('dsAiConfig').open=false;});listen(window,'blur',()=>{serverHeld='';});
  aiUnbind=()=>{optionsCleanup();aiSocket?.off('arcade_ai_snapshot',receive);aiSocket?.off('connect',reconnect);aiSocket=null;serverWatching=false;serverHeld='';cancelAnimationFrame(s.raf);s.raf=0;};reconnect();
 }
 function start(seed=Date.now(),solo=false,raw=null,startedAt=0,training=false){serverWatching=false;aiActive=false;aiTraining=training&&aiOwner();cancelAnimationFrame(s.raf);const cfg=setSettings('tetris',raw||settings('tetris'));Object.assign(s,B.create({mode:cfg.mode,seed,bonuses:cfg.bonuses}),{solo,waiting:false,settings:{...cfg,dailyDate:raw?.dailyDate},startsAt:solo?0:performance.now()+Math.max(0,Number(startedAt)-Date.now()),reported:false,played:true,shownLevel:0,recordCache:null,last:performance.now(),fx:[],clearFx:[],visual:null,particles:[],message:'C’EST PARTI',until:performance.now()+950,keys:{},dir:0,repeat:0,preview:''});s.replay=solo&&presentation?{version:1,cols:s.cols,rows:s.rows,frames:[],last:-100}:null;captureReplay();!aiTraining&&event('start');status(`Solo${solo?'':' / en ligne'} · ${labels[s.mode]} · rotations X / Z · réserve C.`);if($('dsTetrisMode'))$('dsTetrisMode').value=cfg.mode;if($('dsTsMode'))$('dsTsMode').textContent=labels[cfg.mode];renderLobby();announceLevel();fit();



 if(!s.displayChosen&&!matchMedia('(pointer:coarse)').matches&&$('dsTetrisCanvas')?.clientWidth<s.cols*9)expand(true);



 draw();peers();s.raf=requestAnimationFrame(now=>{fit();loop(now);});}



 function loop(now){if(!$('dsTetrisCanvas')||(!s.running&&s.until<now)){s.raf=0;return;}const ms=Math.min(100,Math.max(0,now-s.last));s.last=now;if(s.running&&!s.paused&&now>=s.startsAt){if(s.dir){s.repeat-=ms;if(s.repeat<=0){B.move(s,s.dir);s.repeat+=35;}}if(aiActive)aiStep(now);else B.tick(s,ms,{soft:!!s.keys.ArrowDown});process();if(s.running)captureReplay();}draw(now);s.raf=requestAnimationFrame(loop);}



 function mini(k){if(!k)return '<span class="ts-empty">—</span>';const a=B.shapes[k],n=a[0].length;return `<span class="ts-piece-preview" style="--cols:${n};--piece:${B.colors[k]}">${a.flat().map(v=>`<i class="${v?'on':''}"></i>`).join('')}</span>`;}



 function fit(){



  const c=$('dsTetrisCanvas'),st=$('dsStageTetris');if(!c||!st)return;



  if(!st.getClientRects().length)return;



  if(c.width!==s.cols*32)c.width=s.cols*32;



  if(c.height!==s.rows*32)c.height=s.rows*32;



  const expanded=st.classList.contains('ts-expanded');



  const page=$('page');



  const viewportBottom=(window.visualViewport?.offsetTop||0)+(window.visualViewport?.height||innerHeight);



  const bottom=expanded?viewportBottom:Math.min(viewportBottom,page?.getBoundingClientRect().bottom??viewportBottom);



  const scrollTop=expanded?st.scrollTop:page?.scrollTop||0;



  const top=c.parentElement.getBoundingClientRect().top+scrollTop;



  const touch=st.querySelector('.ts-touch');



  const touchSpace=touch?.offsetHeight?touch.offsetHeight+10:0;



  // Account for the UI below the board, including page padding; scrolling must not hide the toolbar.

  const arena=st.querySelector('.ts-arena');

  const outerHeight=el=>{if(!el.getClientRects().length)return 0;const style=getComputedStyle(el);return el.offsetHeight+(parseFloat(style.marginTop)||0)+(parseFloat(style.marginBottom)||0);};

  let tail=(parseFloat(getComputedStyle(st).paddingBottom)||0)+(expanded?0:parseFloat(getComputedStyle(page).paddingBottom)||0);

  for(let el=arena?.nextElementSibling;el;el=el.nextElementSibling)tail+=outerHeight(el);

  const caption=st.querySelector('.ts-field-caption');if(caption)tail+=outerHeight(caption);

  const height=Math.max(14,bottom-top-touchSpace-tail-12);



  const width=Math.max(6,Math.floor(Math.min(c.closest('.ts-field').clientWidth,(height-2)*s.cols/s.rows+2)));



  c.parentElement.style.setProperty('--ts-board-width',width+'px');



 }



 function expand(value,userChoice=false){



  const st=$('dsStageTetris');if(!st)return;



  if(userChoice)s.displayChosen=true;



  st.classList.toggle('ts-expanded',value);



  const b=$('dsTetrisExpand');if(b){b.textContent=value?'Réduire':'Agrandir';b.setAttribute('aria-pressed',String(value));}



  s.keys={};s.dir=0;fit();draw();



  requestAnimationFrame(()=>{fit();draw();});



 }







 function effects(e){



  if(reduced())return;



  const now=performance.now();



  if(e.type==='placed')s.fx.push({...e,born:now,until:now+180});



  if(e.type==='clear'){



   pulse={at:now,kind:1,row:e.rows[0]/s.rows};



   e.rows.forEach((row,i)=>(e.cells?.[i]||[]).forEach((k,x)=>{



    if(!k)return;



    // Bounded, deterministic cosmetic particles; never consume the game's RNG.



    const intensity=quality==='low'?2:Math.min(7,2+Math.floor((s.level-1)/3));



    for(let p=0;p<intensity;p++){



     const angle=(x*1.9+p*2.4+row)*1.7;



     const life=340+intensity*45+p*18;



     s.particles.push({x:x+.5,y:row+.5,vx:Math.cos(angle)*(2+intensity),vy:-2-Math.abs(Math.sin(angle))*(2+intensity),color:B.colors[k]||'#b9c8df',born:now,until:now+life});



    }



   }));



   s.particles=s.particles.slice(-320);



  }



 }



 function drop(){



  if(!s.running||s.paused)return;



  const y=B.ghost(s),now=performance.now();



  if(!reduced()&&y>s.y)pulse={at:now,kind:3,row:y/s.rows};



  if(!reduced()&&y>s.y)s.fx.push({type:'drop',x:s.x,y:s.y,to:y,shape:s.piece.shape.map(r=>r.slice()),color:B.colors[s.piece.k],born:now,until:now+170});



  B.hardDrop(s);



 }



 function block(ctx,cell,x,y,color,{ghost=false,alpha=1}={}){



  const px=x*cell+1,py=y*cell+1,size=cell-2;



  ctx.globalAlpha=alpha;



  if(ghost){



   ctx.fillStyle=color;ctx.globalAlpha=alpha*.13;ctx.fillRect(px,py,size,size);



   ctx.globalAlpha=alpha*.8;ctx.strokeStyle=color;ctx.lineWidth=1.5;



   ctx.strokeRect(px+1,py+1,size-2,size-2);



  }else{



   ctx.fillStyle=color;ctx.fillRect(px,py,size,size);



   ctx.fillStyle='rgba(255,255,255,.35)';ctx.fillRect(px,py,size,3);ctx.fillRect(px,py,3,size);



   ctx.fillStyle='rgba(0,0,0,.28)';ctx.fillRect(px,py+size-3,size,3);ctx.fillRect(px+size-3,py,3,size);



   ctx.fillStyle='rgba(255,255,255,.1)';ctx.fillRect(px+6,py+6,size-12,size-12);



  }



  ctx.globalAlpha=1;



 }



 function draw(now=performance.now()){



  const c=$('dsTetrisCanvas');if(!c||c.closest('#dsArcadeHub')?.hidden)return;



  const ctx=c.getContext('2d'),cell=c.width/s.cols,quiet=reduced();



  if(shaderCanvas){



   shaderCanvas.hidden=quiet||quality!=='full'||!shaderDraw;



   if(!shaderCanvas.hidden)shaderDraw(now,s.level,pulse);



  }



  ctx.fillStyle='#0e1117';ctx.fillRect(0,0,c.width,c.height);



  ctx.fillStyle='#1c2736';ctx.fillRect(0,0,c.width,cell*2);



  ctx.strokeStyle='rgba(170,186,208,.12)';ctx.lineWidth=1;



  for(let y=0;y<s.rows;y++)for(let x=0;x<s.cols;x++){



   ctx.strokeRect(x*cell+.5,y*cell+.5,cell,cell);



   const v=s.board[y]?.[x];if(v)block(ctx,cell,x,y,B.colors[v]||'#677493');



  }



  // The entire board is rendered, including both spawn rows.



  ctx.save();ctx.setLineDash([6,5]);ctx.strokeStyle='#91acc8';ctx.lineWidth=1.5;



  ctx.beginPath();ctx.moveTo(0,2*cell);ctx.lineTo(c.width,2*cell);ctx.stroke();ctx.restore();



  if(s.running&&s.piece){



   const gy=B.ghost(s),key=s.pieces+'/'+s.piece.k+'/'+s.held;



   if(!s.visual||s.visual.key!==key||quiet)s.visual={key,x:s.x,y:s.y,at:now};



   const v=s.visual;if(v.rotation!==s.rotation){const previous=v.rotation??s.rotation;const delta=(s.rotation-previous+4)%4;const oldAngle=(v.turnFrom||0)*Math.pow(1-Math.min(1,Math.max(0,(now-(v.turnAt||0))/120)),3);v.turnFrom=oldAngle-(delta===3?-1:delta)*Math.PI/2;v.turnAt=now;v.rotation=s.rotation;}const turn=quiet?0:(v.turnFrom||0)*Math.pow(1-Math.min(1,Math.max(0,(now-(v.turnAt||0))/120)),3);const dt=Math.max(0,Math.min(100,now-v.at));



   const blend=quiet||s.paused||now<s.startsAt?1:1-Math.exp(-dt/22);



   v.x+=(s.x-v.x)*blend;v.y+=(s.y-v.y)*blend;v.at=now;



   if(Math.abs(v.x-s.x)<.01)v.x=s.x;if(Math.abs(v.y-s.y)<.01)v.y=s.y;



   s.piece.shape.forEach((r,y)=>r.forEach((on,x)=>{if(on&&gy+y>=0)block(ctx,cell,s.x+x,gy+y,B.colors[s.piece.k],{ghost:true});}));



   s.piece.shape.forEach((r,y)=>r.forEach((on,x)=>{if(on&&v.y+y>=0){ctx.save();const cx=(v.x+s.piece.shape.length/2)*cell,cy=(v.y+s.piece.shape.length/2)*cell;ctx.translate(cx,cy);ctx.rotate(turn);ctx.translate(-cx,-cy);block(ctx,cell,v.x+x,v.y+y,B.colors[s.piece.k]);ctx.restore();}}));



  }



  s.clearFx=s.clearFx.filter(f=>now<f.until);



  s.fx=s.fx.filter(f=>now<f.until);



  s.particles=s.particles.filter(f=>now<f.until);



  if(quiet){s.fx=[];s.particles=[];}else{



   for(const f of s.fx){



    const a=(f.until-now)/(f.until-f.born);



    if(f.type==='drop'){



     ctx.globalAlpha=a*.18;ctx.fillStyle=f.color;



     f.shape.forEach((r,y)=>r.forEach((on,x)=>{if(on)ctx.fillRect((f.x+x)*cell+3,(f.y+y)*cell,cell-6,(f.to-f.y+1)*cell);}));



     ctx.globalAlpha=1;



    }



    if(f.type==='placed'||f.type==='lock'){



     ctx.globalAlpha=a*.65;ctx.fillStyle='#fff';



     f.shape.forEach((r,y)=>r.forEach((on,x)=>{if(on)ctx.fillRect((f.x+x)*cell+2,(f.y+y)*cell+2,cell-4,cell-4);}));



     ctx.globalAlpha=1;



    }



   }



   for(const f of s.clearFx){ctx.fillStyle='rgba(226,239,255,'+((f.until-now)/450)+')';ctx.fillRect(0,f.row*cell,c.width,cell);}



   for(const p of s.particles){



    const t=(now-p.born)/1000;ctx.globalAlpha=(p.until-now)/(p.until-p.born);ctx.fillStyle=p.color;



    ctx.fillRect((p.x+p.vx*t)*cell,(p.y+p.vy*t+6*t*t)*cell,4,4);



   }



   ctx.globalAlpha=1;



  }



 const overlay=$('dsTetrisOverlay');if(overlay){const text=!s.running&&!s.played?(s.room?'EN ATTENTE':'PRÊT À JOUER ?'):s.paused&&s.running?'PAUSE':s.running&&now<s.startsAt?String(Math.max(1,Math.ceil((s.startsAt-now)/1000))):!s.running?s.message:now<s.until&&now>=s.levelUntil?s.message:'';if(overlay.textContent!==text)overlay.textContent=text;overlay.classList.toggle('show',!!text);}



 const banner=$('dsTsLevelBanner');



 if(banner)banner.classList.toggle('visible',s.running&&!s.paused&&now>=s.startsAt&&now<s.levelUntil);



 for(const [id,val]of Object.entries({dsTsScore:s.score.toLocaleString('fr-FR'),dsTsLines:s.lines,dsTsLevel:s.level,dsTsCombo:Math.max(0,s.combo+1),dsTsEnergy:s.bonuses?Math.floor(s.energy)+'%':'OFF',dsTsGoal:s.target?Math.max(0,s.target-s.lines):'∞',dsTsTime:(s.elapsed/1000).toFixed(1)+'s',dsTsRecord:aiTraining?aiServerBest:records()[s.settings?.dailyDate?'daily-'+s.settings.dailyDate:s.mode]?.score||0})){const el=$(id);if(el&&el.textContent!==String(val))el.textContent=val;}



 const sig=`${s.held}/${s.next.join(',')}/${s.canHold}`;if(s.preview!==sig){s.preview=sig;$('dsTsHoldPreview').innerHTML=mini(s.held);$('dsTsNextQueue').innerHTML=s.next.slice(0,5).map(k=>mini(k)).join('');$('dsTsHoldPreview').classList.toggle('used',!s.canHold);}



 if($('dsTsEnergyBar'))$('dsTsEnergyBar').style.width=s.energy+'%';if($('dsTetrisPulse'))$('dsTetrisPulse').disabled=!s.running||!s.bonuses||s.energy<100;



 const p=$('dsTetrisPause');if(p){p.disabled=serverWatching||!s.running||!s.solo;p.textContent=s.paused?'Reprendre':'Pause';}



 }



 function peers(){const root=$('dsTetrisPeers');if(!root)return;const drawer=root.closest('.ts-rival-drawer');if(drawer){const count=s.players.filter(p=>p.username.toLowerCase()!==me().toLowerCase()).length;drawer.hidden=count===0;drawer.querySelector('summary').textContent='Adversaires · '+count;}const cols=s.settings?.cols||s.cols,rows=s.settings?.rows||s.rows,cell=120/cols,h=Math.round(cell*rows);root.innerHTML=s.players.filter(p=>p.username.toLowerCase()!==me().toLowerCase()).map(p=>`<article class="ts-rival"><header><strong>${esc(p.username)}</strong><small>${p.connected===false?'Reconnexion':p.alive===false?'Éliminé':(p.score||0)+' pts'}</small></header><canvas data-rival="${esc(p.username)}" width="120" height="${h}"></canvas></article>`).join('')||'<div class="ts-solo-note">Un terrain clair.<br>Une pièce à la fois.</div>';for(const c of root.querySelectorAll('canvas')){const g=s.peers.get(c.dataset.rival)?.board||[],ctx=c.getContext('2d');ctx.fillStyle='#0a1020';ctx.fillRect(0,0,120,h);g.slice(0,rows).forEach((r,y)=>r.forEach((v,x)=>{if(v){ctx.fillStyle='#93a6df';ctx.fillRect(x*cell+1,y*cell+1,cell-2,cell-2);}}));}}



 function keys(e){if(serverKey(e))return;const st=$('dsStageTetris');if(!allowed(st)||e.target?.closest?.('input,textarea,select,[contenteditable],[role=listbox],[role=radiogroup],[data-no-game-keys]'))return;const k=e.key;if(k==='Escape'&&st.classList.contains('ts-expanded')){e.preventDefault();expand(false,true);return;}if(!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp',' ','x','X','z','Z','c','C','a','A','v','V','p','P','Escape'].includes(k))return;e.preventDefault();if(e.repeat)return;if(k==='p'||k==='P'||k==='Escape'){if(s.solo&&s.running&&!serverWatching){s.paused=!s.paused;s.keys={};s.dir=0;s.last=performance.now();draw();}return;}if(!s.running||s.paused||performance.now()<s.startsAt)return;



 if(k==='ArrowLeft'||k==='ArrowRight'){s.keys[k]=true;s.dir=k==='ArrowLeft'?-1:1;s.repeat=150;action(()=>B.move(s,s.dir));}else if(k==='ArrowDown'){s.keys[k]=true;s.fall=0;s.softActive=true;action(()=>B.move(s,0,1,true));}else if(['ArrowUp','x','X'].includes(k))action(()=>B.rotate(s,1));else if(['z','Z'].includes(k))action(()=>B.rotate(s,-1));else if(k===' ')action(drop);else if(k.toLowerCase()==='c')action(()=>B.hold(s));else if(k.toLowerCase()==='a')action(()=>B.swap(s));else if(k.toLowerCase()==='v')action(()=>B.pulse(s));}



 function release(k){if(["ArrowLeft","ArrowRight","ArrowDown"].includes(k))serverHeld="";delete s.keys[k];if(k==='ArrowDown'){s.fall=0;s.softActive=false;}if(k==='ArrowLeft'||k==='ArrowRight'){s.dir=s.keys.ArrowLeft?-1:s.keys.ArrowRight?1:0;s.repeat=150;}}



 function mount(){const st=$('dsStageTetris');if(!st||st.dataset.mounted)return;st.dataset.mounted='1';st.innerHTML=`<div class="ds-game-topbar"><button class="ds-game-btn" data-back>← Arcade</button><h2>Tetris Clash <small>DOCSPACE · ARCADE</small></h2><span class="grow"></span><select id="dsTetrisMode" class="ds-game-input" aria-label="Mode Tetris">${Object.entries(labels).map(([id,v])=>`<option value="${id}">${v}</option>`).join('')}</select><button id="dsTetrisSolo" class="ds-game-btn primary">Jouer en solo</button><button id="dsTetrisExpand" class="ds-game-btn" aria-pressed="false" title="Agrandir le jeu dans toute la fenêtre">Agrandir</button></div><div class="ts-arena"><aside class="ts-left"><div class="ts-panel"><small>RÉSERVE · C</small><div id="dsTsHoldPreview"></div></div><div class="ts-panel ts-instructions"><small>COMMANDES</small><p>← → déplacement<br>↓ descente douce<br>X / ↑ rotation droite<br>Z rotation gauche<br>Espace chute immédiate<br>C pièce en réserve</p><button class="ds-game-btn" id="dsTetrisPause">Pause</button></div></aside><div class="ts-field"><div class="ts-spawn-label"><i></i> Zone d’apparition · 2 lignes</div><div class="ts-board-wrap"><canvas id="dsTetrisCanvas" aria-label="Terrain Tetris"></canvas><canvas id="dsClashShader" width="128" height="256" aria-hidden="true" hidden></canvas><section id="dsTetrisLobby" class="ts-ready-room" hidden></section><div id="dsTetrisOverlay" class="ts-overlay show">PRÊT ?</div><div id="dsTsLevelBanner" class="ts-level-banner" role="status"></div><div class="ts-meter"><i id="dsTsEnergyBar"></i></div></div><div class="ts-field-caption">↓ Descente douce <span>Espace · chute immédiate</span></div></div><aside class="ts-right"><div class="ts-panel"><small>À SUIVRE · 5</small><div id="dsTsNextQueue"></div></div></aside><div class="ts-score-panel ds-game-side"><span id="dsTsMode" class="ts-eyebrow">${labels[settings('tetris').mode]||'TETRIS CLASH'}</span><div class="ts-score"><strong id="dsTsScore">0</strong><small>POINTS</small></div><div class="ts-stats">${[['dsTsLines','Lignes'],['dsTsLevel','Niveau'],['dsTsCombo','Combo'],['dsTsTime','Temps'],['dsTsGoal','Reste à faire'],['dsTsRecord','Record local']].map(([id,label])=>`<div><strong id="${id}">0</strong><small>${label}</small></div>`).join('')}</div><div class="ds-game-status">Choisis ton mode, puis lance une partie.</div><div class="clash-replay-tools"><button class="ds-game-btn" id="dsClashReplay">Dernier replay</button><select id="dsClashEffects" class="ds-game-input" aria-label="Effets graphiques"><option value="full">Effets complets</option><option value="low">Effets sobres</option><option value="off">Effets désactivés</option></select></div><details class="ts-online"><summary>Jouer entre amis · 2–4</summary><input id="dsTetrisCode" class="ds-game-input" value="CLASH" maxlength="20" aria-label="Code Tetris"><button id="dsTetrisJoin" class="ds-game-btn">Rejoindre</button></details><div class="ts-bonus"><span id="dsTsEnergy">0%</span><button id="dsTetrisPulse" class="ds-game-btn">Pulse · V</button><small>Bonus : A échange la prochaine pièce.</small></div></div></div><div class="game-touch-controls ts-touch">${[['←','ArrowLeft'],['↶','z'],['↷','ArrowUp'],['→','ArrowRight'],['↓','ArrowDown'],['Chute',' '],['Réserve','c'],['Pause','p']].map(([label,key])=>`<button type="button" data-ts-key="${esc(key)}">${label}</button>`).join('')}</div><div id="dsTetrisPeers" class="ts-rivals"></div>`;



 const lobby=$('dsTetrisLobby');st.querySelector('.ts-arena').before(lobby);lobby.style.cssText='position:relative;inset:auto;z-index:auto;max-height:180px;margin:8px 0;border-radius:12px;overflow:auto';
 shaderCanvas=$('dsClashShader');



 const qualityPicker=$('dsClashEffects');



 qualityPicker.value=quality;



 function updateShader(){



  if(quality==='full'&&!reduced()&&!shaderDraw&&presentation){



   try{shaderDraw=presentation.shader(shaderCanvas);}catch{}



  }



 }



 shaderDraw=null;



 updateShader();



 qualityPicker.onchange=()=>{quality=qualityPicker.value;try{localStorage.setItem('docspace.clash.effects',quality);}catch{}updateShader();draw();};



 try{previousReplay=JSON.parse(localStorage.getItem(replayKey())||'null');}catch{previousReplay=null;}



 const replayButton=$('dsClashReplay');



 replayButton.disabled=!presentation||!previousReplay?.frames?.length;



 replayButton.onclick=()=>presentation.showReplay(previousReplay);



 const difficulty=document.createElement('p');



 difficulty.className='clash-difficulty';



 difficulty.textContent='10 lignes par niveau · 5 niveaux par étape';



 st.querySelector('.ts-score-panel').append(difficulty);



 const touch=st.querySelector('.ts-touch');st.querySelector('.ts-score-panel').before(touch);



 st.querySelector('[data-back]').onclick=()=>{expand(false);back();};$('dsTetrisExpand').onclick=()=>expand(!st.classList.contains('ts-expanded'),true);$('dsTetrisSolo').onclick=()=>{const enlarged=st.classList.contains('ts-expanded');stop(true);if(enlarged)expand(true);start(Date.now(),true,{...settings('tetris'),mode:$('dsTetrisMode').value});};$('dsTetrisJoin').onclick=()=>join($('dsTetrisCode').value,false,{...settings('tetris'),mode:$('dsTetrisMode').value});$('dsTetrisPulse').onclick=()=>action(()=>B.pulse(s));$('dsTetrisPause').onclick=()=>keys({key:'p',preventDefault(){}});$('dsTetrisMode').value=settings('tetris').mode;const rivals=$('dsTetrisPeers'),drawer=document.createElement('details');drawer.className='ts-rival-drawer';drawer.hidden=true;drawer.innerHTML='<summary>Adversaires</summary>';st.append(drawer);drawer.append(rivals);mountAi(st);listen(document,'keydown',keys);listen(document,'keyup',e=>release(e.key));listen(window,'blur',()=>{s.keys={};s.dir=0;});const resize=()=>requestAnimationFrame(()=>{if(st.isConnected){fit();draw();}});



 listen(window,'resize',resize);



 if(window.visualViewport)listen(window.visualViewport,'resize',resize);



 const observer=new ResizeObserver(resize);



 for(const element of [st.querySelector('.ds-game-topbar'),st.querySelector('.ts-touch'),$('page')])if(element)observer.observe(element);



 s.resizeObserver=observer;



 for(const b of st.querySelectorAll('[data-ts-key]')){listen(b,'pointerdown',e=>{e.preventDefault();b.setPointerCapture?.(e.pointerId);keys({key:b.dataset.tsKey,preventDefault(){}});});listen(b,'pointerup',()=>release(b.dataset.tsKey));listen(b,'pointercancel',()=>release(b.dataset.tsKey));listen(b,'lostpointercapture',()=>release(b.dataset.tsKey));}



 fit();draw();peers();}



 function join(code,rejoin=false,raw=null){if(!sock()?.connected)return status('Connexion requise.');if(!rejoin)stop(true);const cfg=setSettings('tetris',raw||settings('tetris'));s.settings=cfg;if(!rejoin)Object.assign(s,B.create({mode:cfg.mode,bonuses:cfg.bonuses}),{running:false,played:false,startsAt:0});s.room=String(code||'CLASH').trim().toUpperCase().replace(/[^A-Z0-9_-]/g,'').slice(0,16)||'CLASH';s.solo=false;s.paused=false;s.waiting=true;renderLobby();fit();draw();C.save('tetris',s.room);$('dsTetrisCode').value=s.room;status(rejoin?'Reconnexion…':'En attente des autres joueurs…');sock().emit('arcade_tetris_join',{code:s.room,settings:cfg,manualReady:raw?.inviteAccepted!==true});}



 function lobbyAvatar(username){



  const user=window.DocSpace?.state?.users?.find(row=>row.username.toLowerCase()===username.toLowerCase());



  const avatar=user?.avatarUrl||user?.avatar;



  if(typeof avatar==='string'&&(/^(https?:\/\/|\/uploads\/)/i.test(avatar)||/^data:image\/(png|jpeg|webp|gif);base64,/i.test(avatar))){



   return `<img class="ts-lobby-avatar" src="${esc(avatar)}" alt="">`;



  }



  return `<span class="ts-lobby-avatar" aria-hidden="true">${esc(username.slice(0,2).toUpperCase())}</span>`;



 }



 function renderLobby(){



  const lobby=$('dsTetrisLobby');



  if(!lobby)return;



  lobby.hidden=!s.room||!s.waiting;



  if(lobby.hidden)return;



  const self=s.players.find(player=>player.username.toLowerCase()===me().toLowerCase());



  lobby.innerHTML=`<h3>Lobby · ${esc(s.room)}</h3><div class="ts-ready-members">${s.players.map(player=>`<div>${lobbyAvatar(player.username)}<strong>${esc(player.username)}</strong><small>${player.connected===false?'Déconnecté':player.ready?'Prêt':'En attente'}</small></div>`).join('')}</div>`;



  if(self){



   const button=document.createElement('button');button.type='button';button.className='ds-game-btn primary';



   button.textContent=self.ready?'Annuler · Prêt':'Je suis prêt';



   button.onclick=()=>sock()?.emit('arcade_tetris_ready',{code:s.room,ready:!self.ready});



   lobby.append(button);



  }



 }



 function room(d){if(d.code!==s.room)return;s.waiting=!d.started;s.players=d.players||[];if(d.settings)s.settings=setSettings('tetris',d.settings);renderLobby();fit();draw();peers();if(d.started&&s.running&&s.paused){s.paused=false;s.last=performance.now();cancelAnimationFrame(s.raf);s.raf=requestAnimationFrame(loop);}status(d.started?'Bataille en cours':`Lobby · ${s.players.filter(p=>p.connected!==false).length}/${d.settings?.maxPlayers||4} · départ à ${d.settings?.startPlayers||2}`);}



 function peer(d){if(!s.room||d.username.toLowerCase()===me().toLowerCase())return;s.peers.set(d.username,d);const p=s.players.find(p=>p.username===d.username);if(p)Object.assign(p,d);peers();}



 function garbage(d){if(!s.room)return;s.garbage=Math.min(40,s.garbage+Math.max(0,Number(d.lines)||0));flash('+'+d.lines+' LIGNES · '+(d.from||'rival'));draw();}



 function win(d){if(!s.room)return;s.running=false;flash(d.winner?d.winner+' GAGNE':'MANCHE TERMINÉE');status(d.winner?d.winner+' gagne !':'Manche terminée.');draw();}



 function stop(explicit=false){serverWatching=false;expand(false);cancelAnimationFrame(s.raf);s.raf=0;s.keys={};s.dir=0;if(explicit){s.played=false;s.paused=false;if(s.room&&sock()?.connected)sock().emit('arcade_tetris_leave',{code:s.room});s.running=false;s.room='';s.players=[];s.peers.clear();renderLobby();C.clear();}else s.paused=true;}



 function readyNext(){



  if(!s.room||!s.waiting)return false;



  sock()?.emit('arcade_tetris_ready',{code:s.room,ready:true});



  return true;



 }



 return{state:s,mount,start,join,stop,room,peer,garbage,win,readyNext,dispose(){aiUnbind();s.resizeObserver?.disconnect();}};



}};



})();
