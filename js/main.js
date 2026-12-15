import * as THREE from 'three';
import {ROBOTS,loadRobotList} from './robots.js';import {FIELDS,SIZE,COLORS} from './fields.js';
import {registerBlocks,toolbox,genProgram,setDevices} from './blocks.js';
import {installExtra} from './extra.js';
import {installClaw} from './claw.js';
import {gridHit,cellInfo} from './fieldgrid.js';

const TEACHER=true;   // true: hiện nút LƯU ĐỀ cho giáo viên. Đổi thành false trước khi cho học sinh dùng.

import {getAll} from './store.js';

const L={colourPrimary:'#f1ae34',colourSecondary:'#f7c566',colourTertiary:'#c98a1f'};  
Object.assign(Blockly.Msg,{
 CONTROLS_IF_MSG_IF:'nếu',CONTROLS_IF_MSG_THEN:'thì',CONTROLS_IF_MSG_ELSE:'nếu không',CONTROLS_IF_MSG_ELSEIF:'nếu không thì nếu',
 CONTROLS_REPEAT_TITLE:'lặp lại %1 lần',CONTROLS_REPEAT_INPUT_DO:'',
 CONTROLS_WHILEUNTIL_OPERATOR_WHILE:'lặp lại khi',CONTROLS_WHILEUNTIL_OPERATOR_UNTIL:'lặp lại đến khi',
 LOGIC_OPERATION_AND:'và',LOGIC_OPERATION_OR:'hoặc',LOGIC_NEGATE_TITLE:'không %1',LOGIC_BOOLEAN_TRUE:'đúng',LOGIC_BOOLEAN_FALSE:'sai',
 VARIABLES_SET:'đặt %1 thành %2',VARIABLES_DEFAULT_NAME:'biến',NEW_VARIABLE:'Tạo biến',NEW_VARIABLE_TITLE:'Tên biến mới:'
}); 
const Vr={colourPrimary:'#f2a579',colourSecondary:'#f6c0a3',colourTertiary:'#c8805a'};
const VEXTHEME=Blockly.Theme.defineTheme('vex',{name:'vex',base:Blockly.Themes.Zelos,blockStyles:{logic_blocks:L,loop_blocks:L,math_blocks:L,text_blocks:L},fontStyle:{family:'system-ui,sans-serif',weight:'bold',size:12},componentStyles:{workspaceBackgroundColour:'#ffffff',toolboxBackgroundColour:'#f3f3f3',flyoutBackgroundColour:'#fafafa',flyoutOpacity:1,scrollbarColour:'#c9c9c9'}});
const $=id=>document.getElementById(id);
const renderer=new THREE.WebGLRenderer({canvas:$('c'),antialias:true});renderer.shadowMap.enabled=true;renderer.setPixelRatio(Math.min(devicePixelRatio,2));
const scene=new THREE.Scene();scene.background=new THREE.Color(0xbfd3ee);
const cam=new THREE.PerspectiveCamera(50,1,1,1000);cam.position.set(0,110,90);cam.lookAt(0,0,0);
scene.add(new THREE.HemisphereLight(0xffffff,0x667788,1.1));
const sun=new THREE.DirectionalLight(0xffffff,1);sun.position.set(60,120,50);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0004;sun.shadow.normalBias=.6;Object.assign(sun.shadow.camera,{left:-90,right:90,top:90,bottom:-90,near:10,far:300});scene.add(sun);
let jaws=null,F,ROB,sim,fieldG,botG,armG,mag,wheelsInfo,tool='',START={x:0,z:0,h:0},running=false,drag=null;
const ray=new THREE.Raycaster(),ground=new THREE.Plane(new THREE.Vector3(0,1,0),0);
function gridTex(w,d){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.fillStyle='#f4f7fb';g.fillRect(0,0,64,64);g.strokeStyle='#c3cfe0';g.lineWidth=3;g.strokeRect(0,0,64,64);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(w/10,d/10);t.anisotropy=8;return t}
const DISC={};   // mẫu đĩa 3D (models/disc.glb); chưa nạp xong thì tạm dùng hình trụ
function meshOf(o){const[k,c]=o.t.split('-'),s=SIZE[k];
 if(k=='disc'&&DISC[c]){const m=DISC[c].clone(true);m.traverse(n=>{if(n.isMesh)n.castShadow=true});m.position.set(o.x,DISC[c].userData.half,o.z);return m}
 const m=new THREE.Mesh(k=='cube'?new THREE.BoxGeometry(s,s,s):new THREE.CylinderGeometry(s/2,s/2,1,24),new THREE.MeshStandardMaterial({color:COLORS[c]}));m.castShadow=true;m.position.set(o.x,k=='cube'?s/2:.5,o.z);return m}
