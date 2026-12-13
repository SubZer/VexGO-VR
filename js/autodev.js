// Logic thuần (không cần Three.js): suy hướng phía trước, danh sách thiết bị và câu tóm tắt cho mô hình nhập vào.
// Toạ độ vào hàm là hệ toạ độ xưởng lắp ráp (mm).
export function pickFront(wheels,devs,pv){
 if(wheels.length<2)return '+x';
 const ext=a=>Math.max(...wheels.map(p=>p[a]))-Math.min(...wheels.map(p=>p[a]));
 const fwd=ext('x')>ext('y')?'y':'x';              // trục bánh = trục các bánh trải xa nhau hơn; phía trước nằm trên trục còn lại
 if(!devs.length)return '+'+fwd;
 const off=devs.reduce((t,p)=>t+p[fwd]-pv[fwd],0)/devs.length;   // thiết bị (mắt, nam châm, LED) thường nằm ở phía trước
 return(off<0?'-':'+')+fwd;
}
export function autoDevices({wheels,eyes,mags,leds}){
 const d=new Set();
 if(wheels>=2){d.add('drive');d.add('pen');d.add('gyro')}
 if(eyes.length){d.add('eye');if(eyes.some(e=>e.dy>-.5))d.add('distance')}
 if(mags)d.add('magnet');if(leds){d.add('led');d.add('bumper')}
 return[...d];
}
export function describe({wheels,eyes,mags,leds,unknown,front,autoFront}){
 const a=[];
 if(wheels)a.push(wheels+' bánh');
 if(eyes.length)a.push(eyes.length+' mắt'+(eyes.every(e=>e.dy<-.5)?' (nhìn xuống)':eyes.some(e=>e.dy<-.5)?' (có mắt nhìn xuống)':''));
 if(mags)a.push(mags+' nam châm');if(leds)a.push(leds+' LED');
 let t='Nhận được: '+(a.join(', ')||'không có thiết bị nào')+'. Hướng trước: '+front.toUpperCase()+(autoFront?' (tự nhận)':'')+'.';
 if(!wheels)t+=' Không thấy bánh xe nên chưa có khối lệnh lái xe.';
 if(unknown.length)t+=' Chưa có chức năng: '+unknown.map(([k,n])=>k+(n>1?' x'+n:'')).join(', ')+'.';
 return t;
}