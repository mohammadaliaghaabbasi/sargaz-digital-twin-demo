/* Read-only unified identity projection over the canonical Working project collections. */
(function(root){
 'use strict';
 const clone=value=>JSON.parse(JSON.stringify(value));
 const STORE=()=>root.SargazProjectStore;
 const LAYERS={equipment:'plantEquipment',sceneObject:null,processConnection:'processConnections'};
 function build(){
  const store=STORE();if(!store)throw new Error('SargazProjectStore is not ready.');
  const p=store.load(),items=[];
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
  (p.links||[]).forEach(x=>items.push({
   id:String(x.id),recordType:'processConnection',objectType:String(x.kind||'process-stream'),name:String(x.name||x.id),
   layer:'processConnections',from:String(x.from||''),to:String(x.to||''),fromPort:x.fromPort||null,toPort:x.toPort||null,
   visible:x.visible!==false,enabled:x.enabled!==false,geometryStatus:'NOT_APPLICABLE',source:String(x.source||'UNKNOWN'),
   sourceRef:x.sourceRef||null,revision:Number(p.model?.revision||0),raw:x
  }));
  return {project:p,items};
 }
 function audit(){
  const {project,items}=build(),seen=new Map(),duplicates=[],invalid=[],unlinkedData=[];
  items.forEach(item=>{if(!item.id.trim())invalid.push({id:item.id,reason:'EMPTY_ID'});if(seen.has(item.id))duplicates.push({id:item.id,records:[seen.get(item.id),item.recordType]});else seen.set(item.id,item.recordType);
   if(['DESIGN','AS_BUILT','SURVEYED','OPERATING'].includes(item.geometryStatus)&&(!item.sourceRef||!item.raw?.approvedBy))invalid.push({id:item.id,reason:'MISSING_GEOMETRY_PROVENANCE'});
  });
  const assetIds=new Set(items.filter(x=>x.recordType!=='processConnection').map(x=>x.id));
  (project.dataCatalog||[]).forEach(row=>{const ref=row.entityRef||row.assetId;if(ref&&!assetIds.has(String(ref)))unlinkedData.push({recordId:row.id,entityRef:String(ref)});});
  const linkIds=new Set(items.filter(x=>x.recordType==='processConnection').map(x=>x.id));
  (project.links||[]).forEach(link=>{if(!assetIds.has(String(link.from))||!assetIds.has(String(link.to)))invalid.push({id:link.id,reason:'UNKNOWN_ENDPOINT'});});
  return {valid:duplicates.length===0&&invalid.length===0,revision:Number(project.model?.revision||0),total:items.length,counts:{equipment:items.filter(x=>x.recordType==='equipment').length,sceneObjects:items.filter(x=>x.recordType==='sceneObject').length,processConnections:linkIds.size},duplicates,invalid,unlinkedData};
 }
 function list(filter={}){
  const items=build().items;
  return clone(items.filter(x=>(!filter.recordType||x.recordType===filter.recordType)&&(!filter.layer||x.layer===filter.layer)&&(!filter.query||[x.id,x.name,x.objectType,x.layer].join(' ').toLowerCase().includes(String(filter.query).toLowerCase()))));
 }
 function get(id){return clone(list().find(x=>x.id===String(id))||null);}
 function subscribe(callback){if(typeof callback!=='function')throw new TypeError('callback must be a function');return STORE().subscribe(()=>callback({revision:audit().revision,summary:audit()}));}
 root.SargazAssetRegistry=Object.freeze({list,get,audit,subscribe});
})(window);
