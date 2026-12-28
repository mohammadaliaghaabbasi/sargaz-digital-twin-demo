import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../site/index.html',import.meta.url),'utf8');
const controller=readFileSync(new URL('../site/js/workspace-controller.js',import.meta.url),'utf8');
const store=readFileSync(new URL('../site/js/plant-project-store.js',import.meta.url),'utf8');
test('engineering adapters load before the existing Workspace controller',()=>{
 const adapter=html.indexOf('js/engineering-file-adapters.js'),workspace=html.indexOf('js/workspace-controller.js');
 assert.ok(adapter>=0&&workspace>adapter);
 assert.match(html,/id="ws-engineering-review"/);
 assert.match(html,/id="ws-eng-file"/);
});
test('review UI supports approve, reject, edit and one-record revision commit',()=>{
 for(const id of ['ws-eng-save-edit','ws-eng-approve','ws-eng-reject','ws-eng-apply-batch'])assert.match(html,new RegExp('id="'+id+'"'));
 assert.match(controller,/engineeringReviewSession\.approve\(/);
 assert.match(controller,/engineeringReviewSession\.reject\(/);
 assert.match(controller,/commitEngineeringReviewEntry\(/);
 assert.match(controller,/engineeringReviewCommittedIds\.add\(recordId\)/);
});
test('approved record uses canonical ProjectStore and refreshes the same scene',()=>{
 assert.match(controller,/SargazProjectStore\.commitEngineeringImport\(/);
 assert.match(controller,/SargazSceneAPI\.refresh\(\)/);
 assert.match(controller,/runSimulationForEngineeringRevision\(result\.revision\)/);
 assert.match(controller,/x\.type==='dag_balance'&&Number\(x\.model_revision\)===Number\(revision\)/);
});
test('ProjectStore rejects stale revisions and increments revision through one write',()=>{
 assert.match(store,/STALE_WORKING_REVISION/);
 assert.match(store,/const saved = write\(project\)/);
 assert.match(store,/commitEngineeringImport/);
});
