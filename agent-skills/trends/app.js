'use strict';
const $=id=>document.getElementById(id);
const make=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;return el};
const num=n=>n==null?'—':n.toLocaleString('en-GB');
const keys=['installs','rank','best','mentions','citations'];
let audit,original,report,reference=false;
function link(td,label,url){
  const a=make('a',label);a.href=url;td.append(a);
}
function filter(){
  const q=$('filter').value.toLowerCase().trim();
  const group=$('group').value;
  const rows=audit.rows.filter(r=>(!group||group===r.collection)&&(r.name+' '+r.title).toLowerCase().includes(q));
  $('found').textContent=rows.length+' of '+audit.rows.length+' skills';
  $('results').replaceChildren();
  for(const row of rows){
    const tr=$('results').insertRow();
    link(tr.insertCell(),row.name,'https://github.com/SebGuo/'+row.collection+'/blob/main/skills/'+row.name+'/SKILL.md');
    tr.insertCell().textContent=row.title;
    for(const k of ['single','bundle'])link(tr.insertCell(),row[k].state==='unavailable'?'Unavailable':'Listed',row[k].url);
    link(tr.insertCell(),row.search.matched?'Matched':'No match',row.search.url);
  }
}
function draw(){
  const row=report.rows[Number($('pick').value)];
  const m=$('metric').value, points=row.series, dates=report.dates;
  const values=points.map(p=>p[m]), max=Math.max(1,...values.filter(x=>x!=null));
  const table=document.querySelector('#numbers tbody');
  table.replaceChildren();$('plot').replaceChildren();
  $('range').textContent=dates[0]+' → '+dates.at(-1)+' · UTC';
  const empty=values.every(v=>v==null);
  if(empty)$('plot').append(make('p',m==='citations'?'No verified AI answer sample for this selection.':'No observation in these snapshots. Choose Reference skills to see measured changes.'));
  points.forEach((p,i)=>{
    const tr=table.insertRow();tr.insertCell().textContent=dates[i];
    for(const key of keys)tr.insertCell().textContent=num(p[key])+(key==='citations'&&p.answers?' / '+p.answers:'');
    if(empty)return;
    const bar=make('div','');bar.className='bar';
    const fill=make('i','');fill.style.width=(values[i]||0)/max*100+'%';
    const track=make('div','');track.append(fill);
    bar.append(make('span',dates[i]),track,make('b',num(values[i])));$('plot').append(bar);
  });
  const a=points[0],b=points.at(-1);
  const delta=a[m]==null||b[m]==null||(m==='citations'&&(a.panel!==b.panel||a.answers!==b.answers))?null:b[m]-a[m];
  $('change').textContent=delta==null?'Change unavailable':('Change from first to last observation  '+(delta>0?'+':'')+num(delta)+(['rank','best'].includes(m)?' · lower is better':''));
}
function pick(ref){
  reference=ref;$('pick').replaceChildren();
  $('ref').disabled=!report.rows.some(r=>r.group==='Reference');
  $('own').setAttribute('aria-pressed',String(!ref));$('ref').setAttribute('aria-pressed',String(ref));
  report.rows.forEach((row,i)=>{if((row.group==='Reference')===ref)$('pick').add(new Option(row.key,i))});
  draw();
}
function load(data){
  if(!Array.isArray(data.dates)||data.dates.length<2||data.dates.length>366||
     !data.dates.every((d,i)=>/^\d{4}-\d\d-\d\d$/.test(d)&&(!i||d>data.dates[i-1]))||
     !Array.isArray(data.rows)||!data.rows.some(r=>r.group!=='Reference')||
     !data.rows.every(r=>typeof r.key==='string'&&Array.isArray(r.series)&&r.series.length===data.dates.length&&
       r.series.every(p=>keys.every(k=>p[k]===null||Number.isSafeInteger(p[k])&&p[k]>=0)&&
       (p.citations===null||typeof p.panel==='string'&&p.panel.trim()&&Number.isSafeInteger(p.answers)&&p.answers>0&&p.citations<=p.answers))))throw Error('Invalid comparison file');
  report=data;$('restore').hidden=data===original;$('note').textContent=data===original?'':'Local comparison loaded. The public directory audit remains unchanged.';
  pick(false);
}
async function get(name){
 const r=await fetch(name+'.json');if(!r.ok)throw Error('Data unavailable');return r.json();
}
async function start(){
  [audit,original]=await Promise.all([get('audit'),get('report')]);
  const counts=new Map(audit.rows.map(r=>[r.collection,r.title]));
  const direct=audit.rows.filter(r=>r.single.state==='listed'||r.bundle.state==='listed').length;
  const refs=Object.values(audit.references).reduce((a,r)=>a+r.results,0);
  for(const [n,label] of [[audit.rows.length,'Unique skills'],[counts.size,'Collections'],[direct+' / '+audit.rows.length,'Listed on skills.sh'],[refs,'External GitHub hits']]){
    const cell=make('div','');cell.append(make('b',n),make('span',label));$('stats').append(cell);
  }
  $('scope').textContent='Public audit · '+audit.date+' UTC · Two listing paths per skill and one name search. Counts show observed matches only.';
  $('auditdate').textContent='Checked '+audit.date+' · Open a result to inspect the current destination.';
  for(const [id,title] of counts)$('group').add(new Option(title,id));
  $('filter').oninput=$('group').onchange=filter;
  $('own').onclick=()=>pick(false);$('ref').onclick=()=>pick(true);
  $('pick').onchange=$('metric').onchange=draw;
  $('restore').onclick=()=>load(original);
  $('file').onchange=async e=>{
    const f=e.target.files[0];if(!f)return;
    try{if(f.size>8000000)throw Error();load(JSON.parse(await f.text()))}
    catch{$('note').textContent='Could not open this report. Use the JSON output from Skill Trends (up to 8 MB).'}
    finally{e.target.value=''}
  };
  filter();load(original);
}
start().catch(()=>{$('note').textContent='Data unavailable. Reload or check the source files.'});
