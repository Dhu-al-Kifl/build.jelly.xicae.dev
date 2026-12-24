export const species=['bunny','axolotl','kitty','duck','bear','octo','sheep'] as const;
type Species=typeof species[number];
const key='jelly.playmates.v1';
const known=(value:unknown):value is Species=>species.some(s=>s===value);

// Only store a companion and its keepsakes, never activity timestamps.
export function album(){
  let buddy:Species='bunny';
  const flowers=new Set<Species>();
  try{
    const saved=JSON.parse(localStorage.getItem(key)||'null');
    if(known(saved?.buddy))buddy=saved.buddy;
    if(Array.isArray(saved?.flowers))for(const pet of saved.flowers)if(known(pet))flowers.add(pet);
  }catch{/* Private browsing can disable storage. */}
  function remember(pet:Species,bloom=false){
    buddy=pet;
    if(bloom)flowers.add(pet);
    try{localStorage.setItem(key,JSON.stringify({buddy,flowers:[...flowers]}))}catch{}
  }
  return {get buddy(){return buddy},flowers,remember};
}

export function rally(){
  let flight:'offer'|'return'|'fetch'='offer';
  let elapsed=0, hits=0;
  function duration(){
    return flight==='offer'?1.95-.18*hits:flight==='return'?.7:.95;
  }
  function begin(next:typeof flight){
    elapsed=0;
    flight=next;
  }
  return {
    get flight(){return flight},
    get progress(){return elapsed/duration()},
    get hits(){return hits},
    reset(){hits=0;begin('offer')},
    hit(){
      if(flight!=='offer'||elapsed<.22)return false;
      hits++;
      begin('return');
      return true;
    },
    tick(dt:number){
      elapsed+=dt;
      if(elapsed<duration())return null;
      if(flight==='offer'){hits=0;begin('fetch');return 'miss'}
      const event=flight==='fetch'?'retry':hits===3?'flower':'pass';
      if(event==='flower')hits=0;
      begin('offer');
      return event;
    }
  };
}
