(function(root){
 'use strict';
 function solveLinearSystem(matrix,vector){
  const n=vector.length,a=matrix.map((row,i)=>[...row,vector[i]]);
  for(let col=0;col<n;col++){
   let pivot=col;
   for(let row=col+1;row<n;row++)if(Math.abs(a[row][col])>Math.abs(a[pivot][col]))pivot=row;
   if(!Number.isFinite(a[pivot][col])||Math.abs(a[pivot][col])<1e-14)return null;
   [a[col],a[pivot]]=[a[pivot],a[col]];
   const scale=a[col][col];for(let j=col;j<=n;j++)a[col][j]/=scale;
   for(let row=0;row<n;row++)if(row!==col){const factor=a[row][col];for(let j=col;j<=n;j++)a[row][j]-=factor*a[col][j];}
  }
  return a.map(row=>row[n]);
 }
 function reconcile(measured,assays,uncertainties){
  const flowKeys=['feed','cuConcentrate','znConcentrate','tailings'];
  const flows=flowKeys.map(k=>Number(measured?.[k]));
  const assayKeys=['feedCu','feedZn','cuConcentrateCu','cuConcentrateZn','znConcentrateCu','znConcentrateZn','tailingsCu','tailingsZn'];
  const grades=assayKeys.map(k=>Number(assays?.[k]));
  const uncertainty=flowKeys.map(k=>Number(uncertainties?.[k]));
  if(flows.some((x,i)=>!Number.isFinite(x)||x<0||(i===0&&x<=0)))return {success:false,error:'تناژهای اندازه‌گیری‌شده باید محدود و نامنفی باشند و خوراک از صفر بزرگ‌تر باشد.'};
  if(grades.some(x=>!Number.isFinite(x)||x<0||x>100)||grades[0]<=0||grades[1]<=0)return {success:false,error:'عیارهای ورودی باید بین صفر و صد باشند و عیار فلز خوراک از صفر بزرگ‌تر باشد.'};
  if(uncertainty.some(x=>!Number.isFinite(x)||x<=0||x>100))return {success:false,error:'عدم‌قطعیت نسبی هر تناژ باید بزرگ‌تر از صفر و حداکثر ۱۰۰ درصد باشد.'};
  const [feed,cuConc,znConc,tail]=flows;
  const [feedCu,feedZn,cuConcCu,cuConcZn,znConcCu,znConcZn,tailCu,tailZn]=grades;
  const A=[
   [1,-1,-1,-1],
   [feedCu/100,-cuConcCu/100,-znConcCu/100,-tailCu/100],
   [feedZn/100,-cuConcZn/100,-znConcZn/100,-tailZn/100]
  ];
  const variance=flows.map((x,i)=>Math.pow(Math.max(Math.abs(x)*uncertainty[i]/100,1e-6),2));
  const rawResiduals=A.map(row=>row.reduce((sum,c,i)=>sum+c*flows[i],0));
  const gram=A.map((row,i)=>A.map((other,j)=>row.reduce((sum,c,k)=>sum+c*variance[k]*other[k],0)));
  const lambda=solveLinearSystem(gram,rawResiduals);
  if(!lambda)return {success:false,error:'ماتریس موازنه تکین یا بدشرط است؛ عیارها و عدم‌قطعیت‌ها را بررسی کنید.'};
  const adjusted=flows.map((value,k)=>value-variance[k]*A.reduce((sum,row,i)=>sum+row[k]*lambda[i],0));
  if(adjusted.some(x=>!Number.isFinite(x)||x<0))return {success:false,error:'حل وزن‌دار به جریان منفی رسیده است؛ داده‌ها یا حدود عدم‌قطعیت با موازنه فیزیکی سازگار نیستند.'};
  const reconciledResiduals=A.map(row=>row.reduce((sum,c,i)=>sum+c*adjusted[i],0));
  const adjustments=Object.fromEntries(flowKeys.map((key,i)=>[key,{measured:flows[i],reconciled:adjusted[i],delta:adjusted[i]-flows[i],deltaPct:(adjusted[i]-flows[i])/Math.max(Math.abs(flows[i]),1e-9)*100,uncertaintyPct:uncertainty[i]}]));
  return {
   success:true,
   measured:Object.fromEntries(flowKeys.map((key,i)=>[key,flows[i]])),
   reconciled:Object.fromEntries(flowKeys.map((key,i)=>[key,adjusted[i]])),
   adjustments,
   measuredResiduals:{solidsTph:rawResiduals[0],cuTph:rawResiduals[1],znTph:rawResiduals[2]},
   reconciledResiduals:{solidsTph:reconciledResiduals[0],cuTph:reconciledResiduals[1],znTph:reconciledResiduals[2]},
   method:'WEIGHTED_LEAST_SQUARES_FLOW_RECONCILIATION',
   assumptions:['فقط چهار دبی جرمی تعدیل می‌شوند.','عیارهای خوراک، کنسانتره‌ها و باطله ثابت و بدون عدم‌قطعیت فرض می‌شوند.','قیود فقط موازنه جامد خشک، Cu و Zn هستند.','کوواریانس اندازه‌گیری‌ها و عناصر دیگر در این نسخه لحاظ نشده‌اند.']
  };
 }
 root.SargazMassBalanceEngine=Object.freeze({reconcile});
})(window);
