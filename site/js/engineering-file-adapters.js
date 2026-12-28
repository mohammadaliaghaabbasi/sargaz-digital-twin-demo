/* Real-file intake adapters and specialist review queue.
 * CSV is native. XLSX, PDF and DXF require the named parser libraries to be loaded/injected.
 * DWG is deliberately blocked until a licensed/validated converter is configured.
 */
(function(root){
 'use strict';
 const clone=x=>JSON.parse(JSON.stringify(x));
 const text=x=>String(x??'');
 const ext=name=>(text(name).split('.').pop()||'').toLowerCase();
 const hash=async buffer=>{
  if(!root.crypto?.subtle)return null;
  const digest=await root.crypto.subtle.digest('SHA-256',buffer);
  return 'sha256:'+Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
 };
 function parseCSV(source){
  const rows=[];let row=[],cell='',quoted=false;
  for(let i=0;i<source.length;i++){
   const c=source[i],n=source[i+1];
   if(quoted){if(c==='"'&&n==='"'){cell+='"';i++;}else if(c==='"')quoted=false;else cell+=c;}
   else if(c==='"')quoted=true;
   else if(c===','){row.push(cell);cell='';}
   else if(c==='\n'){row.push(cell);rows.push(row);row=[];cell='';}
   else if(c!=='\r')cell+=c;
  }
  if(quoted)throw new Error('CSV_QUOTE_NOT_CLOSED');
  if(cell.length||row.length){row.push(cell);rows.push(row);}
  const nonempty=rows.filter(r=>r.some(v=>String(v).trim()!==''));
  if(!nonempty.length)return [];
  const headers=nonempty.shift().map((h,i)=>String(h).trim()||'column_'+(i+1));
  return nonempty.map((r,index)=>{const out={};headers.forEach((h,i)=>out[h]=r[i]??'');return {sourceRow:index+2,values:out};});
 }
 async function parseFile(file,options={}){
  if(!file||typeof file.arrayBuffer!=='function')throw new TypeError('A browser File is required.');
  const extn=ext(file.name),buffer=await file.arrayBuffer(),bytes=new Uint8Array(buffer);
  const base={fileName:file.name,mediaType:file.type||'application/octet-stream',size:file.size,checksum:await hash(buffer)};
  if(extn==='csv'){
   const decoded=new TextDecoder(options.encoding||'utf-8',{fatal:false}).decode(bytes);
   return {...base,format:'csv',records:parseCSV(decoded).map(r=>({...r,sourceRef:file.name+':row='+r.sourceRow,quality:'unknown'})),warnings:[]};
  }
  if(extn==='xlsx'||extn==='xls'){
   const XLSX=options.XLSX||root.XLSX;if(!XLSX?.read)throw new Error('XLSX_PARSER_NOT_LOADED: load SheetJS XLSX before importing spreadsheets.');
   const wb=XLSX.read(buffer,{type:'array',cellDates:true,cellText:false});
   const records=[];for(const name of wb.SheetNames){const sheet=wb.Sheets[name];const matrix=XLSX.utils.sheet_to_json(sheet,{header:1,raw:true,defval:null});if(!matrix.length)continue;const headers=matrix[0].map((h,i)=>text(h).trim()||'column_'+(i+1));matrix.slice(1).forEach((row,i)=>{if(row.every(v=>v===null||v===''))return;const values={};headers.forEach((h,j)=>values[h]=row[j]??null);records.push({sheet:name,sourceRow:i+2,sourceRef:file.name+':sheet='+name+':row='+(i+2),values,quality:'unknown'});});}
   return {...base,format:'xlsx',records,warnings:[]};
  }
  if(extn==='pdf'){
   const pdfjs=options.pdfjsLib||root.pdfjsLib;if(!pdfjs?.getDocument)throw new Error('PDF_PARSER_NOT_LOADED: load PDF.js before importing PDF documents.');
   const task=pdfjs.getDocument({data:bytes});const pdf=await task.promise;const records=[];
   for(let pageNo=1;pageNo<=pdf.numPages;pageNo++){const page=await pdf.getPage(pageNo);const content=await page.getTextContent();const items=content.items||[];const lines=[];let current=[],lastY=null;for(const item of items){const y=item.transform?.[5]??0;if(lastY!==null&&Math.abs(y-lastY)>2){lines.push(current.join(''));current=[];}current.push(item.str||'');lastY=y;}if(current.length)lines.push(current.join(''));records.push({sourcePage:pageNo,sourceRef:file.name+':page='+pageNo,text:lines.join('\n'),quality:'unknown'});}
   return {...base,format:'pdf',pageCount:pdf.numPages,records,warnings:['PDF_TEXT_EXTRACTION_ONLY: scanned pages require OCR and human verification.']};
  }
  if(extn==='dxf'){
   const DxfParser=options.DxfParser||root.DxfParser;if(!DxfParser)throw new Error('DXF_PARSER_NOT_LOADED: load dxf-parser before importing DXF.');
   const decoded=new TextDecoder().decode(bytes);const parser=typeof DxfParser==='function'?new DxfParser():DxfParser;
   const drawing=parser.parseSync(decoded);const entities=drawing.entities||[];
   return {...base,format:'dxf',coordinate:{units:drawing.header?.['$INSUNITS']??null,crs:null,datum:null,axisOrder:'X,Y,Z',northReference:null},records:entities.map((entity,i)=>({recordId:'DXF-'+String(i+1).padStart(6,'0'),entityType:entity.type,layer:entity.layer||null,geometry:clone(entity),sourceRef:file.name+':entity='+i,quality:'unknown'})),warnings:['DXF_COORDINATE_REFERENCE_NOT_INFERRED: confirm CRS, datum, units and origin before geometry transforms.']};
  }
  if(extn==='dwg')throw new Error('DWG_CONVERSION_REQUIRED: convert with an approved DWG engine to DXF; retain original DWG and converter/version provenance.');
  throw new Error('UNSUPPORTED_FILE_TYPE: '+(extn||'no extension'));
 }
 function createReviewSession({projectId,packageId,sourceType,sourceRevision,owner}={}){
  if(!projectId||!packageId)throw new Error('PROJECT_AND_PACKAGE_IDS_REQUIRED');
  let records=[],decisions=new Map(),revision=0;
  const assertId=id=>{if(!records.some(r=>r.recordId===id))throw new Error('RECORD_NOT_FOUND:'+id);};
  return Object.freeze({
   load(extracted){records=(extracted||[]).map((r,i)=>({...clone(r),recordId:r.recordId||'REC-'+String(i+1).padStart(6,'0'),reviewStatus:'pending'}));decisions.clear();revision++;return this.summary();},
   edit(id,patch){assertId(id);records=records.map(r=>r.recordId===id?{...r,...clone(patch),reviewStatus:'edited'}:r);decisions.delete(id);revision++;return this.get(id);},
   approve(id,reviewer,evidence){assertId(id);if(!text(reviewer).trim()||!text(evidence).trim())throw new Error('REVIEWER_AND_EVIDENCE_REQUIRED');decisions.set(id,{status:'approved',reviewer:text(reviewer),evidence:text(evidence)});revision++;return this.get(id);},
   reject(id,reviewer,reason){assertId(id);if(!text(reviewer).trim()||!text(reason).trim())throw new Error('REVIEWER_AND_REASON_REQUIRED');decisions.set(id,{status:'rejected',reviewer:text(reviewer),reason:text(reason)});revision++;return this.get(id);},
   get(id){assertId(id);const r=records.find(x=>x.recordId===id);return {...clone(r),decision:clone(decisions.get(id)||{status:'pending'})};},
   list(){return records.map(r=>({...clone(r),decision:clone(decisions.get(r.recordId)||{status:'pending'})}));},
   summary(){const list=this.list();return {projectId,packageId,sourceType,sourceRevision,owner,revision,total:list.length,approved:list.filter(r=>r.decision.status==='approved').length,rejected:list.filter(r=>r.decision.status==='rejected').length,pending:list.filter(r=>r.decision.status==='pending').length};},
   buildApprovedBatch({mappingByRecordId={}}={}){
    const list=this.list(),pending=list.filter(r=>r.decision.status==='pending');if(pending.length)throw new Error('REVIEW_PENDING_RECORDS:'+pending.map(r=>r.recordId).join(','));
    const approved=list.filter(r=>r.decision.status==='approved').map(r=>{const mapping=mappingByRecordId[r.recordId];if(!mapping?.targetId||!mapping?.targetType)throw new Error('APPROVED_RECORD_REQUIRES_TARGET_MAPPING:'+r.recordId);return {recordId:r.recordId,projectId,packageId,sourceType,sourceRevision,sourceRef:r.sourceRef||null,quality:r.quality||'unknown',payload:clone(r),mapping:clone(mapping),review:clone(r.decision)};});
    return {projectId,packageId,sourceRevision,reviewRevision:revision,records:approved,recordCount:approved.length,immutable:true};
   },
   async applyApprovedBatch(batch,handlers={}){
    if(!batch||batch.projectId!==projectId||batch.packageId!==packageId)throw new Error('IMPORT_BATCH_IDENTITY_MISMATCH');
    if(typeof handlers.applyToWorkingModel!=='function')throw new Error('WORKING_MODEL_APPLIER_REQUIRED');
    if(typeof handlers.rebuildScene!=='function')throw new Error('SCENE_REBUILDER_REQUIRED');
    if(typeof handlers.runSimulation!=='function')throw new Error('SIMULATION_RUNNER_REQUIRED');
    const before=await handlers.getWorkingRevision?.();const applied=await handlers.applyToWorkingModel(clone(batch),{projectId,expectedRevision:before});
    if(!applied||applied.projectId!==projectId||!applied.revision)throw new Error('WORKING_MODEL_APPLY_NOT_CONFIRMED');
    const scene=await handlers.rebuildScene({projectId,revision:applied.revision,changes:applied.changes||[]});
    const simulation=await handlers.runSimulation({projectId,revision:applied.revision,sourcePackageId:packageId});
    return {projectId,packageId,previousRevision:before??null,workingRevision:applied.revision,scene,simulation,status:'applied'};
   }
  });
 }
 const api=Object.freeze({parseCSV,parseFile,createReviewSession,formats:['csv','xlsx','xls','pdf','dxf'],blockedFormats:{dwg:'Requires approved DWG-to-DXF conversion with provenance.'}});
 root.SargazEngineeringFileAdapters=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
