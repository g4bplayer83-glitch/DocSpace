/* Reprise de session : le formulaire reste masqué pendant la vérification. */
(() => {
 'use strict';
 const $=id=>document.getElementById(id);let timer;
 function finish(){clearTimeout(timer);if($('session-loader'))$('session-loader').hidden=true;}
 function message(text){if($('session-loading-text'))$('session-loading-text').textContent=text;}
 function start(){
  if(!$('session-loader'))return;
  clearTimeout(timer);$('session-loader').hidden=false;$('auth').hidden=true;$('app').hidden=true;
  message('On retrouve ton compte et tes conversations…');$('session-loading-actions').hidden=true;
  timer=setTimeout(()=>{message('La connexion prend un peu de temps. Ton compte reste mémorisé.');$('session-loading-actions').hidden=false;},12000);
 }
 function waiting(text){message(text);if($('session-loading-actions'))$('session-loading-actions').hidden=false;}
 window.DocSpaceBoot={start,finish,waiting,active:()=>!$('session-loader')?.hidden};
 try{if(sessionStorage.getItem('docspace.token')||localStorage.getItem('docspace.token'))start();else{finish();$('auth').hidden=false;}}catch{finish();$('auth').hidden=false;}
})();
