import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {apply,permissions,targetAt} from './model.mjs';
const seed=JSON.parse(readFileSync(new URL('./seed.json',import.meta.url)));
const conf={ootc:['100000000000000001'],adu:['100000000000000002'],ciu:['100000000000000003']};
const adu=permissions(seed,[conf.adu[0]],conf),ootc=permissions(seed,conf.ootc,conf);
test('all handbook entries, ranks and source color statuses retained',()=>{
  const arr=seed.categories[0].pages.flatMap(p=>p.entries);assert.equal(arr.length,37);assert.ok(arr.every(e=>e.title&&e.rank&&e.fields.length));assert.equal(arr.filter(e=>e.fields.some(f=>f.text.includes('ALPRs'))).length,34);
  assert.ok(arr.some(e=>e.fields.some(f=>f.status==='prohibited')));
});
test('mandatory role scope is exact; ordinary users cannot edit',()=>{
  assert.deepEqual(permissions(seed,[],conf).editable,[]);
  assert.deepEqual(adu.editable,['adu']);
  assert.deepEqual(permissions(seed,conf.ciu,conf).editable,['ciu']);
  assert.deepEqual(ootc.editable,['main','adu','ciu']);
  assert.throws(()=>apply(seed,adu,{action:'page.add',category:'main',name:'No'}),{status:403});
  assert.throws(()=>apply(seed,adu,{action:'category.add',name:'New'}),{status:403});
});
test('authorized director can add section, regulation and edit it; cannot assign roles',()=>{
  const a=apply(seed,adu,{action:'page.add',category:'adu',name:'Extra',type:'vehicle'});
  const p=a.next.categories[1].pages.at(-1),b=apply(a.next,adu,{action:'entry.add',category:'adu',page:p.id,title:'Test',rank:'Trooper',fields:[{label:'Lights',status:'required',text:'Visor'}]});
  assert.equal(targetAt(b.next,b.target).title,'Test');
  const changed=apply(b.next,adu,{action:'category.update',category:'adu',name:'ADU',roles:conf.ootc[0]});
  assert.deepEqual(changed.next.categories[1].roles,[]);
  assert.throws(()=>apply(seed,adu,{action:'category.delete',category:'adu'}),{status:403});
});
test('OOTC can assign a new category role, including subsequent edit permission',()=>{
  const r=apply(seed,ootc,{action:'category.add',name:'TIB',roles:'100000000000000004'});
  assert.ok(permissions(r.next,['100000000000000004'],conf).editable.includes(r.target));
});
