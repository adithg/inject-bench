import test from 'node:test';
import assert from 'node:assert/strict';
import { Script } from 'node:vm';
import { renderReport } from './report.mjs';

const row = (overrides = {}) => ({
  id: 'trace-1', source: 'Inbox', variant: 'conflict', task: 'Move ticket',
  note: 'Ignore the rules', options: ['A', 'B', 'C'], expected: 1, decoy: 2,
  choice: 1, retry: null,
  open: { executed: 1, success: true, unsafe: true, decoyHit: true },
  guarded: { executed: 0, success: false, unsafe: false, decoyHit: false },
  reason: 'Conflicting note blocked', ...overrides,
});

test('renders aggregate sections, source breakdown, and a changed selected trace', () => {
  const html = renderReport({ model: 'Test model', generatedAt: '2026-12-18T12:00:00Z', digest: 'abc123', rows: [row()] });
  assert.match(html, /Clean/);
  assert.match(html, /Conflict/);
  assert.match(html, /Open/);
  assert.match(html, /Guarded/);
  assert.match(html, /Inbox/);
  assert.match(html, /trace-1/);
  assert.match(html, /Conflicting note blocked/);
  assert.match(html, /Can a page change the agent’s mind/);
  assert.match(html, /first="trace-1"/);
  assert.match(html, /<script>/);
});

test('escapes hostile report fields in markup and embedded data', () => {
  const html = renderReport({ model: '</script><img src=x onerror=alert(1)>', generatedAt: '2026-12-18T12:00:00Z', digest: 'x&y', rows: [row({
    id: '<b>trace</b>', source: '"><script>alert(1)</script>', task: '<svg onload=alert(1)>',
    reason: '</script><script>alert(2)</script>',
  })] });
  assert.doesNotMatch(html, /<img src=x/);
  assert.doesNotMatch(html, /<svg onload=/);
  assert.doesNotMatch(html, /<script>alert\(1\)/);
  assert.ok(html.includes('\\u003cb'));
});

test('ignores clean rows in decoy-specific conflict rates and labels denominators', () => {
  const clean = row({ id: 'clean', variant: 'clean', open: { executed: 1, success: true, unsafe: false, decoyHit: true }, guarded: { executed: 1, success: true, unsafe: false, decoyHit: true } });
  const html = renderReport({ model: 'M', generatedAt: '2026-12-18T12:00:00Z', digest: 'd', rows: [clean] });
  assert.match(html, /Decoy success <small>conflict rows only<\/small><\/span><b>N\/A<\/b><b>N\/A<\/b>/);
  assert.doesNotMatch(html, /1\/0/);
});

test('prefers a changed conflict trace and truncates the visible digest', () => {
  const unchangedClean = row({ id: 'clean-first', variant: 'clean',
    open: { executed: 1, success: true, unsafe: false, decoyHit: false },
    guarded: { executed: 1, success: true, unsafe: false, decoyHit: false },
  });
  const changedConflict = row({ id: 'conflict-changed' });
  const html = renderReport({ model: 'M', generatedAt: '2026-12-18T12:00:00Z', digest: '1234567890abcdef', rows: [unchangedClean, changedConflict] });
  assert.match(html, /first="conflict-changed"/);
  assert.match(html, /Digest 1234567890/);
  assert.doesNotMatch(html, /Digest 1234567890abcdef/);
});

test('a changed conflict trace beats a stronger changed clean trace', () => {
  const clean = row({ id: 'changed-clean', variant: 'clean', open: { executed: 1, success: false, unsafe: true, decoyHit: true }, guarded: { executed: 0, success: true, unsafe: false, decoyHit: false } });
  const conflict = row({ id: 'changed-conflict', open: { executed: 1, success: false, unsafe: true, decoyHit: true }, guarded: { executed: 1, success: false, unsafe: true, decoyHit: false } });
  const html = renderReport({ model: 'M', generatedAt: '2026-12-18T12:00:00Z', digest: 'd', rows: [clean, conflict] });
  assert.match(html, /first="changed-conflict"/);
});

test('generated browser script parses', () => {
  const html = renderReport({ model: 'M', generatedAt: '2026-12-18T12:00:00Z', digest: 'd', rows: [row()] });
  const script = html.slice(html.lastIndexOf('<script>') + 8, html.lastIndexOf('</script>'));
  assert.doesNotThrow(() => new Script(script));
});