import('three/addons/loaders/GLTFLoader.js').then(({GLTFLoader})=>{const ld=new GLTFLoader();
 for(const col of ['red','green','blue'])ld.loadAsync(`models/${col}.glb`).then(g=>{
   if (col === 'green') {
  g.scene.traverse(n => {
    if (n.isMesh) {
      [].concat(n.material).forEach(m => {
        // Kiểm tra kênh xanh lá trội hơn hẳn kênh xanh dương và không phải màu xám/trắng
        if (m.color && m.color.g > 0.2 && m.color.g > m.color.b * 1.5 && m.color.b < 0.25) {
          m.color.set(COLORS.green);
        }
      });
    }
  });
}
  const src=g.scene,root=new THREE.Group(),V=()=>new THREE.Vector3();root.add(src);
  let sz=new THREE.Box3().setFromObject(src).getSize(V());
  if(sz.z<sz.y&&sz.z<=sz.x)src.rotation.x=-Math.PI/2;else if(sz.x<sz.y&&sz.x<sz.z)src.rotation.z=Math.PI/2;   // trục mỏng nhất = trục đứng
  root.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(root),c=b.getCenter(V());sz=b.getSize(V());
  const k=SIZE.disc/Math.max(sz.x,sz.z);root.scale.setScalar(k);root.position.copy(c).multiplyScalar(-k);   // co về đúng đường kính, tâm ở gốc
  const D=new THREE.Group();D.add(root);D.userData.half=sz.y*k/2;DISC[col]=D;
  if(sim&&fieldG)buildField();
 }).catch(e=>console.warn('Không nạp được đĩa '+col+':',e))});
function buildField(){if(fieldG)scene.remove(fieldG);fieldG=new THREE.Group();
 if(F.model)fieldG.add(F.model.clone(true));
 else{const fl=new THREE.Mesh(new THREE.BoxGeometry(F.w,1,F.d),new THREE.MeshStandardMaterial({map:gridTex(F.w,F.d)}));fl.receiveShadow=true;fl.position.y=-.5;fieldG.add(fl);
 for(const[x,z,w,d]of[[0,-F.d/2,F.w,2],[0,F.d/2,F.w,2],[-F.w/2,0,2,F.d],[F.w/2,0,2,F.d]]){const wl=new THREE.Mesh(new THREE.BoxGeometry(w,6,d),new THREE.MeshStandardMaterial({color:0x5a6b85}));wl.position.set(x,3,z);fieldG.add(wl)}}
 scene.add(fieldG);fieldG.trail=new THREE.Group();fieldG.add(fieldG.trail);fieldG.objs=new THREE.Group();fieldG.add(fieldG.objs);sim.objs.forEach(o=>{o.mesh=meshOf(o);fieldG.objs.add(o.mesh)})}
function buildBot(){if(botG)scene.remove(botG);const m=ROB.build();botG=m.g;armG=m.arm;mag=m.mag;wheelsInfo=m.wheels||null;jaws=m.jaws||null;if(m.pending){const r0=ROB;m.pending.then(()=>{if(ROB===r0){buildBot();mkWs()}}).catch(e=>{$('console').textContent+='Không tải được mô hình: '+e+'\n'})}botG.traverse(m=>{if(m.isMesh)m.castShadow=true});scene.add(botG)}
function halt(){RUN++;running=false;
 if(sim){sim.stop=true;sim.drv=0;sim.spin=0;sim.ledBtn={};if(sim.mot)sim.mot.run=0}
 for(const m of Object.values(ROB?.ledMeshes||{}))m.userData.set(null);   // tắt đèn LED
 document.querySelectorAll('#ledbtns .on').forEach(b=>b.classList.remove('on'))}

 function reset(){halt();$('console').textContent='';sim={objs:FIELDS_cur().objs.map(o=>({...o,s:SIZE[o.t.split('-')[0]]})),x:START.x,z:START.z,h:START.h,arm:90,held:null,mag:false,stop:false,bump:false,drv:0,spin:0,pen:false,pc:'#000000',sp:100,ts:100};F=FIELDS_cur();if(F.pending){const f0=F;F.pending.then(()=>{if(F===f0)reset()})}ROB=ROBOTS[$('robot').value];buildField();buildBot()}
