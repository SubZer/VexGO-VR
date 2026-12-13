// Điều khiển giao diện: chọn mô hình/sân, chia đôi màn hình, hoàn tác, lưu/nhận dự án.
import {FIELDS,SIZE,COLORS} from './fields.js';
import {ROBOTS,importModel,loadImported,removeModel,loadRobotList} from './robots.js';
import {importField,loadImportedFields,removeField,loadPresetFields} from './fieldmodel.js';
const $=id=>document.getElementById(id),ws=()=>window.__ws;
const RD={sensing:'Xe có mắt nhìn ngang: đo màu, khoảng cách và vật cản phía trước.',eyemag:'Xe có mắt nhìn xuống, nam châm hút đĩa và đèn LED.'};
const FD={empty:'Sân trống, không vật cản.',cubes:'Khối lập phương và đĩa màu rải rác.',discs:'Hàng đĩa màu để thu gom.',wall:'Các khối xếp thành hàng chắn đường.'};
const fire=s=>s.dispatchEvent(new Event('change'));
const BIG=()=>matchMedia('(min-width:1024px)').matches;
const I=k=>`<svg class="ic"><use href="#i-${k}"/></svg>`;
function sync(){const t=s=>$(s).selectedOptions[0]?.text||'';$('curRobot').innerHTML=I('robot')+t('robot');$('curField').innerHTML=I('grid')+t('field')}
function mini(c,f){const g=c.getContext('2d');
 if(f.pending){g.fillStyle='#f4f7fb';g.fillRect(0,0,c.width,c.height);g.fillStyle='#667';g.font='22px sans-serif';g.fillText('Đang đọc sân...',20,c.height/2);f.pending.then(()=>mini(c,f));return}
 if(f.grid){const G=f.grid,st=Math.max(1,Math.floor(Math.max(G.nx,G.nz)/150)),s=Math.min(c.width/G.nx,c.height/G.nz),ox=(c.width-G.nx*s)/2,oy=(c.height-G.nz*s)/2,PAL=['','#e03030','#30c050','#2060e0','#e8d020'];
  g.fillStyle='#dfe6f0';g.fillRect(0,0,c.width,c.height);
  for(let j=0;j<G.nz;j+=st)for(let i=0;i<G.nx;i+=st){const k=j*G.nx+i,y=G.h[k];g.fillStyle=y!==y?'#dfe6f0':y-G.floor>1.5?'#5a6b85':PAL[G.c[k]]||'#f4f7fb';g.fillRect(ox+i*s,oy+j*s,s*st+.5,s*st+.5)}
  return}
 g.fillStyle='#f4f7fb';g.fillRect(0,0,c.width,c.height);const s=Math.min(c.width/f.w,c.height/f.d)*.9,ox=c.width/2,oy=c.height/2;g.strokeStyle='#5a6b85';g.lineWidth=4;g.strokeRect(ox-f.w*s/2,oy-f.d*s/2,f.w*s,f.d*s);
 for(const o of f.objs){const[k,n]=o.t.split('-'),r=SIZE[k]*s/2;g.fillStyle='#'+COLORS[n].toString(16).padStart(6,'0');if(k=='cube')g.fillRect(ox+o.x*s-r,oy+o.z*s-r,2*r,2*r);else{g.beginPath();g.arc(ox+o.x*s,oy+o.z*s,r,0,7);g.fill()}}}
