// Tô ô và kẻ line trên sân (dùng chung biến với assembler.html, nạp SAU script chính)
(()=>{
const G=new THREE.Group();G.name='__paint';S.add(G);
let data=[],tool='',color='#e51919',start=null,ghost=null,down=null;
const CI=13,CO=133.05;   // mép trong / ngoài của ô xám (mm, tính từ tâm tấm sân)

function mesh(p,i){
  const line=p.t=='l',w=line?Math.hypot(p.x2-p.x1,p.y2-p.y1)+p.w:p.s,h=line?p.w:p.s;
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,.2),new THREE.MeshStandardMaterial({color:p.col,roughness:.8,transparent:true,opacity:.8,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
  m.position.set(line?(p.x1+p.x2)/2:p.x,line?(p.y1+p.y2)/2:p.y,p.z+i*.02);
  if(line)m.rotation.z=Math.atan2(p.y2-p.y1,p.x2-p.x1);
  return m;
}
function setPaint(d){data=d;G.clear();d.forEach((p,i)=>G.add(mesh(p,i)));G.userData.paint=d;S.add(G)}
function commit(d){setPaint(d);push()}

/* ---- lưu kèm lịch sử, dự án, file xuất ---- */
const state0=state,load0=load,exp0=exp,new0=newProject,clear0=clearScene,open0=$('pf').onchange;
state=()=>{const a=JSON.parse(state0());a.push({n:'__paint',m:[],p:data});return JSON.stringify(a)};
load=async i=>{const x=JSON.parse(hist[i]).find(s=>s.n=='__paint');await load0(i);setPaint(x?x.p:[])};
saveProj=()=>{if(!asm.children.length)return alert('Chưa có linh kiện nào.');
  const parts=asm.children.map(o=>{o.updateMatrix();return{n:o.name,m:o.matrix.toArray(),p:o.userData.paint}});
  saveAs(new Blob([JSON.stringify({app:'vexgo',parts,paint:data})],{type:'application/json'}),'vexgo-project.json')};
exp=t=>{if(data.length&&asm.children.length)asm.add(G);exp0(t)};
newProject=()=>{new0();if(!asm.children.length){setPaint([]);hist=[];hi=-1;push()}};
clearScene=()=>{clear0();if(!asm.children.length&&data.length)commit([])};
$('pf').onchange=async e=>{const f=e.target.files[0];if(!f)return;let p=[];
  try{if(/\.json$/i.test(f.name))p=JSON.parse(await f.text()).paint||[];
    else{const g=await new Promise(async(ok,no)=>new THREE.GLTFLoader().parse(await f.arrayBuffer(),'',ok,no));g.scene.traverse(o=>{if(o.userData.paint)p=o.userData.paint})}}catch(x){}
  const before=hi;await open0(e);if(hi!==before){setPaint(p);hist[hi]=state()}};

/* ---- bảng công cụ ---- */
const el=document.createElement('div');el.style.cssText='display:flex;flex-direction:column;gap:6px';
el.innerHTML=`<h3>Tô sân</h3>
<div class="row"><button class="g" data-t="cell">🟥 Tô ô</button><button class="g" data-t="line">📏 Kẻ line</button><button class="g" data-t="erase">🧽 Tẩy</button></div>
<div class="row">${['#e51919','#35b814','#1668e8','#f5d000','#111111','#ffffff'].map(c=>`<button data-c="${c}" style="background:${c};height:28px;border:2px solid #555"></button>`).join('')}</div>
<label class="n">Nét line (mm) <input id="pw" type="number" min="4" max="60" value="19"></label>
<div class="n">Kẻ line: giữ chuột trái và kéo. Đang tô: chuột phải để xoay, bấm lại nút công cụ để thoát.</div>`;
$('side2').insertBefore(el,$('side2').children[1]);
const show=()=>{el.querySelectorAll('[data-t]').forEach(b=>b.className=b.dataset.t==tool?'on':'g');
  el.querySelectorAll('[data-c]').forEach(b=>b.style.borderColor=b.dataset.c==color?'#0ff':'#555')};
el.onclick=e=>{const d=e.target.dataset;if(d.c)color=d.c;
  if(d.t){tool=tool==d.t?'':d.t;pick(null);tc.enabled=!tool;oc.mouseButtons.RIGHT=tool?THREE.MOUSE.ROTATE:THREE.MOUSE.PAN}show()};
show();

/* ---- chuột ---- */
const rc=new THREE.Raycaster();
function aim(e){const r=R.domElement.getBoundingClientRect();
  rc.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),cam)}
function onTile(e){aim(e);const h=rc.intersectObjects(asm.children.filter(o=>isTile(o.name)),true).find(x=>x.object.parent.name!='mk');
  if(!h)return null;let o=h.object;while(o.parent!==asm)o=o.parent;
  return{o,p:h.point,top:new THREE.Box3().setFromObject(o).max.z}}
const snap=v=>Math.round(v/12.7)*12.7;   // bắt điểm theo lưới 12,7 mm
function lineTo(e){const h=onTile(e);if(!h)return null;
  return{t:'l',x1:start.x,y1:start.y,x2:snap(h.p.x),y2:snap(h.p.y),w:Math.max(4,+$('pw').value||19),z:Math.max(start.z,h.top+.15),col:color}}
function drop(){if(ghost){S.remove(ghost);ghost=null}}

box.addEventListener('pointerdown',e=>{if(!tool||e.button!==0)return;e.stopPropagation();down=[e.clientX,e.clientY];
  if(tool=='line'){const h=onTile(e);start=h&&{x:snap(h.p.x),y:snap(h.p.y),z:h.top+.15};if(start)R.domElement.setPointerCapture(e.pointerId)}},true);
box.addEventListener('pointermove',e=>{if(tool!='line'||!start)return;const l=lineTo(e);drop();if(l){ghost=mesh(l,data.length);S.add(ghost)}},true);
box.addEventListener('pointerup',e=>{if(!tool||e.button!==0||!down)return;e.stopPropagation();
  const moved=Math.hypot(e.clientX-down[0],e.clientY-down[1])>4;down=null;
  if(tool=='line'){if(start&&moved){const l=lineTo(e);if(l)commit([...data,l])}start=null;drop();return}
  if(moved)return;
  if(tool=='erase'){aim(e);const h=rc.intersectObjects(G.children)[0];if(h){const i=G.children.indexOf(h.object);commit(data.filter((_,k)=>k!=i))}return}
  const h=onTile(e);if(!h)return;h.o.updateMatrixWorld(true);
  const q=h.o.worldToLocal(h.p.clone()),ax=Math.abs(q.x),ay=Math.abs(q.y);
  if(ax<CI||ax>CO||ay<CI||ay>CO)return st('Hãy bấm vào ô xám (dải đen thì dùng Kẻ line).');
  const c=h.o.localToWorld(new THREE.Vector3(Math.sign(q.x)*(CI+CO)/2,Math.sign(q.y)*(CI+CO)/2,q.z));
  const cell={t:'c',x:c.x,y:c.y,s:CO-CI,z:c.z+.12,col:color};
  commit([...data.filter(p=>!(p.t=='c'&&Math.hypot(p.x-c.x,p.y-c.y)<1)),cell]);
},true);
})();
