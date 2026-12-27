import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const listeners={};
const storage=new Map();
const window={
  localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,String(v))},
  document:{readyState:'loading',addEventListener:(name,fn)=>{listeners[name]=fn;}},
  addEventListener(){},setTimeout,Date,console
};
window.window=window;
vm.runInNewContext(fs.readFileSync(new URL('../site/js/project-governance-engine.js',import.meta.url),'utf8'),{window,Date,JSON,Set,Map,Object,Array,String,Number,Math});
const project={
  model:{revision:4,geometryStatus:'CONCEPTUAL_NOT_ASBUILT'},
  datasetStatus:'MIXED_UNVALIDATED',
  equipment:[{id:'CR-01',capacity:100}],
  links:[],
  dataCatalog:[
    {id:'D-1',domain:'process',entityRef:'CR-01',key:'process.CR-01.capacity',field:'capacity',value:150,unit:'t/h',dataStatus:'SYNTHETIC',applyToModel:true},
    {id:'D-2',domain:'geology',key:'geology.grade',value:1,unit:'%',dataStatus:'MEASURED',applyToModel:false}
  ],
  domains:{geology:{records:[]}},
  runs:[{run_id:'current',model_revision:3},{run_id:'old',model_revision:2}]
};
const report=window.SargazGovernance.analyze(project,{domains:['assets'],reasons:['capacity changed']});
assert.equal(report.staleRunCount,1,'run snapshots should be compared to the revision immediately preceding the run-save revision');
assert.ok(report.issues.some(x=>x.code==='SYNTHETIC_OR_UNKNOWN_APPLIED'&&x.severity==='BLOCK'));
assert.ok(report.issues.some(x=>x.code==='MEASURED_WITHOUT_PROVENANCE'&&x.severity==='BLOCK'));
assert.ok(report.issues.some(x=>x.code==='NO_CALCULATION_ADAPTER'&&x.domain==='geology'));
assert.ok(report.impactedDomains.includes('reliability'),'asset changes must propagate to reliability impact analysis');
assert.ok(report.impactedDomains.includes('process'),'asset changes must propagate to process impact analysis');
console.log('PASS cross-domain governance, scope rules, adapter gaps, and stale-run checks');
