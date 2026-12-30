'use strict';
const $=id=>document.getElementById(id), node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
const put=(parent,...children)=>{parent.append(...children.filter(Boolean));return parent};
const btn=(text,fn,cls='')=>{const b=node('button',cls,text);b.type='button';b.addEventListener('click',()=>Promise.resolve(fn()).catch(e=>toast(e.message)));return b};
const input=(value='',placeholder='')=>{const el=node('input');el.value=value;el.placeholder=placeholder;return el};
const area=(v='')=>{const el=node('textarea');el.value=v;return el};
// Portal-styled select control; preserves the value/change interface used by all forms.
let activeDropdown=null,dropdownId=0;
function select(values,current){
  const el=node('div','custom-select'),trigger=node('button','select-trigger'),caption=node('span','select-caption'),menu=node('div','select-menu');
  trigger.type='button';trigger.setAttribute('aria-haspopup','listbox');trigger.setAttribute('aria-expanded','false');
  menu.id='select-menu-'+(++dropdownId);menu.setAttribute('role','listbox');trigger.setAttribute('aria-controls',menu.id);
  const topLayer=typeof menu.showPopover==='function';if(topLayer)menu.setAttribute('popover','manual');menu.hidden=true;
  put(trigger,caption,node('span','select-arrow'));
  let value='',opened=false;
  const entries=values.map(([v,l])=>[String(v),String(l)]);
  const options=entries.map(([v,l])=>{
    const opt=node('button','select-option',l);opt.type='button';opt.setAttribute('role','option');opt.tabIndex=-1;
    opt.addEventListener('click',()=>{const changed=value!==v;el.value=v;close(true);if(changed)el.dispatchEvent(new Event('change',{bubbles:true}))});
    return opt;
  });
  function sync(v){value=entries.some(e=>e[0]===String(v))?String(v):entries[0]?.[0]||'';caption.textContent=entries.find(e=>e[0]===value)?.[1]||'';options.forEach((o,i)=>o.setAttribute('aria-selected',String(entries[i][0]===value)))}
  Object.defineProperty(el,'value',{get:()=>value,set:sync});
  function position(){
    const r=trigger.getBoundingClientRect(),vw=document.documentElement.clientWidth,vh=window.innerHeight,below=vh-r.bottom-12,above=r.top-12;
    const up=below<Math.min(menu.scrollHeight+12,260)&&above>below;
    const width=Math.min(Math.max(r.width,Math.min(250,vw-16)),vw-16);
    const available=Math.max(48,up?above:below);
    menu.style.width=width+'px';menu.style.left=Math.max(8,Math.min(r.left,vw-width-8))+'px';menu.style.maxHeight=Math.min(320,available)+'px';
    menu.style.top=(up?Math.max(8,r.top-Math.min(menu.scrollHeight+2,available,320)-5):r.bottom+5)+'px';
  }
  function revealOption(o){if(o.offsetTop<menu.scrollTop)menu.scrollTop=o.offsetTop;else if(o.offsetTop+o.offsetHeight>menu.scrollTop+menu.clientHeight)menu.scrollTop=o.offsetTop+o.offsetHeight-menu.clientHeight}
  function close(focus=false){
    if(!opened)return;opened=false;
    if(topLayer&&menu.matches(':popover-open'))menu.hidePopover();
    menu.hidden=true;trigger.setAttribute('aria-expanded','false');
    if(activeDropdown?.el===el)activeDropdown=null;
    if(focus&&trigger.isConnected)trigger.focus();
  }
  function open(){
    if(opened||!options.length)return;
    activeDropdown?.close();opened=true;activeDropdown={el,close,position,menu};
    menu.hidden=false;if(topLayer)menu.showPopover();
    position();trigger.setAttribute('aria-expanded','true');
    const selected=options[entries.findIndex(e=>e[0]===value)]||options[0];selected.focus({preventScroll:true});revealOption(selected);
  }
  trigger.addEventListener('click',()=>opened?close(true):open());
  trigger.addEventListener('keydown',e=>{if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();open();if(e.key==='Home'){options[0]?.focus({preventScroll:true});revealOption(options[0])}if(e.key==='End'){options.at(-1)?.focus({preventScroll:true});revealOption(options.at(-1))}}});
  menu.addEventListener('keydown',e=>{
    const i=options.indexOf(document.activeElement);
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close(true);return}
    if(e.key==='Tab'){close(true);return}
    let next;
    if(e.key==='ArrowDown')next=(i+1)%options.length;
    else if(e.key==='ArrowUp')next=(i-1+options.length)%options.length;
    else if(e.key==='Home')next=0;
    else if(e.key==='End')next=options.length-1;
    else if(e.key.length===1&&!e.ctrlKey&&!e.metaKey&&e.key!==' '){const c=e.key.toLowerCase();next=entries.findIndex((entry,j)=>j>i&&entry[1].toLowerCase().startsWith(c));if(next<0)next=entries.findIndex(entry=>entry[1].toLowerCase().startsWith(c))}
    if(next!==undefined&&next>=0){e.preventDefault();options[next].focus({preventScroll:true});revealOption(options[next])}
  });
  put(menu,...options);put(el,trigger,menu);el.value=current;el.setLabel=name=>{trigger.setAttribute('aria-label',name);menu.setAttribute('aria-label',name)};
  return el;
}
document.addEventListener('pointerdown',e=>{if(activeDropdown&&!activeDropdown.el.contains(e.target))activeDropdown.close()});
document.addEventListener('focusin',e=>{if(activeDropdown&&!activeDropdown.el.contains(e.target))activeDropdown.close()});
window.addEventListener('resize',()=>activeDropdown?.close());
document.addEventListener('scroll',e=>{if(activeDropdown&&!activeDropdown.menu.contains(e.target))activeDropdown.close()},true);

