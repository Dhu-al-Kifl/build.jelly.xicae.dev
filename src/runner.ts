import * as T from 'three';
import {CalmAudio} from './audio';
import {createPet3D,createSkyTexture,createTreat3D,setPetMood3D} from './models';
import {THEMES_3D as themes} from './themes';
import {FxManager3D} from './fx';
import {trail,length,laneWidth,gesture,contact} from './trail';

const canvas=document.querySelector('canvas')!;
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
const camera=new T.PerspectiveCamera(74,1,.06,96);
const scene=new T.Scene(),fx=new FxManager3D(scene),audio=new CalmAudio();
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const fog=new T.Fog(themes[0].fogColor,14,60);
scene.fog=fog;
const skies=themes.map(createSkyTexture);
const sun=new T.DirectionalLight(0xfff2d9,1.85);
sun.position.set(5,10,6);
scene.add(new T.HemisphereLight(0xfffaff,0xffd5ef,1.7),sun);
function fit(){
  renderer.setSize(innerWidth,innerHeight,false);
  camera.aspect=innerWidth/innerHeight;
  camera.fov=camera.aspect<.7?79:65;
  camera.updateProjectionMatrix();
}
fit();
window.addEventListener('resize',fit);

const route=trail(Math.floor(Math.random()*2147483647));
const sphere=new T.SphereGeometry(1,12,9);
const candy=new T.MeshStandardMaterial({roughness:.45});
const roadMat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide});
const temp=new T.Object3D(),color=new T.Color();
const palettes=[
  [0xffdbeb,0xff9fc5,0xa765ab,0x70d9c6,0xdf99ee],
  [0xffdf9d,0xff9264,0xde6642,0xffb744,0xec6779],
  [0xc6f3bf,0x64cbac,0x448277,0x59c998,0xa5dc4f],
  [0xbfb5ff,0x9784fa,0x7352aa,0x6982ec,0xcc8dec]
];

