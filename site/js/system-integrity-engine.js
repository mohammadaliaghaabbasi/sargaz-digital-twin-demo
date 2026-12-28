/* Sargaz cross-domain integrity and impact engine.
   Explicitly separates connected screening adapters from stored-only domains. */
(function(root){
 'use strict';
 const DOMAIN_LABELS={
  site:'سایت و GIS',geology:'زمین‌شناسی',minePlanning:'برنامه‌ریزی معدن',drillingBlasting:'حفاری و انفجار',
  fleet:'ناوگان',romBlending:'ROM و اختلاط',assets:'تجهیزات',process:'فرآیند و جریان‌ها',
  laboratory:'آزمایشگاه',massBalance:'موازنه جرم و فلز',comminution:'خردایش و آسیاکنی',
  flotation:'فلوتاسیون',dewatering:'آبگیری و باطله',utilities:'آب، انرژی و مواد',
  reliability:'قابلیت اطمینان',hseEnvironment:'HSE و محیط‌زیست',simulation:'شبیه‌سازی',
  advisor:'مشاور مهندسی',economics:'اقتصاد پروژه',reporting:'گزارش‌گیری',
  changeManagement:'مدیریت تغییر',integrations:'یکپارچه‌سازی'
 };
 const ADAPTERS={
  site:'STORED_ONLY',geology:'STORED_ONLY',minePlanning:'STORED_ONLY',drillingBlasting:'STORED_ONLY',
  fleet:'MINE_HAULAGE_SCREENING',romBlending:'STORED_ONLY',assets:'EQUIPMENT_REGISTRY',
  process:'CAPACITY_NETWORK_SCREENING',laboratory:'QAQC_SCREENING',massBalance:'FOUR_STREAM_WLS_SCREENING',
  comminution:'STORED_ONLY',flotation:'RECOVERY_SENSITIVITY_ONLY',dewatering:'SEQUENTIAL_WATER_RECOVERY_ONLY',
  utilities:'STORED_ONLY',reliability:'STORED_ONLY',hseEnvironment:'STORED_ONLY',
  simulation:'CAPACITY_AND_MINE_SCREENING',advisor:'RULE_BASED_SCREENING',economics:'STORED_ONLY',
  reporting:'LOCAL_EXPORTS_ONLY',changeManagement:'STORED_ONLY',integrations:'NOT_CONNECTED'
 };
 const DEPENDENCIES={
  site:['geology','minePlanning','fleet','hseEnvironment','process','utilities'],
  geology:['minePlanning','drillingBlasting','romBlending','flotation','massBalance','economics'],
  minePlanning:['drillingBlasting','fleet','romBlending','simulation','economics','hseEnvironment'],
  drillingBlasting:['geology','fleet','hseEnvironment','economics'],
  fleet:['romBlending','process','utilities','economics','reliability','hseEnvironment'],
  romBlending:['process','massBalance','simulation','flotation'],
  assets:['site','minePlanning','fleet','process','reliability','utilities','economics','hseEnvironment','simulation'],
  process:['massBalance','comminution','flotation','dewatering','utilities','reliability','hseEnvironment','simulation','economics'],
  laboratory:['geology','massBalance','flotation','comminution','reporting'],
  massBalance:['flotation','dewatering','reporting','economics','simulation'],
  comminution:['process','utilities','reliability','economics'],
  flotation:['massBalance','utilities','dewatering','economics'],
  dewatering:['utilities','hseEnvironment'],
  utilities:['process','dewatering','economics','hseEnvironment'],
  reliability:['assets','fleet','process','simulation','economics'],
  hseEnvironment:['site','minePlanning','fleet','drillingBlasting','dewatering'],
  simulation:['advisor','economics','reporting'],
  advisor:['changeManagement'],
  economics:['advisor','changeManagement'],
  reporting:['changeManagement'],
  changeManagement:['site','geology','minePlanning','drillingBlasting','fleet','romBlending','assets','process','laboratory','massBalance','comminution','flotation','dewatering','utilities','reliability','hseEnvironment','simulation','advisor','economics','reporting','integrations'],
  integrations:['site','geology','minePlanning','drillingBlasting','fleet','romBlending','assets','process','laboratory','massBalance','comminution','flotation','dewatering','utilities','reliability','hseEnvironment','simulation','economics']
 };
 const clone=x=>JSON.parse(JSON.stringify(x));
 function expandAffected(domains){
  const seen=new Set(domains),queue=[...domains];
  while(queue.length){const d=queue.shift();for(const next of DEPENDENCIES[d]||[])if(!seen.has(next)){seen.add(next);queue.push(next)}}
  return [...seen];
 }
 function changedDomains(before,after){
  const out=new Set(),changed=[];
  const oldEq=new Map((before?.equipment||[]).map(x=>[x.id,x])),newEq=new Map((after?.equipment||[]).map(x=>[x.id,x]));
  for(const id of new Set([...oldEq.keys(),...newEq.keys()])){
   if(JSON.stringify(oldEq.get(id))!==JSON.stringify(newEq.get(id))){changed.push('equipment:'+id);out.add('assets');out.add('process');out.add('simulation');out.add('advisor');out.add('reporting');}
  }
  if(JSON.stringify(before?.links||[])!==JSON.stringify(after?.links||[])){changed.push('process:links');['process','massBalance','simulation','advisor','reporting'].forEach(x=>out.add(x));}
  if(JSON.stringify(before?.model?.feedNodeIds||[])!==JSON.stringify(after?.model?.feedNodeIds||[])||JSON.stringify(before?.model?.productNodeIds||[])!==JSON.stringify(after?.model?.productNodeIds||[])){changed.push('process:endpoints');['process','simulation','advisor','reporting'].forEach(x=>out.add(x));}
  const oldComponents=new Map((before?.sceneComponents||[]).map(x=>[String(x.id),x])),newComponents=new Map((after?.sceneComponents||[]).map(x=>[String(x.id),x])),componentChanges=[];
  for(const id of new Set([...oldComponents.keys(),...newComponents.keys()])){
   const a=oldComponents.get(id),b=newComponents.get(id);
   if(JSON.stringify(a)!==JSON.stringify(b))componentChanges.push({id,component:b||a});
  }
  if(componentChanges.length>50){
   changed.push('sceneComponents:bulk:'+componentChanges.length);out.add('site');out.add('simulation');out.add('advisor');out.add('reporting');
   if(componentChanges.some(x=>x.component?.layer==='processConnections')){out.add('process');out.add('massBalance');}
   if(componentChanges.some(x=>x.component?.layer!=='processConnections'))out.add('assets');
  }else componentChanges.forEach(({id,component})=>{
   changed.push('sceneComponent:'+id);out.add('site');out.add('simulation');out.add('advisor');out.add('reporting');
   if(component?.layer==='processConnections'){out.add('process');out.add('massBalance');}else out.add('assets');
  });
  const oldRecords=new Map((before?.dataCatalog||[]).map(x=>[x.id,x])),newRecords=new Map((after?.dataCatalog||[]).map(x=>[x.id,x]));
  for(const id of new Set([...oldRecords.keys(),...newRecords.keys()])){
   const a=oldRecords.get(id),b=newRecords.get(id);if(JSON.stringify(a)!==JSON.stringify(b)){const r=b||a;changed.push('data:'+r.key);out.add(r.domain||'general');if(r.applyToModel){['assets','process','simulation','advisor','reporting'].forEach(x=>out.add(x));}}
  }
  if(JSON.stringify(before?.model?.mineInputs||null)!==JSON.stringify(after?.model?.mineInputs||null)||JSON.stringify(before?.model?.mineResult||null)!==JSON.stringify(after?.model?.mineResult||null)){changed.push('mine:inputs-or-result');['fleet','romBlending','process','simulation','advisor','reporting'].forEach(x=>out.add(x));}
  const modelBefore={...(before?.model||{})},modelAfter={...(after?.model||{})};delete modelBefore.revision;delete modelAfter.revision;
  if(JSON.stringify(modelBefore)!==JSON.stringify(modelAfter)){changed.push('model:configuration');['site','minePlanning','fleet','process','simulation','advisor','reporting'].forEach(x=>out.add(x));}
  if(JSON.stringify(before?.scenarios||[])!==JSON.stringify(after?.scenarios||[])){changed.push('simulation:scenarios');['simulation','advisor','reporting'].forEach(x=>out.add(x));}
  if(JSON.stringify(before?.runs||[])!==JSON.stringify(after?.runs||[])){changed.push('simulation:runs');['simulation','advisor','reporting'].forEach(x=>out.add(x));}
  if(JSON.stringify(before?.domains||{})!==JSON.stringify(after?.domains||{})){changed.push('domain:records');}
  if(!out.size&&changed.length)out.add('general');
  return {changed,affected:expandAffected([...out])};
 }
 function analyze(project,previous){
  const p=project||{},warnings=[],issues=[],domainStatus={};
  const add=(code,severity,title,reason,affected,action)=>warnings.push({code,severity,title,reason,affected:affected||[],action:action||''});
  const eq=p.equipment||[],links=p.links||[],ids=new Set(eq.map(e=>String(e.id)));
  const active=eq.filter(e=>e.enabled!==false);
  if(!eq.length)add('NO_EQUIPMENT','critical','هیچ تجهیزی در مدل وجود ندارد','شبکه ظرفیت و مسیر فرآیند قابل محاسبه نیست.',['assets','process','simulation'],'تجهیزات معتبر را تعریف کنید.');
  const incoming=new Map(eq.map(e=>[String(e.id),0])),outgoing=new Map(eq.map(e=>[String(e.id),0]));
  links.forEach(l=>{incoming.set(String(l.to),(incoming.get(String(l.to))||0)+1);outgoing.set(String(l.from),(outgoing.get(String(l.from))||0)+1);});
  const feed=(p.model?.feedNodeIds||[]).map(String),products=(p.model?.productNodeIds||[]).map(String);
  if(links.length&&(!feed.length||!products.length))add('MISSING_ENDPOINTS','high','مرز خوراک/محصول ناقص است','شبکه لینک دارد اما گره خوراک یا محصول تعیین نشده است.',['process','simulation'],'در تنظیمات اتصال‌ها endpointهای خوراک و محصول را تعیین کنید.');
  if(links.length&&feed.length&&products.length&&(!feed.some(id=>ids.has(id))||!products.some(id=>ids.has(id))))add('INVALID_ENDPOINTS','critical','مرز شبکه به تجهیز موجود متصل نیست','یکی از endpointها در رجیستری تجهیزات وجود ندارد.',['process','simulation'],'شناسه گره‌ها را با رجیستری تجهیزات یکسان کنید.');
  links.forEach(l=>{
   if(Number(l.rate)>0){const target=eq.find(e=>String(e.id)===String(l.to));if(target&&target.enabled!==false&&Number(l.rate)>Number(target.capacity)*1.000001)add('STREAM_EXCEEDS_EQUIPMENT','high','دبی جریان از ظرفیت تجهیز پایین‌دست بیشتر است',String(l.from)+' → '+String(l.to)+' برابر '+l.rate+' t/h است، درحالی‌که ظرفیت ثبت‌شده تجهیز '+target.id+' برابر '+target.capacity+' t/h است.',['process','assets','simulation'],'دبی، واحد یا ظرفیت مجاز تجهیز را با سند معتبر بازبینی کنید.');}
   if(Number(l.rate)>0){const source=eq.find(e=>String(e.id)===String(l.from));if(source&&source.enabled!==false&&Number(l.rate)>Number(source.capacity)*1.000001)add('SOURCE_STREAM_EXCEEDS_EQUIPMENT','high','دبی جریان از ظرفیت تجهیز بالادست بیشتر است',String(l.from)+' → '+String(l.to)+' برابر '+l.rate+' t/h است، درحالی‌که ظرفیت ثبت‌شده تجهیز '+source.id+' برابر '+source.capacity+' t/h است.',['process','assets','simulation'],'دبی، واحد یا ظرفیت مجاز تجهیز مبدأ را با سند معتبر بازبینی کنید.');}
   if(l.from===l.to)add('SELF_LOOP','critical','اتصال خودارجاع','یک تجهیز به خودش متصل شده است.',['process'],'اتصال را اصلاح کنید.');
  });
  const color=new Map();let cycle=false;
  function visit(id){color.set(id,1);for(const l of links.filter(x=>String(x.from)===id)){const n=String(l.to);if(color.get(n)===1)cycle=true;else if(!color.has(n))visit(n);}color.set(id,2);}
  eq.forEach(e=>{if(!color.has(String(e.id)))visit(String(e.id));});
  if(cycle)add('PROCESS_CYCLE','high','چرخه در شبکه فرآیند شناسایی شد','شبکه ظرفیت سری/موازی فعلی برای مدارهای بازگشتی و recycle مدل معتبر ندارد.',['process','massBalance','simulation'],'برای recycle از حل‌گر DAG/موازنه تخصصی و مدل حلقه بسته استفاده کنید؛ فعلاً این نتیجه را معتبر تلقی نکنید.');
  const disconnected=eq.filter(e=>e.enabled!==false&&links.length&&!feed.includes(String(e.id))&&!products.includes(String(e.id))&&(incoming.get(String(e.id))||0)===0&&(outgoing.get(String(e.id))||0)===0);
  if(disconnected.length)add('ORPHAN_EQUIPMENT','medium','تجهیزات بدون اتصال فرآیندی',disconnected.map(x=>x.id).join('، ')+' در گراف جریان فرآیند نقشی ندارند.',['assets','process'],'اتصال فرآیندی تعریف کنید یا تجهیز را به‌عنوان دارایی خارج از مدار علامت‌گذاری کنید.');
  const records=p.dataCatalog||[];
  records.forEach(r=>{
   const d=r.domain||'general',adapter=ADAPTERS[d]||'STORED_ONLY';
   if(r.dataStatus==='MEASURED'&&(!r.sourceRef||!r.measuredAt))add('MEASURED_WITHOUT_PROVENANCE','critical','داده اندازه‌گیری‌شده فاقد منشأ کامل است',r.key+' مرجع یا زمان اندازه‌گیری ندارد.',[d],'مرجع سند و timestamp معتبر را ثبت کنید.');
   if(r.dataStatus==='APPROVED'&&(!r.sourceRef||!r.approvedBy))add('APPROVAL_INCOMPLETE','high','داده تأییدشده فاقد تأییدکننده/مرجع است',r.key+' شواهد تأیید کافی ندارد.',[d],'مرجع و نام/شناسه تأییدکننده را تکمیل کنید.');
   const equipmentUnits={capacity:'t/h',availability:'%',power:'kW',eff:'%','dims.length':'m','dims.width':'m','dims.height':'m'};
   const supportedEquipmentFields=new Set([...Object.keys(equipmentUnits),'name']);
   const field=String(r.field||''),unitValid=field==='name'||r.unit===equipmentUnits[field];
   const equipmentBinding=!!(r.applyToModel&&r.entityRef&&ids.has(String(r.entityRef))&&supportedEquipmentFields.has(field)&&unitValid);
   if(r.applyToModel&&['SYNTHETIC','UNKNOWN'].includes(String(r.dataStatus||'UNKNOWN').toUpperCase()))add('UNSAFE_DATA_APPLIED','critical','داده مصنوعی یا نامعلوم به محاسبات متصل شده است',r.key+' با وضعیت '+r.dataStatus+' نباید در محاسبه معتبر مصرف شود.',['assets',d,'simulation'],'اتصال را قطع کنید یا داده را با سند و وضعیت معتبر جایگزین کنید.');
   if(r.applyToModel&&String(r.dataStatus||'').toUpperCase()==='ASSUMED')add('ASSUMED_DATA_APPLIED','medium','فرض مهندسی در محاسبات مصرف می‌شود',r.key+' یک فرض است؛ خروجی باید به‌عنوان screening و همراه با حساسیت گزارش شود.',['assets',d,'simulation'],'فرض را با داده اندازه‌گیری/تأییدشده جایگزین کنید یا دامنه عدم‌قطعیت را گزارش کنید.');
   if(r.applyToModel&&!equipmentBinding)add('UNSUPPORTED_BINDING','high','اتصال داده به مدل پشتیبانی نمی‌شود',r.key+' به مدل متصل علامت خورده، اما نگاشت معتبر تجهیز/فیلد/واحد برای آن وجود ندارد.',['assets',d,'simulation'],'اتصال را خاموش کنید یا adapter تخصصی، تبدیل واحد و آزمون آن را پیاده کنید.');
   if(r.dataStatus!=='UNKNOWN'&&!equipmentBinding)add('DOMAIN_DATA_NOT_CONSUMED','medium','داده ثبت شده اما در solver مصرف نمی‌شود',DOMAIN_LABELS[d]+' این رکورد را نگهداری می‌کند، اما هیچ adapter فعال آن را به ورودی محاسباتی تبدیل نکرده است؛ مقدار در نتایج شبیه‌سازی اثر ندارد.',[d,'simulation'],'تا زمان تکمیل adapter، آن را فقط داده مرجع تلقی کنید.');
   if(r.validFrom&&r.validTo&&Date.parse(r.validFrom)>Date.parse(r.validTo))add('INVALID_VALIDITY_WINDOW','high','بازه اعتبار داده نامعتبر است',r.key+' تاریخ شروع بعد از پایان است.',[d],'بازه validFrom/validTo را اصلاح کنید.');
  });
  if(p.model?.geometryStatus&&!['AS_BUILT','VALIDATED'].includes(String(p.model.geometryStatus).toUpperCase()))add('CONCEPTUAL_GEOMETRY','medium','هندسه مدل برداشت یا As-built تأییدشده نیست','هندسه فعلی مفهومی/غیرکالیبره است؛ فاصله‌ها، جانمایی، مسیرها و محاسبات مکانی را نمی‌توان به‌عنوان وضعیت واقعی سایت تفسیر کرد.',['site','minePlanning','fleet','assets','process'],'برداشت نقشه‌برداری، CRS، سطوح و مختصات تجهیزات را با مرجع مالک وارد و مستقل کنترل کنید.');
  const mine=p.model?.mineResult?.mine;
  if(mine&&Number.isFinite(Number(mine.mineSupplyTph))){const plantCap=Math.min(...active.map(e=>Number(e.capacity||0)*Number(e.availability??90)/100).filter(x=>x>=0));if(active.length&&mine.mineSupplyTph>plantCap+1e-6)add('MINE_FEED_ABOVE_PLANT_CAPACITY','high','خوراک معدن از ظرفیت مؤثر کارخانه بیشتر است','خوراک ROM برابر '+Number(mine.mineSupplyTph).toFixed(2)+' t/h و حداقل ظرفیت مؤثر تجهیزات فعال حدود '+plantCap.toFixed(2)+' t/h است.',['fleet','romBlending','process','simulation'],'ناوگان/شیفت، ظرفیت سنگ‌شکن و ظرفیت‌های پایین‌دست را با هم تطبیق دهید.');}
  const counts={MEASURED:0,APPROVED:0,ASSUMED:0,SYNTHETIC:0,UNKNOWN:0};records.forEach(r=>{const s=String(r.dataStatus||'UNKNOWN').toUpperCase();counts[counts[s]===undefined?'UNKNOWN':s]++;});
  Object.keys(DOMAIN_LABELS).forEach(d=>{
   const adapter=ADAPTERS[d],domainRecords=records.filter(r=>r.domain===d);
   domainStatus[d]={label:DOMAIN_LABELS[d],adapter,recordCount:domainRecords.length,consumption:adapter==='STORED_ONLY'?'NOT_CONSUMED':adapter==='NOT_CONNECTED'?'NOT_CONNECTED':adapter==='LOCAL_EXPORTS_ONLY'?'EXPORT_ONLY':'SCREENING_ONLY'};
  });
  if(p.datasetStatus==='SYNTHETIC'||counts.SYNTHETIC)add('SYNTHETIC_DATA_BOUNDARY','medium','محدودیت داده مصنوعی','حداقل بخشی از پروژه مصنوعی است؛ نتیجه برای سایت واقعی یا تصمیم بهره‌برداری قابل تعمیم نیست.',['all'],'داده مصنوعی را با داده مالک جایگزین و مدل را کالیبره و مستقل اعتبارسنجی کنید.');
  if(counts.ASSUMED)add('ASSUMPTION_BOUNDARY','medium','فرض مهندسی در ورودی‌ها وجود دارد',counts.ASSUMED+' رکورد ASSUMED ثبت شده است؛ عدم‌قطعیت نتیجه باید گزارش شود.',['all'],'فرض‌ها را با اندازه‌گیری/تأیید جایگزین کنید یا تحلیل حساسیت اجرا کنید.');
  add('NO_OPERATIONAL_CONTROL','info','مرز سامانه','این ابزار فقط شبیه‌سازی/غربالگری است و به PLC/DCS فرمان نمی‌دهد.',['integrations'],'هیچ خروجی این نمونه را مستقیماً به کنترل فرآیند وصل نکنید.');
  const impact=previous?changedDomains(previous,p):{changed:[],affected:[]};
  const connected=Object.entries(ADAPTERS).filter(([,v])=>!['STORED_ONLY','NOT_CONNECTED','LOCAL_EXPORTS_ONLY'].includes(v)).map(([k])=>k);
  const expectedRunRevision=Number(p.model?.revision||0)-1;
  const staleRunCount=(p.runs||[]).filter(r=>Number(r.model_revision??r.model_snapshot?.revision??-1)!==expectedRunRevision).length;
  return {engineVersion:'INTEGRITY-1.1',revision:Number(p.model?.revision||0),generatedAt:new Date().toISOString(),counts,domainStatus,warnings,impact,staleRunCount,dependencies:DEPENDENCIES,coverage:{domains:Object.keys(ADAPTERS).length,connectedDomains:connected.length,storedOnlyDomains:Object.values(ADAPTERS).filter(v=>v==='STORED_ONLY').length,notConnectedDomains:Object.values(ADAPTERS).filter(v=>v==='NOT_CONNECTED').length,exportOnlyDomains:Object.values(ADAPTERS).filter(v=>v==='LOCAL_EXPORTS_ONLY').length,connected},summary:{critical:warnings.filter(x=>x.severity==='critical').length,high:warnings.filter(x=>x.severity==='high').length,medium:warnings.filter(x=>x.severity==='medium').length,info:warnings.filter(x=>x.severity==='info').length}};
 }
 root.SargazIntegrityEngine=Object.freeze({analyze,changedDomains,expandAffected,dependencies:DEPENDENCIES,domainLabels:DOMAIN_LABELS,adapters:ADAPTERS});
})(window);
