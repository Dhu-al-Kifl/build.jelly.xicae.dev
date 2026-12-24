import * as THREE from 'three';
import type { ToyTheme3D } from './themes';

// Replayable layouts. No mesh allocation when moving to another island.
export function layout(seed:number) {
  let state=Math.imul(seed,0x9e3779b9);
  const next=()=>{
    state=(Math.imul(1664525,state)+1013904223)>>>0;
    return state/4294967296;
  };
  const angle=(next()-.5)*1.85;
  const side=next()<.5?-1:1;
  return {
    x:Math.sin(angle)*3.35,z:-Math.cos(angle)*3.35,
    goals:[side*(2.3+next()*1.8),-side*(2.3+next()*1.8)],
    plants:Array.from({length:12},(_,i)=>({
      angle:Math.PI*(1.02+(i+next()*.7)/12*.96),
      size:.45+next()**2*1.5,
      color:Math.floor(next()*32)
    }))
  };
}

export function playground(scene:THREE.Scene) {
  const seedKey='jelly.island.1';
  let seed=0;
  try { seed=Number(localStorage.getItem(seedKey))>>>0 } catch {}
  const sphere=new THREE.SphereGeometry(1,14,10);
  const plants=Array.from({length:12},()=>{
    const bush=new THREE.Mesh(sphere,new THREE.MeshStandardMaterial({roughness:.55}));
    scene.add(bush);
    return bush;
  });
  const goal=new THREE.Mesh(new THREE.TorusGeometry(.86,.085,8,40),new THREE.MeshBasicMaterial({color:0xfff5a4}));
  goal.rotation.x=Math.PI/2;
  const ball=new THREE.Mesh(new THREE.SphereGeometry(.48,24,16),new THREE.MeshStandardMaterial({color:0xfffbef,roughness:.24}));
  const band=new THREE.Mesh(new THREE.TorusGeometry(.456,.042,8,32),new THREE.MeshStandardMaterial());
  ball.add(band);
  ball.castShadow=true;
  scene.add(ball,goal);
  const pos=ball.position, velocity=new THREE.Vector3();
  let plan=layout(seed), target=0;
  function reset(){
    pos.set(0,2,2.4); velocity.set(0,0,0);
    goal.position.set(plan.goals[target],.12,1.9);
  }
  function load(theme:ToyTheme3D){
    plan=layout(seed);
    plants.forEach((mesh,i)=>{
      const item=plan.plants[i];
      mesh.position.set(8.8*Math.cos(item.angle),-.25,8.8*Math.sin(item.angle));
      mesh.scale.set(.86,item.size,.86);
      mesh.material.color.setHex(theme.petColors[item.color%theme.petColors.length]);
    });
    band.material.color.setHex(theme.puddingColor);
    target=0;
    reset();
    return plan;
  }
  function advance(){
    seed=(seed+1)>>>0;
    try{localStorage.setItem(seedKey,String(seed))}catch{}
  }
  function kick(ray:THREE.Raycaster){
    if(!ray.intersectObject(ball,true).length)return false;
    const dx=goal.position.x-pos.x,dz=goal.position.z-pos.z;
    const flight=(3.2+Math.sqrt(3.2**2+22*(pos.y-.48)))/11;
    velocity.set(dx/flight,3.2,dz/flight);
    return true;
  }
  function touch(p:THREE.Vector3,r:number){
    const dx=pos.x-p.x,dz=pos.z-p.z,d=Math.hypot(dx,dz);
    if(d<.001||p.distanceTo(pos)>r+.48||velocity.x*dx+velocity.z*dz>0)return false;
    velocity.set(4*dx/d,2.9,4*dz/d);
    return true;
  }
  function tick(dt:number,t:number){
    velocity.y-=11*dt;
    pos.addScaledVector(velocity,dt);
    if(pos.y<.48){
      pos.y=.48;
      velocity.y=velocity.y<-.5?-velocity.y*.58:0;
      const drag=Math.exp(-2*dt);
      velocity.x*=drag;velocity.z*=drag;
    }
    const d=Math.hypot(pos.x,pos.z);
    if(d>6){
      const x=pos.x/d,z=pos.z/d;
      pos.x=x*6;pos.z=z*6;
      const dot=Math.max(0,velocity.x*x+velocity.z*z);
      velocity.x-=1.8*dot*x;velocity.z-=1.8*dot*z;
    }
    ball.rotation.x+=velocity.z*dt*2;ball.rotation.z-=velocity.x*dt*2;
    goal.scale.setScalar(1+.07*Math.sin(t*3));
    if(pos.distanceTo(goal.position)<.94){
      target=1-target;
      goal.position.x=plan.goals[target];
      velocity.set(-pos.x*.8,4,-1.1);
      return true;
    }
    return false;
  }
  return {ball,load,advance,kick,touch,tick,pos,get theme(){return seed}};
}
