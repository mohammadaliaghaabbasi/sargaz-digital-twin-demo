import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../site/js/dag-process-engine.js',import.meta.url),'utf8');
const sandbox={window:{}};vm.runInNewContext(source,sandbox);
const engine=sandbox.window.SargazDagEngine;
function project({datasetStatus='SYNTHETIC',equipment,links,feedNodeIds=['FEED']}){
 return {projectId:'TEST',datasetStatus,model:{revision:1,feedNodeIds},equipment,links};
}
const eq=(id,type='other',extra={})=>({id,name:id,type,capacity:1000,availability:100,...extra});
test('linear DAG closes solids, water, Cu and Zn and routes streams through the project equipment',()=>{
 const p=project({equipment:[eq('FEED'),eq('FLOT','flotation'),eq('THK','thickener')],links:[{from:'FEED',to:'FLOT'},{from:'FLOT',to:'THK',streamRole:'tailings'}]});
 const r=engine.run(p,{feedTph:100,waterM3h:80,cuGradePct:1.2,znGradePct:1.8,cuRecoveryPct:86,znRecoveryPct:78,concentrateSolidsPct:12,concentrateWaterPct:10,thickenerWaterRecoveryPct:60});
 assert.equal(r.status,'CLOSED');assert.ok(Math.abs(r.residuals.solids_tph)<1e-8);assert.ok(r.terminalStreams.some(x=>x.role==='concentrate'));assert.ok(r.edgeResults.some(x=>x.from==='FLOT'&&x.to==='THK'));
});
test('implicit split across multiple outgoing edges is rejected',()=>{
 const p=project({equipment:[eq('FEED'),eq('A'),eq('B'),eq('C')],links:[{from:'FEED',to:'A'},{from:'A',to:'B'},{from:'A',to:'C'}]});
 assert.throws(()=>engine.run(p),/splitFraction/);
});
test('DAG cycle/recycle is rejected explicitly',()=>{
 const p=project({equipment:[eq('FEED'),eq('A')],links:[{from:'FEED',to:'A'},{from:'A',to:'FEED'}]});
 assert.throws(()=>engine.run(p),/چرخه/);
});
test('measured process graph requires explicit flotation stream roles',()=>{
 const p=project({datasetStatus:'MEASURED',equipment:[eq('FEED'),eq('FLOT','flotation'),eq('THK','thickener')],links:[{from:'FEED',to:'FLOT'},{from:'FLOT',to:'THK'}]});
 assert.throws(()=>engine.run(p),/نقش اتصال خروجی فلوتاسیون/);
});
test('Cu-only flotation does not falsely recover Zn into the Cu concentrate',()=>{
 const p=project({equipment:[eq('FEED'),eq('FLOT-CU','flotation'),eq('TH-TL','thickener')],links:[{from:'FEED',to:'FLOT-CU'},{from:'FLOT-CU',to:'TH-TL',streamRole:'tailings'}]});
 const r=engine.run(p,{cuRecoveryPct:86,znRecoveryPct:78});
 const cuProduct=r.terminalStreams.find(x=>x.name==='FLOT-CU.concentrate');
 assert.equal(cuProduct.stream.zn_kgph,0);
 assert.ok(r.warnings.some(x=>x.includes('مدار فلوتاسیون Zn وجود ندارد')));
 assert.ok(Math.abs(r.terminalTotal.zn_kgph-r.feed.zn_kgph)<1e-8);
});
test('known seed flotation-to-tailings link stays visibly synthetic in a mixed dataset',()=>{
 const p=project({datasetStatus:'MIXED_UNVALIDATED',equipment:[eq('FEED'),eq('FLOT-CU','flotation'),eq('TH-TL','thickener')],links:[{from:'FEED',to:'FLOT-CU'},{from:'FLOT-CU',to:'TH-TL'}]});
 const r=engine.run(p);
 assert.equal(r.status,'CLOSED');
 assert.ok(r.warnings.some(x=>x.includes('قالب مصنوعی اولیه')));
});
test('energy accounting accepts only explicit powerKw, not ambiguous power',()=>{
 const p=project({equipment:[eq('FEED','other',{power:500}),eq('OUT','other',{powerKw:12})],links:[{from:'FEED',to:'OUT'}]});
 const r=engine.run(p);
 assert.equal(r.powerKw,12);
 assert.ok(r.warnings.some(x=>x.includes('power بدون واحد صریح')));
});
test('multiple feed nodes require explicit source fractions summing to one',()=>{
 const p=project({equipment:[eq('FEED-A'),eq('FEED-B'),eq('OUT')],feedNodeIds:['FEED-A','FEED-B'],links:[{from:'FEED-A',to:'OUT'},{from:'FEED-B',to:'OUT'}]});
 assert.throws(()=>engine.run(p),/sourceFeedFractions/);
 const r=engine.run(p,{sourceFeedFractions:{'FEED-A':.6,'FEED-B':.4}});assert.equal(r.status,'CLOSED');
});
