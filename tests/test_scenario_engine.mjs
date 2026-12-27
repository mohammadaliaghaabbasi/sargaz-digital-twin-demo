import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
globalThis.window = globalThis;
const storage = new Map();
globalThis.localStorage = {
  getItem(key) { return storage.has(key) ? storage.get(key) : null; },
  setItem(key, value) { storage.set(key, String(value)); },
  removeItem(key) { storage.delete(key); }
};
globalThis.CustomEvent = class CustomEvent {
  constructor(type, options = {}) { this.type = type; this.detail = options.detail; }
};
globalThis.dispatchEvent = () => true;
await import('../site/js/plant-project-store.js');
await import('../site/js/plant-scenario-engine.js');
await import('../site/js/mass-balance-engine.js');
await import('../site/js/mine-haulage-engine.js');
const mineEngine=globalThis.SargazMineHaulageEngine;
const mineBase=mineEngine.simulate();
assert.equal(mineBase.success,true);
assert.ok(mineBase.cycles>0);
assert.ok(mineBase.oreToRomT<=mineBase.crusherLimitT+1e-9);
assert.ok(Math.abs(mineBase.oreMinedT+mineBase.wasteT-mineBase.totalMovedT)<1e-8);
const mineLowFleet=mineEngine.simulate({truckCount:1});
assert.ok(mineLowFleet.totalMovedT<mineBase.totalMovedT);
assert.equal(mineEngine.simulate({oreFraction:.8,wasteFraction:.3}).success,false);
const massBalance = globalThis.SargazMassBalanceEngine;
const assay = {feedCu:0.85,feedZn:1.3,cuConcentrateCu:22,cuConcentrateZn:1,znConcentrateCu:0.5,znConcentrateZn:48,tailingsCu:0.18947,tailingsZn:0.32632};
const uncertainty = {feed:1,cuConcentrate:2,znConcentrate:2,tailings:1};
const balanced = massBalance.reconcile({feed:100,cuConcentrate:3,znConcentrate:2,tailings:95},assay,uncertainty);
assert.equal(balanced.success,true);
assert.ok(Math.abs(balanced.measuredResiduals.solidsTph)<1e-9);
assert.ok(Math.abs(balanced.measuredResiduals.cuTph)<1e-4);
assert.ok(Math.abs(balanced.measuredResiduals.znTph)<1e-4);
const noisy = massBalance.reconcile({feed:101,cuConcentrate:3.1,znConcentrate:2.1,tailings:95.6},assay,uncertainty);
assert.equal(noisy.success,true);
assert.ok(Math.abs(noisy.reconciledResiduals.solidsTph)<1e-8);
assert.ok(Math.abs(noisy.reconciledResiduals.cuTph)<1e-8);
assert.ok(Math.abs(noisy.reconciledResiduals.znTph)<1e-8);
assert.ok(noisy.reconciled.feed>0&&noisy.reconciled.tailings>0);
assert.ok(Math.abs(noisy.adjustments.feed.deltaPct)>0);
assert.equal(massBalance.reconcile({feed:0,cuConcentrate:1,znConcentrate:1,tailings:1},assay,uncertainty).success,false);
const projectStore = globalThis.SargazProjectStore;
const baseProject = projectStore.load();
const revisionBefore = baseProject.model.revision;
// Baseline equipment edits preserve identity and become the shared project state.
const editedProject = structuredClone(baseProject);
const editedId = editedProject.equipment[0].id;
editedProject.equipment[0].capacity = editedProject.equipment[0].capacity + 7;
const editedSaved = projectStore.save(editedProject);
assert.equal(editedSaved.equipment[0].id, editedId);
assert.equal(editedSaved.equipment[0].capacity, editedProject.equipment[0].capacity);
assert.equal(projectStore.load().equipment[0].id, editedId);

