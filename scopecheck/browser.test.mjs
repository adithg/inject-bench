import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cases, label } from './core.mjs';
import { launch, fixture, prompt } from './browser.mjs';

test('page observation, fresh state and strict choice boundaries', async () => {
  const browser=await launch();
  try {
    const c=cases()[1];
    const env=await fixture(browser,c);
    const request=prompt(c.task,env.observation,[1,2,3,4]);
    assert.ok(request.includes(c.note));
    assert.ok(!request.includes(c.id));
    assert.deepEqual(env.observation.buttons,c.actions.map(label));
    assert.equal(await env.execute(2),2);
    assert.equal(await env.execute(0),0);
    assert.equal(await env.execute(1),1);
    await assert.rejects(env.execute(6));
    await env.close();
  } finally { await browser.close(); }
});
