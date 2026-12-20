(function(root){
 'use strict';
 function simulate(config={}){
  const m={truckCount:4,truckPayloadT:35,shiftHours:8,truckAvailability:.88,loadingMinutes:4,loadedTravelMinutes:7.8,spotDumpMinutes:2,crusherQueueServiceMinutes:1.5,emptyTravelMinutes:5.2,crusherCapacityTph:95,crusherAvailability:.92,oreFraction:.82,wasteFraction:.18,...config};
  const positive=['truckCount','truckPayloadT','shiftHours','crusherCapacityTph'];
  for(const key of positive)if(!Number.isFinite(Number(m[key]))||Number(m[key])<=0)return {success:false,error:key+' باید بزرگ‌تر از صفر باشد.'};
  const nonnegative=['loadingMinutes','loadedTravelMinutes','spotDumpMinutes','crusherQueueServiceMinutes','emptyTravelMinutes'];
  for(const key of nonnegative)if(!Number.isFinite(Number(m[key]))||Number(m[key])<0)return {success:false,error:key+' نمی‌تواند منفی یا نامعتبر باشد.'};
  if(!Number.isFinite(m.truckAvailability)||m.truckAvailability<0||m.truckAvailability>1||!Number.isFinite(m.crusherAvailability)||m.crusherAvailability<0||m.crusherAvailability>1)return {success:false,error:'دسترس‌پذیری باید بین صفر و یک باشد.'};
  if(!Number.isFinite(m.oreFraction)||!Number.isFinite(m.wasteFraction)||m.oreFraction<0||m.wasteFraction<0||Math.abs(m.oreFraction+m.wasteFraction-1)>1e-6)return {success:false,error:'سهم کانسنگ و باطله باید نامنفی و مجموع آن‌ها برابر یک باشد.'};
  const shiftMin=m.shiftHours*60,events=[];
  let seq=0;for(let truck=0;truck<Math.floor(m.truckCount);truck++)events.push({time:0,seq:seq++,truck,stage:'arrive_shovel'});
  let shovelFree=0,crusherFree=0,totalMoved=0,ore=0,waste=0,cycles=0,shovelWait=0,crusherWait=0;
  while(events.length){
   events.sort((a,b)=>a.time-b.time||a.seq-b.seq);
   const event=events.shift(),now=event.time;
   if(now>=shiftMin)continue;
   if(event.stage==='arrive_shovel'){
    const start=Math.max(now,shovelFree),finish=start+m.loadingMinutes;
    shovelWait+=start-now;shovelFree=finish;
    events.push({time:finish+m.loadedTravelMinutes,seq:seq++,truck:event.truck,stage:'arrive_dump'});
   }else{
    const start=Math.max(now,crusherFree),finish=start+m.spotDumpMinutes+m.crusherQueueServiceMinutes;
    crusherWait+=start-now;crusherFree=finish;
    if(finish<=shiftMin){
     const payload=m.truckPayloadT*m.truckAvailability;
     totalMoved+=payload;ore+=payload*m.oreFraction;waste+=payload*m.wasteFraction;cycles++;
     events.push({time:finish+m.emptyTravelMinutes,seq:seq++,truck:event.truck,stage:'arrive_shovel'});
    }
   }
  }
  const crusherLimit=m.crusherCapacityTph*m.shiftHours*m.crusherAvailability;
  const oreToRom=Math.min(ore,crusherLimit);
  return {success:true,cycles,totalMovedT:totalMoved,oreMinedT:ore,wasteT:waste,oreToRomT:oreToRom,mineSupplyTph:oreToRom/m.shiftHours,truckProductivityTph:totalMoved/m.shiftHours,crusherLimitT:crusherLimit,shovelWaitMin:shovelWait,crusherWaitMin:crusherWait,shiftHours:m.shiftHours,assumptions:{...m},provenance:'SYNTHETIC'};
 }
 root.SargazMineHaulageEngine=Object.freeze({simulate});
})(window);
