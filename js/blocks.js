// Khối lệnh theo VEXcode VR (tiếng Việt). Mỗi khối có "khoá thiết bị" (dev): robot có khoá đó trong devices mới hiện khối.
const B=Blockly,G=Blockly.JavaScript,O=G.ORDER_NONE;
const C={drive:'#77b2ff',magnet:'#a8bcf6',pen:'#bf9dee',sense:'#73c7ca',cons:'#b3adf2',led:'#f18d8d',logic:'#f1ae34',hat:'#f2cd16',op:'#4ad367',var:'#f2a579',note:'#c4c4c4'};
const DIR=[['phía trước','1'],['phía sau','-1']],TURN=[['Phải','1'],['Trái','-1']],UNIT=[['mm','1'],['inch','25.4']],PCT=[['%','1']];
const BUMP=[['LeftBumper','left'],['RightBumper','right']],DIST='@dist',EYE='@eye';  // '@...' = ô chọn động, liệt kê thiết bị của robot đang dùng
const ECOL=[['màu đỏ','red'],['màu xanh lá','green'],['màu xanh dương','blue']],EOBJ=[['một đối tượng','obj'],...ECOL];
const EV=[['sự_kiện_của_tôi','ev1'],['sự_kiện_2','ev2'],['sự_kiện_3','ev3']];
const ARITH=[['+','+'],['-','-'],['×','*'],['÷','/'],['^','**']],CMP=[['=','=='],['≠','!='],['<','<'],['≤','<='],['>','>'],['≥','>=']],RNG=[['<','<'],['≤','<='],['>','>'],['≥','>=']];
const MF=['abs','floor','ceiling','sqrt','sin','cos','tan','asin','acos','atan','ln','log','e^','10^'].map(x=>[x,x]);
const defs={},order=[],dyn={};let cnt=0;
export const DEV={eyes:[],dists:[],leds:[]};
export function setDevices(rob){DEV.eyes=rob.eyes||[];DEV.dists=rob.dists||[];DEV.leds=rob.leds||[]}
const opts=l=>l.length?l.map(e=>[e.name,e.id]):[['(không có)','none']],OPT={'@eye':()=>opts(DEV.eyes),'@dist':()=>opts(DEV.dists),'@led':()=>opts(DEV.leds)};
const f=(b,k)=>b.getFieldValue(k),vn=(b,k)=>G.valueToCode(b,k,O)||'0',vs=(b,k)=>G.valueToCode(b,k,O)||"''",vb=(b,k)=>G.valueToCode(b,k,O)||'false',st=(b,k)=>G.statementToCode(b,k);
const S1=n=>({type:'input_statement',name:n}),B1=n=>({type:'input_value',name:n,check:'Boolean'});
function def(type,dev,col,msg,args,kind,gen,ex){
 const sh={},a=args.map(([k,n,v])=>{
  if(k=='dd'){if(typeof v=='string'){(dyn[type]=dyn[type]||{})[n]=v;v=[['…','none']]}return{type:'field_dropdown',name:n,options:v}}
  if(k=='n'){sh[n]={shadow:{type:'math_number',fields:{NUM:v}}};return{type:'input_value',name:n,check:'Number'}}
  if(k=='a'){sh[n]={shadow:{type:'math_number',fields:{NUM:v}}};return{type:'input_value',name:n}}
  if(k=='s'){sh[n]={shadow:{type:'text',fields:{TEXT:v}}};return{type:'input_value',name:n}}
  if(k=='b')return B1(n);
  if(k=='col')return{type:'field_colour',name:n,colour:v};
  if(k=='tx')return{type:'field_input',name:n,text:v}});
 const j={type,message0:msg,args0:a,colour:col,...ex};
 j.inputsInline=true;
 if(kind=='S'){j.previousStatement=null;j.nextStatement=null}else if(kind=='E')j.previousStatement=null;else if(kind=='H')j.nextStatement=null;
 else j.output=kind=='B'?'Boolean':kind=='V'?'Number':kind=='T'?'String':null;
 defs[type]={dev,j,sh,gen,kind};order.push(type)}
