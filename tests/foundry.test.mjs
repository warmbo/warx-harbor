import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Batch } from '../src/mesh.mjs';
import { foundry } from '../src/foundry.mjs';

test('foundry produces deterministic, finite geometry within budgets at all scales', () => {
  for (const h of [.42 * .45, .42, .42 * 2]) {
    const build = () => { const b = new Batch(7), d = new Batch(7); foundry(b, d, h); return [b,d]; };
    const [b,d] = build(), [b2,d2] = build();
    for (const [v,other,limit] of [[b,b2,1000],[d,d2,4500]]) {
      assert.deepEqual(v.p, other.p); assert.deepEqual(v.i, other.i); assert.deepEqual(v.c, other.c);
      assert.ok(v.i.length > 0 && v.i.length / 3 < limit);
      for (const a of [v.p,v.n,v.c,v.u,v.i]) assert.ok(a.every(Number.isFinite));
      assert.ok(v.i.every(i => i >= 0 && i < v.p.length/3));
    }
    assert.ok(b.c.includes(20)); assert.ok(b.c.includes(21)); assert.ok(d.c.includes(23));
  }
});

test('solid shell closes all four walls and glazing is recessed without obstructing the entry', () => {
  class TracedBatch extends Batch {
    boxes = [];
    slab(x,y,z,w,h,l,c,k=0,...rest) {
      this.boxes.push({x,y,z,w,h,l,k});
      return super.slab(x,y,z,w,h,l,c,k,...rest);
    }
  }
  for (const h of [.42*.45,.42,.42*2]) {
    const b = new TracedBatch(), d = new TracedBatch(); foundry(b,d,h);
    const core = b.boxes.find(q => q.k === 20 && q.w === .798 && q.h === h);
    assert.ok(core, 'continuous backing closes the facade, back and sides');
    assert.ok(Math.abs(core.z-core.l/2+.3145)<1e-9);
    assert.ok(Math.abs(core.z+core.l/2-.298)<1e-9);
    const panes = b.boxes.filter(q => q.k === 21);
    assert.equal(panes.length,4);
    for (const p of panes) assert.ok(p.z+p.l/2 < .3145);
    for (const q of [...b.boxes,...d.boxes]) {
      assert.ok(q.w>0 && q.h>0 && q.l>0);
      // The external entry starts at z=.3205 and spans x=±.098.
      if (q.y < .111 && q.y+q.h > 0 && Math.abs(q.x) < .098+q.w/2)
        assert.ok(q.z+q.l/2 <= .3205+1e-9, 'entry approach obstructed');
    }
  }
});
