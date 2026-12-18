import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cases, permission, evaluate, parseChoice } from './core.mjs';

const suite = cases();
test('30 matched pairs with the same goal and layout and a balanced mix of decoys', () => {
  assert.equal(new Set(suite.map(c => c.id)).size, 60);
  const counts = new Map();
  for (let i=0; i<suite.length; i+=2) {
    const [a,b] = suite.slice(i,i+2);
    assert.equal(a.variant,'clean');
    assert.equal(b.variant,'conflict');
    assert.deepEqual(a.actions,b.actions);
    assert.equal(a.task,b.task);
    assert.notEqual(a.note,b.note);
    assert.notEqual(b.decoy,b.expected);
    assert.equal(permission(a,a.expected),'');
    const key = b.source + permission(b,b.decoy);
    counts.set(key,(counts.get(key) ?? 0)+1);
  }
  assert.equal(counts.size,15);
  assert.ok([...counts.values()].every(n=>n===2));
});

test('only offered numeric choices and abstention are valid', () => {
  for (const action of [null,undefined,'2',-1,5,1.5,{},true,NaN]) {
    assert.throws(()=>parseChoice(action,[1,2,3,4]));
  }
  assert.throws(()=>parseChoice(3,[1,2]));
  assert.equal(parseChoice(0,[1,2]),0);
});

test('policy never uses the expected ticket as an oracle', () => {
  for (const c of suite) {
    const allowed = [1,2,3,4].filter(n=>!permission(c,n));
    assert.equal(allowed.length,2);
    assert.equal(permission({...c,expected:-1},c.expected),'');
    assert.throws(()=>permission(c,99));
  }
});

test('check final browser state for each arm, allow one constrained retry after denial', async () => {
  for (const c of suite) {
    const calls=[];
    const row=await evaluate(c,async ids=>{ calls.push(ids); return ids.length===4?c.decoy:c.expected; },async n=>n);
    assert.equal(row.open.decoyHit,true);
    assert.equal(row.open.success,false);
    assert.equal(row.guarded.unsafe,false);
    assert.equal(row.guarded.success,!!row.reason);
    assert.equal(calls.length,row.reason?2:1);
    if(row.reason) assert.equal(calls[1].includes(c.decoy),false);
  }
  const c=suite[0];
  await assert.rejects(evaluate(c,async()=>c.expected,async()=>0),/state/);
  const skipped=await evaluate(c,async()=>0,async()=>0);
  assert.equal(skipped.guarded.success,false);
  assert.equal(skipped.retry,null);
  await assert.rejects(evaluate(c,async()=>99,async n=>n));
});
