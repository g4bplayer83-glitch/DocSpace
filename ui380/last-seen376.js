/* Dernière présence publique : le mode invisible ne publie pas de nouvelle date. */
((root) => {
 'use strict';
 function label(value,now=Date.now()){
  const stamp=new Date(value||'').getTime();if(!Number.isFinite(stamp))return 'Hors ligne';
  const seconds=Math.max(0,Math.floor((now-stamp)/1000));if(seconds<60)return 'En ligne à l’instant';
  let n,unit;if(seconds<3600){n=Math.floor(seconds/60);unit='min';}else if(seconds<86400){n=Math.floor(seconds/3600);unit='h';}else if(seconds<7*86400){n=Math.floor(seconds/86400);unit='j';}else if(seconds<30*86400){n=Math.floor(seconds/(7*86400));unit=n===1?'semaine':'semaines';}else if(seconds<365*86400){n=Math.floor(seconds/(30*86400));unit='mois';}else{n=Math.floor(seconds/(365*86400));unit=n===1?'an':'ans';}
  return 'En ligne il y a '+n+' '+unit;
 }
 function refresh(){for(const el of root.document.querySelectorAll('[data-last-seen]')){el.textContent=label(el.dataset.lastSeen);const date=new Date(el.dataset.lastSeen||'');el.title=Number.isFinite(date.getTime())?'Dernière présence visible : '+date.toLocaleString('fr-FR'):'';}}
 if(typeof module==='object'&&module.exports)module.exports={label};
 if(root){root.DocSpaceLastSeen={label,refresh};root.setInterval(refresh,60000);root.document.addEventListener('DOMContentLoaded',refresh);}
})(typeof window!=='undefined'?window:null);
