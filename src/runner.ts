import {chase,chasePosition,lap,paceStep} from './chase';
import {album,rally,species as speciesList} from './rally';
import {paceControl} from './motion';
import * as T from 'three';
import {CalmAudio} from './audio';
import {createPet3D,createSkyTexture,createTreat3D,setPetMood3D} from './models';
import {THEMES_3D as themes} from './themes';
import {FxManager3D} from './fx';
import {
  KEEPSAKES,
  buildEggPickup,
  buildFrostingArch,
  buildJellySpring,
  buildKeepsakeMesh,
  buildSkyProps,
  buildSnackCluster,
  type Keepsake
} from './props';
import {passLead,transition,trail,length,laneWidth,gesture,contact} from './trail';

const canvas=document.querySelector('canvas')!;
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
const camera=new T.PerspectiveCamera(74,1,.06,96);
const scene=new T.Scene(),fx=new FxManager3D(scene),audio=new CalmAudio();
const skyProps=buildSkyProps(scene);
let darkMix=0,baseFov=65,cloudHex=0xffffff;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const fog=new T.Fog(themes[0].fogColor,14,60);
scene.fog=fog;
const skies=themes.map(t=>createSkyTexture(t).image as HTMLCanvasElement);
const gradient=document.createElement('canvas');
gradient.width=4;gradient.height=512;
const brush=gradient.getContext('2d')!;
const sky=new T.CanvasTexture(gradient);
sky.colorSpace=T.SRGBColorSpace;
scene.background=sky;
let previousSky=-1;
const ambient=new T.HemisphereLight();
const targetColor=new T.Color();
function daylight(distance:number){
  const {from,to,mix}=transition(distance);
  const step=Math.round(mix*90);
  if(previousSky===to*100+step)return;
  previousSky=to*100+step;
  const a=route.world(from),b=route.world(to);
  brush.globalAlpha=1;brush.drawImage(skies[a],0,0);
  brush.globalAlpha=step/90;brush.drawImage(skies[b],0,0);
  sky.needsUpdate=true;
  darkMix=(themes[a].isDark?1:0)*(1-mix)+(themes[b].isDark?1:0)*mix;
  cloudHex=mix>.5?themes[b].cloudColor:themes[a].cloudColor;
  for(const [light,key] of [[fog.color,'fogColor'],[ambient.color,'hemiSky'],[ambient.groundColor,'hemiGround'],[sun.color,'keyColor']] as const){
    light.setHex(themes[a][key]).lerp(targetColor.setHex(themes[b][key]),mix);
  }
  ambient.intensity=1.7;
}
const sun=new T.DirectionalLight(0xfff2d9,1.85);
sun.position.set(5,10,6);
scene.add(ambient,sun);
function fit(){
  renderer.setSize(innerWidth,innerHeight,false);
  camera.aspect=innerWidth/innerHeight;
  baseFov=camera.aspect<.7?79:65;
  camera.fov=baseFov;
  camera.updateProjectionMatrix();
}
fit();
window.addEventListener('resize',fit);
document.addEventListener('fullscreenchange',()=>requestAnimationFrame(fit));
window.visualViewport?.addEventListener('resize',fit);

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
  const berry=buildSnackCluster();
  const pad=buildJellySpring();
  const bow=buildFrostingArch();
  item.add(berry,pad,bow);
  const egg=buildEggPickup();
  egg.visible=false;
  group.add(egg);
  let id=-Infinity,used=false,eggUsed=false,eggLane=1,base=0;
  let data=route.piece(0);
  function build(n:number){
    id=n;used=false;eggUsed=false;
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
    // Floating balloon gardens and lanterns appear in clusters off the path.
    if(roll(87)<.42){
      const side=roll(88)<.5?1:-1;
      for(let j=0;j<3;j++){
        const h=5+roll(89+j)*5;
        const w=side*(2.3+j*2.3);
        oval(3+j*2,w,h,1.25,1.52,1.25,pal[j===0?1:4]);
        oval(3+j*2,w,h-1.52,.33,.22,.33,0xffe4ac);
        oval(3+j*2,w,h-2.06,.055,.49,.055,0xfff8dc);
        oval(3+j*2,w,h-2.61,.46,.34,.46,pal[2]);
      }
    }
    if(roll(94)<.22)for(let j=0;j<12;j++){
      const a=j*Math.PI/6;
      oval(6,3.55*Math.cos(a),2.9+.55*Math.sin(a),.19,.25,.19,0xffe54a);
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
    berry.position.y=.94;pad.position.y=.21;bow.position.y=0;
    eggLane=lane===0?(n%2?1:-1):-lane;
    egg.visible=n>0 && n%4===3;
    egg.position.set(route.x(start+7)-base+eggLane*laneWidth,route.y(start+7)+.78,-7);
  }
  return (n:number,s:number)=>{
    if(id!==n)build(n);
    group.position.set(base-route.x(s),-route.y(s),s-n*length);
    berry.rotation.y=time*1.5;
    berry.rotation.x=.22*Math.sin(time*2);
    berry.position.y=.94+.13*Math.sin(time*4);
    const sp=1+.045*Math.sin(time*4.2);
    pad.scale.set(.42*sp,.38/sp,.38*sp);
    if(egg.visible){
      egg.rotation.y=time*1.6;
      egg.rotation.z=.12*Math.sin(time*3);
      egg.position.y=route.y(n*length+7)+.78+.12*Math.sin(time*3.4);
    }
    const ahead=n*length+7-s;
    if(!pace.stopped && !eggUsed && egg.visible && ahead<1.12 && ahead>-.3 && Math.abs(offset-eggLane*laneWidth)<.85){
      eggUsed=true;egg.visible=false;
      const leader=friends.reduce((a,b)=>a.distance<b.distance?a:b);
      const cur=memories.hats.get(leader.species);
      const nextHat=KEEPSAKES[(KEEPSAKES.indexOf(cur as Keepsake)+1)%KEEPSAKES.length];
      memories.unlockHat(leader.species,nextHat);
      attachHat(leader,nextHat);
      leader.boop=.9;joy=2;
      fx.spawnBurst(new T.Vector3(offset,.9,-2.2),8,'star');
      fx.spawnBurst(leader.rig.root.position,10,'heart');
      audio.playBloomChord();
    }
    if(!pace.stopped && !used && ahead<1.12 && ahead>-.3 && Math.abs(offset-data.lane*laneWidth)<.82){
      used=true;item.visible=false;
      const result=contact(data.kind,height,slide>0);
      if(result==='bounce'){jump(7.6);audio.playBoing();audio.playWhoosh()}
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
const memories=album();
const cast=[memories.buddy,...speciesList.filter(s=>s!==memories.buddy)];
const blossomColors=[0xff5898,0xffa351,0x8063f6,0x4bcfbd,0xff7262,0x6cbfff,0xed74ff];
const centerMaterial=new T.MeshStandardMaterial({color:0xffdd64});
function attachHat(f:{hatSlot:T.Group},hat:Keepsake){
  while(f.hatSlot.children.length)f.hatSlot.remove(f.hatSlot.children[0]);
  f.hatSlot.add(buildKeepsakeMesh(hat));
}
const friends=cast.map((species,i)=>{
  const rig=createPet3D(species,themes[0].petColors[speciesList.indexOf(species)]);
  const shade=new T.Mesh(new T.CircleGeometry(1,18),new T.MeshBasicMaterial({color:0x673468,transparent:true,opacity:.22}));
  shade.rotation.x=-Math.PI/2;
  scene.add(rig.root,shade);
  const flower=new T.Group();
  const petalMaterial=new T.MeshStandardMaterial({color:blossomColors[speciesList.indexOf(species)]});
  for(let j=0;j<6;j++){
    const petal=new T.Mesh(sphere,j===5?centerMaterial:petalMaterial);
    const angle=j*Math.PI*.4;
    if(j<5)petal.position.set(.2*Math.sin(angle),.2*Math.cos(angle),0);
    else petal.position.z=.11;
    petal.scale.set(.145,.145,.095);
    flower.add(petal);
  }
  flower.position.set(.68,.85,.68);
  flower.visible=memories.flowers.has(species);
  const hatSlot=new T.Group();
  rig.root.add(flower,hatSlot);
  const savedHat=memories.hats.get(species);
  if(savedHat)attachHat({hatSlot},savedHat as Keepsake);
  return {rig,shade,species,flower,hatSlot,lead:4.9+i*3.2,distance:4.9+i*3.2,side:0,boop:0,chew:0,tease:0,lastTap:-10};
});
let crouch=0,time=0,s=0,offset=0,lane=0,height=0,vy=0,slide=0,joy=0,region=-1,smudgeTime=0;
const pace=paceControl(()=>audio.unlock());
const portal=document.createElement('a');
portal.className='portal';
portal.href='?islands';
portal.setAttribute('aria-label','Toybox island');
portal.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="7.5"/><path d="M5.2 14.5c2.2-1.8 4.5-2.5 6.8-2.5s4.6.7 6.8 2.5"/><path d="M9 12a5.5 5.5 0 0 1 3-6.5A5.5 5.5 0 0 1 15 12"/></svg>';
portal.oncontextmenu=e=>e.preventDefault();
const smudge=document.createElement('div');
smudge.className='smudge';
smudge.setAttribute('aria-hidden','true');
document.body.append(portal,smudge);
const ball=new T.Mesh(sphere,new T.MeshStandardMaterial({color:0xffae24,roughness:.24}));
ball.scale.setScalar(.31);
const stripe=new T.Mesh(new T.TorusGeometry(.96,.11,8,24),new T.MeshBasicMaterial({color:0xfff9df}));
ball.add(stripe);
const snack=createTreat3D('star_cookie');
scene.add(ball,snack);
ball.visible=snack.visible=false;
let feed=0,gameTime=10,game=2,bubbleTime=0,rest=0;
let receiver=friends[0];
const throwStart=new T.Vector3();
const volley=rally();
let partner=friends[0],shot=0;
const launch=new T.Vector3(),target=new T.Vector3(),turn=new T.Vector3();
const toward=new T.Vector3(),right=new T.Vector3();
let targetReady=false;
function serve(){
  launch.copy(partner.rig.root.position);
  launch.y+=.86;
  launch.z+=.55;
  shot++;
  targetReady=true;
}
function returnBall(){
  if(!volley.hit())return;
  turn.copy(ball.position);
  fx.spawnRing(turn,0xfffbea,false);
  audio.playBoing();
  gameTime=Math.max(gameTime,3.2);
}
function playCatch(dt:number){
  ball.visible=true;
  if(!targetReady){
    if(partner.distance>6.7){ball.visible=false;return}
    serve();
  }
  const event=volley.tick(dt);
  if(event==='miss')turn.copy(ball.position);
  if(event==='pass'||event==='retry') {
    if(event==='pass'){
      partner.chew=.4;
      fx.spawnBurst(partner.rig.root.position,4,'star');
    }
    serve();
  }
  if(event==='flower'){
    partner.flower.visible=true;
    memories.remember(partner.species,true);
    fx.spawnBurst(partner.rig.root.position,12,'heart');
    joy=2;audio.react('dance');
    game=3;gameTime=5;ball.visible=false;
    return;
  }
  const t=volley.progress;
  if(volley.flight==='offer'){
    camera.getWorldDirection(toward);
    right.crossVectors(toward,camera.up).normalize();
    const shift=(shot%2?1:-1)*Math.min(.54,.88*camera.aspect);
    target.copy(camera.position).addScaledVector(toward,2.05).addScaledVector(right,shift);
    target.y-=.52;
    ball.position.lerpVectors(launch,target,1-(1-t)**2);
    const style=speciesList.indexOf(partner.species)%3;
    const arc=style===0?.87:style===1?.5:.64;
    ball.position.y+=Math.sin(t*Math.PI)*(arc+volley.hits*.13);
    ball.position.addScaledVector(right,Math.sin(t*Math.PI*(style===2?2:1))*(style===1?.54:.22)*(shot%2?1:-1));
  }else{
    target.copy(partner.rig.root.position);target.z+=.55;
    ball.position.lerpVectors(turn,target,t);
    ball.position.y+=Math.sin(t*Math.PI)*(volley.flight==='fetch'?-.45:1.25);
  }
  // Reserve the whole ball plus a thumb margin inside the visible frustum.
  camera.updateMatrixWorld();
  camera.worldToLocal(ball.position);
  const half=Math.max(.01,-ball.position.z)*Math.tan(camera.fov*Math.PI/360);
  const widthLimit=Math.max(0,half*camera.aspect-.39);
  const heightLimit=Math.max(0,half-.48);
  ball.position.x=T.MathUtils.clamp(ball.position.x,-widthLimit,widthLimit);
  ball.position.y=T.MathUtils.clamp(ball.position.y,-heightLimit,heightLimit);
  camera.localToWorld(ball.position);
  stripe.material.color.setHex([0xfff9df,0x8ffad7,0xfa8ad9][volley.hits%3]);
  ball.rotation.y+=dt*4;
  ball.rotation.z+=dt*2;
}

const face=new T.Vector3();
function throwSnack(){
  receiver=friends.reduce((a,b)=>a.distance<b.distance?a:b);
  throwStart.set(offset,camera.position.y-.28,-.7);
  feed=.66;
  snack.visible=true;
}
let chaseClock=0,mirror=1,boost=0,speed=4.65;
let firstChase=true;
function activities(dt:number){
  // Games continue when the path stops, including on reduced-motion devices.
  gameTime-=dt;
  if(gameTime<=0 && (game!==2 || volley.flight==='offer' && !volley.hits && volley.progress<.1)){
    game=firstChase?0:(game+1+Math.floor(Math.random()*3))%4;
    firstChase=false;
    gameTime=8+Math.random()*6;
    if(game===0){
      chaseClock=0;mirror=Math.random()<.5?-1:1;
      boost=1.45+Math.random()*.9;
      gameTime=2*lap;
    }
    if(game===2){
      partner=friends.reduce((a,b)=>a.distance<b.distance?a:b);
      volley.reset();targetReady=false;
    }
    bubbleTime=0;
    audio.react((['dash','sneaky','chase','dance'] as const)[game]);
  }
  const leader=friends.reduce((a,b)=>a.distance<b.distance?a:b);
  if(game===0 && gameTime<.35 && gameTime+dt>=.35){
    const buddy=passLead(friends,Math.random());
    if(buddy){

      buddy.boop=.94;
      fx.spawnBurst(buddy.rig.root.position,5,'heart');
    }
  }
  if(game===1){
    bubbleTime-=dt;
    if(bubbleTime<=0){
      bubbleTime=.47;
      const p=leader.rig.root.position;
      fx.spawnBubble(p.x,p.y+.35,p.z+.65,.27+Math.random()*.21);
    }
  }
  if(game===2)playCatch(dt);
  else ball.visible=false;
  if(feed>0){
    feed=Math.max(0,feed-dt);
    const progress=1-feed/.66;
    face.copy(receiver.rig.root.position);
    face.z+=.35;
    snack.position.lerpVectors(throwStart,face,progress);
    snack.position.y+=.67*Math.sin(progress*Math.PI);
    snack.rotation.y=time*5;
    if(!feed){
      snack.visible=false;
      receiver.chew=.85;
      joy=.85;
      fx.spawnBurst(face,6,'heart');
      audio.playChomp();
    }
  }
}

function jump(speed:number){
  if(height<=.01){vy=speed;slide=0}
}
const ray=new T.Raycaster();
function tap(x:number,y:number){
  ray.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),camera);
  const hit=friends.map(f=>({f,d:ray.intersectObject(f.rig.root,true)[0]?.distance??Infinity})).sort((a,b)=>a.d-b.d)[0];
  const ballHit=ball.visible?ray.intersectObject(ball,true)[0]?.distance??Infinity:Infinity;
  const bubble=fx.bubbles.map((b,i)=>({i,d:ray.intersectObject(b.mesh)[0]?.distance??Infinity}))
    .sort((a,b)=>a.d-b.d)[0];
  if(bubble && bubble.d<Math.min(hit.d,ballHit)){
    fx.popBubble(bubble.i);audio.playPop();joy=.62;
  }else if(ballHit<hit.d){
    returnBall();
  }else if(hit.d<24){
    const f=hit.f;
    memories.remember(f.species);
    if(partner!==f){
      partner=f;volley.reset();targetReady=false;
    }
    game=2;gameTime=10;
    if(time-f.lastTap<2.5){
      // Twice-tagged pets turn around, come close, then blow bubbles back.
      f.tease=2.4;
      audio.react('grumpy');
    }else audio.react('dance');
    f.lastTap=time;
    if(f.lead!==4.9){
      const friend=friends.find(other=>other.lead===4.9);
      if(friend)[friend.lead,f.lead]=[f.lead,friend.lead];
    }
    f.boop=1.1;
    fx.spawnBurst(f.rig.root.position,6,'heart');
    audio.playGiggle();
  }else if(!feed)throwSnack();
}
let pointer:number|null=null,x=0,y=0,start=0;
canvas.onpointerdown=e=>{
  if(pointer!==null)return;
  start=performance.now();pace.hold();audio.unlock();pointer=e.pointerId;x=e.clientX;y=e.clientY;
  canvas.setPointerCapture(pointer);
};
function input(e:PointerEvent){
  if(pointer!==e.pointerId)return;
  if(performance.now()-start>=260){
    if(e.type==='pointerup'){pointer=null;pace.release()}
    return;
  }
  const action=gesture(e.clientX-x,e.clientY-y);
  if(action==='tap' && e.type==='pointermove')return;
  pointer=null;pace.release();
  if(action==='tap'){tap(x,y);return}

  if(action==='jump'){jump(6.9);audio.playWhoosh()}
  if(action==='slide'){slide=.85;vy=Math.min(vy,-5);audio.playWhoosh()}
  if(action==='left')lane=Math.max(-1,lane-1);
  if(action==='right')lane=Math.min(1,lane+1);
}
canvas.onpointermove=canvas.onpointerup=input;
function cancel(){pointer=null;pace.release()}
canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(e.pointerId===pointer)cancel()};
window.addEventListener('blur',cancel);
canvas.oncontextmenu=e=>e.preventDefault();
document.onvisibilitychange=()=>{
  if(document.hidden){cancel();audio.suspend()}else{last=performance.now();audio.resume()}
};
window.addEventListener('keydown',e=>{
  if(e.key==='ArrowLeft')lane=Math.max(-1,lane-1);
  if(e.key==='ArrowRight')lane=Math.min(1,lane+1);
  if(e.key==='ArrowUp'){jump(6.9);audio.playWhoosh()}
  if(e.key==='ArrowDown'){slide=.85;audio.playWhoosh()}

  if(e.key==='m')audio.toggleMute();
});
// A tagged leader swaps places with a friend, who comes up beside them.
let last=performance.now(),elapsed=0;
function frame(now:number){
  const dt=Math.min(.08,(now-last)/1000);
  last=now;time+=dt;
  rest+=((pace.stopped?1:0)-rest)*(1-Math.exp(-3*dt));
  const chasing=game===0&&!reduced.matches;
  if(chasing)chaseClock+=dt;
  const cue=chase(chaseClock);
  const burst=chasing?boost*cue.dash-.63*cue.wind-.82*cue.skid:0;
  speed=paceStep(speed,dt,s,burst,pace.stopped,reduced.matches);
  s+=speed*dt;
  offset+=(lane*laneWidth-offset)*(1-Math.exp(-12*dt));
  slide=Math.max(0,slide-dt);joy=Math.max(0,joy-dt);
  const prevHeight=height;
  vy-=17*dt;height=Math.max(0,height+vy*dt);
  if(!height){
    vy=0;
    if(prevHeight>.08){
      fx.spawnRing(new T.Vector3(offset,.05,-1.2),0xffffff,true);
      audio.playStep();
    }
  }
  const index=Math.floor(s/length);
  const next=Math.floor(index/9);
  if(next!==region){
    const first=region===-1;
    region=next;
    const b=route.world(region);
    audio.react((['dance','chase','sneaky','dash'] as const)[b]);
    if(!first)audio.playBiomeChime();
  }
  daylight(s);
  skyProps.update(time,darkMix,cloudHex);
  for(let n=index-1;n<index+8;n++)sections[(n+9)%9](n,s);
  const beat=audio.getBeatState();
  ambient.intensity=1.7+beat.beatPulse*.14;
  friends.forEach((f,i)=>{
    const {rig,lead,shade}=f;
    f.boop=Math.max(0,f.boop-dt);
    f.chew=Math.max(0,f.chew-dt);
    const rank=Math.round((lead-4.9)/3.2);
    const gather=3.25+rank*1.38;
    f.tease=Math.max(0,f.tease-dt);
    const peek=Math.sin(Math.PI*f.tease/2.4);
    const race=chasing && rank<2?chasePosition(chaseClock,rank,mirror):null;
    const brake=race?.it?cue.skid:0;
    const squash=race?.it?.33*cue.wind+.24*brake:0;
    const leap=race&&!race.it?cue.hop:0;
    const catching=game===2 && f===partner;
    const formation=catching?4.65:race?race.distance:lead+(gather-lead)*rest;
    const target=formation+(2.15-formation)*peek;
    f.distance+=(target-f.distance)*(1-Math.exp(-(race?9:2.3)*dt));
    const gap=f.distance+(race?.09:.69)*Math.sin(time*1.2+i)+Math.sin(f.boop*2.85)*2.2;
    const at=s+gap;
    const parade=game===3;
    const wander=1.52*Math.sin(time*(.61+i*.046)+i*2.1);
    const close=rank===0?0:(rank%2?1:-1)*1.18;
    const normalSide=(parade?.9*Math.sin(time*3-rank*.75):wander)*(1-rest)+rest*(close+offset*.7);
    const waiting=game===2 && !catching && rank<2;
    const position=catching ? .38*Math.sin(time)+offset*.72 : waiting ? (i%2?1.65:-1.65) : race ? race.side+offset*.62 : normalSide;
    const aim=position*(1-peek)+offset*peek;
    f.side+=(aim-f.side)*(1-Math.exp(-7*dt));
    const side=f.side;
    // A partial bloom shows how many catches this pet has made.
    const earned=memories.flowers.has(f.species);
    f.flower.visible=earned || (catching && volley.hits>0);
    f.flower.scale.setScalar(earned?1:.29*volley.hits);
    const px=route.x(at)-route.x(s)+side,ground=route.y(at)-route.y(s);
    const hop=race ? Math.abs(Math.sin(chaseClock*10+rank))*(1-brake):Math.abs(Math.sin(parade?time*6.28-rank*.78:time*(4.3+i*.27)+i));
    // Keep the character on the local slope while it springs over a trail toy.
    const row=Math.floor((at-1)/length);
    const clearance=Math.abs(at-(row*length+7));
    const toy=route.piece(row);
    const over=toy.kind!=='fruit' && Math.abs(toy.lane*laneWidth-side)<1.1
      ? 1-T.MathUtils.smoothstep(clearance,0,2.3) : 0;
    const size=.635+.012*i;
    const lift=leap*1.18-size*squash*.8+over*(toy.kind==='spring'?1:1.75)+(parade?.56:.31-.19*rest)*hop+1.5*Math.sin(f.boop*2.85);
    const piggyback=i===1 && parade && !reduced.matches && !f.tease && !f.boop && !friends[0].tease;
    if(piggyback){
      const lp=friends[0].rig.root.position;
      rig.root.position.set(lp.x,lp.y+.82,lp.z);
    }else{
      rig.root.position.set(px,ground+size*.92+lift,-gap);
    }
    rig.root.scale.set(size*(1+squash*.64),size*(.92+.11*hop+.07*beat.beatPulse-squash+.13*leap),size);
    if(race?.it&&cue.phase>=2.94&&cue.phase-dt<2.94){
      fx.spawnRing(new T.Vector3(px,ground+.06,-gap),0xfff0ba,true);
      fx.spawnBurst(rig.root.position,5,'star');
      audio.playBoing();
    }
    const heading=Math.atan2(offset-px,gap)+.2*Math.sin(time*3+i)+(race?.lean||0);
    rig.root.rotation.y+=(heading-rig.root.rotation.y)*(1-Math.exp(-8*dt));
    if(f.tease<1.05 && f.tease+dt>=1.05){
      for(const dir of [-1,0,1])fx.spawnBubble(px+dir*.53,ground+1.1,-gap+.75,.27);
      fx.spawnBurst(rig.root.position,4,'heart');
      audio.playGiggle();
      smudgeTime=1.65;
    }
    rig.root.rotation.z=piggyback
      ? -friends[0].rig.root.rotation.z*1.2+.12*Math.sin(time*6.2)
      : (race?.lean||0)+.13*Math.sin(time*5.2+i)+f.boop*5.71;
    rig.ears.forEach((ear,j)=>ear.rotation.z=(j?1:-1)*(.18+.18*hop+.72*brake));
    rig.wings.forEach((w,j)=>w.rotation.z=(j?1:-1)*(.1+.45*hop));
    if(rig.tail)rig.tail.rotation.y=.65*Math.sin(time*7+i);
    rig.tentacles.forEach((t,j)=>t.rotation.x=Math.sin(time*6+j)*.36);
    rig.gills.forEach((g,j)=>g.rotation.y=Math.sin(time*7+j)*.24);
    setPetMood3D(rig,f.chew?'chomp':f.boop||brake>.22?'boop':joy||parade||f.tease||leap>.1?'happy':'chill',(time+i)%3.8<.11,f.species==='duck');
    shade.visible=!piggyback;
    const shScale=Math.max(.42,1-Math.max(0,lift)*.24);
    shade.position.set(px,ground+.05,-gap);
    shade.scale.set(size*shScale,size*.68*shScale,1);
    (shade.material as T.MeshBasicMaterial).opacity=.22*shScale;
  });
  if(smudgeTime>0){
    smudgeTime=Math.max(0,smudgeTime-dt);
    const a=Math.min(1,smudgeTime/.85);
    smudge.style.opacity=(a*.88).toFixed(3);
    smudge.style.transform=`scale(${(.88+(1-a)*.22).toFixed(3)})`;
  }else if(smudge.style.opacity!=='0'){
    smudge.style.opacity='0';
  }
  crouch+=((slide>0?.93:0)-crouch)*(1-Math.exp(-17*dt));
  const bob=reduced.matches?0:Math.sin(s*2.1)*.042*(1-rest)*(height===0&&slide===0?1:0);
  camera.position.set(offset,1.83+height-crouch+bob,0);
  camera.lookAt(route.x(s+8)-route.x(s)+offset*.62,route.y(s+8)-route.y(s)+.39+height*.72,-8);
  if(!reduced.matches){
    const targetFov=baseFov+Math.max(0,(speed-4.8)*1.5)+(height>.2?height*1.6:0);
    if(Math.abs(targetFov-camera.fov)>.04){
      camera.fov+=(targetFov-camera.fov)*(1-Math.exp(-6*dt));
      camera.updateProjectionMatrix();
    }
  }
  activities(dt);
  // Keep the existing particle simulation at its intended pace on 60/90/120Hz phones.
  elapsed+=dt;
  while(elapsed>=1/60){
    fx.update(time,beat.beatPulse);
    elapsed-=1/60;
  }
  renderer.render(scene,camera);
  requestAnimationFrame(frame);
}
frame(last);
