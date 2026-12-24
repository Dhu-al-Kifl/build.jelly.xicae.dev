import test from 'node:test';
import assert from 'node:assert/strict';
import {length,trail,gesture,contact} from './src/trail.ts';

test('100,000 sections stay connected, bounded and repeatable',()=>{
  const a=trail(721),b=trail(721);
  for(let n=0;n<100000;n++){
    const end=n*length+length;
    for(const fn of [a.x,a.y]){
      assert.equal(fn(end),fn((n+1)*length));
      assert.ok(Math.abs(fn(end)-fn(end-.01))<.008);
      assert.ok(Math.abs(fn(end))<9);
    }
    const p=a.piece(n);
    assert.equal(p.kind,b.piece(n).kind);
    assert.ok([-1,0,1].includes(p.lane));
    if(n%9===0)assert.notEqual(p.biome,a.piece(n-1).biome);
    assert.equal(new Set(Array.from({length:9},(_,i)=>(n+i+8)%9)).size,9);
  }
});
test('swipes separate jumping, sliding, lane changes and taps',()=>{
  assert.deepEqual([[2,4],[34,2],[-51,3],[6,-32],[0,49]].map(a=>gesture(...a)),
    ['tap','right','left','jump','slide']);
});
test('a missed obstacle always has a playful recovery',()=>{
  assert.equal(contact('spring',0,false),'bounce');
  assert.equal(contact('spring',1,false),'clear');
  assert.equal(contact('canopy',0,true),'clear');
  assert.equal(contact('canopy',0,false),'squish');
  assert.equal(contact('fruit',0,false),'collect');
});

import {movement} from './src/motion.ts';
test('hold stops immediately and release respects a persistent stop',()=>{
  const pace=movement();
  assert.equal(pace.stopped,false);
  pace.hold();
  assert.equal(pace.stopped,true);
  pace.release();
  assert.equal(pace.stopped,false);
  pace.toggle();
  pace.hold();pace.release();
  assert.equal(pace.stopped,true);
  pace.toggle();
  assert.equal(pace.stopped,false);
  assert.equal(movement(true).stopped,true);
});
import {transition,passLead} from './src/trail.ts'
test('skies transition smoothly across biome boundaries',()=>{
  for(let n=1;n<60;n++){
    const s=n*9*length;
    assert.deepEqual(transition(s),{from:n-1,to:n,mix:.5});
    assert.equal(transition(s-15).mix,0);
    assert.equal(transition(s+15).mix,1);
  }
});
test('each pet can lead without losing or duplicating positions',()=>{
  const pets=Array.from({length:7},(_,lead)=>({lead}));
  for(let i=1;i<7;i++){
    assert.equal(passLead(pets,(i-.5)/6),pets[i]);
    assert.deepEqual(pets.map(p=>p.lead).sort(),[0,1,2,3,4,5,6]);
  }
});
