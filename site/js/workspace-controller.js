(()=>{'use strict';
const $=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let project=null,selected=null,lastResult=null,initialized=false;
function init(){
 if(initialized)return;
 if(!window.SargazSceneAPI||!window.SargazProjectStore){setTimeout(init,100);return;}
 project=window.SargazProjectStore.load();initialized=true;
 document.querySelectorAll('[data-workspace-tab]').forEach(b=>b.addEventListener('click',()=>showTab(b.dataset.workspaceTab)));
 const params=new URLSearchParams(location.search),requested=params.get('mode');
 if(requested&&['equipment','mine','tests','scenarios'].includes(requested))showTab(requested);
 window.SargazProjectStore.subscribe(()=>{project=window.SargazProjectStore.load();renderEquipment();renderRevision();});
 window.addEventListener('sargaz:scene-selection',e=>{selected=e.detail.id;renderEquipment();});
 $('ws-add').addEventListener('click',addEquipment);
 $('ws-save-edit').addEventListener('click',saveEdit);
 $('ws-delete').addEventListener('click',deleteEquipment);
 $('ws-place').addEventListener('click',()=>{if(selected&&window.SargazSceneAPI.startPlacement(selected))message('روی صحنه حرکت دهید؛ سپس جانمایی را تأیید یا لغو کنید.');});
 $('ws-commit').addEventListener('click',()=>{if(window.SargazSceneAPI.commitPlacement())message('جانمایی تأیید و ذخیره شد.');});
 $('ws-cancel').addEventListener('click',()=>{window.SargazSceneAPI.cancelPlacement();message('جانمایی لغو شد.');});
 $('ws-connect').addEventListener('click',connect);
 $('ws-mine-run').addEventListener('click',runMine);
 $('ws-test-run').addEventListener('click',runTest);
 $('ws-compare').addEventListener('click',compare);
 renderEquipment();renderRevision();renderConnectionOptions();
}
function showTab(key){document.querySelectorAll('[data-workspace-tab]').forEach(b=>b.classList.toggle('active',b.dataset.workspaceTab===key));document.querySelectorAll('[data-workspace-panel]').forEach(p=>p.hidden=p.dataset.workspacePanel!==key);}
function message(s){$('ws-message').textContent=s;}
function renderRevision(){const snap=window.SargazSceneAPI.getSnapshot();$('ws-revision').textContent='نسخه پروژه '+snap.projectRevision+' · '+snap.equipmentCount+' تجهیز · مدل مفهومی';}
function renderEquipment(){
 project=window.SargazProjectStore.load();
 $('ws-equipment-list').innerHTML=project.equipment.map(e=>'<button class="ws-equipment '+(selected===e.id?'selected':'')+'" data-eid="'+esc(e.id)+'"><b>'+esc(e.name)+'</b><small>'+esc(e.id)+' · '+esc(e.type)+' · '+e.capacity+' t/h</small></button>').join('');
 const equipOptions=project.equipment.map(e=>'<option value="'+esc(e.id)+'">'+esc(e.name)+'</option>').join('');
 ['ws-test-equipment','ws-compare-equipment'].forEach(id=>{if($(id))$(id).innerHTML=equipOptions;});
 $('ws-equipment-list').querySelectorAll('[data-eid]').forEach(b=>b.addEventListener('click',()=>{selected=b.dataset.eid;window.SargazSceneAPI.focusEquipment(selected);loadEdit();renderEquipment();}));
 if(!selected&&project.equipment.length)selected=project.equipment[0].id;
 if(selected)loadEdit();
 renderConnectionOptions();
}
function loadEdit(){const e=project.equipment.find(x=>x.id===selected);if(!e)return;$('ws-edit-name').value=e.name;$('ws-edit-capacity').value=e.capacity;$('ws-edit-availability').value=e.availability;$('ws-edit-length').value=e.dims[0];$('ws-edit-width').value=e.dims[1];$('ws-edit-height').value=e.dims[2];$('ws-edit-x').value=e.position?.x??'';$('ws-edit-z').value=e.position?.z??'';}
function addEquipment(){
 try{const id=window.SargazSceneAPI.addEquipment({name:$('ws-new-name').value.trim(),type:$('ws-new-type').value,capacity:Number($('ws-new-capacity').value),availability:Number($('ws-new-availability').value),dims:[Number($('ws-new-length').value),Number($('ws-new-width').value),Number($('ws-new-height').value)],position:{x:320,y:0,z:58},status:'USER_ASSUMED',notes:'افزوده‌شده در Workspace مرکزی'});selected=id;renderEquipment();window.SargazSceneAPI.focusEquipment(id);window.SargazSceneAPI.startPlacement(id);message('تجهیز به همان صحنه اصلی اضافه شد. برای تعیین محل، روی مدل حرکت کنید و تأیید را بزنید.');}
 catch(e){message('خطا: '+e.message);}
}
function saveEdit(){
 try{if(!selected)throw Error('ابتدا یک تجهیز را انتخاب کنید.');const patch={name:$('ws-edit-name').value.trim(),capacity:Number($('ws-edit-capacity').value),availability:Number($('ws-edit-availability').value),dims:[Number($('ws-edit-length').value),Number($('ws-edit-width').value),Number($('ws-edit-height').value)]};if($('ws-edit-x').value!==''||$('ws-edit-z').value!=='')patch.position={x:Number($('ws-edit-x').value||0),y:0,z:Number($('ws-edit-z').value||0)};window.SargazSceneAPI.updateEquipment(selected,patch);message('مشخصات و ابعاد ذخیره شد و صحنه به‌روزرسانی شد.');}
 catch(e){message('خطا: '+e.message);}
}
function deleteEquipment(){if(!selected)return;const id=selected;window.SargazSceneAPI.removeEquipment(id);selected=null;renderEquipment();message('تجهیز و اتصال‌های وابسته از مدل پروژه حذف شدند.');}
function renderConnectionOptions(){if(!$('ws-link-from'))return;project=window.SargazProjectStore.load();const opts=project.equipment.map(e=>'<option value="'+esc(e.id)+'">'+esc(e.name)+'</option>').join('');$('ws-link-from').innerHTML=opts;$('ws-link-to').innerHTML=opts;}
function connect(){try{const p=window.SargazProjectStore.load(),from=$('ws-link-from').value,to=$('ws-link-to').value;if(from===to)throw Error('مبدأ و مقصد باید متفاوت باشند.');p.links.push({from,to,kind:$('ws-link-kind').value,rate:Number($('ws-link-rate').value||0)});window.SargazProjectStore.save(p);message('اتصال فرآیند به مدل مشترک افزوده شد.');}catch(e){message('خطا: '+e.message);}}
function mineInput(){return {fleet:Number($('ws-fleet').value),cycle:Number($('ws-cycle').value),payload:Number($('ws-payload').value),hours:Number($('ws-hours').value),availability:Number($('ws-mine-availability').value),oreFraction:Number($('ws-ore-fraction').value),crusherCapacity:Number($('ws-crusher-capacity').value)};}
function runMine(){
 const m=mineInput();if([m.fleet,m.cycle,m.payload,m.hours,m.availability,m.oreFraction,m.crusherCapacity].some(x=>!Number.isFinite(x)||x<0)||m.cycle<=0||m.hours<=0||m.availability>100||m.oreFraction>1||m.fleet<=0||m.payload<=0||m.crusherCapacity<=0){message('ورودی عملیات معدن نامعتبر است.');return;}
 const travel=Math.max(1.5,m.cycle-6.5);
 const mine=window.SargazMineHaulageEngine.simulate({truckCount:m.fleet,truckPayloadT:m.payload,shiftHours:m.hours,truckAvailability:m.availability/100,loadingMinutes:4,loadedTravelMinutes:travel*.6,spotDumpMinutes:2,crusherQueueServiceMinutes:1.5,emptyTravelMinutes:travel*.4,crusherCapacityTph:m.crusherCapacity,crusherAvailability:.92,oreFraction:m.oreFraction,wasteFraction:1-m.oreFraction});
 if(!mine.success){message(mine.error);return;}
 const p=window.SargazProjectStore.load(),plant=window.SargazScenarioEngine.run(p,{targetTph:100,feedTph:mine.mineSupplyTph});
 const result={mine,plant,modelRevision:p.model.revision},feed=Number(plant.throughputTph||0);
 p.model.mineInputs=m;p.model.mineResult=result;p.runs.push({run_id:'MINE-'+Date.now(),type:'mine_to_plant',model_revision:p.model.revision,inputs:m,result,data_status:'SYNTHETIC'});p.runs=p.runs.slice(-30);window.SargazProjectStore.save(p);
 $('ws-mine-result').innerHTML='<b>تناژ جابه‌جا‌شده: '+Math.round(mine.totalMovedT).toLocaleString('en-US')+' t</b><br>چرخه تکمیل‌شده: '+mine.cycles+'<br>خوراک کانسنگ به ROM: '+mine.mineSupplyTph.toFixed(2)+' t/h<br>خوراک قابل عبور کارخانه: '+feed.toFixed(2)+' t/h<br>انتظار بارگیری: '+mine.shovelWaitMin.toFixed(1)+' min · انتظار سنگ‌شکن: '+mine.crusherWaitMin.toFixed(1)+' min<br>گلوگاه کارخانه: '+esc(plant.bottleneck)+'<br><small>موتور رویدادگسسته ساده با داده مصنوعی؛ نه dispatch واقعی معدن.</small>';
 const bottleneck=plant.limitingEquipment[0]?.id;if(bottleneck)window.SargazSceneAPI.focusEquipment(bottleneck);
 message('مدل رویدادگسسته معدن اجرا شد؛ خوراک ROM به موتور ظرفیت کارخانه و همان نسخه پروژه متصل شد.');
}
function runTest(){
 const kind=$('ws-test-kind').value,p=window.SargazProjectStore.load(),feed=Number($('ws-test-feed').value),target=Number($('ws-test-target').value);
 let result,inputs={kind,feed,target};
 if(!Number.isFinite(feed)||!Number.isFinite(target)||feed<=0||target<=0){message('خوراک و هدف باید مثبت باشند.');return;}
 if(kind==='capacity')result=window.SargazScenarioEngine.run(p,{feedTph:feed,targetTph:target});
 else if(kind==='downtime'){const id=$('ws-test-equipment').value,availability=Number($('ws-test-availability').value);if(!id||availability<0||availability>100){message('تجهیز یا دسترس‌پذیری نامعتبر است.');return;}result=window.SargazScenarioEngine.run(p,{feedTph:feed,targetTph:target,equipmentOverrides:{[id]:{availability}}});inputs={...inputs,equipmentId:id,availability};}
 else if(kind==='recovery'){const grade=Number($('ws-test-grade').value),recovery=Number($('ws-test-recovery').value);if(grade<0||recovery<0||recovery>100){message('عیار یا بازیابی نامعتبر است.');return;}result={status:'screening',feedMetalKgH:feed*grade*10,recoveredMetalKgH:feed*grade*10*recovery/100,recoveryPct:recovery,product:'فلز بازیابی‌شده نظری',warning:'غربالگری ساده؛ بدون سینتیک، عیار محصول یا داده آزمایشگاهی.'};inputs={...inputs,grade,recovery};}
 else {const thickener=Number($('ws-water-thickener').value),filter=Number($('ws-water-filter').value);if(thickener<0||thickener>100||filter<0||filter>100){message('درصد بازیابی آب باید بین صفر و صد باشد.');return;}const first=feed*thickener/100,second=(feed-first)*filter/100;result={inputWaterM3h:feed,thickenerRecoveryM3h:first,filterRecoveryM3h:second,totalRecoveryM3h:first+second,recoveryPct:(first+second)/feed*100,warning:'موازنه ترتیبی ساده؛ بدون مدل ته‌نشینی، سیکل فیلتر و رئولوژی.'};inputs={...inputs,thickener,filter};}
 const record={run_id:'TEST-'+Date.now(),type:kind,model_revision:p.model.revision,inputs,result,data_status:'SYNTHETIC'};p.runs.push(record);p.runs=p.runs.slice(-30);window.SargazProjectStore.save(p);lastResult=result;
 $('ws-test-result').textContent=JSON.stringify(result,null,2);
 if(result.limitingEquipment?.[0])window.SargazSceneAPI.focusEquipment(result.limitingEquipment[0].id);
 message('آزمون اجرا و در تاریخچه نسخه‌دار پروژه ذخیره شد؛ گلوگاه روی مدل مرکزی متمرکز شد.');
}
function compare(){
 const p=window.SargazProjectStore.load(),feed=Number($('ws-compare-feed').value),target=Number($('ws-compare-target').value),id=$('ws-compare-equipment').value,capacity=Number($('ws-compare-capacity').value);
 const base=window.SargazScenarioEngine.run(p,{feedTph:feed,targetTph:target}),proposal=window.SargazScenarioEngine.run(p,{feedTph:feed,targetTph:target,equipmentOverrides:{[id]:{capacity}}});
 const result={base:{throughputTph:base.value,bottleneck:base.bottleneck},proposal:{throughputTph:proposal.value,bottleneck:proposal.bottleneck},deltaTph:Number((proposal.value-base.value).toFixed(3)),modelRevision:p.model.revision};
 p.runs.push({run_id:'COMPARE-'+Date.now(),type:'scenario_compare',model_revision:p.model.revision,result,data_status:'SYNTHETIC'});p.runs=p.runs.slice(-30);window.SargazProjectStore.save(p);$('ws-compare-result').textContent=JSON.stringify(result,null,2);if(proposal.limitingEquipment?.[0])window.SargazSceneAPI.focusEquipment(proposal.limitingEquipment[0].id);message('مقایسه دو حالت از یک snapshot انجام شد.');
}
document.addEventListener('DOMContentLoaded',init);
if(document.readyState!=='loading')init();
})();