const rankOrder=[
  ['P/TPR','Probationary Trooper'],['TPR','Trooper'],['S/TPR','Senior Trooper'],['M/TPR','Master Trooper'],
  ['CPL','Corporal'],['M/CPL','Master Corporal'],['SGT','Sergeant'],['M/SGT','Master Sergeant'],
  ['LT','Lieutenant'],['CPT','Captain'],['MJR','Major'],['LT.COL','Lieutenant Colonel'],['COL','Colonel']
];
const rankKey=s=>String(s||'').toUpperCase().replace(/[.\s+]/g,'');
const rankIndex=s=>rankOrder.findIndex(([code,name])=>[rankKey(code),rankKey(name)].includes(rankKey(s)));
function nicknameRank(nickname){const parts=String(nickname||'').split('|').map(x=>x.trim());return parts.length>=3?rankIndex(parts[1]):-1}
function rankName(s){const i=rankIndex(s);return i<0?s:rankOrder[i][1]+(String(s).trim().endsWith('+')?'+':'')}
function meetsRank(userRank,required){const minimum=rankIndex(required);return userRank>=0&&minimum>=0&&userRank>=minimum}
function userAvatar(className){
  const wrap=node('span',className,String(me.username||me.name||'?').slice(0,2).toUpperCase());
  if(me.avatar){const im=node('img');im.alt='';im.src=me.avatar;im.referrerPolicy='no-referrer';im.addEventListener('error',()=>im.remove());wrap.append(im)}
  return wrap;
}
function confirmDialog(title,message,action='Confirm'){
  activeDropdown?.close();closeProfile();
  return new Promise(resolve=>{
    const d=node('dialog','confirm-dialog'),titleEl=node('h2','',title),body=node('p','confirm-message',message);
    titleEl.id='confirm-title';body.id='confirm-message';d.setAttribute('aria-labelledby',titleEl.id);d.setAttribute('aria-describedby',body.id);
    const cancel=node('button','','Cancel'),ok=node('button','confirm-danger',action);cancel.type=ok.type='button';
    cancel.autofocus=true;cancel.onclick=()=>d.close('cancel');ok.onclick=()=>d.close('confirm');
    put(d,put(node('div','confirm-body'),titleEl,body),put(node('div','confirm-actions'),cancel,ok));
    const previous=document.activeElement;
    d.addEventListener('close',()=>{const accepted=d.returnValue==='confirm';d.remove();if(previous?.isConnected)previous.focus();resolve(accepted)},{once:true});
    document.body.append(d);d.showModal();cancel.focus();
  });
}
let state,revision,perm,me,route={kind:'category',category:'main'},query='',filter='',auditPage=1,toastTimer,editHandler;
const expandedCategories=new Set(['main']);
let backgrounds=[],backgroundsLoaded=false;
const labels={required:'Required',choice:'Choose one',optional:'Optional',prohibited:'Not allowed',info:'Information'};
function theme(){document.documentElement.dataset.theme=localStorage.getItem('fhp-theme')||'dark';document.documentElement.dataset.look=localStorage.getItem('fhp-look')||'glassy'}
theme();
function chooseBackground(){
  const root=document.documentElement,preference=localStorage.getItem('fhp-background')||'page';
  if(preference==='none'){root.dataset.bg='none';return}
  const wanted=$('shell').hidden?1:route.kind==='settings'||route.kind==='audit'?5:route.category==='adu'?3:route.category==='ciu'?4:route.category==='main'?2:5;
  if(!backgroundsLoaded){root.dataset.bg=String(wanted);return}
  const fallback=backgrounds.includes(1)?1:backgrounds[0];
  root.dataset.bg=backgrounds.includes(wanted)?String(wanted):fallback?String(fallback):'none';
}
async function loadBackgrounds(){
  const files=[1,2,3,4,5];
  backgrounds=(await Promise.all(files.map(n=>new Promise(resolve=>{const im=new Image();im.onload=()=>resolve(n);im.onerror=()=>resolve(null);im.src=n===1?'/background.png':'/background-'+n+'.png'})))).filter(Boolean);
  backgroundsLoaded=true;chooseBackground();if(route.kind==='settings'&&!$('shell').hidden)render();
}
loadBackgrounds();
function toast(message){$('toast').textContent=message;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,4500)}
async function api(path,method='GET',data){const r=await fetch('/api/'+path,{method,headers:data?{'Content-Type':'application/json'}:{},body:data?JSON.stringify(data):undefined});let j;try{j=await r.json()}catch{throw Error('Unexpected server response.')}if(!r.ok)throw Error(j.error||'Request failed.');return j}
function applyResponse(r){({state,revision,perm}=r)}
const cat=id=>state.categories.find(c=>c.id===id), page=(c,id)=>c?.pages.find(p=>p.id===id), can=c=>perm.editable.includes(c.id);
function navigate(r){activeDropdown?.close();closeProfile();route=r;if(r.category)expandedCategories.add(r.category);query='';filter='';$('sidebar').classList.remove('open');render();window.scrollTo({top:0,behavior:'instant'})}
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
  const identityText=(me.nickname||me.name)+(perm.ootc?' · OOTC':perm.editable.length?' · Division access':perm.command?' · Command Staff':'');
  $('identity').replaceChildren(userAvatar('identity-avatar'),node('span','identity-text',identityText));
  $('identity').setAttribute('aria-label','Open profile for '+(me.nickname||me.name));$('identity').title=identityText;
  if(!$('profile-panel').hidden)profileRender();
}
function profileRow(label,value){return put(node('div','profile-row'),node('span','profile-label',label),node('span','profile-value',value||'Not set'))}
function profileRender(){
  if(!me||!perm||!state)return;
  const panel=$('profile-panel'),roles=Array.isArray(perm.roleLabels)?perm.roleLabels:[perm.ootc?'OOTC':perm.command?'Command Staff':'Member'];
  const nick=me.nickname||me.name,parts=String(nick).split('|').map(x=>x.trim());
  const title=put(node('div','profile-heading'),node('h2','','Your FHP profile'),btn('Close',closeProfile,'quiet profile-close'));
  const avatar=userAvatar('profile-avatar');
  const userInfo=put(node('div','profile-user-text'),node('strong','',nick),node('span','profile-username','('+me.username+')'));
  const userHead=put(node('div','profile-user'),avatar,userInfo);
  const detail=node('div','profile-details');
  if(parts.length>=3&&parts[0]&&parts[1])detail.append(profileRow('Callsign',parts[0]),profileRow('Rank',rankName(parts[1])));
  detail.append(profileRow('Discord ID',me.id));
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
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
function normalizeFrame(value,defaultFit='contain'){
  const num=(v,fallback,min,max)=>typeof v==='number'&&Number.isFinite(v)?clamp(v,min,max):fallback;
  return {fit:value?.fit==='cover'?'cover':value?.fit==='contain'?'contain':defaultFit,
    zoom:num(value?.zoom,1,1,3),x:num(value?.x,0,-1,1),y:num(value?.y,0,-1,1)};
}
function frameLayout(width,height,value,aspect=16/9){
  if(!width||!height)return {w:1,h:1,left:0,top:0};
  const f=normalizeFrame(value),r=width/height/aspect,fit=f.fit==='cover'?Math.max:Math.min;
  const w=fit(1,r)*f.zoom,h=fit(1,1/r)*f.zoom;
  return {w,h,left:(1-w)/2+Math.abs(1-w)/2*f.x,top:(1-h)/2+Math.abs(1-h)/2*f.y};
}
function applyImageFrame(img,value,aspect=16/9){
  if(!img.naturalWidth||!img.naturalHeight)return;
  const l=frameLayout(img.naturalWidth,img.naturalHeight,value,aspect);
  img.style.width=l.w*100+'%';img.style.height=l.h*100+'%';img.style.left=l.left*100+'%';img.style.top=l.top*100+'%';
}
function media(e,card=false){
  const m=node('div','vehicle-media');
  if(e.image){
    const im=node('img');im.src='/api/image?path='+encodeURIComponent(e.image);im.alt=e.title;im.loading='lazy';
    const framing=card?e.imageFrame:e.detailImageFrame,aspect=card?16/9:2;
    if(framing){m.classList.add('framed-media');im.addEventListener('load',()=>applyImageFrame(im,framing,aspect));if(im.complete)applyImageFrame(im,framing,aspect)}
    im.addEventListener('error',()=>{im.remove();m.append(node('span','placeholder','Image unavailable'))});m.append(im);
  }else m.append(put(node('div','placeholder'),node('span','','No vehicle image')));
  return m;
}
function vehicleCard(c,p,e){return put(btn('',()=>navigate({kind:'entry',category:c.id,page:p.id,entry:e.id}),'vehicle-card'),media(e,true),put(node('div','card-body'),node('strong','',e.title),node('div','card-meta',e.rank?'Minimum rank: '+rankName(e.rank):'No rank specified'),node('div','card-meta',p.name),node('span','card-link','View regulations →')))}
function catalogue(c,pages,container){
  const toolbar=node('div','toolbar'),s=input(query,'Search by vehicle, year, rank or equipment…');
  s.className='search';s.type='search';s.setAttribute('aria-label','Search vehicles');
  const divisionRanks=c.id==='adu'?[...new Set(pages.flatMap(p=>p.entries.map(e=>e.rank)).filter(Boolean))]:[];
  const sel=select([['','All sections'],...(c.id==='main'?[['__my_rank','Vehicles for my rank']]:[]),...divisionRanks.map(rank=>['__rank:'+rank,rank]),...pages.map(p=>[p.id,p.name])],filter);
  sel.setLabel('Filter vehicles');
  const results=node('div');put(toolbar,s,sel);container.append(toolbar,results);
  function update(){
    query=s.value;filter=sel.value;const term=query.trim().toLowerCase(),myRank=nicknameRank(me.nickname||me.name),myFilter=filter==='__my_rank',divisionRank=filter.startsWith('__rank:')?filter.slice(7):'';
    const matching=pages.filter(p=>!filter||myFilter||divisionRank||p.id===filter).flatMap(p=>p.entries.map(e=>({p,e})))
      .filter(({e})=>(!myFilter||meetsRank(myRank,e.rank))&&(!divisionRank||e.rank===divisionRank))
      .filter(({p,e})=>[e.title,e.rank,rankName(e.rank),p.name,e.body,...(e.fields||[]).map(f=>f.label+' '+f.text)].join(' ').toLowerCase().includes(term));
    const note=myFilter?node('p','rank-filter-note',myRank<0?'Your FHP rank could not be identified from your Discord server nickname. Choose All sections to browse.':
      'Showing vehicles at or below your rank ('+rankOrder[myRank][1]+'). Additional certifications, division permissions and vehicle-specific restrictions still apply.'):null;
    results.replaceChildren(...[note,node('p','count',matching.length+' vehicle'+(matching.length===1?'':'s')),matching.length?put(node('div','catalogue'),...matching.map(({p,e})=>vehicleCard(c,p,e))):node('div','empty',myFilter?'No vehicles match your rank and search.':'No matching vehicles.')].filter(Boolean));
  }
  s.addEventListener('input',update);sel.addEventListener('change',update);update();
}
function sectionCard(c,p){return put(btn('',()=>navigate({kind:'page',category:c.id,page:p.id}),'section-card'),node('strong','',p.name),node('span','muted small',p.type==='vehicle'?p.entries.length+' vehicles':p.entries.length+' regulation'+(p.entries.length===1?'':'s')))}
function regulationDescription(p){
  const lines=String(p.description||'').split('\n');
  const box=node('div','info-panel'),sourceIndex=lines.findIndex(l=>/^Source: https:\/\/docs\.google\.com\/document\/d\/[\w-]+\/edit(?:\?tab=t\.[\w-]+)?$/.test(l));
  if(sourceIndex<0){box.textContent=p.description;return box}
  const url=lines[sourceIndex].slice(8);lines.splice(sourceIndex,1);
  box.textContent=lines.join('\n').trim();
  const link=node('a','button','Open original ADU regulations');link.href=url;link.target='_blank';link.rel='noopener noreferrer';
  box.append(node('p'),link);return box;
}
function categoryView(c){const root=$('content');const actions=[];if(can(c)){actions.push(btn('Add section',()=>pageEditor(c),'primary'),btn('Edit category',()=>categoryEditor(c)));if(perm.ootc&&c.id!=='main')actions.push(btn('Delete category',()=>remove({action:'category.delete',category:c.id},c.name,{kind:'category',category:'main'}),'danger'))}
root.append(heading(c.name,c.id==='main'?'Vehicle handbook and department regulations':'Division regulations',actions));
const textPages=c.pages.filter(p=>p.type==='text');if(textPages.length)root.append(put(node('div','section-grid'),...textPages.map(p=>sectionCard(c,p))));
const vehiclePages=c.pages.filter(p=>p.type==='vehicle');if(vehiclePages.length){root.append(node('h2','','Vehicle Regulations'));if(c.id==='adu'&&vehiclePages.length===1&&vehiclePages[0].description)root.append(regulationDescription(vehiclePages[0]));catalogue(c,vehiclePages,root)}else if(!c.pages.length)root.append(node('div','empty','No regulation sections have been published yet.'))}
function pageView(c,p){const root=$('content');const actions=[btn('Back',()=>navigate({kind:'category',category:c.id}))];if(can(c))actions.push(btn(p.type==='vehicle'?'Add vehicle':'Add regulation',()=>entryEditor(c,p),'primary'),btn('Edit section',()=>pageEditor(c,p)),btn('Delete section',()=>remove({action:'page.delete',category:c.id,page:p.id},p.name,{kind:'category',category:c.id}),'danger'));root.append(heading(p.name,c.name,actions));if(p.description)root.append(c.id==='adu'?regulationDescription(p):node('div','info-panel',p.description));if(p.type==='vehicle'){catalogue(c,[p],root);return}for(const e of p.entries){const a=put(node('div','actions'),btn('View',()=>navigate({kind:'entry',category:c.id,page:p.id,entry:e.id})));if(can(c))a.append(btn('Edit',()=>entryEditor(c,p,e)));root.append(put(node('div','info-panel text-entry'),put(node('div','heading'),node('h3','',e.title),a),node('div','',e.body)))}if(!p.entries.length&&!p.description)root.append(node('div','empty','No regulations published yet.'))}
function entryView(c,p,e){const root=$('content');const actions=[btn('Back to vehicles',()=>navigate({kind:'page',category:c.id,page:p.id}))];if(can(c))actions.push(btn('Edit regulations',()=>entryEditor(c,p,e),'primary'),btn('Delete',()=>remove({action:'entry.delete',category:c.id,page:p.id,entry:e.id},e.title,{kind:'page',category:c.id,page:p.id}),'danger'));root.append(heading(e.title,[c.name,p.name,e.rank&&'Minimum rank: '+rankName(e.rank)].filter(Boolean).join(' / '),actions));if(p.type==='vehicle'||e.image)root.append(put(node('div','detail-photo'),media(e)));if(e.body)root.append(node('div','note',e.body));if(e.fields?.length){const fields=e.fields.map(f=>put(node('div','reg-field '+f.status),put(node('h3'),node('span','',f.label),node('span','status '+f.status,labels[f.status]||'Information')),node('p','',f.text)));root.append(put(node('div','detail-grid'),...fields));if(!/trailer|canyon descender/i.test(e.title))root.append(node('p','muted small','ALPRs are permitted where the vehicle supports them.'))}}
function settingView(){const root=$('content');root.append(heading('Settings','Personal appearance preferences'));const a=node('div','setting-panel'),t=select([['dark','Dark'],['light','Light']],document.documentElement.dataset.theme),l=select([['glassy','Glassy'],['classic','Classic']],document.documentElement.dataset.look);t.addEventListener('change',()=>{localStorage.setItem('fhp-theme',t.value);theme()});l.addEventListener('change',()=>{localStorage.setItem('fhp-look',l.value);theme()});const bg=select([['page','Different background for each page'],['none','No background']],localStorage.getItem('fhp-background')==='none'?'none':'page');bg.addEventListener('change',()=>{localStorage.setItem('fhp-background',bg.value);chooseBackground()});a.append(node('h3','','Appearance'),label('Color mode',t),label('Interface style',l),label('Background',bg));root.append(a)}
async function auditView(){const root=$('content');root.append(heading('Audit Logs','Office of the Colonel · Complete regulation revision history'));const results=node('div','muted','Loading audit logs…');root.append(results);try{const data=await api('audit?page='+auditPage);if(route.kind!=='audit')return;results.replaceChildren();for(const {sha,meta:m} of data.entries){results.append(put(node('div','audit-card'),put(node('div'),node('strong','',m.action.replaceAll('.',' — ')+' · '+m.label),node('p','',m.display+' (@'+m.username+') · '+m.actor),node('p','',new Date(m.at).toLocaleString())),btn('View changes',()=>auditDetail(sha))))}if(!data.entries.length)results.append(node('div','empty','No changes have been logged yet.'));results.append(put(node('div','pager'),auditPage>1&&btn('Previous',()=>{auditPage--;render()}),node('span','muted','Page '+auditPage),data.more&&btn('Next',()=>{auditPage++;render()})))}catch(e){results.textContent=e.message}}
async function auditDetail(sha){const r=await api('audit/detail?sha='+sha),root=$('content');root.replaceChildren(heading(r.meta.label,r.meta.display+' · '+new Date(r.meta.at).toLocaleString(),[btn('Back to logs',()=>navigate({kind:'audit'})),btn('Restore before this change',async()=>{if(!await confirmDialog('Restore previous regulations?','This restores the entire regulations catalogue to its state before this change. Later changes will be rolled back, but remain in audit history.','Restore snapshot'))return;applyResponse(await api('audit/restore','POST',{sha,revision}));toast('Snapshot restored');navigate({kind:'audit'})},'danger')]));root.append(put(node('div','audit-diff'),put(node('div'),node('h3','','Before'),node('pre','',JSON.stringify(r.before,null,2))),put(node('div'),node('h3','','After'),node('pre','',JSON.stringify(r.after,null,2)))))}
function render(){activeDropdown?.close();chooseBackground();side();const root=$('content');root.replaceChildren();const c=cat(route.category),p=page(c,route.page),e=p?.entries.find(x=>x.id===route.entry);$('breadcrumb').textContent=route.kind==='settings'?'Settings':route.kind==='audit'?'Audit Logs':[c?.name,p?.name].filter(Boolean).join(' / ');if(route.kind==='settings')return settingView();if(route.kind==='audit')return auditView().catch(err=>toast(err.message));if(!c){route={kind:'category',category:'main'};return render()}if(route.kind==='entry'&&e)return entryView(c,p,e);if(route.kind==='page'&&p)return pageView(c,p);categoryView(c)}
const label=(name,control)=>{if(control.setLabel){control.setLabel(name);return put(node('div','form-label'),node('span','',name),control)}return put(node('label'),node('span','',name),control)};
function edit(title,fields,fn){activeDropdown?.close();$('edit-title').textContent=title;$('edit-fields').replaceChildren(...fields);$('edit-error').textContent='';editHandler=fn;$('editor').showModal()}
$('editor').addEventListener('close',()=>activeDropdown?.close());$('close-editor').onclick=()=>$('editor').close();$('edit-form').addEventListener('submit',async e=>{e.preventDefault();$('save').disabled=true;$('edit-error').textContent='';try{const op=await editHandler();await save(op);$('editor').close();toast('Changes saved.');render()}catch(err){$('edit-error').textContent=err.message}finally{$('save').disabled=false}});
async function save(op){applyResponse(await api('edit','POST',{...op,revision}))}
async function remove(op,name,next){if(!await confirmDialog('Delete '+name+'?','This will remove the selected item from the regulations portal. The Office of the Colonel can restore it using audit history.','Delete'))return;await save(op);toast('Deleted.');navigate(next)}
function categoryEditor(c){const n=input(c?.name||'','Division name');const f=[label('Category name',n)];const roles=input((c?.roles||[]).join(', '),'Discord role IDs, separated by commas'),viewRoles=input((c?.viewRoles||[]).join(', '),'Discord member role IDs, separated by commas');if(perm.ootc&&c?.id!=='main')f.push(label('Editor role IDs (additional to environment roles)',roles),label('Member/view-only role IDs (additional to environment roles)',viewRoles));edit(c?'Edit category':'Create division',f,()=>({action:c?'category.update':'category.add',category:c?.id,name:n.value,...(perm.ootc?{roles:roles.value,viewRoles:viewRoles.value}:{})}))}
function pageEditor(c,p){const n=input(p?.name||'','e.g. Uniform Regulations'),d=area(p?.description||''),t=select([['text','General regulations'],['vehicle','Vehicle catalogue']],p?.type||'text'),f=[label('Section name',n)];if(!p)f.push(label('Section type',t));f.push(label('Section description / general rules',d));edit(p?'Edit regulation section':'Add regulation section',f,()=>({action:p?'page.update':'page.add',category:c.id,page:p?.id,name:n.value,type:t.value,description:d.value}))}
function fieldEditor(f={label:'',status:'required',text:''}){const item=node('div','field-edit'),n=input(f.label,'Label'),s=select(Object.entries(labels),f.status),t=area(f.text);s.setLabel('Requirement status');put(item,put(node('div'),n,s,btn('Remove',()=>item.remove(),'danger')),t);item.read=()=>({label:n.value,status:s.value,text:t.value});return item}
async function imageToData(file){if(file.size>25000000)throw Error('Please select an image under 25 MB.');const im=new Image(),u=URL.createObjectURL(file);try{im.src=u;await im.decode();const scale=Math.min(1,1600/Math.max(im.width,im.height));const cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(im.width*scale));cv.height=Math.max(1,Math.round(im.height*scale));const ctx=cv.getContext('2d');ctx.fillStyle='#141414';ctx.fillRect(0,0,cv.width,cv.height);ctx.drawImage(im,0,0,cv.width,cv.height);return cv.toDataURL('image/jpeg',.83)}finally{URL.revokeObjectURL(u)}}
// Clipboard and file selection share the same image compression and permanent upload.
function clipboardImage(clipboard){
  if(!clipboard)return null;
  for(const item of Array.from(clipboard.items||[])){
    if(item.kind==='file'&&item.type.startsWith('image/')){const file=item.getAsFile();if(file)return file}
  }
  return Array.from(clipboard.files||[]).find(file=>file.type.startsWith('image/'))||null;
}
function imagePicker(existing,remove,vehicle,titleControl,rankControl,sectionName,storedFrame,storedDetailFrame){
  const editor=$('editor'),box=node('div','image-picker'),zone=node('div','image-paste-zone'),status=node('p','image-paste-status muted small');
  const file=node('input');file.type='file';file.accept='image/png,image/jpeg,image/webp';file.setAttribute('aria-label','Choose an image file');
  zone.tabIndex=0;zone.setAttribute('role','group');zone.setAttribute('aria-label','Paste an image from your clipboard');
  status.setAttribute('role','status');
  const preview=node('div',vehicle?'image-framing-preview':'image-paste-preview'),img=node('img');img.alt='Image preview';preview.hidden=true;
  const clear=btn('Undo selection',()=>clearSelection(),'quiet image-paste-clear');clear.hidden=true;
  put(zone,node('strong','','Paste an image'),node('span','muted small','Copy an image or screenshot, then press Ctrl + V (Cmd + V on Mac).'));
  put(box,zone,file,put(node('div','image-selection-row'),status,clear),preview);
  let selected=null,previewUrl=null,drag=null,mode='card';
  let frames={card:normalizeFrame(storedFrame),detail:normalizeFrame(storedDetailFrame)},frame=frames[mode];
  const aspect=()=>mode==='card'?16/9:2;
  const mediaBox=node('div','vehicle-media framed-media crop-media'),card=node('div','vehicle-card crop-preview-card');
  const caption=node('strong'),rankCaption=node('div','card-meta'),controlPanel=node('div','crop-controls');
  const cardBody=put(node('div','card-body'),caption,rankCaption,node('div','card-meta',sectionName),node('span','card-link','View regulations →'));
  const cardMode=btn('Vehicle card',()=>switchMode('card'),'crop-mode-button'),detailMode=btn('Regulation page',()=>switchMode('detail'),'crop-mode-button');
  const modeBar=put(node('div','crop-mode-group'),cardMode,detailMode);modeBar.setAttribute('role','group');modeBar.setAttribute('aria-label','Image preview to edit');
  function switchMode(next){
    mode=next;frame=frames[mode];drag=null;mediaBox.classList.remove('dragging');refreshFrame();
  }
  function replaceFrame(next){frames[mode]=next;frame=next}
  const fitButton=btn('Fit',()=>{frame.fit='contain';refreshFrame()},'crop-tool');
  const fillButton=btn('Fill',()=>{frame.fit='cover';refreshFrame()},'crop-tool');
  fitButton.title='Fit the entire image';fillButton.title='Fill the frame, cropping excess edges';
  const zoomValue=node('output','crop-value');
  zoomValue.setAttribute('aria-label','Zoom percentage');
  function adjustZoom(delta){frame.zoom=clamp(Math.round((frame.zoom+delta)*100)/100,1,3);refreshFrame()}
  const minus=btn('−',()=>adjustZoom(-.1),'crop-tool crop-zoom-btn'),plus=btn('+',()=>adjustZoom(.1),'crop-tool crop-zoom-btn');
  minus.setAttribute('aria-label','Zoom out');plus.setAttribute('aria-label','Zoom in');
  minus.title='Zoom out 10%';plus.title='Zoom in 10%';
  const reset=btn('Reset',()=>{replaceFrame(normalizeFrame(null,selected?(mode==='card'?'cover':'contain'):((mode==='card'?storedFrame:storedDetailFrame)?.fit||'contain')));refreshFrame()},'crop-tool crop-reset');
  reset.title='Reset zoom and position';
  mediaBox.tabIndex=0;mediaBox.setAttribute('aria-label','Image framing preview. Drag to move, or use arrow keys and plus or minus.');
  function textPreview(){caption.textContent=titleControl.value||'Vehicle name';rankCaption.textContent=rankControl.value?'Minimum rank: '+rankName(rankControl.value):'No rank specified'}
  if(vehicle){
    put(mediaBox,img);
    put(card,mediaBox,cardBody);
    put(controlPanel,put(node('div','crop-tool-group crop-fit-group'),fitButton,fillButton),put(node('div','crop-tool-group crop-zoom-group'),minus,zoomValue,plus),reset);
    put(preview,modeBar,card,controlPanel,node('p','muted small crop-hint','Drag the image to position it.'));
    titleControl.addEventListener('input',textPreview);rankControl.addEventListener('input',textPreview);textPreview();
  }else put(preview,img);
  function refreshFrame(){
    fitButton.setAttribute('aria-pressed',String(frame.fit==='contain'));fillButton.setAttribute('aria-pressed',String(frame.fit==='cover'));
    zoomValue.textContent=Math.round(frame.zoom*100)+'%';
    minus.disabled=frame.zoom<=1;plus.disabled=frame.zoom>=3;
    if(vehicle){
      cardMode.setAttribute('aria-pressed',String(mode==='card'));detailMode.setAttribute('aria-pressed',String(mode==='detail'));
      cardBody.hidden=mode==='detail';card.classList.toggle('detail-frame-mode',mode==='detail');
      applyImageFrame(img,frame,aspect());
    }
  }
  mediaBox.addEventListener('keydown',event=>{
    const step=event.shiftKey ? .2 : .05;
    if(event.key==='ArrowLeft')frame.x=clamp(frame.x-step,-1,1);
    else if(event.key==='ArrowRight')frame.x=clamp(frame.x+step,-1,1);
    else if(event.key==='ArrowUp')frame.y=clamp(frame.y-step,-1,1);
    else if(event.key==='ArrowDown')frame.y=clamp(frame.y+step,-1,1);
    else if(event.key==='+'||event.key==='=')adjustZoom(.1);
    else if(event.key==='-'||event.key==='−')adjustZoom(-.1);
    else return;
    event.preventDefault();refreshFrame();
  });
  mediaBox.addEventListener('pointerdown',event=>{
    if(!img.naturalWidth||!img.naturalHeight||event.button!==0)return;
    event.preventDefault();const rect=mediaBox.getBoundingClientRect();
    drag={id:event.pointerId,startX:event.clientX,startY:event.clientY,x:frame.x,y:frame.y,rect,layout:frameLayout(img.naturalWidth,img.naturalHeight,frame,aspect())};
    mediaBox.setPointerCapture(event.pointerId);mediaBox.classList.add('dragging');
  });
  mediaBox.addEventListener('pointermove',event=>{
    if(!drag||drag.id!==event.pointerId)return;
    const dx=Math.abs(1-drag.layout.w)*drag.rect.width/2,dy=Math.abs(1-drag.layout.h)*drag.rect.height/2;
    if(dx>0.5)frame.x=clamp(drag.x+(event.clientX-drag.startX)/dx,-1,1);
    if(dy>0.5)frame.y=clamp(drag.y+(event.clientY-drag.startY)/dy,-1,1);
    refreshFrame();
  });
  function finishDrag(){drag=null;mediaBox.classList.remove('dragging')}
  for(const type of ['pointerup','pointercancel','lostpointercapture'])mediaBox.addEventListener(type,finishDrag);
  img.addEventListener('load',refreshFrame);
  img.addEventListener('error',()=>{if(img.getAttribute('src')){status.textContent='Image could not be previewed. Choose another image if needed.';status.classList.add('image-paste-error')}});
  function resetUrl(){if(previewUrl){URL.revokeObjectURL(previewUrl);previewUrl=null}img.removeAttribute('src')}
  function clearSelection(){
    selected=null;file.value='';resetUrl();clear.hidden=true;frames={card:normalizeFrame(storedFrame),detail:normalizeFrame(storedDetailFrame)};frame=frames[mode];
    if(existing&&!remove.checked){preview.hidden=false;img.src='/api/image?path='+encodeURIComponent(existing);status.textContent=vehicle?'Adjust the existing image below, or replace it.':'The existing image will be kept unless you remove it.'}
    else{preview.hidden=true;status.textContent=existing?'The existing image will be removed when you save.':'No image selected.'}
    status.classList.remove('image-paste-error');refreshFrame();
  }
  function choose(candidate,fromClipboard=false){
    if(!candidate)return;
    if(!/^image\/(png|jpeg|webp)$/i.test(candidate.type)&&!(candidate.type===''&&/\.(png|jpe?g|webp)$/i.test(candidate.name||''))){
      file.value='';status.textContent='Please use a PNG, JPEG or WebP image.';status.classList.add('image-paste-error');return;
    }
    if(candidate.size>25000000){file.value='';status.textContent='Please select an image under 25 MB.';status.classList.add('image-paste-error');return}
    if(fromClipboard)file.value='';
    resetUrl();selected=candidate;remove.checked=false;frames={card:normalizeFrame(null,vehicle?'cover':'contain'),detail:normalizeFrame(null,'contain')};frame=frames[mode];previewUrl=URL.createObjectURL(candidate);img.src=previewUrl;
    preview.hidden=false;clear.hidden=false;status.classList.remove('image-paste-error');status.textContent=(fromClipboard?'Clipboard image ready to save.':(candidate.name||'Image')+' ready to save.');
    refreshFrame();
  }
  function onPaste(event){const candidate=clipboardImage(event.clipboardData);if(!candidate)return;event.preventDefault();choose(candidate,true)}
  file.addEventListener('change',()=>{if(file.files[0])choose(file.files[0])});
  remove.addEventListener('change',clearSelection);
  editor.addEventListener('paste',onPaste);
  editor.addEventListener('close',()=>{editor.removeEventListener('paste',onPaste);resetUrl();selected=null},{once:true});
  clearSelection();
  return {box,get selected(){return selected},get frame(){return vehicle&&!remove.checked&&(selected||existing)?normalizeFrame(frames.card):undefined},get detailFrame(){return vehicle&&!remove.checked&&(selected||existing)?normalizeFrame(frames.detail):undefined}};
}
function entryEditor(c,p,e){
  const n=input(e?.title||''),rank=input(e?.rank||''),b=area(e?.body||''),rm=node('input');rm.type='checkbox';
  const picker=imagePicker(e?.image,rm,p.type==='vehicle',n,rank,p.name,e?.imageFrame,e?.detailImageFrame),f=[label(p.type==='vehicle'?'Vehicle name':'Regulation title',n)];
  if(p.type==='vehicle')f.push(label('Minimum rank',rank));
  f.push(label('Regulation text / notes',b),put(node('div','form-label'),node('span','','Vehicle or regulation image'),picker.box));
  if(e?.image)f.push(put(node('label','remove-image-control'),rm,node('span','','Remove existing image')));
  const fields=node('div');
  if(p.type==='vehicle'){
    const initial=e?.fields||[{label:'Livery',status:'required',text:''},{label:'Lightbar',status:'choice',text:''},{label:'Optional',status:'optional',text:'ALPRs (if supported)'}];
    for(const v of initial)fields.append(fieldEditor(v));
    f.push(node('h3','','Equipment and lighting'),fields,btn('Add requirement',()=>fields.append(fieldEditor())));
  }
  edit(e?'Edit regulation':'Add regulation',f,async()=>{
    const selected=picker.selected,framing=picker.frame,detailFraming=picker.detailFrame;
    return {action:e?'entry.update':'entry.add',category:c.id,page:p.id,entry:e?.id,title:n.value,rank:rank.value,body:b.value,fields:[...fields.children].map(x=>x.read()),removeImage:rm.checked,...(framing?{imageFrame:framing}:{}),...(detailFraming?{detailImageFrame:detailFraming}:{}),...(selected?{image:await imageToData(selected),removeImage:false}:{})};
  });
}
$('menu').onclick=()=>$('sidebar').classList.toggle('open');
(async()=>{try{me=await api('me')}catch(e){const err=new URLSearchParams(location.search).get('error');if(err)$('login-error').textContent=err==='membership'?'You must be a member of the FSRP Discord server.':'Discord verification failed. Please try again.';return}try{applyResponse(await api('state'));$('login').hidden=true;$('shell').hidden=false;render()}catch(e){$('login-error').textContent='Signed in, but the regulation store could not load: '+e.message}})();









