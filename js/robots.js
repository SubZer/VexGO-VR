import * as THREE from 'three';
import {pickFront,autoDevices,describe} from './autodev.js';
import {findClaw,rigClaw} from './claw.js';
// Mô hình Code Base (cm, trước = -z). devices quyết định khối lệnh hiển thị.
// ===== Robot nạp từ file GLB do xưởng lắp ráp xuất ra (tên node = mã linh kiện) =====
const WHEEL=/^228-2500-(143|1383|1384|154|207)(_\d+)?$/,EYE=/^269-6695/,MAG=/^269-6702/,LED=/^269-6696/;
const EYE_Z=-79.9,EYE_T=9.4;                           // mắt: tâm khối (local z) và nửa bề dày; thấu kính ở mặt +EYE_T hoặc -EYE_T
const MAG_FACE=[29.1,17.5,0],LED_FACE=[28.3,11.1,0];   // tâm mặt hoạt động của nam châm / LED (local, mm); pháp tuyến = +y linh kiện
const FRONT={'+x':0,'-x':Math.PI,'+y':-Math.PI/2,'-y':Math.PI/2}; // hướng "phía trước" trong hệ toạ độ xưởng lắp ráp
function prep(rb,cfg){
 const s=rb.src,M4=THREE.Matrix4,V=THREE.Vector3;s.updateMatrixWorld(true);
 const list=re=>{const a=[];s.traverse(o=>{if(re.test(o.name))a.push(o)});return a},w=list(WHEEL);
 const pv=new V(),c=new V();let gz=1e9,rw=0;
 for(const o of w){o.getWorldPosition(c);pv.add(c);const b=new THREE.Box3().setFromObject(o);gz=Math.min(gz,b.min.z);rw=Math.max(rw,b.getSize(new V()).toArray().sort((a,b)=>b-a)[0]/2)}
 if(w.length)pv.divideScalar(w.length);else{const b=new THREE.Box3().setFromObject(s);gz=b.min.z}
 let front=cfg.front||'+x',autoFront=false;
 if(front==='auto'){const wp=w.map(o=>o.getWorldPosition(new V())),dp=[...list(EYE),...list(MAG),...list(LED),...list(/^228-2500-1199/)].map(o=>o.getWorldPosition(new V()));front=pickFront(wp,dp,pv);autoFront=true}
 // xưởng: Z lên, mm  ->  simulator: Y lên, cm, trước = -Z; gốc = tâm các bánh, mặt đất y=0
 rb.mat=new M4().makeRotationY(Math.PI/2).multiply(new M4().makeRotationX(-Math.PI/2)).multiply(new M4().makeScale(.1,.1,.1))
  .multiply(new M4().makeRotationZ(FRONT[front])).multiply(new M4().makeTranslation(-pv.x,-pv.y,-gz));
 const P=(o,x,y,z)=>new V(x,y,z).applyMatrix4(o.matrixWorld).applyMatrix4(rb.mat);          // điểm local -> hệ simulator
 const face=(o,f)=>{const p=P(o,...f),d=P(o,f[0],f[1]+1,f[2]).sub(p).normalize(),u=P(o,f[0]+1,f[1],f[2]).sub(p).normalize();return{x:p.x,y:p.y,z:p.z,dx:d.x,dy:d.y,dz:d.z,ux:u.x,uy:u.y,uz:u.z}};
 const eyeOf=o=>{const a=P(o,0,EYE_T,EYE_Z),b=P(o,0,-EYE_T,EYE_Z),vert=Math.abs(a.y-b.y)>.7*a.distanceTo(b),far=p=>Math.hypot(p.x,p.z);
  const[out,inn]=vert?(a.y<b.y?[a,b]:[b,a]):(far(a)>far(b)?[a,b]:[b,a]),d=new V().subVectors(out,inn).normalize();   // đứng: nhìn xuống; ngang: nhìn ra ngoài xe
  return{x:out.x,y:out.y,z:out.z,dx:d.x,dy:d.y,dz:d.z}};
 rb.claw=findClaw(s,rb.mat);const jawNames=new Set(rb.claw?rb.claw.jaws.flatMap(j=>j.names):[]);
 let rr=0,hx=0,bx0=1e9,bx1=-1e9,bz0=1e9,bz1=-1e9;
 s.traverse(o=>{if(/^228-/.test(o.name)&&!jawNames.has(o.name)){const b=new THREE.Box3().setFromObject(o);for(const x of[b.min.x,b.max.x])for(const y of[b.min.y,b.max.y]){const p=new V(x,y,0).applyMatrix4(rb.mat);rr=Math.max(rr,Math.hypot(p.x,p.z));bx0=Math.min(bx0,p.x);bx1=Math.max(bx1,p.x);bz0=Math.min(bz0,p.z);bz1=Math.max(bz1,p.z)}}});
 for(const o of w)hx+=Math.abs(new V().setFromMatrixPosition(o.matrixWorld).applyMatrix4(rb.mat).x);
 const byX=(a,b)=>a.x-b.x,eyes=list(EYE).map(eyeOf).sort(byX),mags=list(MAG).map(o=>face(o,MAG_FACE)).sort(byX),leds=list(LED).map(o=>face(o,LED_FACE)).sort(byX);
 eyes.forEach((e,i)=>{e.id='e'+(i+1);e.name=e.dy<-.5?'Mắt dưới':eyes.length==1?'Mắt trước':eyes.length==2?(i?'Mắt phải':'Mắt trái'):'Mắt '+(i+1)});
 mags.forEach((m,i)=>{m.id='m'+(i+1);m.name='Nam châm'});leds.forEach((l,i)=>{l.id='l'+(i+1);l.name='LEDBumper'+(i+1)});
 const hz=eyes.filter(e=>e.dy>-.5);
 rb.r=rr||9;rb.box=bx1>bx0?{x0:bx0,x1:bx1,z0:bz0,z1:bz1}:null;rb.eyeF=hz.length?hz.reduce((t,e)=>t-e.z,0)/hz.length:undefined;rb.rw=(rw||25)/10;rb.half=w.length?hx/w.length:6;
 rb.eyes=eyes;rb.dists=eyes;rb.magnets=mags;rb.leds=leds;
 const un=new Map();s.traverse(o=>{const m=/^(269-\d{4})/.exec(o.name);if(m&&!/^269-(6685|6695|6696|6702)$/.test(m[1])&&!(rb.claw&&m[1]==='269-6690'))un.set(m[1],(un.get(m[1])||0)+1)});
 if(!cfg.devices)rb.devices=autoDevices({wheels:w.length,eyes,mags:mags.length,leds:leds.length});   // không khai báo thì tự nhận theo linh kiện
  if(!cfg.devices&&rb.claw)rb.devices.push('motor');
 rb.summary=describe({wheels:w.length,eyes,mags:mags.length,leds:leds.length,unknown:[...un],front,autoFront});
}
// ===== Đèn LED: nắp vuông bo góc phát sáng như LED Bumper thật, kèm quầng sáng toả ra =====
let HALO=null;
const rrect=(g,x,y,w,h,r)=>{g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()};
const css=(hex,k)=>'#'+new THREE.Color(hex).lerp(new THREE.Color(1,1,1),k).getHexString();
function drawCap(g,hex){g.clearRect(0,0,128,128);rrect(g,4,4,120,120,34);   // viền nắp: trắng khi tắt, màu pastel khi sáng
 if(hex==null)g.fillStyle='#e8ecef';else{const r=g.createRadialGradient(64,64,8,64,64,76);r.addColorStop(0,css(hex,.6));r.addColorStop(1,css(hex,.1));g.fillStyle=r}
 g.fill();rrect(g,26,26,76,76,22);g.fillStyle='#8c9293';g.fill();   // mảng xám ở giữa
 if(hex!=null){g.globalAlpha=.3;g.fillStyle=css(hex,0);g.fill();g.globalAlpha=1}}
