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
 function button(name,fn){const b=document.createElement('button');b.type='button';b.className='secondary';b.textContent=name;b.onclick=fn;return b;}
 function render(){
  bar.replaceChildren();const other=state.otherLesson;
  if(other&&!state.days[date]?.choicePending&&validLesson(other.lesson)&&other.lesson.mode===mode()){
   const p=document.createElement('p'),box=document.createElement('div');p.textContent=`Bài mở trước đó: “${title(other.lesson)}”.`;box.className='resume-actions';
   box.append(button('Mở bài này',swap),button('Bỏ',()=>{if(!confirm('Bỏ bài này khỏi danh sách? Bài sẽ bị xóa trên mọi thiết bị đã đồng bộ.'))return;state.otherLesson=null;save();render();}));bar.append(p,box);
  }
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