function pick(title,sel,desc,icon){$('mt').textContent=title;const g=$('grid');g.innerHTML='';
 for(const o of sel.options){const b=document.createElement('button');b.className='card'+(o.value===sel.value?' on':'');
  b.innerHTML=`<div class="thumb">${icon=='field'?'<canvas width=380 height=220></canvas>':I('robot')}</div><b>${o.text}</b><small>${desc[o.value]||''}</small>`;if(icon=='field')mini(b.querySelector('canvas'),FIELDS[o.value]);
  b.onclick=()=>{sel.value=o.value;fire(sel);sync();$('modal').classList.add('hide')};g.appendChild(b)}
 if(icon=='robot'&&BIG()){   // thẻ nhập mô hình + nút xoá cho mô hình đã nhập
  g.querySelectorAll('.card').forEach(c=>{const o=sel.options[[...g.children].indexOf(c)];if(o&&o.value.startsWith('imp_')){const x=document.createElement('span');x.textContent='✕';x.title='Xoá mô hình này';x.style.cssText='position:absolute;top:6px;right:10px;cursor:pointer;color:#c33';c.style.position='relative';
   x.onclick=async ev=>{ev.stopPropagation();if(!confirm('Xoá mô hình "'+o.text+'"?'))return;const was=sel.value===o.value;await removeModel(o.value);o.remove();if(was){sel.selectedIndex=0;fire(sel)}sync();pick(title,sel,desc,icon)};c.appendChild(x)}});
  const b=document.createElement('button');b.className='card';b.style.borderStyle='dashed';b.innerHTML='<div class="thumb" style="font-size:42px;color:#2a7de1">＋</div><b>Nhập mô hình 3D (.glb)</b><small>File xuất từ xưởng lắp ráp. Linh kiện nào có thì có chức năng đó.</small>';
  b.onclick=()=>inp.click();g.appendChild(b)}
 if(icon=='field'&&BIG()){
  g.querySelectorAll('.card').forEach(c=>{const o=sel.options[[...g.children].indexOf(c)];if(o&&o.value.startsWith('fld_')){const x=document.createElement('span');x.textContent='✕';x.title='Xoá sân này';x.style.cssText='position:absolute;top:6px;right:10px;cursor:pointer;color:#c33';c.style.position='relative';
   x.onclick=async ev=>{ev.stopPropagation();if(!confirm('Xoá sân "'+o.text+'"?'))return;const was=sel.value===o.value;await removeField(o.value);o.remove();if(was){sel.selectedIndex=0;fire(sel)}sync();pick(title,sel,desc,icon)};c.appendChild(x)}});
  const b=document.createElement('div');b.className='card';b.style.cssText='border-style:dashed;cursor:pointer';
  b.innerHTML='<div class="thumb" style="font-size:42px;color:#2a7de1">＋</div><b>Nhập sân 3D (.glb)</b><small>Đơn vị file: <select id="unitSel"><option value="auto">tự nhận</option><option value="mm">mm</option><option value="cm">cm</option><option value="m">m</option></select><br>Trục lên: <select id="upSel"><option value="auto">tự nhận</option><option value="y">Y (chuẩn)</option><option value="z">Z (như xưởng)</option></select></small>';
  b.onclick=e=>{if(!/SELECT|OPTION/.test(e.target.tagName))finp.click()};g.appendChild(b)}
 $('modal').classList.remove('hide')}
const finp=document.createElement('input');finp.type='file';finp.accept='.glb';finp.hidden=true;document.body.appendChild(finp);
finp.onchange=async()=>{const f=finp.files[0];finp.value='';if(!f)return;
 try{const r=await importField(f,($('unitSel')||{}).value||'auto',($('upSel')||{}).value||'auto'),sel=$('field');sel.add(new Option(FIELDS[r.id].name,r.id));sel.value=r.id;fire(sel);sync();$('modal').classList.add('hide');$('console').textContent+=r.info+'\n'}catch(e){alert(e.message)}};
loadImportedFields().then(keys=>{const sel=$('field');for(const k of keys)if(![...sel.options].some(o=>o.value===k))sel.add(new Option(FIELDS[k].name,k));sync()});
const robotsReady=loadRobotList().then(keys=>{const sel=$('robot');for(const k of keys){RD[k]=ROBOTS[k].desc;if(![...sel.options].some(o=>o.value===k))sel.add(new Option(ROBOTS[k].name,k))}sync()});
robotsReady.then(loadPresetFields).then(keys=>{const sel=$('field');for(const k of keys){FD[k]=FIELDS[k].desc;if(![...sel.options].some(o=>o.value===k))sel.add(new Option(FIELDS[k].name,k))}
 const s=new URLSearchParams(location.search).get('san');if(s&&FIELDS['pre_'+s]){sel.value='pre_'+s;fire(sel)}sync()});

