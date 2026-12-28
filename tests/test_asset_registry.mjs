import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const source=fs.readFileSync(new URL('../site/js/asset-registry.js',import.meta.url),'utf8');
const eerSource=fs.readFileSync(new URL('../site/js/engineering-element-reference.js',import.meta.url),'utf8');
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
 assert.deepEqual(JSON.parse(JSON.stringify(r.audit().counts)),{equipment:1,sceneObjects:1,processConnections:1,domainRecords:0,dataRecords:0,simulationRuns:0});assert.equal(r.audit().revision,7);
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

test('asset registry exposes the EER validation report through the same audit surface',()=>{
 const listeners=[];const project={projectId:'P-EER',model:{revision:2},equipment:[{id:'EQ-1'}],sceneObjects:[],links:[],domains:{process:{ports:[],streams:[]}},dataCatalog:[],runs:[]};
 const window={SargazProjectStore:{load:()=>structuredClone(project),subscribe:fn=>(listeners.push(fn),()=>{})}};
 vm.runInNewContext(source,{window,JSON,Set,Map,String,Number,TypeError});
 vm.runInNewContext(eerSource,{window,JSON,Map,Set,String,Number,Object,Array});
 const report=window.SargazAssetRegistry.audit().engineeringIdentity;
 assert.equal(report.contract,'EER-1.0');assert.equal(report.projectId,'P-EER');assert.equal(report.valid,true);
});
