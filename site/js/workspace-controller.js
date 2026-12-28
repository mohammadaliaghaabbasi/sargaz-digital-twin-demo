(()=>{'use strict';
const $=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let project=null,selected=null,selectedSceneObjectId=null,selectedSceneComponentId=null,selectedSceneAssemblyId=null,selectedLinkId=null,lastResult=null,initialized=false,editingDataId=null,engineeringReviewSession=null,engineeringReviewFile=null,engineeringReviewBaseRevision=null,engineeringReviewParsed=null,engineeringReviewCommitted=false,engineeringReviewCommittedIds=new Set();
function init(){
 if(initialized)return;
 if(!window.SargazSceneAPI||!window.SargazProjectStore){setTimeout(init,100);return;}
 project=window.SargazProjectStore.load();window.SargazProjectStore.ensureBaselineGeometry();initialized=true;$('ws-data-value').disabled=$('ws-data-status').value==='UNKNOWN';$('ws-data-apply').disabled=true;$('ws-eng-apply-batch').disabled=true;$('ws-eng-project-id').value=project.projectId;
 document.querySelectorAll('[data-workspace-tab]').forEach(b=>b.addEventListener('click',()=>showTab(b.dataset.workspaceTab)));
 const params=new URLSearchParams(location.search),requested=params.get('mode');
 if(requested&&['equipment','mine','tests','scenarios','data'].includes(requested))showTab(requested);
 window.SargazProjectStore.subscribe(()=>{project=window.SargazProjectStore.load();renderEquipment();renderSceneObjects();renderSceneComponents();renderConnectionOptions();renderRevision();renderDataRegister();renderIntegrity();renderBaselineComparison();});
 window.addEventListener('sargaz:scene-selection',e=>{const current=window.SargazProjectStore.load();if(current.equipment.some(item=>item.id===e.detail.id)){selected=e.detail.id;renderEquipment();}});
 window.addEventListener('sargaz:scene-component-selection',e=>{selectedSceneComponentId=e.detail.id;const item=window.SargazProjectStore.getSceneComponents().find(x=>x.id===selectedSceneComponentId);selectedSceneAssemblyId=item?.kind==='ASSEMBLY'?item.id:(item?.ownerId||null);renderSceneComponents();});
 $('ws-baseline-toggle').addEventListener('click',()=>{const button=$('ws-baseline-toggle'),visible=button.getAttribute('aria-pressed')!=='true',result=window.SargazSceneAPI.showBaselineComparison(visible);button.setAttribute('aria-pressed',String(visible));button.textContent=visible?'پنهان‌کردن اختلاف با مرجع':'نمایش اختلاف با مدل مرجع';message(visible?'خطوط کهربایی=هندسه مرجع · خطوط سبز=هندسه مدل کاری. تعداد اجسام مرجع '+result.baselineObjects+' و کاری '+result.workingObjects+'.':'لایه مقایسه هندسی پنهان شد.');});
 $('ws-baseline-set').addEventListener('click',()=>{if(!confirm('وضعیت فعلی داده‌ها، تجهیزات، اتصالات و هندسه به‌عنوان مرجع جدید ثبت شود؟ مرجع قبلی در تاریخچه Undo باقی می‌ماند.'))return;try{window.SargazProjectStore.setBaselineFromCurrent();window.SargazProjectStore.ensureBaselineGeometry();window.SargazSceneAPI.showBaselineComparison(false);$('ws-baseline-toggle').setAttribute('aria-pressed','false');$('ws-baseline-toggle').textContent='نمایش اختلاف با مدل مرجع';renderBaselineComparison();message('نسخه مرجع جدید ثبت شد؛ ویرایش‌های بعدی فقط روی مدل کاری اعمال می‌شوند.');}catch(error){message('ثبت مرجع ناموفق بود: '+error.message);}});
 $('ws-baseline-reset').addEventListener('click',()=>{if(!confirm('تمام تغییرات مدل کاری در تجهیزات، اتصالات و داده‌ها با نسخه مرجع جایگزین شوند؟ تاریخچه اجراها حفظ می‌شود اما نتایج نسخه‌های قدیمی منقضی خواهند شد.'))return;try{window.SargazProjectStore.resetWorkingToBaseline();renderBaselineComparison();message('مدل کاری از نسخه مرجع بازسازی شد. تاریخچه نتایج حفظ و نسخه‌های قدیمی علامت‌گذاری می‌شوند.');}catch(error){message('بازگردانی ناموفق بود: '+error.message);}});
 $('ws-object-add').addEventListener('click',addSceneObject);
 $('ws-object-save').addEventListener('click',saveSceneObject);
 $('ws-object-duplicate').addEventListener('click',duplicateSceneObject);
 $('ws-object-visibility').addEventListener('click',toggleSceneObjectVisibility);
 $('ws-object-delete').addEventListener('click',deleteSceneObject);
 $('ws-object-clear-layer').addEventListener('click',clearSceneObjectLayer);
 $('ws-scene-object-list').addEventListener('click',handleSceneObjectListClick);
 $('ws-add').addEventListener('click',addEquipment);
 $('ws-save-edit').addEventListener('click',saveEdit);
 $('ws-delete').addEventListener('click',deleteEquipment);
 $('ws-equipment-duplicate').addEventListener('click',duplicateSelectedEquipment);
 $('ws-equipment-clear-type').addEventListener('click',clearEquipmentGroup);
  $('ws-equipment-search').addEventListener('input',renderEquipment);
  $('ws-equipment-filter').addEventListener('change',renderEquipment);
  document.querySelectorAll('[data-equipment-view]').forEach(button=>button.addEventListener('click',()=>showEquipmentView(button.dataset.equipmentView)));
  $('ws-component-search').addEventListener('input',renderSceneComponents);
  $('ws-component-layer').addEventListener('change',renderSceneComponents);
  $('ws-component-kind').addEventListener('change',renderSceneComponents);
  $('ws-component-assemblies').addEventListener('click',handleSceneComponentClick);
  $('ws-component-parts').addEventListener('click',handleSceneComponentClick);
  $('ws-component-save').addEventListener('click',saveSceneComponent);
  $('ws-component-focus').addEventListener('click',()=>{if(selectedSceneComponentId)window.SargazSceneAPI.focusSceneComponent(selectedSceneComponentId);});
  $('ws-component-visibility').addEventListener('click',toggleSceneComponentVisibility);
  $('ws-component-audit').addEventListener('click',runSceneComponentAudit);
 $('ws-equipment-list').addEventListener('click',e=>{const b=e.target.closest('[data-eq-visibility]');if(!b)return;e.stopPropagation();try{const id=b.dataset.eqVisibility,p=window.SargazProjectStore.load(),item=p.equipment.find(x=>x.id===id);if(!item)return;const next=item.visible===false;window.SargazSceneAPI.setEquipmentVisibility(id,next);renderEquipment();message(next?'تجهیز دوباره در صحنه نمایش داده شد.':'تجهیز از صحنه مخفی شد؛ از همین فهرست قابل بازیابی است.');}catch(error){message('خطا: '+error.message);}});
 $('ws-undo').addEventListener('click',()=>{const p=window.SargazProjectStore.undo();if(p){selected=null;renderEquipment();renderRevision();message('آخرین تغییر پروژه بازگردانی شد.');}});
 $('ws-redo').addEventListener('click',()=>{const p=window.SargazProjectStore.redo();if(p){selected=null;renderEquipment();renderRevision();message('تغییر بازگردانی‌شده دوباره اعمال شد.');}});
 $('ws-place').addEventListener('click',()=>{if(selected&&window.SargazSceneAPI.startPlacement(selected))message('روی صحنه حرکت دهید؛ سپس جانمایی را تأیید یا لغو کنید.');});
 $('ws-commit').addEventListener('click',()=>{if(window.SargazSceneAPI.commitPlacement())message('جانمایی تأیید و ذخیره شد.');});
 $('ws-cancel').addEventListener('click',()=>{window.SargazSceneAPI.cancelPlacement();message('جانمایی لغو شد.');});
 $('ws-connect').addEventListener('click',connect);
 $('ws-overlay').addEventListener('click',()=>{const result=window.SargazSceneAPI.showProcessOverlay(true);message('مسیرهای اتصال canonical روی صحنه نمایش داده شد ('+result.drawn+' مسیر). این لایه توپولوژی و محدودیت ثبت‌شده اتصال را نشان می‌دهد، نه دبی حل‌شده واقعی. '+(result.skipped?'مسیر غیرقابل ترسیم: '+result.skipped:''));});
 $('ws-save-endpoints').addEventListener('click',saveEndpoints);
 $('ws-advise').addEventListener('click',runAdvisor);
 $('ws-links').addEventListener('click',handleProcessLinkListClick);
 $('ws-link-save').addEventListener('click',saveProcessLink);
 $('ws-link-clear').addEventListener('click',clearProcessLinks);
 $('ws-export').addEventListener('click',exportProject);
 $('ws-export-runs').addEventListener('click',exportRunsCSV);
 $('ws-import').addEventListener('click',()=>$('ws-import-file').click());
 $('ws-import-file').addEventListener('change',importProject);
 $('ws-data-save').addEventListener('click',saveDataForm);
 $('ws-data-cancel').addEventListener('click',clearDataForm);
 $('ws-data-template').addEventListener('click',downloadDataTemplate);
 $('ws-data-export').addEventListener('click',exportDataCatalog);
 $('ws-data-export-json').addEventListener('click',exportDataCatalogJSON);
 $('ws-data-import-json').addEventListener('click',()=>$('ws-data-json-file').click());
 $('ws-data-import-csv').addEventListener('click',()=>$('ws-data-csv-file').click());
 $('ws-data-json-file').addEventListener('change',importDataJSON);
 $('ws-data-csv-file').addEventListener('change',importDataCSV);
 $('ws-data-list').addEventListener('click',handleDataListClick);
 $('ws-eng-project-id').value=project.projectId;
 $('ws-eng-extract').addEventListener('click',extractEngineeringFile);
 $('ws-eng-reset').addEventListener('click',resetEngineeringReview);
 $('ws-eng-record-list').addEventListener('click',selectEngineeringReviewRecord);
 $('ws-eng-save-edit').addEventListener('click',saveEngineeringReviewEdit);
 $('ws-eng-approve').addEventListener('click',approveEngineeringReviewRecord);
 $('ws-eng-reject').addEventListener('click',rejectEngineeringReviewRecord);
 $('ws-eng-apply-batch').addEventListener('click',commitEngineeringReviewBatch);
 $('ws-eer-elements').addEventListener('click',handleEerElementClick);
 $('ws-eer-search').addEventListener('input',()=>renderEerDiagnostics(window.SargazProjectStore.load()));

 ['ws-data-filter','ws-data-search'].forEach(id=>$(id).addEventListener(id==='ws-data-search'?'input':'change',renderDataRegister));
 ['ws-data-domain','ws-data-entity','ws-data-field'].forEach(id=>$(id).addEventListener('change',suggestDataKey));$('ws-data-key').addEventListener('input',()=>$('ws-data-key').dataset.auto='false');
 $('ws-data-status').addEventListener('change',()=>{const status=$('ws-data-status').value;$('ws-data-value').disabled=status==='UNKNOWN';$('ws-data-apply').disabled=!['MEASURED','APPROVED','ASSUMED'].includes(status);if($('ws-data-apply').disabled)$('ws-data-apply').checked=false;});

 $('ws-mine-run').addEventListener('click',runMine);
 $('ws-test-run').addEventListener('click',runTest);
 $('ws-dag-run').addEventListener('click',runDagBalance);
 $('ws-compare').addEventListener('click',compare);
 $('ws-baseline-solver-run').addEventListener('click',runBaselineSolverCompare);
 renderEquipment();renderSceneObjects();renderSceneComponents();renderRevision();renderConnectionOptions();renderDataRegister();renderIntegrity();renderBaselineComparison();
}
function showTab(key){document.querySelectorAll('[data-workspace-tab]').forEach(b=>b.classList.toggle('active',b.dataset.workspaceTab===key));document.querySelectorAll('[data-workspace-panel]').forEach(p=>p.hidden=p.dataset.workspacePanel!==key);if(key==='data')renderDataRegister();if(key==='equipment')showEquipmentView(document.querySelector('[data-equipment-view].active')?.dataset.equipmentView||'assets');}
function showEquipmentView(key){
 const valid=['assets','spatial','connections','components'].includes(key)?key:'assets';
 document.querySelectorAll('[data-equipment-view]').forEach(button=>{const active=button.dataset.equipmentView===valid;button.classList.toggle('active',active);button.setAttribute('aria-selected',String(active));});
 document.querySelectorAll('[data-equipment-view-panel]').forEach(panel=>panel.hidden=panel.dataset.equipmentViewPanel!==valid);
 if(valid==='assets')renderEquipment();
 if(valid==='spatial')renderSceneObjects();
 if(valid==='connections')renderConnectionOptions();
 if(valid==='components')renderSceneComponents();
}
function engineeringReviewPayloadFromExtracted(record,index,meta){
 const raw=record.values??record.text??record.geometry??record;
 const rawText=typeof raw==='string'?raw:JSON.stringify(raw);
 const recordId=String(record.recordId||('REC-'+String(index+1).padStart(6,'0')));
 const domainMap={SURVEY_CAD:'site',OEM_EQUIPMENT:'assets',PFD_PID:'process',LABORATORY:'laboratory',OPERATIONAL:'process'};
 const values=record.values&&typeof record.values==='object'?record.values:{};
 const entityRef=values.equipmentTag||values.sourceTag||values.tag||values.assetId||values.sampleId||values.id||'';
 const field=values.field||values.parameter||values.analyte||'';
 return {
  ...record,recordId,rawData:record,rawPreview:rawText,
  domain:domainMap[meta.sourceType]||'general',entityRef:String(entityRef),field:String(field),
  key:'import.'+meta.packageId+'.'+recordId,value:null,unit:'dimensionless',dataStatus:'UNKNOWN',
  sourceType:meta.sourceType,sourceRef:record.sourceRef||meta.fileName,quality:'EXTRACTED_UNVERIFIED',
  measuredAt:null,applyToModel:false
 };
}
async function loadEngineeringParserOptions(extension){
 const options={};
 if(extension==='xlsx'||extension==='xls'){
  const mod=await import('https://esm.sh/xlsx@0.18.5');
  options.XLSX=mod.default||mod;
 }else if(extension==='pdf'){
  const mod=await import('https://esm.sh/pdfjs-dist@4.10.38/legacy/build/pdf.mjs');
  options.pdfjsLib=mod;
  if(mod.GlobalWorkerOptions)mod.GlobalWorkerOptions.workerSrc='https://esm.sh/pdfjs-dist@4.10.38/legacy/build/pdf.worker.mjs';
 }else if(extension==='dxf'){
  const mod=await import('https://esm.sh/dxf-parser@1.1.2');
  options.DxfParser=mod.default||mod.DxfParser||mod;
 }
 return options;
}
async function extractEngineeringFile(){
 try{
  const file=$('ws-eng-file').files?.[0];if(!file)throw new Error('ابتدا فایل مهندسی را انتخاب کنید.');
  if(!window.SargazEngineeringFileAdapters)throw new Error('آداپتور فایل مهندسی بارگذاری نشده است.');
  const p=window.SargazProjectStore.load(),packageId=$('ws-eng-package-id').value.trim(),owner=$('ws-eng-owner').value.trim(),sourceRevision=$('ws-eng-source-revision').value.trim();
  if(!packageId||!owner||!sourceRevision)throw new Error('شناسه بسته، مالک/ارائه‌دهنده و نسخه منبع الزامی هستند.');
  if(p.projectId!==$('ws-eng-project-id').value)throw new Error('شناسه پروژه مقصد تغییر کرده است؛ صفحه را تازه‌سازی کنید.');
  const extension=(file.name.split('.').pop()||'').toLowerCase();
  $('ws-eng-package-status').textContent='در حال استخراج فایل و بررسی ساختار…';
  const options=await loadEngineeringParserOptions(extension);
  const parsed=await window.SargazEngineeringFileAdapters.parseFile(file,options);
  if(!parsed.records?.length)throw new Error('از فایل هیچ رکورد قابل بررسی استخراج نشد.');
  const meta={projectId:p.projectId,packageId,owner,sourceRevision,sourceType:$('ws-eng-source-type').value,fileName:file.name};
  const session=window.SargazEngineeringFileAdapters.createReviewSession(meta);
  session.load(parsed.records.map((r,i)=>engineeringReviewPayloadFromExtracted(r,i,meta)));
  engineeringReviewSession=session;engineeringReviewFile=file;engineeringReviewParsed=parsed;engineeringReviewBaseRevision=Number(p.model.revision);engineeringReviewCommitted=false;engineeringReviewCommittedIds=new Set();engineeringReviewSelected=null;
  $('ws-eng-package-status').textContent='استخراج شد: '+parsed.records.length+' رکورد · '+parsed.format.toUpperCase()+' · checksum '+(parsed.checksum||'در دسترس نیست');
  $('ws-eng-commit-status').textContent='بسته به پروژه '+p.projectId+' و Revision '+engineeringReviewBaseRevision+' قفل شد.';
  $('ws-eng-apply-batch').disabled=false;
  renderEngineeringReviewQueue();
 }catch(error){$('ws-eng-package-status').textContent='استخراج ناموفق: '+error.message;message('استخراج بسته مهندسی انجام نشد: '+error.message);}
}
function renderEngineeringReviewQueue(){
 const list=$('ws-eng-record-list');if(!list)return;
 if(!engineeringReviewSession){list.innerHTML='<small>ابتدا فایل را استخراج کنید.</small>';$('ws-eng-summary').textContent='بسته‌ای بارگذاری نشده است.';return;}
 const rows=engineeringReviewSession.list(),labels={pending:'در انتظار',approved:'تأییدشده',rejected:'ردشده'};
 list.innerHTML=rows.map(r=>{const applied=engineeringReviewCommittedIds.has(r.recordId),status=applied?'اعمال‌شده / APPLIED':(labels[r.decision.status]||r.decision.status);return '<button type="button" class="ws-equipment '+(engineeringReviewSelected===r.recordId?'selected':'')+'" data-eng-record="'+esc(r.recordId)+'"><b>'+esc(r.recordId)+' · '+esc(r.sourceRef||'منبع نامشخص')+'</b><small>'+esc(status)+' · '+esc(r.entityRef||'بدون هدف')+' · '+esc(r.field||'بدون پارامتر')+'</small></button>';}).join('');
 const summary=engineeringReviewSession.summary(),appliedCount=engineeringReviewCommittedIds.size;
 $('ws-eng-summary').textContent='کل '+summary.total+' · تأیید '+summary.approved+' · اعمال‌شده '+appliedCount+' · رد '+summary.rejected+' · در انتظار '+summary.pending+' · پروژه '+summary.projectId+' · آخرین Revision '+engineeringReviewBaseRevision;
}
function selectEngineeringReviewRecord(event){
 const button=event.target.closest('[data-eng-record]');if(!button||!engineeringReviewSession)return;
 const r=engineeringReviewSession.get(button.dataset.engRecord);engineeringReviewSelected=r.recordId;
 $('ws-eng-record-id').value=r.recordId;$('ws-eng-domain').value=r.domain||'general';$('ws-eng-entity').value=r.entityRef||'';$('ws-eng-field').value=r.field||'';
 $('ws-eng-key').value=r.key||'';$('ws-eng-value').value=r.value??'';$('ws-eng-unit').value=r.unit||'dimensionless';$('ws-eng-status').value=r.dataStatus||'UNKNOWN';
 $('ws-eng-measured-at').value=r.measuredAt?new Date(r.measuredAt).toISOString().slice(0,16):'';
 $('ws-eng-apply-model').checked=!!r.applyToModel;
 $('ws-eng-raw').textContent='Source: '+(r.sourceRef||'—')+' · Decision: '+r.decision.status+'\\n'+(r.rawPreview||JSON.stringify(r.rawData||r,null,2)).slice(0,6000);
 renderEngineeringReviewQueue();
}
function readEngineeringReviewEdit(){
 const status=$('ws-eng-status').value,raw=$('ws-eng-value').value.trim();let value=raw;
 if(status==='UNKNOWN')value=null;
 else if(raw!==''&&Number.isFinite(Number(raw)))value=Number(raw);
 return {domain:$('ws-eng-domain').value,entityRef:$('ws-eng-entity').value.trim()||null,field:$('ws-eng-field').value.trim(),key:$('ws-eng-key').value.trim(),value,unit:$('ws-eng-unit').value.trim(),dataStatus:status,measuredAt:$('ws-eng-measured-at').value?new Date($('ws-eng-measured-at').value).toISOString():null,applyToModel:$('ws-eng-apply-model').checked};
}
function saveEngineeringReviewEdit(){
 try{if(!engineeringReviewSession||!engineeringReviewSelected)throw new Error('ابتدا یک رکورد را انتخاب کنید.');if(engineeringReviewCommittedIds.has(engineeringReviewSelected))throw new Error('این رکورد قبلاً اعمال شده است؛ برای اصلاح آن یک بسته با نسخه منبع جدید بسازید.');const edit=readEngineeringReviewEdit();if(!edit.key||!edit.unit)throw new Error('کلید داده و واحد الزامی هستند.');engineeringReviewSession.edit(engineeringReviewSelected,edit);renderEngineeringReviewQueue();$('ws-eng-raw').textContent='اصلاحات ذخیره شد؛ برای ورود به بسته باید رکورد را تأیید کنید.';message('اصلاح رکورد در صف بررسی ذخیره شد؛ هنوز وارد مدل نشده است.');}
 catch(error){message('ذخیره اصلاح ناموفق: '+error.message);}
}
function approveEngineeringReviewRecord(){
 try{
  if(!engineeringReviewSession||!engineeringReviewSelected)throw new Error('ابتدا یک رکورد را انتخاب کنید.');
  if(engineeringReviewCommittedIds.has(engineeringReviewSelected))throw new Error('این رکورد قبلاً اعمال شده است؛ برای اصلاح آن یک بسته با نسخه منبع جدید بسازید.');
  const reviewer=$('ws-eng-reviewer').value.trim(),evidence=$('ws-eng-evidence').value.trim();
  if(!reviewer||!evidence)throw new Error('نام متخصص و مرجع مدرک تأیید الزامی است.');
  const edit=readEngineeringReviewEdit();if(!edit.key||!edit.unit)throw new Error('کلید داده و واحد الزامی هستند.');
  engineeringReviewSession.edit(engineeringReviewSelected,edit);
  engineeringReviewSession.approve(engineeringReviewSelected,reviewer,evidence);
  const reviewed=engineeringReviewSession.get(engineeringReviewSelected);
  const result=commitEngineeringReviewEntry({payload:reviewed,review:reviewed.decision});
  renderEngineeringReviewQueue();
  message('رکورد تأیید و در Revision '+result.revision+' همان مدل کاری ثبت شد؛ صحنه و اجرای شبیه‌سازی به همان نسخه متصل شدند.');
 }catch(error){renderEngineeringReviewQueue();message('تأیید/اعمال رکورد ناموفق: '+error.message);}
}
function rejectEngineeringReviewRecord(){
 try{if(!engineeringReviewSession||!engineeringReviewSelected)throw new Error('ابتدا یک رکورد را انتخاب کنید.');if(engineeringReviewCommittedIds.has(engineeringReviewSelected))throw new Error('رکورد اعمال‌شده قابل رد کردن نیست؛ برای اصلاح آن بسته جدید بسازید.');const reviewer=$('ws-eng-reviewer').value.trim(),reason=$('ws-eng-rejection-reason').value.trim();if(!reviewer||!reason)throw new Error('نام متخصص و دلیل رد الزامی است.');engineeringReviewSession.reject(engineeringReviewSelected,reviewer,reason);renderEngineeringReviewQueue();message('رکورد رد شد و وارد مدل کاری نخواهد شد؛ هیچ Revision جدیدی ساخته نشد.');}
 catch(error){message('رد رکورد ناموفق: '+error.message);}
}
function engineeringEquipmentPatch(record){
 if(!record.applyToModel)return null;
 if(!['MEASURED','APPROVED','ASSUMED'].includes(record.dataStatus))throw new Error('رکورد '+record.recordId+' با وضعیت '+record.dataStatus+' قابل اعمال به مدل نیست.');
 if(!record.entityRef)throw new Error('برای اعمال به تجهیز، شناسه هدف الزامی است: '+record.recordId);
 const value=record.value,field=record.field,unit=record.unit,patch={};
 const units={capacity:'t/h',availability:'%',power:'kW',eff:'%'};
 if(field==='name')patch.name=String(value);
 else if(Object.prototype.hasOwnProperty.call(units,field)){
  if(unit!==units[field])throw new Error('واحد '+field+' باید '+units[field]+' باشد.');
  const number=Number(value);if(!Number.isFinite(number)||number<0)throw new Error('مقدار عددی نامعتبر برای '+field);
  if((field==='availability'||field==='eff')&&number>100)throw new Error('مقدار درصد باید بین صفر و صد باشد.');
  if(field==='capacity'&&number<=0)throw new Error('ظرفیت باید بزرگ‌تر از صفر باشد.');
  patch[field]=number;
 }else if(['dims.length','dims.width','dims.height'].includes(field)){
  if(unit!=='m')throw new Error('واحد ابعاد باید متر (m) باشد.');
  const number=Number(value);if(!Number.isFinite(number)||number<=0)throw new Error('بعد تجهیز باید مثبت باشد.');
  const index={'dims.length':0,'dims.width':1,'dims.height':2}[field];const current=window.SargazProjectStore.load().equipment.find(x=>x.id===record.entityRef);
  if(!current)throw new Error('تجهیز هدف یافت نشد: '+record.entityRef);
  const dims=(current.dims||[4,3,3]).slice();dims[index]=number;patch.dims=dims;
 }else throw new Error('اتصال محاسباتی برای فیلد '+field+' تعریف نشده است.');
 return {id:record.entityRef,patch,dataRecordId:record.recordId};
}
function engineeringCommitDataRecord(entry){
 const r=entry.payload,status=String(r.dataStatus||'UNKNOWN').toUpperCase();
 if(r.applyToModel&&!['MEASURED','APPROVED','ASSUMED'].includes(status))throw new Error('رکورد مصنوعی/نامعلوم قابل اعمال به مدل نیست: '+r.recordId);
 const packageId=engineeringReviewSession.summary().packageId;
 const id=(packageId+'-'+r.recordId).replace(/[^A-Za-z0-9_.-]/g,'-');
 return {
  id,domain:r.domain||'general',entityRef:r.entityRef||null,field:r.field||'',
  applyToModel:!!r.applyToModel,key:r.key,value:status==='UNKNOWN'?null:r.value,unit:r.unit,
  dataStatus:status,sourceType:r.sourceType||engineeringReviewSession.summary().sourceType,
  sourceRef:r.sourceRef||engineeringReviewFile.name,measuredAt:r.measuredAt||null,
  approvedBy:status==='APPROVED'?entry.review.reviewer:(status==='ASSUMED'?entry.review.reviewer:null),
  quality:status==='APPROVED'?'SPECIALIST_REVIEWED':(r.quality||'EXTRACTED_UNVERIFIED'),
  notes:'Package '+packageId+' · source revision '+engineeringReviewSession.summary().sourceRevision+' · reviewer '+entry.review.reviewer+' · evidence '+entry.review.evidence+' · parser '+engineeringReviewParsed.format
 };
}
function runSimulationForEngineeringRevision(revision){
 const runButton=$('ws-dag-run');if(!runButton)return {status:'unavailable'};
 runButton.click();
 const runs=window.SargazProjectStore.load().runs||[];
 const run=runs.slice().reverse().find(x=>x.type==='dag_balance'&&Number(x.model_revision)===Number(revision));
 return run?{status:'recorded',runId:run.run_id,revision:Number(run.model_revision)}:{status:'not-recorded',revision:Number(revision)};
}
function commitEngineeringReviewEntry(entry){
 const record=entry.payload,recordId=record.recordId;
 if(engineeringReviewCommittedIds.has(recordId))return {revision:engineeringReviewBaseRevision,alreadyCommitted:true};
 const p=window.SargazProjectStore.load();
 if(p.projectId!==engineeringReviewSession.summary().projectId)throw new Error('PROJECT_IDENTITY_MISMATCH: پروژه مقصد تغییر کرده است.');
 if(Number(p.model.revision)!==Number(engineeringReviewBaseRevision))throw new Error('STALE_WORKING_REVISION: مدل کاری از زمان آخرین تأیید تغییر کرده است؛ ابتدا بسته را دوباره بررسی کنید.');
 const dataRecord=engineeringCommitDataRecord(entry);
 const patch=record.applyToModel?engineeringEquipmentPatch(record):null;
 const updates=patch?[{...patch,dataRecordId:dataRecord.id,dataRecordIds:[dataRecord.id],dataStatus:record.dataStatus}]:[];
 const meta=engineeringReviewSession.summary();
 const result=window.SargazProjectStore.commitEngineeringImport([dataRecord],updates,engineeringReviewBaseRevision,{packageId:meta.packageId,sourceRevision:meta.sourceRevision,sourceFile:engineeringReviewFile.name,sourceType:meta.sourceType,owner:meta.owner,parserFormat:engineeringReviewParsed.format,checksum:engineeringReviewParsed.checksum||''});
 engineeringReviewBaseRevision=result.revision;engineeringReviewCommittedIds.add(recordId);
 window.SargazSceneAPI.refresh();
 const snapshot=window.SargazSceneAPI.getSnapshot();
 if(snapshot.projectId!==result.projectId||Number(snapshot.projectRevision)!==Number(result.revision))throw new Error('SCENE_REVISION_MISMATCH: داده ذخیره شد اما صحنه نسخه مورد انتظار را گزارش نکرد.');
 renderEquipment();renderDataRegister();renderRevision();renderIntegrity();renderBaselineComparison();
 const simulation=runSimulationForEngineeringRevision(result.revision);
 $('ws-eng-commit-status').textContent='رکورد '+recordId+' اعمال شد · Revision '+result.previousRevision+' → '+result.revision+' · صحنه Revision '+snapshot.projectRevision+(simulation.status==='recorded'?' · شبیه‌سازی '+simulation.runId+' روی همین Revision ثبت شد.':simulation.status==='not-recorded'?' · حل‌گر نتیجه‌ای برای ثبت روی همین Revision نداد.':' · حل‌گر DAG در Workspace موجود نیست.');
 return {...result,simulation};
}
function commitEngineeringReviewBatch(){
 try{
  if(!engineeringReviewSession||!engineeringReviewFile)throw new Error('ابتدا یک بسته را استخراج کنید.');
  const list=engineeringReviewSession.list(),pending=list.filter(r=>r.decision.status==='pending');
  if(pending.length)throw new Error('برای اعمال بسته، ابتدا همه رکوردها را تأیید یا رد کنید. در انتظار: '+pending.length);
  const mapping={};list.forEach(r=>{mapping[r.recordId]={targetId:r.applyToModel?r.entityRef:r.recordId,targetType:r.applyToModel?'equipment-field':'data-record'};});
  const batch=engineeringReviewSession.buildApprovedBatch({mappingByRecordId:mapping});
  const remaining=batch.records.filter(entry=>!engineeringReviewCommittedIds.has(entry.recordId));
  if(!remaining.length){engineeringReviewCommitted=true;$('ws-eng-apply-batch').disabled=true;message('تمام رکوردهای تأییدشده قبلاً اعمال شده‌اند.');return;}
  for(const entry of remaining)commitEngineeringReviewEntry(entry);
  engineeringReviewCommitted=true;$('ws-eng-apply-batch').disabled=true;
  renderEngineeringReviewQueue();renderHistory();
  $('ws-eng-commit-status').textContent='همه رکوردهای تأییدشده اعمال شدند؛ '+engineeringReviewCommittedIds.size+' Revision/رکورد در مدل کاری ثبت شده است. هر اجرای حل‌گر به Revision مربوط به همان رکورد متصل است.';
  message('تمام رکوردهای تأییدشده به‌صورت نسخه‌دار به همان مدل کاری اعمال شدند.');
 }catch(error){$('ws-eng-commit-status').textContent='اعمال بسته ناموفق/ناقص: '+error.message;message('اعمال بسته مهندسی انجام نشد یا متوقف شد: '+error.message);}
}
function resetEngineeringReview(){
 engineeringReviewSession=null;engineeringReviewFile=null;engineeringReviewParsed=null;engineeringReviewBaseRevision=null;engineeringReviewSelected=null;engineeringReviewCommitted=false;
 $('ws-eng-file').value='';$('ws-eng-package-id').value='';$('ws-eng-owner').value='';$('ws-eng-source-revision').value='';
 $('ws-eng-package-status').textContent='هنوز فایلی انتخاب نشده است.';$('ws-eng-commit-status').textContent='هنوز بسته‌ای برای اعمال وجود ندارد.';
 $('ws-eng-apply-batch').disabled=true;$('ws-eng-record-id').value='';$('ws-eng-raw').textContent='یک رکورد را از صف انتخاب کنید.';
 renderEngineeringReviewQueue();
}

function message(s){$('ws-message').textContent=s;}
function renderBaselineComparison(){
 const store=window.SargazProjectStore,comparison=store.compareBaseline(),baseline=store.getBaseline();
 const summary=$('ws-baseline-summary'),readout=$('baseline-diff-readout');
 if(!comparison.available){const text='مدل مرجع در دسترس نیست.';if(summary)summary.textContent=text;if(readout)readout.textContent=text;return;}
 const sourceLabels={INITIAL_SYNTHETIC_TEMPLATE:'قالب اولیه مصنوعی',LEGACY_CURRENT_STATE_CAPTURED:'ثبت وضعیت موجود قدیمی',LEGACY_MIGRATION_CAPTURED:'مهاجرت از پروژه قدیمی',USER_CONFIRMED_REFERENCE:'مرجع تأییدشده توسط کاربر',CURRENT_STATE_CAPTURED:'ثبت وضعیت موجود'};
 const metric=comparison.metrics,delta=metric.delta.availabilityWeightedCapacitySumTph;
 const headline='مرجع '+comparison.baselineId+' · نسخه مرجع '+comparison.baselineRevision+' · '+(sourceLabels[comparison.baselineSource]||comparison.baselineSource)+' · وضعیت داده: '+(baseline.datasetStatus||'UNKNOWN');
 const counts='تغییر تجهیزات '+comparison.counts.equipment+' (افزوده '+comparison.counts.addedEquipment+'، حذف '+comparison.counts.removedEquipment+'، ویرایش '+comparison.counts.modifiedEquipment+') · اتصال '+comparison.counts.links+' · رکورد داده '+comparison.counts.data;
 const metricText='جمع ظرفیت اسمی تجهیزات فعال: '+metric.baseline.ratedEquipmentCapacitySumTph+' → '+metric.working.ratedEquipmentCapacitySumTph+' t/h (Δ '+metric.delta.ratedEquipmentCapacitySumTph+') · جمع ظرفیت وزن‌دار با دسترس‌پذیری: '+metric.baseline.availabilityWeightedCapacitySumTph+' → '+metric.working.availabilityWeightedCapacitySumTph+' t/h (Δ '+delta+')';
 const fields={capacity:'ظرفیت',availability:'دسترس‌پذیری',power:'توان',eff:'بازده',dims:'ابعاد',position:'موقعیت',enabled:'فعال/غیرفعال',name:'نام',type:'نوع'};
 const fmt=v=>v===null||v===undefined?'—':typeof v==='object'?JSON.stringify(v):String(v);
 const changes=comparison.equipment.map(item=>{
  const label=item.status==='ADDED'?'افزوده شد':item.status==='REMOVED'?'حذف شد':'تغییر کرد';
  const details=item.fields.map(f=>(fields[f.field]||f.field)+': '+fmt(f.baseline)+' ← '+fmt(f.working)+(typeof f.delta==='number'?' (Δ '+Number(f.delta.toFixed(3))+')':'')).join('؛ ');
  return '<div class="ws-equipment"><b>'+esc(item.id)+' · '+label+'</b><small>'+esc(details)+'</small></div>';
 }).join('');
 const componentText=comparison.sceneComponentComparisonAvailable?'تغییرات اجزای سه‌بعدی نسبت به مرجع: '+comparison.counts.sceneComponents+' مورد.':'مرجع فعلی پیش از ثبت جزءبه‌جزء ساخته شده است؛ مقایسه هندسی قطعات برای آن موجود نیست. برای مقایسه آینده، پس از بازبینی مدل، مرجع نسخه‌دار جدید ثبت کنید.';
 const componentChanges=comparison.sceneComponentComparisonAvailable?(comparison.sceneComponents||[]).slice(0,100).map(item=>'<div class="ws-equipment"><b>'+esc(item.id)+' · '+(item.status==='ADDED'?'جزء جدید':item.status==='REMOVED'?'جزء حذف‌شده':'جزء ویرایش‌شده')+'</b><small>'+esc(item.working?.name||item.baseline?.name||'')+'</small></div>').join(''):'';
 const details='<div class="muted">'+esc(headline)+'<br>'+esc(counts)+'<br>'+esc(metricText)+'<br>'+esc(componentText)+'<br>هندسه مرجع ثبت‌شده: '+Object.keys(baseline.sceneGeometry||{}).length+' تجهیز.</div>'+changes+componentChanges;
 if(summary)summary.innerHTML=details+'<p class="muted">توجه: جمع ظرفیت وزن‌دار، شاخص جمع تجهیزات است و throughput واقعی کارخانه یا حل موازنه جریان نیست. داده مرجع اولیه در این پروژه ممکن است مصنوعی/مفهومی باشد.</p>';
 if(readout)readout.textContent='مقایسه مرجع '+comparison.baselineRevision+' با کاری '+comparison.workingRevision+' · '+counts+' · '+componentText+' · Δ ظرفیت وزن‌دار '+delta+' t/h (شاخص جمع تجهیزات، نه تولید کارخانه)';
}
function sceneObjectForm(){
 const value=id=>$(id).value;
 return {
  name:value('ws-object-name').trim(),kind:value('ws-object-kind'),layer:value('ws-object-layer'),
  geometryStatus:value('ws-object-status'),position:{x:Number(value('ws-object-x')),y:Number(value('ws-object-y')),z:Number(value('ws-object-z'))},
  dims:[Number(value('ws-object-length')),Number(value('ws-object-width')),Number(value('ws-object-height'))],
  sourceRef:value('ws-object-source').trim()||null,geometryRef:value('ws-object-geometry-ref').trim()||null,approvedBy:value('ws-object-approved-by').trim()||null,lod:Number(value('ws-object-lod')),source:'USER_DEFINED'
 };
}
function loadSceneObjectForm(item){
 if(!item)return;
 $('ws-object-name').value=item.name;$('ws-object-kind').value=item.kind;$('ws-object-layer').value=item.layer;$('ws-object-status').value=item.geometryStatus;
 $('ws-object-x').value=item.position.x;$('ws-object-y').value=item.position.y;$('ws-object-z').value=item.position.z;
 $('ws-object-length').value=item.dims[0];$('ws-object-width').value=item.dims[1];$('ws-object-height').value=item.dims[2];$('ws-object-source').value=item.sourceRef||'';$('ws-object-geometry-ref').value=item.geometryRef||'';$('ws-object-approved-by').value=item.approvedBy||'';$('ws-object-lod').value=String(item.lod||1);
 $('ws-object-selection').textContent='انتخاب‌شده / Selected: '+item.name+' · '+item.id+' · '+item.layer+' · '+item.geometryStatus;
}
function renderSceneObjects(){
 const list=$('ws-scene-object-list');if(!list)return;
 const items=window.SargazProjectStore.getSceneObjects();
 list.innerHTML=items.map(item=>'<div class="ws-equipment '+(selectedSceneObjectId===item.id?'selected':'')+'"><button type="button" class="ws-equipment-pick" data-scene-object-select="'+esc(item.id)+'"><b>'+esc(item.name)+'</b><small>'+esc(item.id)+' · '+esc(item.kind)+' · '+esc(item.layer)+' · '+(item.visible?'نمایان / Visible':'مخفی / Hidden')+' · '+esc(item.geometryStatus)+'</small></button><button type="button" class="ws-action" data-scene-object-visibility="'+esc(item.id)+'">'+(item.visible?'مخفی‌کردن / Hide':'نمایش در مدل / Show')+'</button></div>').join('')||'<p class="muted">هنوز شیء مکانی/سازه‌ای تعریف نشده است. / No spatial or structural objects defined yet.</p>';
 if(selectedSceneObjectId&&!items.some(x=>x.id===selectedSceneObjectId)){selectedSceneObjectId=null;$('ws-object-selection').textContent='شیء انتخاب‌شده دیگر وجود ندارد.';}
}
function loadSceneComponentForm(storedItem){
 if(!storedItem)return;
 const runtimeItem=window.SargazSceneAPI.getSceneComponentManifest().find(x=>x.id===storedItem.id)||{};
 const item={...runtimeItem,...Object.fromEntries(Object.entries(storedItem).filter(([,value])=>value!==undefined)),transform:runtimeItem.transform||storedItem.transform||null};
 selectedSceneComponentId=item.id;
 selectedSceneAssemblyId=item.kind==='ASSEMBLY'?item.id:(item.ownerId||null);
 const t=item.transform||{},p=t.position||{},r=t.rotation||{},scale=t.scale||{x:1,y:1,z:1},baseScale=item.baseTransform?.scale||{x:1,y:1,z:1},baseBounds=item.baseBounds||item.bounds||{x:0,y:0,z:0},currentDims={x:Number(baseBounds.x||0)*Number(scale.x||1)/Math.max(.000001,Number(baseScale.x||1)),y:Number(baseBounds.y||0)*Number(scale.y||1)/Math.max(.000001,Number(baseScale.y||1)),z:Number(baseBounds.z||0)*Number(scale.z||1)/Math.max(.000001,Number(baseScale.z||1))};
 const editHint=item.editable===false?(item.equipmentRef?'این مجموعه به تجهیز مهندسی '+item.equipmentRef+' متصل است؛ موقعیت، ابعاد و ظرفیت را از نمای «ماشین‌آلات و تجهیزات» ویرایش کنید. قطعات زیرمجموعه مستقل قابل ویرایش‌اند.':item.sceneObjectRef?'این مجموعه به شیء مکانی '+item.sceneObjectRef+' متصل است؛ موقعیت اصلی را از نمای «اشیای مکانی و سازه‌ای» ویرایش کنید.':'این جزء توسط سیستم کنترل می‌شود و ویرایش مستقیم آن مجاز نیست.') : (item.geometryRole==='PIPE'&&!item.connectionRef?'این مسیر هنوز به اتصال فرآیندی canonical متصل نیست؛ تغییر آن فعلاً فقط هندسی/بصری است و وارد محاسبات جریان نمی‌شود.':'این قطعه مستقل است و مقادیر هندسی زیر را می‌توانید تغییر دهید.');
 $('ws-component-selection').textContent=item.name+' · '+item.id+' · '+item.kind+' · والد: '+(item.ownerName||item.ownerId||'ریشه صحنه')+' · '+item.layer+' · '+item.status+(item.connectionRef?' · اتصال فرآیندی: '+item.connectionRef:'')+(item.geometryRole?' · نقش هندسه: '+item.geometryRole:'')+' · '+editHint;
 const liveGeometryDefinition=window.SargazSceneAPI.getSceneComponentDefinition(item.id)||{type:item.geometryType,fingerprint:item.geometryFingerprint,dataComplete:item.geometryDataComplete,vertexCount:item.geometryVertexCount,indexCount:item.geometryIndexCount,attributeNames:item.geometryAttributeNames,materials:(item.geometryMaterialTypes||[]).map(type=>({type}))};const geometryView=liveGeometryDefinition?{...liveGeometryDefinition,vertexData:liveGeometryDefinition.vertexData?{count:liveGeometryDefinition.vertexData.length,preview:liveGeometryDefinition.vertexData.slice(0,24)}:null,indexData:liveGeometryDefinition.indexData?{count:liveGeometryDefinition.indexData.length,preview:liveGeometryDefinition.indexData.slice(0,36)}:null}:null;
 $('ws-component-geometry-definition').textContent=geometryView?JSON.stringify(geometryView,null,2):'این مورد یک مجموعه والد است و هندسه مستقیم ندارد؛ قطعات هندسی آن را از فهرست قطعات انتخاب کنید.';
 const b=item.bounds||{x:0,y:0,z:0};
 $('ws-component-bounds').textContent='ابعاد فعلی X/Y/Z: '+[currentDims.x,currentDims.y,currentDims.z].map(v=>Number(v).toLocaleString('fa-IR',{maximumFractionDigits:2})).join(' × ')+' واحد مدل · ابعاد پایه: '+[baseBounds.x,baseBounds.y,baseBounds.z].map(v=>Number(v).toLocaleString('fa-IR',{maximumFractionDigits:2})).join(' × ')+' · وضعیت منبع: '+item.status;
 [['x',p.x],['y',p.y],['z',p.z]].forEach(([k,v])=>$('ws-component-'+k).value=Number(v||0));
 [['rx',r.x],['ry',r.y],['rz',r.z]].forEach(([k,v])=>$('ws-component-'+k).value=(Number(v||0)*180/Math.PI).toFixed(2));
 [['dx',currentDims.x],['dy',currentDims.y],['dz',currentDims.z]].forEach(([k,v])=>$('ws-component-'+k).value=Number(v||0).toFixed(3));
 const editable=item.editable!==false;
 ['ws-component-x','ws-component-y','ws-component-z','ws-component-rx','ws-component-ry','ws-component-rz','ws-component-save'].forEach(id=>$(id).disabled=!editable);['ws-component-dx','ws-component-dy','ws-component-dz'].forEach(id=>$(id).disabled=!editable||![baseBounds.x,baseBounds.y,baseBounds.z].every(v=>Number(v)>0));
 $('ws-component-focus').disabled=false;$('ws-component-visibility').disabled=false;
 $('ws-component-visibility').textContent=item.visible?'مخفی‌کردن قطعه از مدل':'نمایش دوباره قطعه در مدل';
 if(!editable)$('ws-component-selection').textContent+=' · موقعیت این مجموعه از فرم تجهیز/شیء مهندسی کنترل می‌شود؛ قطعات داخلی قابل ویرایش‌اند.';
}
function renderSceneComponents(){
 const inventory=window.SargazSceneAPI?.getSceneInventory?.();if(!inventory)return;
 const query=($('ws-component-search')?.value||'').trim().toLocaleLowerCase(),layer=$('ws-component-layer')?.value||'',kind=$('ws-component-kind')?.value||'all';
 const all=inventory.components.filter(x=>(!layer||x.layer===layer)&&(!query||[x.id,x.name,x.kind,x.ownerName||'',x.layer].join(' ').toLocaleLowerCase().includes(query)));
 const assemblies=all.filter(x=>x.kind==='ASSEMBLY'&&kind!=='MESH');
 const allParts=all.filter(x=>x.kind!=='ASSEMBLY'&&kind!=='ASSEMBLY');
 const selectedAssembly=selectedSceneAssemblyId,counts=new Map(),assemblyCounts=new Map();
 inventory.components.filter(x=>x.kind!=='ASSEMBLY').forEach(x=>counts.set(x.ownerId,(counts.get(x.ownerId)||0)+1));
 inventory.components.filter(x=>x.kind==='ASSEMBLY'&&x.ownerId).forEach(x=>assemblyCounts.set(x.ownerId,(assemblyCounts.get(x.ownerId)||0)+1));
 $('ws-component-summary').textContent='مجموعه‌ها: '+inventory.assemblies.toLocaleString('fa-IR')+' · قطعات هندسی: '+inventory.parts.toLocaleString('fa-IR')+' · کل اجزای ثبت‌شده: '+inventory.active.toLocaleString('fa-IR')+' · رکوردهای قدیمی/غیرفعال: '+inventory.orphaned.toLocaleString('fa-IR')+' · نتیجه فیلتر: '+all.length.toLocaleString('fa-IR');
 $('ws-component-assemblies').innerHTML=assemblies.map(x=>'<div class="ws-equipment '+(selectedAssembly===x.id?'selected':'')+'"><button type="button" class="ws-equipment-pick" data-scene-component-assembly="'+esc(x.id)+'"><b>'+esc(x.name)+'</b><small>'+esc(x.id)+' · والد: '+esc(x.ownerName||x.ownerId||'ریشه صحنه')+' · '+esc(x.layer)+' · '+(assemblyCounts.get(x.id)||0).toLocaleString('fa-IR')+' زیرمجموعه · '+(counts.get(x.id)||0).toLocaleString('fa-IR')+' قطعه · '+esc(x.status)+'</small></button></div>').join('')||'<p class="muted">مجموعه‌ای با این فیلتر پیدا نشد.</p>';
 $('ws-component-parts').innerHTML=(selectedAssembly||query?allParts.filter(x=>query||!selectedAssembly||x.ownerId===selectedAssembly):[]).map(x=>'<div class="ws-equipment '+(selectedSceneComponentId===x.id?'selected':'')+'"><button type="button" class="ws-equipment-pick" data-scene-component-part="'+esc(x.id)+'"><b>'+esc(x.name)+'</b><small>'+esc(x.id)+' · مجموعه: '+esc(x.ownerName||x.ownerId||'ریشه')+' · '+esc(x.geometryType)+' · '+esc(x.status)+(x.visible?' · نمایان':' · مخفی')+'</small></button></div>').join('')||'<p class="muted">'+(selectedAssembly?'این مجموعه قطعه‌ای مطابق فیلتر ندارد.':'یک مجموعه را انتخاب کنید یا برای جست‌وجوی سراسری نام قطعه را وارد کنید.')+'</p>';
 const chosen=inventory.components.find(x=>x.id===selectedSceneComponentId);
 if(chosen)loadSceneComponentForm(chosen);
 else{['ws-component-save','ws-component-focus','ws-component-visibility'].forEach(id=>$(id).disabled=true);$('ws-component-selection').textContent='برای شروع یک مجموعه یا قطعه را انتخاب کنید.';}
}
function handleSceneComponentClick(event){
 const assembly=event.target.closest('[data-scene-component-assembly]'),part=event.target.closest('[data-scene-component-part]'),button=assembly||part;if(!button)return;
 selectedSceneComponentId=button.dataset.sceneComponentAssembly||button.dataset.sceneComponentPart;
 const item=window.SargazProjectStore.getSceneComponents().find(x=>x.id===selectedSceneComponentId);if(!item)return;
 selectedSceneAssemblyId=item.kind==='ASSEMBLY'?item.id:(item.ownerId||null);
 window.SargazSceneAPI.focusSceneComponent(item.id);loadSceneComponentForm(item);renderSceneComponents();
}
function saveSceneComponent(){
 try{
  if(!selectedSceneComponentId)throw new Error('ابتدا یک جزء سه‌بعدی را انتخاب کنید.');
  const num=id=>{const v=Number($(id).value);if(!Number.isFinite(v))throw new Error('همه مقادیر هندسی باید عددی باشند.');return v;};
  const stored=window.SargazProjectStore.getSceneComponents().find(x=>x.id===selectedSceneComponentId);if(!stored)throw new Error('جزء انتخاب‌شده دیگر در دفتر ثبت وجود ندارد.');const runtime=window.SargazSceneAPI.getSceneComponentManifest().find(x=>x.id===selectedSceneComponentId)||{};const current={...runtime,...Object.fromEntries(Object.entries(stored).filter(([,value])=>value!==undefined)),transform:runtime.transform||stored.transform||null};if(current.editable===false)throw new Error('این مجموعه باید از بخش مرجع مهندسی خودش ویرایش شود.');const baseBounds=current.baseBounds||current.bounds||{x:0,y:0,z:0},baseScale=current.baseTransform?.scale||{x:1,y:1,z:1};
  const transform={position:{x:num('ws-component-x'),y:num('ws-component-y'),z:num('ws-component-z')},
   rotation:{x:num('ws-component-rx')*Math.PI/180,y:num('ws-component-ry')*Math.PI/180,z:num('ws-component-rz')*Math.PI/180},
   scale:{x:Number(baseBounds.x)>0?Number(baseScale.x||1)*num('ws-component-dx')/Number(baseBounds.x):Number(current.transform.scale.x),y:Number(baseBounds.y)>0?Number(baseScale.y||1)*num('ws-component-dy')/Number(baseBounds.y):Number(current.transform.scale.y),z:Number(baseBounds.z)>0?Number(baseScale.z||1)*num('ws-component-dz')/Number(baseBounds.z):Number(current.transform.scale.z)}};
  if(Object.values(transform.scale).some(v=>v<=0))throw new Error('ضرایب اندازه باید بزرگ‌تر از صفر باشند.');
  window.SargazSceneAPI.updateSceneComponent(selectedSceneComponentId,{transform});
  message('تغییر هندسی با شناسه جزء و نسخه جدید مدل کاری ذخیره شد. اجرای شبیه‌سازی قبلی به‌عنوان نسخه قدیمی باقی می‌ماند.');
 }catch(error){message('ذخیره جزء سه‌بعدی ناموفق بود: '+error.message);}
}
function toggleSceneComponentVisibility(){
 try{if(!selectedSceneComponentId)throw new Error('ابتدا یک جزء را انتخاب کنید.');const item=window.SargazProjectStore.getSceneComponents().find(x=>x.id===selectedSceneComponentId);if(!item)throw new Error('جزء پیدا نشد.');const runtime=window.SargazSceneAPI.getSceneComponentManifest().find(x=>x.id===item.id),currentlyVisible=item.visibilityOverride===true?item.visible:runtime?.visible!==false,nextVisible=!currentlyVisible;window.SargazSceneAPI.setSceneComponentVisibility(item.id,nextVisible);renderSceneComponents();message(nextVisible?'قطعه دوباره در صحنه نمایش داده شد.':'قطعه از نمایش مخفی شد؛ رکورد و هندسه آن حفظ شدند.');}
 catch(error){message(error.message);}
}
function runSceneComponentAudit(){
 const report=window.SargazSceneAPI.auditSceneComponents();$('ws-component-audit-result').textContent=JSON.stringify(report,null,2);
 message(report.valid?'ممیزی اجزای سه‌بعدی موفق بود: '+report.summary.registered+' جزء ثبت شده‌اند.'+(report.summary.warnings?' · هشدارهای اتصال: '+report.summary.warnings:''):'ممیزی سه‌بعدی '+report.summary.issues+' مورد نیازمند بررسی پیدا کرد.');
}
function handleSceneObjectListClick(event){
 const visibility=event.target.closest('[data-scene-object-visibility]');
 if(visibility){event.stopPropagation();const item=window.SargazProjectStore.getSceneObjects().find(x=>x.id===visibility.dataset.sceneObjectVisibility);if(item){window.SargazSceneAPI.setSceneObjectVisibility(item.id,!item.visible);message(item.visible?'شیء از نمایش سه‌بعدی مخفی شد.':'شیء دوباره در صحنه نمایش داده شد.');}return;}
 const pick=event.target.closest('[data-scene-object-select]');if(!pick)return;
 selectedSceneObjectId=pick.dataset.sceneObjectSelect;
 const item=window.SargazProjectStore.getSceneObjects().find(x=>x.id===selectedSceneObjectId);
 if(item){loadSceneObjectForm(item);window.SargazSceneAPI.focusEquipment(item.id);}
 renderSceneObjects();
}
function addSceneObject(){
 try{const item=window.SargazSceneAPI.addSceneObject(sceneObjectForm());selectedSceneObjectId=item.id;loadSceneObjectForm(item);renderSceneObjects();message('شیء با شناسه پایدار به مدل کاری و همان صحنه افزوده شد. / Object added to the Working model and shared scene with a stable ID.');}
 catch(error){message('افزودن شیء ناموفق بود: '+error.message);}
}
function saveSceneObject(){
 try{if(!selectedSceneObjectId)throw new Error('ابتدا یک شیء مکانی را از فهرست انتخاب کنید.');const item=window.SargazSceneAPI.updateSceneObject(selectedSceneObjectId,sceneObjectForm());loadSceneObjectForm(item);message('مشخصات و موقعیت شیء در مدل کاری ذخیره و صحنه به‌روزرسانی شد. / Object properties and position saved; scene updated.');}
 catch(error){message('ذخیره شیء ناموفق بود: '+error.message);}
}
function duplicateSceneObject(){
 try{if(!selectedSceneObjectId)throw new Error('ابتدا یک شیء را انتخاب کنید.');const item=window.SargazSceneAPI.duplicateSceneObject(selectedSceneObjectId,{offset:5});selectedSceneObjectId=item.id;loadSceneObjectForm(item);renderSceneObjects();message('یک کپی مستقل با شناسه جدید و جابه‌جایی ۵ متری ساخته شد. / Independent copy created with a new ID and 5 m offset.');}
 catch(error){message('تکثیر شیء ناموفق بود: '+error.message);}
}
function toggleSceneObjectVisibility(){
 try{if(!selectedSceneObjectId)throw new Error('ابتدا یک شیء را انتخاب کنید.');const item=window.SargazProjectStore.getSceneObjects().find(x=>x.id===selectedSceneObjectId);if(!item)throw new Error('شیء پیدا نشد.');window.SargazSceneAPI.setSceneObjectVisibility(item.id,!item.visible);renderSceneObjects();message(item.visible?'شیء مخفی شد؛ اطلاعات آن حفظ شده است. / Object hidden; its data is preserved.':'شیء دوباره نمایش داده شد. / Object shown again.');}
 catch(error){message(error.message);}
}
function deleteSceneObject(){
 if(!selectedSceneObjectId){message('ابتدا یک شیء را انتخاب کنید.');return;}
 const id=selectedSceneObjectId,item=window.SargazProjectStore.getSceneObjects().find(x=>x.id===id);
 if(!confirm('شیء «'+(item?.name||id)+'» از مدل کاری حذف شود؟ با Undo قابل بازیابی است.'))return;
 if(window.SargazSceneAPI.removeSceneObject(id)){selectedSceneObjectId=null;renderSceneObjects();message('شیء حذف شد؛ برای بازیابی از Undo استفاده کنید.');}
}
function clearSceneObjectLayer(){
 const layer=$('ws-object-layer').value,count=window.SargazProjectStore.getSceneObjects().filter(x=>x.layer===layer).length;
 if(!count){message('در این لایه شیئی برای پاک‌کردن وجود ندارد.');return;}
 if(!confirm('تمام '+count+' شیء این لایه از مدل کاری حذف شوند؟ با Undo قابل بازیابی‌اند.'))return;
 const removed=window.SargazSceneAPI.clearSceneObjects({layer});selectedSceneObjectId=null;renderSceneObjects();message(removed+' شیء از لایه انتخاب‌شده حذف شد؛ Undo برای بازیابی در دسترس است.');
}
function renderAssetRegistry(){
 const summary=$('ws-asset-registry-summary'),list=$('ws-asset-registry-list');if(!summary||!list||!window.SargazAssetRegistry)return;
 const audit=window.SargazAssetRegistry.audit(),items=window.SargazAssetRegistry.list();
 summary.textContent='Revision '+audit.revision+' · '+audit.total+' دارایی صحنه · تجهیزات '+audit.counts.equipment+' · اشیای مکانی '+audit.counts.sceneObjects+' · اجزای سه‌بعدی '+(audit.counts.sceneComponents||0)+' · اتصالات '+audit.counts.processConnections+' · رکوردهای حوزه‌ای '+audit.counts.domainRecords+' · داده‌ها '+audit.counts.dataRecords+' · اجراها '+audit.counts.simulationRuns+' · '+(audit.valid?'شناسه‌ها و پیوندها معتبر':'نیازمند بررسی: '+(audit.duplicates.length+audit.invalid.length+audit.unlinkedData.length+audit.unlinkedDomainRefs.length+audit.missingDomainIds.length)+' مورد')+' · داده بدون پیوند '+audit.unlinkedData.length+' · ارجاع حوزه‌ای نامعتبر '+audit.unlinkedDomainRefs.length+' · اجرای ناسازگار '+audit.invalidRuns.length;
 list.innerHTML=items.map(x=>'<div class="ws-equipment"><b>'+esc(x.name)+'</b><small>'+esc(x.id)+' · '+esc(x.recordType)+' · '+esc(x.layer)+' · '+(x.visible?'Visible':'Hidden')+' · '+esc(x.geometryStatus)+'</small></div>').join('')||'<p class="muted">رکوردی ثبت نشده است.</p>';
}
function renderRevision(){const snap=window.SargazSceneAPI.getSnapshot();$('ws-revision').textContent='نسخه پروژه '+snap.projectRevision+' · '+snap.equipmentCount+' تجهیز · مدل مفهومی';$('ws-undo').disabled=!window.SargazProjectStore.canUndo();$('ws-redo').disabled=!window.SargazProjectStore.canRedo();renderHistory();renderAssetRegistry();}
function renderEquipment(){
 project=window.SargazProjectStore.load();
 if(!project.equipment.some(e=>e.id===selected))selected=project.equipment[0]?.id||null;
 const query=($('ws-equipment-search')?.value||'').trim().toLocaleLowerCase();
 const category=$('ws-equipment-filter')?.value||'all';
 const labels={crusher:'سنگ‌شکن',mill:'آسیاب',flotation:'فلوتاسیون',pump:'پمپ',thickener:'تیکنر',filter:'فیلتر / فیلترپرس',tank:'مخزن',other:'سفارشی'};
 const roles={crusher:'کاهش ابعاد خوراک جامد',mill:'آسیاب و ریزکردن ماده',flotation:'جداسازی کانی‌ها در مدار فلوتاسیون',pump:'انتقال آب یا پالپ',thickener:'ته‌نشینی و بازیابی آب',filter:'آبگیری کنسانتره یا باطله',tank:'ذخیره یا آماده‌سازی سیال',other:'تجهیز با نوع تعریف‌شده توسط کاربر'};
 const visible=project.equipment.filter(e=>(category==='all'||e.type===category)&&(!query||[e.name,e.id,e.type,labels[e.type]].some(v=>String(v||'').toLocaleLowerCase().includes(query))));
 const hiddenCount=project.equipment.filter(e=>e.visible===false).length;
 $('ws-equipment-count').textContent='نمایش '+visible.length.toLocaleString('fa-IR')+' از '+project.equipment.length.toLocaleString('fa-IR')+' تجهیز · '+hiddenCount.toLocaleString('fa-IR')+' تجهیز مخفی در مدل (از همین فهرست قابل بازیابی)';
 $('ws-equipment-list').innerHTML=visible.map(e=>{
  const state=e.visible===false?'مخفی از مدل سه‌بعدی':'نمایان در مدل سه‌بعدی';
  const source=String(e.status||'').toUpperCase();
  const statusLabel=source==='SYNTHETIC'?'داده نمونه / مصنوعی':source==='USER_ASSUMED'?'فرض کاربر':source==='AS_BUILT'?'As-built':source==='SURVEYED'?'برداشت‌شده':source||'وضعیت نامشخص';
  const dims=Array.isArray(e.dims)?e.dims.map(v=>Number(v).toLocaleString('fa-IR')).join(' × '):'ثبت نشده';
  return '<article class="ws-equipment equipment-item '+(selected===e.id?'selected':'')+'" data-equipment-id="'+esc(e.id)+'"><button type="button" class="ws-equipment-pick" data-eid="'+esc(e.id)+'" aria-pressed="'+String(selected===e.id)+'"><b>'+esc(e.name)+'</b><small>'+esc(labels[e.type]||e.type)+' · شناسه '+esc(e.id)+'</small><small>'+esc(roles[e.type]||'کارکرد وابسته به مشخصات تجهیز')+'</small><small>ظرفیت ثبت‌شده: '+Number(e.capacity||0).toLocaleString('fa-IR')+' تن/ساعت · ابعاد: '+dims+'</small><small>'+statusLabel+' · '+state+'</small></button><button type="button" class="ws-action equipment-visibility" data-eq-visibility="'+esc(e.id)+'">'+(e.visible===false?'نمایش در مدل':'مخفی‌کردن از مدل')+'</button></article>';
 }).join('')||'<p class="muted equipment-empty">تجهیزی با این جست‌وجو یا گروه پیدا نشد. فیلتر را تغییر دهید یا عبارت جست‌وجو را پاک کنید.</p>';
 const selectedItem=project.equipment.find(e=>e.id===selected);
 $('ws-equipment-selection-summary').textContent=selectedItem?'انتخاب فعلی: '+selectedItem.name+' · '+selectedItem.id+' — تجهیز در مدل سه‌بعدی مشخص شده است. برای جابه‌جایی، «جانمایی روی مدل» را بزنید و پس از دیدن پیش‌نمایش، آن را تأیید کنید.':'هنوز تجهیزی انتخاب نشده است. از فهرست بالا یک مورد را انتخاب کنید.';
 const equipOptions=project.equipment.map(e=>'<option value="'+esc(e.id)+'">'+esc(e.name)+'</option>').join('');
 ['ws-test-equipment','ws-compare-equipment'].forEach(id=>{if($(id))$(id).innerHTML=equipOptions;});
 $('ws-equipment-list').querySelectorAll('[data-eid]').forEach(b=>b.addEventListener('click',()=>{selected=b.dataset.eid;window.SargazSceneAPI.focusEquipment(selected);loadEdit();renderEquipment();}));
 if(selected)loadEdit();
 renderConnectionOptions();
}
function loadEdit(){const e=project.equipment.find(x=>x.id===selected);if(!e)return;$('ws-edit-name').value=e.name;$('ws-edit-capacity').value=e.capacity;$('ws-edit-availability').value=e.availability;$('ws-edit-enabled').value=String(e.enabled!==false);$('ws-edit-length').value=e.dims[0];$('ws-edit-width').value=e.dims[1];$('ws-edit-height').value=e.dims[2];$('ws-edit-x').value=e.position?.x??'';$('ws-edit-z').value=e.position?.z??'';}
function addEquipment(){
 try{const id=window.SargazSceneAPI.addEquipment({name:$('ws-new-name').value.trim(),type:$('ws-new-type').value,capacity:Number($('ws-new-capacity').value),availability:Number($('ws-new-availability').value),dims:[Number($('ws-new-length').value),Number($('ws-new-width').value),Number($('ws-new-height').value)],position:{x:320,y:0,z:58},status:'USER_ASSUMED',notes:'افزوده‌شده در Workspace مرکزی'});selected=id;renderEquipment();window.SargazSceneAPI.focusEquipment(id);window.SargazSceneAPI.startPlacement(id);message('تجهیز به همان صحنه اصلی اضافه شد. برای تعیین محل، روی مدل حرکت کنید و تأیید را بزنید.');}
 catch(e){message('خطا: '+e.message);}
}
function saveEdit(){
 try{if(!selected)throw Error('ابتدا یک تجهیز را انتخاب کنید.');const patch={name:$('ws-edit-name').value.trim(),capacity:Number($('ws-edit-capacity').value),availability:Number($('ws-edit-availability').value),enabled:$('ws-edit-enabled').value==='true',dims:[Number($('ws-edit-length').value),Number($('ws-edit-width').value),Number($('ws-edit-height').value)]};if($('ws-edit-x').value!==''||$('ws-edit-z').value!=='')patch.position={x:Number($('ws-edit-x').value||0),y:0,z:Number($('ws-edit-z').value||0)};window.SargazSceneAPI.updateEquipment(selected,patch);message('مشخصات و ابعاد ذخیره شد و صحنه به‌روزرسانی شد.');}
 catch(e){message('خطا: '+e.message);}
}
function duplicateSelectedEquipment(){
 try{if(!selected)throw new Error('ابتدا یک تجهیز را انتخاب کنید.');const item=window.SargazSceneAPI.duplicateEquipment(selected,{offset:5});selected=item.id;renderEquipment();renderRevision();message('تجهیز با شناسه جدید و جابه‌جایی ۵ متری در مدل کاری تکثیر شد. / Equipment duplicated in Working model with a new ID and 5 m offset.');}
 catch(error){message('تکثیر تجهیز ناموفق بود: '+error.message);}
}
function clearEquipmentGroup(){
 const type=$('ws-clear-equipment-type').value,items=window.SargazProjectStore.load().equipment.filter(x=>type==='all'||x.type===type);
 if(!items.length){message('در گروه انتخاب‌شده تجهیزی وجود ندارد.');return;}
 const label=type==='all'?'تمام تجهیزات':type;
 if(!confirm(items.length+' تجهیز از گروه «'+label+'» و اتصال‌های وابسته از مدل کاری حذف شوند؟ با Undo قابل بازیابی‌اند.'))return;
 const result=window.SargazSceneAPI.clearEquipment(type==='all'?{all:true}:{type});
 selected=null;renderEquipment();renderConnectionOptions();renderRevision();message(result.removedEquipment+' تجهیز و '+result.removedLinks+' اتصال وابسته حذف شد؛ Undo برای بازیابی در دسترس است.');
}
function deleteEquipment(){if(!selected){message('ابتدا یک تجهیز را از فهرست انتخاب کنید.');return;}const id=selected,item=window.SargazProjectStore.load().equipment.find(x=>x.id===selected);if(!confirm('تجهیز «'+(item?.name||id)+'» و تمام اتصال‌های وابسته برای همیشه از مدل کاری حذف شود؟ برای بازیابی از Undo استفاده کنید.'))return;window.SargazSceneAPI.removeEquipment(id);selected=null;renderEquipment();renderRevision();message('تجهیز و اتصال‌های وابسته حذف شدند؛ برای بازیابی از دکمه بازگشت تغییر استفاده کنید. / Equipment and dependent links deleted; use Undo to restore.');}
function renderConnectionOptions(){if(!$('ws-link-from'))return;const previousFrom=$('ws-link-from').value,previousTo=$('ws-link-to').value;project=window.SargazProjectStore.load();const opts=project.equipment.map(e=>'<option value="'+esc(e.id)+'">'+esc(e.name)+'</option>').join('');$('ws-link-from').innerHTML=opts;$('ws-link-to').innerHTML=opts;if(project.equipment.some(e=>e.id===previousFrom))$('ws-link-from').value=previousFrom;if(project.equipment.some(e=>e.id===previousTo))$('ws-link-to').value=previousTo;$('ws-links').innerHTML=project.links.map(l=>'<div class="ws-equipment '+(selectedLinkId===l.id?'selected':'')+'"><button type="button" class="ws-equipment-pick" data-link-select="'+esc(l.id)+'"><b>'+esc(project.equipment.find(e=>e.id===l.from)?.name||l.from)+' → '+esc(project.equipment.find(e=>e.id===l.to)?.name||l.to)+'</b><small>'+esc(l.id)+' · '+esc(l.kind)+' · '+l.rate+' t/h · '+(l.visible===false?'مخفی از سه‌بعدی / Hidden in 3D':'نمایان در سه‌بعدی / Visible in 3D')+'</small></button><div class="ws-actions"><button class="ws-action" data-link-visibility="'+esc(l.id)+'">'+(l.visible===false?'نمایش / Show':'مخفی‌کردن / Hide')+'</button><button class="ws-action" data-link-duplicate="'+esc(l.id)+'">تکثیر / Duplicate</button><button class="ws-action" data-link-delete="'+esc(l.id)+'">حذف / Delete</button></div></div>').join('')||'<small>اتصالی ثبت نشده است. / No process connections defined.</small>';
 if(selectedLinkId&&!project.links.some(l=>l.id===selectedLinkId))selectedLinkId=null;
 $('ws-links').dataset.selectedLinkId=selectedLinkId||'';
 $('ws-links').querySelectorAll('[data-link-select]').forEach(button=>button.addEventListener('click',event=>{event.stopPropagation();selectProcessLink(button.dataset.linkSelect);}));
 const feeds=new Set(project.model.feedNodeIds||[]),products=new Set(project.model.productNodeIds||[]);
 $('ws-feed-nodes').innerHTML=project.equipment.map(e=>'<label class="ws-equipment"><span><input type="checkbox" data-feed-id="'+esc(e.id)+'" '+(feeds.has(e.id)?'checked':'')+'> '+esc(e.name)+'</span></label>').join('');
 $('ws-product-nodes').innerHTML=project.equipment.map(e=>'<label class="ws-equipment"><span><input type="checkbox" data-product-id="'+esc(e.id)+'" '+(products.has(e.id)?'checked':'')+'> '+esc(e.name)+'</span></label>').join('');
}
function selectProcessLink(id){
 selectedLinkId=String(id);const link=window.SargazProjectStore.load().links.find(x=>x.id===selectedLinkId);
 if(!link){selectedLinkId=null;$('ws-links').dataset.selectedLinkId='';return;}
 $('ws-link-from').value=link.from;$('ws-link-to').value=link.to;$('ws-link-kind').value=link.kind;$('ws-link-rate').value=link.rate;
 $('ws-links').dataset.selectedLinkId=selectedLinkId;
 $('ws-links').querySelectorAll('[data-link-select]').forEach(button=>button.closest('.ws-equipment')?.classList.toggle('selected',button.dataset.linkSelect===selectedLinkId));
}
function handleProcessLinkListClick(event){
 const visibility=event.target.closest('[data-link-visibility]');if(visibility){const link=window.SargazProjectStore.load().links.find(x=>x.id===visibility.dataset.linkVisibility);if(link){window.SargazProjectStore.setProcessLinkVisibility(link.id,!link.visible);renderConnectionOptions();message(link.visible?'اتصال فقط از نمایش سه‌بعدی مخفی شد؛ در حل‌گر باقی می‌ماند. / Connection hidden visually only; solver topology is unchanged.':'اتصال دوباره در سه‌بعدی نمایش داده شد. / Connection shown in 3D again.');}return;}
 const duplicate=event.target.closest('[data-link-duplicate]');if(duplicate){const link=window.SargazProjectStore.duplicateProcessLink(duplicate.dataset.linkDuplicate);selectedLinkId=link.id;renderConnectionOptions();$('ws-link-from').value=link.from;$('ws-link-to').value=link.to;$('ws-link-kind').value=link.kind;$('ws-link-rate').value=link.rate;message('اتصال با شناسه جدید تکثیر شد. / Connection duplicated with a new stable ID.');return;}
 const remove=event.target.closest('[data-link-delete]');if(remove){const id=remove.dataset.linkDelete,link=window.SargazProjectStore.load().links.find(x=>x.id===id);if(!confirm('اتصال «'+id+'» از مدل کاری حذف شود؟ با Undo قابل بازیابی است.'))return;window.SargazProjectStore.removeProcessLink(id);if(selectedLinkId===id)selectedLinkId=null;renderConnectionOptions();message('اتصال حذف شد؛ Undo برای بازیابی در دسترس است.');return;}
 const select=event.target.closest('[data-link-select]');if(!select)return;selectProcessLink(select.dataset.linkSelect);
}
function saveProcessLink(){
 try{const linkId=selectedLinkId||$('ws-links').dataset.selectedLinkId;if(!linkId)throw new Error('ابتدا یک اتصال را انتخاب کنید.');const from=$('ws-link-from').value,to=$('ws-link-to').value,rate=Number($('ws-link-rate').value||0);if(from===to||!Number.isFinite(rate)||rate<0)throw new Error('مبدأ/مقصد یا دبی اتصال معتبر نیست.');window.SargazProjectStore.updateProcessLink(linkId,{from,to,kind:$('ws-link-kind').value,rate});selectedLinkId=linkId;renderConnectionOptions();message('اتصال با همان شناسه پایدار ویرایش شد؛ حل‌گر از نسخه جدید مدل استفاده می‌کند. / Connection updated under the same ID; solvers use the new model revision.');}
 catch(error){message('ویرایش اتصال ناموفق بود: '+error.message);}
}
function clearProcessLinks(){
 const count=window.SargazProjectStore.load().links.length;if(!count){message('اتصالی برای پاک‌کردن وجود ندارد.');return;}
 if(!confirm('تمام '+count+' اتصال فرآیندی از مدل کاری حذف شوند؟ با Undo قابل بازیابی‌اند.'))return;
 const removed=window.SargazProjectStore.clearProcessLinks({all:true});selectedLinkId=null;renderConnectionOptions();message(removed+' اتصال حذف شد؛ Undo برای بازیابی در دسترس است.');
}
function saveEndpoints(){const p=window.SargazProjectStore.load();p.model.feedNodeIds=[...document.querySelectorAll('[data-feed-id]:checked')].map(x=>x.dataset.feedId);p.model.productNodeIds=[...document.querySelectorAll('[data-product-id]:checked')].map(x=>x.dataset.productId);if(!p.model.feedNodeIds.length||!p.model.productNodeIds.length){message('حداقل یک گره خوراک و یک گره محصول انتخاب کنید.');return;}window.SargazProjectStore.save(p);message('مرزهای شبکه ثبت و revision پروژه افزایش یافت.');}
function runAdvisor(){
 const p=window.SargazProjectStore.load(),feed=Number($('ws-compare-feed').value),target=Number($('ws-compare-target').value);
 if(feed<=0||target<=0){message('خوراک و هدف باید مثبت باشند.');return;}
 const advice=window.SargazScenarioEngine.suggest(p,{feedTph:feed,targetTph:target}),base=advice.baseline,top=advice.suggestions[0];
 const card={
  problem:{targetTph:target,feedTph:feed,screenedThroughputTph:base.value,bottleneck:base.bottleneck||'در مدل فعلی محدودیت یکتایی تشخیص داده نشد.'},
  evidence:{projectId:p.projectId,modelRevision:p.model.revision,equipmentCount:p.equipment.length,linkCount:p.links.length,dataStatus:'SYNTHETIC',geometryStatus:p.model.geometryStatus},
  evidenceQuality:{level:'LOW',reason:'ظرفیت‌ها و هندسه نمونه مصنوعی‌اند؛ datasheet، survey و داده عملیاتی تأییدشده در دسترس نیست.'},
  plausibleCauses:base.limitingEquipment.map(x=>({equipmentId:x.id,name:x.name,effectiveCapacityTph:x.effectiveTph})),
  nextDiagnosticTests:['دریافت datasheet و ظرفیت مجاز سازنده برای تجهیز محدودکننده','تطبیق availability و توقفات از گزارش شیفت/CMMS','اندازه‌گیری هم‌زمان خوراک و جریان‌های ورودی/خروجی برای بستن موازنه'],
  options:advice.suggestions.map(x=>({id:x.id,type:x.type,title:x.title,description:x.description,deltaTph:x.deltaTph,proposalThroughputTph:x.result?.value,proposalBottleneck:x.result?.bottleneck})),
  expectedEffect:top?{option:top.title,deltaTph:top.deltaTph}:null,
  risks:['هزینه، زمان اجرا، سازه، برق و امکان‌پذیری تجهیز موازی ارزیابی نشده‌اند.','خروجی به داده واقعی تعمیم‌پذیر نیست.'],
  costAndExecution:'برآورد CAPEX/OPEX و برنامه اجرا موجود نیست؛ نیازمند استعلام و بررسی مهندسی.',
  confidence:'LOW · SYNTHETIC SCREENING',
  verification:'پس از دریافت داده مصوب، ظرفیت و availability در چند شیفت مستقل اندازه‌گیری و مدل کالیبره/اعتبارسنجی شود.',
  humanDecision:'هیچ پیشنهاد به‌صورت خودکار اعمال نمی‌شود؛ تصمیم فقط پس از بررسی و تأیید مهندس مسئول.'
 };
 $('ws-advice-result').textContent=JSON.stringify(card,null,2);
 const focusId=base.limitingEquipment?.[0]?.id||top?.result?.limitingEquipment?.[0]?.id;
 if(focusId)window.SargazSceneAPI.focusEquipment(focusId);
 window.SargazProjectStore.recordSimulationRun({run_id:'ADVISOR-'+Date.now(),type:'advisor_screening',solver:'capacity-advisor',solver_version:'screening-1.0',model_revision:p.model.revision,inputs:{feedTph:feed,targetTph:target},result:card,data_status:'SYNTHETIC'});
 message(advice.message||'کارت مشاور غربالگری ثبت شد.');
}
function renderHistory(){const root=$('ws-history');if(!root)return;const project=window.SargazProjectStore.load(),runs=project.runs||[];root.innerHTML=runs.slice().reverse().map((r,i)=>{const stale=Number(r.model_revision??r.model_snapshot?.revision)!==Number(project.model.revision);return '<button class="ws-equipment" data-run-index="'+(runs.length-1-i)+'"><b>'+esc(r.type||r.test_id||'آزمون')+(stale?' · STALE':' · CURRENT')+'</b><small>'+esc(r.run_id||'')+' · revision '+esc(r.model_revision??r.model_snapshot?.revision??'')+' · '+esc(r.solver_version||'legacy')+'</small></button>';}).join('')||'<small>هنوز آزمونی ذخیره نشده است.</small>';root.querySelectorAll('[data-run-index]').forEach(b=>b.addEventListener('click',()=>{const item=runs[Number(b.dataset.runIndex)],stale=Number(item.model_revision??item.model_snapshot?.revision)!==Number(window.SargazProjectStore.load().model.revision);$('ws-test-result').textContent=JSON.stringify({...item,staleAgainstCurrentRevision:stale},null,2);const id=item.result?.limitingEquipment?.[0]?.id;if(id)window.SargazSceneAPI.focusEquipment(id);if(item.type==='dag_balance'&&item.result?.working)window.SargazSceneAPI.showDagResults(item.result.working);}));}
function exportProject(){const p=window.SargazProjectStore.load(),blob=new Blob([JSON.stringify(p,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='sargaz-project-revision-'+p.model.revision+'.json';a.click();URL.revokeObjectURL(url);}
function exportRunsCSV(){const p=window.SargazProjectStore.load(),rows=[['run_id','type','model_revision','data_status','inputs_json','result_json'],...(p.runs||[]).map(r=>[r.run_id||'',r.type||'',r.model_revision??'',r.data_status||'',JSON.stringify(r.inputs||{}),JSON.stringify(r.result||{})])],csv=rows.map(row=>row.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\n'),blob=new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='sargaz-runs-revision-'+p.model.revision+'.csv';a.click();URL.revokeObjectURL(url);}
async function importProject(e){const file=e.target.files?.[0];if(!file)return;try{const p=JSON.parse(await file.text());window.SargazProjectStore.save(p);selected=null;renderEquipment();renderRevision();message('پروژه وارد و اعتبارسنجی شد.');}catch(err){message('ورود ناموفق: '+err.message);}finally{e.target.value='';}}
function downloadText(name,text,mime){const blob=new Blob([text],{type:mime}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function suggestDataKey(){const domain=$('ws-data-domain').value,entity=$('ws-data-entity').value.trim(),field=$('ws-data-field').value.trim();if(field&&(!$('ws-data-key').value||$('ws-data-key').dataset.auto==='true')){$('ws-data-key').value=[domain,entity,field].filter(Boolean).join('.');$('ws-data-key').dataset.auto='true';}}
function clearDataForm(){editingDataId=null;['ws-data-entity','ws-data-field','ws-data-key','ws-data-value','ws-data-unit','ws-data-source-ref','ws-data-quality','ws-data-uncertainty','ws-data-uncertainty-unit','ws-data-measured-at','ws-data-approved-by','ws-data-valid-from','ws-data-valid-to','ws-data-notes'].forEach(id=>$(id).value='');$('ws-data-domain').value='process';$('ws-data-status').value='UNKNOWN';$('ws-data-source-type').value='OWNER_DATA';$('ws-data-apply').checked=false;$('ws-data-apply').disabled=true;$('ws-data-value').disabled=true;$('ws-data-key').dataset.auto='false';$('ws-data-editing').textContent='';$('ws-data-save').textContent='ثبت رکورد داده';}
function eerFindElement(report,id,type){return report.elements.find(item=>item.elementId===id&&item.elementType===type);}
function eerElementPath(item,report){
 const byId=new Map(report.elements.map(x=>[x.elementId,x]));
 const ref=id=>{const x=byId.get(String(id||''));return x?x.elementType+' '+x.elementId:String(id||'ثبت نشده');};
 if(item.elementType==='EQUIPMENT')return 'تجهیز '+item.elementId+' · هندسه: '+(item.geometryRef?ref(item.geometryRef):'اتصال صریح به شیء صحنه ثبت نشده')+' · منبع: '+(item.sourceRefs.join('، ')||'ثبت نشده');
 if(item.elementType==='SCENE_OBJECT')return 'شیء صحنه '+item.elementId+' · مالک تجهیز: '+(item.ownerRef?ref(item.ownerRef):'مالک ثبت نشده')+' · مرجع هندسه: '+(item.geometryRef||'ثبت نشده')+' · منبع: '+(item.sourceRefs.join('، ')||'ثبت نشده');
 if(item.elementType==='PORT')return 'پورت '+item.elementId+' · متعلق به: '+ref(item.ownerRef)+' · جهت: '+item.direction+' · نوع کمیت: '+(item.quantityKind||'ثبت نشده')+' · منبع: '+(item.sourceRefs.join('، ')||'ثبت نشده');
 if(item.elementType==='CONNECTION')return 'اتصال '+item.elementId+' · مبدأ: '+ref(item.from)+' / پورت '+(item.fromPort||'ثبت نشده')+' → مقصد: '+ref(item.to)+' / پورت '+(item.toPort||'ثبت نشده')+' · منبع: '+(item.sourceRefs.join('، ')||'ثبت نشده');
 if(item.elementType==='STREAM')return 'جریان '+item.elementId+' · اتصال مرجع: '+ref(item.connectionRef)+' · پورت مبدأ: '+(item.fromPort||'ثبت نشده')+' · پورت مقصد: '+(item.toPort||'ثبت نشده')+' · منبع: '+(item.sourceRefs.join('، ')||'ثبت نشده');
 if(item.elementType==='PARAMETER')return 'پارامتر '+item.parameterKey+' · مالک: '+ref(item.ownerRef)+' · واحد: '+(item.unit||'ثبت نشده')+' · نسخه منبع: '+(item.sourceRevision??'ثبت نشده')+' · منبع: '+(item.sourceRefs.join('، ')||'ثبت نشده');
 return item.elementType+' '+item.elementId;
}
function renderEerDiagnostics(projectArg){
 const summary=$('ws-eer-summary'),list=$('ws-eer-elements'),issues=$('ws-eer-issues');if(!summary||!list||!issues||!window.SargazAssetRegistry?.contract)return;
 try{
  const report=window.SargazAssetRegistry.contract(),query=($('ws-eer-search')?.value||'').trim().toLowerCase();
  const s=report.summary;
  summary.innerHTML='<b>قرارداد '+esc(report.contractVersion)+' · پروژه '+esc(report.projectId)+' · Revision '+esc(report.modelRevision)+'</b><br>عناصر '+s.elements+' · تجهیزات '+s.equipment+' · اشیای صحنه '+s.sceneObjects+' · پورت‌ها '+s.ports+' · اتصالات '+s.connections+' · جریان‌ها '+s.streams+' · پارامترها '+s.parameters+' · اجراها '+s.runs+'<br><b style="color:'+(report.valid?'#8ed0ad':'#f0a08d')+'">'+(report.valid?'بدون خطای قراردادی':'دارای '+s.errors+' خطای قراردادی')+'</b> · هشدارها '+s.warnings+' · گزارش فقط‌خواندنی';
  const matches=report.elements.filter(item=>!query||[item.elementId,item.elementType,item.ownerRef,item.from,item.to,item.connectionRef,item.parameterKey,item.unit,...(item.sourceRefs||[])].join(' ').toLowerCase().includes(query));
  list.innerHTML=matches.slice(0,120).map(item=>'<button type="button" class="ws-equipment" data-eer-id="'+esc(item.elementId)+'" data-eer-type="'+esc(item.elementType)+'"><b>'+esc(item.elementType)+' · '+esc(item.elementId)+'</b><small>'+esc(eerElementPath(item,report))+'</small><small>وضعیت: '+esc(item.status||'UNKNOWN')+' · Revision '+esc(item.modelRevision)+'</small></button>').join('')||'<small>عنصری با این جست‌وجو پیدا نشد.</small>';
  const issueRows=[...report.errors.map(x=>({...x,severity:'ERROR'})),...report.warnings.map(x=>({...x,severity:'WARNING'}))];
  issues.innerHTML=issueRows.slice(0,80).map(x=>'<div class="ws-equipment"><b>['+x.severity+'] '+esc(x.code)+'</b><small>عنصر: '+esc(x.elementId||'نامشخص')+' · '+esc(JSON.stringify(Object.fromEntries(Object.entries(x).filter(([k])=>!['code','elementId','severity'].includes(k)))))+'</small></div>').join('')||'<small>خطا یا هشدار EER ثبت نشده است.</small>';
  if(matches.length>120)summary.innerHTML+=' · نمایش ۱۲۰ مورد نخست از '+matches.length+' عنصر';
 }catch(error){summary.textContent='اجرای گزارش EER ناموفق بود: '+error.message;list.innerHTML='';issues.innerHTML='';}
}
function handleEerElementClick(event){
 const button=event.target.closest('[data-eer-id]');if(!button)return;
 const id=button.dataset.eerId,type=button.dataset.eerType,report=window.SargazAssetRegistry.contract(),item=eerFindElement(report,id,type);if(!item)return;
 $('ws-eer-detail').textContent='مسیر ارتباط: '+eerElementPath(item,report)+' · پروژه '+report.projectId+' · Revision '+report.modelRevision;
 const focus=equipmentId=>{if(!equipmentId)return false;const exists=window.SargazProjectStore.load().equipment.some(x=>x.id===equipmentId);if(!exists)return false;selected=equipmentId;window.SargazSceneAPI.focusEquipment(equipmentId);return true;};
 if(type==='EQUIPMENT'){focus(item.elementId);return;}
 if(type==='PORT'||type==='PARAMETER'||type==='SCENE_OBJECT'){if(item.ownerRef&&focus(item.ownerRef))return;}
 if(type==='CONNECTION'){if(focus(item.from))message('اتصال '+id+' انتخاب شد؛ مبدأ و مقصد: '+item.from+' → '+item.to);return;}
 if(type==='STREAM'){const link=report.elements.find(x=>x.elementType==='CONNECTION'&&x.elementId===item.connectionRef);if(link&&focus(link.from))message('جریان '+id+' از اتصال '+link.elementId+' به صحنه پیوند شد.');return;}
 if(type==='PARAMETER'){
  const record=window.SargazProjectStore.getDataCatalog().find(x=>String(x.id)===id);
  if(record){showTab('data');$('ws-data-search').value=id;renderDataRegister();return;}
 }
 message('مسیر ارتباط نمایش داده شد؛ برای این نوع عنصر هنوز کنترل مستقیم صحنه تعریف نشده است.');
}
function renderIntegrity(){
 const root=$('ws-integrity-panel');if(!root)return;
 const p=window.SargazProjectStore.load(),engine=window.SargazIntegrityEngine;
 renderEerDiagnostics(p);
 const report=p.integrity?.engineVersion==='INTEGRITY-1.1'?p.integrity:(engine?engine.analyze(p):p.integrity);if(!report)return;
 const labels=engine?.domainLabels||{},impact=report.impact||p.lastChange||{changed:[],affected:[]};
 const severity={critical:'بحرانی',high:'زیاد',medium:'متوسط',info:'اطلاع'};
 $('ws-integrity-summary').innerHTML='<b>Revision '+report.revision+'</b> · نتایج قدیمی '+(report.staleRunCount||0)+' · '+report.summary.critical+' بحرانی · '+report.summary.high+' هشدار مهم · '+report.summary.medium+' محدودیت · '+report.summary.info+' اطلاع · داده‌ها: '+Object.entries(report.counts||{}).map(([k,v])=>k+' '+v).join(' / ');
 const last=p.lastChange;
 $('ws-integrity-impact').innerHTML=last?'<b>آخرین تغییر '+esc(last.id)+' (نسخه '+last.revision+')</b><br>تغییر یافته: '+(last.changed||[]).map(esc).join('، ')+'<br>حوزه‌های تحت تأثیر: '+(last.affectedDomains||[]).map(x=>esc(labels[x]||x)).join('، '):'هنوز تغییری در دفتر اثرات ثبت نشده است.';
 const rows=(report.warnings||[]).slice().sort((a,b)=>({critical:0,high:1,medium:2,info:3}[a.severity]??4)-({critical:0,high:1,medium:2,info:3}[b.severity]??4));
 const ledger=(p.changeLedger||[]).slice(-20).reverse();
 $('ws-integrity-history').innerHTML=ledger.map(entry=>'<div class="ws-equipment"><b>'+esc(entry.id)+' · Revision '+esc(entry.revision)+'</b><small>'+esc(entry.timestamp||'')+'</small><small>تغییر: '+(entry.changed||[]).map(esc).join('، ')+'</small><small>اثر بر: '+(entry.affectedDomains||[]).map(x=>esc(labels[x]||x)).join('، ')+'</small><small>هشدارهای بحرانی/مهم: '+(entry.warningCodes||[]).map(esc).join('، ')+'</small></div>').join('')||'<small>هنوز رویدادی در دفتر تغییرات ثبت نشده است.</small>';
 $('ws-integrity-warnings').innerHTML=rows.map(w=>'<div class="ws-equipment"><b>['+esc(severity[w.severity]||w.severity)+'] '+esc(w.title)+'</b><small>'+esc(w.reason)+'</small><small>حوزه‌های مرتبط: '+(w.affected||[]).map(x=>esc(labels[x]||x)).join('، ')+'</small>'+(w.action?'<small>اقدام پیشنهادی: '+esc(w.action)+'</small>':'')+'</div>').join('');
 $('ws-domain-coverage').innerHTML='<b>پوشش adapterها:</b> '+report.coverage.connectedDomains+' از '+report.coverage.domains+' حوزه دارای اتصال محاسباتی/غربالگری هستند؛ این به معنی اعتبارسنجی فیزیکی نیست. حوزه‌های بدون solver: '+Object.entries(report.domainStatus).filter(([,v])=>v.adapter==='STORED_ONLY').map(([k])=>esc(labels[k]||k)).join('، ')+' · اتصال‌ندارند: '+(report.coverage.notConnectedDomains||0)+' · فقط خروجی محلی: '+(report.coverage.exportOnlyDomains||0)+'.';
}
function renderDataRegister(){if(!$('ws-data-list'))return;const p=window.SargazProjectStore.load(),filter=$('ws-data-filter').value,query=$('ws-data-search').value.trim().toLowerCase();const rows=p.dataCatalog.filter(r=>(!filter||r.domain===filter)&&(!query||[r.id,r.key,r.entityRef,r.field,r.sourceRef,r.notes].join(' ').toLowerCase().includes(query))).slice().reverse();$('ws-data-list').innerHTML=rows.map(r=>'<div class="ws-equipment"><div><b>'+esc(r.key)+'</b><small>'+esc(r.entityRef||'بدون شناسه')+' · '+esc(r.field||'پارامتر عمومی')+' · '+esc(formatDataValue(r.value))+' '+esc(r.unit)+' · '+esc(r.dataStatus)+'</small><small>منبع: '+esc(r.sourceRef||r.sourceType||'ثبت نشده')+' · QA: '+esc(r.quality||'UNVERIFIED')+' · ±'+esc(r.uncertainty??'—')+' '+esc(r.uncertaintyUnit||'')+' · '+esc(r.measuredAt||'بدون زمان')+(r.applyToModel?' · متصل به مدل':'')+'</small></div><div><button data-data-edit="'+esc(r.id)+'">ویرایش</button> <button data-data-delete="'+esc(r.id)+'">حذف</button></div></div>').join('')||'<small>هنوز داده‌ای ثبت نشده است. می‌توانید یک رکورد ایجاد کنید یا فایل CSV/JSON متخصص را وارد کنید.</small>';const q=p.dataQualitySummary||{};$('ws-data-count').textContent=rows.length+' رکورد از '+p.dataCatalog.length+' رکورد · اندازه‌گیری '+(q.MEASURED||0)+' · تأییدشده '+(q.APPROVED||0)+' · فرض '+(q.ASSUMED||0)+' · مصنوعی '+(q.SYNTHETIC||0)+' · نامعلوم '+(q.UNKNOWN||0)+' · وضعیت کل '+p.datasetStatus+' · revision '+p.model.revision;}
function readDataForm(){const status=$('ws-data-status').value,valueText=$('ws-data-value').value.trim();if($('ws-data-apply').checked&&!['MEASURED','APPROVED','ASSUMED'].includes(status))throw new Error('داده مصنوعی یا نامعلوم قابل اعمال به مدل نیست.');let value=valueText;if(status!=='UNKNOWN'&&valueText!==''&&Number.isFinite(Number(valueText)))value=Number(valueText);else if(status==='UNKNOWN')value=null;return {domain:$('ws-data-domain').value,entityRef:$('ws-data-entity').value.trim()||null,field:$('ws-data-field').value.trim(),key:$('ws-data-key').value.trim(),value,unit:$('ws-data-unit').value.trim(),dataStatus:status,sourceType:$('ws-data-source-type').value.trim()||'OWNER_DATA',sourceRef:$('ws-data-source-ref').value.trim()||null,quality:$('ws-data-quality').value.trim()||'UNVERIFIED',uncertainty:$('ws-data-uncertainty').value.trim()===''?null:Number($('ws-data-uncertainty').value),uncertaintyUnit:$('ws-data-uncertainty-unit').value.trim(),measuredAt:$('ws-data-measured-at').value?new Date($('ws-data-measured-at').value).toISOString():null,approvedBy:$('ws-data-approved-by').value.trim()||null,validFrom:$('ws-data-valid-from').value||null,validTo:$('ws-data-valid-to').value||null,notes:$('ws-data-notes').value.trim(),applyToModel:$('ws-data-apply').checked};}
function applyDataRecordToEquipment(record,project){if(!record.applyToModel)return false;if(!['MEASURED','APPROVED','ASSUMED'].includes(record.dataStatus))throw new Error('فقط داده اندازه‌گیری‌شده، تأییدشده یا فرض مهندسی می‌تواند به مدل متصل شود.');const item=project.equipment.find(e=>e.id===record.entityRef);if(!item)throw new Error('تجهیز با این شناسه در مدل وجود ندارد: '+record.entityRef);const field=record.field,number=Number(record.value),units={capacity:'t/h',availability:'%',power:'kW',eff:'%', 'dims.length':'m','dims.width':'m','dims.height':'m'};if(field==='name'){item.name=String(record.value);}else{if(!Object.prototype.hasOwnProperty.call(units,field))throw new Error('این فیلد هنوز اتصال محاسباتی ندارد: '+field);if(record.unit!==units[field])throw new Error('واحد '+field+' باید '+units[field]+' باشد.');if(!Number.isFinite(number)||number<0)throw new Error('مقدار عددی نامعتبر است.');if(field==='availability'||field==='eff'){if(number>100)throw new Error('مقدار درصد باید بین صفر و صد باشد.');}if(field==='capacity'&&number<=0)throw new Error('ظرفیت تجهیز باید بزرگ‌تر از صفر باشد.');if(field.startsWith('dims.')){const axis=field.split('.')[1],index={length:0,width:1,height:2}[axis];if(number<=0)throw new Error('ابعاد باید مثبت باشند.');item.dims=item.dims||[4,3,3];item.dims[index]=number;}else item[field]=number;}item.status=record.dataStatus;item.source=record.sourceRef||record.sourceType;item.dataRecordRef=record.id;item.dataQuality=record.quality;return true;}
function saveDataForm(){try{const input=readDataForm();if(input.dataStatus==='MEASURED'&&(!input.sourceRef||!input.measuredAt))throw new Error('برای داده اندازه‌گیری‌شده، مرجع منبع و زمان اندازه‌گیری الزامی است.');if(input.dataStatus==='APPROVED'&&(!input.sourceRef||!input.approvedBy))throw new Error('برای داده تأییدشده، مرجع و تأییدکننده الزامی است.');const saved=editingDataId?window.SargazProjectStore.updateDataRecord(editingDataId,input):window.SargazProjectStore.registerDataRecord(input);if(saved.applyToModel){const p=window.SargazProjectStore.load();applyDataRecordToEquipment(saved,p);window.SargazProjectStore.save(p);}clearDataForm();renderDataRegister();renderEquipment();renderRevision();message('رکورد داده ثبت شد؛ منشأ و وضعیت آن ذخیره شد.'+(saved.applyToModel?' و پارامتر تجهیز به‌صورت صریح به‌روزرسانی شد.':''));}catch(e){message('ثبت داده ناموفق: '+e.message);}}
function handleDataListClick(e){const edit=e.target.closest('[data-data-edit]'),del=e.target.closest('[data-data-delete]');if(edit){const r=window.SargazProjectStore.getDataCatalog().find(x=>x.id===edit.dataset.dataEdit);if(!r)return;editingDataId=r.id;$('ws-data-domain').value=r.domain||'general';$('ws-data-entity').value=r.entityRef||'';$('ws-data-field').value=r.field||'';$('ws-data-key').value=r.key;$('ws-data-value').value=r.value??'';$('ws-data-unit').value=r.unit;$('ws-data-status').value=r.dataStatus;$('ws-data-source-type').value=r.sourceType||'';$('ws-data-source-ref').value=r.sourceRef||'';$('ws-data-quality').value=r.quality||'';$('ws-data-uncertainty').value=r.uncertainty??'';$('ws-data-uncertainty-unit').value=r.uncertaintyUnit||'';$('ws-data-measured-at').value=r.measuredAt?new Date(r.measuredAt).toISOString().slice(0,16):'';$('ws-data-approved-by').value=r.approvedBy||'';$('ws-data-valid-from').value=r.validFrom||'';$('ws-data-valid-to').value=r.validTo||'';$('ws-data-notes').value=r.notes||'';$('ws-data-apply').checked=!!r.applyToModel;$('ws-data-apply').disabled=!['MEASURED','APPROVED','ASSUMED'].includes(r.dataStatus);$('ws-data-value').disabled=r.dataStatus==='UNKNOWN';$('ws-data-editing').textContent='در حال ویرایش '+r.id;$('ws-data-save').textContent='ذخیره اصلاحات';}else if(del){try{window.SargazProjectStore.removeDataRecord(del.dataset.dataDelete);renderDataRegister();message('رکورد داده حذف شد؛ تاریخچه پروژه امکان بازگشت دارد.');}catch(err){message('حذف ناموفق: '+err.message);}}}
function downloadDataTemplate(){const template=window.SargazProjectStore.exportDataTemplate();downloadText('sargaz-owner-data-template.json',JSON.stringify(template,null,2),'application/json');}
function csvCell(value){return '"'+String(value??'').replace(/"/g,'""')+'"';}
function formatDataValue(value){if(value===null||value===undefined)return 'نامعلوم';if(typeof value==='object')return JSON.stringify(value);return String(value);}
function exportDataCatalogJSON(){const p=window.SargazProjectStore.load();downloadText('sargaz-engineering-data-revision-'+p.model.revision+'.json',JSON.stringify({schemaVersion:1,projectId:p.projectId,modelRevision:p.model.revision,records:p.dataCatalog},null,2),'application/json');}
function parseDataValue(value){if(value==='')return null;const trimmed=String(value).trim();if(trimmed.startsWith('{')||trimmed.startsWith('[')){try{return JSON.parse(trimmed);}catch{throw new Error('مقدار JSON در CSV معتبر نیست.');}}return Number.isFinite(Number(trimmed))?Number(trimmed):value;}
function exportDataCatalog(){const rows=[['id','domain','entityRef','field','key','value','unit','dataStatus','sourceType','sourceRef','measuredAt','validFrom','validTo','quality','uncertainty','uncertaintyUnit','approvedBy','applyToModel','notes'],...window.SargazProjectStore.getDataCatalog().map(r=>[r.id,r.domain,r.entityRef,r.field,r.key,(r.value!==null&&typeof r.value==='object')?JSON.stringify(r.value):r.value,r.unit,r.dataStatus,r.sourceType,r.sourceRef,r.measuredAt,r.validFrom,r.validTo,r.quality,r.uncertainty,r.uncertaintyUnit,r.approvedBy,r.applyToModel?'true':'false',r.notes])];downloadText('sargaz-engineering-data.csv','\uFEFF'+rows.map(row=>row.map(csvCell).join(',')).join('\n'),'text/csv;charset=utf-8');}
function parseCSV(text){text=String(text).replace(/^\uFEFF/,'');const rows=[];let row=[],cell='',quoted=false;for(let i=0;i<text.length;i++){const ch=text[i];if(quoted){if(ch==='"'&&text[i+1]==='"'){cell+='"';i++;}else if(ch==='"')quoted=false;else cell+=ch;}else if(ch==='"')quoted=true;else if(ch===','){row.push(cell);cell='';}else if(ch==='\n'){row.push(cell);rows.push(row);row=[];cell='';}else if(ch!=='\r')cell+=ch;}if(cell.length||row.length){row.push(cell);rows.push(row);}const headers=(rows.shift()||[]).map(x=>x.trim());return rows.filter(r=>r.some(x=>x.trim())).map(r=>Object.fromEntries(headers.map((h,i)=>[h,r[i]??''])));}
async function importDataJSON(e){const file=e.target.files?.[0];if(!file)return;try{const data=JSON.parse(await file.text()),records=Array.isArray(data)?data:data.records;if(!Array.isArray(records))throw new Error('ساختار فایل باید آرایه records داشته باشد.');validateImportedRecords(records);const result=window.SargazProjectStore.importDataRecords(records,'append');applyImportedRecords(records);renderDataRegister();message(result.imported+' رکورد وارد شد.');}catch(err){message('ورود JSON ناموفق: '+err.message);}finally{e.target.value='';}}
async function importDataCSV(e){const file=e.target.files?.[0];if(!file)return;try{const records=parseCSV(await file.text()).map(r=>({...r,value:parseDataValue(r.value),applyToModel:String(r.applyToModel).toLowerCase()==='true'}));validateImportedRecords(records);const result=window.SargazProjectStore.importDataRecords(records,'append');applyImportedRecords(records);renderDataRegister();message(result.imported+' رکورد CSV وارد شد.');}catch(err){message('ورود CSV ناموفق: '+err.message);}finally{e.target.value='';}}
function validateImportedRecords(records){const p=window.SargazProjectStore.load();records.filter(r=>r.applyToModel).forEach(r=>applyDataRecordToEquipment(r,p));}
function applyImportedRecords(records){const toApply=records.filter(r=>r.applyToModel);if(!toApply.length)return;const p=window.SargazProjectStore.load();toApply.forEach(r=>applyDataRecordToEquipment(r,p));p.dataCatalog=window.SargazProjectStore.load().dataCatalog;window.SargazProjectStore.save(p);}
function connect(){try{const p=window.SargazProjectStore.load(),from=$('ws-link-from').value,to=$('ws-link-to').value;if(from===to)throw Error('مبدأ و مقصد باید متفاوت باشند.');p.links.push({from,to,kind:$('ws-link-kind').value,rate:Number($('ws-link-rate').value||0)});window.SargazProjectStore.save(p);message('اتصال فرآیند به مدل مشترک افزوده شد.');}catch(e){message('خطا: '+e.message);}}
function mineInput(){return {fleet:Number($('ws-fleet').value),cycle:Number($('ws-cycle').value),payload:Number($('ws-payload').value),hours:Number($('ws-hours').value),availability:Number($('ws-mine-availability').value),oreFraction:Number($('ws-ore-fraction').value),crusherCapacity:Number($('ws-crusher-capacity').value)};}
function runMine(){
 const m=mineInput();if([m.fleet,m.cycle,m.payload,m.hours,m.availability,m.oreFraction,m.crusherCapacity].some(x=>!Number.isFinite(x)||x<0)||m.cycle<=0||m.hours<=0||m.availability>100||m.oreFraction>1||m.fleet<=0||m.payload<=0||m.crusherCapacity<=0){message('ورودی عملیات معدن نامعتبر است.');return;}
 const travel=Math.max(1.5,m.cycle-6.5);
 const mine=window.SargazMineHaulageEngine.simulate({truckCount:m.fleet,truckPayloadT:m.payload,shiftHours:m.hours,truckAvailability:m.availability/100,loadingMinutes:4,loadedTravelMinutes:travel*.6,spotDumpMinutes:2,crusherQueueServiceMinutes:1.5,emptyTravelMinutes:travel*.4,crusherCapacityTph:m.crusherCapacity,crusherAvailability:.92,oreFraction:m.oreFraction,wasteFraction:1-m.oreFraction});
 if(!mine.success){message(mine.error);return;}
 const p=window.SargazProjectStore.load(),plant=window.SargazScenarioEngine.run(p,{targetTph:100,feedTph:mine.mineSupplyTph});
 const result={mine,plant,modelRevision:p.model.revision},feed=Number(plant.throughputTph||0);
 window.SargazProjectStore.recordSimulationRun({run_id:'MINE-'+Date.now(),type:'mine_to_plant',solver:'mine-haulage+capacity-network',solver_version:'screening-1.0',model_revision:p.model.revision,inputs:m,result,data_status:'SYNTHETIC'});
 $('ws-mine-result').innerHTML='<b>تناژ جابه‌جا‌شده: '+Math.round(mine.totalMovedT).toLocaleString('en-US')+' t</b><br>چرخه تکمیل‌شده: '+mine.cycles+'<br>خوراک کانسنگ به ROM: '+mine.mineSupplyTph.toFixed(2)+' t/h<br>خوراک قابل عبور کارخانه: '+feed.toFixed(2)+' t/h<br>انتظار بارگیری: '+mine.shovelWaitMin.toFixed(1)+' min · انتظار سنگ‌شکن: '+mine.crusherWaitMin.toFixed(1)+' min<br>گلوگاه کارخانه: '+esc(plant.bottleneck)+'<br><small>موتور رویدادگسسته ساده با داده مصنوعی؛ نه dispatch واقعی معدن.</small>';
 window.SargazSceneAPI.setMineSimulation({truckCount:m.fleet,cycleMinutes:m.cycle});
 const bottleneck=plant.limitingEquipment[0]?.id;if(bottleneck)window.SargazSceneAPI.focusEquipment(bottleneck);
 message('مدل رویدادگسسته معدن اجرا شد؛ خوراک ROM به موتور ظرفیت کارخانه و همان نسخه پروژه متصل شد.');
}
function runTest(){
 const kind=$('ws-test-kind').value,p=window.SargazProjectStore.load(),feed=Number($('ws-test-feed').value),target=Number($('ws-test-target').value);
 let result,inputs={kind,feed,target};
 if(kind==='capacity')result=window.SargazScenarioEngine.run(p,{feedTph:feed,targetTph:target});
 else if(kind==='downtime'){
  const id=$('ws-test-equipment').value,base=Number($('ws-test-availability').value),shift=Number($('ws-test-shift-hours').value),down=Number($('ws-test-down-hours').value);
  if(!id||base<0||base>100||shift<=0||down<0||down>shift){message('تجهیز، دسترس‌پذیری یا ساعات توقف نامعتبر است.');return;}
  const effective=base*(1-down/shift);result=window.SargazScenarioEngine.run(p,{feedTph:feed,targetTph:target,equipmentOverrides:{[id]:{availability:effective}}});inputs={...inputs,equipmentId:id,baseAvailability:base,shiftHours:shift,downHours:down,effectiveAvailability:effective};
 }else if(kind==='recovery'){
  const cu=Number($('ws-test-grade').value),zn=Number($('ws-test-zn-grade').value),cuR=Number($('ws-test-recovery').value),znR=Number($('ws-test-zn-recovery').value);
  if(cu<0||zn<0||cuR<0||cuR>100||znR<0||znR>100){message('عیار یا بازیابی نامعتبر است.');return;}
  result={status:'screening',feedTph:feed,cuFeedKgH:feed*cu*10,cuRecoveredKgH:feed*cu*10*cuR/100,cuTailKgH:feed*cu*10*(1-cuR/100),znFeedKgH:feed*zn*10,znRecoveredKgH:feed*zn*10*znR/100,znTailKgH:feed*zn*10*(1-znR/100),cuRecoveryPct:cuR,znRecoveryPct:znR,warning:'غربالگری ساده؛ بدون سینتیک، عیار محصول یا داده آزمایشگاهی.'};inputs={...inputs,cuGrade:cu,znGrade:zn,cuRecovery:cuR,znRecovery:znR};
 }else if(kind==='water'){
  const waterIn=Number($('ws-water-thickener').value),thickener=waterIn,filter=Number($('ws-water-filter').value);
  if(thickener<0||thickener>100||filter<0||filter>100){message('درصد بازیابی آب باید بین صفر و صد باشد.');return;}
  const input=feed,first=input*thickener/100,second=(input-first)*filter/100,total=first+second,fresh=input-total;
  result={inputWaterM3h:input,thickenerRecoveryM3h:first,filterRecoveryM3h:second,totalRecoveryM3h:total,freshWaterRequiredM3h:fresh,recoveryPct:total/input*100,warning:'موازنه ترتیبی ساده؛ بدون مدل ته‌نشینی، سیکل فیلتر و رئولوژی.'};inputs={...inputs,thickenerRecoveryPct:thickener,filterRecoveryPct:filter};
 }else if(kind==='mass'){
  const measured={feed:Number($('mb-feed').value),cuConcentrate:Number($('mb-cu').value),znConcentrate:Number($('mb-zn').value),tailings:Number($('mb-tail').value)};
  const assays={feedCu:Number($('mb-feed-cu').value),feedZn:Number($('mb-feed-zn').value),cuConcentrateCu:Number($('mb-cu-cu').value),cuConcentrateZn:Number($('mb-cu-zn').value),znConcentrateCu:Number($('mb-zn-cu').value),znConcentrateZn:Number($('mb-zn-zn').value),tailingsCu:Number($('mb-tail-cu').value),tailingsZn:Number($('mb-tail-zn').value)};
  const uncertainties={feed:Number($('mb-u-feed').value),cuConcentrate:Number($('mb-u-cu').value),znConcentrate:Number($('mb-u-zn').value),tailings:Number($('mb-u-tail').value)};
  const rec=window.SargazMassBalanceEngine.reconcile(measured,assays,uncertainties);
  if(!rec.success){message(rec.error);return;}
  const raw=rec.measuredResiduals,cuFeed=measured.feed*assays.feedCu/100,znFeed=measured.feed*assays.feedZn/100;
  const solidsPct=raw.solidsTph/measured.feed*100,cuPct=raw.cuTph/cuFeed*100,znPct=raw.znTph/znFeed*100;
  const cuRecovered=rec.reconciled.cuConcentrate*assays.cuConcentrateCu/100+rec.reconciled.znConcentrate*assays.znConcentrateCu/100;
  const znRecovered=rec.reconciled.cuConcentrate*assays.cuConcentrateZn/100+rec.reconciled.znConcentrate*assays.znConcentrateZn/100;
  const cuRecovery=cuRecovered/(rec.reconciled.feed*assays.feedCu/100)*100,znRecovery=znRecovered/(rec.reconciled.feed*assays.feedZn/100)*100;
  const within=Math.abs(solidsPct)<=Number($('mb-tol-solids').value)&&Math.abs(cuPct)<=Number($('mb-tol-metal').value)&&Math.abs(znPct)<=Number($('mb-tol-metal').value);
  result={status:within?'ok':'warn',measuredResiduals:raw,measuredClosurePct:{solids:100-solidsPct,cu:100-cuPct,zn:100-znPct},reconciled:rec.reconciled,reconciledResiduals:rec.reconciledResiduals,recoveriesPct:{cu:cuRecovery,zn:znRecovery},adjustments:rec.adjustments,assumptions:rec.assumptions,warning:within?'Residual خام در تلرانس واردشده است.':'Residual خام از تلرانس خارج است؛ داده و نمونه‌برداری را بررسی کنید.'};
  inputs={...inputs,measured,assays,uncertainties,tolerances:{solids:Number($('mb-tol-solids').value),metal:Number($('mb-tol-metal').value)}};
 }else if(kind==='qaqc'){
  const blank=Number($('qc-blank').value),blankLimit=Number($('qc-blank-limit').value),cert=Number($('qc-crm-certified').value),measured=Number($('qc-crm-measured').value),crmLimit=Number($('qc-crm-limit').value),a=Number($('qc-dup-a').value),b=Number($('qc-dup-b').value),rpdLimit=Number($('qc-rpd-limit').value);
  if(cert<=0||a+b<=0||[blank,blankLimit,cert,measured,crmLimit,a,b,rpdLimit].some(x=>!Number.isFinite(x)||x<0)){message('ورودی QA/QC نامعتبر است.');return;}
  const bias=(measured-cert)/cert*100,rpd=Math.abs(a-b)/((a+b)/2)*100;
  result={status:blank<=blankLimit&&Math.abs(bias)<=crmLimit&&rpd<=rpdLimit?'ok':'warn',blank:{value:blank,limit:blankLimit,pass:blank<=blankLimit},crm:{certified:cert,measured,biasPct:bias,limitPct:crmLimit,pass:Math.abs(bias)<=crmLimit},duplicate:{a,b,rpdPct:rpd,limitPct:rpdLimit,pass:rpd<=rpdLimit},warning:'حدود پذیرش باید با روش آزمایشگاه و گواهی CRM تطبیق داده شوند؛ مقادیر پیش‌فرض مصنوعی‌اند.'};
  inputs={...inputs,blank,blankLimit,crmCertified:cert,crmMeasured:measured,crmLimit,duplicateA:a,duplicateB:b,rpdLimit};
 }else{message('نوع آزمون پشتیبانی نمی‌شود.');return;}
 const record={run_id:'TEST-'+Date.now(),type:kind,model_revision:p.model.revision,inputs,result,data_status:'SYNTHETIC',model_snapshot:{projectId:p.projectId,revision:p.model.revision,equipment:p.equipment.map(e=>({id:e.id,capacity:e.capacity,availability:e.availability})),links:p.links.map(l=>({...l}))}};
 window.SargazProjectStore.recordSimulationRun({...record,solver:'engineering-test:'+kind,solver_version:'screening-1.0'});lastResult=result;
 $('ws-test-result').textContent=JSON.stringify(result,null,2);
 window.SargazSceneAPI.showAnalysisResult(kind,result);
 message('آزمون اجرا و با snapshot نسخه‌دار در تاریخچه پروژه ذخیره شد؛ تجهیز/ناحیه مرتبط در صحنه مرکزی مشخص شد.');
}
function runDagBalance(){
 try{
  if(!window.SargazDagEngine)throw new Error('موتور DAG بارگذاری نشده است.');
  const p=window.SargazProjectStore.load(),baseline=window.SargazProjectStore.getBaseline();
  const dataRecords=p.dataCatalog||[];
  const resolveDagInput=(key,unit,formValue)=>{
   const aliases=unit==='m³/h'?['m³/h','m3/h']:unit==='t/h'?['t/h']:['%'];
   const now=Date.now();
   const useCatalog=$('ws-dag-use-data')?.checked!==false;
   const matches=(useCatalog?dataRecords:[]).filter(r=>r.key===key&&r.applyToModel===true&&['MEASURED','APPROVED'].includes(String(r.dataStatus).toUpperCase())&&aliases.includes(String(r.unit).trim())&&(!r.validFrom||Date.parse(r.validFrom)<=now)&&(!r.validTo||Date.parse(r.validTo)>=now));
   const stamp=r=>{const value=Date.parse(r.measuredAt||r.validFrom||r.updatedAt||'');return Number.isFinite(value)?value:0};
   matches.sort((a,b)=>stamp(b)-stamp(a));
   const record=matches[0];
   if(record&&Number.isFinite(Number(record.value)))return {value:Number(record.value),source:{source:'DATA_CATALOG',recordId:record.id,dataStatus:record.dataStatus,unit:record.unit,sourceRef:record.sourceRef,key:record.key}};
   return {value:Number(formValue),source:{source:'SCENARIO_FORM',dataStatus:'SCENARIO_OVERRIDE',unit,key,note:'فرم سناریو؛ نه داده اندازه‌گیری‌شده یا تأییدشده'}};
  };
  const resolved={
   feedTph:resolveDagInput('process.feed.dry_tph','t/h',$('ws-dag-feed').value),
   waterM3h:resolveDagInput('process.feed.water_m3h','m³/h',$('ws-dag-water').value),
   cuGradePct:resolveDagInput('process.feed.cu_grade_pct','%',$('ws-dag-cu-grade').value),
   znGradePct:resolveDagInput('process.feed.zn_grade_pct','%',$('ws-dag-zn-grade').value),
   cuRecoveryPct:resolveDagInput('process.flotation.cu_recovery_pct','%',$('ws-dag-cu-rec').value),
   znRecoveryPct:resolveDagInput('process.flotation.zn_recovery_pct','%',$('ws-dag-zn-rec').value),
   concentrateSolidsPct:resolveDagInput('process.flotation.concentrate_solids_pct','%',$('ws-dag-conc-solids').value),
   concentrateWaterPct:resolveDagInput('process.flotation.concentrate_water_pct','%',$('ws-dag-conc-water').value),
   thickenerWaterRecoveryPct:resolveDagInput('process.thickener.water_recovery_pct','%',$('ws-dag-thk-water').value),
   filterWaterRecoveryPct:resolveDagInput('process.filter.water_recovery_pct','%',$('ws-dag-filter-water').value)
  };
  const inputs=Object.fromEntries(Object.entries(resolved).map(([key,value])=>[key,value.value]));
  const inputSources=Object.fromEntries(Object.entries(resolved).map(([key,value])=>[key,value.source]));
  if(Object.values(inputs).some(v=>!Number.isFinite(v)))throw new Error('تمام ورودی‌های حل‌گر باید عددی باشند.');
  const working=window.SargazDagEngine.run(p,inputs);
  working.sceneModelRevision=p.model.revision;
  let reference=null,referenceError=null;
  if(baseline){
   try{reference=window.SargazDagEngine.run({...p,model:baseline.model,equipment:baseline.equipment,links:baseline.links,datasetStatus:baseline.datasetStatus||p.datasetStatus},inputs);}
   catch(error){referenceError=error.message;}
  }
  const metrics=['solids_tph','water_m3ph','cu_kgph','zn_kgph'];
  const delta=reference?Object.fromEntries(metrics.map(k=>[k,Number((working.terminalTotal[k]-reference.terminalTotal[k]).toFixed(6))])):null;
  const utilizationMap=r=>Object.fromEntries(Object.entries(r?.nodeResults||{}).map(([id,n])=>[id,{capacityTph:n.capacityTph,availabilityPct:n.availabilityPct,utilizationPct:n.utilizationPct}]));
  const workingUtilization=utilizationMap(working),referenceUtilization=utilizationMap(reference);
  const utilizationDelta=reference?Object.fromEntries(Object.keys(workingUtilization).map(id=>{const w=workingUtilization[id]?.utilizationPct,r=referenceUtilization[id]?.utilizationPct;return [id,w===null||w===undefined||r===null||r===undefined?null:Number((w-r).toFixed(3))]})):null;
  const summary={
   status:working.status,projectId:p.projectId,workingRevision:p.model.revision,
   referenceRevision:baseline?.sourceRevision??null,referenceStatus:reference?.status||'UNAVAILABLE',
   sameInputs:inputs,inputSources,referenceTerminalTotal:reference?.terminalTotal||null,
   workingTerminalTotal:working.terminalTotal,deltaWorkingMinusReference:delta,
   referenceNodeUtilization:referenceUtilization,workingNodeUtilization:workingUtilization,deltaUtilizationPct:utilizationDelta,
   referenceError,warnings:[...working.warnings,...(reference?.warnings||[])],
   closure:working.closure,scope:'حل پایای DAG بدون recycle؛ مدل مفهومی/غربالگری، نه مدل As-built یا کنترل عملیاتی.'
  };
  const record={run_id:'DAG-'+Date.now(),type:'dag_balance',model_revision:p.model.revision,baseline_revision:baseline?.sourceRevision??null,inputs,result:{summary,reference,working},data_status:p.datasetStatus||'UNKNOWN',model_snapshot:{projectId:p.projectId,revision:p.model.revision,model:{...p.model},datasetStatus:p.datasetStatus||'UNKNOWN',equipment:p.equipment.map(e=>({...e})),links:p.links.map(l=>({...l})),dataCatalog:(p.dataCatalog||[]).map(x=>({...x}))},reference_snapshot:baseline?{revision:baseline.sourceRevision,model:{...(baseline.model||{})},datasetStatus:baseline.datasetStatus||'UNKNOWN',equipment:(baseline.equipment||[]).map(e=>({...e})),links:(baseline.links||[]).map(l=>({...l})),dataCatalog:(baseline.dataCatalog||[]).map(x=>({...x}))}:null};
  window.SargazProjectStore.recordSimulationRun({...record,solver:'dag-process',solver_version:window.SargazDagEngine.version||'UNVERSIONED'});
  $('ws-dag-summary').textContent=[
   'مدل کاری: '+working.status+' · نسخه '+working.modelRevision,
   'مرجع: '+(reference?reference.status+' · نسخه '+baseline.sourceRevision:'قابل حل نیست'+(referenceError?' · '+referenceError:'')),
   'خوراک: '+inputs.feedTph.toFixed(2)+' t/h · محصول/جریان‌های نهایی جامد: '+working.terminalTotal.solids_tph.toFixed(2)+' t/h',
   'منبع ورودی: '+Object.values(inputSources).filter(x=>x.source==='DATA_CATALOG').length+' رکورد معتبر متصل · '+Object.values(inputSources).filter(x=>x.source==='SCENARIO_FORM').length+' ورودی سناریو',
   'آب نهایی: '+working.terminalTotal.water_m3ph.toFixed(2)+' m³/h · Cu: '+working.terminalTotal.cu_kgph.toFixed(2)+' kg/h · Zn: '+working.terminalTotal.zn_kgph.toFixed(2)+' kg/h',
   'توان ثبت‌شده: '+working.powerKw.toFixed(2)+' kW · شدت انرژی: '+(working.energyKwhPerDryTonne===null?'ثبت نشده':working.energyKwhPerDryTonne.toFixed(3)+' kWh/t'),
   'باقیمانده: جامد '+working.residuals.solids_tph.toExponential(2)+' · آب '+working.residuals.water_m3ph.toExponential(2)+' · Cu '+working.residuals.cu_kgph.toExponential(2)+' · Zn '+working.residuals.zn_kgph.toExponential(2),
   ...(working.warnings||[])
  ].join('\n');
  const escHtml=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  $('ws-dag-streams').innerHTML=working.terminalStreams.map(x=>'<tr><td>'+escHtml(x.name)+' · '+escHtml(x.role||'')+'</td><td>'+x.stream.solids_tph.toFixed(3)+'</td><td>'+x.stream.water_m3ph.toFixed(3)+'</td><td>'+x.stream.cu_kgph.toFixed(3)+'</td><td>'+x.stream.zn_kgph.toFixed(3)+'</td></tr>').join('')||'<tr><td colspan="5">جریان نهایی ثبت نشده است.</td></tr>';
  $('ws-dag-result').textContent=JSON.stringify(summary,null,2);
  const scene=window.SargazSceneAPI.showDagResults(working);
  const limiting=Object.values(working.nodeResults).filter(x=>x.utilizationPct!==null).sort((a,b)=>b.utilizationPct-a.utilizationPct)[0];
  if(limiting)window.SargazSceneAPI.focusEquipment(limiting.equipmentId);
  message('حل‌گر DAG روی مدل کاری اجرا شد؛ مرجع با همان ورودی‌ها مقایسه و جریان‌ها روی صحنه مرکزی نمایش داده شدند. مسیرهای ترسیم‌شده: '+scene.drawn+'.');
 }catch(error){$('ws-dag-summary').textContent='خطای حل‌گر: '+error.message;$('ws-dag-result').textContent=error.stack||error.message;message('اجرای DAG انجام نشد: '+error.message);}
}
function runBaselineSolverCompare(){
 try{
  const p=window.SargazProjectStore.load(),baseline=window.SargazProjectStore.getBaseline();
  const feed=Number($('ws-compare-feed').value),target=Number($('ws-compare-target').value);
  if(!baseline||!Number.isFinite(feed)||!Number.isFinite(target)||feed<=0||target<=0)throw new Error('مدل مرجع، خوراک و هدف معتبر لازم است.');
  const baselineProject={...p,model:baseline.model,equipment:baseline.equipment,links:baseline.links};
  const base=window.SargazScenarioEngine.run(baselineProject,{feedTph:feed,targetTph:target});
  const working=window.SargazScenarioEngine.run(p,{feedTph:feed,targetTph:target});
  const valid=base.status!=='invalid'&&working.status!=='invalid';
  const delta=valid?Number((working.value-base.value).toFixed(3)):null;
  const result={
   status:valid?'SCREENING_ONLY':'INVALID',
   sameInputs:{feedTph:feed,targetTph:target},
   baseline:{revision:baseline.sourceRevision,throughputTph:base.value,bottleneck:base.bottleneck,networkMode:base.networkMode,limitingEquipment:base.limitingEquipment||[]},
   working:{revision:p.model.revision,throughputTph:working.value,bottleneck:working.bottleneck,networkMode:working.networkMode,limitingEquipment:working.limitingEquipment||[]},
   deltaTph:delta,
   deltaPct:valid?Number((delta/Math.max(base.value,1e-9)*100).toFixed(2)):null,
   warnings:[...(base.warnings||[]),...(working.warnings||[])],
   scope:'غربالگری شبکه ظرفیت؛ نه شبیه‌سازی دینامیکی، نه حل DAG و نه تضمین تولید واقعی.'
  };
  window.SargazProjectStore.recordSimulationRun({
   run_id:'BASELINE-COMPARE-'+Date.now(),type:'baseline_working_compare',solver:'capacity-network',solver_version:'network-screening-1.0',
   model_revision:p.model.revision,baseline_revision:baseline.sourceRevision,
   inputs:{feedTph:feed,targetTph:target},
   result,data_status:p.datasetStatus||'UNKNOWN',
   baseline_snapshot:{equipment:baseline.equipment,sceneObjects:baseline.sceneObjects||[],links:baseline.links,model:baseline.model},
   working_snapshot:{equipment:p.equipment.map(e=>({...e})),sceneObjects:(p.sceneObjects||[]).map(x=>({...x})),links:p.links.map(l=>({...l})),model:{...p.model}}
  });
  $('ws-baseline-solver-result').textContent=JSON.stringify(result,null,2);
  if(working.limitingEquipment?.[0])window.SargazSceneAPI.focusEquipment(working.limitingEquipment[0].id);
  message(valid?'مدل مرجع و مدل کاری با ورودی یکسان اجرا شدند؛ اختلاف ظرفیت شبکه در خروجی ثبت شد.':'یکی از دو مدل برای موتور ظرفیت معتبر نیست؛ هشدارهای خروجی را بررسی کنید.');
 }catch(error){message('مقایسه مرجع/کاری ناموفق بود: '+error.message);}
}
function compare(){
 const p=window.SargazProjectStore.load(),feed=Number($('ws-compare-feed').value),target=Number($('ws-compare-target').value),id=$('ws-compare-equipment').value,capacity=Number($('ws-compare-capacity').value);
 const base=window.SargazScenarioEngine.run(p,{feedTph:feed,targetTph:target}),proposal=window.SargazScenarioEngine.run(p,{feedTph:feed,targetTph:target,equipmentOverrides:{[id]:{capacity}}});
 const result={base:{throughputTph:base.value,bottleneck:base.bottleneck},proposal:{throughputTph:proposal.value,bottleneck:proposal.bottleneck},deltaTph:Number((proposal.value-base.value).toFixed(3)),modelRevision:p.model.revision};
 const scenarioId='SCN-'+Date.now();window.SargazProjectStore.recordScenario({id:scenarioId,name:'مقایسه ظرفیت '+id,target,feed,equipmentOverrides:{[id]:{capacity}},baselineResult:result.base,proposalResult:result.proposal,deltaTph:result.deltaTph,modelRevision:p.model.revision,dataStatus:'SYNTHETIC'});window.SargazProjectStore.recordSimulationRun({run_id:'COMPARE-'+Date.now(),type:'scenario_compare',solver:'capacity-network',solver_version:'network-screening-1.0',model_revision:p.model.revision,inputs:{feedTph:feed,targetTph:target,equipmentId:id,proposedCapacity:capacity},result:{...result,scenarioId},data_status:'SYNTHETIC'});$('ws-compare-result').textContent=JSON.stringify(result,null,2);if(proposal.limitingEquipment?.[0])window.SargazSceneAPI.focusEquipment(proposal.limitingEquipment[0].id);message('مقایسه دو حالت از یک snapshot انجام شد.');
}
document.addEventListener('DOMContentLoaded',init);
if(document.readyState!=='loading')init();
})();