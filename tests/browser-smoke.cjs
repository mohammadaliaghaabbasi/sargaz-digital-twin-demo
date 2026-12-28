const { chromium, devices } = require('playwright');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const errors = [];
  try {
    const desktop = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    desktop.on('pageerror', error => errors.push('desktop: ' + error.message));
    desktop.on('console', message => { if (message.type() === 'error') errors.push('console: ' + message.text()); });
    const home = await desktop.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded' });
    assert.equal(home.status(), 200);
    await desktop.locator('#world').waitFor({ state: 'attached' });
    try {
      await desktop.waitForFunction(() => !!window.SargazSceneAPI && window.SargazSceneAPI.getSnapshot()?.version === 'UWS-03', { timeout: 20000 });
    } catch (error) {
      const diagnostics = await desktop.evaluate(() => ({
        title: document.title,
        body: document.body.innerText.slice(0, 1800),
        canvas: !!document.querySelector('#world'),
        loading: document.querySelector('#loading')?.textContent,
        sceneApi: !!window.SargazSceneAPI,
        sceneScript: [...document.scripts].map(x => x.src).filter(Boolean)
      })).catch(e => ({ evaluateError: e.message }));
      throw new Error('Canonical scene did not become ready: '+error.message+'; browserErrors='+JSON.stringify(errors)+'; diagnostics='+JSON.stringify(diagnostics));
    }
    await desktop.locator('#ws-layout-density').waitFor({ state: 'visible' });
    await desktop.locator('#ws-run-geometry-audit').waitFor({ state: 'visible' });
    const geometryAudit = await desktop.evaluate(() => window.SargazSceneAPI.getSceneGeometryAudit());
    assert.ok(geometryAudit.summary.registeredGroups > 0, 'geometry audit must inspect registered scene groups');
    assert.equal(geometryAudit.coordinateBasis, 'LOCAL_CONCEPTUAL_SCENE_UNITS_NOT_SURVEYED_METRES');
    assert.equal(geometryAudit.candidateMethod, 'ROUTE_SEGMENT_AABB_V1');
    assert.equal(geometryAudit.layoutRevision, 'SARGAZ-CONCEPT-LAYOUT-003');
    const hasBodyCandidate = (a,b) => geometryAudit.potentialOverlaps.some(x => [x.a,x.b].sort().join('|') === [a,b].sort().join('|') && x.contactLocation === 'ALONG_ROUTE_BODY');
    for (const [asset,route] of [
      ['CU-STOCK','PIPE-PROCESS-WATER-CU'],
      ['ZN-STOCK','PIPE-PROCESS-WATER-ZN'],
      ['FILTER-PRESS-TAIL','PIPE-RECLAIM-WATER'],
      ['FILTER-PRESS-TAIL','PIPE-RECLAIM-WATER-02']
    ]) assert.equal(hasBodyCandidate(asset,route), false, 'revised water route must clear storage/dewatering equipment: '+asset+' / '+route);
    assert.ok(hasBodyCandidate('HAUL-ROAD','ROM-PILE'), 'the small unresolved haul-road/ROM envelope candidate must remain visible for review');
    assert.ok(geometryAudit.objects.every(x => x.dimensions.every(v => Number.isFinite(v) && v >= 0)), 'rendered world bounds must have finite nonnegative dimensions');
    const byId = Object.fromEntries(geometryAudit.objects.map(x => [x.id, x]));
    assert.equal(byId['HAUL-ROAD']?.geometryRole, 'ROAD', 'haul road must be treated as a sampled route');
    assert.equal(byId['MINE-PIT']?.geometryRole, 'EQUIPMENT_OR_ASSEMBLY', 'mine pit must remain an equipment/terrain assembly');
    assert.ok(byId['HAUL-ROAD']?.routeSampleCount >= 2, 'haul road must expose route centerline samples');
    for (const [id, expected] of Object.entries({
      'ROM-PILE':[0,0,0], 'GRIZZLY':[22,0,0], 'JAW-CRUSHER':[48,0,0],
      'VIB-SCREEN-01':[76,0,-11], 'VIB-SCREEN-02':[76,0,11], 'CONE-CRUSHER':[104,0,0],
      'FINE-ORE-BIN':[130,0,0], 'BALL-MILL':[160,0,0], 'CYCLONE-BANK':[180,0,-30],
      'COND-TANK-CU':[210,0,-32], 'FLOT-CU':[244,0,-32], 'COND-TANK-ZN':[210,0,32], 'FLOT-ZN':[244,0,32],
      'REAGENT-STATION':[210,0,78], 'REAGENT-HEADER':[220,0,78], 'RECLAIM-HEADER':[370,0,12],
      'CU-THICKENER':[310,0,-44], 'ZN-THICKENER':[310,0,44], 'TAIL-THICKENER':[350,0,0],
      'FILTER-PRESS-CU':[330,0,-72], 'FILTER-PRESS-ZN':[330,0,72], 'FILTER-PRESS-TAIL':[390,0,0],
      'WATER-TANK-01':[420,0,-32], 'WATER-TANK-02':[420,0,32], 'CU-STOCK':[405,0,-100],
      'ZN-STOCK':[405,0,100], 'TAILINGS-STACK':[470,0,0]
    })) {
      assert.ok(byId[id], 'spatially positioned scene group missing: '+id);
      assert.ok(expected.every((v,i)=>Math.abs(byId[id].groupPosition[i]-v)<1e-6), 'unexpected group position: '+id);
    }
    for (const id of ['BELT-ROM-CR','BELT-GRIZZLY-CRUSHER','BELT-CR-SCREEN','BELT-SCREEN-CONE','BELT-CONE-BIN','BELT-FEED-MILL','BELT-MILL-CU','BELT-MILL-ZN','PIPE-MILL-CYCLONE','PIPE-CU-FLOT','PIPE-ZN-FLOT','PIPE-CU-CONC','PIPE-CU-THICKENER-FILTER','PIPE-ZN-CONC','PIPE-ZN-THICKENER-FILTER','PIPE-CU-TAIL','PIPE-ZN-TAIL','PIPE-TAIL-FILTER','PIPE-RECLAIM-WATER-HEADER','PIPE-RECLAIM-WATER','PIPE-RECLAIM-WATER-02','PIPE-PROCESS-WATER-CU','PIPE-PROCESS-WATER-ZN','PIPE-REAGENT-HEADER','PIPE-REAGENT-CU','PIPE-REAGENT-ZN','BELT-TAILINGS-STACK','BELT-CU-FILTER-STOCK','BELT-ZN-FILTER-STOCK']) {
      assert.ok(byId[id], 'registered process route missing from the canonical scene: '+id);
      assert.ok(byId[id].routeSampleCount >= 2, 'registered process route must expose centerline samples: '+id);
      assert.ok(Array.isArray(byId[id].routeStart) && Array.isArray(byId[id].routeEnd), 'registered process route must expose start/end coordinates: '+id);
      if (id.startsWith('PIPE-') || id === 'BELT-MILL-CU' || id === 'BELT-MILL-ZN') assert.equal(byId[id].geometryRole, 'PIPE', 'fluid route must be rendered as a pipe: '+id);
      else assert.equal(byId[id].geometryRole, 'CONVEYOR', 'dry material route must be rendered as a conveyor: '+id);
    }
    assert.equal(new Set(geometryAudit.objects.map(x => x.id)).size, geometryAudit.objects.length, 'geometry audit object IDs must be unique');
    await desktop.locator('#ws-run-geometry-audit').click();
    await desktop.waitForFunction(() => document.querySelector('#ws-geometry-audit-result')?.textContent.includes('گروه‌های دارای هندسه'));
    const spatialClassification = await desktop.evaluate(() => window.SargazSceneAPI.getSceneGeometryAudit().summary);
    assert.equal(spatialClassification.registeredGroups, 88, 'runtime spatial audit must cover every master group');
    assert.equal(spatialClassification.groupsWithoutRenderedBounds, 0, 'every master group must have rendered bounds');
    assert.equal(spatialClassification.syntheticAssetAdjacencies + spatialClassification.mineContainmentCandidates + spatialClassification.syntheticRouteEndpoints + spatialClassification.syntheticJunctions + spatialClassification.unresolvedCandidates, spatialClassification.potentialAabbOverlaps, 'every AABB candidate must have an explicit classification');
    assert.ok(spatialClassification.unresolvedCandidates >= 1, 'unresolved clearance candidates must remain visible instead of being silently cleared');
    assert.equal(spatialClassification.mineContainmentCandidates, 2, 'only fully enclosed mine assets may be classified as containment');
    assert.equal(spatialClassification.mineEnvelopeOverlapCandidates, 6, 'partial mine-envelope overlaps must remain explicit geotechnical review items');
    assert.equal(spatialClassification.routeBodyClearanceCandidates, 1, 'the haul-road and ROM-stockpile body-clearance issue must remain unresolved');
    assert.equal(spatialClassification.syntheticAssetAdjacencies, 2, 'two equipment adjacency candidates must resolve to explicit conceptual routes');
    assert.equal(spatialClassification.syntheticRouteEndpoints, 47, 'all route-to-asset endpoint contacts must resolve to conceptual route bindings');
    assert.equal(spatialClassification.syntheticJunctions, 11, 'all shared route endpoints must resolve to explicit conceptual junction assets');
    assert.equal(spatialClassification.unresolvedCandidates, 7, 'six partial mine-envelope overlaps plus one route-body clearance issue must remain unresolved');
    console.log('SCENE_AABB_CLASSIFICATION_JSON '+JSON.stringify(spatialClassification));
    assert.equal(await desktop.locator('[data-equipment-view="scene"]').getAttribute('aria-selected'), 'true', 'complete scene inventory must be the default workspace view');
    assert.equal(await desktop.locator('[data-equipment-view-panel="scene"]').isVisible(), true, 'all scene components must be immediately visible to the user');
    assert.ok(await desktop.locator('#ws-master-scene-list [data-master-scene-id]').count() >= 80, 'default scene inventory must expose the full master scene');
    await desktop.locator('[data-equipment-view="assets"]').click();
    assert.match(await desktop.locator('#ws-equipment-count').textContent(), /از ۴ تجهیز/, 'canonical engineering equipment inventory count must be visible');
    await desktop.locator('#ws-equipment-search').fill('ML-01');
    assert.equal(await desktop.locator('#ws-equipment-list [data-eid]').count(), 1, 'equipment search must filter by stable equipment ID');
    await desktop.locator('#ws-equipment-list [data-eid="ML-01"]').click();
    assert.equal(await desktop.locator('#ws-equipment-list [data-eid="ML-01"]').getAttribute('aria-pressed'), 'true', 'selecting an equipment card must mark it selected');
    assert.match(await desktop.locator('#ws-equipment-selection-summary').textContent(), /ML-01/, 'selection guidance must identify the active equipment');
    await desktop.locator('#ws-equipment-search').fill('');
    await desktop.locator('#ws-equipment-filter').selectOption('mill');
    assert.equal(await desktop.locator('#ws-equipment-list [data-eid]').count(), 1, 'equipment category filter must isolate the selected class');
    await desktop.locator('#ws-equipment-filter').selectOption('all');
    await desktop.locator('[data-equipment-view="spatial"]').click();
    assert.equal(await desktop.locator('[data-equipment-view-panel="spatial"]').isVisible(), true, 'spatial objects must have a separate workspace view');
    assert.equal(await desktop.locator('[data-equipment-view-panel="assets"]').isVisible(), false, 'equipment view must be hidden when spatial objects are active');
    await desktop.locator('[data-equipment-view="connections"]').click();
    assert.equal(await desktop.locator('[data-equipment-view-panel="connections"]').isVisible(), true, 'process connections must have a separate workspace view');
    await desktop.locator('[data-equipment-view="scene"]').click();
    assert.equal(await desktop.locator('[data-equipment-view-panel="scene"]').isVisible(), true, 'complete master scene registry must have its own view');
    const routeBindingAudit = await desktop.evaluate(() => { const inventory=window.SargazSceneAPI.getMasterSceneInventory(); const routes=inventory.filter(x=>['PIPE','CONVEYOR','ROAD'].includes(x.geometryRole)); const bindings=window.SargazAssetRegistry.sceneRouteBindings(); const ids=new Set(inventory.map(x=>x.id)); const ports=bindings.flatMap(b=>[b.fromPortId,b.toPortId]); return {routeCount:routes.length,bindingCount:bindings.length,uniqueRouteIds:new Set(bindings.map(b=>b.id)).size,portCount:ports.length,uniquePortIds:new Set(ports).size,missingPorts:ports.filter(x=>!x),missingRoutes:routes.filter(x=>!bindings.some(b=>b.id===x.id)).map(x=>x.id),invalidEndpoints:bindings.filter(b=>(!ids.has(b.fromAssetId)&&!String(b.fromAssetId).startsWith('EXTERNAL-'))||(!ids.has(b.toAssetId)&&!String(b.toAssetId).startsWith('EXTERNAL-'))).map(b=>b.id),unverified:bindings.filter(b=>b.verificationStatus!=='UNVERIFIED_NOT_CANONICAL').length}; });
    assert.equal(routeBindingAudit.routeCount, 32, 'all route geometries must be recognized');
    assert.equal(routeBindingAudit.bindingCount, 32, 'every route must have an explicit conceptual port binding');
    assert.equal(routeBindingAudit.uniqueRouteIds, 32, 'route binding IDs must be unique');
    assert.equal(routeBindingAudit.portCount, 64, 'every route must expose source and destination port IDs');
    assert.equal(routeBindingAudit.uniquePortIds, 64, 'route port IDs must be unique');
    assert.equal(routeBindingAudit.missingPorts.length, 0, 'route port IDs must never be empty');
    assert.equal(routeBindingAudit.missingRoutes.length, 0, 'no route geometry may be missing a binding');
    assert.equal(routeBindingAudit.invalidEndpoints.length, 0, 'route endpoints must resolve to known scene assets or explicit external nodes');
    assert.equal(routeBindingAudit.unverified, 0, 'all conceptual bindings must remain explicitly unverified');
    console.log('MASTER_SCENE_ROUTE_BINDING_COVERAGE_JSON '+JSON.stringify(routeBindingAudit));
    const childSearchTerm = await desktop.evaluate(() => window.SargazAssetRegistry.sceneParts('PIPE-MILL-CYCLONE')[0]?.name);
    assert.ok(childSearchTerm, 'route must expose at least one visual child for global search');
    await desktop.locator('#ws-master-scene-search').fill(childSearchTerm);
    assert.ok(await desktop.locator('[data-master-scene-id="PIPE-MILL-CYCLONE"]').count()===1, 'global scene search must find parent groups by child component name');
    await desktop.locator('#ws-master-scene-search').fill('PIPE-MILL-CYCLONE');
    const masterScene = await desktop.evaluate(() => {
      const inventory = window.SargazAssetRegistry.sceneInventory();
      const pipe = window.SargazAssetRegistry.getSceneAsset('PIPE-MILL-CYCLONE');
      const allParts = inventory.flatMap(item => window.SargazAssetRegistry.sceneParts(item.id));
      const parts = pipe.parts.map(part => part.id);
      return { count:inventory.length, uniqueIds:new Set(inventory.map(x=>x.id)).size, partCount:inventory.reduce((n,x)=>n+x.partCount,0), allPartCount:allParts.length, uniqueAllPartIds:new Set(allParts.map(part=>part.id)).size, invalidPartOwners:allParts.filter(part=>!part.id.startsWith(part.ownerId+'::')).length, uniquePartIds:new Set(parts).size, pipe };
    });
    assert.ok(masterScene.count >= 80, 'all master scene groups must be exposed in the identity registry');
    assert.equal(masterScene.uniqueIds, masterScene.count, 'master scene group IDs must be unique');
    assert.ok(masterScene.partCount > 0 && masterScene.uniquePartIds === masterScene.pipe.parts.length, 'selected visual subcomponents must receive stable owner-scoped part IDs');
    assert.equal(masterScene.allPartCount, masterScene.partCount, 'every registered master scene mesh must be present in the child-part inventory');
    assert.equal(masterScene.uniqueAllPartIds, masterScene.allPartCount, 'every visual child must have a unique owner-scoped ID across the entire scene');
    assert.equal(masterScene.invalidPartOwners, 0, 'every visual child ID must encode its exact owner');
    console.log('MASTER_SCENE_IDENTITY_COVERAGE_JSON '+JSON.stringify({groups:masterScene.count,visualParts:masterScene.allPartCount,uniqueGroupIds:masterScene.uniqueIds,uniquePartIds:masterScene.uniqueAllPartIds,invalidPartOwners:masterScene.invalidPartOwners}));
    assert.equal(masterScene.pipe.id, 'PIPE-MILL-CYCLONE');
    assert.ok(masterScene.pipe.parts.length > 0, 'route geometry must expose its child visual components');
    await desktop.locator('#ws-master-scene-search').fill('PIPE-MILL-CYCLONE');
    await desktop.locator('[data-master-scene-id="PIPE-MILL-CYCLONE"]').scrollIntoViewIfNeeded();
    await desktop.locator('[data-master-scene-id="PIPE-MILL-CYCLONE"]').click();
    assert.match(await desktop.locator('#ws-master-scene-selection').textContent(), /PIPE-MILL-CYCLONE/);
    const routeInspectorText = await desktop.locator('#ws-master-scene-metadata').textContent();
    assert.match(routeInspectorText, /BALL-MILL/);
    assert.match(routeInspectorText, /CYCLONE-BANK/);
    assert.match(routeInspectorText, /SLURRY/);
    assert.match(routeInspectorText, /UNVERIFIED_NOT_CANONICAL/);
    const beforeTransform = await desktop.evaluate(() => window.SargazSceneAPI.getMasterSceneAsset('PIPE-MILL-CYCLONE').position[0]);
    await desktop.locator('#ws-master-x').fill(String(beforeTransform + 1.25));
    await desktop.locator('#ws-master-save').click();
    await desktop.waitForFunction(() => window.SargazProjectStore.load().sceneOverrides.some(x=>x.id==='PIPE-MILL-CYCLONE'));
    const afterTransform = await desktop.evaluate(() => ({ position:window.SargazSceneAPI.getMasterSceneAsset('PIPE-MILL-CYCLONE').position[0], snapshot:window.SargazProjectStore.modelSnapshot?.(window.SargazProjectStore.load()) }));
    assert.ok(Math.abs(afterTransform.position-(beforeTransform+1.25))<1e-6, 'saved master geometry transform must update the rendered scene');
    assert.ok(await desktop.locator('#ws-master-part-list .master-part-row').count()>0, 'selected group must expose its child-part inventory');
    await desktop.evaluate(() => { window.__lastScenePartSelection = null; window.addEventListener('sargaz:scene-part-selection', e => { window.__lastScenePartSelection = e.detail; }, { once: true }); });
    const firstVisualPart = desktop.locator('#ws-master-part-list .master-part-row').first();
    const firstVisualPartId = await firstVisualPart.getAttribute('data-master-part-id');
    assert.ok(firstVisualPartId, 'visual child rows must carry an owner-scoped part ID');
    await firstVisualPart.click();
    await desktop.waitForFunction(id => document.querySelector('#selection')?.textContent.includes(id), firstVisualPartId);
    const childSelection = await desktop.evaluate(() => window.__lastScenePartSelection);
    assert.equal(childSelection?.ownerId, 'PIPE-MILL-CYCLONE', 'selected visual child must resolve to its canonical owner');
    assert.equal(childSelection?.editable, false, 'visual child inspection must not imply independent geometry editing');
    assert.match(await desktop.locator('[data-master-part-id="'+firstVisualPartId+'"]').getAttribute('class'), /selected/, 'inspector must keep the exact visual child selected');
    const canvasTarget = await desktop.evaluate(() => window.SargazSceneAPI.getCanvasMasterPartPickTarget());
    assert.ok(canvasTarget?.ownerId&&canvasTarget?.partId, 'a visible master scene child must be available under the canvas sample points');
    await desktop.evaluate(() => { window.__lastCanvasPartSelection = null; window.addEventListener('sargaz:scene-part-selection', e => { window.__lastCanvasPartSelection = e.detail; }, { once: true }); });
    await desktop.evaluate(target => { const canvas=document.getElementById(target.canvasId)||document.querySelector('canvas'); const base={bubbles:true,cancelable:true,pointerId:1,pointerType:'mouse',isPrimary:true,clientX:target.x,clientY:target.y,button:0,buttons:1}; canvas.dispatchEvent(new PointerEvent('pointerdown',base)); canvas.dispatchEvent(new PointerEvent('pointerup',{...base,buttons:0})); }, canvasTarget);
    await desktop.waitForFunction(target => window.__lastCanvasPartSelection?.ownerId===target.ownerId&&window.__lastCanvasPartSelection?.partId===target.partId, canvasTarget);
    const canvasPartSelection = await desktop.evaluate(() => window.__lastCanvasPartSelection);
    assert.equal(canvasPartSelection?.ownerId, canvasTarget.ownerId, 'canvas picking must resolve the exact child owner');
    assert.equal(canvasPartSelection?.partId, canvasTarget.partId, 'canvas picking must resolve the exact visual child, not only its parent');
    await desktop.locator('[data-master-scene-id="PIPE-MILL-CYCLONE"]').click();

    await desktop.locator('#ws-master-reset').click();
    await desktop.waitForFunction(() => !window.SargazProjectStore.load().sceneOverrides.some(x=>x.id==='PIPE-MILL-CYCLONE'));
    const restoredTransform = await desktop.evaluate(() => window.SargazSceneAPI.getMasterSceneAsset('PIPE-MILL-CYCLONE').position[0]);
    assert.ok(Math.abs(restoredTransform-beforeTransform)<1e-6, 'reset must restore the immutable master scene transform');
    await desktop.locator('[data-equipment-view="assets"]').click();
    assert.equal(await desktop.locator('[data-equipment-view-panel="assets"]').isVisible(), true, 'equipment view must return without losing its contents');
    const firstEquipmentCard = desktop.locator('[data-workspace-panel="equipment"] .ws-card').first();
    await desktop.locator('#ws-layout-density').click();
    assert.equal(await firstEquipmentCard.evaluate(el => el.classList.contains('is-collapsed')), true, 'compact mode must collapse workspace cards without removing them');
    assert.equal(await firstEquipmentCard.locator('.ws-card-toggle').getAttribute('aria-expanded'), 'false');
    await firstEquipmentCard.locator('.ws-card-toggle').click();
    assert.equal(await firstEquipmentCard.evaluate(el => el.classList.contains('is-collapsed')), false, 'a collapsed card must reopen independently');
    await desktop.locator('#ws-layout-density').click();
    assert.equal(await firstEquipmentCard.evaluate(el => el.classList.contains('is-collapsed')), false, 'full mode must restore all workspace cards');
    const canonical = await desktop.evaluate(() => {
      const p = window.SargazProjectStore.load();
      return { schemaVersion: p.schemaVersion, domainCount: Object.keys(p.domains || {}).length, equipmentCount: p.equipment.length, siteStatus: p.domains?.site?.status, processStatus: p.domains?.process?.status };
    });
    assert.equal(canonical.schemaVersion, 2, 'canonical project schema v2 must load');
    assert.equal(canonical.domainCount, 22, 'all 22 capability domains must exist in the shared project');
    assert.equal(canonical.siteStatus, 'DATA_GATED');
    assert.equal(canonical.processStatus, 'PARTIAL');
    const registry = await desktop.evaluate(() => ({
      available: !!window.SargazAssetRegistry,
      audit: window.SargazAssetRegistry?.audit(),
      records: window.SargazAssetRegistry?.list().map(x => ({ id:x.id, recordType:x.recordType }))
    }));
    assert.equal(registry.available, true, 'unified asset registry must load before the workspace');
    assert.equal(registry.audit.valid, true, 'seed model must have no cross-collection ID collision or invalid process endpoint');
    assert.equal(registry.audit.counts.equipment, canonical.equipmentCount);
    assert.equal(registry.records.length, registry.audit.total);
    const integrityChecks = await desktop.evaluate(() => {
      const base = window.SargazProjectStore.load();
      const changed = JSON.parse(JSON.stringify(base));
      changed.equipment[0].capacity += 10;
      const impact = window.SargazIntegrityEngine.changedDomains(base, changed);
      const invalid = JSON.parse(JSON.stringify(base));
      invalid.links[0].rate = 9999;
      invalid.dataCatalog.push({ id:'TEST-GEOLOGY-UNBOUND', domain:'geology', key:'geology.test.grade', field:'cu_grade', value:2.1, unit:'%', dataStatus:'ASSUMED', applyToModel:false });
      const report = window.SargazIntegrityEngine.analyze(invalid);
      return { impact:impact.affected, codes:report.warnings.map(x=>x.code), coverage:report.coverage };
    });
    assert.ok(integrityChecks.impact.includes('assets') && integrityChecks.impact.includes('process') && integrityChecks.impact.includes('simulation'), 'equipment edits must propagate impact across dependent domains');
    assert.ok(integrityChecks.codes.includes('STREAM_EXCEEDS_EQUIPMENT'), 'flow above downstream capacity must be flagged');
    assert.ok(integrityChecks.codes.includes('DOMAIN_DATA_NOT_CONSUMED'), 'stored-only domain data must be explicitly flagged');
    assert.equal(integrityChecks.coverage.domains, 22, 'integrity engine must inspect all 22 domains');
    assert.ok(integrityChecks.coverage.storedOnlyDomains > 0, 'unimplemented domain adapters must remain explicit');
    const graph = await desktop.evaluate(() => {
      const p = window.SargazProjectStore.load();
      return { nodes: p.domains.process.nodes, edges: p.domains.process.edges, equipment: p.equipment, links: p.links };
    });
    assert.equal(graph.nodes.length, graph.equipment.length, 'process nodes must project the canonical equipment registry');
    assert.equal(graph.edges.length, graph.links.length, 'process edges must project canonical project links');
    assert.deepEqual(graph.nodes.map(n => n.equipmentRef).sort(), graph.equipment.map(e => e.id).sort());
    const provenance = await desktop.evaluate(() => {
      const row = window.SargazProjectStore.registerDataRecord({
        key: 'browser.acceptance.synthetic.parameter', value: 12.5, unit: 't/h',
        dataStatus: 'SYNTHETIC', sourceType: 'BROWSER_ACCEPTANCE', notes: 'Test fixture only'
      });
      return { row, count: window.SargazProjectStore.getDataCatalog().length };
    });
    assert.equal(provenance.row.dataStatus, 'SYNTHETIC');
    assert.equal(provenance.row.unit, 't/h');
    assert.equal(provenance.count, 1);
    const invalidMeasured = await desktop.evaluate(() => {
      try { window.SargazProjectStore.registerDataRecord({ key:'bad.measurement', value:1, unit:'t/h', dataStatus:'MEASURED' }); return false; }
      catch { return true; }
    });
    assert.equal(invalidMeasured, true, 'measured records must require source and timestamp');
    await desktop.locator('[data-workspace-tab="data"]').click();
    await desktop.locator('#ws-integrity-panel').waitFor({ state: 'visible' });
    await desktop.waitForFunction(() => document.querySelector('#ws-asset-registry-summary')?.textContent.includes('تجهیزات'));
    assert.match(await desktop.locator('#ws-asset-registry-summary').innerText(), /رکوردهای حوزه‌ای/);
    assert.match(await desktop.locator('#ws-asset-registry-summary').innerText(), /اجرای ناسازگار/);
    assert.match(await desktop.locator('#ws-asset-registry-list').innerText(), /CR-01/);
    assert.match(await desktop.locator('#ws-integrity-summary').innerText(), /Revision/);
    await desktop.waitForFunction(() => document.querySelector('#ws-eer-summary')?.textContent.includes('قرارداد'));
    assert.match(await desktop.locator('#ws-eer-summary').innerText(), /پورت‌ها/);
    assert.match(await desktop.locator('#ws-eer-elements').innerText(), /EQUIPMENT · CR-01/);
    await desktop.locator('#ws-eer-elements [data-eer-id="CR-01"][data-eer-type="EQUIPMENT"]').click();
    assert.match(await desktop.locator('#ws-eer-detail').innerText(), /مسیر ارتباط: تجهیز CR-01/);
    await desktop.locator('[data-workspace-tab="data"]').click();
    assert.match(await desktop.locator('#ws-integrity-history').textContent(), /CHANGE-/, 'the impact ledger must expose revisioned changes');
    assert.match(await desktop.locator('#ws-integrity-warnings').innerText(), /محدودیت داده مصنوعی/);
    await desktop.locator('#ws-data-entity').fill('CR-01');
    await desktop.locator('#ws-data-field').fill('capacity');
    await desktop.locator('#ws-data-key').fill('process.CR-01.capacity.owner-test');
    await desktop.locator('#ws-data-status').selectOption('ASSUMED');
    await desktop.locator('#ws-data-value').fill('123');
    await desktop.locator('#ws-data-unit').fill('t/h');
    await desktop.locator('#ws-data-source-ref').fill('browser acceptance fixture');
    await desktop.locator('#ws-data-quality').fill('ENGINEERING_REVIEWED');
    await desktop.locator('#ws-data-uncertainty').fill('1.5');
    await desktop.locator('#ws-data-uncertainty-unit').fill('%');
    await desktop.locator('#ws-data-apply').check();
    await desktop.locator('#ws-data-save').click();
    await desktop.waitForFunction(() => window.SargazProjectStore.load().equipment.find(x => x.id === 'CR-01')?.capacity === 123);
    const boundRecord = await desktop.evaluate(() => window.SargazProjectStore.getDataCatalog().find(x => x.entityRef === 'CR-01' && x.field === 'capacity'));
    assert.equal(boundRecord.dataStatus, 'ASSUMED');
    assert.equal(boundRecord.applyToModel, true);
    assert.equal(boundRecord.entityRef, 'CR-01');
    assert.equal(boundRecord.quality, 'ENGINEERING_REVIEWED');
    assert.equal(boundRecord.uncertainty, 1.5);
    assert.equal(await desktop.evaluate(() => window.SargazProjectStore.load().datasetStatus), 'MIXED_UNVALIDATED');
    const templatePromise = desktop.waitForEvent('download');
    await desktop.locator('#ws-data-template').click();
    const templateDownload = await templatePromise;
    assert.match(templateDownload.suggestedFilename(), /sargaz-owner-data-template\.json$/);
    const templateCoverage = await desktop.evaluate(() => window.SargazProjectStore.exportDataTemplate().records);
    assert.ok(templateCoverage.length >= 22);
    assert.equal(new Set(templateCoverage.map(x => x.domain)).size, 22, 'expert template must cover all 22 domains');

    await desktop.locator('#ws-data-list [data-data-edit]').first().click();
    await desktop.locator('#ws-data-value').fill('124');
    await desktop.locator('#ws-data-save').click();
    await desktop.waitForFunction(() => window.SargazProjectStore.load().equipment.find(x => x.id === 'CR-01')?.capacity === 124);
    assert.equal(await desktop.evaluate(() => window.SargazProjectStore.getDataCatalog().find(x => x.entityRef === 'CR-01' && x.field === 'capacity')?.value), 124);
    const revisionAudit = await desktop.evaluate(() => window.SargazProjectStore.getDataCatalog().find(x => x.entityRef === 'CR-01' && x.field === 'capacity'));
    assert.equal(revisionAudit.recordRevision, 2);
    assert.equal(revisionAudit.revisions.length, 1, 'data edits must retain a prior record snapshot');

    const dataCsvPromise = desktop.waitForEvent('download');
    await desktop.locator('#ws-data-export').click();
    const dataCsvDownload = await dataCsvPromise;
    assert.match(dataCsvDownload.suggestedFilename(), /sargaz-engineering-data\.csv$/);
    await desktop.locator('#ws-data-csv-file').setInputFiles({
      name: 'expert-data.csv', mimeType: 'text/csv',
      buffer: Buffer.from('\uFEFFdomain,entityRef,field,key,value,unit,dataStatus,sourceType,sourceRef,applyToModel,notes\nprocess,STREAM-TEST,solids_rate,process.STREAM-TEST.solids_rate,75,t/h,ASSUMED,OWNER_DATA,owner-sheet-7,false,imported by test')
    });
    await desktop.waitForFunction(() => window.SargazProjectStore.getDataCatalog().some(x => x.key === 'process.STREAM-TEST.solids_rate'));
    assert.equal(await desktop.evaluate(() => window.SargazProjectStore.getDataCatalog().find(x => x.key === 'process.STREAM-TEST.solids_rate')?.value), 75);
    await desktop.locator('#ws-data-json-file').setInputFiles({
      name: 'survey-data.json', mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({ records: [{
        domain: 'site', entityRef: 'SURVEY-TEST', field: 'control_points',
        key: 'site.SURVEY-TEST.control_points',
        value: { crs: 'EPSG:TEST', points: [{ id: 'CP-01', x: 10, y: 20, z: 30 }] },
        unit: 'json', dataStatus: 'MEASURED', sourceType: 'OWNER_SURVEY',
        sourceRef: 'survey-test-report', measuredAt: '2026-01-01T10:00:00+03:30',
        quality: 'PENDING_REVIEW', applyToModel: false
      }] }))
    });
    await desktop.waitForFunction(() => window.SargazProjectStore.getDataCatalog().some(x => x.key === 'site.SURVEY-TEST.control_points'));
    assert.equal(await desktop.evaluate(() => window.SargazProjectStore.getDataCatalog().find(x => x.key === 'site.SURVEY-TEST.control_points')?.value.points[0].z), 30);
    assert.equal(await desktop.evaluate(() => window.SargazProjectStore.load().domains.site.records.find(x => x.key === 'site.SURVEY-TEST.control_points')?.value.points[0].z), 30, 'site data must be projected into the canonical site domain');
    const jsonDataPromise = desktop.waitForEvent('download');
    await desktop.locator('#ws-data-export-json').click();
    const jsonDataDownload = await jsonDataPromise;
    assert.match(jsonDataDownload.suggestedFilename(), /sargaz-engineering-data-revision-.*\.json$/);




    await desktop.waitForFunction(() => document.querySelector('#ws-revision')?.textContent.includes('نسخه پروژه'), { timeout: 10000 });
    // UWS-03: the 3D viewport remains fixed while tools/results change; the document itself does not scroll.
    const fixedLayout = await desktop.evaluate(() => {
      const scene = document.querySelector('.scene-card').getBoundingClientRect();
      const panel = document.querySelector('.workspace').getBoundingClientRect();
      const rail = document.querySelector('.tool-rail').getBoundingClientRect();
      return {
        viewportHeight: window.innerHeight,
        documentHeight: document.documentElement.scrollHeight,
        sceneHeight: scene.height,
        sceneTop: scene.top,
        panelHeight: panel.height,
        railHeight: rail.height,
        resultsPresent: !!document.querySelector('#results-drawer #ws-test-result')
      };
    });
    assert.ok(fixedLayout.documentHeight <= fixedLayout.viewportHeight + 2, 'desktop page must not scroll: ' + JSON.stringify(fixedLayout));
    assert.ok(fixedLayout.sceneHeight > 400, 'main 3D viewport must remain large and visible: ' + JSON.stringify(fixedLayout));
    assert.ok(fixedLayout.panelHeight > 500 && fixedLayout.railHeight > 500, 'side panel and vertical tool rail must fill the workspace: ' + JSON.stringify(fixedLayout));
    assert.equal(fixedLayout.resultsPresent, true, 'test results must live in the bottom results drawer');
    const before = await desktop.evaluate(() => window.SargazSceneAPI.getSnapshot());
    assert.ok(before.sceneObjectCount > 0);
    assert.equal(await desktop.evaluate(() => window.SargazSceneAPI.selectEquipment('CR-01')), true);
    await desktop.evaluate(() => window.SargazSceneAPI.setLayerVisibility('mine', false));
    await desktop.evaluate(() => window.SargazSceneAPI.setLayerVisibility('all', true));
    await desktop.locator('#results-details > summary').click();
    await desktop.locator('.reference-drawer > summary').click();
    await desktop.locator('#publicFacts .public-fact').first().waitFor({ state: 'visible', timeout: 15000 });
    assert.ok(await desktop.locator('#publicFacts .public-fact').count() >= 5);
    assert.match(await desktop.locator('#publicFacts').innerText(), /20,000 t\/y Cu/);

    // Direct add, placement confirmation, edit and delete all target the master scene.
    await desktop.locator('[data-workspace-tab="equipment"]').click();
    // The equipment workspace has multiple subviews; explicitly open the add/edit view before using its controls.
    await desktop.locator('[data-equipment-view="assets"]').click();
    await desktop.locator('#ws-new-name').waitFor({ state: 'visible', timeout: 10000 });
    await desktop.locator('#ws-new-name').fill('تجهیز آزمون مرورگر');
    await desktop.locator('#ws-new-capacity').fill('88');
    await desktop.locator('#ws-add').click();
    await desktop.waitForFunction(() => window.SargazSceneAPI.getSnapshot().equipmentCount === 5, { timeout: 10000 });
    const addedId = await desktop.evaluate(() => window.SargazSceneAPI.getSnapshot().selectedEquipmentId);
    assert.ok(addedId);
    assert.equal(await desktop.evaluate(id => window.SargazSceneAPI.commitPlacement(), addedId), true);
    await desktop.locator('#ws-equipment-list').getByText('تجهیز آزمون مرورگر').click();
    await desktop.locator('#ws-edit-capacity').fill('91');
    await desktop.locator('#ws-save-edit').click();
    await desktop.waitForFunction(id => window.SargazProjectStore.load().equipment.find(x => x.id === id)?.capacity === 91, addedId);
    const redoImpact = await desktop.evaluate(() => window.SargazProjectStore.load().lastChange);
    assert.ok(redoImpact?.changed?.some(x => x.startsWith('equipment:')), 'redo must be recorded as an engineering change');
    await desktop.locator('[data-equipment-view="assets"]').click();
    await desktop.locator('.equipment-advanced > summary').click();
    await desktop.locator('[data-equipment-view="assets"]').click();
    if (!(await desktop.locator('.equipment-advanced').evaluate(el=>el.open))) await desktop.locator('.equipment-advanced > summary').click();
    await desktop.locator('#ws-undo').click();
    await desktop.waitForFunction(id => window.SargazProjectStore.load().equipment.find(x => x.id === id)?.capacity === 88, addedId);
    const undoImpact = await desktop.evaluate(() => window.SargazProjectStore.load().lastChange);
    assert.ok(undoImpact?.changed?.some(x => x.startsWith('equipment:')), 'undo must be recorded as an engineering change');
    assert.ok(undoImpact?.affectedDomains?.includes('hseEnvironment'), 'undo impact must propagate through the dependency graph');
    await desktop.locator('#ws-redo').click();
    await desktop.waitForFunction(id => window.SargazProjectStore.load().equipment.find(x => x.id === id)?.capacity === 91, addedId);
    // Visibility is a visual state, independent from operational enablement, and must persist/restore.
    await desktop.locator('#ws-equipment-list').locator('[data-eq-visibility="' + addedId + '"]').click();
    await desktop.waitForFunction(id => { const e=window.SargazProjectStore.load().equipment.find(x=>x.id===id); return e?.visible===false && e?.enabled===true; }, addedId);
    await desktop.locator('#ws-equipment-list').locator('[data-eq-visibility="' + addedId + '"]').click();
    await desktop.waitForFunction(id => window.SargazProjectStore.load().equipment.find(x=>x.id===id)?.visible===true, addedId);
    // Generic mine/plant scene objects share the same working revision, viewport and undo history.
    const sceneCountBeforeObject = await desktop.evaluate(() => window.SargazSceneAPI.getSnapshot().sceneObjectCount);
    await desktop.locator('[data-equipment-view="spatial"]').click();
    await desktop.locator('#ws-object-name').fill('پله آزمایشی معدن');
    await desktop.locator('#ws-object-kind').selectOption('bench');
    await desktop.locator('#ws-object-layer').selectOption('mineTerrain');
    await desktop.locator('#ws-object-status').selectOption('CONCEPTUAL');
    await desktop.locator('#ws-object-x').fill('-220');
    await desktop.locator('#ws-object-y').fill('-4');
    await desktop.locator('#ws-object-z').fill('15');
    await desktop.locator('#ws-object-length').fill('30');
    await desktop.locator('#ws-object-width').fill('12');
    await desktop.locator('#ws-object-height').fill('4');
    await desktop.locator('#ws-object-add').click();
    await desktop.waitForFunction(() => window.SargazProjectStore.getSceneObjects().length === 1);
    const sceneObjectId = await desktop.evaluate(() => window.SargazProjectStore.getSceneObjects()[0].id);
    await desktop.waitForFunction(count => window.SargazSceneAPI.getSnapshot().sceneObjectCount > count, sceneCountBeforeObject);
    await desktop.locator('#ws-scene-object-list').locator('[data-scene-object-select="' + sceneObjectId + '"]').click();
    await desktop.locator('#ws-object-x').fill('-210');
    await desktop.locator('#ws-object-save').click();
    await desktop.waitForFunction(id => window.SargazProjectStore.getSceneObjects().find(x=>x.id===id)?.position.x === -210, sceneObjectId);
    await desktop.locator('#ws-object-duplicate').click();
    await desktop.waitForFunction(() => window.SargazProjectStore.getSceneObjects().length === 2);
    const duplicateSceneObjectId = await desktop.evaluate(id => window.SargazProjectStore.getSceneObjects().find(x=>x.id!==id)?.id, sceneObjectId);
    assert.ok(duplicateSceneObjectId);
    await desktop.locator('#ws-scene-object-list').locator('[data-scene-object-visibility="' + duplicateSceneObjectId + '"]').click();
    await desktop.waitForFunction(id => window.SargazProjectStore.getSceneObjects().find(x=>x.id===id)?.visible === false, duplicateSceneObjectId);
    await desktop.locator('#ws-scene-object-list').locator('[data-scene-object-visibility="' + duplicateSceneObjectId + '"]').click();
    await desktop.waitForFunction(id => window.SargazProjectStore.getSceneObjects().find(x=>x.id===id)?.visible === true, duplicateSceneObjectId);
    await desktop.locator('#ws-scene-object-list').locator('[data-scene-object-select="' + duplicateSceneObjectId + '"]').click();
    desktop.once('dialog', async dialog => { assert.match(dialog.message(), /از مدل کاری حذف/); await dialog.accept(); });
    await desktop.locator('#ws-object-delete').click();
    await desktop.waitForFunction(() => window.SargazProjectStore.getSceneObjects().length === 1);
    desktop.once('dialog', async dialog => { assert.match(dialog.message(), /لایه/); await dialog.accept(); });
    await desktop.locator('#ws-object-clear-layer').click();
    await desktop.waitForFunction(() => window.SargazProjectStore.getSceneObjects().length === 0);
    await desktop.locator('[data-equipment-view="assets"]').click();
    if (!(await desktop.locator('.equipment-advanced').evaluate(el=>el.open))) await desktop.locator('.equipment-advanced > summary').click();
    await desktop.locator('#ws-undo').click();
    await desktop.waitForFunction(() => window.SargazProjectStore.getSceneObjects().length === 1);
    // Each of the six layer controls persists independently in the same project.
    for (const layer of ['mineTerrain','plantEquipment','processConnections','operationalState','geometryDocuments','simulationResults']) {
      const control=desktop.locator('[data-twin-layer="' + layer + '"]');
      await control.click();
      await desktop.waitForFunction(key => window.SargazProjectStore.load().model.layerVisibility[key] === false, layer);
      await control.click();
      await desktop.waitForFunction(key => window.SargazProjectStore.load().model.layerVisibility[key] === true, layer);
    }
    const baselineState = await desktop.evaluate(() => ({ baseline: window.SargazProjectStore.getBaseline(), comparison: window.SargazProjectStore.compareBaseline() }));
    assert.equal(baselineState.baseline.sourceKind, 'INITIAL_SYNTHETIC_TEMPLATE');
    assert.ok(Object.keys(baselineState.baseline.sceneGeometry || {}).length >= 4, 'baseline must capture real bounds from the master scene');
    assert.equal(baselineState.comparison.counts.addedEquipment, 1, 'new equipment must be measured against the immutable reference');
    assert.match(await desktop.locator('#ws-baseline-summary').innerText(), /مدل مرجع|مرجع/);
    await desktop.locator('#ws-baseline-toggle').click();
    const baselineOverlay = await desktop.evaluate(() => window.SargazSceneAPI.showBaselineComparison(true));
    assert.ok(baselineOverlay.workingObjects >= 1, 'working-model additions must be outlined in the master 3D scene');
    await desktop.locator('#ws-baseline-toggle').click();
    await desktop.locator('#ws-equipment-list').locator('[data-eid="' + addedId + '"]').click();
    await desktop.locator('[data-workspace-tab="equipment"]').click();
    await desktop.locator('[data-equipment-view="assets"]').click();
    if (!(await desktop.locator('.equipment-advanced').evaluate(el=>el.open))) await desktop.locator('.equipment-advanced > summary').click();
    await desktop.locator('#ws-equipment-duplicate').click();
    await desktop.waitForFunction(() => window.SargazProjectStore.load().equipment.length === 6);
    const equipmentCopyId = await desktop.evaluate(() => window.SargazSceneAPI.getSnapshot().selectedEquipmentId);
    assert.ok(equipmentCopyId && equipmentCopyId !== addedId);
    desktop.once('dialog', async dialog => { assert.match(dialog.message(), /برای همیشه/); await dialog.accept(); });
    await desktop.locator('[data-workspace-tab="equipment"]').click();
    await desktop.locator('[data-equipment-view="assets"]').click();
    if (!(await desktop.locator('.equipment-advanced').evaluate(el=>el.open))) await desktop.locator('.equipment-advanced > summary').click();
    await desktop.locator('#ws-delete').click();
    await desktop.waitForFunction(() => window.SargazProjectStore.load().equipment.length === 5);
    await desktop.locator('[data-equipment-view="assets"]').click();
    if (!(await desktop.locator('.equipment-advanced').evaluate(el=>el.open))) await desktop.locator('.equipment-advanced > summary').click();
    await desktop.locator('#ws-undo').click();
    await desktop.waitForFunction(id => window.SargazProjectStore.load().equipment.some(x=>x.id===id), equipmentCopyId);
    await desktop.locator('#ws-equipment-list').locator('[data-eid="' + equipmentCopyId + '"]').click();
    desktop.once('dialog', async dialog => { assert.match(dialog.message(), /برای همیشه/); await dialog.accept(); });
    await desktop.locator('[data-workspace-tab="equipment"]').click();
    await desktop.locator('[data-equipment-view="assets"]').click();
    if (!(await desktop.locator('.equipment-advanced').evaluate(el=>el.open))) await desktop.locator('.equipment-advanced > summary').click();
    await desktop.locator('#ws-delete').click();
    await desktop.waitForFunction(() => window.SargazProjectStore.load().equipment.length === 5);
    await desktop.locator('#ws-equipment-list').locator('[data-eid="' + addedId + '"]').click();
    const afterEdit = await desktop.evaluate(() => window.SargazSceneAPI.getSnapshot());
    assert.ok(afterEdit.sceneObjectCount > before.sceneObjectCount);
    await desktop.locator('[data-equipment-view="connections"]').click();
    await desktop.locator('#ws-link-from').selectOption(addedId);
    await desktop.locator('#ws-link-to').selectOption('CR-01');
    await desktop.locator('#ws-connect').click();
    await desktop.waitForFunction(() => window.SargazProjectStore.load().links.length === 4);
    await desktop.locator('#ws-overlay').click();
    const overlayState = await desktop.evaluate(() => window.SargazSceneAPI.showProcessOverlay(true));
    assert.ok(overlayState.drawn >= 1, 'canonical equipment links must render in the master 3D scene');
    assert.equal(overlayState.meaning, 'TOPOLOGY_AND_DECLARED_LINK_LIMITS_ONLY_NOT_SOLVED_STREAM_FLOWS');
    const createdLinkId = await desktop.evaluate(id => window.SargazProjectStore.load().links.find(x=>x.from===id)?.id, addedId);
    assert.ok(createdLinkId, 'new process connection must have a stable ID');
    await desktop.locator('#ws-links').locator('[data-link-select="' + createdLinkId + '"]').click();
    await desktop.waitForFunction(id => document.querySelector('#ws-links').dataset.selectedLinkId === id, createdLinkId);
    await desktop.waitForFunction(id => { const link=window.SargazProjectStore.load().links.find(x=>x.id===id); return !!link && document.querySelector('#ws-link-from').value===link.from && document.querySelector('#ws-link-to').value===link.to; }, createdLinkId);
    await desktop.locator('#ws-link-rate').fill('77');
    await desktop.locator('#ws-link-save').click();
    await desktop.waitForFunction(id => window.SargazProjectStore.load().links.find(x=>x.id===id)?.rate===77, createdLinkId);
    await desktop.locator('#ws-link-rate').fill('0');
    await desktop.locator('#ws-link-save').click();
    await desktop.locator('#ws-links').locator('[data-link-visibility="' + createdLinkId + '"]').click();
    await desktop.waitForFunction(id => window.SargazProjectStore.load().links.find(x=>x.id===id)?.visible===false, createdLinkId);
    await desktop.locator('#ws-links').locator('[data-link-visibility="' + createdLinkId + '"]').click();
    await desktop.waitForFunction(id => window.SargazProjectStore.load().links.find(x=>x.id===id)?.visible===true, createdLinkId);
    await desktop.locator('#ws-links').locator('[data-link-duplicate="' + createdLinkId + '"]').click();
    await desktop.waitForFunction(() => window.SargazProjectStore.load().links.length===5);
    const duplicatedLinkId = await desktop.evaluate(id => window.SargazProjectStore.load().links.find(x=>x.id!==id&&x.from===window.SargazProjectStore.load().links.find(y=>y.id===id).from&&x.to===window.SargazProjectStore.load().links.find(y=>y.id===id).to)?.id, createdLinkId);
    assert.ok(duplicatedLinkId && duplicatedLinkId!==createdLinkId);
    desktop.once('dialog', async dialog => { assert.match(dialog.message(), /از مدل کاری حذف/); await dialog.accept(); });
    await desktop.locator('#ws-links').locator('[data-link-delete="' + duplicatedLinkId + '"]').click();
    await desktop.waitForFunction(() => window.SargazProjectStore.load().links.length===4);

    await desktop.locator('#ws-save-endpoints').click();
    assert.deepEqual(await desktop.evaluate(() => window.SargazProjectStore.load().model.feedNodeIds), ['CR-01']);
    assert.deepEqual(await desktop.evaluate(() => window.SargazProjectStore.load().model.productNodeIds), ['TH-TL']);
    desktop.once('dialog', async dialog => { assert.match(dialog.message(), /برای همیشه/); await dialog.accept(); });
    await desktop.locator('[data-workspace-tab="equipment"]').click();
    await desktop.locator('[data-equipment-view="assets"]').click();
    if (!(await desktop.locator('.equipment-advanced').evaluate(el=>el.open))) await desktop.locator('.equipment-advanced > summary').click();
    await desktop.locator('#ws-delete').click();
    await desktop.waitForFunction(id => !window.SargazProjectStore.load().equipment.some(x => x.id === id), addedId);
    await desktop.evaluate(() => {
      const project = window.SargazProjectStore.load();
      const crusher = project.equipment.find(x => x.id === 'CR-01');
      crusher.capacity = 80;
      crusher.dims = [6, 4, 4];
      window.SargazProjectStore.save(project);
    });
    const workingDelta = await desktop.evaluate(() => window.SargazProjectStore.compareBaseline());
    assert.ok(workingDelta.equipment.some(x => x.id === 'CR-01' && x.status === 'MODIFIED'));
    await desktop.locator('#ws-baseline-toggle').click();
    const detailedOverlay = await desktop.evaluate(() => window.SargazSceneAPI.showBaselineComparison(true));
    assert.ok(detailedOverlay.baselineObjects >= 1 && detailedOverlay.workingObjects >= 1, 'changed equipment must show both reference and working geometry');
    await desktop.locator('#ws-baseline-toggle').click();

    // Mine discrete-event model feeds the same plant capacity network.
    await desktop.locator('[data-workspace-tab="mine"]').click();
    await desktop.locator('#ws-mine-run').click();
    await desktop.locator('#ws-mine-result').waitFor({ state: 'visible' });
    assert.match(await desktop.locator('#ws-mine-result').innerText(), /خوراک کانسنگ به ROM/);
    const mineRun = await desktop.evaluate(() => window.SargazProjectStore.load().runs.at(-1));
    assert.equal(mineRun.type, 'mine_to_plant');
    assert.ok(mineRun.result.mine.mineSupplyTph >= 0);

    // Capacity, mass reconciliation, QA/QC and scenario comparison use the project snapshot.
    await desktop.locator('[data-workspace-tab="tests"]').click();
    await desktop.locator('#ws-test-kind').selectOption('capacity');
    await desktop.locator('#ws-test-run').click();
    assert.match(await desktop.locator('#ws-test-result').innerText(), /throughputTph/);
    await desktop.locator('#ws-test-kind').selectOption('mass');
    await desktop.locator('#ws-test-run').click();
    assert.match(await desktop.locator('#ws-test-result').innerText(), /reconciledResiduals/);
    await desktop.locator('#ws-test-kind').selectOption('qaqc');
    await desktop.locator('#ws-test-run').click();
    assert.match(await desktop.locator('#ws-test-result').innerText(), /duplicate/);
    await desktop.locator('[data-workspace-tab="scenarios"]').click();
    await desktop.locator('#ws-compare').click();
    assert.match(await desktop.locator('#ws-compare-result').innerText(), /deltaTph/);
    await desktop.locator('#ws-baseline-solver-run').click();
    await desktop.waitForFunction(() => document.querySelector('#ws-baseline-solver-result').textContent.includes('deltaTph'));
    const baselineSolver = await desktop.evaluate(() => JSON.parse(document.querySelector('#ws-baseline-solver-result').textContent));
    assert.equal(baselineSolver.status, 'SCREENING_ONLY');
    assert.ok(baselineSolver.baseline.throughputTph > baselineSolver.working.throughputTph, 'same-input solver must quantify the capacity reduction from baseline to working model');
    const baselineRun = await desktop.evaluate(() => window.SargazProjectStore.load().runs.at(-1));
    assert.equal(baselineRun.type, 'baseline_working_compare');
    assert.ok(baselineRun.baseline_snapshot && baselineRun.working_snapshot);

    // Approved/Measured process records with explicit keys must override synthetic form defaults.
    await desktop.evaluate(() => window.SargazProjectStore.registerDataRecord({
      domain:'laboratory',entityRef:'FEED',field:'cu_grade',key:'process.feed.cu_grade_pct',
      value:2.4,unit:'%',dataStatus:'MEASURED',sourceRef:'browser smoke test fixture',
      measuredAt:new Date().toISOString(),applyToModel:true,sourceType:'BROWSER_ACCEPTANCE'
    }));

    // DAG solver uses the same canonical project graph and overlays solved flows on the master scene.
    await desktop.locator('[data-workspace-tab="tests"]').click();
    await desktop.locator('#ws-dag-run').click();
    await desktop.waitForFunction(() => document.querySelector('#ws-dag-summary').textContent.includes('مدل کاری:'));
    const dagRun = await desktop.evaluate(() => {
      const p = window.SargazProjectStore.load();
      const run = p.runs.at(-1);
      return { run, revision: p.model.revision, sceneApi: typeof window.SargazSceneAPI.showDagResults, cuGrade:run.result.summary.sameInputs.cuGradePct, cuGradeSource:run.result.summary.inputSources.cuGradePct.source, dataSnapshot:run.model_snapshot.dataCatalog };
    });
    assert.equal(dagRun.run.type, 'dag_balance');
    assert.equal(dagRun.run.result.working.status, 'CLOSED');
    assert.equal(dagRun.cuGrade, 2.4, 'approved/measured feed assay must override the scenario default');
    assert.equal(dagRun.cuGradeSource, 'DATA_CATALOG');
    assert.ok(dagRun.dataSnapshot.some(x => x.key === 'process.feed.cu_grade_pct'));
    assert.equal(dagRun.run.result.working.sceneModelRevision, dagRun.revision, 'DAG overlay must bind to the exact saved project revision');
    assert.ok(dagRun.run.result.reference, 'protected reference model must be solved with the same inputs');
    assert.ok(dagRun.run.reference_snapshot && dagRun.run.model_snapshot, 'DAG run must retain reproducible reference and working model snapshots');
    assert.ok(dagRun.run.result.summary.deltaWorkingMinusReference, 'reference/working stream deltas must be recorded');
    assert.equal(dagRun.sceneApi, 'function');
    const dagOverlay = await desktop.evaluate(() => window.SargazSceneAPI.showDagResults(window.SargazProjectStore.load().runs.at(-1).result.working));
    assert.ok(dagOverlay.drawn > 0, 'solved streams must be drawn on existing equipment connections in the master scene');
    const staleOverlay = await desktop.evaluate(() => { const result = window.SargazProjectStore.load().runs.at(-1).result.working; return window.SargazSceneAPI.showDagResults({ ...result, sceneModelRevision: -1 }); });
    assert.equal(staleOverlay.stale, true, 'a DAG overlay from an older model revision must be rejected');
    assert.ok(await desktop.locator('#ws-dag-streams tr').count() >= 2, 'terminal streams must be listed in the same workspace');
    assert.match(await desktop.locator('#ws-dag-summary').innerText(), /باقیمانده/);
    await desktop.locator('[data-workspace-tab="scenarios"]').click();
    await desktop.locator('#ws-advise').click();
    assert.notEqual(await desktop.locator('#ws-advice-result').innerText(), '');

    await desktop.locator('[data-workspace-tab="tests"]').click();
    const csvPromise = desktop.waitForEvent('download');
    await desktop.locator('#ws-export-runs').click();
    const csvDownload = await csvPromise;
    assert.match(csvDownload.suggestedFilename(), /sargaz-runs-revision-.*\.csv$/);
    await desktop.locator('[data-workspace-tab="equipment"]').click();
    const downloadPromise = desktop.waitForEvent('download');
    await desktop.locator('[data-workspace-tab="equipment"]').click();
    await desktop.locator('[data-equipment-view="assets"]').click();
    if (!(await desktop.locator('.equipment-advanced').evaluate(el=>el.open))) await desktop.locator('.equipment-advanced > summary').click();
    await desktop.locator('#ws-export').click();
    const download = await downloadPromise;
    assert.match(download.suggestedFilename(), /sargaz-project-revision-.*\.json$/);

    // Old entry URLs resolve to the one central viewport, not a second renderer.
    await desktop.goto('http://127.0.0.1:4173/mine.html', { waitUntil: 'domcontentloaded' });
    await desktop.waitForURL('**/index.html?mode=mine');
    await desktop.locator('#world').waitFor({ state: 'attached' });
    await desktop.locator('[data-workspace-panel="mine"]').waitFor({ state: 'visible' });
    await desktop.goto('http://127.0.0.1:4173/editor.html', { waitUntil: 'domcontentloaded' });
    await desktop.waitForURL('**/index.html?mode=equipment');
    await desktop.locator('#world').waitFor({ state: 'attached' });
    await desktop.goto('http://127.0.0.1:4173/lab.html', { waitUntil: 'domcontentloaded' });
    await desktop.waitForURL('**/index.html?mode=tests');
    await desktop.locator('#world').waitFor({ state: 'attached' });
    await desktop.locator('[data-workspace-panel="tests"]').waitFor({ state: 'visible' });

    await desktop.goto('http://127.0.0.1:4173/evidence.html', { waitUntil: 'domcontentloaded' });
    await desktop.locator('#registerRows tr').first().waitFor({ state: 'attached' });
    assert.match(await desktop.locator('body').innerText(), /تولید ماهانه تاریخی/);

    const mobile = await browser.newPage({ ...devices['iPhone 13'] });
    mobile.on('pageerror', error => errors.push('mobile: ' + error.message));
    await mobile.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded' });
    await mobile.locator('#world').waitFor({ state: 'attached' });
    await mobile.waitForFunction(() => !!window.SargazSceneAPI && !!document.querySelector('#ws-add'), { timeout: 20000 });
    const dimensions = await mobile.evaluate(() => ({ viewport: document.documentElement.clientWidth, document: document.documentElement.scrollWidth }));
    assert.ok(dimensions.document <= dimensions.viewport + 2, 'mobile overflow: ' + JSON.stringify(dimensions));
    await mobile.locator('[data-workspace-tab="tests"]').click();
    assert.equal(await mobile.locator('.studio-shell').evaluate(el => el.classList.contains('mobile-panel-open')), true, 'mobile tool selection must open the contextual panel');
    assert.equal(await mobile.locator('.workspace').isVisible(), true, 'mobile contextual panel must be visible without navigating away from the 3D scene');
    await mobile.locator('#ws-test-kind').selectOption('capacity');
    await mobile.locator('#ws-test-run').click();
    assert.deepEqual(errors, [], 'no uncaught browser JavaScript errors');
    console.log('Unified workspace smoke passed: master-scene CRUD, placement, links, mine event simulation, DAG solver overlays, reference/working comparison, lab tests, scenario compare, JSON export, redirects and mobile layout.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exit(1); });