// Vertices are sampled on the same grid on both sides of every join.
// Only nine short sections exist. Their local coordinates stay near the camera.
function section(){
  const group=new T.Group();
  scene.add(group);
  const geometry=new T.BufferGeometry();
  const bands=[-36,-3.25,-2.95,2.95,3.25,36];
  const positions=new T.BufferAttribute(new Float32Array(13*10*3),3);
  const colors=new T.BufferAttribute(new Float32Array(13*10*3),3);
  const indices:number[]=[];
  for(let j=0;j<12;j++)for(let k=0;k<10;k+=2){
    const a=j*10+k;
    indices.push(a,a+1,a+10,a+10,a+1,a+11);
  }
  geometry.setAttribute('position',positions);
  geometry.setAttribute('color',colors);
  geometry.setIndex(indices);
  group.add(new T.Mesh(geometry,roadMat));
  const trees=new T.InstancedMesh(sphere,candy,128);
  group.add(trees);
  const item=new T.Group();
  group.add(item);
  const berry=createTreat3D('macaron');
  berry.scale.setScalar(1.18);berry.rotation.z=.34;
  const pad=new T.Mesh(sphere,new T.MeshStandardMaterial({color:0xf7528d}));
  pad.scale.set(.86,.5,.62);
  const bow=new T.Mesh(new T.TorusGeometry(.92,.18,10,28,Math.PI),new T.MeshStandardMaterial({color:0x7752bc}));
  item.add(berry,pad,bow);
  let id=-Infinity,used=false,base=0;
  let data=route.piece(0);
  function build(n:number){
    id=n;used=false;
    data=route.piece(n);
    const {roll,biome,kind,lane}=data;
    const pal=palettes[biome], start=n*length;
    base=route.x(start);
    for(let j=0;j<=12;j++){
      const s=start+j;
      for(let k=0;k<10;k++){
        const band=Math.floor(k/2),i=j*10+k;
        const offset=bands[band+k%2];
        positions.setXYZ(i,route.x(s)-base+offset,route.y(s)-Math.max(0,Math.abs(offset)-3.25)*.08,-j);
        color.setHex(pal[[3,1,0,1,3][band]]);
        if(band===2 && j%4===0)color.lerp(new T.Color(0xffffff),.16);
        colors.setXYZ(i,color.r,color.g,color.b);
      }
    }
    positions.needsUpdate=colors.needsUpdate=true;
    geometry.computeVertexNormals();geometry.computeBoundingSphere();
    let count=0;
    function oval(s:number,offset:number,h:number,w:number,r:number,d:number,tint:number){
      temp.position.set(route.x(start+s)-base+offset,route.y(start+s)+h,-s);
      temp.scale.set(w,r,d);
      temp.updateMatrix();
      trees.setMatrixAt(count,temp.matrix);
      trees.setColorAt(count++,color.setHex(tint));
    }
    for(const side of [-1,1]){
      for(let j=0;j<3;j++){
        const k=20+j*9+(side+1)*18;
        const s=4*j+roll(k)*3,w=side*(4.6+roll(k+1)*2.8),h=2.4+roll(k+2)*4;
        oval(s,w,h*.4,.32,h*.63,.32,pal[2]);
        const leaf=roll(k+3)<.5?pal[4]:pal[3];
        if(biome===0){
          oval(s,w,h,1.55,1.7,1.55,leaf);
          oval(s,w-side,h-.55,1,1,1,pal[1]);
          oval(s,w+.45,h+1.18,.62,.62,.62,0xfff1fc);
        }else if(biome===1){
          oval(s,w,h*.68,2,1.05,2,leaf);
          oval(s,w-.6*side,h*.68+.82,.48,.25,.5,0xfff1d4);
        }else if(biome===2){
          for(let b=0;b<3;b++)oval(s,w,h*.55+b,1.8-b*.33,1.7,1.8-b*.33,leaf);
        }else{
          oval(s,w,h,1.12,2.45,1.12,leaf);
          oval(s,w,h+2.6,.29,.35,.29,0xffee9a);
        }
        oval(s,side*(10+roll(k+4)*7),0,6,3+roll(k+5)*9,5,leaf);
        oval(s,side*3.98,.12,.91,.4+roll(k+6),1.35,pal[4]);
        for(let m=0;m<3;m++)oval(s+m*.46,side*3.48,.26,.19,.28,.19,m===1?0xffce45:0xfff7ea);
      }
      for(let j=0;j<6;j++)oval(j*2,side*3.1,.06,.13,.11,.29,0xfff8ed);
    }
    if(n%4===2)for(let j=0;j<=16;j++){
      const a=Math.PI*j/16;
      oval(1,3.65*Math.cos(a),4.7*Math.sin(a),.61,.66,.56,j%2?pal[1]:0xfff9d9);
    }
    for(let j=0;j<3;j++)oval(2+j*1.35,lane*laneWidth,.04,.18,.055,.25,0xfff9f2);
    trees.count=count;trees.instanceMatrix.needsUpdate=true;
    trees.instanceColor!.needsUpdate=true;trees.computeBoundingSphere();
    berry.visible=kind==='fruit';pad.visible=kind==='spring';bow.visible=kind==='canopy';
    item.visible=true;
    item.position.set(route.x(start+7)-base+lane*laneWidth,route.y(start+7),-7);
    berry.position.y=.9;pad.position.y=.15;bow.position.y=.65;
  }
  return (n:number,s:number)=>{
    if(id!==n)build(n);
    group.position.set(base-route.x(s),-route.y(s),s-n*length);
    berry.rotation.x=.4*Math.sin(time*2);
    berry.position.y=.94+.13*Math.sin(time*4);
    const ahead=n*length+7-s;
    if(!paused && !used && ahead<1.12 && ahead>-.3 && Math.abs(offset-data.lane*laneWidth)<.82){
      used=true;item.visible=false;
      const result=contact(data.kind,height,slide>0);
      if(result==='bounce'){jump(7.6);audio.playBoing()}
      else if(result==='squish'){slide=.56;audio.playBloop();audio.react('flustered')}
      else{
        fx.spawnBurst(new T.Vector3(offset,1,-2.5),7,result==='collect'?'heart':'star');
        audio.playPop();joy=1.6;
        if(result==='clear')audio.react('relief');
      }
    }
  };
}

