import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const storage = new Map(), events = [];
const window = {
  localStorage: {
    getItem: key => storage.has(key) ? storage.get(key) : null,
    setItem: (key, value) => storage.set(key, String(value)),
    removeItem: key => storage.delete(key)
  },
  addEventListener() {}, removeEventListener() {},
  dispatchEvent(event) { events.push(event); return true; }
};
class CustomEvent { constructor(type, options={}) { this.type=type; this.detail=options.detail; } }
vm.runInNewContext(fs.readFileSync(new URL('../site/js/plant-project-store.js', import.meta.url), 'utf8'), {
  window, CustomEvent, Date, JSON, Set, Map, Object, Array, String, Number, Math, console
});
const store=window.SargazProjectStore;
const initial=store.load(),initialRevision=initial.model.revision;
assert.ok(initial.links.every(x=>typeof x.id==='string'&&x.id.startsWith('LINK-')),'every process connection must have a stable ID');
assert.equal(new Set(initial.links.map(x=>x.id)).size,initial.links.length,'connection IDs must be unique');

assert.deepEqual(Object.keys(initial.model.layerVisibility).sort(),[
  'geometryDocuments','mineTerrain','operationalState','plantEquipment','processConnections','simulationResults'
].sort());

const link=store.addProcessLink({from:'CR-01',to:'ML-01',kind:'test stream',rate:25});
assert.ok(link.id.startsWith('LINK-'));
const linkId=link.id;
store.updateProcessLink(linkId,{rate:35});
assert.equal(store.load().links.find(x=>x.id===linkId).rate,35);
assert.ok(store.compareBaseline().links.some(x=>x.id===linkId&&x.status==='ADDED'),'baseline diff must track connections by stable ID');
const parallel=store.duplicateProcessLink(linkId);
assert.notEqual(parallel.id,linkId);
store.setProcessLinkVisibility(linkId,false);
assert.equal(store.load().links.find(x=>x.id===linkId).visible,false);
assert.equal(store.load().domains.process.edges.find(x=>x.id===linkId).visible,false);
store.removeProcessLink(parallel.id);
store.undo();
assert.ok(store.load().links.some(x=>x.id===parallel.id),'undo must restore a deleted process connection');
const clearedLinks=store.clearProcessLinks({kind:'test stream'});
assert.equal(clearedLinks,2);
store.undo();
assert.equal(store.load().links.filter(x=>x.kind==='test stream').length,2,'undo must restore cleared process connection groups');

assert.throws(()=>store.registerDataRecord({domain:'general',key:'feed_tph',value:100,unit:'t/h',dataStatus:'MEASURED'}),/منبع و زمان اندازه‌گیری/);
assert.throws(()=>store.registerDataRecord({domain:'general',key:'recovery',value:85,unit:'%',dataStatus:'APPROVED'}),/مرجع و تأییدکننده/);
const approvedRecord=store.registerDataRecord({id:'DATA-APPROVED-01',domain:'general',key:'recovery',value:85,unit:'%',dataStatus:'APPROVED',sourceRef:'LAB-REPORT-01',approvedBy:'Process Lead',uncertainty:1.5,uncertaintyUnit:'percentage points'});
assert.equal(approvedRecord.dataStatus,'APPROVED');
const invalidImport=store.load();invalidImport.dataCatalog.push({id:'DATA-INVALID-IMPORT',domain:'general',key:'invalid_measured',value:5,unit:'t/h',dataStatus:'MEASURED'});
assert.throws(()=>store.save(invalidImport),/منبع و زمان اندازه‌گیری/,'imports must not bypass data provenance validation');

const objectRevisionBefore=store.load().model.revision;
const object=store.addSceneObject({
  id:'BENCH-TEST-01',name:'Test bench',kind:'bench',layer:'mineTerrain',
  position:{x:12,y:-4,z:18},dims:[30,12,4],geometryStatus:'CONCEPTUAL',geometryRef:'assets/bench.glb',lod:2
});
assert.equal(object.id,'BENCH-TEST-01');
assert.equal(object.geometryRef,'assets/bench.glb');
assert.equal(object.lod,2);
assert.equal(store.load().sceneObjects.length,1);
assert.equal(store.load().model.revision,objectRevisionBefore+1);
assert.throws(()=>store.addSceneObject({
  id:'UNVERIFIED-SURVEY',name:'Invalid survey',kind:'road',layer:'mineTerrain',
  position:{x:0,y:0,z:0},dims:[10,4,1],geometryStatus:'SURVEYED'
}),/مرجع مدرک و تأییدکننده/);

const duplicate=store.duplicateSceneObject(object.id,{offset:5});
assert.notEqual(duplicate.id,object.id);
assert.equal(duplicate.position.x,17);
assert.equal(duplicate.position.z,23);
store.updateSceneObject(object.id,{position:{x:42,y:-4,z:18},visible:false});
assert.equal(store.getSceneObjects().find(x=>x.id===object.id).position.x,42);
assert.equal(store.getSceneObjects().find(x=>x.id===object.id).visible,false);
assert.equal(store.compareBaseline().sceneObjects.filter(x=>x.status==='ADDED').length,2);

store.setTwinLayerVisibility('mineTerrain',false);
assert.equal(store.load().model.layerVisibility.mineTerrain,false);
store.setTwinLayerVisibility('mineTerrain',true);
assert.equal(store.load().model.layerVisibility.mineTerrain,true);

