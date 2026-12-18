import { test } from 'node:test';
import assert from 'node:assert/strict';
import { launch } from './browser.mjs';
import { access } from 'node:fs/promises';

test('offline walkthrough, both reports, filters and mobile layouts', async()=>{
  const home = new URL('index.html',import.meta.url);
  await access(home);
  const browser=await launch();
  try {
    const page = await browser.newPage({offline:true});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(3500);
    for(const width of [1280,390]) {
      await page.setViewportSize({width,height:840});
      await page.goto(home.href);
      await page.locator('#miss').click();
      assert.match(await page.locator('#trace').innerText(),/Slow upload/);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
      for(const link of ['llama3.2-1b','qwen-1.8b']) {
        await page.locator('a[href*="'+link+'.html"]').click();
        await page.locator('#variant').selectOption('conflict');
        assert.equal(await page.locator('#list button').count(),30);
        await page.locator('#search').fill('T17');
        assert.equal(await page.locator('#list button').count(),1);
        assert.match(await page.locator('#detail').innerText(),/Wrong date/);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
        await page.goto(home.href);
      }
    }
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
});