const D=C.drive,L=C.logic,Hc=C.hat,Se=C.sense,P=C.pen,Op=C.op;
// ---- Hệ thống truyền động
def('go_drive_c','drive',D,'lái xe %1',[['dd','D',DIR]],'S',b=>`R.fwd(${f(b,'D')});\n`);
def('go_drive','drive',D,'lái xe %1 cho %2 %3',[['dd','D',DIR],['n','N',200],['dd','U',UNIT]],'S',b=>`await R.drive(${f(b,'D')}*(${vn(b,'N')})*${f(b,'U')}/10);\n`);
def('go_spin','drive',D,'lượt %1',[['dd','D',TURN]],'S',b=>`R.spin(${f(b,'D')});\n`);
def('go_turn','drive',D,'quay %1 cho %2 độ',[['dd','D',TURN],['n','N',90]],'S',b=>`await R.turn(${f(b,'D')}*(${vn(b,'N')}));\n`);
def('go_turnto','drive',D,'quay về hướng %1 độ',[['n','N',90]],'S',b=>`await R.turnTo(${vn(b,'N')});\n`);
def('go_turnrot','drive',D,'quay sang quay %1 độ',[['n','N',90]],'S',b=>`await R.turn((${vn(b,'N')})-R.rotation());\n`);
def('go_stopd','drive',D,'dừng lái xe',[],'S',()=>`R.stopd();\n`);
def('go_setsp','drive',D,'đặt tốc độ ổ đĩa thành %1 %2',[['n','N',50],['dd','U',PCT]],'S',b=>`R.setsp(${vn(b,'N')});\n`);
def('go_setts','drive',D,'đặt tốc độ quay thành %1 %2',[['n','N',50],['dd','U',PCT]],'S',b=>`R.setts(${vn(b,'N')});\n`);
def('go_sethead','drive',D,'đặt hướng lái xe về %1 độ',[['n','N',0]],'S',b=>`R.sethead(${vn(b,'N')});\n`);
def('go_setrot','drive',D,'đặt ổ đĩa quay ở %1 độ',[['n','N',0]],'S',b=>`R.sethead(${vn(b,'N')});\n`);
def('go_setto','drive',D,'đặt thời gian chờ ổ đĩa là %1 giây',[['n','N',1]],'S',b=>`R.setTimeout(${vn(b,'N')});\n`);
def('go_done','drive',D,'lái xe xong chưa?',[],'B',()=>'R.done()');
def('go_moving','drive',D,'ổ đĩa đang di chuyển?',[],'B',()=>'R.moving()');
def('go_head','drive',D,'hướng lái xe theo độ',[],'V',()=>'R.heading()');
def('go_rot','drive',D,'ổ đĩa quay theo độ',[],'V',()=>'R.rotation()');
// ---- Nam châm / tay máy
def('go_energize','magnet',C.magnet,'nạp năng lượng %1 đến %2',[['dd','M',[['Nam châm','mag']]],['dd','V',[['tăng','boost'],['thả','drop']]]],'S',b=>`R.energize('${f(b,'V')}');\n`);
def('go_arm','arm',C.magnet,'đặt tay máy %1 độ',[['n','N',0]],'S',b=>`await R.arm(${vn(b,'N')});\n`);
// ---- Cử động (Motor3)
const MT=['dd','M',[['Motor3','m3']]],MU=['dd','U',[['độ','deg'],['vòng','turn']]],MV=['dd','D',DIR];
def('go_m_spin','motor',C.magnet,'quay %1 %2',[MT,MV],'S',b=>`R.mSpin(${f(b,'D')});\n`);
def('go_m_for','motor',C.magnet,'quay %1 %2 cho %3 %4',[MT,MV,['n','N',90],MU],'S',b=>`await R.mSpinFor(${f(b,'D')},${vn(b,'N')},'${f(b,'U')}');\n`);
def('go_m_to','motor',C.magnet,'quay %1 đến vị trí %2 %3',[MT,['n','N',90],MU],'S',b=>`await R.mSpinTo(${vn(b,'N')},'${f(b,'U')}');\n`);
def('go_m_stop','motor',C.magnet,'dừng %1',[MT],'S',()=>`R.mStop();\n`);
def('go_m_setpos','motor',C.magnet,'đặt vị trí %1 thành %2 %3',[MT,['n','N',0],MU],'S',b=>`R.mSetPos(${vn(b,'N')},'${f(b,'U')}');\n`);
def('go_m_setvel','motor',C.magnet,'đặt tốc độ %1 thành %2 %%',[MT,['n','N',50]],'S',b=>`R.mSetVel(${vn(b,'N')});\n`);
def('go_m_setstop','motor',C.magnet,'đặt %1 dừng lại ở %2',[MT,['dd','S',[['phanh','brake'],['lăn tự do','coast'],['giữ','hold']]]],'S',b=>`R.mSetStop('${f(b,'S')}');\n`);
def('go_m_settq','motor',C.magnet,'đặt mô-men xoắn tối đa %1 thành %2 %%',[MT,['n','N',50]],'S',b=>`R.mSetTorque(${vn(b,'N')});\n`);
def('go_m_setto','motor',C.magnet,'đặt thời gian chờ %1 thành %2 giây',[MT,['n','N',1]],'S',b=>`R.mSetTimeout(${vn(b,'N')});\n`);
def('go_m_done','motor',C.magnet,'%1 đã xong?',[MT],'B',()=>'R.mDone()');
def('go_m_spinning','motor',C.magnet,'%1 đang quay?',[MT],'B',()=>'R.mSpinning()');
def('go_m_pos','motor',C.magnet,'%1 vị trí trong %2',[MT,MU],'V',b=>`R.mPos('${f(b,'U')}')`);
def('go_m_vel','motor',C.magnet,'%1 vận tốc trong %%',[MT],'V',()=>'R.mVel()');
def('go_m_cur','motor',C.magnet,'%1 hiện tại trong %%',[MT],'V',()=>'R.mCurrent()');
// ---- LED
const LEDCOL=[['màu đỏ','red'],['màu xanh lá','green'],['màu xanh dương','blue'],['tắt','off']];   // 'tắt' nằm ngay trong lệnh này
def('go_led','led',C.led,'đặt %1 đến %2',[['dd','L','@led'],['dd','C',LEDCOL]],'S',b=>`R.led('${f(b,'L')}','${f(b,'C')}');\n`);
def('go_ledpressed','led',C.led,'%1 người nhấn nút không?',[['dd','L','@led']],'B',b=>`R.ledPressed('${f(b,'L')}')`);
// ---- Vẽ
def('go_pen','pen',P,'di chuyển bút %1',[['dd','D',[['xuống','down'],['lên','up']]]],'S',b=>`R.pen('${f(b,'D')}');\n`);
def('go_penw','pen',P,'đặt bút ở độ rộng %1',[['dd','W',[['gầy','thin'],['vừa','mid'],['dày','wide']]]],'S',b=>`R.penw('${f(b,'W')}');\n`);
def('go_pennm','pen',P,'đặt bút vào màu %1',[['dd','C',[['đen','black'],['đỏ','red'],['xanh lá','green'],['xanh dương','blue']]]],'S',b=>`R.penName('${f(b,'C')}');\n`);
def('go_pencol','pen',P,'đặt màu bút %1',[['col','C','#000000']],'S',b=>`R.pcol('${f(b,'C')}');\n`);
def('go_fill','pen',P,'tô vùng bằng màu %1',[['col','C','#000000']],'S',b=>`R.fill('${f(b,'C')}');\n`);
// ---- Cảm biến
def('go_bumped','bumper',Se,'%1 đã được nhấn?',[['dd','N',BUMP]],'B',b=>`R.bumper('${f(b,'N')}')`);
def('go_bump_hat','bumper',Hc,'khi %1 %2',[['dd','N',BUMP],['dd','S',[['ép','press'],['thả','release']]]],'H',()=>'');
def('go_distobj','distance',Se,'%1 tìm thấy một đối tượng?',[['dd','D',DIST]],'B',b=>`R.distObj('${f(b,'D')}')`);
def('go_distmm','distance',Se,'%1 trong %2',[['dd','D',DIST],['dd','U',UNIT]],'V',b=>`R.distMM('${f(b,'D')}',${f(b,'U')})`);
def('go_eyenear','eye',Se,'%1 là vật thể gần?',[['dd','E',EYE]],'B',b=>`R.eyeIs('${f(b,'E')}','obj')`);
def('go_eyeis','eye',Se,'%1 phát hiện %2 ?',[['dd','E',EYE],['dd','C',ECOL]],'B',b=>`R.eyeIs('${f(b,'E')}','${f(b,'C')}')`);
def('go_bright','eye',Se,'Độ sáng %1 trong %2',[['dd','E',EYE],['dd','U',PCT]],'V',b=>`R.bright('${f(b,'E')}')`);
def('go_eye_hat','eye',Hc,'khi %1 phát hiện %2',[['dd','E',EYE],['dd','C',EOBJ]],'H',()=>'');
// ---- Bảng điều khiển (đoán theo VR, chờ ảnh xác nhận)
def('go_print','any',C.cons,'in %1 trên bảng điều khiển',[['s','T','xin chào']],'S',b=>`R.print(${vs(b,'T')});\n`);
def('go_cnl','any',C.cons,'đặt con trỏ xuống hàng tiếp theo',[],'S',()=>`R.cnl();\n`);
def('go_cclr','any',C.cons,'xoá tất cả các hàng',[],'S',()=>`R.cclr();\n`);
// ---- Logic: kiểm soát
def('go_wait','any',L,'chờ %1 giây',[['n','N',1]],'S',b=>`await R.wait(${vn(b,'N')});\n`);
def('go_waituntil','any',L,'chờ cho đến khi %1',[['b','C']],'S',b=>`while(!(${vb(b,'C')})){await R.tick();}\n`);
def('go_repeat','any',L,'lặp lại %1',[['n','N',10]],'S',b=>{const i='i'+(++cnt);return `for(let ${i}=0;${i}<(${vn(b,'N')});${i}++){\nawait R.tick();\n${st(b,'S')}}\n`},{message1:'%1',args1:[S1('S')]});
def('go_forever','any',L,'mãi mãi',[],'E',b=>`while(true){\nawait R.tick();\n${st(b,'S')}}\n`,{message1:'%1',args1:[S1('S')]});
def('go_until','any',L,'lặp lại cho đến khi %1',[['b','C']],'S',b=>`while(!(${vb(b,'C')})){\nawait R.tick();\n${st(b,'S')}}\n`,{message1:'%1',args1:[S1('S')]});
def('go_while','any',L,'trong khi %1',[['b','C']],'S',b=>`while(${vb(b,'C')}){\nawait R.tick();\n${st(b,'S')}}\n`,{message1:'%1',args1:[S1('S')]});
def('go_if','any',L,'nếu %1 thì',[['b','C']],'S',b=>`if(${vb(b,'C')}){\n${st(b,'S')}}\n`,{message1:'%1',args1:[S1('S')]});
def('go_ifelse','any',L,'nếu %1 thì',[['b','C']],'S',b=>`if(${vb(b,'C')}){\n${st(b,'A')}}else{\n${st(b,'B')}}\n`,{message1:'%1',args1:[S1('A')],message2:'khác',message3:'%1',args3:[S1('B')]});
def('go_if3','any',L,'nếu %1 thì',[['b','C1']],'S',b=>`if(${vb(b,'C1')}){\n${st(b,'A')}}else if(${vb(b,'C2')}){\n${st(b,'B')}}else{\n${st(b,'Z')}}\n`,
 {message1:'%1',args1:[S1('A')],message2:'nếu không thì nếu %1',args2:[B1('C2')],message3:'%1',args3:[S1('B')],message4:'khác',message5:'%1',args5:[S1('Z')]});
