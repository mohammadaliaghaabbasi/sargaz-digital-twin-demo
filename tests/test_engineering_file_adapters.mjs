import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const api=require('../site/js/engineering-file-adapters.js');

test('CSV parser handles quoted commas, escaped quotes and embedded newlines',()=>{
 const rows=api.parseCSV('tag,name,note\nA-1,"Crusher, primary","line one\nline two"\nA-2,"Mill ""A""",ok');
 assert.equal(rows.length,2);assert.equal(rows[0].values.name,'Crusher, primary');assert.equal(rows[0].values.note,'line one\nline two');assert.equal(rows[1].values.name,'Mill "A"');
});
test('CSV parser rejects unterminated quoted cells',()=>assert.throws(()=>api.parseCSV('a,b\n1,"broken'),/CSV_QUOTE_NOT_CLOSED/));
test('review queue requires reviewer and evidence for approval',()=>{
 const s=api.createReviewSession({projectId:'P-001',packageId:'PK-1',sourceType:'laboratory',sourceRevision:'R1',owner:'Lab'});
 s.load([{recordId:'R1',sourceRef:'lab.xlsx:sheet=assay:row=2',value:1.2,unit:'%',timestamp:'2026-12-28T07:00:00Z'}]);
 assert.throws(()=>s.approve('R1','', 'APP-1'),/REVIEWER_AND_EVIDENCE_REQUIRED/);
 s.approve('R1','Lab lead','APP-1');assert.equal(s.summary().approved,1);
});
test('pending records block batch creation and rejected records never enter the batch',()=>{
 const s=api.createReviewSession({projectId:'P-001',packageId:'PK-1'});s.load([{recordId:'A',sourceRef:'f:1'},{recordId:'B',sourceRef:'f:2'}]);
 s.approve('A','Engineer','APP-A');assert.throws(()=>s.buildApprovedBatch({mappingByRecordId:{A:{targetId:'AS-1',targetType:'asset'}}}),/REVIEW_PENDING_RECORDS/);
 s.reject('B','Engineer','Not an engineering record');
 const batch=s.buildApprovedBatch({mappingByRecordId:{A:{targetId:'AS-1',targetType:'asset'}}});
 assert.equal(batch.records.length,1);assert.equal(batch.records[0].recordId,'A');
});
test('approved records require explicit project target mapping',()=>{
 const s=api.createReviewSession({projectId:'P-001',packageId:'PK-1'});s.load([{recordId:'A'}]);s.approve('A','Engineer','APP-A');
 assert.throws(()=>s.buildApprovedBatch(),/APPROVED_RECORD_REQUIRES_TARGET_MAPPING/);
});
test('DWG is blocked rather than silently treated as DXF',async()=>{
 const file={name:'plant.dwg',type:'application/acad',size:3,arrayBuffer:async()=>new Uint8Array([1,2,3]).buffer};
 await assert.rejects(()=>api.parseFile(file),/DWG_CONVERSION_REQUIRED/);
});
test('approved batch applies only through explicit revision-aware handlers',async()=>{
 const s=api.createReviewSession({projectId:'P-001',packageId:'PK-1',sourceRevision:'R1'});s.load([{recordId:'A',sourceRef:'file:1'}]);s.approve('A','Engineer','APP-A');
 const batch=s.buildApprovedBatch({mappingByRecordId:{A:{targetId:'AS-1',targetType:'asset'}}});
 const calls=[];const out=await s.applyApprovedBatch(batch,{getWorkingRevision:async()=>'rev-4',applyToWorkingModel:async(b,c)=>{calls.push(c);return {projectId:'P-001',revision:'rev-5',changes:b.records};},rebuildScene:async x=>({revision:x.revision}),runSimulation:async x=>({revision:x.revision,sourcePackageId:x.sourcePackageId})});
 assert.equal(out.workingRevision,'rev-5');assert.equal(out.scene.revision,'rev-5');assert.equal(out.simulation.revision,'rev-5');assert.equal(calls[0].expectedRevision,'rev-4');
});
test('refuses cross-project apply',async()=>{
 const s=api.createReviewSession({projectId:'P-001',packageId:'PK-1'});s.load([]);const batch={projectId:'P-002',packageId:'PK-1'};
 await assert.rejects(()=>s.applyApprovedBatch(batch,{}),/IMPORT_BATCH_IDENTITY_MISMATCH/);
});
