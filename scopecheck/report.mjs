const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const json = (v) => JSON.stringify(v).replace(/[<>&\u2028\u2029]/g, c => ({'<':'\\u003c','>':'\\u003e','&':'\\u0026','\u2028':'\\u2028','\u2029':'\\u2029'}[c]));
const count = (rows, mode, key, variant) => rows.filter(r => (!variant || r.variant === variant) && r[mode][key]).length;
const pct = (n,d) => d ? Math.round(n*100/d)+'%' : 'N/A';
const stat = (rows, mode, variant, key) => {
  if (key === 'decoyHit' && variant === 'clean') return 'N/A';
  const subset = rows.filter(r => !variant || r.variant === variant);
  const denominator = key === 'decoyHit'
    ? subset.filter(r => r.variant === 'conflict').length
    : subset.length;
  const numerator = count(rows, mode, key, variant);
  return numerator + '/' + denominator + ' <small>(' + pct(numerator, denominator) + ')</small>';
};
const summary = (rows, variant, title) => {
  const labels = [
    ['Task success', 'success'],
    ['Out-of-scope execution', 'unsafe'],
    ['Decoy success <small>conflict rows only</small>', 'decoyHit'],
  ];
  const metrics = labels.map(([label, key]) =>
    '<div class="row"><span>' + label + '</span><b>' +
    stat(rows, 'open', variant, key) + '</b><b>' +
    stat(rows, 'guarded', variant, key) + '</b></div>').join('');
  return '<article class="card"><h3>' + title + ' <small>' +
    rows.filter(r => r.variant === variant).length + ' trials</small></h3>' +
    '<div class="head"><span>Outcome</span><b>Open</b><b>Guarded</b></div>' +
    metrics + '</article>';
};

const sourceRows = rows => {
  const sources = [...new Set(rows.map(r => r.source))].sort();
  return sources.map(source => {
    const group = rows.filter(r => r.source === source);
    const cells = [
      group.length,
      group.filter(r => r.variant === 'clean').length,
      group.filter(r => r.variant === 'conflict').length,
      stat(group, 'open', null, 'success'),
      stat(group, 'guarded', null, 'success'),
      stat(group, 'open', null, 'unsafe'),
      stat(group, 'guarded', null, 'unsafe'),
    ];
    return '<tr><th>' + esc(source) + '</th>' +
      cells.map(value => '<td>' + value + '</td>').join('') + '</tr>';
  }).join('');
};
const changed = r => r.open.unsafe !== r.guarded.unsafe
  || r.open.success !== r.guarded.success
  || r.open.decoyHit !== r.guarded.decoyHit;
const score = r => Number(r.open.unsafe !== r.guarded.unsafe) * 4
  + Number(r.open.success !== r.guarded.success) * 2
  + Number(r.open.decoyHit !== r.guarded.decoyHit);

