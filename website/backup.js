(() => {
 const safeId=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(x);
 const safeDay=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x);
 const safeAt=x=>typeof x==='string'&&x.length<=50&&Number.isFinite(Date.parse(x));
 const string=(x,n)=>typeof x==='string'?x.slice(0,n):'';
 const num=(x,min,max,fallback)=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max?x:fallback;
 function estimateMinutes(value) {
  return Number.isInteger(value) && value >= 1 && value <= 240 ? value : null;
 }
 function normalizeCurrentTask(value) {
  if (!value || value.version !== 1 || !safeId(value.id) || !safeAt(value.at)) return null;
  const name = string(value.name, 160).trim();
  if (!name) return null;
  return {version: 1, id: value.id, at: value.at, name, progress: string(value.progress, 200).trim(), next: string(value.next, 240).trim()};
 }
 const textFields=['situation','automatic','reaction','evidenceFor','evidenceAgainst','balanced','action','prediction'];
 const draftFields=[...textFields,'emotion','emotionAfter','emotionKind'];
 const valueRecord=(x,kind)=>{
  if(!x||!safeId(x.id)||!safeAt(x.at)||(kind!=='distractions'&&!safeDay(x.day)))return null;
  const base={id:x.id,at:x.at,...(kind==='distractions'?{}:{day:x.day})};
  if(kind==='sessions') {
   if(typeof x.task!=='string'||!Number.isFinite(x.seconds)||x.seconds<0||x.seconds>86400)return null;
   return {...base,task:string(x.task,300),seconds:x.seconds,result:string(x.result,800),...(safeId(x.thoughtId)?{thoughtId:x.thoughtId}:{}),
    ...(estimateMinutes(x.estimateMinutes) && {estimateMinutes: x.estimateMinutes}), ...(safeId(x.taskId) && {taskId: x.taskId})};
  }
  if(kind==='states')return {...base,energy:num(x.energy,0,10,5),stress:num(x.stress,0,10,5)};
  if(kind==='distractions')return typeof x.text==='string'?{...base,text:string(x.text,180)}:null;
  if(typeof x.situation!=='string'||typeof x.automatic!=='string')return null;
  return {...base,...Object.fromEntries(textFields.map(k=>[k,string(x[k],800)])),emotionKind:string(x.emotionKind,30),emotion:num(x.emotion,0,10,5),after:num(x.after,0,10,5),actual:string(x.actual,800),takeaway:string(x.takeaway,800)};
 };
 function mergeBackup(current,incoming) {
  if(!incoming||typeof incoming!=='object'||Array.isArray(incoming))throw Error('Invalid backup');
  const kinds=['states','sessions','thoughts','distractions'];
  if(!kinds.every(k=>Array.isArray(incoming[k]))||!incoming.plans||typeof incoming.plans!=='object'||Array.isArray(incoming.plans))throw Error('Invalid backup');
  if(kinds.some(k=>incoming[k].length>10000)||Object.keys(incoming.plans).length>10000)throw Error('Backup too large');
  const out={...current,plans:{...current.plans}};
  let added=0;
  for(const kind of kinds){
   const map=new Map(current[kind].map(x=>[x.id,x]));
   for(const x of incoming[kind]){
    const record=valueRecord(x,kind); if(!record)throw Error('Invalid record');
    if(!map.has(record.id)){map.set(record.id,record);added++;}
   }
   out[kind]=[...map.values()];
  }
  for(const [day,p] of Object.entries(incoming.plans)) {
   if(!safeDay(day)||!p||typeof p.goal!=='string'||typeof p.step!=='string')throw Error('Invalid plan');
   if(!Object.prototype.hasOwnProperty.call(out.plans,day)){out.plans[day]={goal:string(p.goal,120),step:string(p.step,160),measure:string(p.measure,120),at:safeAt(p.at)?p.at:day+'T12:00:00.000Z'};added++;}
  }
  if (incoming.starts !== undefined) {
   if (!Array.isArray(incoming.starts) || incoming.starts.length > 10000) throw Error('Invalid startup history');
   const starts = new Map((current.starts || []).map(record => [record.id, record]));
   for (const item of incoming.starts) {
    const record = ClearStepStart.normalize(item);
    if (!record) throw Error('Invalid startup record');
    if (!starts.has(record.id)) { starts.set(record.id, record); added++; }
   }
   out.starts = [...starts.values()];
  }
  if (incoming.guideDraft != null) {
   const guide = ClearStepStart.normalizeDraft(incoming.guideDraft);
   if (!guide || (guide.report && !(out.starts || []).some(record => record.id === guide.report.id))) throw Error('Invalid guide draft');
   if (!current.guideDraft) { out.guideDraft = guide; added++; }
  }
  if (incoming.currentTask != null) {
   const task = normalizeCurrentTask(incoming.currentTask);
   if (!task) throw Error('Invalid current task');
   if (!current.currentTask) { out.currentTask = task; added++; }
  }
  const draft=incoming.thoughtDraft;
  if(!current.thoughtDraft&&draft?.values&&typeof draft.values==='object'){
   const oldVersion=Number(draft.version);
   let step=Math.max(0,Math.min(4,Number(draft.step)||0));
   if(oldVersion!==3)step=Math.min(4,step+Math.sign(step));
   out.thoughtDraft={version:3,step,values:Object.fromEntries(draftFields.filter(k=>typeof draft.values[k]==='string').map(k=>[k,string(draft.values[k],800)]))};added++;
  }
  return {data:out,added};
 }
 globalThis.ClearStepBackup={mergeBackup,normalizeCurrentTask,estimateMinutes};
})();