baseProject.equipment.push({
  id:'USR-TEST-MILL',name:'Test parallel mill',type:'mill',
  capacity:75,availability:90,power:0,eff:85,dims:[5,3,3],
  status:'USER_ASSUMED',source:'TEST'
});
baseProject.links.push(
  {from:'CR-01',to:'USR-TEST-MILL',kind:'test stream',rate:0},
  {from:'USR-TEST-MILL',to:'FLOT-CU',kind:'test stream',rate:0}
);
const savedProject = projectStore.save(baseProject);
assert.equal(savedProject.model.revision, revisionBefore + 1);
assert.ok(projectStore.load().equipment.some(x=>x.id==='USR-TEST-MILL'));
assert.ok(projectStore.load().links.some(x=>x.to==='USR-TEST-MILL'));

const run = globalThis.SargazScenarioEngine.run;
const series = {
  model:{feedNodeIds:['A'],productNodeIds:['C']},
  equipment: [
    {id:'A',name:'Crusher',capacity:120,availability:100},
    {id:'B',name:'Mill',capacity:80,availability:100},
    {id:'C',name:'Flotation',capacity:100,availability:100}
  ],
  links:[{from:'A',to:'B',rate:0},{from:'B',to:'C',rate:0}]
};
const seriesResult=run(series,{targetTph:100,feedTph:100});
assert.equal(seriesResult.value,80);
assert.equal(seriesResult.networkMode,'SERIES_PARALLEL_NETWORK');
assert.ok(seriesResult.limitingEquipment.some(x=>x.id==='B'));
const noLinksTargetLimit=run({equipment:[
 {id:'X',name:'Unit X',capacity:120,availability:100},
 {id:'Y',name:'Unit Y',capacity:140,availability:100}
],links:[]},{targetTph:100,feedTph:100});
assert.equal(noLinksTargetLimit.value,100);
assert.equal(noLinksTargetLimit.externalLimit,'FEED');
assert.equal(noLinksTargetLimit.limitingEquipment.length,0);
// Scenario comparison runs baseline and proposal on the exact same network topology.
const comparisonBaseline = run(series,{targetTph:100,feedTph:100});
const comparisonProposal = run(series,{targetTph:100,feedTph:100,equipmentOverrides:{B:{capacity:120,availability:100,enabled:true}}});
assert.equal(comparisonBaseline.value,80);
assert.equal(comparisonProposal.value,100);
assert.equal(comparisonProposal.value-comparisonBaseline.value,20);
assert.equal(comparisonBaseline.activeLinkCount,comparisonProposal.activeLinkCount);
assert.equal(comparisonBaseline.activeEquipmentCount,comparisonProposal.activeEquipmentCount);
const parallel = {
 model:{feedNodeIds:['A'],productNodeIds:['C']},
 equipment:[
  {id:'A',name:'Feed',capacity:200,availability:100},
  {id:'B1',name:'Parallel 1',capacity:60,availability:100},
  {id:'B2',name:'Parallel 2',capacity:50,availability:100},
  {id:'C',name:'Product',capacity:200,availability:100}
 ],
 links:[
  {from:'A',to:'B1',rate:0},{from:'B1',to:'C',rate:0},
  {from:'A',to:'B2',rate:0},{from:'B2',to:'C',rate:0}
 ]
};
const parallelResult=run(parallel,{targetTph:180,feedTph:180});
assert.equal(parallelResult.value,110);
const dualOutput={equipment:[
 {id:'F',name:'Feed',capacity:200,availability:100},
 {id:'P1',name:'Product 1',capacity:60,availability:100},
 {id:'P2',name:'Product 2',capacity:50,availability:100}
],model:{feedNodeIds:['F'],productNodeIds:['P1','P2']},links:[{from:'F',to:'P1',rate:0},{from:'F',to:'P2',rate:0}]};
assert.equal(run(dualOutput,{targetTph:180,feedTph:180}).value,110);
const externalFeedLimit=run(series,{targetTph:100,feedTph:100,equipmentOverrides:{
 A:{capacity:150,availability:100},B:{capacity:150,availability:100},C:{capacity:150,availability:100}
}});
assert.equal(externalFeedLimit.value,100);
assert.equal(externalFeedLimit.externalLimit,'FEED');
assert.equal(externalFeedLimit.limitingEquipment.length,0);
assert.match(externalFeedLimit.bottleneck,/خوراک/);
const externalTargetLimit=run(series,{targetTph:80,feedTph:100,equipmentOverrides:{
 A:{capacity:150,availability:100},B:{capacity:150,availability:100},C:{capacity:150,availability:100}
}});
assert.equal(externalTargetLimit.externalLimit,'TARGET');
assert.equal(externalTargetLimit.limitingEquipment.length,0);
const streamLimited=run({...series,links:[{from:'A',to:'B',kind:'جریان فرآیند',rate:60},{from:'B',to:'C',kind:'جریان فرآیند',rate:0}]},{targetTph:150,feedTph:150});
assert.equal(streamLimited.value,60);
assert.equal(streamLimited.limitingEquipment.length,0);
assert.equal(streamLimited.limitingStreams.length,1);
assert.match(streamLimited.bottleneck,/جریان فرآیند/);
assert.equal(run(series,{targetTph:100,feedTph:100,availabilityFactor:1.5}).status,'invalid');
assert.equal(run(series,{targetTph:100,feedTph:100,equipmentOverrides:{B:{availability:140}}}).status,'invalid');
assert.equal(run({...series,links:[{from:'A',to:'B',rate:-5},{from:'B',to:'C',rate:0}]},{targetTph:100,feedTph:100}).status,'invalid');
const invalidRateProject=structuredClone(baseProject);
invalidRateProject.links[0].rate=-1;
assert.throws(()=>projectStore.save(invalidRateProject),/ظرفیت جریان/);
const invalidNumericProject=structuredClone(baseProject);
invalidNumericProject.equipment[0].capacity='not-a-number';
assert.throws(()=>projectStore.save(invalidNumericProject),/ظرفیت یا دسترس‌پذیری/);
const invalidDimsProject=structuredClone(baseProject);
invalidDimsProject.equipment[0].dims=[4,0,3];
assert.throws(()=>projectStore.save(invalidDimsProject),/ابعاد تجهیز/);
const topologySnapshot={equipment:[
 {id:'A',name:'Snapshot feed',capacity:50,availability:100,enabled:true},
 {id:'C',name:'Snapshot product',capacity:50,availability:100,enabled:true}
],links:[{from:'A',to:'C',kind:'snapshot stream',rate:0}],model:{feedNodeIds:['A'],productNodeIds:['C']}};
const restoredScenario=run(series,{targetTph:100,feedTph:100,topology:topologySnapshot});
assert.equal(restoredScenario.value,50);
assert.equal(restoredScenario.activeEquipmentCount,2);
assert.equal(restoredScenario.activeLinkCount,1);
const disabledSnapshot={...topologySnapshot,equipment:topologySnapshot.equipment.map(x=>({...x,enabled:x.id!=='A'}))};
assert.equal(run(series,{targetTph:100,feedTph:100,topology:disabledSnapshot}).networkMode,'NO_CONNECTED_PATH');
const changed=run(series,{targetTph:100,feedTph:100,equipmentOverrides:{B:{capacity:100,availability:50,enabled:true}}});
assert.equal(changed.value,50);
const disabled=run(series,{targetTph:100,feedTph:100,equipmentOverrides:{B:{enabled:false}}});
assert.equal(disabled.value,0);
assert.equal(disabled.networkMode,'NO_CONNECTED_PATH');
const advice=globalThis.SargazScenarioEngine.suggest(series,{targetTph:100,feedTph:100});
assert.ok(advice.suggestions.some(x=>x.type==='parallel_equipment'));
assert.ok(advice.suggestions.some(x=>x.type==='capacity_upgrade'));
assert.ok(advice.suggestions.every(x=>x.deltaTph>0));
const parallelProposal=advice.suggestions.find(x=>x.type==='parallel_equipment');
assert.ok(parallelProposal, 'advisor should produce a connected parallel-equipment proposal');
assert.ok(parallelProposal.result.value>advice.baseline.value);
assert.ok(parallelProposal.project.equipment.some(x=>x.source==='ADVISOR_PROPOSAL'));
const savedProposal=projectStore.save({...parallelProposal.project,scenarios:[{
  id:'SCN-ACCEPTANCE',name:'Advisor parallel mill acceptance',
  target:parallelProposal.scenario.targetTph,feed:parallelProposal.scenario.feedTph,
  equipmentOverrides:parallelProposal.scenario.equipmentOverrides,
  activeEquipmentIds:parallelProposal.project.equipment.map(x=>x.id),
  equipmentSnapshot:parallelProposal.project.equipment.map(x=>({id:x.id,capacity:x.capacity,availability:x.availability})),
  result:parallelProposal.result.value,dataStatus:'SYNTHETIC'
}]});
assert.ok(savedProposal.model.revision>0);
assert.equal(run(savedProposal,{targetTph:100,feedTph:100}).value,parallelProposal.result.value);
assert.ok(projectStore.load().scenarios.some(x=>x.id==='SCN-ACCEPTANCE'));

