import './style.css';

const query = new URLSearchParams(location.search);
if(query.has('classic') || query.has('islands')) void import('./main');
else void import('./runner');

// Touch activation is available on release. Leave an intentional exit alone.
const root=document.documentElement as HTMLElement & {webkitRequestFullscreen?:()=>void};
let attempted=false;
function enter(){
  if(attempted || document.fullscreenElement)return;
  attempted=true;
  try{
    if(root.requestFullscreen)void root.requestFullscreen({navigationUI:'hide'}).catch(()=>{});
    else root.webkitRequestFullscreen?.();
  }catch{/* An embedded browser can deny fullscreen. Keep the game playable. */}
}
window.addEventListener('pointerup',enter,{once:true,capture:true});
window.addEventListener('click',enter,{once:true,capture:true});
