(()=>{'use strict';const button=document.getElementById('docspace-music-v57');if(!button)return;button.onclick=()=>location.assign('/music-server.html');let previous;
async function check(){const token=window.DocSpace?.state?.token||'';if(token===previous)return;previous=token;button.hidden=true;if(!token)return;try{const r=await fetch('/api/admin/music/access',{headers:{Authorization:'Bearer '+token},cache:'no-store'});if(token===(window.DocSpace?.state?.token||''))button.hidden=!r.ok;}catch{}}
check();setInterval(check,10000);})();
