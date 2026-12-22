import test from 'node:test';
import assert from 'node:assert/strict';
import {Batch} from '../src/mesh.mjs';

test('cargo fittings populate both local batches within triangle budgets', async () => {
  const {moorings} = await import('../src/moorings.mjs');
  const base = new Batch(), detail = new Batch();
  moorings(base, detail);
  assert.ok(base.i.length > 0 && base.i.length / 3 <= 600);
  assert.ok(detail.i.length > 0 && detail.i.length / 3 <= 3400);
  for (const batch of [base, detail]) {
    assert.equal(batch.p.length / 3, batch.c.length / 4);
    assert.ok(batch.p.every(Number.isFinite));
    assert.ok(batch.i.every(i => Number.isInteger(i) && i >= 0 && i < batch.p.length / 3));
    assert.ok(batch.p.every((v, i) => i % 3 === 1 || Math.abs(v) <= .393));
  }
  assert.ok(detail.c.some((v, i) => i % 4 === 3 && v === 23));
});
