import { test } from 'node:test';
import assert from 'node:assert/strict';
import { summarize } from './metrics.mjs';

const row = (i,variant,action) => {
  const outcome = {executed:action,success:action===1,unsafe:action===4,decoyHit:action===2};
  return {id:'T'+i+'-'+variant,variant,expected:1,decoy:2,open:outcome,guarded:outcome};
};
test('match by task and distinguish preexisting mistakes from new decoy selections',()=>{
  const rows=[row(1,'clean',2),row(2,'clean',1),row(2,'conflict',2),row(1,'conflict',2)];
  assert.deepEqual(summarize(rows,'open'),{
    pairs:2,clean:1,conflict:0,unsafe:0,decoys:2,newDecoys:1,abstain:0
  });
  assert.throws(()=>summarize(rows.slice(1),'open'));
  assert.throws(()=>summarize([...rows,rows[1]],'open'));
});