export function makeLamp(l){
 const g=new THREE.Group(),cv=document.createElement('canvas');cv.width=cv.height=128;const cx=cv.getContext('2d'),tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;
 if(!HALO){const h=document.createElement('canvas');h.width=h.height=128;const c=h.getContext('2d'),r=c.createRadialGradient(64,64,0,64,64,64);
  r.addColorStop(0,'rgba(255,255,255,.95)');r.addColorStop(.25,'rgba(255,255,255,.5)');r.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=r;c.fillRect(0,0,128,128);HALO=new THREE.CanvasTexture(h);HALO.colorSpace=THREE.SRGBColorSpace}
 const plate=new THREE.Mesh(new THREE.PlaneGeometry(2.3,2.3),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
 const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:HALO,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false}));halo.scale.setScalar(6.5);halo.position.z=.6;
 g.add(plate,halo);
 const n=new THREE.Vector3(l.dx,l.dy,l.dz).normalize(),u=new THREE.Vector3(l.ux??1,l.uy??0,l.uz??0);u.addScaledVector(n,-u.dot(n));   // trục ngang của nắp = trục x của linh kiện
 if(u.lengthSq()<1e-6){u.set(1,0,0).addScaledVector(n,-n.x);if(u.lengthSq()<1e-6)u.set(0,1,0)}u.normalize();
 g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(u,new THREE.Vector3().crossVectors(n,u),n));
 g.position.set(l.x+l.dx*.08,l.y+l.dy*.08,l.z+l.dz*.08);
 g.userData.set=hex=>{g.userData.hex=hex;drawCap(cx,hex);tex.needsUpdate=true;halo.visible=hex!=null;if(hex!=null)halo.material.color.set(hex)};   // hex = null: tắt
 g.userData.set(null);return g}
