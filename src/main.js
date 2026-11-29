import * as THREE from 'three';
import {createCar} from './car.js';
import {createControls} from './controls.js';
import {createDriving} from './driving.js';
import './style.css';

const scene=new THREE.Scene();scene.background=new THREE.Color(0x9ed8ed);scene.fog=new THREE.Fog(0x9ed8ed,85,190);
const camera=new THREE.PerspectiveCamera(60,innerWidth/innerHeight,.1,500);camera.position.set(0,8,13);
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;document.querySelector('#app').appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xfff4dc,0x78965b,2));
const sun=new THREE.DirectionalLight(0xffefd0,2.8);sun.position.set(15,25,10);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-45;sun.shadow.camera.right=45;sun.shadow.camera.top=45;sun.shadow.camera.bottom=-45;scene.add(sun);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(220,220),new THREE.MeshStandardMaterial({color:0x8ebd68,roughness:1}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
const road=new THREE.Mesh(new THREE.PlaneGeometry(8,190),new THREE.MeshStandardMaterial({color:0x77777d,roughness:.95}));road.rotation.x=-Math.PI/2;road.position.y=.025;road.receiveShadow=true;scene.add(road);
const dashMat=new THREE.MeshBasicMaterial({color:0xfff5df});for(let z=-92;z<=92;z+=7){const d=new THREE.Mesh(new THREE.PlaneGeometry(.14,3.2),dashMat);d.rotation.x=-Math.PI/2;d.position.set(0,.045,z);scene.add(d);}
const markerMat=new THREE.MeshStandardMaterial({color:0xf4dfad});for(let z=-85;z<=85;z+=17)for(const x of [-5.2,5.2]){const m=new THREE.Mesh(new THREE.BoxGeometry(.22,.65,.22),markerMat);m.position.set(x,.32,z);m.castShadow=true;scene.add(m);}
const car=createCar();car.position.set(0,.02,0);scene.add(car);
const keys=createControls();const speedValue=document.querySelector('#speed-value');const driving=createDriving(car,keys,s=>speedValue.textContent=`${Math.round(Math.abs(s)*5)} km/h`);
document.querySelector('#reset-button').addEventListener('click',()=>driving.reset());
const offset=new THREE.Vector3(0,7.5,12.5),desired=new THREE.Vector3(),target=new THREE.Vector3(),worldOffset=new THREE.Vector3();
function updateCamera(dt){worldOffset.copy(offset).applyQuaternion(car.quaternion);desired.copy(car.position).add(worldOffset);camera.position.lerp(desired,1-Math.exp(-5*dt));target.set(car.position.x,car.position.y+.8,car.position.z);camera.lookAt(target);}
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
let previous=performance.now();renderer.setAnimationLoop(t=>{const dt=Math.min((t-previous)/1000,.05);previous=t;driving.update(Math.max(0,dt));updateCamera(Math.max(0,dt));renderer.render(scene,camera);});