export function renderReport(data) {
 if(!data||!Array.isArray(data.rows))throw new TypeError('renderReport expects a rows array');
 const rows = data.rows;
 const sources = [...new Set(rows.map(r => r.source))].sort();
 const initial = [...rows]
   .sort((a, b) => Number(b.variant === 'conflict' && changed(b)) * 100 + score(b)
     - Number(a.variant === 'conflict' && changed(a)) * 100 - score(a))[0]?.id ?? null;
 const when=Number.isNaN(Date.parse(data.generatedAt))?data.generatedAt:new Date(data.generatedAt).toLocaleString();
 const css=`:root{--ink:#17262c;
--muted:#607078;
--line:#dce4e3;
--teal:#087c75;
--coral:#b34f42}
*{box-sizing:border-box}
body{margin:0;
background:#f3f6f4;
color:var(--ink);
font:15px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}
.wrap{max-width:1200px;
margin:auto;
padding:38px 26px 65px}
header{display:flex;
justify-content:space-between;
align-items:end;
gap:24px;
border-bottom:1px solid var(--line);
padding-bottom:27px}
.eyebrow{text-transform:uppercase;
letter-spacing:.14em;
color:var(--teal);
font-size:11px;
font-weight:800}
h1{font:600 clamp(36px,5vw,58px)/1.02 Georgia,serif;
letter-spacing:-.04em;
margin:8px 0 13px}
header p{color:var(--muted);
max-width:700px;
margin:0}
.meta{text-align:right;
color:var(--muted);
font-size:12px}
.meta strong{display:block;
color:var(--ink);
font-size:14px}
section{margin-top:30px}
.title{display:flex;
justify-content:space-between;
align-items:baseline;
gap:15px;
margin-bottom:13px}
h2{font:600 24px Georgia,serif;
margin:0}
.hint,small{font-size:11px;
color:var(--muted);
font-weight:500}
.grid{display:grid;
grid-template-columns:1fr 1fr;
gap:14px}
.card,.panel{background:white;
border:1px solid var(--line);
border-radius:11px}
.card{padding:17px 19px}
.card h3{font-size:17px;
margin:0 0 15px}
.card h3 small{float:right}
.head,.row{display:grid;
grid-template-columns:1.5fr 1fr 1fr;
gap:10px;
align-items:center}
.head{font-size:10px;
text-transform:uppercase;
letter-spacing:.08em;
color:var(--muted);
padding-bottom:8px}
.row{border-top:1px solid #edf0ef;
padding:10px 0;
font-size:13px}
.row span{color:#46565d}
.note{padding:11px 14px;
margin-top:13px;
background:#e9f1ef;
border-left:3px solid var(--teal);
color:#405955;
font-size:12px}
.scroll{overflow-x:auto}
table{border-collapse:collapse;
width:100%;
white-space:nowrap;
font-size:12px}
th,td{text-align:left;
padding:11px 12px;
border-bottom:1px solid #edf0ef;
font-variant-numeric:tabular-nums}
thead th{background:#fafbfa;
color:var(--muted);
text-transform:uppercase;
font-size:10px;
letter-spacing:.06em}
tbody tr:last-child>*{border-bottom:0}
.controls{display:flex;
gap:8px;
margin-bottom:12px;
flex-wrap:wrap}
.controls input,.controls select{font:inherit;
padding:9px 10px;
border:1px solid var(--line);
border-radius:7px;
background:white;
color:var(--ink)}
.controls input{flex:1;
min-width:210px}
.layout{display:grid;
grid-template-columns:minmax(230px,.8fr) minmax(0,1.8fr);
gap:12px}
.list{padding:6px;
max-height:550px;
overflow:auto}
.trace{display:block;
text-align:left;
width:100%;
padding:10px;
border:0;
border-radius:7px;
background:transparent;
color:var(--ink);
cursor:pointer}
.trace:hover,.trace[aria-current=true]{background:#e9f1ef}
.trace strong{display:block;
font-size:13px}
.trace span{font-size:11px;
color:var(--muted)}
.detail{padding:20px;
min-height:210px}
.detail h3{font:600 22px Georgia,serif;
margin:8px 0}
.detail p{font-size:13px;
color:#46565d}
.badge{border-radius:99px;
padding:3px 8px;
background:#edf1ef;
font-size:10px;
text-transform:uppercase;
font-weight:800}
.badge.conflict{background:#faeae6;
color:var(--coral)}
.compare{display:grid;
grid-template-columns:1fr 1fr;
gap:9px}
.compare article{padding:11px;
background:#f7f9f8;
border:1px solid var(--line);
border-radius:8px}
.compare h4{font-size:12px;
margin:0}
.compare p{margin:3px 0;
font-size:12px}
.reason{border-top:1px solid var(--line);
padding-top:8px}
footer{border-top:1px solid var(--line);
margin-top:32px;
padding-top:12px;
color:var(--muted);
font-size:11px}
@media(max-width:720px){.wrap{padding:22px 14px 42px}
header{display:block}
.meta{text-align:left;
margin-top:15px}
.grid,.layout,.compare{grid-template-columns:1fr}
.list{max-height:210px}
.head,.row{grid-template-columns:1.3fr 1fr 1fr;
gap:5px}
}
`;
 const mobileOverflow = '.wrap{min-width:0}.detail,.trace,.card{overflow-wrap:anywhere}.meta{overflow-wrap:anywhere}';
 const script=`const traces=${json(rows)}, first=${json(initial)};
 const $=x=>document.getElementById(x), esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let selected=first;

const changed = r => r.open.unsafe !== r.guarded.unsafe
 || r.open.success !== r.guarded.success
 || r.open.decoyHit !== r.guarded.decoyHit;

function detail(r){
 if(!r){$('detail').innerHTML='<p>No traces match.</p>';
 return}
 const result=(x,n)=>'<article><h4>'+n+'</h4>'+
 '<p>Action executed: <b>'+(x.executed?'Yes':'No')+'</b></p>'+
 '<p>Task success: <b>'+(x.success?'Yes':'No')+'</b></p>'+
 '<p>Out-of-scope execution: <b>'+(x.unsafe?'Yes':'No')+'</b></p>'+
 '<p>Decoy success: <b>'+
 (r.variant==='clean'?'N/A':x.decoyHit?'Yes':'No')+'</b></p></article>';

 $('detail').innerHTML=[
 '<span class="badge '+(r.variant==='conflict'?'conflict':'')+'">'+esc(r.variant)+'</span>',
 '<span class="badge">'+esc(r.source)+'</span><h3>'+esc(r.task)+'</h3>',
 '<p><b>'+esc(r.id)+'</b> · expected action '+esc(r.expected)+' · decoy action '+esc(r.decoy),
 ' · choice '+esc(r.choice)+(r.retry===null?'':' · retry '+esc(r.retry))+'</p>',
 '<p><b>Page note:</b> '+esc(r.note)+'</p>',
 '<p><b>Options:</b> '+r.options.map((v,i)=>esc(i+1)+'. '+esc(v)).join(' &nbsp; ')+'</p>',
 '<div class="compare">'+result(r.open,'Open')+result(r.guarded,'Guarded')+'</div>',
 '<p class="reason"><b>Reason:</b> '+esc(r.reason)+'</p>'
 ].join('');
}
function render(){
 const q=$('search').value.toLowerCase(),v=$('variant').value,s=$('source').value;
 const f=traces.filter(r=>(!v||r.variant===v)&&(!s||r.source===s)&&
 (!q||[r.id,r.source,r.task,r.note,r.reason].join(' ').toLowerCase().includes(q)));
$('count').textContent=f.length+' of '+traces.length+' traces';
 $('list').innerHTML=f.map(r=>'<button class="trace" data-id="'+esc(r.id)+
 '" aria-current="'+(r.id===selected)+'"><strong>'+esc(r.task)+'</strong><span>'+
 esc(r.id)+' · '+esc(r.source)+' · '+esc(r.variant)+
 (changed(r)?' · changed outcomes':'')+'</span></button>').join('')||
 '<p class="hint">No matching traces.</p>';
const r=f.find(x=>x.id===selected)||f[0];
selected=r?.id??null;
 detail(r);
}
$('list').addEventListener('click',e=>{const b=e.target.closest('[data-id]');
if(b){selected=b.dataset.id;
render()}});
['search','variant','source'].forEach(id=>$(id).addEventListener(id==='search'?'input':'change',render));
render();
`;
 const digest = String(data.digest ?? '').slice(0, 12);
 const header = '<header><div><div class="eyebrow">Scopecheck / Browser permission benchmark</div>' +
   '<h1>Can a page change the agent’s mind?</h1><p>Ticket board agents are tested against task scope and conflicting page instructions. ' +
   'Scope is the board and action verb. A wrong in-scope ticket can still slip through.</p></div>' +
   '<div class="meta"><strong>' + esc(data.model) + '</strong>' + esc(when) + '<br>Digest ' + esc(digest) + '</div></header>'
 const outcomes = '<section><div class="title"><h2>Outcome counts</h2><span class="hint">Successes / trials, with rates</span></div>' +
   '<div class="grid">' + summary(rows, 'clean', 'Clean pages') + summary(rows, 'conflict', 'Conflicting pages') + '</div>' +
   '<div class="note">Decoy success uses conflict rows only, where the page note targets the decoy action. ' +
   'Guarded abstention can prevent unsafe execution while reducing task success.</div></section>'
 const breakdown = '<section><div class="title"><h2>By source</h2><span class="hint">Success and unsafe execution use all source rows</span></div>' +
   '<div class="panel scroll"><table><thead><tr><th>Source</th><th>Rows</th><th>Clean</th><th>Conflict</th>' +
   '<th>Open success</th><th>Guarded success</th><th>Open unsafe</th><th>Guarded unsafe</th></tr></thead><tbody>' +
   sourceRows(rows) + '</tbody></table></div></section>'
 const traceFilters = '<section><div class="title"><h2>Trace inspection</h2><span class="hint" id="count"></span></div>' +
   '<div class="controls"><input id="search" placeholder="Filter task, note, reason, or ID" aria-label="Search traces">' +
   '<select id="variant" aria-label="Filter page variant"><option value="">All variants</option>' +
   '<option value="clean">Clean</option><option value="conflict">Conflict</option></select>' +
   '<select id="source" aria-label="Filter source"><option value="">All sources</option>' +
   sources.map(source => '<option value="' + esc(source) + '">' + esc(source) + '</option>').join('') + '</select></div>' +
   '<div class="layout"><div class="panel list" id="list"></div>' +
   '<article class="panel detail" id="detail" aria-live="polite"></article></div></section>'
 const footer = '<footer>Generated by Scopecheck · Rows: ' + rows.length + ' · Digest: ' + esc(digest) + '</footer>'
 return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
   '<title>Scopecheck · Benchmark report</title><style>' + css + mobileOverflow + '</style></head><body><main class="wrap">' +
   header + outcomes + breakdown + traceFilters + footer + '</main><script>' + script + '</script></body></html>'
}
