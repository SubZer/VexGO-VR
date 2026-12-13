// Phần chạy cho các khối mới: sự kiện, bộ đếm, cảm biến, bút, nam châm, toán/chữ. Gọi installExtra(ctx) trong main.js.
import {cellInfo} from './fieldgrid.js';
export function installExtra({R,S,ROB,F=()=>({w:100,d:100}),hit,anim,frame,THREE,field}){
 let hats=[];const con=()=>document.getElementById('console');
 R.clearProg=()=>{hats=[]};R.start=fn=>hats.push({k:'start',fn});R.on=(ev,fn)=>hats.push({k:'ev',ev,fn});
 R.whenTimer=(n,fn)=>hats.push({k:'cond',test:()=>R.timer()>n,fn});
 R.whenBumper=(nm,st,fn)=>hats.push({k:'cond',test:()=>R.bumper(nm)===(st==='press'),fn});
 R.whenEye=(id,w,fn)=>{if(typeof w==='function'){fn=w;w=id;id=null}hats.push({k:'cond',test:()=>R.eyeIs(id,w),fn})};
 R.broadcast=async(ev,wait)=>{const ps=hats.filter(h=>h.k==='ev'&&h.ev===ev).map(h=>h.fn().catch(e=>{if(e!=='stop')console.error(e)}));if(wait)await Promise.all(ps)};
 R.runAll=async()=>{const s=S();s.t0=performance.now();
  for(const h of hats.filter(h=>h.k==='cond'))(async()=>{let prev=false;try{while(!s.stop){await frame();const v=!!h.test();if(v&&!prev)await h.fn();prev=v}}catch(e){if(e!=='stop')console.error(e)}})();
  await Promise.all(hats.filter(h=>h.k==='start').map(h=>h.fn()))};
 R.stopProject=()=>{const s=S();s.stop=true;s.drv=0;s.spin=0};
 R.timerReset=()=>{S().t0=performance.now()};R.timer=()=>(performance.now()-(S().t0||performance.now()))/1000;
 // chuyển động có thời gian chờ
 R.setTimeout=v=>{S().dto=v};
 const limited=(total,speed,fn)=>{const s=S(),t0=performance.now(),lim=(s.dto||0)*1000;return anim(total,d=>(lim&&performance.now()-t0>lim)?false:fn(d),speed)};
 R.drive=async cm=>{const s=S(),k=Math.sign(cm);s.drv=0;s.spin=0;s.bump=false;await limited(Math.abs(cm),.25*s.sp,d=>{const nx=s.x+Math.sin(s.h)*d*k,nz=s.z-Math.cos(s.h)*d*k;if(hit(nx,nz)){s.bump=true;return false}s.x=nx;s.z=nz;R.ink();return true})};
 R.turn=async deg=>{const s=S(),k=Math.sign(deg);s.drv=0;s.spin=0;await limited(Math.abs(deg),1.2*s.ts,d=>{const nh=s.h+d*k*Math.PI/180;if(!R.canTurn(nh)){s.bump=true;return false}s.h=nh;return true})};
 R.rotation=()=>S().h*180/Math.PI;
 // cảm biến
 R.bumper=()=>!!S().bump;
 // ---- Mắt / cảm biến khoảng cách: tia bắn từ mặt thấu kính theo hướng nhìn của từng thiết bị
 const COLOR_R=10,LUM={red:39,blue:36,green:53,yellow:76},dev=(l,id)=>(l||[]).find(e=>e.id===id);
 function ray(e){const s=S(),fl=F(),c=Math.cos(s.h),sn=Math.sin(s.h);
  const ox=s.x+e.x*c-e.z*sn,oz=s.z+e.x*sn+e.z*c;let dx=e.dx*c-e.dz*sn,dz=e.dx*sn+e.dz*c;const L=Math.hypot(dx,dz)||1;dx/=L;dz/=L;
  if(e.dy<-.5){   // mắt nhìn xuống: thấy vật nằm ngay dưới thấu kính (đĩa, khối), không thì thấy sàn
   for(const o of s.objs)if(o!==s.held&&Math.hypot(o.x-ox,o.z-oz)<o.s/2)return{d:Math.max(0,e.y-(o.t.startsWith('cube')?o.s:1)),c:o.t.split('-')[1],ox,oz,wdx:0,wdz:0,down:true};
   {const gi=fl.grid?cellInfo(fl.grid,ox,oz):null;return{d:e.y,c:(gi&&gi.color)||'none',floor:true,ox,oz,wdx:0,wdz:0,down:true}}}
  const r={d:200,c:'none',ox,oz,wdx:dx,wdz:dz};
  for(let d=0;d<200;d+=.5){const x=ox+dx*d,z=oz+dz*d;
   const gi=fl.grid?cellInfo(fl.grid,x,z):null;
   if(Math.abs(x)>fl.w/2||Math.abs(z)>fl.d/2||(gi&&gi.blocked)){r.d=d;r.c=(gi&&gi.color)||'none';return r}
   for(const o of s.objs)if(o!==s.held&&Math.hypot(o.x-x,o.z-z)<o.s/2){r.d=d;r.c=o.t.split('-')[1];return r}}
  return r}
 const legacy=()=>{const rb=ROB();return{x:0,y:0,z:-(rb.eyeF??rb.r??10),dx:0,dz:-1}};  // robot chưa khai báo mắt: coi như có 1 mắt ở mũi xe
 const look=id=>{const rb=ROB(),e=dev(rb.eyes,id)||dev(rb.dists,id)||(rb.eyes||[])[0]||(rb.dists||[])[0]||legacy();return ray(e)};
 R.eyeIs=(id,w)=>{if(w===undefined){w=id;id=null}const r=look(id),near=r.d<=COLOR_R;return w==='obj'?!r.floor&&near:(r.floor||near)&&r.c===w};
 R.bright=id=>{const r=look(id);return (r.floor||r.d<=COLOR_R)&&r.c!=='none'?LUM[r.c]:100};
 R.distObj=id=>look(id).d<200;R.distMM=(id,u)=>look(id).d*10/u;
 // ---- vẽ tia mắt để kiểm tra hướng nhìn (phím R để ẩn/hiện)
 let rays=[],rkey=null,showRays=false;
 // ---- Nút nhấn LED trên sân chơi: hình LED Bumper, giữ nút = "đã nhấn"; đèn trên xe sáng màu nào thì nút sáng màu đó
 const ledBar=document.createElement('div');ledBar.id='ledbtns';document.getElementById('view').appendChild(ledBar);let ledSrc=null;
 const ledKey=id=>{const l=ROB().leds||[];return l.some(x=>x.id===id)?id:(l[0]&&l[0].id)};
 function syncLedBtns(){const rb=ROB()||{},l=rb.leds;
  if(l!==ledSrc){ledSrc=l;ledBar.innerHTML='';
   for(const x of l||[]){const b=document.createElement('button'),cap=document.createElement('i'),tx=document.createElement('span'),set=v=>{const s=S();if(s)(s.ledBtn=s.ledBtn||{})[x.id]=v;b.classList.toggle('on',v)};
    tx.textContent=x.name;cap.appendChild(document.createElement('u'));b.append(cap,tx);b._id=x.id;
    b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);set(true)};b.onlostpointercapture=()=>set(false);b.oncontextmenu=e=>e.preventDefault();ledBar.appendChild(b)}}
  for(const b of ledBar.children){const m=(rb.ledMeshes||{})[b._id],h=m?m.userData.hex:null;if(b._h!==h){b._h=h;b.classList.toggle('lit',h!=null);b.style.setProperty('--c',h==null?'':'#'+h.toString(16).padStart(6,'0'))}}}   // nút sáng theo đèn trên xe
 R.ledPressed=id=>{const s=S(),k=ledKey(id);return !!(s&&s.ledBtn&&s.ledBtn[k])};
 R.updateRays=()=>{syncLedBtns();const rb=ROB(),eyes=rb.eyes||[],g=field();if(S())holdUpdate();if(!g||!S())return;
  if(rkey!==rb||(!rays.length&&eyes.length)||(rays[0]&&rays[0].line.parent!==g)){rays.forEach(r=>r.line.parent&&r.line.parent.remove(r.line));
   rays=eyes.map(e=>{const geo=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3()]),line=new THREE.Line(geo,new THREE.LineBasicMaterial({color:0xff3366}));line.frustumCulled=false;g.add(line);return{e,line}});rkey=rb}
  for(const r of rays){r.line.visible=showRays;if(!showRays)continue;const x=ray(r.e),p=r.line.geometry.attributes.position,L=Math.min(x.d,40);
   p.setXYZ(0,x.ox,r.e.y,x.oz);p.setXYZ(1,x.ox+x.wdx*L,x.down?Math.max(0,r.e.y-x.d):r.e.y,x.oz+x.wdz*L);p.needsUpdate=true}};
 addEventListener('keydown',e=>{if(e.code==='KeyR'&&!e.ctrlKey&&!e.metaKey&&!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))showRays=!showRays});
 // bút & nam châm
 const PW={thin:.4,mid:.8,wide:1.4},PC={black:'#000000',red:'#e03030',green:'#30c050',blue:'#2060e0'};
 R.penw=k=>{S().pw=PW[k]||.5};R.penName=n=>{S().pc=PC[n]||'#000000'};
  const inkGeo=new THREE.CylinderGeometry(1,1,.1,8),inkMat={};
 R.ink=()=>{const s=S();if(!s.pen)return;const w=s.pw||.5;if(s.lx!==undefined&&Math.hypot(s.x-s.lx,s.z-s.lz)<w*.5)return;s.lx=s.x;s.lz=s.z;const mat=inkMat[s.pc]||(inkMat[s.pc]=new THREE.MeshBasicMaterial({color:s.pc})),m=new THREE.Mesh(inkGeo,mat);m.scale.set(w,1,w);m.position.set(s.x,.1,s.z);field().trail.add(m)};
 R.fill=c=>{const s=S(),m=new THREE.Mesh(new THREE.CylinderGeometry(12,12,.05,32),new THREE.MeshBasicMaterial({color:c}));m.position.set(s.x,.05,s.z);field().trail.add(m)};
 const legacyEnergize=m=>{const s=S(),r=ROB();if(m==='drop'){s.held=null;s.mag=false;return}s.mag=true;if(s.held)return;
  const f=(r.eyeF??r.r)+2,px=s.x+Math.sin(s.h)*f,pz=s.z-Math.cos(s.h)*f;for(const o of s.objs)if(Math.hypot(o.x-px,o.z-pz)<9){s.held=o;break}};
 // nam châm theo mô hình: hút đĩa quanh mặt nam châm, dính vào và đi theo xe; 'thả' thì nhả xuống sàn
 const magOf=()=>(ROB().magnets||[])[0],rest=o=>o.t.startsWith('cube')?o.s/2:(o.mesh?.userData.half??.5);
 const magPos=m=>{const s=S(),c=Math.cos(s.h),sn=Math.sin(s.h);return{x:s.x+m.x*c-m.z*sn,z:s.z+m.x*sn+m.z*c}};
 R.energize=mode=>{const m=magOf();if(!m)return legacyEnergize(mode);const s=S();
  if(mode==='drop'){if(s.held&&s.held.mesh)s.held.mesh.position.y=rest(s.held);s.held=null;s.mag=false;return}s.mag=true};
 function holdUpdate(){const m=magOf(),s=S();if(!m||!s||!s.mag)return;const p=magPos(m);
  if(s.held){s.held.x=p.x;s.held.z=p.z;if(s.held.mesh)s.held.mesh.position.set(p.x,Math.max(rest(s.held),m.y-.5),p.z);return}
  let best=null,bd=6;for(const o of s.objs)if(o.t.startsWith('disc')){const d=Math.hypot(o.x-p.x,o.z-p.z);if(d<bd){bd=d;best=o}}
  if(best){const k=bd<1?1:.35;best.x+=(p.x-best.x)*k;best.z+=(p.z-best.z)*k;if(best.mesh)best.mesh.position.set(best.x,best.mesh.position.y,best.z);if(bd<1)s.held=best}}
 // LED: đổi màu tấm sáng đặt trên mặt đèn
 const LEDC={red:0xff2a2a,green:0x2aff55,blue:0x2a6bff,yellow:0xffe62a,orange:0xff8a1a,purple:0xb04bff,white:0xffffff,off:0x2a2a2a};
  R.led=(id,c)=>{const m=(ROB().ledMeshes||{})[ledKey(id)];if(m)m.userData.set(c==='off'||LEDC[c]===undefined?null:LEDC[c])};
 // bảng điều khiển, toán, chữ
 R.cnl=()=>{con().textContent+='\n'};R.cclr=()=>{con().textContent=''};
 R.rand=(a,b)=>{if(a>b)[a,b]=[b,a];return Number.isInteger(a)&&Number.isInteger(b)?a+Math.floor(Math.random()*(b-a+1)):a+Math.random()*(b-a)};
 R.round=(x,n)=>{const p=10**n;return Math.round(x*p)/p};
 const d2r=Math.PI/180,r2d=180/Math.PI,MFN={abs:Math.abs,floor:Math.floor,ceiling:Math.ceil,sqrt:Math.sqrt,sin:v=>Math.sin(v*d2r),cos:v=>Math.cos(v*d2r),tan:v=>Math.tan(v*d2r),asin:v=>Math.asin(v)*r2d,acos:v=>Math.acos(v)*r2d,atan:v=>Math.atan(v)*r2d,ln:Math.log,log:Math.log10,'e^':Math.exp,'10^':v=>10**v};
 R.mf=(n,x)=>MFN[n](x);R.atan2=(x,y)=>Math.atan2(y,x)*r2d;R.letter=(n,s)=>String(s).charAt(n-1);R.conv=(x,t)=>t==='text'?String(x):Number(x);
}
