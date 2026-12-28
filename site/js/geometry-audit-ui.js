/* Read-only scene geometry audit UI. Does not mutate model geometry or project data. */
(()=>{
 'use strict';
 const panel=document.querySelector('[data-equipment-view-panel="scene"]');
 const host=panel?.querySelector('.master-scene-registry');
 if(!host||document.getElementById('ws-geometry-audit'))return;
 const card=document.createElement('section');
 card.className='ws-card geometry-audit-card';
 card.id='ws-geometry-audit';
 const title=document.createElement('h3');title.textContent='بازرسی هندسی مدل / Geometry Audit';
 const intro=document.createElement('p');intro.className='muted';
 intro.textContent='اندازه‌های محاطی تجهیزات و مسیرهای نمونه‌برداری‌شده لوله/نوار را بررسی می‌کند؛ هم‌پوشانی‌ها فقط کاندید بازبینی‌اند، نه برخورد قطعی یا Clearance مهندسی.';
 const run=document.createElement('button');run.type='button';run.className='ws-action primary';run.id='ws-run-geometry-audit';run.textContent='اجرای بازرسی هندسی';
 const output=document.createElement('div');output.id='ws-geometry-audit-result';output.className='geometry-audit-report';output.setAttribute('role','status');output.setAttribute('aria-live','polite');output.textContent='هنوز گزارشی اجرا نشده است.';
 card.append(title,intro,run,output);
 host.append(card);
 run.addEventListener('click',()=>{
  const api=window.SargazSceneAPI;
  if(typeof api?.getSceneGeometryAudit!=='function'){output.textContent='موتور سه‌بعدی هنوز آماده نیست؛ چند لحظه بعد دوباره اجرا کنید.';return;}
  run.disabled=true;run.textContent='در حال بررسی…';
  try{
   const report=api.getSceneGeometryAudit(),summary=report.summary;
   const lines=[
    'گروه‌های دارای هندسه: '+summary.registeredGroups,
    'گروه‌های بدون محدوده قابل محاسبه: '+summary.groupsWithoutRenderedBounds,
    'هم‌پوشانی‌های احتمالی AABB: '+summary.potentialAabbOverlaps,
    'تماس‌های مسیر با نگاشت مفهومی: '+(summary.syntheticRouteEndpoints||0),
    'اتصال‌های مشترک مفهومی / Junction: '+(summary.syntheticJunctions||0),
    'مجاورت‌های دارایی متصل به مسیر: '+(summary.syntheticAssetAdjacencies||0),
    'احتواء کامل کاندیدا در محدوده پیت: '+(summary.mineContainmentCandidates||0),
    'هم‌پوشانی جزئی محدوده معدن برای بررسی ژئوتکنیک: '+(summary.mineEnvelopeOverlapCandidates||0),
    'کاندیدای فاصله بدنه مسیر: '+(summary.routeBodyClearanceCandidates||0),
    'موارد Clearance حل‌نشده: '+(summary.unresolvedCandidates||0),
    'ابعاد کلی صحنه (واحد مفهومی): '+(report.sceneBounds?.dimensions||[]).map(v=>Number(v).toFixed(1)).join(' × '),
    '',
    'موارد نیازمند بازبینی (نه برخورد قطعی):',
    ...(report.potentialOverlaps.slice(0,12).map(x=>x.a+' ↔ '+x.b+' | '+x.contactLocation+' | '+x.reviewStatus+' | '+x.overlap.map(v=>v.toFixed(2)).join(' × ')+' | '+(x.overlappingSegmentPairs||1)+' جفت قطعه')),
    ...(report.potentialOverlaps.length>12?['… و '+(report.potentialOverlaps.length-12)+' مورد دیگر']:[]),
    '',
    'محدودیت: مختصات مدل مفهومی و غیرنقشه‌برداری‌شده است؛ هم‌پوشانی جعبه‌های محاطی ممکن است ناشی از اتصال عمدی نوار، لوله، فونداسیون یا زیرمجموعه‌ها باشد.'
   ];
   output.textContent=lines.join('\n');
   output.dataset.auditRevision=report.layoutRevision||report.sourceRevision;
  }catch(error){output.textContent='اجرای بازرسی ناموفق بود: '+(error?.message||String(error));}
  finally{run.disabled=false;run.textContent='اجرای مجدد بازرسی هندسی';}
 });
})();
