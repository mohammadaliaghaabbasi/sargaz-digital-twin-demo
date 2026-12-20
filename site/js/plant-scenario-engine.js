/* Shared screening engine for the Sargaz conceptual plant model.
   Uses node-capacitated max-flow for connected series/parallel networks.
   Not a dynamic process simulator and not an operational control system. */
(function(root){
 'use strict';
 function run(project,scenario={}){
  const overrides=scenario.equipmentOverrides||{};
  const topology=scenario.topology||{};
  const projectLinks=Array.isArray(topology.links)?topology.links:(project.links||[]);
  const projectModel=topology.model||project.model||{};
  const scenarioEquipment=Array.isArray(topology.equipment)?topology.equipment:(project.equipment||[]);
  const equipmentIds=new Set(scenarioEquipment.map(e=>String(e.id)));
  const invalidEquipment=scenarioEquipment.some(e=>{
   const o=overrides[e.id]||{},capacity=Number(o.capacity??e.capacity),availability=Number(o.availability??e.availability??90);
   return !Number.isFinite(capacity)||capacity<0||!Number.isFinite(availability)||availability<0||availability>100;
  });
  const invalidLinks=projectLinks.some(l=>!equipmentIds.has(String(l.from))||!equipmentIds.has(String(l.to))||l.from===l.to||!Number.isFinite(Number(l.rate??0))||Number(l.rate??0)<0);
  const active=scenarioEquipment.filter(e=>{
   const o=overrides[e.id]||{};
   return (o.enabled??e.enabled)!==false && Number(o.capacity??e.capacity)>0;
  });
  const target=Number(scenario.targetTph??scenario.target??0);
  const feed=Number(scenario.feedTph??scenario.feed??target);
  const factor=Number(scenario.availabilityFactor??1);
  if(!Number.isFinite(target)||!Number.isFinite(feed)||!Number.isFinite(factor)||target<=0||feed<=0||factor<0||factor>1||invalidEquipment||invalidLinks||!active.length)
   return {status:'invalid',throughputTph:0,value:0,bottleneck:'نامشخص',limitingEquipment:[],limitingStreams:[],caps:[],warnings:['خوراک، هدف، ضریب دسترس‌پذیری، ظرفیت/دسترس‌پذیری تجهیزات یا اتصالات معتبر نیستند.'],networkMode:'INVALID'};
  const byId=new Map(active.map(e=>[e.id,e]));
  const caps=active.map(e=>{
   const o=overrides[e.id]||{},capacity=Math.max(0,Number(o.capacity??e.capacity)||0),availability=Math.max(0,Math.min(100,Number(o.availability??e.availability??90)));
   return {id:e.id,name:e.name,capacityTph:capacity,effectiveTph:capacity*availability/100*factor,availability};
  });
  const capById=new Map(caps.map(x=>[x.id,x.effectiveTph]));
  const links=(project.links||[]).filter(l=>byId.has(l.from)&&byId.has(l.to));
  const totalCap=caps.reduce((sum,x)=>sum+x.effectiveTph,0);
  const big=Math.max(1,target,feed,totalCap)*100;
  let flow=0,networkFlow=0,limiting=[],limitingStreams=[],networkMode='SERIES_PARALLEL_NETWORK';
  if(!(project.links||[]).length){
   networkMode='FALLBACK_MINIMUM_CAPACITY';
   networkFlow=Math.min(...caps.map(x=>x.effectiveTph));
   flow=Math.min(feed,target,networkFlow);
   const min=Math.min(...caps.map(x=>x.effectiveTph));
   limiting=networkFlow+1e-8<Math.min(feed,target)?caps.filter(x=>x.effectiveTph<=min+1e-8):[];
  }else if(!links.length){
   networkMode='NO_CONNECTED_PATH';
   flow=0;
   networkFlow=0;
   limiting=[];
   limitingStreams=[];
  }else{
   const incoming=new Map(active.map(e=>[e.id,0])),outgoing=new Map(active.map(e=>[e.id,0]));
   links.forEach(l=>{incoming.set(l.to,(incoming.get(l.to)||0)+1);outgoing.set(l.from,(outgoing.get(l.from)||0)+1)});
   const configuredSources=new Set(projectModel.feedNodeIds?.length?project.model.feedNodeIds:active.filter(e=>(incoming.get(e.id)||0)===0&&(outgoing.get(e.id)||0)>0).map(e=>e.id)),configuredSinks=new Set(projectModel.productNodeIds?.length?project.model.productNodeIds:active.filter(e=>(outgoing.get(e.id)||0)===0&&(incoming.get(e.id)||0)>0).map(e=>e.id));
   const sources=active.filter(e=>configuredSources.has(e.id)),sinks=active.filter(e=>configuredSinks.has(e.id));
   if(!sources.length||!sinks.length){
    networkMode='NO_CONNECTED_PATH';
    flow=0;
    networkFlow=0;
    limiting=[];
    limitingStreams=[];
   }else{
    const n=active.length,source=2*n,sink=source+1,graph=Array.from({length:2*n+2},()=>[]);
    const add=(u,v,c,meta=null)=>{const a={to:v,rev:graph[v].length,cap:c,initial:c,meta},b={to:u,rev:graph[u].length,cap:0,initial:0,meta:null};graph[u].push(a);graph[v].push(b)};
    const index=new Map(active.map((e,i)=>[e.id,i]));
    active.forEach((e,i)=>add(2*i,2*i+1,capById.get(e.id),{type:'equipment',id:e.id}));
    links.forEach(l=>add(2*index.get(l.from)+1,2*index.get(l.to),Number(l.rate)>0?Number(l.rate):big,{type:'stream',from:l.from,to:l.to}));
    sources.forEach(e=>add(source,2*index.get(e.id),big));
    sinks.forEach(e=>add(2*index.get(e.id)+1,sink,big));
    let total=0;
    while(true){
     const parent=Array(graph.length).fill(null),queue=[source];parent[source]={node:-1,edge:-1};
     for(let q=0;q<queue.length&&parent[sink]===null;q++){
      const u=queue[q];
      for(let j=0;j<graph[u].length;j++){const edge=graph[u][j];if(edge.cap>1e-9&&parent[edge.to]===null){parent[edge.to]={node:u,edge:j};queue.push(edge.to);if(edge.to===sink)break}}
     }
     if(parent[sink]===null)break;
     let amount=Infinity;
     for(let v=sink;v!==source;){const p=parent[v],edge=graph[p.node][p.edge];amount=Math.min(amount,edge.cap);v=p.node}
     for(let v=sink;v!==source;){const p=parent[v],edge=graph[p.node][p.edge];edge.cap-=amount;graph[v][edge.rev].cap+=amount;v=p.node}
     total+=amount;
    }
    networkFlow=total;
    flow=Math.min(feed,target,networkFlow);
    const reachable=new Set([source]),queue=[source];
    for(let q=0;q<queue.length;q++){const u=queue[q];for(const edge of graph[u])if(edge.cap>1e-9&&!reachable.has(edge.to)){reachable.add(edge.to);queue.push(edge.to)}}
    active.forEach((e,i)=>{
     const edge=graph[2*i].find(x=>x.meta?.type==='equipment');
     if(edge&&reachable.has(2*i)&&!reachable.has(2*i+1))limiting.push(caps.find(x=>x.id===edge.meta.id));
    });
    links.forEach(l=>{
     const u=2*index.get(l.from)+1,v=2*index.get(l.to);
     const edge=graph[u].find(x=>x.meta?.type==='stream'&&x.meta.from===l.from&&x.meta.to===l.to);
     if(edge&&reachable.has(u)&&!reachable.has(v))limitingStreams.push({from:l.from,to:l.to,kind:l.kind,capacityTph:edge.initial});
    });
   }
  }
  const value=Number(flow.toFixed(3)),shortfall=Math.max(0,target-value);
  const names=limiting.map(x=>x.name);
  const streamNames=limitingStreams.map(x=>(x.kind||'جریان')+' ('+x.from+' → '+x.to+')');
  const externalLimit=networkFlow+1e-8>=Math.min(feed,target);
  if(externalLimit){limiting=[];limitingStreams=[];}
  const bottleneck=names.length?names.join('، '):streamNames.length?streamNames.join('، '):externalLimit?(feed<=target?'محدودیت خوراک ورودی':'محدودیت هدف تولید'):'نامشخص';
  return {
   status:value+1e-8>=target?'ok':'warn',value,throughputTph:value,targetTph:target,feedTph:feed,
   bottleneck,limitingEquipment:limiting,limitingStreams,caps,
   networkFlowTph:Number(networkFlow.toFixed(3)),externalLimit:externalLimit?(feed<=target?'FEED':'TARGET'):null,
   networkMode,activeEquipmentCount:active.length,activeLinkCount:links.length,
   warnings:[
    networkMode==='FALLBACK_MINIMUM_CAPACITY'?'مدل شبکه تعریف نشده است؛ حداقل ظرفیت تجهیزات فعال استفاده شد.':networkMode==='NO_CONNECTED_PATH'?'با تجهیزات فعال انتخاب‌شده، مسیر پیوسته‌ای از خوراک تا محصول وجود ندارد.':'ظرفیت شبکه با مدل جریان بیشینه و محدودیت ظرفیت گره‌ها غربالگری شد.',
    'بافر، recycle، سینتیک، دانه‌بندی، بازیابی متالورژیکی، انرژی، آب و رفتار دینامیکی در این محاسبه حل نشده‌اند.',
    shortfall>0?'هدف خوراک در شبکه فعلی قابل تحقق نیست.':'هدف خوراک در محدوده مدل غربالگری قابل عبور است.'
   ],
   modelVersion:'network-screening-1.0'
  };
 }
 function suggest(project,scenario={}){
  const requested=Math.max(0,Number(scenario.targetTph??scenario.target??0),Number(scenario.feedTph??scenario.feed??0));
  const probeTarget=Math.max(requested,Number(run(project,{...scenario,targetTph:Math.max(requested,1),feedTph:Math.max(requested,1)}).throughputTph||0)*1.2,1);
  const probe={...scenario,targetTph:probeTarget,feedTph:probeTarget};
  const baseline=run(project,probe),suggestions=[];
  const candidates=baseline.limitingEquipment.length?baseline.limitingEquipment:baseline.caps.slice().sort((a,b)=>a.effectiveTph-b.effectiveTph).slice(0,2);
  candidates.slice(0,2).forEach(item=>{
   const base=project.equipment.find(e=>e.id===item.id);
   if(!base)return;
   const prior=scenario.equipmentOverrides?.[base.id]||{};
   const currentCapacity=Number(prior.capacity??base.capacity),currentAvailability=Number(prior.availability??base.availability??90);
   const upgradedOverrides={...(scenario.equipmentOverrides||{}),[base.id]:{...prior,enabled:true,capacity:currentCapacity*1.2,availability:currentAvailability}};
   const upgradedScenario={...probe,equipmentOverrides:upgradedOverrides};
   const upgraded=run(project,upgradedScenario);
   if(upgraded.value>baseline.value+.01)suggestions.push({
    id:'UPGRADE-'+base.id,type:'capacity_upgrade',title:'افزایش ظرفیت '+base.name,
    description:'ظرفیت اسمی این تجهیز ۲۰٪ افزایش داده شده است؛ اثر شبکه‌ای در مدل غربالگری محاسبه شده.',
    baselineTph:baseline.value,result:upgraded,deltaTph:Number((upgraded.value-baseline.value).toFixed(3)),scenario:upgradedScenario
   });
   const improvedAvailability=Math.min(100,currentAvailability+5);
   if(improvedAvailability>currentAvailability){
    const availabilityOverrides={...(scenario.equipmentOverrides||{}),[base.id]:{...prior,enabled:true,capacity:currentCapacity,availability:improvedAvailability}};
    const availabilityScenario={...probe,equipmentOverrides:availabilityOverrides},availabilityResult=run(project,availabilityScenario);
    if(availabilityResult.value>baseline.value+.01)suggestions.push({
     id:'AVAIL-'+base.id,type:'availability',title:'بهبود دسترس‌پذیری '+base.name,
     description:'دسترس‌پذیری تجهیز ۵ واحد درصد افزایش یافته است؛ هزینه و امکان‌پذیری هنوز ارزیابی نشده‌اند.',
     baselineTph:baseline.value,result:availabilityResult,deltaTph:Number((availabilityResult.value-baseline.value).toFixed(3)),scenario:availabilityScenario
    });
   }
   const incoming=(project.links||[]).filter(l=>l.to===base.id),outgoing=(project.links||[]).filter(l=>l.from===base.id);
   if(incoming.length&&outgoing.length){
    const proposed=JSON.parse(JSON.stringify(project));
    let id='ADV-'+base.id,n=2;while(proposed.equipment.some(e=>e.id===id))id='ADV-'+base.id+'-'+n++;
    proposed.equipment.push({...base,id,name:base.name+' · واحد موازی پیشنهادی',capacity:currentCapacity,availability:currentAvailability,status:'CONCEPT_DESIGN',source:'ADVISOR_PROPOSAL',notes:'پیشنهاد مفهومی مشاور؛ نیازمند بررسی مهندسی، جانمایی و تأیید سازنده.'});
    incoming.forEach(l=>proposed.links.push({from:l.from,to:id,kind:l.kind,rate:l.rate}));
    outgoing.forEach(l=>proposed.links.push({from:id,to:l.to,kind:l.kind,rate:l.rate}));
    const parallelResult=run(proposed,probe);
    if(parallelResult.value>baseline.value+.01)suggestions.push({
     id:'PARALLEL-'+base.id,type:'parallel_equipment',title:'افزودن واحد موازی برای '+base.name,
     description:'یک بلوک مفهومی هم‌ظرفیت با اتصال‌های ورودی و خروجی متناظر ساخته شده است؛ طراحی مکانیکی/سازه‌ای محسوب نمی‌شود.',
     baselineTph:baseline.value,result:parallelResult,deltaTph:Number((parallelResult.value-baseline.value).toFixed(3)),project:proposed,scenario:probe
    });
   }
  });
  suggestions.sort((a,b)=>b.deltaTph-a.deltaTph);
  return {baseline,probeTargetTph:probeTarget,suggestions,message:suggestions.length?'گزینه‌ها با تغییر یک متغیر در هر بار و در همان مدل شبکه مقایسه شده‌اند.':'در دامنه مدل فعلی، گزینه آزمایش‌شده افزایش ظرفیت قابل اندازه‌گیری ایجاد نکرد. گلوگاه یا توپولوژی را بازبینی کنید.'};
 }
 root.SargazScenarioEngine=Object.freeze({run,suggest});
})(window);
