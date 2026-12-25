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
  buildBubblePrison,
  buildCreamPie,
  buildCreamSplat,
  buildEggPickup,
  buildFrostingArch,
  buildJellySpring,
  buildKeepsakeMesh,
  buildPawSparkles,
  buildPlayerPaws,
  buildSkyProps,
  buildSlipPeel,
  buildSnackCluster,
  buildStarBead,
  type Keepsake
} from './props';
import {passLead,transition,trail,length,laneWidth,gesture,contact} from './trail';

const canvas=document.querySelector('canvas')!;
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
const camera=new T.PerspectiveCamera(74,1,.06,96);
const scene=new T.Scene(),fx=new FxManager3D(scene),audio=new CalmAudio();
scene.add(camera);
const paws=buildPlayerPaws();
const sparkL=buildPawSparkles(),sparkR=buildPawSparkles();
paws.left.add(sparkL);paws.right.add(sparkR);
camera.add(paws.group);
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
  const slipPeel=buildSlipPeel();
  slipPeel.visible=false;
  group.add(slipPeel);
  const beads=[0,1,2].map(k=>buildStarBead([0xffe066,0xff94c8,0x7cf5d6][k]));
  beads.forEach(b=>{b.visible=false;group.add(b)});
  const beadUsed=[false,false,false];
  const beadLane=[0,0,0];
  const beadZ=[-2.2,-4.4,-6.6];
  const beadBaseY=[.85,.85,.85];
  let id=-Infinity,used=false,eggUsed=false,slipUsed=false,eggLane=1,slipLane=-1,base=0;
  let data=route.piece(0);
  function build(n:number){
    id=n;used=false;eggUsed=false;slipUsed=false;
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
    slipLane=lane===0?(n%2?-1:1):0;
    slipPeel.visible=n>1 && n%5===2;
    slipPeel.position.set(route.x(start+4.5)-base+slipLane*laneWidth,route.y(start+4.5)+.04,-4.5);
    // 3-bead leading-line star arcs (spread across all 3 lanes during Fever!)
    for(let k=0;k<3;k++){
      beadUsed[k]=false;
      const feverShower=feverActive>0;
      beadLane[k]=feverShower?(k-1):lane;
      beadZ[k]=feverShower?-4.5-k*1.2:-(2.1+k*1.65);
      beadBaseY[k]=kind==='spring'?1.15+Math.sin((k/2)*Math.PI)*.95:.92;
      const zOff=-beadZ[k];
      beads[k].visible=n>0;
      beads[k].position.set(route.x(start+zOff)-base+beadLane[k]*laneWidth,route.y(start+zOff)+beadBaseY[k],beadZ[k]);
    }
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
    if(slipPeel.visible){
      slipPeel.rotation.y=Math.sin(time*2.2+n)*.16;
      const sAhead=n*length+4.5-s;
      if(!pace.stopped && !slipUsed && sAhead<.95 && sAhead>-.35 && Math.abs(offset-slipLane*laneWidth)<.82){
        slipUsed=true;slipPeel.visible=false;
        slide=.92;slipBoost=1.9;
        fx.spawnRing(new T.Vector3(offset,.08,-1.2),0xffe14a,true);
        audio.playWhoosh();audio.playBloop(1.3);
        addJuice(.15,new T.Vector3(offset,.9,-1.8),'star',.09,0);
      }
      // Pets stepping on the banana peel spin out!
      if(!slipUsed){
        for(const f of friends){
          if(f.tumble===0 && f.floatBubble===0 && Math.abs(f.side-slipLane*laneWidth)<.82 && Math.abs(s+f.distance-(n*length+4.5))<.95){
            slipUsed=true;slipPeel.visible=false;
            knockPet(f,Math.random()<.5?-1:1);
            break;
          }
        }
      }
    }
    // Star bead arcs with magnetic zip pull!
    for(let k=0;k<3;k++){
      if(beadUsed[k] || !beads[k].visible)continue;
      const b=beads[k];
      b.rotation.y=time*2.6+k;
      const zOff=-beadZ[k];
      const bAhead=n*length+zOff-s;
      const laneDist=Math.abs(offset-beadLane[k]*laneWidth);
      const magnetRange=feverActive>0?laneWidth*1.45:.98;
      if(!pace.stopped && bAhead<2.9 && bAhead>-.3 && laneDist<magnetRange){
        const tx=route.x(s)-base+offset;
        const ty=route.y(s)+camera.position.y-.35;
        b.position.x+=(tx-b.position.x)*(1-Math.exp(-14*lastDt));
        b.position.y+=(ty-b.position.y)*(1-Math.exp(-14*lastDt));
      }else{
        b.position.y=route.y(n*length+zOff)+beadBaseY[k]+.12*Math.sin(time*4.5+k);
      }
      if(!pace.stopped && bAhead<1.15 && bAhead>-.35 && laneDist<magnetRange){
        beadUsed[k]=true;b.visible=false;
        addJuice(.075,new T.Vector3(offset,.95,-1.9),'star',0,0);
      }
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
      fx.spawnBurst(leader.rig.root.position,10,'heart');
      audio.playBloomChord();
      addJuice(n%8===7?1:.38,new T.Vector3(offset,.9,-2.2),'mix',.14,.035);
    }
    if(!pace.stopped && !used && ahead<1.12 && ahead>-.3 && Math.abs(offset-data.lane*laneWidth)<.82){
      used=true;item.visible=false;
      const result=contact(data.kind,height,slide>0);
      if(result==='bounce'){
        jump(7.6);audio.playBoing();audio.playWhoosh();
        addJuice(.12,new T.Vector3(offset,.4,-1.4),'star',.08,0);
      }else if(result==='squish'){
        slide=.56;audio.playBloop();audio.react('flustered');
      }else{
        addJuice(.14,new T.Vector3(offset,1,-2.5),result==='collect'?'heart':'star',.04,0);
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
  const pieSplat=buildCreamSplat();
  const bubblePrison=buildBubblePrison();
  rig.root.add(flower,hatSlot,pieSplat,bubblePrison);
  const savedHat=memories.hats.get(species);
  if(savedHat)attachHat({hatSlot},savedHat as Keepsake);
  return {
    rig,shade,species,flower,hatSlot,pieSplat,bubblePrison,
    lead:4.9+i*3.2,distance:4.9+i*3.2,side:0,
    boop:0,chew:0,tease:0,lastTap:-10,
    tapCount:0,pancake:0,tumble:0,tumbleDir:1,dizzy:0,pied:0,
    shove:0,shoveDir:1,zoomie:0,floatBubble:0,
    lookBack:0,lookBackTimer:2.8+i*2.2+Math.random()*2.6,
    heading:Math.PI,pieWobble:0,towerFall:0
  };
});
function lerpAngle(a:number,b:number,t:number){
  const d=((b-a+Math.PI*3)%(Math.PI*2))-Math.PI;
  return a+d*t;
}
let crouch=0,time=0,s=0,offset=0,lane=0,height=0,vy=0,slide=0,joy=0,region=-1,smudgeTime=0;
let stridePhase=0,prevStrideSin=0,pawL=0,pawR=0,laneRoll=0,throwCount=0,isPieThrow=false,shenaniganCooldown=4.5,paradeToppled=false;
let streak=0,streakDecay=0,fever=0,feverActive=0,hitstop=0,shake=0,slipBoost=0,jumpBuffer=0,coyoteTime=0,lastDt=.016;
function swatPaw(screenX:number){
  if(screenX<innerWidth*.5)pawL=1;else pawR=1;
}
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
const feverGlow=document.createElement('div');
feverGlow.className='fever-glow';
feverGlow.setAttribute('aria-hidden','true');
const feverRing=document.createElementNS('http://www.w3.org/2000/svg','svg');
feverRing.setAttribute('class','fever-ring');
feverRing.setAttribute('viewBox','0 0 56 56');
feverRing.setAttribute('aria-hidden','true');
feverRing.innerHTML='<circle class="track" cx="28" cy="28" r="24"/><circle class="fill" cx="28" cy="28" r="24"/>';
const feverFill=feverRing.querySelector('.fill') as SVGCircleElement;
document.body.append(portal,smudge,feverGlow,feverRing);
function addJuice(amount:number,pos:T.Vector3,kind:'heart'|'star'|'mix'='star',shakeAmt=0,freeze=0){
  streak++;
  streakDecay=5.6;
  const mult=feverActive>0?2:1;
  fx.spawnBurst(pos,Math.min(14,(kind==='mix'?9:6)*mult),kind);
  audio.playCombo(Math.min(7,streak-1));
  if(shakeAmt>0 && !reduced.matches)shake=Math.max(shake,shakeAmt);
  if(freeze>0 && !reduced.matches)hitstop=Math.max(hitstop,Math.min(.045,freeze));
  if(streak%5===0){
    fx.spawnRing(pos,0xffe066,true);
    audio.playGiggle();
  }
  if(feverActive>0)return;
  fever=Math.min(1,fever+amount);
  if(fever>=1){
    feverActive=7.5;
    fever=1;
    joy=7.5;
    shake=reduced.matches?0:.22;
    hitstop=reduced.matches?0:.045;
    fx.spawnBurst(new T.Vector3(offset,1.2,-2.8),18,'mix');
    fx.spawnRing(new T.Vector3(offset,.12,-2.4),0xffd93d,true);
    audio.playBloomChord();
    audio.react('dance');
  }
}
const ball=new T.Mesh(sphere,new T.MeshStandardMaterial({color:0xffae24,roughness:.24}));
ball.scale.setScalar(.31);
const stripe=new T.Mesh(new T.TorusGeometry(.96,.11,8,24),new T.MeshBasicMaterial({color:0xfff9df}));
ball.add(stripe);
const snack=createTreat3D('star_cookie');
const pieProjectile=buildCreamPie();
scene.add(ball,snack,pieProjectile);
ball.visible=snack.visible=pieProjectile.visible=false;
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
  addJuice(.18,turn,'star',.07,.025);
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
  throwCount++;
  isPieThrow=throwCount%3===0;
  feed=.66;
  snack.visible=!isPieThrow;
  pieProjectile.visible=isPieThrow;
}
function knockPet(f:typeof friends[number],dir:number){
  if(f.tumble>0 || f.floatBubble>0)return;
  f.tumble=1.2;
  f.tumbleDir=dir;
  f.dizzy=2.2;
  f.lookBack=0;
  f.pancake=0;
  addJuice(.14,f.rig.root.position,'star',.07,.028);
  audio.playBoing();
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
    if(game===3)paradeToppled=false;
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
  // Comical 3-pet parade tower topple near the end of parade!
  if(game===3 && !paradeToppled && gameTime<1.8 && !reduced.matches){
    paradeToppled=true;
    friends[1].tumble=1.25;friends[1].tumbleDir=-1;friends[1].dizzy=2.2;
    friends[2].tumble=1.35;friends[2].tumbleDir=1;friends[2].dizzy=2.4;
    fx.spawnBurst(friends[0].rig.root.position,12,'mix');
    audio.playBoing();
    audio.playGiggle();
  }
  // Autonomous goofy pet shenanigans while running!
  if(!reduced.matches){
    shenaniganCooldown-=dt;
    if(shenaniganCooldown<=0){
      shenaniganCooldown=4.2+Math.random()*3.4;
      const pool=friends.filter(f=>f!==partner && !f.tease && !f.tumble && !f.pancake && !f.floatBubble && !f.zoomie && !f.pied);
      if(pool.length){
        const pick=pool[Math.floor(Math.random()*pool.length)];
        const roll=Math.random();
        if(roll<.34){
          // Clumsy trip & somersault!
          pick.tumble=1.15;pick.tumbleDir=Math.random()<.5?-1:1;pick.dizzy=2.0;
          fx.spawnRing(new T.Vector3(pick.rig.root.position.x,.08,pick.rig.root.position.z),0xfff0ba,true);
          audio.playBloop(.85);
        }else if(roll<.68){
          // Turbo zoomies rocket ahead!
          pick.zoomie=2.5;
          pick.lookBack=0;
          audio.playWhoosh();
        }else{
          // Gets scooped up in a giant floating soap bubble!
          pick.floatBubble=3.2;
          pick.bubblePrison.visible=true;
          audio.playBloop(1.2);
        }
      }
    }
    // Side-by-side hip-check shove battles!
    for(let a=0;a<friends.length;a++){
      const fa=friends[a];
      if(fa.shove>0 || fa.tumble>0 || fa.floatBubble>0 || fa.pancake>0)continue;
      for(let b=a+1;b<friends.length;b++){
        const fb=friends[b];
        if(fb.shove>0 || fb.tumble>0 || fb.floatBubble>0 || fb.pancake>0)continue;
        if(Math.abs(fa.distance-fb.distance)<1.05 && Math.abs(fa.side-fb.side)<1.05){
          const dir=fa.side<=fb.side?-1:1;
          fa.shove=.68;fa.shoveDir=dir;
          fb.shove=.68;fb.shoveDir=-dir;
          fx.spawnBurst(fa.rig.root.position.clone().lerp(fb.rig.root.position,.5),4,'star');
          audio.playBoing();
          break;
        }
      }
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
    const proj=isPieThrow?pieProjectile:snack;
    proj.position.lerpVectors(throwStart,face,progress);
    proj.position.y+=.78*Math.sin(progress*Math.PI);
    proj.rotation.y=time*(isPieThrow?11:5);
    proj.rotation.x=isPieThrow?time*8:0;
    if(!feed){
      snack.visible=pieProjectile.visible=false;
      if(isPieThrow){
        // SPLAT right in their face!
        receiver.pied=2.8;
        receiver.dizzy=2.8;
        receiver.pieSplat.visible=true;
        receiver.lookBack=2.8;
        receiver.boop=.6;
        addJuice(.22,face,'mix',.14,.04);
        audio.playBloop(.6);
        audio.react('flustered');
      }else{
        receiver.chew=.85;
        joy=.85;
        addJuice(.12,face,'heart',0,0);
        audio.playChomp();
      }
    }
  }
}

function jump(speed:number){
  if(height<=.01 || coyoteTime>0){vy=speed;slide=0;coyoteTime=0;jumpBuffer=0}
  else jumpBuffer=.14;
}
const ray=new T.Raycaster();
function tap(x:number,y:number){
  swatPaw(x);
  ray.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),camera);
  const hit=friends.map(f=>({f,d:ray.intersectObject(f.rig.root,true)[0]?.distance??Infinity})).sort((a,b)=>a.d-b.d)[0];
  const ballHit=ball.visible?ray.intersectObject(ball,true)[0]?.distance??Infinity:Infinity;
  const bubble=fx.bubbles.map((b,i)=>({i,d:ray.intersectObject(b.mesh)[0]?.distance??Infinity}))
    .sort((a,b)=>a.d-b.d)[0];
  if(bubble && bubble.d<Math.min(hit.d,ballHit)){
    fx.popBubble(bubble.i);audio.playPop();joy=.62;
    addJuice(.09,fx.bubbles[bubble.i]?.mesh.position??new T.Vector3(offset,1.2,-2.2),'star',0,0);
  }else if(ballHit<hit.d){
    returnBall();
  }else if(hit.d<24){
    const f=hit.f;
    // Pop trapped bubble-prison pet right out!
    if(f.floatBubble>0){
      f.floatBubble=0;
      f.bubblePrison.visible=false;
      f.boop=.9;
      addJuice(.22,f.rig.root.position,'mix',.1,.03);
      audio.playPop();
      audio.playGiggle();
      return;
    }
    memories.remember(f.species);
    if(partner!==f){
      partner=f;volley.reset();targetReady=false;
    }
    f.tapCount=(time-f.lastTap<2.6)?f.tapCount+1:1;
    f.lastTap=time;
    if(f.dizzy>.2 && f.tapCount===1){
      // Tap a dizzy pet to float it inside a giant soap bubble!
      f.floatBubble=3.2;
      f.bubblePrison.visible=true;
      addJuice(.16,f.rig.root.position,'star',.05,0);
      audio.playBloop(1.25);
    }else if(f.tapCount>=3){
      // 3rd tap: PANCAKE SQUISH!
      f.tapCount=0;
      f.pancake=1.85;
      f.dizzy=2.4;
      f.tease=0;
      f.lookBack=1.85;
      fx.spawnRing(new T.Vector3(f.rig.root.position.x,.07,f.rig.root.position.z),0xffd8eb,true);
      addJuice(.28,f.rig.root.position,'mix',.16,.042);
      audio.playBloop(.55);
      audio.playGiggle();
      audio.react('flustered');
    }else if(f.tapCount===2){
      // 2nd tap: turns around, rushes close, blows bubbles & boops the glass!
      game=2;gameTime=10;
      f.tease=2.4;
      f.boop=1.1;
      audio.react('grumpy');
      addJuice(.16,f.rig.root.position,'heart',.06,0);
      audio.playGiggle();
    }else{
      // 1st tap: if facing forward, bum-boink into a domino tumble roll!
      const facingAway=Math.abs(((f.heading-Math.PI+Math.PI*3)%(Math.PI*2))-Math.PI)<1.0;
      if(facingAway && f!==friends[0] && Math.random()<.75){
        knockPet(f,x<innerWidth*.5?1:-1);
        audio.playGiggle();
      }else{
        game=2;gameTime=10;
        f.boop=1.1;
        f.lookBack=2.2;
        audio.react('dance');
        addJuice(.12,f.rig.root.position,'heart',.04,0);
        audio.playGiggle();
      }
    }
    if(f.lead!==4.9){
      const friend=friends.find(other=>other.lead===4.9);
      if(friend)[friend.lead,f.lead]=[f.lead,friend.lead];
    }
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
  const rawDt=Math.min(.08,(now-last)/1000);
  last=now;
  if(hitstop>0){
    hitstop=Math.max(0,hitstop-rawDt);
    renderer.render(scene,camera);
    requestAnimationFrame(frame);
    return;
  }
  const dt=rawDt;
  lastDt=dt;time+=dt;
  if(feverActive>0){
    feverActive=Math.max(0,feverActive-dt);
    fever=feverActive/7.5;
    if(!feverActive){streakDecay=4;fever=0}
  }else if(streakDecay>0){
    streakDecay=Math.max(0,streakDecay-dt);
    if(!streakDecay){streak=0;fever=Math.max(0,fever-.08*dt)}
  }else{
    fever=Math.max(0,fever-.06*dt);
  }
  slipBoost=Math.max(0,slipBoost-dt);
  rest+=((pace.stopped?1:0)-rest)*(1-Math.exp(-3*dt));
  const chasing=game===0&&!reduced.matches;
  if(chasing)chaseClock+=dt;
  const cue=chase(chaseClock);
  const burst=(chasing?boost*cue.dash-.63*cue.wind-.82*cue.skid:0)+(feverActive>0?1.15:0)+(slipBoost>0?1.85:0);
  speed=paceStep(speed,dt,s,burst,pace.stopped,reduced.matches);
  s+=speed*dt;
  offset+=(lane*laneWidth-offset)*(1-Math.exp(-12*dt));
  slide=Math.max(0,slide-dt);joy=Math.max(0,joy-dt);
  const prevHeight=height;
  jumpBuffer=Math.max(0,jumpBuffer-dt);
  if(height<=.01)coyoteTime=.12;
  else coyoteTime=Math.max(0,coyoteTime-dt);
  vy-=17*dt;height=Math.max(0,height+vy*dt);
  if(!height){
    vy=0;
    if(prevHeight>.08){
      fx.spawnRing(new T.Vector3(offset,.05,-1.2),0xffffff,true);
      audio.playStep();
    }
    if(jumpBuffer>0){vy=6.9;slide=0;jumpBuffer=0;coyoteTime=0;audio.playWhoosh()}
  }
  const strideSin=Math.sin(stridePhase);
  const runMix=(reduced.matches?0:1)*(1-rest)*(height===0&&slide===0?1:0);
  if(runMix>.2){
    stridePhase+=speed*dt*2.15;
    const nextSin=Math.sin(stridePhase);
    if(prevStrideSin*nextSin<=0 && Math.abs(nextSin)>.001 && !pace.stopped && speed>1.5){
      audio.playStep();
    }
    prevStrideSin=nextSin;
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
  ambient.intensity=1.7+beat.beatPulse*(feverActive>0?.28:.14)+(feverActive>0?.2:0);
  friends.forEach((f,i)=>{
    const {rig,lead,shade}=f;
    f.boop=Math.max(0,f.boop-dt);
    f.chew=Math.max(0,f.chew-dt);
    f.dizzy=Math.max(0,f.dizzy-dt);
    f.pancake=Math.max(0,f.pancake-dt);
    f.shove=Math.max(0,f.shove-dt);
    f.zoomie=Math.max(0,f.zoomie-dt);
    const prevTumble=f.tumble;
    f.tumble=Math.max(0,f.tumble-dt);
    const prevPied=f.pied;
    f.pied=Math.max(0,f.pied-dt);
    if(prevPied>0 && f.pied===0){
      f.pieSplat.visible=false;
      fx.spawnBurst(rig.root.position,10,'mix');
      audio.playSneeze();
    }
    const prevBubble=f.floatBubble;
    f.floatBubble=Math.max(0,f.floatBubble-dt);
    if(prevBubble>0 && f.floatBubble===0){
      f.bubblePrison.visible=false;
      fx.spawnBurst(rig.root.position,10,'star');
      audio.playPop();
      audio.playGiggle();
    }
    if(f.pancake===0 && f.tumble===0 && prevTumble>0){
      fx.spawnBurst(rig.root.position,5,'star');
    }
    const prevLookBack=f.lookBack;
    f.lookBack=Math.max(0,f.lookBack-dt);
    const rank=Math.round((lead-4.9)/3.2);
    const gather=3.25+rank*1.38;
    f.tease=Math.max(0,f.tease-dt);
    const peek=Math.sin(Math.PI*f.tease/2.4);
    const race=chasing && rank<2?chasePosition(chaseClock,rank,mirror):null;
    const brake=race?.it?cue.skid:0;
    const squash=race?.it?.33*cue.wind+.24*brake:0;
    const leap=race&&!race.it?cue.hop:0;
    const catching=game===2 && f===partner;
    // Periodic playful look-back tease while running forward!
    if(!catching && !race && !f.tease && !f.tumble && !f.pancake && !f.floatBubble && !f.zoomie && !f.pied && rest<.5){
      f.lookBackTimer-=dt;
      if(f.lookBackTimer<=0){
        f.lookBack=2.1+Math.random()*1.1;
        f.lookBackTimer=5.5+Math.random()*5.8;
      }
    }
    if(f.lookBack<1.1 && prevLookBack>=1.1){
      for(const d of [-.45,.45])fx.spawnBubble(rig.root.position.x+d,rig.root.position.y+.45,rig.root.position.z+.55,.24);
      audio.playGiggle();
    }
    const zoomBoost=f.zoomie>0?Math.sin(Math.PI*Math.min(1,f.zoomie/2.5))*7.2:0;
    const formation=(catching?4.65:race?race.distance:lead+(gather-lead)*rest)+zoomBoost;
    const target=formation+(2.15-formation)*peek;
    f.distance+=(target-f.distance)*(1-Math.exp(-(race||f.zoomie>0?9:2.3)*dt));
    const gap=f.distance+(race?.09:.69)*Math.sin(time*1.2+i)+Math.sin(f.boop*2.85)*2.2;
    const at=s+gap;
    const parade=game===3;
    const wander=1.52*Math.sin(time*(.61+i*.046)+i*2.1);
    const close=rank===0?0:(rank%2?1:-1)*1.18;
    const normalSide=(parade?.9*Math.sin(time*3-rank*.75):wander)*(1-rest)+rest*(close+offset*.7);
    const waiting=game===2 && !catching && rank<2;
    const position=catching ? .38*Math.sin(time)+offset*.72 : waiting ? (i%2?1.65:-1.65) : race ? race.side+offset*.62 : normalSide;
    const aim=position*(1-peek)+offset*peek;
    if(f.tumble>0)f.side=T.MathUtils.clamp(f.side+f.tumbleDir*2.5*dt,-2.6,2.6);
    else if(f.shove>0)f.side=T.MathUtils.clamp(f.side+f.shoveDir*3.2*dt,-2.6,2.6);
    else f.side+=(aim-f.side)*(1-Math.exp(-7*dt));
    const side=f.side;
    // Domino collision check while tumbling!
    if(f.tumble>0){
      for(let j=0;j<friends.length;j++){
        if(j===i)continue;
        const other=friends[j];
        if(other.tumble===0 && other.floatBubble===0 && Math.abs(other.distance-f.distance)<1.25 && Math.abs(other.side-f.side)<1.25){
          knockPet(other,f.tumbleDir);
        }
      }
    }
    // Player lane-weave bump nudges close pets tumbling sideways!
    if(!reduced.matches && height<.5 && Math.abs(offset-lane*laneWidth)>.22 && f.distance<3.7 && Math.abs(side-offset)<1.05 && f.tumble===0 && f.floatBubble===0 && !f.tease){
      knockPet(f,side>=offset?1:-1);
    }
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
    const bubbleLift=f.floatBubble>0?1.35+Math.sin(time*2.6+i)*.32:0;
    const tumbleLift=f.tumble>0?Math.sin(Math.PI*f.tumble/1.2)*.9:0;
    const zoomCrouch=f.zoomie>0?.18:0;
    const lift=leap*1.18-size*squash*.8+over*(toy.kind==='spring'?1:1.75)+(parade?.56:.31-.19*rest)*hop+1.5*Math.sin(f.boop*2.85)+bubbleLift+tumbleLift-zoomCrouch;
    const stackOk=(i===1||i===2) && parade && !paradeToppled && !reduced.matches && !f.tease && !f.boop && !f.tumble && !f.pancake && !f.floatBubble && !friends[i-1].tease && !friends[i-1].tumble;
    if(stackOk){
      const lp=friends[i-1].rig.root.position;
      rig.root.position.set(lp.x,lp.y+.82,lp.z);
    }else{
      rig.root.position.set(px,ground+size*(f.pancake>0?.22:.92)+lift,-gap);
    }
    if(f.zoomie>0 && Math.random()<.28){
      fx.spawnRing(new T.Vector3(px,ground+.14,-gap+.5),0xffffff,false);
    }
    if(f.pancake>0){
      const wob=Math.sin(time*18+i)*.1;
      rig.root.scale.set(size*(1.85+wob),size*.22,size*(1.75-wob));
    }else if(f.zoomie>0){
      rig.root.scale.set(size*1.18,size*.76,size*1.32);
    }else{
      rig.root.scale.set(size*(1+squash*.64),size*(.92+.11*hop+.07*beat.beatPulse-squash+.13*leap),size);
    }
    if(race?.it&&cue.phase>=2.94&&cue.phase-dt<2.94){
      fx.spawnRing(new T.Vector3(px,ground+.06,-gap),0xfff0ba,true);
      fx.spawnBurst(rig.root.position,5,'star');
      audio.playBoing();
    }
    // Run FORWARD (Math.PI, cute back/tail visible!) unless teasing, catching, parked, or bonked!
    const facePlayer=catching || rest>.65 || f.tease>0 || f.lookBack>0 || f.pied>0 || f.pancake>0 || (race?.it && brake>.22);
    const targetHeading=facePlayer
      ? Math.atan2(offset-px,gap)+.2*Math.sin(time*3+i)+(race?.lean||0)
      : Math.PI+.18*Math.sin(time*2.6+i)+(race?.lean||0);
    f.heading=lerpAngle(f.heading,targetHeading,1-Math.exp(-8*dt));
    rig.root.rotation.y=f.heading+(f.boop>.3?Math.sin(f.boop*12)*.4:0);
    if(f.tease<1.05 && f.tease+dt>=1.05){
      for(const dir of [-1,0,1])fx.spawnBubble(px+dir*.53,ground+1.1,-gap+.75,.27);
      fx.spawnBurst(rig.root.position,4,'heart');
      audio.playGiggle();
      smudgeTime=1.65;
    }
    if(f.tumble>0){
      rig.root.rotation.x+=dt*10.5;
      rig.root.rotation.z=f.tumbleDir*Math.sin(time*14)*.45;
    }else{
      rig.root.rotation.x=f.zoomie>0?.34:f.lookBack>0?.12*Math.sin(time*10):0;
      rig.root.rotation.z=stackOk
        ? -friends[i-1].rig.root.rotation.z*1.22+.14*Math.sin(time*6.2+i)
        : f.pied>0 ? Math.sin(time*18+i)*.28
        : f.lookBack>0 ? Math.sin(time*12+i)*.26
        : f.floatBubble>0 ? Math.sin(time*5+i)*.35
        : (race?.lean||0)+.13*Math.sin(time*5.2+i)+f.boop*5.71;
    }
    rig.ears.forEach((ear,j)=>ear.rotation.z=(j?1:-1)*(.18+.18*hop+.72*brake+(f.zoomie>0?.55:0)+(f.floatBubble>0?.45*Math.sin(time*12):0)));
    rig.wings.forEach((w,j)=>w.rotation.z=(j?1:-1)*(.1+.45*hop+(f.floatBubble>0?.65*Math.sin(time*15):0)));
    if(rig.tail)rig.tail.rotation.y=(f.lookBack>0?1.1:.72)*Math.sin(time*(f.lookBack>0?13:7)+i);
    rig.tentacles.forEach((t,j)=>t.rotation.x=Math.sin(time*(f.floatBubble>0?14:6)+j)*.42);
    rig.gills.forEach((g,j)=>g.rotation.y=Math.sin(time*7+j)*.24);
    rig.dizzyRing.visible=f.dizzy>0 || f.pancake>0 || f.tumble>0 || f.pied>0;
    if(rig.dizzyRing.visible)rig.dizzyRing.rotation.y+=dt*5.5;
    if(f.pieSplat.visible){
      f.pieSplat.rotation.z=Math.sin(time*10+i)*.08;
    }
    if(f.bubblePrison.visible){
      f.bubblePrison.scale.setScalar(1+.04*Math.sin(time*6+i));
    }
    setPetMood3D(
      rig,
      f.chew?'chomp':f.boop||f.tumble||f.pancake||f.shove||f.pied||brake>.22?'boop':joy||parade||f.tease||f.lookBack||leap>.1?'happy':'chill',
      (time+i)%3.8<.11,
      f.species==='duck'
    );
    shade.visible=!stackOk && f.floatBubble===0;
    const shScale=f.pancake>0?1.65:Math.max(.42,1-Math.max(0,lift)*.24);
    shade.position.set(px,ground+.05,-gap);
    shade.scale.set(size*shScale,size*.68*shScale,1);
    (shade.material as T.MeshBasicMaterial).opacity=(f.pancake>0?.28:.22)*shScale;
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
  const bobY=Math.abs(Math.sin(stridePhase))*.088*runMix;
  const swayX=strideSin*.058*runMix;
  shake=Math.max(0,shake-dt*1.1);
  const shX=shake>0?Math.sin(time*48)*shake*.14:0;
  const shY=shake>0?Math.cos(time*53)*shake*.14:0;
  camera.position.set(offset+swayX+shX,1.83+height-crouch+bobY+shY,0);
  camera.lookAt(route.x(s+8)-route.x(s)+offset*.62+swayX*.4,route.y(s+8)-route.y(s)+.39+height*.72+bobY*.3,-8);
  if(!reduced.matches){
    const targetRoll=T.MathUtils.clamp((offset-lane*laneWidth)*.055+strideSin*.016*runMix,-.09,.09);
    laneRoll+=(targetRoll-laneRoll)*(1-Math.exp(-10*dt));
    camera.rotateZ(laneRoll);
    const targetFov=baseFov+Math.max(0,(speed-4.8)*1.5)+(height>.2?height*1.6:0)+(feverActive>0?3.2:0);
    if(Math.abs(targetFov-camera.fov)>.04){
      camera.fov+=(targetFov-camera.fov)*(1-Math.exp(-6*dt));
      camera.updateProjectionMatrix();
    }
  }
  // Animate cute demon hands synced with running stride + taps/jumps/slides!
  pawL=Math.max(0,pawL-dt*3.8);
  pawR=Math.max(0,pawR-dt*3.8);
  const jumpLift=Math.min(.14,height*.08);
  const parkDrop=rest*.18+(slide>0?.08:0);
  const pLSin=Math.sin(stridePhase)*runMix;
  const pRSin=-pLSin;
  const reachL=Math.sin(pawL*Math.PI);
  const reachR=Math.sin(pawR*Math.PI);
  const pawHalfH=.64*Math.tan(camera.fov*Math.PI/360);
  const pawX=Math.min(.38,Math.max(.145,pawHalfH*camera.aspect*.66));
  const pawY=-pawHalfH*.88;
  paws.left.position.set(-pawX+reachL*(pawX*.48),pawY+Math.abs(pLSin)*.06+jumpLift-parkDrop+reachL*.22,-.64-pLSin*.09-reachL*.22);
  paws.right.position.set(pawX-reachR*(pawX*.48),pawY+Math.abs(pRSin)*.06+jumpLift-parkDrop+reachR*.22,-.64-pRSin*.09-reachR*.22);
  paws.left.rotation.set(.28+pLSin*.35+reachL*.8,.24-reachL*.4,-.18-pLSin*.15);
  paws.right.rotation.set(.28+pRSin*.35+reachR*.8,-.24+reachR*.4,.18+pRSin*.15);
  paws.group.visible=!reduced.matches || pawL>0 || pawR>0;
  const showSparks=streak>=3 || feverActive>0;
  sparkL.visible=sparkR.visible=showSparks;
  if(showSparks){
    sparkL.rotation.z=time*(feverActive>0?5.5:2.8);
    sparkR.rotation.z=-time*(feverActive>0?5.5:2.8);
  }
  // Update diegetic rainbow fever ring around pace button + soft edge vignette
  const circ=150.8;
  feverFill.style.strokeDashoffset=(circ*(1-fever)).toFixed(2);
  feverFill.style.stroke=feverActive>0?'#ffd93d':fever>.66?'#69e8c5':fever>.33?'#ffbd66':'#ff8ec2';
  feverRing.classList.toggle('hot',feverActive>0);
  const glowOp=feverActive>0?(.28+beat.beatPulse*.14).toFixed(3):'0';
  if(feverGlow.style.opacity!==glowOp)feverGlow.style.opacity=glowOp;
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
