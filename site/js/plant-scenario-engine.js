/* Shared screening engine for the Sargaz conceptual plant model.
   Uses node-capacitated max-flow for connected series/parallel networks.
   Not a dynamic process simulator and not an operational control system. */
(function(root){
 'use strict';
 function run(project,scenario={}){
  const overrides=scenario.equipmentOverrides||{};
  const active=(project.equipment||[]).filter(e=>{
   const o=overrides[e.id]||{};
   return o.enabled!==false && Number(o.capacity??e.capacity)>0;
  });
  const target=Math.max(0,Number(scenario.targetTph??scenario.target??0));
  const feed=Math.max(0,Number(scenario.feedTph??scenario.feed??target));
  const factor=Math.max(0,Number(scenario.availabilityFactor??1));
  if(!active.length||!target||!feed)return {status:'invalid',throughputTph:0,value:0,bottleneck:'نامشخص',limitingEquipment:[],caps:[],warnings:['خوراک، هدف یا تجهیزات فعال معتبر نیستند.'],networkMode:'INVALID'};
  const byId=new Map(active.map(e=>[e.id,e]));
  const caps=active.map(e=>{
   const o=overrides[e.id]||{},capacity=Math.max(0,Number(o.capacity??e.capacity)||0),availability=Math.max(0,Math.min(100,Number(o.availability??e.availability??90)));
   return {id:e.id,name:e.name,capacityTph:capacity,effectiveTph:capacity*availability/100*factor,availability};
  });
  const capById=new Map(caps.map(x=>[x.id,x.effectiveTph]));
  const links=(project.links||[]).filter(l=>byId.has(l.from)&&byId.has(l.to));
  const totalCap=caps.reduce((sum,x)=>sum+x.effectiveTph,0);
  const big=Math.max(1,target,feed,totalCap)*100;
  let flow=0,limiting=[],networkMode='SERIES_PARALLEL_NETWORK';
  if(!(project.links||[]).length){
   networkMode='FALLBACK_MINIMUM_CAPACITY';
   flow=Math.min(feed,target,...caps.map(x=>x.effectiveTph));
   const min=Math.min(...caps.map(x=>x.effectiveTph));
   limiting=caps.filter(x=>x.effectiveTph<=min+1e-8);
  }else if(!links.length){
   networkMode='NO_CONNECTED_PATH';
   flow=0;
   limiting=[];
  }else{
   const incoming=new Map(active.map(e=>[e.id,0])),outgoing=new Map(active.map(e=>[e.id,0]));
   links.forEach(l=>{incoming.set(l.to,(incoming.get(l.to)||0)+1);outgoing.set(l.from,(outgoing.get(l.from)||0)+1)});
   const configuredSources=new Set(project.model?.feedNodeIds?.length?project.model.feedNodeIds:active.filter(e=>(incoming.get(e.id)||0)===0&&(outgoing.get(e.id)||0)>0).map(e=>e.id)),configuredSinks=new Set(project.model?.productNodeIds?.length?project.model.productNodeIds:active.filter(e=>(outgoing.get(e.id)||0)===0&&(incoming.get(e.id)||0)>0).map(e=>e.id));
   const sources=active.filter(e=>configuredSources.has(e.id)),sinks=active.filter(e=>configuredSinks.has(e.id));
   if(!sources.length||!sinks.length){
    networkMode='NO_CONNECTED_PATH';
    flow=0;
    limiting=[];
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
    flow=Math.min(feed,target,total);
    const reachable=new Set([source]),queue=[source];
    for(let q=0;q<queue.length;q++){const u=queue[q];for(const edge of graph[u])if(edge.cap>1e-9&&!reachable.has(edge.to)){reachable.add(edge.to);queue.push(edge.to)}}
    active.forEach((e,i)=>{const edge=graph[2*i].find(x=>x.meta?.type==='equipment');if(edge&&reachable.has(2*i)&&!reachable.has(2*i+1))limiting.push(caps.find(x=>x.id===edge.meta.id))});
    if(!limiting.length){const min=Math.min(...caps.map(x=>x.effectiveTph));limiting=caps.filter(x=>x.effectiveTph<=min+1e-8)}
   }
  }
  const value=Number(flow.toFixed(3)),shortfall=Math.max(0,target-value);
  const names=limiting.map(x=>x.name);
  return {
   status:value+1e-8>=target?'ok':'warn',value,throughputTph:value,targetTph:target,feedTph:feed,
   bottleneck:names.join('، ')||'نامشخص',limitingEquipment:limiting,caps,
   networkMode,activeEquipmentCount:active.length,activeLinkCount:links.length,
   warnings:[
    networkMode==='FALLBACK_MINIMUM_CAPACITY'?'مدل شبکه تعریف نشده است؛ حداقل ظرفیت تجهیزات فعال استفاده شد.':networkMode==='NO_CONNECTED_PATH'?'با تجهیزات فعال انتخاب‌شده، مسیر پیوسته‌ای از خوراک تا محصول وجود ندارد.':'ظرفیت شبکه با مدل جریان بیشینه و محدودیت ظرفیت گره‌ها غربالگری شد.',
    'بافر، recycle، سینتیک، دانه‌بندی، بازیابی متالورژیکی، انرژی، آب و رفتار دینامیکی در این محاسبه حل نشده‌اند.',
    shortfall>0?'هدف خوراک در شبکه فعلی قابل تحقق نیست.':'هدف خوراک در محدوده مدل غربالگری قابل عبور است.'
   ],
   modelVersion:'network-screening-1.0'
  };
 }
 root.SargazScenarioEngine=Object.freeze({run});
})(window);
