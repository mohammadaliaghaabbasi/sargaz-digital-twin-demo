import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';

const source=fs.readFileSync(new URL('../site/js/asset-registry.js',import.meta.url),'utf8');
function setup(project){
 const original=structuredClone(project);
 const window={SargazProjectStore:{load:()=>structuredClone(project),subscribe:()=>()=>{}}};
 vm.runInNewContext(source,{window,JSON,Set,Map,String,Number,TypeError});
 return {registry:window.SargazAssetRegistry,original,project};
}
const base=()=>({
 projectId:'P-1',datasetStatus:'SYNTHETIC',model:{revision:4},
 equipment:[{id:'EQ-1',name:'Crusher',status:'SYNTHETIC'},{id:'EQ-2',name:'Mill',status:'SYNTHETIC'}],
 sceneObjects:[{id:'SC-1',name:'Crusher body',equipmentRef:'EQ-1',geometryStatus:'CONCEPTUAL'}],
 links:[{id:'L-1',from:'EQ-1',to:'EQ-2',fromPort:'P-OUT',toPort:'P-IN'}],
 domains:{process:{ports:[
  {id:'P-OUT',equipmentRef:'EQ-1',direction:'OUT'},
  {id:'P-IN',equipmentRef:'EQ-2',direction:'IN'}
 ],streams:[{id:'S-1',connectionRef:'L-1',fromPort:'P-OUT',toPort:'P-IN'}]}},
 dataCatalog:[{id:'D-1',entityRef:'EQ-1',field:'capacity',key:'capacity',value:100,unit:'t/h',dataStatus:'SYNTHETIC',sourceRef:'DEMO'}],
 runs:[]
});

test('EER contract is a read-only projection and accepts a coherent equipment-port-connection-parameter chain',()=>{
 const {registry,original,project}=setup(base());
 const result=registry.contract();
 assert.equal(result.contract,'EER');
 assert.equal(result.contractVersion,'1.0.0');
 assert.equal(result.valid,true);
 assert.equal(result.modelRevision,4);
 assert.deepEqual(JSON.parse(JSON.stringify(result.summary)),{
  elements:8,equipment:2,sceneObjects:1,sceneComponents:0,ports:2,connections:1,streams:1,parameters:1,runs:0,errors:0,warnings:0
 });
 assert.deepEqual(project,original,'contract evaluation must not mutate canonical project data');
});

test('EER rejects missing endpoints, missing port and port owned by the wrong endpoint',()=>{
 const p=base();
 p.links[0].to='EQ-MISSING';
 p.links[0].fromPort='PORT-MISSING';
 p.domains.process.ports[1].equipmentRef='EQ-1';
 const {registry}=setup(p),r=registry.contract();
 const codes=r.errors.map(x=>x.code);
 assert.ok(codes.includes('UNKNOWN_CONNECTION_TARGET'));
 assert.ok(codes.includes('UNKNOWN_CONNECTION_PORT'));
 assert.ok(codes.includes('PORT_ENDPOINT_OWNER_MISMATCH'));
});

test('EER validates scene ownership and explicit geometry references without inventing links',()=>{
 const p=base();
 p.sceneObjects[0].equipmentRef='EQ-404';
 p.equipment[0].sceneObjectRef='SC-404';
 const {registry}=setup(p),r=registry.contract();
 assert.ok(r.errors.some(x=>x.code==='UNKNOWN_SCENE_OWNER'));
 assert.ok(r.errors.some(x=>x.code==='UNKNOWN_GEOMETRY_REFERENCE'));
});

test('EER checks parameter ownership, supported engineering units and source confidence',()=>{
 const p=base();
 p.dataCatalog[0].entityRef='EQ-404';
 p.dataCatalog[0].unit='kg/s';
 p.dataCatalog[0].applyToModel=true;
 const {registry}=setup(p),r=registry.contract();
 assert.ok(r.errors.some(x=>x.code==='PARAMETER_OWNER_NOT_FOUND'));
 assert.ok(r.errors.some(x=>x.code==='PARAMETER_UNIT_MISMATCH'));
 assert.ok(r.warnings.some(x=>x.code==='UNVERIFIED_PARAMETER_USED'));
});

