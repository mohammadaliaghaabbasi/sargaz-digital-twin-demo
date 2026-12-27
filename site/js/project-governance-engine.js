/* Sargaz cross-domain impact + engineering-scope governance.
   Read-only governance layer: it never changes engineering inputs or applies recommendations. */
(function(root){
 'use strict';
 const STORE_KEY='sargaz.digitalTwin.governance.audit.v1';
 const DOMAIN_LABELS={
  site:'سایت و GIS / Site & GIS',geology:'زمین‌شناسی / Geology',minePlanning:'برنامه‌ریزی معدن / Mine Planning',
  drillingBlasting:'حفاری و انفجار / Drill & Blast',fleet:'ناوگان / Fleet',romBlending:'ROM و اختلاط / ROM & Blending',
  assets:'تجهیزات / Assets',process:'فرآیند / Process',laboratory:'آزمایشگاه / Laboratory',
  massBalance:'موازنه جرم و فلز / Mass Balance',comminution:'خردایش / Comminution',flotation:'فلوتاسیون / Flotation',
  dewatering:'آبگیری / Dewatering',utilities:'آب، انرژی و معرف / Utilities',reliability:'قابلیت اطمینان / Reliability',
  hseEnvironment:'HSE و محیط زیست / HSE & Environment',simulation:'شبیه‌سازی / Simulation',advisor:'مشاور مهندسی / Advisor',
  economics:'اقتصاد / Economics',reporting:'گزارش / Reporting',changeManagement:'مدیریت تغییر / Change Management',
  integrations:'یکپارچه‌سازی / Integrations',general:'عمومی / General'
 };
 const DEPENDENCIES={
  site:['geology','minePlanning','fleet','hseEnvironment'],
  geology:['minePlanning','drillingBlasting','romBlending','flotation'],
  minePlanning:['drillingBlasting','fleet','simulation','economics'],
  drillingBlasting:['geology','fleet','hseEnvironment'],
  fleet:['romBlending','process','utilities','economics'],
  romBlending:['process','massBalance','simulation'],
  assets:['process','reliability','utilities','economics'],
  process:['massBalance','comminution','flotation','dewatering','utilities','simulation'],
  laboratory:['geology','massBalance','flotation'],
  massBalance:['flotation','dewatering','reporting'],
  comminution:['process','utilities','reliability'],
  flotation:['massBalance','utilities','economics'],
  dewatering:['utilities','hseEnvironment'],
  utilities:['economics','hseEnvironment'],
  reliability:['simulation','economics'],
  hseEnvironment:['minePlanning','drillingBlasting','dewatering'],
  simulation:['advisor','economics','reporting'],
  advisor:['changeManagement'],
  economics:['advisor','changeManagement'],
  reporting:['changeManagement'],
  changeManagement:['site','geology','minePlanning','fleet','assets','process','laboratory','simulation','economics'],
  integrations:['site','geology','fleet','assets','process','laboratory','utilities','reliability'],
  general:['reporting']
 };
 // These are the only currently implemented calculation adapters. "screening" is not a calibrated model.
 const ADAPTERS={
  fleet:{level:'SCREENING',engine:'mine-haulage-engine',note:'رویدادگسسته ساده؛ بدون مسیر/شیفت/dispatch کالیبره'},
  assets:{level:'PARTIAL',engine:'capacity-network',note:'ظرفیت، availability و برخی مشخصات تجهیز در شبکه ظرفیت'},
  process:{level:'PARTIAL',engine:'capacity-network',note:'شبکه ظرفیت متصل است؛ حل‌گر DAG هنوز adapter کامل صحنه نیست'},
  massBalance:{level:'SCREENING',engine:'mass-balance-engine',note:'موازنه چهار جریان؛ محدودیت‌ها و عدم‌قطعیت کامل نیست'},
  flotation:{level:'SCREENING',engine:'recovery-sensitivity',note:'حساسیت بازیابی ساده؛ بدون سینتیک و testwork'},
  dewatering:{level:'SCREENING',engine:'sequential-water-recovery',note:'بازیابی ترتیبی ساده؛ بدون ته‌نشینی/فیلتراسیون فیزیکی'},
  laboratory:{level:'SCREENING',engine:'basic-qaqc',note:'بلانک، CRM و تکراری؛ بدون زنجیره کامل LIMS'},
  simulation:{level:'PARTIAL',engine:'scenario-engine',note:'مقایسه سناریو و ظرفیت؛ نه شبیه‌سازی دینامیکی جامع'}
 };
 const clone=x=>JSON.parse(JSON.stringify(x));
 const stable=x=>{if(Array.isArray(x))return '['+x.map(stable).join(',')+']';if(x&&typeof x==='object')return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+stable(x[k])).join(',')+'}';return JSON.stringify(x)};
 const readAudit=()=>{try{const x=JSON.parse(root.localStorage.getItem(STORE_KEY)||'[]');return Array.isArray(x)?x:[]}catch{return []}};
 const writeAudit=x=>{try{root.localStorage.setItem(STORE_KEY,JSON.stringify(x.slice(-50)))}catch{}};
 const label=d=>DOMAIN_LABELS[d]||d;
 function diff(before,after){
  const domains=new Set(),reasons=[];
  const oldRecords=new Map((before.dataCatalog||[]).map(x=>[x.id,stable(x)])),newRecords=new Map((after.dataCatalog||[]).map(x=>[x.id,stable(x)]));
  for(const id of new Set([...oldRecords.keys(),...newRecords.keys()]))if(oldRecords.get(id)!==newRecords.get(id)){
   const r=(after.dataCatalog||[]).find(x=>x.id===id)||(before.dataCatalog||[]).find(x=>x.id===id);
   domains.add(r?.domain||'general');reasons.push('رکورد داده '+id+' تغییر کرد');
  }
  const oldEq=new Map((before.equipment||[]).map(x=>[x.id,stable(x)])),newEq=new Map((after.equipment||[]).map(x=>[x.id,stable(x)]));
  for(const id of new Set([...oldEq.keys(),...newEq.keys()]))if(oldEq.get(id)!==newEq.get(id)){domains.add('assets');domains.add('process');reasons.push('تجهیز '+id+' اضافه/حذف/ویرایش شد');}
  if(stable(before.links||[])!==stable(after.links||[])){domains.add('process');domains.add('massBalance');reasons.push('توپولوژی یا اتصال‌های فرآیند تغییر کرد');}
  if(stable(before.model?.feedNodeIds||[])!==stable(after.model?.feedNodeIds||[])||stable(before.model?.productNodeIds||[])!==stable(after.model?.productNodeIds||[])){domains.add('process');reasons.push('مرزهای خوراک/محصول تغییر کرد');}
  if(stable(before.model?.mineInputs||{})!==stable(after.model?.mineInputs||{})){domains.add('fleet');domains.add('romBlending');reasons.push('ورودی‌های معدن/حمل تغییر کرد');}
  if(stable(before.scenarios||[])!==stable(after.scenarios||[])){domains.add('simulation');reasons.push('سناریوها تغییر کردند');}
  if(stable(before.domains||{})!==stable(after.domains||{})){for(const d of Object.keys(after.domains||{}))if(stable(before.domains?.[d]||{})!==stable(after.domains[d]||{}))domains.add(d);}
  return {domains:[...domains],reasons};
 }
 function closure(start){
  const seen=new Set(start),queue=[...start];
  while(queue.length){const d=queue.shift();for(const n of DEPENDENCIES[d]||[])if(!seen.has(n)){seen.add(n);queue.push(n)}}
  return [...seen].filter(x=>!start.includes(x));
 }
 function scopeCheck(p){
  const issues=[],records=p.dataCatalog||[];
  records.forEach(r=>{
   const s=String(r.dataStatus||'UNKNOWN').toUpperCase();
   if(r.applyToModel&&['SYNTHETIC','UNKNOWN'].includes(s))issues.push({severity:'BLOCK',code:'SYNTHETIC_OR_UNKNOWN_APPLIED',domain:r.domain,entity:r.entityRef,why:'داده مصنوعی یا نامعلوم به مدل محاسباتی متصل شده؛ برای جلوگیری از نتیجه گمراه‌کننده باید اتصال قطع یا داده معتبر جایگزین شود.'});
   if(s==='MEASURED'&&(!r.sourceRef||!r.measuredAt))issues.push({severity:'BLOCK',code:'MEASURED_WITHOUT_PROVENANCE',domain:r.domain,entity:r.entityRef,why:'داده اندازه‌گیری‌شده فاقد مرجع منبع یا زمان اندازه‌گیری است.'});
   if(s==='APPROVED'&&(!r.sourceRef||!r.approvedBy))issues.push({severity:'BLOCK',code:'APPROVED_WITHOUT_AUTHORITY',domain:r.domain,entity:r.entityRef,why:'داده تأییدشده فاقد مرجع یا تأییدکننده است.'});
   if(r.validFrom&&r.validTo&&String(r.validFrom)>String(r.validTo))issues.push({severity:'BLOCK',code:'INVALID_VALIDITY_WINDOW',domain:r.domain,entity:r.entityRef,why:'بازه اعتبار داده معکوس است؛ تاریخ شروع پس از پایان قرار گرفته است.'});
   if(r.applyToModel&&r.dataStatus==='ASSUMED')issues.push({severity:'WARNING',code:'ASSUMPTION_IN_MODEL',domain:r.domain,entity:r.entityRef,why:'فرض مهندسی در محاسبه استفاده شده است؛ خروجی صرفاً غربالگری و نیازمند تأیید است.'});
  });
  (p.links||[]).forEach(l=>{
   const from=(p.equipment||[]).find(e=>e.id===l.from),to=(p.equipment||[]).find(e=>e.id===l.to);
   if(!from||!to)issues.push({severity:'BLOCK',code:'DANGLING_PROCESS_LINK',domain:'process',entity:l.from+' → '+l.to,why:'اتصال به تجهیز موجود در مدل اشاره نمی‌کند.'});
   if(l.rate>0&&from&&from.capacity>0&&l.rate>from.capacity)issues.push({severity:'WARNING',code:'LINK_EXCEEDS_SOURCE_CAPACITY',domain:'process',entity:l.from,why:'دبی اتصال از ظرفیت اسمی ثبت‌شده تجهیز مبدأ بیشتر است.'});
   if(l.rate>0&&to&&to.capacity>0&&l.rate>to.capacity)issues.push({severity:'WARNING',code:'LINK_EXCEEDS_TARGET_CAPACITY',domain:'process',entity:l.to,why:'دبی اتصال از ظرفیت اسمی ثبت‌شده تجهیز مقصد بیشتر است.'});
  });
  const unsupported=Object.keys(DOMAIN_LABELS).filter(d=>d!=='general'&&!ADAPTERS[d]);
  unsupported.forEach(d=>{
   const has=(p.dataCatalog||[]).some(r=>r.domain===d)||((p.domains||{})[d]?.records||[]).length>0;
   if(has)issues.push({severity:'INFO',code:'NO_CALCULATION_ADAPTER',domain:d,why:'داده این حوزه در مدل مرجع ذخیره شده، اما هنوز موتور محاسباتی تأییدشده‌ای ندارد؛ ثبت داده به‌تنهایی بر خروجی شبیه‌سازی اثر نمی‌گذارد.'});
  });
  if(p.model?.geometryStatus!=='AS_BUILT'&&p.model?.geometryStatus!=='VALIDATED')issues.push({severity:'WARNING',code:'CONCEPTUAL_GEOMETRY',domain:'site',why:'هندسه مدل As-built یا برداشت/اعتبارسنجی‌شده نیست؛ نتایج مکانی، جانمایی و مسیرها قطعی نیستند.'});
  if(p.datasetStatus==='SYNTHETIC'||p.datasetStatus==='MIXED_UNVALIDATED')issues.push({severity:'WARNING',code:'DATASET_NOT_CALIBRATED',domain:'general',why:'مجموعه داده مصنوعی یا ترکیبیِ اعتبارسنجی‌نشده است؛ خروجی‌ها برای غربالگری‌اند، نه تصمیم عملیاتی.'});
  return issues;
 }
 function makeReport(p,change){
  const impacted=closure(change.domains),issues=scopeCheck(p);
  const expectedRunRevision=Number(p.model?.revision||0)-1;
  const stale=(p.runs||[]).filter(r=>Number(r.model_revision??r.model_snapshot?.revision??-1)!==expectedRunRevision).length;
  return {projectRevision:p.model?.revision||0,changedDomains:change.domains,impactedDomains:impacted,reasons:change.reasons,issues,staleRunCount:stale,adapterCoverage:Object.keys(DOMAIN_LABELS).filter(d=>d!=='general').map(d=>({domain:d,adapter:ADAPTERS[d]||null})),generatedAt:new Date().toISOString()};
 }
 let previous=null,lastReport=null;
 function severityRank(s){return s==='BLOCK'?0:s==='WARNING'?1:s==='INFO'?2:3}
 function render(report,change){
  const old=root.document.getElementById('sargaz-governance-root');if(old)old.remove();
  const host=root.document.createElement('aside');host.id='sargaz-governance-root';
  const issues=report.issues.slice().sort((a,b)=>severityRank(a.severity)-severityRank(b.severity));
  const counts={BLOCK:0,WARNING:0,INFO:0};issues.forEach(x=>counts[x.severity]=(counts[x.severity]||0)+1);
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  host.innerHTML='<style>#sargaz-governance-root{position:fixed;z-index:80;left:14px;bottom:14px;font:12px/1.65 system-ui,Tahoma,sans-serif;color:#eaf0f7}#sargaz-governance-root button{background:#15263a;color:#f1d99f;border:1px solid #6c5a37;border-radius:8px;padding:8px 11px;cursor:pointer}#sargaz-governance-panel{display:none;width:min(440px,calc(100vw - 28px));max-height:min(70vh,680px);overflow:auto;background:#0b1725;border:1px solid #52677e;border-radius:12px;padding:12px;margin-bottom:8px;box-shadow:0 12px 40px #0009}#sargaz-governance-root.open #sargaz-governance-panel{display:block}.sg-row{padding:9px 0;border-bottom:1px solid #26384b}.sg-pill{display:inline-block;border-radius:20px;padding:1px 7px;margin-left:5px;background:#293b50}.sg-block{color:#ff9a9a}.sg-warning{color:#f3c36f}.sg-info{color:#9fc5e8}.sg-muted{color:#a6b4c6}#sargaz-governance-root h3{margin:0 0 8px;color:#e3c27e;font-size:14px}#sargaz-governance-root p{margin:5px 0}</style><div id="sargaz-governance-panel"><h3>کنترل اثرات و انطباق مهندسی / Impact & Scope</h3><p>نسخه پروژه: <b>'+report.projectRevision+'</b> · نتایج قدیمی: <b>'+report.staleRunCount+'</b></p><p><span class="sg-pill sg-block">مسدودکننده '+counts.BLOCK+'</span><span class="sg-pill sg-warning">هشدار '+counts.WARNING+'</span><span class="sg-pill sg-info">اطلاع '+counts.INFO+'</span></p><div class="sg-row"><b>تغییر اخیر / Latest change</b><p>'+esc(change.reasons.join('؛ ')||'شروع پایش پروژه')+'</p><p class="sg-muted">حوزه‌های تغییرکرده: '+esc(change.domains.map(label).join('، ')||'—')+'</p><p class="sg-muted">حوزه‌های وابسته و تحت اثر: '+esc(report.impactedDomains.map(label).join('، ')||'—')+'</p></div><div class="sg-row"><b>قواعد و هشدارهای محدوده / Scope rules</b>'+(issues.length?issues.map(x=>'<div class="sg-row"><span class="sg-pill sg-'+x.severity.toLowerCase()+'">'+x.severity+'</span><b>'+esc(label(x.domain))+'</b><p>'+esc(x.why)+'</p><small class="sg-muted">'+esc(x.code)+(x.entity?' · '+esc(x.entity):'')+'</small></div>').join(''):'<p>هشدار فعالی ثبت نشده است.</p>')+'</div><div class="sg-row"><b>اتصال موتورهای محاسباتی / Solver coverage</b>'+report.adapterCoverage.map(x=>'<p><b>'+esc(label(x.domain))+'</b> · '+(x.adapter?esc(x.adapter.level)+' — '+esc(x.adapter.note):'<span class="sg-warning">بدون موتور محاسباتی متصل / No solver adapter</span>')+'</p>').join('')+'</div><p class="sg-muted">این کنترل‌گر فقط اثرات و محدودیت‌ها را گزارش می‌کند؛ داده را خودکار تأیید یا به مدل متصل نمی‌کند. ذخیره مرورگری محلی است.</p></div><button id="sargaz-governance-toggle" aria-expanded="false">کنترل اثرات · '+(counts.BLOCK+counts.WARNING+counts.INFO)+' هشدار</button>';
  root.document.body.appendChild(host);
  root.document.getElementById('sargaz-governance-toggle').addEventListener('click',()=>{host.classList.toggle('open');root.document.getElementById('sargaz-governance-toggle').setAttribute('aria-expanded',String(host.classList.contains('open')));});
 }
 function init(){
  if(!root.SargazProjectStore){root.setTimeout(init,100);return;}
  previous=root.SargazProjectStore.load();
  const initialChange={domains:[],reasons:['پایش اولیه وضعیت پروژه؛ هیچ تغییری اعمال نشد.']};
  lastReport=makeReport(previous,initialChange);render(lastReport,initialChange);
  root.SargazProjectStore.subscribe(()=>{
   const current=root.SargazProjectStore.load(),change=diff(previous,current);
   if(change.domains.length||change.reasons.length){
    const report=makeReport(current,change),audit=readAudit();
    audit.push({revision:report.projectRevision,change:clone(change),impactedDomains:report.impactedDomains,issueCodes:report.issues.map(x=>x.code),generatedAt:report.generatedAt});
    writeAudit(audit);lastReport=report;render(report,change);
   }else{lastReport=makeReport(current,{domains:[],reasons:[]});render(lastReport,{domains:[],reasons:[]});}
   previous=current;
  });
 }
 const api={analyze(project,change){const p=project||root.SargazProjectStore.load();return makeReport(p,change||{domains:[],reasons:[]})},getLastReport(){return lastReport?clone(lastReport):null},getAudit(){return clone(readAudit())},dependencies:clone(DEPENDENCIES),adapters:clone(ADAPTERS)};
 root.SargazGovernance=Object.freeze(api);
 if(root.document.readyState==='loading')root.document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})(window);
