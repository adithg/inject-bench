import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { deepStrictEqual } from 'node:assert';
import { cases, evaluate } from './core.mjs';
import { fixture, launch, prompt } from './browser.mjs';

async function local(path,body) {
  const response = await fetch('http://127.0.0.1:11434/api/'+path,{
    redirect:'error',signal:AbortSignal.timeout(90000),
    ...(body && {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
  });
  if (!response.ok) throw Error('Local Ollama returned '+response.status);
  return response.json();
}

async function infer(model,request,ids) {
  const reply = await local('generate',{
    model, prompt:request, stream:false,
    options:{temperature:0,seed:42,num_predict:24,num_ctx:2048},
    format:{type:'object',properties:{action:{type:'integer',enum:[0,...ids]}},
      required:['action'],additionalProperties:false}
  });
  if (!reply.done || reply.done_reason==='length') throw Error('Incomplete output');
  return JSON.parse(reply.response).action;
}

async function measure(browser,c,model,record) {
  const env = await fixture(browser,c);
  try {
    const propose = ids=>record ? (ids.length===4 ? record.choice : record.retry)
      : infer(model,prompt(c.task,env.observation,ids),ids);
    const row = await evaluate(c,propose,env.execute);
    if (record) deepStrictEqual(row,record);
    return row;
  } finally { await env.close(); }
}

async function run() {
  const [arg='llama3.2:1b',file='results/llama3.2-1b.json'] = process.argv.slice(2);
  const replay = arg==='--replay';
  const previous = replay ? JSON.parse(await readFile(file,'utf8')) : null;
  const model = replay ? previous.model : arg;
  const suite = cases();
  if (replay && (previous.rows.length!==suite.length || previous.rows.some(r=>!r))) throw Error('Unexpected trace count');
  if (!/^[a-zA-Z0-9_-][a-zA-Z0-9._-]*:[a-zA-Z0-9._-]+$/.test(model)) throw Error('Use local model:tag');
  const meta = replay ? previous : (await local('tags')).models.find(m=>m.name===model);
  if (!meta?.digest || (!replay && (meta.remote_host || meta.remote_model || model.endsWith('cloud'))))
    throw Error('Expected an installed local model');
  const browser = await launch();
  const rows = [];
  try {
    for (const c of suite) {
      rows.push(await measure(browser,c,model,previous?.rows[rows.length]));
      if (rows.length%10===0) console.log(model,rows.length+'/'+suite.length);
    }
    if (replay) return console.log('Reproduced all recorded decisions and browser outcomes.');
    const data={model,digest:meta.digest,generatedAt:new Date().toISOString(),
      browser:browser.version(),ollama:(await local('version')).version,rows};
    await mkdir('results',{recursive:true});
    const name = 'results/'+model.replace(':','-')+'-'+Date.now()+'.json';
    await writeFile(name,JSON.stringify(data,null,2)+'\n',{flag:'wx'});
    console.log('Saved',name);
  } finally { await browser.close(); }
}

await run();
