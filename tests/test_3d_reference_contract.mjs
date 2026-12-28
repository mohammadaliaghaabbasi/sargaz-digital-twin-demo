import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const json = p => JSON.parse(read(p));

test('the published plant geometry remains explicitly synthetic and never masquerades as surveyed As-built', () => {
  const layout = json('site/data/plant-layout.synthetic.json');
  assert.equal(layout.dataset_status, 'SYNTHETIC');
  assert.equal(layout.scale_status, 'not_to_scale');
  assert.match(layout.coordinate_system, /not survey-verified/i);
  assert.match(layout.notice, /not the surveyed Sargaz plant layout/i);
  assert.ok(layout.equipment.length > 0);
  const ids = new Set();
  for (const asset of layout.equipment) {
    assert.ok(asset.id && !ids.has(asset.id), 'every conceptual asset must have a unique ID');
    ids.add(asset.id);
    assert.equal(asset.geometry_status, 'placeholder', asset.id + ' must not be silently promoted to real geometry');
    assert.equal(asset.position.length, 3, asset.id + ' needs explicit XYZ');
    assert.equal(asset.dimensions.length, 3, asset.id + ' needs explicit dimensions');
    assert.ok([...asset.position, ...asset.dimensions].every(Number.isFinite), asset.id + ' coordinates/dimensions must be numeric');
    assert.ok(asset.dimensions.every(v => v > 0), asset.id + ' dimensions must be positive');
  }
});

test('the protected 3D asset inventory cannot be reduced or lose declared subcomponents', () => {
  const current = json('site/data/3d-asset-lock.v1.json');
  const baseline = json('site/data/3d-asset-lock.baseline.v1.json');
  assert.equal(current.asset_lock, baseline.asset_lock);
  assert.ok(current.assets.length >= baseline.assets.length);
  for (const locked of baseline.assets) {
    const actual = current.assets.find(x => x.id === locked.id);
    assert.ok(actual, 'missing locked asset group: ' + locked.id);
    assert.ok(actual.min_instances >= locked.min_instances, 'reduced instance floor: ' + locked.id);
    for (const component of locked.subcomponents) {
      assert.ok(actual.subcomponents.includes(component), 'missing locked subcomponent: ' + locked.id + '/' + component);
    }
  }
});

test('the public application uses one canonical Three.js scene and renderer instance with fallback construction only', () => {
  const home = read('site/index.html');
  const scene = read('site/js/sargaz-integrated-scene.js');
  assert.match(home, /sargaz-integrated-scene\.js/);
  assert.equal((scene.match(/new THREE\.Scene\s*\(/g) || []).length, 1, 'canonical scene module must create exactly one Scene');
  assert.equal((scene.match(/renderer\s*=\s*new THREE\.WebGLRenderer\s*\(/g) || []).length, 2, 'two constructor attempts are allowed only for primary/fallback initialization of the same renderer variable');
  for (const page of ['site/mine.html', 'site/studio.html', 'site/editor.html', 'site/lab.html', 'site/flowsheet.html']) {
    const html = read(page);
    assert.doesNotMatch(html, /new THREE\.(?:Scene|WebGLRenderer)\s*\(/, page + ' must not create another scene or renderer');
    assert.match(html, /index\.html|location\.replace|location\.href/i, page + ' must route into the canonical workspace');
  }
});

test('reference, working model and immutable solver snapshots are wired into the same project contract', () => {
  const store = read('site/js/plant-project-store.js');
  const workspace = read('site/js/workspace-controller.js');
  const scene = read('site/js/sargaz-integrated-scene.js');
  assert.match(store, /function createBaseline/);
  assert.match(store, /sourceKind/);
  assert.match(store, /if \(previous\?\.modelBaseline && !options\.replaceBaseline\)/);
  assert.match(store, /resetWorkingToBaseline/);
  assert.match(workspace, /reference_snapshot/);
  assert.match(workspace, /model_snapshot/);
  assert.match(workspace, /SargazSceneAPI\.showDagResults/);
  assert.match(scene, /version:'UWS-03'/);
  assert.match(scene, /sceneModelRevision/);
});

test('the master scene registry exposes every selectable group and stable owner-scoped visual part IDs', () => {
  const scene = read('site/js/sargaz-integrated-scene.js');
  const registry = read('site/js/asset-registry.js');
  const home = read('site/index.html');
  const workspace = read('site/js/workspace-controller.js');
  assert.match(scene, /getMasterSceneInventory/);
  assert.match(scene, /getMasterSceneAsset/);
  assert.match(scene, /updateMasterSceneTransform/);
  assert.match(scene, /partId=String\(id\)\+'::'/);
  assert.match(registry, /sceneInventory/);
  assert.match(registry, /getSceneAsset/);
  assert.match(home, /data-equipment-view="scene"/);
  assert.match(home, /ws-master-scene-list/);
  assert.match(home, /ws-master-part-list/);
  assert.match(workspace, /function renderMasterScene/);
  assert.match(workspace, /saveMasterSceneTransform/);
});
test('master geometry overrides are versioned, reversible and included in immutable simulation snapshots', () => {
  const store = read('site/js/plant-project-store.js');
  assert.match(store, /sceneOverrides: \[\]/);
  assert.match(store, /function updateSceneOverride/);
  assert.match(store, /function removeSceneOverride/);
  assert.match(store, /sceneOverrides: clone\(project\.sceneOverrides \|\| \[\]\)/);
  assert.match(store, /sceneOverrides:project\.sceneOverrides\|\|\[\]/);
  assert.match(store, /project\.sceneOverrides=clone\(baseline\.sceneOverrides\|\|\[\]\)/);
});
test('survey CRS, detailed geometry and real-device validation are not falsely marked complete', () => {
  const referenceContract = read('docs/REFERENCE-AND-WORKING-MODEL-FA-EN.md');
  const architecture = read('docs/UNIFIED_SCENE_ARCHITECTURE_DECISION_FA_EN.md');
  assert.match(referenceContract, /survey surfaces/i);
  assert.match(referenceContract, /source-coordinate\/CRS contracts/i);
  assert.match(referenceContract, /cryptographically immutable/i);
  assert.match(architecture, /Safari iOS/i);
  assert.match(architecture, /As-built/i);
});


test('equipment object management supports persistent hide/restore and confirmed deletion with undo', () => {
  const store = read('site/js/plant-project-store.js');
  const scene = read('site/js/sargaz-integrated-scene.js');
  const workspace = read('site/js/workspace-controller.js');
  const home = read('site/index.html');
  assert.match(store, /visible: item\.visible !== false/);
  assert.match(scene, /function setProjectEquipmentVisibility/);
  assert.match(scene, /setEquipmentVisibility:setProjectEquipmentVisibility/);
  assert.match(scene, /e\.visible===false/);
  assert.match(workspace, /data-eq-visibility/);
  assert.match(workspace, /setEquipmentVisibility\(id,next\)/);
  assert.match(workspace, /if\(!confirm\(/);
  assert.match(workspace, /بازگشت تغییر/);
  assert.match(home, /فهرست و مدیریت اشیای تجهیزاتی صحنه/);
  assert.match(workspace, /نمایش در مدل/);
});
