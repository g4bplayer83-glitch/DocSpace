/* DocSpace Community V58. Presentation adapter; existing authenticated modules own all actions. */
(() => {
  'use strict';
  const D=window.DocSpace;if(!D||!document.getElementById('app'))return;
  const {state,esc,icon}=D,$=id=>document.getElementById(id);
  const paths={play:'<path d="m8 5 11 7-11 7Z"/>',diamond:'<path d="m12 2 9 10-9 10L3 12Z"/><path d="m12 7 4 5-4 5-4-5Z"/>',music:'<path d="M9 18V5l12-3v13M9 9l12-3"/><ellipse cx="6" cy="18" rx="3" ry="3"/><ellipse cx="18" cy="15" rx="3" ry="3"/>',cube:'<path d="m12 2 9 5v10l-9 5-9-5V7Zm0 10v10M3 7l9 5 9-5M7.5 4.5l9 5"/>',film:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 3v18M17 3v18M3 8h4m-4 8h4m10-8h4m-4 8h4"/>',tools:'<path d="M14 6a5 5 0 0 0-6 6L3 17a3 3 0 0 0 4 4l5-5a5 5 0 0 0 6-6l-3 3-4-4Z"/>',shield:'<path d="m12 2 9 4v6c0 5-9 10-9 10S3 17 3 12V6Z"/>',news:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 9h8m-8 4h8m-8 4h4"/>',dots:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>'};
  const glyph=n=>paths[n]?`<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[n]}</svg>`:icon(n);
  document.body.classList.add('docspace-v58');
  // One-time reversible appearance migration. No profile, session, drafts or other preferences changed.
  try{if(!localStorage.getItem('docspace.test.pro.ui.v58.appearance')){localStorage.setItem('docspace.test.pro.ui.v58.previous-theme',String(D.preferences.theme||'default'));D.preferences.theme='liquidglass';localStorage.setItem('docspace.test.pro.preferences',JSON.stringify(D.preferences));localStorage.setItem('docspace.test.pro.ui.v58.appearance','1');D.preferences&&window.DocSpaceFeatures?.applyTheme();}}catch{}
  const app=$('app');
  const title=document.createElement('div');title.className='v58-titlebar';title.innerHTML=`<span class="v58-brand-mark">${glyph('diamond')}</span><strong>DocSpace</strong><span class="v58-title-spacer"></span><span class="v58-build" title="Interface Community 58.1.0">Community</span>`;app.prepend(title);
  const header=document.querySelector('#sidebar>header');header.classList.add('v58-server-header');
  $('sidebar-title').textContent='DocSpace Community';
  const menu=document.createElement('button');menu.type='button';menu.className='v58-server-menu';menu.setAttribute('aria-label','Nouveautés et patchs');menu.title='Nouveautés et patchs';menu.innerHTML=glyph('news');menu.addEventListener('click',()=>window.DocSpaceSocial?.patches());header.append(menu);
  async function showReleaseNews(){
    if(new URLSearchParams(location.search).has('ai_voice_studio'))return;
    const username=String(state.me?.username||'').toLowerCase();
    if(!username)return;
    try{
      const response=await fetch('/patchnotes.json',{cache:'no-cache'});
      if(!response.ok)return;
      const data=await response.json(), latest=data.versions?.[0];
      if(!latest || String(state.me?.username||'').toLowerCase()!==username || app.hidden)return;
      const key='docspace.news.seen.'+username;
      if(localStorage.getItem(key)===(data.build||latest.version)||$('docspace-release-news')||document.querySelector('dialog[open]'))return;
      const dialog=document.createElement('dialog');
      dialog.id='docspace-release-news';
      if(latest.event==='christmas')dialog.classList.add('ds-news-winter');
      dialog.setAttribute('aria-labelledby','docspace-news-title');
      dialog.innerHTML='<div class="ds-news-frame"><header><span>◆</span> Nouveautés <span>◆</span></header><button type="button" class="ds-news-close" aria-label="Fermer">×</button><div class="ds-news-body"><small></small><h2 id="docspace-news-title"></h2><ul></ul><button type="button" class="primary ds-news-read">Lire le patch complet</button></div></div>';
      dialog.querySelector('small').textContent='DocSpace '+latest.version;
      dialog.querySelector('h2').textContent=latest.title;
      for(const change of (latest.changes||[]).slice(0,3)){
        const li=document.createElement('li');li.textContent=change;dialog.querySelector('ul').append(li);
      }
      if(latest.event==='christmas'&&window.DocSpace380){
        const eventButton=document.createElement('button');
        eventButton.type='button';eventButton.className='ds-news-calendar';
        eventButton.textContent='Voir le calendrier';
        eventButton.onclick=()=>{dialog.close();window.DocSpace380.open('christmas');};
        dialog.querySelector('.ds-news-body').append(eventButton);
      }
      dialog.querySelector('.ds-news-close').onclick=()=>dialog.close();
      dialog.querySelector('.ds-news-read').onclick=()=>{dialog.close();window.DocSpaceSocial?.patches();};
      dialog.addEventListener('close',()=>{dialog.remove();if(menu.getClientRects().length)menu.focus();},{once:true});
      document.body.append(dialog);
      dialog.showModal();
      localStorage.setItem(key,data.build||latest.version);
    }catch{}
  }
  window.addEventListener('docspace:connected',()=>setTimeout(showReleaseNews,900));
  if(state.ready)setTimeout(showReleaseNews,900);
  const scroll=document.querySelector('.sidebar-scroll');
  const search=document.createElement('label');search.className='v58-channel-search';search.innerHTML=`${glyph('search')}<input type="search" id="v58-channel-search" aria-label="Rechercher un salon ou une conversation" placeholder="Rechercher un salon" autocomplete="off">`;scroll.prepend(search);
  const dms=document.createElement('button');dms.type='button';dms.className='nav-item v58-dms';dms.dataset.view='dms';dms.innerHTML=`${glyph('chat')}<span>Messages privés</span>`;search.after(dms);
  const empty=document.createElement('p');empty.id='v58-search-empty';empty.className='v58-empty';empty.textContent='Aucun salon trouvé.';empty.hidden=true;$('voice-list').after(empty);
  const apps=document.createElement('details');apps.id='v58-apps';apps.open=true;apps.className='v58-apps';apps.innerHTML='<summary>ESPACE DOCSPACE</summary><div class="v58-app-links"></div>';
  empty.after(apps);const links=apps.querySelector('div');
  const add=(name,symbol,attributes)=>{const b=document.createElement('button');b.type='button';b.className='nav-item';b.innerHTML=`${glyph(symbol)}<span>${name}</span>`;for(const [key,value] of Object.entries(attributes))b.setAttribute(key,value);links.append(b);return b;};
  $('docspace-music-v57')?.remove();
  add('Fichiers','folder',{'data-view':'files'});
  const studio=add('Studio vocal','mic',{'data-v58-studio':'','aria-label':'Studio vocal (nouvel onglet)'});studio.hidden=true;studio.title='Studio vocal · nouvel onglet';studio.addEventListener('click',()=>window.DocSpaceV48Voice?.open());
  add('Minecraft','cube',{'data-minecraft-entry':''});add('Arcade','game',{'data-view':'arcade'});add('YouTube','play',{'data-view':'youtube'});
  const tools=add('Outils','tools',{'data-v58-tools':''});
  const admin=add('Administration','shield',{'data-feature':'admin'});admin.classList.add('v58-admin');
  // Existing tools, stats, invites, themes and friends remain reachable in one accessible dialog.
  tools.addEventListener('click',()=>{window.DocSpaceFeatures?.showDialog('Outils DocSpace',`<p class="section-note">Tous tes outils, réunis au même endroit.</p><div class="v58-tools-grid">${[['quick','search','Recherche globale'],['friends','users','Amis'],['presence','users','Présence'],['soundboard','volume','Soundboard'],['leaderboard','shield','Classement'],['stats','game','Statistiques'],['game-invite','game','Inviter à jouer'],['invite','chat','Invitation au serveur'],['patches','folder','Nouveautés'],['themes','diamond','Thèmes'],['settings','settings','Paramètres']].map(([action,symbol,label])=>`<button type="button" data-feature="${action}">${glyph(symbol)}<span>${label}</span></button>`).join('')}</div>`,'tools-v58');});
  const rail=document.querySelector('.rail');
  for(const b of rail.querySelectorAll('button')){if(b.matches('.rail-logo')){b.innerHTML=glyph('diamond');b.title='Accueil DocSpace';}else if(b.matches('[data-minecraft-entry]'))b.innerHTML=glyph('cube');else if(b.matches('[data-ai40-open]'))b.innerHTML=glyph('mic');}
  // Add a genuine quick-navigation control instead of inventing server-creation functionality.
  const quick=document.createElement('button');quick.type='button';quick.dataset.feature='quick';quick.title='Rechercher dans DocSpace';quick.setAttribute('aria-label','Rechercher dans DocSpace');quick.innerHTML=glyph('plus');rail.querySelector('.rail-grow').before(quick);
  const voice=$('voice-panel');voice.classList.add('v58-voice-dock');
  const self=document.querySelector('.self-card');const dock=document.createElement('div');dock.className='v58-account-dock';self.before(dock);dock.append(self);
  const actions=document.createElement('div');actions.className='v58-account-actions';actions.innerHTML=`<button type="button" data-v58-voice-control="mic-toggle" aria-label="Microphone" title="Microphone">${glyph('mic')}</button><button type="button" data-v58-voice-control="audio-toggle" aria-label="Casque" title="Casque">${glyph('headphones')}</button><button type="button" data-settings aria-label="Paramètres" title="Paramètres">${glyph('settings')}</button>`;dock.append(actions);
  actions.addEventListener('click',event=>{const b=event.target.closest('[data-v58-voice-control]');if(!b)return;if(voice.hidden)return window.DocSpaceFeatures?.openFeature('settings');$(b.dataset.v58VoiceControl)?.click();});
  function syncVoice(){actions.querySelectorAll('[data-v58-voice-control]').forEach(b=>{const source=$(b.dataset.v58VoiceControl);const muted=source?.classList.contains('danger')||source?.getAttribute('aria-pressed')==='true';b.classList.toggle('danger',!!muted);b.setAttribute('aria-pressed',String(!!muted));b.title=voice.hidden?'Réglages audio':source?.getAttribute('aria-label')||b.title;});}
  const permissionSource=rail.querySelector('[data-ai40-open]');if(permissionSource){const sync=()=>{studio.hidden=permissionSource.hidden;};new MutationObserver(sync).observe(permissionSource,{attributes:true,attributeFilter:['hidden']});sync();}
  const voiceObserver=new MutationObserver(syncVoice);voiceObserver.observe(voice,{subtree:true,attributes:true,attributeFilter:['hidden','class','aria-pressed']});syncVoice();
  const normalize=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  function filterNavigation(){const query=normalize($('v58-channel-search').value.trim());let hits=0;
    for(const row of $('nav-list').querySelectorAll('.hub-nav-channel, .nav-item[data-peer], .nav-item[data-channel]')){if(row.matches('.nav-item[data-channel]')&&row.closest('.hub-nav-channel'))continue;const b=row.matches('button')?row:row.querySelector('[data-channel]');const match=!query||normalize(b?.dataset.channel||b?.dataset.peer||row.textContent).includes(query);row.hidden=!match;if(match)hits++;}
    for(const group of $('nav-list').querySelectorAll('details')){const rows=[...group.querySelectorAll('.hub-nav-channel')];group.hidden=!!query&&!rows.some(r=>!r.hidden);group.classList.toggle('v58-search-expanded',!!query);}
    for(const b of $('voice-list').querySelectorAll('[data-voice-room]')){const match=!query||normalize(b.textContent).includes(query);b.hidden=!match;const users=b.nextElementSibling;if(users?.classList.contains('voice-users'))users.hidden=!match;if(match)hits++;}
    empty.hidden=!query||hits>0;empty.textContent=state.view==='dms'?'Aucune conversation trouvée.':'Aucun salon trouvé.';
  }
  $('v58-channel-search').addEventListener('input',filterNavigation);$('v58-channel-search').addEventListener('keydown',event=>{if(event.key==='Escape'){$('v58-channel-search').value='';filterNavigation();}});
  const render=window.renderNavigation;
  window.renderNavigation=function(...args){render.apply(this,args);window.DocSpaceFeatures?.refreshVoiceNavigation?.();$('sidebar-title').textContent=state.view==='dms'?'Messages privés':'DocSpace Community';$('v58-channel-search').placeholder=state.view==='dms'?'Rechercher une conversation':'Rechercher un salon';filterNavigation();syncView();};
  function syncView(){document.body.dataset.communityView=state.view;dms.classList.toggle('active',state.view==='dms');for(const b of links.querySelectorAll('[data-view]'))b.classList.toggle('active',b.dataset.view===state.view);const c=state.channels.find(c=>c.name===state.channel);if(state.view==='channels'&&c?.description)$('view-description').textContent=c.description;const topSearch=$('conversation-search');if(topSearch&&!topSearch.querySelector('.v58-search-label')){const label=document.createElement('span');label.className='v58-search-label';label.textContent='Rechercher dans ce salon';topSearch.append(label);}if(topSearch?.querySelector('.v58-search-label'))topSearch.querySelector('.v58-search-label').textContent=state.view==='dms'?'Rechercher dans ce message':'Rechercher dans ce salon';}
  window.addEventListener('docspace:navigate',syncView);
  window.addEventListener('docspace:connected',()=>{const key='docspace.test.pro.ui.v58.entry.'+String(state.me?.username||'').toLowerCase();try{if(!localStorage.getItem(key)){localStorage.setItem(key,'1');if(state.view==='home'&&!location.hash&&!new URLSearchParams(location.search).has('ai_voice_studio'))D.navigate('channels',null,state.channel);}}catch{}window.renderNavigation();syncView();});
  window.addEventListener('docspace:logged-out',()=>{$('v58-channel-search').value='';studio.hidden=true;});
  // Open the real conversation on first use; retain an explicit remembered view for returning users.
  if(!new URLSearchParams(location.search).has('ai_voice_studio')&&state.view==='home'&&!state.ready)state.view='channels';
  window.DocSpaceCommunity={version:'58.1.0',filterNavigation,syncView};
  if(state.ready)window.renderNavigation();syncView();
})();
