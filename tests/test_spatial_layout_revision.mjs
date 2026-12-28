import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const json=p=>JSON.parse(read(p));

test('spatial layout revision is explicitly synthetic and uses no surveyed CRS or metre claim',()=>{
 const layout=json('site/data/spatial-layout.synthetic.v3.json');
 assert.equal(layout.revision,'SARGAZ-CONCEPT-LAYOUT-003');
 assert.equal(layout.supersedes,'SARGAZ-CONCEPT-LAYOUT-002');
 assert.equal(json('site/data/spatial-layout.synthetic.v2.json').revision,'SARGAZ-CONCEPT-LAYOUT-002');
 assert.equal(json('site/data/scene-asset-mapping.synthetic.v1.json').layout_revision,'SARGAZ-CONCEPT-LAYOUT-003');
 assert.equal(json('site/data/scene-asset-mapping.synthetic.v1.json').layout_manifest,'spatial-layout.synthetic.v3.json');
 assert.equal(layout.dataset_status,'SYNTHETIC_CONCEPTUAL_NOT_AS_BUILT');
 assert.equal(layout.coordinate_contract.basis,'LOCAL_CONCEPTUAL_SCENE_UNITS');
 assert.equal(layout.coordinate_contract.unit,'scene unit; not asserted to be metre');
 assert.equal(layout.coordinate_contract.crs,null);
 assert.equal(layout.coordinate_contract.north_reference,null);
 assert.equal(layout.coordinate_contract.survey_status,'NOT_SURVEYED');
 assert.equal(layout.coordinate_contract.scale_status,'NOT_TO_SCALE');
 assert.ok(layout.validation_notes.some(x=>x.includes('not a surveyed')));
});

test('all major processing zones have ordered, separated conceptual coordinates',()=>{
 const layout=json('site/data/spatial-layout.synthetic.v3.json');
 const p=layout.equipment_positions;
 const ordered=['ROM-PILE','GRIZZLY','JAW-CRUSHER','CONE-CRUSHER','FINE-ORE-BIN','BALL-MILL','COND-TANK-CU','FLOT-CU','CU-THICKENER','FILTER-PRESS-CU','CU-STOCK','WATER-TANK-01','TAILINGS-STACK'].map(id=>p[id][0]);
 for(let i=1;i<ordered.length;i++)assert.ok(ordered[i]>ordered[i-1], 'process progression must advance along X');
 assert.ok(Math.abs(p['FLOT-CU'][2]-p['FLOT-ZN'][2])>=60,'Cu and Zn process rows need spatial separation');
 assert.ok(Math.abs(p['CU-THICKENER'][2]-p['ZN-THICKENER'][2])>=80,'concentrate dewatering rows need spatial separation');
 assert.deepEqual(p['REAGENT-HEADER'],[220,0,78]);
 assert.deepEqual(p['RECLAIM-HEADER'],[370,0,12]);
});

test('every conceptual route has explicit endpoints and a rendered scene group identity',()=>{
 const layout=json('site/data/spatial-layout.synthetic.v3.json');
 const scene=read('site/js/sargaz-integrated-scene.js');
 const routes=layout.material_and_process_routes;
 const ids=new Set();
 for(const route of routes){
  assert.ok(route.id&&!ids.has(route.id),'route IDs must be unique: '+route.id);ids.add(route.id);
  assert.ok(route.from&&route.to,'route endpoints must be explicit: '+route.id);
  assert.ok(scene.includes("'"+route.id+"'"),'route must be present in canonical scene: '+route.id);
  if(['SLURRY_PIPE','CONCENTRATE_PIPE','UNDERFLOW_PIPE','TAILINGS_PIPE','RECLAIM_WATER_PIPE','PROCESS_WATER_PIPE','REAGENT_DOSING_PIPE'].includes(route.type))
   assert.ok(scene.includes("makeProcessPipe('"+route.id+"'"),'fluid route must be represented by a pipe, not a conveyor: '+route.id);
  else assert.ok(scene.includes("makeConveyor('"+route.id+"'"),'dry material route must be represented by a conveyor: '+route.id);
 }
});

