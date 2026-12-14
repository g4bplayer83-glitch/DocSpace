/* DocSpace: upload progress, resumable server jobs and verified restart. */
(()=>{'use strict';
const labels=[['upload','Envoi du ZIP'],['extracting','Extraction'],['validating','Vérification'],['backup','Sauvegarde'],['installing','Installation'],['restarting','Redémarrage'],['completed','Serveur disponible']];
function create(C={}){
 let busy=false,current=null,serial=0,trackingOwner=null;
 const fetcher=C.fetch||window.fetch.bind(window),sleep=C.sleep||(ms=>new Promise(r=>setTimeout(r,ms))),clock=C.now||Date.now;
 const token=()=>C.token?.()||'',owner=()=>C.owner?.()||'guest',key=user=>'docspace.update379.'+encodeURIComponent(user);
 const valid=ctx=>!ctx||(ctx.id===serial&&ctx.owner===owner());
 function check(ctx){if(!valid(ctx)){const e=Error('Le compte a changé. Le suivi pourra être repris avec le compte administrateur.');e.code='OBSOLETE';throw e;}}
 function paint(){const root=document.getElementById('cc-update-progress');if(!root||!current||current.owner!==owner())return;root.hidden=false;
  if(!root.querySelector('progress')){root.innerHTML='<strong class="update379-message" role="status" aria-live="polite"></strong><progress max="100" value="0"></progress><small class="update379-detail"></small><ol>'+labels.map(([id,label])=>`<li data-update-step="${id}">${label}</li>`).join('')+'</ol><button type="button" data-update-resume379 hidden>Reprendre le suivi</button>';root.querySelector('[data-update-resume379]').onclick=resume;}
  root.querySelector('strong').textContent=current.message;root.querySelector('progress').value=current.progress||0;root.querySelector('small').textContent=current.detail||current.name||'';
  const phase=current.phase==='queued'?'extracting':current.phase==='dependencies'?'installing':current.phase==='manual'?'restarting':current.phase,at=labels.findIndex(([id])=>id===phase);
  [...root.querySelectorAll('li')].forEach((el,i)=>el.dataset.state=phase==='failed'?'':i<at?'done':i===at?'active':'');
  const locked=C.enabled?.()===false||busy||['manual','restarting'].includes(current.phase),form=document.getElementById('cc-update-form');form?.querySelector('button')?.toggleAttribute('disabled',locked);form?.querySelector('input')?.toggleAttribute('disabled',locked);
  root.querySelector('[data-update-resume379]').hidden=!current.jobId||busy||!['failed','manual'].includes(current.phase);
 }
 function set(d,ctx){if(!valid(ctx))return;current={...current,...d,owner:ctx?.owner||current?.owner||owner()};if(current.jobId)try{sessionStorage.setItem(key(current.owner),JSON.stringify(current));}catch{}paint();}
 function forget(){try{sessionStorage.removeItem(key(current?.owner||owner()));}catch{}}
 async function request(url,options={}){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),C.requestTimeout||15000);try{const r=await fetcher(url,{...options,signal:controller.signal,cache:'no-store'});let data=null;try{data=await r.json();}catch(e){if(controller.signal.aborted)throw e;}return{ok:r.ok,status:r.status,data};}finally{clearTimeout(timer);}}
 async function json(url,ctx){check(ctx);const r=await request(url,{headers:{Authorization:'Bearer '+token()}});check(ctx);if(!r.ok){const e=Error(r.data?.error||'Erreur HTTP '+r.status);e.status=r.status;throw e;}return r.data;}
 function upload(file,ctx){return new Promise((resolve,reject)=>{check(ctx);const xhr=new XMLHttpRequest();xhr.open('POST','/api/admin/system/update');xhr.setRequestHeader('Authorization','Bearer '+token());xhr.timeout=900000;
  xhr.upload.onprogress=e=>set({phase:'upload',progress:e.lengthComputable?Math.min(100,Math.floor(e.loaded/e.total*100)):0,message:'Envoi du ZIP au serveur…',detail:e.lengthComputable?`${(e.loaded/1048576).toFixed(1)} / ${(e.total/1048576).toFixed(1)} Mo · ${Math.floor(e.loaded/e.total*100)} %`:`${(e.loaded/1048576).toFixed(1)} Mo envoyés`},ctx);
  xhr.upload.onload=()=>set({phase:'queued',progress:0,message:'ZIP envoyé. Attente de la confirmation du serveur…',detail:'La barre indique maintenant les étapes d’installation.'},ctx);
  xhr.onerror=()=>reject(Error('Connexion interrompue pendant l’envoi. Vérifie le serveur avant de réessayer.'));xhr.ontimeout=()=>reject(Error('Le serveur met trop de temps à répondre. Vérifie son état avant de renvoyer le ZIP.'));xhr.onabort=()=>reject(Error('Envoi annulé.'));
  xhr.onload=()=>{let d;try{d=JSON.parse(xhr.responseText);}catch{}if(xhr.status<200||xhr.status>=300)reject(Error(d?.error||(xhr.status===413?'Envoi refusé (HTTP 413). Essaie depuis l’adresse locale du serveur Termux.':'Erreur HTTP '+xhr.status)));else if(!d?.success)reject(Error('Réponse d’installation invalide.'));else resolve(d);};const form=new FormData();form.append('update',file);xhr.send(form);
 });}
 async function waitRestart(oldBoot,targetVersion,ctx){const start=clock();set({phase:'restarting',progress:95,message:'Installation terminée. Attente du redémarrage du serveur…',detail:'Le retour de la nouvelle instance sera vérifié avant de recharger.'},ctx);
  while(clock()-start<(C.restartTimeout||120000)){check(ctx);try{const r=await request('/health-lite?_='+clock()),h=r.ok?r.data:null;check(ctx);if(h?.bootId&&h.bootId!==oldBoot&&(!targetVersion||h.version===targetVersion)){set({phase:'completed',progress:100,message:'Serveur redémarré · DocSpace '+h.version+' est disponible.',detail:'La mise à jour est terminée.'},ctx);forget();await sleep(C.pollMs||1000);check(ctx);(C.reload||(()=>location.replace('/?updated='+clock())))();return h;}}catch(e){if(e.code==='OBSOLETE')throw e;}await sleep(C.pollMs||1000);}
  throw Error('Les fichiers sont installés, mais le redémarrage n’a pas été confirmé. Vérifie Termux et relance npm start si nécessaire.');
 }
 async function follow(jobId,boot,ctx){let errors=0;for(;;){check(ctx);let job;try{job=await json('/api/admin/system/update/'+encodeURIComponent(jobId),ctx);errors=0;}catch(e){if(e.code==='OBSOLETE')throw e;if([401,403].includes(e.status))throw Error('Reconnecte-toi à l’admin pour reprendre le suivi. Le ZIP n’est pas renvoyé.');if(++errors>12)throw Error('Le suivi du serveur est interrompu. Reconnecte-toi à l’admin pour reprendre le suivi ; ne renvoie pas le ZIP.');set({message:'Connexion perdue. Reprise du suivi en cours…',detail:'Le ZIP n’est pas renvoyé.'},ctx);await sleep(C.pollMs||1000);continue;}
   set({...job,jobId,detail:job.name},ctx);if(job.phase==='failed')throw Error(job.message);if(job.phase==='manual')return job;if(['restarting','completed'].includes(job.phase))return waitRestart(boot,job.targetVersion||job.version,ctx);await sleep(C.pollMs||1000);
  }
 }
 function begin(){const ctx={id:++serial,owner:owner()};trackingOwner=ctx.owner;busy=true;return ctx;}
 function end(ctx){if(ctx.id===serial){busy=false;paint();}}
 async function start(file){if(busy||['manual','restarting'].includes(current?.phase))throw Error('Une installation attend déjà la fin de son redémarrage.');const ctx=begin();current={owner:ctx.owner,phase:'upload',progress:0,name:file.name,message:'Préparation de l’envoi…'};paint();document.getElementById('cc-update-progress')?.scrollIntoView?.({block:'nearest',behavior:'smooth'});let boot;
  try{try{boot=(await json('/health-lite',ctx))?.bootId;}catch(e){if(e.code==='OBSOLETE')throw e;}check(ctx);const r=await upload(file,ctx);check(ctx);if(r.jobId){set({jobId:r.jobId,bootId:r.bootId},ctx);return await follow(r.jobId,r.bootId,ctx);}if(!['supervisor','platform','termux-detached'].includes(r.restartMode)){set({phase:'manual',message:'Installation terminée. Relance npm start pour redémarrer.',progress:95},ctx);return r;}return await waitRestart(boot,r.version,ctx);
  }catch(e){set({phase:'failed',message:e.message},ctx);if(e.code!=='OBSOLETE')throw e;}finally{end(ctx);}
 }
 async function resume(){if(busy)return;let row;try{row=JSON.parse(sessionStorage.getItem(key(owner())));}catch{}let authoritative=false;const remote=C.latest?.();if(remote?.id&&(!row?.jobId||Date.parse(remote.startedAt||0)>=Date.parse(row.startedAt||0)||remote.id===row.jobId)){row={...remote,jobId:remote.id};authoritative=true;}if(!row?.jobId)return;const ctx=begin();current={...row,owner:ctx.owner};paint();
  try{if(row.phase==='completed'||(row.phase==='failed'&&authoritative)){if(row.phase==='completed'){set({progress:100,message:'Mise à jour '+(row.targetVersion||row.version||'')+' terminée. Serveur disponible.'},ctx);forget();}return;}await follow(row.jobId,row.bootId,ctx);}catch(e){set({phase:'failed',message:e.message},ctx);}finally{end(ctx);}
 }
 function attach(){if(trackingOwner&&trackingOwner!==owner()){serial++;busy=false;current=null;trackingOwner=null;}paint();const remote=C.latest?.();if(!busy&&(!current||(current.jobId&&remote?.id&&(remote.id!==current.jobId||remote.phase!==current.phase))))resume();}
 return{start,attach,resume,waitRestart,get busy(){return busy;},get state(){return current;}};
}
window.DocSpaceUpdates379={create};})();
