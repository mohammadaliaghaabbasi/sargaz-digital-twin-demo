/* Read-only unified identity projection over the canonical Working project collections. */
(function(root){
 'use strict';
 const clone=value=>JSON.parse(JSON.stringify(value));
 const STORE=()=>root.SargazProjectStore;
 const LAYERS={equipment:'plantEquipment',sceneObject:null,processConnection:'processConnections'};
 function build(){
  const store=STORE();if(!store)throw new Error('SargazProjectStore is not ready.');
  const p=store.load(),items=[],runtimeById=new Map((root.SargazSceneAPI?.getSceneComponentManifest?.()||[]).map(x=>[String(x.id),x])),sceneComponents=(p.sceneComponents||[]).map(x=>({...runtimeById.get(String(x.id)),...Object.fromEntries(Object.entries(x).filter(([,v])=>v!==undefined))}));
  (p.equipment||[]).forEach(x=>items.push({
   id:String(x.id),recordType:'equipment',objectType:String(x.type||'equipment'),name:String(x.name||x.id),
   layer:'plantEquipment',position:x.position||null,dims:x.dims||null,visible:x.visible!==false,enabled:x.enabled!==false,
   geometryStatus:String(x.geometryStatus||x.status||'UNKNOWN'),geometryRef:x.geometryRef||null,
   source:String(x.source||'UNKNOWN'),sourceRef:x.sourceRef||null,revision:Number(p.model?.revision||0),raw:x
  }));
  (p.sceneObjects||[]).forEach(x=>items.push({
   id:String(x.id),recordType:'sceneObject',objectType:String(x.kind||'generic'),name:String(x.name||x.id),
   layer:String(x.layer||'geometryDocuments'),position:x.position||null,dims:x.dims||null,visible:x.visible!==false,enabled:x.enabled!==false,
   geometryStatus:String(x.geometryStatus||'UNKNOWN'),geometryRef:x.geometryRef||null,
   source:String(x.source||'UNKNOWN'),sourceRef:x.sourceRef||null,revision:Number(p.model?.revision||0),raw:x
  }));
  sceneComponents.forEach(x=>{
   const t=x.transform||{},scale=t.scale||{x:1,y:1,z:1},baseScale=x.baseTransform?.scale||{x:1,y:1,z:1},baseDims=x.baseBounds||x.bounds||{x:0,y:0,z:0};
   const dims={x:Number(baseDims.x||0)*Number(scale.x||1)/Math.max(.000001,Number(baseScale.x||1)),y:Number(baseDims.y||0)*Number(scale.y||1)/Math.max(.000001,Number(baseScale.y||1)),z:Number(baseDims.z||0)*Number(scale.z||1)/Math.max(.000001,Number(baseScale.z||1))};
   items.push({id:String(x.id),projectId:x.projectId||p.projectId,recordType:'sceneComponent',objectType:String(x.kind||'MESH'),name:String(x.name||x.id),
    layer:String(x.layer||'plantEquipment'),ownerRef:x.ownerId||null,ownerName:x.ownerName||null,equipmentRef:x.equipmentRef||null,sceneObjectRef:x.sceneObjectRef||null,connectionRef:x.connectionRef||null,geometryRole:x.geometryRole||null,
    position:t.position||null,rotation:t.rotation||null,scale,dims,baseDims,transform:t,geometryDefinition:x.geometryDefinition||null,
    visible:x.visible!==false,enabled:x.enabled!==false,geometryStatus:String(x.status||'UNKNOWN'),geometryRef:x.geometryType||null,
    source:'MASTER_SCENE_MANIFEST',sourceRef:x.sourceRef||null,revision:Number(p.model?.revision||0),orphaned:x.orphaned===true,raw:x});
  });
  (p.links||[]).forEach(x=>items.push({
   id:String(x.id),recordType:'processConnection',objectType:String(x.kind||'process-stream'),name:String(x.name||x.id),
   layer:'processConnections',from:String(x.from||''),to:String(x.to||''),fromPort:x.fromPort||null,toPort:x.toPort||null,
   visible:x.visible!==false,enabled:x.enabled!==false,geometryStatus:'NOT_APPLICABLE',source:String(x.source||'UNKNOWN'),
   sourceRef:x.sourceRef||null,revision:Number(p.model?.revision||0),raw:x
  }));
  return {project:p,items};
 }
 const REFERENCE_FIELDS=['entityRef','assetId','equipmentRef','nodeRef','streamRef','fromNode','toNode'];
 function audit(){
  const {project,items}=build(),seen=new Map(),duplicates=[],invalid=[],unlinkedData=[],unlinkedDomainRefs=[],missingDomainIds=[];
  items.forEach(item=>{if(!item.id.trim())invalid.push({id:item.id,reason:'EMPTY_ID'});if(seen.has(item.id))duplicates.push({id:item.id,records:[seen.get(item.id),item.recordType]});else seen.set(item.id,item.recordType);
   if(['DESIGN','AS_BUILT','SURVEYED','OPERATING'].includes(item.geometryStatus)&&(!item.sourceRef||!item.raw?.approvedBy))invalid.push({id:item.id,reason:'MISSING_GEOMETRY_PROVENANCE'});
  });
  const assetIds=new Set(items.filter(x=>x.recordType!=='processConnection').map(x=>x.id));
  const domainIds=new Set();
  Object.values(project.domains||{}).forEach(bucket=>{if(!bucket||typeof bucket!=='object')return;Object.entries(bucket).forEach(([key,records])=>{if(key!=='records'&&Array.isArray(records))records.forEach(record=>{const id=record?.id??record?.recordId??record?.sampleId;if(id!==undefined&&id!==null&&String(id).trim())domainIds.add(String(id));});});});
  (project.dataCatalog||[]).forEach(row=>{const ref=row.entityRef||row.assetId;if(ref&&!assetIds.has(String(ref))&&!domainIds.has(String(ref)))unlinkedData.push({recordId:row.id,entityRef:String(ref),domain:row.domain||'general'});});
  (project.links||[]).forEach(link=>{if(!assetIds.has(String(link.from))||!assetIds.has(String(link.to)))invalid.push({id:link.id,reason:'UNKNOWN_ENDPOINT'});});
  const domainCoverage={},domainRecords=[];
  Object.entries(project.domains||{}).forEach(([domain,bucket])=>{
   if(!bucket||typeof bucket!=='object'||Array.isArray(bucket))return;
   Object.entries(bucket).forEach(([collection,records])=>{
    if(!Array.isArray(records)||collection==='records')return;
    domainCoverage[domain]??={collections:0,records:0};
    domainCoverage[domain].collections++;domainCoverage[domain].records+=records.length;
    records.forEach((record,index)=>{
     if(!record||typeof record!=='object'||Array.isArray(record))return;
     const id=record.id??record.recordId??record.sampleId??null;
     const entry={domain,collection,id:id===null?null:String(id),index,sourceStatus:String(record.dataStatus||record.status||'UNKNOWN'),sourceRef:record.sourceRef||null};
     domainRecords.push(entry);
     if(id===null||String(id).trim()==='')missingDomainIds.push({domain,collection,index});
     REFERENCE_FIELDS.forEach(field=>{const ref=record[field];if(ref!==undefined&&ref!==null&&String(ref).trim()&&!assetIds.has(String(ref))&&!domainIds.has(String(ref))&&!items.some(x=>x.recordType==='processConnection'&&x.id===String(ref)))unlinkedDomainRefs.push({domain,collection,recordId:id===null?null:String(id),field,reference:String(ref)});});
    });
   });
  });
  const runs=Array.isArray(project.runs)?project.runs:[],invalidRuns=[];
  runs.forEach(run=>{
   const runId=String(run.run_id||'UNKNOWN');
   if(!run.model_snapshot||!run.model_fingerprint)invalidRuns.push({runId,reason:'MISSING_IMMUTABLE_SNAPSHOT_OR_FINGERPRINT'});
   else if(Number(run.model_snapshot.revision)!==Number(run.model_revision))invalidRuns.push({runId,reason:'REVISION_SNAPSHOT_MISMATCH',runRevision:Number(run.model_revision),snapshotRevision:Number(run.model_snapshot.revision)});
  });
  invalidRuns.forEach(run=>invalid.push({id:run.runId,reason:run.reason}));
  return {
   valid:duplicates.length===0&&invalid.length===0&&missingDomainIds.length===0&&unlinkedData.length===0&&unlinkedDomainRefs.length===0,
   revision:Number(project.model?.revision||0),total:items.length,
   counts:{equipment:items.filter(x=>x.recordType==='equipment').length,sceneObjects:items.filter(x=>x.recordType==='sceneObject').length,sceneComponents:items.filter(x=>x.recordType==='sceneComponent'&&!x.orphaned).length,orphanedSceneComponents:items.filter(x=>x.recordType==='sceneComponent'&&x.orphaned).length,processConnections:items.filter(x=>x.recordType==='processConnection').length,domainRecords:domainRecords.length,dataRecords:(project.dataCatalog||[]).length,simulationRuns:runs.length},
   duplicates,invalid,unlinkedData,domainCoverage,domainRecords,missingDomainIds,unlinkedDomainRefs,invalidRuns
  };
 }
 function list(filter={}){
  const items=build().items;
  return clone(items.filter(x=>(!filter.recordType||x.recordType===filter.recordType)&&(!filter.layer||x.layer===filter.layer)&&(!filter.query||[x.id,x.name,x.objectType,x.layer].join(' ').toLowerCase().includes(String(filter.query).toLowerCase()))));
 }
 function get(id){return clone(list().find(x=>x.id===String(id))||null);}
 function subscribe(callback){if(typeof callback!=='function')throw new TypeError('callback must be a function');return STORE().subscribe(()=>callback({revision:audit().revision,summary:audit()}));}

 // EER v1 is a read-only contract projection over existing canonical collections.
 // It deliberately reports legacy gaps; it never invents IDs or mutates project data.
 function contract(){
  const {project,items}=build(),revision=Number(project.model?.revision||0),projectId=String(project.projectId||'');
  const errors=[],warnings=[],elements=[],byId=new Map(),equipmentById=new Map(),connectionById=new Map(),portById=new Map();
  const add=(target,code,elementId,details={})=>target.push({code,elementId:elementId==null?null:String(elementId),...details});
  const register=(element)=>{
   if(!element.id||!String(element.id).trim()){add(errors,'EMPTY_ELEMENT_ID',null,{elementType:element.elementType});return;}
   const id=String(element.id);
   if(byId.has(id))add(errors,'DUPLICATE_ELEMENT_ID',id,{firstType:byId.get(id),duplicateType:element.elementType});
   else byId.set(id,element.elementType);
   if(element.projectId&&String(element.projectId)!==projectId)add(errors,'CROSS_PROJECT_REFERENCE',id,{expectedProjectId:projectId,actualProjectId:String(element.projectId)});
   elements.push({...element,elementId:id,projectId,modelRevision:revision});
  };
  (project.equipment||[]).forEach(x=>{const id=String(x.id||'');equipmentById.set(id,x);register({id,projectId:x.projectId,elementType:'EQUIPMENT',sourceRefs:[x.sourceRef].filter(Boolean),status:String(x.status||project.datasetStatus||'UNKNOWN'),geometryRef:x.sceneObjectRef||x.geometryElementRef||null});});
  (project.sceneObjects||[]).forEach(x=>register({id:String(x.id||''),projectId:x.projectId,elementType:'SCENE_OBJECT',sourceRefs:[x.sourceRef,...(x.documentRefs||[])].filter(Boolean),status:String(x.geometryStatus||'UNKNOWN'),ownerRef:x.equipmentRef||x.equipmentId||x.assetId||null,geometryRef:x.geometryRef||null}));
  const runtimeComponents=new Map((root.SargazSceneAPI?.getSceneComponentManifest?.()||[]).map(x=>[String(x.id),x]));
  const sceneComponents=(project.sceneComponents||[]).map(x=>({...runtimeComponents.get(String(x.id)),...Object.fromEntries(Object.entries(x).filter(([,v])=>v!==undefined))}));
  const sceneComponentIds=new Set(sceneComponents.filter(x=>!x.orphaned).map(x=>String(x.id)));
  sceneComponents.forEach(x=>register({id:String(x.id||''),projectId:x.projectId||project.projectId,elementType:'SCENE_COMPONENT',kind:String(x.kind||'MESH'),name:String(x.name||x.id),sourceRefs:[x.sourceRef].filter(Boolean),status:String(x.status||'UNKNOWN'),ownerRef:x.ownerId||null,ownerName:x.ownerName||null,geometryType:String(x.geometryType||'UNKNOWN'),geometryDefinition:{type:x.geometryDefinition?.type||x.geometryType||'UNKNOWN',fingerprint:x.geometryFingerprint||x.geometryDefinition?.fingerprint||'',dataComplete:x.geometryDataComplete===true||x.geometryDefinition?.dataComplete===true,vertexCount:Number(x.geometryDefinition?.vertexCount||0),indexCount:Number(x.geometryDefinition?.indexCount||0),positionItemSize:Number(x.geometryDefinition?.positionItemSize||0),attributeNames:x.geometryDefinition?.attributeNames||[],bounds:x.geometryDefinition?.bounds||x.baseBounds||x.bounds||null,groups:x.geometryDefinition?.groups||[],drawRange:x.geometryDefinition?.drawRange||null,samples:x.geometryDefinition?.samples||[],parameters:x.geometryDefinition?.parameters||{},materialTypes:x.geometryDefinition?.materials?.map(m=>m.type)||[]},geometryRole:x.geometryRole||null,layer:String(x.layer||'plantEquipment'),dimensions:x.baseBounds||x.bounds||null,transform:x.transform||null,editable:x.editable!==false,orphaned:x.orphaned===true,equipmentRef:x.equipmentRef||null,sceneObjectRef:x.sceneObjectRef||null,connectionRef:x.connectionRef||null}));
  (project.links||[]).forEach(x=>{const id=String(x.id||'');connectionById.set(id,x);register({id,projectId:x.projectId,elementType:'CONNECTION',sourceRefs:[x.sourceRef].filter(Boolean),status:String(x.status||'UNKNOWN'),from:String(x.from||''),to:String(x.to||''),fromPort:x.fromPort||null,toPort:x.toPort||null});});
  const process=project.domains?.process||{};
  (Array.isArray(process.ports)?process.ports:[]).forEach(port=>{
   const id=String(port?.id||port?.portId||'');portById.set(id,port);
   register({id,projectId:port?.projectId,elementType:'PORT',sourceRefs:[port?.sourceRef].filter(Boolean),status:String(port?.status||'UNKNOWN'),ownerRef:port?.equipmentRef||port?.equipmentId||port?.assetId||null,direction:String(port?.direction||'UNKNOWN'),quantityKind:port?.quantityKind||port?.streamType||null});
  });
  const sceneIds=new Set((project.sceneObjects||[]).map(x=>String(x.id)));
  elements.filter(x=>x.elementType==='EQUIPMENT').forEach(e=>{if(e.geometryRef&&!sceneIds.has(String(e.geometryRef)))add(errors,'UNKNOWN_GEOMETRY_REFERENCE',e.elementId,{geometryRef:String(e.geometryRef)});});
  elements.filter(x=>x.elementType==='SCENE_OBJECT'&&x.ownerRef).forEach(e=>{if(!equipmentById.has(String(e.ownerRef)))add(errors,'UNKNOWN_SCENE_OWNER',e.elementId,{ownerRef:String(e.ownerRef)});});
   elements.filter(x=>x.elementType==='SCENE_COMPONENT'&&!x.orphaned&&x.equipmentRef).forEach(e=>{if(!equipmentById.has(String(e.equipmentRef)))add(errors,'SCENE_COMPONENT_EQUIPMENT_NOT_FOUND',e.elementId,{equipmentRef:e.equipmentRef});});
   elements.filter(x=>x.elementType==='SCENE_COMPONENT'&&!x.orphaned&&x.sceneObjectRef).forEach(e=>{if(!sceneIds.has(String(e.sceneObjectRef)))add(errors,'SCENE_COMPONENT_SPATIAL_OBJECT_NOT_FOUND',e.elementId,{sceneObjectRef:e.sceneObjectRef});});
  elements.filter(x=>x.elementType==='SCENE_COMPONENT'&&!x.orphaned&&x.connectionRef).forEach(e=>{if(!connectionById.has(String(e.connectionRef)))add(errors,'SCENE_COMPONENT_CONNECTION_NOT_FOUND',e.elementId,{connectionRef:e.connectionRef});});

   elements.filter(x=>x.elementType==='SCENE_COMPONENT'&&!x.orphaned&&x.ownerRef).forEach(e=>{if(!sceneComponentIds.has(String(e.ownerRef)))add(errors,'SCENE_COMPONENT_PARENT_NOT_FOUND',e.elementId,{ownerRef:e.ownerRef});});
   elements.filter(x=>x.elementType==='SCENE_COMPONENT'&&x.orphaned).forEach(e=>add(warnings,'ORPHANED_SCENE_COMPONENT',e.elementId));
   elements.filter(x=>x.elementType==='SCENE_COMPONENT'&&!x.orphaned&&x.kind==='MESH'&&!(x.geometryFingerprint||x.geometryDefinition?.fingerprint)).forEach(e=>add(errors,'SCENE_COMPONENT_GEOMETRY_DEFINITION_MISSING',e.elementId));
   elements.filter(x=>x.elementType==='SCENE_COMPONENT'&&!x.orphaned&&x.kind==='MESH'&&(x.geometryDataComplete===false||x.geometryDefinition?.dataComplete===false)).forEach(e=>add(warnings,'SCENE_COMPONENT_GEOMETRY_INCOMPLETE',e.elementId));

   
  elements.filter(x=>x.elementType==='PORT').forEach(e=>{if(!e.ownerRef||!equipmentById.has(String(e.ownerRef)))add(errors,'PORT_OWNER_NOT_FOUND',e.elementId,{ownerRef:e.ownerRef});});
  elements.filter(x=>x.elementType==='CONNECTION').forEach(e=>{
   if(!equipmentById.has(e.from))add(errors,'UNKNOWN_CONNECTION_SOURCE',e.elementId,{equipmentRef:e.from});
   if(!equipmentById.has(e.to))add(errors,'UNKNOWN_CONNECTION_TARGET',e.elementId,{equipmentRef:e.to});
   if(e.from===e.to)add(errors,'SELF_REFERENCING_CONNECTION',e.elementId,{equipmentRef:e.from});
   [['fromPort',e.from],['toPort',e.to]].forEach(([field,endpoint])=>{
    const ref=e[field];if(!ref)return;
    const port=portById.get(String(ref));
    if(!port)add(errors,'UNKNOWN_CONNECTION_PORT',e.elementId,{field,portRef:String(ref)});
    else{const owner=String(port.equipmentRef||port.equipmentId||port.assetId||'');if(owner!==endpoint)add(errors,'PORT_ENDPOINT_OWNER_MISMATCH',e.elementId,{field,portRef:String(ref),expectedEquipmentRef:endpoint,actualEquipmentRef:owner});const direction=String(port.direction||'').toUpperCase();if((field==='fromPort'&&['IN','INPUT'].includes(direction))||(field==='toPort'&&['OUT','OUTPUT'].includes(direction)))add(errors,'PORT_DIRECTION_MISMATCH',e.elementId,{field,portRef:String(ref),direction});}
   });
  });
  const domainRecordIds=new Set();Object.values(project.domains||{}).forEach(bucket=>{if(!bucket||typeof bucket!=='object')return;Object.entries(bucket).forEach(([key,rows])=>{if(key!=='records'&&Array.isArray(rows))rows.forEach(row=>{const id=row?.id??row?.recordId??row?.sampleId;if(id!==undefined&&id!==null)domainRecordIds.add(String(id));});});});
  const knownOwners=new Set([...equipmentById.keys(),...sceneIds,...sceneComponentIds,...(project.links||[]).map(x=>String(x.id)),...domainRecordIds,...Object.keys(project.domains||{})]);
  const unitByField={capacity:'t/h',availability:'%',power:'kW',powerKw:'kW',eff:'%','dims.length':'m','dims.width':'m','dims.height':'m'};
  (project.dataCatalog||[]).forEach(record=>{
   const id=String(record.id||'');register({id,projectId:record.projectId,elementType:'PARAMETER',sourceRefs:[record.sourceRef].filter(Boolean),status:String(record.dataStatus||'UNKNOWN'),ownerRef:record.entityRef||null,parameterKey:String(record.field||record.key||''),unit:String(record.unit||''),sourceRevision:record.sourceRevision??record.recordRevision??null});
   if(record.entityRef&&!knownOwners.has(String(record.entityRef)))add(errors,'PARAMETER_OWNER_NOT_FOUND',id,{ownerRef:String(record.entityRef)});
   if(record.applyToModel===true){
    if(!record.entityRef||!record.field)add(errors,'INCOMPLETE_PARAMETER_BINDING',id,{ownerRef:record.entityRef||null,field:record.field||null});
    const expected=unitByField[String(record.field||'')];
    if(expected&&String(record.unit)!==expected)add(errors,'PARAMETER_UNIT_MISMATCH',id,{field:String(record.field),expectedUnit:expected,actualUnit:String(record.unit||'')});
    if(['SYNTHETIC','UNKNOWN'].includes(String(record.dataStatus||'UNKNOWN').toUpperCase()))add(warnings,'UNVERIFIED_PARAMETER_USED',id,{dataStatus:String(record.dataStatus||'UNKNOWN')});
   }
   if(!record.sourceRef)add(warnings,'PARAMETER_WITHOUT_SOURCE',id,{parameterKey:String(record.key||'')});
  });
  (Array.isArray(process.streams)?process.streams:[]).forEach(stream=>{
   const id=String(stream?.id||stream?.streamId||'');register({id,projectId:stream?.projectId,elementType:'STREAM',sourceRefs:[stream?.sourceRef].filter(Boolean),status:String(stream?.status||'UNKNOWN'),connectionRef:stream?.connectionRef||stream?.linkRef||null,fromPort:stream?.fromPort||null,toPort:stream?.toPort||null});
   if(!stream?.connectionRef&&!stream?.linkRef)add(warnings,'STREAM_WITHOUT_CONNECTION',id,{});
   else if(!connectionById.has(String(stream.connectionRef||stream.linkRef)))add(errors,'STREAM_CONNECTION_NOT_FOUND',id,{connectionRef:String(stream.connectionRef||stream.linkRef)});
  });
  const runs=Array.isArray(project.runs)?project.runs:[];
  runs.forEach(run=>{
   const id=String(run.run_id||'UNKNOWN');
   if(String(run.project_id||run.projectId||projectId)!==projectId)add(errors,'RUN_PROJECT_MISMATCH',id,{runProjectId:run.project_id||run.projectId,projectId});
   if(!run.model_snapshot||!run.model_fingerprint)add(errors,'RUN_MISSING_IMMUTABLE_SNAPSHOT',id,{});
   else{
    if(Number(run.model_snapshot.revision)!==Number(run.model_revision))add(errors,'RUN_REVISION_MISMATCH',id,{runRevision:Number(run.model_revision),snapshotRevision:Number(run.model_snapshot.revision)});
    if(run.model_snapshot.projectId&&String(run.model_snapshot.projectId)!==projectId)add(errors,'RUN_SNAPSHOT_PROJECT_MISMATCH',id,{snapshotProjectId:String(run.model_snapshot.projectId),projectId});
   }
   if(!run.solver_version||String(run.solver_version)==='UNVERSIONED')add(warnings,'RUN_SOLVER_VERSION_UNSPECIFIED',id,{solver:String(run.solver||'UNSPECIFIED')});
   if(run.result&&Number.isFinite(Number(run.result.modelRevision))&&Number(run.result.modelRevision)!==Number(run.model_revision))add(errors,'RUN_RESULT_REVISION_MISMATCH',id,{runRevision:Number(run.model_revision),resultRevision:Number(run.result.modelRevision)});
   (Array.isArray(run.result?.edgeResults)?run.result.edgeResults:[]).forEach(edge=>{
    const connection=connectionById.get(String(edge.id||''));
    if(!connection)add(errors,'SOLVED_EDGE_CONNECTION_NOT_FOUND',id,{edgeId:String(edge.id||''),from:edge.from||null,to:edge.to||null});
    else if(String(connection.from)!==String(edge.from)||String(connection.to)!==String(edge.to))add(errors,'SOLVED_EDGE_ENDPOINT_MISMATCH',id,{edgeId:String(edge.id),expectedFrom:String(connection.from),expectedTo:String(connection.to),actualFrom:String(edge.from),actualTo:String(edge.to)});
   });
   if(run.model_revision!==undefined&&Number(run.model_revision)>revision)add(errors,'RUN_FROM_FUTURE_REVISION',id,{runRevision:Number(run.model_revision),currentRevision:revision});
  });
  return {contract:'EER',contractVersion:'1.0.0',projectId,modelRevision:revision,readOnly:true,valid:errors.length===0,summary:{elements:elements.length,equipment:elements.filter(x=>x.elementType==='EQUIPMENT').length,sceneObjects:elements.filter(x=>x.elementType==='SCENE_OBJECT').length,sceneComponents:elements.filter(x=>x.elementType==='SCENE_COMPONENT'&&!x.orphaned).length,ports:elements.filter(x=>x.elementType==='PORT').length,connections:elements.filter(x=>x.elementType==='CONNECTION').length,streams:elements.filter(x=>x.elementType==='STREAM').length,parameters:elements.filter(x=>x.elementType==='PARAMETER').length,runs:runs.length,errors:errors.length,warnings:warnings.length},elements,errors,warnings};
 }

 root.SargazAssetRegistry=Object.freeze({list,get,audit,contract,subscribe});
})(window);