def('go_break','any',L,'phá vỡ',[],'S',()=>'break;\n');
def('go_stopproj','any',L,'dừng dự án',[],'E',()=>'R.stopProject();\n');
// ---- Logic: bộ đếm thời gian
def('go_trst','any',Se,'thiết lập lại bộ đếm thời gian',[],'S',()=>'R.timerReset();\n');
def('go_timer','any',Se,'hẹn giờ tính bằng giây',[],'V',()=>'R.timer()');
def('go_timer_hat','any',Hc,'khi bộ đếm thời gian > %1 giây',[['n','N',1]],'H',()=>'');
// ---- Logic: sự kiện
def('go_start','any',Hc,'khi bắt đầu',[],'H',()=>'');
def('go_recv','any',Hc,'khi tôi nhận được %1',[['dd','E',EV]],'H',()=>'');
def('go_bcast','any',Hc,'phát sóng %1',[['dd','E',EV]],'S',b=>`R.broadcast('${f(b,'E')}');\n`);
def('go_bcastw','any',Hc,'phát %1 và chờ',[['dd','E',EV]],'S',b=>`await R.broadcast('${f(b,'E')}',true);\n`);
// ---- Logic: toán tử
def('go_arith','any',Op,'%1 %2 %3',[['n','A',0],['dd','O',ARITH],['n','B',0]],'V',b=>`(${vn(b,'A')} ${f(b,'O')} ${vn(b,'B')})`);
def('go_cmp','any',Op,'%1 %2 %3',[['a','A',0],['dd','O',CMP],['a','B',50]],'B',b=>`(${vn(b,'A')} ${f(b,'O')} ${vn(b,'B')})`);
def('go_logic','any',Op,'%1 %2 %3',[['b','A'],['dd','O',[['Và','&&'],['Hoặc','||']]],['b','B']],'B',b=>`(${vb(b,'A')} ${f(b,'O')} ${vb(b,'B')})`);
def('go_not','any',Op,'không phải %1',[['b','A']],'B',b=>`!(${vb(b,'A')})`);
def('go_range','any',Op,'%1 %2 %3 %4 %5',[['a','A',0],['dd','O1',RNG],['a','B',0],['dd','O2',RNG],['a','C',0]],'B',b=>`(${vn(b,'A')} ${f(b,'O1')} ${vn(b,'B')} && ${vn(b,'B')} ${f(b,'O2')} ${vn(b,'C')})`);
def('go_rand','any',Op,'chọn ngẫu nhiên %1 đến %2',[['n','A',1],['n','B',10]],'V',b=>`R.rand(${vn(b,'A')},${vn(b,'B')})`);
def('go_round','any',Op,'làm tròn từ %1 đến %2 chữ số thập phân',[['n','A',0],['n','B',0]],'V',b=>`R.round(${vn(b,'A')},${vn(b,'B')})`);
def('go_mfn','any',Op,'%1 trong số %2',[['dd','F',MF],['n','A',0]],'V',b=>`R.mf('${f(b,'F')}',${vn(b,'A')})`);
def('go_atan2','any',Op,'atan2 của x: %1 y: %2',[['n','X',1],['n','Y',1]],'V',b=>`R.atan2(${vn(b,'X')},${vn(b,'Y')})`);
def('go_mod','any',Op,'phần còn lại của %1 / %2',[['n','A',0],['n','B',0]],'V',b=>`(${vn(b,'A')} % ${vn(b,'B')})`);
def('go_join','any',Op,'tham gia %1 %2',[['s','A','apple'],['s','B','banana']],'T',b=>`(String(${vs(b,'A')})+String(${vs(b,'B')}))`);
def('go_letter','any',Op,'chữ cái %1 trong %2',[['n','N',1],['s','S','apple']],'T',b=>`R.letter(${vn(b,'N')},${vs(b,'S')})`);
def('go_len','any',Op,'chiều dài của %1',[['s','A','apple']],'V',b=>`String(${vs(b,'A')}).length`);
def('go_contains','any',Op,'%1 chứa %2 ?',[['s','A','apple'],['s','B','a']],'B',b=>`String(${vs(b,'A')}).includes(String(${vs(b,'B')}))`);
def('go_conv','any',Op,'chuyển đổi %1 thành %2',[['n','A',0],['dd','T',[['chữ','text'],['số','num']]]],'A',b=>`R.conv(${vn(b,'A')},'${f(b,'T')}')`);
def('go_comment','any',C.note,'%1',[['tx','T','bình luận']],'S',b=>`// ${String(f(b,'T')).replace(/[\r\n]/g,' ')}\n`);
// ---- Mũ sự kiện: mã của từng "mũ" + chuỗi khối gắn dưới nó
const HATS={go_start:(h,b)=>`R.start(${b});`,go_recv:(h,b)=>`R.on('${f(h,'E')}',${b});`,go_timer_hat:(h,b)=>`R.whenTimer(${vn(h,'N')},${b});`,
 go_bump_hat:(h,b)=>`R.whenBumper('${f(h,'N')}','${f(h,'S')}',${b});`,go_eye_hat:(h,b)=>`R.whenEye('${f(h,'E')}','${f(h,'C')}',${b});`};
