// Lưới độ cao của sân 3D (không cần Three.js): biết ô nào là tường/vật cản, ô nào có màu gì.
// Toạ độ: cm, tâm sân = (0,0). pos = 9 số/tam giác (x,y,z ×3), cols = 3 số/tam giác (r,g,b 0-255).
const OBST=1.5;                       // cao hơn mặt sàn quá 1,5 cm = vật cản (đĩa mỏng 1 cm thì xe đi qua được)
export const COLOR_NAMES=[null,'red','green','blue','yellow'];
export function nameColor(r,g,b){
 const mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;if(mx<50||d/(mx||1)<.35)return 0;   // đen, trắng, xám = không màu
 let h=mx===r?((g-b)/d+6)%6:mx===g?(b-r)/d+2:(r-g)/d+4;h*=60;
 return h<20||h>=340?1:h>=90&&h<170?2:h>=190&&h<260?3:h>=40&&h<75?4:0;
}
export function buildGrid(pos,cols,maxCells=320){
 let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;
 for(let i=0;i<pos.length;i+=3){const x=pos[i],z=pos[i+2];if(x<x0)x0=x;if(x>x1)x1=x;if(z<z0)z0=z;if(z>z1)z1=z}
 const cell=Math.max(1,Math.max(x1-x0,z1-z0)/maxCells),nx=Math.max(1,Math.ceil((x1-x0)/cell)),nz=Math.max(1,Math.ceil((z1-z0)/cell));
 const h=new Float32Array(nx*nz).fill(NaN),c=new Uint8Array(nx*nz);
 const put=(i,j,y,code)=>{if(i<0||j<0||i>=nx||j>=nz)return;const k=j*nx+i;if(!(h[k]>=y)){h[k]=y;c[k]=code}};
 for(let t=0;t<pos.length/9;t++){
  const o=t*9,ax=pos[o],ay=pos[o+1],az=pos[o+2],bx=pos[o+3],by=pos[o+4],bz=pos[o+5],cx=pos[o+6],cy=pos[o+7],cz=pos[o+8];
  const code=nameColor(cols[t*3],cols[t*3+1],cols[t*3+2]);
  const det=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);
  if(Math.abs(det)>1e-9){   // mặt có diện tích nhìn từ trên xuống: tô các ô có tâm nằm trong tam giác
   const i0=Math.max(0,Math.floor((Math.min(ax,bx,cx)-x0)/cell)),i1=Math.min(nx-1,Math.floor((Math.max(ax,bx,cx)-x0)/cell));
   const j0=Math.max(0,Math.floor((Math.min(az,bz,cz)-z0)/cell)),j1=Math.min(nz-1,Math.floor((Math.max(az,bz,cz)-z0)/cell));
   for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
    const px=x0+(i+.5)*cell,pz=z0+(j+.5)*cell,l1=((bz-cz)*(px-cx)+(cx-bx)*(pz-cz))/det,l2=((cz-az)*(px-cx)+(ax-cx)*(pz-cz))/det,l3=1-l1-l2;
    if(l1>=-1e-6&&l2>=-1e-6&&l3>=-1e-6)put(i,j,l1*ay+l2*by+l3*cy,code)}}
  // cạnh tam giác: bắt được cả tường mỏng dựng đứng (không có diện tích nhìn từ trên)
  for(const[p,q,u,v,yp,yq]of[[ax,az,bx,bz,ay,by],[bx,bz,cx,cz,by,cy],[cx,cz,ax,az,cy,ay]]){
   const n=Math.max(1,Math.ceil(Math.hypot(u-p,v-q)/(cell*.5)));
   for(let s=0;s<=n;s++){const f=s/n;put(Math.floor((p+(u-p)*f-x0)/cell),Math.floor((q+(v-q)*f-z0)/cell),yp+(yq-yp)*f,code)}}
 }
 const bins=new Map();let top=-1,floor=0;
 for(let k=0;k<h.length;k++)if(h[k]===h[k]){const b=Math.round(h[k]*2),n=(bins.get(b)||0)+1;bins.set(b,n);if(n>top){top=n;floor=b/2}}   // mặt sàn = độ cao xuất hiện nhiều nhất
 return{cell,x0,z0,nx,nz,h,c,floor,w:x1-x0,d:z1-z0};
}
const idx=(g,x,z)=>{const i=Math.floor((x-g.x0)/g.cell),j=Math.floor((z-g.z0)/g.cell);return i<0||j<0||i>=g.nx||j>=g.nz?-1:j*g.nx+i};
export function cellInfo(g,x,z){   // {blocked, color}: ngoài sân = bị chặn
 const k=idx(g,x,z);if(k<0)return{blocked:true,color:null};
 const y=g.h[k];return{blocked:y===y&&y-g.floor>OBST,color:COLOR_NAMES[g.c[k]]||null};
}
export function gridHit(g,x,z,r){   // vòng tròn bán kính r có chạm tường/vật cản không
 for(let a=-r;a<=r;a+=g.cell)for(let b=-r;b<=r;b+=g.cell)if(a*a+b*b<=r*r){const k=idx(g,x+a,z+b);if(k<0)return true;const y=g.h[k];if(y===y&&y-g.floor>OBST)return true}
 return false;
}

// Trục hướng lên của sân = trục mỏng nhất của hộp bao (sàn dẹt, tường thấp). Hoà thì ưu tiên Y (chuẩn glTF).
export function pickUp(s){const m=Math.min(s.x,s.y,s.z);return s.y<=m*1.05?'y':s.z<=m*1.05?'z':'x'}
