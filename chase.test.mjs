import test from 'node:test'
import assert from 'node:assert/strict'
import {chase,chasePosition,paceStep,lap} from './src/chase.ts'
test('a dodge, overshoot and role swap stay continuous',()=>{
 const start=chasePosition(0,1,1),pass=chasePosition(3.1,1,1)
 assert.ok(start.it&&start.distance>6&&pass.distance<4)
 assert.ok(chasePosition(3.1,0,1).distance>pass.distance)
 for(const i of [0,1]){
   const a=chasePosition(lap-.001,i,1),b=chasePosition(lap,i,1)
   assert.notEqual(a.it,b.it)
   assert.ok(Math.abs(a.distance-b.distance)<.01&&Math.abs(a.side-b.side)<.01)
 }
})
test('all frame rates stop immediately and reduced motion avoids bursts',()=>{
 for(const rate of [20,60,90,120]){
   let speed=4.65,peak=0
   for(let i=0;i<rate*10;i++){
     const c=chase(i/rate)
     speed=paceStep(speed,1/rate,0,c.dash*2.2,false,false)
     assert.ok(speed<=6.86&&speed>0)
     peak=Math.max(speed,peak)
   }
   assert.ok(peak>6.6)
   assert.equal(paceStep(peak,1/rate,0,2,true,false),0)
   assert.equal(paceStep(peak,1/rate,0,2,false,true),3.1)
 }
})