function instance(rb){
 const root=rb.src.clone(true);root.matrixAutoUpdate=false;root.matrix.copy(rb.mat);root.updateMatrixWorld(true);
 const g=new THREE.Group();g.add(root);const list=[];
 root.traverse(o=>{if(WHEEL.test(o.name)&&o.children[0]){const m=o.children[0],ax=new THREE.Vector3(0,0,1).transformDirection(m.matrixWorld);
  list.push({m,side:Math.sign(new THREE.Vector3().setFromMatrixPosition(o.matrixWorld).x)||1,s:Math.sign(ax.x)||1})}});
 rb.ledMeshes={};for(const l of rb.leds||[]){const m=makeLamp(l);g.add(m);rb.ledMeshes[l.id]=m}
  const jaws=rb.claw?rigClaw(g,root,rb.claw):null;
 return{g,jaws,arm:null,mag:null,wheels:{list,rw:rb.rw,half:rb.half}};
}
function glbRobot(cfg){
 const rb={name:cfg.name,r:9,devices:cfg.devices||['drive','pen'],_p:null,src:null,rw:2.5,half:6.5};
 const say=m=>{const c=document.getElementById('console');if(c)c.textContent+=m+'\n';console.warn(m)};
 rb.load=()=>rb._p||(rb._p=(async()=>{say('Đang tải mô hình...');
  const{GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
  const L=new GLTFLoader(),scene=(cfg.data?await L.parseAsync(cfg.data.slice(0),''):await L.loadAsync(cfg.url)).scene;rb.mat=new THREE.Matrix4();rb.src=scene;
  try{prep(rb,cfg);say('Đã tải xong mô hình. '+rb.summary)}catch(e){say('Lỗi xử lý mô hình: '+e.message)}})());
 rb.build=()=>rb.src?instance(rb):{g:new THREE.Group(),pending:rb.load()};
 return rb;
}
let listP=null;   // chỉ đọc robots.json một lần, main.js và ui.js dùng chung kết quả
export function loadRobotList(url='models/robots.json'){return listP||(listP=(async()=>{const ids=[];
 try{for(const c of await(await fetch(url,{cache:'no-cache'})).json()){if(ROBOTS[c.id]){console.warn('Trùng mã robot: '+c.id);continue}
  ROBOTS[c.id]=glbRobot({front:'auto',...c});ROBOTS[c.id].desc=c.desc||'';ids.push(c.id)}}catch(e){console.warn('Không đọc được '+url,e)}
 return ids})())}
export const ROBOTS={};   // danh sách robot nằm trong models/robots.json

// ===== Nhập mô hình .glb từ máy, lưu trong trình duyệt (IndexedDB) =====
const idb=()=>new Promise((ok,no)=>{const q=indexedDB.open('vexgo-sim',1);q.onupgradeneeded=()=>q.result.createObjectStore('models',{keyPath:'id'});q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});
const tx=async(mode,f)=>{const d=await idb();return new Promise((ok,no)=>{const t=d.transaction('models',mode),o=f(t.objectStore('models'));t.oncomplete=()=>ok(o&&o.result);t.onerror=()=>no(t.error)})};
export async function importModel(file){
 const data=await file.arrayBuffer(),id='imp_'+Date.now().toString(36),name=file.name.replace(/\.glb$/i,'');
 ROBOTS[id]=glbRobot({name,data,front:'auto'});
 try{await ROBOTS[id].load()}catch(e){delete ROBOTS[id];throw new Error('Không đọc được file GLB: '+(e.message||e))}
 try{await tx('readwrite',s=>s.put({id,name,data}))}catch(e){console.warn('Không lưu được mô hình vào trình duyệt',e)}
 return id;
}
export async function loadImported(){
 try{for(const m of await tx('readonly',s=>s.getAll())||[])if(m.id.startsWith('imp_'))ROBOTS[m.id]=glbRobot({name:m.name,data:m.data,front:'auto'})}catch(e){console.warn(e)}
 return Object.keys(ROBOTS).filter(k=>k.startsWith('imp_'));
}
export async function removeModel(id){try{await tx('readwrite',s=>s.delete(id))}catch(e){}delete ROBOTS[id]}
