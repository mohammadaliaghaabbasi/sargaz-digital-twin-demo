/* Sargaz reference import contract. Validation only: never mutates the canonical project. */
(function(root){
 'use strict';
 const UNIT_TO_M={m:1,metre:1,meter:1,mm:0.001,cm:0.01,km:1000,ft:0.3048};
 const AXES=['E,N,UP','N,E,UP','X,Y,Z'];
 const fail=(code,message,details={})=>({code,message,...details});
 function validateCoordinateContract(crs){
  const errors=[];
  if(!crs||typeof crs!=='object')return {valid:false,errors:[fail('CRS_MISSING','Coordinate reference contract is required.')]};
  for(const key of ['horizontal','datum','unit','axisOrder','origin','tolerance'])if(crs[key]===undefined||crs[key]===null||crs[key]==='')errors.push(fail('CRS_FIELD_MISSING','Missing coordinate field: '+key,{field:key}));
  if(crs.unit&&!Object.prototype.hasOwnProperty.call(UNIT_TO_M,String(crs.unit).toLowerCase()))errors.push(fail('UNIT_UNSUPPORTED','Unsupported coordinate unit: '+crs.unit));
  if(crs.axisOrder&&!AXES.includes(crs.axisOrder))errors.push(fail('AXIS_ORDER_UNSUPPORTED','Axis order must be explicit and supported.'));
  if(crs.origin&&(!Array.isArray(crs.origin)||crs.origin.length!==3||crs.origin.some(v=>!Number.isFinite(Number(v)))))errors.push(fail('ORIGIN_INVALID','Origin must contain three finite coordinates.'));
  if(crs.tolerance!==undefined&&(!Number.isFinite(Number(crs.tolerance))||Number(crs.tolerance)<=0))errors.push(fail('TOLERANCE_INVALID','Tolerance must be a positive number.'));
  if(crs.northReference===undefined||crs.northReference===null)errors.push(fail('NORTH_REFERENCE_MISSING','North reference must be explicit.'));
  return {valid:errors.length===0,errors};
 }
 function toSceneMetres(point,crs){
  const check=validateCoordinateContract(crs);if(!check.valid)throw new Error('Invalid coordinate contract: '+check.errors.map(x=>x.code).join(','));
  if(!Array.isArray(point)||point.length!==3||point.some(v=>!Number.isFinite(Number(v))))throw new Error('Point must contain three finite coordinates.');
  const raw=point.map(Number),origin=crs.origin.map(Number),order=crs.axisOrder;
  let xyz=order==='N,E,UP'?[raw[1],raw[0],raw[2]]:raw;
  let org=order==='N,E,UP'?[origin[1],origin[0],origin[2]]:origin;
  const scale=UNIT_TO_M[String(crs.unit).toLowerCase()];
  return xyz.map((v,i)=>(v-org[i])*scale);
 }
 function compareAssetInventories(sources){
  const byId=new Map(),errors=[];
  for(const source of sources||[]){
   if(!source||!source.sourceId||!Array.isArray(source.assets)){errors.push(fail('SOURCE_INVALID','Each inventory source needs sourceId and assets array.'));continue;}
   const local=new Set();
   for(const asset of source.assets){
    const id=String(asset&&asset.id||'').trim();
    if(!id){errors.push(fail('ASSET_ID_MISSING','Asset ID is required.',{sourceId:source.sourceId}));continue;}
    if(local.has(id))errors.push(fail('DUPLICATE_ID_IN_SOURCE','Duplicate ID in source.',{sourceId:source.sourceId,assetId:id}));
    local.add(id);if(!byId.has(id))byId.set(id,[]);
    byId.get(id).push({sourceId:source.sourceId,asset});
   }
  }
  const conflicts=[...byId.entries()].filter(([,entries])=>entries.length>1).map(([assetId,entries])=>({assetId,sources:entries.map(x=>x.sourceId),type:entries.every(x=>JSON.stringify(x.asset)===JSON.stringify(entries[0].asset))?'DUPLICATE_MATCH':'CROSS_SOURCE_CONFLICT'}));
  const sourceIds=(sources||[]).map(s=>({sourceId:s.sourceId,ids:new Set((s.assets||[]).map(a=>String(a.id)))}));
  const missingBySource=sourceIds.map(s=>({sourceId:s.sourceId,missingFromSource:[...byId.keys()].filter(id=>!s.ids.has(id))}));
  return {valid:errors.length===0&&conflicts.length===0,errors,conflicts,missingBySource,uniqueAssetIds:[...byId.keys()].sort()};
 }
 function validateProcessGraph(graph,assetIds){
  const errors=[],ids=new Set(assetIds||[]),portIds=new Set(),portById=new Map(),edgeIds=new Set();
  for(const p of graph?.ports||[]){if(!p.id||portIds.has(p.id))errors.push(fail('PORT_ID_DUPLICATE_OR_MISSING','Port IDs must be unique.',{portId:p.id||null}));portIds.add(p.id);portById.set(p.id,p);if(!p.assetId||!ids.has(p.assetId))errors.push(fail('PORT_ASSET_UNKNOWN','Each port must belong to a registered asset.',{portId:p.id||null,assetId:p.assetId||null}));}
  for(const e of graph?.streams||[]){
   if(!e.id||edgeIds.has(e.id))errors.push(fail('STREAM_ID_DUPLICATE_OR_MISSING','Stream IDs must be unique.',{streamId:e.id||null}));edgeIds.add(e.id);
   if(!ids.has(e.fromAssetId)||!ids.has(e.toAssetId))errors.push(fail('STREAM_ASSET_UNKNOWN','Stream endpoint asset is not registered.',{streamId:e.id}));
   if(!e.fromPortId||!e.toPortId||!portIds.has(e.fromPortId)||!portIds.has(e.toPortId))errors.push(fail('STREAM_PORT_UNKNOWN','Stream must reference registered source and target ports.',{streamId:e.id}));
   else if(portById.get(e.fromPortId)?.assetId!==e.fromAssetId||portById.get(e.toPortId)?.assetId!==e.toAssetId)errors.push(fail('STREAM_PORT_ASSET_MISMATCH','Stream ports must belong to their declared endpoint assets.',{streamId:e.id}));
   if(e.unit===undefined||!e.unit)errors.push(fail('STREAM_UNIT_MISSING','Stream unit is required.',{streamId:e.id}));
  }
  return {valid:errors.length===0,errors};
 }
 function buildImportPlan(input){
  const errors=[];
  if(!input||!input.datasetId||!input.revision||!input.provenance)errors.push(fail('SOURCE_PROVENANCE_INCOMPLETE','Dataset ID, revision and provenance are required.'));
  const crs=validateCoordinateContract(input?.crs);errors.push(...crs.errors);
  const inventory=compareAssetInventories(input?.inventorySources||[]);
  errors.push(...inventory.errors,...inventory.conflicts.map(c=>fail('ASSET_SOURCE_CONFLICT','Asset appears in multiple sources and needs explicit mapping.',c)));
  const graph=validateProcessGraph(input?.processGraph,{[Symbol.iterator]:function*(){yield* inventory.uniqueAssetIds;}});
  errors.push(...graph.errors);
  return {accepted:errors.length===0,atomic:true,errors,inventory,coordinateContract:crs,processGraph:graph,policy:'NO_MUTATION_ON_ERROR'};
 }
 root.SargazReferenceImportContract={validateCoordinateContract,toSceneMetres,compareAssetInventories,validateProcessGraph,buildImportPlan};
})(typeof window!=='undefined'?window:globalThis);