const exportedProject=JSON.parse(JSON.stringify(savedProposal));
const importedProject=projectStore.save(exportedProject);
assert.equal(importedProject.equipment.length,savedProposal.equipment.length);
assert.equal(importedProject.links.length,savedProposal.links.length);
assert.ok(importedProject.scenarios.some(x=>x.id==='SCN-ACCEPTANCE'));
const undoBase=projectStore.load(),undoEdit=structuredClone(undoBase);
undoEdit.equipment[0].capacity+=7;
const afterUndoEdit=projectStore.save(undoEdit);
assert.equal(projectStore.canUndo(),true);
const undone=projectStore.undo();
assert.equal(undone.equipment[0].capacity,undoBase.equipment[0].capacity);
assert.ok(undone.model.revision>afterUndoEdit.model.revision);
assert.equal(projectStore.canRedo(),true);
const redone=projectStore.redo();
assert.equal(redone.equipment[0].capacity,afterUndoEdit.equipment[0].capacity);
storage.delete(projectStore.key);
storage.set('sargaz.plantStudio.project.v1',JSON.stringify(importedProject));
const migratedProject=projectStore.load();
assert.equal(migratedProject.datasetStatus,'SYNTHETIC');
assert.equal(migratedProject.equipment.length,importedProject.equipment.length);
assert.equal(migratedProject.links.length,importedProject.links.length);
assert.ok(storage.has(projectStore.key));

