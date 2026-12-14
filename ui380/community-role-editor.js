(() => {
    'use strict';
    const space=window.DocSpace;
    if(!space)return;
    const base='/api/community/roles';
    let catalog, accountToken, chosen='editor';
    const normalize=value=>String(value||'').toLowerCase();
    const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
    const badge=role=>`<span class="ds-role-badge"><i style="background:${escape(role.color)}"></i>${escape(role.name)}</span>`;
    const memberBadges=name=>catalog?.roles.filter(role=>catalog.members.find(person=>normalize(person.name)===normalize(name))?.roles.includes(role.id)).map(badge).join('')||'';
    function decorateMembers(){
        for(const row of document.querySelectorAll('.person[data-profile]')){
            const html=memberBadges(row.dataset.profile);
            let pills=row.querySelector('.ds-role-pills');
            if(!html){pills?.remove();continue;}
            if(!pills){
                const name=row.querySelector('strong');
                if(!name)continue;
                pills=document.createElement('span');
                pills.className='ds-role-pills';
                name.insertAdjacentElement('afterend',pills);
            }
            if(pills.dataset.badges!==html){pills.dataset.badges=html;pills.innerHTML=html;}
        }
    }
    const style=document.createElement('style');
    style.textContent=`
        .ds-role-badge{display:inline-flex;align-items:center;gap:.4rem;border:1px solid #8b7bb355;background:#8b7bb316;padding:.2rem .55rem;border-radius:8px;font-size:.8rem;overflow-wrap:anywhere}
        .ds-role-badge i{width:.55rem;height:.55rem;border-radius:50%;flex:none}
        .ds-role-pills{display:flex;flex-wrap:wrap;gap:.4rem;margin:.5rem 0}
        .ds-roles-workspace{display:grid;grid-template-columns:minmax(10rem,1fr) minmax(0,2fr);gap:1rem}
        .ds-role-column{display:grid;align-content:start;gap:.55rem;min-width:0}
        .ds-role-column button[aria-pressed=true]{outline:2px solid #a68bfa}
        .ds-role-form{display:grid;gap:.75rem}
        .ds-role-form label{display:grid;gap:.35rem}
        .ds-role-form input:not([type=color]),.ds-role-form select{width:100%;min-width:0}
        .ds-role-form input[type=color]{min-height:2.3rem}
        .ds-role-actions{display:flex;flex-wrap:wrap;gap:.5rem}
        @media(max-width:620px){.ds-roles-workspace{grid-template-columns:1fr}.ds-role-list{display:flex;flex-wrap:wrap}}
    `;
    document.head.append(style);
    async function api(route='',body){
        const response=await fetch(base+route,{method:body?'POST':'GET',cache:'no-store',
            headers:{Authorization:'Bearer '+space.state.token,...(body?{'Content-Type':'application/json'}:{})},
            body:body?JSON.stringify(body):undefined});
        const data=await response.json();
        if(!response.ok)throw Error(data.error||'Action indisponible.');
        return data;
    }
    function mount(){
        const links=document.querySelector('.v58-app-links');
        if(!links)return;
        let entry=links.querySelector('[data-ds-roles]');
        if(!entry){
            entry=document.createElement('button');
            entry.type='button';
            entry.className='nav-item';
            entry.dataset.dsRoles='';
            entry.textContent='Administration des rôles';
            entry.onclick=()=>open();
            links.append(entry);
        }
        entry.hidden=!catalog?.canEdit||catalog.admin;
    }
    async function refresh(){
        const token=space.state.token;
        if(!token){catalog=null;mount();return;}
        if(token!==accountToken){accountToken=token;catalog=null;mount();}
        const data=await api();
        if(token===space.state.token){catalog=data;mount();decorateMembers();}
    }
    const modal=()=>document.getElementById('ds-roles-workspace');
    let returnToAdmin=false;
    function render(){
        if(!catalog?.canEdit)return;
        const role=catalog.roles.find(item=>item.id===chosen);
        const locked=role?.id==='editor';
        const assigned=catalog.members.filter(person=>person.roles.includes(chosen));
        const options=list=>list.map(person=>`<option value="${escape(person.key)}">${escape(person.name)}</option>`).join('');
        const available=catalog.members.filter(person=>!person.roles.includes(chosen));
        window.DocSpaceFeatures.showDialog('Rôles de la communauté',`
            ${returnToAdmin?'<p><button type="button" data-role-admin-back>← Administration</button></p>':''}
            <div id="ds-roles-workspace" class="ds-roles-workspace">
                <div class="ds-role-column ds-role-list"><button type="button" data-new-role>Créer un rôle</button>
                ${catalog.roles.map(item=>`<button type="button" data-ds-role="${escape(item.id)}" aria-pressed="${item.id===chosen}">${badge(item)}</button>`).join('')}</div>
                <div class="ds-role-column"><div role="status" data-role-status></div>
                ${locked?'<p>Éditeur peut créer, modifier et attribuer les rôles de la communauté. Seuls les administrateurs peuvent attribuer Éditeur.</p>':
                `<form class="ds-role-form"><label>Nom<input required maxlength="40" name="name" value="${escape(role?.name)}"></label>
                    <label>Couleur<input type="color" name="color" value="${escape(role?.color||'#a68bfa')}"></label>
                    <div class="ds-role-pills" data-role-preview></div><button class="primary">Enregistrer le rôle</button></form>`}
                ${role?'<h3>Membres · '+assigned.length+'</h3>':''}
                ${role && (!locked||catalog.admin)?`<div class="ds-role-actions"><label>Ajouter un membre<select data-add-member><option value="">Choisir</option>${options(available)}</select></label>
                <label>Retirer un membre<select data-remove-member><option value="">Choisir</option>${options(assigned)}</select></label></div>`:''}
                ${assigned.length?`<div class="ds-role-pills">${assigned.map(person=>`<span class="ds-role-badge">${escape(person.name)}</span>`).join('')}</div>`:''}</div>
            </div>`,'community-roles');
        document.querySelector('[data-role-admin-back]')?.addEventListener('click',()=>{window.DocSpaceFeatures.closeDialog();window.DocSpaceControlCenter.open();});
        const panel=modal();
        panel.querySelector('[data-new-role]').onclick=()=>{chosen='';render();modal().querySelector('[name=name]').focus();};
        panel.querySelectorAll('[data-ds-role]').forEach(button=>button.onclick=()=>{chosen=button.dataset.dsRole;render();});
        const form=panel.querySelector('form');
        if(form){
            const update=()=>{panel.querySelector('[data-role-preview]').innerHTML=badge({name:form.elements.name.value||'Aperçu',color:form.elements.color.value});};
            update();
            form.oninput=update;
            form.onsubmit=event=>{
                event.preventDefault();
                mutate(panel,'/save',{id:chosen,name:form.elements.name.value,color:form.elements.color.value});
            };
        }
        for(const [selector,enabled] of [['[data-add-member]',true],['[data-remove-member]',false]]){
            const select=panel.querySelector(selector);
            if(select)select.onchange=()=>{if(select.value)mutate(panel,'/assign',{id:chosen,key:select.value,enabled});};
        }
    }
    async function mutate(panel,route,body){
        const controls=[...panel.querySelectorAll('button,input,select')];
        controls.forEach(control=>control.disabled=true);
        try{
            await api(route,body);
            await refresh();
            if(modal()===panel){
                if(!chosen)chosen=catalog.roles.find(role=>role.name===body.name.trim())?.id||'editor';
                render();
                modal()?.querySelector('[data-role-status]').replaceChildren('Enregistré.');
            }
        }catch(error){
            controls.forEach(control=>control.disabled=false);
            panel.querySelector('[data-role-status]').textContent=error.message;
        }
    }
    async function open(fromAdmin=false){
        const back=fromAdmin===true;
        try{await refresh();if(catalog?.canEdit){returnToAdmin=back;render();}}
        catch(error){window.DocSpaceFeatures.showDialog('Rôles de la communauté',`<p>${escape(error.message)}</p>`);}
    }
    window.DocSpaceRoles={open};
    const profile=window.DocSpaceUI?.profile;
    if(profile)window.DocSpaceUI.profile=function(data){
        const result=profile.apply(this,arguments);
        const body=document.getElementById('feature-body');
        if(body){
            const section=document.createElement('div');
            section.className='ds-role-pills';
            const renderBadges=()=>{if(section.isConnected)section.innerHTML=memberBadges(data.username);};
            body.append(section);
            renderBadges();
            refresh().then(renderBadges).catch(()=>{});
        }
        return result;
    };
    window.addEventListener('docspace:connected',()=>refresh().catch(()=>{}));
    let frame;
    new MutationObserver(()=>{
        if(!frame)frame=requestAnimationFrame(()=>{frame=null;decorateMembers();});
    }).observe(document.body,{childList:true,subtree:true});
    refresh().catch(()=>{});
})();
