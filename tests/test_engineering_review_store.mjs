import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

function createStore(){
 const values=new Map(),listeners=new Map();
 const root={
  localStorage:{getItem:key=>values.has(key)?values.get(key):null,setItem:(key,value)=>values.set(key,String(value)),removeItem:key=>values.delete(key)},
  dispatchEvent:event=>{for(const fn of listeners.get(event.type)||[])fn(event);return true;},
  addEventListener:(type,fn)=>{const set=listeners.get(type)||new Set();set.add(fn);listeners.set(type,set);},
  removeEventListener:(type,fn)=>listeners.get(type)?.delete(fn)
 };
 class FakeCustomEvent{constructor(type,init={}){this.type=type;this.detail=init.detail;}}
 const source=readFileSync(new URL('../site/js/plant-project-store.js',import.meta.url),'utf8');
 vm.runInNewContext(source,{window:root,CustomEvent:FakeCustomEvent});
 return root.SargazProjectStore;
}
const record=(overrides={})=>({
 id:'PKG-REC-1',domain:'assets',entityRef:'CR-01',field:'capacity',applyToModel:true,
 key:'assets.CR-01.capacity',value:180,unit:'t/h',dataStatus:'APPROVED',
 sourceType:'OEM_EQUIPMENT',sourceRef:'oem.pdf:page=2',approvedBy:'Process Engineer',
 quality:'SPECIALIST_REVIEWED',notes:'Reviewed against OEM datasheet',...overrides
});
test('approved engineering import creates one working revision and preserves reference model',()=>{
 const store=createStore(),before=store.load(),baseline=store.getBaseline();
 const result=store.commitEngineeringImport([record()],[{id:'CR-01',patch:{capacity:180},dataRecordId:'PKG-REC-1',dataRecordIds:['PKG-REC-1'],dataStatus:'APPROVED'}],before.model.revision,{packageId:'PKG-1',sourceRevision:'R02',sourceFile:'oem.pdf'});
 const after=store.load();
 assert.equal(result.previousRevision,before.model.revision);
 assert.equal(result.revision,before.model.revision+1);
 assert.equal(after.model.revision,result.revision);
 assert.equal(after.equipment.find(x=>x.id==='CR-01').capacity,180);
 assert.equal(after.dataCatalog.some(x=>x.id==='PKG-REC-1'),true);
 assert.equal(store.getBaseline().sourceRevision,baseline.sourceRevision);
});
test('stale working revision blocks import without partial mutation',()=>{
 const store=createStore(),before=store.load();const project=store.load();project.equipment[0].capacity=151;store.save(project);
 const current=store.load(),revision=current.model.revision;
 assert.throws(()=>store.commitEngineeringImport([record({id:'PKG-REC-2',key:'assets.CR-01.capacity.2'})],[],before.model.revision,{packageId:'PKG-1'}),/STALE_WORKING_REVISION/);
 assert.equal(store.load().model.revision,revision);
 assert.equal(store.load().dataCatalog.length,0);
});
test('invalid equipment patch aborts the whole batch',()=>{
 const store=createStore(),before=store.load();
 assert.throws(()=>store.commitEngineeringImport([record()], [{id:'CR-01',patch:{capacity:-1},dataRecordId:'PKG-REC-1',dataRecordIds:['PKG-REC-1']}],before.model.revision,{packageId:'PKG-1'}),/مقدار نامعتبر/);
 const after=store.load();assert.equal(after.model.revision,before.model.revision);assert.equal(after.dataCatalog.length,0);
});
test('all approved records mapped to one equipment update are committed together',()=>{
 const store=createStore(),before=store.load();
 const records=[
  record({id:'PKG-L',key:'assets.CR-01.length',field:'dims.length',value:5,unit:'m'}),
  record({id:'PKG-W',key:'assets.CR-01.width',field:'dims.width',value:4,unit:'m'})
 ];
 const result=store.commitEngineeringImport(records,[{id:'CR-01',patch:{dims:[5,4,3]},dataRecordIds:['PKG-L','PKG-W'],dataStatus:'APPROVED'}],before.model.revision,{packageId:'PKG-1'});
 assert.equal(result.importedRecords,2);assert.deepEqual(Array.from(store.load().equipment.find(x=>x.id==='CR-01').dims),[5,4,3]);
});
