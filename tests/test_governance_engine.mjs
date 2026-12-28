import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const window={};
vm.runInNewContext(fs.readFileSync(new URL('../site/js/system-integrity-engine.js',import.meta.url),'utf8'),{window,Date,JSON,Set,Map,Object,Array,String,Number,Math});
const previous={
  model:{revision:3,geometryStatus:'CONCEPTUAL_NOT_ASBUILT'},
  datasetStatus:'MIXED_UNVALIDATED',
  equipment:[{id:'CR-01',capacity:100,availability:90}],
  links:[],dataCatalog:[],scenarios:[],runs:[]
};
const project={
  ...previous,
  model:{...previous.model,revision:4},
  equipment:[{id:'CR-01',capacity:150,availability:90}],
  dataCatalog:[
    {id:'D-1',domain:'process',entityRef:'CR-01',key:'process.CR-01.capacity',field:'capacity',value:150,unit:'t/h',dataStatus:'SYNTHETIC',applyToModel:true},
    {id:'D-2',domain:'geology',key:'geology.grade',value:1,unit:'%',dataStatus:'MEASURED',applyToModel:false},
    {id:'D-3',domain:'assets',entityRef:'CR-01',key:'assets.CR-01.length',field:'dims.length',value:5,unit:'m',dataStatus:'MEASURED',sourceRef:'SURVEY-01',measuredAt:'2026-12-27T00:00:00Z',applyToModel:true},
    {id:'D-4',domain:'assets',entityRef:'CR-01',key:'assets.CR-01.capacity.bad-unit',field:'capacity',value:150,unit:'kg/h',dataStatus:'APPROVED',sourceRef:'OEM-01',approvedBy:'reviewer',applyToModel:true}
  ],
  runs:[{run_id:'current',model_revision:3},{run_id:'old',model_revision:2}]
};
const report=window.SargazIntegrityEngine.analyze(project,previous);
assert.equal(report.staleRunCount,1,'run snapshots should be compared to the revision immediately preceding the run-save revision');
assert.ok(report.warnings.some(x=>x.code==='UNSAFE_DATA_APPLIED'&&x.severity==='critical'));
assert.ok(report.warnings.some(x=>x.code==='MEASURED_WITHOUT_PROVENANCE'&&x.severity==='critical'));
assert.ok(report.warnings.some(x=>x.code==='DOMAIN_DATA_NOT_CONSUMED'&&x.affected.includes('geology')));
assert.ok(!report.warnings.some(x=>x.code==='UNSUPPORTED_BINDING'&&x.reason.includes('assets.CR-01.length')),'supported dimensions mapping must match the controller adapter');
assert.ok(report.warnings.some(x=>x.code==='UNSUPPORTED_BINDING'&&x.reason.includes('assets.CR-01.capacity.bad-unit')),'unit mismatch must be reported as an unsupported model binding');
assert.ok(report.impact.affected.includes('reliability'),'asset changes must propagate to reliability impact analysis');
assert.ok(report.impact.affected.includes('process'),'asset changes must propagate to process impact analysis');
assert.ok(report.impact.affected.includes('massBalance'),'process impact must propagate downstream to mass balance');
assert.ok(report.impact.affected.includes('site'),'equipment changes must include plant-layout/site impact');
assert.ok(report.impact.affected.includes('hseEnvironment'),'equipment changes must include HSE impact');
assert.ok(report.warnings.some(x=>x.code==='CONCEPTUAL_GEOMETRY'&&x.severity==='medium'));
assert.equal(report.coverage.connectedDomains,9);
assert.equal(report.coverage.notConnectedDomains,1);
assert.equal(report.coverage.exportOnlyDomains,1);
assert.equal(report.coverage.domains,22);
const componentBefore={...previous,sceneComponents:[{id:'SCENE-PART:MILL:Shell:001',kind:'MESH',layer:'plantEquipment',transform:{position:{x:0,y:0,z:0}}}]};
const componentAfter={...componentBefore,sceneComponents:[{id:'SCENE-PART:MILL:Shell:001',kind:'MESH',layer:'plantEquipment',transform:{position:{x:1,y:0,z:0}}}]};
const componentImpact=window.SargazIntegrityEngine.changedDomains(componentBefore,componentAfter);
assert.ok(componentImpact.changed.includes('sceneComponent:SCENE-PART:MILL:Shell:001'),'component edits must enter the change ledger');
assert.ok(componentImpact.affected.includes('site')&&componentImpact.affected.includes('simulation'),'geometry edits must propagate to site and simulation review');
assert.equal(typeof window.SargazIntegrityEngine.expandAffected,'function');
console.log('PASS unified integrity engine: dependency propagation, provenance blocks, adapter gaps, stale runs');
