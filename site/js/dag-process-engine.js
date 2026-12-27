(function(root){
 'use strict';
 const FIELDS=['solids_tph','water_m3ph','cu_kgph','zn_kgph'];
 const EPS=1e-8;
 const num=(v,d=0)=>v===undefined||v===null||v===''?d:Number(v);
 const clone=v=>JSON.parse(JSON.stringify(v));
 const zero=()=>({solids_tph:0,water_m3ph:0,cu_kgph:0,zn_kgph:0});
 function add(a,b){const o={};for(const k of FIELDS)o[k]=num(a?.[k])+num(b?.[k]);return o;}
 function scale(s,f){const o={};for(const k of FIELDS)o[k]=num(s?.[k])*f;return o;}
 function validStream(s,label){
  const out={};for(const k of FIELDS){out[k]=num(s?.[k],0);if(!Number.isFinite(out[k])||out[k]<-EPS)throw Error('جریان نامعتبر است: '+label+' / '+k);}
  if(out.cu_kgph+out.zn_kgph>out.solids_tph*1000+EPS)throw Error('فلز محتوی از جرم جامد بیشتر است: '+label);
  return out;
 }
 function sum(list){return list.reduce((a,b)=>add(a,b),zero());}
 function topo(equipment,links){
  const ids=equipment.map(e=>String(e.id));if(new Set(ids).size!==ids.length)throw Error('شناسه تجهیز تکراری است.');
  const byId=new Map(equipment.map(e=>[String(e.id),e])),indegree=new Map(ids.map(id=>[id,0])),out=new Map(ids.map(id=>[id,[]])),incoming=new Map(ids.map(id=>[id,[]]));
  links.forEach((l,i)=>{const a=String(l.from),b=String(l.to);if(!byId.has(a)||!byId.has(b))throw Error('اتصال '+a+' → '+b+' به تجهیز ناموجود اشاره می‌کند.');if(a===b)throw Error('اتصال خودارجاعی مجاز نیست: '+a);const key=String(l.id||a+'->'+b+'#'+i);const item={...l,_index:i,_key:key,from:a,to:b};out.get(a).push(item);incoming.get(b).push(item);indegree.set(b,indegree.get(b)+1);});
  const queue=ids.filter(id=>indegree.get(id)===0),order=[];
  while(queue.length){const id=queue.shift();order.push(id);for(const l of out.get(id)){const next=l.to;indegree.set(next,indegree.get(next)-1);if(indegree.get(next)===0)queue.push(next);}}
  if(order.length!==ids.length)throw Error('چرخه یا مسیر recycle شناسایی شد؛ حل‌گر فعلی فقط DAG بدون recycle را پشتیبانی می‌کند.');
  return {order,byId,out,incoming};
 }
 function splitByLinks(stream,links,strict){
  if(links.length===1)return [{link:links[0],stream}];
  const fractions=links.map(l=>num(l.splitFraction,NaN));
  if(fractions.some(x=>!Number.isFinite(x)||x<0))throw Error('برای چند خروجی باید splitFraction هر اتصال صریحاً تعیین شود؛ تقسیم مساوی فرض نمی‌شود.');
  const total=fractions.reduce((a,b)=>a+b,0);if(Math.abs(total-1)>1e-6)throw Error('مجموع splitFraction اتصال‌های خروجی باید دقیقاً 1 باشد.');
  return links.map((link,i)=>({link,stream:scale(stream,fractions[i])}));
 }
 function processEquipment(e,input,links,options,warnings){
  const type=String(e.type||'other').toLowerCase(),spec=e.processSpec||{},cfg={...options,...spec};
  const pass=()=>({routes:links.length?splitByLinks(input,links,true):[],terminal:links.length?[]:[{name:e.name||e.id,stream:input,role:'terminal'}],outputs:input});
  if(type==='flotation'){
   const targetMetal=String(spec.targetMetal||e.id||'').toUpperCase(),cuDefault=targetMetal.includes('ZN')?0:num(options.cuRecoveryPct,100),znDefault=targetMetal.includes('CU')?0:num(options.znRecoveryPct,100);
   const cuR=num(spec.cuRecoveryPct,cuDefault)/100,znR=num(spec.znRecoveryPct,znDefault)/100,solidFrac=num(cfg.concentrateSolidsPct,12)/100,waterFrac=num(cfg.concentrateWaterPct,10)/100;
   if([cuR,znR,solidFrac,waterFrac].some(v=>v<0||v>1))throw Error('پارامترهای فلوتاسیون باید بین صفر و صد باشند: '+e.id);
   const conc={solids_tph:input.solids_tph*solidFrac,water_m3ph:input.water_m3ph*waterFrac,cu_kgph:input.cu_kgph*cuR,zn_kgph:input.zn_kgph*znR};
   const tail=Object.fromEntries(FIELDS.map(k=>[k,input[k]-conc[k]]));
   validStream(conc,e.id+' concentrate');validStream(tail,e.id+' tailings');
   const terminal=[],routes=[];
   const concLinks=links.filter(l=>l.streamRole==='concentrate'),tailLinks=links.filter(l=>l.streamRole==='tailings');
   const untyped=links.filter(l=>!l.streamRole);
   if(links.length&&untyped.length){
    if(links.length===1&&((options.datasetStatus==='SYNTHETIC'&&untyped[0].to===String(options.syntheticFlotationTailingsTarget||''))||(untyped[0].from==='FLOT-CU'&&untyped[0].to==='TH-TL'))){
     warnings.push('اتصال '+e.id+' به '+untyped[0].to+' به‌عنوان باطله تفسیر شد؛ این نگاشت از قالب مصنوعی اولیه آمده و باید با مدار واقعی تأیید شود.');
     tailLinks.push(untyped[0]);
    }else throw Error('نقش اتصال خروجی فلوتاسیون باید صریحاً concentrate یا tailings باشد: '+e.id);
   }
   if(concLinks.length>1||tailLinks.length>1||concLinks.length+tailLinks.length!==links.length)throw Error('نقش اتصال‌های فلوتاسیون مبهم یا تکراری است: '+e.id);
   if(concLinks.length)routes.push({link:concLinks[0],stream:conc});else terminal.push({name:e.id+'.concentrate',stream:conc,role:'concentrate'});
   if(tailLinks.length)routes.push({link:tailLinks[0],stream:tail});else terminal.push({name:e.id+'.tailings',stream:tail,role:'tailings'});
   return {routes,terminal,outputs:add(conc,tail),products:{concentrate:conc,tailings:tail}};
  }
  if(type==='thickener'||type==='filter_press'||type==='filter-press'){
   const wr=num(cfg.waterRecoveryPct,type==='thickener'?60:85)/100,sr=num(cfg.solidsRecoveryPct,100)/100;
   if(wr<0||wr>1||sr<0||sr>1)throw Error('بازیابی آب/جامد باید بین صفر و صد باشد: '+e.id);
   const water={solids_tph:0,water_m3ph:input.water_m3ph*wr,cu_kgph:0,zn_kgph:0};
   const under= {solids_tph:input.solids_tph*sr,water_m3ph:input.water_m3ph-water.water_m3ph,cu_kgph:input.cu_kgph*sr,zn_kgph:input.zn_kgph*sr};
   const lost=Object.fromEntries(FIELDS.map(k=>[k,input[k]-under[k]-water[k]]));
   if(Object.values(lost).some(v=>Math.abs(v)>EPS))warnings.push('افت جامد/فلز در '+e.id+' به‌عنوان جریان اتلاف ثبت شد.');
   const underLinks=links.filter(l=>l.streamRole==='underflow'||l.streamRole==='cake'),waterLinks=links.filter(l=>l.streamRole==='overflow'||l.streamRole==='filtrate');
   const untyped=links.filter(l=>!l.streamRole);
   if(untyped.length){
    if(links.length===1&&options.datasetStatus==='SYNTHETIC')underLinks.push(untyped[0]);
    else throw Error('نقش اتصال خروجی تیکنر/فیلتر باید صریحاً underflow/cake یا overflow/filtrate باشد: '+e.id);
   }
   if(underLinks.length>1||waterLinks.length>1||underLinks.length+waterLinks.length!==links.length)throw Error('نقش اتصال خروجی مبهم است: '+e.id);
   const routes=[],terminal=[];
   if(underLinks.length)routes.push({link:underLinks[0],stream:under});else terminal.push({name:e.id+(type==='thickener'?'.underflow':'.cake'),stream:under,role:'underflow'});
   if(waterLinks.length)routes.push({link:waterLinks[0],stream:water});else terminal.push({name:e.id+(type==='thickener'?'.overflow':'.filtrate'),stream:water,role:'recovered_water'});
   if(Object.values(lost).some(v=>Math.abs(v)>EPS))terminal.push({name:e.id+'.process_loss',stream:Object.fromEntries(FIELDS.map(k=>[k,Math.max(0,lost[k])])),role:'loss'});
   return {routes,terminal,outputs:add(add(under,water),Object.fromEntries(FIELDS.map(k=>[k,Math.max(0,lost[k])]))),products:{underflow:under,recoveredWater:water,loss:lost}};
  }
  if(type==='splitter'||links.length>1){
   const parts=splitByLinks(input,links,true);return {routes:parts,terminal:[],outputs:sum(parts.map(x=>x.stream))};
  }
  return pass();
 }
 function run(project,inputs={}){
  if(!project||!Array.isArray(project.equipment)||!Array.isArray(project.links))throw Error('پروژه مشترک سرگز معتبر نیست.');
  const equipment=project.equipment.filter(e=>e.enabled!==false),ids=new Set(equipment.map(e=>String(e.id)));
  const links=project.links.filter(l=>ids.has(String(l.from))&&ids.has(String(l.to)));
  const graph=topo(equipment,links),feedIds=(project.model?.feedNodeIds||[]).map(String).filter(id=>ids.has(id));
  if(!feedIds.length)throw Error('گره خوراک در مدل پروژه تعریف نشده است؛ ابتدا مرز خوراک را مشخص کنید.');
  const feedTph=num(inputs.feedTph,100),waterM3h=num(inputs.waterM3h,80),cuGrade=num(inputs.cuGradePct,1.2),znGrade=num(inputs.znGradePct,1.8);
  if(![feedTph,waterM3h,cuGrade,znGrade].every(Number.isFinite)||feedTph<=0||waterM3h<0||cuGrade<0||znGrade<0||cuGrade+znGrade>100)throw Error('ورودی خوراک، آب یا عیار نامعتبر است.');
  const feed=validStream({solids_tph:feedTph,water_m3ph:waterM3h,cu_kgph:feedTph*10*cuGrade,zn_kgph:feedTph*10*znGrade},'feed');
  const fractions=inputs.sourceFeedFractions||{},sourceFractions={};
  if(feedIds.length===1)sourceFractions[feedIds[0]]=1;
  else{
   let total=0;for(const id of feedIds){const f=num(fractions[id],NaN);if(!Number.isFinite(f)||f<0)throw Error('برای چند گره خوراک باید سهم sourceFeedFractions هر گره مشخص شود.');sourceFractions[id]=f;total+=f;}
   if(Math.abs(total-1)>1e-6)throw Error('مجموع سهم گره‌های خوراک باید 1 باشد.');
  }
  const produced=new Map(),nodeResults={},edgeResults={},terminal=[],warnings=[],sourceTotals=zero();
  const flotationNodes=equipment.filter(e=>String(e.type||'').toLowerCase()==='flotation');
  const hasGenericFlotation=flotationNodes.some(e=>!String(e.processSpec?.targetMetal||e.id||'').toUpperCase().match(/CU|ZN/));
  const hasCuStage=hasGenericFlotation||flotationNodes.some(e=>String(e.processSpec?.targetMetal||e.id||'').toUpperCase().includes('CU'));
  const hasZnStage=hasGenericFlotation||flotationNodes.some(e=>String(e.processSpec?.targetMetal||e.id||'').toUpperCase().includes('ZN'));
  if(!hasCuStage&&num(inputs.cuGradePct,1.2)>0)warnings.push('در گراف فعلی گره فلوتاسیون Cu وجود ندارد؛ بازیابی Cu اعمال نشده و Cu در جریان‌های باقیمانده می‌ماند.');
  if(!hasZnStage&&num(inputs.znGradePct,1.8)>0)warnings.push('در گراف فعلی مدار فلوتاسیون Zn وجود ندارد؛ پارامتر بازیابی Zn اعمال نشده و Zn در جریان باطله باقی می‌ماند. برای مدل‌سازی کنسانتره Zn باید گره و اتصال معتبر آن افزوده و نقش جریان‌ها تأیید شود.');
  const options={...inputs,datasetStatus:String(project.datasetStatus||'UNKNOWN'),syntheticFlotationTailingsTarget:graph.out.get('FLOT-CU')?.[0]?.to||''};
  for(const id of graph.order){
   const e=graph.byId.get(id),incoming=graph.incoming.get(id),outgoing=graph.out.get(id);
   let inStream=zero();
   if(feedIds.includes(id)){inStream=scale(feed,sourceFractions[id]);Object.assign(sourceTotals,add(sourceTotals,inStream));}
   for(const link of incoming){const s=produced.get(link._key);if(!s)throw Error('جریان ورودی محاسبه نشده است: '+link._key);inStream=add(inStream,s);}
   const capacity=num(e.capacity,0),availability=num(e.availability,100)/100;
   const utilization=capacity>0?inStream.solids_tph/Math.max(capacity*availability,EPS):null;
   if(utilization!==null&&utilization>1+EPS)warnings.push('ظرفیت مؤثر تجهیز '+id+' exceeded: '+(utilization*100).toFixed(1)+'%.');
   const nodeCfg={...inputs,syntheticFlotationTailingsTarget:outgoing.length===1&&String(graph.byId.get(outgoing[0].to)?.type||'').toLowerCase()==='thickener'?outgoing[0].to:''};
   if(String(e.type).toLowerCase()==='thickener'&&inputs.thickenerWaterRecoveryPct!==undefined)nodeCfg.waterRecoveryPct=inputs.thickenerWaterRecoveryPct;
   if(['filter_press','filter-press'].includes(String(e.type).toLowerCase())&&inputs.filterWaterRecoveryPct!==undefined)nodeCfg.waterRecoveryPct=inputs.filterWaterRecoveryPct;
   const result=processEquipment(e,inStream,outgoing,nodeCfg,warnings);
   result.routes.forEach(({link,stream})=>{const s=validStream(stream,link._key);produced.set(link._key,s);edgeResults[link._key]={id:link._key,from:link.from,to:link.to,stream:s,streamRole:link.streamRole||null};});
   terminal.push(...result.terminal);
   nodeResults[id]={equipmentId:id,name:e.name,type:e.type,input:inStream,output:result.outputs,products:result.products||null,utilizationPct:utilization===null?null:utilization*100,capacityTph:capacity||null,availabilityPct:availability*100};
  }
  const terminalTotal=sum(terminal.map(x=>x.stream)),residual=Object.fromEntries(FIELDS.map(k=>[k,sourceTotals[k]-terminalTotal[k]]));
  const closure=Object.fromEntries(FIELDS.map(k=>[k,{residual:residual[k],closed:Math.abs(residual[k])<1e-6}]));
  const powerKw=equipment.reduce((a,e)=>a+Math.max(0,num(e.powerKw,0)),0);\n  if(equipment.some(e=>num(e.power,0)>0&&!Number.isFinite(Number(e.powerKw))))warnings.push('فیلد power بدون واحد صریح است؛ در جمع kW وارد نشد. برای محاسبه انرژی از powerKw استفاده کنید.');
  const energy=powerKw>0?powerKw/feed.solids_tph:null;
  const edgeList=Object.values(edgeResults);
  return {engine:'SARGAZ-DAG-1.0',status:Object.values(closure).every(x=>x.closed)?'CLOSED':'UNBALANCED',datasetStatus:project.datasetStatus||'UNKNOWN',projectId:project.projectId,modelRevision:project.model?.revision??0,feed,sourceTotals,terminalStreams:terminal,terminalTotal,nodeResults,edgeResults:edgeList,order:graph.order,closure,residuals:residual,warnings,powerKw,energyKwhPerDryTonne:energy,assumptions:['چگالی آب برای تبدیل جرمی 1 t/m³ فرض شده است.','بازیابی‌ها و سهم جامد کنسانتره فقط پارامتر سناریو هستند مگر منبع تأییدشده برای آن‌ها ثبت شود.','چرخه‌های recycle و مدل دینامیکی در این نسخه پشتیبانی نمی‌شوند.']};
 }
 root.SargazDagEngine=Object.freeze({version:'1.0.0',run});
})(window);
