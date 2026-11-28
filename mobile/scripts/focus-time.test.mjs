import { test } from 'node:test';
import assert from 'node:assert/strict';
import { remainingSeconds, restTarget } from '../lib/focus-time.ts';
test('backgrounding for 20 minutes advances real elapsed time', () => {
  const start = Date.UTC(2026,10,28,10);
  assert.equal(remainingSeconds(start + 2700000, 2700, start + 1200000), 1500);
});
test('paused timer does not run while app is away', () => {
  assert.equal(remainingSeconds(null, 1250, Date.UTC(2026,10,29)), 1250);
});
test('completed timer never becomes negative', () => {
  assert.equal(remainingSeconds(1000, 900, 2000000), 0);
});
test('a break already elapsed while app was closed does not restart', () => {
  const focus = Date.UTC(2026,10,28,10);
  assert.equal(remainingSeconds(restTarget(focus,focus+3600000),900,focus+3600000),0);
});