test('the canonical scene uses the new zone positions, routes and extended site extents',()=>{
 const scene=read('site/js/sargaz-integrated-scene.js');
 assert.match(scene,/makeScreen\('VIB-SCREEN-01',76,-11,0\)/);
 assert.match(scene,/makeScreen\('VIB-SCREEN-02',76,11,1\)/);
 assert.match(scene,/makeConditioning\('COND-TANK-CU',[^\n]*210,-32\)/);
 assert.match(scene,/makeFlotation\('FLOT-CU',[^\n]*244,-32/);
 assert.match(scene,/makeThickener\('CU-THICKENER',[^\n]*310,-44/);
 assert.match(scene,/makeFilterPress\('FILTER-PRESS-CU',[^\n]*330,-72/);
 assert.match(scene,/makeTank\('WATER-TANK-01',[^\n]*420,-32/);
 assert.match(scene,/tail\.position\.set\(470,0,0\)/);
 assert.match(scene,/patch\(145,0,730,270\)/);
 assert.match(scene,/GridHelper\(720,144/);
 assert.match(scene,/overview:\{p:\[150,650,930\]/);
 assert.match(scene,/function makeProcessPipe\(id,name,pts,r,material\)/);
 assert.match(scene,/groupPosition:worldPosition\.toArray\(\)/);
 assert.doesNotMatch(scene,/makeSupportedPipe\(world,/);
});

test('reclaim water manifold and product-water bypasses are versioned in the layout manifest',()=>{
 const layout=json('site/data/spatial-layout.synthetic.v3.json');
 const routes=layout.material_and_process_routes;
 assert.ok(routes.some(x=>x.id==='PIPE-RECLAIM-WATER-HEADER'&&x.from==='TAIL-THICKENER'&&x.to==='RECLAIM-HEADER'));
 assert.ok(routes.some(x=>x.id==='PIPE-RECLAIM-WATER'&&x.from==='RECLAIM-HEADER'&&x.to==='WATER-TANK-01'));
 assert.ok(routes.some(x=>x.id==='PIPE-RECLAIM-WATER-02'&&x.from==='RECLAIM-HEADER'&&x.to==='WATER-TANK-02'));
 assert.ok(layout.route_clearance_actions.some(x=>x.route_id==='PIPE-PROCESS-WATER-CU'&&x.status==='IMPLEMENTED_CONCEPTUAL'));
 assert.ok(layout.route_clearance_actions.some(x=>x.route_id==='PIPE-PROCESS-WATER-ZN'&&x.status==='IMPLEMENTED_CONCEPTUAL'));
});
test('haul road is a separately identified route with a sampled centerline',()=>{
 const layout=json('site/data/spatial-layout.synthetic.v3.json');
 const scene=read('site/js/sargaz-integrated-scene.js');
 assert.deepEqual(layout.haul_routes,[{id:'HAUL-ROAD',type:'MINE_HAUL_ROAD',from:'MINE-PIT',to:'GRIZZLY',status:'CONCEPTUAL_ROUTE_REQUIRES_SURVEY_AND_TRAFFIC_REVIEW'}]);
 assert.match(scene,/parent\?\.userData\?\.id==='HAUL-ROAD'/);
 assert.match(scene,/parent\.userData\.geometryRole='ROAD'/);
 assert.match(scene,/parent\.userData\.routeSamples=Array\.from/);
});
test('locked master asset inventory and the single canonical scene remain intact',()=>{
 const lock=json('site/data/3d-asset-lock.v1.json');
 const baseline=json('site/data/3d-asset-lock.baseline.v1.json');
 assert.equal(lock.asset_lock,baseline.asset_lock);
 assert.ok(lock.assets.length>=baseline.assets.length);
 const scene=read('site/js/sargaz-integrated-scene.js');
 assert.equal((scene.match(/new THREE\.Scene\s*\(/g)||[]).length,1);
 assert.equal((scene.match(/renderer\s*=\s*new THREE\.WebGLRenderer\s*\(/g)||[]).length,2);
 assert.match(scene,/getSceneGeometryAudit,/);
});
