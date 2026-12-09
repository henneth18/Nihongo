'use strict';
// Separate Japanese–Vietnamese lookup data. Never added to known_vocab.
const JaViDictionary=(()=>{
 const MAX=80*1024*1024, LIMIT=600000, FORMAT='nihongo-ja-vi-v1';
 const str=v=>typeof v==='string'?v.trim():'';
 const norm=v=>str(v).normalize('NFKC').replace(/\s+/g,'');
 const hira=v=>norm(v).replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
 const kana=/^[ぁ-ゖー]+$/u, jp=/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
 let pack=null, idx=new Map(), pending=null, dbp=null, message='Chưa có dữ liệu từ điển.';
 function csv(text,sep=',',maxRows=Infinity){
  text=text.replace(/^\uFEFF/,'');let rows=[],row=[],field='',quoted=false,closed=false;
  for(let i=0;i<text.length;i++){const c=text[i];if(quoted){if(c==='"'){if(text[i+1]==='"'){field+='"';i++;}else{quoted=false;closed=true;}}else field+=c;continue;}
   if(c===sep){row.push(field);field='';closed=false;continue;}
   if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;row.push(field);if(row.some(x=>x.trim()))rows.push(row);row=[];field='';closed=false;if(rows.length>=maxRows)return rows;continue;}
   if(c==='"'&&!field&&!closed){quoted=true;continue;}if(closed&&c!==' '&&c!=='\t')throw Error('CSV có dấu ngoặc kép không hợp lệ.');if(!closed)field+=c;
  }if(quoted)throw Error('CSV thiếu dấu ngoặc kép kết thúc.');row.push(field);if(row.some(x=>x.trim()))rows.push(row);return rows;
 }
 function detect(text){return [',','\t',';'].map(s=>{try{const rows=csv(text,s,8);const n=rows[0]?.length||0;return {s,score:n>1?rows.filter(r=>r.length===n).length*100+n:0};}catch{return {s,score:0}}}).sort((a,b)=>b.score-a.score)[0].s;}
 function validate(p){if(p?.format!==FORMAT||!Array.isArray(p.entries)||p.entries.length>LIMIT)throw Error('File JSON từ điển không đúng định dạng '+FORMAT+'. Không dùng file kho học cá nhân.');
  const entries=[], seen=new Set();for(const row of p.entries){if(!Array.isArray(row)||row.length!==3||row.some(v=>typeof v!=='string'))throw Error('Mỗi mục từ phải gồm [từ Nhật, cách đọc, nghĩa Việt].');let [w,r,m]=row;w=norm(w);r=hira(r);m=str(m);if(!w||!jp.test(w)||!m||w.length>160||m.length>12000)continue;if(r&&!kana.test(r))r='';const key=JSON.stringify([w,r,m]);if(!seen.has(key)){seen.add(key);entries.push([w,r,m]);}}
  return {format:FORMAT,source:str(p.source)||'Từ điển do người dùng cung cấp',license:str(p.license),entries};
 }
 function fromCsv(text,sep,cols,skip,source,license){const rows=csv(text,sep);if(!Number.isInteger(cols.word)||cols.word<0||!Number.isInteger(cols.meaning)||cols.meaning<0||cols.word===cols.meaning||cols.reading===cols.word||cols.reading===cols.meaning)throw Error('Chọn các cột khác nhau cho từ và nghĩa; cách đọc có thể bỏ trống.');
  if(rows.length>LIMIT+1)throw Error('Quá nhiều dòng.');const entries=rows.slice(skip?1:0).map(r=>[r[cols.word]||'',cols.reading<0?'':r[cols.reading]||'',r[cols.meaning]||'']);const p=validate({format:FORMAT,source,license,entries});if(!p.entries.length)throw Error('Không nhận diện được mục từ. Kiểm tra lại cột CSV.');return p;
 }
 function activate(p){pack=p;idx=new Map();for(const [w,r,m] of p.entries){let a=idx.get(w);if(!a)idx.set(w,a=[]);a.push({r,m});}message=p.entries.length?`${p.entries.length.toLocaleString('vi-VN')} mục · ${p.source}`:'Chưa nhập dữ liệu từ điển.';return p;}
 function db(){return dbp??=new Promise((ok,no)=>{let r=indexedDB.open('nihongo-ja-vi:'+location.pathname.replace(/index\.html$/,'').replace(/\/$/,''),1);r.onupgradeneeded=()=>r.result.createObjectStore('data');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});}
 async function get(){let d=await db();return new Promise((ok,no)=>{let r=d.transaction('data').objectStore('data').get('dictionary');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});}
 async function store(p){let d=await db();return new Promise((ok,no)=>{let t=d.transaction('data','readwrite');t.objectStore('data').put(p,'dictionary');t.oncomplete=ok;t.onerror=t.onabort=()=>no(t.error||Error('Không lưu được từ điển.'));});}
 async function init(){await MergedDictionary.init();return pending??=(async()=>{try{let local=await get();if(local?.entries?.length)return activate(validate(local));}catch(e){message='Không đọc được từ điển lưu trên thiết bị.';}
  try{let r=await fetch('dictionary/ja_vi.json',{signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('HTTP '+r.status);const t=await r.text();if(t.length>MAX)throw Error('File quá lớn');return activate(validate(JSON.parse(t)));}catch(e){message='Chưa tải được từ điển dùng chung. Có thể nhập CSV/JSON trong Kho ngữ pháp.';return null;}})();}
 async function install(p){p=validate(p);if(!p.entries.length)throw Error('Từ điển rỗng.');await init();await store(p);activate(p);return p;}
 function lookup(word,reading){const merged=MergedDictionary.lookup(word,reading);if(merged)return merged;const a=idx.get(norm(word));if(!a?.length)return null;const r=hira(reading);let matches;if(r){matches=a.filter(x=>x.r===r);if(!matches.length&&a.every(x=>!x.r)&&!MergedDictionary.status().ready)matches=a;}else{const rs=new Set(a.map(x=>x.r));if(rs.size===1&&(!MergedDictionary.status().ready||[...rs][0]))matches=a;}if(!matches?.length)return null;return {meaning:[...new Set(matches.map(x=>x.m))].join(' / '),source:pack.source,reading:matches[0].r};}
 function download(){if(!pack?.entries.length)throw Error('Chưa có dữ liệu để xuất.');const u=URL.createObjectURL(new Blob([JSON.stringify(pack)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='ja_vi.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1500);}
 function status(){const m=MergedDictionary.status(),localCount=pack?.entries.length||0;return {message:m.ready?`${m.count.toLocaleString('vi-VN')} từ có nghĩa Việt · ${m.auto.toLocaleString('vi-VN')} từ có thể tra tự động · ${m.source}${localCount?' · '+localCount.toLocaleString('vi-VN')+' mục nhập riêng':''}${m.failures?' · Có '+m.failures+' phần tải lỗi, hãy quét lại':''}`:message,count:m.count+localCount,localCount,source:m.source||pack?.source||'',license:m.license||pack?.license||''};}
 return {MAX,FORMAT,csv,detect,validate,fromCsv,init,install,lookup,status,download,prepare:MergedDictionary.prepare};
})();