const inp=document.createElement('input');inp.type='file';inp.accept='.glb';inp.hidden=true;document.body.appendChild(inp);
inp.onchange=async()=>{const f=inp.files[0];inp.value='';if(!f)return;
 try{const id=await importModel(f);const sel=$('robot');sel.add(new Option(ROBOTS[id].name,id));sel.value=id;fire(sel);sync();$('modal').classList.add('hide')}catch(e){alert(e.message)}};
loadImported().then(keys=>{const sel=$('robot');for(const k of keys)if(![...sel.options].some(o=>o.value===k))sel.add(new Option(ROBOTS[k].name,k));sync()});
$('pickRobot').onclick=()=>pick('Chọn mô hình robot',$('robot'),RD,'robot');
$('pickField').onclick=()=>pick('Chọn sân chơi',$('field'),FD,'field');
$('mclose').onclick=()=>$('modal').classList.add('hide');
$('modal').onclick=e=>{if(e.target.id=='modal')$('modal').classList.add('hide')};
$('toggle').onclick=()=>{$('pg').classList.toggle('hide');$('split').classList.toggle('hide')};
$('clr').onclick=()=>$('console').textContent='';
$('undo').onclick=()=>ws()&&ws().undo(false);$('redo').onclick=()=>ws()&&ws().undo(true);
document.querySelectorAll('#palette button').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('#palette button').forEach(x=>x.classList.remove('on'));b.classList.add('on')}));
$('split').onpointerdown=e=>{$('split').setPointerCapture(e.pointerId);$('split').onpointermove=m=>{$('pg').style.width=Math.min(innerWidth*.75,Math.max(320,innerWidth-m.clientX))+'px'};$('split').onpointerup=()=>{$('split').onpointermove=null}};
new ResizeObserver(()=>{if(ws())Blockly.svgResize(ws())}).observe($('blockly'));
$('share').onclick=()=>{const j=JSON.stringify({ws:Blockly.serialization.workspaces.save(ws()),robot:$('robot').value,field:$('field').value,objs:FIELDS[$('field').value].objs});
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([j],{type:'application/json'}));a.download='vexgo-project.json';a.click()};
$('load').onclick=()=>$('file').click();
$('file').onchange=async e=>{try{const p=JSON.parse(await e.target.files[0].text());$('robot').value=p.robot;fire($('robot'));$('field').value=p.field;if(p.objs&&FIELDS[p.field])FIELDS[p.field].objs=p.objs;fire($('field'));Blockly.serialization.workspaces.load(p.ws,ws());sync()}catch(x){alert('Không đọc được tệp dự án')}};
$('robot').addEventListener('change',sync);$('field').addEventListener('change',sync);sync();

$('zin').onclick=()=>ws()&&ws().zoomCenter(1);$('zout').onclick=()=>ws()&&ws().zoomCenter(-1);$('zfit').onclick=()=>{if(ws()){ws().setScale(.75);ws().scrollCenter()}};
document.querySelectorAll('#camtabs button').forEach(b=>b.onclick=()=>{window.__cam&&window.__cam[b.dataset.cam]();document.querySelectorAll('#camtabs button').forEach(x=>x.classList.toggle('on',x===b))});
$('consbar').onclick=e=>{if(e.target.id!='clr')$('console').classList.toggle('hide')};

$('build').onclick=()=>window.open('assembler.html','_blank');

const setView=v=>{document.body.classList.toggle('v-pg',v==='pg');document.querySelectorAll('#mtabs button').forEach(b=>b.classList.toggle('on',b.dataset.v===v));if(v==='code'&&ws())Blockly.svgResize(ws())};
document.querySelectorAll('#mtabs button').forEach(b=>b.onclick=()=>setView(b.dataset.v));
$('run').addEventListener('click',()=>{if(getComputedStyle($('mtabs')).display!=='none')setView('pg')});
