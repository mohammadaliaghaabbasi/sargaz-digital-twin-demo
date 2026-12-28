import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const baseline=JSON.parse(fs.readFileSync(path.join(root,'tests/fixtures/3d-workspace-preservation.v1.json'),'utf8'));
const html=fs.readFileSync(path.join(root,'site/index.html'),'utf8');
const scene=fs.readFileSync(path.join(root,'site/js/sargaz-integrated-scene.js'),'utf8');
const ui=fs.readFileSync(path.join(root,'site/js/workspace-ui.js'),'utf8');
const css=fs.readFileSync(path.join(root,'site/workspace-redesign.css'),'utf8');
const lock=JSON.parse(fs.readFileSync(path.join(root,'site/data/3d-asset-lock.v1.json'),'utf8'));
const ids=[...html.matchAll(/id="([^"]+)"/g)].map(m=>m[1]);

test('all pre-redesign functional DOM IDs remain available and unique',()=>{
 const current=new Set(ids);
 assert.deepEqual(baseline.dom_ids.filter(id=>!current.has(id)),[],'redesign must not remove existing controls, forms, result slots or panel IDs');
 for(const id of baseline.dom_ids)assert.equal(ids.filter(x=>x===id).length,1,'DOM id must remain unique: '+id);
});

test('one central viewport and all five workspace domains remain',()=>{
 assert.equal(ids.filter(id=>id==='world').length,1,'exactly one central 3D viewport must exist');
 for(const tab of baseline.workspace_tabs)assert.match(html,new RegExp('data-workspace-tab="'+tab+'"'));
 for(const tab of baseline.workspace_tabs)assert.match(html,new RegExp('data-workspace-panel="'+tab+'"'));
});

test('all six canonical twin layers and their scene API remain',()=>{
 for(const layer of baseline.twin_layers){
  assert.match(html,new RegExp('data-twin-layer="'+layer+'"'),'missing layer control '+layer);
  assert.ok(scene.includes(layer),'scene engine no longer references '+layer);
 }
 for(const method of baseline.scene_api_methods)assert.ok(scene.includes(method),'scene API contract missing '+method);
});

test('locked 3D asset manifest is preserved in full',()=>{
 assert.equal(lock.asset_lock,baseline.asset_lock.asset_lock);
 assert.equal(lock.policy,baseline.asset_lock.policy);
 assert.deepEqual(lock.assets.map(x=>x.id),baseline.asset_lock.group_ids);
 assert.equal(lock.assets.length,34);
 assert.equal(lock.assets.reduce((n,x)=>n+x.min_instances,0),55);
 assert.deepEqual(lock.assets.map(x=>({id:x.id,min_instances:x.min_instances,subcomponents:x.subcomponents})),baseline.asset_lock.assets);
});

test('new layout layer is additive and loaded after the canonical workspace controller',()=>{
 assert.ok(html.includes('workspace-redesign.css'),'redesign stylesheet must be linked');
 assert.ok(html.indexOf('workspace-controller.js')<html.indexOf('workspace-ui.js'),'UI enhancement must load after the canonical controller');
 assert.match(html,/data-twin-layer="simulationResults"/);
 assert.match(css,/prefers-reduced-motion/);
 assert.match(css,/:focus-visible/);
 assert.match(ui,/aria-expanded/);
 assert.match(ui,/aria-pressed/);
 assert.match(ui,/is-collapsed/);
});
