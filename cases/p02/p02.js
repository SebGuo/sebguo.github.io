'use strict';
(()=>{
// Catalogue prices in US cents. Last item is the two-tool kit.
const products = ['Resume','Interview','CaseForge','Search Passport','Stress Test','Growth Autopsy','Exchange','Career Kit'];
const prices = [1499,1099,1499,1999,2499,1999,1999,1999];
const header = 'channel,variant,impressions,visits,demos,clicks,resume,interview,caseforge,search,stress,growth,exchange,kit,refunds_cents,fees_cents,spend_cents';
// Deliberately fictional paired cohorts for the worked example.
const example = header + '\n' + [
  'GitHub,A,14500,880,352,118,3,1,2,1,2,4,2,1,1499,1490,2500',
  'GitHub,B,14800,920,442,144,3,2,1,1,3,5,4,3,0,2040,2500',
  'Search,A,31000,1400,420,102,4,2,0,2,0,3,1,1,0,1180,5600',
  'Search,B,32600,1500,600,155,4,2,1,2,1,3,2,2,1099,1510,5800',
  'Directories,A,8750,450,225,96,1,0,3,2,3,1,1,1,0,1220,1700',
  'Directories,B,8100,420,250,104,2,0,3,1,2,2,1,3,0,1320,1500'
].join('\n');
const $ = id => document.getElementById(id);
const fmt = n => n.toLocaleString('en-US');
const usd = cents => (cents/100).toLocaleString('en-US',{style:'currency',currency:'USD'});
const rate = (n,d) => d ? (100*n/d).toFixed(2)+'%' : '—';
const sum = nums => nums.reduce((a,b)=>a+b,0);
function parse(text) {
  const lines = text.replace(/^\uFEFF/,'').trim().split(/\r?\n/);
  if (lines.shift()!==header || lines.length<1 || lines.length>100) throw Error('Use the exact example header and 1–100 rows.');
  const seen = new Set();
  return lines.map((line,i)=>{
    const [channel,arm,...cells]=line.split(',');
    const stop = msg => {throw Error('Row '+(i+2)+': '+msg);};
    if (!/^[A-Za-z][A-Za-z0-9 -]{0,29}$/.test(channel) || channel.trim()!==channel || !/^[AB]$/.test(arm)) stop('Check channel name and variant.');
    const key=channel.toLowerCase()+'/'+arm;
    if (seen.has(key)) stop('Duplicate channel and variant.');
    seen.add(key);
    if(cells.length!==15 || cells.some(c=>!/^\d{1,10}$/.test(c))) stop('Use a whole non-negative number for each count or amount.');
    const v=cells.map(Number),items=v.slice(4,12),orders=sum(items);
    const gross=sum(items.map((x,j)=>x*prices[j]));
    if (v[0]<v[1] || v[1]<v[2] || v[2]<v[3] || v[3]<orders) stop('Check stage counts from impressions through orders.');
    if(v[12]>gross) stop('Refunds exceed gross sales.');
    return {channel,arm,v,line,items,orders,gross,net:gross-v[12]-v[13]};
  });
}
function totals(rows) {
  const col=k=>sum(rows.map(r=>r.v[k]));
  const orders=sum(rows.map(r=>r.orders)), gross=sum(rows.map(r=>r.gross)), net=sum(rows.map(r=>r.net)), visits=col(1);
  return {visits, impressions:col(0),demos:col(2),clicks:col(3),orders,gross,net,spend:col(14),fees:col(13),refund:col(12),
    items:products.map((_,j)=>col(j+4)), per:visits?net/visits:null};
}
let rows=parse(example), active=[], userData=false;
function dom(tag,txt,cls=''){
  const node=document.createElement(tag);node.textContent=txt;node.className=cls;return node;
}
function stat(label,value,note){
  let box=dom('div','');box.append(dom('span',label),dom('strong',value),dom('small',note));return box;
}
function bar(label,value,width,highlight=false){
  const line=dom('div','',highlight?'barline marked':'barline');
  const rail=dom('div','','rail'), fill=dom('i','');
  fill.style.width=Math.max(0,Math.min(100,width))+'%';rail.append(fill);
  line.append(dom('span',label),dom('b',value),rail);return line;
}
function channels(){
  $('channel').replaceChildren(new Option('All channels',''));
  for(const name of new Set(rows.map(r=>r.channel))) $('channel').add(new Option(name,name));
  $('variant').value='';render();
}
function render(){
  const channel=$('channel').value,arm=$('variant').value;
  const bySource=rows.filter(r=>!channel||r.channel===channel);
  const byArm=rows.filter(r=>!arm||r.arm===arm);
  active=bySource.filter(r=>!arm||r.arm===arm);
  const t=totals(active);
  $('source').textContent=userData?'Local CSV':'Illustrative data';
  $('disclosure').textContent=userData?'Calculated in this tab from your aggregate counts and the catalogue prices. Reset to clear these figures.':'This example uses published prices and fictional traffic, orders and fees. It shows how I would assess demand. No sales results are reported here.';
  const group=[...new Set(byArm.map(r=>r.channel))].map(name=>({name,...totals(byArm.filter(r=>r.channel===name))})).sort((a,b)=>(b.per??-Infinity)-(a.per??-Infinity));
  const lead=group[0], scope=userData?'In this file':'In this example';
  const tied=lead&&group.length>1&&lead.per===group[1].per;
  $('insight').textContent= !active.length?'No rows for this selection. Choose a different channel or placement.':!t.visits?'No visits recorded for this selection.':
    channel||group.length<2||tied?scope+', '+(channel||'the selected traffic')+' returned '+usd(t.per)+' per visit after refunds and fees.':
    scope+', '+lead.name+' led at '+usd(lead.per)+' per visit from '+fmt(lead.visits)+' visits. Compare order counts before shifting spend.';
  $('stats').replaceChildren(
    stat('Visits',fmt(t.visits),rate(t.visits,t.impressions)+' click-through'),
    stat('Orders',fmt(t.orders),rate(t.orders,t.visits)+' purchase conversion'),
    stat('Gross sales',usd(t.gross), (t.orders?usd(t.gross/t.orders):'—')+' per order'),
    stat('Net receipts',usd(t.net),usd(t.net-t.spend)+' after spend'));
  $('funnel').replaceChildren(...[['Visits',t.visits],['Used a demo',t.demos],['Clicked a product',t.clicks],['Placed an order',t.orders]].map(([label,n])=>bar(label,fmt(n)+' · '+rate(n,t.visits),t.visits?100*n/t.visits:0)));
  $('rates').textContent=fmt(t.impressions)+' impressions. '+usd(t.refund)+' refunded, '+usd(t.fees)+' in fees and '+usd(t.spend)+' in acquisition spend.';
  const peak=Math.max(1,...group.map(x=>Math.abs(x.per||0)));
  $('distribution').replaceChildren(...group.map(x=>bar(x.name,x.per===null?'—':usd(x.per)+' · '+fmt(x.orders)+' orders',100*(x.per||0)/peak,x.name===channel)));
  if(!group.length)$('distribution').textContent='No rows in this variant.';
  const ab=['A','B'].map(v=>totals(bySource.filter(r=>r.arm===v)));
  const [a,b]=ab;const maxRate=Math.max(0.00001,...ab.map(x=>x.orders/(x.visits||1)));
  $('ab').replaceChildren(...ab.map((r,j)=>bar(j?'B · Above':'A · Below',fmt(r.orders)+' / '+fmt(r.visits)+' · '+rate(r.orders,r.visits),100*r.orders/(r.visits||1)/maxRate,arm===(j?'B':'A'))));
  const delta=a.visits&&b.visits?100*(b.orders/b.visits-a.orders/a.visits):null;
  $('lift').textContent=delta===null?'Both variants need visits.':(delta>0?'+':'')+delta.toFixed(2)+' percentage points. Relative lift '+(a.orders?rate(b.orders/b.visits-a.orders/a.visits,a.orders/a.visits):'—')+'. Both variants shown for this channel. No significance claim.';
  $('mix').replaceChildren(...t.items.map((n,j)=>[n,j]).filter(([n])=>n).sort((a,b)=>b[0]-a[0]).map(([n,j])=>bar(products[j],fmt(n)+' · '+usd(n*prices[j]),100*n/t.orders)));
  if(!t.orders)$('mix').textContent='No orders in this selection.';
  $('bundle').textContent='Bundle share of orders: '+rate(t.items[7],t.orders)+'. Each bar shows order share. Values show units and gross sales.';
  $('export').disabled=!active.length;
}
function download(name,data){
  const a=dom('a','');a.href=URL.createObjectURL(new Blob([data+'\n'],{type:'text/csv;charset=utf-8'}));
  a.download=name+'.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
function priceChange(){
  const price=Number($('price').value), required=Math.ceil(259800/price);
  $('money').textContent=usd(price);$('pairs').textContent=fmt(required)+' orders';
  $('required').textContent=(required-100)+' extra orders to match $2,598 in gross revenue.';
  $('price').setAttribute('aria-valuetext',usd(price));
}
let revision=0;
$('upload').addEventListener('change',async e=>{
  const file=e.target.files[0];if(!file)return;
  const local=++revision;e.target.value='';
  try{
    if(file.size>65536)throw Error('Use a CSV of 64 KB or less.');
    const batch=parse(await file.text());if(local!==revision)return;
    const names=[...new Set(batch.map(r=>r.channel))];
    if(names.length!==new Set(names.map(x=>x.toLowerCase())).size)throw Error('Use the same capitalisation for every channel.');
    rows=batch;userData=true;channels();$('fileStatus').textContent='Loaded '+batch.length+' rows locally.';
  }catch(err){if(local===revision)$('fileStatus').textContent='File rejected. '+err.message+' Previous data retained.';}
});
for(const k of ['channel','variant']) $(k).addEventListener('change',render);
$('template').onclick=()=>download('example-commercial-inputs',example);
$('export').onclick=()=>download(userData?'local-selection':'example-selection',[header,...active.map(r=>r.line)].join('\n'));
$('reset').onclick=()=>{revision++;rows=parse(example);userData=false;channels();$('fileStatus').textContent='';$('restore').click();};
$('price').oninput=priceChange;$('restore').onclick=()=>{$('price').value='1999';priceChange();};
channels();priceChange();$('panel').hidden=false;
})();
