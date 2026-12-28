/* Engineering Element Reference (EER) — non-destructive identity and relationship audit.
   Projects remain canonical in ProjectStore; this module validates/projections existing records only. */
(function(root){
 'use strict';
 const arr=x=>Array.isArray(x)?x:[];
 const id=x=>x===undefined||x===null?'':String(x).trim();
 const status=x=>String(x||'UNKNOWN').toUpperCase();
 function audit(project){
  const p=project||{},projectId=id(p.projectId),revision=Number(p.model?.revision||0);
  const items=[],errors=[],warnings=[],byId=new Map(),equipment=new Map(),scene=new Map(),connections=new Map(),ports=new Map();
  if(!projectId)errors.push({code:'PROJECT_ID_MISSING'});
  const add=(type,raw,extra={})=>{
   const elementId=id(raw?.id??raw?.recordId??raw?.streamId);
   if(!elementId){errors.push({code:'MISSING_ELEMENT_ID',type,reason:'Element has no stable ID.'});return null;}
   const item={elementId,elementType:type,projectId,modelRevision:revision,status:status(raw?.dataStatus||raw?.status||raw?.geometryStatus),sourceRefs:[raw?.sourceRef,raw?.sourceRefId].filter(Boolean).map(String),...extra};
   items.push(item);
   if(byId.has(elementId))errors.push({code:'DUPLICATE_ELEMENT_ID',elementId,types:[byId.get(elementId),type]});else byId.set(elementId,type);
   return item;
  };
  arr(p.equipment).forEach(raw=>{const x=add('EQUIPMENT',raw,{name:String(raw.name||raw.id),geometryRef:raw.geometryRef||null});if(x)equipment.set(x.elementId,raw);});
  arr(p.sceneObjects).forEach(raw=>{const x=add('SCENE_OBJECT',raw,{name:String(raw.name||raw.id),geometryRef:raw.geometryRef||raw.id});if(x)scene.set(x.elementId,raw);});
  arr(p.links).forEach(raw=>{const x=add('CONNECTION',raw,{from:id(raw.from),to:id(raw.to),fromPort:raw.fromPort||null,toPort:raw.toPort||null});if(x)connections.set(x.elementId,raw);});
  const domainIds=new Set();
  Object.entries(p.domains||{}).forEach(([domain,bucket])=>{
   if(!bucket||typeof bucket!=='object'||Array.isArray(bucket))return;
   Object.entries(bucket).forEach(([collection,records])=>{
    if(collection==='records'||!Array.isArray(records)||(domain==='process'&&['nodes','edges','ports','streams'].includes(collection)))return;
    records.forEach(raw=>{if(!raw||typeof raw!=='object'||Array.isArray(raw))return;const x=add('DOMAIN_RECORD',raw,{domain,collection});if(x)domainIds.add(x.elementId);});
   });
  });
  const process=p.domains?.process||{};
  arr(process.ports).forEach(raw=>{const x=add('PORT',raw,{equipmentRef:id(raw.equipmentRef||raw.equipmentId||raw.ownerEquipmentId),direction:String(raw.direction||'UNKNOWN')});if(x)ports.set(x.elementId,raw);});
  const streams=[];
  arr(process.streams).forEach(raw=>{const x=add('STREAM',raw,{connectionRef:id(raw.connectionRef||raw.linkId||raw.edgeRef),fromPort:raw.fromPort||null,toPort:raw.toPort||null,unit:raw.unit||null});if(x)streams.push(x);});
  // A Data Catalog row is the existing parameter record; no new parameter store is created.
  arr(p.dataCatalog).forEach(raw=>{
   const x=add('PARAMETER',raw,{entityRef:id(raw.entityRef||raw.assetId),field:id(raw.field||raw.key),unit:id(raw.unit),value:raw.value});
   if(x&&!x.field)errors.push({code:'PARAMETER_FIELD_MISSING',elementId:x.elementId});
   if(x&&!x.unit)errors.push({code:'PARAMETER_UNIT_MISSING',elementId:x.elementId});
  });
  const checkEquipmentRef=(ref,owner,field)=>{if(ref&&!equipment.has(id(ref)))errors.push({code:'UNRESOLVED_EQUIPMENT_REFERENCE',owner,field,reference:id(ref)});};
  const checkPort=(portId,connectionId,endpoint)=>{
   if(!portId)return;
   const port=ports.get(id(portId));
   if(!port){errors.push({code:'UNRESOLVED_PORT_REFERENCE',owner:connectionId,field:endpoint,reference:id(portId)});return;}
   const link=connections.get(connectionId),expected=endpoint==='fromPort'?id(link?.from):id(link?.to);
   const owner=id(port.equipmentRef||port.equipmentId||port.ownerEquipmentId);
   if(owner&&owner!==expected)errors.push({code:'PORT_OWNER_MISMATCH',owner:connectionId,portId:id(portId),expectedEquipment:expected,actualEquipment:owner});
  };
  streams.forEach(stream=>{
   if(!stream.connectionRef||!connections.has(stream.connectionRef))errors.push({code:'UNRESOLVED_STREAM_CONNECTION',elementId:stream.elementId,reference:stream.connectionRef||null});
   if((stream.fromPort||stream.toPort)&&!stream.unit)errors.push({code:'STREAM_UNIT_MISSING',elementId:stream.elementId});
  });
  connections.forEach((link,connectionId)=>{
   checkEquipmentRef(link.from,connectionId,'from');checkEquipmentRef(link.to,connectionId,'to');
   checkPort(link.fromPort,connectionId,'fromPort');checkPort(link.toPort,connectionId,'toPort');
   if(!Number.isFinite(Number(link.rate??0)))errors.push({code:'INVALID_CONNECTION_RATE',elementId:connectionId});
  });
  ports.forEach((port,portId)=>{
   checkEquipmentRef(port.equipmentRef||port.equipmentId||port.ownerEquipmentId,portId,'equipmentRef');
   const direction=String(port.direction||'').toUpperCase();
   if(direction&&!['IN','OUT','BIDIRECTIONAL','UNKNOWN'].includes(direction))errors.push({code:'INVALID_PORT_DIRECTION',elementId:portId,direction});
  });
  items.filter(x=>x.elementType==='PARAMETER').forEach(parameter=>{
   if(parameter.entityRef&&!equipment.has(parameter.entityRef)&&!scene.has(parameter.entityRef)&&!connections.has(parameter.entityRef)&&!domainIds.has(parameter.entityRef))
    errors.push({code:'UNRESOLVED_PARAMETER_OWNER',elementId:parameter.elementId,reference:parameter.entityRef});
   if(!parameter.entityRef)warnings.push({code:'UNBOUND_PARAMETER',elementId:parameter.elementId});
   const raw=arr(p.dataCatalog).find(r=>id(r.id)===parameter.elementId)||{};
   if(['MEASURED','APPROVED'].includes(status(raw.dataStatus))&&!raw.sourceRef)
    errors.push({code:'VERIFIED_PARAMETER_WITHOUT_SOURCE',elementId:parameter.elementId,status:status(raw.dataStatus)});
   if(['SYNTHETIC','ASSUMED','UNKNOWN'].includes(status(raw.dataStatus)))
    warnings.push({code:'NON_VERIFIED_PARAMETER',elementId:parameter.elementId,status:status(raw.dataStatus)});
  });
  // Scene-to-equipment references are explicit when supplied; never infer or silently attach by name.
  scene.forEach((raw,sceneId)=>{
   const ref=id(raw.equipmentRef||raw.assetRef);
   if(ref&&!equipment.has(ref))errors.push({code:'UNRESOLVED_SCENE_EQUIPMENT',elementId:sceneId,reference:ref});
  });
  arr(p.runs).forEach(run=>{
   const runId=id(run.run_id||run.id)||'UNKNOWN_RUN';
   const snapshotRevision=Number(run.model_snapshot?.revision);
   if(!run.model_snapshot||!run.model_fingerprint)errors.push({code:'RUN_SNAPSHOT_MISSING',runId});
   else if(!Number.isFinite(snapshotRevision)||snapshotRevision!==Number(run.model_revision))errors.push({code:'RUN_REVISION_MISMATCH',runId,runRevision:Number(run.model_revision),snapshotRevision});
   if(Number(run.model_revision)>revision)errors.push({code:'RUN_FROM_FUTURE_REVISION',runId,runRevision:Number(run.model_revision),currentRevision:revision});
  });
  return {contract:'EER-1.0',projectId,modelRevision:revision,valid:errors.length===0,summary:{elements:items.length,equipment:equipment.size,sceneObjects:scene.size,connections:connections.size,ports:ports.size,streams:arr(process.streams).length,parameters:arr(p.dataCatalog).length,runs:arr(p.runs).length,errors:errors.length,warnings:warnings.length},items,errors,warnings};
 }
 function get(project,elementId){return audit(project).items.find(x=>x.elementId===id(elementId))||null;}
 root.SargazEngineeringIdentity=Object.freeze({contractVersion:'EER-1.0',audit,get});
})(window);
