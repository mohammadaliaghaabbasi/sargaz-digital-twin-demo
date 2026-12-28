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
 assert.deepEqual(JSON.parse(JSON.stringify(r.audit().counts)),{equipment:1,sceneObjects:1,processConnections:1});assert.equal(r.audit().revision,7);
});
test('registry audit detects cross-collection identity collisions and invalid endpoints',()=>{
 const r=setup({model:{revision:2},equipment:[{id:'SAME'}],sceneObjects:[{id:'SAME',kind:'building',layer:'mineTerrain',position:{x:0,y:0,z:0},dims:[1,1,1]}],links:[{id:'L-1',from:'SAME',to:'MISSING'}],dataCatalog:[]});
 const a=r.audit();assert.equal(a.valid,false);assert.equal(a.duplicates.length,1);assert.ok(a.invalid.some(x=>x.reason==='UNKNOWN_ENDPOINT'));
});
test('registry surfaces data references that do not resolve without silently remapping them',()=>{
 const r=setup({model:{revision:1},equipment:[{id:'EQ-1'}],sceneObjects:[],links:[],dataCatalog:[{id:'D-1',entityRef:'EQ-404'}]});
 assert.deepEqual(JSON.parse(JSON.stringify(r.audit().unlinkedData)),[{recordId:'D-1',entityRef:'EQ-404'}]);
});
