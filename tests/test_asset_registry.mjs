import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const source=fs.readFileSync(new URL('../site/js/asset-registry.js',import.meta.url),'utf8');
function setup(project){
 const listeners=[];
 const store={load:()=>structuredClone(project),subscribe:fn=>(listeners.push(fn),()=>{})};
 const window={SargazProjectStore:store};
 vm.runInNewContext(source,{window,JSON,Set,Map,String,Number,TypeError});
 return window.SargazAssetRegistry;
}
test('unified registry projects equipment, spatial objects and process connections with stable IDs',()=>{
 const r=setup({model:{revision:7},equipment:[{id:'EQ-1',name:'Crusher',type:'crusher'}],sceneObjects:[{id:'ROAD-1',name:'Haul road',kind:'road',layer:'mineTerrain',geometryStatus:'CONCEPTUAL'}],links:[{id:'STREAM-1',from:'EQ-1',to:'EQ-1',kind:'ore'}],dataCatalog:[]});
 assert.equal(r.list().length,3);assert.equal(r.get('EQ-1').recordType,'equipment');assert.equal(r.get('ROAD-1').layer,'mineTerrain');assert.equal(r.get('STREAM-1').recordType,'processConnection');
 assert.deepEqual(JSON.parse(JSON.stringify(r.audit().counts)),{equipment:1,sceneObjects:1,sceneComponents:0,orphanedSceneComponents:0,processConnections:1,domainRecords:0,dataRecords:0,simulationRuns:0});assert.equal(r.audit().revision,7);
});
test('registry audit detects cross-collection identity collisions and invalid endpoints',()=>{
 const r=setup({model:{revision:2},equipment:[{id:'SAME'}],sceneObjects:[{id:'SAME',kind:'building',layer:'mineTerrain',position:{x:0,y:0,z:0},dims:[1,1,1]}],links:[{id:'L-1',from:'SAME',to:'MISSING'}],dataCatalog:[]});
 const a=r.audit();assert.equal(a.valid,false);assert.equal(a.duplicates.length,1);assert.ok(a.invalid.some(x=>x.reason==='UNKNOWN_ENDPOINT'));
});
test('registry surfaces data references that do not resolve without silently remapping them',()=>{
 const r=setup({model:{revision:1},equipment:[{id:'EQ-1'}],sceneObjects:[],links:[],dataCatalog:[{id:'D-1',entityRef:'EQ-404'}]});
 assert.deepEqual(JSON.parse(JSON.stringify(r.audit().unlinkedData)),[{recordId:'D-1',entityRef:'EQ-404',domain:'general'}]);
});

test('domain records are counted and unresolved explicit references are reported without remapping',()=>{
 const r=setup({model:{revision:9},equipment:[{id:'EQ-1'}],sceneObjects:[],links:[],dataCatalog:[],domains:{
  geology:{drillholes:[{id:'DH-1',equipmentRef:'EQ-404'}],blocks:[]},
  minePlanning:{benches:[{id:'BENCH-1',sourceRef:'survey-file-1'}]},
  romBlending:{stockpiles:[{id:'STOCK-1'}]}
 }});
 const a=r.audit();
 assert.equal(a.counts.domainRecords,3);
 assert.equal(a.domainCoverage.geology.records,1);
 assert.deepEqual(JSON.parse(JSON.stringify(a.unlinkedDomainRefs)),[{domain:'geology',collection:'drillholes',recordId:'DH-1',field:'equipmentRef',reference:'EQ-404'}]);
 assert.equal(a.valid,false);
});
test('simulation runs must retain a snapshot and exact revision binding',()=>{
 const r=setup({model:{revision:12},equipment:[],sceneObjects:[],links:[],dataCatalog:[],domains:{},runs:[
  {run_id:'RUN-OK',model_revision:10,model_fingerprint:'FNV1A32-aabbccdd',model_snapshot:{revision:10}},
  {run_id:'RUN-BAD',model_revision:11,model_fingerprint:'FNV1A32-bbccddee',model_snapshot:{revision:8}}
 ]});
 const a=r.audit();
 assert.deepEqual(JSON.parse(JSON.stringify(a.invalidRuns)),[{runId:'RUN-BAD',reason:'REVISION_SNAPSHOT_MISMATCH',runRevision:11,snapshotRevision:8}]);
});
test('domain records without stable IDs are surfaced instead of receiving invented IDs',()=>{
 const r=setup({model:{revision:1},equipment:[],sceneObjects:[],links:[],dataCatalog:[],domains:{minePlanning:{benches:[{elevation:1200}]}}});
 assert.deepEqual(JSON.parse(JSON.stringify(r.audit().missingDomainIds)),[{domain:'minePlanning',collection:'benches',index:0}]);
});

test('unified registry includes each scene component and keeps its parent reference explicit',()=>{
 const r=setup({model:{revision:3},equipment:[],sceneObjects:[],links:[],dataCatalog:[],sceneComponents:[
  {id:'SCENE-GROUP:MILL',kind:'ASSEMBLY',name:'Mill',layer:'plantEquipment',transform:{position:{x:0,y:0,z:0}},bounds:{x:10,y:4,z:4}},
  {id:'SCENE-PART:MILL:Shell:001',kind:'MESH',name:'Shell',ownerId:'SCENE-GROUP:MILL',ownerName:'Mill',layer:'plantEquipment',baseBounds:{x:10,y:4,z:4},bounds:{x:10,y:4,z:4},baseTransform:{scale:{x:1,y:1,z:1}},geometryDefinition:{type:'BoxGeometry',parameters:{width:10,height:4,depth:4},vertexCount:24,indexCount:36,bounds:{x:10,y:4,z:4},samples:[],materials:[],fingerprint:'fnv1a32:box001'},transform:{position:{x:0,y:0,z:0},rotation:{x:0,y:0,z:0},scale:{x:1.5,y:1,z:1}}}
 ]});
 assert.equal(r.list({recordType:'sceneComponent'}).length,2);
 assert.equal(r.get('SCENE-PART:MILL:Shell:001').ownerRef,'SCENE-GROUP:MILL');
 assert.equal(r.get('SCENE-PART:MILL:Shell:001').ownerName,'Mill');
 assert.equal(r.get('SCENE-PART:MILL:Shell:001').dims.x,15,'asset projection must expose current effective dimensions, not only base geometry bounds');
 assert.equal(r.get('SCENE-PART:MILL:Shell:001').geometryDefinition.fingerprint,'fnv1a32:box001','asset projection must expose the exact geometry fingerprint');
 assert.equal(r.audit().counts.sceneComponents,2);
});