const promoted=store.load();
promoted.sceneObjects[0].geometryStatus='SURVEYED';
promoted.sceneObjects[0].sourceRef='SURVEY-REPORT-001';
promoted.sceneObjects[0].approvedBy='Owner surveyor';
store.save(promoted);
assert.equal(store.load().sceneObjects[0].geometryStatus,'SURVEYED');
store.setBaselineFromCurrent();
assert.equal(store.getBaseline().sceneObjects.length,2);
assert.equal(store.getBaseline().sceneOverrides.length,0,'baseline must capture an empty master geometry override set');
const revisionBeforeOverride=store.load().model.revision;
const override=store.updateSceneOverride('PIPE-TEST-01',{
  position:{x:12,y:3,z:-8},rotation:{x:0,y:Math.PI/2,z:0},scale:{x:1.2,y:1,z:.8}
});
assert.equal(override.id,'PIPE-TEST-01');
assert.equal(store.load().sceneOverrides.length,1);
assert.equal(store.load().model.revision,revisionBeforeOverride+1,'master geometry edits must create a new Working revision');
assert.equal(store.compareBaseline().sceneOverrides[0].status,'ADDED','master geometry overrides must be revision-diffed');
assert.throws(()=>store.updateSceneOverride('BAD-SCALE',{scale:{x:0,y:1,z:1}}),/مقیاس/,'zero scale must be rejected');
const overrideRunRevision=store.load().model.revision;
const overrideRun=store.recordSimulationRun({run_id:'RUN-SCENE-OVERRIDE-01',type:'geometry',solver:'test-solver',solver_version:'1.0.0',model_revision:overrideRunRevision,inputs:{},result:{status:'ok'},data_status:'SYNTHETIC'});
assert.equal(overrideRun.model_snapshot.sceneOverrides.length,1,'immutable simulation snapshots must include scene overrides');
store.removeSceneOverride('PIPE-TEST-01');
assert.equal(store.load().sceneOverrides.length,0);
store.undo();
assert.equal(store.load().sceneOverrides.length,1,'undo must restore master geometry overrides');
store.removeSceneOverride('PIPE-TEST-01');


store.removeSceneObject(duplicate.id);
assert.equal(store.getSceneObjects().length,1);
store.undo();
assert.equal(store.getSceneObjects().length,2,'undo must restore deleted scene objects');
const removed=store.clearSceneObjects({layer:'mineTerrain'});
assert.equal(removed,2);
assert.equal(store.getSceneObjects().length,0);
store.undo();
assert.equal(store.getSceneObjects().length,2,'undo must restore a cleared layer');
assert.equal(store.clearSceneObjects({}),0,'an empty filter must never clear the scene');

const equipmentCopy=store.duplicateEquipment('CR-01',{offset:7});
assert.notEqual(equipmentCopy.id,'CR-01');
const originalEquipmentPosition=store.load().equipment.find(x=>x.id==='CR-01').position;
assert.equal(equipmentCopy.position.x,(originalEquipmentPosition?.x??320)+7);
const dependentLink=store.addProcessLink({from:equipmentCopy.id,to:'ML-01',kind:'copy-test',rate:5});
const clearResult=store.clearEquipment({ids:[equipmentCopy.id]});
assert.equal(clearResult.removedEquipment,1);
assert.equal(clearResult.removedLinks,1,'deleting equipment must also remove dependent process connections');
assert.equal(store.load().links.some(x=>x.id===dependentLink.id),false);
store.undo();
assert.ok(store.load().equipment.some(x=>x.id===equipmentCopy.id),'undo must restore duplicated equipment');
assert.ok(store.load().links.some(x=>x.id===dependentLink.id),'undo must restore dependent connections');
store.clearEquipment({ids:[equipmentCopy.id]});
store.undo();

const revisionBeforeRun=store.load().model.revision;
const run=store.recordSimulationRun({
  run_id:'RUN-IMMUTABLE-01',type:'acceptance',solver:'test-solver',solver_version:'1.2.3',
  model_revision:revisionBeforeRun,inputs:{feedTph:100},result:{status:'ok'},data_status:'SYNTHETIC'
});
assert.equal(store.load().model.revision,revisionBeforeRun,'recording a run must not mutate the Working model revision');
assert.equal(run.model_snapshot.sceneObjects.length,2);
assert.match(run.model_fingerprint,/^FNV1A32-/);
assert.equal(run.run_validity.status,'SYNTHETIC_SCREENING');
assert.equal(store.isSimulationRunStale(run.run_id),false);
const snapshotCopy=JSON.stringify(run.model_snapshot);
const tamperedProject=store.load();
tamperedProject.runs.find(x=>x.run_id===run.run_id).result.status='tampered';
tamperedProject.runs=[];
store.save(tamperedProject);
assert.equal(store.getSimulationRun(run.run_id).result.status,'ok','normal project writes must not mutate or delete a recorded run');

const edit=store.load();edit.sceneObjects[0].position.x+=1;store.save(edit);
assert.equal(store.isSimulationRunStale(run.run_id),true);
assert.equal(JSON.stringify(store.getSimulationRun(run.run_id).model_snapshot),snapshotCopy,
  'a later Working edit must not mutate a previous simulation snapshot');
assert.ok(events.some(e=>e.detail?.runCreated===run.run_id));
console.log('PASS scene object registry and simulation ledger: CRUD, data provenance gates, six-layer state, process-link and equipment CRUD, immutable snapshots and stale-run tracking');
