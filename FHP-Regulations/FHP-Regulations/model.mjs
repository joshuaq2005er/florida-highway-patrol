import {randomUUID} from 'node:crypto';
export class HttpError extends Error { constructor(status,message){super(message);this.status=status;} }
export const fail=(status,message)=>{throw new HttpError(status,message)};
const string=(s,n=200)=>String(s??'').trim().slice(0,n);
const title=s=>{const t=string(s,140);if(!t)fail(400,'A name is required.');return t};
export const ids=s=>String(s??'').split(/[,\s]+/).filter(x=>/^\d{15,22}$/.test(x));
export function permissions(state,roles,config){
  const ootc=config.ootc.some(id=>roles.includes(id));
  const editable=state.categories.filter(c=>ootc||(c.id!=='main'&&[...(config[c.id]||[]),...(c.roles||[])].some(id=>roles.includes(id)))).map(c=>c.id);
  const command=(config.command||[]).some(id=>roles.includes(id));
  const visible=state.categories.filter(c=>c.id==='main'||ootc||command||editable.includes(c.id)||[...(config.members?.[c.id]||[]),...(c.viewRoles||[])].some(id=>roles.includes(id))).map(c=>c.id);
  const roleLabels=[],rankedEditors=[],rankedMembers=[],knownIds=new Set();
  const match=(roleIds)=>{const found=roleIds.filter(id=>roles.includes(id));found.forEach(id=>knownIds.add(id));return found.length>0};
  if(match(config.ootc||[]))roleLabels.push('OOTC');
  if(match(config.command||[]))roleLabels.push('Command Staff');
  for(const c of state.categories){
    if(c.id==='main')continue;
    if(match([...(config[c.id]||[]),...(c.roles||[])]))rankedEditors.push(c.name+' — Editor');
    if(match([...(config.members?.[c.id]||[]),...(c.viewRoles||[])]))rankedMembers.push(c.name+' — Member');
  }
  roleLabels.push(...rankedEditors,...rankedMembers);
  if(!roleLabels.length)roleLabels.push('FSRP Member');
  const highestPortalRole=roleLabels[0];
  const otherRoleIds=[...new Set(roles)].filter(id=>/^\d{15,22}$/.test(id)&&!knownIds.has(id));
  return {ootc,command,editable,visible,roleLabels,highestPortalRole,otherRoleIds};
}
// Persist only safe numeric framing settings; original image bytes remain unchanged.
export function normalizeImageFrame(value){
  const num=(v,fallback,min,max)=>typeof v==='number'&&Number.isFinite(v)?Math.max(min,Math.min(max,v)):fallback;
  return {fit:value?.fit==='cover'?'cover':'contain',zoom:num(value?.zoom,1,1,3),x:num(value?.x,0,-1,1),y:num(value?.y,0,-1,1)};
}
export function apply(state,actor,op,imagePath){
  const next=structuredClone(state), c=next.categories.find(x=>x.id===op.category), p=c?.pages.find(x=>x.id===op.page), e=p?.entries.find(x=>x.id===op.entry);
  const action=String(op.action);
  if(action==='category.add'){
    if(!actor.ootc)fail(403,'OOTC only.');
    const item={id:randomUUID(),name:title(op.name),roles:ids(op.roles),viewRoles:ids(op.viewRoles),pages:[]};
    next.categories.push(item);return {next,target:item.id,label:item.name};
  }
  if(!c)fail(404,'Category not found.');
  if(!actor.editable.includes(c.id))fail(403,'You cannot edit this category.');
  if(action==='category.update'){
    c.name=title(op.name);if(actor.ootc&&c.id!=='main'){if(op.roles!==undefined)c.roles=ids(op.roles);if(op.viewRoles!==undefined)c.viewRoles=ids(op.viewRoles)}
    return {next,target:c.id,label:c.name};
  }
  if(action==='category.delete'){
    if(!actor.ootc||c.id==='main')fail(403,'Only OOTC can delete a division.');
    next.categories=next.categories.filter(x=>x.id!==c.id);return {next,target:c.id,label:c.name};
  }
  if(action==='page.add'){
    const item={id:randomUUID(),name:title(op.name),description:string(op.description,20000),type:op.type==='vehicle'?'vehicle':'text',entries:[]};c.pages.push(item);
    return {next,target:c.id+'/'+item.id,label:c.name+' / '+item.name};
  }
  if(!p)fail(404,'Regulation section not found.');
  if(action==='page.update'){
    p.name=title(op.name);p.description=string(op.description,20000);
    return {next,target:c.id+'/'+p.id,label:c.name+' / '+p.name};
  }
  if(action==='page.delete'){c.pages=c.pages.filter(x=>x.id!==p.id);return {next,target:c.id+'/'+p.id,label:c.name+' / '+p.name}}
  if(action==='entry.add'||action==='entry.update'){
    if(action==='entry.update'&&!e)fail(404,'Entry not found.');
    const item={id:e?.id||randomUUID(),title:title(op.title),rank:string(op.rank,160),body:string(op.body,25000),fields:[],image:op.removeImage?null:(imagePath||e?.image||null)};
    if(p.type==='vehicle'){
      if(item.image){
        const framing=op.imageFrame!==undefined?op.imageFrame:(imagePath?undefined:e?.imageFrame);
        if(framing!==undefined)item.imageFrame=normalizeImageFrame(framing);
        const detailFraming=op.detailImageFrame!==undefined?op.detailImageFrame:(imagePath?undefined:e?.detailImageFrame);
        if(detailFraming!==undefined)item.detailImageFrame=normalizeImageFrame(detailFraming);
      }
      if(!Array.isArray(op.fields)||op.fields.length>40)fail(400,'Invalid fields.');
      item.fields=op.fields.map(f=>({label:title(f.label),status:['required','choice','optional','prohibited','info'].includes(f.status)?f.status:'info',text:string(f.text,3000)}));
    }
    if(e)p.entries[p.entries.indexOf(e)]=item;else p.entries.push(item);
    return {next,target:c.id+'/'+p.id+'/'+item.id,label:c.name+' / '+p.name+' / '+item.title};
  }
  if(action==='entry.delete'){
    if(!e)fail(404,'Entry not found.');p.entries=p.entries.filter(x=>x.id!==e.id);return {next,target:c.id+'/'+p.id+'/'+e.id,label:c.name+' / '+p.name+' / '+e.title};
  }
  fail(400,'Unknown action.');
}
export function targetAt(state,path){
  if(path==='all')return state;
  const [c,p,e]=path.split('/');const cat=state.categories.find(x=>x.id===c);
  if(!p)return cat||null;const page=cat?.pages.find(x=>x.id===p);
  return e?page?.entries.find(x=>x.id===e)||null:page||null;
}

export function visibleState(state,perm){const safe=structuredClone(state);safe.categories=safe.categories.filter(c=>perm.visible.includes(c.id));if(!perm.ootc)for(const c of safe.categories){delete c.roles;delete c.viewRoles}return safe;}