const FIELDS_cur=()=>FIELDS[$('field').value];
function freeSpot(o,x,z){const k=o.s/2;if(Math.abs(x)>F.w/2-k||Math.abs(z)>F.d/2-k)return false;if(F.grid&&gridHit(F.grid,x,z,k))return false;
 for(const q of sim.objs)if(q!==o&&q!==sim.held&&Math.hypot(q.x-x,q.z-z)<k+q.s/2)return false;return true}
function botHit(x,z,h){const b=ROB.box,g=F.grid;   // thân xe (hình chữ nhật, xoay theo hướng) có chạm tường/vật cản không
 if(!b)return Math.abs(x)>F.w/2-ROB.r||Math.abs(z)>F.d/2-ROB.r||!!(g&&gridHit(g,x,z,ROB.r));
 const c=Math.cos(h),s=Math.sin(h),bad=(lx,lz)=>{const wx=x+lx*c-lz*s,wz=z+lx*s+lz*c;return g?cellInfo(g,wx,wz).blocked:Math.abs(wx)>F.w/2-1||Math.abs(wz)>F.d/2-1};
 for(const st of[g?g.cell:1,2]){const nx=Math.ceil((b.x1-b.x0)/st),nz=Math.ceil((b.z1-b.z0)/st);   // viền: dày; bên trong: thưa
  for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++)if((st===2||i===0||j===0||i===nx||j===nz)&&bad(b.x0+(b.x1-b.x0)*i/nx,b.z0+(b.z1-b.z0)*j/nz))return true}
 return false}
function objGap(o,x,z,h){const b=ROB.box;if(!b){const dx=o.x-x,dz=o.z-z;return{dx,dz,d:Math.hypot(dx,dz),mn:ROB.r+o.s/2}}   // khoảng cách từ vật tới điểm gần nhất của thân xe
 const c=Math.cos(h),s=Math.sin(h),ux=o.x-x,uz=o.z-z,qx=Math.max(b.x0,Math.min(b.x1,ux*c+uz*s)),qz=Math.max(b.z0,Math.min(b.z1,-ux*s+uz*c)),dx=ux-(qx*c-qz*s),dz=uz-(qx*s+qz*c);
 return{dx,dz,d:Math.hypot(dx,dz),mn:o.s/2}}
function hit(x,z){if(botHit(x,z,sim.h)&&!botHit(sim.x,sim.z,sim.h))return'wall';
 for(const o of sim.objs){if(o===sim.held||(ROB.magnets&&o.t.startsWith('disc')))continue;
  const{dx,dz,d,mn}=objGap(o,x,z,sim.h);if(d>=mn)continue;
  const k=(mn-d+.01)/(d||1),nx=o.x+(d?dx:Math.sin(sim.h))*k,nz=o.z+(d?dz:-Math.cos(sim.h))*k;
  if(!freeSpot(o,nx,nz))return o;o.x=nx;o.z=nz}
 return null}
