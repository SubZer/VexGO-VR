// Kho lưu trong trình duyệt (IndexedDB) cho mô hình và sân đã nhập. Cùng cơ sở dữ liệu với robots.js.
const idb=()=>new Promise((ok,no)=>{const q=indexedDB.open('vexgo-sim',1);q.onupgradeneeded=()=>q.result.createObjectStore('models',{keyPath:'id'});q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});
const tx=async(mode,f)=>{const d=await idb();return new Promise((ok,no)=>{const t=d.transaction('models',mode),o=f(t.objectStore('models'));t.oncomplete=()=>ok(o&&o.result);t.onerror=()=>no(t.error)})};
export const put=r=>tx('readwrite',s=>s.put(r)),getAll=()=>tx('readonly',s=>s.getAll()),del=id=>tx('readwrite',s=>s.delete(id));
