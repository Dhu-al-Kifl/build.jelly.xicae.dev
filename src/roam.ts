import type { PerspectiveCamera } from 'three';

export function roam(canvas:HTMLCanvasElement, camera:PerspectiveCamera, cross:()=>void, tap:(e:PointerEvent)=>void, parked:()=>boolean=()=>false) {
  let yaw=0, pitch=-.23, id:number|null=null, x=0,y=0, start=0, travel=0;
  canvas.style.touchAction='none';
  canvas.addEventListener('pointerdown',e=>{
    if(id!==null)return;
    id=e.pointerId;
    x=e.clientX;y=e.clientY;start=performance.now();travel=0;
    if(canvas.hasPointerCapture(id)===false && e.isTrusted)canvas.setPointerCapture(id);
  });
  canvas.addEventListener('pointermove',e=>{
    if(e.pointerId!==id)return;
    const dx=e.clientX-x,dy=e.clientY-y;
    travel+=Math.hypot(dx,dy);
    yaw-=dx*2.9/canvas.clientWidth;
    pitch=Math.min(.55,Math.max(-1.1,pitch-dy*2/canvas.clientHeight));
    x=e.clientX;y=e.clientY;
  });
  canvas.addEventListener('pointerup',e=>{
    if(e.pointerId!==id)return;
    id=null;
    if(travel<12 && performance.now()-start<265)tap(e);
  });
  canvas.addEventListener('lostpointercapture',e=>{if(e.pointerId===id)id=null});
  canvas.addEventListener('pointercancel',()=>id=null);
  window.addEventListener('blur',()=>id=null);
  return (dt:number)=>{
    const p=camera.position;
    if(id===null && !parked()){
      p.x-=Math.sin(yaw)*dt*3.65;
      p.z-=Math.cos(yaw)*dt*3.65;
      if(Math.hypot(p.x,p.z)>6.35){
        cross();
        p.x=Math.sin(yaw)*5.9;
        p.z=Math.cos(yaw)*5.9;
      }
    }
    camera.rotation.set(pitch,yaw,0,'YXZ');
  };
}
