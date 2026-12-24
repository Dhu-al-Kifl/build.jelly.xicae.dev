import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {layout, playground} from './src/islands.ts';
import {roam} from './src/roam.ts';

const palette={petColors:[0xffffff], puddingColor:0xff88dd};
test('islands replay from storage and reuse scene objects',()=>{
  let saved;
  globalThis.localStorage={getItem:()=>saved,setItem:(_,value)=>saved=value};
  const scene=new THREE.Scene(), game=playground(scene);
  const count=scene.children.length;
  for(let i=0;i<1000;i++){
    assert.deepEqual(game.load(palette),layout(i));
    assert.equal(scene.children.length,count);
    game.advance();
  }
  assert.equal(playground(new THREE.Scene()).theme,1000);
  delete globalThis.localStorage;
});
test('a tap scores from rest at different frame rates',()=>{
  for(const hz of [20,30,60,120]){
    const scene=new THREE.Scene(), game=playground(scene);
    for(let seed=0;seed<24;seed++){
      game.load(palette);
      for(let i=0;i<hz*4;i++)game.tick(1/hz,i/hz);
      scene.updateMatrixWorld();
      const ray=new THREE.Raycaster(game.pos.clone().add(new THREE.Vector3(0,0,4)),new THREE.Vector3(0,0,-1));
      assert.ok(game.kick(ray));
      let scored=false;
      for(let i=0;i<hz;i++)scored ||= game.tick(1/hz,i/hz);
      assert.ok(scored);
      game.advance();
    }
  }
});
test('hold crosses the rim, cancellation stops walking, quick tap stays put',t=>{
  const events={},camera=new THREE.PerspectiveCamera();
  globalThis.window={addEventListener(){}};
  let now=0,taps=0,crossings=0;
  t.mock.method(performance,'now',()=>now);
  const move=roam({style:{},addEventListener:(k,f)=>events[k]=f,hasPointerCapture:()=>true},camera,()=>crossings++,()=>taps++);
  const e={pointerId:1,clientX:0,clientY:0};
  events.pointerdown(e);events.pointerup(e);
  events.pointerdown(e);now=300;
  for(let i=0;i<120;i++)move(1/60);
  assert.equal(crossings,1);
  events.pointercancel();
  const before=camera.position.clone();
  move(.05);
  assert.deepEqual(camera.position,before);
  assert.equal(taps,1);
  delete globalThis.window;
});
