const { chromium } = require('playwright');
const assert = require('node:assert/strict');

(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:1000}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  const response=await page.goto('http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'});
  assert.equal(response.status(),200);
  await page.waitForFunction(()=>!!window.SargazSceneAPI&&window.SargazSceneAPI.getSnapshot()?.version==='UWS-02',null,{timeout:30000});
  const report=await page.evaluate(()=>{
   const r=window.SargazSceneAPI.getSceneGeometryAudit();
   const byId=Object.fromEntries(r.objects.map(x=>[x.id,x]));
   return {
    layoutRevision:r.layoutRevision,
    coordinateBasis:r.coordinateBasis,
    auditType:r.auditType,
    candidateMethod:r.candidateMethod,
    summary:r.summary,
    candidateCount:r.potentialOverlaps.length,
    omittedCandidateCount:Math.max(0,r.potentialOverlaps.length-100),
    sceneBounds:r.sceneBounds,
    missingGeometry:r.missingGeometry,
    candidates:r.potentialOverlaps.slice(0,100).map(x=>({
     a:x.a,b:x.b,overlap:x.overlap,volume:x.volume,contactLocation:x.contactLocation,endpointDistance:x.endpointDistance,reviewStatus:x.reviewStatus,
     aCategory:byId[x.a]?.category,bCategory:byId[x.b]?.category,
     aRole:byId[x.a]?.geometryRole,bRole:byId[x.b]?.geometryRole,
     aPosition:byId[x.a]?.groupPosition,bPosition:byId[x.b]?.groupPosition,
     aRouteStart:byId[x.a]?.routeStart,aRouteEnd:byId[x.a]?.routeEnd,bRouteStart:byId[x.b]?.routeStart,bRouteEnd:byId[x.b]?.routeEnd,
     aDimensions:byId[x.a]?.dimensions,bDimensions:byId[x.b]?.dimensions,
     aBounds:byId[x.a]?{min:byId[x.a].min,max:byId[x.a].max}:null,
     bBounds:byId[x.b]?{min:byId[x.b].min,max:byId[x.b].max}:null
    }))
   };
  });
  assert.ok(report.summary.registeredGroups>0);
  assert.equal(report.layoutRevision,'SARGAZ-CONCEPT-LAYOUT-003');
  assert.equal(report.candidateMethod,'ROUTE_SEGMENT_AABB_V1');
  assert.equal(report.coordinateBasis,'LOCAL_CONCEPTUAL_SCENE_UNITS_NOT_SURVEYED_METRES');
  console.log('SPATIAL_AABB_AUDIT_JSON_BEGIN');
  console.log(JSON.stringify(report));
  console.log('SPATIAL_AABB_AUDIT_JSON_END');
  if(errors.length)throw new Error('Browser errors: '+errors.join(' | '));
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
