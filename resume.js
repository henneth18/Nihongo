'use strict';
// Biết bài nào được đọc gần nhất và trên thiết bị nào, để tab Đồng bộ mở đúng bài đó trên máy khác.
// Bài còn lại (nếu hai máy mở hai bài khác nhau) được giữ ở state.otherLesson để mở lại.
const Resume=(()=>{
 const DEVICE=SCOPE+'device',bar=document.getElementById('resumeBar');
 function guess(){const u=navigator.userAgent;return /iPhone/.test(u)?'iPhone':/iPad/.test(u)?'iPad':/Android/.test(u)?'Android':/Windows/.test(u)?'Windows':/Mac/.test(u)?'Mac':/Linux/.test(u)?'Linux':'thiết bị khác';}
 let me=null;try{const x=JSON.parse(localStorage.getItem(DEVICE)||'null');if(typeof x?.id==='string')me={id:x.id,name:guess()};}catch{}
 if(!me){me={id:Math.random().toString(36).slice(2,12),name:guess()};try{localStorage.setItem(DEVICE,JSON.stringify(me));}catch{}}
 function touch(){state.readAt=Date.now();if(state.readBy?.id!==me.id)state.readBy={...me};}
 // Đồng hồ học chạy không tính là đang đọc (máy có thể để mở); phải có thao tác thật trong bài.
 function active(){if(view!=='study'||!state.lesson||state.readBy?.id===me.id&&Date.now()-state.readAt<10000)return;touch();save();}
 for(const type of ['wheel','touchmove'])addEventListener(type,active,{passive:true});
 addEventListener('keydown',e=>{if(['ArrowDown','ArrowUp','PageDown','PageUp',' '].includes(e.key))active();});
 for(const type of ['input','click'])document.getElementById('lesson').addEventListener(type,active);

 const title=l=>String(l?.title||'Bài không có tiêu đề').replace(/\[([^\[\]|]+)\|[^\[\]]+\]/g,'$1').slice(0,80);
 function row(text,...buttons){
  const line=document.createElement('div'),p=document.createElement('p'),box=document.createElement('div');line.className='resume-row';p.textContent=text;box.className='resume-actions';
  for(const [name,cls,fn] of buttons){const b=document.createElement('button');b.type='button';b.className=cls;b.textContent=name;b.onclick=fn;box.append(b);}
  line.append(p,box);bar.append(line);
 }
 function render(){
  bar.replaceChildren();const other=state.otherLesson,j=genPreview;if(state.days[date]?.choicePending){bar.hidden=true;return;}
  if(j&&!j.running&&!j.full&&j.items.length&&sameGeneration(j)){
   const busy=typeof DriveSync==='object'?DriveSync.analysingOn:'',see=['Xem phần đã xong','secondary',()=>{showPartialRows(false);$('partialPanel').scrollIntoView({behavior:'smooth',block:'start'});}];
   if(busy)row(`${busy} đang phân tích bài này: ${j.items.length}/${j.total} câu.`,see);
   else row(`Bài đang phân tích dở: ${j.items.length}/${j.total} câu.`,['Tiếp tục phân tích','primary',()=>{$('generationToolbar').scrollIntoView({behavior:'smooth',block:'center'});$('generate').click();}],see);
  }
  if(other&&validLesson(other.lesson)&&other.lesson.mode===mode())row(`Bài mở trước đó: “${title(other.lesson)}”.`,['Mở bài này','secondary',swap],['Bỏ','secondary',()=>{if(!confirm('Bỏ bài này khỏi danh sách? Bài sẽ bị xóa trên mọi thiết bị đã đồng bộ.'))return;state.otherLesson=null;save();render();}]);
  bar.hidden=!bar.childElementCount;
 }
 const UNIT=['lesson','lessonStep','revealed','answers','feedback','readAt','readBy'];
 function swap(){
  if(rollStudyDay()||!canChangeToday())return;const next=state.otherLesson;if(!validLesson(next?.lesson)||next.lesson.mode!==mode())return;
  takeClockSample();pauseStudy();state.otherLesson=state.lesson?Object.fromEntries(UNIT.map(k=>[k,k==='answers'?answers:state[k]])):null;
  for(const k of UNIT)state[k]=next[k];answers=next.answers||{};state.feedback=next.feedback||{};state.lessonStep=state.step;touch();save();chooseFocus();renderStudy();DriveSync.soon();
 }
 return {render,touch,device:()=>({...me})};
})();
