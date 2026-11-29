import * as THREE from 'three';
export function createCar(color=0xd93636){
 const car=new THREE.Group();
 const bodyMat=new THREE.MeshStandardMaterial({color,roughness:.45});
 const glassMat=new THREE.MeshStandardMaterial({color:0x9ed8ed,roughness:.2});
 function box(w,h,d,mat,pos){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(...pos);m.castShadow=true;m.receiveShadow=true;car.add(m);return m;}
 box(1.9,.62,3.35,bodyMat,[0,.78,0]);
 box(1.48,.68,1.62,glassMat,[0,1.36,.22]);
 box(1.58,.14,1.72,bodyMat,[0,1.76,.22]);
 box(1.72,.16,.78,bodyMat,[0,1.08,-1.18]);
 box(1.72,.13,.55,bodyMat,[0,1.10,1.36]);
 const wheels=[], tireGeo=new THREE.CylinderGeometry(.39,.39,.32,24);
 const tireMat=new THREE.MeshStandardMaterial({color:0x242328});
 const hubGeo=new THREE.CylinderGeometry(.19,.19,.335,20);
 const hubMat=new THREE.MeshStandardMaterial({color:0xd8d1c3,metalness:.25});
 for(const [x,z] of [[-.98,-1.05],[.98,-1.05],[-.98,1.05],[.98,1.05]]){
  const wheel=new THREE.Group();wheel.position.set(x,.43,z);
  const tire=new THREE.Mesh(tireGeo,tireMat);tire.rotation.z=Math.PI/2;tire.castShadow=true;wheel.add(tire);
  const hub=new THREE.Mesh(hubGeo,hubMat);hub.rotation.z=Math.PI/2;wheel.add(hub);car.add(wheel);wheels.push(wheel);
 }
 const head=new THREE.MeshStandardMaterial({color:0xfff1ba,emissive:0xffd780,emissiveIntensity:.65});
 const tail=new THREE.MeshStandardMaterial({color:0xff4545,emissive:0x9b1111,emissiveIntensity:.35});
 for(const x of [-.62,.62]){box(.38,.2,.1,head,[x,.82,-1.70]);box(.34,.17,.1,tail,[x,.83,1.70]);}
 car.userData.wheels=wheels;car.userData.wheelRadius=.39;return car;
}