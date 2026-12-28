import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('scene exposes a read-only rendered geometry audit without claiming survey accuracy',()=>{
 const scene=read('site/js/sargaz-integrated-scene.js');
 assert.match(scene,/function getSceneGeometryAudit\(\)/);
 assert.match(scene,/dimensionsSource:'RENDERED_WORLD_AABB'/);
 assert.match(scene,/LOCAL_CONCEPTUAL_SCENE_UNITS_NOT_SURVEYED_METRES/);
 assert.match(scene,/AABB_CANDIDATE_REQUIRES_VISUAL_OR_CAD_REVIEW/);
 assert.match(scene,/getSceneGeometryAudit,/);
 assert.match(scene,/ROUTE_SEGMENT_AABB_V1/);
 assert.match(scene,/layoutRevision:'SARGAZ-CONCEPT-LAYOUT-003'/);
 assert.match(scene,/g\.userData\.routeSamples=samples\.map/);
 assert.match(scene,/routeRadius=\[r,r,r\]/);
 assert.match(scene,/ROUTE_ENDPOINT_CONTACT_CANDIDATE_REQUIRES_PORT_REVIEW/);
 assert.match(scene,/ROUTE_BODY_CLEARANCE_CANDIDATE_REQUIRES_REVIEW/);
 assert.match(scene,/ROUTE_SHARED_ENDPOINT_CANDIDATE_REQUIRES_JUNCTION_REVIEW/);
 assert.match(scene,/ROUTE_CROSSING_CANDIDATE_REQUIRES_REVIEW/);
 assert.match(scene,/parent\?\.userData\?\.id==='HAUL-ROAD'/);
 assert.match(scene,/geometryRole='ROAD'/);
 assert.match(scene,/includes\(a\.geometryRole\)/);
 assert.match(scene,/No automatic geometry correction or asset deletion is performed/);
});

test('geometry audit UI is additive, read-only and loaded into the existing workspace',()=>{
 const html=read('site/index.html');
 const ui=read('site/js/geometry-audit-ui.js');
 assert.match(html,/js\/geometry-audit-ui\.js/);
 assert.match(ui,/data-equipment-view-panel="scene"/);
 assert.match(ui,/getSceneGeometryAudit/);
 assert.match(ui,/textContent/);
 assert.match(ui,/مختصات مدل مفهومی و غیرنقشه‌برداری‌شده/);
 assert.doesNotMatch(ui,/removeEquipment|removeSceneObject|setEquipmentVisibility|updateEquipment/);
});

test('synthetic site evidence continues to deny surveyed geometry and CRS',()=>{
 const layout=JSON.parse(read('site/data/plant-layout.synthetic.json'));
 const evidence=JSON.parse(read('site/data/site-layout-evidence.v1.json'));
 assert.equal(layout.dataset_status,'SYNTHETIC');
 assert.equal(layout.scale_status,'not_to_scale');
 assert.equal(evidence.status,'EVIDENCE_BOUNDED_LAYOUT_NO_GEOMETRY');
 assert.equal(evidence.crs,null);
 assert.equal(evidence.plant_boundary_polygon,null);
 assert.equal(evidence.mine_boundary_polygon,null);
});

test('every conceptual layout asset has an explicit scene identity mapping or an explicit missing status',()=>{
 const layout=JSON.parse(read('site/data/plant-layout.synthetic.json'));
 const mapping=JSON.parse(read('site/data/scene-asset-mapping.synthetic.v1.json'));
 const scene=read('site/js/sargaz-integrated-scene.js');
 assert.equal(mapping.mapping_policy,'EXPLICIT_ONE_TO_MANY_OR_UNMAPPED_NO_SILENT_ALIAS');
 assert.deepEqual(mapping.mappings.map(x=>x.layout_asset_id).sort(),layout.equipment.map(x=>x.id).sort());
 for(const item of mapping.mappings){
  if(item.status==='NOT_PRESENT_IN_MASTER_SCENE')assert.equal(item.scene_asset_ids.length,0);
  else assert.ok(item.scene_asset_ids.length>0,item.layout_asset_id+' must have explicit scene targets');
  for(const id of item.scene_asset_ids)assert.ok(scene.includes("'"+id+"'"),'scene target must exist in the canonical scene source: '+id);
 }
});


test('visual child components are individually selectable from the master scene inspector',()=>{
 const scene=read('site/js/sargaz-integrated-scene.js');
 const ui=read('site/js/workspace-controller.js');
 assert.match(scene,/function selectMasterScenePart\(ownerId,partId\)/);
 assert.match(scene,/scene-part-selection/);
 assert.match(scene,/selectMasterScenePart,/);
 assert.match(ui,/data-master-part-id/);
 assert.match(ui,/selectMasterScenePart/);
});


test('master scene inspector exposes explicit ownership, connectivity and parameter gaps',()=>{
 const scene=read('site/js/sargaz-integrated-scene.js');
 const ui=read('site/js/workspace-controller.js');
 assert.match(scene,/ownerStatus:canonicalEquipmentId/);
 assert.match(scene,/connectionStatus:isRoute/);
 assert.match(scene,/parameterStatus:canonicalEquipmentId/);
 assert.match(ui,/وضعیت مالکیت/);
 assert.match(ui,/وضعیت اتصال/);
 assert.match(ui,/وضعیت پارامترها/);
});