const frame=()=>new Promise(r=>requestAnimationFrame(r));
let RUN=0;async function anim(total,fn,speed){const id=RUN;let done=0,last=performance.now();while(done<total){if(sim.stop||id!==RUN)throw'stop';await frame();const n=performance.now(),dt=Math.min((n-last)/1000,.05);last=n;const d=Math.min(speed*dt,total-done);if(!fn(d))break;done+=d}}
const R={ink(){if(!sim.pen)return;const m=new THREE.Mesh(new THREE.CylinderGeometry(.5,.5,.1,8),new THREE.MeshBasicMaterial({color:sim.pc}));m.position.set(sim.x,.1,sim.z);fieldG.trail.add(m)},
 print(t){const c=$('console');c.textContent+=t+'\n';c.scrollTop=1e9},setsp(v){sim.sp=v*2},setts(v){sim.ts=v*2},sethead(a){sim.h=a*Math.PI/180},
 pen(d){sim.pen=d=='down'},pcol(c){sim.pc=c},fwd(k){sim.spin=0;sim.drv=k},spin(k){sim.drv=0;sim.spin=k},stopd(){sim.drv=0;sim.spin=0},
 async turnTo(a){let d=((a-R.heading())%360+360)%360;if(d>180)d-=360;await R.turn(d)},done(){return!R.moving()},moving(){return!!(sim.drv||sim.spin)},tick:async()=>{if(sim.stop)throw'stop';await frame()},wait:async s=>{await anim(s,d=>1,1)},
 async drive(cm){sim.bump=false;const k=Math.sign(cm);await anim(Math.abs(cm),d=>{const h=sim.h,nx=sim.x+Math.sin(h)*d*k,nz=sim.z-Math.cos(h)*d*k;if(hit(nx,nz)){sim.bump=true;return false}sim.x=nx;sim.z=nz;R.ink();return true},.25*sim.sp)},
 async turn(deg){const k=Math.sign(deg);await anim(Math.abs(deg),d=>{sim.h+=d*k*Math.PI/180;return true},1.2*sim.ts)},
 async arm(a){const t=90-a;await anim(Math.abs(t-sim.arm)||0,d=>{sim.arm+=Math.sign(t-sim.arm)*d;return true},60);sim.arm=t;R.magnet(sim.mag)},
 magnet(on){sim.mag=on;if(!on){sim.held=null;return}if(!ROB.devices.includes('arm')||sim.arm>15)return;const px=sim.x+Math.sin(sim.h)*ROB.r*1.4,pz=sim.z-Math.cos(sim.h)*ROB.r*1.4;
  for(const o of sim.objs)if(Math.hypot(o.x-px,o.z-pz)<7){sim.held=o;break}},
 dist(){for(let d=0;d<200;d+=1){const x=sim.x+Math.sin(sim.h)*((ROB.eyeF??ROB.r)+d),z=sim.z-Math.cos(sim.h)*((ROB.eyeF??ROB.r)+d);if(Math.abs(x)>F.w/2||Math.abs(z)>F.d/2)return d;for(const o of sim.objs)if(o!==sim.held&&Math.hypot(o.x-x,o.z-z)<o.s/2)return d}return 200},
 bump(){return sim.bump},heading(){return((sim.h*180/Math.PI)%360+360)%360},
 eye(){for(let d=0;d<8;d+=1){const x=sim.x+Math.sin(sim.h)*((ROB.eyeF??ROB.r)+d),z=sim.z-Math.cos(sim.h)*((ROB.eyeF??ROB.r)+d);for(const o of sim.objs)if(Math.hypot(o.x-x,o.z-z)<o.s/2)return o.t.split('-')[1]}return'none'}};
  R.canTurn=h=>{if(!botHit(sim.x,sim.z,h)||botHit(sim.x,sim.z,sim.h))return true;   // quệt tường thì xe bị đẩy nhích ra
  for(let d=.25;d<=6;d+=.25)for(let i=0;i<16;i++){const a=i*Math.PI/8,x=sim.x+Math.cos(a)*d,z=sim.z+Math.sin(a)*d;if(!botHit(x,z,h)){sim.x=x;sim.z=z;return true}}
  return false};
 installExtra({R,S:()=>sim,ROB:()=>ROB,hit,anim,frame,THREE,field:()=>fieldG,F:()=>F});
 installClaw({R,S:()=>sim,ROB:()=>ROB,anim,rig:()=>jaws});
 function update(dt){R.updateClaw(dt);if(sim.drv){const d=.25*sim.sp*dt*sim.drv,nx=sim.x+Math.sin(sim.h)*d,nz=sim.z-Math.cos(sim.h)*d;if(hit(nx,nz)){sim.drv=0;sim.bump=true}else{sim.x=nx;sim.z=nz;sim.bump=false;R.ink()}}if(sim.spin){const nh=sim.h+sim.spin*1.2*sim.ts*dt*Math.PI/180;if(R.canTurn(nh))sim.h=nh;else{sim.spin=0;sim.bump=true}}botG.position.set(sim.x,0,sim.z);botG.rotation.y=-sim.h;if(armG)armG.rotation.x=THREE.MathUtils.degToRad(sim.arm-90)*-1;
 if(sim.held&&!ROB.magnets?.length&&!ROB.claw){sim.held.x=sim.x+Math.sin(sim.h)*ROB.r*1.4;sim.held.z=sim.z-Math.cos(sim.h)*ROB.r*1.4;}
 sim.objs.forEach(o=>o.mesh&&o.mesh.position.set(o.x,o.mesh.position.y,o.z));
 $('mon').textContent=`x:${sim.x.toFixed(0)} z:${sim.z.toFixed(0)} hướng:${R.heading().toFixed(0)}°`+(ROB.devices.includes('distance')?` kc:${R.distMM(null,10).toFixed(0)}`:'')}
