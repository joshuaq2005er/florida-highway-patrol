import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {createHmac,createHash,createCipheriv,createDecipheriv,randomBytes,randomUUID,timingSafeEqual} from 'node:crypto';
import {apply,permissions,ids,HttpError,fail,targetAt,visibleState} from './model.mjs';
try{process.loadEnvFile()}catch(e){if(e.code!=='ENOENT')throw e}
const E=process.env;
const required=['BASE_URL','DISCORD_CLIENT_ID','DISCORD_CLIENT_SECRET','DISCORD_GUILD_ID','SESSION_SECRET','OOTC_ROLE_IDS','GITHUB_DATA_REPO','GITHUB_TOKEN'];
for(const k of required)if(!E[k])throw Error('Missing '+k);
const base=new URL(E.BASE_URL).origin;
if(E.SESSION_SECRET.length<32||!ids(E.OOTC_ROLE_IDS).length||!/^[-\w.]+\/[-\w.]+$/.test(E.GITHUB_DATA_REPO))throw Error('Invalid session secret, OOTC role IDs or data repository.');
const config={ootc:ids(E.OOTC_ROLE_IDS),command:ids(E.COMMAND_ROLE_IDS),adu:ids(E.ADU_ROLE_IDS),ciu:ids(E.CIU_ROLE_IDS),members:{adu:ids(E.ADU_MEMBER_ROLE_IDS),ciu:ids(E.CIU_MEMBER_ROLE_IDS)}};
const seed=JSON.parse(await readFile(new URL('./seed.json',import.meta.url),'utf8'));
// Initial ADU rules, used once only; the live catalogue is always read from the data branch.
const aduSeed={
  "format": "fhp-adu-regulations-v1",
  "section": "Vehicle Regulations",
  "description": "These regulations specify which vehicles Aggressive Driving Unit personnel may operate and the equipment required. Failure to comply may result in disciplinary action. If equipment cannot be fitted, do not use it.\n\nRequired: all listed equipment is required. Choose one: select one of the listed options. Optional: equipment may be used. Not allowed: equipment is prohibited.\n\nSource: https://docs.google.com/document/d/1dEPmWKE28pg1r51chir9Qcwu09ig4B8YbrfzMhNWqkw/edit?tab=t.9d0zka46ooa2",
  "entries": [
    {
      "rank": "ADU | Junior Trooper",
      "title": "2011 Bullhorn Prancer Pursuit",
      "body": "",
      "fields": [
        {
          "label": "Livery",
          "status": "required",
          "text": "Florida Highway Patrol Ghosted Livery"
        },
        {
          "label": "Main lighting",
          "status": "choice",
          "text": "Visor Lights | Rear Lightstick"
        },
        {
          "label": "Lighting",
          "status": "required",
          "text": "Fender Lights, Tail light flashers, Fog Lights, Plate Lights"
        },
        {
          "label": "Accessories",
          "status": "choice",
          "text": "Cage"
        },
        {
          "label": "Accessories",
          "status": "required",
          "text": "Small Siderunners, Full Pushbar, LED Spotlight"
        }
      ]
    },
    {
      "rank": "ADU | Junior Trooper",
      "title": "2015 Bullhorn Prancer Pursuit",
      "body": "",
      "fields": [
        {
          "label": "Livery",
          "status": "required",
          "text": "Florida Highway Patrol Ghosted Livery"
        },
        {
          "label": "Main lighting",
          "status": "choice",
          "text": "Visor Lights | Rear Lightstick"
        },
        {
          "label": "Lighting",
          "status": "required",
          "text": "Fender Lights, Tail light flashers, Fog Lights, Plate Lights"
        },
        {
          "label": "Accessories",
          "status": "choice",
          "text": "Cage"
        },
        {
          "label": "Accessories",
          "status": "optional",
          "text": "Small Siderunners"
        },
        {
          "label": "Accessories",
          "status": "required",
          "text": "Full Pushbar, LED Spotlight"
        }
      ]
    },
    {
      "rank": "ADU | Trooper",
      "title": "2015 Falcon Stallion 350",
      "body": "",
      "fields": [
        {
          "label": "Livery",
          "status": "required",
          "text": "Florida Highway Patrol Livery"
        },
        {
          "label": "Main lighting",
          "status": "choice",
          "text": "Visor Lights | Rear Lightstick"
        },
        {
          "label": "Lighting",
          "status": "required",
          "text": "Fender Lights, Tail light flashers, Fog Lights, Plate Lights"
        },
        {
          "label": "Accessories",
          "status": "required",
          "text": "Full Pushbar, Grappler"
        },
        {
          "label": "Accessories",
          "status": "optional",
          "text": "Small Siderunners"
        },
        {
          "label": "Accessories",
          "status": "prohibited",
          "text": "LED Spotlight"
        }
      ]
    },
    {
      "rank": "ADU | Sergeant",
      "title": "2011 Chevlon Amigo LZR",
      "body": "",
      "fields": [
        {
          "label": "Livery",
          "status": "required",
          "text": "Florida Highway Patrol Ghosted Livery"
        },
        {
          "label": "Main lighting",
          "status": "choice",
          "text": "Visor Lights | Rear Lightstick"
        },
        {
          "label": "Lighting",
          "status": "required",
          "text": "Fender Lights, Tail light flashers, Fog Lights, Plate Lights"
        },
        {
          "label": "Accessories",
          "status": "required",
          "text": "Full Pushbar, Grappler"
        },
        {
          "label": "Accessories",
          "status": "optional",
          "text": "Small Siderunners"
        },
        {
          "label": "Accessories",
          "status": "prohibited",
          "text": "LED Spotlight"
        }
      ]
    },
    {
      "rank": "ADU | Sergeant",
      "title": "2020 Bullhorn Prancer Pursuit Widebody",
      "body": "Approval noted in the source: OOTC approval | ADU Directorship approval. Both liveries are marked required in the source; confirm the correct livery with ADU leadership before use.",
      "fields": [
        {
          "label": "Livery",
          "status": "required",
          "text": "Florida Highway Patrol Livery Ghosted, Florida Highway Patrol Livery"
        },
        {
          "label": "Main lighting",
          "status": "choice",
          "text": "Visor Lights | Rear Lightstick"
        },
        {
          "label": "Lighting",
          "status": "required",
          "text": "Fender Lights, Tail light flashers, Fog Lights, Plate Lights"
        },
        {
          "label": "Accessories",
          "status": "required",
          "text": "Full Pushbar, Grappler"
        },
        {
          "label": "Accessories",
          "status": "optional",
          "text": "Small Siderunners"
        },
        {
          "label": "Accessories",
          "status": "prohibited",
          "text": "LED Spotlight"
        }
      ]
    },
    {
      "rank": "ADU | Captain",
      "title": "2022 Bullhorn Determinator SFP Fury",
      "body": "Approval noted in the source: OOTC approval | ADU Directorship approval.",
      "fields": [
        {
          "label": "Livery",
          "status": "required",
          "text": "Florida Highway Patrol"
        },
        {
          "label": "Lightbar",
          "status": "choice",
          "text": "Visor Lights"
        },
        {
          "label": "Rear lights",
          "status": "choice",
          "text": "Rear Light Stick, Small Rear Lightstick, Spoiler Lights"
        },
        {
          "label": "Other lights",
          "status": "optional",
          "text": "Headlight Lights, Fog Lights, Side Window Lights, Tail Light Flashers"
        },
        {
          "label": "Equipment",
          "status": "required",
          "text": "Cage, Full Pushbar, Laptop"
        }
      ]
    }
  ]
};
const branch=E.GITHUB_DATA_BRANCH||'data', repo='/repos/'+E.GITHUB_DATA_REPO;
const headers={'Authorization':'Bearer '+E.GITHUB_TOKEN,'Accept':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'FSRP-FHP-Regulations'};
async function gh(path,{method='GET',body,raw=false,missing=false}={}){
  const response=await fetch('https://api.github.com'+repo+path,{method,headers:{...headers,...(raw?{'Accept':'application/vnd.github.raw+json'}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(25000)});
  if(missing&&response.status===404)return null;
  if(!response.ok){console.error('GitHub',method,path.split('?')[0],response.status);fail(response.status===409||response.status===422?409:502,'GitHub storage request failed. Check the data repository and token, or refresh and retry.');}
  return raw?Buffer.from(await response.arrayBuffer()):response.json();
}
async function head(){return (await gh('/git/ref/heads/'+encodeURIComponent(branch))).object.sha}
async function stateAt(ref){
  const bytes=await gh('/contents/state.json?ref='+encodeURIComponent(ref),{raw:true,missing:true});
  return bytes?JSON.parse(bytes.toString('utf8')):structuredClone(seed);
}
async function current(){const revision=await head();return {revision,state:await stateAt(revision)}}
async function commitState(revision,next,meta,image){
  const parent=await gh('/git/commits/'+revision);
  const blob=await gh('/git/blobs',{method:'POST',body:{content:Buffer.from(JSON.stringify(next,null,2)).toString('base64'),encoding:'base64'}});
  const tree=[{path:'state.json',mode:'100644',type:'blob',sha:blob.sha}];
  if(image){const b=await gh('/git/blobs',{method:'POST',body:{content:image.buffer.toString('base64'),encoding:'base64'}});tree.push({path:image.path,mode:'100644',type:'blob',sha:b.sha})}
  const t=await gh('/git/trees',{method:'POST',body:{base_tree:parent.tree.sha,tree}});
  const c=await gh('/git/commits',{method:'POST',body:{message:'FHP-AUDIT\n'+JSON.stringify(meta),tree:t.sha,parents:[revision]}});
  await gh('/git/refs/heads/'+encodeURIComponent(branch),{method:'PATCH',body:{sha:c.sha,force:false}});
  return c.sha;
}
// One-time, atomic import; subsequent edits and deletions stay exactly as saved.
function planAduImport(state,actor,data){
  if(!actor.ootc||state._migrations?.aduVehiclesV1)return null;
  const existing=state.categories.find(c=>c.id==='adu')?.pages.find(p=>p.id==='adu-vehicle'&&p.type==='vehicle');
  if(!existing)return null;
  let next=state;
  const names=new Set(existing.entries.map(e=>e.title.trim().toLowerCase()));
  for(const entry of data.entries){
    const key=entry.title.trim().toLowerCase();
    if(names.has(key))continue;
    next=apply(next,actor,{action:'entry.add',category:'adu',page:existing.id,...entry}).next;
    names.add(key);
  }
  if(!existing.description?.trim()&&data.description){
    next=apply(next,actor,{action:'page.update',category:'adu',page:existing.id,name:existing.name,description:data.description}).next;
  }
  next=structuredClone(next);
  next._migrations={...next._migrations,aduVehiclesV1:true};
  return next;
}
async function ensureAduImport(snapshot,u){
  const actor=permissions(snapshot.state,u.roles,config);
  const next=planAduImport(snapshot.state,actor,aduSeed);
  if(!next)return snapshot;
  try{
    const revision=await commitState(snapshot.revision,next,metaFor(u,'adu.import','adu/adu-vehicle','Initial ADU vehicle regulations'));
    return {revision,state:next};
  }catch(err){
    // Another concurrent request may have completed the same import. Never overwrite it.
    if(err.status!==409)throw err;
    const latest=await current();
    if(latest.state._migrations?.aduVehiclesV1)return latest;
    throw err;
  }
}
const hmac=s=>createHmac('sha256',E.SESSION_SECRET).update(s).digest('base64url');
const signed=o=>{const s=Buffer.from(JSON.stringify(o)).toString('base64url');return s+'.'+hmac(s)};
function unsign(s){try{const [v,sig]=String(s||'').split('.');if(!v||!sig||sig.length!==hmac(v).length||!timingSafeEqual(Buffer.from(sig),Buffer.from(hmac(v))))return null;const o=JSON.parse(Buffer.from(v,'base64url'));return o.exp>Date.now()?o:null}catch{return null}}
// Encrypt the user's Discord access token in an authenticated, HttpOnly session cookie.
const sessionKey=createHash('sha256').update('fhp-oauth-session-v1\0'+E.SESSION_SECRET).digest();
function sealSession(o){
  const iv=randomBytes(12), cipher=createCipheriv('aes-256-gcm',sessionKey,iv);
  cipher.setAAD(Buffer.from('fhp-session-v1'));
  const encrypted=Buffer.concat([cipher.update(JSON.stringify(o),'utf8'),cipher.final()]);
  return [iv,cipher.getAuthTag(),encrypted].map(v=>v.toString('base64url')).join('.');
}
function openSession(value){
  try{
    const parts=String(value||'').split('.');
    if(parts.length!==3)return null;
    const [iv,tag,encrypted]=parts.map(v=>Buffer.from(v,'base64url'));
    if(iv.length!==12||tag.length!==16)return null;
    const decipher=createDecipheriv('aes-256-gcm',sessionKey,iv);
    decipher.setAAD(Buffer.from('fhp-session-v1'));decipher.setAuthTag(tag);
    const o=JSON.parse(Buffer.concat([decipher.update(encrypted),decipher.final()]).toString('utf8'));
    return o.exp>Date.now()&&typeof o.token==='string'&&o.token?o:null;
  }catch{return null}
}
const cookies=r=>Object.fromEntries((r.headers.cookie||'').split(';').map(v=>v.trim().split(/=(.*)/s)).filter(a=>a.length>1).map(a=>[a[0],a[1]]));
const cookie=(name,value,maxAge)=>name+'='+value+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+maxAge+(base.startsWith('https:')?'; Secure':'');
function json(res,code,data){res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data))}
function redirect(res,to,cs=[]){res.writeHead(302,{'Location':to,'Set-Cookie':cs,'Cache-Control':'no-store'});res.end()}
const memberCache=new Map();
async function member(uid,token,fresh=false){
  const key=uid+':'+createHash('sha256').update(token).digest('hex');
  const cached=memberCache.get(key);if(!fresh&&cached?.until>Date.now())return cached.member;
  const r=await fetch('https://discord.com/api/v10/users/@me/guilds/'+encodeURIComponent(E.DISCORD_GUILD_ID)+'/member',{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(12000)});
  if(r.status===404||r.status===403){memberCache.delete(key);fail(403,'FSRP Discord server membership and authorization are required.')}
  if(r.status===401){memberCache.delete(key);fail(401,'Discord authorization expired. Sign in again.')}
  if(!r.ok)fail(503,'Discord verification is temporarily unavailable.');
  const m=await r.json();if(!Array.isArray(m.roles)||(m.user?.id&&m.user.id!==uid))fail(503,'Discord verification failed.');
  if(memberCache.size>2000)memberCache.clear();memberCache.set(key,{member:m,until:Date.now()+15000});return m;
}
function discordAvatar(uid,member,user){
  const valid=v=>typeof v==='string'&&/^(?:a_)?[a-f0-9]{32}$/i.test(v);
  if(valid(member.avatar)&&/^\d{15,22}$/.test(E.DISCORD_GUILD_ID))return 'https://cdn.discordapp.com/guilds/'+E.DISCORD_GUILD_ID+'/users/'+uid+'/avatars/'+member.avatar+'.png?size=128';
  const a=member.user?.avatar||user.avatar;
  if(valid(a))return 'https://cdn.discordapp.com/avatars/'+uid+'/'+a+'.png?size=128';
  const d=member.user?.discriminator||user.discriminator;
  const index=d&&/^\d{4}$/.test(d)&&d!=='0000'?Number(d)%5:Number((BigInt(uid)>>22n)%6n);
  return 'https://cdn.discordapp.com/embed/avatars/'+index+'.png';
}
async function auth(req,fresh=false){const u=openSession(cookies(req).fhp_session);if(!u||!/^\d{15,22}$/.test(u.id))fail(401,'Sign in with Discord first.');const m=await member(u.id,u.token,fresh);return {id:u.id,name:m.nick||m.user?.global_name||m.user?.username||u.name,username:m.user?.username||u.name,nickname:m.nick||null,avatar:discordAvatar(u.id,m,u),roles:m.roles}}
async function body(req){let n=0;const parts=[];for await(const chunk of req){n+=chunk.length;if(n>3500000)fail(413,'Upload is too large.');parts.push(chunk)}try{return JSON.parse(Buffer.concat(parts).toString('utf8'))}catch{fail(400,'Invalid JSON.')}}
function imageData(op){if(!op.image)return null;const m=/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(op.image);if(!m)fail(400,'Select a JPEG, PNG or WebP image.');const b=Buffer.from(m[2],'base64');if(b.length>2000000||b.length<16)fail(400,'Image must be under 2 MB.');const ok=m[1]==='jpeg'?b[0]===255&&b[1]===216:m[1]==='png'?b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP';if(!ok)fail(400,'Invalid image data.');return {buffer:b,path:'images/'+randomUUID()+'.'+(m[1]==='jpeg'?'jpg':m[1])}}
function metaFor(u,action,target,label){return {actor:u.id,username:u.username,display:u.name,action,target,label,at:new Date().toISOString()}}
function parseMeta(c){try{return c.commit.message.startsWith('FHP-AUDIT\n')?JSON.parse(c.commit.message.slice(10)):null}catch{return null}}
function ancestorCommitSha(s){if(!/^[a-f0-9]{40}$/.test(s))fail(400,'Invalid revision.');return s}
async function auditedCommit(sha){const c=await gh('/commits/'+ancestorCommitSha(sha));const meta=parseMeta(c);if(!meta)fail(404,'Audit entry not found.');return {c,meta}}
const assets={'/':['index.html','text/html; charset=utf-8'],'/app.js':['app.js','text/javascript; charset=utf-8'],'/style.css':['style.css','text/css; charset=utf-8'],'/fhp.png':['fhp.png','image/png'],'/background.png':['background.png','image/png'],'/background-2.png':['background-2.png','image/png'],'/background-3.png':['background-3.png','image/png'],'/background-4.png':['background-4.png','image/png'],'/background-5.png':['background-5.png','image/png']};
const app=http.createServer(async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','same-origin');res.setHeader('X-Frame-Options','DENY');res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data: blob: https://cdn.discordapp.com; script-src 'self'; style-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self' https://discord.com");
  const url=new URL(req.url,base), path=url.pathname;
  try{
    if(req.method==='GET'&&Object.hasOwn(assets,path)){const [name,type]=assets[path];let contents;try{contents=await readFile(new URL('./public/'+name,import.meta.url))}catch(err){if(err.code==='ENOENT')fail(404,'Not found.');throw err}res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-cache'});return res.end(contents)}
    if(path==='/health')return json(res,200,{ok:true});
    if(path==='/login'&&req.method==='GET'){
      const state=randomBytes(32).toString('hex'),v=signed({state,exp:Date.now()+600000});
      return redirect(res,'https://discord.com/oauth2/authorize?'+new URLSearchParams({client_id:E.DISCORD_CLIENT_ID,redirect_uri:base+'/callback',response_type:'code',scope:'identify guilds.members.read',state}),[cookie('fhp_oauth',v,600)]);
    }
    if(path==='/callback'&&req.method==='GET'){
      const s=unsign(cookies(req).fhp_oauth);
      if(!s||s.state!==url.searchParams.get('state')||!url.searchParams.get('code'))return redirect(res,'/?error=verification',[cookie('fhp_oauth','',0)]);
      const tok=await fetch('https://discord.com/api/v10/oauth2/token',{method:'POST',body:new URLSearchParams({client_id:E.DISCORD_CLIENT_ID,client_secret:E.DISCORD_CLIENT_SECRET,grant_type:'authorization_code',code:url.searchParams.get('code'),redirect_uri:base+'/callback'}),signal:AbortSignal.timeout(12000)});
      if(!tok.ok)return redirect(res,'/?error=verification',[cookie('fhp_oauth','',0)]);
      const t=await tok.json();if(typeof t.access_token!=='string'||!t.access_token)fail(401,'Discord authorization failed.');const ur=await fetch('https://discord.com/api/v10/users/@me',{headers:{Authorization:'Bearer '+t.access_token},signal:AbortSignal.timeout(12000)});
      if(!ur.ok)fail(401,'Discord verification failed.');const u=await ur.json();if(!/^\d{15,22}$/.test(u.id))fail(401,'Discord verification failed.');
      await member(u.id,t.access_token,true);
      const age=Math.min(43200,Math.floor(Number(t.expires_in))-30);
      if(!Number.isFinite(age)||age<=0)fail(401,'Discord authorization expired.');
      return redirect(res,'/',[cookie('fhp_oauth','',0),cookie('fhp_session',sealSession({id:u.id,name:u.username,avatar:u.avatar||null,discriminator:u.discriminator||null,token:t.access_token,exp:Date.now()+age*1000}),age)]);
    }
    if(!path.startsWith('/api/'))fail(404,'Not found.');
    if(req.method!=='GET'&&req.headers.origin!==base)fail(403,'Invalid origin.');
    if(path==='/api/logout'&&req.method==='POST'){res.setHeader('Set-Cookie',cookie('fhp_session','',0));return json(res,200,{ok:true})}
    const u=await auth(req,req.method!=='GET');
    if(path==='/api/me'&&req.method==='GET')return json(res,200,{id:u.id,name:u.name,username:u.username,nickname:u.nickname,avatar:u.avatar});
    if(path==='/api/state'&&req.method==='GET'){
      const {revision,state}=await ensureAduImport(await current(),u),perm=permissions(state,u.roles,config);
      return json(res,200,{revision,state:visibleState(state,perm),perm});
    }
    if(path==='/api/image'&&req.method==='GET'){
      const file=url.searchParams.get('path')||'';if(!/^images\/[a-f0-9-]{36}\.(jpg|png|webp)$/.test(file))fail(404,'Image not found.');
      const {state,revision}=await current(),perm=permissions(state,u.roles,config);
      if(!perm.ootc&&!state.categories.some(c=>perm.visible.includes(c.id)&&c.pages.some(p=>p.entries.some(e=>e.image===file))))fail(404,'Image not found.');
      const b=await gh('/contents/'+file+'?ref='+encodeURIComponent(revision),{raw:true,missing:true});if(!b)fail(404,'Image not found.');
      res.writeHead(200,{'Content-Type':file.endsWith('.jpg')?'image/jpeg':file.endsWith('.png')?'image/png':'image/webp','Cache-Control':'private, max-age=120'});return res.end(b);
    }
    if(req.method==='POST'&&path==='/api/edit'){
      const op=await body(req),{revision,state}=await current();
      if(op.revision!==revision)fail(409,'Another user changed the regulations. Refresh before editing.');
      const perm=permissions(state,u.roles,config);let image=null;
      if(op.image){if(!['entry.add','entry.update'].includes(op.action))fail(400,'Invalid image operation.');image=imageData(op)}
      const {next,target,label}=apply(state,perm,op,image?.path);
      const newRevision=await commitState(revision,next,metaFor(u,op.action,target,label),image);
      const updatedPerm=permissions(next,u.roles,config);
      return json(res,200,{revision:newRevision,state:visibleState(next,updatedPerm),perm:updatedPerm});
    }
    if(path.startsWith('/api/audit')){
      const {state,revision}=await current();if(!permissions(state,u.roles,config).ootc)fail(403,'OOTC access required.');
      if(path==='/api/audit'&&req.method==='GET'){
        const page=Math.max(1,Math.min(10000,Number(url.searchParams.get('page'))||1));
        const commits=await gh('/commits?path=state.json&sha='+encodeURIComponent(branch)+'&per_page=50&page='+page);
        return json(res,200,{entries:commits.map(c=>({sha:c.sha,meta:parseMeta(c)})).filter(x=>x.meta),more:commits.length===50});
      }
      if(path==='/api/audit/detail'&&req.method==='GET'){
        const {c,meta}=await auditedCommit(url.searchParams.get('sha')||'');
        const before=c.parents[0]?await stateAt(c.parents[0].sha):seed,after=await stateAt(c.sha);
        return json(res,200,{meta,before:targetAt(before,meta.target),after:targetAt(after,meta.target)});
      }
      if(path==='/api/audit/restore'&&req.method==='POST'){
        const op=await body(req);if(op.revision!==revision)fail(409,'Regulations changed. Refresh and try again.');
        const {c,meta}=await auditedCommit(op.sha),previous=c.parents[0]?await stateAt(c.parents[0].sha):seed;
        // Keep migration flags even when restoring older content, so deleted regulations stay deleted.
        previous._migrations={...previous._migrations,...state._migrations};
        const newRevision=await commitState(revision,previous,metaFor(u,'restore','all','Restore snapshot before '+meta.label));
        const restoredPerm=permissions(previous,u.roles,config);
        return json(res,200,{revision:newRevision,state:visibleState(previous,restoredPerm),perm:restoredPerm});
      }
    }
    fail(404,'Not found.');
  }catch(err){if(path==='/callback'){console.error('OAuth callback:',err.status||500);return redirect(res,'/?error='+(err.status===403?'membership':'verification'),[cookie('fhp_oauth','',0)])}if(!(err instanceof HttpError))console.error(err.message);if(!res.headersSent)json(res,err.status||500,{error:err.status?err.message:'Unexpected server error. Try again.'});else res.end()}
});
app.listen(Number(E.PORT)||3000,'0.0.0.0',()=>console.log('FHP Regulations listening'));