const sections=Array.from({length:9},section);
const cast=['bunny','axolotl','kitty','duck','bear','octo','sheep'] as const;
const friends=cast.map((species,i)=>{
  const rig=createPet3D(species,themes[0].petColors[i]);
  const shade=new T.Mesh(new T.CircleGeometry(1,18),new T.MeshBasicMaterial({color:0x673468,transparent:true,opacity:.2}));
  shade.rotation.x=-Math.PI/2;
  scene.add(rig.root,shade);
  return {rig,shade,species,lead:4.9+i*3.2,distance:4.9+i*3.2,boop:0};
});
let crouch=0,time=0,s=0,offset=0,lane=0,height=0,vy=0,slide=0,joy=0,region=-1;
let paused=reduced.matches;
function jump(speed:number){
  if(height<=.01){vy=speed;slide=0}
}
const ray=new T.Raycaster();
function tap(x:number,y:number){
  ray.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),camera);
  const hit=friends.map(f=>({f,d:ray.intersectObject(f.rig.root,true)[0]?.distance??Infinity})).sort((a,b)=>a.d-b.d)[0];
  if(hit.d<24){
    const f=hit.f;
    audio.react(f.boop>0?'grumpy':'dance');
    if(f.boop<=0){
      const friend=friends.find(other=>other.lead===(f.lead===4.9?4.9+3.2:4.9));
      if(friend)[friend.lead,f.lead]=[f.lead,friend.lead];
    }
    f.boop=1.1;
    fx.spawnBurst(f.rig.root.position,6,'heart');
    audio.playGiggle();
  }else paused=!paused;
}
let pointer:number|null=null,x=0,y=0;
canvas.onpointerdown=e=>{
  if(pointer!==null)return;
  audio.unlock();pointer=e.pointerId;x=e.clientX;y=e.clientY;
  canvas.setPointerCapture(pointer);
};
function input(e:PointerEvent){
  if(pointer!==e.pointerId)return;
  const action=gesture(e.clientX-x,e.clientY-y);
  if(action==='tap' && e.type==='pointermove')return;
  pointer=null;
  if(action==='tap'){tap(x,y);return}
  paused=false;
  if(action==='jump')jump(6.9);
  if(action==='slide'){slide=.85;vy=Math.min(vy,-5)}
  if(action==='left')lane=Math.max(-1,lane-1);
  if(action==='right')lane=Math.min(1,lane+1);
}
canvas.onpointermove=canvas.onpointerup=input;
canvas.onpointercancel=canvas.onlostpointercapture=()=>pointer=null;
document.onvisibilitychange=()=>{
  if(document.hidden)audio.suspend();else audio.resume();
};
window.addEventListener('keydown',e=>{
  if(e.key==='ArrowLeft')lane=Math.max(-1,lane-1);
  if(e.key==='ArrowRight')lane=Math.min(1,lane+1);
  if(e.key==='ArrowUp')jump(6.9);
  if(e.key==='ArrowDown')slide=.85;
  if(e.key===' ')paused=!paused;
  if(e.key==='m')audio.toggleMute();
});
// A tagged leader swaps places with a friend, who comes up beside them.
let last=performance.now();
function frame(now:number){
  const dt=Math.min(.08,(now-last)/1000);
  last=now;time+=dt;
  if(!paused)s+=dt*(reduced.matches?3.5:5.4+.85*Math.sin(s*.033));
  offset+=(lane*laneWidth-offset)*(1-Math.exp(-12*dt));
  slide=Math.max(0,slide-dt);joy=Math.max(0,joy-dt);
  vy-=17*dt;height=Math.max(0,height+vy*dt);
  if(!height)vy=0;
  const index=Math.floor(s/length);
  const next=Math.floor(index/9);
  if(next!==region){
    region=next;
    const b=route.world(region);
    scene.background=skies[b];fog.color.setHex(themes[b].fogColor);
    audio.react((['dance','chase','sneaky','dash'] as const)[b]);
  }
  for(let n=index-1;n<index+8;n++)sections[(n+9)%9](n,s);
  const beat=audio.getBeatState();
  friends.forEach((f,i)=>{
    const {rig,lead,shade}=f;
    f.boop=Math.max(0,f.boop-dt);
    f.distance+=(lead-f.distance)*(1-Math.exp(-2.3*dt));
    const gap=f.distance+.69*Math.sin(time*1.2+i)+Math.sin(f.boop*2.85)*2.2;
    const at=s+gap;
    const side=1.52*Math.sin(time*.76+i*2.1);
    const px=route.x(at)-route.x(s)+side,ground=route.y(at)-route.y(s);
    const hop=Math.abs(Math.sin(time*5.2+i));
    const size=f.distance<6?.63:.73;
    const lift=.32*hop+1.5*Math.sin(f.boop*2.85);
    rig.root.position.set(px,ground+size*.92+lift,-gap);
    rig.root.scale.set(size,size*(.92+.11*hop+.07*beat.beatPulse),size);
    rig.root.rotation.y=Math.atan2(offset-px,gap)+.2*Math.sin(time*3+i);
    rig.root.rotation.z=.13*Math.sin(time*5.2+i)+f.boop*5.71;
    rig.ears.forEach((ear,j)=>ear.rotation.z=(j?1:-1)*(.18+.18*hop));
    setPetMood3D(rig,f.boop?'boop':joy?'happy':'chill',(time+i)%3.8<.11,f.species==='duck');
    shade.position.set(px,ground+.05,-gap);
    shade.scale.set(size,size*.68,1);
  });
  crouch+=((slide>0?.93:0)-crouch)*(1-Math.exp(-17*dt));
  camera.position.set(offset,1.83+height-crouch,0);
  camera.lookAt(route.x(s+8)-route.x(s)+offset*.62,route.y(s+8)-route.y(s)+.39+height*.72,-8);
  fx.update(time,beat.beatPulse);
  renderer.render(scene,camera);
  requestAnimationFrame(frame);
}
frame(last);
