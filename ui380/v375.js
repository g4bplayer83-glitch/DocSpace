/* DocSpace 3.7.5 — Live Network et Arcade. Aucun secret API dans le navigateur. */
(() => {
 'use strict';
 const D=window.DocSpace;if(!D)return;
 const {socket,state,esc,toast}=D;
 const $=id=>document.getElementById(id);
 let refreshNetwork=null,networkBusy=false;
 const neatBytes=n=>{let x=Math.max(0,Number(n)||0);const u=['o','Ko','Mo','Go'];let i=0;while(x>1024&&i<3){x/=1024;i++;}return x.toFixed(i?1:0)+' '+u[i];};
 const badge=(label,val)=>`<div class="cc-375-number"><small>${esc(label)}</small><strong>${esc(String(val))}</strong></div>`;
 const rows=(items,format)=>items.length?items.map(format).join(''):'<p class="cc-375-empty">Aucune session active.</p>';
 const row=(name,desc)=>`<div class="cc-375-row"><span>${esc(name)}</span><small>${esc(desc)}</small></div>`;
 async function pollNetwork(){
   const root=$('cc-375-network-graph');if(!root||networkBusy||document.hidden)return;
   networkBusy=true;
   try{
     const resp=await fetch('/api/admin/live-network',{headers:{Authorization:'Bearer '+state.token},cache:'no-store'});
     if(!resp.ok)throw Error('Autorisation expirée ou serveur indisponible.');
     const d=await resp.json();if(!$('cc-375-network-graph'))return;
     $('cc-375-network-stats').innerHTML=badge('Connectés',d.online)+badge('Connexions',d.sockets)+badge('WebSocket',d.transport.websocket)+badge('HTTP polling',d.transport.polling)+badge('Réception',neatBytes(d.network.rxBps)+'/s')+badge('Envoi',neatBytes(d.network.txBps)+'/s');
     const fmt=([name,count,subtitle])=>`<div class="cc-375-net-node"><span class="cc-375-net-dot"></span><b>${esc(name)}</b><strong>${esc(String(count))}</strong><small>${esc(subtitle)}</small></div>`;
     $('cc-375-network-graph').innerHTML=`<div class="cc-375-network-map"><div class="cc-375-server"><span>◈</span><strong>DOCSPACE</strong><small>${d.maintenance?.enabled?'MAINTENANCE':'EN LIGNE'}</small></div><div class="cc-375-network-links">${fmt(['Utilisateurs',d.online,'Sessions identifiées'])}${fmt(['Réseau',d.sockets,'Sockets clients'])}${fmt(['Arcade',d.arcade.reduce((n,x)=>n+x.players,0),'Tetris actif'])}</div></div>`;
     $('cc-375-voice').innerHTML=rows(d.voice,x=>row(x.name,x.count+' participant(s)'));
     $('cc-375-arcade').innerHTML=rows(d.arcade,x=>row(x.game+' · '+x.code,x.players+' joueur(s) · '+x.status));
   }catch(e){if(root)root.textContent=e.message;}
   finally{networkBusy=false;}
 }
 window.DocSpaceLiveNetwork375={start(){this.stop();pollNetwork();refreshNetwork=setInterval(pollNetwork,2500);},stop(){clearInterval(refreshNetwork);refreshNetwork=null;}};

})();
