import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const storage=new Map(),events=[],storageWrites=[];
const window={
 localStorage:{getItem:key=>storage.has(key)?storage.get(key):null,setItem:(key,value)=>{storageWrites.push(key);storage.set(key,String(value));},removeItem:key=>storage.delete(key)},
 addEventListener(){},removeEventListener(){},dispatchEvent(event){events.push(event);return true;}
};
class CustomEvent{constructor(type,options={}){this.type=type;this.detail=options.detail;}}
vm.runInNewContext(fs.readFileSync(new URL('../site/js/plant-project-store.js',import.meta.url),'utf8'),{
 window,CustomEvent,Date,JSON,Set,Map,Object,Array,String,Number,Math,console
});
const store=window.SargazProjectStore;
const initial=store.load(),initialRevision=initial.model.revision;
const assemblyId='SCENE-GROUP:TEST-MILL';
const partId='SCENE-PART:TEST-MILL:Shell:001';
const transform={position:{x:0,y:2,z:0},rotation:{x:0,y:0,z:0},scale:{x:1,y:1,z:1}};
const manifest=[
 {id:assemblyId,name:'آسیاب آزمایشی',kind:'ASSEMBLY',geometryType:'THREE_GROUP',layer:'plantEquipment',bounds:{x:14,y:8,z:6},transform,baseTransform:transform,editable:true,status:'SYNTHETIC'},
 {id:partId,ownerId:assemblyId,name:'پوسته آسیاب',kind:'MESH',geometryType:'CylinderGeometry',layer:'plantEquipment',bounds:{x:14,y:8,z:6},transform,baseTransform:transform,editable:true,status:'SYNTHETIC'}
];
const seeded=store.ensureSceneComponentManifest(manifest);
assert.equal(seeded.active,2);
assert.equal(seeded.added,2);
assert.equal(store.getSceneComponents().length,2);
assert.equal(store.getSceneComponents().find(x=>x.id===partId).ownerId,assemblyId);
assert.equal('transform' in store.getSceneComponents().find(x=>x.id===partId),false,'code-defined base transforms must not be duplicated in persistent project storage');
assert.equal('baseBounds' in store.getSceneComponents().find(x=>x.id===partId),false,'runtime geometry bounds must be hydrated from the canonical scene');
const revisionAfterManifest=store.load().model.revision;
const fullHistoryWritesBefore=storageWrites.filter(key=>key==='sargaz.digitalTwin.project.v1.undo').length;
assert.equal(store.ensureSceneComponentManifest(manifest).added,0,'manifest sync must be idempotent');
assert.equal(store.load().model.revision,revisionAfterManifest,'idempotent manifest sync must not create revisions');
assert.equal(store.compareBaseline().sceneComponentComparisonAvailable,false,'legacy baseline without component manifest must not claim all parts are new');

const updated=store.updateSceneComponent(partId,{transform:{position:{x:3,y:2,z:0},rotation:{x:0,y:0,z:0},scale:{x:1.25,y:1,z:1}}});
assert.equal(storageWrites.filter(key=>key==='sargaz.digitalTwin.project.v1.undo').length,fullHistoryWritesBefore,'component edits must use compact component history, not duplicate the full project snapshot');
assert.equal(updated.transform.position.x,3);
assert.equal(updated.transform.scale.x,1.25);
assert.equal(store.load().model.revision,revisionAfterManifest+1);
assert.throws(()=>store.updateSceneComponent(partId,{transform:{scale:{x:-1,y:1,z:1}}}),/بزرگ‌تر از صفر/);
store.setSceneComponentVisibility(partId,false);
assert.equal(store.getSceneComponents().find(x=>x.id===partId).visible,false);
store.setSceneComponentVisibility(partId,true);

store.setBaselineFromCurrent();
assert.equal(store.getBaseline().sceneComponentManifest,'UWS-03');
assert.equal(store.compareBaseline().sceneComponentComparisonAvailable,true);
store.updateSceneComponent(partId,{transform:{position:{x:9,y:2,z:0},rotation:{x:0,y:0,z:0},scale:{x:1.25,y:1,z:1}}});
assert.ok(store.compareBaseline().sceneComponents.some(x=>x.id===partId&&x.status==='MODIFIED'));

const revisionBeforeRun=store.load().model.revision;
const run=store.recordSimulationRun({run_id:'RUN-SCENE-COMPONENT-01',solver:'component-contract-test',solver_version:'1.0.0',model_revision:revisionBeforeRun,result:{status:'ok'},data_status:'SYNTHETIC'});
assert.equal(run.model_snapshot.sceneComponents.length,2,'immutable simulation snapshot must include scene component records');
store.updateSceneComponent(partId,{transform:{position:{x:10,y:2,z:0},rotation:{x:0,y:0,z:0},scale:{x:1.25,y:1,z:1}}});
assert.equal(store.isSimulationRunStale(run.run_id),true,'component edits must invalidate runs tied to an earlier revision');
assert.equal(store.getSimulationRun(run.run_id).model_snapshot.sceneComponents.find(x=>x.id===partId).transform.position.x,9,'later edits must not mutate old run snapshots');
assert.equal(store.canUndo(),true,'component edits must enable the Undo control');
store.undo();
assert.equal(store.getSceneComponents().find(x=>x.id===partId).transform.position.x,9,'undo must restore component transforms');
assert.equal(store.canRedo(),true,'component undo must enable the Redo control');
store.redo();
assert.equal(store.getSceneComponents().find(x=>x.id===partId).transform.position.x,10,'redo must reapply component transforms');
store.undo();
assert.equal(store.getSceneComponents().find(x=>x.id===partId).transform.position.x,9,'a second undo must restore the prior transform');
assert.ok(events.some(e=>e.detail?.runCreated===run.run_id));
assert.throws(()=>store.ensureSceneComponentManifest([{id:'ORPHAN-PART',ownerId:'MISSING-PARENT',name:'Orphan',kind:'MESH',transform,bounds:{x:1,y:1,z:1}}]),/والد جزء سه‌بعدی پیدا نشد/);
console.log('PASS scene component registry: stable IDs, parent ownership, idempotent manifest, editable transforms, visibility, baseline delta and immutable simulation snapshots');