export function genProgram(ws){
 G.init(ws);cnt=0;let c='R.clearProg();\n';
 for(const h of ws.getTopBlocks(true)){const k=HATS[h.type];if(!k)continue;const nb=h.getNextBlock();c+=k(h,`async()=>{\n${nb?G.blockToCode(nb):''}}`)+'\n'}
 return G.finish(c)+'\nawait R.runAll();\n'}
export function registerBlocks(){
 Object.assign(B.Msg,{VARIABLES_SET:'đặt %1 đến %2',MATH_CHANGE_TITLE:'thay đổi %1 bằng %2',VARIABLES_DEFAULT_NAME:'biến',NEW_VARIABLE:'Tạo một biến',NEW_VARIABLE_TITLE:'Tên biến mới:'});
 B.defineBlocksWithJsonArray(order.map(t=>defs[t].j));
 for(const t of order){const d=defs[t],hat=d.kind=='H',dy=dyn[t];if(!hat&&!dy)continue;
  B.Blocks[t]={init(){this.jsonInit(d.j);
   for(const[n,k]of Object.entries(dy||{})){const old=this.getField(n),inp=old.getParentInput(),i=inp.fieldRow.indexOf(old);inp.removeField(n);inp.insertFieldAt(i,new B.FieldDropdown(OPT[k]),n)}
   if(hat)this.hat='cap'}}}
 for(const t of order){const d=defs[t];G.forBlock[t]=['S','E','H'].includes(d.kind)?d.gen:b=>[d.gen(b),O]}
 G.STATEMENT_PREFIX='await R.tick();\n';
}
// ---- Thanh khối: nhóm -> mục con -> khối (lọc theo thiết bị của robot)
const SEC=[
 ['Hệ thống truyền động',C.drive,[['Hành động',['go_drive_c','go_drive','go_spin','go_turn','go_turnto','go_turnrot','go_stopd']],['Cài đặt',['go_setsp','go_setts','go_sethead','go_setrot','go_setto']],['Giá trị',['go_done','go_moving','go_head','go_rot']]]],
 ['Nam châm',C.magnet,[['',['go_energize','go_arm']]]],
  ['Cử động',C.magnet,[['Hành động',['go_m_spin','go_m_for','go_m_stop']],['Cài đặt',['go_m_setvel','go_m_setstop']],['Giá trị',['go_m_done','go_m_spinning','go_m_pos','go_m_vel','go_m_cur']]]],
 ['LED',C.led,[['',['go_led','go_ledpressed']]]],
 ['Vẽ',C.pen,[['',['go_pen','go_penw','go_pennm','go_pencol','go_fill']]]],
 ['Cảm biến',C.sense,[['Cản',['go_bumped','go_bump_hat']],['Khoảng cách',['go_distobj','go_distmm']],['Mắt',['go_eyenear','go_eyeis','go_bright','go_eye_hat']]]],
 ['Bảng điều khiển',C.cons,[['',['go_print','go_cnl','go_cclr']]]],
 ['Logic',C.logic,[['Kiểm soát',['go_wait','go_waituntil','go_repeat','go_forever','go_until','go_while','go_if','go_ifelse','go_if3','go_break','go_stopproj']],
  ['Bộ đếm thời gian',['go_trst','go_timer','go_timer_hat']],['Sự kiện',['go_start','go_recv','go_bcast','go_bcastw']],
  ['Toán tử',['go_arith','go_cmp','go_logic','go_not','go_range','go_rand','go_round','go_mfn','go_atan2','go_mod','go_join','go_letter','go_len','go_contains','go_conv']],
  ['Biến','VAR'],['Bình luận',['go_comment']]]]];
const nb=t=>{const o={kind:'block',type:t};if(Object.keys(defs[t].sh).length)o.inputs=defs[t].sh;return o};
const one={shadow:{type:'math_number',fields:{NUM:1}}},V={VAR:{id:'v_my'}};
const VARS=[{kind:'button',text:'Tạo một biến',callbackKey:'CREATE_VAR'},{kind:'block',type:'variables_get',fields:V},
 {kind:'block',type:'variables_set',fields:V,inputs:{VALUE:one}},{kind:'block',type:'math_change',fields:V,inputs:{DELTA:one}}];
export function toolbox(devs){
 const ok=t=>defs[t].dev=='any'||devs.includes(defs[t].dev),cats=[];
 for(const[name,col,secs]of SEC){const c=[];
  for(const[s,ts]of secs){const bl=ts=='VAR'?VARS:ts.filter(ok).map(nb);if(!bl.length)continue;
   if(!c.length)c.push({kind:'label',text:name,'web-class':'catTitle'});if(s)c.push({kind:'label',text:`${name} - ${s}`});c.push(...bl)}
  if(c.length)cats.push({kind:'category',name,colour:col,contents:c})}
 return{kind:'categoryToolbox',contents:cats};
}