test('EER keeps unlinked legacy process streams visible as warnings, not fabricated connections',()=>{
 const p=base();
 p.domains.process.streams=[{id:'S-LEGACY',status:'SYNTHETIC'}];
 const {registry}=setup(p),r=registry.contract();
 assert.equal(r.valid,true);
 assert.ok(r.warnings.some(x=>x.code==='STREAM_WITHOUT_CONNECTION'&&x.elementId==='S-LEGACY'));
});

test('EER rejects cross-project elements and non-reproducible simulation runs',()=>{
 const p=base();
 p.equipment[0].projectId='P-OTHER';
 p.runs=[{run_id:'RUN-1',project_id:'P-OTHER',model_revision:3,model_fingerprint:'abc',model_snapshot:{revision:2}}];
 const {registry}=setup(p),r=registry.contract(),codes=r.errors.map(x=>x.code);
 assert.ok(codes.includes('CROSS_PROJECT_REFERENCE'));
 assert.ok(codes.includes('RUN_PROJECT_MISMATCH'));
 assert.ok(codes.includes('RUN_REVISION_MISMATCH'));
});

test('EER binds solved simulation edges to canonical connection IDs and exact run revision',()=>{
 const p=base();
 p.runs=[{
  run_id:'RUN-EDGE',project_id:'P-1',model_revision:4,model_fingerprint:'FNV1A32-test',
  solver:'SARGAZ-DAG-1.0',solver_version:'1.0.0',
  model_snapshot:{projectId:'P-1',revision:4},
  result:{modelRevision:3,edgeResults:[{id:'L-404',from:'EQ-1',to:'EQ-2',stream:{solids_tph:10}}]}
 }];
 const {registry}=setup(p),r=registry.contract(),codes=r.errors.map(x=>x.code);
 assert.ok(codes.includes('RUN_RESULT_REVISION_MISMATCH'));
 assert.ok(codes.includes('SOLVED_EDGE_CONNECTION_NOT_FOUND'));
});

test('EER registers component assemblies and parts and validates their parent identity',()=>{
 const p=base();
 p.sceneComponents=[
  {id:'SCENE-GROUP:MILL',kind:'ASSEMBLY',name:'Mill'},
  {id:'SCENE-PART:MILL:Shell:001',kind:'MESH',name:'Shell',ownerId:'SCENE-GROUP:MILL',connectionRef:'L-1',geometryRole:'PIPE',geometryType:'BoxGeometry',geometryDefinition:{type:'BoxGeometry',fingerprint:'fnv1a32:test',dataComplete:true}}
 ];
 const {registry}=setup(p),r=registry.contract();
 assert.equal(r.valid,true);
 assert.equal(r.summary.sceneComponents,2);
 p.sceneComponents[1].ownerId='SCENE-GROUP:MISSING';
 const broken=setup(p).registry.contract();
 assert.ok(broken.errors.some(x=>x.code==='SCENE_COMPONENT_PARENT_NOT_FOUND'));
 p.sceneComponents[1].ownerId='SCENE-GROUP:MILL';p.sceneComponents[1].connectionRef='L-MISSING';
 const badConnection=setup(p).registry.contract();
 assert.ok(badConnection.errors.some(x=>x.code==='SCENE_COMPONENT_CONNECTION_NOT_FOUND'));
});

test('orphaned historical scene components remain visible as warnings without invalidating active ownership',()=>{
 const p=base();
 p.sceneComponents=[{id:'SCENE-PART:OLD:Shell:001',kind:'MESH',name:'Old shell',orphaned:true,equipmentRef:'DELETED-EQ',connectionRef:'DELETED-LINK'}];
 const {registry}=setup(p),r=registry.contract();
 assert.equal(r.valid,true);
 assert.ok(r.warnings.some(x=>x.code==='ORPHANED_SCENE_COMPONENT'));
});

test('active mesh scene components require a reconstructable geometry definition fingerprint',()=>{
 const p=base();
 p.sceneComponents=[{id:'SCENE-GROUP:MILL',kind:'ASSEMBLY',name:'Mill'},{id:'SCENE-PART:MILL:Shell:001',kind:'MESH',name:'Shell',ownerId:'SCENE-GROUP:MILL',geometryType:'BoxGeometry'}];
 const {registry}=setup(p),r=registry.contract();
 assert.ok(r.errors.some(x=>x.code==='SCENE_COMPONENT_GEOMETRY_DEFINITION_MISSING'));
});
