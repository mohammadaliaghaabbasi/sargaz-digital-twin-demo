import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../site/js/reference-import-contract.js',import.meta.url),'utf8');
const sandbox={};vm.runInNewContext(source,sandbox);
const api=sandbox.SargazReferenceImportContract;
const validCrs={horizontal:'EPSG:32640',datum:'WGS84',unit:'m',axisOrder:'E,N,UP',origin:[500000,3500000,0],tolerance:0.05,northReference:'GRID_NORTH'};
test('coordinate contract rejects missing CRS, datum, unit, axis, origin, tolerance and north',()=>{
 assert.equal(api.validateCoordinateContract({}).valid,false);
 assert.equal(api.validateCoordinateContract(validCrs).valid,true);
});
test('coordinate transform requires explicit contract and converts units and axis order',()=>{
 assert.deepEqual(Array.from(api.toSceneMetres([500010,3500020,4],validCrs)),[10,20,4]);
 assert.deepEqual(Array.from(api.toSceneMetres([3500020,500010,4],{...validCrs,axisOrder:'N,E,UP',origin:[3500000,500000,0]})),[10,20,4]);
 assert.throws(()=>api.toSceneMetres([1,2,3],{unit:'m'}),/Invalid coordinate contract/);
});
test('inventory conflicts are reported and never auto-merged',()=>{
 const r=api.compareAssetInventories([{sourceId:'survey',assets:[{id:'CR-01',tag:'A'},{id:'ML-01'}]},{sourceId:'store',assets:[{id:'CR-01',tag:'B'},{id:'FLOT-CU'}]}]);
 assert.equal(r.valid,false);assert.equal(r.conflicts[0].type,'CROSS_SOURCE_CONFLICT');
 assert.deepEqual(Array.from(r.uniqueAssetIds),['CR-01','FLOT-CU','ML-01']);
});
test('process streams require registered asset endpoints, ports and units',()=>{
 const graph={ports:[{id:'P1',assetId:'A'},{id:'P2',assetId:'B'}],streams:[{id:'S1',fromAssetId:'A',toAssetId:'B',fromPortId:'P1',toPortId:'P2',unit:'t/h'}]};
 assert.equal(api.validateProcessGraph(graph,['A','B']).valid,true);
 assert.equal(api.validateProcessGraph({...graph,streams:[{...graph.streams[0],toPortId:'missing'}]},['A','B']).valid,false);assert.equal(api.validateProcessGraph({...graph,ports:[{id:'P1',assetId:'B'},{id:'P2',assetId:'B'}]},['A','B']).errors.some(x=>x.code==='STREAM_PORT_ASSET_MISMATCH'),true);
});
test('import plan is atomic and refuses conflicted or incomplete sources',()=>{
 const input={datasetId:'DS-1',revision:'r1',provenance:'owner-survey',crs:validCrs,
 inventorySources:[{sourceId:'survey',assets:[{id:'A'}]}],
 processGraph:{ports:[{id:'PA',assetId:'A'},{id:'PB',assetId:'A'}],streams:[{id:'S',fromAssetId:'A',toAssetId:'A',fromPortId:'PA',toPortId:'PB',unit:'t/h'}]}};
 const good=api.buildImportPlan(input);assert.equal(good.accepted,true);assert.equal(good.atomic,true);
 const bad=api.buildImportPlan({...input,inventorySources:[...input.inventorySources,{sourceId:'other',assets:[{id:'A',name:'different'}]}]});
 assert.equal(bad.accepted,false);assert.equal(bad.policy,'NO_MUTATION_ON_ERROR');
});
