// Motor3 + càng kẹp. Góc càng = góc motor (độ): 0 = như mô hình, dương = đóng, âm = mở thêm.
import * as THREE from 'three';
const CLAW=/^228-2500-1199/,GEAR=/^228-2500-2181/,LINK=/^228-2500-1548/,AXLE=/^228-2500-2238/,PIN=/^228-2500-2260/;
const D2R=Math.PI/180,OPEN=-10,SPEED=1.8;   // mở tối đa; độ/giây cho mỗi 1% tốc độ
const center=(o,mat)=>new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()).applyMatrix4(mat);
const find=(root,re)=>{const a=[];root.traverse(o=>{if(re.test(o.name))a.push(o)});return a};

// ---- Nhận diện càng trong mô hình (toạ độ trả về: hệ simulator, cm, trước = -z)
export function findClaw(src,mat){
 const claws=find(src,CLAW),gears=find(src,GEAR);if(claws.length!==2||gears.length!==2)return null;
 const jaws=[-1,1].map(side=>{
  const near=l=>l.map(o=>({o,c:center(o,mat)})).sort((a,b)=>(b.c.x-a.c.x)*side)[0];
  const claw=near(claws),gear=near(gears),link=near(find(src,LINK)),axle=near(find(src,AXLE));
  const parts=[claw,gear,link,axle].filter(Boolean).map(p=>p.o);
  for(const p of find(src,PIN)){const c=p.getWorldPosition(new THREE.Vector3());
   if([claw,link].some(q=>q&&new THREE.Box3().setFromObject(q.o).containsPoint(c))&&center(p,mat).x*side>2)parts.push(p)}
  const pivot={x:gear.c.x,z:gear.c.z},pts=[];
  claw.o.traverse(m=>{const a=m.isMesh&&m.geometry.attributes.position;if(!a)return;const v=new THREE.Vector3();
   for(let i=0;i<a.count;i+=5){v.fromBufferAttribute(a,i).applyMatrix4(m.matrixWorld).applyMatrix4(mat);pts.push([v.x-pivot.x,v.z-pivot.z])}});
  return{side,pivot,pts,names:parts.map(o=>o.name)}});
 const claw={jaws};let max=0;while(max<60&&halfGap(claw,max+1,-1e3,1e3)>.1)max++;claw.max=max;
 claw.tip=Math.min(...jaws.flatMap(j=>j.pts.map(p=>p[1]+j.pivot.z)));return claw}

// nửa khoảng hở giữa 2 càng ở góc a, chỉ xét đoạn z0..z1 phía trước xe
function halfGap(claw,a,z0,z1){let g=1e3;
 for(const j of claw.jaws){const c=Math.cos(j.side*a*D2R),s=Math.sin(j.side*a*D2R);
  for(const[x,z]of j.pts){const rz=j.pivot.z-x*s+z*c;if(rz>=z0&&rz<=z1)g=Math.min(g,(j.pivot.x+x*c+z*s)*j.side)}}
 return g}

// ---- Gắn các linh kiện của càng vào khớp quay
export function rigClaw(g,root,claw){g.updateMatrixWorld(true);
 return claw.jaws.map(j=>{const p=new THREE.Group();p.position.set(j.pivot.x,0,j.pivot.z);g.add(p);p.updateMatrixWorld(true);
  for(const n of j.names){const o=root.getObjectByName(n);if(o)p.attach(o)}
  return{p,side:j.side}})}

export function installClaw({R,S,ROB,anim,rig}){
 const M=()=>{const s=S();return s.mot||(s.mot={pos:0,off:0,vel:50,run:0,hold:null,stall:false,timeout:0,stop:'brake',torque:50,busy:false,moved:false})};
 const toRobot=(o,s)=>{const c=Math.cos(s.h),n=Math.sin(s.h),x=o.x-s.x,z=o.z-s.z;return{x:x*c+z*n,z:-x*n+z*c}};
 // quay càng tối đa d độ (có dấu); trả về false khi bị chặn
 function step(d){const s=S(),m=M(),claw=ROB().claw;if(!claw||!d)return false;
  let a=Math.max(OPEN,Math.min(claw.max,m.pos+d));const h=m.hold;
  if(d>0&&h)a=Math.min(a,h.at);
  else if(d>0)for(const o of s.objs){if(!o.t.startsWith('cube'))continue;const p=toRobot(o,s),k=o.s/2;
   if(Math.abs(p.x)>k+1.5||p.z<claw.tip-2.5||p.z>claw.jaws[0].pivot.z)continue;
   const gap=t=>halfGap(claw,t,p.z-k,p.z+k);if(gap(m.pos)<k)continue;   // càng chưa đủ rộng để ôm khối
   let t=m.pos;while(t<a&&gap(t)>k)t=Math.min(a,t+.5);
   if(gap(t)<=k){a=t;m.hold={o,z:p.z,at:t};s.held=o;break}}
  if(m.hold&&a<m.hold.at-2){m.hold=null;s.held=null}   // mở ra thì thả
  const moved=Math.abs(a-m.pos)>1e-6;m.pos=a;m.stall=!moved;return moved}
 async function move(delta){const m=M();m.run=0;const k=Math.sign(delta),t0=performance.now();m.busy=true;
  try{await anim(Math.abs(delta),d=>(m.timeout&&performance.now()-t0>m.timeout*1000)?false:step(d*k),Math.max(1,Math.abs(m.vel))*SPEED)}
  finally{m.busy=false}}
 R.mSpin=k=>{M().run=k};R.mStop=()=>{M().run=0};
 R.mSpinFor=async(k,v,u)=>{await move(k*v*(u==='turn'?360:1))};
 R.mSpinTo=async(v,u)=>{const m=M();await move(v*(u==='turn'?360:1)+m.off-m.pos)};
 R.mSetPos=(v,u)=>{const m=M();m.off=m.pos-v*(u==='turn'?360:1)};
 R.mSetVel=v=>{M().vel=Math.max(-100,Math.min(100,v))};R.mSetStop=v=>{M().stop=v};R.mSetTorque=v=>{M().torque=v};R.mSetTimeout=v=>{M().timeout=v};
 R.mSpinning=()=>{const m=M();return !!(m.busy||(m.run&&!m.stall))};R.mDone=()=>!R.mSpinning();
 R.mPos=u=>{const m=M();return Math.round(m.pos-m.off)/(u==='turn'?360:1)};
 R.mVel=()=>{const m=M();return R.mSpinning()?(m.run?m.vel*m.run:m.vel):0};
 R.mCurrent=()=>{const m=M();return (m.run&&m.stall)?m.torque:R.mSpinning()?20:0};   // ước lượng
 R.updateClaw=dt=>{const s=S(),m=M(),claw=ROB().claw;if(!claw)return;
  if(m.run)step(m.run*m.vel*SPEED*dt);
  if(m.hold){if(s.held!==m.hold.o)m.hold=null;else{const c=Math.cos(s.h),n=Math.sin(s.h),z=m.hold.z;m.hold.o.x=s.x-z*n;m.hold.o.z=s.z+z*c;m.hold.o.mesh.rotation.y=-s.h}}
  for(const j of rig()||[])j.p.rotation.y=j.side*m.pos*D2R
  // window.__claw={pos:m.pos,jaws:(rig()||[]).length};
};
  
}