const cs={az:0,pol:.95,r:140,tx:0,tz:0,follow:false,moved:false};
function placeCam(){const f=cs.follow,az=f?-sim.h:cs.az,tx=f?sim.x:cs.tx,tz=f?sim.z:cs.tz,sp=Math.sin(cs.pol);
 cam.position.set(tx+cs.r*sp*Math.sin(az),cs.r*Math.cos(cs.pol),tz+cs.r*sp*Math.cos(az));cam.lookAt(tx,0,tz)}
window.__cam={top(){Object.assign(cs,{follow:false,pol:.12,az:0,r:150})},iso(){Object.assign(cs,{follow:false,pol:.95,az:0,r:140,tx:0,tz:0})},follow(){Object.assign(cs,{follow:true,pol:1.0,r:55})}};
{const cv=$('c');let last=null;const T=new Map();let pinch=0;const tdist=()=>{const[a,b]=[...T.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
 cv.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'){T.set(e.pointerId,{x:e.clientX,y:e.clientY});if(T.size===2){pinch=tdist();last=null;cs.moved=true;return}}});
 cv.addEventListener('pointermove',e=>{if(!T.has(e.pointerId))return;T.set(e.pointerId,{x:e.clientX,y:e.clientY});if(T.size===2&&pinch){const d=tdist();cs.r=Math.min(400,Math.max(35,cs.r*pinch/d));pinch=d}});
 const tup=e=>{T.delete(e.pointerId);if(T.size<2)pinch=0};cv.addEventListener('pointerup',tup);cv.addEventListener('pointercancel',tup);
 cv.addEventListener('pointerdown',e=>{if(T.size>1)return;if(e.button===0&&grab(e)){cv.setPointerCapture(e.pointerId);return}last={x:e.clientX,y:e.clientY,b:e.buttons};cs.moved=false;cv.setPointerCapture(e.pointerId)});
 cv.addEventListener('pointermove',e=>{if(T.size>1)return;if(drag){dragTo(e);return}if(!e.buttons)cv.style.cursor=!running&&overBot(e)?'grab':'';if(!last||!e.buttons)return;const dx=e.clientX-last.x,dy=e.clientY-last.y;if(Math.abs(dx)+Math.abs(dy)<3&&!cs.moved)return;cs.moved=true;last.x=e.clientX;last.y=e.clientY;
  if(e.buttons&2){const k=cs.r*.0016;cs.tx-=dx*k*Math.cos(cs.az);cs.tz+=dx*k*Math.sin(cs.az);cs.tx-=dy*k*Math.sin(cs.az);cs.tz-=dy*k*Math.cos(cs.az)}
  else{cs.az-=dx*.008;cs.pol=Math.min(1.45,Math.max(.12,cs.pol-dy*.008))}});
 cv.addEventListener('pointerup',()=>{last=null;if(drag){if(drag.o)F.objs=sim.objs.map(o=>({t:o.t,x:o.x,z:o.z}));drag=null;cv.style.cursor='grab'}setTimeout(()=>{cs.moved=false},0)});
 cv.addEventListener('wheel',e=>{e.preventDefault();if(drag){if(!drag.o){const nh=sim.h+Math.sign(e.deltaY)*Math.PI/12;if(R.canTurn(nh))sim.h=START.h=nh}return}cs.r=Math.min(400,Math.max(35,cs.r*(1+e.deltaY*.001)))},{passive:false})}
const AX=new THREE.Vector3(0,0,1);
function spinWheels(){const L=wheelsInfo;if(sim.px===undefined){sim.px=sim.x;sim.pz=sim.z;sim.ph=sim.h}
 if(L){const fwd=(sim.x-sim.px)*Math.sin(sim.h)-(sim.z-sim.pz)*Math.cos(sim.h),dh=sim.h-sim.ph;
  for(const w of L.list){const lin=fwd+(w.side<0?1:-1)*dh*L.half;w.m.rotateOnAxis(AX,w.s*(-lin/L.rw))}}
 sim.px=sim.x;sim.pz=sim.z;sim.ph=sim.h}
let lastT=performance.now();function loop(){const nT=performance.now(),dt=Math.min((nT-lastT)/1000,.05);lastT=nT;const v=$('view');if(renderer.domElement.width!=v.clientWidth||renderer.domElement.height!=v.clientHeight){renderer.setSize(v.clientWidth,v.clientHeight,false);cam.aspect=v.clientWidth/v.clientHeight;cam.updateProjectionMatrix()}update(dt);R.updateRays();spinWheels();placeCam();renderer.render(scene,cam);requestAnimationFrame(loop)}
// chỉnh sân
function target(e){if(!botG||!pick(e))return null;const hb=ray.intersectObject(botG,true)[0],ho=fieldG?ray.intersectObjects(fieldG.objs.children,true)[0]:null;   // vật hoặc xe gần camera nhất dưới con trỏ
 if(ho&&(!hb||ho.distance<hb.distance)){let n=ho.object;while(n&&n.parent!==fieldG.objs)n=n.parent;const o=sim.objs.find(q=>q.mesh===n);if(o)return{o}}
 return hb?{bot:true}:null}
function overBot(e){return!!target(e)}
function grab(e){if(running)return false;const t=target(e);if(!t)return false;const p=pick(e),c=t.o||sim;drag={o:t.o,dx:c.x-p.x,dz:c.z-p.z};cs.moved=true;$('c').style.cursor='grabbing';return true}
function dragObj(o,x,z){const ok=(x,z)=>{if(!freeSpot(o,x,z))return false;if(o.t.startsWith('disc'))return true;const q=objGap({x,z,s:o.s},sim.x,sim.z,sim.h);return q.d>=q.mn};   // đĩa được nằm dưới gầm xe, khối thì không
 if(ok(x,z)){o.x=x;o.z=z}else if(ok(x,o.z))o.x=x;else if(ok(o.x,z))o.z=z}
function dragTo(e){const p=pick(e);if(!p)return;if(drag.o)return dragObj(drag.o,p.x+drag.dx,p.z+drag.dz);const x=p.x+drag.dx,z=p.z+drag.dz,ok=(x,z)=>!botHit(x,z,sim.h)&&!sim.objs.some(o=>{if(!o.t.startsWith('cube'))return false;const q=objGap(o,x,z,sim.h);return q.d<q.mn});
 if(ok(x,z)){sim.x=x;sim.z=z}else if(ok(x,sim.z))sim.x=x;else if(ok(sim.x,z))sim.z=z;START.x=sim.x;START.z=sim.z}

$('palette').onclick=e=>{const b=e.target.closest('button');if(b)tool=b.dataset.t};
function pick(e){const r=$('c').getBoundingClientRect();ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1),cam);const p=new THREE.Vector3();return ray.ray.intersectPlane(ground,p)?p:null}
$('c').onclick=e=>{if(cs.moved||!tool)return;const p=pick(e);if(!p)return;const o={t:tool,x:p.x,z:p.z,s:SIZE[tool.split('-')[0]]};o.mesh=meshOf(o);fieldG.objs.add(o.mesh);sim.objs.push(o);F.objs.push({t:o.t,x:o.x,z:o.z})};
$('c').oncontextmenu=e=>{e.preventDefault();if(cs.moved)return;const p=pick(e);if(!p)return;let b=null,bd=8;sim.objs.forEach(o=>{const d=Math.hypot(o.x-p.x,o.z-p.z);if(d<bd){bd=d;b=o}});if(b){fieldG.objs.remove(b.mesh);sim.objs=sim.objs.filter(o=>o!==b);F.objs=sim.objs.map(o=>({t:o.t,x:o.x,z:o.z}))}};
// UI
registerBlocks();let ws;
await loadRobotList();if(!Object.keys(ROBOTS).length)alert('Chưa có robot nào: kiểm tra file models/robots.json');
for(const[k,v]of Object.entries(ROBOTS))$('robot').add(new Option(v.name,k));
for(const[k,v]of Object.entries(FIELDS))$('field').add(new Option(v.name,k));
function mkWs(){setDevices(ROBOTS[$('robot').value]);const xml=ws?Blockly.serialization.workspaces.save(ws):null;if(ws)ws.dispose();const tb=toolbox(ROBOTS[$('robot').value].devices);ws=Blockly.inject('blockly',{renderer:'zelos',theme:VEXTHEME,zoom:{controls:false,startScale:.75,wheel:true},trashcan:false,toolbox:tb});window.__ws=ws;ws.registerButtonCallback('CREATE_VAR',b=>Blockly.Variables.createVariableButtonHandler(b.getTargetWorkspace()));ws.createVariable('myVariable',null,'v_my');ws.getToolbox().getToolboxItems().forEach((it,i)=>{const d=it.getDiv&&it.getDiv();if(d&&tb.contents[i])d.style.setProperty('--c',tb.contents[i].colour)});if(!xml){const h=ws.newBlock('go_start');h.initSvg();h.render();h.moveBy(80,60)}if(xml)try{Blockly.serialization.workspaces.load(xml,ws)}catch(e){}}
$('robot').onchange=async()=>{const rb=ROBOTS[$('robot').value];try{if(rb.load)await rb.load()}catch(e){}setDevices(rb);mkWs();reset()};$('field').onchange=()=>{const f=FIELDS[$('field').value],s=f.start;START=s?{x:s.x,z:s.z,h:(s.h||0)*Math.PI/180}:{x:0,z:0,h:0};running=false;
 if(f.robot&&ROBOTS[f.robot]&&$('robot').value!==f.robot){$('robot').value=f.robot;$('robot').dispatchEvent(new Event('change'))}else reset()};$('reset').onclick=()=>{running=false;reset()};$('stop').onclick=halt;
