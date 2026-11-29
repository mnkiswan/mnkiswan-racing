const ALLOWED=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyR']);
export function createControls(){
 const keys=Object.create(null);
 window.addEventListener('keydown',e=>{if(ALLOWED.has(e.code)){e.preventDefault();keys[e.code]=true;}});
 window.addEventListener('keyup',e=>{keys[e.code]=false;});
 window.addEventListener('blur',()=>{for(const k of Object.keys(keys))keys[k]=false;});
 return keys;
}