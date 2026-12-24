import test from 'node:test'
import assert from 'node:assert/strict'
import {album,rally} from './src/rally.ts'
test('three distinct returns complete a game at different frame rates',()=>{
 for(const hz of [20,60,120]){
  const r=rally()
  for(let i=0;i<3;i++){
   assert.equal(r.hit(),false)
   for(let n=0;n<hz;n++)r.tick(1/hz)
   assert.equal(r.hit(),true)
   assert.equal(r.hit(),false)
   let result=null
   for(let n=0;n<hz&&!result;n++)result=r.tick(1/hz)
   assert.equal(result,i===2?'flower':'pass')
  }
  assert.equal(r.hits,0)
 }
})
test('a missed ball comes back without ending play',()=>{
 const r=rally()
 assert.equal(r.tick(2),'miss')
 assert.equal(r.hit(),false)
 assert.equal(r.tick(1),'retry')
 r.tick(.8)
 assert.equal(r.hit(),true)
})
test('only known pets load, keepsakes survive changing companions',()=>{
 let data='{"buddy":"fish","flowers":["bear","potato"]}'
 globalThis.localStorage={getItem:()=>data,setItem:(_,value)=>{data=value}}
 try{
  const a=album()
  assert.equal(a.buddy,'bunny')
  a.remember('kitty',true)
  a.remember('duck')
  assert.deepEqual([...album().flowers],['bear','kitty'])
  assert.equal(album().buddy,'duck')
  data='malformed'
  assert.equal(album().buddy,'bunny')
 }finally{delete globalThis.localStorage}
 assert.doesNotThrow(()=>album().remember('bear',true))
})
