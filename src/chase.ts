// A short windup makes the burst legible. The camera never snaps to the pets.
export const lap=5.4;
function ramp(t:number,from:number,to:number){
  const k=Math.max(0,Math.min(1,(t-from)/(to-from)));
  return k*k*(3-2*k);
}
export function chase(t:number){
  const phase=t%lap;
  const round=Math.floor(t/lap);
  const wind=ramp(phase,.12,.61)*(1-ramp(phase,.61,1));
  const dash=ramp(phase,.72,1.48)*(1-ramp(phase,2.62,3.46));
  const skid=ramp(phase,2.68,3.04)*(1-ramp(phase,3.04,3.86));
  const wobble=Math.sin((phase-3)*15)*skid;
  const hop=Math.sin(Math.PI*ramp(phase,2.43,3.18));
  return {phase,round,wind,dash,skid,wobble,hop};
}
export function chasePosition(t:number,rank:number,mirror:number){
  const c=chase(t);
  const it=rank===(c.round+1)%2;
  const dir=mirror;
  const p=c.phase;
  const swing=Math.sin((p-.84)*3.25)*c.dash;
  // The leader dodges sideways. The pursuer runs straight past and brakes.
  const side=it ? -1.05+.78*swing+2.24*ramp(p,2.32,3.28)-.23*c.wobble
    : 1.19+.52*Math.sin(p*3.25)*c.dash-2.24*ramp(p,2.05,2.84);
  const distance=it ? 7.1+.52*c.wind-3.85*ramp(p,.83,3.05)+1.32*ramp(p,3.4,4.7)
    : 4.57+1.33*c.dash+2.53*ramp(p,2.36,4.4);
  return {it,side:side*dir,distance,lean:dir*(it?-.34*c.dash+.53*c.skid+.23*c.wobble:.36*c.hop)};
}
export function paceStep(speed:number,dt:number,progress:number,burst:number,stopped:boolean,reduced:boolean){
  if(stopped)return 0;
  if(reduced)return 3.1;
  const target=4.65+.4*Math.sin(progress*.033)+burst;
  return speed+(target-speed)*(1-Math.exp(-3.5*dt));
}
