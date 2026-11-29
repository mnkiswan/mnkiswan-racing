export function createDriving(car,keys,onSpeedChange=()=>{}){
 let speed=0;const maxSpeed=18,reverseSpeed=6,acceleration=9,brakePower=18,friction=3.2,steeringSpeed=1.8;
 function update(dt){
  const f=keys.KeyW||keys.ArrowUp,b=keys.KeyS||keys.ArrowDown,l=keys.KeyA||keys.ArrowLeft,r=keys.KeyD||keys.ArrowRight;
  if(f)speed+=acceleration*dt;else if(b)speed-=(speed>0?brakePower:acceleration)*dt;else speed-=Math.sign(speed)*Math.min(Math.abs(speed),friction*dt);
  if(keys.Space)speed-=Math.sign(speed)*Math.min(Math.abs(speed),brakePower*dt);
  speed=Math.max(-reverseSpeed,Math.min(maxSpeed,speed));
  const turn=steeringSpeed*Math.min(Math.abs(speed)/5,1)*Math.sign(speed)*dt;
  if(l)car.rotation.y+=turn;if(r)car.rotation.y-=turn;
  car.translateZ(-speed*dt);
  car.position.x=Math.max(-90,Math.min(90,car.position.x));car.position.z=Math.max(-90,Math.min(90,car.position.z));
  for(const w of car.userData.wheels||[]){w.rotation.z=Math.PI/2;w.rotation.y-=speed*dt/(car.userData.wheelRadius||.39);}
  if(keys.KeyR){car.position.set(0,.02,0);car.rotation.set(0,0,0);speed=0;keys.KeyR=false;}
  onSpeedChange(speed);
 }
 return {update,getSpeed:()=>speed,reset(){speed=0;car.position.set(0,.02,0);car.rotation.set(0,0,0);}};
}