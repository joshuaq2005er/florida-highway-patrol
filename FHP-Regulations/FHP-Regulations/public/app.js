'use strict';
const $=id=>document.getElementById(id), node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
const put=(parent,...children)=>{parent.append(...children.filter(Boolean));return parent};
const btn=(text,fn,cls='')=>{const b=node('button',cls,text);b.type='button';b.addEventListener('click',()=>Promise.resolve(fn()).catch(e=>toast(e.message)));return b};
const input=(value='',placeholder='')=>{const el=node('input');el.value=value;el.placeholder=placeholder;return el};
const area=(v='')=>{const el=node('textarea');el.value=v;return el};
const select=(values,current)=>{const el=node('select');for(const [value,label] of values){const o=node('option','',label);o.value=value;el.append(o)}el.value=current;return el};
let state,revision,perm,me,route={kind:'category',category:'main'},query='',filter='',auditPage=1,toastTimer,editHandler;
const expandedCategories=new Set(['main']);
let backgrounds=[],backgroundTimer,backgroundIndex=0;
const labels={required:'Required',choice:'Choose one',optional:'Optional',prohibited:'Not allowed',info:'Information'};
function theme(){document.documentElement.dataset.theme=localStorage.getItem('fhp-theme')||'dark';document.documentElement.dataset.look=localStorage.getItem('fhp-look')||'glassy'}
theme();
function chooseBackground(){
  clearInterval(backgroundTimer);
  const preference=localStorage.getItem('fhp-background')||'auto';
  const root=document.documentElement;
  if(preference==='none'||!backgrounds.length){root.dataset.bg='none';return}
  const set=n=>root.dataset.bg=String(n);
  if(preference!=='auto'&&backgrounds.includes(Number(preference))){set(Number(preference));return}
  backgroundIndex=backgroundIndex%backgrounds.length;set(backgrounds[backgroundIndex]);
  if(backgrounds.length>1&&!matchMedia('(prefers-reduced-motion: reduce)').matches)backgroundTimer=setInterval(()=>{backgroundIndex=(backgroundIndex+1)%backgrounds.length;set(backgrounds[backgroundIndex])},30000);
}
async function loadBackgrounds(){
  const files=[1,2,3,4,5];
  backgrounds=(await Promise.all(files.map(n=>new Promise(resolve=>{const im=new Image();im.onload=()=>resolve(n);im.onerror=()=>resolve(null);im.src=n===1?'/background.png':'/background-'+n+'.png'})))).filter(Boolean);
  chooseBackground();if(route.kind==='settings'&&!$('shell').hidden)render();
}
loadBackgrounds();
function toast(message){$('toast').textContent=message;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,4500)}
async function api(path,method='GET',data){const r=await fetch('/api/'+path,{method,headers:data?{'Content-Type':'application/json'}:{},body:data?JSON.stringify(data):undefined});let j;try{j=await r.json()}catch{throw Error('Unexpected server response.')}if(!r.ok)throw Error(j.error||'Request failed.');return j}
function applyResponse(r){({state,revision,perm}=r)}
const cat=id=>state.categories.find(c=>c.id===id), page=(c,id)=>c?.pages.find(p=>p.id===id), can=c=>perm.editable.includes(c.id);
function navigate(r){closeProfile();route=r;if(r.category)expandedCategories.add(r.category);query='';filter='';$('sidebar').classList.remove('open');render();window.scrollTo({top:0,behavior:'instant'})}
function navBtn(text,r,child=false){
  const active=(route.kind===r.kind&&route.category===r.category&&route.page===r.page)||(child&&route.kind==='entry'&&route.category===r.category&&route.page===r.page);
  const b=btn(text,()=>navigate(r),'nav-button '+(child?'nav-child ':'')+(active?'active':''));
  if(active)b.setAttribute('aria-current','page');return b;
}
function side(){
  const n=$('navigation');n.replaceChildren(node('div','nav-label','Regulations'));
  for(const c of state.categories){
    const open=expandedCategories.has(c.id);
    const row=node('div','nav-group-row'),category=navBtn(c.name,{kind:'category',category:c.id});
    if(route.category===c.id&&route.kind!=='category')category.classList.add('in-category');
    const toggle=btn(open?'▾':'▸',()=>{if(expandedCategories.has(c.id))expandedCategories.delete(c.id);else expandedCategories.add(c.id);side()},'nav-chevron');
    toggle.setAttribute('aria-label',(open?'Collapse ':'Expand ')+c.name);toggle.setAttribute('aria-expanded',String(open));
    if(!c.pages.length)toggle.disabled=true;
    n.append(put(row,category,toggle));
    if(open&&c.pages.length){const children=node('div','nav-group-children');for(const p of c.pages)children.append(navBtn(p.name,{kind:'page',category:c.id,page:p.id},true));n.append(children)}
  }
  if(perm.ootc)n.append(btn('+ Add division',()=>categoryEditor(),'nav-button'));
  const f=$('footer-nav');f.replaceChildren();if(perm.ootc)f.append(navBtn('Audit Logs',{kind:'audit'}));f.append(navBtn('Settings',{kind:'settings'}),btn('Sign out',async()=>{await api('logout','POST',{});location.reload()},'nav-button'));
  $('identity').textContent=me.name+(perm.ootc?' · OOTC':perm.editable.length?' · Division access':perm.command?' · Command Staff':'');
  if(!$('profile-panel').hidden)profileRender();
}
function profileRow(label,value){return put(node('div','profile-row'),node('span','profile-label',label),node('span','profile-value',value||'Not set'))}
function profileRender(){
  if(!me||!perm||!state)return;
  const panel=$('profile-panel'),roles=Array.isArray(perm.roleLabels)?perm.roleLabels:[perm.ootc?'OOTC':perm.command?'Command Staff':'Member'];
  const nick=me.nickname||me.name,parts=String(nick).split('|').map(x=>x.trim());
  const title=put(node('div','profile-heading'),node('h2','','Your FHP profile'),btn('Close',closeProfile,'quiet profile-close'));
  const avatar=node('div','profile-avatar',String(me.username||me.name||'?').slice(0,2).toUpperCase());
  if(me.avatar){const im=node('img');im.alt='Discord profile picture';im.src=me.avatar;im.referrerPolicy='no-referrer';im.addEventListener('error',()=>im.remove());avatar.append(im)}
  const userInfo=put(node('div','profile-user-text'),node('strong','',me.name),node('span','muted small','@'+me.username));
  const userHead=put(node('div','profile-user'),avatar,userInfo);
  const detail=node('div','profile-details');
  detail.append(profileRow('Server nickname',nick),profileRow('Discord ID',me.id));
  if(parts.length>=3&&parts[0]&&parts[1])detail.append(profileRow('Callsign (nickname)',parts[0]),profileRow('Rank (nickname)',parts[1]));
  const highest=perm.highestPortalRole||roles[0],roleList=node('div','profile-roles');
  for(const role of roles){const isHighest=role===highest;roleList.append(put(node('div','profile-role'+(isHighest?' highest-role':'')),node('span','',role),isHighest?node('span','highest-role-label','Highest portal role'):null))}
  const other=Array.isArray(perm.otherRoleIds)?perm.otherRoleIds:[];
  const otherDetails=node('details','profile-other');
  if(other.length){otherDetails.append(node('summary','',other.length+' other Discord role ID'+(other.length===1?'':'s')),node('p','muted small','Discord does not provide these role names without a server bot.'),put(node('div','profile-other-list'),...other.map(id=>node('span','profile-role-id',id))))}
  const access=node('div','profile-access');
  for(const c of state.categories){access.append(put(node('div','profile-access-row'),node('span','',c.name),node('span','profile-access-tag',perm.editable.includes(c.id)?'Edit access':'View only')))}
  panel.replaceChildren(title,userHead,detail,node('h3','','Portal roles'),roleList,...(other.length?[otherDetails]:[]),node('h3','','Regulation access'),access);
}
function closeProfile(){ $('profile-panel').hidden=true;$('identity').setAttribute('aria-expanded','false'); }
$('identity').addEventListener('click',()=>{const p=$('profile-panel');if(!p.hidden){closeProfile();return}profileRender();p.hidden=false;$('identity').setAttribute('aria-expanded','true')});
document.addEventListener('pointerdown',e=>{if(!$('profile-panel').hidden&&!e.target.closest('.profile-root'))closeProfile()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('profile-panel').hidden){closeProfile();$('identity').focus()}});
function heading(title,sub,actions=[]){const left=put(node('div'),node('h1','',title),sub&&node('p','subtitle',sub));return put(node('div','heading'),left,put(node('div','actions'),...actions))}
function media(e){const m=node('div','vehicle-media');if(e.image){const im=node('img');im.src='/api/image?path='+encodeURIComponent(e.image);im.alt=e.title;im.loading='lazy';im.addEventListener('error',()=>{im.remove();m.append(node('span','placeholder','Image unavailable'))});m.append(im)}else{const p=node('div','placeholder');p.append(node('span','', 'No vehicle image'));m.append(p)}return m}
function vehicleCard(c,p,e){return put(btn('',()=>navigate({kind:'entry',category:c.id,page:p.id,entry:e.id}),'vehicle-card'),media(e),put(node('div','card-body'),node('strong','',e.title),node('div','card-meta',e.rank?'Minimum rank: '+e.rank:'No rank specified'),node('div','card-meta',p.name),node('span','card-link','View regulations →')))}
function catalogue(c,pages,container){const toolbar=node('div','toolbar'),s=input(query,'Search by vehicle, year, rank or equipment…');s.className='search';s.type='search';const sel=select([['','All sections'],...pages.map(p=>[p.id,p.name])],filter);const results=node('div');put(toolbar,s,pages.length>1?sel:null);container.append(toolbar,results);function update(){query=s.value;filter=sel.value;const term=query.trim().toLowerCase();const matching=pages.filter(p=>!filter||p.id===filter).flatMap(p=>p.entries.map(e=>({p,e}))).filter(({p,e})=>[e.title,e.rank,p.name,e.body,...e.fields.map(f=>f.label+' '+f.text)].join(' ').toLowerCase().includes(term));results.replaceChildren(node('p','count',matching.length+' vehicle'+(matching.length===1?'':'s')),matching.length?put(node('div','catalogue'),...matching.map(({p,e})=>vehicleCard(c,p,e))):node('div','empty','No matching vehicles.'));}s.addEventListener('input',update);sel.addEventListener('change',update);update()}
function sectionCard(c,p){return put(btn('',()=>navigate({kind:'page',category:c.id,page:p.id}),'section-card'),node('strong','',p.name),node('span','muted small',p.type==='vehicle'?p.entries.length+' vehicles':p.entries.length+' regulation'+(p.entries.length===1?'':'s')))}
function categoryView(c){const root=$('content');const actions=[];if(can(c)){actions.push(btn('Add section',()=>pageEditor(c),'primary'),btn('Edit category',()=>categoryEditor(c)));if(perm.ootc&&c.id!=='main')actions.push(btn('Delete category',()=>remove({action:'category.delete',category:c.id},c.name,{kind:'category',category:'main'}),'danger'))}
root.append(heading(c.name,c.id==='main'?'Vehicle handbook and department regulations':'Division regulations',actions));
const textPages=c.pages.filter(p=>p.type==='text');if(textPages.length)root.append(put(node('div','section-grid'),...textPages.map(p=>sectionCard(c,p))));
const vehiclePages=c.pages.filter(p=>p.type==='vehicle');if(vehiclePages.length){root.append(node('h2','','Vehicle Regulations'));catalogue(c,vehiclePages,root)}else if(!c.pages.length)root.append(node('div','empty','No regulation sections have been published yet.'))}
function pageView(c,p){const root=$('content');const actions=[btn('Back',()=>navigate({kind:'category',category:c.id}))];if(can(c))actions.push(btn(p.type==='vehicle'?'Add vehicle':'Add regulation',()=>entryEditor(c,p),'primary'),btn('Edit section',()=>pageEditor(c,p)),btn('Delete section',()=>remove({action:'page.delete',category:c.id,page:p.id},p.name,{kind:'category',category:c.id}),'danger'));root.append(heading(p.name,c.name,actions));if(p.description)root.append(node('div','info-panel',p.description));if(p.type==='vehicle'){catalogue(c,[p],root);return}for(const e of p.entries){const a=put(node('div','actions'),btn('View',()=>navigate({kind:'entry',category:c.id,page:p.id,entry:e.id})));if(can(c))a.append(btn('Edit',()=>entryEditor(c,p,e)));root.append(put(node('div','info-panel text-entry'),put(node('div','heading'),node('h3','',e.title),a),node('div','',e.body)))}if(!p.entries.length&&!p.description)root.append(node('div','empty','No regulations published yet.'))}
function entryView(c,p,e){const root=$('content');const actions=[btn('Back to vehicles',()=>navigate({kind:'page',category:c.id,page:p.id}))];if(can(c))actions.push(btn('Edit regulations',()=>entryEditor(c,p,e),'primary'),btn('Delete',()=>remove({action:'entry.delete',category:c.id,page:p.id,entry:e.id},e.title,{kind:'page',category:c.id,page:p.id}),'danger'));root.append(heading(e.title,[c.name,p.name,e.rank&&'Minimum rank: '+e.rank].filter(Boolean).join(' / '),actions));if(p.type==='vehicle'||e.image)root.append(put(node('div','detail-photo'),media(e)));if(e.body)root.append(node('div','note',e.body));if(e.fields?.length){const fields=e.fields.map(f=>put(node('div','reg-field '+f.status),put(node('h3'),node('span','',f.label),node('span','status '+f.status,labels[f.status]||'Information')),node('p','',f.text)));root.append(put(node('div','detail-grid'),...fields));if(!/trailer|canyon descender/i.test(e.title))root.append(node('p','muted small','ALPRs are permitted where the vehicle supports them.'))}}
function settingView(){const root=$('content');root.append(heading('Settings','Personal appearance preferences'));const a=node('div','setting-panel'),t=select([['dark','Dark'],['light','Light']],document.documentElement.dataset.theme),l=select([['glassy','Glassy'],['classic','Classic']],document.documentElement.dataset.look);t.addEventListener('change',()=>{localStorage.setItem('fhp-theme',t.value);theme()});l.addEventListener('change',()=>{localStorage.setItem('fhp-look',l.value);theme()});const bg=select([['auto','Rotate available backgrounds'],...backgrounds.map(n=>[String(n),'Background '+n]),['none','No background']],localStorage.getItem('fhp-background')||'auto');if(!bg.value)bg.value='auto';bg.addEventListener('change',()=>{localStorage.setItem('fhp-background',bg.value);chooseBackground()});a.append(node('h3','','Appearance'),label('Color mode',t),label('Interface style',l),label('Background',bg));root.append(a)}
async function auditView(){const root=$('content');root.append(heading('Audit Logs','Office of the Colonel · Complete regulation revision history'));const results=node('div','muted','Loading audit logs…');root.append(results);try{const data=await api('audit?page='+auditPage);if(route.kind!=='audit')return;results.replaceChildren();for(const {sha,meta:m} of data.entries){results.append(put(node('div','audit-card'),put(node('div'),node('strong','',m.action.replaceAll('.',' — ')+' · '+m.label),node('p','',m.display+' (@'+m.username+') · '+m.actor),node('p','',new Date(m.at).toLocaleString())),btn('View changes',()=>auditDetail(sha))))}if(!data.entries.length)results.append(node('div','empty','No changes have been logged yet.'));results.append(put(node('div','pager'),auditPage>1&&btn('Previous',()=>{auditPage--;render()}),node('span','muted','Page '+auditPage),data.more&&btn('Next',()=>{auditPage++;render()})))}catch(e){results.textContent=e.message}}
async function auditDetail(sha){const r=await api('audit/detail?sha='+sha),root=$('content');root.replaceChildren(heading(r.meta.label,r.meta.display+' · '+new Date(r.meta.at).toLocaleString(),[btn('Back to logs',()=>navigate({kind:'audit'})),btn('Restore before this change',async()=>{if(!confirm('Restore the entire regulations catalogue to its state before this change? All later changes will be rolled back, but remain in audit history.'))return;applyResponse(await api('audit/restore','POST',{sha,revision}));toast('Snapshot restored');navigate({kind:'audit'})},'danger')]));root.append(put(node('div','audit-diff'),put(node('div'),node('h3','','Before'),node('pre','',JSON.stringify(r.before,null,2))),put(node('div'),node('h3','','After'),node('pre','',JSON.stringify(r.after,null,2)))))}
function render(){side();const root=$('content');root.replaceChildren();const c=cat(route.category),p=page(c,route.page),e=p?.entries.find(x=>x.id===route.entry);$('breadcrumb').textContent=route.kind==='settings'?'Settings':route.kind==='audit'?'Audit Logs':[c?.name,p?.name].filter(Boolean).join(' / ');if(route.kind==='settings')return settingView();if(route.kind==='audit')return auditView().catch(err=>toast(err.message));if(!c){route={kind:'category',category:'main'};return render()}if(route.kind==='entry'&&e)return entryView(c,p,e);if(route.kind==='page'&&p)return pageView(c,p);categoryView(c)}
const label=(name,control)=>put(node('label'),node('span','',name),control);
function edit(title,fields,fn){$('edit-title').textContent=title;$('edit-fields').replaceChildren(...fields);$('edit-error').textContent='';editHandler=fn;$('editor').showModal()}
$('close-editor').onclick=()=>$('editor').close();$('edit-form').addEventListener('submit',async e=>{e.preventDefault();$('save').disabled=true;$('edit-error').textContent='';try{const op=await editHandler();await save(op);$('editor').close();toast('Changes saved.');render()}catch(err){$('edit-error').textContent=err.message}finally{$('save').disabled=false}});
async function save(op){applyResponse(await api('edit','POST',{...op,revision}))}
async function remove(op,name,next){if(!confirm('Delete '+name+'? OOTC can restore it using audit history.'))return;await save(op);toast('Deleted.');navigate(next)}
function categoryEditor(c){const n=input(c?.name||'','Division name');const f=[label('Category name',n)];const roles=input((c?.roles||[]).join(', '),'Discord role IDs, separated by commas'),viewRoles=input((c?.viewRoles||[]).join(', '),'Discord member role IDs, separated by commas');if(perm.ootc&&c?.id!=='main')f.push(label('Editor role IDs (additional to environment roles)',roles),label('Member/view-only role IDs (additional to environment roles)',viewRoles));edit(c?'Edit category':'Create division',f,()=>({action:c?'category.update':'category.add',category:c?.id,name:n.value,...(perm.ootc?{roles:roles.value,viewRoles:viewRoles.value}:{})}))}
function pageEditor(c,p){const n=input(p?.name||'','e.g. Uniform Regulations'),d=area(p?.description||''),t=select([['text','General regulations'],['vehicle','Vehicle catalogue']],p?.type||'text'),f=[label('Section name',n)];if(!p)f.push(label('Section type',t));f.push(label('Section description / general rules',d));edit(p?'Edit regulation section':'Add regulation section',f,()=>({action:p?'page.update':'page.add',category:c.id,page:p?.id,name:n.value,type:t.value,description:d.value}))}
function fieldEditor(f={label:'',status:'required',text:''}){const item=node('div','field-edit'),n=input(f.label,'Label'),s=select(Object.entries(labels),f.status),t=area(f.text);put(item,put(node('div'),n,s,btn('Remove',()=>item.remove(),'danger')),t);item.read=()=>({label:n.value,status:s.value,text:t.value});return item}
async function imageToData(file){if(file.size>25000000)throw Error('Please select an image under 25 MB.');const im=new Image(),u=URL.createObjectURL(file);try{im.src=u;await im.decode();const scale=Math.min(1,1600/Math.max(im.width,im.height));const cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(im.width*scale));cv.height=Math.max(1,Math.round(im.height*scale));const ctx=cv.getContext('2d');ctx.fillStyle='#141414';ctx.fillRect(0,0,cv.width,cv.height);ctx.drawImage(im,0,0,cv.width,cv.height);return cv.toDataURL('image/jpeg',.83)}finally{URL.revokeObjectURL(u)}}
function entryEditor(c,p,e){const n=input(e?.title||''),rank=input(e?.rank||''),b=area(e?.body||''),file=node('input'),rm=node('input');file.type='file';file.accept='image/png,image/jpeg,image/webp';rm.type='checkbox';const f=[label(p.type==='vehicle'?'Vehicle name':'Regulation title',n)];if(p.type==='vehicle')f.push(label('Minimum rank',rank));f.push(label('Regulation text / notes',b),label('Upload image',file));if(e?.image)f.push(label('Remove existing image',rm));
const fields=node('div');if(p.type==='vehicle'){const initial=e?.fields||[{label:'Livery',status:'required',text:''},{label:'Lightbar',status:'choice',text:''},{label:'Optional',status:'optional',text:'ALPRs (if supported)'}];for(const v of initial)fields.append(fieldEditor(v));f.push(node('h3','','Equipment and lighting'),fields,btn('Add requirement',()=>fields.append(fieldEditor())))}edit(e?'Edit regulation':'Add regulation',f,async()=>({action:e?'entry.update':'entry.add',category:c.id,page:p.id,entry:e?.id,title:n.value,rank:rank.value,body:b.value,fields:[...fields.children].map(x=>x.read()),removeImage:rm.checked,...(file.files[0]?{image:await imageToData(file.files[0]),removeImage:false}:{})}))}
$('menu').onclick=()=>$('sidebar').classList.toggle('open');
(async()=>{try{me=await api('me')}catch(e){const err=new URLSearchParams(location.search).get('error');if(err)$('login-error').textContent=err==='membership'?'You must be a member of the FSRP Discord server.':'Discord verification failed. Please try again.';return}try{applyResponse(await api('state'));$('login').hidden=true;$('shell').hidden=false;render()}catch(e){$('login-error').textContent='Signed in, but the regulation store could not load: '+e.message}})();


