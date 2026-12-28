/* Expert engineering source-package intake contract. No automatic engineering inference. */
(function(root){
 'use strict';
 const TYPES=new Set(['survey-cad','oem-equipment','pfd-pid','laboratory','operational']);
 const STATUSES=new Set(['draft','received','under-review','approved','rejected','superseded']);
 const QUALITIES=new Set(['measured','verified-document','operator-entered','estimated','synthetic','unknown']);
 const clone=x=>JSON.parse(JSON.stringify(x));
 const nonempty=x=>typeof x==='string'&&x.trim().length>0;
 function normalizePackage(input){
  if(!input||typeof input!=='object')throw new TypeError('Source package is required.');
  return {schemaVersion:'1.0.0',packageId:String(input.packageId||''),projectId:String(input.projectId||''),sourceType:String(input.sourceType||''),title:String(input.title||''),sourceOrganization:String(input.sourceOrganization||''),owner:String(input.owner||''),sourceRevision:String(input.sourceRevision||''),documentDate:String(input.documentDate||''),receivedAt:String(input.receivedAt||''),status:String(input.status||'received'),confidentiality:String(input.confidentiality||'restricted'),files:Array.isArray(input.files)?clone(input.files):[],coordinate:clone(input.coordinate||null),units:clone(input.units||{}),records:Array.isArray(input.records)?clone(input.records):[],approvals:Array.isArray(input.approvals)?clone(input.approvals):[],notes:String(input.notes||'')};
 }
 function validatePackage(p){
  const errors=[],warnings=[];
  if(!p||typeof p!=='object')return {valid:false,errors:['PACKAGE_REQUIRED'],warnings};
  if(p.schemaVersion!=='1.0.0')errors.push('UNSUPPORTED_SCHEMA_VERSION');
  for(const [field,code] of [['packageId','PACKAGE_ID_REQUIRED'],['projectId','PROJECT_ID_REQUIRED'],['title','TITLE_REQUIRED'],['owner','OWNER_REQUIRED'],['sourceRevision','SOURCE_REVISION_REQUIRED']])if(!nonempty(p[field]))errors.push(code);
  if(!TYPES.has(p.sourceType))errors.push('UNSUPPORTED_SOURCE_TYPE');
  if(!STATUSES.has(p.status))errors.push('INVALID_PACKAGE_STATUS');
  if(!Array.isArray(p.files)||p.files.length===0)errors.push('SOURCE_FILE_REQUIRED');
  (p.files||[]).forEach((f,i)=>{if(!nonempty(f.fileId))errors.push('FILE_ID_REQUIRED:'+i);if(!nonempty(f.fileName))errors.push('FILE_NAME_REQUIRED:'+i);if(!nonempty(f.mediaType))warnings.push('MEDIA_TYPE_MISSING:'+i);if(f.checksum&& !/^(sha256:)?[a-fA-F0-9]{64}$/.test(f.checksum))errors.push('INVALID_FILE_CHECKSUM:'+i);});
  if(p.sourceType==='survey-cad'){
   if(!p.coordinate||!nonempty(p.coordinate.crs)||!nonempty(p.coordinate.datum)||!nonempty(p.coordinate.units)||!nonempty(p.coordinate.axisOrder)||!nonempty(p.coordinate.origin)||!Number.isFinite(Number(p.coordinate.tolerance))||Number(p.coordinate.tolerance)<=0)errors.push('SURVEY_COORDINATE_CONTRACT_INCOMPLETE');
   if(!nonempty(p.coordinate?.northReference))warnings.push('NORTH_REFERENCE_NOT_DECLARED');
  }
  if(p.sourceType==='oem-equipment'&&!p.records.length)errors.push('OEM_EQUIPMENT_RECORDS_REQUIRED');
  if(p.sourceType==='pfd-pid'&&!p.records.length)errors.push('PROCESS_GRAPH_RECORDS_REQUIRED');
  if(p.sourceType==='laboratory'&&!p.records.length)errors.push('LAB_RESULT_RECORDS_REQUIRED');
  if(p.sourceType==='operational'&&!p.records.length)errors.push('OPERATIONAL_RECORDS_REQUIRED');
  const requiredByType={
   'survey-cad':['geometryType'],
   'oem-equipment':['equipmentTag','manufacturer','model'],
   'pfd-pid':['recordKind','sourceTag'],
   'laboratory':['sampleId','analyte','method','value','unit','timestamp'],
   'operational':['tag','value','unit','timestamp','timeZone']
  };
  (p.records||[]).forEach((r,i)=>{
   (requiredByType[p.sourceType]||[]).forEach(field=>{if(r[field]===undefined||r[field]===null||r[field]==='')errors.push('SOURCE_TYPE_FIELD_REQUIRED:'+field+':'+i);});
   if(p.sourceType==='pfd-pid'&&r.recordKind==='connection'&&(!nonempty(r.fromRef)||!nonempty(r.toRef)))errors.push('PROCESS_CONNECTION_ENDPOINTS_REQUIRED:'+i);
   if(p.sourceType==='survey-cad'&&r.geometryType==='point'&&!Array.isArray(r.coordinates))errors.push('SURVEY_POINT_COORDINATES_REQUIRED:'+i);
  });
  const ids=new Set();
  (p.records||[]).forEach((r,i)=>{
   if(!nonempty(r.recordId))errors.push('RECORD_ID_REQUIRED:'+i);
   else if(ids.has(r.recordId))errors.push('DUPLICATE_RECORD_ID:'+r.recordId);else ids.add(r.recordId);
   if(!nonempty(r.sourceRef))errors.push('RECORD_SOURCE_REF_REQUIRED:'+i);
   if(!nonempty(r.quality)||!QUALITIES.has(r.quality))errors.push('RECORD_QUALITY_INVALID:'+i);
   if(r.value!==undefined&&(!nonempty(r.unit)||!nonempty(r.timestamp)))errors.push('VALUE_UNIT_TIMESTAMP_REQUIRED:'+i);
   if(r.mapping?.targetId&&!nonempty(r.mapping.targetType))errors.push('MAPPING_TARGET_TYPE_REQUIRED:'+i);
   if(r.mapping?.status==='approved'&&(!nonempty(r.mapping.targetId)||!nonempty(r.mapping.approvedBy)||!nonempty(r.mapping.approvalRef)))errors.push('APPROVED_MAPPING_EVIDENCE_REQUIRED:'+i);
  });
  if(p.status==='approved'&&!(p.approvals||[]).some(a=>nonempty(a.approver)&&nonempty(a.role)&&nonempty(a.approvalRef)))errors.push('PACKAGE_APPROVAL_EVIDENCE_REQUIRED');
  if(p.status==='approved'&&p.records.some(r=>r.mapping?.status==='pending'))warnings.push('PACKAGE_HAS_UNRESOLVED_RECORD_MAPPINGS');
  return {valid:errors.length===0,errors,warnings};
 }
 function validateMappings(records,knownTargets){
  const targets=new Set((knownTargets||[]).map(x=>String(x.id))),errors=[],pending=[];
  (records||[]).forEach(r=>{const m=r.mapping||{};if(!m.targetId||m.status!=='approved'){pending.push(r.recordId);return;}if(!targets.has(String(m.targetId)))errors.push({recordId:r.recordId,code:'UNKNOWN_TARGET_ID',targetId:m.targetId});if(!nonempty(m.approvedBy)||!nonempty(m.approvalRef))errors.push({recordId:r.recordId,code:'MAPPING_APPROVAL_REQUIRED'});});
  return {valid:errors.length===0,errors,pending};
 }
 function buildImportPlan(p,context){
  const validation=validatePackage(p),ctx=context||{},errors=[...validation.errors],warnings=[...validation.warnings];
  if(ctx.projectId&&p.projectId!==ctx.projectId)errors.push('PROJECT_ID_MISMATCH');
  if(ctx.existingPackageIds?.includes(p.packageId))errors.push('DUPLICATE_PACKAGE_ID');
  const mapping=validateMappings(p.records||[],ctx.knownTargets||[]);
  errors.push(...mapping.errors.map(x=>x.code+':'+x.recordId));
  if(mapping.pending.length)warnings.push('UNRESOLVED_MAPPINGS:'+mapping.pending.join(','));
  const ready=errors.length===0&&p.status==='approved'&&mapping.pending.length===0;
  return {accepted:ready,packageId:p.packageId,projectId:p.projectId,sourceType:p.sourceType,sourceRevision:p.sourceRevision,errors,warnings,pendingMappings:mapping.pending,mutations:ready?(p.records||[]).map(r=>({recordId:r.recordId,targetId:r.mapping.targetId,targetType:r.mapping.targetType,sourceRef:r.sourceRef,quality:r.quality,value:r.value,unit:r.unit,timestamp:r.timestamp})):[],policy:'NO_MUTATION_UNLESS_PACKAGE_AND_ALL_MAPPINGS_ARE_APPROVED'};
 }
 function createAdapterRegistry(){
  const adapters=new Map();
  return Object.freeze({register(id,adapter){if(!nonempty(id)||!adapter||typeof adapter.validate!=='function'||typeof adapter.transform!=='function')throw new Error('Adapter requires ID, validate and transform.');if(adapters.has(id))throw new Error('Adapter ID already registered.');adapters.set(id,adapter);return id;},get(id){return adapters.get(id)||null;},list(){return [...adapters.keys()];}});
 }
 const api=Object.freeze({normalizePackage,validatePackage,validateMappings,buildImportPlan,createAdapterRegistry,sourceTypes:[...TYPES],qualities:[...QUALITIES],statuses:[...STATUSES]});
 root.SargazEngineeringIntake=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
