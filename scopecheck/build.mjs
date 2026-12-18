import { readFile,writeFile } from 'node:fs/promises';
import { renderReport } from './report.mjs';
import { summarize } from './metrics.mjs';

const files = process.argv.slice(2);
if (!files.length) files.push('results/llama3.2-1b.json','results/qwen-1.8b.json');
for (const file of files) {
  if (!file.endsWith('.json')) throw Error('Expected a JSON trace');
  const data = JSON.parse(await readFile(file,'utf8'));
  for (const mode of ['open','guarded']) console.log(data.model,mode,summarize(data.rows,mode));
  await writeFile(file.replace(/\.json$/,'.html'), renderReport(data));
}
