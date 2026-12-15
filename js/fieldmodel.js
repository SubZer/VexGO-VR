// Nhập sân 3D từ file .glb: dựng hình + lưới vật cản/màu để xe va chạm và mắt đọc màu sàn.
import * as THREE from 'three';
import {FIELDS} from './fields.js';
import {buildGrid,pickUp} from './fieldgrid.js';
import {put,getAll,del} from './store.js';
export async function parseField(data,unit,up){
 const{GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
 let scene=(await new GLTFLoader().parseAsync(data.slice(0),'')).scene;scene.updateMatrixWorld(true);
 const sz0=new THREE.Box3().setFromObject(scene).getSize(new THREE.Vector3()),axis=up&&up!=='auto'?up:pickUp(sz0);   // trục lên: tự nhận (trục mỏng nhất) hoặc người dùng chọn
 if(axis!=='y'){const root=new THREE.Group();root.add(scene);root.applyMatrix4(axis==='z'?new THREE.Matrix4().makeRotationX(-Math.PI/2):new THREE.Matrix4().makeRotationZ(Math.PI/2));root.updateMatrixWorld(true);scene=root}
 const box=new THREE.Box3().setFromObject(scene),size=box.getSize(new THREE.Vector3()),mx=Math.max(size.x,size.z);
 const u=unit&&unit!=='auto'?unit:(mx>600?'mm':mx<6?'m':'cm'),k={mm:.1,cm:1,m:100}[u];   // nhận đơn vị theo kích thước; glTF: trục Y hướng lên
 const cx=(box.min.x+box.max.x)/2*k,cz=(box.min.z+box.max.z)/2*k,pos=[],cols=[],v=new THREE.Vector3();
 scene.traverse(o=>{if(!o.isMesh||!o.geometry.attributes.position)return;
  const P=o.geometry.attributes.position,I=o.geometry.index,m=Array.isArray(o.material)?o.material[0]:o.material,hx=m&&m.color?parseInt(m.color.getHexString(),16):0xffffff;
  for(let i=0;i<(I?I.count:P.count);i+=3){for(let j=0;j<3;j++){v.fromBufferAttribute(P,I?I.getX(i+j):i+j).applyMatrix4(o.matrixWorld);pos.push(v.x*k-cx,v.y*k,v.z*k-cz)}cols.push(hx>>16&255,hx>>8&255,hx&255)}});
 if(!pos.length)throw new Error('File không có hình 3D');
 const grid=buildGrid(new Float32Array(pos),new Uint8Array(cols));
 const model=new THREE.Group();model.add(scene);model.scale.setScalar(k);model.position.set(-cx,-grid.floor,-cz);   // mặt sàn về y=0, tâm sân về (0,0)
 model.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true}});
 return{model,grid,w:grid.w,d:grid.d,unit:u,up:axis};
}
export async function importField(file,unit,up){
 const data=await file.arrayBuffer(),id='fld_'+Date.now().toString(36),name=file.name.replace(/\.glb$/i,'');
 let r;try{r=await parseField(data,unit,up)}catch(e){throw new Error('Không đọc được sân: '+(e.message||e))}
 FIELDS[id]={name,w:r.w,d:r.d,objs:[],model:r.model,grid:r.grid,unit:r.unit,up:r.up};
 try{await put({id,name,data,unit:unit||'auto',up:up||'auto'})}catch(e){console.warn('Không lưu được sân vào trình duyệt',e)}
 return{id,info:`Sân ${r.w.toFixed(0)}x${r.d.toFixed(0)} cm (đơn vị file: ${r.unit}; trục lên của file: ${r.up.toUpperCase()}${r.up!=='y'?' - đã xoay cho nằm phẳng':''}). Ô cao hơn sàn 1,5 cm là vật cản; màu đỏ, xanh lá, xanh dương, vàng trên sàn được mắt dưới đọc.`};
}
export async function loadImportedFields(){
 try{for(const m of await getAll()||[])if(m.id.startsWith('fld_')){
  const f=FIELDS[m.id]={name:m.name,w:100,d:100,objs:[]};
  f.pending=parseField(m.data,m.unit,m.up).then(r=>Object.assign(f,{w:r.w,d:r.d,model:r.model,grid:r.grid,unit:r.unit,up:r.up})).catch(e=>console.warn('Sân lỗi',m.name,e)).finally(()=>{delete f.pending})}}catch(e){console.warn(e)}
 return Object.keys(FIELDS).filter(k=>k.startsWith('fld_'));
}
export async function removeField(id){try{await del(id)}catch(e){}delete FIELDS[id]}

// Đề dựng sẵn: các file .vexfield trong thư mục fields/, liệt kê trong fields/index.json
export async function loadPresetFields(){let list;
 try{list=await(await fetch('fields/index.json',{cache:'no-cache'})).json()}catch(e){return[]}
 const ids=[];
 for(const fn of list){try{const j=await(await fetch('fields/'+fn,{cache:'no-cache'})).json(),id='pre_'+fn.replace(/\.\w+$/,'');
  const f=FIELDS[id]={name:j.name||fn,desc:j.desc||'',w:j.w||100,d:j.d||100,objs:j.objs||[],src:j.model,start:j.start,robot:j.robot};
  if(j.model)f.pending=fetch(j.model).then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.arrayBuffer()}).then(b=>parseField(b,j.unit,j.up)).then(r=>Object.assign(f,{w:r.w,d:r.d,model:r.model,grid:r.grid,unit:r.unit,up:r.up})).catch(e=>console.warn('Sân lỗi',fn,e)).finally(()=>{delete f.pending});
  ids.push(id)}catch(e){console.warn('Không đọc được đề',fn,e)}}
 return ids}
