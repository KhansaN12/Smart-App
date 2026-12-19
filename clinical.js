/* Patient-specific additions to the GlycoAtlas read-only FHIR R4 dashboard. */
const FINAL_STATUSES=new Set(['final','amended','corrected']);
const SNOMED='http://snomed.info/sct';
const CLINICAL_SERIES={
  renal:[
    {label:'Creatinine',codes:['38483-4','2160-0']},
    {label:'eGFR',codes:['33914-3','62238-1','48642-3','98979-8']},
    {label:'Urine Albumin/Creatinine Ratio',codes:['14959-1','9318-7']},
    {label:'Urea Nitrogen (BUN)',codes:['6299-2','3094-0']}
  ],
  lipid:[
    {label:'LDL Cholesterol',codes:['18262-6','13457-7','2089-1']},
    {label:'HDL Cholesterol',codes:['2085-9']},
    {label:'Total Cholesterol',codes:['2093-3']},
    {label:'Triglycerides',codes:['2571-8']}
  ],
  physical:[
    {label:'Weight',codes:['29463-7']},
    {label:'Height',codes:['8302-2']},
    {label:'BMI',codes:['39156-5']}
  ]
};
function prettyUnit(s){return ({'mm[Hg]':'mmHg','kg/m2':'kg/m²','mL/min/{1.73_m2}':'mL/min/1.73 m²'})[s]||s}
function availableText(kind){return state.loading[kind]?'Loading…':state.errors[kind]?'Unavailable':'Not Recorded'}
function latestNumeric(codes,unit=null){return state.labs.find(r=>codes.includes(r.code)&&validPoint(r)&&(!unit||prettyUnit(r.unit)===unit))}
function latestText(codes){return state.labs.find(r=>codes.includes(r.code)&&FINAL_STATUSES.has(r.status)&&dateValue(r.date)!==null&&r.raw&&r.raw!=='Not recorded')}
function rawTitle(r){return r?'Recorded value: '+r.raw+' · Observation/'+r.id:''}
function matchingPrior(rec){return state.labs.find(r=>rec&&r.code===rec.code&&r.unitKey===rec.unitKey&&validPoint(r)&&dateValue(r.date)<dateValue(rec.date))}
function summaryTable(id,defs){
  const host=$(id);host.replaceChildren();const table=el('table',undefined,'compact-table'),head=el('thead'),tr=el('tr');
  for(const txt of ['Measurement','Latest','Previous']){const th=el('th',txt);th.scope='col';tr.append(th)}head.append(tr);table.append(head);const body=el('tbody');
  for(const {label,codes} of defs){
    // Keep distinct eGFR unit series visible in the table rather than merging
    // indexed and non-indexed measurements. This does not affect chart options.
    const measures=label==='eGFR'?state.labs.filter(r=>codes.includes(r.code)&&validPoint(r)):[];
    const byUnit=new Map();for(const m of measures)if(!byUnit.has(m.unitKey))byUnit.set(m.unitKey,m);
    const entries=byUnit.size>1?[...byUnit.values()].map(r=>({r,label:label+' ('+prettyUnit(r.unit)+')'})):[{r:latestNumeric(codes),label}];
    for(const entry of entries){
    const r=entry.r,prior=matchingPrior(r),row=el('tr');td(row,entry.label);
    for(const x of [r,prior]){
      const cell=el('td');if(x){cell.append(el('strong',resultText(x)),el('span',dateDisplay(x.date),'muted'));cell.title=rawTitle(x)}else cell.append(missingValue(availableText('lab')));row.append(cell);
    }
    body.append(row);
    }
  }
  table.append(body);host.append(table);
}
function missingValue(label){
  const node=el('span',undefined,'status-unknown');node.append(glycoIcon(label==='Unavailable'?'alert':label==='Loading…'?'progress':'unknown'),document.createTextNode(label));return node;
}
function monitoringTable(host,headings,rows){
  host.replaceChildren();const table=el('table',undefined,'compact-table'),thead=el('thead'),tr=el('tr'),tbody=el('tbody');
  for(const label of headings){const th=el('th',label);th.scope='col';tr.append(th)}
  thead.append(tr);table.append(thead);
  for(const row of rows){const tr=el('tr');td(tr,row.label);const v=el('td');if(row.missing)v.append(missingValue(row.value));else{if(row.value==='Recorded'){const tag=el('span',undefined,'badge complete');tag.append(glycoIcon('check'),document.createTextNode('Recorded'));v.append(tag)}else v.append(el('strong',row.value));if(row.detail)v.append(el('span',row.detail,'muted'))}if(row.title)v.title=row.title;tr.append(v);td(tr,row.date||'—');tbody.append(tr)}
  table.append(tbody);host.append(table);
}
function bpPairs(){
  const pairs=new Map();
  for(const r of state.labs.filter(r=>r.kind==='bp'&&validPoint(r)&&prettyUnit(r.unit)==='mmHg')){
    const k=r.id+'|'+r.date;const pair=pairs.get(k)||{};pair[r.code==='8480-6'?'sys':'dia']=r;pairs.set(k,pair);
  }
  // A pair must be from the same Observation with the same effective date.
  return [...pairs.values()].filter(p=>p.sys&&p.dia).sort((a,b)=>sortDate(a.sys.date,b.sys.date)||String(a.sys.id).localeCompare(String(b.sys.id)));
}
function setOverviewMetric(valId,metaId,record,unit){
  const v=$(valId),m=$(metaId);v.replaceChildren();v.removeAttribute('title');v.classList.toggle('unavailable',!record);
  if(!record){v.textContent=availableText('lab');m.textContent=state.errors.lab?'Results could not be retrieved.':'';return}
  if(record.sys){v.append(document.createTextNode(Math.round(record.sys.num)+'/'+Math.round(record.dia.num)),el('span','mmHg','unit'));v.title=rawTitle(record.sys)+'; '+rawTitle(record.dia);m.textContent='Recorded '+dateDisplay(record.sys.date);v.title+=' · '+dateDisplay(record.sys.date)}
  else{v.append(document.createTextNode(formatNumber(record.num)),el('span',prettyUnit(unit||record.unit),'unit'));v.title=rawTitle(record);m.textContent='Recorded '+dateDisplay(record.date);v.title+=' · '+dateDisplay(record.date)}
}
function renderMonitoring(){
  setOverviewMetric('bpValue','bpMeta',bpPairs()[0]);
  setOverviewMetric('ldlValue','ldlMeta',latestNumeric(CLINICAL_SERIES.lipid[0].codes,'mg/dL'));
  summaryTable('renalSummary',CLINICAL_SERIES.renal);
  summaryTable('lipidSummary',CLINICAL_SERIES.lipid);
  const physical=CLINICAL_SERIES.physical.map(({label,codes})=>{const r=latestNumeric(codes);return {label,value:r?resultText(r):availableText('lab'),date:r?dateDisplay(r.date):'',missing:!r,title:rawTitle(r)}});
  const smoking=latestText(['72166-2']);physical.push({label:'Smoking Status',value:smoking?smoking.raw:availableText('lab'),date:smoking?dateDisplay(smoking.date):'',missing:!smoking});
  monitoringTable($('physicalSummary'),['Measurement','Latest Result','Date'],physical);
  drawMiniCharts();
}
function drawMiniCharts(){
  if(state.activeTab!=='glycemic')return;
  const bp=bpPairs().slice().reverse(),ldl=latestNumeric(CLINICAL_SERIES.lipid[0].codes,'mg/dL');
  // Do not combine LDL methods or units in a single trend.
  const ldlRows=ldl?state.labs.filter(r=>r.code===ldl.code&&r.unitKey===ldl.unitKey&&validPoint(r)).sort((a,b)=>dateValue(a.date)-dateValue(b.date)):[];
  drawMini('bp',[{rows:bp.map(p=>p.sys),color:'#176e75'},{rows:bp.map(p=>p.dia),color:'#245bd6',dash:[5,4]}],'Blood pressure; systolic and diastolic paired readings');
  drawMini('ldl',[{rows:ldlRows,color:'#176e75'}],'LDL cholesterol'+(ldl?' — '+ldl.label:''));
}
function drawMini(prefix,sets,description){
  const box=$(prefix+'Box'),empty=$(prefix+'Empty'),legend=$(prefix+'Legend'),c=$(prefix+'Chart');
  const rows=sets.flatMap(s=>s.rows);box.hidden=!rows.length;empty.hidden=!!rows.length;legend.hidden=!rows.length;
  empty.classList.toggle('error-state',!!state.errors.lab);
  if(!rows.length){empty.textContent=state.loading.lab?'Retrieving measurements…':state.errors.lab?'Unable to retrieve measurements.':'No matching finalized, dated measurements recorded.';return}
  const w=box.clientWidth,h=box.clientHeight;if(w<80||h<80)return;
  const dpr=Math.min(window.devicePixelRatio||1,2);c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);
  const ctx=c.getContext('2d');ctx.scale(dpr,dpr);ctx.clearRect(0,0,w,h);
  const values=rows.map(r=>r.num),max=Math.max(...values),min=Math.min(...values);
  // Include the full observed range with a zero baseline to avoid visual exaggeration.
  const lo=Math.min(0,min),step=niceStep(Math.max(max*1.08-lo,1),4);
  const lower=Math.floor(lo/step)*step,upper=Math.max(lower+step,Math.ceil(max*1.08/step)*step);
  const ticks=[];for(let i=0;i<=Math.round((upper-lower)/step);i++)ticks.push(lower+i*step);
  const dates=rows.map(r=>dateValue(r.date)),first=new Date(Math.min(...dates)).getUTCFullYear(),last=new Date(Math.max(...dates)).getUTCFullYear();
  const t0=Date.UTC(first,0,1),t1=Date.UTC(last+1,0,1),x0=55,x1=w-18,y0=18,y1=h-38;
  if(x1<=x0||y1<=y0)return;
  const xx=d=>x0+(d-t0)/(t1-t0)*(x1-x0),yy=v=>y1-(v-lower)/(upper-lower)*(y1-y0);
  ctx.font='14px system-ui';ctx.textAlign='right';ctx.textBaseline='middle';
  for(const t of ticks){const y=yy(t);ctx.strokeStyle='#e1e8f1';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x0,y);ctx.lineTo(x1,y);ctx.stroke();ctx.fillStyle='#53677e';ctx.fillText(formatNumber(t),x0-7,y)}
  ctx.textAlign='center';ctx.textBaseline='top';for(const year of yearTicks(first,last,x1-x0))ctx.fillText(String(year),Math.max(x0,Math.min(x1,xx(Date.UTC(year,0,1)))),y1+8);
  ctx.strokeStyle='#b8c6d5';ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x0,y1);ctx.lineTo(x1,y1);ctx.stroke();
  for(const s of sets){ctx.save();ctx.strokeStyle=s.color;ctx.lineWidth=2;ctx.setLineDash(s.dash||[]);ctx.beginPath();s.rows.forEach((r,i)=>{const x=xx(dateValue(r.date)),y=yy(r.num);i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.stroke();ctx.setLineDash([]);for(const r of s.rows){ctx.beginPath();ctx.arc(xx(dateValue(r.date)),yy(r.num),2.6,0,Math.PI*2);ctx.fillStyle=s.color;ctx.fill()}ctx.restore()}
  c.setAttribute('aria-label',description+', '+first+' to '+last+'. Detailed measurements are available in the recorded measurements table.');
}
function hasCode(concept,code,system){return concept?.coding?.some(c=>c.code===code&&(!system||c.system===system))}
function isDiabetesCode(code){
  return code?.coding?.some(c=>(c.system===SNOMED&&['44054006','73211009','46635009'].includes(c.code))||(/icd-10/i.test(c.system||'')&&/^E(?:08|09|10|11|13)(?:\.|$)/i.test(c.code)));
}
function conditionGroup(r){
  const label=concept(r.code)||'';
  if(/\bdiabetic\b.*\b(renal|kidney|neuropath|retinopath|nephropath|ulcer|angiopath|foot|cataract)/i.test(label)||/diabetes.*\b(with|due to)\b/i.test(label))return 'complication';
  if(isDiabetesCode(r.code)||/^(diabetes(?: mellitus)?|type [12] diabetes)(?:\s*(?:\(disorder\)|type [12]))?$/i.test(label))return 'diabetes';
  if(/\b(hypertension|hyperlipidemia|dyslipidemia|hypertriglyceridemia|hypercholesterolemia|chronic kidney disease|metabolic syndrome|obesity|prediabetes|hyperglycemia|coronary arter|ischemic heart|heart failure|stroke|myocardial infarction)\b/i.test(label))return 'comorbidity';
  return 'other';
}
const conditionHeadings={diabetes:'Diabetes Diagnosis',complication:'Recorded Diabetes Complications',comorbidity:'Relevant Comorbidities',other:'Other Conditions'};
function conditionDate(r){return r.onsetDateTime||r.onsetPeriod?.start||''}
function conditionStatus(r){return r.clinicalStatus?.coding?.[0]?.code||'unknown'}
function conditionItem(r){const li=el('li');const label=el('div');label.append(el('span',concept(r.code)||'Condition Not Recorded','result-name'),el('span','Onset: '+dateDisplay(conditionDate(r)),'muted'));li.append(label,statusBadge(conditionStatus(r)));return li}
function renderConditionOverview(){
  const groups=$('conditionGroups'),badge=$('diabetesBadge');groups.replaceChildren();
  if(state.loading.cond||state.errors.cond){groups.textContent=state.loading.cond?'Retrieving conditions…':'Conditions unavailable: '+state.errors.cond;return}
  const diagnosis=state.conditions.filter(r=>conditionGroup(r)==='diabetes'&&!['entered-in-error','refuted'].includes(r.verificationStatus?.coding?.[0]?.code)).sort((a,b)=>(dateValue(conditionDate(a))??Infinity)-(dateValue(conditionDate(b))??Infinity))[0];
  badge.hidden=!diagnosis;if(diagnosis)badge.textContent=conditionDate(diagnosis)?'Diabetes Recorded Since '+dateDisplay(conditionDate(diagnosis)).slice(0,4):'Diabetes Recorded';
  const choices=[['','All Conditions','list'],['diabetes','Diabetes Diagnosis','drop'],['complication','Diabetes Complications','cross'],['comorbidity','Relevant Comorbidities','heart'],['other','Other Conditions','folder']];
  for(const [key,label,icon] of choices){const button=el('button',undefined,'category-filter');button.type='button';button.setAttribute('aria-pressed',String($('condGroup').value===key));button.setAttribute('aria-controls','condRows');const top=el('span',undefined,'category-top');top.append(glycoIcon(icon),document.createTextNode(label));const n=state.conditions.filter(r=>!key||conditionGroup(r)===key).length;button.append(top,el('strong',String(n)));
    button.onclick=()=>{$('condGroup').value=key;for(const b of groups.children)b.setAttribute('aria-pressed',String(b===button));state.pages.cond=1;renderTables()};
    groups.append(button);
  }
}
function referenceID(value,type){return String(value||'').match(new RegExp('(?:^|/)'+type+'/([A-Za-z0-9.-]{1,64})(?:/_history/[^/]+)?$'))?.[1]||''}
function medGroup(r){const linked=(r.reasonReference||[]).some(ref=>state.conditions.some(c=>c.id===referenceID(ref.reference,'Condition')&&conditionGroup(c)==='diabetes'&&!['entered-in-error','refuted'].includes(c.verificationStatus?.coding?.[0]?.code)));return linked||(r.reasonCode||[]).some(isDiabetesCode)?'diabetes':'other'}
function isDiabetesPlan(r){return (r.category||[]).some(c=>hasCode(c,'698360004',SNOMED)||/^diabetes self[- ]management plan$/i.test(concept(c)))}
function planName(p){const original=p.title||(p.category||[]).map(concept).filter(Boolean).join('; ')||'Care Plan';return /^diabetes self[- ]management plan$/i.test(original)?'Diabetes Self-Management Plan':original}
function goalProgress(g){return g.achievementStatus?.coding?.[0]?.code||''}
function goalItem(g,ref){
  const item=el('div',undefined,'plan-item'),box=el('div');
  box.append(el('div',g?concept(g.description)||'Goal Description Not Recorded':ref.display||'Linked Goal Not Available','result-name'));
  const badges=el('div',undefined,'goal-statuses'),progress=g?goalProgress(g):'';
  if(g&&g.lifecycleStatus&&progress)box.append(el('span','Lifecycle: '+titlecase(g.lifecycleStatus.replace(/-/g,' ')),'muted'));
  if(progress)badges.append(statusBadge(progress));
  else if(g&&g.lifecycleStatus){badges.append(el('span','Lifecycle','status-label'),statusBadge(g.lifecycleStatus))}
  else badges.append(statusBadge('unknown'));
  item.append(box,badges);return item;
}
function renderManagement(){
  const cards=$('carePlanCards');cards.replaceChildren();
  const plans=state.plans.filter(isDiabetesPlan).sort((a,b)=>Number(b.status==='active')-Number(a.status==='active')||sortDate(a.period?.start,b.period?.start));
  if(state.loading.plan||state.errors.plan){cards.append(el('p',state.loading.plan?'Retrieving care plans…':'Care plans unavailable: '+state.errors.plan,'subtle'))}
  else if(!plans.length)cards.append(el('div','No diabetes self-management plan returned for this patient.','empty-state'));
  else for(const p of plans){
    const card=el('article',undefined,'plan-card'),heading=el('div',undefined,'plan-heading'),title=el('div');
    title.append(iconHeading('h3',planName(p),'plan'));heading.append(title);card.append(heading);
    const grid=el('div',undefined,'plan-grid'),activities=el('div'),goals=el('div');
    activities.append(iconHeading('h3','Recorded Activities','list'));const acts=el('div',undefined,'plan-list');
    for(const a of p.activity||[]){const d=a.detail,entry=el('div',undefined,'plan-item'),detail=el('div');detail.append(el('div',concept(d?.code)||d?.description||a.reference?.display||'Linked activity (details not recorded)','result-name'));if(d?.description&&d.description!==concept(d?.code))detail.append(el('span',d.description,'muted'));entry.append(detail,statusBadge(d?.status||'unknown'));acts.append(entry)}
    if(!acts.children.length)acts.append(el('p','No activities recorded.','subtle'));activities.append(acts);
    goals.append(iconHeading('h3','Recorded Goals','target'));const gs=el('div',undefined,'plan-list');
    if(state.loading.goal)gs.append(el('p','Retrieving linked goals…','subtle'));else if(state.errors.goal)gs.append(el('p','Goal records unavailable: '+state.errors.goal,'subtle'));
    else for(const ref of p.goal||[]){const g=state.goals.find(r=>r.id===referenceID(ref.reference,'Goal'));gs.append(goalItem(g,ref))}
    if(!gs.children.length)gs.append(el('p','No linked goals recorded.','subtle'));goals.append(gs);grid.append(activities,goals);card.append(grid);cards.append(card);
  }
}

function examMatches(r,kind){
  const label=concept(r.code);
  if(kind==='foot')return hasCode(r.code,'2028F','http://www.ama-assn.org/go/cpt')||/\b(?:diabetic\s+)?foot\s+(?:exam(?:ination)?|screening|assessment)\b/i.test(label);
  return /\b(?:diabetic\s+(?:eye|retinal)\s+(?:exam(?:ination)?|screening)|dilated\s+(?:eye|retinal)\s+(?:exam(?:ination)?|screening)|retinal\s+(?:exam(?:ination)?|screening))\b/i.test(label);
}
function examDate(r){return r.performedDateTime||r.performedPeriod?.start||r.effectiveDateTime||r.effectivePeriod?.start||''}
function latestPreventiveExam(kind){
  const procedures=state.procedures.filter(r=>r.status==='completed'&&examMatches(r,kind));
  const observations=(state.rawObservations||[]).filter(r=>FINAL_STATUSES.has(r.status)&&examMatches(r,kind)&&!r.dataAbsentReason&&(r.valueBoolean===true||typeof r.valueQuantity?.value==='number'||/^(performed|completed|normal|abnormal)$/i.test(concept(r.valueCodeableConcept)||r.valueString||'')));
  return [...procedures,...observations].sort((a,b)=>sortDate(examDate(a),examDate(b)))[0];
}
function vaccineMatch(r,type){
  const c=r.vaccineCode,label=concept(c);
  return type==='flu'?((c?.coding||[]).some(x=>x.system==='http://hl7.org/fhir/sid/cvx'&&['140','141','150'].includes(x.code))||/\binfluenza\b/i.test(label)&&!/haemophilus/i.test(label)):
  ((c?.coding||[]).some(x=>x.system==='http://hl7.org/fhir/sid/cvx'&&['33','100','133','215','216'].includes(x.code))||/pneumococcal|pneumococcus/i.test(label));
}
function renderPreventive(){
  const rows=[];
  for(const [kind,label] of [['eye','Diabetic Eye Exam'],['foot','Diabetic Foot Exam']]){
    const r=latestPreventiveExam(kind);const pending=state.loading.procedure||state.loading.lab,failed=state.errors.procedure||state.errors.lab;
    rows.push({label,value:r?'Recorded':pending?'Loading…':failed?'Unavailable':'Not Recorded',date:r?(examDate(r)?dateDisplay(examDate(r)):'Date Not Recorded'):'',missing:!r,detail:r?concept(r.code):''});
  }
  for(const [kind,label] of [['flu','Influenza Vaccine'],['pneumo','Pneumococcal Vaccine']]){
    const r=state.immunizations.filter(r=>r.status==='completed'&&vaccineMatch(r,kind)).sort((a,b)=>sortDate(a.occurrenceDateTime,b.occurrenceDateTime))[0];
    rows.push({label,value:r?'Recorded':availableText('immunization'),date:r?(r.occurrenceDateTime?dateDisplay(r.occurrenceDateTime):r.occurrenceString||'Date Not Recorded'):'',missing:!r,detail:r?concept(r.vaccineCode):''});
  }
  monitoringTable($('preventiveSummary'),['Preventive Care','Status','Last Recorded'],rows);
}
