/* Optional appearance controller. Does not intercept chat, sessions or module actions. */
(()=>{'use strict';const D=window.DocSpace;if(!D)return;
document.body.classList.add('ds-refined');
const read=()=>{try{return JSON.parse(localStorage.getItem('docspace.test.pro.glass')||'{}')}catch{return {}}};
let options=read();
function save(){try{localStorage.setItem('docspace.test.pro.glass',JSON.stringify(options));return true}catch{D.toast('Impossible de mémoriser les réglages sur cet appareil.');return false}}
function apply(){document.body.dataset.glassQuality=['light','opaque','full'].includes(options.quality)?options.quality:'light';document.body.dataset.glassMotion=['off','full','short'].includes(options.motion)?options.motion:'short'}
const scene=document.createElement('div');scene.className='ds-depth-scene';scene.setAttribute('aria-hidden','true');scene.innerHTML='<i></i><i></i><i></i>';document.body.prepend(scene);
function enhance(){const panel=document.getElementById('settings-content');if(!panel?.querySelector('[data-v2-appearance-host],[data-theme-choice="liquidglass"]')||panel.querySelector('.ds-appearance-tools'))return;
const section=document.createElement('section');section.className='ds-appearance-tools';section.innerHTML='<h4>Verre & mouvement</h4><p>Le thème Liquid Glass conserve les outils DocSpace. Les effets se règlent pour cet appareil.</p><label class="ds-material-row">Matière<select data-glass-setting="quality"><option value="light">Léger</option><option value="full">Verre</option><option value="opaque">Opaque</option></select></label><label class="ds-material-row">Animations<select data-glass-setting="motion"><option value="short">Transitions courtes</option><option value="full">Transitions et fond vivant</option><option value="off">Désactivées</option></select></label><small>La préférence de mouvement réduit de ton appareil reste prioritaire.</small><p class="ds-glass-status" role="status">Réglages propres à cet appareil.</p>';
panel.append(section);section.querySelector('[data-glass-setting="quality"]').value=document.body.dataset.glassQuality;section.querySelector('[data-glass-setting="motion"]').value=document.body.dataset.glassMotion;
}
document.addEventListener('change',e=>{const key=e.target.dataset?.glassSetting;if(!['quality','motion'].includes(key))return;options[key]=e.target.value;apply();const stored=save();const status=e.target.closest('.ds-appearance-tools')?.querySelector('.ds-glass-status');if(status)status.textContent=stored?'Enregistré sur cet appareil.':'Réglage appliqué, mais non enregistré.'});
const panel=document.getElementById('settings-content');if(panel)new MutationObserver(enhance).observe(panel,{childList:true});
document.addEventListener('visibilitychange',()=>document.body.classList.toggle('ds-page-hidden',document.hidden));apply();enhance();
})();
