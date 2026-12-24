// Keep the user's chosen pace independent of transient touch interruptions.
export function movement(initiallyStopped=false){
  let parked=initiallyStopped, held=false;
  return {
    get stopped(){return held||parked},
    get parked(){return parked},
    hold(){held=true},
    release(){held=false},
    toggle(){parked=!parked}
  };
}

export function paceControl(unlock:()=>void){
  const pace=movement(matchMedia('(prefers-reduced-motion: reduce)').matches);
  const button=document.createElement('button');
  button.className='pace';
  function render(){
    button.setAttribute('aria-label',pace.parked?'Resume running':'Stop running');
    button.dataset.play=String(pace.parked);
  }
  function toggle(){
    unlock();
    pace.toggle();
    render();
  }
  button.onclick=toggle;
  button.oncontextmenu=e=>e.preventDefault();
  window.addEventListener('keydown',e=>{
    if(e.code==='Space' && e.target!==button){
      e.preventDefault();
      if(!e.repeat)toggle();
    }
  });
  window.addEventListener('blur',pace.release);
  render();
  document.body.append(button);
  return pace;
}
