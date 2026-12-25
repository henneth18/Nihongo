'use strict';
// Ghi nhớ chỗ đang đọc dở (câu, phần giải thích hoặc bài tập) và cho đọc tiếp, kể cả trên thiết bị khác.
// readAt/readPos/readBy đi cùng bài đang mở; tab Đồng bộ dùng readAt để biết bài nào được đọc gần nhất.
const Resume=(()=>{
 const PARTS=[['text','#passage .sentence'],['exercise','#exercises .ex'],['detail','#details .detail']],DEVICE=SCOPE+'device',bar=document.getElementById('resumeBar');
 function guess(){const u=navigator.userAgent;return /iPhone/.test(u)?'iPhone':/iPad/.test(u)?'iPad':/Android/.test(u)?'Android':/Windows/.test(u)?'Windows':/Mac/.test(u)?'Mac':/Linux/.test(u)?'Linux':'thiết bị khác';}
 let me=null;try{const x=JSON.parse(localStorage.getItem(DEVICE)||'null');if(typeof x?.id==='string')me={id:x.id,name:guess()};}catch{}
 if(!me){me={id:Math.random().toString(36).slice(2,12),name:guess()};try{localStorage.setItem(DEVICE,JSON.stringify(me));}catch{}}
 function touch(){state.readAt=Date.now();if(state.readBy?.id!==me.id)state.readBy={...me};}
 // Bài mới hoặc bỏ bài: bắt đầu lại từ đầu.
 function reset(){state.readPos=null;touch();}

 function locate(){
  const line=innerHeight*.4;let best=null;
  for(const [part,selector] of PARTS)document.querySelectorAll(selector).forEach((el,i)=>{if(!el.offsetParent)return;const top=el.getBoundingClientRect().top;if(top<=line&&(!best||top>=best.top))best={part,i,top};});
  return best&&{part:best.part,i:best.i};
 }
 let lastInput=0,timer=0,quiet=0;const moved=()=>{lastInput=Date.now();};
 for(const type of ['wheel','touchmove'])addEventListener(type,moved,{passive:true});
 addEventListener('keydown',e=>{if(['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(e.key))moved();});
 addEventListener('pointerdown',e=>{if(e.target===document.documentElement)moved();},{passive:true}); // kéo thanh cuộn
 addEventListener('scroll',()=>{
  // Chỉ ghi khi người dùng tự cuộn; cuộn do app hoặc do trình duyệt khôi phục không tính.
  if(view!=='study'||!state.lesson||Date.now()<quiet||Date.now()-lastInput>4000)return;clearTimeout(timer);
  timer=setTimeout(()=>{if(view!=='study'||!state.lesson)return;const pos=locate();if(!pos||pos.part===state.readPos?.part&&pos.i===state.readPos?.i)return;state.readPos=pos;touch();save();},400);
 },{passive:true});
 // Đồng hồ học chạy không tính là đang đọc (máy có thể để mở); phải có thao tác thật trong bài.
 for(const type of ['input','click'])document.getElementById('lesson').addEventListener(type,()=>{if(state.lesson){touch();save();}});

 const element=pos=>document.querySelectorAll(PARTS.find(p=>p[0]===pos?.part)?.[1]||'#none')[pos?.i];
 function label(pos){const n=state.lesson.sentences.length,k=pos.i+1;return pos.part==='text'?`câu ${k}/${n}`:pos.part==='detail'?`giải thích câu ${k}/${n}`:`bài tập ${k}`;}
 function when(at){const d=new Date(at),t=d.toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'});return d.toDateString()===new Date().toDateString()?'lúc '+t:t+' ngày '+d.toLocaleDateString('vi-VN',{day:'2-digit',month:'2-digit'});}
 const title=l=>String(l?.title||'Bài không có tiêu đề').replace(/\[([^\[\]|]+)\|[^\[\]]+\]/g,'$1').slice(0,80);
 function line(text,...buttons){const row=document.createElement('div');row.className='resume-row';const p=document.createElement('p');p.textContent=text;row.append(p);const box=document.createElement('div');box.className='resume-actions';for(const [name,cls,fn] of buttons){const b=document.createElement('button');b.type='button';b.className=cls;b.textContent=name;b.onclick=fn;box.append(b);}row.append(box);bar.append(row);}
 function render(){
  quiet=Date.now()+800;clearTimeout(timer);bar.replaceChildren();const pending=state.days[date]?.choicePending;
  if(state.lesson&&!pending){
   const pos=state.readPos,target=pos&&(pos.i>0||pos.part!=='text')?element(pos):null,away=state.readBy&&state.readBy.id!==me.id;
   if(target||away){
    const text=(away?`Bài đang đọc trên ${state.readBy.name}${state.readAt?' '+when(state.readAt):''}`:'Lần trước bạn đọc dở')+(target?` · ${label(pos)}`:'')+'.';
    line(text,...(target?[['Đọc tiếp','primary',()=>{const el=element(pos);bar.firstElementChild?.remove();bar.hidden=!bar.childElementCount;if(!el)return;el.scrollIntoView({block:'center'});el.classList.add('resume-mark');setTimeout(()=>el.classList.remove('resume-mark'),2500);}]]:[]));
   }
  }
  const other=state.otherLesson;
  if(other&&!pending&&validLesson(other.lesson)&&other.lesson.mode===mode())line(`Bài mở trước đó: “${title(other.lesson)}”.`,['Mở bài này','secondary',swap],['Bỏ','secondary',()=>{if(!confirm('Bỏ bài này khỏi danh sách? Bài sẽ bị xóa trên mọi thiết bị đã đồng bộ.'))return;state.otherLesson=null;save();render();}]);
  bar.hidden=!bar.childElementCount;
 }
 const UNIT=['lesson','lessonStep','revealed','answers','feedback','readAt','readPos','readBy'];
 function swap(){
  if(rollStudyDay()||!canChangeToday())return;const next=state.otherLesson;if(!validLesson(next?.lesson)||next.lesson.mode!==mode())return;
  takeClockSample();pauseStudy();state.otherLesson=state.lesson?Object.fromEntries(UNIT.map(k=>[k,k==='answers'?answers:state[k]])):null;
  for(const k of UNIT)state[k]=next[k];answers=next.answers||{};state.feedback=next.feedback||{};state.lessonStep=state.step;touch();save();chooseFocus();renderStudy();if(typeof DriveSync==='object')DriveSync.soon();
 }
 return {render,touch,reset,device:()=>({...me})};
})();