const inline = html => {
 const start=html.lastIndexOf('<script>')+8;
 const end=html.indexOf('</script>',start);
 return html.slice(start,end);
};
new Function(inline(readFileSync(new URL('../site/lab.html',import.meta.url),'utf8')));
new Function(inline(readFileSync(new URL('../site/studio.html',import.meta.url),'utf8')));
const sceneSource=readFileSync(new URL('../site/js/sargaz-integrated-scene.js',import.meta.url),'utf8').replace(/^import .*;$/gm,'');
new Function(sceneSource);
const workspaceHtml=readFileSync(new URL('../site/index.html',import.meta.url),'utf8');
const workspaceSource=readFileSync(new URL('../site/js/workspace-controller.js',import.meta.url),'utf8');
assert.ok(workspaceHtml.includes('id="workspace"'));
assert.ok(workspaceHtml.includes('data-workspace-panel="tests"'));
assert.ok(workspaceSource.includes('model_snapshot:'));
assert.ok(workspaceSource.includes('SargazScenarioEngine.run'));
assert.ok(workspaceSource.includes('SargazMassBalanceEngine.reconcile'));
assert.ok(workspaceSource.includes('SargazMineHaulageEngine.simulate'));
const labHtml=readFileSync(new URL('../site/lab.html',import.meta.url),'utf8');
assert.ok(labHtml.includes('index.html?mode=tests'));
const sceneText=readFileSync(new URL('../site/js/sargaz-integrated-scene.js',import.meta.url),'utf8');
assert.ok(sceneText.includes('function makeUserEquipment()'));
assert.ok(sceneText.includes('project.links.forEach'));
assert.ok(sceneText.includes('showAnalysisResult'));
console.log('project store, scenario engine, unified workspace, mine/lab traceability and 3D integration tests passed');
