export const length = 12;
export const laneWidth = 1.65;
export function sample(n:number, salt:number){
  let a=Math.imul(n,0x9e3779b1)^salt;
  a=Math.imul(a^(a>>>16),0x7feb352d);
  a=Math.imul(a^(a>>>15),0x846ca68b);
  return ((a^(a>>>16))>>>0)/4294967296;
}
export function trail(seed:number){
  const phase=sample(seed,753)*6.28;
  function hills(s:number,span:number,salt:number){
    const n=Math.floor(s/span),u=s/span-n;
    const a=sample(n,seed+salt),b=sample(n+1,seed+salt);
    return a+(b-a)*u*u*(3-2*u)-.5;
  }
  const x=(s:number)=>3.4*Math.sin(s*.075+phase)+hills(s,36,57)*10;
  const y=(s:number)=>1.18*Math.sin(s*.084+phase)+hills(s,26,91)*1.6;
  function piece(n:number){
    const roll=(k:number)=>sample(n,seed+k);
    const lane=Math.floor(roll(3)*3)-1;
    const region=Math.floor(n/9);
    const biome=world(region);
    const kind=n<2?'fruit':roll(4)<.35?'fruit':roll(5)<.5?'spring':'canopy';
    return {lane,biome,kind,roll};
  }
  // Alternate families to keep successive landscapes distinct.
  function world(region:number){
    if(region===0)return 0;
    return (region&1)+2*Number(sample(region,seed+431)>.5);
  }
  return {x,y,piece,world};
}
export function gesture(dx:number,dy:number){
  if(Math.max(Math.abs(dx),Math.abs(dy))<22)return 'tap';
  if(Math.abs(dx)>Math.abs(dy))return dx>0?'right':'left';
  return dy>0?'slide':'jump';
}
export function contact(kind:string,height:number,low:boolean){
  if(kind==='fruit')return 'collect';
  if(kind==='spring')return height>.65?'clear':'bounce';
  return low?'clear':'squish';
}

// Blend around a boundary even when the path is stopped midway through it.
export function transition(s:number){
  const span=length*9;
  const next=Math.floor((s+15)/span);
  const t=Math.min(1,Math.max(0,(s-next*span+15)/30));
  return {from:Math.max(0,next-1),to:next,mix:t*t*(3-2*t)};
}

export function passLead<T extends {lead:number}>(pets:T[],choice:number){
  const first=pets.reduce((a,b)=>a.lead<b.lead?a:b);
  const waiting=pets.filter(p=>p!==first);
  if(!waiting.length)return first;
  const challenger=waiting[Math.floor(choice*waiting.length)];
  // Exchange existing positions, keeping one pet in each slot.
  [first.lead,challenger.lead]=[challenger.lead,first.lead];
  return challenger;
}