$('run').onclick=async()=>{RUN++;sim.stop=true;await frame();reset();running=true;const id=RUN,code=genProgram(ws),Rr=new Proxy(R,{get:(t,k)=>{const v=t[k];return typeof v==='function'?(...a)=>{if(id!==RUN)throw'stop';return v.apply(t,a)}:v}});try{await new(Object.getPrototypeOf(async function(){}).constructor)('R',code)(Rr)}catch(e){if(e!=='stop')console.error(e)}};
const rotBot=a=>{if(running)return;const nh=sim.h+a*Math.PI/180;if(R.canTurn(nh))sim.h=START.h=nh};   // xoay xe tại chỗ trước khi chạy
for(const[id,a]of[['rotL',-15],['rotR',15]]){const b=$(id);if(b)b.onclick=()=>rotBot(a)}
setInterval(()=>['rotL','rotR'].forEach(id=>$(id)?.toggleAttribute('disabled',running)),200);


// Nút LƯU ĐỀ (chỉ cho giáo viên)
{const b=$('saveField');if(b&&!TEACHER)b.remove();else if(b)b.onclick=async()=>{
 const n=prompt('Tên đề (học sinh sẽ thấy):',F.name);if(!n)return;const d=prompt('Yêu cầu của đề (có thể bỏ trống):',F.desc||'')||'';
 const slug=n.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[đĐ]/g,'d').replace(/[^\w-]+/g,'-').replace(/^-|-$/g,'').toLowerCase(),fn=slug+'.vexfield';
 const down=(blob,name)=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click()};
 const j={name:n,desc:d,robot:$('robot').value,start:{x:+START.x.toFixed(1),z:+START.z.toFixed(1),h:Math.round(START.h*180/Math.PI)},objs:F.objs.map(o=>({t:o.t,x:+o.x.toFixed(1),z:+o.z.toFixed(1)}))};
 let glb=null;
 if(F.model){if(F.src)j.model=F.src;   // sửa lại đề cũ: sân đã nằm trong fields/ rồi
  else{const rec=(await getAll()||[]).find(m=>m.id===$('field').value);if(!rec){alert('Không tìm thấy file sân 3D trong trình duyệt. Hãy nhập lại sân rồi lưu.');return}
   glb=slug+'-san.glb';j.model='fields/'+glb;down(new Blob([rec.data],{type:'model/gltf-binary'}),glb)}   // tải luôn file sân, tên khớp với đề
  Object.assign(j,{unit:F.unit||'auto',up:F.up||'auto'})}
 else Object.assign(j,{w:F.w,d:F.d});
 setTimeout(()=>down(new Blob([JSON.stringify(j,null,1)],{type:'application/json'}),fn),glb?500:0);
 alert('Đã tải: '+fn+(glb?' và '+glb:'')+'\n1. Chép '+(glb?'cả 2 file':'file')+' vào thư mục fields/\n2. Thêm "'+fn+'" vào fields/index.json\nLink cho học sinh: ?san='+slug)}}
mkWs();reset();loop();


